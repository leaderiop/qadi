/**
 * The same logical decision, told in two places.
 *
 * A decision made on the server, dehydrated, hydrated on the client and
 * re-checked is **one story with two rows**, and linking them is why
 * `EvaluateOptions.evaluationId` exists at all — the default of minting a fresh
 * id per call is right for a *repeat* of a question and wrong for a
 * *continuation* of one ([ADR-QD-012](../../../../spec/decisions/012-deterministic-time-and-ids.md),
 * as amended).
 *
 * **What this module deliberately does not claim.** The draft design called the
 * two halves `hydrated` and `recheck`, and nothing in a record says which is
 * which: `environment` is a free-form label a sink stamped, and no field marks
 * a record as having come from a dehydrated payload. Inventing that distinction
 * would mean guessing that a row labelled `"Client"` is a re-check, which is
 * false the moment someone labels their processes `"eu-west"` and `"us-east"`.
 *
 * So the roles are derived from the one fact the records really carry: **time**.
 * The earliest row for an evaluation is where the story started; the rest
 * continue it. That is true of a hydrated re-check, of a replica forwarding to
 * an aggregator, and of anything else that shares an id — which is the point.
 */
import * as Arr from "effect/Array";
import * as Record from "effect/Record";
import type { Timeline, TimelineEntry } from "./Timeline.ts";
import { pairedRows, pairIndexOf, type PairedEntry } from "./PairIndex.ts";

export type { PairedEntry, PairRole } from "./PairIndex.ts";

/**
 * Every entry, told what else shares its evaluation.
 *
 * Order is preserved exactly — this annotates the timeline, it does not
 * regroup it. A view that clustered pairs together would break the one property
 * a chronological log has.
 *
 * One grouping pass, then a lookup per entry: linear in the timeline. The rule for a row
 * is `PairIndex.ts`'s, the one the timeline store keeps up to date as records arrive, so a
 * timeline paired whole and one paired incrementally cannot read differently (DVMOD-01).
 */
export const pairedEntries = (timeline: Timeline): ReadonlyArray<PairedEntry> =>
  pairedRows(pairIndexOf(timeline.entries), timeline);

/**
 * The rows of every evaluation that has more than one.
 *
 * Keyed by evaluation id and **not** by environment, which is the opposite of
 * the timeline's own identity rule — deliberately. The timeline keeps a server
 * decision and its client re-check apart because they are two events; this puts
 * them back together because they are one story.
 */
export const pairsOf = (timeline: Timeline): ReadonlyMap<string, ReadonlyArray<TimelineEntry>> => {
  const grouped = groupByEvaluation(timeline.entries);
  return new Map([...grouped].filter(([, family]) => family.length > 1));
};

const groupByEvaluation = (
  entries: ReadonlyArray<TimelineEntry>,
): ReadonlyMap<string, ReadonlyArray<TimelineEntry>> =>
  new Map(Record.toEntries(Arr.groupBy(entries, (entry) => entry.evaluationId)));
