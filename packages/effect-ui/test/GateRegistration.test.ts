/**
 * A mounted `Can` or `Cannot` registers in the core registry `decisionLayer({ gates })` is handed
 * (ADR-QD-240, DVMOD-06): once, with the state it renders, and not past its unmount.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, makeGateRegistry } from "@qadi/core";
import type { GateInstance, GateRegistry } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can, Cannot } from "../src/Gates.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import type { SubjectState } from "../src/Subject.ts";
import { alice, catalog, stateOf } from "./fixtures/Policies.ts";

/** The binding's layer over the fixture catalog, handed `gates` (or none), for a client or a server render. */
const host = (state: SubjectState, gates: GateRegistry | undefined, role: "client" | "server" = "client") =>
  decisionLayer(catalog, { role, evaluate: localEvaluation(EvaluationServicesNone), gates }).pipe(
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
      assert.deepStrictEqual(during.map(fieldsOf), [
        {
          binding: "effect-ui",
          kind: "Can",
          policy: { _tag: "Ref", ref: catalog.ref("readDoc") },
          resource: undefined,
          state: "Allowed",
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
