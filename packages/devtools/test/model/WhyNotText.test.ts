/**
 * The why-not sentences, each against the exact string UI-SPEC's Why not table gives (ADR-QD-246).
 */
import { assert, describe, it } from "@effect/vitest";
import { hasRole } from "@qadi/core";
import { inspect } from "../../src/model/Inspect.ts";
import type { InspectNode } from "../../src/model/Inspect.ts";
import { WhyNot, WhyNotBlocker } from "../../src/model/WhyNot.ts";
import type { WhyNotBranch } from "../../src/model/WhyNot.ts";
import { RemedyReport, RemedyResult } from "../../src/model/WhyNotRun.ts";
import { whyNotText } from "../../src/model/WhyNotText.ts";

/** A leaf node of the given label; only its label is read. */
const leaf = (label: string): InspectNode => inspect(hasRole(label), undefined);
const leaves = (count: number): ReadonlyArray<InspectNode> =>
  Array.from({ length: count }, (_, i) => leaf(`r${i}`));

const branch = (
  rank: number,
  label: string,
  counts: { readonly denied: number; readonly neverAsked?: number; readonly undetermined?: number },
): WhyNotBranch => ({
  rank,
  path: `$.${rank - 1}`,
  label,
  measured: (counts.neverAsked ?? 0) === 0 && (counts.undetermined ?? 0) === 0,
  denied: leaves(counts.denied),
  neverAsked: leaves(counts.neverAsked ?? 0),
  undetermined: leaves(counts.undetermined ?? 0),
  blockedBy: [],
  evaluatedOnRequest: false,
});

const denied = (
  branches: ReadonlyArray<WhyNotBranch>,
  options?: {
    readonly blockers?: ReadonlyArray<WhyNotBlocker>;
    readonly omitted?: number;
  },
) =>
  WhyNot.Denied({
    branches,
    blockers: options?.blockers ?? [],
    omitted: options?.omitted ?? 0,
    bound: 50,
  });

describe("whyNotText.summary", () => {
  it("names the count and the distance of the closest branch", () => {
    assert.strictEqual(
      whyNotText.summary(denied([branch(1, "admin", { denied: 2 }), branch(2, "editor", { denied: 3 })])),
      "Denied. 2 branches could have allowed; the closest is 2 requirements away.",
    );
  });

  it("reads one requirement away in the singular", () => {
    assert.strictEqual(
      whyNotText.summary(denied([branch(1, "admin", { denied: 1 }), branch(2, "editor", { denied: 2 })])),
      "Denied. 2 branches could have allowed; the closest is 1 requirement away.",
    );
  });

  it("reads one branch in the singular", () => {
    assert.strictEqual(
      whyNotText.summary(denied([branch(1, "admin", { denied: 3 })])),
      "Denied. 1 branch could have allowed; it is 3 requirements away.",
    );
    assert.strictEqual(
      whyNotText.summary(denied([branch(1, "admin", { denied: 1 })])),
      "Denied. 1 branch could have allowed; it is 1 requirement away.",
    );
  });

  it("counts the branches the list left out", () => {
    assert.strictEqual(
      whyNotText.summary(denied([branch(1, "admin", { denied: 1 })], { omitted: 10 })),
      "Denied. 11 branches could have allowed; the closest is 1 requirement away.",
    );
  });

  it("says none was fully measured when every branch is unmeasured", () => {
    assert.strictEqual(
      whyNotText.summary(denied([branch(1, "all of", { denied: 1, neverAsked: 1 })])),
      "Denied. 1 branch could have allowed; none was fully measured by this decision.",
    );
    assert.strictEqual(
      whyNotText.summary(
        denied([branch(1, "a", { denied: 0, neverAsked: 1 }), branch(2, "b", { denied: 0, undetermined: 1 })]),
      ),
      "Denied. 2 branches could have allowed; none was fully measured by this decision.",
    );
  });

  it("names the first blocker when no branch could have allowed", () => {
    assert.strictEqual(
      whyNotText.summary(denied([], { blockers: [WhyNotBlocker.DenyRowMatched({ path: "$.0", label: "viewer" })] })),
      "Denied. No branch could have allowed: A deny row matched: viewer",
    );
    assert.strictEqual(
      whyNotText.summary(
        denied([], {
          blockers: [
            WhyNotBlocker.NegatedHeld({ path: "$", label: "viewer" }),
            WhyNotBlocker.DenyRowMatched({ path: "$.0", label: "banned" }),
          ],
        }),
      ),
      "Denied. No branch could have allowed: A negated requirement held: not viewer",
    );
    assert.strictEqual(
      whyNotText.summary(
        denied([], { blockers: [WhyNotBlocker.DenyRowUndetermined({ path: "$.0", label: "blocked" })] }),
      ),
      "Denied. No branch could have allowed: A deny row could not be established: blocked",
    );
  });

  it("states no branch and no blocker as it is, without a reason it does not have", () => {
    assert.strictEqual(whyNotText.summary(denied([])), "Denied. No branch could have allowed.");
  });
});

describe("whyNotText.branchLine and branchPath", () => {
  it("a measured branch gives its distance, with the singular and the plural", () => {
    assert.strictEqual(
      whyNotText.branchLine(branch(1, "hasRole admin", { denied: 1 })),
      "1. 1 requirement away: hasRole admin",
    );
    assert.strictEqual(
      whyNotText.branchLine(branch(3, "all of", { denied: 2 })),
      "3. 2 requirements away: all of",
    );
  });

  it("an unmeasured branch says what it did not measure", () => {
    assert.strictEqual(
      whyNotText.branchLine(branch(2, "all of", { denied: 1, neverAsked: 2 })),
      "2. 1 denied, 2 never asked: all of",
    );
    assert.strictEqual(
      whyNotText.branchLine(branch(2, "all of", { denied: 1, undetermined: 1 })),
      "2. 1 denied, 1 could not be established: all of",
    );
    assert.strictEqual(
      whyNotText.branchLine(branch(4, "all of", { denied: 0, neverAsked: 1, undetermined: 3 })),
      "4. 0 denied, 1 never asked, 3 could not be established: all of",
    );
  });

  it("the path is muted text after the line", () => {
    assert.strictEqual(whyNotText.branchPath(branch(2, "x", { denied: 1 })), "at $.1");
  });

  it("the root path is the root, not the path expression's own symbol", () => {
    assert.strictEqual(whyNotText.branchPath({ ...branch(1, "x", { denied: 1 }), path: "$" }), "at the root");
  });
});

describe("whyNotText leaves, blockers, omitted and undisclosed", () => {
  it("one line per leaf kind", () => {
    assert.strictEqual(whyNotText.denied(leaf("admin")), "✕ denied: admin");
    assert.strictEqual(whyNotText.neverAsked(leaf("admin")), "○ never asked: admin");
    assert.strictEqual(whyNotText.undetermined(leaf("admin")), "! could not be established: admin");
  });

  it("one line per blocker", () => {
    assert.strictEqual(
      whyNotText.blocker(WhyNotBlocker.DenyRowMatched({ path: "$.0", label: "viewer" })),
      "✕ A deny row matched: viewer",
    );
    assert.strictEqual(
      whyNotText.blocker(WhyNotBlocker.NegatedHeld({ path: "$", label: "viewer" })),
      "✕ A negated requirement held: not viewer",
    );
    assert.strictEqual(
      whyNotText.blocker(WhyNotBlocker.DenyRowUndetermined({ path: "$.0", label: "the subject is blocked" })),
      "! A deny row could not be established: the subject is blocked",
    );
  });

  it("the omitted line states the count and the bound, and exists only when something was left out", () => {
    assert.strictEqual(
      whyNotText.omitted(denied([branch(1, "a", { denied: 1 })], { omitted: 10 })),
      "10 more branches not listed. The list shows the closest 50.",
    );
    assert.strictEqual(
      whyNotText.omitted(denied([branch(1, "a", { denied: 1 })], { omitted: 1 })),
      "1 more branch not listed. The list shows the closest 50.",
    );
    assert.isUndefined(whyNotText.omitted(denied([branch(1, "a", { denied: 1 })])));
  });

  it("the truncated-trace sentence", () => {
    assert.strictEqual(
      whyNotText.undisclosed(),
      "Trace not disclosed below the root, so no branch can be listed. This decision was hydrated from a payload that did not carry one.",
    );
  });
});

describe("whyNotText, evaluate all branches", () => {
  it("the plan sentence says where the runs happen, with the calibration replay counted", () => {
    assert.strictEqual(
      whyNotText.evaluateAllPlan({ runs: 4, causesIO: true }),
      "Evaluate all branches runs 4 evaluations against your live resolvers.",
    );
    assert.strictEqual(
      whyNotText.evaluateAllPlan({ runs: 4, causesIO: false }),
      "Evaluate all branches runs 4 evaluations, all in this process.",
    );
  });

  it("the calibration refusal is a title, a body naming both verdicts and the fields, and a fix", () => {
    const card = whyNotText.calibrationRefusal({
      simulated: "Allow",
      recorded: "Deny",
      unseeded: ["subject roles", "subject attributes"],
    });

    assert.strictEqual(card.title, "The simulation does not reproduce this decision.");
    assert.strictEqual(
      card.body,
      "Replaying it with the same input gave Allow where the record says Deny, so a branch result or remedy measured against it could be wrong. These fields were not seeded from the record: subject roles, subject attributes.",
    );
    assert.strictEqual(
      card.fix,
      "Fix: open it in the Simulator, supply those fields, then evaluate again.",
    );
  });

  it("progress, stopping, failure and refusal", () => {
    assert.strictEqual(whyNotText.evaluating(2, 5), "Evaluating 2 of 5.");
    assert.strictEqual(whyNotText.stopped(), "Stopped. No branch was changed.");
    assert.strictEqual(
      whyNotText.evaluateAllFailed("AttributeResolveError"),
      "Evaluate all branches could not finish: AttributeResolveError. Nothing above was changed.",
    );
    assert.strictEqual(
      whyNotText.runRefused("the host did not pass a `ports` layer"),
      "A run would be refused: the host did not pass a `ports` layer",
    );
  });

  it("a branch run on request carries a tag and a line saying it is not part of the decision", () => {
    assert.strictEqual(whyNotText.evaluatedOnRequest(), "evaluated on request");
    assert.strictEqual(
      whyNotText.notPartOfDecision(),
      "Not part of this decision: evaluated afterwards, against the same input.",
    );
  });

  it("the announcement counts the branches evaluated", () => {
    assert.strictEqual(whyNotText.evaluatedAnnouncement(3), "Evaluated 3 branches.");
    assert.strictEqual(whyNotText.evaluatedAnnouncement(1), "Evaluated 1 branch.");
  });
});

describe("whyNotText, remedies", () => {
  const remedy = (result: RemedyResult) => ({
    kind: "single" as const,
    branchRank: undefined,
    label: "with role editor",
    edits: [],
    result,
  });
  const refusal = { simulated: "Allow", recorded: "Deny", unseeded: ["subject roles"] } as const;

  it("the remedies plan sentence says where the verifying runs happen", () => {
    assert.strictEqual(
      whyNotText.remediesPlan({ runs: 6, causesIO: true }),
      "Verifying remedies runs 6 evaluations against your live resolvers.",
    );
    assert.strictEqual(
      whyNotText.remediesPlan({ runs: 1, causesIO: false }),
      "Verifying remedies runs 1 evaluation, all in this process.",
    );
  });

  it("progress and the lead of a combined fix", () => {
    assert.strictEqual(whyNotText.verifying(2, 6), "Verifying 2 of 6.");
    assert.strictEqual(whyNotText.combinedLead(3), "fix for branch 3:");
  });

  it("each result reads in its own words, and a failure says it is not a denial", () => {
    assert.strictEqual(whyNotText.remedyResult(RemedyResult.VerifiedAllow()), "✓ verified: this would allow");
    assert.strictEqual(
      whyNotText.remedyResult(RemedyResult.DoesNotSuffice({ verdict: "Deny" })),
      "does not suffice: still Deny",
    );
    assert.strictEqual(
      whyNotText.remedyResult(RemedyResult.CouldNotVerify({ error: "AttributeResolveError" })),
      "! could not verify: AttributeResolveError. A failure is not a denial.",
    );
  });

  it("nothing to verify is said once", () => {
    assert.strictEqual(
      whyNotText.noRemedy(),
      "No remedy was found: no edit built from this policy makes it allow.",
    );
  });

  it("a requirement no remedy could be built for is its name, a dash and its reason, in one line (DVCLI-02)", () => {
    assert.strictEqual(
      whyNotText.skippedRemedy({ requirement: "a custom check", reason: "no edit can supply it" }),
      "a custom check — no edit can supply it",
    );
  });

  it("the announcement counts each class and leaves a zero part out", () => {
    const verified = (...results: ReadonlyArray<RemedyResult>) =>
      RemedyReport.Verified({ remedies: results.map(remedy), skipped: [] });
    const yes = RemedyResult.VerifiedAllow();
    const no = RemedyResult.DoesNotSuffice({ verdict: "Deny" });
    const broke = RemedyResult.CouldNotVerify({ error: "AttributeResolveError" });

    assert.strictEqual(
      whyNotText.remediesAnnouncement(verified(yes, yes, no, broke)),
      "2 verified, 1 do not suffice, 1 could not be verified.",
    );
    assert.strictEqual(whyNotText.remediesAnnouncement(verified(no, no)), "2 do not suffice.");
    assert.strictEqual(whyNotText.remediesAnnouncement(verified(yes, broke)), "1 verified, 1 could not be verified.");
    assert.strictEqual(whyNotText.remediesAnnouncement(verified()), "No remedy was found.");
  });

  it("a refused verification is announced by its refusal's title", () => {
    assert.strictEqual(
      whyNotText.remediesAnnouncement(RemedyReport.NotCalibrated({ refusal })),
      "The simulation does not reproduce this decision.",
    );
    assert.strictEqual(
      whyNotText.remediesAnnouncement(RemedyReport.Refused({ reason: "the host did not pass a `ports` layer" })),
      "A run would be refused: the host did not pass a `ports` layer",
    );
  });

  it("words the five section headings once, in the model", () => {
    assert.deepStrictEqual(whyNotText.headings, {
      blockers: "blocked by",
      measured: "branches, closest first",
      unmeasured: "not fully measured",
      remedies: "remedies",
      skipped: "no remedy could be built for",
    });
  });
});
