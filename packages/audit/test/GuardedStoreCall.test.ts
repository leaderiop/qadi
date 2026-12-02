/**
 * Pins what one guarded store call answers: `Ok` for a call that succeeded, `Failed` for a call that
 * failed, defected, interrupted itself or passed its deadline, and `Shed` once the breaker refuses.
 *
 * It drives `makeGuardedStoreCall` with plain `Effect` store calls, so no port double is built: a
 * failing call is a test-local error the instance is told to raise, and the deadline is the test
 * clock's. Every row runs under `isolatedMetrics`, builds one instance whose first failure opens
 * its breaker for the whole row, and reads how many times that breaker opened.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Metric from "effect/Metric";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import * as TestClock from "effect/testing/TestClock";
import { isolatedMetrics } from "@qadi/testing";
import { encodeAuditEntry } from "../src/AuditEntry.ts";
import type { AuditEntry } from "../src/AuditEntry.ts";
import { AuditStagingError } from "../src/AuditStagingPort.ts";
import { trailBreakerTransitionsTotal } from "../src/CircuitBreaker.ts";
import { makeGuardedStoreCall } from "../src/GuardedStoreCall.ts";
import type { GuardedStoreCall, StoreCallResult } from "../src/GuardedStoreCall.ts";
import { decisionRecord } from "./helpers.ts";

/** The error these rows tell an instance to raise for a call that did not settle in time. */
class StoreDown extends Data.TaggedError("StoreDown")<{
  readonly entry: AuditEntry;
  readonly cause: unknown;
}> {}

const OPTIONS = {
  failureThreshold: 1,
  resetTimeoutMs: 60_000,
  storeCallTimeout: "2 seconds",
  transitions: trailBreakerTransitionsTotal,
} as const;

const opened = Effect.map(
  Metric.value(trailBreakerTransitionsTotal),
  (frequency) => frequency.occurrences.get("Open") ?? 0,
);

const failedCause = <A, E>(result: StoreCallResult<A, E>): Cause.Cause<E> =>
  result._tag === "Failed" ? result.cause : assert.fail(`expected Failed, got ${result._tag}`);

/** Builds one instance over `StoreDown` and an entry, and runs `body` under isolated metrics. */
const scene = <A>(
  body: (guarded: GuardedStoreCall<StoreDown>, entry: AuditEntry) => Effect.Effect<A>,
) =>
  isolatedMetrics(
    Effect.gen(function* () {
      const entry = yield* encodeAuditEntry(decisionRecord());
      const guarded = yield* makeGuardedStoreCall({ ...OPTIONS, storeError: StoreDown });
      return yield* body(guarded, entry);
    }),
  );

describe("what one guarded store call answers", () => {
  it.effect("a call that succeeds is Ok with its value, and the breaker never opened", () =>
    Effect.gen(function* () {
      const seen = yield* scene((guarded, entry) =>
        Effect.gen(function* () {
          const result = yield* guarded.run(entry, Effect.succeed("handle"));
          return { result, opened: yield* opened };
        }),
      );
      assert.deepStrictEqual(seen.result, { _tag: "Ok", value: "handle" });
      assert.strictEqual(seen.opened, 0);
    }));

  it.effect("a run after the breaker opened is Shed, and its call is not run", () =>
    Effect.gen(function* () {
      const seen = yield* scene((guarded, entry) =>
        Effect.gen(function* () {
          let ran = 0;
          const first = yield* guarded.run(entry, Effect.fail(new StoreDown({ entry, cause: "offline" })));
          const second = yield* guarded.run(
            entry,
            Effect.sync(() => {
              ran += 1;
            }),
          );
          return { first: first._tag, second: second._tag, ran, opened: yield* opened };
        }),
      );
      assert.deepStrictEqual(seen, { first: "Failed", second: "Shed", ran: 0, opened: 1 });
    }));

  it.effect("a call past its deadline is Failed and counts, so the next run is Shed", () =>
    Effect.gen(function* () {
      const seen = yield* scene((guarded, entry) =>
        Effect.gen(function* () {
          const hung = yield* Effect.forkChild(guarded.run(entry, Effect.never));
          yield* Effect.yieldNow;
          yield* TestClock.adjust("3 seconds");
          const first = yield* Fiber.join(hung);
          const second = yield* guarded.run(entry, Effect.succeed("handle"));
          return { first: first._tag, second: second._tag, opened: yield* opened };
        }),
      );
      assert.deepStrictEqual(seen, { first: "Failed", second: "Shed", opened: 1 });
    }));

  it.effect("a typed failure is Failed with that same error, then Shed", () =>
    Effect.gen(function* () {
      const seen = yield* scene((guarded, entry) =>
        Effect.gen(function* () {
          const down = new StoreDown({ entry, cause: "offline" });
          const first = yield* guarded.run(entry, Effect.fail(down));
          const second = yield* guarded.run(entry, Effect.succeed("handle"));
          return { down, error: Cause.findErrorOption(failedCause(first)), second: second._tag, opened: yield* opened };
        }),
      );
      assert.strictEqual(Option.getOrUndefined(seen.error), seen.down);
      assert.strictEqual(seen.second, "Shed");
      assert.strictEqual(seen.opened, 1);
    }));

  it.effect("a defect is Failed holding that defect, then Shed", () =>
    Effect.gen(function* () {
      const seen = yield* scene((guarded, entry) =>
        Effect.gen(function* () {
          const first = yield* guarded.run(entry, Effect.die("boom"));
          const second = yield* guarded.run(entry, Effect.succeed("handle"));
          return { first, second: second._tag, opened: yield* opened };
        }),
      );
      assert.strictEqual(
        Result.getOrElse(Cause.findDefect(failedCause(seen.first)), () => "no defect"),
        "boom",
      );
      assert.strictEqual(seen.second, "Shed");
      assert.strictEqual(seen.opened, 1);
    }));

  it.effect("a call that interrupts itself is Failed with an interrupt cause, then Shed", () =>
    Effect.gen(function* () {
      const seen = yield* scene((guarded, entry) =>
        Effect.gen(function* () {
          const first = yield* guarded.run(entry, Effect.interrupt);
          const second = yield* guarded.run(entry, Effect.succeed("handle"));
          return { first, second: second._tag, opened: yield* opened };
        }),
      );
      assert.isTrue(Cause.hasInterrupts(failedCause(seen.first)));
      assert.strictEqual(seen.second, "Shed");
      assert.strictEqual(seen.opened, 1);
    }));

  it.effect("a caller interrupting a run before its deadline answers nothing, counts nothing, and the next run is Ok", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const seen = yield* scene((guarded, entry) =>
        Effect.gen(function* () {
          const caller = yield* Effect.forkChild(
            guarded.run(entry, Effect.andThen(arrived.open, Effect.never)),
          );
          yield* arrived.await;
          yield* TestClock.adjust("1 second");
          yield* Fiber.interrupt(caller);
          const exit = yield* Fiber.await(caller);
          const next = yield* guarded.run(entry, Effect.succeed("handle"));
          return { interrupted: Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause), next, opened: yield* opened };
        }),
      );
      assert.deepStrictEqual(seen, { interrupted: true, next: { _tag: "Ok", value: "handle" }, opened: 0 });
    }));

  it.effect("the instance's own error carries the entry and a timeout cause that names the deadline", () =>
    Effect.gen(function* () {
      const seen = yield* isolatedMetrics(
        Effect.gen(function* () {
          const entry = yield* encodeAuditEntry(decisionRecord());
          const guarded = yield* makeGuardedStoreCall({ ...OPTIONS, storeError: AuditStagingError });
          const hung = yield* Effect.forkChild(guarded.run(entry, Effect.never));
          yield* Effect.yieldNow;
          yield* TestClock.adjust("3 seconds");
          const result = yield* Fiber.join(hung);
          return { entry, error: Cause.findErrorOption(failedCause(result)) };
        }),
      );
      const error = Option.getOrUndefined(seen.error);
      assert.instanceOf(error, AuditStagingError);
      assert.strictEqual(error?.entry, seen.entry);
      const cause = error?.cause;
      assert.strictEqual(Cause.isTimeoutError(cause) ? cause.message : undefined, "audit store call did not settle within 2s");
    }));
});
