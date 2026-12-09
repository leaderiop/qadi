/**
 * The coverage sentences are the UI-SPEC's, singular and plural, and none calls anything unused
 * (ADR-QD-247, BEH-QD-1016, BEH-QD-1017, INV-QD-496).
 */
import { assert, describe, it } from "@effect/vitest";
import { DropTotal } from "../../src/model/DropLedger.ts";
import { coverageText } from "../../src/model/CoverageText.ts";

describe("coverage text", () => {
  it("the recorded and the pins summary name the revision, and the singular reads as one", () => {
    assert.strictEqual(
      coverageText.recordedSummary({ reached: 3, total: 5, revision: "billing#ab12", decisions: 12, start: "12:00:00" }),
      "This session: 3 of 5 nodes of billing#ab12 reached by 12 decisions since 12:00:00.",
    );
    assert.strictEqual(
      coverageText.recordedSummary({ reached: 1, total: 1, revision: "billing", decisions: 1, start: "12:00:00" }),
      "This session: 1 of 1 node of billing reached by 1 decision since 12:00:00.",
    );
    assert.strictEqual(
      coverageText.pinsSummary({ reached: 2, total: 4, revision: "billing#ab12" }),
      "The asserted pins reach 2 of 4 nodes of billing#ab12.",
    );
  });

  it("a revision reads as name#hash, the name alone without a hash, and the hash once when the name is the hash", () => {
    assert.strictEqual(coverageText.revision("billing", "ab12"), "billing#ab12");
    assert.strictEqual(coverageText.revision("billing", undefined), "billing");
    assert.strictEqual(coverageText.revision("ab12", "ab12"), "ab12");
  });

  it("the empty readings, the bound and the drops line are the UI-SPEC's", () => {
    assert.strictEqual(coverageText.noDecision, "No decision of this revision this session.");
    assert.strictEqual(coverageText.noPin, "No asserted pin asks about this policy.");
    // A draft serves no decision, so its sentence says that and never that a count of none was taken.
    assert.strictEqual(
      coverageText.draft,
      "A draft serves no decisions, so none of its nodes was reached. Choose a loaded revision to see what its decisions reached.",
    );
    assert.strictEqual(
      coverageText.bounded(100, 2000),
      "100 nodes are not tracked: coverage is bounded at 2,000 nodes per revision.",
    );
    assert.strictEqual(
      coverageText.bounded(1, 2000),
      "1 node is not tracked: coverage is bounded at 2,000 nodes per revision.",
    );
    assert.strictEqual(
      coverageText.revisionsBounded(2, 50),
      "2 older revisions are not tracked: coverage keeps the latest 50 revisions.",
    );
    assert.strictEqual(
      coverageText.revisionsBounded(1, 50),
      "1 older revision is not tracked: coverage keeps the latest 50 revisions.",
    );
    assert.strictEqual(
      coverageText.drops(DropTotal.AtLeast({ count: 3 })),
      "at least 3 records lost this session; their nodes may read unreached.",
    );
    assert.strictEqual(
      coverageText.drops(DropTotal.Exact({ count: 1 })),
      "1 record lost this session; their nodes may read unreached.",
    );
    assert.strictEqual(coverageText.drops(DropTotal.Exact({ count: 0 })), "no records lost this session");
    assert.strictEqual(
      coverageText.drops(DropTotal.AtLeast({ count: 0 })),
      "records lost this session: unknown; their nodes may read unreached.",
    );
  });

  it("a node's description says reached n times, once or not reached, for each source, and a reached node carries ×n", () => {
    assert.strictEqual(coverageText.node("Recorded", 4), "reached 4 times this session");
    assert.strictEqual(coverageText.node("Recorded", 1), "reached once this session");
    assert.strictEqual(coverageText.node("Recorded", 0), "not reached this session");
    assert.strictEqual(coverageText.node("Pins", 3), "reached by 3 asserted pins");
    assert.strictEqual(coverageText.node("Pins", 1), "reached by 1 asserted pin");
    assert.strictEqual(coverageText.node("Pins", 0), "not reached by any asserted pin");
    assert.strictEqual(coverageText.times(1200), "×1,200");
  });

  it("Never asked this session: the lead, the sub-headings, the role note and the three empty sentences", () => {
    const { neverAsked } = coverageText;
    assert.strictEqual(
      neverAsked.lead("12:00:00"),
      "Declared in the catalogue and named by no decision recorded since 12:00:00. A role or permission not asked here may still be used elsewhere.",
    );
    assert.strictEqual(neverAsked.permissions(3), "permissions (3)");
    assert.strictEqual(neverAsked.roles(0), "roles (0)");
    assert.strictEqual(neverAsked.roleNote(4), "none of its 4 permissions was asked");
    assert.strictEqual(neverAsked.roleNote(1), "none of its 1 permission was asked");
    assert.strictEqual(neverAsked.none, "Every declared role and permission was asked about this session.");
    assert.strictEqual(
      neverAsked.noDeclaredRoles,
      "Declare roles in the catalogue to see which were never asked. The dock knows only the roles a catalogue names.",
    );
    assert.strictEqual(neverAsked.noDecision, "No decision has been recorded this session, so nothing has been asked yet.");
  });

  it("the reset says what is discarded, and its confirmation is announced", () => {
    assert.strictEqual(coverageText.reset.done, "Coverage reset.");
    assert.strictEqual(
      coverageText.reset.confirm("12:00:00"),
      "Reset coverage? The counts since 12:00:00 are discarded and cannot be rebuilt from the log.",
    );
  });

  // INV-QD-496: a role or permission not asked in one session is not unused.
  it("no member's output contains `unused`", () => {
    const { neverAsked, reset } = coverageText;
    const outputs = [
      coverageText.revision("billing", "ab12"),
      coverageText.recordedSummary({ reached: 0, total: 3, revision: "billing", decisions: 2, start: "12:00:00" }),
      coverageText.pinsSummary({ reached: 0, total: 3, revision: "billing" }),
      coverageText.noDecision,
      coverageText.draft,
      coverageText.noPin,
      coverageText.bounded(5, 2000),
      coverageText.revisionsBounded(2, 50),
      coverageText.drops(DropTotal.AtLeast({ count: 2 })),
      coverageText.drops(DropTotal.Exact({ count: 0 })),
      coverageText.node("Recorded", 0),
      coverageText.node("Pins", 0),
      coverageText.times(2),
      neverAsked.lead("12:00:00"),
      neverAsked.permissions(2),
      neverAsked.roles(2),
      neverAsked.roleNote(2),
      neverAsked.none,
      neverAsked.noDeclaredRoles,
      neverAsked.noDecision,
      reset.done,
      reset.confirm("12:00:00"),
    ];
    assert.deepStrictEqual(
      outputs.filter((text) => /unused/i.test(text)),
      [],
    );
  });
});
