/**
 * The decision stream's order, written and read in one place: a log as transport-free frames, and frames back as a read.
 *
 * A reader of a decision log's stream receives one `backlog` frame per record the
 * log retained, one `synced` frame, then one `message` frame per record made after
 * (ADR-QD-097). {@link encodeDecisionStream} writes that order and
 * {@link decodeDecisionStream} reads it back; a transport carries the frames and
 * states no order of its own.
 *
 * ARCH-60 (a port of the lost commit `6c67e44`): `@qadi/http` used to frame the backlog in
 * `storedRecordOrder` (by `at`) while a resume kept `seq > Last-Event-ID`. When `at`
 * order differs from arrival order — overlapping evaluations, any `Edge` ingest —
 * the last id a reader saw was not its highest position, and a connection cut
 * mid-prelude resumed past records it never received, silently.
 *
 * The stream's words (`DecisionStreamEvent`, `DecisionStreamSynced`) and its
 * cursor text (`formatLogCursor`, `parseLogCursor`) are declared here too, beside
 * the two ends that speak them; `DecisionLog.ts` keeps the cursor itself and
 * imports nothing from this module.
 *
 * **Backlog frames travel in cursor order.** A frame's `id` is a resume position
 * (`<epoch>.<seq>`) and `Last-Event-ID` resumes after it, so ids rise along a
 * connection and a resume is exact. Presentation order is the reader's: it sorts by
 * `storedRecordOrder`, and the timeline is independent of arrival (INV-QD-039).
 *
 * **The seam is a transport-free frame**, `{ event, id?, data }`. `@qadi/http`
 * turns one into SSE bytes, and `@qadi/devtools` hands {@link decodeDecisionStream}
 * what its `EventSource` received. The record's bytes, and the words a refusal is
 * reported in, are the caller's in both directions (`encodeRecord`,
 * `decodeRecord`): this module owns order and cursor only, and imports no codec and
 * no transport. Both directions sit in one file, so the round trip
 * (`decode(encode(log))` is the log's read) and the resume that the old order
 * broke are properties of this module's own tests.
 */
import type * as Cause from "effect/Cause";
import * as Deferred from "effect/Deferred";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Option from "effect/Option";
import * as Queue from "effect/Queue";
import * as Result from "effect/Result";
import * as Schema from "effect/Schema";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import { DEFAULT_LOG_CAPACITY, GapCount } from "./DecisionLog.ts";
import type { DecisionLog, DroppedRecords, LogCursor, LogEntry } from "./DecisionLog.ts";
import { storedRecordOrder } from "./DecisionRecord.ts";
import type { StoredRecord } from "./DecisionRecord.ts";

/**
 * The events a decision log is served as: `backlog` frames, one `synced`, then
 * `message` frames, in protocol order (ADR-QD-097).
 *
 * Declared in core because the writer (`@qadi/http`'s `/__decisions` route) and
 * the reader (`@qadi/devtools`' `sourceFromEventSource`) share only this package
 * (ADR-QD-047), and in this module because {@link encodeDecisionStream} and
 * {@link decodeDecisionStream} are the two ends that speak it (ARCH-60). Each side
 * used to declare its own copy, so a rename compiled on both sides and was caught
 * only by the acceptance scenarios (ARCH-28). A closed union: a reader registers
 * one listener per name.
 */
export const DecisionStreamEvent = Schema.Literals(["backlog", "synced", "message"]);

export type DecisionStreamEvent = typeof DecisionStreamEvent.Type;

/** The events that carry a stored record: every one but `synced`. */
export type DecisionRecordEvent = Exclude<DecisionStreamEvent, "synced">;

/**
 * The `synced` frame's data: how many `backlog` frames preceded it.
 *
 * Its own schema so a reader can decode it as untrusted input. The count is a
 * non-negative integer: it is the backlog frames actually sent, so `-1`, `1.5`
 * and `NaN` are refused rather than accepted (ARCH-28).
 */
export const DecisionStreamSynced = Schema.Struct({
  backlog: Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
});

export type DecisionStreamSynced = typeof DecisionStreamSynced.Type;

/** A cursor as text: `<epoch>.<seq>`, both non-negative integers. */
export const formatLogCursor = (cursor: LogCursor): string => `${cursor.epoch}.${cursor.seq}`;

const CURSOR = /^(\d+)\.(\d+)$/;

/**
 * A cursor from text, or `None` when the text is not exactly `<epoch>.<seq>`.
 *
 * Strict, because the text is a request header a client controls: anything
 * else — a sign, an exponent, a fraction, an integer past
 * `Number.MAX_SAFE_INTEGER`, a third segment — is not a cursor, and a reader
 * that sent one gets the full backlog rather than a guess.
 */
export const parseLogCursor = (text: string): Option.Option<LogCursor> => {
  const match = CURSOR.exec(text);
  if (match === null) return Option.none();
  const epoch = Number(match[1]);
  const seq = Number(match[2]);
  return Number.isSafeInteger(epoch) && Number.isSafeInteger(seq) ? Option.some({ epoch, seq }) : Option.none();
};

/**
 * One frame of the stream, before any transport has written it.
 *
 * A record frame's `id` is its record's position, `formatLogCursor` of its cursor,
 * which a transport sends back to resume; `data` is what `encodeRecord` made of
 * the record. The `synced` frame has no `id`, so the last id a reader saw is always
 * a record's; its `data` is the `DecisionStreamSynced` JSON.
 */
export type DecisionStreamFrame =
  | { readonly event: DecisionRecordEvent; readonly id: string; readonly data: string }
  | { readonly event: "synced"; readonly id?: undefined; readonly data: string };

/** What {@link encodeDecisionStream} is told: where to resume, and how a record becomes data. */
export interface EncodeDecisionStreamOptions {
  /**
   * A transport's resume text (`Last-Event-ID`). When it parses as a cursor of
   * this log's epoch the backlog holds only what followed it; anything else gets
   * the whole backlog.
   */
  readonly after?: string | undefined;
  /**
   * One record as frame data: `Some` is the data, `None` drops the record's frame.
   * A refusal is the caller's to report, in its own words, before it answers `None`.
   */
  readonly encodeRecord: (record: StoredRecord) => Effect.Effect<Option.Option<string>>;
}

/**
 * One read of a decision log as frames: each backlog entry as a `backlog` frame in
 * cursor order, one `synced` frame whose count is the backlog frames actually
 * sent, then each live entry as a `message` frame. Every record frame carries its
 * entry's cursor as its `id`.
 *
 * The read opens when the stream is first pulled and closes with the stream's
 * scope, so a subscription lives exactly as long as the response carrying it. The
 * backlog is sorted by `cursor.seq` here whatever order `readEntries` returned, so
 * a structural fake of the log cannot reintroduce the loss. The per-entry steps are
 * plain closures: they run once per record (ADR-QD-073).
 */
export const encodeDecisionStream = (
  log: Pick<DecisionLog, "readEntries">,
  options: EncodeDecisionStreamOptions,
): Stream.Stream<DecisionStreamFrame> => {
  const after = Option.getOrUndefined(Option.flatMap(Option.fromNullishOr(options.after), parseLogCursor));
  const framed =
    (event: DecisionRecordEvent) =>
    (entry: LogEntry): Effect.Effect<Option.Option<DecisionStreamFrame>> =>
      Effect.map(
        options.encodeRecord(entry.record),
        Option.map((data): DecisionStreamFrame => ({ event, id: formatLogCursor(entry.cursor), data })),
      );
  return Stream.unwrap(
    Effect.map(log.readEntries(after), (read) =>
      Stream.unwrap(
        Effect.map(
          Effect.forEach(
            read.backlog.toSorted((a, b) => a.cursor.seq - b.cursor.seq),
            framed("backlog"),
          ),
          (results) => {
            const kept = results.flatMap(Option.toArray);
            const synced: DecisionStreamFrame = {
              event: "synced",
              // A total encode: `kept.length` is a non-negative integer by construction.
              data: JSON.stringify(Schema.encodeSync(DecisionStreamSynced)({ backlog: kept.length })),
            };
            return Stream.fromIterable([...kept, synced]).pipe(
              Stream.concat(
                Stream.filterMapEffect(read.live, (entry) =>
                  Effect.map(framed("message")(entry), (frame) => Result.fromOption(frame, () => undefined))),
              ),
            );
          },
        ),
      )),
  );
};

/**
 * One frame as a reader received it: the event and the data, and what the transport knows of
 * where it came from.
 *
 * A {@link DecisionStreamFrame} is one, structurally, so the round trip needs no mapping. An
 * `EventSource` hands a reader the data and the event's `lastEventId`; the transport labels each
 * frame with the attempt it arrived on, and core alone turns ids and labels into counts of lost
 * records (BEH-QD-911).
 */
export interface ReceivedFrame {
  readonly event: DecisionStreamEvent;
  readonly data: string;
  /** A record frame's resume position, `<epoch>.<seq>`; absent from a writer that sent none. */
  readonly id?: string | undefined;
  /**
   * The transport's attempt number for the connection this frame arrived on. Frames of one
   * attempt are one connection: a gap inside it is the server's queue, a gap across two is a
   * disconnect. Absent reads as one connection throughout.
   */
  readonly connection?: number | undefined;
}

/** What {@link decodeDecisionStream} hands its reader. */
export interface DecisionStreamRead {
  /**
   * Records made before the reader started watching, when the stream could
   * produce them.
   *
   * Optional rather than an empty default, and the distinction carries meaning:
   * absent is "this stream cannot answer for the past" — a connection whose
   * prelude did not arrive in time — while an empty array is "it can, and there
   * is nothing". A reader can say "no history available" for the first and "no
   * decisions yet" for the second (BEH-QD-203).
   */
  readonly backlog?: ReadonlyArray<StoredRecord>;
  /** Records made after the backlog was taken. Ends when the frames do, or with the read's scope. */
  readonly live: Stream.Stream<StoredRecord>;
  /**
   * What the frames received so far prove was lost: within one connection (`serverQueue`) and
   * across a resume (`disconnectGap`). Counted when a frame arrives, from `seq` gaps of the
   * frame ids alone; `Unknown`, never 0, when an epoch changes or a cursor cannot be read
   * (BEH-QD-911, INV-QD-470).
   */
  readonly dropped: Effect.Effect<DroppedRecords>;
  /** The id of the last record frame received, the text a resume sends back; `undefined` before any. */
  readonly cursor: Effect.Effect<string | undefined>;
}

/** How long {@link decodeDecisionStream} waits for a prelude before deciding the server sends none. */
const DEFAULT_SYNC_TIMEOUT: Duration.Input = "2 seconds";

/**
 * Frames as a reader received them, read back as a log's read: a backlog, or
 * none, and a live stream.
 *
 * Waits for one of two things: `synced`, after which the `backlog` frames
 * received so far are the backlog, presented in `storedRecordOrder` (an empty
 * one when the server held nothing — not an absent one); or `syncTimeout`
 * passing first — a server that has not delivered its prelude yet, being
 * unreachable, or buffered by a proxy — so the backlog is **absent** and the
 * live half still runs, with every frame taken while waiting at its start. Frames
 * that end before `synced` are the same answer. Waiting is on `Effect.sleep`, so
 * `TestClock` drives it (ADR-QD-012).
 *
 * A `message` frame before `synced` is a live record, kept in arrival order on
 * the live half, and the wait continues. A `synced` on the live half is a
 * reconnect's and is skipped, its `backlog` frames arriving live: the same record
 * can arrive twice, and deduplication is the timeline's job.
 *
 * **Bounded by `capacity`, in live frames** (default `DEFAULT_LOG_CAPACITY`, the
 * writer's own bound). The prelude is never truncated: every `backlog` frame up to
 * `synced` is the backlog, however many there are. The live half, the `message`
 * frames held while waiting and everything after `synced`, is a sliding queue of
 * `capacity` frames, a reconnect's `synced` included until it is skipped, so a
 * reader more than `capacity` live frames behind loses the oldest it has not
 * pulled, silently, as `DecisionLog.live` does. A `capacity` that is not a
 * positive integer throws at the call, and so does a `syncTimeout` that is not a
 * finite, non-negative duration, since the prelude's frames are held unbounded while
 * it waits; the effect still never fails (ADR-QD-220).
 *
 * **One fiber reads the frames**, forked into the read's scope, and nothing
 * interrupts it but that scope: `syncTimeout` ends only the wait. So no upstream
 * effect is cut short or run twice, a source opened by `Stream.unwrap` is opened
 * once, a concurrent stage in the frames is never interrupted, and no frame is
 * lost to the timeout, whatever the frames stream is.
 *
 * **`synced`'s count is not read** (ARCH-28). Inside one connection the
 * transport delivers every frame the writer sent, and `decodeRecord` reports each
 * one it cannot read; across connections the count cannot be attributed to a
 * connection (the transport's `connection` label is for the loss counts, not for
 * this check). The loss this module was written to end — a reconnect mid-backlog
 * resuming past records it never received — arrived with a per-connection count
 * that was correct, so a check of it could not have caught it. The writer's law,
 * that the count is the backlog frames sent, is pinned by the round-trip property
 * in core's tests instead.
 *
 * **Never fails:** a record frame `decodeRecord` answers `None` for is left out,
 * and reporting it is the caller's, in its own words. The frames are consumed in
 * the caller's scope, which also ends the consumption.
 */
export const decodeDecisionStream = (
  frames: Stream.Stream<ReceivedFrame>,
  options: {
    /** How long to wait for the prelude. Defaults to two seconds. */
    readonly syncTimeout?: Duration.Input | undefined;
    /**
     * Live frames a reader may fall behind by before the oldest is dropped; never
     * bounds the prelude. Defaults to `DEFAULT_LOG_CAPACITY`.
     */
    readonly capacity?: number | undefined;
    /**
     * One record frame's data as a record: `None` leaves the frame out. A refusal
     * is the caller's to report, in its own words, before it answers `None`.
     */
    readonly decodeRecord: (data: string) => Effect.Effect<Option.Option<StoredRecord>>;
    /**
     * The resume text the transport sent (`Last-Event-ID`): the position the first record frame is
     * measured against. Absent counts no gap before the first record; text that is not a cursor
     * is an unknown gap, and a cursor of another epoch is one once a frame shows it.
     */
    readonly after?: string | undefined;
  },
): Effect.Effect<DecisionStreamRead, never, Scope.Scope> => {
  // Checked at the call, so a bad value is never a defect inside a stream.
  const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;
  if (!(Number.isInteger(capacity) && capacity > 0)) {
    throw new Error(
      `decodeDecisionStream: capacity must be a positive integer, got ${capacity} — ` +
        "zero is refused because a sliding queue of zero keeps nothing, and a reader of zero " +
        "would silently stream nothing",
    );
  }
  // `NaN` decodes to a zero duration, so the raw number is tested too. Zero stays valid: the
  // prelude the frames already hold is still read.
  const syncTimeout = options.syncTimeout ?? DEFAULT_SYNC_TIMEOUT;
  const wait = Duration.fromInput(syncTimeout);
  if (
    Option.isNone(wait) ||
    !Duration.isFinite(wait.value) ||
    Duration.isNegative(wait.value) ||
    (typeof syncTimeout === "number" && !Number.isFinite(syncTimeout))
  ) {
    throw new Error(
      `decodeDecisionStream: syncTimeout must be a finite, non-negative duration, got ${String(syncTimeout)} — ` +
        "an infinite wait holds every backlog frame unbounded while a server never sends synced",
    );
  }
  return readFrames(frames, options.decodeRecord, wait.value, capacity, makeGapCounter(options.after));
};

/** The counts a decode keeps, fed one frame at a time by its one collector. */
interface GapCounter {
  readonly see: (frame: ReceivedFrame) => void;
  readonly dropped: Effect.Effect<DroppedRecords>;
  readonly cursor: Effect.Effect<string | undefined>;
}

/**
 * Counts lost records from the ids of the record frames it is shown, and from nothing else.
 *
 * A gap inside one connection is the server's queue dropping; a gap across a change of
 * connection, or before the first record measured against the resume cursor, is the disconnect.
 * An epoch that changes, a resume text that is not a cursor and a frame id that is not one are
 * `Unknown`, which absorbs every count and is never reported as 0 (INV-QD-470). A frame with no
 * id (an older writer) and a `synced` frame count nothing. Plain state, changed only by the
 * collector inside its one synchronous step.
 */
const makeGapCounter = (after: string | undefined): GapCounter => {
  const resume = after === undefined ? undefined : parseLogCursor(after);
  const state: {
    last: { readonly cursor: LogCursor; readonly connection: number | undefined } | undefined;
    pending: LogCursor | undefined;
    serverQueue: number;
    missed: number;
    unknown: boolean;
    id: string | undefined;
  } = {
    last: undefined,
    pending: resume === undefined ? undefined : Option.getOrUndefined(resume),
    serverQueue: 0,
    missed: 0,
    unknown: resume !== undefined && Option.isNone(resume),
    id: undefined,
  };
  return {
    see: (frame) => {
      if (frame.event === "synced" || frame.id === undefined) return;
      state.id = frame.id;
      const parsed = parseLogCursor(frame.id);
      const { last, pending } = state;
      state.pending = undefined;
      if (Option.isNone(parsed)) {
        state.unknown = true;
        state.last = undefined;
        return;
      }
      const cursor = parsed.value;
      state.last = { cursor, connection: frame.connection };
      if (last === undefined) {
        if (pending === undefined) return;
        if (pending.epoch !== cursor.epoch) state.unknown = true;
        else state.missed += Math.max(0, cursor.seq - pending.seq - 1);
        return;
      }
      if (last.cursor.epoch !== cursor.epoch) {
        state.unknown = true;
        return;
      }
      const gap = Math.max(0, cursor.seq - last.cursor.seq - 1);
      if (last.connection === frame.connection) state.serverQueue += gap;
      else state.missed += gap;
    },
    dropped: Effect.sync(() => ({
      serverQueue: state.serverQueue,
      disconnectGap: state.unknown ? GapCount.Unknown() : GapCount.Exact({ count: state.missed }),
    })),
    cursor: Effect.sync(() => state.id),
  };
};

const isMessage = (frame: ReceivedFrame): boolean => frame.event === "message";

/** The frames a reader holds while it waits for `synced`. */
export interface HeldFrames {
  /** Holds one frame: every `backlog` frame is kept, and the newest `capacity` `message` frames. */
  readonly hold: (frame: ReceivedFrame) => void;
  /** What is held, in arrival order. */
  readonly frames: () => ReadonlyArray<ReceivedFrame>;
  /** Lets every held frame go, so a prelude is not kept for as long as the read lives. */
  readonly release: () => void;
}

/**
 * The frames held while waiting for `synced`: every `backlog` frame, and at most
 * `capacity` `message` frames, the oldest going first.
 *
 * Linear in the frames held: a hold is one step, the messages are a ring that
 * overwrites its oldest, and `frames` merges the two back by arrival position.
 * Exported for core's tests, not from the package root.
 */
export const makeHeld = (capacity: number): HeldFrames => {
  interface Arrived {
    readonly at: number;
    readonly frame: ReceivedFrame;
  }
  const backlog: Array<Arrived> = [];
  const messages: Array<Arrived> = [];
  let arrived = 0;
  // The ring index of the oldest message once the ring is full.
  let oldest = 0;
  return {
    hold: (frame) => {
      const entry = { at: arrived, frame };
      arrived += 1;
      if (frame.event !== "message") backlog.push(entry);
      else if (messages.length < capacity) messages.push(entry);
      else {
        messages[oldest] = entry;
        oldest = (oldest + 1) % capacity;
      }
    },
    frames: () => {
      const kept = [...messages.slice(oldest), ...messages.slice(0, oldest)];
      const out: Array<ReceivedFrame> = [];
      let next = 0;
      const messagesBefore = (at: number): void => {
        for (let entry = kept[next]; entry !== undefined && entry.at < at; entry = kept[next]) {
          out.push(entry.frame);
          next += 1;
        }
      };
      for (const entry of backlog) {
        messagesBefore(entry.at);
        out.push(entry.frame);
      }
      messagesBefore(Number.POSITIVE_INFINITY);
      return out;
    },
    release: () => {
      backlog.length = 0;
      messages.length = 0;
      oldest = 0;
    },
  };
};

const readFrames = Effect.fn("qadi.decisionStream.decode")(function* (
  frames: Stream.Stream<ReceivedFrame>,
  decodeRecord: (data: string) => Effect.Effect<Option.Option<StoredRecord>>,
  syncTimeout: Duration.Input,
  capacity: number,
  counter: GapCounter,
): Effect.fn.Return<DecisionStreamRead, never, Scope.Scope> {
  // A sliding queue, so the collector drains the frames whether or not `live` is
  // pulled and a reader that falls behind loses the oldest, as the server's
  // `PubSub.sliding` does.
  const live = yield* Queue.sliding<ReceivedFrame, Cause.Done>(capacity);
  const waited = yield* Deferred.make<void>();
  // Frames taken while waiting for the prelude, in arrival order.
  const held = makeHeld(capacity);
  // Changed only inside one synchronous step, by the collector or by the reader,
  // so no batch can land between reading the state and changing it.
  const state: { synced: boolean; live: boolean; ended: Exit.Exit<void> | undefined } = {
    synced: false,
    live: false,
    ended: undefined,
  };
  const end = (exit: Exit.Exit<void>): void => {
    if (Exit.isSuccess(exit)) Queue.endUnsafe(live);
    else Queue.failCauseUnsafe(live, exit.cause);
  };
  const goLive = (start: ReadonlyArray<ReceivedFrame>): void => {
    state.live = true;
    Queue.offerAllUnsafe(live, start);
    if (state.ended !== undefined) end(state.ended);
  };
  const collect = (batch: ReadonlyArray<ReceivedFrame>): void => {
    // Counted on arrival, before any bound here can drop a frame: a gap is what the server sent
    // and the connection delivered, not what this reader kept.
    for (const frame of batch) counter.see(frame);
    if (state.live) {
      Queue.offerAllUnsafe(live, batch);
      return;
    }
    for (const [index, frame] of batch.entries()) {
      if (frame.event === "synced") {
        // The prelude is complete: the held messages, then the rest of the batch, start the live half.
        state.synced = true;
        goLive([...held.frames().filter(isMessage), ...batch.slice(index + 1)]);
        Deferred.doneUnsafe(waited, Exit.void);
        return;
      }
      held.hold(frame);
    }
  };
  // One fiber reads the frames for as long as the read lives, and the timeout
  // never interrupts it, so no upstream effect is cut short or run twice.
  yield* Effect.forkScoped(
    Effect.onExit(
      Stream.runForEachArray(frames, (batch) => Effect.sync(() => collect(batch))),
      (exit) =>
        Effect.sync(() => {
          state.ended = exit;
          if (state.live) end(exit);
          // The frames ended before a prelude: the same as none arriving.
          else Deferred.doneUnsafe(waited, Exit.void);
        }),
    ),
    { startImmediately: true },
  );
  yield* Effect.timeoutOption(Deferred.await(waited), syncTimeout);
  // No prelude in time, or the frames ended: the backlog is absent and every held
  // frame is live, so the bound applies to all of them.
  // Once live, the collector never touches `held` again: the reader takes what it
  // needs of it in this one step and lets the rest go.
  const backlogFrames = yield* Effect.sync(() => {
    if (!state.live) goLive(held.frames());
    const kept = state.synced ? held.frames().filter((frame) => frame.event === "backlog") : undefined;
    held.release();
    return kept;
  });

  const stream = Stream.fromQueue(live).pipe(
    // A `synced` on the live half is a reconnect's, and it took a slot: nothing to decode.
    Stream.filter((frame) => frame.event !== "synced"),
    Stream.filterMapEffect((frame: ReceivedFrame) =>
      Effect.map(decodeRecord(frame.data), (record) => Result.fromOption(record, () => undefined))),
  );
  const { dropped, cursor } = counter;
  if (backlogFrames === undefined) return { live: stream, dropped, cursor };

  // The prelude completed: its `backlog` frames are the backlog, and a `message`
  // frame that arrived before `synced` is live, not history.
  const backlog = yield* Effect.forEach(backlogFrames, (frame) => decodeRecord(frame.data));
  return { backlog: backlog.flatMap(Option.toArray).toSorted(storedRecordOrder), live: stream, dropped, cursor };
});
