/**
 * A supplied list wins inside the gates feed, and the thunk it displaces is neither called
 * nor ticked.
 *
 * The dock used to read the thunk anyway and discard the answer when a reading supplied its
 * own list. The precedence is the feed's: it holds what has been asked, and from where.
 * `makeGatesFeed` hands a thunk's read out before the feed publishes, so a configure that
 * hands one publishes once and that publish already carries the read.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Clock from "effect/Clock";
import * as Effect from "effect/Effect";
import * as TestClock from "effect/testing/TestClock";
import { AskedRead } from "../../src/index.ts";
import type { GatesFeed } from "../../src/index.ts";
import type { AskedQuestionLike } from "../../src/model/Gates.ts";
import { makeGatesFeed } from "../../src/model/GatesFeed.ts";
import { gatesFeedOf } from "../builtFeeds.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { guard, readPolicy, settleTurns, tick } from "../helpers.ts";

const listen = (feed: GatesFeed) => {
  const seen = { calls: 0 };
  feed.subscribe(() => {
    seen.calls += 1;
  });
  return seen;
};

const questionsOf = (feed: GatesFeed): ReadonlyArray<AskedQuestionLike> | undefined => {
  const { asked } = feed.getSnapshot();
  return AskedRead.$is("Read")(asked) ? asked.questions : undefined;
};

/** A thunk that counts its calls. */
const counting = (answer: () => ReadonlyArray<AskedQuestionLike> = () => [{ policy: readPolicy }]) => {
  const seen = { calls: 0 };
  return {
    seen,
    thunk: (): ReadonlyArray<AskedQuestionLike> => {
      seen.calls += 1;
      return answer();
    },
  };
};

describe("a supplied list wins inside the gates feed", () => {
  it.effect("a supplied list is the feed's read, and the thunk is neither called nor ticked", () =>
    Effect.gen(function* () {
      const asked = counting();
      const list: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
      const feed = yield* gatesFeedOf({ questions: asked.thunk, supplied: list });

      assert.isTrue(AskedRead.$is("Read")(feed.getSnapshot().asked));
      assert.strictEqual(questionsOf(feed), list);
      assert.strictEqual(asked.seen.calls, 0);

      yield* settleTurns;
      yield* TestClock.adjust("4000 millis");
      yield* settleTurns;
      assert.strictEqual(asked.seen.calls, 0);
    }));

  it.effect("a configure that takes the list away reads the thunk in that configure and restarts its cadence", () =>
    Effect.gen(function* () {
      const asked = counting();
      const list: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
      const feed = yield* gatesFeedOf({ questions: asked.thunk, supplied: list });
      assert.strictEqual(asked.seen.calls, 0);

      feed.configure({ questions: asked.thunk });
      assert.strictEqual(asked.seen.calls, 1);

      yield* settleTurns;
      yield* TestClock.adjust("2000 millis");
      yield* settleTurns;
      assert.strictEqual(asked.seen.calls, 2);
    }));

  it.effect("a fresh list equal to the held one is read as the list handed", () =>
    Effect.gen(function* () {
      const first: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
      const second: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
      const asked = counting();
      const feed = yield* gatesFeedOf({ questions: asked.thunk, supplied: first });
      const heard = listen(feed);

      feed.configure({ questions: asked.thunk, supplied: second });

      assert.strictEqual(heard.calls, 1);
      assert.strictEqual(questionsOf(feed), second);
    }));

  it.effect("while a list is supplied, moving only the thunk or the interval calls nothing and publishes nothing", () =>
    Effect.gen(function* () {
      const one = counting();
      const two = counting();
      const list: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
      const feed = yield* gatesFeedOf({ questions: one.thunk, supplied: list });
      const heard = listen(feed);

      feed.configure({ questions: two.thunk, supplied: list });
      feed.configure({ questions: two.thunk, supplied: list, intervalMillis: 500 });

      assert.strictEqual(one.seen.calls, 0);
      assert.strictEqual(two.seen.calls, 0);
      assert.strictEqual(heard.calls, 0);
    }));

  it.effect("a supplied list wins over a thunk that throws, and no failure is stated", () =>
    Effect.gen(function* () {
      const list: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
      const feed = yield* gatesFeedOf({
        questions: (): ReadonlyArray<AskedQuestionLike> => {
          throw new Error("questions down");
        },
        supplied: list,
      });

      const { asked } = feed.getSnapshot();
      assert.isFalse(AskedRead.$is("Failed")(asked));
      assert.strictEqual(questionsOf(feed), list);
    }));

  it.effect("a configure that hands a thunk publishes once, and that publish already carries the thunk's read", () =>
    Effect.gen(function* () {
      const feed = yield* makeGatesFeed();
      const told: Array<string> = [];
      feed.subscribe(() => {
        told.push(feed.getSnapshot().asked._tag);
      });

      feed.configure({ questions: () => [{ policy: readPolicy }] });

      assert.deepStrictEqual(told, ["Read"]);
    }));

  it.effect("a tick that finds the thunk's list unchanged reads no registry and publishes nothing", () =>
    Effect.gen(function* () {
      const double = makeGateRegistryDouble([guard("a", readPolicy)]);
      const feed = yield* gatesFeedOf({ gates: double.registry, questions: () => [{ policy: readPolicy }] });
      yield* settleTurns;
      const heard = listen(feed);
      const reads = double.reads();

      yield* tick;

      assert.strictEqual(double.reads(), reads);
      assert.strictEqual(heard.calls, 0);
    }));

  it.effect("a supplied list leaves no pending sleep, built with it or configured to it, and the thunk beside it stays uncalled", () =>
    Effect.gen(function* () {
      const clock = yield* Clock.Clock;
      const pending = { n: 0 };
      // The test clock, counting the sleeps still waiting: a stopped cadence is a sleep that is gone.
      const counted: Clock.Clock = {
        ...clock,
        sleep: (duration) =>
          Effect.suspend(() => {
            pending.n += 1;
            return clock.sleep(duration).pipe(
              Effect.ensuring(
                Effect.sync(() => {
                  pending.n -= 1;
                }),
              ),
            );
          }),
      };
      yield* Effect.gen(function* () {
        const list: ReadonlyArray<AskedQuestionLike> = [{ policy: readPolicy }];
        const asked = counting();
        const supplied = yield* gatesFeedOf({ questions: asked.thunk, supplied: list });
        yield* settleTurns;
        assert.strictEqual(pending.n, 0);

        const polled = yield* gatesFeedOf({ questions: asked.thunk });
        yield* settleTurns;
        assert.strictEqual(pending.n, 1);
        polled.configure({ questions: asked.thunk, supplied: list });
        yield* settleTurns;
        assert.strictEqual(pending.n, 0);
        assert.strictEqual(supplied.getSnapshot().asked._tag, "Read");
      }).pipe(Effect.provideService(Clock.Clock, counted));
    }));
});
