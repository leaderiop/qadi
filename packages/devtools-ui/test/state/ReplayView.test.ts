/**
 * What the replay section shows for each state of the replay session (ADR-QD-247, DVPOL-04, BEH-QD-1013, INV-QD-495,
 * T-125-80).
 *
 * The states are built directly from values of the model's own types: the layout is a function of them and of which
 * disclosures are open, and the pass that produced a report is the model's tests' to pin. The scope block is pinned
 * for every state that has a result, because a flip list without it reads as a claim about decisions that were not run.
 */
import { describe, expect, it } from "vitest";
import { Decided, hasRole } from "@qadi/core";
import { DropTotal, ImpactReplayState, ReplayResult, dockText, impactReplayText } from "@qadi/devtools";
import type { ImpactReplayPlan, ImpactReplayReport, ReplayScope, TimelineDecision } from "@qadi/devtools";
import { noReplayViewState, replayView } from "../../src/state/ReplayView.ts";
import type { ReplayLayout, ReplayViewState } from "../../src/state/ReplayView.ts";
import { toggled } from "../../src/state/DiffView.ts";
import { entryOf } from "../support/simulation.ts";
import { allow, decisionRecord, deny } from "../support/records.ts";

const policy = hasRole("editor");

const decisionEntry = (evaluationId: string): TimelineDecision => {
  const entry = entryOf(decisionRecord({ evaluationId, policy, subjectId: `user-${evaluationId}`, action: "read" }));
  if (entry._tag !== "TimelineDecision") throw new Error("expected a decision entry");
  return entry;
};

const planOf = (records: number, entries: ReadonlyArray<TimelineDecision> = [], otherRevisions = 0): ImpactReplayPlan => ({
  name: "docs.edit",
  hash: "3fa2c1d0",
  records,
  otherRevisions,
  maxEvaluations: 2 * records,
  causesIO: false,
  entries,
});

const scope: ReplayScope = { drops: DropTotal.Exact({ count: 0 }), retained: 500 };

const reportOf = (over: Partial<ImpactReplayReport> = {}): ImpactReplayReport => ({
  plan: planOf(3),
  calibrated: 3,
  same: 3,
  changed: 0,
  unreplayable: [],
  failed: [],
  flips: [],
  omittedFlips: 0,
  window: { first: 1_000, last: 3_000, environments: ["Server"] },
  byEnvironment: [{ environment: "Server", of: 3, replayed: 3, first: 1_000, last: 3_000 }],
  ...over,
});

const flipOf = (evaluationId: string) =>
  ReplayResult.Changed({
    evaluationId,
    kind: "verdict",
    before: new Decided({ decision: allow({ evaluationId }) }),
    after: new Decided({ decision: deny({ evaluationId }) }),
  });

const layoutOf = (state: ImpactReplayState, open: ReplayViewState = noReplayViewState): ReplayLayout => {
  const layout = replayView(state, open);
  if (layout === undefined) throw new Error("expected a layout");
  return layout;
};

const scopeText = (layout: ReplayLayout): string => (layout.scope?.lines ?? []).map(({ text }) => text).join("\n");

describe("each state of the session has its own layout", () => {
  it("Unavailable shows nothing at all, not a placeholder", () => {
    expect(replayView(ImpactReplayState.Unavailable(), noReplayViewState)).toBeUndefined();
  });

  it("Planned says the cost before the run and offers the run, with no scope yet", () => {
    const layout = layoutOf(ImpactReplayState.Planned({ plan: planOf(3), scope }));
    expect(layout.heading).toBe("replay against recorded decisions");
    expect(layout.plan).toBe(impactReplayText.plan({ name: "docs.edit", hash: "3fa2c1d0", records: 3, maxEvaluations: 6 }));
    expect(layout.run).toEqual({ run: { text: dockText.replay.run, disabled: false }, stop: undefined, status: undefined });
    expect(layout.scope).toBeUndefined();
    expect(layout.summary).toBeUndefined();
  });

  it("Empty says there is nothing to replay and still states the scope, with no run to press", () => {
    const layout = layoutOf(ImpactReplayState.Empty({ plan: planOf(0), scope }));
    expect(layout.nothing).toBe(impactReplayText.nothingToReplay({ name: "docs.edit", hash: "3fa2c1d0" }));
    expect(layout.plan).toBeUndefined();
    expect(layout.run).toBeUndefined();
    expect(layout.scope?.heading).toBe("what this covers");
    expect(scopeText(layout)).toContain("Replayed 0 of 0 recorded decisions of docs.edit (revision 3fa2c1d0).");
    expect(scopeText(layout)).toContain("no records lost");
    expect(scopeText(layout)).toContain("The timeline holds the newest 500 records.");
  });

  it("the first pass reads Calibrating with Stop replay and the run disabled", () => {
    const layout = layoutOf(ImpactReplayState.Calibrating({ plan: planOf(120), scope, done: 25, total: 120 }));
    expect(layout.run).toEqual({
      run: { text: "Replay decisions", disabled: true },
      stop: "Stop replay",
      status: { text: "Calibrating 25 of 120.", warn: false },
    });
    expect(layout.plan).toBeUndefined();
  });

  it("the second pass reads how many reproduce and how far the draft has got", () => {
    const layout = layoutOf(ImpactReplayState.Replaying({ plan: planOf(120), scope, calibrated: 90, done: 25, total: 90 }));
    expect(layout.run?.status).toEqual({ text: "90 of 120 reproduce. Replaying 25 of 90.", warn: false });
    expect(layout.run?.stop).toBe("Stop replay");
  });

  it("a run stopped in the calibration pass says so and still states its scope, with nothing replayed", () => {
    const layout = layoutOf(
      ImpactReplayState.Cancelled({
        plan: planOf(120),
        scope,
        pass: "calibration",
        done: 25,
        total: 120,
        partial: { calibrated: undefined, replayed: 0 },
      }),
    );
    expect(layout.run?.status?.text).toBe("Cancelled after 25 of 120 in the calibration pass. The counts below are partial.");
    expect(layout.run?.run.disabled).toBe(false);
    expect(layout.calibration).toBeUndefined();
    expect(layout.summary).toBeUndefined();
    expect(layout.scope?.heading).toBe("what this covers");
    expect(scopeText(layout)).toContain("Replayed 0 of 120 recorded decisions of docs.edit (revision 3fa2c1d0).");
  });

  it("a run stopped in the replay pass keeps the calibration it finished and the share it replayed", () => {
    const layout = layoutOf(
      ImpactReplayState.Cancelled({
        plan: planOf(120),
        scope,
        pass: "replay",
        done: 25,
        total: 90,
        partial: { calibrated: 90, replayed: 25 },
      }),
    );
    expect(layout.run?.status?.text).toBe("Cancelled after 25 of 90 in the replay pass. The counts below are partial.");
    expect(layout.calibration).toBe("90 of 120 reproduce.");
    expect(scopeText(layout)).toContain("Replayed 25 of 120 recorded decisions of docs.edit (revision 3fa2c1d0).");
  });

  it("a run that ended on a defect says so in warning tone, shows no result and still states its scope", () => {
    const layout = layoutOf(ImpactReplayState.RunFailed({ plan: planOf(3), scope, error: "Defect" }));
    expect(layout.run?.status).toEqual({ text: impactReplayText.runFailed("Defect"), warn: true });
    expect(layout.summary).toBeUndefined();
    expect(layout.flips).toBeUndefined();
    expect(layout.scope?.heading).toBe("what this covers");
  });
});

describe("a result", () => {
  it("with nothing changed says so with both numbers, lists no flip, and states its scope", () => {
    const layout = layoutOf(ImpactReplayState.Done({ report: reportOf(), scope }));
    expect(layout.calibration).toBe("3 of 3 reproduce.");
    expect(layout.summary).toBe("No recorded decision changed among 3 compared.");
    expect(layout.flips).toBeUndefined();
    expect(layout.scope?.heading).toBe("what this covers");
    expect(scopeText(layout)).toMatch(/^Replayed 3 of 3 recorded decisions of docs\.edit \(revision 3fa2c1d0\), between \d\d:\d\d:\d\d and \d\d:\d\d:\d\d on the server's clock\.$/m);
  });

  it("with changes says how many of how many, to one decimal", () => {
    const layout = layoutOf(
      ImpactReplayState.Done({
        report: reportOf({ plan: planOf(3, [decisionEntry("ev-1")]), same: 2, changed: 1, flips: [flipOf("ev-1")] }),
        scope,
      }),
    );
    expect(layout.summary).toBe("1 changed of 3 compared (33.3%).");
    expect(layout.flips?.rows.map(({ key }) => key)).toEqual(["ev-1"]);
  });

  it("states one replayed line however many environments, each with its own window in lower case, and none for an environment that replayed nothing", () => {
    const layout = layoutOf(
      ImpactReplayState.Done({
        report: reportOf({
          byEnvironment: [
            { environment: "Server", of: 2, replayed: 2, first: 1_000, last: 2_000 },
            { environment: "Client", of: 1, replayed: 0, first: undefined, last: undefined },
          ],
        }),
        scope,
      }),
    );
    const lines = (layout.scope?.lines ?? []).filter(({ id }) => id.startsWith("replayed")).map(({ text }) => text);
    expect(lines).toHaveLength(1);
    expect(lines[0]).toContain("Replayed 2 of 3 recorded decisions");
    expect(lines[0]).toContain("on the server's clock.");
    expect(lines[0]).not.toContain("client");

    const both = layoutOf(
      ImpactReplayState.Done({
        report: reportOf({
          byEnvironment: [
            { environment: "Server", of: 2, replayed: 2, first: 1_000, last: 2_000 },
            { environment: "Client", of: 1, replayed: 1, first: 1_500, last: 1_500 },
          ],
        }),
        scope,
      }),
    );
    const single = (both.scope?.lines ?? []).filter(({ id }) => id.startsWith("replayed")).map(({ text }) => text);
    expect(single).toHaveLength(1);
    expect(single[0]).toMatch(/on the server's clock and between .* on the client's clock\.$/);
  });

  it("a replay that reproduced records the draft could not run on says so, and never counts them replayed", () => {
    const layout = layoutOf(
      ImpactReplayState.Done({
        report: reportOf({ calibrated: 27, same: 0, changed: 0, byEnvironment: [{ environment: "Client", of: 42, replayed: 0, first: undefined, last: undefined }] }),
        scope,
      }),
    );
    expect(layout.summary).toBe("None of the 27 that reproduce could run under the draft: it asks something the records did not answer.");
    expect(scopeText(layout)).toContain("Replayed 0 of 42 recorded decisions of docs.edit (revision 3fa2c1d0).");
  });

  it("names the other revisions that were not replayed, and says nothing of them at zero", () => {
    const some = layoutOf(ImpactReplayState.Done({ report: reportOf({ plan: planOf(3, [], 4) }), scope }));
    expect(scopeText(some)).toContain("4 records of other revisions of docs.edit were not replayed.");
    expect(scopeText(layoutOf(ImpactReplayState.Done({ report: reportOf(), scope })))).not.toContain("other revisions");
  });

  it("an exact drop count reads as the records lost in warning tone, and an unknown one as at least that many, never as zero", () => {
    const lost = layoutOf(ImpactReplayState.Done({ report: reportOf(), scope: { ...scope, drops: DropTotal.Exact({ count: 7 }) } }));
    expect(lost.scope?.lines.find(({ id }) => id === "drops")).toEqual({ id: "drops", text: "7 records lost", warn: true });

    const unknown = layoutOf(ImpactReplayState.Done({ report: reportOf(), scope: { ...scope, drops: DropTotal.AtLeast({ count: 3 }) } }));
    expect(unknown.scope?.lines.find(({ id }) => id === "drops")).toEqual({ id: "drops", text: "at least 3 records lost", warn: true });

    const none = layoutOf(ImpactReplayState.Done({ report: reportOf(), scope }));
    expect(none.scope?.lines.find(({ id }) => id === "drops")).toEqual({ id: "drops", text: "no records lost", warn: false });

    const nothingKnown = layoutOf(ImpactReplayState.Done({ report: reportOf(), scope: { ...scope, drops: DropTotal.AtLeast({ count: 0 }) } }));
    expect(nothingKnown.scope?.lines.find(({ id }) => id === "drops")?.text).not.toMatch(/\b0 records lost/);
    expect(nothingKnown.scope?.lines.find(({ id }) => id === "drops")?.warn).toBe(true);
  });
});

describe("the records that could not be replayed", () => {
  const unreplayable = [
    { reason: "Withheld", evaluationIds: ["ev-a", "ev-b"] },
    { reason: "DoesNotReproduce", evaluationIds: ["ev-c"] },
  ] as const;
  const done = ImpactReplayState.Done({ report: reportOf({ unreplayable, failed: ["ev-f"] }), scope });

  it("one disclosure per reason with its count, closed, then open to the evaluation ids", () => {
    const closed = layoutOf(done);
    expect(closed.scope?.unreplayable?.lead).toBe("3 could not be replayed:");
    expect(closed.scope?.unreplayable?.reasons.map(({ label, open, ids }) => ({ label, open, ids }))).toEqual([
      { label: "withheld from this viewer (2)", open: false, ids: [] },
      { label: "the seed did not reproduce the recorded decision (1)", open: false, ids: [] },
    ]);

    const opened = layoutOf(done, { ...noReplayViewState, reasons: toggled([], "Withheld") });
    expect(opened.scope?.unreplayable?.reasons[0]).toMatchObject({ open: true, ids: ["ev-a", "ev-b"] });
    expect(opened.scope?.unreplayable?.reasons[1]).toMatchObject({ open: false, ids: [] });
  });

  it("the failed line is warn-toned, says a failure is not a denial, and has its own disclosure", () => {
    const closed = layoutOf(done);
    expect(closed.scope?.failed).toEqual({
      key: "Failed",
      label: "1 failed under the draft. A failure is not a denial.",
      warn: true,
      open: false,
      ids: [],
    });
    expect(layoutOf(done, { ...noReplayViewState, reasons: ["Failed"] }).scope?.failed?.ids).toEqual(["ev-f"]);
  });

  it("no reason line and no failed line when there is none", () => {
    const layout = layoutOf(ImpactReplayState.Done({ report: reportOf(), scope }));
    expect(layout.scope?.unreplayable).toBeUndefined();
    expect(layout.scope?.failed).toBeUndefined();
  });
});

describe("the flips", () => {
  it("a flip's row names the question from its record, both verdicts, the kind and the evaluation, and opens to no columns until asked", () => {
    const layout = layoutOf(
      ImpactReplayState.Done({
        report: reportOf({ plan: planOf(3, [decisionEntry("ev-1")]), same: 2, changed: 1, flips: [flipOf("ev-1")] }),
        scope,
      }),
    );
    const [flip] = layout.flips?.rows ?? [];
    expect(flip).toMatchObject({
      key: "ev-1",
      question: "user-ev-1 · read · no resource",
      before: "Allow",
      after: "Deny",
      kind: "verdict changed",
      evaluation: "evaluation ev-1",
    });
    expect(flip?.explanations).toEqual({ button: "Show both explanations", open: false, columns: undefined });
  });

  it("an open flip is headed Recorded and Draft, each a tree over its own trace, and needs the draft to draw the second", () => {
    const state = ImpactReplayState.Done({
      report: reportOf({ plan: planOf(3, [decisionEntry("ev-1")]), same: 2, changed: 1, flips: [flipOf("ev-1")] }),
      scope,
    });
    const open: ReplayViewState = { ...noReplayViewState, explanations: ["ev-1"] };
    const layout = replayView(state, open, { draft: hasRole("owner") });
    const [flip] = layout?.flips?.rows ?? [];
    expect(flip?.explanations.button).toBe("Hide both explanations");
    expect(flip?.explanations.columns?.map(({ heading }) => heading)).toEqual(["Recorded", "Draft"]);
    expect(replayView(state, open, { draft: undefined })?.flips?.rows[0]?.explanations.columns).toBeUndefined();
  });

  it("past the bound the list holds 200 cards and says how many more changed decisions are not listed", () => {
    const ids = Array.from({ length: 200 }, (_, index) => `ev-${String(index)}`);
    const layout = layoutOf(
      ImpactReplayState.Done({
        report: reportOf({
          plan: planOf(260, ids.map(decisionEntry)),
          same: 10,
          changed: 250,
          flips: ids.map(flipOf),
          omittedFlips: 50,
        }),
        scope,
      }),
    );
    expect(layout.flips?.rows).toHaveLength(200);
    expect(layout.flips?.omitted).toBe("50 more changed decisions not listed.");
    expect(layout.summary).toBe("250 changed of 260 compared (96.2%).");
    expect(layout.scope?.heading).toBe("what this covers");
  });

  it("no omitted line when nothing was left out", () => {
    const layout = layoutOf(
      ImpactReplayState.Done({
        report: reportOf({ plan: planOf(3, [decisionEntry("ev-1")]), same: 2, changed: 1, flips: [flipOf("ev-1")] }),
        scope,
      }),
    );
    expect(layout.flips?.omitted).toBeUndefined();
  });
});

describe("the scope lines carry their ids and tones, and a state that runs or ends is no warning", () => {
  const tones = (layout: ReplayLayout) => (layout.scope?.lines ?? []).map(({ id, warn }) => [id, warn]);

  it("a report's lines are the replayed line, the drops, the other revisions and the retention, none a warning while nothing was lost", () => {
    const layout = layoutOf(ImpactReplayState.Done({ report: reportOf({ plan: planOf(3, [], 2) }), scope }));
    expect(tones(layout)).toEqual([["replayed", false], ["drops", false], ["other-revisions", false], ["retention", false]]);
    expect(layout.scope?.lines[2]?.text).toBe(impactReplayText.scope.otherRevisions(2, "docs.edit"));
    expect(layout.scope?.lines[3]?.text).toBe(impactReplayText.scope.retention(500));
  });

  it("a report with no environment row states one replayed line for the calibration with no window and no environment", () => {
    const layout = layoutOf(ImpactReplayState.Done({ report: reportOf({ byEnvironment: [] }), scope }));
    expect(layout.scope?.lines[0]).toEqual({
      id: "replayed",
      text: impactReplayText.scope.replayed({ replayed: 3, of: 3, name: "docs.edit", hash: "3fa2c1d0" }),
      warn: false,
    });
  });

  it("an environment states its window only when it replayed something and both ends are known", () => {
    const line = (row: ImpactReplayReport["byEnvironment"][number]) =>
      layoutOf(ImpactReplayState.Done({ report: reportOf({ byEnvironment: [row] }), scope })).scope?.lines[0]?.text;
    const bare = impactReplayText.scope.replayed({ replayed: 3, of: 3, name: "docs.edit", hash: "3fa2c1d0" });
    expect(line({ environment: "Server", of: 3, replayed: 0, first: 1_000, last: 3_000 })).not.toContain(":");
    expect(line({ environment: "Server", of: 3, replayed: 3, first: undefined, last: 3_000 })).toBe(bare);
    expect(line({ environment: "Server", of: 3, replayed: 3, first: 1_000, last: undefined })).toBe(bare);
    expect(line({ environment: "Server", of: 3, replayed: 3, first: 1_000, last: 3_000 })).not.toBe(bare);
  });

  it("an unreplayable reason is not a warning, and the failed disclosure is", () => {
    const done = ImpactReplayState.Done({
      report: reportOf({ unreplayable: [{ reason: "Withheld", evaluationIds: ["ev-a"] }], failed: ["ev-f"] }),
      scope,
    });
    const layout = layoutOf(done);
    expect(layout.scope?.unreplayable?.reasons.map(({ warn }) => warn)).toEqual([false]);
    expect(layout.scope?.failed?.warn).toBe(true);
  });

  it("a replay that is running, planned, stopped or done states no warning, and Done offers a run and no stop", () => {
    const cancelled = layoutOf(
      ImpactReplayState.Cancelled({ plan: planOf(120), scope, pass: "replay", done: 25, total: 90, partial: { calibrated: 90, replayed: 25 } }),
    );
    expect(cancelled.run?.status?.warn).toBe(false);
    expect(cancelled.run?.stop).toBeUndefined();
    expect(cancelled.run?.run).toEqual({ text: dockText.replay.run, disabled: false });
    expect(tones(cancelled).every(([, warn]) => warn === false)).toBe(true);
    const done = layoutOf(ImpactReplayState.Done({ report: reportOf(), scope }));
    expect(done.run).toEqual({ run: { text: dockText.replay.run, disabled: false }, stop: undefined, status: undefined });
    const failed = layoutOf(ImpactReplayState.RunFailed({ plan: planOf(3), scope, error: "Defect" }));
    expect(failed.run?.run.disabled).toBe(false);
    expect(failed.run?.status?.warn).toBe(true);
  });

  it("a flip whose record the plan no longer holds is named from its own verdicts, with no action and no resource", () => {
    const layout = layoutOf(ImpactReplayState.Done({ report: reportOf({ changed: 1, flips: [flipOf("ev-gone")] }), scope }));
    const question = layout.flips?.rows[0]?.question;
    expect(question).toContain("no action");
    expect(question).toContain("no resource");
  });
});
