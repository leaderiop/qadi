/**
 * Who can (BEH-QD-1026, BEH-QD-1029, DVEXR-02).
 *
 * A row is a decision core's `decideSubjects` made, so the tracer's claim is checked against core's own `evaluate` under the
 * same subject and the same sealed environment, and not against an expectation its author wrote down. The rest pins the three
 * lists, the limits, the plan before the run, the chunking and the interruption.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  anyOf,
  currentSubjectLayer,
  evaluate,
  evaluationEnvironment,
  fixturePortsLayer,
  fromRoles,
  hasRelationship,
  hasRole,
  makeSubject,
  permission,
  role,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { CandidateSubject, subjectOf } from "../../src/model/Candidates.ts";
import { Grant } from "../../src/model/Grants.ts";
import { whoCan } from "../../src/model/WhoCan.ts";
import type { WhoCanOptions, WhoCanQuestion } from "../../src/model/WhoCan.ts";
import { fixtures } from "../../src/model/SimulationSource.ts";

const editorRole = role({ name: "editor", permissions: [permission("docs", "edit")] });
const editsOrAuthors: Policy = anyOf([hasRole("editor"), hasRelationship("author-of")]);
const options: WhoCanOptions = {
  catalogue: { roles: [editorRole] },
  grants: { remedies: Grant.NotGranted(), whoCan: Grant.NotGranted() },
};

const alice = CandidateSubject.Typed({ subject: fromRoles({ id: "alice", roles: [editorRole] }) });
const bob = CandidateSubject.Typed({ subject: makeSubject({ id: "bob" }) });

const questionOf = (parts: Partial<WhoCanQuestion>): WhoCanQuestion => ({
  policy: editsOrAuthors,
  action: "edit",
  resource: { id: "doc-1" },
  candidates: [alice, bob],
  source: fixtures,
  ...parts,
});

describe("two candidates end to end", () => {
  it.effect("one is allowed with its way in and one is denied with its closest branch, each as evaluate decides it", () =>
    Effect.gen(function* () {
      const answer = yield* whoCan(questionOf({}), options);

      assert.deepStrictEqual(
        answer.allowed.map((row) => subjectOf(row.candidate).id),
        ["alice"],
      );
      assert.deepStrictEqual(
        answer.denied.map((row) => subjectOf(row.candidate).id),
        ["bob"],
      );
      assert.deepStrictEqual(answer.failed, []);
      assert.isTrue(answer.completed);

      // The way in runs from the root to the role node that allowed.
      assert.deepStrictEqual(answer.allowed[0]?.path, ["any of", "editor"]);

      // The closest branch is the first the denial's ranking holds.
      const closest = answer.denied[0]?.closest;
      assert.strictEqual(closest?.rank, 1);
      assert.strictEqual(closest?.path, "$.0");
      assert.strictEqual(closest?.label, "editor");

      // The reference: `evaluate` for the same subjects, in an environment sealed the same way.
      for (const [row, candidate] of [
        [answer.allowed[0], alice],
        [answer.denied[0], bob],
      ] as const) {
        const reference = yield* evaluate(editsOrAuthors, { action: "edit", resource: { id: "doc-1" } }).pipe(
          Effect.provide(
            Layer.merge(
              currentSubjectLayer(subjectOf(candidate)),
              evaluationEnvironment({ ports: fixturePortsLayer({}), idPrefix: "ref", clock: Layer.empty, shadow: "sealed" }),
            ),
          ),
        );
        assert.strictEqual(row?.decision._tag, reference._tag);
        assert.deepStrictEqual(row?.decision.trace, reference.trace);
      }
    }),
  );
});
