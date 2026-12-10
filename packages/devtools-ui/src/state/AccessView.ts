/**
 * What the Access tab shows, as a pure function of the matrix session's snapshot (ADR-QD-248, BEH-QD-1022, BEH-QD-1030, INV-QD-478).
 *
 * The panel paints the layout and decides nothing: whether there is a policy to ask about, which regions render, whether the
 * question form is open, what the run button says and why it is disabled, which lines the result head carries, and where focus
 * goes when a run ends are all read here, and every word is `matrixText`'s or `dockText`'s, so the CLI or an MCP server prints
 * the same ones. Counts come from the cells the model holds and the model's own predicate (`matrixText.incomplete`), never a
 * second reading of a cell. The commands a press forwards (`setQuestion`'s next draft) are built here too, as pure functions,
 * so the panel only hands them on. It imports neither React nor Effect UI.
 *
 * **Nothing is evaluated by showing the tab or by editing the question**: the layout reads a plan, never a run, and the one
 * command that evaluates is the model's `run`, which only a press reaches.
 */
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import { makeSubject } from "@qadi/core";
import type { AuthSubject, Policy, Resource } from "@qadi/core";
import { dockText, faultsText, matrixText, policyLabel, whoCanText } from "@qadi/devtools";
import type { MatrixSession, MatrixText, SimulatedSubject, SourceChoice, WhoCanSession } from "@qadi/devtools";
import { resourceText } from "./Words.ts";

/** What the matrix session holds, as a view reads it. */
export type MatrixSnapshot = ReturnType<MatrixSession["getSnapshot"]>;

/** The question the viewer is writing. */
export type MatrixDraft = Parameters<MatrixSession["setQuestion"]>[0];

type MatrixRun = MatrixSnapshot["state"];

/** The card shown in place of the toolbar and the grid. */
export type AccessEmptyCard = MatrixText["empty"];

/** The views of the tab; a later view is one more member, and each place that lists them is a compile error until it does. */
export type AccessViewId = "matrix" | "whoCan";

type WhoCanSnapshot = ReturnType<WhoCanSession["getSnapshot"]>;

/** The resources the log has named, as the model reads them. */
export type ObservedReading = ReturnType<MatrixSession["observed"]>;

/**
 * What the layout reads beside the matrix session's snapshot: the view the viewer chose, and what the who-can session says of
 * the question it asks (whether it is offered at all, and its action and resource).
 */
export interface AccessAround {
  readonly chosen: AccessViewId;
  readonly whoCan: Pick<WhoCanSnapshot, "offered" | "action" | "resource">;
}

/** A tab with no who-can grant and no chosen view: the matrix alone. */
const NO_AROUND: AccessAround = { chosen: "matrix", whoCan: { offered: false, action: undefined, resource: undefined } };

/**
 * The view in effect: the viewer's choice while the who-can grant is held, and the matrix whenever it is not.
 *
 * The view list holds `Who can` only under the grant (INV-QD-498), so a choice of it outlives the grant as nothing.
 */
export const viewIn = (chosen: AccessViewId, offered: boolean): AccessViewId => (offered ? chosen : "matrix");

/**
 * Whether the viewer opened or closed the question form, and in which phase of the run they did.
 *
 * The form's default follows the run (open until a result is held, closed once a run starts), so a choice holds only for the
 * phase it was made in: the next phase change returns the form to its default.
 */
export interface QuestionDisclosure {
  readonly open: boolean;
  readonly at: MatrixRun["_tag"];
}

/** Whether the form is open: the viewer's choice while the run is in the phase they made it in, else the default for the phase. */
export const formOpen = (phase: MatrixRun["_tag"], held: QuestionDisclosure | undefined): boolean =>
  held !== undefined && held.at === phase ? held.open : phase === "Idle" || phase === "RunFailed";

/** The viewer's choice after pressing the disclosure button while the form is `open` in `phase`. */
export const disclosureAfterPress = (phase: MatrixRun["_tag"], open: boolean): QuestionDisclosure => ({ open: !open, at: phase });

/** One button of a segment. */
export interface SegmentButton<Id extends string> {
  readonly id: Id;
  readonly text: string;
  readonly pressed: boolean;
}

/** A source button also says whether it can be had, and why not. */
export interface SourceButton extends SegmentButton<SourceChoice> {
  readonly enabled: boolean;
  /** The model's reason: why a disabled source is disabled, what an enabled one reads. */
  readonly why: string;
}

/** The directory control of the question form: present only under the who-can grant. */
export interface DirectoryView {
  readonly heading: string;
  /** The toggle that includes the loaded subjects; absent while the host gave no directory. */
  readonly toggle: { readonly text: string; readonly on: boolean } | undefined;
  /** The button that reads the directory, which is the same button after a load; absent while the host gave no directory. */
  readonly load: { readonly text: string; readonly busy: boolean } | undefined;
  readonly sentence: Line;
}

/** The select of resources the log has named, and what it says when it has none or lists only some. */
export interface ObservedView {
  readonly label: string;
  readonly options: ReadonlyArray<PolicyOption>;
  readonly none: string | undefined;
  readonly omitted: string | undefined;
}

/** The toolbar: the view group, the source group, and the question line with its disclosure. */
export interface ToolbarView {
  readonly views: { readonly group: string; readonly buttons: ReadonlyArray<SegmentButton<AccessViewId>> };
  readonly source: { readonly group: string; readonly buttons: ReadonlyArray<SourceButton> };
  readonly question: { readonly line: string; readonly toggle: string; readonly open: boolean };
}

/** One option of the policy select; its value is a position in the list, so no policy name is a key. */
export interface PolicyOption {
  readonly value: string;
  readonly text: string;
}

/** A role toggle: its key is the one the draft switches off. */
export interface RoleToggle {
  readonly key: string;
  readonly text: string;
  readonly on: boolean;
}

/** A list of typed words (actions or resources): its labels and the chips it holds. */
export interface ChipsView {
  readonly label: string;
  readonly add: string;
  readonly chips: ReadonlyArray<{ readonly text: string; readonly remove: string }>;
}

/** The question form. */
export interface FormView {
  readonly policy: { readonly label: string; readonly options: ReadonlyArray<PolicyOption>; readonly selected: string | undefined };
  readonly candidates: {
    readonly heading: string;
    readonly rolesGroup: string;
    readonly roles: ReadonlyArray<RoleToggle>;
    readonly typed: {
      readonly heading: string;
      readonly add: string;
      readonly addSimulator: string;
      readonly cardHeading: string;
      readonly idLabel: string;
      readonly remove: string;
      /** Each typed subject's id and the fields its card edits (roles, permissions, attributes), as the Simulator's card holds them. */
      readonly subjects: ReadonlyArray<{ readonly id: string; readonly fields: MatrixForm["typedFields"][number] }>;
    };
    /** Present only while the who-can grant is held. */
    readonly directory: DirectoryView | undefined;
  };
  readonly actions: ChipsView;
  readonly resources: ChipsView;
}

/** A sentence and whether it is a warning. */
export interface Line {
  readonly text: string;
  readonly warn: boolean;
}

/**
 * The run row: the plan sentence first, then the button, and while a run is in flight its progress and the stop button.
 *
 * `describedBy` names which sentence describes a disabled run button: the plan while the question is not ready or too large,
 * the progress while a run is in flight, and nothing while it is enabled.
 */
export interface RunRowView {
  readonly plan: Line;
  readonly run: { readonly text: string; readonly disabled: boolean; readonly describedBy: "plan" | "progress" | undefined };
  readonly progress: string | undefined;
  readonly stop: string | undefined;
  /** The line a run left: a stopped one's sentence, or a failed one's, in warn. */
  readonly outcome: Line | undefined;
  /** Muted, while no result is held. */
  readonly noResult: string | undefined;
}

/** The result head: the summary with its tags, then the lines the result states. */
export interface HeadView {
  readonly summary: string;
  readonly tags: ReadonlyArray<string>;
  readonly lines: ReadonlyArray<Line>;
}

/**
 * What the panel draws: the empty card while there is no policy to ask about, which is to say while the catalogue names none
 * and the Simulator holds none, and the toolbar, form, run row and result head otherwise.
 */
export interface AccessLayout {
  /** The view in effect, which the panel draws: the matrix's regions below, or the who-can view's own. */
  readonly view: AccessViewId;
  readonly empty: AccessEmptyCard | undefined;
  readonly toolbar: ToolbarView | undefined;
  /** Present only while the form is open. */
  readonly form: FormView | undefined;
  readonly run: RunRowView | undefined;
  readonly head: HeadView | undefined;
}

const NO_LAYOUT: AccessLayout = { view: "matrix", empty: matrixText.empty, toolbar: undefined, form: undefined, run: undefined, head: undefined };

/** Each source's button text, closed over the choices: a source without a row is a compile error. */
const SOURCE_TEXT: { readonly [K in SourceChoice]: string } = {
  Fixtures: dockText.access.source.fixtures,
  Snapshot: dockText.access.source.snapshot,
  Live: dockText.access.source.live,
};

const roleToggles = (snapshot: MatrixSnapshot): ReadonlyArray<RoleToggle> =>
  snapshot.form.choices.flatMap(({ key, candidate, on }) =>
    candidate._tag === "Role"
      ? [{ key, text: candidate.role.name, on }]
      : candidate._tag === "NoRole"
        ? [{ key, text: dockText.access.form.noRole, on }]
        : [],
  );

type MatrixForm = MatrixSnapshot["form"];

/** The select's options in order: each catalogue name, then the Simulator's inline policy when no name stands for it. */
const policyOptions = (form: MatrixForm): ReadonlyArray<PolicyOption> => [
  ...form.policies.map((text, index) => ({ value: String(index), text })),
  ...(form.inline === undefined ? [] : [{ value: String(form.policies.length), text: dockText.access.form.inlinePolicy }]),
];

/**
 * The option the draft names: a catalogue name's position, the inline option for a body, or, with no choice made, the first
 * option, which is what the model asks about by default.
 */
const selectedPolicy = (draft: MatrixDraft, form: MatrixForm): string | undefined => {
  if (typeof draft.policy === "string") {
    const index = form.policies.indexOf(draft.policy);
    return index < 0 ? undefined : String(index);
  }
  if (draft.policy !== undefined) return form.inline === undefined ? undefined : String(form.policies.length);
  return policyOptions(form)[0]?.value;
};

/** The policy as the question line names it: its catalogue name, else the label its root gives it. */
const policyName = (snapshot: MatrixSnapshot, policy: Policy): string => {
  const selected = selectedPolicy(snapshot.draft, snapshot.form);
  const name = selected === undefined ? undefined : snapshot.form.policies[Number(selected)];
  return name ?? policyLabel(policy);
};

const chipsOf = (label: string, add: string, texts: ReadonlyArray<string>): ChipsView => ({
  label,
  add,
  chips: texts.map((text) => ({ text, remove: dockText.access.form.removeItem(text) })),
});

/** Whether a directory state is one to warn about: a failed read, or a page the dock's bound cut short. */
const directoryWarns = (state: MatrixSnapshot["directory"]): boolean =>
  state._tag === "DirectoryFailed" || (state._tag === "Loaded" && state.omitted > 0);

const directoryOf = (snapshot: MatrixSnapshot): DirectoryView | undefined => {
  if (!snapshot.directoryOffered) return undefined;
  const { directory, draft } = snapshot;
  const words = dockText.access.form;
  const given = directory._tag !== "NoDirectory";
  return {
    heading: words.directoryHeading,
    toggle: given ? { text: words.directoryToggle, on: draft.directory } : undefined,
    load: given ? { text: words.loadDirectory(directory._tag === "Loaded"), busy: directory._tag === "Loading" } : undefined,
    sentence: { text: matrixText.directory(directory), warn: directoryWarns(directory) },
  };
};

/**
 * The select of the resources the log has named, with what it says when it has none or lists only some.
 *
 * Not part of the layout: the log moves on its own, so the form reads it with its own subscription, and a question that is
 * being edited is never re-laid-out by a record arriving.
 */
export const observedView = ({ resources, omitted }: ObservedReading): ObservedView => ({
  label: dockText.access.form.observedResources,
  options: resources.map((resource, index) => ({ value: String(index), text: resourceText(resource) })),
  none: resources.length === 0 ? matrixText.observed.none : undefined,
  omitted: omitted === 0 ? undefined : matrixText.observed.omitted(omitted),
});

const formOf = (snapshot: MatrixSnapshot): FormView => {
  const { draft, form } = snapshot;
  const words = dockText.access.form;
  return {
    policy: { label: words.policy, options: policyOptions(form), selected: selectedPolicy(draft, form) },
    candidates: {
      heading: words.candidates,
      rolesGroup: words.declaredRoles,
      roles: roleToggles(snapshot),
      typed: {
        heading: words.typedSubjects,
        add: words.addSubject,
        addSimulator: words.addSimulatorSubject,
        cardHeading: words.subjectHeading,
        idLabel: words.subjectId,
        remove: words.removeSubject,
        subjects: draft.typed.map(({ id }, at) => ({ id, fields: form.typedFields[at] ?? [] })),
      },
      directory: directoryOf(snapshot),
    },
    actions: chipsOf(words.actions, words.addAction, draft.actions),
    resources: chipsOf(words.resources, words.addResource, draft.resources.map(resourceText)),
  };
};

/** The view buttons: `Matrix` always, `Who can` only while the grant is held. */
const viewButtons = (view: AccessViewId, offered: boolean): ReadonlyArray<SegmentButton<AccessViewId>> => [
  { id: "matrix", text: dockText.access.matrixView, pressed: view === "matrix" },
  ...(offered ? [{ id: "whoCan" as const, text: dockText.access.whoCanView, pressed: view === "whoCan" }] : []),
];

/** The question line of the view in effect: the matrix's, or who-can's with its own action and resource. */
const questionLine = (snapshot: MatrixSnapshot, policy: Policy, around: AccessAround, view: AccessViewId): string =>
  view === "whoCan"
    ? whoCanText.question({ policy: policyName(snapshot, policy), action: around.whoCan.action, resource: around.whoCan.resource })
    : matrixText.question({ policy: policyName(snapshot, policy), resources: snapshot.draft.resources });

const toolbarOf = (snapshot: MatrixSnapshot, policy: Policy, open: boolean, around: AccessAround, view: AccessViewId): ToolbarView => ({
  views: { group: dockText.access.viewGroup, buttons: viewButtons(view, around.whoCan.offered) },
  source: {
    group: dockText.access.source.group,
    buttons: snapshot.source.options.map(({ id, enabled, why }) => ({
      id,
      text: SOURCE_TEXT[id],
      pressed: snapshot.source.chosen === id,
      enabled,
      why,
    })),
  },
  question: {
    line: questionLine(snapshot, policy, around, view),
    toggle: dockText.access.editQuestion(open),
    open,
  },
});

/** The plan's sentence: what a ready run costs, what a question lacks, or why it is too large to run. */
const planLine = (snapshot: MatrixSnapshot): Line => {
  const { plan, about } = snapshot;
  if (plan === undefined || plan._tag === "NotReady") return { text: matrixText.notReady(plan === undefined ? [] : plan.missing), warn: false };
  if (plan._tag === "Refused") return { text: matrixText.refused(plan), warn: true };
  return plan._tag === "TooLarge"
    ? { text: matrixText.tooLarge(plan), warn: true }
    : { text: matrixText.plan(plan, about), warn: false };
};

const runRowOf = (snapshot: MatrixSnapshot): RunRowView => {
  const { state, plan } = snapshot;
  const running = state._tag === "Running";
  const ready = plan !== undefined && plan._tag === "Ready";
  const held = state._tag === "Held" ? state : undefined;
  return {
    plan: planLine(snapshot),
    run: {
      text: dockText.matrix.run(snapshot.source.chosen === "Live"),
      disabled: running || !ready,
      describedBy: running ? "progress" : ready ? undefined : "plan",
    },
    progress: state._tag === "Running" ? matrixText.running(state) : undefined,
    stop: running ? dockText.matrix.stop : undefined,
    outcome:
      state._tag === "RunFailed"
        ? { text: matrixText.runFailed(state.error), warn: true }
        : held?.partial === undefined
          ? undefined
          : { text: matrixText.stopped({ done: held.result.entries.length, total: held.partial.of }), warn: false },
    noResult: state._tag === "Idle" || state._tag === "RunFailed" ? matrixText.noResult : undefined,
  };
};

const notCaptured = (state: Extract<MatrixRun, { readonly _tag: "Held" }>): number =>
  state.result.entries.filter(({ cell }) => cell._tag === "NotCaptured").length;

const headOf = (snapshot: MatrixSnapshot): HeadView | undefined => {
  const { state } = snapshot;
  if (state._tag !== "Held") return undefined;
  const { result, stale, partial } = state;
  const incomplete = matrixText.incomplete(result);
  const liveAvailable = snapshot.source.options.some(({ id, enabled }) => id === "Live" && enabled);
  // The faults the result was measured under, not the ones armed now: a faulted answer is never read as a real one (T-126-10).
  const underFaults = faultsText.underFaults(result.measured.faults);
  return {
    summary: matrixText.summary(result),
    tags: [...(partial === undefined ? [] : [dockText.matrix.partial]), ...(stale.length === 0 ? [] : [dockText.matrix.stale])],
    lines: [
      ...(underFaults === undefined ? [] : [{ text: underFaults, warn: true }]),
      ...(incomplete === undefined ? [] : [{ text: incomplete, warn: true }]),
      ...(notCaptured(state) === 0 ? [] : [{ text: matrixText.notCapturedFix(liveAvailable), warn: false }]),
      { text: matrixText.measuredUnder(result.measured), warn: false },
      ...(stale.length === 0 ? [] : [{ text: matrixText.stale(stale), warn: true }]),
    ],
  };
};

/**
 * The layout for the matrix session's snapshot and the viewer's disclosure choice.
 *
 * Only a snapshot with a policy gets a toolbar: with none to ask about the layout is the empty card alone.
 */
export const accessLayout = (
  snapshot: MatrixSnapshot,
  disclosure: QuestionDisclosure | undefined,
  around: AccessAround = NO_AROUND,
): AccessLayout => {
  const { policy } = snapshot;
  if (policy === undefined) return NO_LAYOUT;
  const open = formOpen(snapshot.state._tag, disclosure);
  const view = viewIn(around.chosen, around.whoCan.offered);
  return {
    view,
    empty: undefined,
    toolbar: toolbarOf(snapshot, policy, open, around, view),
    form: open ? formOf(snapshot) : undefined,
    // The who-can view draws its own run row and result; these are the matrix's.
    run: view === "matrix" ? runRowOf(snapshot) : undefined,
    head: view === "matrix" ? headOf(snapshot) : undefined,
  };
};

/**
 * The polite announcement a run's end owes: the summary of a finished run, the stopped sentence of a stopped one and the
 * failure of one that could not finish; `undefined` for a state that is no end.
 */
export const matrixAnnouncement: (state: MatrixRun) => string | undefined = Match.type<MatrixRun>().pipe(
  Match.tagsExhaustive({
    Idle: () => undefined,
    Running: () => undefined,
    Held: ({ result, partial }) => (partial === undefined ? matrixText.finishedAnnounced(result) : matrixText.stoppedAnnounced),
    RunFailed: ({ error }) => matrixText.runFailed(error),
  }),
);

/** Where the focus is, read after a run ended: on the run button, nowhere in the dock (its element was removed), or elsewhere. */
export type FocusNow = "run" | "lost" | "elsewhere";

/** What held the dock's focus just before the run ended: the run button, the stop button (which then goes), or neither. */
export type FocusHeld = "run" | "stop" | undefined;

/**
 * Where focus goes when a run ends (rule F1, UI-SPEC Focus and Keyboard).
 *
 * The summary heading, when the dock's own run button still holds focus or the stop button that held it was removed; the run
 * button, when the press that ended the run was `Stop matrix` and focus is not on something else; and nowhere otherwise, so a
 * focus on the host page's own control is never taken.
 */
export const focusAfterRun = (ended: {
  readonly pressed: "run" | "stop" | undefined;
  readonly held: FocusHeld;
  readonly now: FocusNow;
}): "summary" | "run" | undefined => {
  if (ended.now === "elsewhere") return undefined;
  if (ended.pressed === "stop") return "run";
  return ended.now === "run" || ended.held === "stop" ? "summary" : undefined;
};

// A draft's edits: each answers the draft it was given when it changes nothing, so the session publishes nothing.

const withActions = (draft: MatrixDraft, actions: ReadonlyArray<string>): MatrixDraft => ({ ...draft, actions });
const withResources = (draft: MatrixDraft, resources: ReadonlyArray<Resource>): MatrixDraft => ({ ...draft, resources });
const withTyped = (draft: MatrixDraft, typed: ReadonlyArray<AuthSubject>): MatrixDraft => ({ ...draft, typed });

/** The draft with `text` added as an action, unless it is blank or already there. */
export const addAction = (draft: MatrixDraft, text: string): MatrixDraft => {
  const action = text.trim();
  return action === "" || draft.actions.includes(action) ? draft : withActions(draft, [...draft.actions, action]);
};

export const removeAction = (draft: MatrixDraft, index: number): MatrixDraft =>
  withActions(draft, draft.actions.filter((_, at) => at !== index));

/** The draft with `text` added as the id of a resource, unless it is blank or a resource with that id is there. */
export const addResource = (draft: MatrixDraft, text: string): MatrixDraft => {
  const id = text.trim();
  return id === "" || draft.resources.some((resource) => resource["id"] === id) ? draft : withResources(draft, [...draft.resources, { id }]);
};

export const removeResource = (draft: MatrixDraft, index: number): MatrixDraft =>
  withResources(draft, draft.resources.filter((_, at) => at !== index));

/** The draft with the candidate under `key` switched off if it was on, and on if it was off. */
export const toggleCandidate = (draft: MatrixDraft, key: string): MatrixDraft => ({
  ...draft,
  off: draft.off.includes(key) ? draft.off.filter((one) => one !== key) : [...draft.off, key],
});

/** The draft with the directory's subjects included among the candidates if they were left out, and left out if they were included. */
export const toggleDirectory = (draft: MatrixDraft): MatrixDraft => ({ ...draft, directory: !draft.directory });

/**
 * The draft with the observed resource at `value` of the select added, unless it is not one the reading lists or is already there.
 *
 * The resource is the one the log recorded, every field and its real id, and "already there" is `Equal.equals` on the whole
 * resource: a display text names neither (CR-B-01).
 */
export const addObserved = (draft: MatrixDraft, observed: ObservedReading, value: string): MatrixDraft => {
  const resource = observed.resources[Number(value)];
  return resource === undefined || draft.resources.some((held) => Equal.equals(held, resource))
    ? draft
    : withResources(draft, [...draft.resources, resource]);
};

/** The draft asking about the option at `value` of the policy select: a catalogue name, or the Simulator's inline policy. */
export const choosePolicy = (draft: MatrixDraft, form: MatrixForm, value: string): MatrixDraft => {
  const index = Number(value);
  const name = form.policies[index];
  if (name !== undefined) return { ...draft, policy: name };
  return form.inline !== undefined && index === form.policies.length ? { ...draft, policy: form.inline } : draft;
};

/** The first `subject-{n}` no typed subject holds. */
export const blankSubject = (draft: MatrixDraft): AuthSubject => {
  const held = new Set(draft.typed.map(({ id }) => String(id)));
  let n = 1;
  while (held.has(`subject-${String(n)}`)) n += 1;
  return makeSubject({ id: `subject-${String(n)}` });
};

/** The subject the Simulator's form describes, as a typed subject. */
export const simulatorSubject = ({ id, roles, permissions, attributes }: SimulatedSubject): AuthSubject =>
  makeSubject({ id, roles: roles ?? [], permissions: permissions ?? [], attributes: attributes ?? {} });

export const addTypedSubject = (draft: MatrixDraft, subject: AuthSubject): MatrixDraft => withTyped(draft, [...draft.typed, subject]);

export const removeTypedSubject = (draft: MatrixDraft, index: number): MatrixDraft =>
  withTyped(draft, draft.typed.filter((_, at) => at !== index));

/** The draft with the typed subject at `index` given the id `id`, its roles, permissions and attributes kept. */
export const renameTypedSubject = (draft: MatrixDraft, index: number, id: string): MatrixDraft =>
  withTyped(
    draft,
    draft.typed.map((subject, at) => (at === index ? makeSubject({ id, roles: subject.roles, permissions: subject.permissions, attributes: subject.attributes }) : subject)),
  );
