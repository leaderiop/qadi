/** Timeline builders for the island's state tests: records go through the model's own fold, so entry keys are the real ones. */
import {
  Allow,
  Decided,
  DecisionRecord,
  Deny,
  Failed,
  MissingResource,
  ObligationRecord,
  StoredRecord,
  hasPermission,
  makeSubjectId,
  permission,
} from "@qadi/core";
import { emptyTimeline, entryKey, ingestAll } from "@qadi/devtools";
import type { Resource } from "@qadi/core";
import type { Timeline } from "@qadi/devtools";

/** What a record's verdict is. */
export type Outcome = "allow" | "deny" | "fail";

const policy = hasPermission(permission("doc", "read"));
const trace = { policyTag: "HasPermission", allowed: true, children: [], obligations: [] } as const;
const denyTrace = { policyTag: "HasPermission", allowed: false, reason: "no", children: [], obligations: [] } as const;

const outcomeOf = (evaluationId: string, subjectId: string, outcome: Outcome) =>
  outcome === "fail"
    ? new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) })
    : new Decided({
        decision:
          outcome === "allow"
            ? new Allow({ evaluationId, subjectId: makeSubjectId(subjectId), durationMillis: 1, trace })
            : new Deny({ evaluationId, subjectId: makeSubjectId(subjectId), durationMillis: 1, trace: denyTrace }),
      });

/** What a record can say beyond its verdict: where it was decided, and the resource it was asked about. */
export interface StoredExtras {
  readonly environment?: string;
  readonly resource?: Resource;
  readonly action?: string;
}

/** One stored decision record: `at` orders it, `id` names it. */
export const stored = (
  id: string,
  at: number,
  outcome: Outcome = "allow",
  subjectId = "alice",
  extras: StoredExtras = {},
): StoredRecord =>
  new StoredRecord({
    environment: extras.environment ?? "Server",
    record: new DecisionRecord({
      evaluationId: id,
      at,
      subjectId: makeSubjectId(subjectId),
      policy,
      outcome: outcomeOf(id, subjectId, outcome),
      ...(extras.resource === undefined ? {} : { resource: extras.resource }),
      ...(extras.action === undefined ? {} : { action: extras.action }),
    }),
  });

/** `count` allowed records `e0 … e{count-1}` at times `0 … count-1`, folded into a timeline of that capacity or more. */
export const timelineOf = (count: number, capacity = Math.max(count, 1)): Timeline =>
  ingestAll(
    emptyTimeline({ capacity }),
    Array.from({ length: count }, (_, i) => stored(`e${i}`, i)),
  );

/** The entry keys of a timeline, oldest first. */
export const keysOf = (timeline: Timeline): ReadonlyArray<string> => timeline.entries.map(entryKey);

/** An obligation outcome whose decision never arrived: a record with no verdict. */
export const orphan = (id: string, at: number): StoredRecord =>
  new StoredRecord({
    environment: "Server",
    record: new ObligationRecord({ evaluationId: id, at, outcome: "Discharged", obligationIds: ["audit"] }),
  });
