/**
 * The bulk insert (DVMOD-02, ADR-QD-241): a batch is one pass and one publish.
 *
 * What a batch holds is pinned against the per-record oracle in `PairingOracle.property.test.ts`;
 * these are the cases a reader can check by eye, and the one a backlog of thousands turns on.
 */
import { assert, describe, it } from "@effect/vitest";
import * as Effect from "effect/Effect";
import type { StoredRecord } from "@qadi/core";
import { sourceFromRecords } from "../../src/model/Source.ts";
import { makeTimelineStore, runSource } from "../../src/model/TimelineStore.ts";
import { decisionRecord } from "../helpers.ts";

/** `count` decisions in an order that is not their time order, each its own evaluation. */
const backlogOf = (count: number): ReadonlyArray<StoredRecord> =>
  Array.from({ length: count }, (_, index) =>
    decisionRecord({ evaluationId: `e${index}`, at: (index * 7919) % count }),
  );

describe("a backlog through runSource (DVMOD-02)", () => {
  it.effect("a 5,000-record backlog is one bulk insert and notifies a subscriber exactly once", () =>
    Effect.gen(function* () {
      const store = makeTimelineStore({ capacity: 5000 });
      let notified = 0;
      store.subscribe(() => {
        notified += 1;
      });

      yield* runSource(store, sourceFromRecords(backlogOf(5000)));

      assert.strictEqual(notified, 1);
      assert.strictEqual(store.getSnapshot().entries.length, 5000);
      assert.strictEqual(store.paired().length, 5000);
    }));

  it.effect("a backlog over the capacity notifies once and keeps the newest capacity entries", () =>
    Effect.gen(function* () {
      const store = makeTimelineStore({ capacity: 500 });
      let notified = 0;
      store.subscribe(() => {
        notified += 1;
      });

      yield* runSource(store, sourceFromRecords(backlogOf(5000)));

      assert.strictEqual(notified, 1);
      const entries = store.getSnapshot().entries;
      assert.strictEqual(entries.length, 500);
      // The records' instants are the numbers 0 to 4999, and the newest 500 are 4500 to 4999.
      assert.deepStrictEqual(
        entries.map((entry) => entry.at),
        Array.from({ length: 500 }, (_, index) => 4500 + index),
      );
    }));
});
