/**
 * The two polling intervals are bounded and refused outside the range at every entry point (DVMOD-07).
 *
 * Each site is a row of one table, so the edges (adjacency, empty, ordering) are the same cases at
 * the model's configure, the gates feed, the diagnostics feed and the poll itself.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { makeCollectorDouble } from "../collectorDouble.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { decisionRecord, settleTurns, thrownBy } from "../helpers.ts";
import { diagnosticsFeedOf, dockModelOf, gatesFeedOf } from "../builtFeeds.ts";
import { runDiagnostics } from "../../src/model/Diagnostics.ts";
import type { DockModel } from "../../src/model/DockModel.ts";
import { checkedIntervalMillis, MAX_INTERVAL_MILLIS, MIN_INTERVAL_MILLIS } from "../../src/model/IntervalBound.ts";
import type { Source } from "../../src/model/Source.ts";

const record = decisionRecord({ evaluationId: "r1", at: 1 });

/** Every store a built model exposes, so a test reads them all before and after a refused configure. */
const snapshotsOf = (model: DockModel): ReadonlyArray<unknown> =>
  [
    model.timeline,
    model.dock,
    model.lens,
    model.explorer,
    model.roles,
    model.simulation,
    model.diagnostics,
    model.timelineStatus,
    model.drops,
    model.questions,
    model.services,
    model.hydration,
    model.bounds,
  ].map((store) => store.getSnapshot());

/** A source that counts how many times the model starts reading it. */
const countedSource = () => {
  const tally = { reads: 0 };
  const source: Source = {
    read: Effect.sync(() => {
      tally.reads += 1;
      return { backlog: [record], live: Stream.empty };
    }),
  };
  return { source, tally };
};

describe("the interval bound at the model's configure", () => {
  // The tracer: one refused interval through the real model, with a new source riding the same configure.
  it.effect("DVMOD-07 a model configured with questionsIntervalMillis 0 throws a named refusal and nothing moves", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({});
      const { source, tally } = countedSource();
      const before = snapshotsOf(model);

      const refused = thrownBy(() => model.configure({ questionsIntervalMillis: 0, source }));
      yield* settleTurns;

      assert.isTrue(refused.threw);
      assert.instanceOf(refused.thrown, Error);
      assert.strictEqual(
        refused.thrown instanceof Error ? refused.thrown.message.split(" — ")[0] : undefined,
        "DockModel.configure: questionsIntervalMillis must be an integer number of milliseconds in [1, 600000], got 0",
      );
      assert.strictEqual(tally.reads, 0);
      const after = snapshotsOf(model);
      assert.deepStrictEqual(
        after.map((snapshot, index) => snapshot === before[index]),
        before.map(() => true),
      );
    }));
});

/** One of the four entry points: the label its message begins with, the option it names, and what it does with a value. */
interface Site {
  readonly who: string;
  readonly option: string;
  /** Applies `value` as the interval, and answers the message of the refusal, or `undefined` when it was accepted. */
  readonly apply: (value: number | undefined) => Effect.Effect<string | undefined, never, Scope.Scope>;
}

const messageOf = (thrown: unknown): string => (thrown instanceof Error ? thrown.message : String(thrown));

/** A site whose refusal is a throw from a synchronous configure. */
const configuring = (
  who: string,
  option: string,
  configure: (value: number | undefined) => Effect.Effect<() => void, never, Scope.Scope>,
): Site => ({
  who,
  option,
  apply: (value) =>
    Effect.gen(function* () {
      const run = yield* configure(value);
      const outcome = thrownBy(run);
      return outcome.threw ? messageOf(outcome.thrown) : undefined;
    }),
});

const SITES: ReadonlyArray<Site> = [
  configuring("DockModel.configure", "questionsIntervalMillis", (value) =>
    Effect.map(dockModelOf({}), (model) => () => model.configure({ questionsIntervalMillis: value })),
  ),
  configuring("DockModel.configure", "diagnostics.intervalMillis", (value) =>
    Effect.map(dockModelOf({}), (model) => () => model.configure({ diagnostics: { intervalMillis: value } })),
  ),
  configuring("makeGatesFeed", "intervalMillis", (value) =>
    Effect.map(gatesFeedOf({}), (feed) => () => feed.configure({ intervalMillis: value })),
  ),
  configuring("makeDiagnosticsFeed", "intervalMillis", (value) =>
    Effect.map(diagnosticsFeedOf(undefined), (feed) => () => feed.configure({ intervalMillis: value })),
  ),
  {
    // The poll's refusal is a defect of the run, raised before the layer is built and before the first sample.
    who: "runDiagnostics",
    option: "intervalMillis",
    apply: (value) =>
      Effect.gen(function* () {
        const outcome: { message: string | undefined } = { message: undefined };
        const fiber = yield* Effect.forkChild(
          Effect.tap(Effect.exit(runDiagnostics({ accept: () => {} }, { intervalMillis: value })), (exit) =>
            Effect.sync(() => {
              if (Exit.isFailure(exit)) outcome.message = messageOf(Cause.squash(exit.cause));
            }),
          ),
        );
        yield* settleTurns;
        yield* Fiber.interrupt(fiber);
        return outcome.message;
      }),
  },
];

const ACCEPTED: ReadonlyArray<number | undefined> = [MIN_INTERVAL_MILLIS, 5, 20, 600_000, undefined];
const REFUSED: ReadonlyArray<number> = [0, 600_001, 1.5, NaN, Infinity, -Infinity, -5];

describe("DVMOD-07 the interval bound at every entry point", () => {
  it("the bounds are 1 and 600000, and an absent value takes the caller's default", () => {
    assert.strictEqual(MIN_INTERVAL_MILLIS, 1);
    assert.strictEqual(MAX_INTERVAL_MILLIS, 600_000);
    assert.strictEqual(checkedIntervalMillis("who", "option", undefined, 2_000), 2_000);
    assert.strictEqual(checkedIntervalMillis("who", "option", 750, 2_000), 750);
  });

  for (const site of SITES) {
    describe(`${site.who} ${site.option}`, () => {
      for (const value of ACCEPTED) {
        it.effect(`accepts ${String(value)}`, () =>
          Effect.gen(function* () {
            assert.isUndefined(yield* site.apply(value));
          }));
      }
      for (const value of REFUSED) {
        it.effect(`refuses ${String(value)} and names the option, the value and the range`, () =>
          Effect.gen(function* () {
            const message = yield* site.apply(value);
            assert.isDefined(message);
            assert.strictEqual(
              message?.split(" — ")[0],
              `${site.who}: ${site.option} must be an integer number of milliseconds in [1, 600000], got ${value}`,
            );
          }));
      }
    });
  }

  it.effect("an absent interval takes 2000 at the gates feed's cadence and at the poll", () =>
    Effect.gen(function* () {
      const reads = { thunk: 0, samples: 0 };
      yield* gatesFeedOf({
        questions: () => {
          reads.thunk += 1;
          return [];
        },
      });
      const fiber = yield* Effect.forkChild(runDiagnostics({ accept: () => (reads.samples += 1) }));
      yield* settleTurns;
      // The feed reads once itself on configure, and the poll samples once at its start.
      assert.deepStrictEqual(reads, { thunk: 1, samples: 1 });
      yield* TestClock.adjust("1999 millis");
      yield* settleTurns;
      assert.deepStrictEqual(reads, { thunk: 1, samples: 1 });
      yield* TestClock.adjust("1 millis");
      yield* settleTurns;
      assert.strictEqual(reads.samples, 2);
      // A tick that reads an unchanged answer is still a read of the thunk.
      assert.strictEqual(reads.thunk, 2);
      yield* Fiber.interrupt(fiber);
    }));

  it.effect("a gates feed given a bad interval, a registry and a thunk subscribes and reads nothing", () =>
    Effect.gen(function* () {
      const double = makeGateRegistryDouble();
      const reads = { thunk: 0 };
      const feed = yield* gatesFeedOf({});
      const before = feed.getSnapshot();

      const refused = thrownBy(() =>
        feed.configure({
          gates: double.registry,
          questions: () => {
            reads.thunk += 1;
            return [];
          },
          intervalMillis: 0,
        }),
      );
      yield* TestClock.adjust("5 seconds");
      yield* settleTurns;

      assert.isTrue(refused.threw);
      assert.strictEqual(double.subscriptions(), 0);
      assert.strictEqual(double.reads(), 0);
      assert.strictEqual(reads.thunk, 0);
      assert.strictEqual(feed.getSnapshot(), before);
    }));

  it.effect("a diagnostics feed given a bad interval and a collector starts no poll and stays off", () =>
    Effect.gen(function* () {
      const { state, collector } = makeCollectorDouble();
      const feed = yield* diagnosticsFeedOf(undefined);
      const before = feed.getSnapshot();

      const refused = thrownBy(() => feed.configure({ collector, intervalMillis: 0 }));
      yield* TestClock.adjust("5 seconds");
      yield* settleTurns;

      assert.isTrue(refused.threw);
      assert.strictEqual(state.calls, 0);
      assert.strictEqual(feed.getSnapshot(), before);
    }));

  it.effect("a refused diagnostics interval at the model starts no read and leaves every snapshot as it was", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({});
      const { source, tally } = countedSource();
      const { state, collector } = makeCollectorDouble();
      const before = snapshotsOf(model);

      const refused = thrownBy(() => model.configure({ source, diagnostics: { collector, intervalMillis: 600_001 } }));
      yield* TestClock.adjust("5 seconds");
      yield* settleTurns;

      assert.strictEqual(messageOf(refused.thrown).split(" — ")[0], "DockModel.configure: diagnostics.intervalMillis must be an integer number of milliseconds in [1, 600000], got 600001");
      assert.strictEqual(tally.reads, 0);
      assert.strictEqual(state.calls, 0);
      assert.deepStrictEqual(
        snapshotsOf(model).map((snapshot, index) => snapshot === before[index]),
        before.map(() => true),
      );
    }));

  it.effect("with two bad intervals in one model configure the message names questionsIntervalMillis, the first checked", () =>
    Effect.gen(function* () {
      const model = yield* dockModelOf({});

      const refused = thrownBy(() =>
        model.configure({ questionsIntervalMillis: -5, diagnostics: { intervalMillis: 0 } }),
      );

      assert.isTrue(refused.threw);
      assert.include(messageOf(refused.thrown), "questionsIntervalMillis");
      assert.notInclude(messageOf(refused.thrown), "diagnostics.intervalMillis");
    }));
});
