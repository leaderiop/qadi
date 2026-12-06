/**
 * A mounted `Can` or `Cannot` registers in the core registry `decisionLayer({ gates })` is handed
 * (ADR-QD-240, DVMOD-06): once, with the state it renders, and not past its unmount.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, GatePolicy, gateWriterFor, makeGateRegistry } from "@qadi/core";
import type { GateInstance, GateRegistry } from "@qadi/core";
import { makeSeededAllow } from "@qadi/testing";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, UiSchema } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import type { DecisionLayerOptions } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import type { DecisionEvaluation } from "../src/Evaluation.ts";
import { gateRegistration } from "../src/GateRegistration.ts";
import { Can, Cannot } from "../src/Gates.ts";
import { StartupRecheck } from "../src/Recheck.ts";
import { SetSubject, subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, bob, catalog, stateOf } from "./fixtures/Policies.ts";

/** The binding's layer over the fixture catalog, handed `gates` (or none), for a client or a server render. */
const host = (
  state: SubjectState,
  gates: GateRegistry | undefined,
  role: "client" | "server" = "client",
  evaluate: DecisionEvaluation<Scope.Scope> = localEvaluation(EvaluationServicesNone),
) =>
  decisionLayer(catalog, { role, evaluate, gates } satisfies DecisionLayerOptions<Scope.Scope>).pipe(
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
    Layer.provideMerge(TestHost.layer()),
  );

/** A DOM-free page placing one `Can` for `readDoc`. */
const canPage = Component.define({ name: "CanPage", model: Schema.Number, message: Schema.Never }).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    Can(h, {
      props: { policy: catalog.ref("readDoc") },
      view: ({ render }) => h.el("span").children(render({ allowed: () => "edit", pending: () => "…" }) ?? ""),
    }),
});

/** The fields of an instance a test compares, without its id. */
const fieldsOf = (instance: GateInstance) => ({
  binding: instance.binding,
  kind: instance.kind,
  policy: instance.policy,
  resource: instance.resource,
  state: instance.state,
  decisionId: instance.decisionId,
  element: instance.element,
});

describe("a gate registering in a core registry", () => {
  it.effect("ADR-QD-240: one mounted Can registers once with the fields it renders, and leaves when unmounted", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const during = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(canPage, {});
        yield* TestHost.settle;
        assert.strictEqual(root.text(), "edit");
        return gates.instances();
      }).pipe(Effect.scoped, Effect.provide(host(state, gates)));
      assert.strictEqual(during.length, 1);
      // The gate renders a seed of its own evaluation, so its id is that evaluation's generated one.
      assert.isString(during[0]?.decisionId);
      assert.deepStrictEqual(during.map(fieldsOf), [
        {
          binding: "effect-ui",
          kind: "Can",
          policy: { _tag: "Ref", ref: catalog.ref("readDoc") },
          resource: undefined,
          state: "Allowed",
          decisionId: during[0]?.decisionId,
          element: undefined,
        },
      ]);
      assert.deepStrictEqual(gates.instances(), []);
    }),
  );

  it.effect("DVMOD-06: a Cannot registers with kind Cannot", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const page = Component.define({ name: "CannotPage", model: Schema.Number, message: Schema.Never }).make({
        init: () => 0,
        update: ($) => $.model,
        view: (h) =>
          Cannot(h, {
            props: { policy: catalog.ref("adminOnly") },
            view: ({ render }) => h.el("span").children(render({ denied: () => "no" }) ?? ""),
          }),
      });
      const kinds = yield* Effect.gen(function* () {
        yield* TestHost.mount(page, {});
        yield* TestHost.settle;
        return gates.instances().map((instance) => [instance.kind, instance.state]);
      }).pipe(Effect.scoped, Effect.provide(host(state, gates)));
      assert.deepStrictEqual(kinds, [["Cannot", "Denied"]]);
    }),
  );
});

/** What the page below is told: re-render with the same gate props, or switch to another subject. */
const Moves = UiSchema.TaggedEnum({ Bumped: {}, Switched: {} });

/** A page placing one `Can` for `readDoc`, whose own Model moves and which can switch the subject to `next`. */
const movingPage = (next: NonNullable<SubjectState>) =>
  Component.define({ name: "MovingPage", model: Schema.Number, message: Moves }).make({
    init: () => 0,
    update: { Bumped: ($) => $.set($.model + 1), Switched: ($) => $.run(SetSubject.make(next)) },
    view: (h, model) =>
      h.el("div").children(
        h.el("b").children(String(model)),
        Can(h, {
          props: { policy: catalog.ref("readDoc") },
          view: ({ render }) =>
            h.el("span").children(render({ allowed: () => "edit", denied: () => "read-only", pending: () => "…" }) ?? ""),
        }),
      ),
  });

/** The states a registry's instances hold now, in order. */
const statesOf = (gates: GateRegistry) => gates.instances().map((instance) => instance.state);

describe("a gate's registration over its life", () => {
  it.effect("ADR-QD-240: a gate whose decision moves from Pending to Allowed updates its registered state", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const latch = yield* Deferred.make<void>();
      const held: DecisionEvaluation<never> = Effect.succeed((ask) =>
        Deferred.await(latch).pipe(Effect.as(makeSeededAllow({ subjectKey: ask.state.key }))),
      );
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(canPage, {});
        yield* TestHost.settle;
        const before = { text: root.text(), states: statesOf(gates) };
        yield* Deferred.succeed(latch, undefined);
        yield* TestHost.settle;
        return { before, after: { text: root.text(), states: statesOf(gates) } };
      }).pipe(Effect.scoped, Effect.provide(host(state, gates, "client", held)));
      assert.deepStrictEqual(seen, {
        before: { text: "…", states: ["Pending"] },
        after: { text: "edit", states: ["Allowed"] },
      });
    }),
  );

  it.effect("ADR-QD-240: a gate registers the state its render reads, though its start-up re-check has not answered", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      // The re-check never answers, so nothing but the mount itself can tell the gate which subject it reads.
      const unanswered = StartupRecheck.toLayer(() => Effect.never);
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(canPage, {});
        yield* TestHost.settle;
        return { text: root.text(), states: statesOf(gates) };
      }).pipe(Effect.scoped, Effect.provide(Layer.merge(host(state, gates), unanswered)));
      assert.deepStrictEqual(seen, { text: "edit", states: ["Allowed"] });
    }),
  );

  it.effect("ADR-QD-240: a re-render with an unchanged state registers once and writes no update", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const page = movingPage(state);
      const notified = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(page, {});
        yield* TestHost.settle;
        const first = gates.instances();
        assert.deepStrictEqual(statesOf(gates), ["Allowed"]);
        let notifications = 0;
        const stop = gates.subscribe(() => {
          notifications += 1;
        });
        root.send(Moves.Bumped());
        yield* TestHost.settle;
        stop();
        assert.strictEqual(root.text().startsWith("1"), true);
        // The registry's snapshot is the same array until it changes, so it never changed.
        assert.strictEqual(gates.instances(), first);
        return notifications;
      }).pipe(Effect.scoped, Effect.provide(host(state, gates)));
      assert.strictEqual(notified, 0);
    }),
  );

  it.effect("ADR-QD-240: a subject switch moves the registered state with what the gate renders", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const aliceState = yield* stateOf(alice);
      const bobState = yield* stateOf(bob);
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(movingPage(bobState), {});
        yield* TestHost.settle;
        const before = { text: root.text(), states: statesOf(gates) };
        root.send(Moves.Switched());
        yield* TestHost.settle;
        return { before, after: { text: root.text(), states: statesOf(gates) } };
      }).pipe(Effect.scoped, Effect.provide(host(aliceState, gates)));
      assert.deepStrictEqual(seen.before.states, ["Allowed"]);
      assert.deepStrictEqual(seen.after.states, ["Denied"]);
      assert.isTrue(seen.after.text.endsWith("read-only"));
    }),
  );
});

/** The decision ids a registry's instances hold now, in order. */
const idsOf = (gates: GateRegistry) => gates.instances().map((instance) => instance.decisionId);

/**
 * A page that registers one `Can`-shaped entry whose decision id is `e-` and its Model's count, in the
 * state `Allowed` throughout. A gate's own decisions are always seeds, whose id is a generated one,
 * so a fixed id's path is driven through `gateRegistration` itself.
 */
const idPage = Component.define({ name: "IdPage", model: Schema.Number, message: Moves }).make({
  init: () => 0,
  update: { Bumped: ($) => $.set($.model + 1), Switched: ($) => $.model },
  view: (h, model) => h.el("b").children(String(model)),
  subscriptions: ($) => [
    gateRegistration({
      kind: "Can",
      policy: catalog.ref("readDoc"),
      resource: undefined,
      state: "Allowed",
      decisionId: `e-${$.model}`,
    }),
  ],
});

describe("a gate's registered decision id (DVISL-07, ADR-QD-243)", () => {
  it.effect("a gate whose decision is a seed registers no decision id while pending and the seed's evaluation id once settled", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const latch = yield* Deferred.make<void>();
      const held: DecisionEvaluation<never> = Effect.succeed((ask) =>
        Deferred.await(latch).pipe(Effect.as(makeSeededAllow({ subjectKey: ask.state.key }))),
      );
      const seen = yield* Effect.gen(function* () {
        yield* TestHost.mount(canPage, {});
        yield* TestHost.settle;
        const before = { states: statesOf(gates), ids: idsOf(gates) };
        yield* Deferred.succeed(latch, undefined);
        yield* TestHost.settle;
        return { before, after: { states: statesOf(gates), ids: idsOf(gates) } };
      }).pipe(Effect.scoped, Effect.provide(host(state, gates, "client", held)));
      assert.deepStrictEqual(seen, {
        before: { states: ["Pending"], ids: [undefined] },
        after: { states: ["Allowed"], ids: ["seeded-allow"] },
      });
    }),
  );

  it.effect("an entry registers its decision id, and the same state with a new id is a re-registration carrying it", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(idPage, {});
        yield* TestHost.settle;
        const before = { states: statesOf(gates), ids: idsOf(gates) };
        root.send(Moves.Bumped());
        yield* TestHost.settle;
        return { before, after: { states: statesOf(gates), ids: idsOf(gates) } };
      }).pipe(Effect.scoped, Effect.provide(host(state, gates)));
      assert.deepStrictEqual(seen, {
        before: { states: ["Allowed"], ids: ["e-0"] },
        after: { states: ["Allowed"], ids: ["e-1"] },
      });
    }),
  );
});

describe("a gate with nothing to register in", () => {
  /** The text a page placing one `Can` renders once settled, and what a registry (if any) holds then. */
  const rendered = (layer: ReturnType<typeof host>) =>
    Effect.gen(function* () {
      const root = yield* TestHost.mount(canPage, {});
      yield* TestHost.settle;
      return root.text();
    }).pipe(Effect.scoped, Effect.provide(layer));

  it.effect("ADR-QD-240: with no gates option, with a registry that has no writer and under the server role the registry stays empty and the gate renders as before", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const built = makeGateRegistry();
      const handBuilt: GateRegistry = { instances: () => [], subscribe: () => () => undefined };
      assert.isUndefined(gateWriterFor(handBuilt));
      const texts = [
        yield* rendered(host(state, undefined)),
        yield* rendered(host(state, handBuilt)),
        yield* rendered(host(state, built, "server")),
      ];
      assert.deepStrictEqual(texts, ["edit", "edit", "edit"]);
      assert.deepStrictEqual(built.instances(), []);
      assert.deepStrictEqual(handBuilt.instances(), []);
    }),
  );
});

describe("a registry shared by several pages", () => {
  it.effect("ADR-QD-240: closing the page's scope unregisters every gate it mounted", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const two = Component.define({ name: "TwoGates", model: Schema.Number, message: Schema.Never }).make({
        init: () => 0,
        update: ($) => $.model,
        view: (h) =>
          h.el("div").children(
            Can(h, { key: "a", props: { policy: catalog.ref("readDoc") }, view: () => h.el("i") }),
            Cannot(h, { key: "b", props: { policy: catalog.ref("adminOnly") }, view: () => h.el("i") }),
          ),
      });
      const during = yield* Effect.gen(function* () {
        yield* TestHost.mount(two, {});
        yield* TestHost.settle;
        return gates.instances().map((instance) => instance.kind).sort();
      }).pipe(Effect.scoped, Effect.provide(host(state, gates)));
      assert.deepStrictEqual(during, ["Can", "Cannot"]);
      assert.deepStrictEqual(gates.instances(), []);
    }),
  );

  it.effect("ADR-QD-240: a handle's unregister after its entry is gone throws nothing and changes nothing", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const writer = gateWriterFor(gates);
      assert.isDefined(writer);
      if (writer === undefined) return;
      const handle = writer.register({
        id: "qadi-effect-ui-gate-1",
        binding: "effect-ui",
        kind: "Can",
        policy: GatePolicy.Ref({ ref: catalog.ref("readDoc") }),
        resource: undefined,
        state: "Allowed",
        decisionId: undefined,
        element: undefined,
      });
      handle.unregister();
      const after = gates.instances();
      let notifications = 0;
      gates.subscribe(() => {
        notifications += 1;
      });
      handle.unregister();
      assert.strictEqual(gates.instances(), after);
      assert.strictEqual(notifications, 0);
    }),
  );

  it.effect("ADR-QD-240: two pages built with two decisionLayers over one registry mint distinct ids, none a React useId form", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const writer = gateWriterFor(gates);
      assert.isDefined(writer);
      // A React guard in the same registry, with an id in React's form.
      writer?.register({
        id: ":r1:",
        binding: "react",
        kind: "useCan",
        policy: GatePolicy.Ref({ ref: catalog.ref("readDoc") }),
        resource: undefined,
        state: "Allowed",
        decisionId: undefined,
        element: undefined,
      });
      // Both pages are live at once, each over its own layer, so each layer's counter starts at one.
      const first = yield* Layer.build(host(state, gates));
      const second = yield* Layer.build(host(state, gates));
      yield* TestHost.mount(canPage, {}).pipe(Effect.provideContext(first));
      yield* TestHost.settle.pipe(Effect.provideContext(first));
      yield* TestHost.mount(canPage, {}).pipe(Effect.provideContext(second));
      yield* TestHost.settle.pipe(Effect.provideContext(second));
      const live = gates.instances();
      const ours = live.filter((instance) => instance.binding === "effect-ui");
      assert.strictEqual(ours.length, 2);
      assert.strictEqual(new Set(live.map((instance) => instance.id)).size, live.length);
      assert.isTrue(ours.every((instance) => instance.id.startsWith("qadi-effect-ui-gate-")));
      // Each layer's counter started at one, so the registry told the live pair apart itself.
      assert.isTrue(ours.some((instance) => instance.id.includes("~")));
      assert.isFalse(ours.some((instance) => /^[:«]r/.test(instance.id)));
    }).pipe(Effect.scoped),
  );
});

/** A page placing one `Cannot` for `adminOnly`, which denies alice. */
const cannotPage = Component.define({ name: "CannotPageForServer", model: Schema.Number, message: Schema.Never }).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    Cannot(h, {
      props: { policy: catalog.ref("adminOnly") },
      view: ({ render }) => h.el("span").children(render({ denied: () => "no" }) ?? ""),
    }),
});

describe("an Effect UI gate is enumerable and not locatable (DVISL-07, ADR-QD-243)", () => {
  it.effect("a registered Can and Cannot hand the registry no element: the gate is headless and has no node of its own", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const elements = yield* Effect.gen(function* () {
        yield* TestHost.mount(canPage, {});
        yield* TestHost.mount(cannotPage, {});
        yield* TestHost.settle;
        return gates.instances().map((instance) => [instance.kind, instance.element]);
      }).pipe(Effect.scoped, Effect.provide(host(state, gates)));
      assert.deepStrictEqual(elements, [
        ["Can", undefined],
        ["Cannot", undefined],
      ]);
    }),
  );

  it.effect("under the server role a Cannot registers nothing and renders as with no registry", () =>
    Effect.gen(function* () {
      const state = yield* stateOf(alice);
      const gates = makeGateRegistry();
      const text = (layer: ReturnType<typeof host>) =>
        Effect.gen(function* () {
          const root = yield* TestHost.mount(cannotPage, {});
          yield* TestHost.settle;
          return root.text();
        }).pipe(Effect.scoped, Effect.provide(layer));
      const served = yield* text(host(state, gates, "server"));
      const bare = yield* text(host(state, undefined));
      assert.strictEqual(served, bare);
      assert.deepStrictEqual(gates.instances(), []);
    }),
  );
});
