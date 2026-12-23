/**
 * The Why not sub-view as pure state: what the panel paints, in order, the focus a finished run earns and the
 * sentence it announces (ADR-QD-246, DVEXP-01, DVEXP-02, INV-QD-478).
 *
 * `whyNotLayout` reads the model's `WhyNotState` and answers the sections of the panel top-down, each already
 * worded by `whyNotText`, so the component paints it and counts, ranks, words and filters nothing. A section the
 * state does not warrant is `undefined`, never an empty or disabled one: the remedies block exists only when the
 * model stated a remedies plan (it leaves it absent without the grant) or a remedies run is in flight, so a
 * viewer without the grant has no remedy element to hide (T-124-36).
 *
 * The layout paints the reading of the run's result when evaluate-all measured the branches, and the decision's
 * own reading otherwise. A run in flight paints the decision's reading, because the model keeps no partial answer.
 */
import {
  EvaluateAllOutcome,
  RemedyReport,
  RemedyResult,
  WhyNotBlocker,
  dockText,
  whyNotText,
} from "@qadi/devtools";
import type { CalibrationRefusal, VerifiedRemedy, WhyNot, WhyNotBranch, WhyNotState } from "@qadi/devtools";
import { skippedRemedyText } from "./WhatIfView.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;
type Ready = Extract<WhyNotState, { readonly _tag: "Ready" }>;
type Disclosed = Ready["whyNot"];

/** The ink a line is drawn in: the stylesheet's closed set, so a tone added here is a compile error there. */
export type Tone = "plain" | "deny" | "muted" | "warn" | "allow";

/** One sentence and its ink. */
export interface Line {
  readonly text: string;
  readonly tone: Tone;
}

/** One alternative that could have allowed: its line, the path after it and its leaves, denied first. */
export interface BranchCard {
  readonly key: string;
  readonly line: string;
  readonly path: string;
  readonly leaves: ReadonlyArray<Line>;
  /** `evaluated on request` for a branch a run measured, and the muted line under it. */
  readonly tag: string | undefined;
  readonly note: string | undefined;
}

/** A heading and the cards under it, one ordered list. */
export interface BranchList {
  readonly heading: string;
  readonly branches: ReadonlyArray<BranchCard>;
}

/** The card that replaces the results of a run whose replay did not reproduce the record. */
export interface RefusalCard {
  readonly title: string;
  readonly body: string;
  readonly fix: string;
  readonly action: string;
}

/** The button that starts a run: absent once its results took its place. */
export interface RunButton {
  readonly label: string;
  /** `aria-disabled`: a run is in flight or the source refuses it; the button stays and keeps focus. */
  readonly disabled: boolean;
}

/** A run in flight: the words beside it and the button that stops it. */
export interface RunningView {
  readonly line: string;
  readonly stop: string;
}

/** What both run blocks (evaluate-all and remedies) hold. */
export interface RunBlock {
  readonly plan: Line | undefined;
  readonly button: RunButton | undefined;
  /** The sentence that says why `button` is disabled; the button is described by it. */
  readonly refusal: string | undefined;
  readonly running: RunningView | undefined;
  readonly notes: ReadonlyArray<Line>;
  readonly card: RefusalCard | undefined;
}

/** One remedy row: the edit and what its run said. */
export interface RemedyRow {
  readonly key: string;
  readonly text: string;
  readonly result: Line;
}

/** The verified remedies, what none could be built for, or the sentence for none found. */
export interface RemedyResults {
  readonly rows: ReadonlyArray<RemedyRow>;
  readonly none: string | undefined;
  readonly skipped: { readonly heading: string; readonly lines: ReadonlyArray<string> } | undefined;
}

/** The remedies section of a viewer the server granted. */
export interface RemediesBlock extends RunBlock {
  readonly heading: string;
  readonly results: RemedyResults | undefined;
}

/** Everything the panel paints, top-down; a section that does not apply is `undefined`. */
export interface WhyNotLayout {
  readonly summary: string | undefined;
  readonly undisclosed: string | undefined;
  readonly blockers: { readonly heading: string; readonly lines: ReadonlyArray<Line> } | undefined;
  readonly measured: BranchList | undefined;
  readonly unmeasured: BranchList | undefined;
  readonly evaluateAll: RunBlock | undefined;
  readonly omitted: string | undefined;
  readonly remedies: RemediesBlock | undefined;
}

/** The elements a finished run moves focus to. */
export type FocusTarget = "measured" | "unmeasured" | "remediesHeading" | "evaluateAllButton" | "remediesButton";

export const SECTION_HEADINGS = whyNotText.headings;

export const BUTTON_LABELS = Object.freeze({ ...dockText.views.whyNot });

/** The label of the sub-view's one tabpanel inside the Inspector's, which a test names. */
export const WHY_NOT_REGION_LABEL = dockText.subViews.whyNot;

/** The ids the panel's headings and lines carry, derived from the dock's minted panel id so they are unique per mount. */
export const whyNotIds = (base: string) =>
  Object.freeze({
    blockers: `${base}-whynot-blockers`,
    measured: `${base}-whynot-measured`,
    unmeasured: `${base}-whynot-unmeasured`,
    remedies: `${base}-whynot-remedies`,
    evaluateAllRefusal: `${base}-whynot-evaluate-all-refusal`,
    remediesRefusal: `${base}-whynot-remedies-refusal`,
    evaluateAllCard: `${base}-whynot-evaluate-all-card`,
    remediesCard: `${base}-whynot-remedies-card`,
  });

const line = (text: string, tone: Tone = "plain"): Line => ({ text, tone });

const blockerTone = (blocker: WhyNotBlocker): Tone => (WhyNotBlocker.$is("DenyRowUndetermined")(blocker) ? "warn" : "deny");

const blockerLine = (blocker: WhyNotBlocker): Line => line(whyNotText.blocker(blocker), blockerTone(blocker));

/** The captions of what each leaf's run lacked, by the leaf's path. */
type Unsupplied = ReadonlyMap<string, ReadonlyArray<string>>;

const cardOf = (branch: WhyNotBranch, unsupplied: Unsupplied, denied: Denied): BranchCard => ({
  key: branch.path,
  line: whyNotText.branchLine(branch),
  path: whyNotText.branchPath(branch),
  leaves: [
    // One blocker at a time, so each line keeps its own tone.
    ...branch.blockedBy.flatMap((blocker) =>
      whyNotText.blockedBy(denied, { ...branch, blockedBy: [blocker] }).map((text) => line(text, blockerTone(blocker))),
    ),
    ...branch.denied.map((leaf) => line(whyNotText.denied(leaf), "deny")),
    ...branch.neverAsked.map((leaf) => {
      const fields = unsupplied.get(leaf.path);
      return line(fields === undefined ? whyNotText.neverAsked(leaf) : whyNotText.notSupplied(leaf, fields), "muted");
    }),
    // A leaf the run could not establish keeps that reading and also names what it lacked.
    ...branch.undetermined.flatMap((leaf) => {
      const fields = unsupplied.get(leaf.path);
      const said = line(whyNotText.undetermined(leaf), "warn");
      return fields === undefined ? [said] : [said, line(whyNotText.notSupplied(leaf, fields), "muted")];
    }),
  ],
  tag: branch.evaluatedOnRequest ? whyNotText.evaluatedOnRequest() : undefined,
  note: branch.evaluatedOnRequest ? whyNotText.notPartOfDecision() : undefined,
});

const listOf = (
  heading: string,
  branches: ReadonlyArray<WhyNotBranch>,
  unsupplied: Unsupplied,
  denied: Denied,
): BranchList | undefined =>
  branches.length === 0 ? undefined : { heading, branches: branches.map((branch) => cardOf(branch, unsupplied, denied)) };

const cardFor = ({
  refusal,
  difference,
}: {
  readonly refusal: CalibrationRefusal;
  readonly difference?: Parameters<typeof whyNotText.calibrationRefusal>[1];
}): RefusalCard => ({
  ...whyNotText.calibrationRefusal(refusal, difference),
  action: BUTTON_LABELS.openInSimulator,
});

const NO_BLOCK: RunBlock = { plan: undefined, button: undefined, refusal: undefined, running: undefined, notes: [], card: undefined };

/** The reading the panel paints: a finished evaluate-all's, else the decision's. */
const paintedOf = (state: Exclude<WhyNotState, { readonly _tag: "NoDenial" }>, reading: Denied): Denied =>
  EvaluateAllOutcome.$is("Evaluated")(state.evaluated) ? state.evaluated.whyNot : reading;

/** The block of a run that has not started or has ended: the plan, the button and what the last run said. */
const idleBlock = (
  plan: { readonly runs: number; readonly causesIO: boolean } | { readonly refused: string },
  label: string,
  planText: (plan: { readonly runs: number; readonly causesIO: boolean }) => string,
): Pick<RunBlock, "plan" | "button" | "refusal"> =>
  "refused" in plan
    ? { plan: undefined, button: { label, disabled: true }, refusal: whyNotText.runRefused(plan.refused) }
    : { plan: line(planText(plan), plan.causesIO ? "warn" : "plain"), button: { label, disabled: false }, refusal: undefined };

const evaluateAllBlock = (state: Exclude<WhyNotState, { readonly _tag: "NoDenial" }>): RunBlock | undefined => {
  if (state._tag === "Running") {
    // A remedies run leaves this block as it was, its button held disabled, so the content above the reader does not move.
    if (EvaluateAllOutcome.$is("Evaluated")(state.evaluated)) return undefined;
    return {
      ...NO_BLOCK,
      button: { label: BUTTON_LABELS.evaluateAll, disabled: true },
      running:
        state.run === "evaluateAll"
          ? { line: whyNotText.evaluating(state.done, state.total), stop: BUTTON_LABELS.stopEvaluating }
          : undefined,
    };
  }
  const last = state.evaluated;
  if (EvaluateAllOutcome.$is("Evaluated")(last)) return undefined;
  const stopped = state.stopped === "evaluateAll" ? [line(whyNotText.stopped(), "muted")] : [];
  const said =
    last === undefined
      ? []
      : EvaluateAllOutcome.$match(last, {
          Evaluated: () => [],
          NotCalibrated: () => [],
          Refused: ({ reason }) => [line(whyNotText.runRefused(reason), "warn")],
          Failed: ({ error }) => [line(whyNotText.evaluateAllFailed(error), "warn")],
        });
  return {
    ...idleBlock(state.evaluateAll, BUTTON_LABELS.evaluateAll, whyNotText.evaluateAllPlan),
    running: undefined,
    notes: [...stopped, ...said],
    card: EvaluateAllOutcome.$is("NotCalibrated")(last) ? cardFor(last) : undefined,
  };
};

const remedyTone: (result: RemedyResult) => Tone = RemedyResult.$match({
  VerifiedAllow: (): Tone => "allow",
  RestsOnUnsupplied: (): Tone => "warn",
  DoesNotSuffice: (): Tone => "muted",
  CouldNotVerify: (): Tone => "warn",
});

const remedyRow = (remedy: VerifiedRemedy, at: number): RemedyRow => ({
  key: `${String(at)}`,
  text:
    remedy.kind === "combined" && remedy.branchRank !== undefined
      ? `${whyNotText.combinedLead(remedy.branchRank)} ${remedy.label}`
      : remedy.label,
  result: line(
    whyNotText.remedyResult(remedy.result),
    remedyTone(remedy.result),
  ),
});

const resultsOf = (report: Extract<RemedyReport, { readonly _tag: "Verified" }>): RemedyResults => ({
  rows: report.remedies.map(remedyRow),
  none: report.remedies.length === 0 ? whyNotText.noRemedy() : undefined,
  skipped:
    report.skipped.length === 0
      ? undefined
      : { heading: SECTION_HEADINGS.skipped, lines: report.skipped.map(skippedRemedyText) },
});

/** What verifying remedies would cost, or why it cannot: the model's own plan of a run. */
type RemediesPlan = Parameters<typeof idleBlock>[0];

/** The remedies block while a verification is in flight: its button held disabled, and the progress beside its stop. */
export const remediesRunningBlock = (done: number, total: number): RemediesBlock => ({
  ...NO_BLOCK,
  heading: SECTION_HEADINGS.remedies,
  results: undefined,
  button: { label: BUTTON_LABELS.verifyRemedies, disabled: true },
  running: { line: whyNotText.verifying(done, total), stop: BUTTON_LABELS.stopVerifying },
});

/**
 * The remedies block with no verification in flight: the plan and its button until a report took their place, then what the
 * report says. Shared by the Why not view and a who-can row's disclosure, so a remedy is worded and toned once.
 */
export const remediesIdleBlock = (plan: RemediesPlan, report: RemedyReport | undefined, stopped: boolean): RemediesBlock => {
  const verified = RemedyReport.$is("Verified")(report) ? report : undefined;
  const notes: ReadonlyArray<Line> = [
    ...(stopped ? [line(whyNotText.stopped(), "muted")] : []),
    ...(RemedyReport.$is("Refused")(report) ? [line(whyNotText.runRefused(report.reason), "warn")] : []),
  ];
  return {
    ...idleBlock(plan, BUTTON_LABELS.verifyRemedies, whyNotText.remediesPlan),
    // Its results took the button's place, so the plan sentence, said before a run and never after it, goes with it.
    ...(verified === undefined ? {} : { plan: undefined, button: undefined, refusal: undefined }),
    heading: SECTION_HEADINGS.remedies,
    running: undefined,
    notes,
    card: RemedyReport.$is("NotCalibrated")(report) ? cardFor(report) : undefined,
    results: verified === undefined ? undefined : resultsOf(verified),
  };
};

const remediesBlock = (state: Exclude<WhyNotState, { readonly _tag: "NoDenial" }>): RemediesBlock | undefined => {
  if (state._tag === "Running") return state.run === "remedies" ? remediesRunningBlock(state.done, state.total) : undefined;
  // The model leaves the plan absent without the grant, so no remedy element exists for a viewer who may not see one.
  if (state.remedies === undefined) return undefined;
  return remediesIdleBlock(state.remedies, state.report, state.stopped === "remedies");
};

const NOTHING: WhyNotLayout = {
  summary: undefined,
  undisclosed: undefined,
  blockers: undefined,
  measured: undefined,
  unmeasured: undefined,
  evaluateAll: undefined,
  omitted: undefined,
  remedies: undefined,
};

/** The panel's sections for `state`, or `undefined` when the selection is not a recorded denial. */
export const whyNotLayout = (state: WhyNotState): WhyNotLayout | undefined => {
  if (state._tag === "NoDenial") return undefined;
  const reading: Disclosed = state.whyNot;
  if (reading._tag === "Undisclosed") return { ...NOTHING, undisclosed: whyNotText.undisclosed() };
  const painted = paintedOf(state, reading);
  const unsupplied: Unsupplied = new Map(
    EvaluateAllOutcome.$is("Evaluated")(state.evaluated)
      ? state.evaluated.unsupplied.map((one) => [one.path, one.fields])
      : [],
  );
  const unmeasured = painted.branches.filter((branch) => !branch.measured);
  return {
    summary: whyNotText.summary(painted),
    undisclosed: undefined,
    blockers:
      painted.blockers.length === 0
        ? undefined
        : { heading: SECTION_HEADINGS.blockers, lines: painted.blockers.map(blockerLine) },
    measured: listOf(SECTION_HEADINGS.measured, painted.branches.filter((branch) => branch.measured), unsupplied, painted),
    unmeasured: listOf(SECTION_HEADINGS.unmeasured, unmeasured, unsupplied, painted),
    evaluateAll: unmeasured.length === 0 ? undefined : evaluateAllBlock(state),
    omitted: whyNotText.omitted(painted),
    remedies: remediesBlock(state),
  };
};

/**
 * The element a finished run moves focus to, or `undefined` when nothing should move.
 *
 * Only a run that was in flight in the previous state and ended on the same entry moves focus: its results'
 * heading when they replaced its button, else the button it started from. A stopped run, a failed one and a
 * refused one all return to the button, which stays.
 */
export const focusAfter = (previous: WhyNotState, next: WhyNotState): FocusTarget | undefined => {
  if (previous._tag !== "Running" || next._tag !== "Ready" || previous.entryKey !== next.entryKey) return undefined;
  if (previous.run === "evaluateAll") {
    if (next.stopped !== "evaluateAll" && EvaluateAllOutcome.$is("Evaluated")(next.evaluated)) {
      return whyNotLayout(next)?.measured === undefined ? "unmeasured" : "measured";
    }
    return "evaluateAllButton";
  }
  return next.stopped !== "remedies" && RemedyReport.$is("Verified")(next.report) ? "remediesHeading" : "remediesButton";
};

/**
 * What a finished run says in the polite region, or `undefined` for anything else.
 *
 * A progress step, a stop and a selection change say nothing: the visible `Evaluating 2 of 5.` is text only,
 * and a stopped run announces nothing because the stopper was the reader.
 */
export const announcementAfter = (previous: WhyNotState, next: WhyNotState): string | undefined => {
  if (previous._tag !== "Running" || next._tag !== "Ready" || previous.entryKey !== next.entryKey) return undefined;
  if (next.stopped === previous.run) return undefined;
  if (previous.run === "remedies") return next.report === undefined ? undefined : whyNotText.remediesAnnouncement(next.report);
  if (next.evaluated === undefined) return undefined;
  return EvaluateAllOutcome.$match(next.evaluated, {
    Evaluated: ({ whyNot }) => whyNotText.evaluatedAnnouncement(whyNot.branches.filter((branch) => branch.evaluatedOnRequest).length),
    NotCalibrated: ({ refusal }) => whyNotText.calibrationRefusal(refusal).title,
    Refused: ({ reason }) => whyNotText.runRefused(reason),
    Failed: ({ error }) => whyNotText.evaluateAllFailed(error),
  });
};
