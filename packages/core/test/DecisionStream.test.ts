/**
 * The decision stream's words, cursor text and order (ARCH-60). `encodeDecisionStream`
 * writes the backlog in cursor order whatever a log returned, one `synced` counting
 * the backlog frames kept, then live frames, each record frame carrying its cursor.
 *
 * Driven over a structural `readEntries` fake and an `encodeRecord` that answers
 * with the evaluation id (or `None` to drop a record), so each rule of the order is
 * pinned without a codec or a transport. The route's bytes are `@qadi/http`'s
 * `decisionStream.test.ts`.
 *
 * `decodeDecisionStream` reads the order back, so the two properties that join
 * the directions live here too: the round trip, and the resume a backlog sent out
 * of cursor order broke. A mutant in either direction is killed by this
 * package's own tests; the transports keep only the tests of what they adapt.
 *
 * Nothing here waits on a stream that can run forever unless `TestClock` drives
 * it: the properties feed the decoder finite frames, and a live read is bounded by
 * `Stream.take` against frames the test itself queued.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Cause from "effect/Cause";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import type * as Tracer from "effect/Tracer";
import * as TestClock from "effect/testing/TestClock";
import fc from "fast-check";
import * as v8 from "node:v8";
import * as vm from "node:vm";
import {
  Allow,
  DEFAULT_LOG_CAPACITY,
  Decided,
  DecisionRecord,
  DecisionStreamEvent,
  DecisionStreamSynced,
  GapCount,
  NO_DROPS,
  ObligationRecord,
  decodeDecisionStream,
  decodeStoredRecordString,
  encodeDecisionStream,
  encodeStoredRecordString,
  formatLogCursor,
  hasPermission,
  makeDecisionLog,
  makeSubjectId,
  parseLogCursor,
  permission,
  StoredRecord,
} from "../src/index.ts";
import { makeHeld } from "../src/DecisionStream.ts";
import { collectingTracer } from "./helpers.ts";
import type {
  DecisionLog,
  DecisionLogEntries,
  DecisionStreamFrame,
  DecisionStreamRead,
  LogCursor,
  LogEntry,
  ReceivedFrame,
  SinkRecord,
} from "../src/index.ts";

// A `WeakRef` target lives for the rest of the job that made it, so a collection needs a macrotask
// between its passes. `v8` and `vm` hand back the collector when the run was not started with
// `--expose-gc`, the way `@qadi/react`'s `collect` does.
v8.setFlagsFromString("--expose-gc");
const gc: unknown = vm.runInNewContext("gc");
const collect = async (): Promise<void> => {
  if (typeof gc !== "function") throw new Error("collect: the garbage collector is not exposed");
  for (let i = 0; i < 5; i += 1) {
    gc();
    await new Promise<void>((resolve) => {
      setTimeout(resolve, 0);
    });
  }
};

const entry = (seq: number, evaluationId = `r${seq}`): LogEntry => ({
  cursor: { epoch: 7, seq },
  record: new StoredRecord({
    environment: "Server",
    record: new ObligationRecord({ evaluationId, at: 100 - seq, outcome: "Discharged", obligationIds: ["o"] }),
  }),
});

/** Every record's data is its evaluation id; an id starting with `refused` is dropped. */
const byId = (record: StoredRecord): Effect.Effect<Option.Option<string>> =>
  Effect.succeed(
    record.record.evaluationId.startsWith("refused") ? Option.none() : Option.some(record.record.evaluationId),
  );

/** A log that answers every read with `read`, and remembers each cursor it was asked after. */
const fakeLog = (read: Pick<DecisionLogEntries, "backlog" | "live">) => {
  const asked: Array<LogCursor | undefined> = [];
  return {
    asked,
    log: {
      readEntries: (after?: LogCursor) =>
        Effect.sync(() => {
          asked.push(after);
          return { ...read, dropped: Effect.succeed(NO_DROPS) };
        }),
    },
  };
};

const framesOf = (read: Pick<DecisionLogEntries, "backlog" | "live">, after?: string) =>
  Effect.map(
    Stream.runCollect(encodeDecisionStream(fakeLog(read).log, { after, encodeRecord: byId })),
    (frames) => Array.from(frames),
  );

describe("the decision stream's protocol words (ARCH-28)", () => {
  it("formats and parses a cursor, strictly", () => {
    assert.strictEqual(formatLogCursor({ epoch: 1_700_000_000_000, seq: 42 }), "1700000000000.42");
    assert.deepStrictEqual(parseLogCursor("1700000000000.42"), Option.some({ epoch: 1_700_000_000_000, seq: 42 }));
    assert.deepStrictEqual(parseLogCursor("0.0"), Option.some({ epoch: 0, seq: 0 }));
    for (const malformed of ["", "1", "1.", ".1", "1.2.3", "-1.2", "1.-2", "1e3.4", "1.5e1", " 1.2", "1.2 ", "a.b", "99999999999999999999.1"]) {
      assert.isTrue(Option.isNone(parseLogCursor(malformed)), JSON.stringify(malformed));
    }
  });

  it("DecisionStreamEvent is the three wire names, in protocol order (a golden: changing it is a protocol break)", () => {
    assert.deepStrictEqual([...DecisionStreamEvent.literals], ["backlog", "synced", "message"]);
  });

  it("Schema.is(DecisionStreamEvent) holds for the three names and nothing else", () => {
    const is = Schema.is(DecisionStreamEvent);
    for (const name of ["backlog", "synced", "message"]) assert.isTrue(is(name), name);
    for (const name of ["error", "", "Backlog"]) assert.isFalse(is(name), name);
  });

  it("DecisionStreamSynced accepts a count and refuses what no sender produces", () => {
    const decode = Schema.decodeUnknownResult(DecisionStreamSynced);
    for (const backlog of [0, 3]) assert.isTrue(Result.isSuccess(decode({ backlog })), String(backlog));
    for (const bad of [{ backlog: -1 }, { backlog: 1.5 }, { backlog: Number.NaN }, { backlog: "3" }, {}]) {
      assert.isTrue(Result.isFailure(decode(bad)), JSON.stringify(bad));
    }
  });
});

describe("encodeDecisionStream", () => {
  it.effect("frames the backlog in cursor order, whatever order the log returned it in", () =>
    Effect.gen(function* () {
      const frames = yield* framesOf({ backlog: [entry(3), entry(1), entry(2)], live: Stream.make(entry(4)) });
      assert.deepStrictEqual(frames, [
        { event: "backlog", id: "7.1", data: "r1" },
        { event: "backlog", id: "7.2", data: "r2" },
        { event: "backlog", id: "7.3", data: "r3" },
        { event: "synced", data: '{"backlog":3}' },
        { event: "message", id: "7.4", data: "r4" },
      ]);
    }));

  it.effect("a dropped record loses only its own frame, and synced counts the backlog frames kept", () =>
    Effect.gen(function* () {
      const frames = yield* framesOf({
        backlog: [entry(1), entry(2, "refused-b"), entry(3)],
        live: Stream.make(entry(4, "refused-l"), entry(5)),
      });
      assert.deepStrictEqual(frames, [
        { event: "backlog", id: "7.1", data: "r1" },
        { event: "backlog", id: "7.3", data: "r3" },
        { event: "synced", data: '{"backlog":2}' },
        { event: "message", id: "7.5", data: "r5" },
      ]);
    }));

  it.effect("an empty read is one synced frame with backlog 0", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual(yield* framesOf({ backlog: [], live: Stream.empty }), [
        { event: "synced", data: '{"backlog":0}' },
      ]);
    }));

  it.effect("after: cursor text resumes the read; any other text is no cursor", () =>
    Effect.gen(function* () {
      const cases: ReadonlyArray<readonly [string | undefined, LogCursor | undefined]> = [
        ["7.2", { epoch: 7, seq: 2 }],
        [undefined, undefined],
        ["not-a-cursor", undefined],
        ["7.2.1", undefined],
        ["-7.2", undefined],
      ];
      for (const [after, expected] of cases) {
        const { asked, log } = fakeLog({ backlog: [], live: Stream.empty });
        yield* Stream.runDrain(encodeDecisionStream(log, { after, encodeRecord: byId }));
        assert.deepStrictEqual(asked, [expected], String(after));
      }
    }));

  it.effect("the read opens when the stream is first pulled, not when it is built", () =>
    Effect.gen(function* () {
      const { asked, log } = fakeLog({ backlog: [], live: Stream.empty });
      const stream = encodeDecisionStream(log, { encodeRecord: byId });
      assert.strictEqual(asked.length, 0);
      yield* Stream.runDrain(stream);
      assert.strictEqual(asked.length, 1);
    }));
});

/** A record's frame data through the real codec: the envelope, or `None` when the codec refuses it. */
const viaCodec = (record: StoredRecord): Effect.Effect<Option.Option<string>> =>
  Effect.succeed(Result.getSuccess(encodeStoredRecordString(record)));

/** Frame data back to a record through the real codec: `None` for anything that is not one. */
const fromCodec = (data: string): Effect.Effect<Option.Option<StoredRecord>> =>
  Effect.succeed(Result.getSuccess(decodeStoredRecordString(data)));

const labelOf = (record: StoredRecord): string => `${record.record.evaluationId}@${record.environment}`;

const labels = (records: ReadonlyArray<StoredRecord> | undefined): ReadonlyArray<string> =>
  (records ?? []).map(labelOf);

describe("decodeDecisionStream — the prelude (ADR-QD-097)", () => {
  const data = (evaluationId: string, at = 1): string =>
    Result.getOrElse(
      encodeStoredRecordString(
        new StoredRecord({
          environment: "Server",
          record: new ObligationRecord({ evaluationId, at, outcome: "Discharged", obligationIds: ["o"] }),
        }),
      ),
      () => assert.fail(`${evaluationId} did not encode`),
    );
  const backlog = (evaluationId: string, at = 1): ReceivedFrame => ({ event: "backlog", data: data(evaluationId, at) });
  const message = (evaluationId: string, at = 1): ReceivedFrame => ({ event: "message", data: data(evaluationId, at) });
  const synced = (n: number): ReceivedFrame => ({ event: "synced", data: `{"backlog":${n}}` });

  const ids = (records: ReadonlyArray<StoredRecord> | undefined) => (records ?? []).map((r) => r.record.evaluationId);

  /** A `decodeRecord` over the codec that also remembers every data it was offered. */
  const recording = () => {
    const offered: Array<string> = [];
    const decodeRecord = (data: string) => Effect.flatMap(Effect.sync(() => offered.push(data)), () => fromCodec(data));
    return { offered, decodeRecord };
  };

  /** One read of a finite frame list: its backlog (absent stays absent) and every live record. */
  const readAll = (
    frames: ReadonlyArray<ReceivedFrame>,
    decodeRecord: (data: string) => Effect.Effect<Option.Option<StoredRecord>> = fromCodec,
  ) =>
    Effect.scoped(
      Effect.gen(function* () {
        const read = yield* decodeDecisionStream(Stream.fromIterable(frames), { decodeRecord });
        const live = Array.from(yield* Stream.runCollect(read.live));
        return { hasBacklog: "backlog" in read, backlog: read.backlog, live };
      }),
    );

  /** One read of frames that never end: they are queued up front, and nothing more arrives. */
  const readOpen = <A>(
    frames: ReadonlyArray<ReceivedFrame>,
    syncTimeout: Duration.Input | undefined,
    use: (read: DecisionStreamRead) => Effect.Effect<A>,
  ) =>
    Effect.scoped(
      Effect.gen(function* () {
        const queue = yield* Queue.unbounded<ReceivedFrame>();
        for (const frame of frames) Queue.offerUnsafe(queue, frame);
        const read = yield* decodeDecisionStream(Stream.fromQueue(queue), {
          decodeRecord: fromCodec,
          ...(syncTimeout === undefined ? {} : { syncTimeout }),
        });
        return yield* use(read);
      }),
    );

  /** Whether the read had a backlog, and its first `count` live records. */
  const firstLive = (count: number) => (read: DecisionStreamRead) =>
    Effect.map(Stream.runCollect(Stream.take(read.live, count)), (live) => ({
      hasBacklog: "backlog" in read,
      live: Array.from(live),
    }));

  it.effect("a prelude becomes the backlog, presented in storedRecordOrder whatever order it arrived in", () =>
    Effect.gen(function* () {
      const got = yield* readAll([backlog("late", 300), backlog("early", 100), synced(2), message("live", 400)]);
      assert.deepStrictEqual(ids(got.backlog), ["early", "late"]);
      assert.deepStrictEqual(ids(got.live), ["live"]);
    }));

  it.effect("synced with no backlog frames is an empty backlog, not an absent one (BEH-QD-203)", () =>
    Effect.gen(function* () {
      const got = yield* readAll([synced(0), message("live")]);
      assert.isTrue(got.hasBacklog);
      assert.deepStrictEqual(got.backlog, []);
      assert.deepStrictEqual(ids(got.live), ["live"]);
    }));

  it.effect("a message before synced is live, not backlog, and the wait for the prelude continues", () =>
    Effect.gen(function* () {
      const got = yield* readAll([message("early"), backlog("past"), synced(1), message("late")]);
      assert.deepStrictEqual(ids(got.backlog), ["past"]);
      assert.deepStrictEqual(ids(got.live), ["early", "late"]);
    }));

  it.effect("frames in the same chunk as synced start the live half in order; a later synced is skipped", () =>
    Effect.gen(function* () {
      const { offered, decodeRecord } = recording();
      const frames = [backlog("b1"), synced(1), message("m1"), message("m2"), synced(0), backlog("again"), message("m3")];
      const got = yield* readAll(frames, decodeRecord);
      assert.deepStrictEqual(ids(got.backlog), ["b1"]);
      assert.deepStrictEqual(ids(got.live), ["m1", "m2", "again", "m3"]);
      // Skipped, not offered and refused: no `synced` reaches decodeRecord.
      assert.deepStrictEqual(offered, frames.filter((f) => f.event !== "synced").map((f) => f.data));
    }));

  it.effect("a stream that ends before a prelude leaves the backlog absent and delivers its frames live", () =>
    Effect.gen(function* () {
      const { offered, decodeRecord } = recording();
      const frames = [backlog("partial"), message("first")];
      const got = yield* readAll(frames, decodeRecord);
      assert.isFalse(got.hasBacklog);
      assert.deepStrictEqual(ids(got.live), ["partial", "first"]);
      // Exactly the frames that arrived, each once: the live half starts with nothing else.
      assert.deepStrictEqual(offered, frames.map((f) => f.data));
    }));

  it.effect("synced's count is not read: a count that disagrees changes nothing (ARCH-28)", () =>
    Effect.gen(function* () {
      const got = yield* readAll([backlog("only"), synced(7), synced(-1)]);
      assert.deepStrictEqual(ids(got.backlog), ["only"]);
      assert.deepStrictEqual(got.live, []);
    }));

  it.effect("decodeRecord's None drops only that frame, in the backlog and on the live half", () =>
    Effect.gen(function* () {
      const asked: Array<string> = [];
      const got = yield* readAll(
        [
          { event: "backlog", data: "}{ not json" },
          backlog("kept"),
          synced(2),
          { event: "message", data: "[]" },
          message("live"),
        ],
        (data) => Effect.flatMap(Effect.sync(() => asked.push(data)), () => fromCodec(data)),
      );
      assert.deepStrictEqual(ids(got.backlog), ["kept"]);
      assert.deepStrictEqual(ids(got.live), ["live"]);
      // Every record frame is offered once; `synced` never is.
      assert.deepStrictEqual(asked.length, 4);
      assert.isFalse(asked.some((d) => d.startsWith('{"backlog"')));
    }));

  it.effect("no synced within syncTimeout: the backlog is absent and the frames seen arrive live, in order", () =>
    Effect.gen(function* () {
      const reading = yield* Effect.forkChild(
        readOpen([backlog("partial"), message("first"), message("second")], "1 second", firstLive(3)),
        { startImmediately: true },
      );
      yield* TestClock.adjust("999 millis");
      assert.isUndefined(reading.pollUnsafe());
      yield* TestClock.adjust("1 millis");
      const got = yield* Fiber.join(reading);
      assert.isFalse(got.hasBacklog);
      assert.deepStrictEqual(ids(got.live), ["partial", "first", "second"]);
    }));

  it.effect("a silent server: after syncTimeout the backlog is absent and the read still answers", () =>
    Effect.gen(function* () {
      const reading = yield* Effect.forkChild(
        readOpen([], "500 millis", (read) => Effect.succeed("backlog" in read)),
        { startImmediately: true },
      );
      yield* TestClock.adjust("499 millis");
      assert.isUndefined(reading.pollUnsafe());
      yield* TestClock.adjust("1 millis");
      assert.isFalse(yield* Fiber.join(reading));
    }));

  it.effect("the default syncTimeout is two seconds", () =>
    Effect.gen(function* () {
      const reading = yield* Effect.forkChild(
        readOpen([], undefined, (read) => Effect.succeed("backlog" in read)),
        { startImmediately: true },
      );
      yield* TestClock.adjust("1999 millis");
      assert.isUndefined(reading.pollUnsafe());
      yield* TestClock.adjust("1 millis");
      assert.isFalse(yield* Fiber.join(reading));
    }));

  it.effect("a prelude that arrives before syncTimeout ends the wait at once, and the live half keeps reading", () =>
    Effect.gen(function* () {
      const got = yield* readOpen([backlog("b"), synced(1), message("m")], "1 second", firstLive(1));
      assert.isTrue(got.hasBacklog);
      assert.deepStrictEqual(ids(got.live), ["m"]);
    }));

  it.effect("a read opens the qadi.decisionStream.decode span", () =>
    Effect.gen(function* () {
      const spans: Array<Tracer.Span> = [];
      yield* readAll([synced(0)]).pipe(Effect.provide(collectingTracer(spans)));
      assert.include(
        spans.map((span) => span.name),
        "qadi.decisionStream.decode",
      );
    }));

  describe("the live half is bounded by capacity, the prelude never", () => {
    const LAG = "the reader kept more than capacity live frames";
    const UNREFUSED = "a bad capacity was not refused at the call";

    // Each options object is a variable, not a literal at the call: the options are
    // named by `capacity` whether or not the reader accepts it.
    const readCapped = (frames: ReadonlyArray<ReceivedFrame>, capacity: number) =>
      Effect.scoped(
        Effect.gen(function* () {
          const options = { decodeRecord: fromCodec, capacity };
          const read = yield* decodeDecisionStream(Stream.fromIterable(frames), options);
          const live = Array.from(yield* Stream.runCollect(read.live));
          return { hasBacklog: "backlog" in read, backlog: read.backlog, live };
        }),
      );

    const readCappedOpen = <A>(
      frames: ReadonlyArray<ReceivedFrame>,
      capacity: number,
      syncTimeout: Duration.Input,
      use: (read: DecisionStreamRead) => Effect.Effect<A>,
    ) =>
      Effect.scoped(
        Effect.gen(function* () {
          const queue = yield* Queue.unbounded<ReceivedFrame>();
          for (const frame of frames) Queue.offerUnsafe(queue, frame);
          const options = { decodeRecord: fromCodec, capacity, syncTimeout };
          const read = yield* decodeDecisionStream(Stream.fromQueue(queue), options);
          return yield* use(read);
        }),
      );

    it.effect("a reader that has not pulled live keeps only the newest capacity live frames", () =>
      Effect.gen(function* () {
        const got = yield* readCapped(
          [synced(0), message("m1"), message("m2"), message("m3"), message("m4"), message("m5")],
          3,
        );
        assert.deepStrictEqual(ids(got.live), ["m3", "m4", "m5"], LAG);
        assert.deepStrictEqual(got.backlog, []);
      }));

    it.effect(
      "frames arriving one at a time to a reader that never pulls live are drained, and it keeps only the newest capacity",
      () =>
        Effect.scoped(
          Effect.gen(function* () {
            const source = yield* Queue.unbounded<ReceivedFrame, Cause.Done>();
            Queue.offerUnsafe(source, synced(0));
            const options = { decodeRecord: fromCodec, capacity: 3 };
            const read = yield* decodeDecisionStream(Stream.fromQueue(source), options);
            for (let i = 0; i < 50; i++) {
              Queue.offerUnsafe(source, message(`m${i}`, i));
              yield* Effect.yieldNow;
            }
            assert.strictEqual(Queue.sizeUnsafe(source), 0, "the reader left frames in its source");
            Queue.endUnsafe(source);
            const live = Array.from(yield* Stream.runCollect(read.live));
            assert.deepStrictEqual(ids(live), ["m47", "m48", "m49"], LAG);
          }),
        ));

    it.effect(
      "more than capacity messages before synced: the live half keeps the newest capacity and no backlog frame is evicted",
      () =>
        Effect.gen(function* () {
          const got = yield* readCapped(
            [
              message("m1"),
              backlog("b1", 10),
              message("m2"),
              message("m3"),
              backlog("b2", 20),
              message("m4"),
              message("m5"),
              synced(2),
            ],
            3,
          );
          assert.deepStrictEqual(ids(got.backlog), ["b1", "b2"]);
          assert.deepStrictEqual(ids(got.live), ["m3", "m4", "m5"], LAG);
        }));

    it.effect(
      "more than capacity frames before syncTimeout: the backlog is absent and the live half keeps the newest capacity",
      () =>
        Effect.gen(function* () {
          const reading = yield* Effect.forkChild(
            readCappedOpen(
              [backlog("partial"), message("m1"), message("m2"), message("m3"), message("m4"), message("m5")],
              3,
              "1 second",
              firstLive(3),
            ),
            { startImmediately: true },
          );
          yield* TestClock.adjust("999 millis");
          assert.isUndefined(reading.pollUnsafe());
          yield* TestClock.adjust("1 millis");
          const got = yield* Fiber.join(reading);
          assert.isFalse(got.hasBacklog);
          assert.deepStrictEqual(ids(got.live), ["m3", "m4", "m5"], LAG);
        }));

    for (const capacity of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      it(`capacity ${capacity} is refused at the call, before anything runs`, () => {
        const options = { decodeRecord: fromCodec, capacity };
        assert.throws(
          () => decodeDecisionStream(Stream.empty, options),
          `decodeDecisionStream: capacity must be a positive integer, got ${capacity}`,
          undefined,
          UNREFUSED,
        );
      });
    }

    it("a refused capacity says why zero is refused", () => {
      assert.throws(
        () => decodeDecisionStream(Stream.empty, { decodeRecord: fromCodec, capacity: 0 }),
        /zero is refused because a sliding queue of zero keeps nothing, and a reader of zero would silently stream nothing/,
        undefined,
        UNREFUSED,
      );
    });

    for (const syncTimeout of [
      Number.POSITIVE_INFINITY,
      Number.NaN,
      -1,
      "Infinity",
      "-1 millis",
      Duration.infinity,
    ] satisfies ReadonlyArray<Duration.Input>) {
      it(`syncTimeout ${String(syncTimeout)} is refused at the call, before anything runs`, () => {
        assert.throws(
          () => decodeDecisionStream(Stream.empty, { decodeRecord: fromCodec, syncTimeout }),
          `decodeDecisionStream: syncTimeout must be a finite, non-negative duration, got ${String(syncTimeout)}`,
          undefined,
          "a bad syncTimeout was not refused at the call",
        );
      });
    }

    it("a zero syncTimeout and an omitted one are accepted at the call", () => {
      assert.doesNotThrow(() => decodeDecisionStream(Stream.empty, { decodeRecord: fromCodec, syncTimeout: 0 }));
      assert.doesNotThrow(() => decodeDecisionStream(Stream.empty, { decodeRecord: fromCodec }));
    });

    it.effect("a zero syncTimeout still reads the prelude the frames already hold", () =>
      Effect.gen(function* () {
        const reading = yield* Effect.forkChild(
          readCappedOpen(
            [backlog("b1", 1), synced(1), message("m1")],
            3,
            "0 millis",
            (read) => Effect.succeed({ hasBacklog: "backlog" in read, backlog: read.backlog }),
          ),
          { startImmediately: true },
        );
        yield* TestClock.adjust("1 millis");
        const got = yield* Fiber.join(reading);
        assert.isTrue(got.hasBacklog, "the timeout fired before the frames already there were read");
        assert.deepStrictEqual(ids(got.backlog), ["b1"]);
      }));

    it.effect("a read lets the frames of its prelude go once it is read, while the frames upstream keep running", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const source = yield* Queue.unbounded<ReceivedFrame, Cause.Done>();
          const prelude: Array<WeakRef<ReceivedFrame>> = [];
          const offerPrelude = (): void => {
            // The message is live, so the live half keeps it on purpose: only the backlog and `synced` are tracked.
            for (const frame of [backlog("b1", 1), synced(1)]) {
              prelude.push(new WeakRef(frame));
              Queue.offerUnsafe(source, frame);
            }
            Queue.offerUnsafe(source, message("m1", 2));
          };
          offerPrelude();
          const read = yield* decodeDecisionStream(Stream.fromQueue(source), { decodeRecord: fromCodec, capacity: 3 });
          assert.deepStrictEqual(ids(read.backlog), ["b1"]);
          yield* Effect.promise(() => collect());
          assert.deepStrictEqual(
            prelude.map((ref) => ref.deref() === undefined),
            [true, true],
            "the read kept the frames of a prelude it had already read",
          );
        }),
      ));

    it.effect("a prelude larger than capacity, in one chunk, arrives whole, and the live half after it is intact", () =>
      Effect.gen(function* () {
        const got = yield* readCapped(
          [backlog("b1", 1), backlog("b2", 2), backlog("b3", 3), backlog("b4", 4), backlog("b5", 5), synced(5), message("m1"), message("m2")],
          3,
        );
        assert.deepStrictEqual(ids(got.backlog), ["b1", "b2", "b3", "b4", "b5"], "the backlog was truncated");
        assert.deepStrictEqual(ids(got.live), ["m1", "m2"]);
      }));

    it.effect(
      "a prelude larger than capacity, in one chunk with more than capacity live frames after synced, keeps synced and the whole backlog",
      () =>
        Effect.gen(function* () {
          const got = yield* readCapped(
            [
              backlog("b1", 1),
              backlog("b2", 2),
              backlog("b3", 3),
              backlog("b4", 4),
              backlog("b5", 5),
              synced(5),
              message("m1"),
              message("m2"),
              message("m3"),
              message("m4"),
              message("m5"),
            ],
            3,
          );
          assert.isTrue(got.hasBacklog, "synced was evicted: the backlog is absent");
          assert.deepStrictEqual(ids(got.backlog), ["b1", "b2", "b3", "b4", "b5"], "the backlog was truncated");
          assert.strictEqual(ids(got.live).at(-1), "m5");
        }));

    it("capacity 1 and an absent capacity are accepted at the call", () => {
      const options = { decodeRecord: fromCodec, capacity: 1 };
      assert.doesNotThrow(() => decodeDecisionStream(Stream.empty, options));
      assert.doesNotThrow(() => decodeDecisionStream(Stream.empty, { decodeRecord: fromCodec }));
    });

    it.effect("exactly capacity live frames are all kept", () =>
      Effect.gen(function* () {
        const got = yield* readCapped([synced(0), message("m1"), message("m2"), message("m3")], 3);
        assert.deepStrictEqual(ids(got.live), ["m1", "m2", "m3"], LAG);
      }));

    it.effect("capacity plus one live frames: the oldest is dropped", () =>
      Effect.gen(function* () {
        const got = yield* readCapped([synced(0), message("m1"), message("m2"), message("m3"), message("m4")], 3);
        assert.deepStrictEqual(ids(got.live), ["m2", "m3", "m4"], LAG);
      }));

    it.effect("capacity 1 keeps only the newest live frame", () =>
      Effect.gen(function* () {
        const got = yield* readCapped([synced(0), message("m1"), message("m2"), message("m3")], 1);
        assert.deepStrictEqual(ids(got.live), ["m3"], LAG);
      }));

    it.effect("an absent capacity keeps the newest DEFAULT_LOG_CAPACITY live frames", () =>
      Effect.gen(function* () {
        const count = DEFAULT_LOG_CAPACITY + 1;
        const messages = Array.from({ length: count }, (_, i) => message(`m${i + 1}`, i + 1));
        const got = yield* readAll([synced(0), ...messages]);
        const live = ids(got.live);
        assert.strictEqual(live.length, DEFAULT_LOG_CAPACITY, LAG);
        assert.strictEqual(live[0], "m2");
        assert.strictEqual(live.at(-1), `m${count}`);
      }));

    it.effect("a reconnect's synced on the live half takes a slot before it is skipped", () =>
      Effect.gen(function* () {
        const got = yield* readCapped(
          [synced(0), message("m1"), message("m2"), backlog("r1", 10), synced(1), message("m3"), message("m4")],
          3,
        );
        assert.deepStrictEqual(ids(got.live), ["m3", "m4"], LAG);
      }));

    it.effect("a reconnect's backlog frames arrive live, bounded with the rest", () =>
      Effect.gen(function* () {
        const got = yield* readCapped(
          [synced(0), backlog("r1", 10), backlog("r2", 20), synced(2), message("m1")],
          4,
        );
        assert.deepStrictEqual(ids(got.live), ["r1", "r2", "m1"], LAG);
        assert.deepStrictEqual(got.backlog, []);
      }));

    it.effect("frames that end before synced: the backlog is absent and the newest capacity frames are live", () =>
      Effect.gen(function* () {
        const got = yield* readCapped(
          [backlog("b1", 1), message("m1"), message("m2"), message("m3"), backlog("b2", 2)],
          3,
        );
        assert.isFalse(got.hasBacklog);
        assert.deepStrictEqual(ids(got.live), ["m2", "m3", "b2"], LAG);
      }));

    it.effect("synced last in its chunk: the live half is the held messages, then what follows", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const source = yield* Queue.unbounded<ReceivedFrame, Cause.Done>();
          Queue.offerAllUnsafe(source, [backlog("b1", 1), message("m1"), synced(1)]);
          const options = { decodeRecord: fromCodec, capacity: 3 };
          const read = yield* decodeDecisionStream(Stream.fromQueue(source), options);
          Queue.offerUnsafe(source, message("m2"));
          Queue.endUnsafe(source);
          assert.deepStrictEqual(ids(read.backlog), ["b1"]);
          assert.deepStrictEqual(ids(Array.from(yield* Stream.runCollect(read.live))), ["m1", "m2"]);
        }),
      ));

    it.effect("a prelude over several chunks is read whole before the live half starts", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const source = yield* Queue.unbounded<ReceivedFrame, Cause.Done>();
          const options = { decodeRecord: fromCodec, capacity: 3 };
          const reading = yield* Effect.forkChild(decodeDecisionStream(Stream.fromQueue(source), options), {
            startImmediately: true,
          });
          Queue.offerUnsafe(source, backlog("b1", 1));
          yield* Effect.yieldNow;
          Queue.offerUnsafe(source, backlog("b2", 2));
          yield* Effect.yieldNow;
          Queue.offerAllUnsafe(source, [backlog("b3", 3), synced(3), message("m1")]);
          const read = yield* Fiber.join(reading);
          assert.deepStrictEqual(ids(read.backlog), ["b1", "b2", "b3"]);
          Queue.endUnsafe(source);
          assert.deepStrictEqual(ids(Array.from(yield* Stream.runCollect(read.live))), ["m1"]);
        }),
      ));

    it.effect("synced ends the wait at once: the read completes with the clock unmoved", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const source = yield* Queue.unbounded<ReceivedFrame, Cause.Done>();
          Queue.offerUnsafe(source, synced(0));
          const options = { decodeRecord: fromCodec, capacity: 3 };
          const reading = yield* Effect.forkChild(decodeDecisionStream(Stream.fromQueue(source), options), {
            startImmediately: true,
          });
          yield* Effect.yieldNow;
          assert.isDefined(reading.pollUnsafe(), "the read was still waiting on the clock");
          const read = yield* Fiber.join(reading);
          assert.isTrue("backlog" in read);
        }),
      ));

    it.effect("a timeout interrupts no read of the frames: nothing taken is lost, and the next frame is live", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const source = yield* Queue.unbounded<ReceivedFrame, Cause.Done>();
          Queue.offerAllUnsafe(source, [backlog("b1", 1), message("m1")]);
          const options = { decodeRecord: fromCodec, capacity: 3, syncTimeout: "1 second" } as const;
          const reading = yield* Effect.forkChild(decodeDecisionStream(Stream.fromQueue(source), options), {
            startImmediately: true,
          });
          yield* TestClock.adjust("1 second");
          const read = yield* Fiber.join(reading);
          assert.isFalse("backlog" in read);
          Queue.offerUnsafe(source, message("m2"));
          Queue.endUnsafe(source);
          assert.deepStrictEqual(ids(Array.from(yield* Stream.runCollect(read.live))), ["b1", "m1", "m2"]);
        }),
      ));
  });

  describe("syncTimeout never interrupts the frames' upstream", () => {
    const syncTimeout: Duration.Input = "10 millis";

    /** Reads `frames` past a timeout that fires while an upstream effect is in flight: the backlog's presence and how `live` ended. */
    const readAcrossTimeout = (frames: Stream.Stream<ReceivedFrame>) =>
      Effect.scoped(
        Effect.gen(function* () {
          const options = { decodeRecord: fromCodec, capacity: 5, syncTimeout };
          const reading = yield* Effect.forkChild(
            Effect.flatMap(decodeDecisionStream(frames, options), (read) =>
              Effect.map(Effect.exit(Stream.runCollect(read.live)), (live) => ({ hasBacklog: "backlog" in read, live }))),
            { startImmediately: true },
          );
          yield* TestClock.adjust(syncTimeout);
          yield* TestClock.adjust("100 millis");
          return yield* Fiber.join(reading);
        }),
      );

    it.effect("a Stream.unwrap source still opening when syncTimeout elapses is opened once", () =>
      Effect.gen(function* () {
        let opened = 0;
        const frames = Stream.unwrap(
          Effect.map(
            Effect.andThen(
              Effect.sync(() => {
                opened += 1;
              }),
              Effect.sleep("50 millis"),
            ),
            () => Stream.fromIterable([message("m1"), message("m2")]),
          ),
        );
        const got = yield* readAcrossTimeout(frames);
        assert.strictEqual(opened, 1, "the timeout opened the source again");
        assert.isFalse(got.hasBacklog);
        assert.isTrue(Exit.isSuccess(got.live), "the live half ended interrupted");
        if (Exit.isSuccess(got.live)) assert.deepStrictEqual(ids(Array.from(got.live.value)), ["m1", "m2"]);
      }));

    it.effect("a concurrent stage with a slow element across syncTimeout delivers every record live", () =>
      Effect.gen(function* () {
        const slow = message("m2");
        const frames = Stream.fromIterable([message("m1"), slow, message("m3"), message("m4"), message("m5")]).pipe(
          Stream.mapEffect((frame) => (frame === slow ? Effect.as(Effect.sleep("50 millis"), frame) : Effect.succeed(frame)), {
            concurrency: 2,
          }),
        );
        const got = yield* readAcrossTimeout(frames);
        assert.isFalse(got.hasBacklog);
        assert.isTrue(Exit.isSuccess(got.live), "the live half ended interrupted");
        if (Exit.isSuccess(got.live)) assert.deepStrictEqual(ids(Array.from(got.live.value)), ["m1", "m2", "m3", "m4", "m5"]);
      }));

    it.effect("frames that die after synced end the live half with that defect", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const frames = Stream.concat(Stream.fromIterable([synced(0), message("m1")]), Stream.die("the transport broke"));
          const read = yield* decodeDecisionStream(frames, { decodeRecord: fromCodec });
          const live = yield* Effect.exit(Stream.runCollect(read.live));
          assert.isTrue(Exit.isFailure(live), "the live half ended as if the frames had");
          if (Exit.isFailure(live)) assert.strictEqual(Cause.squash(live.cause), "the transport broke");
        }),
      ));

    it.effect("frames that die before synced end the wait: the read succeeds with no backlog, and the live half ends with that defect", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const frames = Stream.concat(Stream.fromIterable([backlog("b1"), message("m1")]), Stream.die("the transport broke"));
          const read = yield* decodeDecisionStream(frames, { decodeRecord: fromCodec });
          assert.isFalse("backlog" in read, "a prelude that never completed was returned as a backlog");
          const live = yield* Effect.exit(Stream.runCollect(read.live));
          assert.isTrue(Exit.isFailure(live), "the live half ended as if the frames had");
          if (Exit.isFailure(live)) assert.strictEqual(Cause.squash(live.cause), "the transport broke");
        }),
      ));
  });
});

describe("makeHeld, the frames held while waiting for synced", () => {
  const frame = (event: ReceivedFrame["event"], data: string): ReceivedFrame => ({ event, data });
  const m = (data: string) => frame("message", data);
  const b = (data: string) => frame("backlog", data);

  /** Every frame held in turn: the data of what is held after the last. */
  const held = (capacity: number, frames: ReadonlyArray<ReceivedFrame>): ReadonlyArray<string> => {
    const early = makeHeld(capacity);
    for (const next of frames) early.hold(next);
    return early.frames().map((f) => f.data);
  };

  it("under capacity every frame is held, in arrival order", () => {
    assert.deepStrictEqual(held(3, [m("m1"), b("b1"), m("m2")]), ["m1", "b1", "m2"]);
  });

  it("exactly capacity messages are all held", () => {
    assert.deepStrictEqual(held(2, [m("m1"), m("m2")]), ["m1", "m2"]);
  });

  it("one message over capacity drops the oldest message and keeps every backlog frame", () => {
    assert.deepStrictEqual(held(2, [b("b1"), m("m1"), b("b2"), m("m2"), m("m3")]), ["b1", "b2", "m2", "m3"]);
  });

  it("the oldest message goes wherever it sits among backlog frames", () => {
    assert.deepStrictEqual(held(2, [m("m1"), b("b1"), m("m2"), b("b2"), m("m3")]), ["b1", "m2", "b2", "m3"]);
  });

  it("capacity 1 holds only the newest message", () => {
    assert.deepStrictEqual(held(1, [m("m1"), m("m2"), m("m3")]), ["m3"]);
  });

  it("a release lets every held frame go, and what is held after it starts afresh", () => {
    const early = makeHeld(2);
    for (const next of [b("b1"), m("m1"), m("m2"), m("m3")]) early.hold(next);
    early.release();
    assert.deepStrictEqual(early.frames(), []);
    for (const next of [m("m4"), b("b2"), m("m5"), m("m6")]) early.hold(next);
    assert.deepStrictEqual(early.frames().map((f) => f.data), ["b2", "m5", "m6"]);
  });

  it("backlog frames alone are never evicted, however many", () => {
    assert.deepStrictEqual(
      held(1, [b("b1"), b("b2"), b("b3"), b("b4"), b("b5")]),
      ["b1", "b2", "b3", "b4", "b5"],
    );
  });

  it("100,000 backlog frames and capacity + 1000 messages are held in linear steps", () => {
    let reads = 0;
    // Each read of a frame's event is one step of the hold.
    const counted = (event: ReceivedFrame["event"], data: string): ReceivedFrame => ({
      get event() {
        reads += 1;
        return event;
      },
      data,
    });
    const capacity = 500;
    const backlogFrames = 100_000;
    const messageFrames = capacity + 1000;
    const early = makeHeld(capacity);
    for (let i = 0; i < backlogFrames; i += 1) early.hold(counted("backlog", `b${i}`));
    for (let i = 0; i < messageFrames; i += 1) early.hold(counted("message", `m${i}`));
    const kept = early.frames();
    assert.isAtMost(reads, 2 * (backlogFrames + messageFrames), "holding frames took more than linear steps");
    assert.strictEqual(kept.length, backlogFrames + capacity);
    assert.strictEqual(kept[backlogFrames - 1]?.data, `b${backlogFrames - 1}`);
    assert.strictEqual(kept[backlogFrames]?.data, `m${messageFrames - capacity}`);
    assert.strictEqual(kept.at(-1)?.data, `m${messageFrames - 1}`);
  });
});

/** One arrival in a generated log: what it is, when it says it was decided, and who made it. */
interface Arrival {
  /** `refused` is a record the codec cannot encode: it is retained, and never framed. */
  readonly kind: "obligation" | "refused";
  readonly at: number;
  readonly edge: boolean;
}

const arrivalRecord = (arrival: Arrival, index: number): SinkRecord => {
  const evaluationId = `r${index}`;
  return arrival.kind === "obligation"
    ? new ObligationRecord({ evaluationId, at: arrival.at, outcome: "Discharged", obligationIds: ["o"] })
    : new DecisionRecord({
      evaluationId,
      at: arrival.at,
      subjectId: makeSubjectId("alice"),
      policy: hasPermission(permission("devtools", "read")),
      // A `Set` has no JSON form: the codec refuses the record (`Opaque`).
      resource: { tags: new Set(["x"]) },
      outcome: new Decided({
        decision: new Allow({
          evaluationId,
          subjectId: makeSubjectId("alice"),
          durationMillis: 1,
          trace: { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
        }),
      }),
    });
};

/**
 * A generated log: 0–40 arrivals whose `at` is any integer or unknown (`NaN`)
 * and independent of arrival order, some from the Edge, some the codec refuses,
 * kept by a log whose capacity may evict the oldest.
 */
const generatedLog = fc.record({
  arrivals: fc.array(
    fc.record({
      kind: fc.constantFrom<Arrival["kind"]>("obligation", "obligation", "refused"),
      at: fc.oneof(fc.integer(), fc.constant(Number.NaN)),
      edge: fc.boolean(),
    }),
    { maxLength: 40 },
  ),
  capacity: fc.integer({ min: 1, max: 48 }),
});

/**
 * The log, filled, and read as `readEntries` presents it — backlog in
 * `storedRecordOrder`, which is what a writer must not send in — with the live
 * half ended, so every frame stream here is finite and nothing waits on a clock.
 */
const filled = (generated: typeof generatedLog extends fc.Arbitrary<infer A> ? A : never) =>
  Effect.gen(function* () {
    const log = yield* makeDecisionLog({ environment: "Server", capacity: generated.capacity });
    yield* Effect.forEach(
      generated.arrivals,
      (arrival, index) => log.ingest(arrivalRecord(arrival, index), arrival.edge ? "Edge" : undefined),
      { discard: true },
    );
    const finite: Pick<DecisionLog, "readEntries"> = {
      readEntries: (after) => Effect.map(log.readEntries(after), (read) => ({ ...read, live: Stream.empty })),
    };
    // What a reader is owed: every retained record the codec can encode, in `storedRecordOrder`.
    const owed = (yield* log.snapshot).filter((record) => Result.isSuccess(encodeStoredRecordString(record)));
    return { finite, owed };
  });

const preludeOf = (log: Pick<DecisionLog, "readEntries">, after?: string) =>
  Effect.map(
    Stream.runCollect(
      Stream.takeUntil(encodeDecisionStream(log, { after, encodeRecord: viaCodec }), (f) => f.event === "synced"),
    ),
    (frames): ReadonlyArray<DecisionStreamFrame> => Array.from(frames),
  );

/** Frames as one reader would receive them, read back. */
const decodeAll = (frames: ReadonlyArray<ReceivedFrame>) =>
  Effect.scoped(
    Effect.gen(function* () {
      const read = yield* decodeDecisionStream(Stream.fromIterable(frames), { decodeRecord: fromCodec });
      return { backlog: read.backlog, live: Array.from(yield* Stream.runCollect(read.live)) };
    }),
  );

describe("the order, written and read back (ARCH-60)", () => {
  it.effect("round trip: decode(encode(log)) is the log's retained, encodable records in storedRecordOrder", () =>
    Effect.promise(() =>
      fc.assert(
        fc.asyncProperty(generatedLog, (generated) =>
          Effect.runPromise(
            Effect.gen(function* () {
              const { finite, owed } = yield* filled(generated);
              const prelude = yield* preludeOf(finite);
              const last = prelude.at(-1);
              // `synced`'s count is the backlog frames actually sent (the writer's law
              // the reader does not check, ADR-QD-097).
              assert.deepStrictEqual(last, { event: "synced", data: `{"backlog":${prelude.length - 1}}` });
              assert.strictEqual(prelude.length - 1, owed.length);

              const read = yield* decodeAll(prelude);
              assert.deepStrictEqual(labels(read.backlog), labels(owed));
              assert.deepStrictEqual(read.live, []);
            }),
          )),
        { numRuns: 100, seed: 12_021 },
      )));

  it.effect("resume: a reconnect after any record frame loses no retained record and repeats none", () =>
    Effect.promise(() =>
      fc.assert(
        fc.asyncProperty(generatedLog, (generated) =>
          Effect.runPromise(
            Effect.gen(function* () {
              const { finite, owed } = yield* filled(generated);
              const whole = yield* preludeOf(finite);
              for (const [index, cut] of whole.entries()) {
                if (cut.event === "synced") continue;
                // The connection drops after `cut`; the reader reconnects with its id as
                // `Last-Event-ID` and cannot tell the two connections' frames apart.
                const resumed = yield* preludeOf(finite, cut.id);
                const read = yield* decodeAll([...whole.slice(0, index + 1), ...resumed]);
                assert.deepStrictEqual(
                  labels(read.backlog),
                  labels(owed),
                  `cut after frame ${index + 1} of ${whole.length - 1}`,
                );
              }
            }),
          )),
        { numRuns: 100, seed: 12_022 },
      )));
});

describe("decodeDecisionStream — dropped records from frame ids (BEH-QD-911, INV-QD-470)", () => {
  const data = (evaluationId: string): string =>
    Result.getOrElse(
      encodeStoredRecordString(
        new StoredRecord({
          environment: "Server",
          record: new ObligationRecord({ evaluationId, at: 1, outcome: "Discharged", obligationIds: ["o"] }),
        }),
      ),
      () => assert.fail(`${evaluationId} did not encode`),
    );
  const record = (
    event: "backlog" | "message",
    id: string | undefined,
    connection?: number,
  ): ReceivedFrame => ({ event, data: data(`r-${id ?? "none"}`), id, connection });
  const synced: ReceivedFrame = { event: "synced", data: '{"backlog":0}' };
  const exact = (count: number) => GapCount.Exact({ count });

  /** Reads a finite frame list to its end, then what the read says was dropped and its cursor. */
  const dropped = (frames: ReadonlyArray<ReceivedFrame>, after?: string) =>
    Effect.scoped(
      Effect.gen(function* () {
        const read = yield* decodeDecisionStream(Stream.fromIterable(frames), { decodeRecord: fromCodec, after });
        yield* Stream.runDrain(read.live);
        return { dropped: yield* read.dropped, cursor: yield* read.cursor };
      }),
    );

  it.effect("ids e.1, e.2, e.5 on one connection: two lost to the server's queue", () =>
    Effect.gen(function* () {
      const got = yield* dropped([record("message", "7.1"), record("message", "7.2"), record("message", "7.5")]);
      assert.deepStrictEqual(got.dropped, { serverQueue: 2, disconnectGap: exact(0) });
    }));

  it.effect("backlog and message frames both advance the expected seq", () =>
    Effect.gen(function* () {
      const got = yield* dropped([
        record("backlog", "7.1"),
        record("backlog", "7.2"),
        synced,
        record("message", "7.3"),
        record("message", "7.4"),
      ]);
      assert.deepStrictEqual(got.dropped, NO_DROPS);
    }));

  it.effect("a gap across a change of connection is the disconnect gap, not the queue", () =>
    Effect.gen(function* () {
      const got = yield* dropped([record("message", "7.1", 0), record("message", "7.2", 0), record("message", "7.5", 1)]);
      assert.deepStrictEqual(got.dropped, { serverQueue: 0, disconnectGap: exact(2) });
    }));

  it.effect("a connection cut mid-prelude whose resume continues at the next seq counts nothing", () =>
    Effect.gen(function* () {
      const got = yield* dropped([
        record("backlog", "7.1", 0),
        record("backlog", "7.2", 0),
        record("backlog", "7.3", 1),
        synced,
        record("message", "7.4", 1),
      ]);
      assert.deepStrictEqual(got.dropped, NO_DROPS);
    }));

  it.effect("a change of epoch across connections is Unknown, never 0", () =>
    Effect.gen(function* () {
      const got = yield* dropped([record("message", "7.1", 0), record("message", "7.2", 0), record("backlog", "8.1", 1)]);
      assert.strictEqual(got.dropped.disconnectGap._tag, "Unknown");
    }));

  it.effect("Unknown absorbs a later exact gap", () =>
    Effect.gen(function* () {
      const got = yield* dropped([
        record("message", "7.1", 0),
        record("backlog", "8.1", 1),
        record("message", "8.4", 2),
      ]);
      assert.strictEqual(got.dropped.disconnectGap._tag, "Unknown");
    }));

  it.effect("after: the first record is measured against the resume cursor", () =>
    Effect.gen(function* () {
      assert.deepStrictEqual((yield* dropped([record("backlog", "7.6")], "7.3")).dropped.disconnectGap, exact(2));
      assert.deepStrictEqual((yield* dropped([record("backlog", "7.4")], "7.3")).dropped.disconnectGap, exact(0));
      assert.deepStrictEqual((yield* dropped([record("backlog", "7.6")])).dropped.disconnectGap, exact(0));
    }));

  it.effect("after from another epoch is Unknown, and so is text that is not a cursor", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* dropped([record("backlog", "7.6")], "6.3")).dropped.disconnectGap._tag, "Unknown");
      assert.strictEqual((yield* dropped([record("backlog", "7.6")], "garbage")).dropped.disconnectGap._tag, "Unknown");
      assert.strictEqual((yield* dropped([synced], "garbage")).dropped.disconnectGap._tag, "Unknown");
    }));

  it.effect("a frame id that is not a cursor is Unknown and never a crash", () =>
    Effect.gen(function* () {
      const got = yield* dropped([record("message", "7.1"), record("message", "garbage"), record("message", "7.9")]);
      assert.strictEqual(got.dropped.disconnectGap._tag, "Unknown");
      assert.strictEqual(got.cursor, "7.9");
    }));

  it.effect("frames without ids count nothing, and the gap stays as after decides", () =>
    Effect.gen(function* () {
      const frames = [record("message", undefined), record("message", undefined)];
      assert.deepStrictEqual((yield* dropped(frames)).dropped, NO_DROPS);
      assert.deepStrictEqual((yield* dropped(frames, "7.3")).dropped, NO_DROPS);
      assert.strictEqual((yield* dropped(frames, "garbage")).dropped.disconnectGap._tag, "Unknown");
    }));

  it.effect("cursor is the last record frame's id, and undefined before any", () =>
    Effect.gen(function* () {
      assert.strictEqual((yield* dropped([synced])).cursor, undefined);
      assert.strictEqual(
        (yield* dropped([record("backlog", "7.1"), synced, record("message", "7.2")])).cursor,
        "7.2",
      );
    }));

  it.effect("a backlog that evicted the reader's frames is still counted at arrival", () =>
    Effect.gen(function* () {
      const frames = [1, 2, 3, 4, 9].map((seq) => record("message", `7.${seq}`));
      const got = yield* Effect.scoped(
        Effect.gen(function* () {
          const read = yield* decodeDecisionStream(Stream.fromIterable(frames), { decodeRecord: fromCodec, capacity: 2 });
          yield* Stream.runDrain(read.live);
          return yield* read.dropped;
        }),
      );
      assert.strictEqual(got.serverQueue, 4);
    }));

  it.effect("decode(encode(log)) reports nothing dropped (the round trip holds)", () =>
    Effect.gen(function* () {
      const log = yield* makeDecisionLog({ environment: "Server" });
      yield* log.ingest(new ObligationRecord({ evaluationId: "a", at: 2, outcome: "Discharged", obligationIds: ["o"] }));
      yield* log.ingest(new ObligationRecord({ evaluationId: "b", at: 1, outcome: "Discharged", obligationIds: ["o"] }));
      const frames = Array.from(
        yield* Stream.runCollect(
          Stream.take(
            encodeDecisionStream(log, {
              encodeRecord: (stored) => Effect.succeed(Result.getSuccess(encodeStoredRecordString(stored))),
            }),
            3,
          ),
        ),
      );
      const got = yield* dropped(frames);
      assert.deepStrictEqual(got.dropped, NO_DROPS);
      assert.strictEqual(got.cursor, frames.find((frame) => frame.event === "backlog" && frame.id?.endsWith(".2"))?.id);
    }));
});
