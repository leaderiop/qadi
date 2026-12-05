/**
 * What a 5,000-record backlog costs to fold into an empty store (ADR-QD-241, DVMOD-02), the one
 * workload the model's second benchmark criterion names: under 100 ms through `acceptMany`.
 *
 * The backlog is what the dock receives when it opens on a busy server: decisions on
 * `allOf(hasRole, hasPermission)` with a trace, one in ten of them the second environment's copy
 * of the evaluation before it, 2% obligation records that each merge into a decision, and every record
 * arriving in a deterministic shuffle of time order (a fixed seed, so every run measures the same
 * input). The timed function builds the store and its one subscriber as well, because the dock
 * does. Title and bench name are keys of `model.workloads`: change one and the reader refuses
 * the run.
 */
import type { AllowingTrace, StoredRecord } from "@qadi/core";
import { allOf, Decided, hasPermission, hasRole } from "@qadi/core";
import { assert, test } from "vitest";
import { allow, decisionRecord, obligationRecord, read } from "../test/helpers.ts";
import { makeTimelineStore } from "../src/model/TimelineStore.ts";

const BACKLOG = 5000;
const OBLIGATIONS = BACKLOG / 50;
const DECISIONS = BACKLOG - OBLIGATIONS;
const options = { time: 1000, warmupTime: 300 };

const policy = allOf([hasRole("editor"), hasPermission(read)]);

const trace: AllowingTrace = {
  policyTag: "AllOf",
  allowed: true,
  children: [
    { policyTag: "HasRole", allowed: true, children: [], obligations: [] },
    { policyTag: "HasPermission", allowed: true, children: [], obligations: [] },
  ],
  obligations: [],
};

/** A seeded generator (mulberry32), so the shuffle is the same on every run. */
const seeded = (seed: number): (() => number) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffled = <T>(items: ReadonlyArray<T>, random: () => number): ReadonlyArray<T> => {
  const out = [...items];
  for (let at = out.length - 1; at > 0; at -= 1) {
    const other = Math.floor(random() * (at + 1));
    const held = out[at];
    const swapped = out[other];
    assert(held !== undefined && swapped !== undefined, "a shuffle swaps held items");
    out[at] = swapped;
    out[other] = held;
  }
  return out;
};

/** One decision in ten is the second environment's copy of the evaluation before it. */
const isCopy = (at: number): boolean => at % 10 === 1;
const evaluationOf = (at: number): string => `ev-${isCopy(at) ? at - 1 : at}`;
const environmentOf = (at: number): string => (isCopy(at) ? "Client" : "Server");

const backlog = (): ReadonlyArray<StoredRecord> => {
  const decisions = Array.from({ length: DECISIONS }, (_, at) =>
    decisionRecord({
      evaluationId: evaluationOf(at),
      environment: environmentOf(at),
      at: at * 10,
      policy,
      outcome: new Decided({ decision: allow({ evaluationId: evaluationOf(at), trace }) }),
    }),
  );
  // One obligation outcome per 49 decisions, on that decision's own evaluation and environment.
  const obligations = Array.from({ length: OBLIGATIONS }, (_, nth) =>
    obligationRecord({
      evaluationId: evaluationOf(nth * 49),
      environment: environmentOf(nth * 49),
      at: nth * 490 + 1,
    }),
  );
  return shuffled([...decisions, ...obligations], seeded(121));
};

test("a 5,000-record backlog", async ({ bench }) => {
  const records = backlog();
  assert(records.length === BACKLOG, "the backlog must hold 5,000 records");
  // One untimed fold proves what the timed one folds: every decision kept, one publish.
  const probe = makeTimelineStore({ capacity: BACKLOG });
  const heard = { publishes: 0 };
  probe.subscribe(() => {
    heard.publishes += 1;
  });
  probe.acceptMany(records);
  const folded = probe.getSnapshot().entries;
  assert(folded.length === DECISIONS, "the backlog must fold to its decisions");
  assert(
    folded.every((entry) => entry._tag === "TimelineDecision"),
    "every obligation outcome must meet its decision",
  );
  assert(heard.publishes === 1, "the backlog must publish once");

  await bench("acceptMany into an empty store", () => {
    const store = makeTimelineStore({ capacity: BACKLOG });
    store.subscribe(() => undefined);
    store.acceptMany(records);
  }).run(options);
});
