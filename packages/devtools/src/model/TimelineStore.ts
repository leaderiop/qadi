/**
 * A subscribable timeline, and the loop that feeds it from a `Source`.
 *
 * Framework-free on purpose. `useSyncExternalStore` wants exactly a `subscribe`
 * and a `getSnapshot`, and so does every other renderer worth supporting, so
 * the store belongs on the model side of this package where it is held to
 * core's coverage bar and mutated by the gate. `@qadi/devtools/react` adds one
 * hook over it and computes nothing — the same division AGENTS.md §13 already
 * enforces on `@qadi/react`.
 *
 * **Pausing freezes the view, not the feed.** A reader who pauses to study a
 * row wants the rows to stop moving, not the recording to stop: resuming and
 * finding a gap where the interesting decision was is the one outcome that
 * makes the pause button worse than useless. So records keep folding in and
 * `getSnapshot` keeps returning the timeline as it was when the pause began.
 *
 * **A capacity change is the store's own.** Whoever holds the store holds it for the life
 * of whatever feeds it, so a different bound needs no new store (ADR-QD-191).
 */
import * as Effect from "effect/Effect";
import type * as Scope from "effect/Scope";
import * as Stream from "effect/Stream";
import type { DroppedRecords, StoredRecord } from "@qadi/core";
import type { Source, SourceConnection } from "./Source.ts";
import { callAll, makeExternalStore, type ReadableStore } from "./ExternalStore.ts";
import { applyChange, emptyPairIndex, indexedCount, pairedRowsAfter, touchedBy } from "./PairIndex.ts";
import type { PairedEntry } from "./Pairing.ts";
import { emptyTimeline, ingestMany, type Timeline, type TimelineChange, type TimelineEntry } from "./Timeline.ts";

export interface TimelineStore {
  /** Registers a listener, and returns the function that removes it. */
  readonly subscribe: (listener: () => void) => () => void;
  /**
   * The timeline to render.
   *
   * Stable between changes — the same reference is returned until something
   * actually changed — because `useSyncExternalStore` compares snapshots by
   * identity and would otherwise re-render on every replayed frame.
   */
  readonly getSnapshot: () => Timeline;
  /**
   * The live timeline: what `getSnapshot` holds while the view is not paused, and what has arrived so far
   * while it is.
   *
   * A reader that records the moment an entry arrived (a stamp of the page's log position, of the drop
   * ledger) listens here: the shown timeline stands still under a pause, so an entry that arrives meanwhile
   * would be first seen when the pause ends, and stamped with that later moment. It publishes before the shown
   * timeline does, so a stamp is taken before any reader of the shown timeline looks for it, and it changes with
   * every accept, `clear` and `resize` the shown timeline does.
   */
  readonly live: ReadableStore<Timeline>;
  /**
   * The rows of `getSnapshot()`, each told what else shares its evaluation (DVMOD-01).
   *
   * Built in the same step as the timeline, before the publish that announces it, so a
   * listener reads rows of the timeline it was told about, and the same array is returned
   * until the next publish. Paused, they are the frozen view's rows, so the two never disagree.
   * Deep-equal to `pairedEntries(getSnapshot())`.
   */
  readonly paired: () => ReadonlyArray<PairedEntry>;
  /**
   * How many entries the pair index holds (DVMOD-03).
   *
   * The live timeline's entries, a pause included, and never more than its capacity. Read when the
   * model's `bounds` recomputes; it publishes nothing of its own.
   */
  readonly pairCount: () => number;
  /**
   * Folds a batch in as one pass, and publishes once (DVMOD-02).
   *
   * The timeline is what folding the records one at a time would hold, and the one publish
   * announces it, so a listener never sees a half-folded batch and a backlog of thousands is
   * one render. A batch that changes nothing (empty, or every slot already held) returns the
   * same snapshot and publishes nothing. What a listener throws on the publish is rethrown
   * after the timeline and the rows have moved.
   */
  readonly acceptMany: (records: ReadonlyArray<StoredRecord>) => void;
  /** Folds one record in: a batch of one. */
  readonly accept: (record: StoredRecord) => void;
  /**
   * How many records folded in so far were dropped without any snapshot ever holding them
   * (DVDATA-07): evicted inside the batch that delivered them, or sorted below a full ring's
   * window. Cumulative for the store's life, so `clear` and `resize` leave it, and a caller that
   * wants one read's share takes the difference across it. A retention eviction (an entry a
   * snapshot held, pushed out by a newer one) and a record that repeats a held slot are not
   * counted. Kept by the store because a listener that throws on a publish loses whatever
   * `acceptMany` would have answered.
   */
  readonly lost: () => number;
  /** Empties the **view**. It does not reach back to any sink's own log. */
  readonly clear: () => void;
  /**
   * Changes how many entries the timeline keeps, and answers whether it did.
   *
   * A capacity the timeline refuses throws `emptyTimeline`'s error before anything moves,
   * the pause and the frozen view included. The capacity it already has changes nothing,
   * publishes nothing and answers `false`. Any other empties the timeline at the new
   * bound, releases a pause, publishes once and answers `true`; what a listener throws on
   * that publish is rethrown after the change is made. At run time a missing or `null`
   * capacity reads as `DEFAULT_TIMELINE_CAPACITY`, and any value that is not a
   * non-negative integer is refused (ADR-QD-191).
   */
  readonly resize: (capacity: number) => boolean;
  readonly setPaused: (paused: boolean) => void;
  readonly isPaused: () => boolean;
}

/**
 * The empty timeline at the default bound: where a store built with no capacity starts.
 *
 * One value, shared by every store built with no capacity and by the feed's pre-build store,
 * so the handover from the one to the other is no change; a store handed a capacity, the
 * default one included, starts from its own empty timeline. Every timeline transition
 * returns a new value, so nothing in this package writes through it, and it is frozen with
 * its entries, so a host that holds a snapshot and writes to it throws instead of changing
 * every other store's start. Exported from this module only, not from a barrel; the public
 * `emptyTimeline` stays a fresh value per call.
 */
export const EMPTY_AT_DEFAULT_BOUND: Timeline = emptyTimeline();
Object.freeze(EMPTY_AT_DEFAULT_BOUND.entries);
Object.freeze(EMPTY_AT_DEFAULT_BOUND);

/** The rows of an empty timeline: one value, for the store before it holds anything and the idle one. */
export const NO_PAIRED_ROWS: ReadonlyArray<PairedEntry> = Object.freeze([]);

/**
 * `admitted` is told the records a fold took as new slots (`TimelineChange.admitted`), just before the fold publishes, so
 * a reader that counts what arrived counts it once however often a source replays it. Package-private: the public
 * builders pass none.
 */
export const makeTimelineStore = (options?: {
  readonly capacity?: number;
  readonly admitted?: ((records: ReadonlyArray<StoredRecord>) => void) | undefined;
}): TimelineStore => {
  let timeline = options?.capacity === undefined ? EMPTY_AT_DEFAULT_BOUND : emptyTimeline(options);
  // The pair index follows the live timeline, and moves in the step that moves it: a publish
  // between the two would show a pair whose partner is gone.
  let index = emptyPairIndex;
  let liveRows = NO_PAIRED_ROWS;
  // The row built for each entry of `liveRows`, so a fold rebuilds only the rows of the families it touched.
  const builtRows = new WeakMap<TimelineEntry, PairedEntry>();
  let frozen: { readonly timeline: Timeline; readonly rows: ReadonlyArray<PairedEntry> } | undefined;
  let lost = 0;
  // What is rendered: the live timeline, or the one the pause froze.
  const view = makeExternalStore<Timeline>(timeline);
  // The live timeline, whatever a pause shows: told before `view`, so a reader stamps before the rows are read.
  const arrivals = makeExternalStore<Timeline>(timeline);

  const foldIn = (change: TimelineChange): void => {
    // A batch of duplicates returns the identical timeline, which changes nothing and costs no
    // render for a replaying feed.
    if (change.timeline === timeline) return;
    index = applyChange(index, change);
    timeline = change.timeline;
    const shown = frozen === undefined;
    if (shown) liveRows = pairedRowsAfter(index, timeline, touchedBy(change), builtRows);
    try {
      arrivals.set(timeline);
    } finally {
      // A listener that throws on the arrival stops no one: the shown timeline still moves.
      if (shown) view.set(timeline);
    }
  };

  const acceptMany = (records: ReadonlyArray<StoredRecord>): void => {
    const change = ingestMany(timeline, records);
    lost += change.lost;
    // Both steps run whatever the other throws: a reader of the admitted records that throws stops no fold.
    callAll(
      [
        () => {
          if (change.admitted.length > 0) options?.admitted?.(change.admitted);
        },
        () => foldIn(change),
      ],
      "More than one step of the timeline store's fold threw.",
    );
  };

  return {
    subscribe: view.subscribe,

    getSnapshot: view.getSnapshot,

    live: { subscribe: arrivals.subscribe, getSnapshot: arrivals.getSnapshot },

    paired: () => frozen?.rows ?? liveRows,

    pairCount: () => indexedCount(index),

    acceptMany,

    accept: (record) => acceptMany([record]),

    lost: () => lost,

    clear: () => {
      timeline = emptyTimeline({ capacity: timeline.capacity });
      index = emptyPairIndex;
      liveRows = NO_PAIRED_ROWS;
      frozen = undefined;
      try {
        arrivals.publish(timeline);
      } finally {
        view.publish(timeline);
      }
    },

    resize: (capacity) => {
      const next = emptyTimeline({ capacity });
      if (next.capacity === timeline.capacity) return false;
      timeline = next;
      index = emptyPairIndex;
      liveRows = NO_PAIRED_ROWS;
      frozen = undefined;
      // `publish`, not `set`: a capacity change notifies whatever the value's identity.
      try {
        arrivals.publish(next);
      } finally {
        view.publish(next);
      }
      return true;
    },

    setPaused: (paused) => {
      if (paused === (frozen !== undefined)) return;
      if (paused) frozen = { timeline, rows: liveRows };
      else {
        // The live rows stood still while the view was frozen.
        frozen = undefined;
        liveRows = pairedRowsAfter(index, timeline, undefined, builtRows);
      }
      // The view may not have moved (pausing freezes what is shown), but
      // `isPaused` is read by a second subscription that must hear of it.
      view.publish(frozen?.timeline ?? timeline);
    },

    isPaused: () => frozen !== undefined,
  };
};

/**
 * Drives a store from a source until interrupted.
 *
 * One scoped `read`, then the backlog, then the live stream. The order is
 * atomic now — a source hands both at once, so nothing made between them is
 * lost and nothing is handed over twice — and it is still the order a reader
 * wants: what already happened before what happens next, rather than rows
 * visibly rearranging under the cursor as a late backlog lands among live ones.
 * The scope closes when this is interrupted, which releases the source's
 * subscription or connection. It writes only through `acceptMany`: the backlog is one call, so
 * it is one publish however long it is (DVMOD-02), and the live half hands over each chunk the
 * stream yields as one call, so a chunk is one publish and delivery stays synchronous with the
 * pull. A host that paces delivery by frame passes `live` to take the chunks instead.
 *
 * `counted` is told what the read has lost so far (`undefined` when the source counts nothing)
 * after the backlog and after each live chunk, so the drop ledger carries the source's own count
 * and never polls it (DVDATA-07, ADR-QD-237).
 *
 * `connected` is handed the read's connections as soon as the read answers, in the read's own scope,
 * so a fork it makes ends with the read (ADR-QD-242).
 *
 * The chunk is `Stream.runForEachArray` in effect@4.2.0, the name `runForEachChunk` had
 * in the decision that chose it.
 */
export const runSource = Effect.fn("qadi.devtools.runSource")(function* (
  store: Pick<TimelineStore, "acceptMany">,
  source: Source,
  options?: {
    readonly live?: ((records: ReadonlyArray<StoredRecord>) => void) | undefined;
    readonly counted?: ((dropped: DroppedRecords | undefined) => void) | undefined;
    readonly connected?:
      | ((connections: ReadonlyArray<SourceConnection> | undefined) => Effect.Effect<void, never, Scope.Scope>)
      | undefined;
  },
) {
  const live = options?.live ?? store.acceptMany;
  const counted = options?.counted;
  yield* Effect.scoped(
    Effect.gen(function* () {
      const read = yield* source.read;
      if (options?.connected !== undefined) yield* options.connected(read.connections);
      const report =
        counted === undefined
          ? Effect.void
          : Effect.flatMap(read.dropped ?? Effect.succeed(undefined), (dropped) =>
              Effect.sync(() => counted(dropped)),
            );
      if (read.backlog !== undefined) store.acceptMany(read.backlog);
      yield* report;
      yield* Stream.runForEachArray(read.live, (records) =>
        Effect.andThen(
          Effect.sync(() => live(records)),
          report,
        ),
      );
    }),
  );
});
