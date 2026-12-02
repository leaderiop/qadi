/**
 * One guarded audit store call: its breaker's permit, its deadline inside the attempt, its probe
 * bound equal to that deadline, and a closed `Shed | Failed | Ok` answer.
 *
 * The deadline bounds the call inside `attempt`, so the breaker counts a deadline as a failed
 * attempt and not as an interruption it ignores (ADR-QD-126). The breaker's probe bound is this
 * instance's own checked deadline, so a probe holds its half-open window for exactly one deadline
 * (ADR-QD-158, ADR-QD-219). A caller interrupting `run` interrupts the attempt and is none of the
 * three answers: nothing is counted and the permit's release still runs (BEH-QD-251).
 *
 * `run` opens no span, so the breaker's `withPermit` span stays the one span per store call. This
 * is the audit package's own module and not a port description, so it does not join core's port
 * registry (ADR-QD-126); it is package-private and kept out of the barrel and the `exports` map
 * (ADR-QD-099).
 */
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Match from "effect/Match";
import type { AuditEntry } from "./AuditEntry.ts";
import { makeCircuitBreaker } from "./CircuitBreaker.ts";
import type { CircuitBreakerOptions } from "./CircuitBreaker.ts";
import type { InvalidAuditSinkOption } from "./InvalidAuditSinkOption.ts";
import { checkStoreCallTimeout } from "./SinkOptionChecks.ts";

/**
 * What one guarded store call answered. `Shed`: the breaker refused it and the call was not run.
 * `Failed`: the call failed, defected, interrupted itself or passed its deadline, and the breaker
 * counted it. `Ok`: the call succeeded.
 */
export type StoreCallResult<A, E> = Data.TaggedEnum<{
  Shed: {};
  Failed: { readonly cause: Cause.Cause<E> };
  Ok: { readonly value: A };
}>;

interface StoreCallResultDefinition extends Data.TaggedEnum.WithGenerics<2> {
  readonly taggedEnum: StoreCallResult<this["A"], this["B"]>;
}

export const StoreCallResult = Data.taggedEnum<StoreCallResultDefinition>();

/**
 * The options of one guarded store call. `failureThreshold`, `resetTimeoutMs` and `transitions` are
 * the breaker's own (see {@link CircuitBreakerOptions}); there is no probe bound, because the
 * instance's own deadline is it.
 */
export interface GuardedStoreCallOptions<E>
  extends Pick<CircuitBreakerOptions, "failureThreshold" | "resetTimeoutMs" | "transitions"> {
  /**
   * How long one call may take before it counts as failed. A positive duration, or
   * `Duration.infinity` for no limit; anything else is refused with `InvalidAuditSinkOption`,
   * before the breaker is built.
   */
  readonly storeCallTimeout: Duration.Input;
  /** The error a call past its deadline fails with, built from the entry and a `Cause.TimeoutError`. */
  readonly storeError: new (fields: { readonly entry: AuditEntry; readonly cause: unknown }) => E;
}

export interface GuardedStoreCall<E> {
  /**
   * Takes the breaker's permit and runs `call` under it for `entry`, bounded by the deadline.
   * A refused permit answers `Shed` without running `call`.
   */
  readonly run: <A>(entry: AuditEntry, call: Effect.Effect<A, E>) => Effect.Effect<StoreCallResult<A, E>>;
}

export const makeGuardedStoreCall = Effect.fn("qadi.audit.makeGuardedStoreCall")(function* <E>(
  options: GuardedStoreCallOptions<E>,
): Effect.fn.Return<GuardedStoreCall<E>, InvalidAuditSinkOption> {
  // Checked first, so an input with several invalid options is refused for this one.
  const deadline = yield* checkStoreCallTimeout(options.storeCallTimeout);
  const breaker = yield* makeCircuitBreaker({
    failureThreshold: options.failureThreshold,
    resetTimeoutMs: options.resetTimeoutMs,
    probeBound: deadline,
    transitions: options.transitions,
  });

  const bounded = <A>(entry: AuditEntry, call: Effect.Effect<A, E>): Effect.Effect<A, E> =>
    Effect.timeoutOrElse(call, {
      duration: deadline,
      orElse: () =>
        Effect.fail(
          new options.storeError({
            entry,
            cause: new Cause.TimeoutError(`audit store call did not settle within ${Duration.format(deadline)}`),
          }),
        ),
    });

  const run = <A>(entry: AuditEntry, call: Effect.Effect<A, E>): Effect.Effect<StoreCallResult<A, E>> =>
    breaker.withPermit((permit) =>
      Match.value(permit).pipe(
        Match.tagsExhaustive({
          Refused: () => Effect.succeed<StoreCallResult<A, E>>(StoreCallResult.Shed()),
          Admitted: (admitted) =>
            Effect.map(
              admitted.attempt(bounded(entry, call)),
              Exit.match({
                onFailure: (cause): StoreCallResult<A, E> => StoreCallResult.Failed({ cause }),
                onSuccess: (value): StoreCallResult<A, E> => StoreCallResult.Ok({ value }),
              }),
            ),
        }),
      ),
    );

  return { run };
});
