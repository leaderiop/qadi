/**
 * The Sandbox tab as pure functions of what the controller, the model and the page's pause hold (ADR-QD-248, BEH-QD-1038,
 * DVEXR-03, DVEXR-04, INV-QD-478).
 *
 * The panel paints what is answered here and decides nothing: which card the state section shows, why `Start sandbox` is
 * refused, which segment button is pressed, which questions get a hold row and in what order, and which line a refusal
 * reads as are all decided here, once. Every word is `dockText.sandbox`'s, `sandboxText`'s or the question's own name; a
 * hold is a command on the controller, and nothing here is kept between two renders.
 *
 * **Holds are listed in registration order, one row per `gateKeyOf` key.** One question asked by several guards is one
 * row, keyed by the join the Guards tab uses, and a guard whose question has no key joins no row. `listHolds` adds the
 * held keys the registry does not list (a question whose guards have since unmounted), so a hold is never lost from the
 * list and can always be released.
 */
import * as HashMap from "effect/HashMap";
import * as Option from "effect/Option";
import * as Result from "effect/Result";
import type { AuthSubject } from "@qadi/core";
import { Hold, dockText, displayOfGateState, faultsText, listHolds, sandboxText } from "@qadi/devtools";
import type { CapturedAnswers, GateGroup, Holds, SandboxSource } from "@qadi/devtools";
import type { SandboxRefusal, SandboxState, SandboxYourselfRefusal } from "../sandbox/Sandbox.ts";
import { treatmentOf } from "./VerdictTreatment.ts";
import type { Tone } from "./VerdictTreatment.ts";
import { resourceText } from "./Words.ts";

/** The two sources the sandbox can answer from: there is no live one, by construction. */
export type SandboxSourceId = SandboxSource["_tag"];

/** The hold row's three segment buttons: no hold, then one per way to hold. */
export type HoldChoice = "NotHeld" | Hold["_tag"];

/** A segment button: its words, whether it is the pressed one, and, when it cannot act, the sentence that says why. */
export interface SandboxButton<Id extends string> {
  readonly id: Id;
  readonly text: string;
  readonly pressed: boolean;
  readonly enabled: boolean;
  readonly why: string | undefined;
}

/** The off card, with `Start sandbox` refused or not. */
export interface OffCard {
  readonly _tag: "Off";
  readonly title: string;
  readonly body: string;
  readonly start: string;
  /** Why `Start sandbox` is refused, which the button is described by; `undefined` when it can start. */
  readonly refusal: string | undefined;
}

/** The on state: its heading (the focus target after a start), the detail line and `Reset sandbox`. */
export interface OnCard {
  readonly _tag: "On";
  readonly heading: string;
  readonly detail: string;
  readonly reset: string;
}

export interface DecideSection {
  readonly group: string;
  readonly yourself: SandboxButton<"Yourself">;
  /** The muted line under the segment: whose grants decide, or why the page's own subject cannot be one. */
  readonly line: string;
}

export interface SourceSection {
  readonly group: string;
  readonly buttons: ReadonlyArray<SandboxButton<SandboxSourceId>>;
  readonly note: string;
}

/** The state tag a held question's row shows: the word and the tone of its worst guard's state. */
export interface HoldTag {
  readonly label: string;
  readonly tone: Tone;
}

export interface HoldRow {
  /** The `gateKeyOf` key a command names. */
  readonly key: string;
  /** `{policy ref} · {resource}`: the question as the Guards tab names it. */
  readonly question: string;
  readonly tag: HoldTag | undefined;
  /** The segment's group label, `Hold for {question}`. */
  readonly group: string;
  readonly buttons: ReadonlyArray<SandboxButton<HoldChoice>>;
}

/** What the held-questions section says: rows while on and guarded, else the one muted line that says why there are none. */
export type HoldsSection =
  | { readonly _tag: "Rows"; readonly heading: string; readonly lead: string; readonly rows: ReadonlyArray<HoldRow> }
  | { readonly _tag: "Line"; readonly heading: string; readonly lead: string; readonly text: string };

export interface LaneLine {
  readonly text: string;
  readonly show: string;
}

/** Every section of the tab, in the order it is drawn. */
export interface SandboxTabView {
  readonly state: OffCard | OnCard;
  readonly decide: DecideSection;
  readonly source: SourceSection;
  readonly holds: HoldsSection;
  readonly lane: LaneLine | undefined;
}

/** What the tab is drawn from. */
export interface SandboxViewInput {
  readonly state: SandboxState;
  readonly yourself: Result.Result<AuthSubject, SandboxYourselfRefusal | "NoBinding">;
  /** Whether the page is paused on a recorded moment, which the sandbox cannot be started over. */
  readonly paused: boolean;
  /** The Simulator's capture: what the `Snapshot` source answers from, absent until a live run there took one. */
  readonly capture: CapturedAnswers | undefined;
  /** The source a start would answer from, while no sandbox is on. */
  readonly startSource: SandboxSourceId;
  /** The registered guards grouped by the question they ask. */
  readonly groups: ReadonlyArray<GateGroup>;
  /** How many decisions the sandbox lane holds. */
  readonly laneCount: number;
}

/**
 * Why a start is refused, in the order that matters: a page with no binding cannot be sandboxed at all, a paused page shows a
 * recorded moment, and a page whose own subject the dock does not know needs a subject chosen.
 */
const startRefusalOf = (input: SandboxViewInput): string | undefined => {
  if (Result.isFailure(input.yourself) && input.yourself.failure === "NoBinding") return sandboxText.tab.startRefusedNoBinding;
  if (input.paused) return sandboxText.tab.startRefusedPaused;
  return Result.isFailure(input.yourself) ? sandboxText.tab.startRefusedNoSubject : undefined;
};

/** The reason `Yourself` cannot be chosen: a shared subject that is a key only, or no subject known at all. */
const yourselfWhy = (yourself: SandboxViewInput["yourself"]): string | undefined =>
  Result.isSuccess(yourself)
    ? undefined
    : yourself.failure === "KeyOnly"
      ? sandboxText.tab.yourselfUnavailable
      : yourself.failure === "NoBinding"
        ? sandboxText.tab.startRefusedNoBinding
        : sandboxText.tab.startRefusedNoSubject;

const capturedAtOf = (state: SandboxState): number | undefined => state.capturedAt;

/** The source in effect or about to be: the sandbox's own while on, else the viewer's choice if its capture is there. */
const sourceIdNow = (input: SandboxViewInput): SandboxSourceId =>
  input.state.sandbox !== undefined
    ? input.state.sandbox.source._tag
    : input.startSource === "Snapshot" && input.capture !== undefined
      ? "Snapshot"
      : "Fixtures";

const stateCard = (input: SandboxViewInput): OffCard | OnCard => {
  const { sandbox } = input.state;
  return sandbox === undefined
    ? {
        _tag: "Off",
        title: sandboxText.tab.offTitle,
        body: sandboxText.tab.offBody,
        start: dockText.sandbox.start,
        refusal: startRefusalOf(input),
      }
    : {
        _tag: "On",
        heading: sandboxText.tab.onHeading,
        detail: sandboxText.tab.onDetail(sandbox, capturedAtOf(input.state)),
        reset: dockText.sandbox.reset,
      };
};

const FIXTURES: SandboxSource = { _tag: "Fixtures" };

const decideSection = (input: SandboxViewInput): DecideSection => {
  const { yourself, state } = input;
  const why = yourselfWhy(yourself);
  const sandbox = state.sandbox;
  return {
    group: dockText.sandbox.decideAs,
    yourself: {
      id: "Yourself",
      text: dockText.sandbox.yourself,
      // Without view-as, "as yourself" is the one subject a sandbox can have: it is the pressed choice whenever it can be.
      pressed: Result.isSuccess(yourself) && (sandbox === undefined || sandbox.asYourself),
      enabled: Result.isSuccess(yourself),
      why,
    },
    line: Result.isSuccess(yourself)
      ? sandboxText.tab.yourselfLine(String(yourself.success.id), sandbox?.source ?? sourceChosen(sourceIdNow(input), input.capture) ?? FIXTURES, capturedAtOf(state))
      : (why ?? sandboxText.tab.yourselfUnavailable),
  };
};

const sourceSection = (input: SandboxViewInput): SourceSection => {
  const now = sourceIdNow(input);
  const snapshotHeld = input.capture !== undefined;
  return {
    group: dockText.sandbox.source,
    buttons: [
      { id: "Fixtures", text: dockText.sandbox.fixtures, pressed: now === "Fixtures", enabled: true, why: undefined },
      {
        id: "Snapshot",
        text: dockText.sandbox.snapshot,
        pressed: now === "Snapshot",
        enabled: snapshotHeld,
        why: snapshotHeld ? undefined : sandboxText.tab.snapshotUnavailable,
      },
    ],
    note: sandboxText.tab.noLive,
  };
};

/** The source a press on `id` chooses, or `undefined` for `Snapshot` while the Simulator holds no capture. */
export const sourceChosen = (id: SandboxSourceId, capture: CapturedAnswers | undefined): SandboxSource | undefined =>
  id === "Fixtures" ? FIXTURES : capture === undefined ? undefined : { _tag: "Snapshot", answers: capture };

/** The question a group asks, as the Guards tab names it: the policy's name, then the resource when the guard has one. */
const questionOfGroup = (group: GateGroup): string =>
  group.resource === undefined ? group.label : `${group.label} · ${resourceText(group.resource)}`;

/** The question at `key`: its group's name, or the key itself for a held question no registered guard asks any more. */
export const questionOf = (groups: ReadonlyArray<GateGroup>, key: string): string => {
  const group = groups.find((one) => Option.isSome(one.key) && one.key.value === key);
  return group === undefined ? key : questionOfGroup(group);
};

/** The tag of a question's worst-off guard, `undefined` for a held key no guard registers. */
const tagOf = (group: GateGroup | undefined): HoldTag | undefined => {
  const worst = group?.counts[0];
  if (worst === undefined) return undefined;
  const treatment = treatmentOf(displayOfGateState(worst.state));
  return { label: treatment.label, tone: treatment.tone };
};

const holdChoiceOf = (holds: Holds, key: string): HoldChoice => {
  const held = HashMap.get(holds, key);
  return Option.isSome(held) ? held.value._tag : "NotHeld";
};

/** The keys of the registered questions, each once, in registration order. */
const registeredKeys = (groups: ReadonlyArray<GateGroup>): ReadonlyArray<string> => {
  const keys: Array<string> = [];
  for (const group of groups) {
    if (Option.isSome(group.key) && !keys.includes(group.key.value)) keys.push(group.key.value);
  }
  return keys;
};

const holdsSection = (input: SandboxViewInput): HoldsSection => {
  const heading = sandboxText.tab.heldHeading;
  const lead = sandboxText.tab.holdsLead;
  const { sandbox } = input.state;
  if (sandbox === undefined) return { _tag: "Line", heading, lead, text: sandboxText.tab.holdsWhileOff };
  const registered = registeredKeys(input.groups);
  const orphans = listHolds(sandbox.holds, registered).filter((key) => !registered.includes(key));
  const keys = [...registered, ...orphans];
  if (keys.length === 0) return { _tag: "Line", heading, lead, text: sandboxText.tab.noGuard };
  return {
    _tag: "Rows",
    heading,
    lead,
    rows: keys.map((key) => {
      const question = questionOf(input.groups, key);
      const chosen = holdChoiceOf(sandbox.holds, key);
      const button = (id: HoldChoice, text: string): SandboxButton<HoldChoice> => ({ id, text, pressed: chosen === id, enabled: true, why: undefined });
      return {
        key,
        question,
        tag: tagOf(input.groups.find((group) => Option.isSome(group.key) && group.key.value === key)),
        group: dockText.sandbox.holdGroup(question),
        buttons: [
          button("NotHeld", dockText.sandbox.notHeld),
          button("Pending", dockText.sandbox.pending),
          button("Rechecking", dockText.sandbox.rechecking),
        ],
      };
    }),
  };
};

/** The hold a press on `choice` sets, or `undefined` for `NotHeld`, which releases. */
export const holdOf = (choice: HoldChoice): Hold | undefined =>
  choice === "NotHeld" ? undefined : choice === "Pending" ? Hold.Pending() : Hold.Rechecking();

/** The tab's sections in the order they are drawn. */
export const sandboxTabView = (input: SandboxViewInput): SandboxTabView => ({
  state: stateCard(input),
  decide: decideSection(input),
  source: sourceSection(input),
  holds: holdsSection(input),
  lane:
    input.laneCount === 0
      ? undefined
      : { text: sandboxText.tab.laneLine(input.laneCount), show: dockText.sandbox.showLane },
});

/**
 * The sentence a refused command is said with, or `undefined` for a refusal the screen already shows.
 *
 * A closed row per refusal, so a refusal the controller gains is a compile error here until it says what to tell the viewer.
 * `NotDevelopment` is the production panel, which has no control to press; `NotStarted` is a command that raced the sandbox
 * ending, which the off card already shows.
 */
const REFUSAL_LINES: { readonly [R in SandboxRefusal]: string | undefined } = {
  NotDevelopment: undefined,
  NoBinding: sandboxText.tab.startRefusedNoBinding,
  NotStarted: undefined,
  SubjectUnknown: sandboxText.tab.startRefusedNoSubject,
  KeyOnly: sandboxText.tab.yourselfUnavailable,
  SubjectRefused: sandboxText.tab.subjectRefused,
  KeyNotMinted: sandboxText.tab.keyNotMinted,
  // The sandbox has no source that refuses a fault; the sentence is the model's for a refused one all the same.
  FaultsRefused: faultsText.slowLive,
  DirectoryNotGranted: sandboxText.tab.directoryNotGranted,
};

export const refusalLine = (reason: SandboxRefusal): string | undefined => REFUSAL_LINES[reason];
