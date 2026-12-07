/**
 * The Trace view's layout as pure state: which of the two projections shows, where each bar sits and what
 * every row says (ADR-QD-246, DVEXP-03, DVEXP-04).
 *
 * The numbers and sentences are `@qadi/devtools`': `traceView` answers the one value, `traceText` words it. What
 * is added here is geometry only, a bar's place as percentages of the larger of the evaluation's duration and the
 * last call's end, so a renderer paints the layout and computes no offset, duration or percentage of its own.
 */
import * as Arr from "effect/Array";
import { traceText, traceView } from "@qadi/devtools";
import type { PortCallLog, TimedTrace, TimelineEntry, TraceCall, TraceText, TraceView } from "@qadi/devtools";

/** The two projections of one trace; the reader's choice is view state, never stored in preferences. */
export type TraceMode = "waterfall" | "sequence";

/** One waterfall row's four cells, as `traceText` words them. */
export type TraceRow = ReturnType<TraceText["callRow"]>;

/**
 * What a log that was never handed over says: it vouches for no evaluation, so a record reads as not collected.
 *
 * `traceView` needs a log, and a dock without a port-call collector has none to give.
 */
const NO_PORT_CALLS: PortCallLog = { calls: [], dropped: 0, capacity: 0 };

/** The trace of `entry` read against `log`, or against no log when none was handed over. */
export const traceFor = (entry: TimelineEntry, log: PortCallLog | undefined): TraceView => traceView(entry, log ?? NO_PORT_CALLS);

/** A bar's place on the track, as the percentages written to `--qd-bar-start` and `--qd-bar-width`. */
export interface Bar {
  readonly start: string;
  readonly width: string;
}

/** How a bar is drawn: the evaluation, a call that answered, one that failed, one interrupted, or one still running. */
export type BarKind = "evaluate" | "answered" | "failed" | "interrupted" | "inFlight";

const percent = (value: number): string => `${Number(Math.min(Math.max(value, 0), 100).toFixed(2))}%`;

const endOf = (call: TraceCall): number => call.offsetMillis + (call.durationMillis ?? 0);

/**
 * Where each row's bar sits, the evaluation's first and then each call's, over the larger of the evaluation's duration and the last call's end.
 *
 * A call with no duration is in flight and runs to the track's end; an evaluation no span measured has no
 * width to claim, so its bar is the minimum mark. A zero-length call has width `0%`, which the stylesheet's
 * `max(2px, …)` makes visible.
 */
export const barsOf = (timed: TimedTrace): ReadonlyArray<Bar> => {
  const total = Math.max(timed.evaluate.durationMillis ?? 0, ...timed.calls.map(endOf));
  const at = (millis: number): number => (total === 0 ? 0 : (millis / total) * 100);
  return [
    { start: percent(0), width: percent(at(timed.evaluate.durationMillis ?? 0)) },
    ...timed.calls.map((call) => ({
      start: percent(at(call.offsetMillis)),
      width: percent(call.durationMillis === undefined ? 100 - at(call.offsetMillis) : at(call.durationMillis)),
    })),
  ];
};

/** How a call's bar is drawn: by its closed outcome, never by its text. */
const kindOf = (call: TraceCall): BarKind => {
  if (call.outcome === undefined) return "inFlight";
  if (call.outcome._tag === "Answered") return "answered";
  return call.outcome.kind === "Interrupted" ? "interrupted" : "failed";
};

/** One table row: its words, its bar and how the bar is drawn. */
export interface TraceRowView {
  readonly row: TraceRow;
  readonly bar: Bar;
  readonly kind: BarKind;
}

/** What the Trace view shows: one sentence, or the timed trace's summary and rows. */
export type TraceLayout =
  | { readonly _tag: "Sentence"; readonly text: string }
  | {
      readonly _tag: "Timed";
      readonly summary: string;
      readonly clockNote: string;
      readonly rows: ReadonlyArray<TraceRowView>;
    };

/**
 * The layout of `view`.
 *
 * `NotRetained` and `NoEvaluation` are one sentence each: no table and no toggle, never an empty table that
 * would read as "no calls".
 */
export const traceLayout = (view: TraceView): TraceLayout => {
  if (view._tag === "NoEvaluation") return { _tag: "Sentence", text: traceText.noEvaluation() };
  if (view._tag === "NotRetained") return { _tag: "Sentence", text: traceText.notRetained(view.reason) };
  const rows: ReadonlyArray<Omit<TraceRowView, "bar">> = [
    { row: traceText.evaluateRow(view), kind: "evaluate" },
    ...view.calls.map((call) => ({ row: traceText.callRow(call), kind: kindOf(call) })),
  ];
  return {
    _tag: "Timed",
    summary: traceText.summary(view),
    clockNote: traceText.clockNote(view.environment),
    rows: Arr.zipWith(rows, barsOf(view), (row, bar) => ({ ...row, bar })),
  };
};
