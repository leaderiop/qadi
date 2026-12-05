/**
 * The store against the pre-phase fold and pairing (ADR-QD-241, DVMOD-01).
 *
 * The oracle files hold today's `ingest`, `insert`, `bound` and `pairedEntries` verbatim, so a
 * failure here means the store diverged from them, not that this file is stale.
 */
import { assert, describe, it } from "@effect/vitest";
import * as FastCheck from "fast-check";
import type { StoredRecord } from "@qadi/core";
import { Decided } from "@qadi/core";
import { emptyTimeline } from "../../src/model/Timeline.ts";
import { pairedEntries } from "../../src/model/Pairing.ts";
import { makeTimelineStore } from "../../src/model/TimelineStore.ts";
import { allow, decisionRecord, deny, failedRecord, obligationRecord } from "../helpers.ts";
import { oraclePairedEntries } from "../oracle/Pairing.oracle.ts";
import { operationsOf, scenarioArbitrary } from "../oracle/records.arbitrary.ts";
import { oracleIngest, oracleIngestAll } from "../oracle/Timeline.oracle.ts";

const decided = (evaluationId: string, at: number, environment: string, denied = false) =>
  decisionRecord({
    evaluationId,
    at,
    environment,
    outcome: new Decided({ decision: denied ? deny({ evaluationId }) : allow({ evaluationId }) }),
  });

/** Ten records: out of order, one repeated slot, one evaluation in two environments, one orphan. */
const fixedSequence: ReadonlyArray<StoredRecord> = [
  decided("a", 350, "Server"),
  decided("a", 400, "Client", true),
  decided("b", 200, "Server", true),
  decided("c", 250, "Server"),
  obligationRecord({ evaluationId: "c", at: 251, environment: "Server" }),
  obligationRecord({ evaluationId: "ghost", at: 300, environment: "Server" }),
  decided("d", 120, "Server"),
  decided("b", 200, "Server", true),
  decided("e", 450, "Server"),
  failedRecord({ evaluationId: "f", at: 500, environment: "Server" }),
];

describe("the store agrees with the pre-phase oracle (ADR-QD-241, DVMOD-01)", () => {
  it("a store fed one record at a time holds the oracle's timeline and pairing on a fixed sequence", () => {
    const capacity = 6;
    const store = makeTimelineStore({ capacity });
    for (const record of fixedSequence) store.accept(record);

    const oracle = oracleIngestAll(emptyTimeline({ capacity }), fixedSequence);
    // The case reaches what it is for: evictions, a surviving orphan and a disagreeing pair.
    const paired = oraclePairedEntries(oracle);
    assert.strictEqual(oracle.entries.length, capacity);
    assert.isTrue(oracle.entries.some((entry) => entry._tag === "TimelineOrphan"));
    assert.isTrue(paired.some((row) => row.role === "Origin" && row.disagrees));
    assert.deepStrictEqual(store.getSnapshot(), oracle);
    assert.deepStrictEqual(pairedEntries(store.getSnapshot()), paired);
    // The store's own rows, built as each record arrived, are the oracle's.
    assert.deepStrictEqual(store.paired(), paired);
  });

  it("a store fed any generated sequence, with replays, evictions and a resize, holds the oracle's timeline and pairing, whole and incremental, after every record", () => {
    const numRuns = 1000;
    let runs = 0;
    let comparisons = 0;
    FastCheck.assert(
      FastCheck.property(scenarioArbitrary, (scenario) => {
        runs += 1;
        const store = makeTimelineStore({ capacity: scenario.capacity });
        let oracle = emptyTimeline({ capacity: scenario.capacity });
        for (const operation of operationsOf(scenario)) {
          if (operation.kind === "record") {
            store.accept(operation.record);
            oracle = oracleIngest(oracle, operation.record);
          } else {
            // `resize` empties the timeline at a different bound, and changes nothing at the same one.
            const changes = operation.capacity !== oracle.capacity;
            assert.strictEqual(store.resize(operation.capacity), changes);
            if (changes) oracle = emptyTimeline({ capacity: operation.capacity });
          }
          assert.deepStrictEqual(store.getSnapshot(), oracle);
          assert.deepStrictEqual(pairedEntries(store.getSnapshot()), oraclePairedEntries(oracle));
          // The incremental index agrees with the oracle after every step, and answers one array
          // until the next publish.
          assert.deepStrictEqual(store.paired(), oraclePairedEntries(oracle));
          assert.strictEqual(store.paired(), store.paired());
          comparisons += 3;
        }
      }),
      { numRuns },
    );
    assert.strictEqual(runs, numRuns);
    assert.isAbove(comparisons, numRuns);
    // Printed once, for the plan's SUMMARY to record.
    console.info(`PairingOracle property: ${runs} runs, ${comparisons} comparisons`);
  });
});
