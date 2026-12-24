/**
 * The trace of one record, read out of the spans that served it.
 *
 * `callsOf` (`PortCalls.ts`) joins a record to the port calls its evaluation made, or says why
 * they are not retained; this turns that answer into one closed value a renderer draws two ways
 * (a waterfall and, through {@link sequenceOf}, a sequence), so the two can never disagree about
 * a number (ADR-QD-246, DVEXP-03, DVEXP-04).
 *
 * **Every number is a span's own, on the clock of the process that collected it.** A call's
 * offset is its start minus the record's `at`, both of which that process wrote; nothing here
 * subtracts a page's time from a remote record's or the other way round. No clock is read: a
 * call still in flight has no duration and no outcome, never a zero.
 *
 * **"Not retained" and "no calls" are different values.** `Timed` with an empty list means the
 * collector saw the evaluation and it asked no port; `NotRetained` means the calls are not
 * there to read (the same distinction `callsOf` makes, INV-QD-473).
 *
 * The record's error text is never read: a call carries the closed outcome and the row's own
 * question fields, which a sink's redaction has already passed (T-124-10).
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Order from "effect/Order";
import { PORTS } from "@qadi/core";
import type { DecisionRecord, DecisionRecordOutcome, SpanValue } from "@qadi/core";
import { callsOf, RecordCalls } from "./PortCalls.ts";
import type {
  NotRetainedReason,
  PortCall,
  PortCallLog,
  PortCallOutcome,
  PortCallPort,
} from "./PortCalls.ts";
import type { TimelineEntry } from "./Timeline.ts";

/**
 * How the decision cache answered, as the record states it.
 *
 * `none` is a record that carries no `cache`: no cache was consulted, which is a different fact
 * from a miss (BEH-QD-189).
 */
export type TraceCache = "hit" | "coalesced" | "miss" | "none";

/** How the evaluation ended, as the trace words it. */
export type EvaluateOutcome = "Decided" | "Failed";

/** One port call, placed on its evaluation's own timeline. */
export interface TraceCall {
  readonly port: PortCallPort;
  /** The call's start minus the record's `at`, in milliseconds, both on the one clock. */
  readonly offsetMillis: number;
  /** Absent while the call is in flight. */
  readonly durationMillis?: number | undefined;
  /** Absent while the call is in flight, with {@link TraceCall.durationMillis}. */
  readonly outcome?: PortCallOutcome | undefined;
  /** How many times a retrying wrapper ran the call, when it did. */
  readonly attempts?: number | undefined;
  /** What the call asked: the port's own question fields that the span recorded, in declared order. */
  readonly fields: Readonly<Record<string, SpanValue>>;
}

export type TraceView = Data.TaggedEnum<{
  Timed: {
    /** The environment whose clock every number is on. */
    readonly environment: string;
    readonly evaluate: {
      /** A `Decided` record's own duration, else the collector's evaluation row's; absent when neither has one. */
      readonly durationMillis: number | undefined;
      readonly outcome: EvaluateOutcome;
      readonly cache: TraceCache;
    };
    /** In start order: by offset, then span id. */
    readonly calls: ReadonlyArray<TraceCall>;
  };
  NotRetained: { readonly reason: NotRetainedReason; readonly cache: TraceCache };
  NoEvaluation: {};
}>;

export const TraceView = Data.taggedEnum<TraceView>();

/** The two question fields every port's span carries: who asked, and which interpreter. */
const SHARED_QUESTION_FIELDS: ReadonlySet<string> = new Set(["subjectId", "interpreter"]);

const isSpanValue = (value: unknown): value is SpanValue =>
  typeof value === "string" || typeof value === "number" || typeof value === "boolean";

/** What the call asked, from the row: each declared question field that the span recorded. */
const fieldsOf = (call: PortCall): Readonly<Record<string, SpanValue>> => {
  const recorded = new Map(Object.entries(call));
  // The port's own question fields, in declared order, read from its description.
  return Object.fromEntries(
    Object.keys(PORTS[call._tag].attributes.question.fields)
      .filter((key) => !SHARED_QUESTION_FIELDS.has(key))
      .flatMap((key): ReadonlyArray<[string, SpanValue]> => {
        const value = recorded.get(key);
        return isSpanValue(value) ? [[key, value]] : [];
      }),
  );
};

const byStart: Order.Order<PortCall> = Order.combine(
  Order.mapInput(Order.Number, (call: PortCall) => call.at),
  Order.mapInput(Order.String, (call: PortCall) => call.spanId),
);

/**
 * A call has returned only when the row holds both its duration and its outcome, which are
 * independently optional on the wire. Either alone is a call in flight, here and in `sequenceOf`, so
 * the waterfall and the sequence can never disagree about whether it finished.
 */
const callOf = (record: DecisionRecord) => (call: PortCall): TraceCall => {
  const { durationMillis, outcome } = call;
  return {
    port: call._tag,
    // `at` is the wall clock's millisecond and a span's start is the tracer's, so they can disagree by about one.
    offsetMillis: Math.max(0, call.at - record.at),
    ...(durationMillis !== undefined && outcome !== undefined ? { durationMillis, outcome } : {}),
    ...(call.attempts === undefined ? {} : { attempts: call.attempts }),
    fields: fieldsOf(call),
  };
};

/**
 * The evaluation's own outcome as the trace words it.
 *
 * A withheld record kept only its verdict or the tag of its error, which is enough for this.
 */
const evaluateOutcomeOf: (outcome: DecisionRecordOutcome) => EvaluateOutcome =
  Match.type<DecisionRecordOutcome>().pipe(
    Match.tagsExhaustive({
      Decided: (): EvaluateOutcome => "Decided",
      Failed: (): EvaluateOutcome => "Failed",
      Withheld: ({ kept }): EvaluateOutcome =>
        kept === "Allow" || kept === "Deny" ? "Decided" : "Failed",
    }),
  );

/**
 * How long the evaluation took.
 *
 * A `Decided` record carries its own; otherwise the collector's evaluation row for the record's
 * span does, and a record neither describes has none.
 */
const durationOf = (record: DecisionRecord, log: PortCallLog): number | undefined =>
  record.outcome._tag === "Decided"
    ? record.outcome.decision.durationMillis
    : log.evaluations?.find((row) => row.spanId === record.spanId)?.durationMillis;

/**
 * The trace of one timeline entry.
 *
 * Reads `callsOf` once. An orphan has no evaluation; a record whose calls are not retained says
 * why and what the cache did; otherwise the calls are placed on the record's own timeline.
 */
export const traceView = (entry: TimelineEntry, log: PortCallLog): TraceView => {
  if (entry._tag === "TimelineOrphan") return TraceView.NoEvaluation();
  const record = entry.decision;
  const cache: TraceCache = record.cache ?? "none";
  return RecordCalls.$match(callsOf(record, log), {
    NotRetained: ({ reason }) => TraceView.NotRetained({ reason, cache }),
    Calls: ({ calls }) =>
      TraceView.Timed({
        environment: entry.environment,
        evaluate: {
          durationMillis: durationOf(record, log),
          outcome: evaluateOutcomeOf(record.outcome),
          cache,
        },
        calls: Arr.sort(calls, byStart).map(callOf(record)),
      }),
  });
};

/** The `Timed` member of a view: the one value both projections read. */
export type TimedTrace = Extract<TraceView, { readonly _tag: "Timed" }>;

/**
 * One message of the sequence view, between the evaluation lane and a port's.
 *
 * `Call` goes out at the call's offset; `Return` comes back at offset plus duration and carries the
 * duration and the outcome; `InFlight` is a call that has not returned, which has neither.
 */
export type SequenceMessage = Data.TaggedEnum<{
  Call: { readonly port: PortCallPort; readonly atMillis: number };
  Return: {
    readonly port: PortCallPort;
    readonly atMillis: number;
    readonly durationMillis: number;
    readonly outcome: PortCallOutcome;
  };
  InFlight: { readonly port: PortCallPort };
}>;

export const SequenceMessage = Data.taggedEnum<SequenceMessage>();

/** A message and where it sorts: its time, the call it belongs to, and whether it is the call or the return. */
interface Placed {
  readonly atMillis: number;
  readonly call: number;
  readonly leg: 0 | 1;
  readonly message: SequenceMessage;
}

/**
 * Time order, then the order the calls started in, then a call before its own return.
 *
 * The call index breaks a tie between two calls, so a return that lands at the instant the next
 * call starts is drawn first; the leg breaks one inside a single call, so a call that answered
 * instantly still goes out before it comes back.
 */
const placedOrder: Order.Order<Placed> = Order.combine(
  Order.mapInput(Order.Number, (placed: Placed) => placed.atMillis),
  Order.combine(
    Order.mapInput(Order.Number, (placed: Placed) => placed.call),
    Order.mapInput(Order.Number, (placed: Placed) => placed.leg),
  ),
);

/**
 * The sequence projection of a timed trace: a lane for the evaluation, then one per port in the order
 * the calls first touched it, and the messages between them in time order.
 *
 * Reads only the value it is given, so its numbers are the waterfall's: each call's offset is a
 * `Call`, each finished call's offset plus duration and its duration are a `Return`. A call that has
 * not finished (it lacks a duration or an outcome) is a `Call` and then an `InFlight`, which sorts after
 * every message that has a time.
 */
export const sequenceOf = (
  timed: TimedTrace,
): { readonly lanes: ReadonlyArray<string>; readonly messages: ReadonlyArray<SequenceMessage> } => {
  const placed = timed.calls.flatMap((call, index): ReadonlyArray<Placed> => {
    const out: Placed = {
      atMillis: call.offsetMillis,
      call: index,
      leg: 0,
      message: SequenceMessage.Call({ port: call.port, atMillis: call.offsetMillis }),
    };
    const { durationMillis, outcome } = call;
    return durationMillis === undefined || outcome === undefined
      ? [out]
      : [
          out,
          {
            atMillis: call.offsetMillis + durationMillis,
            call: index,
            leg: 1,
            message: SequenceMessage.Return({
              port: call.port,
              atMillis: call.offsetMillis + durationMillis,
              durationMillis,
              outcome,
            }),
          },
        ];
  });
  const inFlight = timed.calls.flatMap((call) =>
    call.durationMillis === undefined || call.outcome === undefined
      ? [SequenceMessage.InFlight({ port: call.port })]
      : [],
  );
  return {
    lanes: ["evaluate", ...Arr.dedupe(timed.calls.map((call) => call.port))],
    messages: [...Arr.sort(placed, placedOrder).map(({ message }) => message), ...inFlight],
  };
};
