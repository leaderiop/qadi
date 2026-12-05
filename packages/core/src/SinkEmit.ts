/**
 * The one place that hands a record to the optional `DecisionSink`, and the
 * one place a record is projected from its question.
 *
 * Internal (not in the barrel). `evaluate` and `discharge` each used to read
 * the sink, wrap the call and stamp the record by hand, so "an observer can
 * never deny" (INV-QD-035) was enforced twice; it is now enforced here, and
 * `scripts/check-house-style.mjs`'s `sink-read-once` rule refuses a second
 * read of the service (ADR-QD-044, ADR-QD-100).
 *
 * `decisionRecordFor` and `obligationRecordFor` are the two projections of a
 * {@link Question} into a record, so no record can disagree with the question
 * it reports (ADR-QD-100, ADR-QD-105, ARCH-54, ARCH-71).
 */
import * as Effect from "effect/Effect";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as Tracer from "effect/Tracer";
import type { Allow } from "./Decision.ts";
import { DecisionRecord, ObligationRecord } from "./DecisionRecord.ts";
import type { EvaluationOutcome, ObligationOutcome, SinkRecord } from "./DecisionRecord.ts";
import { DecisionSink } from "./DecisionSink.ts";
import type { DecisionSinkShape } from "./DecisionSink.ts";
import type { CacheOutcome } from "./EvaluationMetrics.ts";
import { DeclaredPolicies } from "./PolicyCatalog.ts";
import type { DeclaredPoliciesShape } from "./PolicyCatalog.ts";
import type { Question } from "./Question.ts";
import { NO_REDACTION, tryRedact } from "./Redaction.ts";
import type { Redaction } from "./Redaction.ts";
import { resourceIdOf } from "./Resource.ts";
import { handedOver, reportSinkFailure } from "./SinkReport.ts";

/** The ids of the span a record was made under, both present or both absent. */
export interface SpanIds {
  readonly traceId: string;
  readonly spanId: string;
}

/** What an evaluation stamps on every record it makes. */
export interface Stamp extends Partial<SpanIds> {
  readonly evaluationId: string;
  readonly at: number;
}

/**
 * The current span's ids, or `undefined` when there is nothing a reader could join on.
 *
 * Skips `Tracer.nativeTracer`: its spans are always present and carry random ids that
 * reach no exporter, so stamping them would make records non-reproducible under
 * `TestClock` and claim a join nothing can make. A host tracer or the devtools collector
 * gives ids a reader can find in its export (ADR-QD-234). A missing span is `undefined`,
 * never a defect: an observer must not change an authorization outcome.
 */
export const currentSpanIds: Effect.Effect<SpanIds | undefined> = Effect.gen(function* () {
  if ((yield* Effect.tracer) === Tracer.nativeTracer) return undefined;
  const span = yield* Effect.option(Effect.currentSpan);
  return Option.isSome(span) ? { traceId: span.value.traceId, spanId: span.value.spanId } : undefined;
});

const SINK_FAILED = "qadi: a decision sink failed; the record was not delivered";

/** The one line a failed projection reports; fixed, so it names no record content (INV-QD-468). */
export const REDACTION_FAILED = "qadi: a record's redaction failed; the sink received the minimal record";

/**
 * `record` as an audience with `redaction` may see it, reporting a failed projection once.
 *
 * A failed projection answers with the minimal record, never the original, and the report is
 * contained so a throwing logger cannot take the delivery with it (INV-QD-035). `undefined`
 * means {@link NO_REDACTION}. `DecisionLog.ingest` projects through this too, so the log and a
 * sink report the same line (ADR-QD-235).
 */
export const projectForSink = (
  redaction: Redaction | undefined,
  record: SinkRecord,
): Effect.Effect<SinkRecord> =>
  Effect.suspend(() => {
    const projected = tryRedact(redaction ?? NO_REDACTION, record);
    return Result.isSuccess(projected)
      ? Effect.succeed(projected.success)
      : Effect.suspend(() => Effect.logWarning(REDACTION_FAILED)).pipe(
          Effect.catchCause(() => Effect.void),
          Effect.as(projected.failure),
        );
  });

/**
 * Hands `record` to `shape`, projected by the redaction the shape declares: the one place a
 * record reaches any sink.
 *
 * Internal (not in the barrel). `sinkEmitter` and `decisionSinkAll` both call it, and
 * `scripts/check-house-style.mjs`'s `[sink-deliver-once]` rule refuses a second call of a
 * sink's `record` anywhere in package source, so "applied before any sink sees the record"
 * has one implementation (ADR-QD-235, INV-QD-467). Containment stays with the caller: this
 * suspends, so a `redaction` or `record` that throws is the caller's to catch and report.
 * Only the {@link Question}-built record is projected; the evaluator and the cache read the
 * real question (INV-QD-469).
 */
export const deliverRecord = (shape: DecisionSinkShape, record: SinkRecord): Effect.Effect<void> =>
  Effect.suspend(() => projectForSink(shape.redaction, record)).pipe(
    Effect.flatMap((projected) => shape.record(projected)),
  );

/**
 * Reads the sink once and returns a function that hands it one record, containing
 * and reporting any failure; a no-op when no sink is wired.
 *
 * Optional by construction: `serviceOption` adds nothing to the requirements,
 * and ADR-QD-009 deleted four always-on observability ports, so an optional
 * one that is absent unless wired is not a return to them.
 *
 * `catchCause` rather than `catchAll` because the shape's `never` error
 * channel is not on its own enough — BEH-QD-175 recorded exactly how that gets
 * subverted, by `Effect.die` — and a dying sink would otherwise take the
 * decision with it.
 *
 * `Effect.suspend` contains a `record` that throws before returning an effect,
 * which on the base made `evaluate` die. Every cause it contains is reported
 * once (ADR-QD-159, INV-QD-337, INV-QD-338).
 *
 * This is the inverse of the `Effect.orDie` AGENTS.md §4 forbids on this path,
 * not an instance of it: that turns a failure into a defect, this stops a
 * *bystander's* defect from becoming an authorization outcome. An observer
 * must never be able to deny.
 */
export const sinkEmitter: Effect.Effect<(record: SinkRecord) => Effect.Effect<void>> = Effect.map(
  Effect.all([Effect.serviceOption(DecisionSink), Effect.serviceOption(DeclaredPolicies)]),
  ([sink, declared]) =>
    Option.isSome(sink)
      ? (record) => {
          const handed = handedOver(record);
          return Effect.catchCause(
            // Inside the suspend, so a host `refOf` that throws is a contained sink failure, not a defect.
            Effect.suspend(() => deliverRecord(sink.value, withPolicyRef(record, declared))),
            (cause) => reportSinkFailure(SINK_FAILED, sink.value, handed, cause),
          );
        }
      : () => Effect.void,
);

/**
 * A decision record with the `policyRef` the host's declared catalogs give its policy, or the record itself.
 *
 * Stamped here, beside the sink, so no evaluate entry point or `Question` carries a ref. With no
 * {@link DeclaredPolicies}, or when it names no one ref for the policy, the record is returned untouched and
 * has no `policyRef` key. An obligation record is returned untouched: it carries no policy (ADR-QD-234).
 */
const withPolicyRef = (
  record: SinkRecord,
  declared: Option.Option<DeclaredPoliciesShape>,
): SinkRecord => {
  if (record._tag !== "Decision" || Option.isNone(declared)) return record;
  const ref = declared.value.refOf(record.policy);
  return Option.isNone(ref) ? record : new DecisionRecord({ ...record, policyRef: ref.value });
};

/**
 * Projects a {@link Question}, a {@link Stamp} and an outcome into the decision
 * record: the one projection of a question into a `Decision` row.
 *
 * `failedRecord` and `decidedRecord` differed only in `cache`, so they are one
 * function (ARCH-71, ADR-QD-135); a `Failed` outcome passes no cache, because it
 * says nothing about it. `maxDepth` is deliberately not on the wire (ADR-QD-096).
 *
 * An absent `resource`, `action` or `cache` is an absent key, never an
 * `undefined`-valued one, as in {@link obligationRecordFor}: the wire omits an
 * undefined key, so a record that carried one was not `Equal` to its own round
 * trip. `cache` is `undefined` when no cache is wired at all, which is a
 * different statement from `"miss"` and stays distinct by being absent.
 */
export const decisionRecordFor = (
  question: Question,
  stamp: Stamp,
  outcome: EvaluationOutcome,
  cache?: CacheOutcome,
): DecisionRecord =>
  new DecisionRecord({
    evaluationId: stamp.evaluationId,
    at: stamp.at,
    subjectId: question.subject.id,
    policy: question.policy,
    ...(question.resource === undefined ? {} : { resource: question.resource }),
    ...(question.action === undefined ? {} : { action: question.action }),
    ...(cache === undefined ? {} : { cache }),
    ...(stamp.traceId === undefined ? {} : { traceId: stamp.traceId }),
    ...(stamp.spanId === undefined ? {} : { spanId: stamp.spanId }),
    outcome,
  });

/**
 * Projects an allow's question once and returns the function that stamps an
 * obligation outcome onto it: the record of what the obligation gate did with
 * the allow's duties.
 *
 * Identity, never content: the resource itself stays on the decision row so
 * customer data is not disclosed twice to every sink (BEH-QD-195). The question
 * is the one the lifecycle decided and handed to the handler (ADR-QD-105), so
 * the row cannot disagree with what was asked. `at` is the caller's, read after
 * `discharge`'s early return, so an allow with no duties reads no clock.
 *
 * Everything except the outcome is read here, eagerly, so the caller calls this
 * before the duty handler runs. The `Question`'s resource is the caller's own
 * object, not a snapshot: a handler that reassigns its `id`, or a throwing `id`
 * getter, must neither make the row disagree with the decision row already
 * emitted nor turn a duty already performed into a defect (INV-QD-035). Only
 * the outcome is chosen afterwards, and stamping it reads nothing mutable.
 *
 * An absent `action` or resource id is an absent key, never an `undefined`-valued
 * one, hence the conditional spreads.
 */
export const obligationRecordFor = (
  question: Question,
  decision: Allow,
  at: number,
  ids?: SpanIds,
): ((outcome: ObligationOutcome) => ObligationRecord) => {
  const resourceId = resourceIdOf(question.resource);
  const obligationIds = decision.obligations.map((o) => o.id);
  return (outcome) =>
    new ObligationRecord({
      evaluationId: decision.evaluationId,
      at,
      outcome,
      obligationIds,
      subjectId: question.subject.id,
      ...(question.action === undefined ? {} : { action: question.action }),
      ...(resourceId === undefined ? {} : { resourceId }),
      ...(ids === undefined ? {} : ids),
    });
};
