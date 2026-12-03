/**
 * Steps for `effect-ui-canary.feature`.
 *
 * One secret is planted as a subject's attribute and as a policy's label, and every place a page
 * or a log keeps something is serialized and searched for it as a substring: a server render's
 * page state, rendered nodes and host log, and, for a client that signs in, switches subject and
 * navigates away and back under `Router.memory`, every message log entry, every history entry's
 * state and every result the cache held for a decision, read after every commit. Each search
 * sits beside a control that the thing searched exists.
 */
import { describeFeature, loadFeature } from "@effect-cucumber/vitest";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import {
  EvaluationServicesNone,
  definePolicies,
  exists,
  hasAttribute,
  hasRole,
  labeled,
  makeSubject,
} from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import {
  Can,
  QadiDecision,
  RecheckOnAdoption,
  SetSubject,
  decisionLayer,
  localEvaluation,
  subjectInitialValue,
} from "@qadi/effect-ui";
import type { SubjectState } from "@qadi/effect-ui";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as Ref from "effect/Ref";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, Query, Renderer, Route, Router, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { stateOf } from "../effect-ui-support/Support.ts";

const feature = await loadFeature(fileURLToPath(new URL("./effect-ui-canary.feature", import.meta.url)));

/** The secret under test: plain ASCII that appears nowhere else in the repository. */
const SECRET = "qadi-bdd-canary-4e1b8d";

/** The two policies a page of gates asks, and the page itself, built over `secret`. */
const gatesFor = (secret: string) => {
  const catalog = definePolicies({
    canRead: labeled(secret, hasAttribute("clearance", exists())),
    canAdmin: labeled(`${secret}-admin`, hasRole("admin")),
  });
  const canRead = catalog.ref("canRead");
  const canAdmin = catalog.ref("canAdmin");
  const Gates = Component.define({
    name: "CanaryGates",
    model: Schema.Number,
    message: Schema.Never,
  }).make({
    init: () => 0,
    update: ($) => $.model,
    view: (h) =>
      h.el("div").children(
        RecheckOnAdoption(h, { props: {} }),
        Can(h, {
          key: "read",
          props: { policy: canRead },
          view: ({ render }) => h.el("i").children(render({ allowed: () => "read", denied: () => "-", pending: () => "…" }) ?? ""),
        }),
        Can(h, {
          key: "admin",
          props: { policy: canAdmin },
          view: ({ render }) => h.el("i").children(render({ allowed: () => "admin", denied: () => "-", pending: () => "…" }) ?? ""),
        }),
      ),
  });
  return { catalog, Gates, asked: [canRead, canAdmin] as const };
};

type Gates = ReturnType<typeof gatesFor>;

/** What a server render left: its state, its nodes and what its host logged, as text. */
interface ServerRender {
  readonly decisions: number;
  readonly stateText: string;
  readonly nodesText: string;
  readonly logText: string;
}

/** What a client run left: every message log entry, history entry state and cached decision result, as text. */
interface ClientRun {
  readonly log: string;
  readonly redactedShown: boolean;
  readonly setSubjectEntries: number;
  readonly states: ReadonlyArray<string>;
  readonly results: ReadonlyArray<string>;
}

interface CanaryState {
  readonly secret: string | undefined;
  readonly subjects: ReadonlyMap<string, AuthSubject>;
  readonly gates: Gates | undefined;
  readonly server: ServerRender | undefined;
  readonly client: ClientRun | undefined;
}

class World extends Context.Service<World, { readonly state: Ref.Ref<CanaryState> }>()(
  "features/effect-ui-canary/World",
) {}

const WorldLive = Layer.effect(
  World,
  Effect.gen(function* () {
    return World.of({
      state: yield* Ref.make<CanaryState>({
        secret: undefined,
        subjects: new Map(),
        gates: undefined,
        server: undefined,
        client: undefined,
      }),
    });
  }),
);

const readState = Effect.fn("effect-ui-canary.readState")(function* () {
  const { state } = yield* World;
  return yield* Ref.get(state);
});

const patch = Effect.fn("effect-ui-canary.patch")(function* (fn: (s: CanaryState) => Partial<CanaryState>) {
  const { state } = yield* World;
  yield* Ref.update(state, (s) => ({ ...s, ...fn(s) }));
});

const subjectNamed = (subjects: ReadonlyMap<string, AuthSubject>, name: string): AuthSubject => {
  const found = subjects.get(name);
  if (found === undefined) throw new Error(`no subject named "${name}" was introduced`);
  return found;
};

const gatesOf = (s: CanaryState): Gates => {
  if (s.gates === undefined) throw new Error("no page was built");
  return s.gates;
};

/** A server render of the gates for `who`: its state, its nodes and what its host logged. */
const serverRender = (gates: Gates, who: AuthSubject, disclose: boolean) =>
  Effect.gen(function* () {
    const subject = yield* stateOf(who);
    const layer = decisionLayer(gates.catalog, {
      role: "server",
      evaluate: localEvaluation(EvaluationServicesNone),
      disclose,
    }).pipe(
      Layer.provideMerge(Query.layer()),
      Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(subject)] })),
      Layer.provideMerge(TestHost.layer()),
    );
    // A `TestHost` holds the render's fetches as tasks until `settle` drains them, so one runs beside it.
    return yield* Effect.gen(function* () {
      const host = yield* TestHost.TestHost;
      const rendering = yield* Effect.forkChild(Renderer.prerender(gates.Gates, {}));
      yield* Effect.yieldNow;
      yield* TestHost.settle;
      const rendered = yield* Fiber.join(rendering);
      const shipped = rendered.state["~query"];
      const listed = Predicate.isObject(shipped) ? shipped["qadi/Decision"] : undefined;
      const render: ServerRender = {
        decisions: Array.isArray(listed) ? listed.length : 0,
        stateText: JSON.stringify(rendered.state),
        nodesText: JSON.stringify(rendered.nodes),
        logText: JSON.stringify(host.log.entries()),
      };
      return render;
    }).pipe(Effect.scoped, Effect.provide(layer), Effect.orDie);
  });

const AppRoute = Route.union({
  Home: Route.make("/"),
  Away: Route.make("/away"),
  NotFound: Route.make("/*"),
});
const Nav = Router.navigable(AppRoute);

const Messages = UiSchema.TaggedEnum({
  ChangedRoute: { route: AppRoute },
  SignedIn: {},
  Switched: {},
  WentAway: {},
});

/** A DOM-free two-route app: the gates at `/`, a plain page at `/away`; its messages sign `first` in, switch to `second`, and navigate away. */
const App = (gates: Gates, first: NonNullable<SubjectState>, second: NonNullable<SubjectState>) =>
  Component.define({
    name: "CanaryApp",
    props: Schema.Struct({ route: AppRoute }),
    model: Schema.Struct({ route: AppRoute }),
    message: Messages,
  }).make({
    init: ($) => ({ route: $.props.route }),
    update: ($, message) =>
      Messages.match(message, {
        ChangedRoute: ({ route }) => ({ route }),
        SignedIn: () => $.run(SetSubject.make(first)),
        Switched: () => $.run(SetSubject.make(second)),
        WentAway: () => $.run(Nav.Away.push().pipe(Command.asNoop)),
      }),
    subscriptions: ({ model }) => [Router.subscription(AppRoute, model.route, (route) => Messages.ChangedRoute({ route }))],
    view: (h, { route }) =>
      h.el("main").children(
        AppRoute.match(route, {
          Home: (home) => gates.Gates(h, { key: AppRoute.printPath(home) }),
          Away: () => h.el("p").children("away"),
          NotFound: () => h.el("p").children("not found"),
        }),
      ),
  });

/** A client that signs `first` in, switches to `second`, navigates away and comes back, with everything it kept read along the way. */
const clientRun = (gates: Gates, first: AuthSubject, second: AuthSubject) =>
  Effect.gen(function* () {
    const firstState = yield* stateOf(first);
    const secondState = yield* stateOf(second);
    const history = Router.memoryHistory("/");
    const layer = decisionLayer(gates.catalog, { role: "client", evaluate: localEvaluation(EvaluationServicesNone) }).pipe(
      Layer.provideMerge(Router.memory({ routes: AppRoute, history })),
      Layer.provideMerge(AtomRegistry.layerOptions({})),
      Layer.provideMerge(TestHost.layer()),
    );
    return yield* Effect.gen(function* () {
      const host = yield* TestHost.TestHost;
      const root = yield* TestHost.mount(App(gates, firstState, secondState), Router.props(AppRoute));

      // Every result the cache holds for a decision, as text, after every commit.
      const results: Array<string> = [];
      const stop = host.host.onCommit(() => {
        for (const state of [firstState, secondState]) {
          for (const policy of gates.asked) {
            const held = root.entry(QadiDecision, { subject: state.key, policy });
            if (held !== undefined) results.push(JSON.stringify(held));
          }
        }
      });
      // Every history entry's state, read where an entry has just been written or reached.
      const states: Array<string> = [JSON.stringify(history.current().state)];
      const step = Effect.gen(function* () {
        yield* TestHost.settle;
        states.push(JSON.stringify(history.current().state));
      });

      yield* step;
      root.send(Messages.SignedIn());
      yield* step;
      root.send(Messages.Switched());
      yield* step;
      root.send(Messages.WentAway());
      yield* step;
      assert.equal(root.text(), "away");
      history.go(-1);
      yield* step;
      // Both entries of the history, read once more as the back button reaches each.
      history.go(-1);
      yield* step;
      history.go(1);
      yield* step;
      assert.deepEqual(history.entries(), ["/", "/away"]);
      stop();

      const entries = root.log();
      const run: ClientRun = {
        log: JSON.stringify(entries),
        redactedShown: JSON.stringify(entries).includes("<redacted>"),
        setSubjectEntries: entries.filter((entry) => JSON.stringify(entry).includes("qadi/SetSubject")).length,
        states,
        results,
      };
      return run;
    }).pipe(Effect.scoped, Effect.provide(layer), Effect.orDie);
  });

describeFeature(feature, WorldLive, ({ Given, When, Then }) => {
  Given("a secret", function* () {
    yield* patch(() => ({ secret: SECRET }));
  });

  Given("{string} holds it as her clearance", function* (name: string) {
    const { secret, subjects } = yield* readState();
    if (secret === undefined) throw new Error("no secret was made");
    yield* patch(() => ({
      subjects: new Map([...subjects, [name, makeSubject({ id: name, attributes: { clearance: secret } })]]),
    }));
  });

  Given("{string} is an admin", function* (name: string) {
    const { subjects } = yield* readState();
    yield* patch(() => ({ subjects: new Map([...subjects, [name, makeSubject({ id: name, roles: ["admin"] })]]) }));
  });

  Given("a page of two gates, one of them over a policy labelled with the secret", function* () {
    const { secret } = yield* readState();
    if (secret === undefined) throw new Error("no secret was made");
    yield* patch(() => ({ gates: gatesFor(secret) }));
  });

  When("the server renders the page for {string}", function* (name: string) {
    const s = yield* readState();
    const server = yield* serverRender(gatesOf(s), subjectNamed(s.subjects, name), false);
    yield* patch(() => ({ server }));
  });

  When("the server renders the page for {string} with disclose on", function* (name: string) {
    const s = yield* readState();
    const server = yield* serverRender(gatesOf(s), subjectNamed(s.subjects, name), true);
    yield* patch(() => ({ server }));
  });

  When(
    "the client signs in as {string}, switches to {string}, goes away and comes back",
    function* (first: string, second: string) {
      const s = yield* readState();
      const client = yield* clientRun(gatesOf(s), subjectNamed(s.subjects, first), subjectNamed(s.subjects, second));
      yield* patch(() => ({ client }));
    },
  );

  Then("the page state carries the {int} decisions the gates asked", function* (count: number) {
    const { server } = yield* readState();
    assert.equal(server?.decisions, count);
  });

  Then("the secret is in none of the page state, the rendered nodes or the log", function* () {
    const { server } = yield* readState();
    if (server === undefined) throw new Error("the server rendered nothing");
    assert.ok(!server.stateText.includes(SECRET), "the secret is in the server's page state");
    assert.ok(!server.nodesText.includes(SECRET), "the secret is in the server's rendered nodes");
    assert.ok(!server.logText.includes(SECRET), "the secret is in the server render's message log");
    // The controls for the other two searches: there is a log and there are nodes to search.
    assert.notEqual(server.logText, "[]");
    assert.notEqual(server.nodesText, "[]");
  });

  Then("the log shows the subject redacted", function* () {
    const { client } = yield* readState();
    if (client === undefined) throw new Error("the client ran nothing");
    assert.ok(client.setSubjectEntries >= 2, `SetSubject log entries: ${client.setSubjectEntries}`);
    assert.ok(client.redactedShown, "SetSubject's subject is not shown redacted");
  });

  Then("the secret is in no log entry, no history entry and no decision result", function* () {
    const { client } = yield* readState();
    if (client === undefined) throw new Error("the client ran nothing");
    // The controls: results were read and one is an allow, and a history entry held state.
    assert.ok(client.results.length > 0, "no result was read");
    assert.ok(client.results.some((text) => text.includes("Allow")), "no allow was read");
    assert.ok(client.states.some((text) => text !== "undefined"), "no history entry held state");
    assert.ok(!client.log.includes(SECRET), "the secret is in the message log");
    assert.ok(!client.states.some((text) => text.includes(SECRET)), "the secret is in a history entry's state");
    assert.ok(!client.results.some((text) => text.includes(SECRET)), "the secret is in a result the cache held");
  });

  Then("the secret is in the page state", function* () {
    const { server } = yield* readState();
    if (server === undefined) throw new Error("the server rendered nothing");
    assert.ok(server.stateText.includes(SECRET), "disclose on did not put the trace in page state");
  });
});
