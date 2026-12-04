/**
 * What a row says happened — in **four** classes, not two.
 *
 * This is the vocabulary rule the whole tool rests on, and getting it wrong is
 * the one UI defect that becomes a security misreading. An `EvaluationError` is
 * not a denial ([INV-QD-006](../../../../spec/invariants.md)): the attribute
 * store was unreachable, so *no verdict exists*. A reviewer who reads that row
 * as `DENY` concludes their policy is working when in fact it never ran.
 *
 * The predecessor collapsed the two, which is why `Failed` exists as its own
 * variant of `EvaluationOutcome` rather than as a `Deny` with a reason.
 *
 * A leaf/vocabulary module without its own `Verdict.test.ts` — `verdictOf` and
 * `countsOf` are exercised across `Filters.test.ts`, `Pairing.test.ts`,
 * `Replay.test.ts` and `WhatIfTable.test.tsx`, wherever a caller needs the
 * classification rather than owns it.
 */
import * as Match from "effect/Match";
import { isAllowed } from "@qadi/core";
import type { EvaluationOutcome } from "@qadi/core";
import type { NodeStatus } from "./Inspect.ts";
import type { TimelineEntry } from "./Timeline.ts";

/**
 * What a panel says where a failed evaluation has no verdict to show.
 *
 * An `EvaluationError` is not a denial ([INV-QD-006](../../../../spec/invariants.md)),
 * and both the inspector and the simulator show this sentence, so the wording
 * lives here and cannot drift between screens (ARCH-77).
 */
export const FAILURE_IS_NOT_A_DENIAL =
  "A lookup this evaluation depended on failed, so nothing was decided. This is not a denial.";

/**
 * `Unknown` is not a fourth verdict so much as the absence of one: an
 * obligation outcome whose decision never arrived has no verdict to show, and
 * rendering it as anything else would invent a fact.
 */
export type Verdict = "Allow" | "Deny" | "Error" | "Unknown";

/**
 * Every state a panel can show where a verdict would go.
 *
 * The four `Verdict`s, plus the four things a panel shows that are not one:
 * `Pending` and `Rechecking` are a live guard with no answer in hand,
 * `NotReached` is a policy node the evaluation never resolved, and
 * `Unrecognised` is a guard state this build does not know, shown as itself
 * rather than dropped or coloured as an answer. `react/VerdictTreatment.ts`
 * gives each one its look.
 */
export type DisplayState =
  | "Allow"
  | "Deny"
  | "Error"
  | "Unknown"
  | "Pending"
  | "Rechecking"
  | "NotReached"
  | "Unrecognised";

/** A verdict is already a displayable state; this names the widening. */
export const displayOfVerdict = (verdict: Verdict): DisplayState => verdict;

const NODE_DISPLAY: { readonly [K in NodeStatus]: DisplayState } = {
  Allowed: "Allow",
  Denied: "Deny",
  NeverResolved: "NotReached",
};

/** How a policy node's status is shown: a node never resolved is not a denial. */
export const displayOfNodeStatus = (status: NodeStatus): DisplayState => NODE_DISPLAY[status];

/**
 * The verdict of an outcome that is in hand — a simulated one, say, which
 * belongs to no timeline row.
 *
 * `as const` on each arm because `Match.tagsExhaustive` widens a bare literal to
 * `string`, and the annotation on the const would then reject the whole matcher
 * rather than the arm that widened. The same shape `SinkCodec`'s `encodeError`
 * uses.
 */
export const verdictOfOutcome: (outcome: EvaluationOutcome) => Verdict = Match.type<
  EvaluationOutcome
>().pipe(
  Match.tagsExhaustive({
    Decided: (o) => (isAllowed(o.decision) ? ("Allow" as const) : ("Deny" as const)),
    Failed: () => "Error" as const,
  }),
);

export const verdictOf: (entry: TimelineEntry) => Verdict = Match.type<TimelineEntry>().pipe(
  Match.tagsExhaustive({
    TimelineDecision: (entry) => verdictOfOutcome(entry.decision.outcome),
    TimelineOrphan: () => "Unknown" as const,
  }),
);

/**
 * Counts for the header.
 *
 * Errors are counted apart from denials rather than folded into them, for the
 * reason above: a header reading "40 decisions, 0 denies" while every lookup is
 * failing is worse than no header.
 */
export interface Counts {
  readonly decisions: number;
  readonly allows: number;
  readonly denies: number;
  readonly errors: number;
  /** Outcomes with no decision to attach to. */
  readonly orphans: number;
}

export const countsOf = (entries: ReadonlyArray<TimelineEntry>): Counts => {
  const of = (verdict: Verdict) => entries.filter((e) => verdictOf(e) === verdict).length;
  const allows = of("Allow");
  const denies = of("Deny");
  const errors = of("Error");
  return {
    // Decisions, not rows: an orphan is an outcome without one.
    decisions: allows + denies + errors,
    allows,
    denies,
    errors,
    orphans: of("Unknown"),
  };
};
