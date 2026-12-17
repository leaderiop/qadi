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
import { emptyTimeline, ingestMany } from "../../src/model/Timeline.ts";
import { makeTimelineStore, runSource } from "../../src/model/TimelineStore.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";
import { oracleIngestAll } from "../oracle/Timeline.oracle.ts";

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

/** A store with a subscriber that counts its notifications. */
const counted = (capacity?: number) => {
  const store = makeTimelineStore(capacity === undefined ? undefined : { capacity });
  const heard = { notified: 0 };
  store.subscribe(() => {
    heard.notified += 1;
  });
  return { store, heard };
};

const ids = (store: ReturnType<typeof makeTimelineStore>): ReadonlyArray<string> =>
  store.getSnapshot().entries.map((entry) => entry.evaluationId);

describe("acceptMany (DVMOD-02)", () => {
  it("a batch holding one slot twice keeps one entry and publishes once", () => {
    const { store, heard } = counted();
    const same = decisionRecord({ evaluationId: "a", at: 100 });

    store.acceptMany([same, decisionRecord({ evaluationId: "b", at: 200 }), same]);

    assert.deepStrictEqual(ids(store), ["a", "b"]);
    assert.strictEqual(heard.notified, 1);
  });

  it("a batch re-sending slots the timeline holds changes nothing and publishes nothing", () => {
    const { store, heard } = counted();
    const batch = [decisionRecord({ evaluationId: "a", at: 100 }), decisionRecord({ evaluationId: "b", at: 200 })];
    store.acceptMany(batch);
    const held = store.getSnapshot();
    const rows = store.paired();

    store.acceptMany(batch);

    assert.strictEqual(store.getSnapshot(), held);
    assert.strictEqual(store.paired(), rows);
    assert.strictEqual(heard.notified, 1);
  });

  it("an empty batch changes nothing and publishes nothing", () => {
    const { store, heard } = counted();
    const empty = store.getSnapshot();

    store.acceptMany([]);
    assert.strictEqual(store.getSnapshot(), empty);

    store.acceptMany([decisionRecord({ evaluationId: "a", at: 100 })]);
    const held = store.getSnapshot();
    store.acceptMany([]);

    assert.strictEqual(store.getSnapshot(), held);
    assert.strictEqual(heard.notified, 1);
  });

  it("a batch over the capacity keeps the newest capacity entries, and the index holds no evicted entry", () => {
    const { store, heard } = counted(3);
    // One evaluation in two environments, the older half of it below the retained window.
    store.acceptMany([
      decisionRecord({ evaluationId: "p", at: 100, environment: "Server" }),
      decisionRecord({ evaluationId: "q", at: 200 }),
      decisionRecord({ evaluationId: "r", at: 300 }),
      decisionRecord({ evaluationId: "s", at: 400 }),
      decisionRecord({ evaluationId: "p", at: 500, environment: "Client" }),
    ]);

    assert.deepStrictEqual(ids(store), ["r", "s", "p"]);
    assert.strictEqual(heard.notified, 1);
    const rows = store.paired();
    assert.strictEqual(rows.length, 3);
    // `p` lost its Server half to the bound, so its Client half is alone, not paired with a row nobody can see.
    assert.isTrue(rows.every((row) => row.role === "Alone" && row.partners.length === 0));
  });

  it("an outcome whose decision arrives later in the same batch is joined to it", () => {
    const { store } = counted();

    store.acceptMany([
      obligationRecord({ evaluationId: "late", at: 101 }),
      decisionRecord({ evaluationId: "late", at: 100 }),
    ]);

    const [entry, ...rest] = store.getSnapshot().entries;
    assert.strictEqual(rest.length, 0);
    assert.strictEqual(entry?._tag, "TimelineDecision");
    if (entry?._tag === "TimelineDecision") assert.strictEqual(entry.obligations?.at, 101);
  });

  it("an outcome whose decision never arrives stays an orphan", () => {
    const { store } = counted();

    store.acceptMany([
      obligationRecord({ evaluationId: "ghost", at: 101 }),
      decisionRecord({ evaluationId: "other", at: 100 }),
    ]);

    assert.deepStrictEqual(
      store.getSnapshot().entries.map((entry) => [entry._tag, entry.evaluationId]),
      [
        ["TimelineDecision", "other"],
        ["TimelineOrphan", "ghost"],
      ],
    );
  });

  it("an instant the record does not know, NaN, sorts after every known one and keeps arrival order", () => {
    const batch = [
      decisionRecord({ evaluationId: "unknown-1", at: Number.NaN }),
      decisionRecord({ evaluationId: "known", at: 100 }),
      decisionRecord({ evaluationId: "unknown-2", at: Number.NaN }),
    ];
    const folded = ingestMany(emptyTimeline({ capacity: 10 }), batch).timeline;

    assert.deepStrictEqual(folded, oracleIngestAll(emptyTimeline({ capacity: 10 }), batch));
    assert.deepStrictEqual(
      folded.entries.map((entry) => entry.evaluationId),
      ["known", "unknown-1", "unknown-2"],
    );
  });

  it("an entry the batch evicts and re-sends in one batch is seated like a newcomer, behind its ties", () => {
    // `x` (100) is the oldest of a full timeline of ties at 100 and is evicted by `z`; its slot is then sent again.
    const batch = [
      decisionRecord({ evaluationId: "x", at: 100 }),
      decisionRecord({ evaluationId: "y", at: 100 }),
      decisionRecord({ evaluationId: "z", at: 100 }),
      decisionRecord({ evaluationId: "x", at: 100 }),
    ];
    const { store } = counted(2);

    store.acceptMany(batch);

    assert.deepStrictEqual(store.getSnapshot(), oracleIngestAll(emptyTimeline({ capacity: 2 }), batch));
  });

  it("accept is a batch of one: it holds what acceptMany of that record holds", () => {
    const record = decisionRecord({ evaluationId: "a", at: 100 });
    const one = makeTimelineStore({ capacity: 3 });
    const many = makeTimelineStore({ capacity: 3 });
    const earlier = [decisionRecord({ evaluationId: "b", at: 50 }), obligationRecord({ evaluationId: "a", at: 101 })];
    many.acceptMany(earlier);
    for (const prior of earlier) one.accept(prior);

    one.accept(record);
    many.acceptMany([record]);

    assert.deepStrictEqual(one.getSnapshot(), many.getSnapshot());
    assert.deepStrictEqual(one.paired(), many.paired());
  });
});
