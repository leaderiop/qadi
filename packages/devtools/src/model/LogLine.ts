/**
 * One row's cells, read once for the dock and the terminal.
 *
 * The dock's Log paints these cells and `qadi tail` lays the same ones out as a line of text, so a row says the
 * same thing in the same words in both and no cell is computed twice (ADR-QD-246, UI-SPEC rule 1). The island adds
 * only what is its own to a row: the pair cue, the tone a verdict is drawn in and the two flags that style a pair.
 * A cell a record has no value for is blank, because writing `undefined` into a cell is how a reader comes to
 * believe a field held that string. Record text passes through unchanged: escaping it for a terminal is the
 * terminal's job and a text node is the dock's.
 */
import { dockText } from "./DockText.ts";
import { erasedText } from "./RawRecord.ts";
import { erasedInputOf } from "./Replay.ts";
import { entryKey } from "./Timeline.ts";
import type { TimelineEntry } from "./Timeline.ts";
import { verdictOf } from "./Verdict.ts";
import type { Verdict } from "./Verdict.ts";

/** What one row says, as plain text and a closed verdict. */
export interface LogLine {
  /** The entry's key in its timeline. */
  readonly key: string;
  /** When the record was stamped, in epoch milliseconds. */
  readonly at: number;
  readonly environment: string;
  /** `subjectId` is top-level on a decision record for both outcomes, so a failed row names its subject; blank for an unattached outcome. */
  readonly subject: string;
  readonly action: string;
  /** The resource's string id, else the names of its fields; blank when the record has no resource. */
  readonly resource: string;
  /** What the sink's redaction took out of the record's input, or `undefined` when nothing was. */
  readonly erased: string | undefined;
  /** The verdict the row shows: an unattached outcome is `Unknown`, a failed evaluation `Error`. */
  readonly verdict: Verdict;
  /** The verdict's word, from `dockText.verdicts`. */
  readonly verdictLabel: string;
  /** Milliseconds as text, `withheld` for a withheld record, blank where nothing finished (zero would read as instantaneous). */
  readonly duration: string;
  readonly evaluationId: string;
  /** The record's trace id, or blank when it carries none. */
  readonly traceId: string;
  /** The record's span id, or blank when it carries none. */
  readonly spanId: string;
  /** The record's `policyRef`, `inline` for a decision with none, blank for an unattached outcome. */
  readonly policy: string;
  /** What the record's redaction erased, as `erasedText` says it; `undefined` when nothing was erased. */
  readonly erasedDetail: string | undefined;
  /** The ids line: `evaluation {id} · trace {traceId} · span {spanId}`, each of the last two left out when the record has none. */
  readonly ids: string;
}

const subjectOf = (entry: TimelineEntry): string => (entry._tag === "TimelineDecision" ? entry.decision.subjectId : "");

const resourceOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const resource = entry.decision.resource;
  // The id is the field a reader recognises; anything else falls back to the key list, which at least says what the resource was.
  return resource === undefined ? "" : dockText.resourceText(resource);
};

const durationOf = (entry: TimelineEntry): string => {
  if (entry._tag !== "TimelineDecision") return "";
  const outcome = entry.decision.outcome;
  if (outcome._tag === "Withheld") return "withheld";
  return outcome._tag === "Decided" ? String(outcome.decision.durationMillis) : "";
};

const idsOf = (evaluationId: string, traceId: string, spanId: string): string => {
  const { evaluation, trace, span, separator } = dockText.ids;
  return [
    `${evaluation} ${evaluationId}`,
    ...(traceId === "" ? [] : [`${trace} ${traceId}`]),
    ...(spanId === "" ? [] : [`${span} ${spanId}`]),
  ].join(separator);
};

/** The cells of `entry`, computed once. */
export const logLine = (entry: TimelineEntry): LogLine => {
  const decision = entry._tag === "TimelineDecision" ? entry.decision : undefined;
  const record = entry._tag === "TimelineDecision" ? entry.decision : entry.obligations;
  const verdict = verdictOf(entry);
  const traceId = record.traceId ?? "";
  const spanId = record.spanId ?? "";
  return {
    key: entryKey(entry),
    at: entry.at,
    environment: entry.environment,
    subject: subjectOf(entry),
    action: decision?.action ?? "",
    resource: resourceOf(entry),
    erased: decision === undefined ? undefined : erasedInputOf(decision.erased),
    verdict,
    verdictLabel: dockText.verdicts[verdict],
    duration: durationOf(entry),
    evaluationId: entry.evaluationId,
    traceId,
    spanId,
    policy: decision === undefined ? "" : (decision.policyRef ?? "inline"),
    erasedDetail: decision === undefined ? undefined : erasedText(decision.erased),
    ids: idsOf(entry.evaluationId, traceId, spanId),
  };
};
