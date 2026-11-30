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
import * as Stream from "effect/Stream";
import type { StoredRecord } from "@qadi/core";
import type { Source } from "./Source.ts";
import { makeExternalStore } from "./ExternalStore.ts";
import { emptyTimeline, ingest, type Timeline } from "./Timeline.ts";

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
  /** Folds one record in. */
  readonly accept: (record: StoredRecord) => void;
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

export const makeTimelineStore = (options?: { readonly capacity?: number }): TimelineStore => {
  let timeline = options?.capacity === undefined ? EMPTY_AT_DEFAULT_BOUND : emptyTimeline(options);
  let frozen: Timeline | undefined;
  // What is rendered: the live timeline, or the one the pause froze.
  const view = makeExternalStore<Timeline>(timeline);

  return {
    subscribe: view.subscribe,

    getSnapshot: view.getSnapshot,

    accept: (record) => {
      timeline = ingest(timeline, record);
      // A duplicate returns the identical timeline and `set` notifies only for a new
      // reference, so a replaying feed costs no render.
      if (frozen === undefined) view.set(timeline);
    },

    clear: () => {
      timeline = emptyTimeline({ capacity: timeline.capacity });
      frozen = undefined;
      view.publish(timeline);
    },

    resize: (capacity) => {
      const next = emptyTimeline({ capacity });
      if (next.capacity === timeline.capacity) return false;
      timeline = next;
      frozen = undefined;
      // `publish`, not `set`: a capacity change notifies whatever the value's identity.
      view.publish(next);
      return true;
    },

    setPaused: (paused) => {
      if (paused === (frozen !== undefined)) return;
      frozen = paused ? timeline : undefined;
      // The view may not have moved (pausing freezes what is shown), but
      // `isPaused` is read by a second subscription that must hear of it.
      view.publish(frozen ?? timeline);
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
 * subscription or connection. It writes only through `accept`.
 */
export const runSource = Effect.fn("qadi.devtools.runSource")(function* (
  store: Pick<TimelineStore, "accept">,
  source: Source,
) {
  yield* Effect.scoped(
    Effect.gen(function* () {
      const { backlog, live } = yield* source.read;
      if (backlog !== undefined) {
        for (const record of backlog) store.accept(record);
      }
      yield* Stream.runForEach(live, (record) => Effect.sync(() => store.accept(record)));
    }),
  );
});
