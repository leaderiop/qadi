/**
 * A decision log: one bounded sink that is also a readable history and a live
 * feed, with every record a reader is handed delivered exactly once.
 *
 * It replaces the ring sink (the past) and the feed sink (the future) this
 * package used to export, and the host-side pairing of the two through
 * `decisionSinkAll` and a devtools adapter (ARCH-11). Each half passed the
 * deletion test alone; the pairing did not. A host stated the environment label twice (sink and reader)
 * with nothing checking they agreed, kept two bounds in step by comment, and
 * could not avoid losing a record made between reading the ring and subscribing
 * to the feed — the recommended `replay: 0` lost every one (ARCH-11 C9). An
 * ingested record reached the ring and never the feed, so an aggregator's
 * `Edge` row could not reach a live reader by any path (C10).
 *
 * **What the log hides, so no host can get it wrong.** Append before publish,
 * and subscribe before snapshot, with a sequence number filtering the live half
 * at the snapshot's high-water mark: a record lands in a reader's backlog, or in
 * its live stream, never both and never neither (INV-QD-100). Sliding `publish`,
 * so the newest record wins on a full buffer and the evaluation never waits on a
 * reader. `Chunk` head-eviction by arrival. The envelope is built at `append`: the
 * producer's environment beside the record. One capacity, validated once, bounding
 * both the retained backlog and each reader's lag.
 *
 * **Still an optional, write-only `DecisionSink`** (ADR-QD-044). The port does
 * not become readable; this is one implementation of it that also happens to be
 * readable — which is exactly what ADR-QD-045 said reading back would be.
 *
 * A display buffer, not a retention policy: a caller who wants durable history
 * writes a sink that forwards somewhere durable (`@qadi/audit`).
 */
import * as Chunk from "effect/Chunk";
import * as Clock from "effect/Clock";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as PubSub from "effect/PubSub";
import * as Ref from "effect/Ref";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { StoredRecord, storedRecordOrder } from "./DecisionRecord.ts";
import type { SinkRecord } from "./DecisionRecord.ts";
import { DecisionSink } from "./DecisionSink.ts";
import { NO_REDACTION } from "./Redaction.ts";
import type { Redaction } from "./Redaction.ts";
import { projectForSink } from "./SinkEmit.ts";

/**
 * How many records a log keeps, and how far a live reader may lag, by default.
 *
 * Bounded by **default**, unlike `decisionCacheLayer`: a cache is normally
 * scoped to one request and dies with it, while a log exists to be read later,
 * so it is long-lived by nature and an unbounded default would be a memory leak
 * in every application that wired one. Devtools' `DEFAULT_TIMELINE_CAPACITY` is
 * defined as this, so a reader is not bounded twice by two numbers.
 */
export const DEFAULT_LOG_CAPACITY = 500;

/**
 * How many records a reader missed in one gap: a count it knows, or the fact that it cannot say.
 *
 * `Unknown` is never `Exact(0)`: a cursor from another epoch says nothing about how far the
 * reader is behind, and reporting it as nothing missed would hide the loss it exists to show
 * (BEH-QD-911, INV-QD-470).
 */
export type GapCount = Data.TaggedEnum<{
  Exact: { readonly count: number };
  Unknown: {};
}>;

/** Constructors and guards for {@link GapCount}. */
export const GapCount = Data.taggedEnum<GapCount>();

/**
 * The records a reader lost, in the two places a reader can lose them.
 *
 * `serverQueue` counts entries the reader's live subscription dropped because it pulled too
 * slowly (a `seq` gap between consecutive live entries). `disconnectGap` counts what a resume
 * missed between the reader's cursor and the first entry it was handed. Both are computed once,
 * in core, from cursor `seq` gaps; `@qadi/devtools` and `@qadi/http` carry and combine them
 * and never compute one (ADR-QD-237, BEH-QD-911).
 */
export interface DroppedRecords {
  readonly serverQueue: number;
  readonly disconnectGap: GapCount;
}

/** A reader that lost nothing: no queue drops and an exactly-zero gap. */
export const NO_DROPS: DroppedRecords = Object.freeze({
  serverQueue: 0,
  disconnectGap: GapCount.Exact({ count: 0 }),
});

/**
 * Two counts as one: queue drops add, and an unknown gap absorbs whatever it is added to.
 *
 * Total and symmetric, so a merged source can fold any number of parts in any order
 * (BEH-QD-911, INV-QD-470).
 */
export const addDropped = (a: DroppedRecords, b: DroppedRecords): DroppedRecords => ({
  serverQueue: a.serverQueue + b.serverQueue,
  disconnectGap:
    GapCount.$is("Exact")(a.disconnectGap) && GapCount.$is("Exact")(b.disconnectGap)
      ? GapCount.Exact({ count: a.disconnectGap.count + b.disconnectGap.count })
      : GapCount.Unknown(),
});

/** What one `read` hands a reader: the past and the future, together. */
export interface DecisionLogRead {
  /**
   * Every record the log retained when the reader subscribed, in
   * `storedRecordOrder`.
   *
   * Never absent: a log can always answer for its past, even when the answer is
   * empty. That makes a `DecisionLog` a devtools `Source` as it is, whose
   * `backlog` is optional only because a bare live transport cannot answer.
   */
  readonly backlog: ReadonlyArray<StoredRecord>;
  /**
   * Every record made after the backlog was taken, in arrival order, once.
   *
   * Ends when the `read`'s scope closes. A reader slower than `capacity` records
   * loses the oldest it has not pulled, never the newest.
   */
  readonly live: Stream.Stream<StoredRecord>;
  /**
   * What this read has lost so far: entries its live subscription dropped, and what its resume
   * missed. Read it after pulling; it never fails and counts only what the cursors prove.
   */
  readonly dropped: Effect.Effect<DroppedRecords>;
}

/**
 * Where one record sits in one log: the log's epoch and the record's sequence
 * number in it.
 *
 * The epoch is the `Clock` time the log was made (ADR-QD-012: read from
 * `Clock`, so a `TestClock` fixes it), which makes a restarted process's
 * sequence numbers unambiguous — a cursor from a log that no longer exists
 * names a different epoch and is not mistaken for a position in this one. It
 * is what `/__decisions` sends as each frame's SSE `id`, and what a
 * reconnecting `EventSource` sends back as `Last-Event-ID`.
 */
export interface LogCursor {
  readonly epoch: number;
  readonly seq: number;
}

/** One retained record and where it sits in its log. */
export interface LogEntry {
  readonly cursor: LogCursor;
  readonly record: StoredRecord;
}

/** What one `readEntries` hands a reader: `read`'s halves, each record with its cursor. */
export interface DecisionLogEntries {
  readonly backlog: ReadonlyArray<LogEntry>;
  readonly live: Stream.Stream<LogEntry>;
  /** `DecisionLogRead.dropped`, for the entries this read hands out. */
  readonly dropped: Effect.Effect<DroppedRecords>;
}

export interface DecisionLog {
  /**
   * Where this process runs — `"Server"`, `"Client"`, whatever a caller names
   * its runtime — stamped on every record it makes.
   *
   * Stated once, here, at the producer. A reader never states it again: it
   * arrives on each record, and over SSE inside each frame's envelope.
   */
  readonly environment: string;
  /** The `Clock` time this log was made: the epoch every cursor it hands out carries. */
  readonly epoch: number;
  /**
   * What this log's readers may see of a record; `NO_REDACTION` when none was declared.
   *
   * Applied to a record the log's own `layer` receives (by `deliverRecord`) and to one
   * `ingest` is handed, so the backlog, the live stream and everything served from them hold
   * projections only (ADR-QD-235, INV-QD-467).
   */
  readonly redaction: Redaction;
  /** The one bound: records retained, and how far a live reader may lag. */
  readonly capacity: number;
  /**
   * The sink half. Providing it more than once shares one log, which is what a
   * reader wants: the state lives in the log, not in the layer.
   */
  readonly layer: Layer.Layer<DecisionSink>;
  /**
   * Adds a record this process did not make — the receiving half of
   * `decisionSinkForwarding`. It reaches the backlog **and** every live reader.
   *
   * `environment` is a parameter rather than the log's own: a merged log holds
   * rows from several processes, and an envelope carrying the aggregator's label
   * on every one of them would erase the one distinction the merge exists to
   * preserve. It falls back to the log's own label for a caller ingesting its own
   * records.
   *
   * A record from another process is projected by this log's redaction again, whatever the
   * peer declared: a peer may be laxer or older, and a failed projection stores the minimal
   * record and reports once. `erased` is unioned with what the peer already erased, so every
   * erasure is stated once (BEH-QD-910).
   *
   * A defect on this path is not contained here. A record the log's own `layer`
   * receives comes through the sink emitter, which contains and reports a defect
   * once; a record handed to `ingest` comes from the host's receive handler, with
   * no emitter in front of it, so a defect reaches that handler (ADR-QD-171).
   */
  readonly ingest: (record: SinkRecord, environment?: string) => Effect.Effect<void>;
  /** The retained records, in `storedRecordOrder`. A copy, not a live view. */
  readonly snapshot: Effect.Effect<ReadonlyArray<StoredRecord>>;
  /**
   * Empties the backlog. The sequence is not reset, so a reader already
   * subscribed keeps a monotonic high-water mark.
   */
  readonly clear: Effect.Effect<void>;
  /**
   * The backlog and the live stream, read together so each retained record
   * reaches the reader exactly once. Scoped: the subscription lives as long as
   * the scope does.
   */
  readonly read: Effect.Effect<DecisionLogRead, never, Scope.Scope>;
  /**
   * `read`, with each record's cursor — and, given a cursor from this log, only
   * what followed it.
   *
   * A reconnecting reader passes the cursor of the last record it received, so
   * it is sent only what it missed rather than the whole backlog again. A
   * cursor from another epoch (another log, or this process before a restart)
   * says nothing about this log, so the backlog is whole. `read` is this
   * without a cursor, mapped to records: there is one implementation.
   */
  readonly readEntries: (after?: LogCursor) => Effect.Effect<DecisionLogEntries, never, Scope.Scope>;
}

/**
 * The part of a log a reader needs. `decisionStreamRoute` takes this, so a test
 * passes a structural fake and a route cannot write to the log it serves.
 */
export type DecisionLogReader = Pick<DecisionLog, "read" | "readEntries">;

/** Entries in `storedRecordOrder` of their records: how a backlog is presented. */
const byRecord = (a: LogEntry, b: LogEntry) => storedRecordOrder(a.record, b.record);

const presented = (entries: Chunk.Chunk<LogEntry>): ReadonlyArray<LogEntry> =>
  Chunk.toReadonlyArray(entries).toSorted(byRecord);

/**
 * A fresh decision log.
 *
 * `environment` is **required**: a merged timeline whose rows are unlabelled is
 * the one thing a record log exists to prevent, and defaulting it would let that
 * happen silently.
 *
 * An `Effect`, because allocating the `PubSub` behind the live half is one.
 * Hosts at module scope run it with `Effect.runSync`, which is safe: it only
 * allocates.
 *
 * **Throws** at the call site when `capacity` is not a positive integer. Zero is
 * refused, not read as "keep nothing": the same number bounds the live lag, and
 * a zero-capacity `PubSub` accepts nothing, so a log of zero would be a sink
 * that silently keeps and streams nothing. A negative bound makes eviction's
 * exit condition unsatisfiable and a `NaN` one makes it always false; both are
 * better as a throw here than as an unbounded log much later.
 */
export const makeDecisionLog = (options: {
  readonly environment: string;
  /** Records retained, and a reader's lag. Defaults to `DEFAULT_LOG_CAPACITY`. */
  readonly capacity?: number;
  /** What readers of this log may see of a record. Defaults to `NO_REDACTION`. */
  readonly redaction?: Redaction;
}): Effect.Effect<DecisionLog> => {
  const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;
  const redaction = options.redaction ?? NO_REDACTION;
  if (!(Number.isInteger(capacity) && capacity > 0)) {
    throw new Error(
      `makeDecisionLog: capacity must be a positive integer, got ${options.capacity} — ` +
        "zero is refused because the same bound sizes the live buffer, and a log of zero " +
        "would silently keep and stream nothing",
    );
  }

  return Effect.gen(function* () {
    // Read once, here: a log's epoch is when it was made (ADR-QD-012). The
    // record path itself reads no clock.
    const epoch = yield* Clock.currentTimeMillis;
    const pubsub = yield* PubSub.sliding<LogEntry>({ capacity });
    // A `Chunk`, not an `Array`: this drops from the head on every append once
    // full, and `Array.prototype.shift` re-indexes every remaining element.
    //
    // Directly reassigned rather than `Ref`-wrapped, as `decisionCacheLayer`
    // does: Effect reorders fibers only at `yield*` boundaries, never
    // mid-callback, so a reassignment inside `Effect.sync` is exactly as atomic
    // as `Ref.modify`. That is what lets `append` number and retain a record in
    // one step, and `read` take its snapshot and high-water mark in another.
    let entries: Chunk.Chunk<LogEntry> = Chunk.empty();
    let seq = 0;

    const append = (record: SinkRecord, environment: string): LogEntry => {
      seq += 1;
      const entry: LogEntry = {
        cursor: { epoch, seq },
        record: new StoredRecord({ environment, record }),
      };
      entries = Chunk.append(entries, entry);
      if (Chunk.size(entries) > capacity) entries = Chunk.drop(entries, 1);
      return entry;
    };

    // Append, **then** publish — the order is load-bearing. A reader that
    // subscribes between the two finds the record in its snapshot, and its
    // high-water mark drops the live copy. Publishing first would let a reader
    // subscribe after the publish and snapshot before the append, and the record
    // would be in neither.
    //
    // Plain closures returning `Effect`, not `Effect.fn`: this runs once per
    // decision, and a named span here costs ≈2.8 µs a call (ADR-QD-073).
    //
    // The log has no catch of its own: a defect propagates, and the sink emitter
    // contains it and reports it once (ADR-QD-159, ADR-QD-171).
    const accept = (record: SinkRecord, environment: string): Effect.Effect<void> =>
      Effect.sync(() => append(record, environment)).pipe(
        Effect.flatMap((entry) =>
          // `publish`, not `publishUnsafe`. `publishUnsafe` only tries the raw
          // ring buffer and returns `false` on a full one without ever
          // consulting the pubsub's configured strategy — sliding eviction
          // lives entirely in `SlidingStrategy.handleSurplus`, which only
          // `publish` reaches. That made `publishUnsafe` refuse the *newest*
          // record on a full buffer and keep the stale backlog, inverting this
          // module's documented newest-wins policy. `publish` still never
          // blocks here: for a `PubSub.sliding` — the only kind this module
          // builds — `handleSurplus` is `Effect.sync` all the way down
          // (`slidingPublishUnsafe` evicts and republishes synchronously), so
          // switching to the awaited form costs nothing.
          PubSub.publish(pubsub, entry).pipe(Effect.asVoid),
        ),
      );

    const readEntries = (after?: LogCursor): Effect.Effect<DecisionLogEntries, never, Scope.Scope> =>
      Effect.gen(function* () {
        // Subscribe, **then** snapshot. Every record appended after this point
        // is published after it too, so it reaches this subscription; every
        // record appended before the snapshot is in it. `seq` at the snapshot
        // is the line between the two: nothing at or below it may arrive live.
        const subscription = yield* PubSub.subscribe(pubsub);
        const { retained, highWater } = yield* Effect.sync(() => ({ retained: presented(entries), highWater: seq }));
        // A cursor from this epoch has already seen everything at or below it.
        const resumeAfter = after !== undefined && after.epoch === epoch ? after.seq : 0;
        const backlog = retained.filter((entry) => entry.cursor.seq > resumeAfter);
        // The retained entries are a contiguous run ending at the high-water mark, so the first
        // entry the reader can be handed is the lowest backlog `seq`, or the first live one. What
        // lies between its cursor and that entry was lost to retention or `clear` while it was away.
        // A reader with no cursor never saw anything, so it lost nothing; a foreign cursor says
        // nothing about this log's positions, so its gap is unknown, never zero (INV-QD-470).
        const firstAvailable = backlog.reduce((lowest, entry) => Math.min(lowest, entry.cursor.seq), highWater + 1);
        const disconnectGap =
          after === undefined
            ? GapCount.Exact({ count: 0 })
            : after.epoch === epoch
              ? GapCount.Exact({ count: Math.max(0, firstAvailable - after.seq - 1) })
              : GapCount.Unknown();
        const counted = yield* Ref.make({ serverQueue: 0, expected: highWater + 1 });
        return {
          backlog,
          // A live entry above the next expected `seq` means the sliding subscription dropped the
          // ones between: the gap is the count, from `seq` alone, never from `at`.
          live: Stream.fromSubscription(subscription).pipe(
            Stream.filter((entry) => entry.cursor.seq > highWater),
            // Per batch, not per element, so the subscription's chunking reaches the reader unchanged.
            Stream.mapArrayEffect((batch) =>
              Effect.as(
                Ref.update(counted, (state) =>
                  batch.reduce(
                    ({ serverQueue, expected }, entry) => ({
                      serverQueue: serverQueue + Math.max(0, entry.cursor.seq - expected),
                      expected: entry.cursor.seq + 1,
                    }),
                    state,
                  )),
                batch,
              )),
          ),
          dropped: Effect.map(Ref.get(counted), ({ serverQueue }) => ({ serverQueue, disconnectGap })),
        };
      });

    return {
      environment: options.environment,
      epoch,
      redaction,
      capacity,
      layer: Layer.succeed(DecisionSink, {
        name: "decisionLog",
        redaction,
        record: (record) => accept(record, options.environment),
      }),
      ingest: (record, environment) =>
        Effect.flatMap(projectForSink(redaction, record), (projected) =>
          accept(projected, environment ?? options.environment),
        ),
      snapshot: Effect.sync(() => presented(entries).map((entry) => entry.record)),
      clear: Effect.sync(() => {
        entries = Chunk.empty();
      }),
      read: Effect.map(readEntries(), ({ backlog, live, dropped }) => ({
        backlog: backlog.map((entry) => entry.record),
        live: Stream.map(live, (entry) => entry.record),
        dropped,
      })),
      readEntries,
    };
  });
};
