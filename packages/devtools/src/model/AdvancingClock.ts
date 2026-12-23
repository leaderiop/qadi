/**
 * The deterministic clock: Effect's `TestClock`, moved by the sleep that waits on it.
 *
 * A bare `TestClock` waits for someone to adjust it, and a sealed run has nobody, so a `Slow` or `Timeout` fault never
 * finished. Here the sleep advances its own clock, in the evaluating fiber, so it cannot race the evaluation (ADR-QD-248).
 */
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as TestClock from "effect/testing/TestClock";

/**
 * Marks the calls whose delays are the dock's own, absent by default.
 *
 * Only such a delay jumps. A host port's own timer races real I/O under `Live`, and jumping it would time out a healthy
 * port and show an outage that never happened.
 */
class VirtualTime extends Context.Service<VirtualTime, true>()("qadi/devtools/VirtualTime") {}

/** Runs `effect` with every sleep in it taking no real time. */
export const inVirtualTime = <A, E, R>(effect: Effect.Effect<A, E, R>): Effect.Effect<A, E, R> =>
  Effect.provideService(effect, VirtualTime, true);

/**
 * A `TestClock` whose sleeps finish.
 *
 * A marked sleep moves virtual time to its end and returns. Any other sleep waits its real time first and then moves
 * virtual time by the same amount. An infinite one is left to the `TestClock`.
 */
export const advancingClockLayer: Layer.Layer<never> = Layer.effect(
  Clock.Clock,
  TestClock.testClockWith((testClock) => {
    const moveTo = (end: number) =>
      Effect.suspend(() => (end > testClock.currentTimeMillisUnsafe() ? testClock.setTime(end) : Effect.void));
    const sleep = (duration: Duration.Duration): Effect.Effect<void> =>
      Effect.suspend(() => {
        if (!Duration.isFinite(duration)) return testClock.sleep(duration);
        const end = testClock.currentTimeMillisUnsafe() + Duration.toMillis(duration);
        return Effect.flatMap(Effect.serviceOption(VirtualTime), (virtual) =>
          Option.isSome(virtual)
            ? moveTo(end)
            : Effect.andThen(testClock.withLive(Effect.sleep(duration)), moveTo(end)),
        );
      });
    // The `TestClock`'s methods are own functions, so a spread copy keeps them working.
    return Effect.succeed({ ...testClock, sleep });
  }),
).pipe(Layer.provideMerge(TestClock.layer()));
