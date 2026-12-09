/**
 * The candidate subjects the dock asks about (BEH-QD-1020, BEH-QD-1021, DVEXR-02).
 *
 * A role candidate is checked through core's `evaluate`, because the claim is that the dock asks core about a subject
 * holding exactly that role: a hand-built expectation would prove only what its author assumed `fromRoles` does.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  currentSubjectLayer,
  evaluate,
  EvaluationServicesNone,
  hasRole,
  permission,
  role,
} from "@qadi/core";
import type { Policy } from "@qadi/core";
import { candidatesOf, CandidateSubject, subjectOf } from "../../src/model/Candidates.ts";

const reader = role({ name: "reader", permissions: [permission("doc", "read")] });
const editor = role({ name: "editor", permissions: [permission("doc", "write")], inherits: [reader] });
const catalogue = { roles: [editor, reader] };
const editorPolicy: Policy = hasRole("editor");

/** Whether core allows `policy` for the subject a candidate stands for. */
const allows = (candidate: CandidateSubject, policy: Policy) =>
  evaluate(policy).pipe(
    Effect.provide(Layer.mergeAll(currentSubjectLayer(subjectOf(candidate)), EvaluationServicesNone)),
    Effect.map((decision) => decision._tag === "Allow"),
  );

describe("a role candidate end to end", () => {
  it.effect("core allows exactly what the role grants", () =>
    Effect.gen(function* () {
      const { candidates } = candidatesOf({ catalogue });
      const [editorCandidate, readerCandidate, noRole] = candidates;
      if (editorCandidate === undefined || readerCandidate === undefined || noRole === undefined) {
        return assert.fail("the catalogue's two roles and no role were not made candidates");
      }

      assert.isTrue(yield* allows(editorCandidate, editorPolicy));
      assert.isFalse(yield* allows(readerCandidate, editorPolicy));
      assert.isFalse(yield* allows(noRole, editorPolicy));
      // The editor inherits the reader, as a real subject holding `editor` does.
      assert.isTrue(yield* allows(editorCandidate, hasRole("reader")));
    }),
  );

  it("a role candidate holds that role and its flattened permissions, and no role holds nothing", () => {
    const subject = subjectOf(CandidateSubject.Role({ role: editor }));
    assert.strictEqual(subject.id, "role:editor");
    assert.sameMembers([...subject.roles], ["editor", "reader"]);
    assert.sameMembers([...subject.permissions], ["doc:write", "doc:read"]);

    const none = subjectOf(CandidateSubject.NoRole());
    assert.strictEqual(none.id, "no-role");
    assert.strictEqual(none.roles.size, 0);
    assert.strictEqual(none.permissions.size, 0);
  });
});
