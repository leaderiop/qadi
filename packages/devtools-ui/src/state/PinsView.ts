/**
 * What the Pins tab shows and when, as a pure function of the model's pin snapshot (ADR-QD-247, DVPOL-01).
 *
 * `PinsPanel` paints a `PinsLayout` and forwards commands: every word is `pinsText`'s or `dockText.pins`',
 * every count is the model's, and whether a block, a part or a control shows is decided here, so none of it
 * depends on rendering the dock to be tested (INV-QD-478). A control that cannot act carries the reason it cannot,
 * which the panel states beside it, so a disabled button is never mute.
 *
 * Nothing here ranks or recounts: the tally is the model's, and a failed pin is worded by the model as a failure,
 * never as a denial (INV-QD-006).
 */
import * as Match from "effect/Match";
import { dockText, pinsText } from "@qadi/devtools";
import type { PinBadge, PinExpectation, PinRow, PinSession, PinStorageMode, PinsSnapshot, TimelineEntry } from "@qadi/devtools";

/** What a pin command answers; the model does not publish the type by name, so it is read off the command. */
type PinCommandResult = ReturnType<PinSession["pin"]>;

/** The look of a state tag: the verdict tones of `VerdictTreatment`, and the muted outline of a pin that was not run. */
export type PinTone = "allow" | "deny" | "error" | "none" | "muted";

/** A state tag: its word and the tone it is drawn in. */
export interface PinTag {
  readonly text: string;
  readonly tone: PinTone;
}

/** What an expectation makes of a badge, in words; `fail` also draws the card's edge. */
export interface PinMark {
  readonly text: string;
  readonly fail: boolean;
}

/** One badge and, for an asserted pin, whether it holds. */
export interface PinPartView {
  readonly tag: PinTag;
  readonly mark: PinMark | undefined;
}

/** The words of a line that names fields, so each name can be drawn as code: `text` is these parts, joined. */
export interface CodeParts {
  readonly lead: string;
  readonly names: ReadonlyArray<string>;
  readonly separator: string;
  readonly tail: string;
}

/** A line under the badges: muted, or warn for a failure; `code` when it names fields the card draws as code. */
export interface PinLine {
  readonly text: string;
  readonly tone: "muted" | "warn";
  readonly code?: CodeParts;
}

/** A button and, when it cannot act, why. */
export interface ControlView {
  readonly text: string;
  readonly reason: string | undefined;
}

/** One button of the expectation segment. */
export interface ExpectationOption {
  readonly value: PinExpectation | undefined;
  readonly text: string;
  readonly pressed: boolean;
}

/** The rename mode of a card: the input's label and text, and the two ways out. */
export interface RenameView {
  readonly label: string;
  readonly draft: string;
  readonly save: ControlView;
  readonly keep: string;
}

/** One pin as the list draws it. */
export interface PinCardView {
  readonly id: number;
  readonly label: string;
  readonly policy: string;
  readonly origin: string;
  readonly expectation: { readonly group: string; readonly options: ReadonlyArray<ExpectationOption> };
  readonly part: PinPartView;
  /** The draft badge beside the current one; only while the model reports one. */
  readonly draft: { readonly tag: string; readonly part: PinPartView } | undefined;
  /** The 3px warn edge: a current or draft `fail`. The word `fail` is on the card as well. */
  readonly failEdge: boolean;
  readonly lines: ReadonlyArray<PinLine>;
  readonly actions: {
    readonly open: ControlView;
    readonly copy: ControlView;
    readonly rename: string;
    readonly remove: string;
  };
  readonly renaming: RenameView | undefined;
  /** Whether this pin's export block is open under it. */
  readonly exporting: boolean;
}

/** What `Clear stored pins` shows: the button, or, after the first press, the sentence and its two buttons. */
export type ClearView =
  | { readonly confirming: false; readonly button: string }
  | { readonly confirming: true; readonly sentence: string; readonly confirm: string; readonly keep: string };

/** The card shown above the list for a store the dock could not read. */
export interface RefusalView {
  readonly title: string;
  readonly body: string;
  readonly fix: string;
  readonly clear: ClearView;
}

/** The sticky header: the tally, the draft tally and the export button. */
export interface HeaderView {
  readonly tally: string;
  readonly draftTally: string | undefined;
  readonly export: ControlView;
  /** Whether the suite's export block is open under the header. */
  readonly exporting: boolean;
}

/** Everything the panel paints, top-down; a block that does not apply is `undefined`. */
export interface PinsLayout {
  readonly refusal: RefusalView | undefined;
  readonly blocked: string | undefined;
  readonly header: HeaderView | undefined;
  readonly empty: { readonly title: string; readonly body: string; readonly fix: string } | undefined;
  readonly cards: ReadonlyArray<PinCardView>;
  readonly note: string;
}

/** Which export block is open: one pin's, or the suite's under the header. At most one is open at a time (UI-SPEC). */
export type PinsExport = { readonly _tag: "Pin"; readonly id: number } | { readonly _tag: "Suite" };

/**
 * What the panel itself holds: which card is being renamed, with the text typed so far, whether a clear is being
 * confirmed, and which export block is open.
 */
export interface PinsViewState {
  readonly renaming: { readonly id: number; readonly draft: string } | undefined;
  readonly clearing: boolean;
  readonly open: PinsExport | undefined;
}

export const noPinsView: PinsViewState = Object.freeze({ renaming: undefined, clearing: false, open: undefined });

const toneOf: (badge: PinBadge) => PinTone = Match.type<PinBadge>().pipe(
  Match.withReturnType<PinTone>(),
  Match.tagsExhaustive({
    Allowed: () => "allow",
    Denied: () => "deny",
    Failed: () => "error",
    Pending: () => "none",
    Unresolved: () => "muted",
  }),
);

const partOf = (part: { readonly badge: PinBadge; readonly assertion?: "Pass" | "Fail" | undefined }): PinPartView => ({
  tag: { text: pinsText.stateTag(part.badge), tone: toneOf(part.badge) },
  mark: part.assertion === undefined ? undefined : { text: pinsText.assertion(part.assertion), fail: part.assertion === "Fail" },
});

const EXPECTATIONS: ReadonlyArray<{ readonly value: PinExpectation | undefined; readonly text: string }> = [
  { value: undefined, text: dockText.pins.none },
  { value: "Allow", text: dockText.pins.allow },
  { value: "Deny", text: dockText.pins.deny },
];

/** The sentence that says why a failure or an unresolved pin has no verdict, or the failure itself in warn ink. */
const verdictLine = (badge: PinBadge): ReadonlyArray<PinLine> =>
  Match.value(badge).pipe(
    Match.withReturnType<ReadonlyArray<PinLine>>(),
    Match.tags({
      Failed: ({ error }) => [{ text: pinsText.failed(error), tone: "warn" }],
      Unresolved: ({ reason }) => [{ text: pinsText.unresolved(reason), tone: "muted" }],
    }),
    Match.orElse(() => []),
  );

const mutedLine = (text: string | undefined): ReadonlyArray<PinLine> => (text === undefined ? [] : [{ text, tone: "muted" }]);

/** The note naming the fields a replay did not seed, its names kept apart so the card can draw each as code. */
const unseededLine = (fields: PinRow["pin"]["unseeded"]): ReadonlyArray<PinLine> => {
  if (fields === undefined || fields.length === 0) return [];
  const { lead, separator, tail } = pinsText.unseededParts(fields);
  return [{ text: pinsText.unseededNote(fields), tone: "muted", code: { lead, names: fields, separator, tail } }];
};

const linesOf = ({ pin, badge }: PinRow): ReadonlyArray<PinLine> => [
  ...verdictLine(badge),
  ...mutedLine(pinsText.allowedDetail(badge)),
  ...mutedLine(pin.capturedFrom === undefined ? undefined : pinsText.capturedNote(pin.capturedFrom)),
  ...unseededLine(pin.unseeded),
];

const renameOf = (draft: string): RenameView => ({
  label: dockText.pins.pinLabel,
  draft,
  save: { text: dockText.pins.saveLabel, reason: draft.trim() === "" ? dockText.pins.reasons.blankLabel : undefined },
  keep: dockText.pins.keepOldLabel,
});

/** Why `Open in Simulator` cannot act: the pin's policy is one the Simulator cannot be given (a body that does not decode, a name nobody declares). */
const notOpenable = (badge: PinBadge): string | undefined =>
  badge._tag === "Unresolved" && badge.reason._tag !== "CannotRun" ? dockText.pins.reasons.notOpenable : undefined;

const cardOf = (row: PinRow, view: PinsViewState): PinCardView => {
  const { pin, badge, draft } = row;
  return {
    id: pin.id,
    label: pin.label,
    policy: pinsText.policyLine(pin.policy),
    origin: pinsText.originLine(pin.origin),
    expectation: {
      group: dockText.pins.expectation,
      options: EXPECTATIONS.map(({ value, text }) => ({ value, text, pressed: pin.expectation === value })),
    },
    part: partOf(row),
    draft: draft === undefined ? undefined : { tag: pinsText.draftTag, part: partOf(draft) },
    failEdge: row.assertion === "Fail" || draft?.assertion === "Fail",
    lines: linesOf(row),
    actions: {
      open: { text: dockText.pins.openInSimulator, reason: notOpenable(badge) },
      copy: { text: dockText.pins.copyAsTest, reason: badge._tag === "Unresolved" ? dockText.pins.reasons.notExportable : undefined },
      rename: dockText.pins.renamePin,
      remove: dockText.pins.removePin,
    },
    renaming: view.renaming?.id === pin.id ? renameOf(view.renaming.draft) : undefined,
    exporting: view.open?._tag === "Pin" && view.open.id === pin.id,
  };
};

const clearOf = (view: PinsViewState): ClearView =>
  view.clearing
    ? { confirming: true, sentence: dockText.pins.clearConfirm, confirm: dockText.pins.clearStored, keep: dockText.pins.keepStored }
    : { confirming: false, button: dockText.pins.clearStored };

const headerOf = (snapshot: PinsSnapshot, view: PinsViewState): HeaderView | undefined => {
  if (snapshot.rows.length === 0) return undefined;
  const asserted = snapshot.rows.some(({ pin }) => pin.expectation !== undefined);
  return {
    tally: pinsText.tally(snapshot.tally),
    draftTally: snapshot.draftTally === undefined ? undefined : pinsText.draftTally(snapshot.draftTally),
    export: { text: dockText.pins.exportPins, reason: asserted ? undefined : dockText.pins.reasons.exportDisabled },
    // A suite of no asserted pin has no block: the button says why, and an open block closes with the last expectation.
    exporting: asserted && view.open?._tag === "Suite",
  };
};

/** The layout of `snapshot`, kept where the page's storage keeps its pins (`mode`). */
export const pinsView = (snapshot: PinsSnapshot, mode: PinStorageMode, view: PinsViewState): PinsLayout => {
  const { storage } = snapshot;
  return {
    refusal: storage._tag === "Unreadable" ? { ...pinsText.refusal(storage.reason), clear: clearOf(view) } : undefined,
    blocked: storage._tag === "Unavailable" ? pinsText.blocked(storage.detail) : undefined,
    header: headerOf(snapshot, view),
    empty: snapshot.rows.length === 0 ? pinsText.empty : undefined,
    cards: snapshot.rows.map((row) => cardOf(row, view)),
    note: pinsText.storageNote(mode),
  };
};

/**
 * What the polite region says of a pin command the list refused, `undefined` for one it took (or one that changed nothing):
 * the list is full, the question holds a value JSON cannot carry, or the list would be longer than it may be stored.
 */
export const refusalAnnouncement: (result: PinCommandResult | undefined) => string | undefined = (result) =>
  result === undefined
    ? undefined
    : Match.value(result).pipe(
        Match.withReturnType<string | undefined>(),
        Match.tagsExhaustive({
          Pinned: () => undefined,
          Full: ({ bound }) => pinsText.announce.full(bound),
          NotJson: () => pinsText.announce.notJson(),
          TooLong: ({ bound }) => pinsText.announce.tooLong(bound),
        }),
      );

/** What the polite region says of a rename: the pin's new label, or the refusal; nothing when the label was already that. */
export const renameAnnouncement = (result: PinCommandResult | undefined): string | undefined =>
  refusalAnnouncement(result) ?? (result?._tag === "Pinned" ? pinsText.announce.renamed(result.pin.label) : undefined);

/** What the polite region says of a pin command: the refusal, or the pinned sentence (naming the captured source for a live or snapshot run). */
export const pinAnnouncement = (result: PinCommandResult | undefined): string | undefined =>
  refusalAnnouncement(result) ?? (result?._tag === "Pinned" ? pinsText.announce.pinned(result.pin.label, result.pin.capturedFrom) : undefined);

/**
 * What the polite region says of `Pin question` on a log entry: the pin command's sentence, and for a record whose outcome
 * was withheld from this viewer, the sentence that the pin asserts its own expectation and not that outcome (the `Test`
 * sub-view refuses such a record, and the pin card's own export does not, so the two are not left to disagree unsaid).
 */
export const pinEntryAnnouncement = (entry: TimelineEntry, result: PinCommandResult | undefined): string | undefined =>
  entry._tag === "TimelineDecision" && entry.decision.outcome._tag === "Withheld" && result?._tag === "Pinned"
    ? pinsText.announce.pinnedFromWithheld(result.pin.label)
    : pinAnnouncement(result);

/** What the polite region says of an update of the pin the Simulator was opened from: the new label's sentence, or the refusal. */
export const updateAnnouncement = (result: PinCommandResult | undefined): string | undefined =>
  refusalAnnouncement(result) ?? (result?._tag === "Pinned" ? pinsText.announce.updated(result.pin.label) : undefined);

/** One of the Simulator's two pin buttons. */
export interface SimulatorPinButton {
  readonly kind: "update" | "pin";
  readonly text: string;
  /** `aria-disabled`: a run is in flight, and a pin made now would read a form the run is still using. */
  readonly disabled: boolean;
}

/** What the Simulator's controls row adds for pins: the muted line when it was opened from a pin, then `Update pin` (only then) and `Pin question`. */
export interface SimulatorPinControls {
  readonly editing: string | undefined;
  readonly buttons: ReadonlyArray<SimulatorPinButton>;
}

/** The Simulator's pin controls for `pins`, disabled while a run is in flight (`running`), as `run` is. */
export const simulatorPinControls = (pins: PinsSnapshot, running: boolean): SimulatorPinControls => {
  const update: ReadonlyArray<SimulatorPinButton> = pins.editing === undefined ? [] : [{ kind: "update", text: dockText.pins.updatePin, disabled: running }];
  return {
    editing: pins.editing === undefined ? undefined : dockText.pins.editing(pins.editing.label),
    buttons: [...update, { kind: "pin", text: dockText.pins.pinQuestion, disabled: running }],
  };
};
