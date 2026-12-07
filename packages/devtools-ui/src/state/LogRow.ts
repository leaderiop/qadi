/**
 * What one log row says, as plain text and closed values (ADR-QD-242, DVISL-04).
 *
 * The cells are the subject, action and resource of the decision, the resource's id (or its
 * keys when it has none), the duration only a decided record has, the pair cue, the erased mark, the
 * evaluation id with the trace and span ids it is described by, and the policy (BEH-QD-986).
 * Nothing here imports React or Effect UI, so a renderer projects a row and writes no word of its own
 * (INV-QD-478). A column a record has no value for renders blank, because writing `undefined` into a
 * cell is how a reader comes to believe a field held that string.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import { displayOfVerdict, entryKey, erasedInputOf, erasedText, explanationFix, explanationText, verdictOf } from "@qadi/devtools";
import type { Counts, DockExplanation, PairedEntry, TimelineEntry, Verdict } from "@qadi/devtools";
import { PARTNER_KEY } from "./Grid.ts";
import { treatmentOf } from "./VerdictTreatment.ts";
import { inOrder, resourceText } from "./Words.ts";
import type { Treatment } from "./VerdictTreatment.ts";

/** A verdict's tag: the word, and the tone it takes (ALLOW tinted, DENY solid, ERROR outlined), as `VerdictTreatment` decides. */
export type VerdictTag = Treatment;

/** The verdicts a filter segment offers, in the order the former `DevtoolsDock` offered. */
export const VERDICT_OPTIONS: ReadonlyArray<Verdict> = inOrder<Verdict>({ Allow: 0, Deny: 1, Error: 2, Unknown: 3 });

/** Whether the body row at `index` takes the alternate stripe. */
export const isStripedRow = (index: number): boolean => index % 2 === 1;

/** The pair column's cue: `⇅ differs`, `⇅ continued` (the origin) or `⇅ continues`. */
export const pairCue = (row: PairedEntry): string | undefined => {
  if (row.partners[0] === undefined) return undefined;
  if (row.disagrees) return "⇅ differs";
  return row.role === "Origin" ? "⇅ continued" : "⇅ continues";
};

/** What a paired row says about reaching its partner; `undefined` for a row alone, which has none. */
export const pairHint = (pair: string | undefined): string | undefined =>
  pair === undefined ? undefined : `Press ${PARTNER_KEY} to move to the other row of this pair.`;

/**
 * The counts of the whole timeline, in the former `DevtoolsDock`'s words: decisions, denied and errors, and the unattached
 * outcomes only when there are any. Never of the filtered rows, so a filter does not move them.
 */
export const countsLine = (counts: Counts): string =>
  `${counts.decisions} decisions · ${counts.denies} denied · ${counts.errors} errors${
    counts.orphans === 0 ? "" : ` · ${counts.orphans} unattached`
  }`;

/** One row's cells. */
export interface LogRowView {
  readonly key: string;
  readonly environment: string;
  readonly subject: string;
  readonly action: string;
  readonly resource: string;
  /** What the sink's redaction took out of the record, or `undefined` when nothing was. */
  readonly erased: string | undefined;
  readonly verdict: VerdictTag;
  readonly duration: string;
  /** `undefined` for a row with no partner: a column of "alone" costs a glance per row. */
  readonly pair: string | undefined;
  /** The pair cell's description: the key that moves to the partner; `undefined` with no pair. */
  readonly pairHint: string | undefined;
  readonly evaluationId: string;
  /** The record's trace id, or blank when it carries none. */
  readonly traceId: string;
  /** The record's span id, or blank when it carries none. */
  readonly spanId: string;
  /** The policy cell: the record's `policyRef`, `inline` for a decision with none, blank for an unattached outcome. */
  readonly policy: string;
  /** What the record's redaction erased, as `erasedText` says it; `undefined` when nothing was erased (or the row is an unattached outcome). */
  readonly erasedDetail: string | undefined;
  readonly differs: boolean;
  readonly continues: boolean;
}

// `subjectId` is top-level on a decision record for both outcomes, so a failed row names its subject.
const subjectOf = (entry: TimelineEntry): string => (entry._tag === "TimelineDecision" ? entry.decision.subjectId : "");

const resourceOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const resource = entry.decision.resource;
  if (resource === undefined) return "";
  // The id is the field a reader recognises; anything else falls back to the key list, which at least says what the resource was.
  return resourceText(resource);
};

/** Blank where there is no duration: a failed evaluation never finished, and zero would read as instantaneous. */
const durationOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const outcome = entry.decision.outcome;
  if (outcome._tag === "Withheld") return "withheld";
  return outcome._tag === "Decided" ? String(outcome.decision.durationMillis) : "";
};

/** The `id` cell's description: `trace {traceId} · span {spanId}`, a part left out when the record has none, `undefined` with neither. */
export const idDescription = (view: Pick<LogRowView, "traceId" | "spanId">): string | undefined => {
  const parts = [
    ...(view.traceId === "" ? [] : [`trace ${view.traceId}`]),
    ...(view.spanId === "" ? [] : [`span ${view.spanId}`]),
  ];
  return parts.length === 0 ? undefined : parts.join(" · ");
};

/** The cells of `row`. */
export const logRowView = (row: PairedEntry): LogRowView => {
  const { entry } = row;
  const decision = entry._tag === "TimelineDecision" ? entry.decision : undefined;
  const pair = pairCue(row);
  const record = entry._tag === "TimelineDecision" ? entry.decision : entry.obligations;
  return {
    key: entryKey(entry),
    environment: entry.environment,
    subject: subjectOf(entry),
    action: decision?.action ?? "",
    resource: resourceOf(entry),
    erased: decision === undefined ? undefined : erasedInputOf(decision.erased),
    verdict: treatmentOf(displayOfVerdict(verdictOf(entry))),
    duration: durationOf(entry),
    pair,
    pairHint: pairHint(pair),
    evaluationId: entry.evaluationId,
    traceId: record.traceId ?? "",
    spanId: record.spanId ?? "",
    policy: decision === undefined ? "" : (decision.policyRef ?? "inline"),
    erasedDetail: decision === undefined ? undefined : erasedText(decision.erased),
    differs: row.disagrees,
    continues: row.role === "Continuation",
  };
};

/** What the log's body shows: the explanation card, the filtered-empty state, or the grid with an optional notice above it. */
export type LogBody = Data.TaggedEnum<{
  Card: { readonly title: string; readonly body: string; readonly fix: string | undefined };
  FilteredEmpty: {};
  Grid: { readonly notice: string | undefined };
}>;

/** Constructors and guards for {@link LogBody}. */
export const LogBody = Data.taggedEnum<LogBody>();

/** The explanations that still say so when rows exist: the stream refused, a feed stopped, or the connection dropped. */
const noticed: (explanation: DockExplanation) => boolean = Match.type<DockExplanation>().pipe(
  Match.tagsExhaustive({
    NoSource: () => false,
    Refused: () => true,
    Stopped: () => true,
    Reconnecting: () => true,
    Connecting: () => false,
    SinkAbsent: () => false,
    ForeignLog: () => false,
    Silent: () => false,
    Showing: () => false,
  }),
);

/**
 * What the log's body is for `records` held, `rows` of them shown by the filter, and the model's explanation.
 *
 * No record at all is the explanation's card, in place of the grid; records hidden by the filter are the
 * filtered-empty state; otherwise the grid, with a one-line notice (the title only) above it when the
 * stream was refused, a feed stopped or the connection dropped, since rows that exist are never replaced.
 * An empty log whose explanation has no card (`Showing`) is an empty grid.
 */
export const logBody = (input: {
  readonly records: number;
  readonly rows: number;
  readonly explanation: DockExplanation;
}): LogBody => {
  const text = explanationText(input.explanation);
  if (input.records === 0) {
    return text === undefined
      ? LogBody.Grid({ notice: undefined })
      : LogBody.Card({ ...text, fix: explanationFix(input.explanation) });
  }
  if (input.rows === 0) return LogBody.FilteredEmpty();
  return LogBody.Grid({ notice: noticed(input.explanation) ? text?.title : undefined });
};
