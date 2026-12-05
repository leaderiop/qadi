/**
 * The drop ledger's words and total, and the timeline store's client-ring count (DVDATA-07).
 *
 * A viewer must see "unknown" after a gap it cannot size, never a reassuring zero, so the table
 * below walks every combination of exact and unknown stages and holds the words to that rule.
 */
import { assert, describe, it } from "@effect/vitest";
import * as FastCheck from "fast-check";
import { GapCount, NO_DROPS } from "@qadi/core";
import {
  describeDrops,
  DropTotal,
  dropTotal,
  fromSource,
  ledgerOf,
  NO_LEDGER,
  sameLedger,
  type DropLedger,
} from "../../src/model/DropLedger.ts";
import { makeTimelineStore } from "../../src/model/TimelineStore.ts";
import { decisionRecord, obligationRecord } from "../helpers.ts";

const exact = (count: number): GapCount => GapCount.Exact({ count });
const unknown = GapCount.Unknown();

const ledger = (
  serverQueue: GapCount,
  disconnectGap: GapCount,
  clientRing: GapCount,
  backgrounded: GapCount,
): DropLedger => ({ serverQueue, disconnectGap, clientRing, backgrounded });

const NAMES = ["server queue", "disconnect gap", "client ring", "backgrounded batch"] as const;

/** What one stage can be in the table: nothing lost, something lost, or unable to say. */
const OPTIONS: ReadonlyArray<GapCount> = [exact(0), exact(2), unknown];

const stages = (value: DropLedger): ReadonlyArray<GapCount> => [
  value.serverQueue,
  value.disconnectGap,
  value.clientRing,
  value.backgrounded,
];

const every = OPTIONS.flatMap((a) =>
  OPTIONS.flatMap((b) => OPTIONS.flatMap((c) => OPTIONS.map((d) => ledger(a, b, c, d)))),
);

describe("the drop total (DVDATA-07)", () => {
  it("DL1 is exact exactly when no stage is unknown, and counts the exact stages either way", () => {
    assert.strictEqual(every.length, 81);
    for (const value of every) {
      const known = stages(value).flatMap((stage) => (GapCount.$is("Exact")(stage) ? [stage.count] : []));
      const sum = known.reduce((a, b) => a + b, 0);
      const total = dropTotal(value);
      assert.strictEqual(total.count, sum);
      assert.strictEqual(DropTotal.$is("Exact")(total), known.length === 4, JSON.stringify(value));
    }
  });

  it("DL2 an unknown stage is never a zero in the words, over every combination", () => {
    for (const value of every) {
      const words = describeDrops(value);
      const total = dropTotal(value);
      const unknownNames = NAMES.filter((_, index) => GapCount.$is("Unknown")(stages(value)[index]));
      const lostNames = NAMES.flatMap((name, index) => {
        const stage = stages(value)[index];
        return stage !== undefined && GapCount.$is("Exact")(stage) && stage.count > 0
          ? [`${name} ${stage.count}`]
          : [];
      });

      if (unknownNames.length === 0) {
        assert.strictEqual(
          words,
          total.count === 0 ? "no records lost" : `${total.count} records lost (${lostNames.join(", ")})`,
        );
        continue;
      }
      assert.notInclude(words, "no records lost");
      // No bare zero, whatever else the words carry.
      assert.notMatch(words, /(^|[^0-9])0([^0-9]|$)/, words);
      for (const name of unknownNames) assert.include(words, name);
      for (const part of lostNames) assert.include(words, part);
      assert.include(
        words,
        total.count === 0 ? "records lost: unknown" : `at least ${total.count} records lost, and a gap of unknown size`,
      );
    }
  });

  it("DL3 the words for each of the four total shapes", () => {
    assert.strictEqual(describeDrops(NO_LEDGER), "no records lost");
    assert.strictEqual(describeDrops(ledger(exact(0), exact(0), exact(6), exact(0))), "6 records lost (client ring 6)");
    assert.strictEqual(
      describeDrops(ledger(exact(3), exact(4), exact(0), exact(1))),
      "8 records lost (server queue 3, disconnect gap 4, backgrounded batch 1)",
    );
    assert.strictEqual(
      describeDrops(ledger(exact(0), unknown, exact(0), exact(0))),
      "records lost: unknown (a gap of unknown size: disconnect gap)",
    );
    assert.strictEqual(
      describeDrops(ledger(unknown, unknown, exact(0), exact(0))),
      "records lost: unknown (a gap of unknown size: server queue, disconnect gap)",
    );
    assert.strictEqual(
      describeDrops(ledger(exact(3), unknown, exact(2), exact(0))),
      "at least 5 records lost, and a gap of unknown size (server queue 3, client ring 2, disconnect gap unknown)",
    );
  });

  it("DL4 one lost record is a record, and a ledger of one reads that way", () => {
    assert.strictEqual(describeDrops(ledger(exact(0), exact(0), exact(1), exact(0))), "1 record lost (client ring 1)");
    assert.include(describeDrops(ledger(exact(0), unknown, exact(1), exact(0))), "at least 1 record lost");
  });
});

describe("the ledger's builders", () => {
  it("DL5 a source's reading becomes its two stages, exact for the queue and as given for the gap", () => {
    assert.deepStrictEqual(fromSource({ serverQueue: 3, disconnectGap: exact(4) }), {
      serverQueue: exact(3),
      disconnectGap: exact(4),
    });
    assert.isTrue(
      sameLedger(
        ledgerOf(fromSource({ serverQueue: 3, disconnectGap: unknown }), 1, 2),
        ledger(exact(3), unknown, exact(1), exact(2)),
      ),
    );
    assert.isTrue(sameLedger(ledgerOf(fromSource(NO_DROPS), 0, 0), NO_LEDGER));
  });

  it("DL6 a source that gave no reading is unknown in both its stages, never nothing lost", () => {
    assert.deepStrictEqual(fromSource(undefined), { serverQueue: unknown, disconnectGap: unknown });
    assert.isFalse(sameLedger(ledgerOf(fromSource(undefined), 0, 0), NO_LEDGER));
  });

  it("DL7 two ledgers are the same when every stage says the same, by value", () => {
    assert.isTrue(sameLedger(ledger(exact(1), unknown, exact(0), exact(2)), ledger(exact(1), unknown, exact(0), exact(2))));
    assert.isFalse(sameLedger(ledger(exact(1), unknown, exact(0), exact(2)), ledger(exact(1), exact(0), exact(0), exact(2))));
    assert.isFalse(sameLedger(ledger(exact(1), unknown, exact(0), exact(2)), ledger(exact(1), unknown, exact(1), exact(2))));
  });
});

const at = (id: number, evaluationId = `e${id}`) => decisionRecord({ evaluationId, at: id });

describe("the store's count of what no snapshot held (DVDATA-07)", () => {
  it("DL8 a batch of ten into a ring of four loses six", () => {
    const store = makeTimelineStore({ capacity: 4 });
    store.acceptMany(Array.from({ length: 10 }, (_, index) => at(index + 1)));

    assert.strictEqual(store.getSnapshot().entries.length, 4);
    assert.strictEqual(store.lost(), 6);
  });

  it("DL9 a batch of four older than a full ring's window loses four, and the snapshot does not move", () => {
    const store = makeTimelineStore({ capacity: 4 });
    store.acceptMany([at(100), at(200), at(300), at(400)]);
    const before = store.getSnapshot();
    let notified = 0;
    store.subscribe(() => {
      notified += 1;
    });

    store.acceptMany([at(1), at(2), at(3), at(4)]);

    assert.strictEqual(store.lost(), 4);
    assert.strictEqual(store.getSnapshot(), before);
    assert.strictEqual(notified, 0);
  });

  it("DL10 filling a ring past its capacity one record at a time loses nothing at any step", () => {
    const store = makeTimelineStore({ capacity: 4 });
    for (let index = 1; index <= 12; index += 1) {
      store.accept(at(index));
      assert.strictEqual(store.lost(), 0, `after record ${index}`);
    }
    assert.strictEqual(store.getSnapshot().entries.length, 4);
  });

  it("DL11 a batch that re-sends held slots loses nothing, and the batch's repeats count nothing", () => {
    const store = makeTimelineStore({ capacity: 4 });
    store.acceptMany([at(1), at(2), at(3), at(4)]);
    store.acceptMany([at(1), at(2), at(3), at(4)]);
    store.acceptMany([at(5), at(5), at(5)]);

    assert.strictEqual(store.lost(), 0);
  });

  it("DL12 an outcome merged into a decision the batch made goes with it, so both records are lost", () => {
    const store = makeTimelineStore({ capacity: 1 });
    // The decision and its outcome are two records; the next decision pushes both out of the one slot.
    store.acceptMany([
      decisionRecord({ evaluationId: "a", at: 10 }),
      obligationRecord({ evaluationId: "a", at: 11 }),
      decisionRecord({ evaluationId: "b", at: 20 }),
    ]);

    assert.strictEqual(store.lost(), 2);
    assert.deepStrictEqual(
      store.getSnapshot().entries.map((entry) => entry.evaluationId),
      ["b"],
    );
  });

  it("DL13 an outcome before its decision is one record lost when its orphan is pushed out, and none when the decision takes it", () => {
    const pushedOut = makeTimelineStore({ capacity: 1 });
    pushedOut.acceptMany([obligationRecord({ evaluationId: "ghost", at: 5 }), decisionRecord({ evaluationId: "b", at: 10 })]);
    assert.strictEqual(pushedOut.lost(), 1);

    const joined = makeTimelineStore({ capacity: 1 });
    joined.acceptMany([obligationRecord({ evaluationId: "z", at: 11 }), decisionRecord({ evaluationId: "z", at: 10 })]);
    assert.strictEqual(joined.lost(), 0);
    assert.strictEqual(joined.getSnapshot().entries.length, 1);
  });

  it("DL14 an outcome that joins a decision the timeline already held is counted lost with it, and the decision alone is retention", () => {
    const store = makeTimelineStore({ capacity: 1 });
    store.accept(decisionRecord({ evaluationId: "a", at: 10 }));
    store.acceptMany([obligationRecord({ evaluationId: "a", at: 11 }), decisionRecord({ evaluationId: "b", at: 20 })]);

    // `a` was held by a snapshot, so its eviction is the bound working; the outcome was never held by one.
    assert.strictEqual(store.lost(), 1);
  });

  it("DL15 the count is cumulative, and `clear` and `resize` leave it", () => {
    const store = makeTimelineStore({ capacity: 2 });
    store.acceptMany([at(1), at(2), at(3), at(4)]);
    assert.strictEqual(store.lost(), 2);

    store.clear();
    assert.strictEqual(store.lost(), 2);
    store.resize(3);
    assert.strictEqual(store.lost(), 2);
    store.acceptMany([at(1), at(2), at(3), at(4), at(5)]);
    assert.strictEqual(store.lost(), 4);
  });

  it("DL16 over any batch of distinct decisions, the records lost and the entries the batch added are the batch", () => {
    FastCheck.assert(
      FastCheck.property(
        FastCheck.integer({ min: 0, max: 6 }),
        FastCheck.array(FastCheck.integer({ min: 1, max: 20 }), { maxLength: 6 }),
        FastCheck.array(FastCheck.integer({ min: 1, max: 20 }), { maxLength: 10 }),
        (capacity, held, batchTimes) => {
          const store = makeTimelineStore({ capacity });
          held.forEach((time, index) => store.accept(at(time, `h${index}`)));
          const retained = new Set(store.getSnapshot().entries);
          const lostBefore = store.lost();

          store.acceptMany(batchTimes.map((time, index) => at(time, `b${index}`)));

          const added = store.getSnapshot().entries.filter((entry) => !retained.has(entry)).length;
          assert.strictEqual(store.lost() - lostBefore + added, batchTimes.length);
        },
      ),
      { numRuns: 500 },
    );
  });
});
