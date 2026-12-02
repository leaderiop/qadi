/**
 * Pins what one guarded store call answers: `Ok` for a call that succeeded, `Failed` for a call that
 * failed, defected, interrupted itself or passed its deadline, and `Shed` once the breaker refuses.
 *
 * It drives `makeGuardedStoreCall` with plain `Effect` store calls, so no port double is built: a
 * failing call is a test-local error the instance is told to raise, and the deadline is the test
 * clock's. Every row runs under `isolatedMetrics` and builds its own instance.
 *
 * It also holds the deadline matrix: when a call that never settles opens the breaker, how a
 * caller's interruption and a call that interrupts itself differ, what a probe's window is kept
 * for (one deadline, never two, and one more reset when there is no deadline), when a half-open
 * window nobody claimed reopens, and the order in which the options are refused.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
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
import { AuditWriteError } from "../src/AuditTrailPort.ts";
import {
  commitBreakerTransitionsTotal,
  stageBreakerTransitionsTotal,
  trailBreakerTransitionsTotal,
} from "../src/CircuitBreaker.ts";
import { makeGuardedStoreCall } from "../src/GuardedStoreCall.ts";
import type { GuardedStoreCall, GuardedStoreCallOptions, StoreCallResult } from "../src/GuardedStoreCall.ts";
import { InvalidAuditSinkOption } from "../src/InvalidAuditSinkOption.ts";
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

/** Builds one instance from `options` and an entry, and runs `body` under isolated metrics. */
const sceneWith = <E, A>(
  options: GuardedStoreCallOptions<E>,
  body: (guarded: GuardedStoreCall<E>, entry: AuditEntry) => Effect.Effect<A>,
) =>
  isolatedMetrics(
    Effect.gen(function* () {
      const entry = yield* encodeAuditEntry(decisionRecord());
      const guarded = yield* makeGuardedStoreCall(options);
      return yield* body(guarded, entry);
    }),
  );

/** Builds one instance over `StoreDown` and an entry, and runs `body` under isolated metrics. */
const scene = <A>(
  body: (guarded: GuardedStoreCall<StoreDown>, entry: AuditEntry) => Effect.Effect<A>,
) => sceneWith({ ...OPTIONS, storeError: StoreDown }, body);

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

/** Past a 5 s deadline, well inside a 30 s reset timeout. */
const PAST_DEADLINE = "6 seconds";

/** Long enough that only a hang reaches it: the bound a test observes a run through. */
const OBSERVE = "1 hour";

/** A sink's own defaults for the reset and the deadline; a row sets its own threshold. */
const SINK_TIMING = {
  resetTimeoutMs: 30_000,
  storeCallTimeout: "5 seconds",
  transitions: trailBreakerTransitionsTotal,
  storeError: StoreDown,
} as const;

/**
 * A store call that answers `reply(n)` on its n-th run (0-based), and how many runs have started.
 * A run the breaker sheds never starts the call, so it is not counted.
 */
const scripted = <E>(reply: (call: number) => Effect.Effect<void, E>) => {
  let started = 0;
  return { call: Effect.suspend(() => reply(started++)), started: () => started };
};

/** Runs `call` through `guarded` and notes the tag it answered, in the order the runs finish. */
const noting =
  <E>(guarded: GuardedStoreCall<E>, entry: AuditEntry, answered: Array<string>) =>
  (call: Effect.Effect<void, E>) =>
    Effect.tap(guarded.run(entry, call), (result) =>
      Effect.sync(() => {
        answered.push(result._tag);
      }),
    );

describe("a guarded store call's deadline and the bound of its probe", () => {
  it.effect("the first call to hang past its deadline opens the breaker, and later runs are Shed without reaching the store", () =>
    Effect.gen(function* () {
      const seen = yield* sceneWith({ ...SINK_TIMING, failureThreshold: 1 }, (guarded, entry) =>
        Effect.gen(function* () {
          const store = scripted(() => Effect.never);
          const answered: Array<string> = [];
          const run = noting(guarded, entry, answered);
          for (let n = 0; n < 3; n++) {
            const fiber = yield* Effect.forkChild(run(store.call));
            yield* Effect.yieldNow;
            yield* TestClock.adjust(PAST_DEADLINE);
            yield* Fiber.join(fiber);
          }
          return { answered, reached: store.started() };
        }),
      );
      assert.deepStrictEqual(seen, { answered: ["Failed", "Shed", "Shed"], reached: 1 });
    }));

  it.effect("a probe that hangs past its deadline is Failed and reopens the breaker, so a later run is Shed", () =>
    Effect.gen(function* () {
      const seen = yield* sceneWith({ ...SINK_TIMING, failureThreshold: 1 }, (guarded, entry) =>
        Effect.gen(function* () {
          const store = scripted((call) =>
            call < 1 ? Effect.fail(new StoreDown({ entry, cause: "offline" })) : Effect.never,
          );
          const answered: Array<string> = [];
          const run = noting(guarded, entry, answered);
          yield* run(store.call);
          yield* TestClock.adjust("30 seconds"); // past the reset timeout: the next run is the probe
          const probe = yield* Effect.forkChild(run(store.call));
          yield* Effect.yieldNow;
          yield* TestClock.adjust(PAST_DEADLINE);
          yield* Fiber.join(probe);
          const afterProbe = [...answered];
          const later = yield* Effect.forkChild(run(store.call));
          yield* Effect.yieldNow;
          yield* TestClock.adjust(PAST_DEADLINE);
          yield* Fiber.join(later);
          return { afterProbe, answered, reached: store.started() };
        }),
      );
      assert.deepStrictEqual(seen, {
        afterProbe: ["Failed", "Failed"],
        answered: ["Failed", "Failed", "Shed"],
        reached: 2,
      });
    }));

  it.effect("a call that hangs past its deadline fails with the instance's error, for its entry, caused by a timeout at that deadline", () =>
    Effect.gen(function* () {
      const seen = yield* sceneWith(
        {
          failureThreshold: 5,
          resetTimeoutMs: 30_000,
          storeCallTimeout: "2 seconds",
          transitions: commitBreakerTransitionsTotal,
          storeError: AuditStagingError,
        },
        (guarded, entry) =>
          Effect.gen(function* () {
            const hung = yield* Effect.forkChild(guarded.run(entry, Effect.never));
            yield* Effect.yieldNow;
            yield* TestClock.adjust("2 seconds");
            const result = yield* Fiber.join(hung);
            return { entry, error: Cause.findErrorOption(failedCause(result)) };
          }),
      );
      const error = Option.getOrUndefined(seen.error);
      assert.instanceOf(error, AuditStagingError);
      assert.strictEqual(error?.entry, seen.entry);
      const cause = error?.cause;
      assert.isTrue(Cause.isTimeoutError(cause), "the deadline is the cause");
      assert.strictEqual(Cause.isTimeoutError(cause) ? cause.message : undefined, "audit store call did not settle within 2s");
    }));

  it.effect("a caller interrupting a run inside the deadline is not a store failure, and the next run is Ok", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const seen = yield* sceneWith({ ...SINK_TIMING, failureThreshold: 1 }, (guarded, entry) =>
        Effect.gen(function* () {
          const store = scripted((call) => (call === 0 ? Effect.andThen(arrived.open, Effect.never) : Effect.void));
          const answered: Array<string> = [];
          const run = noting(guarded, entry, answered);
          const caller = yield* Effect.forkChild(run(store.call));
          yield* arrived.await;
          yield* TestClock.adjust("4 seconds"); // inside the 5 s deadline
          yield* Fiber.interrupt(caller);
          const exit = yield* Fiber.await(caller);
          yield* run(store.call);
          return {
            interrupted: Exit.isFailure(exit) && Cause.hasInterruptsOnly(exit.cause),
            answered,
            reached: store.started(),
            opened: yield* opened,
          };
        }),
      );
      assert.deepStrictEqual(seen, { interrupted: true, answered: ["Ok"], reached: 2, opened: 0 });
    }));

  it.effect("a caller interrupting a half-open probe releases the claim, so a later run is the probe", () =>
    Effect.gen(function* () {
      const arrived = yield* Latch.make();
      const seen = yield* sceneWith({ ...SINK_TIMING, failureThreshold: 1 }, (guarded, entry) =>
        Effect.gen(function* () {
          const store = scripted((call) =>
            call === 0
              ? Effect.fail(new StoreDown({ entry, cause: "offline" }))
              : call === 1
                ? Effect.andThen(arrived.open, Effect.never)
                : Effect.void,
          );
          const answered: Array<string> = [];
          const run = noting(guarded, entry, answered);
          yield* run(store.call);
          yield* TestClock.adjust("30 seconds");
          const probe = yield* Effect.forkChild(run(store.call));
          yield* arrived.await;
          yield* Fiber.interrupt(probe);
          yield* run(store.call); // the release reopened the breaker
          yield* TestClock.adjust("30 seconds");
          yield* run(store.call); // the second probe
          return { answered, reached: store.started() };
        }),
      );
      assert.deepStrictEqual(seen, { answered: ["Failed", "Shed", "Ok"], reached: 3 });
    }));

  it.effect("a call that interrupts itself is a failed attempt: Failed, then Shed", () =>
    Effect.gen(function* () {
      const seen = yield* sceneWith({ ...SINK_TIMING, failureThreshold: 1 }, (guarded, entry) =>
        Effect.gen(function* () {
          const store = scripted(() => Effect.interrupt);
          const answered: Array<string> = [];
          const run = noting(guarded, entry, answered);
          yield* run(store.call);
          yield* run(store.call);
          return { answered, reached: store.started() };
        }),
      );
      assert.deepStrictEqual(seen, { answered: ["Failed", "Shed"], reached: 1 });
    }));

  it.effect("Duration.infinity opts out of the deadline: a hung call is still pending after an hour", () =>
    Effect.gen(function* () {
      const seen = yield* sceneWith(
        { ...SINK_TIMING, failureThreshold: 1, storeCallTimeout: Duration.infinity },
        (guarded, entry) =>
          Effect.gen(function* () {
            const store = scripted(() => Effect.never);
            const answered: Array<string> = [];
            const run = noting(guarded, entry, answered);
            const fiber = yield* Effect.forkChild(Effect.timeoutOption(run(store.call), OBSERVE));
            yield* Effect.yieldNow;
            yield* TestClock.adjust(OBSERVE);
            const settled = yield* Fiber.join(fiber);
            return { endedByTheTestsBound: Option.isNone(settled), answered, reached: store.started() };
          }),
      );
      assert.deepStrictEqual(seen, { endedByTheTestsBound: true, answered: [], reached: 1 });
    }));

  it.effect("a probe still running when the reset timeout passes settles, and its success closes the breaker", () =>
    Effect.gen(function* () {
      // The probe is held from 5 s until the test lets it answer at 10 s: after the reset timeout passed and
      // before its own 11 s deadline, so it outlives the reset and its success closes the breaker.
      const started = yield* Latch.make();
      const release = yield* Latch.make();
      const seen = yield* sceneWith(
        { ...SINK_TIMING, failureThreshold: 1, resetTimeoutMs: 5000, storeCallTimeout: "6 seconds" },
        (guarded, entry) =>
          Effect.gen(function* () {
            let written = 0;
            const store = scripted((call) =>
              call === 0
                ? Effect.fail(new StoreDown({ entry, cause: "offline" }))
                : Effect.andThen(
                    Effect.andThen(started.open, release.await),
                    Effect.sync(() => {
                      written += 1;
                    }),
                  ),
            );
            const answered: Array<string> = [];
            const run = noting(guarded, entry, answered);
            yield* run(store.call);
            yield* TestClock.adjust("5 seconds");
            const probe = yield* Effect.forkChild(run(store.call));
            yield* started.await;
            yield* TestClock.adjust("5 seconds");
            yield* run(store.call);
            yield* release.open;
            yield* Fiber.join(probe);
            yield* run(store.call);
            return { answered, written };
          }),
      );
      assert.deepStrictEqual(seen, { answered: ["Failed", "Shed", "Ok", "Ok"], written: 2 });
    }));

  /**
   * The instance's first run fails and opens its breaker at 0 s, its second is the 1 s probe, held and
   * uninterruptible from its 7 s deadline until the test releases it at 8.5 s; the three steps are the
   * clock's moves between the runs. A window kept two deadlines would still be the probe's at 8 s, so its late
   * failure would reopen the breaker at 8.5 s and 9 s would be shed; kept one, the breaker reopened at 8 s and
   * 9 s is the next probe, which is Ok. These instances raise the port's own error, which a test never builds,
   * so the run that opens the breaker is a defect.
   */
  const heldProbe = <E>(
    options: GuardedStoreCallOptions<E>,
    steps: readonly [Duration.Input, Duration.Input, Duration.Input],
  ) =>
    Effect.gen(function* () {
      const probeStarted = yield* Latch.make();
      const release = yield* Latch.make();
      return yield* sceneWith(options, (guarded, entry) =>
        Effect.gen(function* () {
          const store = scripted((call) =>
            call === 0
              ? Effect.die("offline")
              : call === 1
                ? Effect.uninterruptible(Effect.andThen(probeStarted.open, release.await))
                : Effect.void,
          );
          const answered: Array<string> = [];
          const run = noting(guarded, entry, answered);
          yield* run(store.call);
          yield* TestClock.adjust("1 second");
          const probe = yield* Effect.forkChild(run(store.call));
          yield* probeStarted.await;
          yield* TestClock.adjust(steps[0]);
          yield* run(store.call);
          yield* TestClock.adjust(steps[1]);
          yield* release.open;
          yield* Fiber.join(probe);
          yield* TestClock.adjust(steps[2]);
          yield* run(store.call);
          yield* TestClock.adjust("1 milli");
          yield* run(store.call);
          return answered;
        }).pipe(Effect.ensuring(release.open)),
      );
    });

  const HELD = { failureThreshold: 1, resetTimeoutMs: 1000, storeCallTimeout: "6 seconds" } as const;
  const WRITE = { ...HELD, transitions: trailBreakerTransitionsTotal, storeError: AuditWriteError } as const;
  const STAGE = { ...HELD, transitions: stageBreakerTransitionsTotal, storeError: AuditStagingError } as const;
  const COMMIT = { ...HELD, transitions: commitBreakerTransitionsTotal, storeError: AuditStagingError } as const;

  /** A window kept to 8 s: the probe's late failure at 8.5 s is for a window already reopened, and moves nothing. */
  const KEPT_ONE_DEADLINE = ["7 seconds", "500 millis", "499 millis"] as const;

  /** A window not aged out at 7.999 s: the probe's failure at 8.5 s reopens the breaker, so 9.499 s is still inside it. */
  const NOT_AGED_OUT = ["6999 millis", "501 millis", "999 millis"] as const;

  const FAILED_SHED_TWICE_THEN_OK = ["Failed", "Shed", "Failed", "Shed", "Ok"];

  it.effect("a claimed window is kept for one deadline, for a write", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* heldProbe(WRITE, KEPT_ONE_DEADLINE), FAILED_SHED_TWICE_THEN_OK);
    }));

  it.effect("a claimed window is kept for one deadline, for a stage", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* heldProbe(STAGE, KEPT_ONE_DEADLINE), FAILED_SHED_TWICE_THEN_OK);
    }));

  it.effect("a claimed window is kept for one deadline, for a commit", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* heldProbe(COMMIT, KEPT_ONE_DEADLINE), FAILED_SHED_TWICE_THEN_OK);
    }));

  it.effect("a claimed window is not aged out before one deadline", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* heldProbe(WRITE, NOT_AGED_OUT), FAILED_SHED_TWICE_THEN_OK);
    }));

  it.effect("with no deadline, a hung probe's window is kept one more cooldown, and the next probe runs", () =>
    Effect.gen(function* () {
      const probeStarted = yield* Latch.make();
      const seen = yield* sceneWith(
        { ...SINK_TIMING, failureThreshold: 1, resetTimeoutMs: 5000, storeCallTimeout: Duration.infinity },
        (guarded, entry) =>
          Effect.gen(function* () {
            const store = scripted((call) =>
              call === 0
                ? Effect.fail(new StoreDown({ entry, cause: "offline" }))
                : call === 1
                  ? Effect.andThen(probeStarted.open, Effect.never)
                  : Effect.void,
            );
            const answered: Array<string> = [];
            const run = noting(guarded, entry, answered);
            yield* run(store.call);
            yield* TestClock.adjust("5 seconds");
            const probe = yield* Effect.forkChild(run(store.call));
            yield* probeStarted.await;
            yield* TestClock.adjust("9999 millis"); // 14.999 s
            yield* run(store.call);
            yield* TestClock.adjust("1 milli"); // 15 s: the claimed window has aged out
            yield* run(store.call);
            yield* TestClock.adjust("4999 millis"); // 19.999 s
            yield* run(store.call);
            yield* TestClock.adjust("1 milli"); // 20 s
            yield* run(store.call);
            yield* Fiber.interrupt(probe);
            yield* run(store.call);
            return { answered, reached: store.started() };
          }),
      );
      assert.deepStrictEqual(seen, { answered: ["Failed", "Shed", "Shed", "Shed", "Ok", "Ok"], reached: 4 });
    }));
});

describe("a half-open window nobody claimed", () => {
  const UNCLAIMED = {
    failureThreshold: 1,
    resetTimeoutMs: 10_000,
    storeCallTimeout: "1 minute",
    transitions: trailBreakerTransitionsTotal,
    storeError: StoreDown,
  } as const;

  /**
   * The first run fails and opens the breaker at 0 s; a later run observes the window at its start, 10 s,
   * and claims at `claimAt`. A run observes and claims in two steps, and the clock can move between them,
   * so the clock these rows give that run reads 10 s once, then `claimAt`.
   */
  const claimedAt = (claimAt: number) =>
    sceneWith(UNCLAIMED, (guarded, entry) =>
      Effect.gen(function* () {
        yield* guarded.run(entry, Effect.fail(new StoreDown({ entry, cause: "offline" })));
        yield* TestClock.adjust("10 seconds");
        const clock = yield* Clock.Clock;
        const readings = [10_000, ...Array.from({ length: 8 }, () => claimAt)];
        const reading: Clock.Clock = {
          ...clock,
          currentTimeMillis: Effect.suspend(() => Effect.succeed(readings.shift() ?? claimAt)),
        };
        const result = yield* guarded.run(entry, Effect.succeed("handle")).pipe(Effect.provideService(Clock.Clock, reading));
        return { result, opened: yield* opened };
      }),
    );

  it.effect("is still claimable one millisecond before it ages out, whatever the deadline, and the probe is Ok", () =>
    Effect.gen(function* () {
      const seen = yield* claimedAt(19_999);
      assert.deepStrictEqual(seen, { result: { _tag: "Ok", value: "handle" }, opened: 1 });
    }));

  it.effect("ages out at the reset timeout whatever the deadline, so a claim then is Shed and Open is announced twice", () =>
    Effect.gen(function* () {
      const seen = yield* claimedAt(20_000);
      assert.deepStrictEqual(seen, { result: { _tag: "Shed" }, opened: 2 });
    }));
});

describe("a guarded store call refuses an option that cannot work", () => {
  const VALID = {
    failureThreshold: 3,
    resetTimeoutMs: 10_000,
    storeCallTimeout: "5 seconds",
    transitions: trailBreakerTransitionsTotal,
    storeError: StoreDown,
  } as const;

  /** The refusal's shape: a typed `InvalidAuditSinkOption` naming the option and the raw value received. */
  const assertRefusal = (cause: Cause.Cause<unknown>, option: string, received: unknown) => {
    const found = Cause.findErrorOption(cause);
    assert.isTrue(Option.isSome(found), "the cause holds a typed failure");
    if (Option.isSome(found)) {
      assert.instanceOf(found.value, InvalidAuditSinkOption);
      if (found.value instanceof InvalidAuditSinkOption) {
        assert.strictEqual(found.value.option, option);
        assert.isTrue(Object.is(found.value.received, received), `received is ${String(received)}`);
      }
    }
  };

  /** Builds with `options`, expects the refusal, and reads that the refused build announced nothing. */
  const refused = (options: GuardedStoreCallOptions<StoreDown>, option: string, received: unknown) =>
    isolatedMetrics(
      Effect.gen(function* () {
        const exit = yield* Effect.exit(makeGuardedStoreCall(options));
        assert.isTrue(Exit.isFailure(exit), "construction is refused");
        if (Exit.isFailure(exit)) assertRefusal(exit.cause, option, received);
        const transitions = yield* Metric.value(trailBreakerTransitionsTotal);
        assert.deepStrictEqual([...transitions.occurrences.values()].filter((n) => n > 0), [], "a refused build announced no transition");
      }),
    );

  /** Builds with `options` and answers `Ok` to a succeeding call. */
  const accepted = (options: GuardedStoreCallOptions<StoreDown>) =>
    Effect.gen(function* () {
      const result = yield* sceneWith(options, (guarded, entry) => guarded.run(entry, Effect.succeed("handle")));
      assert.deepStrictEqual(result, { _tag: "Ok", value: "handle" });
    });

  it.effect("storeCallTimeout is refused first, though failureThreshold and resetTimeoutMs are invalid too", () =>
    refused(
      { ...VALID, storeCallTimeout: Duration.zero, failureThreshold: 0, resetTimeoutMs: 0 },
      "storeCallTimeout",
      Duration.zero,
    ));

  it.effect("failureThreshold is refused next, though resetTimeoutMs is invalid too", () =>
    refused({ ...VALID, failureThreshold: 0, resetTimeoutMs: 0 }, "failureThreshold", 0));

  it.effect("resetTimeoutMs is refused last", () => refused({ ...VALID, resetTimeoutMs: 0 }, "resetTimeoutMs", 0));

  it.effect("the sink's defaults build an instance that answers Ok", () =>
    accepted({
      ...VALID,
      failureThreshold: 5,
      resetTimeoutMs: Duration.millis(30_000),
      storeCallTimeout: Duration.seconds(5),
    }));

  it.effect("Duration.infinity builds an instance that answers Ok", () =>
    accepted({ ...VALID, storeCallTimeout: Duration.infinity }));
});
