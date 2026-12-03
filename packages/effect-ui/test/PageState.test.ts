/**
 * `readPageState` (BEH-QD-896): a server page's state is adopted whole or discarded whole.
 *
 * The state under test is a real server render's, from `Renderer.prerender` under `TestHost` in the
 * server role, edited as text where a test needs a payload the server would never write.
 */
import { assert, describe, it } from "@effect/vitest";
import { EvaluationServicesNone } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Layer from "effect/Layer";
import * as Predicate from "effect/Predicate";
import * as Schema from "effect/Schema";
import * as AtomRegistry from "effect/reactivity/AtomRegistry";
import { Component, Query, Renderer } from "effect/ui";
import { TestHost } from "effect/ui/testing";
import { decisionLayer } from "../src/DecisionLayer.ts";
import { localEvaluation } from "../src/Evaluation.ts";
import { Can } from "../src/Gates.ts";
import { readPageState } from "../src/PageState.ts";
import { RecheckOnAdoption } from "../src/Recheck.ts";
import { subjectInitialValue } from "../src/Subject.ts";
import { alice, catalog, stateOf } from "./fixtures/Policies.ts";

const readDoc = catalog.ref("readDoc");
const adminOnly = catalog.ref("adminOnly");

/** A DOM-free page of two gates, an allow and a denial for alice, and the re-check component an app places once. */
const Page = Component.define({
  name: "StatePage",
  model: Schema.Number,
  message: Schema.Never,
}).make({
  init: () => 0,
  update: ($) => $.model,
  view: (h) =>
    h.el("div").children(
      RecheckOnAdoption(h, { props: {} }),
      Can(h, { key: "a", props: { policy: readDoc }, view: ({ render }) => h.el("i").children(render({ allowed: () => "a", denied: () => "-", pending: () => "…" }) ?? "") }),
      Can(h, { key: "b", props: { policy: adminOnly }, view: ({ render }) => h.el("i").children(render({ allowed: () => "b", denied: () => "-", pending: () => "…" }) ?? "") }),
    ),
});

/** The state a server render of `Page` hands the client, for alice. */
const serverState = Effect.gen(function* () {
  const subject = yield* stateOf(alice);
  const layer = decisionLayer(catalog, { role: "server", evaluate: localEvaluation(EvaluationServicesNone) }).pipe(
    Layer.provideMerge(Query.layer()),
    Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(subject)] })),
    Layer.provideMerge(TestHost.layer()),
  );
  // A `TestHost` holds the render's fetches as tasks until `settle` drains them, so one runs beside it.
  return yield* Effect.gen(function* () {
    const rendering = yield* Effect.forkChild(Renderer.prerender(Page, {}));
    yield* Effect.yieldNow;
    yield* TestHost.settle;
    return (yield* Fiber.join(rendering)).state;
  }).pipe(Effect.scoped, Effect.provide(layer));
});

describe("readPageState", () => {
  it.effect("a server-rendered page's state is adopted", () =>
    Effect.gen(function* () {
      const state = yield* serverState;
      // The control: the page really shipped its two decisions and the re-check marker beside them.
      const shipped = state["~query"];
      assert.isTrue(Predicate.isObject(shipped));
      if (Predicate.isObject(shipped)) {
        assert.deepStrictEqual(Object.keys(shipped).sort(), ["qadi/Decision", "qadi/HydrationMarker"]);
        assert.lengthOf(Array.isArray(shipped["qadi/Decision"]) ? shipped["qadi/Decision"] : [], 2);
      }
      const reading = yield* readPageState(JSON.stringify(state));
      assert.strictEqual(reading._tag, "Adopt");
      if (reading._tag === "Adopt") assert.deepStrictEqual({ ...reading.state }, state);
    }),
  );
});
