/**
 * A gate's link to the decision it renders, and the top of that decision's explanation
 * (DVISL-07, ADR-QD-243): one gate registered with the id of its decision, joined to the
 * timeline entry that holds it, with the first level of its explanation worded in the model.
 */
import { assert, describe, it } from "@effect/vitest";
import { Decided, allOf, hasPermission, permission } from "@qadi/core";
import type { GateInstance } from "@qadi/core";
import { GateDecisionLink, explanationTopOf, gateDecisionLink } from "../../src/model/GateLink.ts";
import { emptyTimeline, entryKey, ingestAll } from "../../src/model/Timeline.ts";
import type { TimelineEntry } from "../../src/model/Timeline.ts";
import { allow, allowTrace, decisionRecord, guard, readPolicy } from "../helpers.ts";

const write = permission("doc", "write");
const both = allOf([readPolicy, hasPermission(write)]);

/** A guard that rendered the decision with this evaluation id. */
const rendering = (decisionId: string): GateInstance => ({ ...guard("g", both), decisionId });

const decided = (evaluationId: string) =>
  decisionRecord({
    evaluationId,
    policy: both,
    outcome: new Decided({
      decision: allow({
        evaluationId,
        trace: { policyTag: "AllOf", allowed: true, children: [allowTrace, allowTrace], obligations: [] },
      }),
    }),
  });

const entryOf = (entries: ReadonlyArray<TimelineEntry>, evaluationId: string): TimelineEntry => {
  const entry = entries.find((candidate) => candidate.evaluationId === evaluationId);
  if (entry === undefined) return assert.fail(`no entry for ${evaluationId}`);
  return entry;
};

describe("a registered gate, end to end (DVISL-07, ADR-QD-243)", () => {
  it("links the guard that rendered decision e-1 to the timeline entry the log gave e-1, and words the top of its explanation", () => {
    const timeline = ingestAll(emptyTimeline(), [decided("e-0"), decided("e-1")]);
    const entry = entryOf(timeline.entries, "e-1");

    assert.deepStrictEqual(
      gateDecisionLink(rendering("e-1"), timeline),
      GateDecisionLink.Linked({ evaluationId: "e-1", entryKey: entryKey(entry) }),
    );
    assert.deepStrictEqual(explanationTopOf(entry), {
      lines: ["Allowed: doc:read (permission)", "Allowed: doc:write (permission)"],
      more: 0,
    });
  });
});
