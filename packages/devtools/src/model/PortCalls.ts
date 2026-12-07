/**
 * The port calls an evaluation made, read out of its spans.
 *
 * `portActivity` counts calls per port and can say nothing else: `PortMetrics.ts`
 * keys its frequencies on the **port name** — `portCallsTotal`'s five closed
 * values — precisely for cardinality, so an attribute name could never live
 * there. Its doc comment also rejects the other obvious reader, a per-call
 * sink, because that "would put a write on the evaluation's hot path for a
 * debug view".
 *
 * A collecting tracer answers both objections. The span already exists and is
 * already annotated ([BEH-QD-227](../../../../spec/behaviors/30-port-calls.md)),
 * so keeping the object adds nothing to the hot path; and it is a layer the host
 * opts into rather than a cost core always pays. The pattern is not new here —
 * `packages/core/test/Evaluate.test.ts` has substituted `Tracer.Tracer` to
 * assert on spans since URS-QD-012; this promotes that fixture into a capability.
 *
 * **It wraps rather than replaces.** `Tracer.Tracer` is a `Context.Reference`
 * with a default, so a host that has wired its own tracer has one in scope — and
 * a devtools panel that shadowed it would silently turn off an application's
 * tracing for as long as the dock was mounted. The layer reads the tracer that
 * was there, delegates every span to it, and records only the five it cares
 * about.
 *
 * **It also joins a call to the decision that made it** ([BEH-QD-917](../../../../spec/behaviors/30-port-calls.md)).
 * Each row carries its own span's ids and its parent's, and `callsOf` reads a record's
 * calls by the record's `spanId`. The answer is a closed value: the calls, or why they were
 * not retained — never an empty list for a record whose calls were lost, because "no
 * calls" must mean the evaluation made none.
 *
 * **The bound.** This collector keeps `DEFAULT_PORT_CALL_CAPACITY` (200) calls, where the
 * decision log keeps `DEFAULT_LOG_CAPACITY` (500) records, so a busy page outruns the
 * calls before it outruns the records. A record the calls no longer cover reads
 * `NotRetained{ Evicted }`, never `Calls([])`.
 */
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Tracer from "effect/Tracer";
import {
  decodePortSpan,
  DEFAULT_LOG_CAPACITY,
  EVALUATE_SPAN_NAME,
  forEveryPort,
  PORTS,
} from "@qadi/core";
import type {
  DecisionRecord,
  DescriptionOf,
  PortInterpreter,
  PortName,
  PortSpanAttributes,
  PortSpanName,
  PortSpanRowOf,
  SpanFields,
} from "@qadi/core";

/** The five ports an evaluation can touch, named as `wiringReport` names them. */
export type PortCallPort = PortCall["_tag"];

/**
 * Which span belongs to which port, read from the descriptions.
 *
 * One map rather than a list and a chain of name tests: deciding what to *keep*
 * and deciding how to *decode* used to be separate, and the pair could disagree.
 * Both now start from the span's port, and the decode table below is indexed by
 * `PortName`, so a sixth port without a row is a compile error rather than a
 * blank one.
 */
const PORT_BY_SPAN: ReadonlyMap<string, PortName> = new Map(
  forEveryPort((d): readonly [PortSpanName, PortName] => [d.span, d.port]),
);

/**
 * Which interpreter made a call — `qadi.interpreter` on the span, a closed set of
 * three (the evaluator, the translator, and a host answering a remote asker).
 *
 * `undefined` is "not recorded", the same reading every other field here has:
 * an older `@qadi/core` that does not annotate the span, or a value outside the
 * set, is not guessed at.
 */
export type PortCallInterpreter = PortInterpreter;

/**
 * How a failed call or evaluation ended, as a closed tag: `Defect` when the cause holds a defect,
 * else `Error` when it holds a failure, else `Interrupted`.
 *
 * `Defect` wins over `Error` when a cause holds both, as the more severe of the two. Never a message
 * (INV-QD-044): an error's text can carry the data a span is forbidden to.
 */
export type FailureKind = "Error" | "Defect" | "Interrupted";

/**
 * What a span's `Exit` came to: `Answered`, or `Failed` with its {@link FailureKind}.
 *
 * Absent on a row whose span is still open: a call in flight has neither a duration nor an outcome
 * (ADR-QD-246, DVEXP-03).
 */
export type PortCallOutcome = Data.TaggedEnum<{
  Answered: {};
  Failed: { readonly kind: FailureKind };
}>;

export const PortCallOutcome = Data.taggedEnum<PortCallOutcome>();

/** What every row carries, whatever the port asked. */
export interface PortCallBase {
  /** The span this row was read from. */
  readonly span: string;
  /** The trace the span belongs to. */
  readonly traceId: string;
  /** The span's own id: what a call's children name as their `parentSpanId`. */
  readonly spanId: string;
  /**
   * The id of the span this call ran under, absent when it had no parent.
   *
   * For a call made by an evaluation this is the evaluation's `qadi.evaluate` span, which is
   * the `spanId` its record carries (ADR-QD-234): the join {@link callsOf} reads.
   */
  readonly parentSpanId?: string | undefined;
  /** When the call started, in epoch millis — the same clock `DecisionRecord.at` uses. */
  readonly at: number;
  /**
   * How long the call took.
   *
   * **Absent while the call is still in flight**, never zero: a zero duration is
   * a call that finished instantly, and reporting an unfinished one that way
   * would invent the one number a reader is looking at this table for.
   */
  readonly durationMillis: number | undefined;
  /** How the call ended. Absent while it is in flight, with {@link PortCallBase.durationMillis}. */
  readonly outcome?: PortCallOutcome | undefined;
}

/**
 * One port's row: what every call carries, plus the fields its description
 * states (`PortDescription.attributes`, BEH-QD-228).
 *
 * The per-port fields are the description's — `subjectId`, `interpreter` (both
 * recorded on every span, and when the evaluator or `toPredicate` asked), the
 * question's own, the answer's, and `attempts` when a retrying wrapper ran. Each
 * is absent when the span did not record it or recorded something of another
 * type: a wrong-typed value reads the same as a missing one, because coercing it
 * would put a number's `String()` where a name belongs.
 */
export type PortCallOf<K extends PortName> = PortCallBase & {
  readonly _tag: K;
} & PortSpanRowOf<DescriptionOf<K>>;

/**
 * An attribute resolution.
 *
 * `resolved` says a value came back. **Never what it was**
 * ([INV-QD-044](../../../../spec/invariants.md)) — the value is arbitrary data
 * and this row is read in a panel and, upstream of it, in whatever tracing
 * backend the host wired.
 */
export type AttributeCall = PortCallOf<"AttributeResolver">;

/** A `HasActed`/`HasNotActed` read. `resourceId` is absent for an `Any`-scoped question. */
export type ActedCall = PortCallOf<"DecisionHistory">;

/** A `HasRelationship` read. */
export type RelationshipCall = PortCallOf<"RelationshipResolver">;

/**
 * A `HasCustom` node's registered predicate.
 *
 * `answer` is a plain boolean, unlike the three-valued history/relationship
 * answers — there is no "unwired" case to distinguish here, since an unwired
 * registry already denies through `CustomPredicateNone` rather than answering
 * a closed third value.
 */
export type CustomPredicateCall = PortCallOf<"CustomPredicate">;

/**
 * A `HasSignature` node's lookup. `matched` is a plain boolean, the same shape
 * `CustomPredicateCall.answer` is and for the same reason — no three-valued
 * "unwired" case, since an unwired history already denies through
 * `SignatureHistoryNone` rather than answering a closed third value. `scope`
 * and `resourceId` say whether the lookup was about one resource or any.
 */
export type SignatureHistoryCall = PortCallOf<"SignatureHistory">;

/**
 * One row per port call.
 *
 * A union rather than a flat row with an `asked` string, because the five ports
 * genuinely ask different questions: a scope and a depth have nowhere to live in
 * a shape built for the union of their names. Derived from the registry, so a
 * sixth port is a member without an edit here.
 */
export type PortCall = { readonly [K in PortName]: PortCallOf<K> }[PortName];

/**
 * One `qadi.evaluate` span the collector saw: when it started, how long it took and how it ended.
 *
 * `durationMillis` and `outcome` are absent while the evaluation is in flight, as a call's are. The
 * numbers are on the clock of the process that collected them (a remote record's are on the
 * server's), so a reader never subtracts them from the page's.
 */
export interface EvaluationRow {
  /** The span's id: the `spanId` the record of this evaluation carries (ADR-QD-234). */
  readonly spanId: string;
  /** When the evaluation started, in epoch millis. */
  readonly at: number;
  readonly durationMillis?: number | undefined;
  readonly outcome?: PortCallOutcome | undefined;
}

export interface PortCallLog {
  /**
   * The calls, oldest first, in the order they **started**.
   *
   * Start order rather than completion order, and the difference shows up under
   * concurrent evaluation. Start order never reorders a row that is already on
   * screen, and it leaves an in-flight call where the reader last saw it —
   * completion order would have to either hold such a row back or move it later.
   */
  readonly calls: ReadonlyArray<PortCall>;
  /** Calls the capacity pushed out. Stated, because a full ring looks like a quiet one. */
  readonly dropped: number;
  readonly capacity: number;
  /**
   * The start time, in epoch millis, of the newest call the capacity pushed out.
   * Absent while nothing was evicted.
   *
   * A record that started at or before it may have lost calls; {@link callsOf} reads that as
   * `NotRetained{ Evicted }`. The boundary is inclusive on purpose: a call evicted at the
   * very millisecond a record started cannot be told apart from one that was the record's, and
   * the answer errs toward "not retained".
   */
  readonly evictedThrough?: number | undefined;
  /**
   * The `qadi.evaluate` spans this collector created, oldest first, bounded at
   * `DEFAULT_LOG_CAPACITY`.
   *
   * What lets {@link callsOf} tell "the evaluation made no calls" from "this collector never
   * saw the evaluation". Absent on a log a collector did not make (a fixture or a double): such
   * a log vouches for no evaluation.
   */
  readonly evaluations?: ReadonlyArray<EvaluationRow> | undefined;
}

/**
 * How many calls a collector keeps.
 *
 * Bounded for the reason the timeline is: this runs for as long as a page is
 * open, and a policy evaluated per render makes a call per render. The number is
 * smaller than the timeline's because a row here is one lookup rather than one
 * decision, and a reader scanning for "did my store get asked" needs the recent
 * ones rather than all of them.
 */
export const DEFAULT_PORT_CALL_CAPACITY = 200;

export interface PortCallCollector {
  /**
   * Provide this anywhere the evaluations to be watched will run.
   *
   * `Layer<never>` and not `Layer<Tracer.Tracer>`: `Tracer.Tracer` is a
   * `Context.Reference` with a default, so it is never an unmet requirement and
   * supplying one adds nothing to anybody's `R`. What this layer does is
   * *override* the reference for the effects beneath it — which is also why it
   * has to delegate rather than discard.
   */
  readonly layer: Layer.Layer<never>;
  readonly snapshot: Effect.Effect<PortCallLog>;
}

/**
 * A tracer that records the five port spans and passes everything through.
 *
 * State lives in this function's closure rather than the layer's, so `snapshot`
 * can read what the layer wrote — the arrangement a decision log and
 * `capturing` both use, and the reason providing the returned layer twice shares
 * one log.
 */
export const collectPortCalls = (options?: {
  readonly capacity?: number;
}): PortCallCollector => {
  const capacity = options?.capacity ?? DEFAULT_PORT_CALL_CAPACITY;
  if (!Number.isInteger(capacity) || capacity < 0) {
    throw new Error(
      `collectPortCalls: capacity must be a non-negative integer, got ${String(capacity)}`,
    );
  }

  // The port is carried beside the span rather than re-derived at read time.
  // `span.name` is a bare `string`, so reading it back would need a second
  // lookup whose failing branch nothing could ever reach.
  const kept: Array<{
    readonly span: Tracer.Span;
    readonly port: PortName;
    readonly parentSpanId: string | undefined;
  }> = [];
  const evaluations: Array<Tracer.Span> = [];
  let dropped = 0;
  let evictedThrough: number | undefined;

  const layer = Layer.effect(
    Tracer.Tracer,
    Effect.gen(function* () {
      // The tracer that was already there. Read before this layer supplies its
      // own, so what comes back is the host's rather than this one.
      const inner = yield* Tracer.Tracer;
      return Tracer.make({
        span: (spanOptions) => {
          const span = inner.span(spanOptions);
          const port = PORT_BY_SPAN.get(spanOptions.name);
          if (port !== undefined) {
            // The span object is mutable and outlives this call — its
            // attributes are annotated and its status ends afterwards — so
            // holding it is how a row reads its own final state.
            kept.push({
              span,
              port,
              parentSpanId: Option.getOrUndefined(Option.map(spanOptions.parent, (p) => p.spanId)),
            });
            while (kept.length > capacity) {
              const shed = kept.shift();
              dropped += 1;
              if (shed !== undefined) {
                evictedThrough = Math.max(evictedThrough ?? 0, startedAt(shed.span));
              }
            }
          } else if (spanOptions.name === EVALUATE_SPAN_NAME) {
            evaluations.push(span);
            if (evaluations.length > DEFAULT_LOG_CAPACITY) evaluations.shift();
          }
          return span;
        },
      });
    }),
  );

  return {
    layer,
    snapshot: Effect.sync(() => ({
      calls: kept.map((one) => ROWS[one.port](one.span, one.parentSpanId)),
      dropped,
      capacity,
      ...(evictedThrough === undefined ? {} : { evictedThrough }),
      evaluations: evaluations.map(evaluationRowOf),
    })),
  };
};

/** What every row carries, read off the span itself. */
const baseOf = (span: Tracer.Span, parentSpanId: string | undefined): PortCallBase => ({
  span: span.name,
  traceId: span.traceId,
  spanId: span.spanId,
  ...(parentSpanId === undefined ? {} : { parentSpanId }),
  at: startedAt(span),
  durationMillis: durationOf(span),
  ...outcomeField(span),
});

/** A span's outcome as an optional key, so an open span's row has none rather than an `undefined` one. */
const outcomeField = (span: Tracer.Span): { readonly outcome?: PortCallOutcome } => {
  const outcome = outcomeOf(span);
  return outcome === undefined ? {} : { outcome };
};

/**
 * How a span ended, or `undefined` while it is open. Reads the cause's shape and never its text.
 */
const outcomeOf = (span: Tracer.Span): PortCallOutcome | undefined => {
  if (span.status._tag === "Started") return undefined;
  const exit = span.status.exit;
  if (Exit.isSuccess(exit)) return PortCallOutcome.Answered();
  const { cause } = exit;
  return PortCallOutcome.Failed({
    kind: Cause.hasDies(cause) ? "Defect" : Cause.hasFails(cause) ? "Error" : "Interrupted",
  });
};

/** One `qadi.evaluate` span as its row: the same three reads a call row makes, from the same span. */
const evaluationRowOf = (span: Tracer.Span): EvaluationRow => {
  const durationMillis = durationOf(span);
  return {
    spanId: span.spanId,
    at: startedAt(span),
    ...(durationMillis === undefined ? {} : { durationMillis }),
    ...outcomeField(span),
  };
};

/** When a span started, in epoch millis: its status carries nanoseconds as a `bigint`. */
const startedAt = (span: Tracer.Span): number => Number(span.status.startTime / 1_000_000n);

/**
 * One port's row builder, from its description.
 *
 * Monomorphic per call site, so every entry of `ROWS` is checked against
 * `PortCallOf<K>` with no widened implementation type (ARCH-94). A
 * registry-wide builder cannot be typed without one: `PortCallOf<K>` for a
 * generic `K` holds a deferred conditional no generic expression is assignable to.
 */
const rowOf = <N extends PortName, Q extends SpanFields, Ans extends SpanFields, O>(d: {
  readonly port: N;
  readonly attributes: PortSpanAttributes<Q, Ans, O>;
}) => (span: Tracer.Span, parentSpanId: string | undefined) => ({
  ...baseOf(span, parentSpanId),
  _tag: d.port,
  ...decodePortSpan(d, span.attributes),
});

/**
 * One span as a row, per port.
 *
 * A mapped type over `PortName`, so a port without an entry here is a compile
 * error; and no key appears — each field is read through the port's own
 * description (`decodePortSpan`), the one statement of what its span says. Each
 * entry is one line. Built once, and indexed rather than matched: this runs once
 * per span read out of the collector's bounded log, not on an evaluation's hot path.
 */
const ROWS: {
  readonly [K in PortName]: (span: Tracer.Span, parentSpanId: string | undefined) => PortCallOf<K>;
} = {
  AttributeResolver: rowOf(PORTS.AttributeResolver),
  DecisionHistory: rowOf(PORTS.DecisionHistory),
  RelationshipResolver: rowOf(PORTS.RelationshipResolver),
  CustomPredicate: rowOf(PORTS.CustomPredicate),
  SignatureHistory: rowOf(PORTS.SignatureHistory),
};

/** Nanoseconds to milliseconds, and `undefined` while the span is open. */
const durationOf = (span: Tracer.Span): number | undefined =>
  span.status._tag === "Ended"
    ? Number(span.status.endTime - span.status.startTime) / 1_000_000
    : undefined;

/**
 * Why a record's port calls are not available: the closed set {@link callsOf} answers with.
 *
 * `CacheHit` — the decision cache answered, so no port was asked. `Coalesced` — the
 * evaluation waited on another's compute, so its calls are the claimant's. `Evicted` — the
 * collector's capacity pushed them out. `NotCollected` — no collector saw the evaluation.
 */
export type NotRetainedReason = "CacheHit" | "Coalesced" | "Evicted" | "NotCollected";

/**
 * A record's port calls, or the reason they are not retained.
 *
 * A closed union rather than a list: an empty list would read as "the evaluation called
 * nothing" for a record whose calls were lost, which is the one misreading the join exists to
 * prevent (INV-QD-473). `Calls` with no calls means the collector saw the evaluation and it
 * asked no port.
 */
export type RecordCalls = Data.TaggedEnum<{
  Calls: { readonly calls: ReadonlyArray<PortCall> };
  NotRetained: { readonly reason: NotRetainedReason };
}>;

export const RecordCalls = Data.taggedEnum<RecordCalls>();

/**
 * The port calls `record`'s evaluation made, joined by span, or why they are not retained.
 *
 * Checked in this order, and the order is the contract:
 *
 * 1. No `spanId` on the record (it was evaluated under the native tracer, or before ids
 *    existed): `NotCollected`.
 * 2. The record started at or before `evictedThrough`: `Evicted`.
 * 3. A `spanId` this collector did not see: `NotCollected`.
 * 4. Rows whose `parentSpanId` is the record's `spanId`: `Calls`, in start order.
 * 5. Otherwise a cache answer: `"hit"` is `CacheHit` and `"coalesced"` is `Coalesced`.
 * 6. Otherwise `Calls` with no calls: the evaluation was seen, nothing was evicted over its
 *    time, and it asked no port.
 *
 * Rows come before the cache checks, so a waiter whose compute did run under its own span
 * still reads its calls (BEH-QD-917).
 */
export const callsOf = (record: DecisionRecord, log: PortCallLog): RecordCalls => {
  const spanId = record.spanId;
  if (spanId === undefined) return RecordCalls.NotRetained({ reason: "NotCollected" });
  if (log.evictedThrough !== undefined && record.at <= log.evictedThrough) {
    return RecordCalls.NotRetained({ reason: "Evicted" });
  }
  if (!(log.evaluations ?? []).some((row) => row.spanId === spanId)) {
    return RecordCalls.NotRetained({ reason: "NotCollected" });
  }
  const calls = log.calls.filter((call) => call.parentSpanId === spanId);
  if (calls.length > 0) return RecordCalls.Calls({ calls });
  if (record.cache === "hit") return RecordCalls.NotRetained({ reason: "CacheHit" });
  if (record.cache === "coalesced") return RecordCalls.NotRetained({ reason: "Coalesced" });
  return RecordCalls.Calls({ calls: [] });
};
