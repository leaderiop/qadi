/**
 * Evaluate all branches: run each never-asked part of a denial through `simulate`.
 */
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import type { SimulationInput } from "./SimulationInput.ts";
import type { PreparedSource, SimulationSource } from "./SimulationSource.ts";
import type { TimelineEntry } from "./Timeline.ts";
import type { Verdict } from "./Verdict.ts";
import type { WhyNot } from "./WhyNot.ts";

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

export interface CalibrationRefusal {
  readonly simulated: Verdict;
  readonly recorded: Verdict;
  readonly unseeded: ReadonlyArray<string>;
}

export type EvaluateAllOutcome = Data.TaggedEnum<{
  Evaluated: { readonly whyNot: Denied };
  NotCalibrated: { readonly refusal: CalibrationRefusal };
  Refused: { readonly reason: string };
  Failed: { readonly error: string };
}>;

export const EvaluateAllOutcome = Data.taggedEnum<EvaluateAllOutcome>();

export const calibrate = (
  _entry: TimelineEntry,
  _input: SimulationInput,
  _source: SimulationSource,
): Effect.Effect<Option.Option<CalibrationRefusal>> => Effect.succeed(Option.none());

export const planEvaluateAll = (
  _denied: Denied,
  _source: SimulationSource | undefined,
): { readonly runs: number; readonly causesIO: boolean } => ({ runs: 0, causesIO: false });

export const evaluateAllBranches = (
  _entry: TimelineEntry,
  _denied: Denied,
  _input: SimulationInput,
  _source: PreparedSource,
): Effect.Effect<EvaluateAllOutcome> =>
  Effect.succeed(EvaluateAllOutcome.Refused({ reason: "not implemented" }));
