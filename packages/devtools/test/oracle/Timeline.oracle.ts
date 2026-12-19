/**
 * The ingest the dock had before the model rework, kept as the differential oracle.
 *
 * These are the pre-phase bodies of `ingest`, `ingestAll`, `insert` and `bound`, with the
 * private helpers they close over, copied byte for byte except for the import paths and an
 * `oracle` prefix on each name (ADR-QD-241, DVMOD-01). They are the specification of record
 * for what a fold of records answers, so they must never be edited to match new code: a
 * property that fails against them means the new code diverged, not that this file is stale.
 * Only the entry classes, the `Timeline` types and the unchanged `sameElements` come from
 * `src`; if a later plan changes one of them it copies it here first.
 */
import * as Order from "effect/Order";
import type { DecisionRecord, ObligationRecord, SinkRecord, StoredRecord } from "@qadi/core";
import { sinkRecordOrder } from "@qadi/core";
import { sameElements } from "../../src/model/ExternalStore.ts";
import { TimelineDecision, TimelineOrphan } from "../../src/model/Timeline.ts";
import type { Timeline, TimelineEntry } from "../../src/model/Timeline.ts";

export const oracleIngestAll = (self: Timeline, records: ReadonlyArray<StoredRecord>): Timeline =>
  records.reduce(oracleIngest, self);

export const oracleIngest = (self: Timeline, stored: StoredRecord): Timeline =>
  stored.record._tag === "Decision"
    ? ingestDecision(self, stored.environment, stored.record)
    : ingestObligations(self, stored.environment, stored.record);

const ingestDecision = (self: Timeline, environment: string, record: DecisionRecord): Timeline => {
  // Identity is (environment, id, at). Not the id alone: a server decision and
  // its client re-check deliberately *share* one, which is the whole pairing
  // story, and collapsing them here would erase it. Not the whole record
  // either: a structural comparison would cost a deep walk of a policy tree on
  // every frame to answer a question these three fields already answer.
  if (self.entries.some((e) => e._tag === "TimelineDecision" && sameSlot(e, environment, record))) return self;

  // An outcome that arrived before its decision is waiting for exactly this.
  const orphan = self.entries.find(
    (e): e is TimelineOrphan => e._tag === "TimelineOrphan" && sameEvaluation(e, environment, record),
  );

  const entry = new TimelineDecision({
    evaluationId: record.evaluationId,
    environment,
    at: record.at,
    decision: record,
    obligations: orphan?.obligations,
  });

  // Unconditional: when there is no orphan nothing equals `undefined`, so the
  // filter keeps everything. A guard for that case was dead code — the mutation
  // gate removed it and every test still passed.
  const kept = self.entries.filter((e) => e !== orphan);
  return oracleBound(self, oracleInsert(kept, entry));
};

const ingestObligations = (self: Timeline, environment: string, record: ObligationRecord): Timeline => {
  // The latest decision this process made for that evaluation. Latest rather
  // than first because a re-used id means the outcome belongs to the most
  // recent question, and `evaluate` emits at most one outcome per evaluation.
  const target = last(
    self.entries.filter(
      (e): e is TimelineDecision => e._tag === "TimelineDecision" && sameEvaluation(e, environment, record),
    ),
  );

  if (target === undefined) {
    // No `_tag` check: `target` being undefined means no decision entry shares
    // this evaluation, so anything matching the slot is already an orphan.
    if (self.entries.some((e) => sameSlot(e, environment, record))) return self;
    const entry = new TimelineOrphan({
      evaluationId: record.evaluationId,
      environment,
      at: record.at,
      obligations: record,
    });
    return oracleBound(self, oracleInsert(self.entries, entry));
  }

  // Same outcome delivered twice by a replaying feed.
  if (target.obligations?.at === record.at) return self;

  const merged = new TimelineDecision({ ...target, obligations: record });
  return { ...self, entries: self.entries.map((e) => (e === target ? merged : e)) };
};

const sameSlot = (
  entry: TimelineEntry,
  environment: string,
  record: { evaluationId: string; at: number },
): boolean => sameEvaluation(entry, environment, record) && entry.at === record.at;

const sameEvaluation = (
  entry: TimelineEntry,
  environment: string,
  record: { evaluationId: string },
): boolean => entry.evaluationId === record.evaluationId && entry.environment === environment;

const last = <A>(items: ReadonlyArray<A>): A | undefined => items[items.length - 1];

const recordOf = (entry: TimelineEntry): SinkRecord =>
  entry._tag === "TimelineDecision" ? entry.decision : entry.obligations;

const isAfter = Order.isGreaterThan(Order.mapInput(sinkRecordOrder, recordOf));

export const oracleInsert = (
  entries: ReadonlyArray<TimelineEntry>,
  entry: TimelineEntry,
): ReadonlyArray<TimelineEntry> => {
  const at = entries.findIndex((existing) => isAfter(existing, entry));
  // Ties place the newcomer last among its equals, which is what a log reads
  // like: things that happened at the same instant appear in the order they
  // reached the reader.
  return at === -1
    ? [...entries, entry]
    : [...entries.slice(0, at), entry, ...entries.slice(at)];
};

export const oracleBound = (self: Timeline, entries: ReadonlyArray<TimelineEntry>): Timeline => {
  const kept = entries.slice(Math.max(0, entries.length - self.capacity));
  return sameElements(kept, self.entries) ? self : { ...self, entries: kept };
};
