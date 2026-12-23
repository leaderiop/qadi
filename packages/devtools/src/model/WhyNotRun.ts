/**
 * Evaluate all branches: run each never-asked part of a denial through `simulate`, sealed, one at a
 * time, after the whole policy's replay is shown to reproduce the recorded decision.
 *
 * Every run is `simulate`, which shadows the sink and the cache (INV-QD-042), so nothing here writes
 * a decision; there is no second evaluator and `evaluate` is never called from this module
 * (ADR-QD-246). A branch result is shown only for a calibrated run: when the replay of the whole
 * policy differs from the record, an answer measured against it could be wrong, and the outcome is
 * `NotCalibrated` with no branch (INV-QD-486). A failure is `Failed` and changes nothing, because a
 * failed lookup is not a denial (INV-QD-006).
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Order from "effect/Order";
import { isAllowed } from "@qadi/core";
import type { Decision, EvaluationOutcome, Trace } from "@qadi/core";
import { inspect, inspectEntry } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
import { remedyEdits } from "./Remedies.ts";
import type { SkippedRemedy } from "./Remedies.ts";
import { baselineDiff, matchesBaseline, replayInput, unseededByReplay } from "./Replay.ts";
import type { Baseline } from "./Replay.ts";
import { simulate } from "./Simulation.ts";
import { composeEdits } from "./SimulationEdit.ts";
import type { SimulationEdit } from "./SimulationEdit.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import { causesIO, fixtures } from "./SimulationSource.ts";
import type { PreparedSource, SimulationSource } from "./SimulationSource.ts";
import type { TimelineEntry } from "./Timeline.ts";
import { verdictOf, verdictOfOutcome } from "./Verdict.ts";
import type { Verdict } from "./Verdict.ts";
import { sweepPlan, whatIf } from "./WhatIf.ts";
import { neverAskedLeaves, remeasure, subPolicyAt } from "./WhyNot.ts";
import type { WhyNot, WhyNotBranch } from "./WhyNot.ts";
import { restsOn, unsuppliedBy } from "./WhyNotSupply.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

/** Why a run is declined for a row that holds no decision with a trace to read. */
const NO_DECISION_TO_READ = "this row carries no decision with a trace to evaluate against";

/**
 * Why a replay of the whole policy cannot stand in for the record.
 *
 * `unseeded` is what a replay leaves for the reviewer to supply (`unseededByReplay`), named by the
 * caption the form shows each field under.
 */
export interface CalibrationRefusal {
  readonly simulated: Verdict;
  readonly recorded: Verdict;
  readonly unseeded: ReadonlyArray<string>;
}

/**
 * A calibration that failed: the refusal and, only when both verdicts are the same, what differs all the same.
 *
 * Where the verdicts differ they are the difference, so there is none.
 */
export interface NotCalibratedRun {
  readonly refusal: CalibrationRefusal;
  readonly difference?: string;
}

/**
 * A run's progress: called synchronously after each evaluation, calibration included, with how many
 * have finished and how many the run makes (`planEvaluateAll`'s and `planRemedies`' `runs`). Nothing
 * is announced from it; it states a count and decides nothing.
 */
export type RunProgress = (done: number, total: number) => void;

/**
 * What an evaluate-all run answered.
 *
 * `Refused` is a run declined before it began (the source cannot be had, or the row carries no
 * decision to read), and `Failed` carries the tag of the error that stopped a run; neither carries a
 * partial result. `unsupplied` lists the leaves whose run read a field nothing supplied, by path, with the
 * form's captions of those fields; no caption means only a custom predicate's inputs are missing.
 */
export type EvaluateAllOutcome = Data.TaggedEnum<{
  Evaluated: {
    readonly whyNot: Denied;
    readonly unsupplied: ReadonlyArray<{
      readonly path: string;
      readonly label: string;
      readonly fields: ReadonlyArray<string>;
    }>;
  };
  NotCalibrated: NotCalibratedRun;
  Refused: { readonly reason: string };
  Failed: { readonly error: string };
}>;

export const EvaluateAllOutcome = Data.taggedEnum<EvaluateAllOutcome>();

/**
 * Replays the whole policy of `entry` with `input` and `source`, and answers what is wrong with it.
 *
 * `none` when the replay reproduces the record (`matchesBaseline`); otherwise the two verdicts, the
 * fields a replay never seeds and, for equal verdicts, the difference. A replay that failed reads as
 * the verdict `Error`.
 */
export const calibrate = Effect.fn("qadi.devtools.whyNot.calibrate")(function* (
  entry: TimelineEntry,
  input: SimulationInput,
  source: SimulationSource,
) {
  if (entry._tag !== "TimelineDecision") {
    return Option.some<NotCalibratedRun>({ refusal: refusalOf("Unknown", verdictOf(entry)) });
  }
  const simulated = yield* simulate(entry.decision.policy, input, { source });
  const baseline = baselineDiff(entry, simulated);
  if (matchesBaseline(baseline)) return Option.none<NotCalibratedRun>();
  const refusal = refusalOf(verdictOfOutcome(simulated), verdictOf(entry));
  return Option.some<NotCalibratedRun>(
    refusal.simulated === refusal.recorded ? { refusal, difference: differenceOf(baseline) } : { refusal },
  );
});

/** The baseline's own words for how a replay departs: its caveat's reason where it has one, else its sentence. */
const differenceOf: (baseline: Baseline) => string = Match.type<Baseline>().pipe(
  Match.tagsExhaustive({
    Unavailable: (b) => b.reason,
    NotCompared: (b) => b.caveat.reason,
    Checked: (b) => b.caveat?.reason ?? b.reading.sentence,
  }),
);

const refusalOf = (simulated: Verdict, recorded: Verdict): CalibrationRefusal => ({
  simulated,
  recorded,
  unseeded: unseededByReplay.map((field) => field.field),
});

/**
 * What an evaluate-all run would do: the runs it makes, counting the calibration replay, and whether
 * they reach the host's resolvers. Said before the run, never after it.
 */
export const planEvaluateAll = (
  denied: Denied,
  source: SimulationSource | undefined,
): { readonly runs: number; readonly causesIO: boolean } => ({
  runs: neverAskedLeaves(denied).length + 1,
  causesIO: causesIO(source ?? fixtures),
});

/**
 * Runs each distinct never-asked leaf of `denied` as its own policy, and re-measures the branches.
 *
 * Order: the source's refusal, then calibration, then the leaves, one at a time (`Effect.forEach`
 * in its sequential default, because under a `Live` source each run is real I/O). The first run that
 * fails stops the rest and answers `Failed`, and an interruption discards every answer so far.
 * `progress` is told after the calibration replay and after each leaf.
 */
export const evaluateAllBranches = Effect.fn("qadi.devtools.whyNot.evaluateAll")(function* (
  entry: TimelineEntry,
  denied: Denied,
  input: SimulationInput,
  source: PreparedSource,
  progress?: RunProgress,
) {
  if (source._tag === "Refused") {
    return EvaluateAllOutcome.Refused({ reason: source.refusal.reason });
  }
  const root = inspectEntry(entry);
  if (entry._tag !== "TimelineDecision" || root === undefined) {
    return EvaluateAllOutcome.Refused({ reason: NO_DECISION_TO_READ });
  }
  const leaves = neverAskedLeaves(denied);
  const total = leaves.length + 1;
  const refusal = yield* calibrate(entry, input, source.source);
  let done = 1;
  progress?.(done, total);
  if (Option.isSome(refusal)) return EvaluateAllOutcome.NotCalibrated(refusal.value);

  const policy = entry.decision.policy;
  const run = (leaf: InspectNode) =>
    Effect.gen(function* () {
      const part = subPolicyAt(policy, root, leaf);
      if (part === undefined) return yield* Effect.fail("SubPolicyNotFound");
      const outcome = yield* simulate(part, input, { source: source.source });
      done += 1;
      progress?.(done, total);
      if (outcome._tag === "Failed") return yield* Effect.fail(outcome.error._tag);
      const { trace } = outcome.decision;
      const fields = unsuppliedBy(part, trace, input, source.source);
      const tree = inspect(part, trace);
      // An answer over a field nothing supplied measures nothing, unless it could not be established: that reading
      // stands whatever was supplied.
      return {
        path: leaf.path,
        label: leaf.label,
        fields,
        tree: tree.undetermined || fields === undefined ? tree : undefined,
      };
    });

  return yield* Effect.forEach(leaves, run).pipe(
    Effect.match({
      onFailure: (error) => EvaluateAllOutcome.Failed({ error }),
      onSuccess: (answers) =>
        EvaluateAllOutcome.Evaluated({
          whyNot: remeasure(root, denied, new Map(answers.map(({ path, tree }) => [path, tree]))),
          unsupplied: answers.flatMap(({ path, label, fields }) =>
            fields === undefined ? [] : [{ path, label, fields }],
          ),
        }),
    }),
  );
});

/**
 * What one remedy's own re-evaluation said.
 *
 * `VerifiedAllow` and `DoesNotSuffice` are said only of an answer that rests on nothing missing.
 * `RestsOnUnsupplied` is a run that answered `verdict` over `fields` nothing supplied (`WhyNotSupply.ts`), so
 * the real subject may be answered the other way; no field means only a custom predicate's inputs are missing.
 * `CouldNotVerify` is a run that failed, not a run that denied: a failed lookup is not a denial
 * (INV-QD-006), so it is never `DoesNotSuffice`.
 */
export type RemedyResult = Data.TaggedEnum<{
  VerifiedAllow: {};
  RestsOnUnsupplied: { readonly verdict: Decision["_tag"]; readonly fields: ReadonlyArray<string> };
  DoesNotSuffice: { readonly verdict: Verdict };
  CouldNotVerify: { readonly error: string };
}>;

export const RemedyResult = Data.taggedEnum<RemedyResult>();

/**
 * One remedy and the result of running it on the whole policy.
 *
 * `edits` is what the run applied, in order: a combined fix holds every edit built for its branch,
 * a single remedy its one edit. Remedies are never matched to a branch's leaves by their label,
 * which is prose.
 */
export interface VerifiedRemedy {
  readonly kind: "combined" | "single";
  /** The rank of the branch a combined fix is for; `undefined` for a single remedy. */
  readonly branchRank: number | undefined;
  readonly label: string;
  readonly edits: ReadonlyArray<SimulationEdit>;
  readonly result: RemedyResult;
}

/**
 * What a remedy verification answered.
 *
 * `Verified` lists every remedy with its own result, verified first, and says what no remedy could
 * be built for; an empty list is a finding, not an error. `NotCalibrated` and `Refused` carry no
 * remedy, as in `EvaluateAllOutcome`.
 */
export type RemedyReport = Data.TaggedEnum<{
  Verified: {
    readonly remedies: ReadonlyArray<VerifiedRemedy>;
    readonly skipped: ReadonlyArray<SkippedRemedy>;
  };
  NotCalibrated: NotCalibratedRun;
  Refused: { readonly reason: string };
}>;

export const RemedyReport = Data.taggedEnum<RemedyReport>();

/**
 * What a run's outcome means for the remedy that was run. `fieldsOf` answers what its trace rests on that
 * nothing supplied.
 *
 * A failed outcome is `CouldNotVerify` with the error's tag, never a denial. Any other decision that
 * is not an allow, including a denial the evaluator could not establish (a `Deny` row whose
 * condition was undetermined, ADR-QD-214), is `DoesNotSuffice`: no remedy satisfies such a row, so
 * its whole-policy run keeps denying and it cannot read `VerifiedAllow`.
 */
const resultOf = (
  outcome: EvaluationOutcome,
  fieldsOf: (trace: Trace) => ReadonlyArray<string> | undefined,
): RemedyResult =>
  Match.value(outcome).pipe(
    Match.tagsExhaustive({
      Decided: ({ decision }) => {
        const fields = fieldsOf(decision.trace);
        if (fields !== undefined) return RemedyResult.RestsOnUnsupplied({ verdict: decision._tag, fields });
        return isAllowed(decision)
          ? RemedyResult.VerifiedAllow()
          : RemedyResult.DoesNotSuffice({ verdict: verdictOfOutcome(outcome) });
      },
      Failed: ({ error }) => RemedyResult.CouldNotVerify({ error: error._tag }),
    }),
  );

/** Verified, then would allow, then still denied but not certain, then does not suffice, then could not verify. */
const resultRank: (result: RemedyResult) => number = RemedyResult.$match({
  VerifiedAllow: () => 0,
  RestsOnUnsupplied: ({ verdict }) => (verdict === "Allow" ? 1 : 2),
  DoesNotSuffice: () => 3,
  CouldNotVerify: () => 4,
});

/** By result, then combined fixes before single remedies, then combined fixes by branch rank. */
const verifiedFirst: Order.Order<VerifiedRemedy> = Order.combineAll([
  Order.mapInput(Order.Number, (remedy: VerifiedRemedy) => resultRank(remedy.result)),
  Order.mapInput(Order.Number, (remedy: VerifiedRemedy) => (remedy.kind === "combined" ? 0 : 1)),
  Order.mapInput(Order.Number, (remedy: VerifiedRemedy) => remedy.branchRank ?? 0),
]);

/**
 * What a remedy verification of one recorded denial comes to, said before it runs: refused with the reason no run can
 * be had, or planned with how many evaluations it makes and the verification itself.
 *
 * `verify` is the one run a host makes after it has the remedies grant (INV-QD-513): it never reaches a resolver
 * (`runs` counts evaluations over the record's own replay, over fixtures, all in this process) and it answers a
 * `RemedyReport`, so a caller that has the plan has said how much it will do before it does it.
 */
export type RemedyRun = Data.TaggedEnum<{
  Refused: { readonly reason: string };
  Planned: { readonly runs: number; readonly verify: Effect.Effect<RemedyReport> };
}>;

export const RemedyRun = Data.taggedEnum<RemedyRun>();

/** The sweep that supplies every single remedy: only what the policy asks for, never a weakening. */
const singleRemedies = (source: SimulationSource) => ({ weakenings: false, remedies: true, source });

type DecisionEntry = Extract<TimelineEntry, { readonly _tag: "TimelineDecision" }>;

/** A branch's edits, built from the part of the policy at its path. */
interface BranchFix {
  readonly branch: WhyNotBranch;
  readonly edits: ReadonlyArray<SimulationEdit>;
  /** The edits folded into one, in order; `undefined` when none could be built. */
  readonly combined: SimulationEdit | undefined;
  readonly skipped: ReadonlyArray<SkippedRemedy>;
}

/**
 * The edits `remedyEdits` builds for each listed branch's own sub-policy, in rank order.
 *
 * A branch with no edit stays in the list with no `combined` edit: it has no combined fix, and what
 * could not be built for it is in `skipped`.
 */
const branchFixes = (
  entry: DecisionEntry,
  root: InspectNode,
  denied: Denied,
  input: SimulationInput,
): ReadonlyArray<BranchFix> =>
  denied.branches.flatMap((branch) => {
    const part = subPolicyAt(entry.decision.policy, root, branch);
    if (part === undefined) return [];
    const sweep = remedyEdits(part, input);
    const [first, ...rest] = sweep.edits;
    return [
      {
        branch,
        edits: sweep.edits,
        combined: first === undefined ? undefined : rest.reduce(composeEdits, first),
        skipped: sweep.skipped,
      },
    ];
  });

/**
 * What a remedy verification would do: the runs it makes, counting the calibration replay, each
 * combined fix and the what-if sweep's baseline and edits, and whether they reach the host's
 * resolvers. Said before the run, never after it.
 *
 * A row with no decision to read gives no run, as `verifyRemedies` refuses it.
 */
export const planRemedies = (
  entry: TimelineEntry,
  denied: Denied,
  input: SimulationInput,
  source: SimulationSource | undefined,
): { readonly runs: number; readonly causesIO: boolean } => {
  const root = inspectEntry(entry);
  if (entry._tag !== "TimelineDecision" || root === undefined) {
    return { runs: 0, causesIO: causesIO(source ?? fixtures) };
  }
  const sweep = sweepPlan(entry.decision.policy, input, singleRemedies(source ?? fixtures));
  const fixes = branchFixes(entry, root, denied, input).filter((fix) => fix.combined !== undefined);
  return { runs: 1 + fixes.length + sweep.evaluations, causesIO: sweep.causesIO };
};

/**
 * Runs every remedy on the whole policy and reports what each one did.
 *
 * Order: the source's refusal, then calibration (a remedy measured against a replay that does not
 * reproduce the record could be wrong, INV-QD-486), then one combined fix per listed branch in rank
 * order (that branch's edits composed and applied to the input), then the single remedies of
 * `whatIf` over the whole policy. Every run is `simulate`, sequential and sealed, and the result is
 * the run's own: a remedy is shown as verified only when its run allowed and that answer rests on nothing
 * missing. `progress` is told after the calibration replay, each combined fix and each evaluation of the sweep.
 *
 * A `Deny` row whose condition could not be established is a blocker, not a branch, and
 * `remedyEdits` builds no edit for its condition; the permit rows' remedies still run, and their
 * whole-policy runs keep denying at that row, so they never read `VerifiedAllow`.
 */
export const verifyRemedies = Effect.fn("qadi.devtools.whyNot.remedies")(function* (
  entry: TimelineEntry,
  denied: Denied,
  input: SimulationInput,
  source: PreparedSource,
  progress?: RunProgress,
) {
  if (source._tag === "Refused") return RemedyReport.Refused({ reason: source.refusal.reason });
  const root = inspectEntry(entry);
  if (entry._tag !== "TimelineDecision" || root === undefined) {
    return RemedyReport.Refused({ reason: NO_DECISION_TO_READ });
  }
  const policy = entry.decision.policy;
  const fixes = branchFixes(entry, root, denied, input);
  const runnable = fixes.flatMap(({ branch, edits, combined }) =>
    combined === undefined ? [] : [{ branch, edits, combined }],
  );
  const total = 1 + runnable.length + sweepPlan(policy, input, singleRemedies(source.source)).evaluations;
  const refusal = yield* calibrate(entry, input, source.source);
  let done = 1;
  progress?.(done, total);
  if (Option.isSome(refusal)) return RemedyReport.NotCalibrated(refusal.value);

  const judged = (outcome: EvaluationOutcome, edited: SimulationInput): RemedyResult =>
    resultOf(outcome, (trace) =>
      restsOn({ policy, trace, before: input, edited, source: source.source, recorded: root }),
    );

  const combined = yield* Effect.forEach(runnable, ({ branch, edits, combined }) => {
    const edited = combined.apply(input);
    return simulate(policy, edited, { source: source.source }).pipe(
      Effect.map((outcome): VerifiedRemedy => {
        done += 1;
        progress?.(done, total);
        return {
          kind: "combined",
          branchRank: branch.rank,
          label: combined.label,
          edits,
          result: judged(outcome, edited),
        };
      }),
    );
  });
  const sweep = yield* whatIf(policy, input, singleRemedies(source.source), () => {
    done += 1;
    progress?.(done, total);
  });
  const singles = sweep.rows.map(
    (row): VerifiedRemedy => ({
      kind: "single",
      branchRank: undefined,
      label: row.edit.label,
      edits: [row.edit],
      result: judged(row.outcome, row.input),
    }),
  );
  return RemedyReport.Verified({
    remedies: Arr.sort([...combined, ...singles], verifiedFirst),
    skipped: Arr.dedupeWith(
      [...sweep.skipped, ...fixes.flatMap((fix) => fix.skipped)],
      (a, b) => a.requirement === b.requirement,
    ),
  });
});

/**
 * The remedy verification a host with no Simulator can make of one recorded denial: a replay of the record over fixtures,
 * the dock's own `verifyRemedies`, and nothing else (ADR-QD-249).
 *
 * The dock verifies against the Simulator's input and source; a terminal or an agent has neither, so the input is
 * `replayInput`'s and the source is `fixtures`, which cannot reach a host's resolver. A row that is no replayable decision
 * is `Refused` with `replayInput`'s reason. A replay that does not reproduce the record is the report's `NotCalibrated`,
 * as in the dock, so a remedy is never measured against a run that disagrees with what happened.
 */
export const remedyRunOf = (entry: TimelineEntry, denied: Denied): RemedyRun => {
  const replay = replayInput(entry);
  if (replay._tag !== "Replayable") return RemedyRun.Refused({ reason: replay.reason });
  const { runs } = planRemedies(entry, denied, replay.input, fixtures);
  const source: PreparedSource = { _tag: "Ready", source: fixtures, captured: undefined };
  return RemedyRun.Planned({ runs, verify: verifyRemedies(entry, denied, replay.input, source) });
};
