/**
 * The timeline diff: the questions whose decision changed between two log points, keyed so a
 * redeploy is the same question (DVEXP-05, ADR-QD-246).
 *
 * Every timeline here is folded by `ingestAll` from records a sink could have delivered, and the
 * two points are the `entryKey`s of its entries, as the island marks them.
 */
import { assert, describe, it } from "@effect/vitest";
import { Decided, DecisionRecord, hasRole, makeSubjectId, StoredRecord } from "@qadi/core";
import type { Policy } from "@qadi/core";
import { DropTotal } from "../../src/model/DropLedger.ts";
import { emptyTimeline, entryKey, ingestAll } from "../../src/model/Timeline.ts";
import type { Timeline } from "../../src/model/Timeline.ts";
import { TimelineDiff, timelineDiff } from "../../src/model/TimelineDiff.ts";
import { allow, deny, readPolicy } from "../helpers.ts";

const NO_DROPS = DropTotal.Exact({ count: 0 });

/** The editors' policy: a second, different policy under the same declared name. */
const editorPolicy: Policy = hasRole("editor");

/** One decision record with the fields a question key reads, which `decisionRecord` does not set all of. */
const record = (options: {
  readonly evaluationId: string;
  readonly at: number;
  readonly decision: Decided["decision"];
  readonly policy?: Policy;
  readonly policyRef?: string;
  readonly subjectId?: string;
  readonly action?: string;
  readonly resource?: Record<string, unknown>;
  readonly environment?: string;
}): StoredRecord =>
  new StoredRecord({
    environment: options.environment ?? "Server",
    record: new DecisionRecord({
      evaluationId: options.evaluationId,
      at: options.at,
      subjectId: makeSubjectId(options.subjectId ?? "alice"),
      policy: options.policy ?? readPolicy,
      action: options.action ?? "read",
      resource: options.resource ?? { id: "doc-1" },
      ...(options.policyRef === undefined ? {} : { policyRef: options.policyRef }),
      outcome: new Decided({ decision: options.decision }),
    }),
  });

const fold = (records: ReadonlyArray<StoredRecord>): Timeline => ingestAll(emptyTimeline(), records);

const keys = (timeline: Timeline, a: number, b: number): readonly [string, string] => {
  const first = timeline.entries[a];
  const second = timeline.entries[b];
  if (first === undefined || second === undefined) throw new Error("the timeline is shorter than the test says");
  return [entryKey(first), entryKey(second)];
};

const diffOf = (timeline: Timeline, a: number, b: number): Extract<TimelineDiff, { readonly _tag: "Diff" }> => {
  const [first, second] = keys(timeline, a, b);
  const diff = timelineDiff(timeline, first, second, NO_DROPS);
  if (diff._tag !== "Diff") throw new Error(`expected a Diff, got ${diff._tag}`);
  return diff;
};

describe("timelineDiff: one changed question", () => {
  it("names a redeploy that turned a deny into an allow as one question under two policy refs", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, decision: deny({ evaluationId: "e-1" }), policyRef: "docs#h1" }),
      record({
        evaluationId: "e-2",
        at: 200,
        decision: allow({ evaluationId: "e-2" }),
        policy: editorPolicy,
        policyRef: "docs#h2",
      }),
    ]);

    const diff = diffOf(timeline, 0, 1);

    assert.strictEqual(diff.earlier, "A");
    assert.strictEqual(diff.changed.length, 1);
    const [row] = diff.changed;
    assert.strictEqual(row?.kind, "verdict");
    assert.strictEqual(row?.before, "Deny");
    assert.strictEqual(row?.after, "Allow");
    assert.strictEqual(row?.subjectId, "alice");
    assert.strictEqual(row?.action, "read");
    assert.strictEqual(row?.resource, "doc-1");
    assert.strictEqual(row?.policyName, "docs");
    assert.deepStrictEqual(row?.comparison, { _tag: "PolicyChanged", from: "docs#h1", to: "docs#h2" });
    assert.strictEqual(diff.firstAskedAfter, 0);
    assert.strictEqual(diff.unkeyable, 0);
    assert.strictEqual(diff.omitted, 0);
  });
});
