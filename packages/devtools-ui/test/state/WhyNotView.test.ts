import { describe, expect, it } from "vitest";
import {
  EvaluateAllOutcome,
  RemedyReport,
  RemedyResult,
  WhyNot,
  WhyNotBlocker,
  WhyNotState,
  emptyTimeline,
  ingestAll,
  whyNot,
  whyNotText,
} from "@qadi/devtools";
import type { CalibrationRefusal, VerifiedRemedy, WhyNotBranch } from "@qadi/devtools";
import { announcementAfter, focusAfter, whyNotLayout } from "../../src/state/WhyNotView.ts";
import { deniedRecord } from "../support/denials.ts";

/**
 * The Why not layout, focus and announcement as values (ADR-QD-246, DVEXP-01, DVEXP-02, INV-QD-478): every state
 * the UI-SPEC's Why not and Remedies rows name, from a state written out by hand over one real denial.
 */
type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

const denied = async (): Promise<Denied> => {
  const [entry] = ingestAll(emptyTimeline({ capacity: 10 }), [await deniedRecord()]).entries;
  const reading = entry === undefined ? undefined : whyNot(entry);
  if (reading?._tag !== "Denied") throw new Error("expected a recorded denial");
  return reading;
};

const PLAN = { runs: 2, causesIO: false } as const;

const ready = (reading: WhyNot, over: Partial<Extract<WhyNotState, { readonly _tag: "Ready" }>> = {}): WhyNotState => {
  if (reading._tag === "NotADenial") throw new Error("not a denial");
  return WhyNotState.Ready({
    entryKey: "k",
    whyNot: reading,
    evaluateAll: PLAN,
    remedies: undefined,
    evaluated: undefined,
    report: undefined,
    stopped: undefined,
    ...over,
  });
};

const running = (
  reading: WhyNot,
  run: "evaluateAll" | "remedies",
  done = 1,
  total = 3,
  evaluated: EvaluateAllOutcome | undefined = undefined,
): WhyNotState => {
  if (reading._tag === "NotADenial") throw new Error("not a denial");
  return WhyNotState.Running({ entryKey: "k", whyNot: reading, evaluateAll: PLAN, evaluated, run, done, total });
};

const REFUSAL: CalibrationRefusal = { simulated: "Allow", recorded: "Deny", unseeded: ["roles", "attributes"] };

/** The unmeasured branch measured on request, as a finished run leaves it. */
const measuredOnRequest = (reading: Denied): Denied =>
  WhyNot.Denied({
    ...reading,
    branches: reading.branches.map(
      (branch): WhyNotBranch =>
        branch.measured ? branch : { ...branch, denied: [...branch.denied, ...branch.neverAsked], neverAsked: [], measured: true, evaluatedOnRequest: true },
    ),
  });

const verifiedRemedy = (label: string, result: RemedyResult, over: Partial<VerifiedRemedy> = {}): VerifiedRemedy => ({
  kind: "single",
  branchRank: undefined,
  label,
  edits: [],
  result,
  ...over,
});

describe("the layout of a recorded denial (DVEXP-01)", () => {
  it("is absent for a selection that is not a denial", () => {
    expect(whyNotLayout(WhyNotState.NoDenial())).toBeUndefined();
  });

  it("paints the summary, the measured branch, the not fully measured one with its plan, and no remedies", async () => {
    const reading = await denied();
    const layout = whyNotLayout(ready(reading));
    expect(layout?.summary).toBe(whyNotText.summary(reading));
    expect(layout?.measured?.heading).toBe("branches, closest first");
    expect(layout?.measured?.branches.map((card) => card.line)).toEqual(reading.branches.filter((b) => b.measured).map(whyNotText.branchLine));
    expect(layout?.unmeasured?.heading).toBe("not fully measured");
    expect(layout?.unmeasured?.branches[0]?.leaves.map((leaf) => leaf.tone)).toEqual(["deny", "muted"]);
    expect(layout?.evaluateAll?.plan).toEqual({ text: whyNotText.evaluateAllPlan(PLAN), tone: "plain" });
    expect(layout?.evaluateAll?.button).toEqual({ label: "Evaluate all branches", disabled: false });
    expect(layout?.remedies).toBeUndefined();
    expect(layout?.omitted).toBeUndefined();
  });

  it("warns on a plan that reaches the host's resolvers", async () => {
    const layout = whyNotLayout(ready(await denied(), { evaluateAll: { runs: 3, causesIO: true } }));
    expect(layout?.evaluateAll?.plan?.tone).toBe("warn");
  });

  it("states a truncated trace in its own sentence, with no list and no run", () => {
    const layout = whyNotLayout(ready(WhyNot.Undisclosed(), { evaluateAll: { refused: "x" } }));
    expect(layout?.undisclosed).toBe(whyNotText.undisclosed());
    expect([layout?.summary, layout?.measured, layout?.unmeasured, layout?.evaluateAll, layout?.remedies]).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it("reads only blockers as a summary naming the first and a blockers section, and offers no run", () => {
    const only = WhyNot.Denied({
      branches: [],
      blockers: [WhyNotBlocker.DenyRowMatched({ path: "0", label: "banned" }), WhyNotBlocker.DenyRowUndetermined({ path: "1", label: "unsure" })],
      omitted: 0,
      bound: 50,
    });
    const layout = whyNotLayout(ready(only));
    expect(layout?.summary).toBe("Denied. No branch could have allowed: A deny row matched: banned");
    expect(layout?.blockers?.heading).toBe("blocked by");
    expect(layout?.blockers?.lines).toEqual([
      { text: "✕ A deny row matched: banned", tone: "deny" },
      { text: "! A deny row could not be established: unsure", tone: "warn" },
    ]);
    expect([layout?.measured, layout?.unmeasured, layout?.evaluateAll]).toEqual([undefined, undefined, undefined]);
  });

  it("says what the bound left out", async () => {
    const reading = await denied();
    const layout = whyNotLayout(ready(WhyNot.Denied({ ...reading, omitted: 3, bound: 2 })));
    expect(layout?.omitted).toBe("3 more branches not listed. The list shows the closest 2.");
  });
});

describe("evaluate-all as the layout states it (DVEXP-01)", () => {
  it("a source that refuses the run disables the button and says why, as the button's description", async () => {
    const layout = whyNotLayout(ready(await denied(), { evaluateAll: { refused: "the live source has no resolvers" } }));
    expect(layout?.evaluateAll?.button?.disabled).toBe(true);
    expect(layout?.evaluateAll?.refusal).toBe("A run would be refused: the live source has no resolvers");
    expect(layout?.evaluateAll?.plan).toBeUndefined();
  });

  it("a run in flight shows Evaluating i of n and Stop evaluating beside the disabled button, with no plan", async () => {
    const layout = whyNotLayout(running(await denied(), "evaluateAll", 1, 3));
    expect(layout?.evaluateAll?.button).toEqual({ label: "Evaluate all branches", disabled: true });
    expect(layout?.evaluateAll?.running).toEqual({ line: "Evaluating 1 of 3.", stop: "Stop evaluating" });
    expect(layout?.evaluateAll?.plan).toBeUndefined();
    expect(layout?.remedies).toBeUndefined();
  });

  it("a calibration refusal replaces the results with one card, and the button stays", async () => {
    const reading = await denied();
    const layout = whyNotLayout(ready(reading, { evaluated: EvaluateAllOutcome.NotCalibrated({ refusal: REFUSAL }) }));
    expect(layout?.evaluateAll?.card).toEqual({ ...whyNotText.calibrationRefusal(REFUSAL), action: "Open in Simulator" });
    expect(layout?.evaluateAll?.button?.disabled).toBe(false);
    expect(layout?.measured?.branches.map((card) => card.tag)).toEqual([undefined]);
  });

  it("a failed run says so in warn ink, keeps its button and changes nothing above", async () => {
    const reading = await denied();
    const layout = whyNotLayout(ready(reading, { evaluated: EvaluateAllOutcome.Failed({ error: "AttributeResolveError" }) }));
    expect(layout?.evaluateAll?.notes).toEqual([{ text: "Evaluate all branches could not finish: AttributeResolveError. Nothing above was changed.", tone: "warn" }]);
    expect(layout?.evaluateAll?.button?.disabled).toBe(false);
    expect(layout?.unmeasured?.branches.length).toBe(1);
  });

  it("a source refused after the plan reads as its own sentence", async () => {
    const layout = whyNotLayout(ready(await denied(), { evaluated: EvaluateAllOutcome.Refused({ reason: "no source" }) }));
    expect(layout?.evaluateAll?.notes).toEqual([{ text: "A run would be refused: no source", tone: "warn" }]);
  });

  it("a stopped run says nothing was changed, and the plan and button stay", async () => {
    const layout = whyNotLayout(ready(await denied(), { stopped: "evaluateAll" }));
    expect(layout?.evaluateAll?.notes).toEqual([{ text: "Stopped. No branch was changed.", tone: "muted" }]);
    expect(layout?.evaluateAll?.button?.disabled).toBe(false);
  });

  it("a finished run paints the re-ranked reading with the branch tagged evaluated on request, and no plan or button after it", async () => {
    const reading = await denied();
    const done = measuredOnRequest(reading);
    const layout = whyNotLayout(ready(reading, { evaluated: EvaluateAllOutcome.Evaluated({ whyNot: done, unsupplied: [] }) }));
    expect(layout?.unmeasured).toBeUndefined();
    expect(layout?.evaluateAll).toBeUndefined();
    expect(layout?.measured?.branches.map((card) => card.tag)).toEqual([undefined, "evaluated on request"]);
    expect(layout?.measured?.branches[1]?.note).toBe(whyNotText.notPartOfDecision());
    expect(layout?.summary).toBe(whyNotText.summary(done));
  });
});

describe("remedies as the layout states them (DVEXP-02)", () => {
  it("are absent without a plan, so a viewer without the grant has no remedies section", async () => {
    expect(whyNotLayout(ready(await denied(), { remedies: undefined }))?.remedies).toBeUndefined();
  });

  it("state their plan and button before a run, and warn when it reaches the host", async () => {
    const layout = whyNotLayout(ready(await denied(), { remedies: { runs: 4, causesIO: true } }));
    expect(layout?.remedies?.heading).toBe("remedies");
    expect(layout?.remedies?.plan).toEqual({ text: whyNotText.remediesPlan({ runs: 4, causesIO: true }), tone: "warn" });
    expect(layout?.remedies?.button).toEqual({ label: "Verify remedies", disabled: false });
    expect(layout?.remedies?.results).toBeUndefined();
  });

  it("are verifying while a run is in flight, and the evaluate-all block waits beside it with its button held", async () => {
    const reading = await denied();
    expect(whyNotLayout(running(reading, "remedies", 2, 5))?.remedies?.running).toEqual({ line: "Verifying 2 of 5.", stop: "Stop verifying" });
    const waiting = whyNotLayout(running(reading, "remedies", 2, 5))?.evaluateAll;
    expect(waiting?.button).toEqual({ label: "Evaluate all branches", disabled: true });
    expect(waiting?.running).toBeUndefined();
  });

  it("keep the evaluated branches in the measured list for the length of a remedies run", async () => {
    const reading = await denied();
    const evaluated = EvaluateAllOutcome.Evaluated({ whyNot: measuredOnRequest(reading), unsupplied: [] });
    const before = whyNotLayout(ready(reading, { evaluated, remedies: PLAN }));
    const during = whyNotLayout(running(reading, "remedies", 1, 3, evaluated));
    expect(during?.measured).toEqual(before?.measured);
    expect(during?.unmeasured).toBeUndefined();
    expect(during?.evaluateAll).toBeUndefined();
  });

  it("list results in the model's order, each in its class's ink, with a combined fix led by its branch", async () => {
    const report = RemedyReport.Verified({
      remedies: [
        verifiedRemedy("with role admin", RemedyResult.VerifiedAllow(), { kind: "combined", branchRank: 1 }),
        verifiedRemedy("with role admin", RemedyResult.VerifiedAllow()),
        verifiedRemedy("with role editor", RemedyResult.DoesNotSuffice({ verdict: "Deny" })),
        verifiedRemedy("with attribute dept", RemedyResult.CouldNotVerify({ error: "AttributeResolveError" })),
      ],
      skipped: [{ requirement: "attribute clearance", reason: "an empty `in` accepts nothing" }],
    });
    const layout = whyNotLayout(ready(await denied(), { remedies: { runs: 4, causesIO: false }, report }));
    const remedies = layout?.remedies;
    expect(remedies?.button).toBeUndefined();
    expect(remedies?.plan).toBeUndefined();
    expect(remedies?.results?.rows.map((row) => [row.text, row.result.text, row.result.tone])).toEqual([
      ["fix for branch 1: with role admin", "✓ verified: this would allow", "allow"],
      ["with role admin", "✓ verified: this would allow", "allow"],
      ["with role editor", "does not suffice: still Deny", "muted"],
      ["with attribute dept", "! could not verify: AttributeResolveError. A failure is not a denial.", "warn"],
    ]);
    expect(new Set(remedies?.results?.rows.map((row) => row.key)).size).toBe(4);
    expect(remedies?.results?.skipped).toEqual({
      heading: "no remedy could be built for",
      lines: ["attribute clearance — an empty `in` accepts nothing"],
    });
  });

  it("say none was found, in its own sentence, when the report lists nothing", async () => {
    const report = RemedyReport.Verified({ remedies: [], skipped: [] });
    const layout = whyNotLayout(ready(await denied(), { remedies: PLAN, report }));
    expect(layout?.remedies?.results?.none).toBe("No remedy was found: no edit built from this policy makes it allow.");
    expect(layout?.remedies?.results?.skipped).toBeUndefined();
  });

  it("a failed verification is could not verify, never does not suffice", async () => {
    const report = RemedyReport.Verified({
      remedies: [verifiedRemedy("with role admin", RemedyResult.CouldNotVerify({ error: "MissingResource" }))],
      skipped: [],
    });
    const rows = whyNotLayout(ready(await denied(), { remedies: PLAN, report }))?.remedies?.results?.rows;
    expect(rows?.[0]?.result.text).toContain("could not verify: MissingResource");
    expect(rows?.[0]?.result.text).not.toContain("does not suffice");
  });

  it("a calibration refusal or a refused source replaces the results, and the button stays", async () => {
    const reading = await denied();
    const refused = whyNotLayout(ready(reading, { remedies: PLAN, report: RemedyReport.NotCalibrated({ refusal: REFUSAL }) }));
    expect(refused?.remedies?.card?.title).toBe("The simulation does not reproduce this decision.");
    expect(refused?.remedies?.results).toBeUndefined();
    expect(refused?.remedies?.button?.disabled).toBe(false);
    const declined = whyNotLayout(ready(reading, { remedies: PLAN, report: RemedyReport.Refused({ reason: "no source" }) }));
    expect(declined?.remedies?.notes).toEqual([{ text: "A run would be refused: no source", tone: "warn" }]);
  });

  it("a stopped verification says nothing was changed", async () => {
    const layout = whyNotLayout(ready(await denied(), { remedies: PLAN, stopped: "remedies" }));
    expect(layout?.remedies?.notes).toEqual([{ text: "Stopped. No branch was changed.", tone: "muted" }]);
  });
});

describe("focusAfter", () => {
  it("moves to the measured list's heading when an evaluate-all result replaced the button", async () => {
    const reading = await denied();
    const done = ready(reading, { evaluated: EvaluateAllOutcome.Evaluated({ whyNot: measuredOnRequest(reading), unsupplied: [] }) });
    expect(focusAfter(running(reading, "evaluateAll"), done)).toBe("measured");
  });

  it("moves to the unmeasured list when no branch became measured", async () => {
    const reading = await denied();
    const none = WhyNot.Denied({ ...reading, branches: reading.branches.filter((branch) => !branch.measured) });
    const done = ready(reading, { evaluated: EvaluateAllOutcome.Evaluated({ whyNot: none, unsupplied: [] }) });
    expect(focusAfter(running(reading, "evaluateAll"), done)).toBe("unmeasured");
  });

  it("returns to the run's button after a stop, a failure, a refusal and a calibration refusal", async () => {
    const reading = await denied();
    const before = running(reading, "evaluateAll");
    expect(focusAfter(before, ready(reading, { stopped: "evaluateAll" }))).toBe("evaluateAllButton");
    for (const evaluated of [
      EvaluateAllOutcome.Failed({ error: "x" }),
      EvaluateAllOutcome.Refused({ reason: "x" }),
      EvaluateAllOutcome.NotCalibrated({ refusal: REFUSAL }),
    ]) {
      expect(focusAfter(before, ready(reading, { evaluated }))).toBe("evaluateAllButton");
    }
    expect(focusAfter(running(reading, "remedies"), ready(reading, { remedies: PLAN, stopped: "remedies" }))).toBe("remediesButton");
  });

  it("moves to the remedies heading when the report replaced its button", async () => {
    const reading = await denied();
    const report = RemedyReport.Verified({ remedies: [], skipped: [] });
    expect(focusAfter(running(reading, "remedies"), ready(reading, { remedies: PLAN, report }))).toBe("remediesHeading");
    expect(focusAfter(running(reading, "remedies"), ready(reading, { remedies: PLAN, report: RemedyReport.Refused({ reason: "x" }) }))).toBe(
      "remediesButton",
    );
  });

  it("moves nothing for a progress step, a first read, another entry or a state that was not running", async () => {
    const reading = await denied();
    expect(focusAfter(running(reading, "evaluateAll", 1), running(reading, "evaluateAll", 2))).toBeUndefined();
    expect(focusAfter(WhyNotState.NoDenial(), ready(reading))).toBeUndefined();
    expect(focusAfter(ready(reading), ready(reading, { stopped: "evaluateAll" }))).toBeUndefined();
    expect(focusAfter(running(reading, "evaluateAll"), WhyNotState.NoDenial())).toBeUndefined();
    const elsewhere = ready(reading, { entryKey: "other" });
    expect(focusAfter(running(reading, "evaluateAll"), elsewhere)).toBeUndefined();
  });
});

describe("announcementAfter", () => {
  it("says a finished evaluate-all by the branches it measured, or by its refusal title or failure sentence", async () => {
    const reading = await denied();
    const before = running(reading, "evaluateAll");
    const done = ready(reading, { evaluated: EvaluateAllOutcome.Evaluated({ whyNot: measuredOnRequest(reading), unsupplied: [] }) });
    expect(announcementAfter(before, done)).toBe("Evaluated 1 branch.");
    expect(announcementAfter(before, ready(reading, { evaluated: EvaluateAllOutcome.NotCalibrated({ refusal: REFUSAL }) }))).toBe(
      "The simulation does not reproduce this decision.",
    );
    expect(announcementAfter(before, ready(reading, { evaluated: EvaluateAllOutcome.Failed({ error: "Boom" }) }))).toBe(
      "Evaluate all branches could not finish: Boom. Nothing above was changed.",
    );
  });

  it("counts the classes of a finished verification, omits a zero part, and says none was found", async () => {
    const reading = await denied();
    const before = running(reading, "remedies");
    const report = RemedyReport.Verified({
      remedies: [
        verifiedRemedy("a", RemedyResult.VerifiedAllow()),
        verifiedRemedy("b", RemedyResult.VerifiedAllow()),
        verifiedRemedy("c", RemedyResult.CouldNotVerify({ error: "X" })),
      ],
      skipped: [],
    });
    expect(announcementAfter(before, ready(reading, { remedies: PLAN, report }))).toBe("2 verified, 1 could not be verified.");
    expect(announcementAfter(before, ready(reading, { remedies: PLAN, report: RemedyReport.Verified({ remedies: [], skipped: [] }) }))).toBe(
      "No remedy was found.",
    );
  });

  it("says nothing for a progress step, a stop, a first read or another entry", async () => {
    const reading = await denied();
    expect(announcementAfter(running(reading, "evaluateAll", 1), running(reading, "evaluateAll", 2))).toBeUndefined();
    expect(announcementAfter(running(reading, "evaluateAll"), ready(reading, { stopped: "evaluateAll" }))).toBeUndefined();
    expect(announcementAfter(WhyNotState.NoDenial(), ready(reading))).toBeUndefined();
    expect(announcementAfter(running(reading, "evaluateAll"), WhyNotState.NoDenial())).toBeUndefined();
  });
});
