/**
 * The no-secret canary (BEH-QD-897): a subject's attribute and a decision's trace reach nothing a page
 * or a log keeps, by default.
 *
 * `SENTINEL` is a subject attribute and a policy label (a disclosed trace carries a label). Every
 * place checked is serialized text searched for it as a substring: the server's page state and the
 * nodes and log of its render; and, for a client mount that signs a subject in, switches subject and
 * navigates away and back under `Router.memory`, every `MessageLog` entry, every history entry's
 * state and every result the cache held for a decision, read after every commit. A control beside
 * each search proves the thing searched is there to find.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Command, Component, Query, Renderer, Route, Router, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { QadiDecision } from "../src/DecisionQuery.ts";
import type { DecisionLayerOptions } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { SetSubject, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { asked, carol, catalog, dave, Gates, SENTINEL } from "./fixtures/Canary.ts";
import { stateOf } from "./fixtures/Policies.ts";

/** A server render of the gates for `who`: its state, its nodes and what its host logged, as text. */
const serverRender = (who: AuthSubject, options: Pick<DecisionLayerOptions<never>, "disclose">) =>
  Effect.gen(function* () {
    const subject = yield* stateOf(who);
    const layer = decisionLayer(catalog, {
      role: "server",
      evaluate: localEvaluation(EvaluationServicesNone),
      ...options,
    }).pipe(
      Layer.provideMerge(Query.layer()),
      Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(subject)] })),
      Layer.provideMerge(TestHost.layer()),
    );
    // A `TestHost` holds the render's fetches as tasks until `settle` drains them, so one runs beside it.
    return yield* Effect.gen(function* () {
      const host = yield* TestHost.TestHost;
      const rendering = yield* Effect.forkChild(Renderer.prerender(Gates, {}));
      yield* Effect.yieldNow;
      yield* TestHost.settle;
      const rendered = yield* Fiber.join(rendering);
      return {
        state: rendered.state,
        stateText: JSON.stringify(rendered.state),
        nodesText: JSON.stringify(rendered.nodes),
        logText: JSON.stringify(host.log.entries()),
      };
    }).pipe(Effect.scoped, Effect.provide(layer));
  });

describe("a server render of gates", () => {
  it.effect("the server's page state never holds the sentinel", () =>
    Effect.gen(function* () {
      const rendered = yield* serverRender(carol, {});
      // The control: both decisions were made and shipped as seeds, beside the re-check marker.
      const shipped = rendered.state["~query"];
      assert.isTrue(Predicate.isObject(shipped));
      if (Predicate.isObject(shipped)) {
        assert.deepStrictEqual(Object.keys(shipped).sort(), ["qadi/Decision", "qadi/HydrationMarker"]);
        assert.lengthOf(Array.isArray(shipped["qadi/Decision"]) ? shipped["qadi/Decision"] : [], 2);
      }
      assert.isFalse(rendered.stateText.includes(SENTINEL), "the sentinel is in the server's page state");
      assert.isFalse(rendered.nodesText.includes(SENTINEL), "the sentinel is in the server's rendered nodes");
      assert.isFalse(rendered.logText.includes(SENTINEL), "the sentinel is in the server render's message log");
      // The controls for the other two searches: there is a log and there are nodes to search.
      assert.notStrictEqual(rendered.logText, "[]");
      assert.notStrictEqual(rendered.nodesText, "[]");
    }),
  );

  it.effect("with disclose on the trace is in page state", () =>
    Effect.gen(function* () {
      // The option's effect is pinned: the same render, with the trace asked for, carries the label.
      const rendered = yield* serverRender(carol, { disclose: true });
      assert.isTrue(rendered.stateText.includes(SENTINEL), "disclose on did not put the trace in page state");
    }),
  );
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
const App = (first: NonNullable<SubjectState>, second: NonNullable<SubjectState>) =>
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
          Home: (home) => Gates(h, { key: AppRoute.printPath(home) }),
          Away: () => h.el("p").children("away"),
          NotFound: () => h.el("p").children("not found"),
        }),
      ),
  });

describe("a client mount of gates", () => {
  it.effect("a subject switch and a navigation leave the sentinel out of the log, history and every result", () =>
    Effect.gen(function* () {
      const carolState = yield* stateOf(carol);
      const daveState = yield* stateOf(dave);
      const history = Router.memoryHistory("/");
      const layer = decisionLayer(catalog, { role: "client", evaluate: localEvaluation(EvaluationServicesNone) }).pipe(
        Layer.provideMerge(Router.memory({ routes: AppRoute, history })),
        Layer.provideMerge(AtomRegistry.layerOptions({})),
        Layer.provideMerge(TestHost.layer()),
      );
      yield* Effect.gen(function* () {
        const host = yield* TestHost.TestHost;
        const root = yield* TestHost.mount(App(carolState, daveState), Router.props(AppRoute));

        // Every result the cache holds for a decision, as text, after every commit.
        const results: Array<string> = [];
        const stop = host.host.onCommit(() => {
          for (const state of [carolState, daveState]) {
            for (const policy of asked) {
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
        assert.strictEqual(root.text(), "away");
        history.go(-1);
        yield* step;
        // Both entries of the history, read once more as the back button reaches each.
        history.go(-1);
        yield* step;
        history.go(1);
        yield* step;
        assert.deepStrictEqual(history.entries(), ["/", "/away"]);
        stop();

        const log = JSON.stringify(root.log());
        const controls = {
          signedIn: root.log().filter((entry) => JSON.stringify(entry).includes("qadi/SetSubject")).length,
          results: results.length,
          states: states.length,
        };
        assert.isTrue(controls.signedIn >= 2, `SetSubject log entries: ${controls.signedIn}`);
        // The log shows the subject as the redaction placeholder, which is what keeps the attribute out of it.
        assert.isTrue(log.includes("<redacted>"), "SetSubject's subject is not shown redacted");
        assert.isTrue(controls.results > 0, "no result was read");
        assert.isTrue(results.some((text) => text.includes("Allow")), "no allow was read");
        assert.isTrue(states.some((text) => text !== "undefined"), "no history entry held state");

        assert.isFalse(log.includes(SENTINEL), "the sentinel is in the message log");
        assert.isFalse(states.some((text) => text.includes(SENTINEL)), "the sentinel is in a history entry's state");
        assert.isFalse(results.some((text) => text.includes(SENTINEL)), "the sentinel is in a result the cache held");
      }).pipe(Effect.scoped, Effect.provide(layer));
    }),
  );
});
