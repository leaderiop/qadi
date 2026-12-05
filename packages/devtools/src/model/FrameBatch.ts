/**
 * The records a live stream handed over since the last frame, bounded, and the signal that
 * wakes the flusher that drains them.
 *
 * With a frame injected the timeline feed does not fold each chunk as it arrives: it offers it
 * here, and one flusher waits for a non-empty batch, then for the frame, then folds the whole
 * batch in one `acceptMany` (DVMOD-02). The wake signal is an Effect `Latch` opened when the
 * batch becomes non-empty and closed by `take`, so a flusher with nothing pending is suspended,
 * not polling.
 *
 * **The batch is bounded at the timeline's capacity**, because nothing older than that could be
 * shown: an offer past it drops the oldest pending records, and `overflow` counts every one
 * ever dropped (the `backgrounded` stage of the drop ledger). `reset` empties the batch for a
 * new read and keeps that count, since a record dropped stays dropped.
 *
 * Package-private (ADR-QD-099).
 */
import type * as Effect from "effect/Effect";
import * as Latch from "effect/Latch";
import type { StoredRecord } from "@qadi/core";

export interface FrameBatch {
  /** Appends a chunk, dropping the oldest pending records past the capacity, and wakes the flusher. */
  readonly offer: (records: ReadonlyArray<StoredRecord>) => void;
  /** Empties the batch, returns what it held and closes the wake signal. */
  readonly take: () => ReadonlyArray<StoredRecord>;
  /** How many records the capacity has ever dropped from the pending batch. */
  readonly overflow: () => number;
  /** How many records are pending. */
  readonly pending: () => number;
  /** How many records the batch holds at most: the capacity of the read it belongs to. */
  readonly bound: () => number;
  /** Empties the batch and sets the capacity for the read that follows; the overflow count stays. */
  readonly reset: (capacity: number) => void;
  /** Suspends until the batch is non-empty. */
  readonly ready: Effect.Effect<void>;
}

export const makeFrameBatchUnsafe = (capacity: number): FrameBatch => {
  let bound = capacity;
  let held: Array<StoredRecord> = [];
  let dropped = 0;
  const latch = Latch.makeUnsafe(false);

  return {
    offer: (records) => {
      // A loop, not a spread: a chunk of tens of thousands of records would overflow the call stack.
      for (const record of records) held.push(record);
      const over = held.length - bound;
      if (over > 0) {
        held.splice(0, over);
        dropped += over;
      }
      if (held.length > 0) Latch.openUnsafe(latch);
    },

    take: () => {
      const taken = held;
      held = [];
      Latch.closeUnsafe(latch);
      return taken;
    },

    overflow: () => dropped,

    pending: () => held.length,

    bound: () => bound,

    reset: (next) => {
      bound = next;
      held = [];
      Latch.closeUnsafe(latch);
    },

    ready: latch.await,
  };
};
