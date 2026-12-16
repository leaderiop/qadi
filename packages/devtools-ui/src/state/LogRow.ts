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
import { displayOfVerdict, dockText, explanationFix, explanationText, logLine } from "@qadi/devtools";
import type { Counts, DockExplanation, LogLine, PairedEntry, Verdict } from "@qadi/devtools";
import { causeCell } from "./CauseView.ts";
import type { CauseCell, JoinRead } from "./CauseView.ts";
import { PARTNER_KEY } from "./Grid.ts";
import { treatmentOf } from "./VerdictTreatment.ts";
import { inOrder } from "./Words.ts";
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
  if (row.disagrees) return dockText.views.rows.pairDiffers;
  return row.role === "Origin" ? dockText.views.rows.pairContinued : dockText.views.rows.pairContinues;
};

/** What a paired row says about reaching its partner; `undefined` for a row alone, which has none. */
export const pairHint = (pair: string | undefined): string | undefined =>
  pair === undefined ? undefined : dockText.views.rows.pairHint(PARTNER_KEY);

/**
 * The counts of the whole timeline, in the former `DevtoolsDock`'s words: decisions, denied and errors, and the unattached
 * outcomes only when there are any. Never of the filtered rows, so a filter does not move them.
 */
export const countsLine: (counts: Counts) => string = dockText.logCounts;

/**
 * One row's cells: `logLine`'s, read once in the model, with the verdict as the word and tone it is drawn in and what only the island adds.
 *
 * Every other cell is `logLine`'s, so a cell the terminal prints is a cell the dock has.
 */
export interface LogRowView extends Omit<LogLine, "verdict"> {
  readonly verdict: VerdictTag;
  /** `undefined` for a row with no partner: a column of "alone" costs a glance per row. */
  readonly pair: string | undefined;
  /** The pair cell's description: the key that moves to the partner; `undefined` with no pair. */
  readonly pairHint: string | undefined;
  readonly differs: boolean;
  readonly continues: boolean;
  /** The `cause` cell and its description, only while the dock has a join (BEH-QD-1074); `undefined` otherwise, and the grid has no such column. */
  readonly cause: CauseCell | undefined;
}

/** The `id` cell's description: `trace {traceId} · span {spanId}`, a part left out when the record has none, `undefined` with neither. */
export const idDescription = (view: Pick<LogRowView, "traceId" | "spanId">): string | undefined => {
  const { trace, span, separator } = dockText.ids;
  const parts = [
    ...(view.traceId === "" ? [] : [`${trace} ${view.traceId}`]),
    ...(view.spanId === "" ? [] : [`${span} ${view.spanId}`]),
  ];
  return parts.length === 0 ? undefined : parts.join(separator);
};

/**
 * The cells of `row`, with the `cause` cell when `join` is given.
 *
 * The join reads the row's stamp and trace id and nothing else, so a row's other cells are the same with it and without it.
 */
export const logRowView = (row: PairedEntry, join?: JoinRead): LogRowView => {
  const line = logLine(row.entry);
  const pair = pairCue(row);
  return {
    ...line,
    verdict: treatmentOf(displayOfVerdict(line.verdict)),
    pair,
    pairHint: pairHint(pair),
    differs: row.disagrees,
    continues: row.role === "Continuation",
    cause: join === undefined ? undefined : causeCell(join.causeOf(line, join.index)),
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

/**
 * The line the Log says above its empty grid, or `undefined` when it says none: a source that answered and has delivered
 * nothing yet (until the Silent card takes over), in the first-decision words, or, once the viewer cleared the view, in the
 * words that say so, because the next decision is then not the first.
 *
 * It is said exactly where {@link logBody} answers a grid for a Log that holds no record: any other explanation has its card.
 */
export const logWaiting = (input: {
  readonly records: number;
  readonly explanation: DockExplanation;
  readonly cleared: boolean;
}): string | undefined => {
  if (input.records !== 0 || !LogBody.$is("Grid")(logBody({ records: 0, rows: 0, explanation: input.explanation }))) return undefined;
  return input.cleared ? dockText.views.log.waitingCleared : dockText.logWaiting;
};
