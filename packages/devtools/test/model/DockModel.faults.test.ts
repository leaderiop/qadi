/**
 * The faults as a member of the dock model (ADR-QD-248, BEH-QD-1031, BEH-QD-1032, INV-QD-500, INV-QD-504, DVEXR-04): one store
 * that the matrix, who-can and the Simulator read and record, and that no evidence run reads.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as HashMap from "effect/HashMap";
import { makeSubject } from "@qadi/core";
import { matrixText } from "../../src/model/MatrixText.ts";
import { InjectedFault, PortFault } from "../../src/model/PortFaults.ts";
import { dockModelOf } from "../builtFeeds.ts";
import { askEdit, needsClearance, untilMatrix } from "../matrixFixtures.ts";
import type { Catalogue } from "../../src/model/Catalogue.ts";
import type { MatrixState } from "../../src/model/MatrixSession.ts";

const clearanceCatalogue: Catalogue = { policies: { clearance: needsClearance } };
const askAlice = { ...askEdit, typed: [makeSubject({ id: "alice" })], actions: ["read"] };

const held = (model: { readonly matrix: { readonly getSnapshot: () => { readonly state: MatrixState } } }) => {
  const { state } = model.matrix.getSnapshot();
  if (state._tag !== "Held") throw new Error(`expected Held, read ${state._tag}`);
  return state;
};

describe("a dock model's faults", () => {
  // The tracer: one armed fault reaches a matrix run through the one store, and the result says it ran under it.
  it.effect("a fault armed in the model fails the matrix's cells with the injected cause, and the result says it was measured under it", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({ catalogue: clearanceCatalogue });
      assert.isTrue(HashMap.isEmpty(model.faults.getSnapshot()));
      model.faults.arm("AttributeResolver", PortFault.Fail());
      model.matrix.setQuestion(askAlice);
      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");

      const state = held(model);
      const [entry] = state.result.entries;
      assert.strictEqual(entry?.cell._tag, "Failed");
      const error = entry?.cell._tag === "Failed" ? entry.cell.error : undefined;
      const cause = typeof error === "object" && error !== null && "cause" in error ? error.cause : undefined;
      const inner = Cause.isCause(cause) ? Cause.squash(cause) : cause;
      assert.instanceOf(inner, InjectedFault);
      assert.isTrue(HashMap.has(state.result.measured.faults, "AttributeResolver"));
      assert.match(matrixText.measuredUnder(state.result.measured), /, faults: AttributeResolver fails\.$/);
      assert.deepStrictEqual(state.stale, []);
      // The row the bounds report: one fixed row, never a collection.
      assert.deepStrictEqual(model.bounds.getSnapshot().faults, { _tag: "Fixed" });
    }));
});
