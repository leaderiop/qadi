/**
 * The Inspector's trace-id chip as pure state: whether a record has one, the words it is drawn in and what a copy's
 * result adds (ADR-QD-249, BEH-QD-1073, INV-QD-516, DVJOIN-01).
 *
 * The chip copies the record's trace id and says where to find it, because the installed Effect DevTools protocol has
 * no request that opens a trace: no word here claims it opens anything. It exists only where the build has the joins
 * and the record carries a trace id, so the off join and a record without a trace draw the ids line as plain text, as
 * phase 124 did. Every word is `dockText.joins`', so the dock, the terminal and an agent read one sentence per state.
 * The chip presents and never decides (INV-QD-478): it reads a record's trace id and changes no verdict, row or field.
 */
import { dockText } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";
import type { CopyResult } from "../Clipboard.ts";
import type { Joins } from "../joins/Joins.ts";
import { traceIdOf } from "./InspectorView.ts";
import type { CopyView } from "./InspectorView.ts";

/** What one copy result shows: its sentence, and whether the hand-copy fallback is offered with it. */
interface ResultRow {
  readonly view: CopyView;
  readonly select: boolean;
}

/** One closed row per copy result, so a result the clipboard gains is a compile error until it has words and a fallback. */
const RESULTS: Readonly<Record<CopyResult, ResultRow>> = Object.freeze({
  Copied: { view: { sentence: dockText.joins.copy.copied, tone: "muted" }, select: false },
  Unavailable: { view: { sentence: dockText.joins.copy.unavailable, tone: "warn" }, select: true },
  Refused: { view: { sentence: dockText.joins.copy.refused, tone: "warn" }, select: true },
});

/** The sentence a copy's `result` says, visible beside the chip and announced. */
export const traceCopySentence = (result: CopyResult): string => RESULTS[result].view.sentence;

/** What the chip draws beside the ids line. */
export interface TraceChipView {
  /** The full trace id the action copies. */
  readonly traceId: string;
  /** The action's label. */
  readonly action: string;
  /** What the action's `aria-describedby` span and its `title` say. */
  readonly description: string;
  /** The last copy's sentence and ink, or `undefined` before one ran. */
  readonly result: CopyView | undefined;
  /** The fallback button's label, shown after `Unavailable` or `Refused` only. */
  readonly fallback: string | undefined;
}

/**
 * The chip for `entry`, or `undefined` where there is none: the build has no chip, or the record has no trace id.
 *
 * `result` is the last copy's answer, which the dock holds as local state that a new selection resets.
 */
export const traceChipOf = (joins: Pick<Joins, "chip">, entry: TimelineEntry, result: CopyResult | undefined): TraceChipView | undefined => {
  const traceId = traceIdOf(entry);
  if (!joins.chip || traceId === undefined) return undefined;
  const row = result === undefined ? undefined : RESULTS[result];
  return {
    traceId,
    action: dockText.joins.copyTrace,
    description: dockText.joins.copyTraceDescription,
    result: row?.view,
    fallback: row?.select === true ? dockText.joins.selectTrace : undefined,
  };
};
