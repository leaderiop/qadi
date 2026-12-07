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
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import { isAllowed } from "@qadi/core";
import { inspect, inspectEntry } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
import type { SkippedRemedy } from "./Remedies.ts";
import { baselineDiff, matchesBaseline, unseededByReplay } from "./Replay.ts";
import { simulate } from "./Simulation.ts";
import type { SimulationEdit } from "./SimulationEdit.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import { causesIO, fixtures } from "./SimulationSource.ts";
import type { PreparedSource, SimulationSource } from "./SimulationSource.ts";
import type { TimelineEntry } from "./Timeline.ts";
import { verdictOf, verdictOfOutcome } from "./Verdict.ts";
import type { Verdict } from "./Verdict.ts";
import { neverAskedLeaves, remeasure, subPolicyAt } from "./WhyNot.ts";
import type { LeafAnswer, WhyNot } from "./WhyNot.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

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
 * What an evaluate-all run answered.
 *
 * `Refused` is a run declined before it began (the source cannot be had, or the row carries no
 * decision to read), and `Failed` carries the tag of the error that stopped a run; neither carries a
 * partial result.
 */
export type EvaluateAllOutcome = Data.TaggedEnum<{
  Evaluated: { readonly whyNot: Denied };
  NotCalibrated: { readonly refusal: CalibrationRefusal };
  Refused: { readonly reason: string };
  Failed: { readonly error: string };
}>;

export const EvaluateAllOutcome = Data.taggedEnum<EvaluateAllOutcome>();

/**
 * Replays the whole policy of `entry` with `input` and `source`, and answers what is wrong with it.
 *
 * `none` when the replay reproduces the record (`matchesBaseline`); otherwise the verdicts that
 * differ and the fields a replay never seeds. A replay that failed reads as the verdict `Error`.
 */
export const calibrate = Effect.fn("qadi.devtools.whyNot.calibrate")(function* (
  entry: TimelineEntry,
  input: SimulationInput,
  source: SimulationSource,
) {
  if (entry._tag !== "TimelineDecision") {
    return Option.some(refusalOf("Unknown", verdictOf(entry)));
  }
  const simulated = yield* simulate(entry.decision.policy, input, { source });
  return matchesBaseline(baselineDiff(entry, simulated))
    ? Option.none<CalibrationRefusal>()
    : Option.some(refusalOf(verdictOfOutcome(simulated), verdictOf(entry)));
});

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
 */
export const evaluateAllBranches = Effect.fn("qadi.devtools.whyNot.evaluateAll")(function* (
  entry: TimelineEntry,
  denied: Denied,
  input: SimulationInput,
  source: PreparedSource,
) {
  if (source._tag === "Refused") {
    return EvaluateAllOutcome.Refused({ reason: source.refusal.reason });
  }
  const root = inspectEntry(entry);
  if (entry._tag !== "TimelineDecision" || root === undefined) {
    return EvaluateAllOutcome.Refused({
      reason: "this row carries no decision with a trace to evaluate against",
    });
  }
  const refusal = yield* calibrate(entry, input, source.source);
  if (Option.isSome(refusal)) return EvaluateAllOutcome.NotCalibrated({ refusal: refusal.value });

  const policy = entry.decision.policy;
  const run = (leaf: InspectNode) =>
    Effect.gen(function* () {
      const part = subPolicyAt(policy, root, leaf);
      if (part === undefined) return yield* Effect.fail("SubPolicyNotFound");
      const outcome = yield* simulate(part, input, { source: source.source });
      if (outcome._tag === "Failed") return yield* Effect.fail(outcome.error._tag);
      const answer: LeafAnswer = isAllowed(outcome.decision)
        ? "Allowed"
        : inspect(part, outcome.decision.trace).undetermined
          ? "Undetermined"
          : "Denied";
      return [leaf.path, answer] as const;
    });

  return yield* Effect.forEach(neverAskedLeaves(denied), run).pipe(
    Effect.match({
      onFailure: (error) => EvaluateAllOutcome.Failed({ error }),
      onSuccess: (answers) =>
        EvaluateAllOutcome.Evaluated({ whyNot: remeasure(denied, new Map(answers)) }),
    }),
  );
});

/**
 * What one remedy's own re-evaluation said.
 *
 * `CouldNotVerify` is a run that failed, not a run that denied: a failed lookup is not a denial
 * (INV-QD-006), so it is never `DoesNotSuffice`.
 */
export type RemedyResult = Data.TaggedEnum<{
  VerifiedAllow: {};
  DoesNotSuffice: { readonly verdict: Verdict };
  CouldNotVerify: { readonly error: string };
}>;

export const RemedyResult = Data.taggedEnum<RemedyResult>();

/** One remedy and the result of running it on the whole policy. */
export interface VerifiedRemedy {
  readonly kind: "combined" | "single";
  /** The rank of the branch a combined fix is for; `undefined` for a single remedy. */
  readonly branchRank: number | undefined;
  readonly label: string;
  readonly edits: ReadonlyArray<SimulationEdit>;
  readonly result: RemedyResult;
}

export type RemedyReport = Data.TaggedEnum<{
  Verified: {
    readonly remedies: ReadonlyArray<VerifiedRemedy>;
    readonly skipped: ReadonlyArray<SkippedRemedy>;
  };
  NotCalibrated: { readonly refusal: CalibrationRefusal };
  Refused: { readonly reason: string };
}>;

export const RemedyReport = Data.taggedEnum<RemedyReport>();

export const planRemedies = (
  _entry: TimelineEntry,
  _denied: Denied,
  _input: SimulationInput,
  _source: SimulationSource | undefined,
): { readonly runs: number; readonly causesIO: boolean } => ({ runs: 0, causesIO: false });

export const verifyRemedies = Effect.fn("qadi.devtools.whyNot.remedies")(function* (
  _entry: TimelineEntry,
  _denied: Denied,
  _input: SimulationInput,
  _source: PreparedSource,
) {
  return yield* Effect.succeed(RemedyReport.Refused({ reason: "not written yet" }));
});
