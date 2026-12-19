/**
 * The sentences of the Pins tab, beside the model that holds their values.
 *
 * Words are UI-SPEC's Pins tab, status strip and polite announcement tables, verbatim, so the
 * island, the CLI and the MCP server read one set (ADR-QD-247, BEH-QD-996, BEH-QD-999). Labels are
 * `dockText.pins`, not here. A sentence is built from the value it is given and nothing else, and none
 * is decided here: whether a line shows is the view's question, answered by the value. Counts read
 * through `toLocaleString("en-US")`, so a host's locale never moves a separator or a plural.
 *
 * A failed pin is never worded as a denial (INV-QD-006, T-125-30): its line says `A failure is not a
 * denial.`, and no sentence here reads `ok` for a pin that did not hold its expectation.
 */
import * as Match from "effect/Match";
import type {
  PinAssertion,
  PinBadge,
  PinOrigin,
  PinPolicy,
  PinStorageMode,
  PinStorageRefusal,
  PinTally,
  PinUnresolvedReason,
} from "./Pins.ts";
import type { PinRow } from "./PinSession.ts";
import type { SimulationField } from "./SimulationFields.ts";

/** A `{ title, body, fix }` card, in the shape the dock's other cards take. */
interface PinsCard {
  readonly title: string;
  readonly body: string;
  readonly fix: string;
}

/** A pin made from a run that was not the form's own: its fixtures are what the pin holds. */
type CapturedFrom = "Live" | "Snapshot";

export interface PinsText {
  /**
   * The tally heading: `{p} ok · {f} fail`, then each other non-zero count in the order pending,
   * unresolved, not asserted; with no pin asserted, how many pins there are and that none is.
   */
  readonly tally: (tally: PinTally) => string;
  /** The same sentence for the draft badges, on its own line under the tally. */
  readonly draftTally: (tally: PinTally) => string;
  /** The status strip item: ok, fail and pending, then the draft's ok and fail while a draft badge exists. */
  readonly strip: (tally: PinTally, draftTally: PinTally | undefined) => string;
  /** `ALLOW`, `DENY`, `ERROR`, `PENDING` or `UNRESOLVED`. */
  readonly stateTag: (badge: PinBadge) => string;
  /** `✓ ok` or `! fail`: what a pin's expectation makes of its badge, in words, so a colour is never the only cue. */
  readonly assertion: (assertion: PinAssertion) => string;
  /** `draft`, the tag before a draft badge. */
  readonly draftTag: string;
  /** The state tag, then `✓ ok` or `! fail` when asserted, then `draft` with the draft's own tag and assertion. */
  readonly badgeLine: (row: PinRow) => string;
  /** What an allow exposes and carries, `undefined` when it states nothing beyond the tag. */
  readonly allowedDetail: (badge: PinBadge) => string | undefined;
  /** The failed line; the tag is the error's, never a denial. */
  readonly failed: (error: string) => string;
  /** Why a pin was not run, one sentence per reason. */
  readonly unresolved: (reason: PinUnresolvedReason) => string;
  readonly policyLine: (policy: PinPolicy) => string;
  readonly originLine: (origin: PinOrigin) => string;
  /** The muted note under a pin made from a live or snapshot run. */
  readonly capturedNote: (source: CapturedFrom) => string;
  /** The muted note naming the fields a record's replay did not seed. */
  readonly unseededNote: (fields: ReadonlyArray<SimulationField>) => string;
  /**
   * `unseededNote` in the parts a renderer needs to draw each field name as code: the words before the list, what
   * separates two names, and the words after it. `lead`, the names joined by `separator`, a full stop and `tail`
   * make up `unseededNote` exactly.
   */
  readonly unseededParts: (fields: ReadonlyArray<SimulationField>) => {
    readonly lead: string;
    readonly fields: ReadonlyArray<SimulationField>;
    readonly separator: string;
    readonly tail: string;
  };
  /** The muted line at the panel's foot: where the pins are kept. */
  readonly storageNote: (mode: PinStorageMode) => string;
  /** The notice for a page whose storage cannot be used; `detail` is the store's own reason. */
  readonly blocked: (detail: string) => string;
  /** The reason phrase of a refused stored value. */
  readonly refusalReason: (reason: PinStorageRefusal) => string;
  /** The `Stored pins could not be read.` card, with the reason in its body. */
  readonly refusal: (reason: PinStorageRefusal) => PinsCard;
  /** The card shown with no pin. */
  readonly empty: PinsCard;
  /** The line saying how many pins an export left out for having no expectation. */
  readonly leftOut: (pins: number) => string;
  /** What the polite region says of each pin command; an expectation set and a badge change are never announced. */
  readonly announce: {
    readonly pinned: (label: string, capturedFrom: CapturedFrom | undefined) => string;
    /** A pin made from a record the viewer is not shown the outcome of: what it asserts is its own expectation, never that outcome. */
    readonly pinnedFromWithheld: (label: string) => string;
    readonly full: (bound: number) => string;
    readonly notJson: () => string;
    readonly tooLong: (bound: number) => string;
    readonly updated: (label: string) => string;
    readonly removed: (label: string) => string;
    readonly renamed: (label: string) => string;
    readonly cleared: () => string;
  };
}

const SEPARATOR = " · ";

const count = (value: number): string => value.toLocaleString("en-US");

/** `1 pin`, `2 pins`, `1,200 pins`. */
const counted = (value: number, one: string, many: string): string => `${count(value)} ${value === 1 ? one : many}`;

/** Whether any pin holds or fails its expectation: the line that states `ok` and `fail`. */
const asserted = (tally: PinTally): boolean => tally.passed + tally.failed > 0;

const okAndFail = (tally: PinTally): ReadonlyArray<string> => [`${count(tally.passed)} ok`, `${count(tally.failed)} fail`];

const tally = (counts: PinTally): string => {
  if (!asserted(counts)) {
    const pins = counts.passed + counts.failed + counts.pending + counts.unresolved + counts.unasserted;
    return `${counted(pins, "pin", "pins")}, none asserted.`;
  }
  return [
    ...okAndFail(counts),
    ...(counts.pending > 0 ? [`${count(counts.pending)} pending`] : []),
    ...(counts.unresolved > 0 ? [`${count(counts.unresolved)} unresolved`] : []),
    ...(counts.unasserted > 0 ? [`${count(counts.unasserted)} not asserted`] : []),
  ].join(SEPARATOR);
};

const strip = (counts: PinTally, draftCounts: PinTally | undefined): string =>
  [
    "pins " + okAndFail(counts).join(SEPARATOR),
    ...(counts.pending > 0 ? [`${count(counts.pending)} pending`] : []),
    ...(draftCounts === undefined ? [] : [`draft ${okAndFail(draftCounts).join(SEPARATOR)}`]),
  ].join(SEPARATOR);

const stateTag: (badge: PinBadge) => string = Match.type<PinBadge>().pipe(
  Match.tagsExhaustive({
    Allowed: () => "ALLOW",
    Denied: () => "DENY",
    Failed: () => "ERROR",
    Pending: () => "PENDING",
    Unresolved: () => "UNRESOLVED",
  }),
);

const assertionWord = (assertion: PinAssertion): string => (assertion === "Pass" ? "✓ ok" : "! fail");

/** A part of a row: its tag, then the assertion when it has one. */
const partLine = (part: { readonly badge: PinBadge; readonly assertion?: PinAssertion | undefined }): string =>
  part.assertion === undefined ? stateTag(part.badge) : `${stateTag(part.badge)} ${assertionWord(part.assertion)}`;

const DRAFT_TAG = "draft";

const badgeLine = (row: PinRow): string =>
  row.draft === undefined ? partLine(row) : `${partLine(row)} ${DRAFT_TAG} ${partLine(row.draft)}`;

const allowedDetail = (badge: PinBadge): string | undefined => {
  if (badge._tag !== "Allowed") return undefined;
  const fields =
    badge.fields === undefined
      ? []
      : [badge.fields.length === 0 ? "exposing no fields" : `exposing only ${badge.fields.join(", ")}`];
  const obligations = badge.obligations.length === 0 ? [] : [`with obligations ${badge.obligations.join(", ")}`];
  const parts = [...fields, ...obligations];
  return parts.length === 0 ? undefined : parts.join(SEPARATOR);
};

const unresolved: (reason: PinUnresolvedReason) => string = Match.type<PinUnresolvedReason>().pipe(
  Match.tagsExhaustive({
    UnknownName: ({ name }) => `The host's catalogue declares no policy named ${name}, so this pin cannot run.`,
    Undecodable: ({ detail }) => `This pin's policy no longer decodes: ${detail}.`,
    CannotRun: ({ detail }) => `This pin cannot run: ${detail}.`,
  }),
);

const policyLine: (policy: PinPolicy) => string = Match.type<PinPolicy>().pipe(
  Match.tagsExhaustive({
    Named: ({ name, pinnedAt }) => `policy ${name}, pinned at ${pinnedAt}`,
    Inline: () => "inline policy",
  }),
);

const originLine: (origin: PinOrigin) => string = Match.type<PinOrigin>().pipe(
  Match.tagsExhaustive({
    Simulator: () => "from the Simulator",
    Decision: ({ evaluationId }) => `from evaluation ${evaluationId}`,
    Lens: ({ decisionId }) => `from a guard, decision ${decisionId}`,
  }),
);

const storageNote = (mode: PinStorageMode): string =>
  mode === "Browser"
    ? "Pins are kept in this browser for this site."
    : "Pins are kept for this tab only and end when it closes.";

const refusalReason: (reason: PinStorageRefusal) => string = Match.type<PinStorageRefusal>().pipe(
  Match.tagsExhaustive({
    OtherVersion: () => "they were written by another version of the dock",
    NotJson: () => "they are not valid JSON",
    TooDeep: () => "they are nested too deeply",
    TooMany: ({ bound }) => `they hold more than ${count(bound)} pins`,
    TooLong: ({ bound }) => `they are longer than ${count(bound)} characters`,
    Malformed: () => "they do not match the pin format",
  }),
);

const unseededParts: PinsText["unseededParts"] = (fields) => ({
  lead: "Not seeded from the record:",
  fields,
  separator: ", ",
  tail: "Supply them in the Simulator.",
});

export const pinsText: PinsText = {
  tally,
  draftTally: (counts) => `draft: ${tally(counts)}`,
  strip,
  stateTag,
  assertion: assertionWord,
  draftTag: DRAFT_TAG,
  badgeLine,
  allowedDetail,
  failed: (error) => `! failed: ${error}. A failure is not a denial.`,
  unresolved,
  policyLine,
  originLine,
  capturedNote: (source) =>
    `Pinned from a ${source === "Live" ? "live" : "snapshot"} run: the form's fixtures are pinned, not the answers that run captured.`,
  unseededNote: (fields) => {
    const { lead, separator, tail } = unseededParts(fields);
    return `${lead} ${fields.join(separator)}. ${tail}`;
  },
  unseededParts,
  storageNote,
  blocked: (detail) =>
    `Pins will not be kept: this page's storage is not available (${detail}). They last until the dock closes.`,
  refusalReason,
  refusal: (reason) => ({
    title: "Stored pins could not be read.",
    body: `The pins this browser holds for this site were refused: ${refusalReason(reason)}. Nothing is written over them, so a newer version of the dock can still read them. Pins you add now last until the dock closes.`,
    fix: "Fix: clear them to start a new list here, or open this page with the version of the dock that wrote them.",
  }),
  empty: {
    title: "No pins yet.",
    body: "A pin keeps a question and runs it again, against fixtures, whenever its policy changes. Give it an expectation and it becomes an assertion you can export as a test.",
    fix: "Fix: press Pin question in the Simulator, on a decision in the Inspector, or in a guard's lens popover.",
  },
  leftOut: (pins) => `${counted(pins, "pin has", "pins have")} no expectation and ${pins === 1 ? "was" : "were"} left out.`,
  announce: {
    pinned: (label, capturedFrom) =>
      capturedFrom === undefined
        ? `Pinned: ${label}.`
        : `Pinned: ${label}. Its fixtures are pinned, not the captured answers.`,
    pinnedFromWithheld: (label) => `Pinned: ${label}. The record was withheld from this viewer, so its outcome is not the pin's expectation.`,
    full: (bound) => `Not pinned: the pin list is full at ${counted(bound, "pin", "pins")}. Remove one first.`,
    notJson: () => "Not pinned: this question holds a value JSON cannot carry.",
    // The UI-SPEC states no sentence for this refusal; it is worded as `full` is (decided autonomously).
    tooLong: (bound) => `Not pinned: the pins would be longer than ${count(bound)} characters. Remove one first.`,
    updated: (label) => `Pin updated: ${label}.`,
    removed: (label) => `Pin removed: ${label}.`,
    renamed: (label) => `Pin renamed: ${label}.`,
    cleared: () => "Stored pins cleared.",
  },
};
