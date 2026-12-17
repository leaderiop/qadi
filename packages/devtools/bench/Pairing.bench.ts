/**
 * What pairing costs as the timeline grows (ADR-QD-241, DVMOD-01), the two workloads the model's
 * benchmark criteria name.
 *
 * "One decision into a full store" is the steady state the dock lives in: a timeline already at
 * its capacity N takes one decision, evicts its oldest and reads the rows of the two families
 * that touched. `PairIndex` answers it in the cost of a family, so the criterion is that N = 5000
 * costs at most 1.5 times N = 500. "The oracle's pairing, before" is what the dock paid for the
 * same N before the model rework (`pairedEntries` over the whole timeline); it gates nothing and
 * is the recorded before.
 *
 * Every timeline is built outside the timed function, and 10% of its records share an evaluation
 * id across two environments. The timed function walks a ring of twice N entries, so no iteration
 * repeats a slot that is still held. Titles and bench names are the keys of
 * `model.workloads`: change one and the reader refuses the run.
 */
import { assert, test } from "vitest";
import { decisionRecord } from "../test/helpers.ts";
import { oraclePairedEntries } from "../test/oracle/Pairing.oracle.ts";
import { addEntries, familyRows, pairIndexOf, removeEntries } from "../src/model/PairIndex.ts";
import { emptyTimeline, ingestMany } from "../src/model/Timeline.ts";
import type { TimelineEntry } from "../src/model/Timeline.ts";

const SIZES = [500, 1000, 2000, 5000];
const options = { time: 1000, warmupTime: 300 };

/** Read by every timed function, so none of them can be skipped as dead code. */
const consumed = { rows: 0 };

/**
 * 2 * `size` entries in timeline order, from records of which one in ten is the second
 * environment's copy of the record before it.
 */
const poolOf = (size: number): ReadonlyArray<TimelineEntry> => {
  const length = 2 * size;
  const records = Array.from({ length }, (_, at) => {
    const copy = at % 20 === 1;
    return decisionRecord({
      evaluationId: `ev-${copy ? at - 1 : at}`,
      environment: copy ? "Client" : "Server",
      at,
    });
  });
  const { entries } = ingestMany(emptyTimeline({ capacity: length }), records).timeline;
  assert(entries.length === length, "the pool must hold every record");
  return entries;
};

const entryAt = (pool: ReadonlyArray<TimelineEntry>, step: number): TimelineEntry => {
  const entry = pool[step % pool.length];
  assert(entry !== undefined, "the ring must hold an entry at every step");
  return entry;
};

test("one decision into a full store", async ({ bench }) => {
  for (const size of SIZES) {
    const pool = poolOf(size);
    let index = pairIndexOf(pool.slice(0, size));
    let step = 0;
    await bench(`pair index, N = ${size}`, () => {
      const incoming = entryAt(pool, size + step);
      const outgoing = entryAt(pool, step);
      step += 1;
      index = removeEntries(addEntries(index, [incoming]), [outgoing]);
      consumed.rows += familyRows(index, incoming.evaluationId).length;
      consumed.rows += familyRows(index, outgoing.evaluationId).length;
    }).run(options);
  }
});

test("the oracle's pairing, before", async ({ bench }) => {
  for (const size of SIZES) {
    const timeline = { entries: poolOf(size).slice(0, size), capacity: size };
    await bench(`pairedEntries, N = ${size}`, () => {
      consumed.rows += oraclePairedEntries(timeline).length;
    }).run(options);
  }
});
