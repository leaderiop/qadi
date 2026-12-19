/**
 * The decision layer's sandbox seam outside development is absent (ADR-QD-248, INV-QD-501, T-126-14): the off module
 * registers nothing and answers no seam, and a client-role `decisionLayer({ gates })` built over it registers no seam
 * whoever asks, and answers its entries as it always did.
 *
 * `#sandbox` is mocked to the off module, as a production condition resolves it, so the decision layer under test is
 * the real one over the off seam. The live seam is tested in `SandboxSeam.test.ts`.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone, makeGateRegistry } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { build, sandboxSeamLayer, sandboxSeamOf as offSeamOf } from "../src/SandboxSeamOff.ts";
import { SandboxOverrides } from "../src/SandboxSeam.ts";
import { sandboxSeamOf } from "../src/SandboxReach.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import { vi } from "vitest";
import { alice, catalog, stateOf } from "./fixtures/Policies.ts";

vi.mock("#sandbox", async () => await import("../src/SandboxSeamOff.ts"));

/** A page placing one `Can` for `readDoc`. */
const page = Component.define({ name: "OffPage", model: Schema.Number, message: Schema.Never }).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    Can(h, {
      props: { policy: catalog.ref("readDoc") },
      view: ({ render }) => h.el("span").children(render({ allowed: () => "allowed", pending: () => "…" }) ?? ""),
    }),
});

describe("the off sandbox seam", () => {
  it("is the off build and answers no seam for any registry", () => {
    assert.strictEqual(build, "off");
    assert.isUndefined(offSeamOf(makeGateRegistry()));
  });

  it.effect("its layer provides no override service", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const provided = yield* Effect.serviceOption(SandboxOverrides).pipe(
        Effect.provide(sandboxSeamLayer(gates).pipe(Layer.provideMerge(AtomRegistry.layer))),
      );
      assert.isTrue(Option.isNone(provided));
    }),
  );

  it.effect("a client-role decision layer with gates registers no seam, and its gates are answered as they were", () =>
    Effect.gen(function* () {
      const gates = makeGateRegistry();
      const state = yield* stateOf(alice);
      const seen = yield* Effect.gen(function* () {
        const root = yield* TestHost.mount(page, {});
        yield* TestHost.settle;
        return { seam: sandboxSeamOf(gates), text: root.text(), instances: gates.instances().length };
      }).pipe(
        Effect.scoped,
        Effect.provide(
          decisionLayer(catalog, { role: "client", evaluate: localEvaluation(EvaluationServicesNone), gates }).pipe(
            Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })),
            Layer.provideMerge(TestHost.layer()),
          ),
        ),
      );
      assert.isUndefined(seen.seam);
      assert.strictEqual(seen.text, "allowed");
      assert.strictEqual(seen.instances, 1);
    }),
  );
});
