/**
 * The replay's sentences (ADR-QD-247, BEH-QD-1013, INV-QD-495, DVPOL-04): UI-SPEC's impact replay table, verbatim,
 * for representative values in the singular and the plural, every scope line, and none of them claims a count it
 * does not know or calls a failure a denial.
 */
import { assert, describe, it } from "@effect/vitest";
import { Decided } from "@qadi/core";
import { dockText } from "../../src/model/DockText.ts";
import { DropTotal } from "../../src/model/DropLedger.ts";
import { ReplayResult } from "../../src/model/ImpactReplay.ts";
import { impactReplayText } from "../../src/model/ImpactReplayText.ts";
import type { UnreplayableReason } from "../../src/model/ReplaySeed.ts";
import { allow, deny } from "../helpers.ts";

const text = impactReplayText;
const plan = { name: "docs.edit", hash: "3fa2c1d0", records: 120, maxEvaluations: 240 };

describe("the section and its plan", () => {
  it("the heading and the plan sentence say the decisions, the revision, the two passes, the cost and that there is no I/O", () => {
    assert.strictEqual(text.heading, "replay against recorded decisions");
    assert.strictEqual(
      text.plan(plan),
      "Replay runs 120 recorded decisions of docs.edit (revision 3fa2c1d0) through the draft. A calibration pass runs first, then the draft runs on the decisions that reproduce: at most 240 evaluations, no I/O.",
    );
    assert.strictEqual(
      text.plan({ ...plan, records: 1, maxEvaluations: 2 }),
      "Replay runs 1 recorded decision of docs.edit (revision 3fa2c1d0) through the draft. A calibration pass runs first, then the draft runs on the decisions that reproduce: at most 2 evaluations, no I/O.",
    );
  });

  it("a policy with no hash is named without a revision, and a count reads with a thousands separator", () => {
    assert.strictEqual(
      text.plan({ name: "inline policy", hash: undefined, records: 1200, maxEvaluations: 2400 }),
      "Replay runs 1,200 recorded decisions of inline policy through the draft. A calibration pass runs first, then the draft runs on the decisions that reproduce: at most 2,400 evaluations, no I/O.",
    );
  });

  it("nothing to replay names the policy and the revision", () => {
    assert.strictEqual(
      text.nothingToReplay(plan),
      "The timeline holds no decision of docs.edit (revision 3fa2c1d0) to replay.",
    );
  });

  it("the labels are the dock's: the run button, the stop button and the two column headings", () => {
    assert.deepStrictEqual(
      [dockText.replay.run, dockText.replay.stop, dockText.replay.recorded, dockText.replay.draft],
      ["Replay decisions", "Stop replay", "Recorded", "Draft"],
    );
  });
});

describe("the run and its stop", () => {
  it("pass one counts the calibration, pass two the records that reproduce and the draft's own progress", () => {
    assert.strictEqual(text.calibrating(40, 120), "Calibrating 40 of 120.");
    assert.strictEqual(
      text.replaying({ calibrated: 90, of: 120, done: 25 }),
      "90 of 120 reproduce. Replaying 25 of 90.",
    );
  });

  it("a cancelled run names the pass it was in and says its counts are partial", () => {
    assert.strictEqual(
      text.cancelled("calibration", 25, 60),
      "Cancelled after 25 of 60 in the calibration pass. The counts below are partial.",
    );
    assert.strictEqual(
      text.cancelled("replay", 25, 50),
      "Cancelled after 25 of 50 in the replay pass. The counts below are partial.",
    );
  });

  it("a run that ended on a defect says it did not finish and shows no result", () => {
    assert.strictEqual(text.runFailed("Defect"), "The replay could not finish: Defect. No result is shown.");
  });

  it("the calibration line says how many of the records reproduce", () => {
    assert.strictEqual(text.calibration(90, 120), "90 of 120 reproduce.");
  });
});

describe("the summary shows both numbers, always", () => {
  it("a changed share reads to one decimal, over the ones compared", () => {
    assert.strictEqual(text.summary({ changed: 1, same: 2, calibrated: 3 }), "1 changed of 3 compared (33.3%).");
    assert.strictEqual(text.summary({ changed: 3, same: 0, calibrated: 3 }), "3 changed of 3 compared (100.0%).");
    assert.strictEqual(text.summary({ changed: 1, same: 1199, calibrated: 1200 }), "1 changed of 1,200 compared (0.1%).");
  });

  it("with none changed it says how many were compared, even when that is none", () => {
    assert.strictEqual(text.summary({ changed: 0, same: 87, calibrated: 90 }), "No recorded decision changed among 87 compared.");
    assert.strictEqual(text.summary({ changed: 0, same: 0, calibrated: 0 }), "No recorded decision changed among 0 compared.");
  });

  it("with some reproducing and none compared it names the cause, never a count of nothing under a count of 27", () => {
    assert.strictEqual(
      text.summary({ changed: 0, same: 0, calibrated: 27 }),
      "None of the 27 that reproduce could run under the draft: it asks something the records did not answer.",
    );
  });
});

describe("what a screen reader is told when a run ends", () => {
  it("a stopped run says its counts are partial, in the UI contract's words", () => {
    assert.strictEqual(text.cancelledAnnouncement, "Replay cancelled. The counts are partial.");
  });

  it("a finished run says the summary without its share, and never a count of nothing under a count that reproduce", () => {
    assert.strictEqual(text.finishedAnnouncement({ changed: 1, same: 2, calibrated: 3 }), "1 changed of 3 compared.");
    assert.strictEqual(text.finishedAnnouncement({ changed: 0, same: 87, calibrated: 90 }), "No recorded decision changed among 87 compared.");
    assert.strictEqual(
      text.finishedAnnouncement({ changed: 0, same: 0, calibrated: 27 }),
      "None of the 27 that reproduce could run under the draft: it asks something the records did not answer.",
    );
  });
});

describe("what this covers", () => {
  it("the scope heading is the dock's label", () => {
    assert.strictEqual(text.scopeHeading, "what this covers");
    assert.strictEqual(text.scopeHeading, dockText.replay.covers);
  });

  it("the replayed line names the share, the policy and, when something was replayed, the window on its environment's clock", () => {
    const parts = { replayed: 90, of: 120, name: "docs.edit", hash: "3fa2c1d0" };
    assert.strictEqual(
      text.scope.replayed({ ...parts, windows: [{ first: "09:00:00", last: "09:59:58", environment: "Server" }] }),
      "Replayed 90 of 120 recorded decisions of docs.edit (revision 3fa2c1d0), between 09:00:00 and 09:59:58 on the server's clock.",
    );
    // Two environments are one line, each window on its own clock, in lower case.
    assert.strictEqual(
      text.scope.replayed({
        ...parts,
        windows: [
          { first: "09:00:00", last: "09:10:00", environment: "Browser" },
          { first: "09:00:05", last: "09:59:58", environment: "Server" },
        ],
      }),
      "Replayed 90 of 120 recorded decisions of docs.edit (revision 3fa2c1d0), between 09:00:00 and 09:10:00 on the browser's clock and between 09:00:05 and 09:59:58 on the server's clock.",
    );
    assert.strictEqual(
      text.scope.replayed({ ...parts, replayed: 0 }),
      "Replayed 0 of 120 recorded decisions of docs.edit (revision 3fa2c1d0).",
    );
    assert.strictEqual(
      text.scope.replayed({ replayed: 1, of: 1, name: "docs.edit", hash: undefined }),
      "Replayed 1 of 1 recorded decision of docs.edit.",
    );
  });

  it("the drops line is the short form: none, a count, at least a count, and unknown, never a zero it cannot know", () => {
    assert.strictEqual(text.scope.drops(DropTotal.Exact({ count: 0 })), "no records lost");
    assert.strictEqual(text.scope.drops(DropTotal.Exact({ count: 1 })), "1 record lost");
    assert.strictEqual(text.scope.drops(DropTotal.Exact({ count: 1200 })), "1,200 records lost");
    assert.strictEqual(text.scope.drops(DropTotal.AtLeast({ count: 4 })), "at least 4 records lost");
    assert.strictEqual(text.scope.drops(DropTotal.AtLeast({ count: 0 })), "records lost: unknown");
    assert.notInclude(text.scope.drops(DropTotal.AtLeast({ count: 0 })), "0");
  });

  it("the other-revisions line is absent at zero", () => {
    assert.isUndefined(text.scope.otherRevisions(0, "docs.edit"));
    assert.strictEqual(
      text.scope.otherRevisions(12, "docs.edit"),
      "12 records of other revisions of docs.edit were not replayed.",
    );
    assert.strictEqual(
      text.scope.otherRevisions(1, "docs.edit"),
      "1 record of other revisions of docs.edit was not replayed.",
    );
  });

  it("the retention line says the timeline keeps only the newest", () => {
    assert.strictEqual(
      text.scope.retention(500),
      "The timeline holds the newest 500 records. Older decisions are not in this replay.",
    );
    assert.strictEqual(
      text.scope.retention(10000),
      "The timeline holds the newest 10,000 records. Older decisions are not in this replay.",
    );
  });

  it("the unreplayable line counts, and each of the five reasons has its own disclosure label", () => {
    assert.strictEqual(text.scope.unreplayable(7), "7 could not be replayed:");
    const labels: ReadonlyArray<readonly [UnreplayableReason["_tag"], string]> = [
      ["Withheld", "withheld from this viewer (3)"],
      ["RecordedFailure", "the recorded decision failed (3)"],
      ["Erased", "an input was erased by the record's redaction (3)"],
      ["DoesNotReproduce", "the seed did not reproduce the recorded decision (3)"],
      ["UnrecordedLeaf", "the draft asks something the record did not answer (3)"],
    ];
    for (const [reason, label] of labels) {
      assert.strictEqual(text.scope.reason(reason, 3), label);
    }
  });

  it("the failed line says a failure is not a denial", () => {
    assert.strictEqual(text.scope.failed(2), "2 failed under the draft. A failure is not a denial.");
    assert.strictEqual(text.scope.failed(1), "1 failed under the draft. A failure is not a denial.");
  });
});

describe("a flip row", () => {
  it("the question line is the subject, the action and the resource", () => {
    assert.strictEqual(
      text.flip.question({ subject: "carol", action: "read", resource: "doc-1" }),
      "carol · read · doc-1",
    );
  });

  it("the change line names both verdicts and the kind of change in the Changes tab's words", () => {
    const flip = (kind: "verdict" | "visibleFields" | "obligations") =>
      ReplayResult.Changed({
        evaluationId: "ev-carol",
        kind,
        before: new Decided({ decision: allow() }),
        after: new Decided({ decision: deny() }),
      });
    assert.deepStrictEqual(text.flip.change(flip("verdict")), {
      before: "Allow",
      after: "Deny",
      kind: "verdict changed",
    });
    assert.strictEqual(text.flip.change(flip("visibleFields")).kind, "visible fields changed");
    assert.strictEqual(text.flip.change(flip("obligations")).kind, "obligations changed");
  });

  it("the evaluation line and the omitted line", () => {
    assert.strictEqual(text.flip.evaluation("ev-carol"), "evaluation ev-carol");
    assert.strictEqual(text.flip.omitted(1), "1 more changed decision not listed.");
    assert.strictEqual(text.flip.omitted(1300), "1,300 more changed decisions not listed.");
  });

  it("the disclosure is the one both explanations use", () => {
    assert.strictEqual(dockText.replay.explanations(false), "Show both explanations");
    assert.strictEqual(dockText.replay.explanations(true), "Hide both explanations");
  });
});

describe("no sentence overstates what ran", () => {
  it("no member's text claims a replay is complete, or that a failure denied", () => {
    const said = [
      text.heading,
      text.plan(plan),
      text.nothingToReplay(plan),
      text.calibrating(1, 2),
      text.replaying({ calibrated: 1, of: 2, done: 1 }),
      text.cancelled("replay", 1, 2),
      text.runFailed("Defect"),
      text.calibration(1, 2),
      text.summary({ changed: 0, same: 0, calibrated: 0 }),
      text.scope.replayed({ replayed: 0, of: 0, name: "x", hash: undefined }),
      text.scope.drops(DropTotal.AtLeast({ count: 0 })),
      text.scope.retention(1),
      text.scope.failed(1),
    ].join("\n");
    assert.notMatch(said, /no change|nothing changed|complete|safe/i);
    assert.notMatch(said, /denied/i);
  });
});
