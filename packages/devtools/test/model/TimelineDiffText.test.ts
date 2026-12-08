/**
 * The timeline diff's sentences, each against the exact string UI-SPEC's Changes tab table gives
 * (ADR-QD-246).
 */
import { assert, describe, it } from "@effect/vitest";
import { DropTotal } from "../../src/model/DropLedger.ts";
import { emptyTimeline, ingestAll } from "../../src/model/Timeline.ts";
import type { TimelineDecision } from "../../src/model/Timeline.ts";
import { PolicyComparison, TimelineDiff } from "../../src/model/TimelineDiff.ts";
import type { ChangedQuestion } from "../../src/model/TimelineDiff.ts";
import { timelineDiffText } from "../../src/model/TimelineDiffText.ts";
import { decisionRecord } from "../helpers.ts";

type Diff = Extract<TimelineDiff, { readonly _tag: "Diff" }>;

/** Two real entries; a sentence reads only the fields a test sets on the row. */
const entries = ingestAll(emptyTimeline(), [
  decisionRecord({ evaluationId: "e-1", at: 100 }),
  decisionRecord({ evaluationId: "e-2", at: 200 }),
]).entries;

const decisionAt = (index: number): TimelineDecision => {
  const entry = entries[index];
  if (entry?._tag !== "TimelineDecision") throw new Error("the fixture holds two decisions");
  return entry;
};

const row = (overrides?: Partial<ChangedQuestion>): ChangedQuestion => ({
  key: "k",
  environment: "Server",
  subjectId: "alice",
  action: "read",
  resource: "doc-1",
  policyName: "docs",
  atEarlier: decisionAt(0),
  atLater: decisionAt(1),
  before: "Deny",
  after: "Allow",
  kind: "verdict",
  comparison: PolicyComparison.SamePolicy({ flipped: undefined }),
  ...overrides,
});

const diff = (overrides?: {
  readonly changed?: number;
  readonly omitted?: number;
  readonly earlier?: "A" | "B";
  readonly firstAskedAfter?: number;
  readonly unkeyable?: number;
  readonly crossEnvironment?: { readonly a: string; readonly b: string };
  readonly dropped?: DropTotal;
}): Diff =>
  TimelineDiff.Diff({
    earlier: overrides?.earlier ?? "A",
    changed: Array.from({ length: overrides?.changed ?? 0 }, () => row()),
    firstAskedAfter: overrides?.firstAskedAfter ?? 0,
    unkeyable: overrides?.unkeyable ?? 0,
    crossEnvironment: overrides?.crossEnvironment,
    dropped: overrides?.dropped ?? DropTotal.Exact({ count: 0 }),
    omitted: overrides?.omitted ?? 0,
    bound: 200,
  });

describe("timelineDiffText.summary", () => {
  it("says one question changed in the singular", () => {
    assert.strictEqual(timelineDiffText.summary(diff({ changed: 1 })), "1 question changed between A and B.");
  });

  it("counts the questions", () => {
    assert.strictEqual(timelineDiffText.summary(diff({ changed: 4 })), "4 questions changed between A and B.");
  });

  it("says No decision changed between A and B. when none did", () => {
    assert.strictEqual(timelineDiffText.summary(diff()), "No decision changed between A and B.");
  });

  it("counts the questions the list left out, not only the ones it shows", () => {
    assert.strictEqual(
      timelineDiffText.summary(diff({ changed: 3, omitted: 2 })),
      "5 questions changed between A and B.",
    );
  });

  it("names B first when B is the earlier point", () => {
    assert.strictEqual(
      timelineDiffText.summary(diff({ changed: 1, earlier: "B" })),
      "1 question changed between B and A.",
    );
    assert.strictEqual(timelineDiffText.summary(diff({ earlier: "B" })), "No decision changed between B and A.");
  });
});

describe("timelineDiffText.scope", () => {
  it("gives only the first line when nothing else needs saying", () => {
    assert.deepStrictEqual(timelineDiffText.scope(diff()), ["Only what the log still holds between the two points."]);
  });

  it("gives each other line when its part is above zero", () => {
    assert.deepStrictEqual(
      timelineDiffText.scope(diff({ firstAskedAfter: 3, unkeyable: 2, dropped: DropTotal.Exact({ count: 5 }) })),
      [
        "Only what the log still holds between the two points.",
        "3 questions were first asked after A, so they have nothing to compare against.",
        "2 records could not be keyed: their resource or policy could not be identified; they are counted, never matched.",
        "5 records were dropped between the two points.",
      ],
    );
  });

  it("words one of each in the singular", () => {
    assert.deepStrictEqual(
      timelineDiffText.scope(diff({ firstAskedAfter: 1, unkeyable: 1, dropped: DropTotal.Exact({ count: 1 }) })),
      [
        "Only what the log still holds between the two points.",
        "1 question was first asked after A, so it has nothing to compare against.",
        "1 record could not be keyed: its resource or policy could not be identified; it is counted, never matched.",
        "1 record was dropped between the two points.",
      ],
    );
  });

  it("says two points asked in two environments are different questions, right after the first line", () => {
    assert.deepStrictEqual(
      timelineDiffText.scope(diff({ crossEnvironment: { a: "Server", b: "Client" }, firstAskedAfter: 1 })),
      [
        "Only what the log still holds between the two points.",
        "A and B were asked in different environments (Server, Client), so they are different questions here; the Log's pair cue compares them.",
        "1 question was first asked after A, so it has nothing to compare against.",
      ],
    );
  });

  it("names the earlier point where it says what was first asked after it", () => {
    assert.strictEqual(
      timelineDiffText.scope(diff({ firstAskedAfter: 2, earlier: "B" }))[1],
      "2 questions were first asked after B, so they have nothing to compare against.",
    );
  });

  it("says at least when the gap is unknown, and says the gap is unknown when nothing of it is known", () => {
    assert.strictEqual(
      timelineDiffText.scope(diff({ dropped: DropTotal.AtLeast({ count: 4 }) }))[1],
      "At least 4 records were dropped between the two points.",
    );
    assert.strictEqual(
      timelineDiffText.scope(diff({ dropped: DropTotal.AtLeast({ count: 0 }) }))[1],
      "The number of records dropped between the two points is unknown.",
    );
  });
});

describe("timelineDiffText rows", () => {
  it("words a changed question as subject, action, resource and policy name", () => {
    assert.strictEqual(timelineDiffText.question(row()), "alice · read · doc-1 · docs");
    assert.strictEqual(timelineDiffText.question(row({ action: undefined })), "alice · no action · doc-1 · docs");
  });

  it("words the change as the two verdicts and what kind of change it is", () => {
    assert.deepStrictEqual(timelineDiffText.change(row()), { before: "Deny", after: "Allow", kind: "verdict changed" });
    assert.strictEqual(timelineDiffText.change(row({ kind: "visibleFields" })).kind, "visible fields changed");
    assert.strictEqual(timelineDiffText.change(row({ kind: "obligations" })).kind, "obligations changed");
  });

  it("words the node that flipped", () => {
    assert.strictEqual(timelineDiffText.flipped("role editor"), "Flipped at: role editor");
  });

  it("words a changed policy with both refs", () => {
    assert.strictEqual(
      timelineDiffText.policyChanged({ _tag: "PolicyChanged", from: "docs#00000001", to: "docs#00000002" }),
      "The policy changed: docs#00000001 → docs#00000002. The explanations are of two different policies.",
    );
  });

  it("says how many more changed questions are not listed, and nothing when none are", () => {
    assert.strictEqual(timelineDiffText.omitted(diff({ omitted: 50 })), "50 more changed questions not listed.");
    assert.strictEqual(timelineDiffText.omitted(diff({ omitted: 1 })), "1 more changed question not listed.");
    assert.isUndefined(timelineDiffText.omitted(diff()));
  });
});

describe("timelineDiffText cards", () => {
  it("gives the same-point card its title, body and fix exactly", () => {
    assert.deepStrictEqual(timelineDiffText.samePoint(), {
      title: "Both points are the same row.",
      body: "Point A and point B are one log row, so nothing can have changed between them.",
      fix: "Fix: compare a different row with point A.",
    });
  });

  it("gives the evicted-point card its title, body and fix exactly, naming the point", () => {
    assert.deepStrictEqual(timelineDiffText.pointEvicted("A"), {
      title: "Point A has scrolled out of the log.",
      body: "The log is bounded and dropped that row to make room, so the two points can no longer be compared.",
      fix: "Fix: mark a row that is still in the log as point A.",
    });
    assert.strictEqual(timelineDiffText.pointEvicted("B").title, "Point B has scrolled out of the log.");
  });
});
