/**
 * Every question whose decision changed between two log points (DVEXP-05, ADR-QD-246).
 */
import * as Data from "effect/Data";
import type { DropTotal } from "./DropLedger.ts";
import type { Timeline, TimelineDecision } from "./Timeline.ts";

/** What a decision record says, in the four classes a change can run between. */
export type DiffVerdict = "Allow" | "Deny" | "Error" | "Withheld";

/** What differs: the verdict, or, for two allows, the fields a caller may see or the duties it owes. */
export type ChangeKind = "verdict" | "visibleFields" | "obligations";

/** How the two policies of a changed question compare. */
export type PolicyComparison = Data.TaggedEnum<{
  SamePolicy: {
    readonly flipped: { readonly path: string; readonly label: string } | undefined;
  };
  PolicyChanged: { readonly from: string; readonly to: string };
}>;

export const PolicyComparison = Data.taggedEnum<PolicyComparison>();

/** One question whose decision differs between the two points. */
export interface ChangedQuestion {
  readonly key: string;
  readonly environment: string;
  readonly subjectId: string;
  readonly action: string | undefined;
  readonly resource: string;
  readonly policyName: string;
  readonly atEarlier: TimelineDecision;
  readonly atLater: TimelineDecision;
  readonly before: DiffVerdict;
  readonly after: DiffVerdict;
  readonly kind: ChangeKind;
  readonly comparison: PolicyComparison;
}

/** What comparing two points answers. */
export type TimelineDiff = Data.TaggedEnum<{
  Diff: {
    readonly earlier: "A" | "B";
    readonly changed: ReadonlyArray<ChangedQuestion>;
    readonly firstAskedAfter: number;
    readonly unkeyable: number;
    readonly dropped: DropTotal;
    readonly omitted: number;
    readonly bound: number;
  };
  SamePoint: {};
  PointEvicted: { readonly point: "A" | "B" };
}>;

export const TimelineDiff = Data.taggedEnum<TimelineDiff>();

export const TIMELINE_DIFF_BOUND = 200;

export const timelineDiff = (
  _timeline: Timeline,
  _a: string,
  _b: string,
  _dropped: DropTotal,
): TimelineDiff => TimelineDiff.SamePoint();
