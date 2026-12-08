/**
 * The timeline diff: the questions whose decision changed between two log points, keyed so a
 * redeploy is the same question (DVEXP-05, ADR-QD-246).
 *
 * Every timeline here is folded by `ingestAll` from records a sink could have delivered, and the
 * two points are the `entryKey`s of its entries, as the island marks them.
 */
import { assert, describe, it } from "@effect/vitest";
import * as FastCheck from "fast-check";
import {
  Decided,
  DecisionRecord,
  eq,
  Failed,
  hasAttribute,
  hasRole,
  literal,
  makeSubjectId,
  MissingResource,
  obligation,
  StoredRecord,
  Withheld,
} from "@qadi/core";
import type { Decision, DecisionRecordOutcome, Policy } from "@qadi/core";
import { DropTotal } from "../../src/model/DropLedger.ts";
import { emptyTimeline, entryKey, ingestAll } from "../../src/model/Timeline.ts";
import type { Timeline } from "../../src/model/Timeline.ts";
import {
  dropsBetween,
  TIMELINE_DIFF_BOUND,
  TimelineDiff,
  timelineDiff,
} from "../../src/model/TimelineDiff.ts";
import { allow, deny, obligationRecord, readPolicy } from "../helpers.ts";

const NO_DROPS = DropTotal.Exact({ count: 0 });

/** The editors' policy: a second, different policy under the same declared name. */
const editorPolicy: Policy = hasRole("editor");

const decided = (decision: Decision): DecisionRecordOutcome => new Decided({ decision });

/** One decision record with the fields a question key reads, which `decisionRecord` does not all set. */
const record = (options: {
  readonly evaluationId: string;
  readonly at: number;
  readonly outcome: DecisionRecordOutcome;
  readonly policy?: Policy;
  readonly policyRef?: string;
  readonly subjectId?: string;
  /** `null` is a record that names no action. */
  readonly action?: string | null;
  /** `null` is a record with no resource. */
  readonly resource?: Record<string, unknown> | null;
  readonly erased?: DecisionRecord["erased"];
  readonly environment?: string;
}): StoredRecord =>
  new StoredRecord({
    environment: options.environment ?? "Server",
    record: new DecisionRecord({
      evaluationId: options.evaluationId,
      at: options.at,
      subjectId: makeSubjectId(options.subjectId ?? "alice"),
      policy: options.policy ?? readPolicy,
      ...(options.action === null ? {} : { action: options.action ?? "read" }),
      ...(options.resource === null ? {} : { resource: options.resource ?? { id: "doc-1" } }),
      ...(options.policyRef === undefined ? {} : { policyRef: options.policyRef }),
      ...(options.erased === undefined ? {} : { erased: options.erased }),
      outcome: options.outcome,
    }),
  });

const fold = (records: ReadonlyArray<StoredRecord>): Timeline => ingestAll(emptyTimeline(), records);

const keys = (timeline: Timeline, a: number, b: number): readonly [string, string] => {
  const first = timeline.entries[a];
  const second = timeline.entries[b];
  if (first === undefined || second === undefined) throw new Error("the timeline is shorter than the test says");
  return [entryKey(first), entryKey(second)];
};

type Diff = Extract<TimelineDiff, { readonly _tag: "Diff" }>;

const diffOf = (timeline: Timeline, a: number, b: number): Diff => {
  const [first, second] = keys(timeline, a, b);
  const diff = timelineDiff(timeline, first, second, NO_DROPS);
  if (diff._tag !== "Diff") throw new Error(`expected a Diff, got ${diff._tag}`);
  return diff;
};

describe("timelineDiff: one changed question", () => {
  it("names a redeploy that turned a deny into an allow as one question under two policy refs", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), policyRef: "docs#h1" }),
      record({
        evaluationId: "e-2",
        at: 200,
        outcome: decided(allow({ evaluationId: "e-2" })),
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

describe("timelineDiff: what changed", () => {
  it("reads two allows with wider visible fields as a visibleFields change under the same policy", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1", visibleFields: ["title"] })) }),
      record({
        evaluationId: "e-2",
        at: 200,
        outcome: decided(allow({ evaluationId: "e-2", visibleFields: ["title", "body"] })),
      }),
    ]);

    const [row] = diffOf(timeline, 0, 1).changed;

    assert.strictEqual(row?.kind, "visibleFields");
    assert.strictEqual(row?.before, "Allow");
    assert.strictEqual(row?.after, "Allow");
    assert.deepStrictEqual(row?.comparison, { _tag: "SamePolicy", flipped: undefined });
  });

  it("reads all fields (undefined) against a narrower list as a visibleFields change", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1", visibleFields: undefined })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2", visibleFields: ["title"] })) }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).changed[0]?.kind, "visibleFields");
  });

  it("does not list two allows whose fields are the same set in another order", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1", visibleFields: ["title", "body"] })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2", visibleFields: ["body", "title"] })) }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).changed.length, 0);
  });

  it("reads a different set of duties as an obligations change, and the same set in another order as none", () => {
    const audit = obligation("audit", { level: 1 });
    const notify = obligation("notify", { channel: "mail" });
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1", obligations: [audit, notify] })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2", obligations: [notify, audit] })) }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(allow({ evaluationId: "e-3", obligations: [audit] })) }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).changed.length, 0);
    assert.strictEqual(diffOf(timeline, 1, 2).changed[0]?.kind, "obligations");
  });

  it("reads a duty with no canonical text as changed, against any other set and against itself", () => {
    // A function has no canonical text, so equality with it can never be shown: a change that cannot be ruled out is shown.
    const opaque = obligation("audit", { sink: () => 1 });
    const plain = obligation("audit", { level: 1 });
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1", obligations: [opaque] })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2", obligations: [plain] })) }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(allow({ evaluationId: "e-3", obligations: [plain] })) }),
      record({ evaluationId: "e-4", at: 400, outcome: decided(allow({ evaluationId: "e-4", obligations: [opaque] })) }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).changed[0]?.kind, "obligations");
    assert.strictEqual(diffOf(timeline, 2, 3).changed[0]?.kind, "obligations");
    assert.strictEqual(diffOf(timeline, 0, 3).changed[0]?.kind, "obligations");
    assert.strictEqual(diffOf(timeline, 1, 2).changed.length, 0);
  });

  it("skips an obligation outcome whose decision never arrived when it sits between the two points", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      obligationRecord({ evaluationId: "e-orphan", at: 150 }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })) }),
    ]);

    const diff = diffOf(timeline, 0, 2);

    assert.strictEqual(timeline.entries[1]?._tag, "TimelineOrphan");
    assert.strictEqual(diff.changed.length, 1);
    assert.strictEqual(diff.unkeyable, 0);
  });

  it("compares two policies with no content hash as two policies, never as one, even under one declared ref", () => {
    const unhashable: Policy = hasAttribute("tier", eq(literal(() => 1)));
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), policy: unhashable, policyRef: "docs#h1" }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), policy: unhashable, policyRef: "docs#h1" }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(deny({ evaluationId: "e-3" })), policy: readPolicy, policyRef: "docs#h2" }),
    ]);

    assert.deepStrictEqual(diffOf(timeline, 0, 1).changed[0]?.comparison, {
      _tag: "PolicyChanged",
      from: "docs#h1",
      to: "docs#h1",
    });
    assert.deepStrictEqual(diffOf(timeline, 1, 2).changed[0]?.comparison, {
      _tag: "PolicyChanged",
      from: "docs#h1",
      to: "docs#h2",
    });
  });

  it("reads a failed evaluation after a deny as Deny to Error, which is a change", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) }) }),
    ]);

    const [row] = diffOf(timeline, 0, 1).changed;

    assert.strictEqual(row?.kind, "verdict");
    assert.strictEqual(row?.before, "Deny");
    assert.strictEqual(row?.after, "Error");
  });

  it("reads a withheld record after a deny as Deny to Withheld", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: new Withheld({ kept: "Deny" }) }),
    ]);

    const [row] = diffOf(timeline, 0, 1).changed;

    assert.strictEqual(row?.kind, "verdict");
    assert.strictEqual(row?.before, "Deny");
    assert.strictEqual(row?.after, "Withheld");
  });

  it("does not list two denies that differ only in their reason", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(deny({ evaluationId: "e-2", reason: "another reason" })) }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).changed.length, 0);
  });

  it("names the node that flipped when both decisions are of one policy", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })) }),
    ]);

    const [row] = diffOf(timeline, 0, 1).changed;

    assert.strictEqual(row?.comparison._tag, "SamePolicy");
    assert.strictEqual(row?.comparison._tag === "SamePolicy" ? row.comparison.flipped?.path : undefined, "$");
    assert.strictEqual(
      row?.comparison._tag === "SamePolicy" ? row.comparison.flipped?.label : undefined,
      "doc:read",
    );
  });

  it("reads the later decision of a question, not the first one after the earlier point", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })) }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(deny({ evaluationId: "e-3" })) }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 2).changed.length, 0);
    assert.strictEqual(diffOf(timeline, 0, 1).changed.length, 1);
  });

  it("calls a policy no catalog names inline, and compares two records of it as one policy", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), policy: readPolicy }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), policy: readPolicy }),
    ]);

    const [row] = diffOf(timeline, 0, 1).changed;

    assert.strictEqual(row?.policyName, "inline");
    assert.strictEqual(row?.comparison._tag, "SamePolicy");
  });
});

describe("timelineDiff: what is one question", () => {
  it("does not compare two policies without a declared name that differ in content", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), policy: readPolicy }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), policy: editorPolicy }),
    ]);

    const diff = diffOf(timeline, 0, 1);

    assert.strictEqual(diff.changed.length, 0);
    assert.strictEqual(diff.firstAskedAfter, 1);
  });

  it("never compares a server record with a browser record of the same question", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), environment: "Server" }),
      record({ evaluationId: "e-1", at: 200, outcome: decided(allow({ evaluationId: "e-1" })), environment: "Browser" }),
    ]);

    const diff = diffOf(timeline, 0, 1);

    assert.strictEqual(diff.changed.length, 0);
    assert.strictEqual(diff.firstAskedAfter, 1);
  });

  it("states that the two points were asked in different environments when only the environment differs", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1" })), environment: "Server" }),
      record({ evaluationId: "e-1", at: 200, outcome: decided(deny({ evaluationId: "e-1" })), environment: "Client" }),
    ]);

    const diff = diffOf(timeline, 0, 1);
    const reversed = diffOf(timeline, 1, 0);

    assert.deepStrictEqual(diff.changed, []);
    assert.deepStrictEqual(diff.crossEnvironment, { a: "Server", b: "Client" });
    assert.deepStrictEqual(reversed.crossEnvironment, { a: "Client", b: "Server" });
  });

  it("states nothing for one environment, for another question, or for a point that could not be keyed", () => {
    const sameEnvironment = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(deny({ evaluationId: "e-2" })) }),
    ]);
    const anotherQuestion = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1" })), environment: "Server" }),
      record({
        evaluationId: "e-2",
        at: 200,
        outcome: decided(deny({ evaluationId: "e-2" })),
        environment: "Client",
        resource: { id: "doc-2" },
      }),
    ]);
    const erased = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(allow({ evaluationId: "e-1" })), environment: "Server" }),
      record({
        evaluationId: "e-2",
        at: 200,
        outcome: decided(deny({ evaluationId: "e-2" })),
        environment: "Client",
        erased: { resourceId: 1 },
      }),
    ]);

    assert.isUndefined(diffOf(sameEnvironment, 0, 1).crossEnvironment);
    assert.isUndefined(diffOf(anotherQuestion, 0, 1).crossEnvironment);
    assert.isUndefined(diffOf(erased, 0, 1).crossEnvironment);
  });

  it("does not compare another subject, action or resource", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), subjectId: "bob" }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(allow({ evaluationId: "e-3" })), action: "write" }),
      record({ evaluationId: "e-4", at: 400, outcome: decided(allow({ evaluationId: "e-4" })), resource: { id: "doc-2" } }),
    ]);

    const diff = diffOf(timeline, 0, 3);

    assert.strictEqual(diff.changed.length, 0);
    assert.strictEqual(diff.firstAskedAfter, 3);
  });

  it("keys a record with no action and no resource apart from one that names them", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), action: null, resource: null }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), action: null, resource: null }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(allow({ evaluationId: "e-3" })), action: "" }),
    ]);

    const diff = diffOf(timeline, 0, 2);

    assert.strictEqual(diff.changed.length, 1);
    assert.strictEqual(diff.changed[0]?.resource, "none");
    assert.strictEqual(diff.changed[0]?.action, undefined);
    assert.strictEqual(diff.firstAskedAfter, 1);
  });

  it("keys a resource with no id by its fields, whatever order they were written in", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), resource: { kind: "doc", owner: "alice" } }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), resource: { owner: "alice", kind: "doc" } }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(allow({ evaluationId: "e-3" })), resource: { owner: "bob", kind: "doc" } }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).changed.length, 1);
    assert.strictEqual(diffOf(timeline, 0, 2).changed.length, 1);
    assert.strictEqual(diffOf(timeline, 0, 2).firstAskedAfter, 1);
  });

  it("does not match a separator written inside one part to the boundary of another", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), subjectId: "a", action: "b|c" }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), subjectId: "a|b", action: "c" }),
    ]);

    const diff = diffOf(timeline, 0, 1);

    assert.strictEqual(diff.changed.length, 0);
    assert.strictEqual(diff.firstAskedAfter, 1);
  });
});

describe("timelineDiff: what the diff states of its own scope", () => {
  it("counts a key first decided after A and lists no row for it", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), resource: { id: "doc-1" } }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), resource: { id: "doc-2" } }),
    ]);

    const diff = diffOf(timeline, 0, 1);

    assert.strictEqual(diff.changed.length, 0);
    assert.strictEqual(diff.firstAskedAfter, 1);
  });

  it("counts two records whose resource id was erased as unkeyable and lists no row for them", () => {
    const erased = { resourceId: 1 };
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), resource: { id: "[erased]" }, erased }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), resource: { id: "[erased]" }, erased }),
    ]);

    const diff = diffOf(timeline, 0, 1);

    assert.strictEqual(diff.unkeyable, 2);
    assert.strictEqual(diff.changed.length, 0);
    assert.strictEqual(diff.firstAskedAfter, 0);
  });

  it("counts a totally erased record as unkeyable", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), resource: null, erased: { total: true } }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), resource: null, erased: { total: true } }),
    ]);

    const diff = diffOf(timeline, 0, 1);

    assert.strictEqual(diff.unkeyable, 2);
    assert.strictEqual(diff.changed.length, 0);
  });

  it("does not match a resource with fields erased and no id, but keys one that kept its id", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })), resource: { kind: "doc" }, erased: { resourceFields: 1 } }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })), resource: { kind: "doc" }, erased: { resourceFields: 1 } }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(deny({ evaluationId: "e-3" })), erased: { resourceFields: 1 } }),
      record({ evaluationId: "e-4", at: 400, outcome: decided(allow({ evaluationId: "e-4" })), erased: { resourceFields: 1 } }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).unkeyable, 2);
    assert.strictEqual(diffOf(timeline, 0, 1).changed.length, 0);
    assert.strictEqual(diffOf(timeline, 2, 3).changed.length, 1);
  });

  it("counts only the unkeyable records between the points", () => {
    const erased = { resourceId: 1 };
    const timeline = fold([
      record({ evaluationId: "e-0", at: 50, outcome: decided(deny({ evaluationId: "e-0" })), resource: { id: "[erased]" }, erased }),
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 150, outcome: decided(deny({ evaluationId: "e-2" })), resource: { id: "[erased]" }, erased }),
      record({ evaluationId: "e-3", at: 200, outcome: decided(allow({ evaluationId: "e-3" })) }),
      record({ evaluationId: "e-4", at: 250, outcome: decided(deny({ evaluationId: "e-4" })), resource: { id: "[erased]" }, erased }),
    ]);

    assert.strictEqual(diffOf(timeline, 1, 3).unkeyable, 1);
  });

  it("carries the drops the caller measured between the points", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })) }),
    ]);
    const [a, b] = keys(timeline, 0, 1);
    const dropped = DropTotal.AtLeast({ count: 3 });

    const diff = timelineDiff(timeline, a, b, dropped);

    assert.deepStrictEqual(diff._tag === "Diff" ? diff.dropped : undefined, dropped);
    assert.strictEqual(diff._tag === "Diff" ? diff.bound : undefined, TIMELINE_DIFF_BOUND);
  });

  it("answers PointEvicted for a point whose entry the bounded timeline no longer holds", () => {
    const records = [
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })) }),
      record({ evaluationId: "e-3", at: 300, outcome: decided(allow({ evaluationId: "e-3" })) }),
    ];
    const [oldest] = keys(fold(records), 0, 1);
    const bounded = ingestAll(emptyTimeline({ capacity: 2 }), records);
    const [kept] = keys(bounded, 0, 1);

    const first = timelineDiff(bounded, oldest, kept, NO_DROPS);
    const second = timelineDiff(bounded, kept, oldest, NO_DROPS);

    assert.deepStrictEqual(first, TimelineDiff.PointEvicted({ point: "A" }));
    assert.deepStrictEqual(second, TimelineDiff.PointEvicted({ point: "B" }));
  });

  it("answers SamePoint when both points name one entry", () => {
    const timeline = fold([record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) })]);
    const [key] = keys(timeline, 0, 0);

    assert.deepStrictEqual(timelineDiff(timeline, key, key, NO_DROPS), TimelineDiff.SamePoint());
  });

  it("orders the points by the timeline, whichever one was marked first", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 200, outcome: decided(allow({ evaluationId: "e-2" })) }),
    ]);

    const diff = diffOf(timeline, 1, 0);

    assert.strictEqual(diff.earlier, "B");
    assert.strictEqual(diff.changed[0]?.before, "Deny");
    assert.strictEqual(diff.changed[0]?.after, "Allow");
  });

  it("breaks a tie in time by timeline position, so two marks of one instant still have an earlier", () => {
    const timeline = fold([
      record({ evaluationId: "e-1", at: 100, outcome: decided(deny({ evaluationId: "e-1" })) }),
      record({ evaluationId: "e-2", at: 100, outcome: decided(allow({ evaluationId: "e-2" })) }),
    ]);

    assert.strictEqual(diffOf(timeline, 0, 1).earlier, "A");
    assert.strictEqual(diffOf(timeline, 1, 0).earlier, "B");
    assert.strictEqual(diffOf(timeline, 0, 1).changed.length, 1);
  });

  it("lists the first bound of 250 changed questions in timeline order and counts the rest as omitted", () => {
    const count = 250;
    const before = Array.from({ length: count }, (_, i) =>
      record({ evaluationId: `d-${i}`, at: i, outcome: decided(deny({ evaluationId: `d-${i}` })), resource: { id: `doc-${i}` } }),
    );
    const after = Array.from({ length: count }, (_, i) =>
      record({ evaluationId: `a-${i}`, at: 1_000 + i, outcome: decided(allow({ evaluationId: `a-${i}` })), resource: { id: `doc-${i}` } }),
    );
    const timeline = fold([...before, ...after]);

    const diff = diffOf(timeline, count - 1, 2 * count - 1);

    assert.strictEqual(diff.changed.length, 200);
    assert.strictEqual(diff.omitted, 50);
    assert.strictEqual(diff.bound, 200);
    assert.strictEqual(diff.changed[0]?.resource, "doc-0");
    assert.strictEqual(diff.changed[199]?.resource, "doc-199");
  });
});

describe("dropsBetween", () => {
  it("is the exact difference of two exact readings", () => {
    assert.deepStrictEqual(dropsBetween(DropTotal.Exact({ count: 2 }), DropTotal.Exact({ count: 5 })), DropTotal.Exact({ count: 3 }));
  });

  it("is a lower bound when either reading is a lower bound", () => {
    assert.deepStrictEqual(dropsBetween(DropTotal.AtLeast({ count: 2 }), DropTotal.Exact({ count: 5 })), DropTotal.AtLeast({ count: 3 }));
    assert.deepStrictEqual(dropsBetween(DropTotal.Exact({ count: 2 }), DropTotal.AtLeast({ count: 5 })), DropTotal.AtLeast({ count: 3 }));
  });

  it("is never negative", () => {
    assert.deepStrictEqual(dropsBetween(DropTotal.Exact({ count: 5 }), DropTotal.Exact({ count: 2 })), DropTotal.Exact({ count: 0 }));
  });
});

describe("timelineDiff: properties", () => {
  type Verdict = "Allow" | "Deny" | "Error";
  interface Generated {
    readonly subject: "alice" | "bob";
    readonly resource: "doc-1" | "doc-2";
    readonly verdict: Verdict;
    readonly erased: boolean;
  }
  const generated: FastCheck.Arbitrary<Generated> = FastCheck.record({
    subject: FastCheck.constantFrom("alice", "bob"),
    resource: FastCheck.constantFrom("doc-1", "doc-2"),
    verdict: FastCheck.constantFrom("Allow", "Deny", "Error"),
    erased: FastCheck.boolean(),
  });

  const outcomeOf = (id: string, verdict: Verdict): DecisionRecordOutcome =>
    verdict === "Allow"
      ? decided(allow({ evaluationId: id }))
      : verdict === "Deny"
        ? decided(deny({ evaluationId: id }))
        : new Failed({ error: new MissingResource({ attribute: "doc.ownerId" }) });

  it("lists no unkeyable record, and its rows plus omitted are exactly the keys whose verdict differs", () => {
    FastCheck.assert(
      FastCheck.property(
        FastCheck.array(generated, { minLength: 2, maxLength: 14 }),
        FastCheck.nat(),
        FastCheck.nat(),
        (rows, pickA, pickB) => {
          const timeline = fold(
            rows.map((row, index) =>
              record({
                evaluationId: `e-${index}`,
                at: index * 10,
                outcome: outcomeOf(`e-${index}`, row.verdict),
                subjectId: row.subject,
                resource: { id: row.erased ? "[erased]" : row.resource },
                ...(row.erased ? { erased: { resourceId: 1 } } : {}),
              }),
            ),
          );
          const a = pickA % timeline.entries.length;
          const b = pickB % timeline.entries.length;
          const [keyA, keyB] = keys(timeline, a, b);
          const diff = timelineDiff(timeline, keyA, keyB, NO_DROPS);
          if (a === b) {
            assert.deepStrictEqual(diff, TimelineDiff.SamePoint());
            return;
          }
          if (diff._tag !== "Diff") return assert.fail(`expected a Diff, got ${diff._tag}`);

          const earlier = Math.min(a, b);
          const later = Math.max(a, b);
          // The oracle: the latest keyable row at or before each point, by the generator's own fields.
          const inEffect = (point: number): Map<string, Verdict> => {
            const held = new Map<string, Verdict>();
            rows.slice(0, point + 1).forEach((row) => {
              if (!row.erased) held.set(`${row.subject}|${row.resource}`, row.verdict);
            });
            return held;
          };
          const atEarlier = inEffect(earlier);
          const atLater = inEffect(later);
          const differing = [...atLater].filter(([key, verdict]) => {
            const before = atEarlier.get(key);
            return before !== undefined && before !== verdict;
          }).length;

          assert.strictEqual(diff.changed.length + diff.omitted, differing);
          assert.strictEqual(diff.earlier, a < b ? "A" : "B");
          for (const row of diff.changed) {
            assert.isUndefined(row.atEarlier.decision.erased);
            assert.isUndefined(row.atLater.decision.erased);
          }
          assert.strictEqual(
            diff.unkeyable,
            rows.slice(earlier, later + 1).filter((row) => row.erased).length,
          );
        },
      ),
    );
  });
});
