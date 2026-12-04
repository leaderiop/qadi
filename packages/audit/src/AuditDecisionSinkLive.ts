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
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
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
import type { AuditStagingHandle, AuditStagingPortShape } from "./AuditStagingPort.ts";
import {
  AuditWriteOutcome,
  durabilityOf,
  InterruptedStaging,
  UnwrittenStaging,
  WrittenStaging,
} from "./AuditWriteOutcome.ts";
import { emitWriteOutcome, outcomePath } from "./AuditWriteReport.ts";
import {
  commitBreakerTransitionsTotal,
  stageBreakerTransitionsTotal,
  trailBreakerTransitionsTotal,
} from "./CircuitBreaker.ts";
import { makeGuardedStoreCall } from "./GuardedStoreCall.ts";
import type { GuardedStoreCall, StoreCallResult } from "./GuardedStoreCall.ts";
import type { InvalidAuditSinkOption } from "./InvalidAuditSinkOption.ts";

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
   * It also bounds a half-open probe: each guarded store call's probe bound is its
   * own deadline, so each keeps a claimed half-open window `resetTimeoutMs` plus this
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
 * The staging port with the two guarded store calls that guard it, one for `stage` and one
 * for `commit`, present only when staging is wired.
 */
interface GuardedStaging {
  readonly port: AuditStagingPortShape;
  readonly stage: GuardedStoreCall<AuditStagingError>;
  readonly commit: GuardedStoreCall<AuditStagingError>;
}

const StageResult = Data.taggedEnum<StageResult>();

// A staged copy is committed only once the trail write succeeded; a commit that fails, dies,
// times out or is shed is the staging store's bookkeeping, never the entry.
const committedOf: (self: StoreCallResult<void, AuditStagingError>) => WrittenStaging = Match.type<
  StoreCallResult<void, AuditStagingError>
>().pipe(
  Match.tagsExhaustive({
    Shed: () => WrittenStaging.CommitShed(),
    Failed: ({ cause }) => WrittenStaging.CommitFailed({ cause }),
    Ok: () => WrittenStaging.Committed(),
  }),
);

// A stage answer becomes the stage result; a staged one carries the commit its handle is for.
const stagedOf: (
  self: StoreCallResult<AuditStagingHandle, AuditStagingError>,
) => (commitOf: (handle: AuditStagingHandle) => Effect.Effect<WrittenStaging>) => StageResult = Match.type<
  StoreCallResult<AuditStagingHandle, AuditStagingError>
>().pipe(
  Match.tagsExhaustive({
    Shed: () => () => StageResult.StageShed(),
    Failed: () => () => StageResult.StageFailed(),
    Ok:
      ({ value }) =>
      (commitOf: (handle: AuditStagingHandle) => Effect.Effect<WrittenStaging>) =>
        StageResult.Staged({ commit: () => commitOf(value) }),
  }),
);

// A write answer becomes the record's outcome; only a written entry runs the staged commit.
const writeOutcomeOf: (
  self: StoreCallResult<void, AuditWriteError>,
) => (entry: AuditEntry, staged: StageResult) => Effect.Effect<AuditWriteOutcome> = Match.type<
  StoreCallResult<void, AuditWriteError>
>().pipe(
  Match.tagsExhaustive({
    Shed: () => (entry: AuditEntry, staged: StageResult) =>
      Effect.succeed(AuditWriteOutcome.Skipped({ entry, staging: unwrittenOf(staged) })),
    Failed: () => (entry: AuditEntry, staged: StageResult) =>
      Effect.succeed(AuditWriteOutcome.WriteFailed({ entry, staging: unwrittenOf(staged) })),
    Ok: () => (entry: AuditEntry, staged: StageResult) =>
      Effect.map(writtenStaging(staged), (staging) => AuditWriteOutcome.Written({ entry, staging })),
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

/** The staging of a record interrupted after its stage answered: the same four tags again. */
const interruptedOf = (self: StageResult): InterruptedStaging => InterruptedStaging[self._tag]();

/**
 * Runs one store call where the caller may interrupt it, reporting the record as
 * `ifInterrupted` when it does.
 *
 * `record` runs uninterruptibly but for these calls, so an interruption lands in
 * exactly one of them and the record is reported once, by the call it stopped
 * (BEH-QD-901).
 */
type Answered = <A>(call: Effect.Effect<A>, ifInterrupted: AuditWriteOutcome) => Effect.Effect<A>;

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
      // Built first and always: the trail's guarded call checks the deadline and then the breaker
      // options, so an input with several invalid options is refused for the deadline first.
      const rules = {
        failureThreshold: options?.failureThreshold ?? DEFAULT_FAILURE_THRESHOLD,
        resetTimeoutMs: options?.resetTimeoutMs ?? DEFAULT_RESET_TIMEOUT_MS,
        storeCallTimeout: options?.storeCallTimeout ?? DEFAULT_STORE_CALL_TIMEOUT,
      };
      const trail = yield* makeGuardedStoreCall({
        ...rules,
        transitions: trailBreakerTransitionsTotal,
        storeError: AuditWriteError,
      });
      // Staging gets two guarded calls of its own, built only when the port is wired, so a stage's
      // success cannot reset the commit's failure count (ADR-QD-219).
      const staging: Option.Option<GuardedStaging> = yield* Effect.transposeOption(
        Option.map(yield* Effect.serviceOption(AuditStagingPort), (port) =>
          Effect.map(
            Effect.all({
              stage: makeGuardedStoreCall({
                ...rules,
                transitions: stageBreakerTransitionsTotal,
                storeError: AuditStagingError,
              }),
              commit: makeGuardedStoreCall({
                ...rules,
                transitions: commitBreakerTransitionsTotal,
                storeError: AuditStagingError,
              }),
            }),
            (guarded) => ({ port, ...guarded }),
          ),
        ),
      );
      const emitOptions = { onRefused: options?.onRefused, onOutcome: options?.onOutcome };
      const emit = (outcome: AuditWriteOutcome) => emitWriteOutcome(outcome, emitOptions);

      // The stage runs before and outside the trail's permit, whatever the trail breaker says
      // (BEH-QD-251: a tripped trail breaker skips the write, not the stage). Each port method is
      // suspended, so it is called only once its permit admits the call and a shed call never
      // reaches the store.
      const stageEntry = (entry: AuditEntry, answered: Answered): Effect.Effect<StageResult> =>
        Option.match(staging, {
          onNone: () => Effect.succeed(StageResult.NotWired()),
          onSome: (guarded) =>
            Effect.map(
              answered(
                guarded.stage.run(entry, Effect.suspend(() => guarded.port.stage(entry))),
                AuditWriteOutcome.Interrupted({ entry, staging: InterruptedStaging.StageUnanswered() }),
              ),
              (staged) =>
                stagedOf(staged)((handle) =>
                  Effect.map(
                    answered(
                      guarded.commit.run(entry, Effect.suspend(() => guarded.port.commit(handle))),
                      // A commit runs only after the write succeeded, so the entry is in the trail.
                      AuditWriteOutcome.Written({ entry, staging: WrittenStaging.CommitInterrupted() }),
                    ),
                    committedOf,
                  ),
                ),
            ),
        });

      const annotateOutcome = (outcome: AuditWriteOutcome) =>
        Effect.annotateCurrentSpan({
          "qadi.audit.outcome": outcomePath(outcome),
          "qadi.audit.durability": durabilityOf(outcome),
        });

      const record = Effect.fn("qadi.audit.record")(function* (sinkRecord: SinkRecord) {
        // Uninterruptible but for the store calls (`answered`): a caller's interruption lands in one
        // of them and is reported as that call says, and one arriving after the last call waits for
        // the emit, so every record is reported exactly once (BEH-QD-901, UF-1).
        const outcome = yield* Effect.uninterruptibleMask((restore) => {
          const answered: Answered = (call, ifInterrupted) =>
            restore(call).pipe(
              Effect.onInterrupt(() => Effect.andThen(emit(ifInterrupted), annotateOutcome(ifInterrupted))),
            );
          // 1. Encode. A refusal never reaches staging or the trail at all.
          // 2. Stage, then write. `trail.run` answers once its permit is released, so the commit a
          // written entry runs is outside it (ADR-QD-219); a staged entry whose write failed is left
          // alone (ticket #5's reconciliation contract). The outcome is emitted once, after the last call.
          return Effect.flatMap(Effect.result(encodeAuditEntry(sinkRecord)), (encoded) =>
            Result.isFailure(encoded)
              ? Effect.succeed(AuditWriteOutcome.Refused({ refusal: encoded.failure }))
              : Effect.flatMap(stageEntry(encoded.success, answered), (staged) =>
                  Effect.flatMap(
                    answered(
                      trail.run(
                        encoded.success,
                        Effect.suspend(() => trailPort.write(encoded.success)),
                      ),
                      AuditWriteOutcome.Interrupted({ entry: encoded.success, staging: interruptedOf(staged) }),
                    ),
                    (written) => writeOutcomeOf(written)(encoded.success, staged),
                  ),
                ),
          ).pipe(Effect.tap(emit));
        });
        yield* annotateOutcome(outcome);
      });

      return { name: "AuditDecisionSinkLive", record };
    }),
  );
