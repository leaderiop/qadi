/**
 * A held matrix result built by hand, consistent with the projections that read it: the question's candidates, actions and
 * resources are the ones its entries answer, in the order the model holds them, so `subjectsByActions` and `fieldsBySubjects`
 * read it as they read a real run. Nothing here evaluates: each cell is as the test says.
 */
import * as HashMap from "effect/HashMap";
import { Allow, Deny, hasPermission, makeSubject, makeSubjectId, obligation, permission, role } from "@qadi/core";
import type { Policy, Resource } from "@qadi/core";
import { CandidateSubject, Grant, MatrixCell, grantsOf } from "@qadi/devtools";
import type { MatrixEntry, MatrixResult } from "@qadi/devtools";

export const mayEdit: Policy = hasPermission(permission("docs", "edit"));
export const editor = role({ name: "editor", permissions: [permission("docs", "edit")] });
export const reader = role({ name: "reader", permissions: [permission("docs", "read")] });

export const editorCandidate = CandidateSubject.Role({ role: editor });
export const readerCandidate = CandidateSubject.Role({ role: reader });
export const noRoleCandidate = CandidateSubject.NoRole();
export const aliceCandidate = CandidateSubject.Typed({ subject: makeSubject({ id: "alice" }) });

export const allowing = (evaluationId: string, visibleFields?: ReadonlyArray<string>, obligations: Allow["obligations"] = []): Allow =>
  new Allow({
    evaluationId,
    subjectId: makeSubjectId("alice"),
    durationMillis: 1,
    trace: { policyTag: "HasPermission", allowed: true, children: [], obligations, ...(visibleFields === undefined ? {} : { visibleFields }) },
  });

export const denying = (evaluationId: string): Deny =>
  new Deny({
    evaluationId,
    subjectId: makeSubjectId("alice"),
    durationMillis: 1,
    trace: { policyTag: "HasPermission", allowed: false, reason: "the subject does not hold docs:edit", children: [], obligations: [] },
  });

export const allowCell = (evaluationId = "e-allow", fields?: ReadonlyArray<string>): MatrixCell =>
  MatrixCell.Allow({ fields, evaluationId, decision: allowing(evaluationId, fields) });
export const owingCell = (evaluationId = "e-owing"): MatrixCell =>
  MatrixCell.AllowWithObligation({ fields: undefined, obligations: [obligation("audit-edit")], evaluationId, decision: allowing(evaluationId, undefined, [obligation("audit-edit")]) });
export const denyCell = (evaluationId = "e-deny"): MatrixCell => MatrixCell.Deny({ evaluationId, decision: denying(evaluationId) });
export const failedCell: MatrixCell = MatrixCell.Failed({ error: { _tag: "AttributeResolveError" } });
export const uncapturedCell: MatrixCell = MatrixCell.NotCaptured({ port: "AttributeResolver" });

export const doc1: Resource = { id: "doc-1" };
export const doc2: Resource = { id: "doc-2" };

/** What a held result asks about, and the cell each candidate, action and resource answers (a function of the three). */
export interface GridFixture {
  readonly candidates: ReadonlyArray<CandidateSubject>;
  readonly actions: ReadonlyArray<string>;
  readonly resources: ReadonlyArray<Resource>;
  readonly cell: (candidate: CandidateSubject, action: string, resource: Resource) => MatrixCell;
}

/** The held result of `fixture`: its entries in candidate, action, resource order, as the model holds them. */
export const resultOfGrid = ({ candidates, actions, resources, cell }: GridFixture): MatrixResult => {
  const entries: ReadonlyArray<MatrixEntry> = candidates.flatMap((candidate) =>
    actions.flatMap((action) => resources.map((resource) => ({ candidate, action, resource, cell: cell(candidate, action, resource) }))),
  );
  return {
    entries,
    measured: {
      question: { policy: mayEdit, candidates, actions, resources, source: { _tag: "Fixtures" }, faults: HashMap.empty() },
      source: { _tag: "Fixtures" },
      faults: HashMap.empty(),
      grants: grantsOf(() => Grant.NotGranted()),
      catalogueHash: 0,
      withDirectory: false,
      ranAt: 0,
    },
    completed: entries.every(({ cell: held }) => held._tag !== "Failed" && held._tag !== "NotCaptured"),
  };
};

/** Two roles by two actions on one resource: the editor is let in to both, the reader is denied `edit` and let in to `read`. */
export const twoByTwo = (): MatrixResult =>
  resultOfGrid({
    candidates: [editorCandidate, readerCandidate],
    actions: ["edit", "read"],
    resources: [doc1],
    cell: (candidate, action) => (candidate === readerCandidate && action === "edit" ? denyCell("e-reader-edit") : allowCell(`e-${action}`)),
  });
