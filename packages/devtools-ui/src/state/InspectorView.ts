/**
 * The Inspector's frame as pure state: which sub-views a decision has, which one opens, the keys that
 * move between them and the header's lines (ADR-QD-246, DVEXP-07).
 *
 * Everything is keyed by the closed `SubView`, so a view added to the union is a compile error here until
 * it has a position and a label, as `Tabs.ts` does for the dock's own tabs. The sub-view a reader chose is
 * component state that a new selection resets; it is never kept in preferences, so "a decision opens on
 * its default view" holds from every way of selecting one.
 *
 * The header's words are `@qadi/devtools`' (`erasedText`) or one literal here; the component paints them.
 */
import { erasedText, whyNot } from "@qadi/devtools";
import type { TimelineEntry } from "@qadi/devtools";
import type { CopyResult } from "../Clipboard.ts";
import { inOrder } from "./Words.ts";

/** The views the Inspector shows one entry in. */
export type SubView = "whyNot" | "explanation" | "trace" | "rawJson";

const POSITION: Readonly<Record<SubView, number>> = { whyNot: 0, explanation: 1, trace: 2, rawJson: 3 };

const ORDER: ReadonlyArray<SubView> = inOrder<SubView>(POSITION);

/** What each sub-view's tab says. */
export const SUB_VIEW_LABELS: Readonly<Record<SubView, string>> = Object.freeze({
  whyNot: "Why not",
  explanation: "Explanation",
  trace: "Trace",
  rawJson: "Raw JSON",
});

/** The label of the sub-view tablist. */
export const SUB_VIEW_TABLIST_LABEL = "Decision views";

const WITHOUT_WHY_NOT: ReadonlyArray<SubView> = ORDER.filter((view) => view !== "whyNot");

/**
 * The sub-views `entry` has, in tab order.
 *
 * `Why not` exists only for a recorded denial (a trace the decision did not disclose is still one), and is
 * absent rather than disabled for every other entry, so an allow or a failure offers no tab that explains nothing.
 */
export const subViewsOf = (entry: TimelineEntry): ReadonlyArray<SubView> =>
  whyNot(entry)._tag === "NotADenial" ? WITHOUT_WHY_NOT : ORDER;

/** The sub-view a newly selected entry opens on: its first, which is `Why not` for a denial (ADR-QD-246). */
export const defaultSubView = (entry: TimelineEntry): SubView => subViewsOf(entry)[0] ?? "explanation";

/**
 * The sub-view a key on the sub-view tablist moves to, or `undefined` for a key it does not handle.
 *
 * ArrowRight is the next view and ArrowLeft the previous, both wrapping; Home is the first and End the last.
 * A `current` outside `available` answers `undefined` for the arrows, so a stale selection moves nowhere.
 */
export const subViewKey = (key: string, current: SubView, available: ReadonlyArray<SubView>): SubView | undefined => {
  const at = available.indexOf(current);
  if (key === "Home") return available[0];
  if (key === "End") return available[available.length - 1];
  if (at === -1) return undefined;
  if (key === "ArrowRight") return available[(at + 1) % available.length];
  if (key === "ArrowLeft") return available[(at - 1 + available.length) % available.length];
  return undefined;
};

/** The Raw JSON view's lead. */
export const RAW_JSON_LEAD = "The record exactly as this dock's sink received it, after its redaction.";

/** The accessible name of the block that holds the text. */
export const RAW_JSON_BLOCK_LABEL = "Raw JSON of this record";

/** What the Raw JSON view says in place of the block when a record has no encoding. */
export const notEncodableText = (reason: string): string => `This record cannot be encoded: ${reason}.`;

/** How a copy's result reads: its sentence, visible beside the button and announced, and the ink it is drawn in. */
export interface CopyView {
  readonly sentence: string;
  readonly tone: "muted" | "warn";
}

/** One closed row per copy result, so a result the clipboard gains is a compile error until it has words. */
export const COPY_VIEWS: Readonly<Record<CopyResult, CopyView>> = Object.freeze({
  Copied: { sentence: "Raw JSON copied.", tone: "muted" },
  Unavailable: {
    sentence: "Copying is not available on this page. Select JSON, then copy it with your keyboard or menu.",
    tone: "warn",
  },
  Refused: { sentence: "The browser refused the copy. Select JSON, then copy it with your keyboard or menu.", tone: "warn" },
});

/** The ids a sub-view's tab and the one panel carry, derived from the dock's minted panel id so they are unique per mount. */
export const subViewIds = (base: string, view: SubView): string => `${base}-subview-${view}`;

/** The id of the sub-view panel. */
export const subViewPanelId = (base: string): string => `${base}-subview-panel`;

/** One id of the header's ids line: its label, its value and the test id the value's node carries. */
export interface IdPart {
  readonly label: string;
  readonly value: string;
  readonly testId: string;
}

/** What separates the parts of the ids line. */
export const IDS_SEPARATOR = " · ";

/** The header's three lines below the tags; a line with nothing to say is `undefined`. */
export interface HeaderLines {
  readonly policy: string | undefined;
  readonly ids: ReadonlyArray<IdPart>;
  readonly erased: string | undefined;
}

/**
 * The header's lines for `entry`: the policy, every id the record carries and what its redaction erased.
 *
 * A decision reads `policy {name#hash}` or `inline policy`; an orphan names no policy, so it has no line.
 * The trace and span parts are left out when the record has none. An orphan's span id is its own discharge
 * span's, not the decision's.
 */
export const headerLines = (entry: TimelineEntry): HeaderLines => {
  const record = entry._tag === "TimelineDecision" ? entry.decision : entry.obligations;
  const parts: ReadonlyArray<IdPart> = [
    { label: "evaluation", value: entry.evaluationId, testId: "qadi-inspector-id" },
    ...(record.traceId === undefined ? [] : [{ label: "trace", value: record.traceId, testId: "qadi-inspector-trace-id" }]),
    ...(record.spanId === undefined ? [] : [{ label: "span", value: record.spanId, testId: "qadi-inspector-span-id" }]),
  ];
  return { policy: policyLine(entry), ids: parts, erased: erasedText(record.erased) };
};

const policyLine = (entry: TimelineEntry): string | undefined => {
  if (entry._tag === "TimelineOrphan") return undefined;
  return entry.decision.policyRef === undefined ? "inline policy" : `policy ${entry.decision.policyRef}`;
};
