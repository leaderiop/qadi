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
import { makeSubject } from "@qadi/core";
import type { AuthSubject } from "@qadi/core";
import { CandidateSubject, Hold, candidateSubjectOf, dockText, displayOfGateState, faultsText, listHolds, matrixText, sandboxText } from "@qadi/devtools";
import type { CapturedAnswers, DirectoryState, GateGroup, Holds, PinRow, SandboxSource } from "@qadi/devtools";
import type { SandboxRefusal, SandboxState, SandboxYourselfRefusal } from "../sandbox/Sandbox.ts";
import type { MatrixSnapshot } from "./AccessView.ts";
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
  /** What a start decides as, which it is sent with so that `Another subject` and no choice is refused, never run as the page's own. */
  readonly decide: DecideMode;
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

/** Which `Decide as` button is pressed. */
export type DecideMode = "Yourself" | "Another";

/** A subject the viewer chose to decide as: the candidate, and the label of the pin it came from when it did. */
export interface SubjectChoice {
  readonly candidate: CandidateSubject;
  readonly pin?: string | undefined;
}

/** One entry of the subject select: the value it is chosen by, its words and what choosing it means. */
export interface SubjectOption {
  readonly key: string;
  readonly text: string;
  readonly choice: SubjectChoice;
}

export type SubjectGroupId = "roles" | "typed" | "pinned" | "directory";

/** One `<optgroup>` of the select. An empty group is never listed. */
export interface SubjectGroup {
  readonly id: SubjectGroupId;
  readonly label: string;
  readonly options: ReadonlyArray<SubjectOption>;
}

/** The value of the select's last option, which opens the shared subject card and chooses nothing. */
export const TYPE_SUBJECT_KEY = "type-a-subject";

/** The `Subject` select, drawn while `Another subject` is pressed. */
export interface SubjectSelect {
  readonly label: string;
  /** The option now chosen, or `""` while none is: a switch the viewer has not made yet. */
  readonly value: string;
  readonly groups: ReadonlyArray<SubjectGroup>;
  /** The last option, `Type a subject`. */
  readonly type: { readonly key: string; readonly text: string };
}

export interface DecideSection {
  readonly group: string;
  readonly yourself: SandboxButton<"Yourself">;
  readonly another: SandboxButton<"Another">;
  /**
   * The muted line under the segment: whose grants decide, or why the page's own subject cannot be one. Absent while
   * `Another subject` is pressed and `Yourself` is available, when the detail line (or the select) says who decides.
   */
  readonly line: string | undefined;
  /** Present while `Another subject` is pressed. */
  readonly select: SubjectSelect | undefined;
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
  /** The viewer's press on the `Decide as` segment; absent while the sandbox (or, before a start, the subject chosen) says which is pressed. */
  readonly mode: DecideMode | undefined;
  /** The subject a start would decide as, chosen before a start; absent means the page's own. */
  readonly startSubject: SubjectChoice | undefined;
  /** The matrix's form and held directory, which the select's declared roles, typed subjects and directory subjects are read from. */
  readonly matrix: Pick<MatrixSnapshot, "form" | "directory">;
  /** The pins, whose subjects the select offers. */
  readonly pins: ReadonlyArray<PinRow>;
  /** Whether the who-can grant is held: without it no directory subject is offered, whatever the model holds. */
  readonly whoCanGranted: boolean;
}

/**
 * Why a start is refused, in the order that matters: a page with no binding cannot be sandboxed at all, a paused page shows a
 * recorded moment, and a page whose own subject the dock does not know needs a subject chosen.
 */
const startRefusalOf = (input: SandboxViewInput): string | undefined => {
  if (Result.isFailure(input.yourself) && input.yourself.failure === "NoBinding") return sandboxText.tab.startRefusedNoBinding;
  if (input.paused) return sandboxText.tab.startRefusedPaused;
  if (input.startSubject !== undefined) return undefined;
  if (Result.isFailure(input.yourself)) return sandboxText.tab.startRefusedNoSubject;
  return modeNow(input) === "Another" ? sandboxText.tab.startRefusedNoChoice : undefined;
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
        decide: modeNow(input),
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

/** Which segment button is pressed: the viewer's press, else what the sandbox decides as, else what a start would. */
const modeNow = (input: SandboxViewInput): DecideMode => {
  if (input.mode !== undefined) return input.mode;
  const { sandbox } = input.state;
  if (sandbox !== undefined) return sandbox.asYourself ? "Yourself" : "Another";
  return input.startSubject !== undefined || Result.isFailure(input.yourself) ? "Another" : "Yourself";
};

/** A subject's identity as the select compares it: its kind, its id and the pin it came from. */
const choiceKeyOf = ({ candidate, pin }: SubjectChoice): string => `${candidate._tag}:${String(candidateSubjectOf(candidate).id)}:${pin ?? ""}`;

const optionsOf = (id: SubjectGroupId, choices: ReadonlyArray<SubjectChoice>): ReadonlyArray<SubjectOption> =>
  choices.map((choice, at) => ({
    key: `${id}:${String(at)}`,
    text: choice.pin === undefined ? matrixText.candidate(choice.candidate) : dockText.sandbox.pinned(String(candidateSubjectOf(choice.candidate).id), choice.pin),
    choice,
  }));

/**
 * The select's groups, in the stated order and each in the model's candidate order; an empty group is left out.
 *
 * Declared roles and typed subjects are the matrix form's choices (every one, whether or not the Access question has it switched
 * on), pinned subjects are the pins' subjects, and directory subjects are the held directory's, only while the who-can grant is held.
 */
const groupsOf = (input: SandboxViewInput): ReadonlyArray<SubjectGroup> => {
  const candidates = input.matrix.form.choices.map(({ candidate }) => candidate);
  const directory: DirectoryState = input.matrix.directory;
  const found: ReadonlyArray<readonly [SubjectGroupId, string, ReadonlyArray<SubjectChoice>]> = [
    ["roles", dockText.sandbox.declaredRoles, candidates.filter((one) => one._tag === "Role" || one._tag === "NoRole").map((candidate) => ({ candidate }))],
    ["typed", dockText.sandbox.typedSubjects, candidates.filter((one) => one._tag === "Typed").map((candidate) => ({ candidate }))],
    [
      "pinned",
      dockText.sandbox.pinnedSubjects,
      input.pins.map(({ pin }) => ({
        candidate: CandidateSubject.Typed({
          subject: makeSubject({ id: pin.input.subject.id, roles: pin.input.subject.roles ?? [], permissions: pin.input.subject.permissions ?? [], attributes: pin.input.subject.attributes ?? {} }),
        }),
        pin: pin.label,
      })),
    ],
    [
      "directory",
      dockText.sandbox.directorySubjects,
      input.whoCanGranted && directory._tag === "Loaded"
        ? directory.subjects.map((subject) => ({ candidate: CandidateSubject.Directory({ subject, seenInLog: false }) }))
        : [],
    ],
  ];
  return found.flatMap(([id, label, choices]) => (choices.length === 0 ? [] : [{ id, label, options: optionsOf(id, choices) }]));
};

/** The choice the sandbox decides as now, or a start would: absent while the page's own subject decides. */
const choiceNow = ({ state, startSubject }: SandboxViewInput): SubjectChoice | undefined =>
  state.sandbox === undefined
    ? startSubject
    : state.sandbox.asYourself
      ? undefined
      : { candidate: state.sandbox.subject, pin: state.sandbox.pin };

const selectOf = (input: SandboxViewInput): SubjectSelect => {
  const groups = groupsOf(input);
  const now = choiceNow(input);
  const nowKey = now === undefined ? undefined : choiceKeyOf(now);
  const value = groups.flatMap((group) => group.options).find((option) => choiceKeyOf(option.choice) === nowKey)?.key;
  return { label: dockText.sandbox.subject, value: value ?? "", groups, type: { key: TYPE_SUBJECT_KEY, text: dockText.sandbox.typeSubject } };
};

/** The choice a select value stands for, `undefined` for the `Type a subject` option or a value the select does not hold. */
export const choiceOfKey = (select: SubjectSelect, key: string): SubjectChoice | undefined =>
  select.groups.flatMap((group) => group.options).find((option) => option.key === key)?.choice;

const decideSection = (input: SandboxViewInput): DecideSection => {
  const { yourself, state } = input;
  const why = yourselfWhy(yourself);
  const sandbox = state.sandbox;
  const mode = modeNow(input);
  return {
    group: dockText.sandbox.decideAs,
    yourself: {
      id: "Yourself",
      text: dockText.sandbox.yourself,
      pressed: Result.isSuccess(yourself) && mode === "Yourself",
      enabled: Result.isSuccess(yourself),
      why,
    },
    another: { id: "Another", text: dockText.sandbox.anotherSubject, pressed: mode === "Another", enabled: true, why: undefined },
    line: Result.isSuccess(yourself)
      ? mode === "Yourself"
        ? sandboxText.tab.yourselfLine(String(yourself.success.id), sandbox?.source ?? sourceChosen(sourceIdNow(input), input.capture) ?? FIXTURES, capturedAtOf(state))
        : undefined
      : (why ?? sandboxText.tab.yourselfUnavailable),
    select: mode === "Another" ? selectOf(input) : undefined,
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
  NoSubjectChosen: sandboxText.tab.startRefusedNoChoice,
};

export const refusalLine = (reason: SandboxRefusal): string | undefined => REFUSAL_LINES[reason];
