/**
 * What each feed holds after a configure nested in one of its own steps, and that a configure
 * after the owning scope closed reads and publishes nothing.
 *
 * Each row drives a feed the way a host does, through its public builder and its `configure`, and
 * reads only what a host can read: the collector, thunk, registry and source call counts, the
 * snapshot and what a subscriber heard. None of them names the shared configure helper, so the
 * rows hold unedited across any change to how that helper is written. The feeds' own test files
 * state their own rules and are left as they are.
 *
 * A nested configure is a listener that configures once while the outer configure is still
 * publishing. The outer call's steps then run after the inner call held its inputs, and the
 * inputs the feed holds, and so what a restart or the next equal configure does, are the inner
 * call's. A closed row configures after the scope ended with input that would reach host code
 * if the closed guard were missing.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import type { StoredRecord } from "@qadi/core";
import { DiagnosticsStatus, makeDiagnosticsFeed, makeGatesFeed } from "../../src/index.ts";
import type { AskedQuestionLike } from "../../src/model/Gates.ts";
import type { Source } from "../../src/model/Source.ts";
import { diagnosticsFeedOf, gatesFeedOf, timelineFeedOf } from "../builtFeeds.ts";
import { makeCollectorDouble } from "../collectorDouble.ts";
import { makeGateRegistryDouble } from "../gateRegistryDouble.ts";
import { decisionRecord, guard, heardOn, readPolicy, settleTurns, thrownBy, tick } from "../helpers.ts";

const flush = Effect.andThen(Effect.yieldNow, TestClock.adjust("10 millis"));

const step = (duration: "4 seconds") =>
  Effect.gen(function* () {
    yield* settleTurns;
    yield* TestClock.adjust(duration);
    yield* settleTurns;
  });

const record = (evaluationId: string, at: number): StoredRecord => decisionRecord({ evaluationId, at });

/** A source that counts its reads, handing over `backlog` and `live` each time. */
const counting = (backlog: ReadonlyArray<StoredRecord>, live: Stream.Stream<StoredRecord>) => {
  const tally = { reads: 0 };
  const source: Source = {
    read: Effect.sync(() => {
      tally.reads += 1;
      return { backlog, live };
    }),
  };
  return { source, tally };
};

/** A questions thunk that counts its calls. */
const asking = () => {
  const seen = { calls: 0 };
  const thunk = (): ReadonlyArray<AskedQuestionLike> => {
    seen.calls += 1;
    return [{ policy: readPolicy }];
  };
  return { seen, thunk };
};

describe("what a feed holds after a nested or a closed configure", () => {
  it.effect("CH1 a configure nested in the diagnostics feed's Starting notification leaves the feed holding the inner options", () =>
    Effect.gen(function* () {
      const outer = makeCollectorDouble();
      const inner = makeCollectorDouble();
      const feed = yield* makeDiagnosticsFeed();
      const statuses: Array<string> = [];
      let nested = false;
      feed.subscribe(() => {
        if (nested || !DiagnosticsStatus.$is("Starting")(feed.getSnapshot().status)) return;
        nested = true;
        feed.configure({ collector: inner.collector });
      });
      feed.subscribe(() => {
        statuses.push(feed.getSnapshot().status._tag);
      });

      feed.configure({ collector: outer.collector });
      yield* step("4 seconds");
      const sampled = inner.state.calls;
      assert.strictEqual(outer.state.calls, 0);
      assert.isAtLeast(sampled, 1);

      feed.restart();
      yield* step("4 seconds");
      assert.strictEqual(outer.state.calls, 0);
      assert.isAbove(inner.state.calls, sampled);

      const heard = statuses.length;
      feed.configure({ collector: inner.collector });
      assert.strictEqual(statuses.length, heard);

      feed.configure({ collector: outer.collector });
      yield* step("4 seconds");
      assert.isAbove(statuses.length, heard);
      assert.isAtLeast(outer.state.calls, 1);
    }),
  );

  it.effect("CH2 a configure nested in the gates feed's published snapshot leaves the cadence reading the inner thunk and the inner inputs reading nothing", () =>
    Effect.gen(function* () {
      const double = makeGateRegistryDouble([guard("a", readPolicy)]);
      const outer = asking();
      const inner = asking();
      const feed = yield* makeGatesFeed();
      let nested = false;
      feed.subscribe(() => {
        if (nested) return;
        nested = true;
        feed.configure({ gates: double.registry, questions: inner.thunk });
      });

      feed.configure({ gates: double.registry, questions: outer.thunk });
      yield* settleTurns;
      assert.strictEqual(outer.seen.calls, 1);
      assert.strictEqual(inner.seen.calls, 1);

      yield* tick;
      assert.strictEqual(outer.seen.calls, 1);
      assert.strictEqual(inner.seen.calls, 2);

      const reads = double.reads();
      const subscriptions = double.subscriptions();
      feed.configure({ gates: double.registry, questions: inner.thunk });
      assert.strictEqual(inner.seen.calls, 2);
      assert.strictEqual(double.reads(), reads);
      assert.strictEqual(double.subscriptions(), subscriptions);
    }),
  );

  it.effect("CH3 a configure nested in the timeline's capacity change leaves a restart replaying the inner source and the inner inputs starting no read", () =>
    Effect.gen(function* () {
      const a = counting([record("from-a", 100)], Stream.never);
      const b = counting([record("from-b", 100)], Stream.never);
      const c = counting([record("from-c", 100)], Stream.never);
      const feed = yield* timelineFeedOf({ source: a.source, capacity: 5 });
      yield* flush;
      let nested = false;
      feed.timeline.subscribe(() => {
        if (nested) return;
        nested = true;
        feed.configure({ source: b.source, capacity: 2 });
      });

      feed.configure({ source: c.source, capacity: 3 });
      yield* flush;
      const replayed = b.tally.reads;
      assert.strictEqual(c.tally.reads, 0);
      assert.strictEqual(feed.timeline.getSnapshot().capacity, 2);

      feed.status.restart();
      yield* flush;
      assert.strictEqual(b.tally.reads, replayed + 1);
      assert.strictEqual(c.tally.reads, 0);
      assert.strictEqual(a.tally.reads, 1);
      assert.deepStrictEqual(
        feed.timeline.getSnapshot().entries.map((entry) => entry.evaluationId),
        ["from-b"],
      );

      feed.configure({ source: b.source, capacity: 2 });
      yield* flush;
      assert.strictEqual(b.tally.reads, replayed + 1);
    }),
  );

  it.effect("CH4 a configure after the timeline feed's scope closed does not throw, reads nothing and publishes nothing, a refused capacity included", () =>
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const held = counting([record("a", 100)], Stream.never);
      const later = counting([record("late", 300)], Stream.never);
      const feed = yield* Scope.provide(timelineFeedOf({ source: held.source }), scope);
      yield* flush;
      const statuses = heardOn(feed.status);
      const entries = heardOn(feed.timeline);
      const before = feed.timeline.getSnapshot();
      const reads = held.tally.reads;
      yield* Scope.close(scope, Exit.void);
      yield* settleTurns;

      const refused = thrownBy(() => feed.configure({ capacity: -1, source: later.source }));
      const resized = thrownBy(() => feed.configure({ capacity: 5, source: later.source }));
      yield* flush;

      assert.isFalse(refused.threw);
      assert.isFalse(resized.threw);
      assert.strictEqual(later.tally.reads, 0);
      assert.strictEqual(held.tally.reads, reads);
      assert.strictEqual(statuses.calls, 0);
      assert.strictEqual(entries.calls, 0);
      assert.strictEqual(feed.timeline.getSnapshot(), before);
    }),
  );

  it.effect("CH5 a configure after the diagnostics feed's scope closed does not throw, polls nothing and publishes nothing, options and undefined alike", () =>
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const poll = makeCollectorDouble();
      const thrower = makeCollectorDouble(() => {
        throw new Error("the collector threw");
      });
      const feed = yield* Scope.provide(diagnosticsFeedOf({ collector: poll.collector }), scope);
      yield* step("4 seconds");
      assert.isTrue(DiagnosticsStatus.$is("Live")(feed.getSnapshot().status));
      const heard = heardOn(feed);
      const before = feed.getSnapshot();
      const sampled = poll.state.calls;
      yield* Scope.close(scope, Exit.void);
      yield* settleTurns;

      const moved = thrownBy(() => feed.configure({ collector: thrower.collector }));
      yield* step("4 seconds");
      assert.isFalse(moved.threw);
      assert.strictEqual(thrower.state.calls, 0);
      assert.strictEqual(heard.calls, 0);
      assert.strictEqual(feed.getSnapshot(), before);

      const off = thrownBy(() => feed.configure(undefined));
      yield* step("4 seconds");
      assert.isFalse(off.threw);
      assert.strictEqual(heard.calls, 0);
      assert.strictEqual(feed.getSnapshot(), before);
      assert.strictEqual(poll.state.calls, sampled);
    }),
  );

  it.effect("CH6 a configure after the gates feed's scope closed does not throw, reads nothing and publishes nothing, a registry that throws included", () =>
    Effect.gen(function* () {
      const scope = yield* Scope.make();
      const held = makeGateRegistryDouble([guard("a", readPolicy)]);
      const later = makeGateRegistryDouble([guard("b", readPolicy)]);
      later.failReads(new Error("the registry threw"));
      const asked = asking();
      const laterAsked = asking();
      const feed = yield* Scope.provide(gatesFeedOf({ gates: held.registry, questions: asked.thunk }), scope);
      yield* settleTurns;
      const heard = heardOn(feed);
      const before = feed.getSnapshot();
      const calls = asked.seen.calls;
      yield* Scope.close(scope, Exit.void);
      yield* settleTurns;

      const moved = thrownBy(() => feed.configure({ gates: later.registry, questions: laterAsked.thunk }));
      yield* tick;

      assert.isFalse(moved.threw);
      assert.strictEqual(later.reads(), 0);
      assert.strictEqual(later.subscriptions(), 0);
      assert.strictEqual(laterAsked.seen.calls, 0);
      assert.strictEqual(asked.seen.calls, calls);
      assert.strictEqual(heard.calls, 0);
      assert.strictEqual(feed.getSnapshot(), before);
    }),
  );
});
