/**
 * The permissions matrix (BEH-QD-1022, BEH-QD-1023, BEH-QD-1024, DVEXR-01).
 *
 * A cell is a decision core made, so the tracer's claim is checked against core's own `evaluate` under the same subject and
 * the same sealed environment, and not against an expectation its author wrote down.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  currentSubjectLayer,
  evaluate,
  evaluationEnvironment,
  fixturePortsLayer,
  hasPermission,
  permission,
  role,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { CandidateSubject, subjectOf } from "../../src/model/Candidates.ts";
import { accessMatrix } from "../../src/model/Matrix.ts";
import type { MatrixOptions, MatrixQuestion } from "../../src/model/Matrix.ts";
import { Grant } from "../../src/model/Grants.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const mayEdit: Policy = hasPermission(permission("docs", "edit"));
const options: MatrixOptions = {
  catalogue: { roles: [editorRole] },
  grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted() },
};

describe("one cell end to end", () => {
  it.effect("is the decision core's evaluate makes for that candidate, action and resource, under the same seal", () =>
    Effect.gen(function* () {
      const candidate = CandidateSubject.Role({ role: editorRole });
      const doc = { id: "doc-1" };
      const question: MatrixQuestion = {
        policy: mayEdit,
        candidates: [candidate],
        actions: ["edit"],
        resources: [doc],
        source: fixtures,
      };

      const result = yield* accessMatrix(question, options);
      assert.strictEqual(result.entries.length, 1);
      const entry = result.entries[0];
      if (entry === undefined) return assert.fail("the matrix answered no entry");
      assert.strictEqual(entry.cell._tag, "Allow");

      // The reference: `evaluate` for the same subject, action and resource, in an environment sealed the same way.
      const reference = yield* evaluate(mayEdit, { action: "edit", resource: doc }).pipe(
        Effect.provide(
          Layer.merge(
            currentSubjectLayer(subjectOf(candidate)),
            evaluationEnvironment({ ports: fixturePortsLayer({}), idPrefix: "ref", clock: Layer.empty, shadow: "sealed" }),
          ),
        ),
      );
      if (entry.cell._tag !== "Allow") return assert.fail("the cell was not an allow");
      assert.strictEqual(entry.cell.decision._tag, reference._tag);
      assert.deepStrictEqual(entry.cell.decision.trace.reason, reference.trace.reason);
      assert.deepStrictEqual(entry.cell.fields, reference._tag === "Allow" ? reference.visibleFields : "denied");
      assert.isTrue(result.completed);
    }),
  );
});
