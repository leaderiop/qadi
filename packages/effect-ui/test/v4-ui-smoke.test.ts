/**
 * Drift canary for `effect/ui`, which is `@stability unstable`.
 *
 * `@qadi/effect-ui` peers a tilde range of `effect` (`peerUi` in `pnpm-workspace.yaml`), because
 * a minor release may move this API (ADR-QD-001's amendment, ADR-QD-230). Each test here pins one
 * behaviour the binding relies on, so a failure after an `effect` move names the behaviour that
 * moved instead of surfacing as a diffuse failure across the package's own tests.
 */
import { assert, describe, it } from "@effect/vitest";
import * as NodeFileSystem from "@effect/platform-node/NodeFileSystem";
import * as NodePath from "@effect/platform-node/NodePath";
import effectPackage from "effect/package.json";
import * as Cause from "effect/Cause";
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as FileSystem from "effect/FileSystem";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Predicate from "effect/Predicate";
import * as Redacted from "effect/Redacted";
import * as Schema from "effect/Schema";
import * as SemVer from "effect/SemVer";
import * as SemVerRange from "effect/SemVerRange";
import * as Stream from "effect/Stream";
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import * as TestClock from "effect/testing/TestClock";
import { Command, Component, Query, Renderer, Route, Router, Subscription, UiAtom, UiSchema } from "effect/ui";
import { Story, TestHost, TestQuery } from "effect/ui/testing";

describe("the effect/ui drift canary", () => {
  it.effect("the installed effect satisfies the peerUi range", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const path = yield* Path.Path;
      const here = yield* path.fromFileUrl(new URL(import.meta.url));
      const workspace = yield* fs.readFileString(path.resolve(here, "../../../../pnpm-workspace.yaml"));
      const range = /^\s*peerUi:\s*\n\s+effect:\s*['"]?([^'"\s]+)['"]?\s*$/m.exec(workspace)?.[1];
      assert.isString(range, "the peerUi catalog names an effect range");
      if (range === undefined) return;
      const installed = SemVer.parseUnsafe(effectPackage.version);
      assert.isTrue(
        SemVerRange.matches(SemVerRange.parseUnsafe(range), installed),
        `effect ${effectPackage.version} is outside the peerUi range ${range}`,
      );
      // The check itself is pinned: a tilde range admits a later patch and refuses a later minor.
      assert.isFalse(SemVerRange.matches(SemVerRange.parseUnsafe("~4.2.0"), "4.3.0"));
      assert.isTrue(SemVerRange.matches(SemVerRange.parseUnsafe("~4.2.0"), "4.2.9"));
    }).pipe(Effect.provide(Layer.merge(NodeFileSystem.layer, NodePath.layer))),
  );

  it.effect("a Query.Service fetches through Query.layer and passes its args", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* Probe.get({ id: "a" }), "answer-a");
    }).pipe(Effect.provide(Layer.merge(ProbeLayer, Query.layer()))),
  );
});

/** The options the binding's queries use: `staleTime`, `idleTimeToLive` and a function-form `refetchInterval`. */
class Probe extends Query.Service<Probe>()("smoke/Probe", {
  args: { id: Schema.String },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
  idleTimeToLive: "1 minute",
  refetchInterval: (result) => (AsyncResult.isSuccess(result) ? "5 minutes" : undefined),
}) {}

const ProbeLayer = Probe.toLayer(({ id }) => Effect.succeed(`answer-${id}`));

/** A query whose success holds a `Schema.Redacted`: Effect leaves its entries out of `~query`. */
class SecretQuery extends Query.Service<SecretQuery>()("smoke/SecretQuery", {
  args: {},
  success: Schema.Redacted(Schema.String),
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

const SecretQueryLayer = SecretQuery.toLayer(() => Effect.succeed(Redacted.make("query-secret")));

/** A shared value shaped as the binding's subject: a key and a redacted subject. */
const SubjectValue = Schema.UndefinedOr(
  Schema.Struct({ key: Schema.String, subject: Schema.Option(Schema.Redacted(Schema.String)) }),
);

const subjectAtom = Atom.make<typeof SubjectValue.Type>(undefined).pipe(Atom.keepAlive);

/** The read-only view of it, as `UiAtom.share` takes it to a `Shared` with no `set`. */
const readOnlySubject = Atom.readable((get) => get(subjectAtom));

const SharedSubject = UiAtom.share(readOnlySubject, { name: "smoke/Subject", schema: SubjectValue });

const Nothing = UiSchema.TaggedEnum({ Noop: {} });

/** Only reads the shared value: its own Model and query hold no `Schema.Redacted`. */
const Reader = Component.define({
  name: "Reader",
  model: Schema.Number,
  message: Nothing,
  reads: { subject: SharedSubject },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) => h.el("span").children(`key=${h.reads.subject?.key ?? "none"}`),
});

/** The control: its own Model holds a `Schema.Redacted`. */
const ModelOwner = Component.define({
  name: "ModelOwner",
  model: Schema.Redacted(Schema.String),
  message: Nothing,
}).make({
  init: () => Redacted.make("model-secret"),
  update: ($) => $.model,
  view: (h) => h.el("span").children("owner"),
});

/** Watches the query whose success holds a `Schema.Redacted`. */
const QueryReader = Component.define({
  name: "QueryReader",
  model: Schema.Number,
  message: Nothing,
  queries: { secret: { query: SecretQuery, args: () => ({}) } },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) => h.el("span").children(`secret=${h.queries.secret._tag}`),
});

/** The control: a query that holds no `Schema.Redacted` is shipped. */
const ProbeReader = Component.define({
  name: "ProbeReader",
  model: Schema.Number,
  message: Nothing,
  queries: { probe: { query: Probe, args: () => ({ id: "a" }) } },
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) => h.el("span").children(`probe=${h.queries.probe._tag}`),
});

const SecretPage = Component.define({
  name: "SecretPage",
  model: Schema.Number,
  message: Nothing,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h
      .el("div")
      .children(
        Reader(h, { key: "reader", props: {} }),
        ModelOwner(h, { key: "owner", props: {} }),
        QueryReader(h, { key: "query", props: {} }),
        ProbeReader(h, { key: "probe", props: {} }),
      ),
});

// A `TestHost` holds the render's fetches as tasks until `settle` drains them, so one runs beside it.
const prerenderSecretPage = Effect.gen(function* () {
  const rendering = yield* Effect.forkChild(Renderer.prerender(SecretPage, {}));
  yield* Effect.yieldNow;
  yield* TestHost.settle;
  return yield* Fiber.join(rendering);
}).pipe(
  Effect.scoped,
  Effect.provide(
    Layer.mergeAll(
      SecretQueryLayer,
      ProbeLayer,
      Query.layer(),
      AtomRegistry.layerOptions({
        initialValues: [[subjectAtom, { key: "k", subject: Option.some(Redacted.make("subject-secret")) }]],
      }),
    ).pipe(Layer.provideMerge(TestHost.layer())),
  ),
);

describe("a Schema.Redacted against a server render", () => {
  it.effect("an instance whose own Model holds Schema.Redacted is deferred", () =>
    Effect.gen(function* () {
      const { state } = yield* prerenderSecretPage;
      assert.include(state["~deferred"] ?? [], "/SecretPage/ModelOwner[owner]");
      assert.notProperty(state, "/SecretPage/ModelOwner[owner]");
    }),
  );

  it.effect("a reader of a shared value whose schema holds Schema.Redacted is not deferred", () =>
    Effect.gen(function* () {
      const { state, nodes } = yield* prerenderSecretPage;
      assert.notInclude(state["~deferred"] ?? [], "/SecretPage/Reader[reader]");
      assert.strictEqual(state["/SecretPage/Reader[reader]"], 0);
      // The reader did read the shared value, so its absence from the state is not for want of a read.
      assert.include(JSON.stringify(nodes), "key=k");
    }),
  );

  it.effect("the shared value's redacted subject is absent from the prerendered state", () =>
    Effect.gen(function* () {
      const { state } = yield* prerenderSecretPage;
      const shipped = JSON.stringify(state);
      assert.notInclude(shipped, "subject-secret");
      assert.notInclude(shipped, "model-secret");
      assert.notInclude(shipped, "query-secret");
    }),
  );

  it.effect("a query whose success holds Schema.Redacted is left out of ~query, and its reader is deferred", () =>
    Effect.gen(function* () {
      const { state } = yield* prerenderSecretPage;
      assert.include(state["~deferred"] ?? [], "/SecretPage/QueryReader[query]");
      // The control: the query that holds no Schema.Redacted is shipped, and only it.
      const shipped = state["~query"];
      assert.isTrue(Predicate.isObject(shipped));
      assert.deepStrictEqual(Predicate.isObject(shipped) ? Object.keys(shipped) : [], ["smoke/Probe"]);
    }),
  );
});

/**
 * A headless component: `Component.define` from `effect/ui` with no elements, ending in `parts`. It
 * holds one query and reads the shared subject, and its parts hand the consumer plain values from both.
 */
const ProbeGate = Component.define({
  name: "ProbeGate",
  model: Schema.Number,
  message: Nothing,
  reads: { subject: SharedSubject },
  queries: { probe: { query: Probe, args: () => ({ id: "a" }) } },
}).make({
  init: () => 0,
  update: ($) => $.model,
  parts: (p, model) => ({
    answer: AsyncResult.isSuccess(p.queries.probe) ? p.queries.probe.value : "none",
    key: p.reads.subject?.key ?? "none",
    model,
  }),
});

/** The consumer places it as `ProbeGate(h, { props, view })` and draws what the parts hand it. */
const GateConsumer = Component.define({
  name: "GateConsumer",
  model: Schema.Number,
  message: Nothing,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    ProbeGate(h, {
      props: {},
      view: (probeGate) => h.el("span").children(`${probeGate.answer}:${probeGate.key}`),
    }),
});

/** A headless component whose parts need only its Model and props, as `Story.parts` builds them. */
const ModelGate = Component.define({
  name: "ModelGate",
  model: Schema.Number,
  message: Nothing,
  props: Schema.Struct({ label: Schema.String }),
}).make({
  init: () => 3,
  update: ($) => $.model,
  parts: (p, model) => ({ text: `${p.props.label}=${model}` }),
});

describe("a headless component read through its consumer", () => {
  it.effect("a headless component's parts read its own query and reads, and the consumer's view renders them", () =>
    Effect.gen(function* () {
      const root = yield* TestHost.mount(GateConsumer, {});
      yield* TestHost.settle;
      assert.strictEqual(root.text(), "answer-a:k");
    }).pipe(
      Effect.scoped,
      Effect.provide(
        ProbeLayer.pipe(
          Layer.provideMerge(
            AtomRegistry.layerOptions({
              initialValues: [[subjectAtom, { key: "k", subject: Option.some(Redacted.make("subject-secret")) }]],
            }),
          ),
          Layer.provideMerge(TestHost.layer()),
        ),
      ),
    ),
  );

  it.effect("Story parts build a headless component's parts from a model and props alone", () =>
    Effect.sync(() => {
      assert.deepStrictEqual(Story.parts(ModelGate, { model: 7, props: { label: "gate" } }), { text: "gate=7" });
    }),
  );

  it.effect("Story parts of a headless component that reads shared state throw without a Scene's record", () =>
    Effect.sync(() => {
      assert.throws(() => Story.parts(ProbeGate, { model: 0, props: {} }));
    }),
  );
});

/** How many times each `Counted` fetcher ran, by id, so a re-fetch is a count that moves. */
const runs: Array<string> = [];

/** A query that counts its fetches and holds a short while, so an entry reads `waiting` while it refetches. */
class Counted extends Query.Service<Counted>()("smoke/Counted", {
  args: { id: Schema.String },
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

const CountedLayer = Counted.toLayer(({ id }) =>
  Effect.sync(() => runs.push(id)).pipe(Effect.andThen(Effect.sleep("10 millis")), Effect.as(`counted-${id}-${runs.length}`)),
);

/** A mutation that lists the query it changes: `invalidates` is a function of the args. */
class Bump extends Command.Service<Bump>()("smoke/Bump", { args: {}, invalidates: () => [Counted] }) {}

/** The control: a mutation that lists nothing. */
class Quiet extends Command.Service<Quiet>()("smoke/Quiet", { args: {} }) {}

const CommandLayers = Layer.mergeAll(
  Bump.toLayer(() => Effect.void),
  Quiet.toLayer(() => Effect.void),
);

const Pressed = UiSchema.TaggedEnum({ Bumped: {}, Quieted: {}, Next: {} });

/** Watches one `Counted` entry, and issues each mutation when its message arrives. */
const CountedPage = Component.define({
  name: "CountedPage",
  model: Schema.Number,
  message: Pressed,
  queries: { counted: { query: Counted, args: () => ({ id: "a" }) } },
}).make({
  init: () => 0,
  update: {
    Bumped: ($) => $.run(Bump.make({})),
    Quieted: ($) => $.run(Quiet.make({})),
    Next: ($) => $.model,
  },
  view: (h) => h.el("span").children(`counted=${h.queries.counted._tag}`),
});

const countedHost = Layer.mergeAll(CountedLayer, CommandLayers).pipe(Layer.provideMerge(TestHost.layer()));

/** Mounts `CountedPage`, lets its fetch settle, sends `message` and returns the fetches the page made in all. */
const fetchesAfter = (message: typeof Pressed.Type | undefined) =>
  Effect.gen(function* () {
    runs.length = 0;
    const root = yield* TestHost.mount(CountedPage, {});
    yield* TestClock.adjust("10 millis");
    yield* TestHost.settle;
    assert.strictEqual(runs.length, 1);
    if (message !== undefined) {
      root.send(message);
      yield* TestClock.adjust("10 millis");
      yield* TestHost.settle;
    }
    return runs.length;
  }).pipe(Effect.scoped, Effect.provide(countedHost));

describe("a Command.Service's invalidates", () => {
  it.effect("a Command.Service whose invalidates lists a query re-fetches the watched entries of that query", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* fetchesAfter(undefined), 1);
      assert.strictEqual(yield* fetchesAfter(Pressed.Bumped()), 2);
    }),
  );

  it.effect("a Command.Service that lists nothing re-fetches nothing", () =>
    Effect.gen(function* () {
      assert.strictEqual(yield* fetchesAfter(Pressed.Quieted()), 1);
    }),
  );

  it.effect("Query.invalidatesEntry answers true for a listed query under any args and false for a command that lists none", () =>
    Effect.sync(() => {
      assert.isTrue(Query.invalidatesEntry(Bump.make({}), Counted, { id: "a" }));
      assert.isTrue(Query.invalidatesEntry(Bump.make({}), Counted, { id: "another" }));
      assert.isFalse(Query.invalidatesEntry(Quiet.make({}), Counted, { id: "a" }));
      // The query listed is the query asked about: a different query is not covered.
      assert.isFalse(Query.invalidatesEntry(Bump.make({}), Probe, { id: "a" }));
    }),
  );
});

/** A query whose fetcher interrupts, as the binding's fetcher does for an entry asked for another subject. */
class Interrupting extends Query.Service<Interrupting>()("smoke/Interrupting", {
  args: {},
  success: Schema.String,
  error: Schema.Never,
  staleTime: "5 minutes",
}) {}

describe("a fetcher that interrupts", () => {
  it.effect("an Effect.interrupt in a fetcher is an interrupt alone and stores nothing under the entry", () =>
    Effect.gen(function* () {
      const exit = yield* Effect.exit(Interrupting.get({}));
      assert.isTrue(
        Exit.isFailure(exit) && Cause.hasInterrupts(exit.cause) && !Cause.hasFails(exit.cause) && !Cause.hasDies(exit.cause),
      );
      assert.isUndefined(yield* TestQuery.entry(Interrupting, {}));
    }).pipe(Effect.provide(Layer.merge(Interrupting.toLayer(() => Effect.interrupt), TestQuery.layer()))),
  );
});

/** Watches a `Counted` entry whose args follow the Model, with or without `dropPrevious`. */
const followers = (dropPrevious: boolean) =>
  Component.define({
    name: dropPrevious ? "DropsPrevious" : "KeepsPrevious",
    model: Schema.String,
    message: Pressed,
    queries: {
      counted: dropPrevious
        ? { query: Counted, args: ($: { readonly model: string }) => ({ id: $.model }), dropPrevious: true as const }
        : { query: Counted, args: ($: { readonly model: string }) => ({ id: $.model }) },
    },
  }).make({
    init: () => "a",
    update: { Bumped: ($) => $.model, Quieted: ($) => $.model, Next: () => "b" },
    view: (h) => h.el("span").children(`${h.queries.counted._tag}:${AsyncResult.isWaiting(h.queries.counted)}`),
  });

/** Mounts `page`, settles its first answer, moves its args and returns what it shows before the new answer lands. */
const afterArgsChange = (page: ReturnType<typeof followers>) =>
  Effect.gen(function* () {
    const root = yield* TestHost.mount(page, {});
    yield* TestHost.settle;
    yield* TestClock.adjust("10 millis");
    yield* TestHost.settle;
    assert.strictEqual(root.text(), "Success:false");
    root.send(Pressed.Next());
    yield* TestHost.settle;
    return root.text();
  }).pipe(Effect.scoped, Effect.provide(countedHost));

describe("a query entry whose args change", () => {
  it.effect("dropPrevious shows Initial under the new args, where without it the last Success is kept waiting", () =>
    Effect.gen(function* () {
      // The control first: without `dropPrevious` the old answer stays, waiting.
      assert.strictEqual(yield* afterArgsChange(followers(false)), "Success:true");
      assert.strictEqual(yield* afterArgsChange(followers(true)), "Initial:true");
    }),
  );
});

const AppRoute = Route.union({ Home: Route.make("/"), Away: Route.make("/away"), NotFound: Route.make("/*") });
const Nav = Router.navigable(AppRoute);
const Moved = UiSchema.TaggedEnum({ ChangedRoute: { route: AppRoute }, WentAway: {} });

/** Two queries beside each other, one `restore: false`, on the page `/`; the other route is a bare page. */
const RestoreApp = Component.define({
  name: "RestoreApp",
  props: Schema.Struct({ route: AppRoute }),
  model: Schema.Struct({ route: AppRoute }),
  message: Moved,
  queries: {
    kept: { query: Counted, args: () => ({ id: "kept" }) },
    left: { query: Counted, args: () => ({ id: "left" }), restore: false as const },
  },
}).make({
  init: ($) => ({ route: $.props.route }),
  update: ($, message) =>
    Moved.match(message, {
      ChangedRoute: ({ route }) => ({ route }),
      WentAway: () => $.run(Nav.Away.push().pipe(Command.asNoop)),
    }),
  subscriptions: ({ model }) => [Router.subscription(AppRoute, model.route, (route) => Moved.ChangedRoute({ route }))],
  view: (h) => h.el("span").children(`${h.queries.kept._tag},${h.queries.left._tag}`),
});

describe("a query entry's restore: false", () => {
  it.effect("keeps its result out of the history entry, where an entry without it is saved", () =>
    Effect.gen(function* () {
      const history = Router.memoryHistory("/");
      const layer = CountedLayer.pipe(
        Layer.provideMerge(Router.memory({ routes: AppRoute, history })),
        Layer.provideMerge(TestHost.layer()),
      );
      yield* Effect.gen(function* () {
        runs.length = 0;
        const root = yield* TestHost.mount(RestoreApp, Router.props(AppRoute));
        yield* TestHost.settle;
        yield* TestClock.adjust("10 millis");
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "Success,Success");
        root.send(Moved.WentAway());
        yield* TestHost.settle;
        history.go(-1);
        yield* TestHost.settle;
        const saved = JSON.stringify(history.current().state);
        // The control: the entry without `restore: false` is in the saved state, so the other's absence is its option.
        assert.include(saved, "counted-kept-");
        assert.notInclude(saved, "counted-left-");
      }).pipe(Effect.scoped, Effect.provide(layer));
    }),
  );
});

/** What a gate's registration relies on: a keyed Subscription's build is bound to its key's Scope. */
const subscriptionLog: Array<string> = [];

/** A service a Subscription's build reads with `Effect.serviceOption`, present or absent in the host. */
class Witness extends Context.Service<Witness, { readonly name: string }>()("smoke/Witness") {}

/**
 * A page whose one Subscription is keyed on the Model, and whose build acquires a resource it
 * releases when its key's Scope closes, logging each step with the optional service's name.
 */
const KeyedPage = Component.define({
  name: "KeyedPage",
  model: Schema.Number,
  message: Pressed,
}).make({
  init: () => 0,
  update: { Bumped: ($) => $.set($.model + 1), Quieted: ($) => $.model, Next: ($) => $.model },
  view: (h, model) => h.el("span").children(String(model)),
  subscriptions: ($) => [
    Subscription.make("smoke/keyed", $.model, (key) =>
      Stream.unwrap(
        Effect.gen(function* () {
          const witness = yield* Effect.serviceOption(Witness);
          const name = Option.match(witness, { onNone: () => "none", onSome: (found) => found.name });
          yield* Effect.acquireRelease(
            Effect.sync(() => subscriptionLog.push(`start ${key} ${name}`)),
            () => Effect.sync(() => subscriptionLog.push(`stop ${key}`)),
          );
          return Stream.never;
        }),
      ),
    ),
  ],
});

describe("a keyed Subscription", () => {
  it.effect("starts on mount, closes the old key before the new one starts, and closes with the component's Scope", () =>
    Effect.gen(function* () {
      subscriptionLog.length = 0;
      yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(KeyedPage, {});
        yield* TestHost.settle;
        assert.deepStrictEqual(subscriptionLog, ["start 0 none"]);
        root.send(Pressed.Bumped());
        yield* TestHost.settle;
        assert.deepStrictEqual(subscriptionLog, ["start 0 none", "stop 0", "start 1 none"]);
      }).pipe(Effect.scoped, Effect.provide(TestHost.layer()));
      assert.deepStrictEqual(subscriptionLog, ["start 0 none", "stop 0", "start 1 none", "stop 1"]);
    }),
  );

  it.effect("its build reads an optional service from the host with Effect.serviceOption", () =>
    Effect.gen(function* () {
      subscriptionLog.length = 0;
      yield* Effect.gen(function* () {
        yield* TestHost.mount(KeyedPage, {});
        yield* TestHost.settle;
      }).pipe(
        Effect.scoped,
        Effect.provide(Layer.provideMerge(Layer.succeed(Witness, { name: "present" }), TestHost.layer())),
      );
      assert.deepStrictEqual(subscriptionLog.slice(0, 1), ["start 0 present"]);
    }),
  );
});
