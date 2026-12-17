/**
 * The one chunk-and-frame runner, pinned: chunks, frames, progress and interruption.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Deferred from "effect/Deferred";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Fiber from "effect/Fiber";
import { runChunked } from "../../src/model/ChunkedRun.ts";

const numbered = (count: number): ReadonlyArray<number> => Array.from({ length: count }, (_, i) => i);

describe("runChunked", () => {
  it.effect("yields the frame once per chunk and reports progress after each", () =>
    Effect.gen(function* () {
      let frames = 0;
      const progress: Array<readonly [number, number]> = [];

      const results = yield* runChunked(
        numbered(120),
        {
          chunk: 50,
          frame: Effect.sync(() => {
            frames += 1;
          }),
          progress: (done, total) => progress.push([done, total]),
        },
        (item) => Effect.succeed(item * 2),
      );

      assert.strictEqual(frames, 3);
      assert.deepStrictEqual(progress, [
        [50, 120],
        [100, 120],
        [120, 120],
      ]);
      assert.deepStrictEqual(results, numbered(120).map((item) => item * 2));
    }));

  it.effect("runs nothing, yields nothing and reports nothing for no items", () =>
    Effect.gen(function* () {
      let steps = 0;
      let frames = 0;
      let reports = 0;

      const results = yield* runChunked(
        [],
        {
          chunk: 50,
          frame: Effect.sync(() => {
            frames += 1;
          }),
          progress: () => {
            reports += 1;
          },
        },
        () =>
          Effect.sync(() => {
            steps += 1;
          }),
      );

      assert.deepStrictEqual(results, []);
      assert.deepStrictEqual([steps, frames, reports], [0, 0, 0]);
    }));

  it.effect("still yields between chunks when no frame is given", () =>
    Effect.gen(function* () {
      let ran = 0;
      const seen: Array<number> = [];
      const watcher = yield* Effect.forkChild(
        Effect.forever(
          Effect.gen(function* () {
            seen.push(ran);
            yield* Effect.yieldNow;
          }),
        ),
      );

      yield* runChunked(numbered(6), { chunk: 2 }, () =>
        Effect.sync(() => {
          ran += 1;
        }),
      );
      yield* Fiber.interrupt(watcher);

      // A fiber beside the run read a count part way through; the steps of a chunk are synchronous, so
      // the turn it got was one the run gave between chunks.
      assert.isTrue(seen.some((count) => count > 0 && count < 6));
    }));

  it.effect("stops at an interruption: no step runs after it and no result is produced", () =>
    Effect.gen(function* () {
      let steps = 0;
      const atFrame = yield* Deferred.make<void>();

      const run = yield* Effect.forkChild(
        runChunked(
          numbered(10),
          {
            chunk: 2,
            frame: Deferred.succeed(atFrame, undefined).pipe(Effect.andThen(Effect.never)),
          },
          () =>
            Effect.sync(() => {
              steps += 1;
            }),
        ),
      );
      yield* Deferred.await(atFrame);
      const exit = yield* Fiber.interrupt(run).pipe(Effect.andThen(Fiber.await(run)));

      assert.strictEqual(steps, 2);
      assert.isTrue(Exit.isFailure(exit));
    }));

  it.effect("reads a chunk under 1 as 1", () =>
    Effect.gen(function* () {
      for (const chunk of [0, -3, Number.NaN, 0.4]) {
        const progress: Array<number> = [];

        yield* runChunked(numbered(3), { chunk, progress: (done) => progress.push(done) }, Effect.succeed);

        assert.deepStrictEqual(progress, [1, 2, 3]);
      }
    }));

  it.effect("rounds a fractional chunk down", () =>
    Effect.gen(function* () {
      const progress: Array<number> = [];

      yield* runChunked(numbered(5), { chunk: 2.9, progress: (done) => progress.push(done) }, Effect.succeed);

      assert.deepStrictEqual(progress, [2, 4, 5]);
    }));

  it.effect("propagates a failing step and runs no later chunk", () =>
    Effect.gen(function* () {
      let frames = 0;

      const exit = yield* Effect.exit(
        runChunked(
          numbered(6),
          {
            chunk: 2,
            frame: Effect.sync(() => {
              frames += 1;
            }),
          },
          (item) => (item === 3 ? Effect.fail("stopped") : Effect.succeed(item)),
        ),
      );

      assert.isTrue(Exit.isFailure(exit));
      assert.strictEqual(frames, 1);
    }));
});
