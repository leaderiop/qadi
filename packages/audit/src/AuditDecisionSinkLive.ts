/**
 * The assembled pipeline: audit trail, staging, and the circuit breakers wired
 * into one `DecisionSink` implementation.
 *
 * This is the piece that exists specifically to avoid the defect
 * [ADR-QD-016](../../../spec/decisions/016-gxp-out-of-scope.md) named and
 * that HexDi's own Guard still has: `createWriteAheadLog`,
 * `createCircuitBreaker`, `enforceRetention` and `SignatureServicePort` are
 * all individually implemented there, but none of it is called from the real
 * enforcement path. Every step below is reachable through one call —
 * `DecisionSink.record` — because a companion package that is merely
 * "individually correct" repeats the exact thing this map was chartered to
 * fix.
 *
 * Retention and archival ([Retention.ts](./Retention.ts),
 * [ArchiveFacts.ts](./ArchiveFacts.ts), [AuditArchive.ts](./AuditArchive.ts)) and
 * e-signature capture ([SignatureCapturePort.ts](./SignatureCapturePort.ts))
 * are deliberately **not** part of this pipeline — the former is a
 * caller-invoked, caller-scheduled batch surface, the latter is wired through
 * `Qadi.ts`'s `ObligationHandler`, not `DecisionSink`.
 */
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type { SinkRecord, SinkRecordNotEncodable } from "@qadi/core";
import { DecisionSink } from "@qadi/core";
import { encodeAuditEntry } from "./AuditEntry.ts";
import type { AuditEntry } from "./AuditEntry.ts";
import { AuditTrailPort, AuditWriteError } from "./AuditTrailPort.ts";
import { AuditStagingError, AuditStagingPort } from "./AuditStagingPort.ts";
import type { AuditStagingPortShape } from "./AuditStagingPort.ts";
import { AuditWriteOutcome, durabilityOf, UnwrittenStaging, WrittenStaging } from "./AuditWriteOutcome.ts";
import { emitWriteOutcome, outcomePath } from "./AuditWriteReport.ts";
import {
  commitBreakerTransitionsTotal,
  makeCircuitBreaker,
  stageBreakerTransitionsTotal,
  trailBreakerTransitionsTotal,
} from "./CircuitBreaker.ts";
import type { CircuitBreaker, Permit } from "./CircuitBreaker.ts";
import { makeGuardedStoreCall } from "./GuardedStoreCall.ts";
import type { GuardedStoreCall, StoreCallResult } from "./GuardedStoreCall.ts";
import type { InvalidAuditSinkOption } from "./InvalidAuditSinkOption.ts";
import { checkStoreCallTimeout } from "./SinkOptionChecks.ts";

export interface AuditDecisionSinkOptions {
  /**
   * Consecutive failed store calls before a breaker trips: `AuditWriteError`s
   * for the trail breaker, and `AuditStagingError`s from `stage` for the stage
   * breaker and from `commit` for the commit breaker. Defaults to 5.
   * Must be a positive safe integer; any other value is refused with
   * `InvalidAuditSinkOption` when the layer is built. It applies to each
   * breaker, the trail's and, when staging is wired, the stage's and the commit's.
   */
  readonly failureThreshold?: number;
  /**
   * How long a tripped breaker stays open before allowing one probe write.
   * Defaults to 30 000 (milliseconds). Must be a finite, positive, whole number
   * of milliseconds, at most `Number.MAX_SAFE_INTEGER`; any other value is
   * refused with `InvalidAuditSinkOption` when the layer is built. A plain
   * number is tested for being whole; a string or `Duration` is read to the
   * nanosecond, as `Duration` keeps it, and must come to whole milliseconds.
   * It applies to each breaker, the trail's and, when staging is wired, the
   * stage's and the commit's.
   *
   * `Duration.Input`, not a bare `number` — see `CircuitBreaker.ts`'s
   * `CircuitBreakerOptions.resetTimeoutMs` doc comment (issue #107). A plain
   * millisecond number, as every existing caller passes, is unaffected.
   */
  readonly resetTimeoutMs?: Duration.Input;
  /**
   * How long one call to the audit store may take before the sink counts it
   * as failed. Defaults to 5 seconds; `Duration.infinity` opts out. Must be a
   * positive duration; any other value is refused with `InvalidAuditSinkOption`
   * when the layer is built.
   *
   * `evaluate` awaits `DecisionSink.record`, so a store call that never
   * settled held the decision with it, and the breaker — which only counts
   * calls that end — stayed `Closed` (ARCH-62, ADR-QD-126). Each of `stage`,
   * `write` and `commit` gets its own deadline. A write past it fails with
   * `AuditWriteError` whose `cause` is a `Cause.TimeoutError`, and counts on
   * the trail breaker as a failed attempt; a stage past it is `StageFailed` and
   * counts against the stage breaker, a commit past it is `CommitFailed` and
   * counts against the commit breaker. A
   * caller interrupting `record` is still not a store failure (BEH-QD-251).
   *
   * The limit is `Effect.timeoutOrElse`'s, shared with core's `…TimingOut`
   * ports: the store call is interrupted at the deadline and waited for, so an
   * adapter that makes itself uninterruptible is not bounded by it.
   *
   * It also bounds a half-open probe: each breaker's permit covers one store
   * call, so each keeps a claimed half-open window `resetTimeoutMs` plus this
   * deadline before it reopens; with `Duration.infinity`, one more
   * `resetTimeoutMs`. It is checked before the breaker options, so an input
   * with several invalid options is refused for this one.
   */
  readonly storeCallTimeout?: Duration.Input;
  /**
   * Called with the refusal when a record cannot be encoded for the trail.
   * Replaces the warning the pipeline logs otherwise; the
   * `qadi_audit_writes_total{outcome="encode_failed"}` counter increments
   * either way. A hook that throws is logged, never a defect (INV-QD-035).
   */
  readonly onRefused?: (refusal: SinkRecordNotEncodable) => void;
  /**
   * Called once per record with what became of it, after its metrics are
   * updated and its line is logged. Never replaces either; `onRefused` still
   * replaces the encode-refusal warning, and this is called for that outcome
   * too.
   *
   * Every non-refused outcome carries the encoded entry, so a caller can
   * dead-letter an entry whose `durabilityOf` is `"Lost"`, or write the gap
   * marker ADR-QD-056 leaves open: the library decides neither. A hook that
   * throws is logged as `qadi/audit: an onOutcome hook threw` with the
   * `evaluationId`, never a defect and never a failed record (INV-QD-035).
   */
  readonly onOutcome?: (outcome: AuditWriteOutcome) => void;
}

const DEFAULT_FAILURE_THRESHOLD = 5;
const DEFAULT_RESET_TIMEOUT_MS: Duration.Input = Duration.millis(30_000);
const DEFAULT_STORE_CALL_TIMEOUT: Duration.Input = Duration.seconds(5);

/**
 * How a stage attempt went, and the commit only a staged entry has.
 *
 * `commit` exists on `Staged` alone, so a check that must agree with the tag
 * cannot drift from it: a handle plus an optional commit needed two checks that
 * a new variant would pass silently (ARCH-95, ADR-QD-161). It runs under the
 * commit breaker's permit and answers the commit's `WrittenStaging` (`Committed`,
 * `CommitFailed` or `CommitShed`), so the caller has nothing left to classify.
 */
type StageResult = Data.TaggedEnum<{
  NotWired: {};
  StageFailed: {};
  StageShed: {};
  Staged: { readonly commit: () => Effect.Effect<WrittenStaging> };
}>;

/**
 * The staging port with the two breakers that guard it, one for `stage` and one
 * for `commit`, present only when staging is wired.
 */
interface GuardedStaging {
  readonly port: AuditStagingPortShape;
  readonly stageBreaker: CircuitBreaker;
  readonly commit: GuardedStoreCall<AuditStagingError>;
}

const StageResult = Data.taggedEnum<StageResult>();

// A staged copy is committed only once the trail write succeeded, under the
// commit breaker's permit; a commit that fails, dies, times out or is shed is the staging
// store's bookkeeping, never the entry.
const committedOf: (self: StoreCallResult<void, AuditStagingError>) => WrittenStaging = Match.type<
  StoreCallResult<void, AuditStagingError>
>().pipe(
  Match.tagsExhaustive({
    Shed: () => WrittenStaging.CommitShed(),
    Failed: ({ cause }) => WrittenStaging.CommitFailed({ cause }),
    Ok: () => WrittenStaging.Committed(),
  }),
);

const writtenStaging: (self: StageResult) => Effect.Effect<WrittenStaging> = Match.type<StageResult>().pipe(
  Match.tagsExhaustive({
    NotWired: () => Effect.succeed(WrittenStaging.NotWired()),
    StageFailed: () => Effect.succeed(WrittenStaging.StageFailed()),
    StageShed: () => Effect.succeed(WrittenStaging.StageShed()),
    Staged: (s) => s.commit(),
  }),
);

/** The unwritten staging of a stage result: the tags are the same four, so nothing is restated and `commit` is never carried. */
const unwrittenOf = (self: StageResult): UnwrittenStaging => UnwrittenStaging[self._tag]();

/**
 * `Layer.Layer<DecisionSink, InvalidAuditSinkOption, AuditTrailPort>` — requires
 * `AuditTrailPort`, reads `AuditStagingPort` optionally via `Effect.serviceOption`,
 * never as a `Layer` dependency, so a caller who never wires staging pays nothing
 * for it — the same shape `DecisionSink` itself is read in `SinkEmit.ts`. The layer
 * fails with {@link InvalidAuditSinkOption} when an option cannot work (ARCH-92).
 *
 * Each record has exactly one {@link AuditWriteOutcome}: the port calls below
 * produce it and report nothing; `AuditWriteReport.ts` turns it into metrics,
 * a log line and the `onOutcome` hook (ARCH-35).
 */
export const AuditDecisionSinkLive = (
  options?: AuditDecisionSinkOptions,
): Layer.Layer<DecisionSink, InvalidAuditSinkOption, AuditTrailPort> =>
  Layer.effect(
    DecisionSink,
    Effect.gen(function* () {
      const trailPort = yield* AuditTrailPort;
      // Checked before the breakers are built, so an input with several invalid
      // options is refused for this one.
      const storeCallTimeout = yield* checkStoreCallTimeout(options?.storeCallTimeout ?? DEFAULT_STORE_CALL_TIMEOUT);
      // Each permit covers one store call bounded by storeCallTimeout (the trail breaker's the write, the stage breaker's one stage, the commit breaker's one commit), so a probe runs at most one deadline (ADR-QD-219).
      const probeBound = storeCallTimeout;
      const rules = {
        failureThreshold: options?.failureThreshold ?? DEFAULT_FAILURE_THRESHOLD,
        resetTimeoutMs: options?.resetTimeoutMs ?? DEFAULT_RESET_TIMEOUT_MS,
        probeBound,
      };
      const trailBreaker = yield* makeCircuitBreaker({ ...rules, transitions: trailBreakerTransitionsTotal });
      // Staging gets two breakers of its own, built only when the port is wired, one for `stage` and
      // one for `commit`, so a stage's success cannot reset the commit's failure count (ADR-QD-219):
      // the same transition function, each told its own metric, and none reads or moves another.
      const staging: Option.Option<GuardedStaging> = yield* Effect.transposeOption(
        Option.map(yield* Effect.serviceOption(AuditStagingPort), (port) =>
          Effect.map(
            Effect.all({
              stageBreaker: makeCircuitBreaker({ ...rules, transitions: stageBreakerTransitionsTotal }),
              commit: makeGuardedStoreCall({
                failureThreshold: rules.failureThreshold,
                resetTimeoutMs: rules.resetTimeoutMs,
                storeCallTimeout,
                transitions: commitBreakerTransitionsTotal,
                storeError: AuditStagingError,
              }),
            }),
            (breakers) => ({ port, ...breakers }),
          ),
        ),
      );
      const emitOptions = { onRefused: options?.onRefused, onOutcome: options?.onOutcome };
      const emit = (outcome: AuditWriteOutcome) => emitWriteOutcome(outcome, emitOptions);

      // One store call under `storeCallTimeout`: past it the call is
      // interrupted and fails with the port's own error for `entry`, its
      // cause a `TimeoutError`. Both ports' errors share the `{ entry, cause }`
      // shape, so the one constructor call here serves all three call sites.
      const bounded = <A, E>(
        call: Effect.Effect<A, E>,
        entry: AuditEntry,
        StoreError: new (fields: { readonly entry: AuditEntry; readonly cause: unknown }) => E,
      ): Effect.Effect<A, E> =>
        Effect.timeoutOrElse(call, {
          duration: storeCallTimeout,
          orElse: () =>
            Effect.fail(
              new StoreError({
                entry,
                cause: new Cause.TimeoutError(
                  `audit store call did not settle within ${Duration.format(storeCallTimeout)}`,
                ),
              }),
            ),
        });

      // Stages the entry under the stage breaker's own permit, before and outside
      // the trail's, whatever the trail breaker says (BEH-QD-251: a tripped trail
      // breaker skips the write, not the stage). `attempt` runs the call under
      // `Effect.exit`, so a `stage()` that defects (a misbehaving adapter throwing
      // rather than failing with its typed `AuditStagingError`) lands in
      // `StageFailed` as a typed failure does, not unwound out of `record()`
      // unreported; the permit settles when `stage` settles (ADR-QD-219).
      const stageEntry = (entry: AuditEntry): Effect.Effect<StageResult> =>
        Option.match(staging, {
          onNone: () => Effect.succeed(StageResult.NotWired()),
          onSome: (guarded) =>
            guarded.stageBreaker.withPermit((permit) =>
              Match.value(permit).pipe(
                Match.tagsExhaustive({
                  Refused: () => Effect.succeed(StageResult.StageShed()),
                  Admitted: (admitted) =>
                    Effect.map(admitted.attempt(bounded(guarded.port.stage(entry), entry, AuditStagingError)), (staged) =>
                      Exit.isFailure(staged)
                        ? StageResult.StageFailed()
                        : StageResult.Staged({
                          // Suspended: the port's method is called only when the permit admits the call, so a shed commit never reaches the store.
                          commit: () =>
                            Effect.map(
                              guarded.commit.run(entry, Effect.suspend(() => guarded.port.commit(staged.value))),
                              committedOf,
                            ),
                        }),
                    ),
                }),
              ),
            ),
        });

      // The trail write and nothing else: the stage ran before this permit and the
      // commit runs after it is released, so this answers what is left of the
      // record, to run once the permit is gone. No metric is updated and no line is
      // logged here. `attempt` runs the write under `Effect.exit` and records
      // the result on the breaker (ticket #47: a defecting adapter must reach
      // the breaker the same as a typed `AuditWriteError`). A *caller's*
      // interruption is not folded, so `withPermit` releases a probe claim
      // itself. The write is bounded by `storeCallTimeout` inside `attempt`'s
      // argument, so a deadline is the attempt's own failure and is recorded;
      // a caller's interruption still is not. A staged entry whose write
      // failed is left alone — ticket #5's reconciliation contract, not this
      // pipeline's to discard.
      const attemptWrite = (
        entry: AuditEntry,
        staged: StageResult,
        permit: Permit,
      ): Effect.Effect<Effect.Effect<AuditWriteOutcome>> =>
        Match.value(permit).pipe(
          Match.tagsExhaustive({
            Refused: () => Effect.succeed(Effect.succeed(AuditWriteOutcome.Skipped({ entry, staging: unwrittenOf(staged) }))),
            Admitted: (admitted) =>
              Effect.map(admitted.attempt(bounded(trailPort.write(entry), entry, AuditWriteError)), (written) =>
                Exit.isFailure(written)
                  ? Effect.succeed(AuditWriteOutcome.WriteFailed({ entry, staging: unwrittenOf(staged) }))
                  : Effect.map(writtenStaging(staged), (staging) => AuditWriteOutcome.Written({ entry, staging })),
              ),
          }),
        );

      const record = Effect.fn("qadi.audit.record")(function* (sinkRecord: SinkRecord) {
        // 1. Encode. A refusal never reaches staging or the trail at all.
        const encoded = yield* Effect.result(encodeAuditEntry(sinkRecord));
        // 2. Stage under the stage breaker, outside the trail's permit; write under
        // the trail permit; once that permit is released, commit under the commit
        // breaker. The outcome is emitted once, after the last of them. The
        // admission protocol (one probe per half-open window, the lost-claim
        // re-read, release on every exit) lives in `CircuitBreaker.ts`'s `withPermit`.
        const outcome = yield* Result.isFailure(encoded)
          ? Effect.succeed(AuditWriteOutcome.Refused({ refusal: encoded.failure })).pipe(Effect.tap(emit))
          : Effect.flatMap(stageEntry(encoded.success), (staged) =>
              Effect.flatten(trailBreaker.withPermit((permit) => attemptWrite(encoded.success, staged, permit))),
            ).pipe(Effect.tap(emit));
        yield* Effect.annotateCurrentSpan({
          "qadi.audit.outcome": outcomePath(outcome),
          "qadi.audit.durability": durabilityOf(outcome),
        });
      });

      return { name: "AuditDecisionSinkLive", record };
    }),
  );
