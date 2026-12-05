/**
 * How live records reach a timeline feed's store: a chunk at a time with no frame injected,
 * and a frame at a time with one (DVMOD-02).
 *
 * The cases here hold for a feed built the way a host builds one, bare and then configured.
 */
import { assert, describe, it, vi } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { NO_DROPS } from "@qadi/core";
import type { StoredRecord } from "@qadi/core";
import { NO_LEDGER, sameLedger } from "../../src/model/DropLedger.ts";
import type { Source, SourceRead } from "../../src/model/Source.ts";
import type { TimelineFeed } from "../../src/index.ts";
import { makeTimelineFeed } from "../../src/model/TimelineFeed.ts";
import { timelineFeedOf } from "../builtFeeds.ts";
import { decisionRecord } from "../helpers.ts";

const flush = Effect.andThen(Effect.yieldNow, TestClock.adjust("10 millis"));

const record = (evaluationId: string, at: number): StoredRecord => decisionRecord({ evaluationId, at });

const ten = Array.from({ length: 10 }, (_, index) => record(`t${index}`, 1 + index));

const idsOf = (feed: TimelineFeed): ReadonlyArray<string> =>
  feed.timeline.getSnapshot().entries.map((entry) => entry.evaluationId);

/** A source that answers after one turn, so a listener subscribed on the build's turn hears every record. */
const answering = (read: SourceRead): Source => ({ read: Effect.as(Effect.yieldNow, read) });

/** A live stream that yields each record as a chunk of its own, then never ends. */
const chunksOf = (...records: ReadonlyArray<StoredRecord>): Stream.Stream<StoredRecord> =>
  Stream.concat(
    records.reduce<Stream.Stream<StoredRecord>>(
      (stream, one) => Stream.concat(stream, Stream.make(one)),
      Stream.empty,
    ),
    Stream.never,
  );

/** A frame the test completes: each `nextFrame` waits on its own deferred, and `fire` completes the oldest. */
const controlledFrame = () => {
  const waiting: Array<Deferred.Deferred<void>> = [];
  let calls = 0;
  const nextFrame = Effect.suspend(() => {
    calls += 1;
    const frame = Deferred.makeUnsafe<void>();
    waiting.push(frame);
    return Deferred.await(frame);
  });
  const fire = Effect.suspend(() => {
    const frame = waiting.shift();
    return frame === undefined ? Effect.void : Deferred.succeed(frame, undefined);
  });
  return { nextFrame, fire, calls: () => calls };
};

const framedFeed = (
  nextFrame: Effect.Effect<void>,
  inputs: { readonly source: Source; readonly capacity?: number },
) =>
  Effect.gen(function* () {
    const feed = yield* makeTimelineFeed({ nextFrame });
    feed.configure(inputs);
    return feed;
  });

describe("a timeline feed's live delivery", () => {
  it.effect("DVMOD-02 a two-record live chunk with no frame is one acceptMany and one publish", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        source: answering({ backlog: [], live: Stream.make(record("r1", 100), record("r2", 200)) }),
      });
      const seen: Array<ReadonlyArray<string>> = [];
      feed.timeline.subscribe(() => seen.push(idsOf(feed)));

      yield* flush;

      assert.deepStrictEqual(seen, [["r1", "r2"]]);
    }),
  );

  it.effect("DVMOD-02 a read replaced while it is delivering live chunks writes nothing after the replacement", () =>
    Effect.gen(function* () {
      const feed = yield* makeTimelineFeed();
      let swapped = false;
      feed.timeline.subscribe(() => {
        if (swapped) return;
        swapped = true;
        feed.configure({ source: answering({ backlog: [record("b", 1000)], live: Stream.never }) });
      });
      feed.configure({
        source: answering({
          backlog: [],
          // Two chunks: the first is handed over whole, the later ones come after the swap.
          live: Stream.concat(Stream.make(record("a1", 100), record("a2", 200)), chunksOf(record("a3", 300))),
        }),
      });

      yield* flush;

      assert.deepStrictEqual(idsOf(feed), ["a1", "a2", "b"]);
    }),
  );

  it.effect("DVMOD-02 with a frame, records that arrive before it are one acceptMany when it completes", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        // No backlog, so the only `acceptMany` the spy can count is a flush.
        source: answering({ live: chunksOf(record("r1", 100), record("r2", 200), record("r3", 300)) }),
      });
      const accept = vi.spyOn(feed.timeline, "acceptMany");
      const seen: Array<ReadonlyArray<string>> = [];
      feed.timeline.subscribe(() => seen.push(idsOf(feed)));

      yield* flush;
      assert.deepStrictEqual(seen, []);
      assert.strictEqual(accept.mock.calls.length, 0);

      yield* frame.fire;
      yield* flush;

      assert.strictEqual(accept.mock.calls.length, 1);
      assert.deepStrictEqual(accept.mock.calls[0]?.[0].map((r) => r.record.evaluationId), ["r1", "r2", "r3"]);
      assert.deepStrictEqual(seen, [["r1", "r2", "r3"]]);
    }),
  );

  it.effect("DVMOD-02 a backlog is one fold at once, not waiting for a frame", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        source: answering({ backlog: [record("b1", 100), record("b2", 200)], live: Stream.never }),
      });

      yield* flush;

      assert.deepStrictEqual(idsOf(feed), ["b1", "b2"]);
      assert.strictEqual(frame.calls(), 0);
    }),
  );

  it.effect("DVMOD-02 with nothing pending no frame is awaited and nothing is accepted, however long the clock runs", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        source: answering({ live: Stream.never }),
      });
      const accept = vi.spyOn(feed.timeline, "acceptMany");

      yield* flush;
      yield* TestClock.adjust("1 minute");

      assert.strictEqual(frame.calls(), 0);
      assert.strictEqual(accept.mock.calls.length, 0);
    }),
  );

  it.effect("DVMOD-02 a frame that never fires leaves the batch pending and is awaited once, not polled", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        source: answering({ backlog: [], live: chunksOf(record("r1", 100)) }),
      });

      yield* flush;
      yield* TestClock.adjust("1 minute");

      assert.strictEqual(frame.calls(), 1);
      assert.deepStrictEqual(idsOf(feed), []);
    }),
  );

  it.effect("DVMOD-02 the pending batch keeps only the newest records up to the timeline's capacity", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        capacity: 2,
        source: answering({
          backlog: [],
          live: chunksOf(record("r1", 100), record("r2", 200), record("r3", 300), record("r4", 400)),
        }),
      });

      yield* flush;
      yield* frame.fire;
      yield* flush;

      assert.deepStrictEqual(idsOf(feed), ["r3", "r4"]);
    }),
  );

  it.effect("DVMOD-02 closing the scope while a batch waits for a frame publishes nothing afterwards", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const scope = yield* Scope.make();
      const feed = yield* Scope.provide(
        framedFeed(frame.nextFrame, {
          source: answering({ backlog: [], live: chunksOf(record("r1", 100)) }),
        }),
        scope,
      );
      yield* flush;
      const before = feed.timeline.getSnapshot();
      let published = 0;
      feed.timeline.subscribe(() => (published += 1));

      yield* Scope.close(scope, Exit.void);
      yield* frame.fire;
      yield* flush;
      yield* TestClock.adjust("1 minute");

      assert.strictEqual(feed.timeline.getSnapshot(), before);
      assert.strictEqual(published, 0);
    }),
  );

  it.effect("DVMOD-02 a new source empties the batch the old read left, and its records never land", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        source: answering({ backlog: [], live: chunksOf(record("old1", 100), record("old2", 200)) }),
      });
      yield* flush;

      feed.configure({ source: answering({ backlog: [], live: chunksOf(record("new1", 300)) }) });
      yield* flush;
      yield* frame.fire;
      yield* flush;
      yield* frame.fire;
      yield* flush;

      assert.deepStrictEqual(idsOf(feed), ["new1"]);
    }),
  );

  it.effect("DVMOD-02 a listener that throws on a frame's flush ends the read and the status says it stopped", () =>
    Effect.gen(function* () {
      const boom = new Error("a flush listener threw");
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        source: answering({ backlog: [], live: chunksOf(record("r1", 100)) }),
      });
      feed.timeline.subscribe(() => {
        throw boom;
      });
      yield* flush;

      yield* frame.fire;
      yield* flush;

      const status = feed.status.getSnapshot();
      if (status._tag !== "Stopped") return assert.fail("expected the status to say Stopped");
      assert.include(status.reason, boom.message);
      assert.deepStrictEqual(idsOf(feed), ["r1"]);
    }),
  );

  it.effect("DVMOD-02 a finite source's pending records are folded when the frame fires after its stream ended, and the status stays Reading", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        source: answering({ backlog: [], live: Stream.make(record("r1", 100), record("r2", 200)) }),
      });

      yield* flush;
      assert.deepStrictEqual(idsOf(feed), []);
      assert.strictEqual(feed.pendingCount(), 2);

      yield* frame.fire;
      yield* flush;

      assert.deepStrictEqual(idsOf(feed), ["r1", "r2"]);
      assert.strictEqual(feed.pendingCount(), 0);
      assert.strictEqual(feed.status.getSnapshot()._tag, "Reading");
    }),
  );

  it.effect("DVMOD-02 a live stream that fails with records pending folds them, and the status says it stopped", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        source: answering({
          backlog: [],
          live: Stream.concat(Stream.make(record("r1", 100), record("r2", 200)), Stream.die(new Error("the stream failed"))),
        }),
      });

      yield* flush;

      assert.strictEqual(feed.status.getSnapshot()._tag, "Stopped");
      // The frame never fired, and what the source delivered is neither lost nor left waiting.
      assert.deepStrictEqual(idsOf(feed), ["r1", "r2"]);
      assert.strictEqual(feed.pendingCount(), 0);
    }),
  );

  it.effect("DVMOD-02 a listener's reconfigure on a flush leaves the new read's ledger at exact zero", () =>
    Effect.gen(function* () {
      const frame = controlledFrame();
      const feed = yield* framedFeed(frame.nextFrame, {
        capacity: 4,
        source: answering({ backlog: [], live: Stream.concat(Stream.make(...ten), Stream.never), dropped: Effect.succeed(NO_DROPS) }),
      });
      let reconfigured = false;
      feed.timeline.subscribe(() => {
        if (reconfigured) return;
        reconfigured = true;
        feed.configure({ capacity: 4, source: answering({ backlog: [], live: Stream.never, dropped: Effect.succeed(NO_DROPS) }) });
      });

      yield* flush;
      yield* frame.fire;
      yield* flush;

      assert.isTrue(reconfigured);
      assert.isTrue(sameLedger(feed.drops.getSnapshot(), NO_LEDGER));
    }),
  );
});
