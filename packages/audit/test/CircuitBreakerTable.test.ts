/**
 * Pins the breaker's transitions through its own surface, on the phase base.
 *
 * 45-02 moves every rule into one pure transition function, so this table,
 * written against the base's observable behaviour, is what each converted event
 * is checked against. It reads the status through `breaker.status`, whether a
 * permit is the probe through the `qadi.audit.probe` attribute of the permit's own
 * `withPermit` span, and the announcements through `trailBreakerTransitionsTotal`,
 * never through a metric id literal (`METRIC_ID_LITERAL_BUDGET`). The generation is
 * read as the total of those announcements, which equals it because the generation
 * is the number of status transitions announced (INV-QD-335), so a permit exposes
 * nothing to this table but `attempt`. Row ids follow the base's transition
 * table: O observe, S success, F failure, C claim, R release.
 *
 * `peek` admits a permit and settles nothing, so on a half-open breaker it
 * claims the probe and leaves the claim to the age-out; a row that peeks twice
 * sees the second permit refused.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Latch from "effect/Latch";
import * as Metric from "effect/Metric";
import * as TestClock from "effect/testing/TestClock";
import { isolatedMetrics } from "@qadi/testing";
import {
  commitBreakerTransitionsTotal,
  makeCircuitBreaker,
  stageBreakerTransitionsTotal,
  trailBreakerTransitionsTotal,
} from "../src/CircuitBreaker.ts";
import type { CircuitBreaker } from "../src/CircuitBreaker.ts";

const OPTIONS = {
  failureThreshold: 3,
  resetTimeoutMs: 10_000,
  probeBound: Duration.zero,
  transitions: trailBreakerTransitionsTotal,
};

const STATUSES: ReadonlyArray<string> = ["Closed", "Open", "HalfOpen"];

/** One admitted write that fails, as the sink's `attempt` reports it. */
const failOnce = (b: CircuitBreaker) =>
  b.withPermit((p) =>
    p._tag === "Admitted" ? p.attempt(Effect.fail("offline")).pipe(Effect.asVoid) : Effect.void,
  );

/** One admitted write that succeeds. */
const succeedOnce = (b: CircuitBreaker) =>
  b.withPermit((p) =>
    p._tag === "Admitted" ? p.attempt(Effect.void).pipe(Effect.asVoid) : Effect.void,
  );

const trip = (b: CircuitBreaker) =>
  Effect.gen(function* () {
    yield* failOnce(b);
    yield* failOnce(b);
    yield* failOnce(b);
  });

/** What the breaker admits this caller as, without settling anything; `undefined` when refused. */
const peek = (b: CircuitBreaker) =>
  b.withPermit((p) =>
    p._tag === "Admitted"
      ? Effect.gen(function* () {
          const span = yield* Effect.currentSpan;
          const { occurrences } = yield* Metric.value(OPTIONS.transitions);
          return {
            probe: span.attributes.get("qadi.audit.probe") === true,
            generation: [...occurrences.values()].reduce((total, n) => total + n, 0),
          };
        })
      : Effect.succeed(undefined),
  );

/**
 * The test clock with its reading replaced by a script: each read takes the next
 * millisecond reading, and a read past the script dies. `left` says how many remain.
 */
const scriptedClock = (clock: Clock.Clock, readings: ReadonlyArray<number>) => {
  const remaining = [...readings];
  const scripted: Clock.Clock = {
    ...clock,
    currentTimeMillis: Effect.suspend(() => {
      const next = remaining.shift();
      return next === undefined
        ? Effect.die("the scripted clock was read past its script")
        : Effect.succeed(next);
    }),
  };
  return { clock: scripted, left: () => remaining.length };
};

/**
 * Forks a caller that holds its permit without ever settling it; `latch` opens
 * once the permit is held. Interrupting the returned fiber is the only way out.
 */
const holdPermit = (b: CircuitBreaker, latch: Latch.Latch) =>
  Effect.forkChild(b.withPermit(() => latch.open.pipe(Effect.andThen(Effect.never))));

/** Admitted now, settles with `ok` only when `settle` opens. */
const settleLater = (b: CircuitBreaker, held: Latch.Latch, settle: Latch.Latch, ok: boolean) =>
  Effect.forkChild(
    b.withPermit((p) =>
      p._tag === "Admitted"
        ? held.open.pipe(
            Effect.andThen(settle.await),
            Effect.andThen(p.attempt(ok ? Effect.void : Effect.fail("offline"))),
            Effect.asVoid,
          )
        : Effect.void,
    ),
  );

/** How many times each status was announced, as `[Closed, Open, HalfOpen]`; an unannounced status is 0. */
const announced = Effect.map(Metric.value(trailBreakerTransitionsTotal), ({ occurrences }) => {
  assert.deepStrictEqual(
    [...occurrences.keys()].filter((key) => !STATUSES.includes(key)),
    [],
    "the metric holds no word but the three statuses",
  );
  return STATUSES.map((status) => occurrences.get(status) ?? 0);
});

describe("the breaker's transitions through its adapter (BRKR-04)", () => {
  it.effect("O1: a Closed breaker read twice stays Closed, announces nothing and keeps generation 0", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        assert.strictEqual(yield* breaker.status, "Closed");
        assert.strictEqual(yield* breaker.status, "Closed");
        assert.deepStrictEqual(yield* peek(breaker), { probe: false, generation: 0 });
        assert.deepStrictEqual(yield* announced, [0, 0, 0]);
      }),
    ));

  it.effect("O2: an Open breaker read at 9999 ms stays Open", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("9999 millis");
        assert.strictEqual(yield* breaker.status, "Open");
        assert.isUndefined(yield* peek(breaker), "an Open breaker refuses");
        assert.deepStrictEqual(yield* announced, [0, 1, 0]);
      }),
    ));

  it.effect("O3: an Open breaker read at exactly 10 000 ms enters HalfOpen once, and the probe's generation is 2", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
        assert.deepStrictEqual(yield* peek(breaker), { probe: true, generation: 2 });
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
      }),
    ));

  it.effect("O4: a claimed HalfOpen read at 9999 ms keeps its claim, and a second permit is refused", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const held = yield* Latch.make();
        yield* holdPermit(breaker, held);
        yield* held.await;
        yield* TestClock.adjust("9999 millis");
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        assert.isUndefined(yield* peek(breaker), "the claim is still held");
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
      }),
    ));

  it.effect("O5: a claimed HalfOpen aged exactly 10 s reopens, Open is counted twice, and the next probe's generation is 4", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const held = yield* Latch.make();
        yield* holdPermit(breaker, held);
        yield* held.await;
        yield* TestClock.adjust("10 seconds");
        assert.strictEqual(yield* breaker.status, "Open");
        assert.deepStrictEqual(yield* announced, [0, 2, 1]);
        yield* TestClock.adjust("10 seconds");
        assert.deepStrictEqual(yield* peek(breaker), { probe: true, generation: 4 });
        assert.deepStrictEqual(yield* announced, [0, 2, 2]);
      }),
    ));

  it.effect("S1: a stale success does not close a newer window", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        const aHeld = yield* Latch.make();
        const aSettle = yield* Latch.make();
        const a = yield* settleLater(breaker, aHeld, aSettle, true);
        yield* aHeld.await; // A is admitted while Closed, under generation 0
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const bHeld = yield* Latch.make();
        yield* holdPermit(breaker, bHeld); // B holds the probe of generation 2
        yield* bHeld.await;
        yield* aSettle.open;
        yield* Fiber.join(a);
        assert.strictEqual(yield* breaker.status, "HalfOpen", "A's late success is not B's window's evidence");
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
      }),
    ));

  it.effect("S2: a success while Closed resets the count with no transition, and the generation stays 0", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* failOnce(breaker);
        yield* failOnce(breaker);
        yield* succeedOnce(breaker);
        yield* failOnce(breaker);
        yield* failOnce(breaker);
        assert.strictEqual(yield* breaker.status, "Closed", "two more failures after the reset are short of three");
        assert.deepStrictEqual(yield* peek(breaker), { probe: false, generation: 0 });
        assert.deepStrictEqual(yield* announced, [0, 0, 0]);
      }),
    ));

  it.effect("S3: a probe's success closes the breaker once, and the next permit's generation is 3", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        yield* succeedOnce(breaker);
        assert.strictEqual(yield* breaker.status, "Closed");
        assert.deepStrictEqual(yield* announced, [1, 1, 1]);
        assert.deepStrictEqual(yield* peek(breaker), { probe: false, generation: 3 });
        assert.deepStrictEqual(yield* announced, [1, 1, 1]);
      }),
    ));

  it.effect("F1: a stale failure does not reopen a newer window, and Open is counted once", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        const aHeld = yield* Latch.make();
        const aSettle = yield* Latch.make();
        const a = yield* settleLater(breaker, aHeld, aSettle, false);
        yield* aHeld.await; // A is admitted while Closed, under generation 0
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const bHeld = yield* Latch.make();
        yield* holdPermit(breaker, bHeld); // B holds the probe of generation 2
        yield* bHeld.await;
        yield* aSettle.open;
        yield* Fiber.join(a);
        assert.strictEqual(yield* breaker.status, "HalfOpen", "A's late failure is not B's window's evidence");
        assert.isUndefined(yield* peek(breaker), "B still holds the claim");
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
      }),
    ));

  it.effect("F2: a failure below the threshold stays Closed with no transition", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* failOnce(breaker);
        yield* failOnce(breaker);
        assert.strictEqual(yield* breaker.status, "Closed");
        assert.deepStrictEqual(yield* peek(breaker), { probe: false, generation: 0 });
        assert.deepStrictEqual(yield* announced, [0, 0, 0]);
      }),
    ));

  it.effect("F3: the threshold-th failure opens once, and the probe's generation is 2", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        assert.strictEqual(yield* breaker.status, "Open");
        assert.deepStrictEqual(yield* announced, [0, 1, 0]);
        yield* TestClock.adjust("10 seconds");
        assert.deepStrictEqual(yield* peek(breaker), { probe: true, generation: 2 });
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
      }),
    ));

  it.effect("F4: a probe's failure reopens, and the window restarts from the failure", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        yield* failOnce(breaker);
        assert.strictEqual(yield* breaker.status, "Open");
        assert.deepStrictEqual(yield* announced, [0, 2, 1]);
        yield* TestClock.adjust("9999 millis");
        assert.strictEqual(yield* breaker.status, "Open", "the window is measured from the failure");
        yield* TestClock.adjust("1 milli");
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        assert.deepStrictEqual(yield* peek(breaker), { probe: true, generation: 4 });
        assert.deepStrictEqual(yield* announced, [0, 2, 2]);
      }),
    ));

  it.effect("C1: the first half-open permit is the probe, with generation 2", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        assert.deepStrictEqual(yield* peek(breaker), { probe: true, generation: 2 });
        assert.strictEqual(yield* breaker.status, "HalfOpen", "the claim is not a transition");
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
      }),
    ));

  it.effect("C2: a second permit while the probe is held is refused", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const held = yield* Latch.make();
        yield* holdPermit(breaker, held);
        yield* held.await;
        assert.isUndefined(yield* peek(breaker), "the window's one probe is held");
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
      }),
    ));

  it.effect("C3: a claim made 1 ms before the unclaimed limit, after an observe at the window's start, wins the probe", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        // `admit` observes and claims in two steps, and the clock can move between them.
        const script = scriptedClock(yield* Clock.Clock, [10_000, 19_999]);
        assert.deepStrictEqual(
          yield* peek(breaker).pipe(Effect.provideService(Clock.Clock, script.clock)),
          { probe: true, generation: 2 },
        );
        assert.deepStrictEqual(yield* announced, [0, 1, 1]);
        assert.strictEqual(script.left(), 0);
      }),
    ));

  it.effect("C4: a claim made at the unclaimed limit, after an observe at the window's start, is lost, and the caller is refused", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        // `admit` observes and claims in two steps, and the clock can move between them.
        const script = scriptedClock(yield* Clock.Clock, [10_000, 20_000, 20_000]);
        assert.isUndefined(yield* peek(breaker).pipe(Effect.provideService(Clock.Clock, script.clock)));
        assert.strictEqual(yield* breaker.status, "Open");
        assert.deepStrictEqual(yield* announced, [0, 2, 1]);
        assert.strictEqual(script.left(), 0);
      }),
    ));

  it.effect("R1: an interrupted probe reopens, measured from the release", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const held = yield* Latch.make();
        const prober = yield* holdPermit(breaker, held);
        yield* held.await;
        yield* TestClock.adjust("3 seconds");
        yield* Fiber.interrupt(prober);
        assert.strictEqual(yield* breaker.status, "Open", "the claim is released at once");
        assert.deepStrictEqual(yield* announced, [0, 2, 1]);
        yield* TestClock.adjust("9999 millis");
        assert.strictEqual(yield* breaker.status, "Open", "the window is measured from the release");
        yield* TestClock.adjust("1 milli");
        assert.deepStrictEqual(yield* peek(breaker), { probe: true, generation: 4 });
        assert.deepStrictEqual(yield* announced, [0, 2, 2]);
      }),
    ));

  it.effect("R2: an older window's release does not steal a newer claim", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker(OPTIONS);
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const aHeld = yield* Latch.make();
        const a = yield* holdPermit(breaker, aHeld); // probe A, generation 2, never settled
        yield* aHeld.await;
        yield* TestClock.adjust("10 seconds"); // A's window ages out: Open, generation 3
        assert.strictEqual(yield* breaker.status, "Open");
        yield* TestClock.adjust("10 seconds");
        const bHeld = yield* Latch.make();
        yield* holdPermit(breaker, bHeld); // probe B claims generation 4
        yield* bHeld.await;
        yield* Fiber.interrupt(a); // A's release finds B's claim, not its own
        assert.strictEqual(yield* breaker.status, "HalfOpen", "B's window is untouched");
        assert.isUndefined(yield* peek(breaker), "B still holds the claim");
        assert.deepStrictEqual(yield* announced, [0, 2, 2]);
      }),
    ));
});

describe("a claimed window is kept for its probe's bound, through the adapter (ADR-QD-158)", () => {
  /** A probe holds the claim from the moment its window began, then the clock moves `kept` and one millisecond more. */
  const probeAgesOut = (probeBound: Duration.Duration, kept: Duration.Duration) =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker({ ...OPTIONS, probeBound });
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        const held = yield* Latch.make();
        const a = yield* holdPermit(breaker, held); // probe A claims generation 2 and never settles
        yield* held.await;
        yield* TestClock.adjust(kept);
        assert.strictEqual(yield* breaker.status, "HalfOpen", "the claimed window is kept one millisecond short of its limit");
        assert.isUndefined(yield* peek(breaker), "A still holds the claim");
        yield* TestClock.adjust("1 milli");
        assert.strictEqual(yield* breaker.status, "Open", "the claimed window reopens at its limit");
        yield* TestClock.adjust("10 seconds");
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        assert.deepStrictEqual(yield* peek(breaker), { probe: true, generation: 4 });
        yield* Fiber.interrupt(a); // A's release is stale: it finds the next window's claim
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        assert.deepStrictEqual(yield* announced, [0, 2, 2]);
      }),
    );

  it.effect("a probe holding a 4 s bound keeps its window to 13 999 ms after the claim, then the window reopens and a fresh probe claims the next", () =>
    probeAgesOut(Duration.seconds(4), Duration.millis(13_999)));

  it.effect("a probe with no bound of its own keeps its window one more cooldown, to 19 999 ms after the claim", () =>
    probeAgesOut(Duration.infinity, Duration.millis(19_999)));

  it.effect("an unclaimed window reopens at the reset timeout whatever the bound", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker({ ...OPTIONS, probeBound: Duration.seconds(4) });
        yield* trip(breaker);
        yield* TestClock.adjust("10 seconds");
        assert.strictEqual(yield* breaker.status, "HalfOpen", "no permit has been taken");
        yield* TestClock.adjust("9999 millis");
        assert.strictEqual(yield* breaker.status, "HalfOpen");
        yield* TestClock.adjust("1 milli");
        assert.strictEqual(yield* breaker.status, "Open");
        assert.deepStrictEqual(yield* announced, [0, 2, 1]);
      }),
    ));

  it.effect("a breaker announces its transitions to the metric it is given, and to no other", () =>
    isolatedMetrics(
      Effect.gen(function* () {
        const breaker = yield* makeCircuitBreaker({ ...OPTIONS, transitions: stageBreakerTransitionsTotal });
        yield* trip(breaker);
        assert.strictEqual(yield* breaker.status, "Open");
        const stage = yield* Metric.value(stageBreakerTransitionsTotal);
        assert.strictEqual(stage.occurrences.get("Open"), 1);
        assert.deepStrictEqual(yield* announced, [0, 0, 0], "the trail's metric heard nothing");
        const commit = yield* Metric.value(commitBreakerTransitionsTotal);
        assert.strictEqual(commit.occurrences.get("Open") ?? 0, 0, "the commit's metric heard nothing");
      }),
    ));
});
