/**
 * The pending batch a frame-paced feed folds once per frame (DVMOD-02).
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as Fiber from "effect/Fiber";
import * as TestClock from "effect/testing/TestClock";
import type { StoredRecord } from "@qadi/core";
import { makeFrameBatchUnsafe } from "../../src/model/FrameBatch.ts";
import { decisionRecord } from "../helpers.ts";

const record = (evaluationId: string): StoredRecord => decisionRecord({ evaluationId, at: 100 });
const ids = (records: ReadonlyArray<StoredRecord>): ReadonlyArray<string> => records.map((r) => r.record.evaluationId);

describe("a frame batch", () => {
  it("take returns what was offered, in order, and empties the batch", () => {
    const batch = makeFrameBatchUnsafe(5);
    batch.offer([record("a"), record("b")]);
    batch.offer([record("c")]);
    assert.strictEqual(batch.pending(), 3);

    assert.deepStrictEqual(ids(batch.take()), ["a", "b", "c"]);
    assert.strictEqual(batch.pending(), 0);
    assert.deepStrictEqual(batch.take(), []);
  });

  it("an offer past the capacity drops the oldest pending records and counts them", () => {
    const batch = makeFrameBatchUnsafe(3);
    batch.offer([record("a"), record("b")]);
    batch.offer([record("c"), record("d"), record("e")]);

    assert.strictEqual(batch.overflow(), 2);
    assert.deepStrictEqual(ids(batch.take()), ["c", "d", "e"]);
  });

  it("a single chunk larger than the capacity keeps only its newest records", () => {
    const batch = makeFrameBatchUnsafe(2);
    batch.offer([record("a"), record("b"), record("c"), record("d")]);

    assert.strictEqual(batch.overflow(), 2);
    assert.deepStrictEqual(ids(batch.take()), ["c", "d"]);
  });

  it("a capacity of zero holds nothing and counts every record", () => {
    const batch = makeFrameBatchUnsafe(0);
    batch.offer([record("a"), record("b")]);

    assert.strictEqual(batch.pending(), 0);
    assert.strictEqual(batch.overflow(), 2);
  });

  it("reset empties the batch and sets a new capacity, and the overflow count stays", () => {
    const batch = makeFrameBatchUnsafe(1);
    batch.offer([record("a"), record("b")]);
    batch.reset(3);
    assert.strictEqual(batch.pending(), 0);
    assert.strictEqual(batch.overflow(), 1);

    batch.offer([record("c"), record("d"), record("e")]);
    assert.strictEqual(batch.overflow(), 1);
    assert.deepStrictEqual(ids(batch.take()), ["c", "d", "e"]);
  });

  it.effect("ready stays suspended while the batch is empty, even as the clock moves", () =>
    Effect.gen(function* () {
      const batch = makeFrameBatchUnsafe(2);
      const waiter = yield* Effect.forkChild(batch.ready);
      yield* TestClock.adjust("1 minute");
      assert.isUndefined(waiter.pollUnsafe());

      batch.offer([record("a")]);
      yield* Fiber.join(waiter);

      batch.take();
      const again = yield* Effect.forkChild(batch.ready);
      yield* TestClock.adjust("1 minute");
      assert.isUndefined(again.pollUnsafe());
    }),
  );
});
