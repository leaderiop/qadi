/**
 * The in-process sources: `sourceFromRecords`, a `DecisionLog` used as a source, and `mergeSources`.
 *
 * The HTTP source's tests, with the frame decoding they cover, are in `StreamSource.test.ts`: the
 * theme there is that **every failure degrades one row and never the stream**. A devtools panel is
 * what you are looking at when something is already wrong, so a panel that dies on a bad frame
 * fails exactly when it is needed.
 *
 * No test here forks a fiber that could block forever: `Stream.take` is always
 * bounded by records the test itself supplies, and the one case that needs live
 * semantics ends the stream explicitly. That constraint is not stylistic —
 * blocking collectors turned the mutation gate from four minutes into three
 * hours once already (CCR-QD-065).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as Stream from "effect/Stream";
import { GapCount, NO_DROPS, makeDecisionLog } from "@qadi/core";
import type { DroppedRecords, StoredRecord } from "@qadi/core";
import { mergeSources, type Source, sourceFromRecords } from "../../src/model/Source.ts";
import { makeTimelineStore, runSource } from "../../src/model/TimelineStore.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";

/** One scoped read of `source`, and every live record until its stream ends. */
const allLiveOf = (source: Source) =>
  Effect.scoped(
    Effect.flatMap(source.read, (read) =>
      Effect.map(Stream.runCollect(read.live), (records) => Array.from(records))),
  );

/** The backlog one scoped read of `source` returns — absent stays absent. */
const backlogOf = (source: Source) => Effect.scoped(Effect.map(source.read, (read) => read.backlog));

/** Whether one scoped read of `source` has a `backlog` key at all. */
const hasBacklog = (source: Source) => Effect.scoped(Effect.map(source.read, (read) => "backlog" in read));

describe("sourceFromRecords", () => {
  it.effect("answers for the past and has nothing live", () =>
    Effect.gen(function* () {
      const records = [decisionRecord({ evaluationId: "a" })];
      const source = sourceFromRecords(records);

      assert.deepStrictEqual(yield* backlogOf(source), records);
      assert.deepStrictEqual(yield* allLiveOf(source), []);
    }));

  it.effect("reports nothing dropped: a fixed set lost nothing (BEH-QD-911)", () =>
    Effect.gen(function* () {
      const read = yield* Effect.scoped(sourceFromRecords([decisionRecord({ evaluationId: "a" })]).read);
      assert.deepStrictEqual(yield* read.dropped ?? Effect.die("no dropped"), NO_DROPS);
    }));

  // E1.7 — zero records ever.
  it.effect("an empty set is an empty backlog, not a missing one", () =>
    Effect.gen(function* () {
      const source = sourceFromRecords([]);
      assert.isTrue(yield* hasBacklog(source));
      assert.deepStrictEqual(yield* backlogOf(source), []);
    }));
});

/**
 * A `DecisionLog` is a `Source` as it is — no adapter (ARCH-11). Its
 * environment label, prototype preservation and handoff are tested where they live, in
 * `@qadi/core`'s `DecisionLog.test.ts`; this pins only that the timeline gets
 * the backlog, then the live records, each exactly once.
 */
describe("a DecisionLog used as a source", () => {
  it.effect("hands the timeline its backlog then its live records, exactly once", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Client" });
      yield* log.ingest(obligationRecord({ evaluationId: "past", at: 1 }).record);

      const store = makeTimelineStore();
      const running = yield* Effect.forkChild(runSource(store, log), { startImmediately: true });
      yield* log.ingest(obligationRecord({ evaluationId: "next", at: 2 }).record);
      // The live half is pulled on the running fiber; let it drain.
      yield* Effect.yieldNow;
      yield* Effect.yieldNow;
      yield* Fiber.interrupt(running);

      const entries = store.getSnapshot().entries;
      assert.deepStrictEqual(entries.map((entry) => entry.evaluationId), ["past", "next"]);
      assert.isTrue(entries.every((entry) => entry.environment === "Client"));
    }));
});

/**
 * JOB 1 ledger — E1.8 … E1.13.
 *
 * Built from `Source` literals rather than from the three constructors, which is
 * this file's own standard: `mergeSources` takes a `Source` and knows nothing
 * about transports, so a transport in the way would test the wrong boundary.
 */
describe("mergeSources", () => {
  /** A producer that cannot answer for the past — an SSE connection whose prelude did not arrive in time. */
  const liveOnly = (records: ReadonlyArray<StoredRecord>): Source => ({
    read: Effect.succeed({ live: Stream.fromArray(records) }),
  });

  /** A producer that can — a decision log, or a captured session. */
  const withBacklog = (
    backlog: ReadonlyArray<StoredRecord>,
    records: ReadonlyArray<StoredRecord> = [],
  ): Source => ({
    read: Effect.succeed({ backlog, live: Stream.fromArray(records) }),
  });

  // The reason this function exists. A server decides during the render and the
  // browser re-checks after it; the two records carry one `evaluationId`, and
  // `pairedEntries` can only pair what reached one `Timeline`.
  it.effect("carries every producer's live records", () =>
    Effect.gen(function* () {
      const merged = mergeSources([
        liveOnly([decisionRecord({ evaluationId: "ev-1", environment: "Server" })]),
        liveOnly([decisionRecord({ evaluationId: "ev-1", environment: "Client" })]),
      ]);

      const got = yield* allLiveOf(merged);

      // Asserted as a set: under concurrent merging the arrival order is the
      // producers' order, not this array's, and asserting a sequence here would
      // be asserting a scheduler.
      assert.strictEqual(got.length, 2);
      assert.deepStrictEqual(
        got.map((record) => record.environment).sort(),
        ["Client", "Server"],
      );
    }));

  /**
   * The property `concurrency: "unbounded"` buys, and it is not a tuning knob.
   *
   * Merged sequentially, `mergeAll` drains one producer before pulling the next
   * — and the producer this exists for is an SSE connection that **never
   * completes**. The browser's own decisions would then never be read at all,
   * and a panel would show the server's half of every pair and none of the
   * client's, looking merely quiet rather than broken.
   *
   * `it.live`, not `it.effect`: the ordering is the assertion, and under
   * `TestClock` the sleep would never elapse. Two mutants — `{}` and
   * `concurrency: ""`, both of which Effect reads as *one at a time* — survived
   * every other case here, because a merge of two already-finished streams
   * cannot tell the two apart.
   */
  it.live("does not make one producer wait for another to finish", () =>
    Effect.gen(function* () {
      const slow: Source = {
        read: Effect.succeed({
          live: Stream.fromArray([decisionRecord({ evaluationId: "slow" })]).pipe(
            Stream.mapEffect((record) => Effect.as(Effect.sleep("50 millis"), record)),
          ),
        }),
      };
      const fast: Source = {
        read: Effect.succeed({ live: Stream.fromArray([decisionRecord({ evaluationId: "fast" })]) }),
      };

      const got = yield* allLiveOf(mergeSources([slow, fast]));

      // Second producer, first record.
      assert.deepStrictEqual(got.map((stored) => stored.record.evaluationId), ["fast", "slow"]);
    }));

  it.effect("orders the merged backlog by time, not by source", () =>
    Effect.gen(function* () {
      const merged = mergeSources([
        withBacklog([decisionRecord({ evaluationId: "third", at: 3_000 })]),
        withBacklog([
          decisionRecord({ evaluationId: "first", at: 1_000 }),
          decisionRecord({ evaluationId: "second", at: 2_000 }),
        ]),
      ]);

      const backlog = yield* backlogOf(merged);
      assert.isDefined(backlog);
      const got = backlog ?? [];

      assert.deepStrictEqual(
        got.map((stored) => stored.record.evaluationId),
        ["first", "second", "third"],
      );
    }));

  // INV-QD-039: an unknown time sorts after every known one. `a.at - b.at`
  // would leave a `NaN` row wherever `Array.prototype.sort` happened to place
  // it, which is not the total order this timeline documents.
  it.effect("sorts a NaN-timed row after every known time", () =>
    Effect.gen(function* () {
      const merged = mergeSources([
        withBacklog([
          decisionRecord({ evaluationId: "unknown", at: Number.NaN }),
          decisionRecord({ evaluationId: "third", at: 3_000 }),
        ]),
        withBacklog([decisionRecord({ evaluationId: "first", at: 1_000 })]),
      ]);

      const backlog = yield* backlogOf(merged);
      assert.isDefined(backlog);
      const got = backlog ?? [];

      assert.deepStrictEqual(
        got.map((stored) => stored.record.evaluationId),
        ["first", "third", "unknown"],
      );
    }));

  // BEH-QD-203: absent means "cannot answer for the past", empty means "can, and
  // there was nothing". A merge of two feeds must not answer `[]` and so claim a
  // history was looked at.
  // `in`, not `=== undefined`: the key is absent, not present-and-undefined. A
  // reader asking `"backlog" in read` — which is the honest way to ask "can this
  // answer for the past" — must get `false`.
  it.effect("cannot answer for the past when no producer can", () =>
    Effect.gen(function* () {
      const merged = mergeSources([liveOnly([]), liveOnly([])]);
      assert.isFalse(yield* hasBacklog(merged));
    }));

  it.effect("one producer answering for the past is enough", () =>
    Effect.gen(function* () {
      const record = decisionRecord({ evaluationId: "kept" });
      const merged = mergeSources([liveOnly([]), withBacklog([record]), liveOnly([])]);

      const backlog = yield* backlogOf(merged);
      assert.isDefined(backlog);
      const got = backlog ?? [];

      // Exactly one, not three: a producer with no backlog contributes nothing
      // rather than an empty run the reader would have to distinguish.
      assert.deepStrictEqual(got.map((r) => r.record.evaluationId), ["kept"]);
    }));

  describe("dropped (BEH-QD-911, INV-QD-470)", () => {
    const counting = (dropped: DroppedRecords | undefined): Source => ({
      read: Effect.succeed({
        live: Stream.empty,
        ...(dropped === undefined ? {} : { dropped: Effect.succeed(dropped) }),
      }),
    });
    const droppedOf = (source: Source) =>
      Effect.scoped(Effect.flatMap(source.read, (read) => read.dropped ?? Effect.die("merge sets dropped")));
    const known = (serverQueue: number, count: number): DroppedRecords => ({
      serverQueue,
      disconnectGap: GapCount.Exact({ count }),
    });

    it.effect("adds each part's count with addDropped", () =>
      Effect.gen(function* () {
        const merged = mergeSources([counting(known(1, 2)), counting(known(3, 4)), sourceFromRecords([])]);
        assert.deepStrictEqual(yield* droppedOf(merged), known(4, 6));
      }));

    it.effect("a part that counts nothing makes the disconnect gap unknown, never 0", () =>
      Effect.gen(function* () {
        const got = yield* droppedOf(mergeSources([counting(known(1, 2)), counting(undefined)]));
        assert.strictEqual(got.serverQueue, 1);
        assert.strictEqual(got.disconnectGap._tag, "Unknown");
      }));

    it.effect("merging nothing lost nothing", () =>
      Effect.gen(function* () {
        assert.deepStrictEqual(yield* droppedOf(mergeSources([])), NO_DROPS);
      }));
  });

  it.effect("merging nothing answers nothing, and does not pretend to", () =>
    Effect.gen(function* () {
      const merged = mergeSources([]);
      assert.isFalse(yield* hasBacklog(merged));
      assert.deepStrictEqual(yield* allLiveOf(merged), []);
    }));

  // Deliberately not deduplicated. `EventSource` reconnects on its own and
  // re-reads the server's backlog, so duplicates are expected — and the
  // timeline already folds by evaluation id. Doing it twice would be two places
  // to be wrong, and this pins the contract so a future "helpful" dedupe here
  // fails rather than silently hiding a replay.
  it.effect("does not deduplicate — that is the timeline's job", () =>
    Effect.gen(function* () {
      const record = decisionRecord({ evaluationId: "ev-1", at: 1_000 });
      const merged = mergeSources([withBacklog([record]), withBacklog([record])]);

      const got = (yield* backlogOf(merged)) ?? [];
      assert.strictEqual(got.length, 2);
    }));
});
