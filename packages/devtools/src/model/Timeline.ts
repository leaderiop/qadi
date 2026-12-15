/**
 * One ordered timeline, folded from records that arrive however they arrive.
 *
 * The devtools reads several processes at once — a browser's own decision log,
 * a server's SSE stream, an aggregator merging replicas — and none of them
 * promises order, uniqueness or completeness across sources. `EventSource`
 * reconnects on its own and re-reads the server's backlog, so the same record
 * arrives twice; a merge interleaves
 * two clocks, so records arrive out of order; and a decision's obligation
 * outcome is emitted from a different module *after* `evaluate` returned, so the
 * two halves of one story arrive separately and sometimes backwards.
 *
 * This module absorbs all of that and nothing else does. Everything downstream —
 * pairing, filters, the screens — reads entries and may assume they are ordered,
 * unique and joined.
 *
 * **A pure fold, not a store.** `ingest` returns a new timeline rather than
 * mutating one, so every property here is testable by calling a function with an
 * array, and the React layer's subscription is a thin wrapper rather than the
 * thing under test. That is the same division `@qadi/react` draws between the
 * atom graph and the components.
 */
import * as Data from "effect/Data";
import * as Order from "effect/Order";
import type { DecisionRecord, ObligationRecord, SinkRecord, StoredRecord } from "@qadi/core";
import { DEFAULT_LOG_CAPACITY, sinkRecordOrder } from "@qadi/core";
import { sameElements } from "./ExternalStore.ts";

/** One evaluation, as one process saw it. */
export class TimelineDecision extends Data.TaggedClass("TimelineDecision")<{
  readonly evaluationId: string;
  readonly environment: string;
  readonly at: number;
  readonly decision: DecisionRecord;
  /**
   * What happened at the obligation gate, once it is known.
   *
   * `undefined` covers two different situations and the screens must say which:
   * the decision carried no obligations, or it did and the outcome has not
   * arrived. `decision.outcome` tells them apart — an allow with a non-empty
   * `obligations` array and no record here is still in flight.
   */
  readonly obligations: ObligationRecord | undefined;
}> {}

/**
 * An obligation outcome whose decision never arrived.
 *
 * Kept rather than dropped. A binding obligation nobody discharged turns an
 * allow into a refusal at the enforcement boundary, so "something was refused
 * and I cannot show you what it was" is a fact a reviewer needs — and silently
 * discarding it is how a log comes to disagree with what the caller saw.
 */
export class TimelineOrphan extends Data.TaggedClass("TimelineOrphan")<{
  readonly evaluationId: string;
  readonly environment: string;
  readonly at: number;
  readonly obligations: ObligationRecord;
}> {}

export type TimelineEntry = TimelineDecision | TimelineOrphan;

export interface Timeline {
  readonly entries: ReadonlyArray<TimelineEntry>;
  readonly capacity: number;
}

/**
 * How many entries a timeline keeps by default: the decision log's own bound.
 *
 * Defined as core's `DEFAULT_LOG_CAPACITY` rather than a literal kept equal to
 * it by a comment, so a reader of a default log is not bounded twice by two
 * numbers that drifted apart.
 */
export const DEFAULT_TIMELINE_CAPACITY: number = DEFAULT_LOG_CAPACITY;

export const emptyTimeline = (options?: { readonly capacity?: number }): Timeline => {
  const capacity = options?.capacity ?? DEFAULT_TIMELINE_CAPACITY;
  // Non-negative rather than positive, unlike the decision log's: a
  // zero-capacity timeline is a coherent "keep nothing" view, where a log's
  // capacity also sizes a `PubSub` that would be silently dead at zero.
  // Checked here for the reason the log gives
  // — a negative bound makes the drop loop's exit condition unsatisfiable and a
  // `NaN` one makes it always false, unbounding a thing asked to be bounded.
  if (!(Number.isInteger(capacity) && capacity >= 0)) {
    throw new Error(`emptyTimeline: capacity must be a non-negative integer, got ${capacity}`);
  }
  return { entries: [], capacity };
};

/**
 * What a fold did to a timeline, as the pair index must follow it (DVMOD-02).
 *
 * `removed` and `replaced` name entries of the timeline that was folded into, and `added` the
 * entries only the next one has, all by identity, so the index touches only the families they
 * belong to. Read off the fold rather than diffed from two timelines: a slot evicted and then
 * re-sent in one batch is a removal and an addition, and two timelines show it as a replacement.
 */
export interface TimelineChange {
  readonly timeline: Timeline;
  /** Entries the next timeline lacks: evicted, or an orphan that joined its decision. */
  readonly removed: ReadonlyArray<TimelineEntry>;
  /** Entries only the next timeline has, in timeline order. */
  readonly added: ReadonlyArray<TimelineEntry>;
  /** An entry and the one that took its place **in place**: an outcome merged into its decision. */
  readonly replaced: ReadonlyArray<readonly [TimelineEntry, TimelineEntry]>;
  /**
   * How many of the batch's records the timeline does not hold (DVDATA-07): records of an entry the
   * batch made and the bound evicted before the batch ended, whether it was pushed out by a newer
   * record or sorted below a full ring's window. A retention eviction of an entry the timeline
   * already held and a record that repeats a held slot are not counted.
   */
  readonly lost: number;
  /**
   * The batch's records that took a slot: every one but a repeat of a slot the timeline, or an earlier record of the
   * batch, already held. One the bound evicted before the batch ended is still admitted, so a reader that counts what
   * arrived (the coverage store) never counts a replayed backlog twice, and never misses what the ring dropped.
   */
  readonly admitted: ReadonlyArray<StoredRecord>;
}

const NO_ENTRIES: ReadonlyArray<TimelineEntry> = Object.freeze([]);
const NO_RECORDS: ReadonlyArray<StoredRecord> = Object.freeze([]);
const NO_REPLACED: ReadonlyArray<readonly [TimelineEntry, TimelineEntry]> = Object.freeze([]);

const unchanged = (timeline: Timeline, lost: number, admitted: ReadonlyArray<StoredRecord>): TimelineChange => ({
  timeline,
  removed: NO_ENTRIES,
  added: NO_ENTRIES,
  replaced: NO_REPLACED,
  lost,
  admitted,
});

/** One evaluation's entries in one environment, each kind in timeline order. */
interface Family {
  readonly decisions: Array<TimelineDecision>;
  readonly orphans: Array<TimelineOrphan>;
}

/**
 * Folds a batch in, in one pass, and answers what changed.
 *
 * The result is what folding the records in arrival order, one at a time, answers: the same
 * entries in the same order, the same slot kept and the same eviction, which the oracle
 * property pins (ADR-QD-241). It is one pass because the batch is walked once against indexes
 * of the evaluations it names, and the timeline is placed into, not searched, per record:
 * each newcomer lands by a binary search on a working list and each eviction moves a cursor.
 * The batch is not sorted ahead of its fold, deliberately: whether a record joins an orphan,
 * merges into a decision or is a repeat depends on what an earlier record of the batch left
 * and on what the bound already evicted, so a sorted batch would answer a different timeline.
 * Nothing is published here, so a store that holds the result publishes once.
 *
 * Every rejection is silent by design: a duplicate is not an error, it is the ordinary
 * consequence of a feed that replays and a client that reconnects. A batch that changes
 * nothing returns the timeline it was given, so a store that compares by identity publishes
 * nothing for it (ADR-QD-191).
 */
export const ingestMany = (self: Timeline, records: ReadonlyArray<StoredRecord>): TimelineChange => {
  if (records.length === 0) return unchanged(self, 0, NO_RECORDS);

  const families = new Map<string, Map<string, Family>>();
  const touch = (environment: string, evaluationId: string): Family => {
    let byId = families.get(environment);
    if (byId === undefined) {
      byId = new Map();
      families.set(environment, byId);
    }
    let family = byId.get(evaluationId);
    if (family === undefined) {
      family = { decisions: [], orphans: [] };
      byId.set(evaluationId, family);
    }
    return family;
  };
  // Only the evaluations the batch names are indexed, so a small batch costs one pass over the
  // retained entries and builds nothing for the rest.
  for (const { environment, record } of records) touch(environment, record.evaluationId);
  for (const entry of self.entries) {
    const family = families.get(entry.environment)?.get(entry.evaluationId);
    if (family === undefined) continue;
    if (entry._tag === "TimelineDecision") family.decisions.push(entry);
    else family.orphans.push(entry);
  }

  const retained = new Set(self.entries);
  const list: Array<TimelineEntry> = [...self.entries];
  // Eviction moves this cursor instead of shifting the list.
  let head = 0;
  // An outcome merged into a decision the timeline held, by the entry that now stands for it.
  const origins = new Map<TimelineEntry, TimelineEntry>();
  // How many of the batch's records each entry the batch made stands for; an entry the timeline
  // already held stands for none, so its eviction is the bound working and counts nothing.
  const weights = new Map<TimelineEntry, number>();
  let lost = 0;
  const admitted: Array<StoredRecord> = [];

  const isAfterAt = (index: number, entry: TimelineEntry): boolean => {
    const held = list[index];
    return held !== undefined && isAfter(held, entry);
  };
  /** The first index whose entry must come after `entry`: where a newcomer lands, after its equals. */
  const firstAfter = (entry: TimelineEntry): number => {
    let low = head;
    let high = list.length;
    while (low < high) {
      const middle = (low + high) >>> 1;
      if (isAfterAt(middle, entry)) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  // The entry is among those that tie with it, which all precede the first one after it. `-1` when it is not
  // in the live window: no input reaches that today, because `forget` takes an evicted entry out of its family
  // before a lookup can name it, but a `-1` handed to `splice` would remove the last entry silently.
  const positionOf = (entry: TimelineEntry): number => {
    let at = firstAfter(entry) - 1;
    while (at >= head && list[at] !== entry) at -= 1;
    return at < head ? -1 : at;
  };
  const place = (entry: TimelineEntry): void => {
    list.splice(firstAfter(entry), 0, entry);
  };
  const insertInFamily = <E extends TimelineEntry>(held: Array<E>, entry: E): void => {
    const at = held.findIndex((existing) => isAfter(existing, entry));
    held.splice(at === -1 ? held.length : at, 0, entry);
  };
  const forget = (entry: TimelineEntry): void => {
    const family = families.get(entry.environment)?.get(entry.evaluationId);
    if (family === undefined) return;
    const held: Array<TimelineEntry> = entry._tag === "TimelineDecision" ? family.decisions : family.orphans;
    const at = held.indexOf(entry);
    if (at !== -1) held.splice(at, 1);
  };
  /** Drops the oldest, as a decision log evicts. */
  const bound = (): void => {
    let oldest = list[head];
    while (oldest !== undefined && list.length - head > self.capacity) {
      head += 1;
      lost += weights.get(oldest) ?? 0;
      forget(oldest);
      oldest = list[head];
    }
  };

  for (const stored of records) {
    const { environment, record } = stored;
    const family = touch(environment, record.evaluationId);
    if (record._tag === "Decision") {
      // Identity is (environment, id, at). Not the id alone: a server decision and its client
      // re-check deliberately *share* one, which is the whole pairing story, and collapsing
      // them here would erase it. Not the whole record either: a structural comparison would
      // cost a deep walk of a policy tree to answer a question these three fields already do.
      if (family.decisions.some((held) => held.at === record.at)) continue;
      admitted.push(stored);
      // An outcome that arrived before its decision is waiting for exactly this.
      const orphan = family.orphans[0];
      if (orphan !== undefined) {
        const at = positionOf(orphan);
        if (at !== -1) list.splice(at, 1);
        family.orphans.shift();
      }
      const entry = new TimelineDecision({
        evaluationId: record.evaluationId,
        environment,
        at: record.at,
        decision: record,
        obligations: orphan?.obligations,
      });
      place(entry);
      weights.set(entry, 1 + (orphan === undefined ? 0 : (weights.get(orphan) ?? 0)));
      insertInFamily(family.decisions, entry);
      bound();
      continue;
    }
    // The latest decision this process made for that evaluation. Latest rather than first
    // because a re-used id means the outcome belongs to the most recent question, and
    // `evaluate` emits at most one outcome per evaluation.
    const target = family.decisions[family.decisions.length - 1];
    if (target === undefined) {
      // No decision shares this evaluation, so anything matching the slot is already an orphan.
      if (family.orphans.some((held) => held.at === record.at)) continue;
      admitted.push(stored);
      const entry = new TimelineOrphan({
        evaluationId: record.evaluationId,
        environment,
        at: record.at,
        obligations: record,
      });
      place(entry);
      weights.set(entry, 1);
      insertInFamily(family.orphans, entry);
      bound();
      continue;
    }
    // Same outcome delivered twice by a replaying feed.
    if (target.obligations?.at === record.at) continue;
    // In place: the outcome does not move the row it belongs to.
    const at = positionOf(target);
    if (at === -1) continue;
    admitted.push(stored);
    const merged = new TimelineDecision({ ...target, obligations: record });
    list.splice(at, 1, merged);
    weights.set(merged, 1 + (weights.get(target) ?? 0));
    family.decisions[family.decisions.length - 1] = merged;
    const origin = retained.has(target) ? target : origins.get(target);
    if (origin !== undefined) origins.set(merged, origin);
  }

  const entries = head === 0 ? list : list.slice(head);
  // A batch can lose records and still leave the entries as they were: all sorted below a full ring's window.
  if (sameElements(entries, self.entries)) return unchanged(self, lost, admitted);

  const kept = new Set(entries);
  const replaced: Array<readonly [TimelineEntry, TimelineEntry]> = [];
  for (const [merged, origin] of origins) if (kept.has(merged)) replaced.push([origin, merged]);
  const replacedOld = new Set(replaced.map(([old]) => old));
  const replacedNew = new Set(replaced.map(([, next]) => next));
  return {
    timeline: { ...self, entries },
    removed: self.entries.filter((entry) => !kept.has(entry) && !replacedOld.has(entry)),
    added: entries.filter((entry) => !retained.has(entry) && !replacedNew.has(entry)),
    replaced,
    lost,
    admitted,
  };
};

/** Folds every record in, as {@link ingestMany} does; the timeline alone, for a caller that holds no index. */
export const ingestAll = (self: Timeline, records: ReadonlyArray<StoredRecord>): Timeline =>
  ingestMany(self, records).timeline;

/**
 * Each entry's key, built once: an entry is immutable, and the grid, the selection and the Changes tab read the key of
 * every held entry on every update, which built a string per entry per frame (128-25's profile). Weak, so it lives as
 * long as the entry does.
 */
const entryKeys = new WeakMap<TimelineEntry, string>();

/**
 * A stable identity for one row.
 *
 * The same three fields the timeline dedupes on, and for the same reason: not
 * the evaluation id alone, because a server decision and its client re-check
 * share one. Serves as a React key and as what a selection holds on to, so that
 * a row surviving a re-fold stays selected and one dropped by capacity can be
 * told apart from one that was never there.
 */
export const entryKey = (entry: TimelineEntry): string => {
  const known = entryKeys.get(entry);
  if (known !== undefined) return known;
  const key = `${entry._tag}|${entry.environment}|${entry.evaluationId}|${entry.at}`;
  entryKeys.set(entry, key);
  return key;
};

/** Folds one record in, and returns the timeline that results: a batch of one. */
export const ingest = (self: Timeline, stored: StoredRecord): Timeline => ingestAll(self, [stored]);

const recordOf = (entry: TimelineEntry): SinkRecord =>
  entry._tag === "TimelineDecision" ? entry.decision : entry.obligations;

/**
 * True when an entry `a` must appear after one `b`, by core's `sinkRecordOrder`
 * over the record each was built from.
 *
 * The comparator is shared — it is the one order a stored record is read in
 * (INV-QD-039), so a merged backlog and this timeline cannot disagree — and this
 * file asks only the greater-than question. A three-way answer was never read
 * here: a newcomer lands before the first existing entry that must come *after* it,
 * and a comparator's `-1` and `0` are the same answer to that. Two unknown (`NaN`)
 * times are equal, so neither is after the other and the newcomer lands after
 * its equals, in arrival order.
 *
 * Hoisted to module scope: it runs once per comparison of every ingested record. Exported
 * from this module only, not from a barrel, so the pair index places an entry in its family
 * by the rule the timeline placed it in the whole (DVMOD-01).
 */
export const isAfter = Order.isGreaterThan(Order.mapInput(sinkRecordOrder, recordOf));
