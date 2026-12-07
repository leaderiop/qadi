/**
 * Why a decision denied: the alternatives that could have allowed, closest first.
 *
 * A reading of `inspect`'s tree and nothing else: every status is the recorded trace's, aligned by
 * core's `foldAligned`, and this module runs no evaluation (INV-QD-486). It names no policy tag and
 * walks no policy, so a second evaluator cannot grow here (ADR-QD-246).
 */
import * as Data from "effect/Data";
import type { InspectNode } from "./Inspect.ts";
import type { TimelineEntry } from "./Timeline.ts";

/**
 * Something that stopped a part from allowing, which no alternative removes.
 *
 * A negated requirement whose inner part held and a deny row whose condition matched are not
 * branches: satisfying them would be the wrong fix, as `remedyEdits` already treats them.
 */
export type WhyNotBlocker = Data.TaggedEnum<{
  DenyRowMatched: { readonly path: string; readonly label: string };
  NegatedHeld: { readonly path: string; readonly label: string };
}>;

export const WhyNotBlocker = Data.taggedEnum<WhyNotBlocker>();

/** One alternative that could have allowed, with what the trace says about each of its leaves. */
export interface WhyNotBranch {
  /** 1-based, over the list as returned: measured branches first. */
  readonly rank: number;
  readonly path: string;
  readonly label: string;
  /** True when no leaf was never asked and none could not be established. */
  readonly measured: boolean;
  readonly denied: ReadonlyArray<InspectNode>;
  readonly neverAsked: ReadonlyArray<InspectNode>;
  readonly undetermined: ReadonlyArray<InspectNode>;
  /** False from `whyNot`: only an evaluate-all run sets it. */
  readonly evaluatedOnRequest: boolean;
}

export type WhyNot = Data.TaggedEnum<{
  NotADenial: { readonly reason: "Allowed" | "Failed" | "Withheld" | "Orphan" };
  Undisclosed: {};
  Denied: {
    readonly branches: ReadonlyArray<WhyNotBranch>;
    readonly blockers: ReadonlyArray<WhyNotBlocker>;
    readonly omitted: number;
    readonly bound: number;
  };
}>;

export const WhyNot = Data.taggedEnum<WhyNot>();

/**
 * How many branches `whyNot` lists.
 *
 * A reviewer reads a screen of branches, and fifty covers every policy in the agreement corpus with
 * room; the list says what it left out (ADR-QD-246).
 */
export const WHY_NOT_BRANCH_BOUND = 50;

export const whyNot = (_entry: TimelineEntry): WhyNot => WhyNot.Undisclosed();
