/**
 * What one log row says, as plain text and closed values (ADR-QD-242, DVISL-04).
 *
 * The cells are today's: the subject, action and resource of the decision, the resource's id (or its
 * keys when it has none), the duration only a decided record has, the pair cue and the erased mark.
 * Nothing here imports React or Effect UI, so a renderer projects a row and writes no word of its own
 * (INV-QD-478). A column a record has no value for renders blank, because writing `undefined` into a
 * cell is how a reader comes to believe a field held that string.
 */
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import { entryKey, erasedInputOf, explanationFix, explanationText, verdictOf } from "@qadi/devtools";
import type { DockExplanation, PairedEntry, TimelineEntry, Verdict } from "@qadi/devtools";

/** A verdict's tag: the word, and the treatment class it takes (ALLOW tinted, DENY solid, ERROR outlined). */
export interface VerdictTag {
  readonly label: string;
  readonly tone: "allow" | "deny" | "error" | "none";
}

const VERDICT_TAGS: Readonly<Record<Verdict, VerdictTag>> = Object.freeze({
  Allow: { label: "ALLOW", tone: "allow" },
  Deny: { label: "DENY", tone: "deny" },
  Error: { label: "ERROR", tone: "error" },
  // An obligation outcome whose decision never arrived: named for what it is, not for what is missing.
  Unknown: { label: "NO DECISION", tone: "none" },
});

/** The verdicts a filter segment offers, in today's order; `VERDICT_TAGS` is what keeps the list closed. */
export const VERDICT_OPTIONS: ReadonlyArray<Verdict> = Object.freeze(["Allow", "Deny", "Error", "Unknown"] as const);

/** The pair column's cue: `⇅ differs`, `⇅ continued` (the origin) or `⇅ continues`. */
export const pairCue = (row: PairedEntry): string | undefined => {
  if (row.partners[0] === undefined) return undefined;
  if (row.disagrees) return "⇅ differs";
  return row.role === "Origin" ? "⇅ continued" : "⇅ continues";
};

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
  readonly evaluationId: string;
  readonly differs: boolean;
  readonly continues: boolean;
}

// `subjectId` is top-level on a decision record for both outcomes, so a failed row names its subject.
const subjectOf = (entry: TimelineEntry): string => (entry._tag === "TimelineDecision" ? entry.decision.subjectId : "");

const resourceOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const resource = entry.decision.resource;
  if (resource === undefined) return "";
  const id = resource["id"];
  // `id` is the field a reader recognises; anything else falls back to the key list, which at least says what the resource was.
  return typeof id === "string" ? id : Object.keys(resource).join(", ");
};

/** Blank where there is no duration: a failed evaluation never finished, and zero would read as instantaneous. */
const durationOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const outcome = entry.decision.outcome;
  if (outcome._tag === "Withheld") return "withheld";
  return outcome._tag === "Decided" ? String(outcome.decision.durationMillis) : "";
};

/** The cells of `row`. */
export const logRowView = (row: PairedEntry): LogRowView => {
  const { entry } = row;
  const decision = entry._tag === "TimelineDecision" ? entry.decision : undefined;
  return {
    key: entryKey(entry),
    environment: entry.environment,
    subject: subjectOf(entry),
    action: decision?.action ?? "",
    resource: resourceOf(entry),
    erased: decision === undefined ? undefined : erasedInputOf(decision.erased),
    verdict: VERDICT_TAGS[verdictOf(entry)],
    duration: durationOf(entry),
    pair: pairCue(row),
    evaluationId: entry.evaluationId,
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
