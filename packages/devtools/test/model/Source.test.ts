/**
 * JOB 1 ledger — E1.1 … E1.7.
 *
 * The theme is that **every failure degrades one row and never the stream**. A
 * devtools panel is what you are looking at when something is already wrong, so
 * a panel that dies on a bad frame fails exactly when it is needed.
 *
 * No test here forks a fiber that could block forever: `Stream.take` is always
 * bounded by records the test itself supplies, and the one case that needs live
 * semantics ends the stream explicitly. That constraint is not stylistic —
 * blocking collectors turned the mutation gate from four minutes into three
 * hours once already (CCR-QD-065).
 */
import { assert, describe, it } from "@effect/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as TestClock from "effect/testing/TestClock";
import * as Result from "effect/Result";
import * as Stream from "effect/Stream";
import {
  DecodeRefusal,
  GapCount,
  NO_DROPS,
  encodeSinkRecordString,
  encodeStoredRecordString,
  makeDecisionLog,
  MAX_DECODE_DEPTH,
  WIRE_VERSIONS,
} from "@qadi/core";
import { DecisionStreamEvent } from "@qadi/core";
import type { DroppedRecords, StoredRecord } from "@qadi/core";
import { collectingLogger } from "@qadi/testing";
import {
  type DecisionEventSource,
  mergeSources,
  type Source,
  sourceFromEventSource,
  sourceFromRecords,
} from "../../src/model/Source.ts";
import { makeTimelineStore, runSource } from "../../src/model/TimelineStore.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";

/**
 * A fake `EventSource` whose frames are queued **before** the source is read.
 *
 * The first version of this file forked a collector, yielded once, and then
 * emitted. That hung every case here: the fork had not yet reached the point
 * where the adapter attaches its handlers, so each frame went to a no-op and
 * `take` waited forever. It is the exact failure this file's header warns
 * about, built by the person who wrote the warning.
 *
 * So nothing is timed. Frames are queued up front and flushed the moment the
 * adapter has attached **every** handler — the three decision events and the
 * error one — a point the fake can see, and which does not depend on the order
 * the adapter attaches them in. `read` then finds them already queued, and a
 * `synced` ends its wait with a backlog — every server since 0.10 sends one
 * (ADR-QD-097), so the helpers below that model a server queue one first.
 */
const fakeEventSource = () => {
  const handlers = new Map<DecisionStreamEvent, (data: string, lastEventId?: string) => void>();
  let onError: (() => void) | undefined;
  let closed = false;
  let failFirst = false;
  const pending: Array<
    { readonly event: DecisionStreamEvent; readonly data: string; readonly id?: string } | "error"
  > = [];

  const flush = () => {
    if (handlers.size < 3 || onError === undefined) return;
    if (failFirst) onError();
    for (const frame of pending) {
      if (frame === "error") onError();
      else handlers.get(frame.event)?.(frame.data, frame.id);
    }
    pending.length = 0;
  };

  const source: DecisionEventSource = {
    onEvent: (event, handler) => {
      handlers.set(event, handler);
      flush();
    },
    onError: (handler) => {
      onError = handler;
      flush();
    },
    close: () => {
      closed = true;
    },
  };

  return {
    open: () => source,
    /** Queues `message` frames — what a server sends live, after its prelude. */
    queue: (frames: ReadonlyArray<string>) => pending.push(...frames.map((data) => ({ event: "message" as const, data }))),
    /** Queues one frame of any event, with the `lastEventId` an `EventSource` would carry. */
    queueEvent: (event: DecisionStreamEvent, data: string, id?: string) =>
      pending.push(id === undefined ? { event, data } : { event, data, id }),
    /** Queues the end of a connection: the error `EventSource` reports before it reconnects. */
    queueError: () => pending.push("error"),
    /** Sends one frame now, as a server does after its prelude; before every handler is attached it queues it. */
    emit: (event: DecisionStreamEvent, data: string) => {
      if (handlers.size >= 3 && onError !== undefined) handlers.get(event)?.(data);
      else pending.push({ event, data });
    },
    queueFailure: () => {
      failFirst = true;
    },
    wasClosed: () => closed,
  };
};

/** Queues frames, runs the stream, and collects exactly `count` records. */
const collect = (
  fake: ReturnType<typeof fakeEventSource>,
  frames: ReadonlyArray<string>,
  count: number,
  options?: {
    readonly onMalformed?: (frame: string, refusal: DecodeRefusal) => void;
    readonly onDisconnect?: () => void;
    readonly failFirst?: boolean;
  },
) =>
  Effect.gen(function* () {
    const source = sourceFromEventSource({
      url: "/__decisions",
      open: fake.open,
      ...(options?.onMalformed === undefined ? {} : { onMalformed: options.onMalformed }),
      ...(options?.onDisconnect === undefined ? {} : { onDisconnect: options.onDisconnect }),
    });

    if (options?.failFirst === true) fake.queueFailure();
    // A current server's prelude, with nothing in it, so `read` returns at once.
    fake.queueEvent("synced", '{"backlog":0}');
    fake.queue(frames);

    // Bounded by `take`, and every call below queues at least `count` decodable
    // frames before this runs, so it terminates without waiting on anything.
    return yield* liveOf(source, count);
  });

/** One scoped read of `source`, and exactly `count` of its live records. */
const liveOf = (source: Source, count: number) =>
  Effect.scoped(
    Effect.flatMap(source.read, (read) =>
      Effect.map(Stream.runCollect(Stream.take(read.live, count)), (records) => Array.from(records))),
  );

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

/** A record as the frame data a current server emits: the stored-record envelope's text. */
const frameOf = (record: StoredRecord): string =>
  Result.match(encodeStoredRecordString(record), {
    onSuccess: (text) => text,
    onFailure: (error) => assert.fail(`refused: ${error.refusal._tag}`),
  });

/** Record JSON text inside an envelope, kept byte-for-byte: what a current server sends around it. */
const enveloped = (recordText: string, environment = "Server"): string =>
  `{"environment":${JSON.stringify(environment)},"record":${recordText}}`;

/** Reads one log annotation without an `as`. */
const annotationOf = (annotations: unknown, key: string): unknown =>
  typeof annotations === "object" && annotations !== null && key in annotations
    ? Object.entries(annotations).find(([k]) => k === key)?.[1]
    : undefined;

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

describe("sourceFromEventSource", () => {
  /** A source over `fake`, read once: its backlog (absent stays absent) and `count` live records. */
  const readOnce = (
    fake: ReturnType<typeof fakeEventSource>,
    count: number,
    options?: { readonly onMalformed?: (frame: string, refusal: DecodeRefusal) => void },
  ) =>
    Effect.scoped(
      Effect.gen(function* () {
        const source = sourceFromEventSource({ url: "/__decisions", open: fake.open, ...options });
        const read = yield* source.read;
        const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, count)));
        return { hasBacklog: "backlog" in read, backlog: read.backlog, live };
      }),
    );
  const ids = (records: ReadonlyArray<StoredRecord> | undefined) => (records ?? []).map((r) => r.record.evaluationId);

  describe("the prelude (ADR-QD-097)", () => {
    // The prelude's rules are `@qadi/core`'s `decodeDecisionStream` now (ARCH-60), and
    // tested in core's `DecisionStream.test.ts`, "decodeDecisionStream — the prelude":
    // - a prelude becomes the backlog in storedRecordOrder → "a prelude becomes the backlog, presented in …"
    // - synced with zero frames is an empty backlog → "synced with no backlog frames is an empty backlog, …"
    // - a message before synced is live → "a message before synced is live, not backlog, …"
    // - no prelude within syncTimeout, frames live → "no synced within syncTimeout: the backlog is absent …"
    // - a timeout keeps the backlog frames that arrived → the same test (its first frame is a backlog one)
    // - a reconnect's synced is ignored → "frames in the same chunk as synced start the live half …"
    // What stays here is the adapter's: it opens the connection, forwards `syncTimeout`, and
    // reports an undecodable frame through `onMalformed`.

    it.effect("opens the connection at once and hands syncTimeout to the decoder: a silent server's backlog is absent", () =>
      Effect.gen(function* () {
        const fake = fakeEventSource();
        let opened = false;
        const source = sourceFromEventSource({
          url: "/__decisions",
          syncTimeout: "500 millis",
          open: () => {
            opened = true;
            return fake.open();
          },
        });

        const reading = yield* Effect.forkChild(
          Effect.scoped(Effect.map(source.read, (read) => "backlog" in read)),
          { startImmediately: true },
        );
        assert.isTrue(opened);
        yield* TestClock.adjust("499 millis");
        assert.isUndefined(reading.pollUnsafe());
        yield* TestClock.adjust("1 millis");
        assert.isFalse(yield* Fiber.join(reading));
      }));

    it.effect("a backlog frame that does not decode is reported and left out of the backlog", () =>
      Effect.gen(function* () {
        const fake = fakeEventSource();
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        fake.queueEvent("backlog", "}{ not json");
        fake.queueEvent("backlog", frameOf(decisionRecord({ evaluationId: "kept" })));
        fake.queueEvent("synced", '{"backlog":2}');
        fake.queue([frameOf(decisionRecord({ evaluationId: "live" }))]);

        const got = yield* readOnce(fake, 1, { onMalformed: (frame, refusal) => reported.push([frame, refusal]) });
        assert.deepStrictEqual(ids(got.backlog), ["kept"]);
        assert.deepStrictEqual(reported, [["}{ not json", DecodeRefusal.NotJson()]]);
      }));
  });

  describe("a reader's live lag is bounded by capacity, its prelude never", () => {
    const LAG = "the reader kept more than capacity live frames";
    const UNREFUSED = "a bad capacity was not refused at construction";

    // `options` is a variable, so the call type-checks whether or not the source names `capacity` yet.
    const capped = (fake: ReturnType<typeof fakeEventSource>, capacity: number) => {
      const options = { url: "/__decisions", open: fake.open, capacity };
      return sourceFromEventSource(options);
    };
    const readCapped = (fake: ReturnType<typeof fakeEventSource>, count: number, capacity: number) =>
      Effect.scoped(
        Effect.gen(function* () {
          const read = yield* capped(fake, capacity).read;
          const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, count)));
          return { hasBacklog: "backlog" in read, backlog: read.backlog, live };
        }),
      );
    const record = (id: string, at: number) => frameOf(decisionRecord({ evaluationId: id, at }));

    it.effect("a reader that has not pulled live reads only the newest capacity records", () =>
      Effect.gen(function* () {
        const fake = fakeEventSource();
        fake.queueEvent("synced", '{"backlog":0}');
        fake.queue([record("m1", 1), record("m2", 2), record("m3", 3), record("m4", 4), record("m5", 5)]);

        const got = yield* readCapped(fake, 3, 3);
        assert.deepStrictEqual(ids(got.live), ["m3", "m4", "m5"], LAG);
      }));

    it.effect("records arriving after the read, one at a time, to a reader that has not pulled live: it reads only the newest capacity", () =>
      Effect.scoped(
        Effect.gen(function* () {
          const fake = fakeEventSource();
          fake.queueEvent("synced", '{"backlog":0}');
          const read = yield* capped(fake, 3).read;
          for (let i = 0; i < 50; i += 1) {
            fake.emit("message", record(`m${i}`, i + 1));
            yield* Effect.yieldNow;
          }
          const live = Array.from(yield* Stream.runCollect(Stream.take(read.live, 3)));
          assert.deepStrictEqual(ids(live), ["m47", "m48", "m49"], LAG);
        }),
      ));

    for (const capacity of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      it(`capacity ${capacity} is refused at construction, before anything is opened`, () => {
        let opened = false;
        const options = {
          url: "/__decisions",
          open: () => {
            opened = true;
            return fakeEventSource().open();
          },
          capacity,
        };
        assert.throws(
          () => sourceFromEventSource(options),
          `sourceFromEventSource: capacity must be a positive integer, got ${capacity}`,
          undefined,
          UNREFUSED,
        );
        assert.isFalse(opened);
      });
    }

    for (const syncTimeout of [
      Number.POSITIVE_INFINITY,
      Number.NaN,
      -1,
      "Infinity",
      "-1 millis",
      Duration.infinity,
    ] satisfies ReadonlyArray<Duration.Input>) {
      it(`syncTimeout ${String(syncTimeout)} is refused at construction, before anything is opened`, () => {
        let opened = false;
        const options = {
          url: "/__decisions",
          open: () => {
            opened = true;
            return fakeEventSource().open();
          },
          syncTimeout,
        };
        assert.throws(
          () => sourceFromEventSource(options),
          `sourceFromEventSource: syncTimeout must be a finite, non-negative duration, got ${String(syncTimeout)}`,
          undefined,
          "a bad syncTimeout was not refused at construction",
        );
        assert.isFalse(opened);
      });
    }

    it("a zero syncTimeout is accepted at construction", () => {
      assert.doesNotThrow(() =>
        sourceFromEventSource({ url: "/__decisions", open: () => fakeEventSource().open(), syncTimeout: 0 }),
      );
    });

    it("a refused capacity says why zero is refused", () => {
      assert.throws(
        () => sourceFromEventSource({ url: "/__decisions", open: () => fakeEventSource().open(), capacity: 0 }),
        /zero is refused because a sliding queue of zero keeps nothing, and a reader of zero would silently stream nothing/,
      );
    });

    it.effect("a prelude larger than capacity arrives whole, and the live records after it are intact", () =>
      Effect.gen(function* () {
        const fake = fakeEventSource();
        for (let n = 1; n <= 5; n += 1) fake.queueEvent("backlog", record(`b${n}`, n));
        fake.queueEvent("synced", '{"backlog":5}');
        fake.queue([record("m1", 6), record("m2", 7)]);

        const got = yield* readCapped(fake, 2, 3);
        assert.deepStrictEqual(ids(got.backlog), ["b1", "b2", "b3", "b4", "b5"], "the backlog was truncated");
        assert.deepStrictEqual(ids(got.live), ["m1", "m2"]);
      }));

    it("capacity 1 and an absent capacity are accepted at construction", () => {
      assert.doesNotThrow(() => capped(fakeEventSource(), 1));
      assert.doesNotThrow(() => sourceFromEventSource({ url: "/__decisions", open: fakeEventSource().open }));
    });
  });

  describe("the environment comes off the wire", () => {
    it.effect("the environment is the frame's, not the reader's", () =>
      Effect.gen(function* () {
        const fake = fakeEventSource();
        fake.queueEvent("backlog", frameOf(decisionRecord({ evaluationId: "edge-1", environment: "Edge" })));
        fake.queueEvent("synced", '{"backlog":1}');
        fake.queue([frameOf(decisionRecord({ evaluationId: "srv-1", environment: "Server" }))]);

        const got = yield* readOnce(fake, 1);
        assert.deepStrictEqual(got.backlog?.map((r) => r.environment), ["Edge"]);
        assert.deepStrictEqual(got.live.map((r) => r.environment), ["Server"]);
      }));

    it.effect("a bare frame — what a server older than 0.10 sends — is Malformed, never given a label", () =>
      Effect.gen(function* () {
        const bare = Result.getOrThrow(encodeSinkRecordString(decisionRecord({ evaluationId: "old" }).record));
        const fake = fakeEventSource();
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        fake.queueEvent("synced", '{"backlog":0}');
        fake.queue([bare, frameOf(decisionRecord({ evaluationId: "after" }))]);
        const got = yield* readOnce(fake, 1, { onMalformed: (frame, refusal) => reported.push([frame, refusal]) });
        assert.strictEqual(reported.length, 1);
        assert.strictEqual(reported[0]?.[0], bare);
        assert.strictEqual(reported[0]?.[1]._tag, "Malformed");
        assert.deepStrictEqual(ids(got.live), ["after"]);
      }));
  });

  it.effect("a well-formed frame becomes a stored record", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const got = yield* collect(fake, [frameOf(decisionRecord({ evaluationId: "a" }))], 1);

      assert.strictEqual(got.length, 1);
      assert.strictEqual(got[0]?.record.evaluationId, "a");
      assert.strictEqual(got[0]?.environment, "Server");
      // Built by the decode as one `StoredRecord` (a `Data.Class`), so `.pipe`
      // is there on the envelope and not lost to a spread.
      assert.strictEqual(typeof got[0]?.pipe, "function");
    }));

  // E1.1 — a frame that is not JSON at all: a broken transport.
  it.effect("a frame that is not JSON drops that row, and says the transport broke", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const reported: Array<[string, DecodeRefusal]> = [];

      const got = yield* collect(
        fake,
        ["}{ not json", frameOf(decisionRecord({ evaluationId: "after" }))],
        1,
        { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
      );

      assert.deepStrictEqual(reported, [["}{ not json", DecodeRefusal.NotJson()]]);
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  // E1.2 — well-formed JSON that is not a record: a protocol mismatch.
  it.effect("JSON that fails to decode drops that row, and says the protocol disagreed", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const reported: Array<[string, DecodeRefusal]> = [];

      const got = yield* collect(
        fake,
        [
          enveloped(JSON.stringify({ _tag: "Decision", version: 2, evaluationId: 42 })),
          frameOf(decisionRecord({ evaluationId: "after" })),
        ],
        1,
        { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
      );

      // The two failures are different problems with different fixes — a
      // truncating proxy versus a `@qadi/core` on the far side that does not
      // agree about the wire form — and a reader that cannot tell them apart
      // debugs the wrong one.
      assert.strictEqual(reported.length, 1);
      assert.strictEqual(reported[0]?.[1]._tag, "Malformed");
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  /**
   * H6 — the inbound depth guard, exercised through the real SSE path.
   *
   * Reported as `TooDeep`, its own refusal since ARCH-09: a current sender
   * refuses to emit such a record (`encodeSinkRecord`'s matching bound), so a
   * TooDeep frame means an older or foreign sender, a third fix distinct from
   * a broken transport or a protocol mismatch.
   *
   * Before `SinkCodec.ts`'s inbound decode gained a depth guard ahead of
   * `Schema`'s recursive descent, a frame nesting a policy past the call
   * stack's limit raised a raw `RangeError` *defect* out of the decode —
   * and `decodeFrame`'s `Effect.result` only catches the typed error channel,
   * not a defect, so that `RangeError` would kill the whole `live` stream
   * rather than drop one row, freezing the timeline for every other frame
   * still arriving. This pins the fix from the consumer's side: the same
   * shape `SinkCodec.test.ts`'s `wireWithNestedPolicy` builds, decoded here
   * through `sourceFromEventSource` rather than a direct `decodeSinkRecord` call,
   * must be reported and dropped like any other malformed frame — and the
   * stream must keep delivering what comes after it.
   */
  it.effect(
    "a policy nested past MAX_DECODE_DEPTH is dropped, not a stream-killing defect",
    () =>
      Effect.gen(function* () {
        const fake = fakeEventSource();
        const reported: Array<[string, DecodeRefusal]> = [];

        let policy: unknown = { _tag: "HasRole", role: "x" };
        for (let i = 0; i < MAX_DECODE_DEPTH + 10; i++) {
          policy = { _tag: "Not", policy };
        }
        const deepFrame = enveloped(JSON.stringify({
          _tag: "Decision",
          evaluationId: "too-deep",
          at: 0,
          subjectId: "attacker",
          policy,
        }));

        const got = yield* collect(
          fake,
          [deepFrame, frameOf(decisionRecord({ evaluationId: "after" }))],
          1,
          { onMalformed: (frame, refusal) => reported.push([frame, refusal]) },
        );

        assert.strictEqual(reported.length, 1);
        assert.deepStrictEqual(reported[0]?.[1], DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH }));
        assert.strictEqual(got[0]?.record.evaluationId, "after");
      }),
  );

  // E1.3 — a record naming no outcome is not a record: dropped as malformed,
  // never rebuilt as a verdict or as an invented error (tickets 96, 155).
  it.effect("a Decision frame with no outcome is dropped as Malformed, never rebuilt", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const reported: Array<readonly [string, DecodeRefusal]> = [];
      const frame = enveloped(JSON.stringify({
        _tag: "Decision",
        version: 2,
        evaluationId: "broken",
        at: 1,
        subjectId: "alice",
        policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
      }));

      const got = yield* collect(fake, [frame, frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: (bad, refusal) => reported.push([bad, refusal]),
      });

      assert.strictEqual(reported.length, 1);
      assert.strictEqual(reported[0]?.[0], frame);
      assert.strictEqual(reported[0]?.[1]._tag, "Malformed");
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  // ARCH-32: a well-formed record whose decision says allow beside a trace
  // that says deny is neither version skew nor Malformed.
  it.effect("a decision that contradicts its own trace is dropped as Inconsistent", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const reported: Array<readonly [string, DecodeRefusal]> = [];
      const frame = enveloped(JSON.stringify({
        _tag: "Decision",
        version: 2,
        evaluationId: "contradiction",
        at: 1,
        subjectId: "alice",
        policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
        outcome: {
          _tag: "Decided",
          decision: {
            _tag: "Allow",
            evaluationId: "contradiction",
            subjectId: "alice",
            durationMillis: 1,
            trace: { policyTag: "HasPermission", allowed: false, reason: "no", children: [], obligations: [] },
            obligations: [],
          },
        },
      }));

      const got = yield* collect(fake, [frame, frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: (bad, refusal) => reported.push([bad, refusal]),
      });

      assert.deepStrictEqual(reported, [[frame, DecodeRefusal.Inconsistent({ disagreement: "Verdict" })]]);
      assert.strictEqual(got[0]?.record.evaluationId, "after");
    }));

  /**
   * Wire versions (ADR-QD-096, ADR-QD-214): a panel reads versions 2, 3 and 4, and
   * names a record of any other version — a server newer than itself, or a
   * pre-0.10 record with no `version` — apart from a malformed one.
   */
  describe("wire versions", () => {
    const record = decisionRecord({ evaluationId: "versioned" });
    /** The record's own wire text, as a server on this release frames it. */
    const recordText = JSON.stringify(JSON.parse(frameOf(record)).record);
    const framed = enveloped(recordText);
    /** A frame whose record carries one more field, or one fewer. */
    const withField = (key: string, value: unknown): string =>
      enveloped(JSON.stringify({ ...JSON.parse(recordText), [key]: value }));
    /** The record as a release before 0.10 wrote it: no `version`, the decision under `decided`. */
    const pre010 = (() => {
      const { version: _version, outcome, ...rest } = JSON.parse(recordText);
      return enveloped(JSON.stringify({ ...rest, decided: outcome.decision }));
    })();

    it.effect("a v4 frame, as this release writes it, decodes to the record", () =>
      Effect.gen(function* () {
        assert.strictEqual(JSON.parse(recordText).version, 4);
        const got = yield* collect(fakeEventSource(), [framed], 1);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));

    it.effect("a retained v3 frame still decodes to the same record", () =>
      Effect.gen(function* () {
        const got = yield* collect(fakeEventSource(), [withField("version", 3), framed], 2);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
        assert.deepStrictEqual(got[0]?.record, got[1]?.record);
      }));

    it.effect("a retained v2 frame still decodes to the same record", () =>
      Effect.gen(function* () {
        const got = yield* collect(fakeEventSource(), [withField("version", 2), framed], 2);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
        assert.deepStrictEqual(got[0]?.record, got[1]?.record);
      }));

    it.effect("a frame with an unknown envelope key decodes (a newer server's additive metadata)", () =>
      Effect.gen(function* () {
        const got = yield* collect(fakeEventSource(), [withField("traceparent", "00-abc")], 1);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));

    it.effect("a pre-0.10 (version-1) record is dropped as UnsupportedVersion, never upgraded", () =>
      Effect.gen(function* () {
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        const got = yield* collect(fakeEventSource(), [pre010, framed], 1, {
          onMalformed: (frame, refusal) => reported.push([frame, refusal]),
        });
        assert.strictEqual(reported.length, 1);
        assert.strictEqual(reported[0]?.[0], pre010);
        assert.strictEqual(reported[0]?.[1]._tag, "UnsupportedVersion");
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));

    it.effect("a version-5 frame is dropped as UnsupportedVersion, not as Malformed", () =>
      Effect.gen(function* () {
        const reported: Array<readonly [string, DecodeRefusal]> = [];
        const newer = withField("version", 5);
        const got = yield* collect(fakeEventSource(), [newer, framed], 1, {
          onMalformed: (frame, refusal) => reported.push([frame, refusal]),
        });
        assert.deepStrictEqual(reported, [[newer, DecodeRefusal.UnsupportedVersion({ version: 5, supported: WIRE_VERSIONS })]]);
        assert.strictEqual(got[0]?.record.evaluationId, "versioned");
      }));
  });

  /**
   * E1.1/E1.2 through the default reporter.
   *
   * The message and the annotation are asserted, not just the fact that
   * something was logged — a warning saying only "a frame was bad" without the
   * frame tells an operator nothing actionable, which is the same standard
   * `DecisionSinkForwarding.test.ts` holds its own default warning to.
   */
  it.effect("without onMalformed the drop is logged, with the frame attached", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const { lines: logs, layer: logger } = collectingLogger();

      const got = yield* collect(
        fake,
        ["not json", frameOf(decisionRecord({ evaluationId: "after" }))],
        1,
      ).pipe(
        Effect.provide(
          logger,
        ),
      );

      assert.strictEqual(got[0]?.record.evaluationId, "after");
      assert.strictEqual(logs.length, 1);
      assert.include(String(logs[0]?.message), "not a decision record");
      assert.include(String(annotationOf(logs[0]?.annotations, "qadi.frame")), "not json");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.refusal"), "NotJson");
      assert.isUndefined(annotationOf(logs[0]?.annotations, "qadi.reason"));
    }));

  // INV-QD-104: the message is fixed and the annotations are the refusal's tag and
  // the frame; the decoder's message (sender-derived text) reaches neither.
  it.effect("the default warning says which refusal, never the decoder's message", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const { lines: logs, layer: logger } = collectingLogger();
      const frame = enveloped(JSON.stringify({
        _tag: "Decision",
        version: 2,
        evaluationId: "broken",
        at: 1,
        subjectId: "alice",
        policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
      }));

      yield* collect(fake, [frame, frameOf(decisionRecord({ evaluationId: "after" }))], 1).pipe(
        Effect.provide(logger),
      );

      assert.strictEqual(logs.length, 1);
      assert.strictEqual(String(logs[0]?.message), "qadi/devtools: a frame was not a decision record");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.refusal"), "Malformed");
      assert.isUndefined(annotationOf(logs[0]?.annotations, "qadi.reason"));
      const others = Object.entries(Object(logs[0]?.annotations)).filter(([key]) => key !== "qadi.frame");
      assert.isFalse(JSON.stringify(others).includes("Missing key"));
    }));

  // A callback that throws degrades one frame, never the stream, and its log names
  // the thrown value's type only: its message may carry the sender's text (INV-QD-104).
  it.effect("a throwing onMalformed is logged by name and the stream keeps running", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const { lines: logs, layer: logger } = collectingLogger();

      const got = yield* collect(fake, ["not json", frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: () => {
          throw new RangeError("secret sender text");
        },
      }).pipe(Effect.provide(logger));

      assert.strictEqual(got[0]?.record.evaluationId, "after");
      assert.strictEqual(logs.length, 1);
      assert.strictEqual(String(logs[0]?.message), "qadi/devtools: onMalformed threw");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.thrown"), "RangeError");
      assert.isFalse(JSON.stringify(logs[0]).includes("secret sender text"));
    }));

  it.effect("an onMalformed that throws a non-Error is logged by its type", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const { lines: logs, layer: logger } = collectingLogger();

      const got = yield* collect(fake, ["not json", frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
        onMalformed: () => {
          // oxlint-disable-next-line no-throw-literal
          throw "secret sender text";
        },
      }).pipe(Effect.provide(logger));

      assert.strictEqual(got[0]?.record.evaluationId, "after");
      assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.thrown"), "string");
      assert.isFalse(JSON.stringify(logs[0]).includes("secret sender text"));
    }));

  // `thrownName` runs on a foreign value, so it must be total: a defect there would end the stream.
  const hostileThrows: ReadonlyArray<readonly [string, () => never, string]> = [
    [
      "a revoked proxy",
      () => {
        const { proxy, revoke } = Proxy.revocable({}, {});
        revoke();
        throw proxy;
      },
      "unknown",
    ],
    [
      "an Error whose name getter throws",
      () => {
        const error = new Error("secret sender text");
        Object.defineProperty(error, "name", {
          get: () => {
            throw new Error("secret sender text");
          },
        });
        throw error;
      },
      "unknown",
    ],
    [
      "an Error whose name is not a string",
      () => {
        const error = new Error("secret sender text");
        Object.defineProperty(error, "name", { value: { sender: "secret sender text" } });
        throw error;
      },
      "object",
    ],
  ];
  for (const [title, thrower, expected] of hostileThrows) {
    it.effect(`an onMalformed that throws ${title} is logged as ${expected} and the stream keeps running`, () =>
      Effect.gen(function* () {
        const fake = fakeEventSource();
        const { lines: logs, layer: logger } = collectingLogger();

        const got = yield* collect(fake, ["not json", frameOf(decisionRecord({ evaluationId: "after" }))], 1, {
          onMalformed: thrower,
        }).pipe(Effect.provide(logger));

        assert.strictEqual(got[0]?.record.evaluationId, "after");
        assert.strictEqual(logs.length, 1);
        assert.strictEqual(annotationOf(logs[0]?.annotations, "qadi.thrown"), expected);
        assert.isFalse(JSON.stringify(logs[0]).includes("secret sender text"));
      }));
  }

  // E1.4 — the connection drops.
  it.effect("a connection error is reported and the stream keeps running", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      let disconnects = 0;

      const got = yield* collect(fake, [frameOf(decisionRecord({ evaluationId: "a" }))], 1, {
        failFirst: true,
        onDisconnect: () => {
          disconnects += 1;
        },
      });

      assert.strictEqual(disconnects, 1);
      assert.strictEqual(got[0]?.record.evaluationId, "a");
    }));

  it.effect("a connection error with no handler is not a crash", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      const got = yield* collect(fake, [frameOf(decisionRecord({ evaluationId: "a" }))], 1, {
        failFirst: true,
      });
      assert.strictEqual(got[0]?.record.evaluationId, "a");
    }));

  it.effect("the connection is closed when the stream's scope ends", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      yield* collect(fake, [frameOf(decisionRecord({ evaluationId: "a" }))], 1);
      assert.isTrue(fake.wasClosed());
    }));

});

/**
 * The default `open`, which is the only part of this module that touches a
 * browser global.
 *
 * Driven through `vi.stubGlobal` rather than through whatever the test
 * environment happens to provide: a test whose outcome depends on happy-dom's
 * feature list is a test that changes meaning when happy-dom is upgraded.
 */
describe("sourceFromEventSource — dropped records (BEH-QD-911, INV-QD-470)", () => {
  const record = (id: string) => frameOf(decisionRecord({ evaluationId: id }));

  /** Reads `count` live records, then what the read says was dropped. */
  const droppedAfter = (fake: ReturnType<typeof fakeEventSource>, count: number) =>
    Effect.scoped(
      Effect.gen(function* () {
        const read = yield* sourceFromEventSource({ url: "/__decisions", open: fake.open }).read;
        yield* Stream.runDrain(Stream.take(read.live, count));
        return yield* read.dropped ?? Effect.die("a source built here sets dropped");
      }),
    );

  it.effect("a gap between ids on one connection is the server's queue", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      fake.queueEvent("synced", '{"backlog":0}');
      fake.queueEvent("message", record("a"), "7.1");
      fake.queueEvent("message", record("b"), "7.4");
      assert.deepStrictEqual(yield* droppedAfter(fake, 2), { serverQueue: 2, disconnectGap: GapCount.Exact({ count: 0 }) });
    }));

  it.effect("a gap across a connection error is the disconnect gap", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      fake.queueEvent("synced", '{"backlog":0}');
      fake.queueEvent("message", record("a"), "7.1");
      fake.queueError();
      fake.queueEvent("message", record("b"), "7.4");
      assert.deepStrictEqual(yield* droppedAfter(fake, 2), { serverQueue: 0, disconnectGap: GapCount.Exact({ count: 2 }) });
    }));

  it.effect("an event without a last event id counts nothing", () =>
    Effect.gen(function* () {
      const fake = fakeEventSource();
      fake.queueEvent("synced", '{"backlog":0}');
      fake.queueEvent("message", record("a"), "");
      fake.queueEvent("message", record("b"));
      assert.deepStrictEqual(yield* droppedAfter(fake, 2), NO_DROPS);
    }));
});

describe("the default EventSource", () => {
  const instances: Array<FakeEventSource> = [];
  let closed = 0;

  /**
   * Stands in for the DOM class, and flushes on the second `addEventListener`
   * for the reason the hand-driven fake above does: nothing here may depend on
   * when a forked fiber happens to get scheduled.
   */
  class FakeEventSource {
    readonly listeners = new Map<string, (event: { data: string }) => void>();
    readonly registered: Array<string> = [];
    constructor(
      readonly url: string,
      readonly options?: { withCredentials?: boolean },
    ) {
      instances.push(this);
    }
    addEventListener(type: string, listener: (event: { data: string }) => void) {
      this.registered.push(type);
      this.listeners.set(type, listener);
      if (this.listeners.size < 4) return;
      // All three are driven: the error one must reach `onDisconnect`, the
      // prelude ends the wait as a current server's does, and the message one
      // must reach the stream.
      this.listeners.get("error")?.({ data: "" });
      this.listeners.get("synced")?.({ data: '{"backlog":0}' });
      this.listeners.get("message")?.({
        data: frameOf(decisionRecord({ evaluationId: "viaGlobal", environment: "Edge" })),
      });
    }
    close() {
      closed += 1;
    }
  }

  beforeEach(() => {
    instances.length = 0;
    closed = 0;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.effect("opens the url, forwards frames, and closes with the scope", () =>
    Effect.gen(function* () {
      vi.stubGlobal("EventSource", FakeEventSource);

      const source = sourceFromEventSource({
        url: "/__decisions",
        withCredentials: true,
      });

      const got = yield* liveOf(source, 1);

      const instance = instances[0];
      assert.isDefined(instance);
      assert.strictEqual(instance?.url, "/__decisions");
      assert.strictEqual(instance?.options?.withCredentials, true);
      assert.strictEqual(got[0]?.record.evaluationId, "viaGlobal");
      // The frame's label, not one this reader stated.
      assert.strictEqual(got[0]?.environment, "Edge");
      assert.strictEqual(closed, 1);
    }));

  /**
   * Registration and defaults, which the case above cannot see.
   *
   * It reaches the error listener through `listeners.get("error")`, so an
   * adapter that registered the wrong event name would simply find nothing and
   * no-op — the test would pass while the real panel never learned it had been
   * disconnected. Two mutants of that line survived on exactly that.
   */
  it.effect("registers the three decision events and error, and defaults withCredentials to false", () =>
    Effect.gen(function* () {
      vi.stubGlobal("EventSource", FakeEventSource);
      let disconnects = 0;

      const source = sourceFromEventSource({
        url: "/__decisions",
        onDisconnect: () => {
          disconnects += 1;
        },
      });

      yield* liveOf(source, 1);

      const instance = instances[0];
      assert.deepStrictEqual(instance?.registered, [...DecisionStreamEvent.literals, "error"]);
      assert.strictEqual(instance?.options?.withCredentials, false);
      assert.strictEqual(disconnects, 1);
    }));

  it("names the fix when the runtime has no EventSource", () => {
    vi.stubGlobal("EventSource", undefined);

    // Thrown at construction, not from inside the stream: a panel that mounts
    // cleanly and then dies when someone opens it is the worst place to learn
    // this. Same reasoning as `makeDecisionLog`'s capacity check.
    assert.throws(
      () => sourceFromEventSource({ url: "/__decisions" }),
      /no global EventSource[\s\S]*Supply `open`/,
    );
  });

  it("a supplied `open` needs no global at all", () => {
    vi.stubGlobal("EventSource", undefined);
    const fake = fakeEventSource();
    assert.isDefined(
      sourceFromEventSource({ url: "/__decisions", open: fake.open }).read,
    );
  });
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

/**
 * The five refusals `onMalformed` receives, one frame each, written out by hand.
 *
 * `onMalformed`'s second argument is public, and a table of all five is what a
 * change to it is checked against row by row. Each frame is one the cases above
 * already build; this describe holds them together, in the shape a rewrite of the
 * argument rewrites.
 */
describe("what onMalformed receives, one frame per drop", () => {
  /** The record's own wire text, as a server on this release frames it. */
  const recordText = JSON.stringify(JSON.parse(frameOf(decisionRecord({ evaluationId: "versioned" }))).record);

  /** Delivers `frame`, then one good record, and returns what `onMalformed` was told. */
  const droppedFrame = (frame: string) =>
    Effect.gen(function* () {
      const reported: Array<readonly [string, DecodeRefusal]> = [];
      const got = yield* collect(
        fakeEventSource(),
        [frame, frameOf(decisionRecord({ evaluationId: "after" }))],
        1,
        { onMalformed: (bad, refusal) => reported.push([bad, refusal]) },
      );
      return { reported, delivered: got[0]?.record.evaluationId };
    });

  it.effect("a frame that is not JSON: NotJson", () =>
    Effect.gen(function* () {
      const frame = "}{ not json";
      const { reported, delivered } = yield* droppedFrame(frame);
      assert.deepStrictEqual(reported, [[frame, DecodeRefusal.NotJson()]]);
      assert.strictEqual(delivered, "after");
    }));

  it.effect("a frame nested past the decode bound: TooDeep", () =>
    Effect.gen(function* () {
      let policy: unknown = { _tag: "HasRole", role: "x" };
      for (let i = 0; i < MAX_DECODE_DEPTH + 10; i++) {
        policy = { _tag: "Not", policy };
      }
      const frame = enveloped(JSON.stringify({
        _tag: "Decision",
        evaluationId: "too-deep",
        at: 0,
        subjectId: "attacker",
        policy,
      }));
      const { reported, delivered } = yield* droppedFrame(frame);
      assert.deepStrictEqual(reported, [[frame, DecodeRefusal.TooDeep({ maxDepth: MAX_DECODE_DEPTH })]]);
      assert.strictEqual(delivered, "after");
    }));

  it.effect("a bare record, not an envelope: Malformed", () =>
    Effect.gen(function* () {
      const frame = Result.getOrThrow(encodeSinkRecordString(decisionRecord({ evaluationId: "old" }).record));
      const { reported, delivered } = yield* droppedFrame(frame);
      assert.deepStrictEqual(reported, [
        [frame, DecodeRefusal.Malformed({ message: 'Missing key\n  at ["environment"]' })],
      ]);
      assert.strictEqual(delivered, "after");
    }));

  it.effect("a version-4 record: UnsupportedVersion", () =>
    Effect.gen(function* () {
      const frame = enveloped(JSON.stringify({ ...JSON.parse(recordText), version: 5 }));
      const { reported, delivered } = yield* droppedFrame(frame);
      assert.deepStrictEqual(reported, [[frame, DecodeRefusal.UnsupportedVersion({ version: 5, supported: WIRE_VERSIONS })]]);
      assert.strictEqual(delivered, "after");
    }));

  it.effect("a record that contradicts its own trace: Inconsistent", () =>
    Effect.gen(function* () {
      const frame = enveloped(JSON.stringify({
        _tag: "Decision",
        version: 2,
        evaluationId: "contradiction",
        at: 1,
        subjectId: "alice",
        policy: { _tag: "HasPermission", permission: { resource: "doc", action: "read" } },
        outcome: {
          _tag: "Decided",
          decision: {
            _tag: "Allow",
            evaluationId: "contradiction",
            subjectId: "alice",
            durationMillis: 1,
            trace: { policyTag: "HasPermission", allowed: false, reason: "no", children: [], obligations: [] },
            obligations: [],
          },
        },
      }));
      const { reported, delivered } = yield* droppedFrame(frame);
      assert.deepStrictEqual(reported, [[frame, DecodeRefusal.Inconsistent({ disagreement: "Verdict" })]]);
      assert.strictEqual(delivered, "after");
    }));
});
