/**
 * The sentences of a trace, beside the model that holds its values.
 *
 * Declared here so the first tests fail on their assertions rather than on a missing module; the
 * words arrive with the GREEN commit.
 */
import type { NotRetainedReason } from "./PortCalls.ts";
import type { SequenceMessage, TimedTrace, TraceCache, TraceCall } from "./TraceView.ts";

/** One waterfall row in words: the four cells a renderer prints. */
export interface TraceRow {
  readonly step: string;
  readonly starts: string;
  readonly takes: string;
  readonly outcome: string;
}

export interface TraceText {
  readonly summary: (timed: TimedTrace) => string;
  readonly clockNote: (environment: string) => string;
  readonly cacheWord: (cache: TraceCache) => string;
  readonly evaluateRow: (timed: TimedTrace) => TraceRow;
  readonly callRow: (call: TraceCall) => TraceRow;
  readonly message: (message: SequenceMessage) => string;
  readonly notRetained: (reason: NotRetainedReason) => string;
  readonly noEvaluation: () => string;
}

const blank: TraceRow = { step: "", starts: "", takes: "", outcome: "" };

export const traceText: TraceText = {
  summary: () => "",
  clockNote: () => "",
  cacheWord: () => "",
  evaluateRow: () => blank,
  callRow: () => blank,
  message: () => "",
  notRetained: () => "",
  noEvaluation: () => "",
};
