/**
 * A matrix session's snapshot and results built by hand, for the tests of what a view or the mount reads of one: nothing here
 * runs a matrix, so each state is as the test says.
 */
import * as HashMap from "effect/HashMap";
import { Allow, hasPermission, makeSubject, makeSubjectId, permission, role } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { CandidateSubject, Grant, MatrixCell, MatrixState, grantsOf } from "@qadi/devtools";
import type { MatrixEntry, MatrixResult } from "@qadi/devtools";
import type { MatrixDraft, MatrixSnapshot } from "../../src/state/AccessView.ts";

export const mayRead: Policy = hasPermission(permission("doc", "read"));
export const editor = role({ name: "editor" });
export const alice = makeSubject({ id: "alice" });

export const noGrants = grantsOf(() => Grant.NotGranted());

export const draft: MatrixDraft = { policy: undefined, typed: [], off: [], actions: ["read"], resources: [{ id: "doc-1" }], directory: true };

export const options = (live: boolean, snapshot: boolean) =>
  [
    { id: "Fixtures", enabled: true, why: "Every port answers its fail-closed default." },
    { id: "Snapshot", enabled: snapshot, why: snapshot ? "The Simulator's capture." : "Take a snapshot with a live run in the Simulator first." },
    { id: "Live", enabled: live, why: live ? "The host's ports." : "The host gave no ports." },
  ] as const;

/** A snapshot of the session with a policy, a ready plan and nothing run; `change` overrides what a case is about. */
export const snapshotOf = (change: Partial<MatrixSnapshot> = {}): MatrixSnapshot => ({
  draft,
  policy: mayRead,
  candidates: { candidates: [CandidateSubject.Role({ role: editor })], omitted: 0 },
  form: {
    policies: ["docsRead"],
    inline: undefined,
    typedFields: [],
    choices: [
      { key: "Role:role:editor", candidate: CandidateSubject.Role({ role: editor }), on: true },
      { key: "NoRole:no-role", candidate: CandidateSubject.NoRole(), on: false },
    ],
  },
  plan: { _tag: "Ready", candidates: 2, actions: 1, resources: 1, cells: 2, causesIO: false, ports: 0, maxPortCalls: 0 },
  about: { source: { _tag: "Fixtures" }, chosen: false, withDirectory: false },
  source: { choice: undefined, chosen: "Fixtures", options: options(false, false), capturedAt: undefined },
  directory: { _tag: "NotLoaded" },
  directoryOffered: false,
  state: MatrixState.Idle(),
  ...change,
});

export const entry = (cell: MatrixCell, at = 0): MatrixEntry => ({ candidate: CandidateSubject.Typed({ subject: alice }), action: "read", resource: { id: `doc-${String(at)}` }, cell });
export const allow = MatrixCell.Allow({ fields: undefined, evaluationId: "e1", decision: new Allow({ evaluationId: "e1", subjectId: makeSubjectId("alice"), durationMillis: 1, trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] } }) });
export const failed = MatrixCell.Failed({ error: { _tag: "AttributeResolveError" } });
export const uncaptured = MatrixCell.NotCaptured({ port: "AttributeResolver" });

export const resultOf = (...cells: ReadonlyArray<MatrixCell>): MatrixResult => ({
  entries: cells.map((cell, at) => entry(cell, at)),
  measured: { question: { policy: mayRead, candidates: [], actions: ["read"], resources: [], source: { _tag: "Fixtures" }, faults: HashMap.empty() }, source: { _tag: "Fixtures" }, faults: HashMap.empty(), grants: noGrants, catalogueHash: 0, withDirectory: false, ranAt: 0 },
  completed: cells.every((cell) => cell._tag === "Allow"),
});

export const held = (result: MatrixResult) => MatrixState.Held({ result, stale: [], partial: undefined });
