/**
 * What a timeline feed's read has lost, by stage (DVDATA-07).
 *
 * Each stage is seeded through the real feed: a slow reader and an unknown gap from the source's
 * own reading, a batch over the ring and one below its window, and a pending batch whose frame
 * never fires. A retention eviction is the one loss that must leave every stage at zero.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";
import * as TestClock from "effect/testing/TestClock";
import { GapCount, NO_DROPS } from "@qadi/core";
import type { DroppedRecords, StoredRecord } from "@qadi/core";
import { describeDrops, DropTotal, dropTotal, NO_LEDGER, sameLedger } from "../../src/model/DropLedger.ts";
import type { DropLedger } from "../../src/model/DropLedger.ts";
import type { Source, SourceRead } from "../../src/model/Source.ts";
import { makeTimelineFeed } from "../../src/model/TimelineFeed.ts";
import { timelineFeedOf } from "../builtFeeds.ts";
import { decisionRecord } from "../helpers.ts";

const flush = Effect.andThen(Effect.yieldNow, TestClock.adjust("10 millis"));

const record = (evaluationId: string, at: number): StoredRecord => decisionRecord({ evaluationId, at });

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

/** `count` decisions at instants `from`, `from + 1`, ... */
const run = (count: number, from = 1): ReadonlyArray<StoredRecord> =>
  Array.from({ length: count }, (_, index) => record(`r${from + index}`, from + index));

const unknownGap: DroppedRecords = { serverQueue: 3, disconnectGap: GapCount.Unknown() };

/** The ledger, as the feed shows it, and every ledger it announced. */
const watch = (feed: { readonly drops: { readonly subscribe: (l: () => void) => () => void; readonly getSnapshot: () => DropLedger } }) => {
  const seen: Array<DropLedger> = [];
  feed.drops.subscribe(() => seen.push(feed.drops.getSnapshot()));
  return seen;
};

const noZero = /(^|[^0-9])0([^0-9]|$)/;

describe("a timeline feed's drops", () => {
  // The tracer: the source's slow-reader count and an unknown gap read "at least 3" end to end.
  it.effect("DVDATA-07 a source reporting a slow-reader drop and an unknown gap reads at least that many, with no zero", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        source: answering({ backlog: run(2), live: Stream.empty, dropped: Effect.succeed(unknownGap) }),
      });

      yield* flush;

      const ledger = feed.drops.getSnapshot();
      const total = dropTotal(ledger);
      assert.isTrue(DropTotal.$is("AtLeast")(total));
      assert.strictEqual(total.count, 3);
      const words = describeDrops(ledger);
      assert.include(words, "at least 3");
      assert.include(words, "disconnect gap unknown");
      assert.notMatch(words, noZero);
    }),
  );

  it.effect("DD1 a feed that has read nothing says nothing was lost, in every stage", () =>
    Effect.gen(function* () {
      const feed = yield* makeTimelineFeed();
      assert.strictEqual(feed.drops.getSnapshot(), NO_LEDGER);
      assert.strictEqual(describeDrops(feed.drops.getSnapshot()), "no records lost");
    }),
  );

  it.effect("DD2 a source that counts nothing is unknown in both its stages, not nothing lost", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({ source: answering({ backlog: run(2), live: Stream.empty }) });

      yield* flush;

      const total = dropTotal(feed.drops.getSnapshot());
      assert.isTrue(DropTotal.$is("AtLeast")(total));
      assert.strictEqual(total.count, 0);
      const words = describeDrops(feed.drops.getSnapshot());
      assert.include(words, "records lost: unknown");
      assert.include(words, "server queue");
      assert.include(words, "disconnect gap");
      assert.notInclude(words, "no records lost");
      assert.notMatch(words, noZero);
    }),
  );

  it.effect("DD3 a source that lost nothing leaves the ledger as it was and announces nothing", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        source: answering({ backlog: run(2), live: chunksOf(record("r3", 3)), dropped: Effect.succeed(NO_DROPS) }),
      });
      const seen = watch(feed);

      yield* flush;

      assert.strictEqual(seen.length, 0);
      assert.isTrue(sameLedger(feed.drops.getSnapshot(), NO_LEDGER));
    }),
  );

  it.effect("DD4 a reconnect gap of a known size reads exactly, and the queue's drops add to it", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        source: answering({
          backlog: run(2),
          live: Stream.empty,
          dropped: Effect.succeed({ serverQueue: 2, disconnectGap: GapCount.Exact({ count: 4 }) }),
        }),
      });

      yield* flush;

      assert.isTrue(DropTotal.$is("Exact")(dropTotal(feed.drops.getSnapshot())));
      assert.strictEqual(describeDrops(feed.drops.getSnapshot()), "6 records lost (server queue 2, disconnect gap 4)");
    }),
  );

  it.effect("DD5 the source's count is read after the backlog and after each live chunk, and never polled", () =>
    Effect.gen(function* () {
      let queue = 0;
      let reads = 0;
      const feed = yield* timelineFeedOf({
        source: answering({
          backlog: run(1),
          live: Stream.concat(
            Stream.make(record("l1", 10)),
            Stream.concat(
              Stream.fromEffect(Effect.sync(() => {
                queue = 2;
                return record("l2", 20);
              })),
              Stream.never,
            ),
          ),
          dropped: Effect.sync(() => {
            reads += 1;
            return { serverQueue: queue, disconnectGap: GapCount.Exact({ count: 0 }) };
          }),
        }),
      });

      yield* flush;
      assert.strictEqual(reads, 3);
      assert.strictEqual(describeDrops(feed.drops.getSnapshot()), "2 records lost (server queue 2)");

      // Nothing arrives, so nothing is read, however long the clock runs.
      yield* TestClock.adjust("1 hour");
      assert.strictEqual(reads, 3);
    }),
  );

  it.effect("DD6 a batch of ten into a ring of four counts six in the client ring, exactly", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({ backlog: run(10), live: Stream.empty, dropped: Effect.succeed(NO_DROPS) }),
      });

      yield* flush;

      assert.deepStrictEqual(feed.drops.getSnapshot().clientRing, GapCount.Exact({ count: 6 }));
      assert.strictEqual(describeDrops(feed.drops.getSnapshot()), "6 records lost (client ring 6)");
      assert.strictEqual(feed.timeline.getSnapshot().entries.length, 4);
    }),
  );

  it.effect("DD7 a live chunk of four older than a full ring's window counts four", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({
          backlog: run(4, 100),
          live: Stream.concat(Stream.make(...run(4, 1)), Stream.never),
          dropped: Effect.succeed(NO_DROPS),
        }),
      });

      yield* flush;

      assert.deepStrictEqual(feed.drops.getSnapshot().clientRing, GapCount.Exact({ count: 4 }));
      assert.deepStrictEqual(
        feed.timeline.getSnapshot().entries.map((entry) => entry.evaluationId),
        ["r100", "r101", "r102", "r103"],
      );
    }),
  );

  it.effect("DD8 retention eviction alone leaves the ledger at exact zero in every stage at every step, and announces nothing", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({ backlog: [], live: chunksOf(...run(12)), dropped: Effect.succeed(NO_DROPS) }),
      });
      const seen = watch(feed);
      // A listener that throws would end the read, so each step's reading is kept and asserted after.
      const atEachRecord: Array<boolean> = [];
      feed.timeline.subscribe(() => atEachRecord.push(sameLedger(feed.drops.getSnapshot(), NO_LEDGER)));

      yield* flush;

      assert.strictEqual(atEachRecord.length, 12);
      assert.isTrue(atEachRecord.every((same) => same));
      assert.strictEqual(feed.timeline.getSnapshot().entries.length, 4);
      assert.isTrue(sameLedger(feed.drops.getSnapshot(), NO_LEDGER));
      assert.strictEqual(seen.length, 0);
      assert.strictEqual(describeDrops(feed.drops.getSnapshot()), "no records lost");
    }),
  );

  it.effect("DD9 a batch that re-sends held slots counts nothing", () =>
    Effect.gen(function* () {
      const records = run(3);
      const feed = yield* timelineFeedOf({
        source: answering({ backlog: records, live: Stream.concat(Stream.make(...records), Stream.never), dropped: Effect.succeed(NO_DROPS) }),
      });

      yield* flush;

      assert.isTrue(sameLedger(feed.drops.getSnapshot(), NO_LEDGER));
    }),
  );

  it.effect("DD10 with a frame that never fires and a ring of three, five live records count two as backgrounded", () =>
    Effect.gen(function* () {
      const feed = yield* makeTimelineFeed({ nextFrame: Effect.never });
      feed.configure({
        capacity: 3,
        source: answering({ live: chunksOf(...run(5)), dropped: Effect.succeed(NO_DROPS) }),
      });

      yield* flush;

      assert.deepStrictEqual(feed.drops.getSnapshot().backgrounded, GapCount.Exact({ count: 2 }));
      assert.strictEqual(describeDrops(feed.drops.getSnapshot()), "2 records lost (backgrounded batch 2)");
      // Nothing was folded, so nothing is in the ring to have been lost from it.
      assert.strictEqual(feed.timeline.getSnapshot().entries.length, 0);
    }),
  );

  it.effect("DD11 a new source resets the ledger, and the new read counts from zero", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({ backlog: run(10), live: Stream.never, dropped: Effect.succeed(unknownGap) }),
      });
      yield* flush;
      assert.strictEqual(dropTotal(feed.drops.getSnapshot()).count, 9);

      feed.configure({
        capacity: 4,
        source: answering({ backlog: run(2, 50), live: Stream.never, dropped: Effect.succeed(NO_DROPS) }),
      });
      yield* flush;

      assert.isTrue(sameLedger(feed.drops.getSnapshot(), NO_LEDGER));
    }),
  );

  it.effect("DD12 a capacity change resets the ledger, and the same source is counted again at the new bound", () =>
    Effect.gen(function* () {
      const source = answering({ backlog: run(10), live: Stream.never, dropped: Effect.succeed(NO_DROPS) });
      const feed = yield* timelineFeedOf({ capacity: 4, source });
      yield* flush;
      assert.deepStrictEqual(feed.drops.getSnapshot().clientRing, GapCount.Exact({ count: 6 }));

      feed.configure({ capacity: 6, source });
      yield* flush;

      // Four lost at the new bound, not ten: the first read's six are not carried over.
      assert.deepStrictEqual(feed.drops.getSnapshot().clientRing, GapCount.Exact({ count: 4 }));
    }),
  );

  it.effect("DD13 emptying the view does not reset the ledger, because it recovers nothing", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({ backlog: run(10), live: Stream.never, dropped: Effect.succeed(NO_DROPS) }),
      });
      yield* flush;
      const before = feed.drops.getSnapshot();
      const seen = watch(feed);

      feed.timeline.clear();

      assert.strictEqual(feed.timeline.getSnapshot().entries.length, 0);
      assert.strictEqual(feed.drops.getSnapshot(), before);
      assert.strictEqual(seen.length, 0);
    }),
  );

  it.effect("DD14 the pending batch's overflow outlives a reset, and a new read counts only what it dropped itself", () =>
    Effect.gen(function* () {
      const feed = yield* makeTimelineFeed({ nextFrame: Effect.never });
      feed.configure({ capacity: 3, source: answering({ live: chunksOf(...run(5)), dropped: Effect.succeed(NO_DROPS) }) });
      yield* flush;
      assert.deepStrictEqual(feed.drops.getSnapshot().backgrounded, GapCount.Exact({ count: 2 }));

      feed.configure({
        capacity: 3,
        source: answering({ live: chunksOf(...run(4, 20)), dropped: Effect.succeed(NO_DROPS) }),
      });
      yield* flush;

      assert.deepStrictEqual(feed.drops.getSnapshot().backgrounded, GapCount.Exact({ count: 1 }));
    }),
  );

  it.effect("DD15 a restart is a new read, so the ledger starts again with it", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({ backlog: run(10), live: Stream.never, dropped: Effect.succeed(NO_DROPS) }),
      });
      yield* flush;
      assert.deepStrictEqual(feed.drops.getSnapshot().clientRing, GapCount.Exact({ count: 6 }));

      feed.status.restart();
      yield* flush;

      // The same ten records replayed into a ring that holds the newest four: six sorted below its window again.
      assert.deepStrictEqual(feed.drops.getSnapshot().clientRing, GapCount.Exact({ count: 6 }));
    }),
  );

  it.effect("DD16 a listener that reconfigures during a live chunk that loses six leaves the new read's ledger at exact zero", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({ live: Stream.concat(Stream.make(...run(10)), Stream.never), dropped: Effect.succeed(NO_DROPS) }),
      });
      const seen = watch(feed);
      let reconfigured = false;
      feed.timeline.subscribe(() => {
        if (reconfigured) return;
        reconfigured = true;
        feed.configure({ capacity: 4, source: answering({ live: Stream.never, dropped: Effect.succeed(NO_DROPS) }) });
      });

      yield* flush;

      assert.isTrue(reconfigured);
      assert.isTrue(sameLedger(feed.drops.getSnapshot(), NO_LEDGER));
      assert.strictEqual(seen.length, 0);
    }),
  );

  it.effect("DD17 a listener that reconfigures to a source whose backlog loses six counts those six once", () =>
    Effect.gen(function* () {
      const feed = yield* timelineFeedOf({
        capacity: 4,
        source: answering({ live: Stream.concat(Stream.make(...run(10)), Stream.never), dropped: Effect.succeed(NO_DROPS) }),
      });
      let reconfigured = false;
      feed.timeline.subscribe(() => {
        if (reconfigured) return;
        reconfigured = true;
        feed.configure({
          capacity: 4,
          source: { read: Effect.succeed({ backlog: run(10, 100), live: Stream.never, dropped: Effect.succeed(NO_DROPS) }) },
        });
      });

      yield* flush;

      assert.isTrue(reconfigured);
      assert.deepStrictEqual(feed.drops.getSnapshot().clientRing, GapCount.Exact({ count: 6 }));
    }),
  );
});
