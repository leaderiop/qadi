/**
 * The sentences of a trace, beside the model that holds its values.
 *
 * Words are UI-SPEC's Trace table, verbatim, so the island, the CLI and the MCP server read one set
 * (ADR-QD-246). Headings and the view toggle are the island's, not here. A sentence is built from the
 * value it is given and nothing else; whether a row, a message or a sentence shows is the value's
 * answer (`TraceView`'s tag), never this module's.
 *
 * A port is named as the model names it (`AttributeResolver`), the same word the Services tab uses.
 * A time is milliseconds to one decimal with a trailing zero dropped, so a whole number reads as one.
 */
import { PortCallOutcome } from "./PortCalls.ts";
import type { FailureKind, NotRetainedReason } from "./PortCalls.ts";
import { SequenceMessage } from "./TraceView.ts";
import type { TimedTrace, TraceCache, TraceCall } from "./TraceView.ts";

/** One waterfall row in words: the four cells a renderer prints. */
export interface TraceRow {
  readonly step: string;
  readonly starts: string;
  /** `in flight` for a call that has not ended; blank for an evaluation no span measured. */
  readonly takes: string;
  /** Blank for a call that has not ended. */
  readonly outcome: string;
}

export interface TraceText {
  /** `evaluate {ms} ms · {cache} · {n} port calls`, plus `· {f} failed` when any call failed. */
  readonly summary: (timed: TimedTrace) => string;
  /** The muted line saying whose clock every number is on. */
  readonly clockNote: (environment: string) => string;
  readonly cacheWord: (cache: TraceCache) => string;
  readonly evaluateRow: (timed: TimedTrace) => TraceRow;
  readonly callRow: (call: TraceCall) => TraceRow;
  /** One sequence message as the sentence the list item reads. */
  readonly message: (message: SequenceMessage) => string;
  readonly notRetained: (reason: NotRetainedReason) => string;
  readonly noEvaluation: () => string;
}

/** Milliseconds to one decimal, a whole number without one: `20`, `0.1`, `20.3`. */
const ms = (millis: number): string => `${Number(millis.toFixed(1))} ms`;

/** `1 port call`, `2 port calls`: the noun follows the count. */
const counted = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

const CACHE_WORDS: { readonly [C in TraceCache]: string } = {
  miss: "cache miss",
  hit: "cache hit",
  coalesced: "coalesced",
  none: "no cache consulted",
};

/** How a failed call ended, indexed by the kind the outcome carries. */
const FAILURE_WORDS: { readonly [K in FailureKind]: string } = {
  Error: "failed: error",
  Defect: "failed: defect",
  Interrupted: "interrupted",
};

const outcomeWord: (outcome: PortCallOutcome) => string = PortCallOutcome.$match({
  Answered: () => "answered",
  Failed: ({ kind }) => FAILURE_WORDS[kind],
});

const NOT_RETAINED: { readonly [R in NotRetainedReason]: string } = {
  CacheHit: "Calls not retained: this decision was answered from the cache, so no port was called for it.",
  Coalesced:
    "Calls not retained: this decision waited on an identical evaluation already in flight and shares its answer. That evaluation's row holds the calls.",
  Evicted:
    "Calls not retained: the port-call log is bounded and dropped this decision's calls to make room.",
  NotCollected:
    "Calls not retained: no port-call collector saw this evaluation. For a server record, calls appear once the server's diagnostics reading includes them.",
};

/** `{port} · {field=value, …}` in the order the call carries them, or the port alone with none. */
const stepOf = (call: TraceCall): string => {
  const asked = Object.entries(call.fields).map(([key, value]) => `${key}=${String(value)}`);
  return asked.length === 0 ? call.port : `${call.port} · ${asked.join(", ")}`;
};

const message: (message: SequenceMessage) => string = SequenceMessage.$match({
  Call: ({ port, atMillis }) => `evaluate → ${port}: call at +${ms(atMillis)}`,
  Return: ({ port, atMillis, durationMillis, outcome }) =>
    `${port} → evaluate: ${outcomeWord(outcome)} at +${ms(atMillis)}, took ${ms(durationMillis)}`,
  InFlight: ({ port }) => `${port}: still in flight`,
});

export const traceText: TraceText = {
  summary: ({ evaluate, calls }) => {
    const failures = calls.flatMap((call) => (call.outcome?._tag === "Failed" ? [call.outcome.kind] : []));
    const failed = failures.filter((kind) => kind !== "Interrupted").length;
    const interrupted = failures.length - failed;
    return [
      evaluate.durationMillis === undefined ? "evaluate" : `evaluate ${ms(evaluate.durationMillis)}`,
      CACHE_WORDS[evaluate.cache],
      counted(calls.length, "port call", "port calls"),
      ...(failed === 0 ? [] : [`${failed} failed`]),
      ...(interrupted === 0 ? [] : [`${interrupted} interrupted`]),
    ].join(" · ");
  },
  clockNote: (environment) =>
    `Times are milliseconds on the ${environment}'s clock, from the start of this evaluation.`,
  cacheWord: (cache) => CACHE_WORDS[cache],
  evaluateRow: ({ evaluate }) => ({
    step: "evaluate",
    starts: `+${ms(0)}`,
    takes: evaluate.durationMillis === undefined ? "" : ms(evaluate.durationMillis),
    outcome: evaluate.outcome === "Decided" ? "decided" : "failed",
  }),
  callRow: (call) => ({
    step: stepOf(call),
    starts: `+${ms(call.offsetMillis)}`,
    takes: call.durationMillis === undefined ? "in flight" : ms(call.durationMillis),
    outcome: [
      ...(call.outcome === undefined ? [] : [outcomeWord(call.outcome)]),
      ...(call.attempts !== undefined && call.attempts > 1 ? [`${call.attempts} attempts`] : []),
    ].join(" · "),
  }),
  message,
  notRetained: (reason) => NOT_RETAINED[reason],
  noEvaluation: () => "No evaluation to trace: only an obligation outcome arrived for this row.",
};
