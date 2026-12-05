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
});
