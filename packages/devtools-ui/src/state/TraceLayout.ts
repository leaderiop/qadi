/**
 * The Trace view's layout as pure state: which of the two projections shows, where each bar sits and what
 * every row says (ADR-QD-246, DVEXP-03, DVEXP-04).
 *
 * The numbers and sentences are `@qadi/devtools`': `traceView` answers the one value, `traceText` words it. What
 * is added here is geometry only, a bar's place as percentages of the larger of the evaluation's duration and the
 * last call's end, so a renderer paints the layout and computes no offset, duration or percentage of its own.
 */
import * as Arr from "effect/Array";
import { SequenceMessage, dockText, makeExternalStore, sequenceOf, traceText, traceView } from "@qadi/devtools";
import type { ExternalStore, PortCallLog, TimedTrace, TimelineEntry, TraceCall, TraceText, TraceView } from "@qadi/devtools";
import { inOrder } from "./Words.ts";

/** The two projections of one trace; the reader's choice is view state, never stored in preferences. */
export type TraceMode = "waterfall" | "sequence";

const POSITION: Readonly<Record<TraceMode, number>> = { waterfall: 0, sequence: 1 };

/** The modes in toggle order, which is also their order on screen. */
export const TRACE_MODES: ReadonlyArray<TraceMode> = inOrder<TraceMode>(POSITION);

/** What each mode's button says. */
export const TRACE_MODE_LABELS: Readonly<Record<TraceMode, string>> = Object.freeze({
  waterfall: dockText.panels.traceView.waterfall,
  sequence: dockText.panels.traceView.sequence,
});

/** The label of the toggle's group. */
export const TRACE_MODE_GROUP_LABEL = dockText.panels.traceView.group;

/** The accessible name of the sequence's scroller. */
export const SEQUENCE_SCROLLER_LABEL = dockText.panels.traceView.scroller;

/** The held mode of each owner (a dock's model), so the choice lasts as long as the mount and is stored nowhere. */
const modes = new WeakMap<object, ExternalStore<TraceMode>>();

/** The store holding `owner`'s trace mode: the waterfall until the reader chooses the sequence. */
export const traceModeFor = (owner: object): ExternalStore<TraceMode> => {
  const held = modes.get(owner);
  if (held !== undefined) return held;
  const made = makeExternalStore<TraceMode>("waterfall");
  modes.set(owner, made);
  return made;
};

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

/** The sequence's lanes: their names in order, and the column count written to `--qd-lanes`. */
export interface Lanes {
  readonly names: ReadonlyArray<string>;
  readonly columns: string;
}

/** The lanes of a sequence: `evaluate`, then one per port the calls touched. */
export const lanesOf = (sequence: { readonly lanes: ReadonlyArray<string> }): Lanes => ({
  names: sequence.lanes,
  columns: String(sequence.lanes.length),
});

/** How an arrow is drawn: the call going out, a return that answered or failed, or a call that has not returned. */
export type ArrowKind = "call" | "answered" | "failed" | "inFlight";

/** The grid lines an arrow runs between, 1-based by lane, and how it is drawn. A return runs from the port back to the evaluation. */
export interface Arrow {
  readonly from: number;
  readonly to: number;
  readonly kind: ArrowKind;
}

/**
 * Where one message's arrow runs between `lanes`.
 *
 * A call goes from the evaluate lane to the port's, a return the other way; a message still in flight stays in the
 * port's lane with nothing to span. The ports in a message are the ones that made the lanes, so each has one.
 */
export const arrowOf = (message: SequenceMessage, lanes: ReadonlyArray<string>): Arrow => {
  const lane = (port: string): number => lanes.indexOf(port) + 1;
  return SequenceMessage.$match(message, {
    Call: ({ port }): Arrow => ({ from: lane("evaluate"), to: lane(port), kind: "call" }),
    Return: ({ port, outcome }): Arrow => ({
      from: lane(port),
      to: lane("evaluate"),
      kind: outcome._tag === "Answered" ? "answered" : "failed",
    }),
    InFlight: ({ port }): Arrow => ({ from: lane(port), to: lane(port), kind: "inFlight" }),
  });
};

/** One list item of the sequence: the sentence and where its arrow runs. */
export interface SequenceItem {
  readonly text: string;
  readonly arrow: Arrow;
}

/** What the Trace view shows: one sentence, or the timed trace's summary and rows. */
export type TraceLayout =
  | { readonly _tag: "Sentence"; readonly text: string }
  | {
      readonly _tag: "Timed";
      readonly summary: string;
      readonly clockNote: string;
      readonly rows: ReadonlyArray<TraceRowView>;
      readonly lanes: Lanes;
      readonly items: ReadonlyArray<SequenceItem>;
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
  const sequence = sequenceOf(view);
  return {
    _tag: "Timed",
    lanes: lanesOf(sequence),
    items: sequence.messages.map((message) => ({ text: traceText.message(message), arrow: arrowOf(message, sequence.lanes) })),
    summary: traceText.summary(view),
    clockNote: traceText.clockNote(view.environment),
    rows: Arr.zipWith(rows, barsOf(view), (row, bar) => ({ ...row, bar })),
  };
};
