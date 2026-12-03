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
import * as Effect from "effect/Effect";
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
import * as AsyncResult from "effect/reactivity/AsyncResult";
import * as Atom from "effect/reactivity/Atom";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, Query, Renderer, UiAtom, UiSchema } from "effect/ui";
import { Story, TestHost } from "effect/ui/testing";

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
