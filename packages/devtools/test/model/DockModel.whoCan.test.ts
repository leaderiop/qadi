/**
 * Who can as a member of the dock model (ADR-QD-248, BEH-QD-1026, BEH-QD-1030, INV-QD-498, DVEXR-02): the model's `whoCan` asks
 * the matrix's question over one action and one resource, holds the rows core's `decideSubjects` returned and says what they
 * add up to in `whoCanText`'s words, and exists only under the who-can grant.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { vi } from "vitest";
import { makeDockModel } from "../../src/model/DockModel.ts";
import { Grant } from "../../src/model/Grants.ts";
import { candidateKeyOf } from "../../src/model/MatrixSession.ts";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { WhoCanState } from "../../src/model/WhoCanSession.ts";
import { whoCanText } from "../../src/model/WhoCanText.ts";
import { askEdit, editCatalogue, untilWhoCan } from "../matrixFixtures.ts";
import { onlyWhoCan } from "../onlyWhoCan.ts";

// The runner, counted: `whoCan` is the one function that evaluates a candidate.
const runner = vi.hoisted(() => ({ calls: 0 }));
vi.mock("../../src/model/WhoCan.ts", async (importOriginal) => {
  const original = await importOriginal<typeof import("../../src/model/WhoCan.ts")>();
  return {
    ...original,
    whoCan: (...args: Parameters<typeof original.whoCan>) =>
      Effect.suspend(() => {
        runner.calls += 1;
        return original.whoCan(...args);
      }),
  };
});

/** The question of the matrix tests with the no-role subject left out: two candidates, one allowed `edit`. */
const askTwo = { ...askEdit, off: [candidateKeyOf(CandidateSubject.NoRole())] };

describe("a dock model's who can", () => {
  // The tracer: from a catalogue, the matrix's question and the grant to a held answer and its summary sentence.
  it.effect("under the grant, two candidates run to Held and the summary reads 1 of 2 candidates allowed, 1 denied.", () =>
    Effect.gen(function* () {
      runner.calls = 0;
      const model = yield* makeDockModel();
      model.configure({ catalogue: editCatalogue, grants: onlyWhoCan(Grant.Granted()) });
      model.matrix.setQuestion(askTwo);
      const before = model.whoCan.getSnapshot();
      assert.isTrue(before.offered);
      assert.strictEqual(before.state._tag, "Idle");
      assert.strictEqual(before.action, "edit");
      assert.deepStrictEqual(before.resource, { id: "doc-1" });
      assert.strictEqual(before.plan?._tag === "Ready" ? before.plan.candidates : undefined, 2);

      model.whoCan.run();
      yield* untilWhoCan(model, ({ state }) => state._tag === "Held");
      const { state } = model.whoCan.getSnapshot();
      if (!WhoCanState.$is("Held")(state)) throw new Error(`expected Held, read ${state._tag}`);
      assert.strictEqual(state.answer.allowed.length, 1);
      assert.strictEqual(state.answer.denied.length, 1);
      assert.strictEqual(state.answer.completed, true);
      assert.deepStrictEqual(state.stale, []);
      assert.strictEqual(whoCanText.summary(state.answer), "1 of 2 candidates allowed, 1 denied.");
      assert.strictEqual(runner.calls, 1);
      // The row the bounds report is the rows held, against the candidate bound.
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 2 });
    }));

  it.effect("without the grant, run leaves Idle, the runner is called zero times and the store holds no result", () =>
    Effect.gen(function* () {
      runner.calls = 0;
      const model = yield* makeDockModel();
      model.configure({ catalogue: editCatalogue });
      model.matrix.setQuestion(askTwo);
      const absent = model.whoCan.getSnapshot();
      assert.isFalse(absent.offered);
      assert.strictEqual(absent.plan, undefined);

      model.whoCan.run();
      yield* Effect.yieldNow;
      assert.strictEqual(model.whoCan.getSnapshot().state._tag, "Idle");
      assert.strictEqual(model.whoCan.getSnapshot(), absent);
      assert.strictEqual(runner.calls, 0);
      assert.deepStrictEqual(model.bounds.getSnapshot().whoCan, { _tag: "Ring", capacity: 200, occupancy: 0 });
    }));
});
