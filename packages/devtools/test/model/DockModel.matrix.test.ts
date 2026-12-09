/**
 * The matrix as a member of the dock model (ADR-QD-248, BEH-QD-1022, DVEXR-01): the model's `matrix` asks the
 * question the viewer wrote of the catalogue's candidates, holds the cells core's `decideEach` returned and says
 * what they add up to in `matrixText`'s words.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import { hasPermission, permission, role } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { makeDockModel } from "../../src/model/DockModel.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import { CandidateSubject } from "../../src/model/Candidates.ts";
import { candidateKeyOf, EMPTY_DRAFT } from "../../src/model/MatrixSession.ts";
import type { MatrixSnapshot } from "../../src/model/MatrixSession.ts";
import { matrixText } from "../../src/model/MatrixText.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit"), permission("docs", "read")] });
const readerRole = role({ name: "reader", permissions: [permission("docs", "read")] });
const mayEdit: Policy = hasPermission(permission("docs", "edit"));

/** Resumes once the matrix satisfies `done`: at once when it does, else on the notification that makes it so. */
export const untilMatrix = (model: DockModel, done: (snapshot: MatrixSnapshot) => boolean) =>
  Effect.callback<void>((resume) => {
    if (done(model.matrix.getSnapshot())) {
      resume(Effect.void);
      return;
    }
    const off = model.matrix.subscribe(() => {
      if (!done(model.matrix.getSnapshot())) return;
      off();
      resume(Effect.void);
    });
    return Effect.sync(off);
  });

describe("a dock model's matrix", () => {
  // The tracer: from a catalogue and a written question to a held result and its summary sentence.
  it.effect("two roles asked one action on one resource: the run holds two cells and the summary reads 1 allowed, 1 denied", () =>
    Effect.gen(function* () {
      const model = yield* makeDockModel();
      model.configure({ catalogue: { policies: { docsEdit: mayEdit }, roles: [editorRole, readerRole] } });
      assert.strictEqual(model.matrix.getSnapshot().state._tag, "Idle");
      assert.strictEqual(model.matrix.getSnapshot().plan?._tag, "NotReady");

      // The catalogue's roles and the no-role subject are the candidates; this question leaves the no-role subject out.
      model.matrix.setQuestion({
        ...EMPTY_DRAFT,
        off: [candidateKeyOf(CandidateSubject.NoRole())],
        actions: ["edit"],
        resources: [{ id: "doc-1" }],
      });
      const planned = model.matrix.getSnapshot().plan;
      assert.strictEqual(planned?._tag === "Ready" ? planned.cells : undefined, 2);

      model.matrix.run();
      yield* untilMatrix(model, ({ state }) => state._tag === "Held");
      const { state } = model.matrix.getSnapshot();
      if (state._tag !== "Held") throw new Error(`expected Held, read ${state._tag}`);
      assert.strictEqual(state.result.entries.length, 2);
      assert.strictEqual(state.result.completed, true);
      assert.strictEqual(matrixText.summary(state.result), "2 cells: 1 allowed, 1 denied.");
      // The row the bounds report is the cells held, not the plan's count.
      assert.deepStrictEqual(model.bounds.getSnapshot().matrix, { _tag: "Ring", capacity: 2000, occupancy: 2 });
      assert.deepStrictEqual(model.bounds.getSnapshot().candidates, { _tag: "Ring", capacity: 200, occupancy: 2 });
    }));
});
