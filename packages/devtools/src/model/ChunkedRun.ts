/**
 * The one chunk-and-frame runner: run a step over a list in order, a chunk at a time, and give the
 * page a frame between chunks.
 *
 * The policy diff and the impact replay both run thousands of evaluations from a debug panel, and a
 * run that never yields freezes the page it is meant to help with (ADR-QD-247, INV-QD-494). So the
 * two share this one function rather than each choosing a chunk size and a way to yield.
 *
 * Steps run **sequentially**, `Effect.forEach`'s default, because under a `Live` source a step is
 * real I/O, and an interruption is honoured between steps, so a cancelled run does at most the step
 * in flight. `progress` states a count and decides nothing; it is called synchronously after each
 * chunk, never from inside a step.
 */
import * as Effect from "effect/Effect";

/** Called after each chunk with how many items have run and how many there are. */
export type ChunkProgress = (done: number, total: number) => void;

export interface ChunkedOptions {
  /** Most steps per chunk; under 1 (or not a number) is read as 1, a fraction is rounded down. */
  readonly chunk: number;
  /** What to yield after each chunk: the model's injected frame, else `Effect.yieldNow`. */
  readonly frame?: Effect.Effect<void> | undefined;
  readonly progress?: ChunkProgress | undefined;
}

/**
 * Runs `step` over `items` in order, in chunks, and answers the results in item order.
 *
 * Nothing runs, nothing yields and `progress` is never called for an empty list. An interruption
 * discards every result so far: the answer is the whole list or nothing.
 */
export const runChunked = Effect.fn("qadi.devtools.runChunked")(function* <A, B, E, R>(
  items: ReadonlyArray<A>,
  options: ChunkedOptions,
  step: (item: A) => Effect.Effect<B, E, R>,
) {
  const size = Math.max(1, Math.floor(options.chunk)) || 1;
  const results: Array<B> = [];
  for (let start = 0; start < items.length; start += size) {
    for (const result of yield* Effect.forEach(items.slice(start, start + size), step)) {
      results.push(result);
    }
    options.progress?.(results.length, items.length);
    yield* options.frame ?? Effect.yieldNow;
  }
  return results;
});
