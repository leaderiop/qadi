/**
 * The pairing the dock had before the model rework, kept as the differential oracle.
 *
 * These are the pre-phase bodies of `pairedEntries`, `pairsOf`, `groupByEvaluation` and
 * `roleOf`, copied byte for byte except for the import paths and an `oracle` prefix on each
 * name (ADR-QD-241, DVMOD-01). They are the specification of record for what a pairing
 * answers, so they must never be edited to match new code: a property that fails against
 * them means the new code diverged, not that this file is stale. Only types and the
 * unchanged `verdictOf` come from `src`.
 */
import * as Arr from "effect/Array";
import * as Record from "effect/Record";
import type { PairedEntry, PairRole } from "../../src/model/Pairing.ts";
import type { Timeline, TimelineEntry } from "../../src/model/Timeline.ts";
import { verdictOf } from "../../src/model/Verdict.ts";

export const oraclePairedEntries = (timeline: Timeline): ReadonlyArray<PairedEntry> =>
  timeline.entries.map((entry) => {
    const family = timeline.entries.filter(
      (other) => other.evaluationId === entry.evaluationId,
    );
    return {
      entry,
      role: oracleRoleOf(entry, family),
      partners: family.filter((other) => other !== entry),
      // Compared across the whole family rather than pairwise: three replicas
      // where one disagrees is a disagreement on every row, not on two of them.
      disagrees: new Set(family.map(verdictOf)).size > 1,
    };
  });

export const oraclePairsOf = (
  timeline: Timeline,
): ReadonlyMap<string, ReadonlyArray<TimelineEntry>> => {
  const grouped = oracleGroupByEvaluation(timeline.entries);
  return new Map([...grouped].filter(([, family]) => family.length > 1));
};

const oracleGroupByEvaluation = (
  entries: ReadonlyArray<TimelineEntry>,
): ReadonlyMap<string, ReadonlyArray<TimelineEntry>> =>
  new Map(Record.toEntries(Arr.groupBy(entries, (entry) => entry.evaluationId)));

const oracleRoleOf = (entry: TimelineEntry, family: ReadonlyArray<TimelineEntry>): PairRole => {
  if (family.length < 2) return "Alone";
  return family[0] === entry ? "Origin" : "Continuation";
};
