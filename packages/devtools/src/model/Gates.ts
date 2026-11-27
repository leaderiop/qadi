/**
 * Live guards, grouped by the question they ask.
 *
 * The companion to `Catalogue.ts`'s `policiesSeen`, and the answer to a
 * different question. `asked()` says a question **has been asked** and cannot
 * say by whom; this says who is asking it **right now** and what each of them
 * is currently rendering. A reader chasing "why is this button missing" needs
 * the second, and the React panel offered only the first.
 *
 * **Grouped by `Equal.equals`**, which is structural in Effect v4 — the same
 * property `Atom.family` uses to share one atom between two independently
 * constructed but equal policies, pinned by
 * `packages/react/test/v4-reactivity-smoke.test.ts`. So a group here is exactly
 * an atom there: the panel cannot claim two questions where the evaluator sees
 * one, which is the failure mode BEH-QD-217 was written to prevent and is
 * preserved rather than abandoned.
 *
 * Nothing in this file touches the DOM. `element` is `unknown` here because a
 * headless model has no business knowing what one is — only whether the reader
 * has something to point at. `react/Lens.ts` is where that becomes an `Element`.
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import * as Record from "effect/Record";
import { gateStates, isGateState } from "@qadi/core";
import type { GateState, Policy, Resource } from "@qadi/core";
import { policyLabel } from "./Catalogue.ts";
import type { DisplayState } from "./Verdict.ts";

/**
 * One question an atom set has been asked.
 *
 * Structurally identical to `@qadi/react`'s `AskedQuestion` and deliberately
 * not imported from it: `@qadi/devtools` does not depend on `@qadi/react` and
 * should not start for one type. A host passes `atoms.asked()` straight in.
 *
 * Declared in the model rather than beside the panel that renders it, because
 * the gates feed reads a thunk returning these and the model must not
 * import from `react/` (ADR-QD-037, ADR-QD-169). `QuestionsPanel.tsx` re-exports
 * it, so the React entry point still names it.
 */
export interface AskedQuestionLike {
  readonly policy: Policy;
  /** Absent when the question was asked with no resource in scope. */
  readonly resource?: Resource | undefined;
}

/**
 * One live guard, as `@qadi/react`'s registry reports it.
 *
 * Structurally identical to that package's `GateInstance` and deliberately not
 * imported from it, exactly as `AskedQuestionLike` is not: `@qadi/devtools` does
 * not depend on `@qadi/react`. A host hands the registry that lists them, `atoms.gates`, as a
 * {@link GateRegistryLike}, and never the instances themselves.
 *
 * `kind` and `state` are `string` rather than the unions that produced them, for
 * the reason `PortCalls.ts` gives about span attributes and `Hydration.ts` gives
 * about frequency keys: this package reads a structure it does not own. A value
 * it does not recognise is shown as itself rather than dropped or coerced —
 * a wrong label is a visible defect, and a silently missing row is not.
 */
export interface GateInstanceLike {
  readonly id: string;
  readonly kind: string;
  readonly policy: Policy;
  readonly resource?: Resource | undefined;
  readonly state: string;
  /** Opaque. The model knows only whether there is one. */
  readonly element?: unknown;
}

/**
 * How each render state is shown, worst news first.
 *
 * Keyed by `@qadi/core`'s {@link GateState}, so a sixth state added there is a
 * compile error here rather than a guard drawn like some other one. `Failed` is
 * an `Error`, never a `Deny` (INV-QD-006).
 */
const GATE_DISPLAY: { readonly [K in GateState]: DisplayState } = {
  Failed: "Error",
  Denied: "Deny",
  Rechecking: "Rechecking",
  Pending: "Pending",
  Allowed: "Allow",
};

/**
 * The render states, in the order a panel should show them.
 *
 * Core's `gateStates`, typed as plain strings, so a state this build does not
 * know sorts after these rather than vanishing. The order is *worst-news-first*:
 * a reader opens this panel because something is missing.
 */
export const GATE_STATES: ReadonlyArray<string> = gateStates;

/**
 * How a guard's render state is shown.
 *
 * A state this build does not know, a newer `@qadi/react`'s, is `Unrecognised`:
 * muted, and labelled with its own name by the panel, never coloured as though
 * it were an answer, and shown rather than refused.
 */
export const displayOfGateState = (state: string): DisplayState =>
  isGateState(state) ? GATE_DISPLAY[state] : "Unrecognised";

/** How many instances are in one state. */
export interface GateStateCount {
  readonly state: string;
  readonly count: number;
}

/** Every live guard asking one question. */
export interface GateGroup {
  readonly policy: Policy;
  /** Absent when the question is asked with no resource in scope. */
  readonly resource: Resource | undefined;
  /** A stable display name. Two distinct policies may share one. */
  readonly label: string;
  readonly instances: ReadonlyArray<GateInstanceLike>;
  /** Non-zero states only, worst news first. */
  readonly counts: ReadonlyArray<GateStateCount>;
  /** How many of them the lens can actually point at. */
  readonly locatable: number;
}

/** Whether the reader has something to point at for this instance. */
export const isLocatable = (self: GateInstanceLike): boolean =>
  self.element !== undefined && self.element !== null;

const sameQuestion = (a: GateInstanceLike, b: GateInstanceLike): boolean =>
  Equal.equals(a.policy, b.policy) && Equal.equals(a.resource, b.resource);

const rank = (state: string): number => {
  const index = GATE_STATES.indexOf(state);
  // Unknown sorts after every known one, rather than to the front where
  // `indexOf`'s `-1` would put it.
  return index === -1 ? GATE_STATES.length : index;
};

const countsOf = (instances: ReadonlyArray<GateInstanceLike>): ReadonlyArray<GateStateCount> =>
  // Only states that occurred. A row of zeros per state would be four fifths
  // noise on a panel that already lists the instances themselves — the opposite
  // call from `hydrationActivity`'s drop reasons, where the *closed set* is the
  // reassurance and a zero says "watched, and clean". `Array.groupBy` fits here
  // — `instance.state` is a plain string key, unlike `gateGroups`'s grouping
  // below, which groups by `Equal.equals` structural equality over a `Policy`
  // and a `Resource` and has no string key to give it.
  Record.toEntries(Arr.groupBy(instances, (instance) => instance.state))
    .map(([state, group]) => ({ state, count: group.length }))
    .sort((a, b) => rank(a.state) - rank(b.state));

/**
 * Groups live guards by the question they ask, in first-seen order.
 *
 * A linear scan with `Equal.equals` rather than `policiesSeen`'s
 * `MutableHashMap`, and the difference is the input size: that walks a bounded
 * timeline of up to 500 rows, this walks the guards **mounted right now**. A
 * page with more than a few dozen is already a page whose author has a bigger
 * problem than this panel's render cost.
 *
 * Order is the order they registered, which is mount order — so a group does
 * not jump around the panel as unrelated components re-render.
 */
/**
 * A group under construction, carrying its first member **beside** the list.
 *
 * The shape is the point. Written as a bare `Array<GateInstanceLike>` this
 * needed `group[0] !== undefined` to satisfy `noUncheckedIndexedAccess`, and a
 * second such check when reading the head back out — two conditions that can
 * never be false, because a group is only ever created as `[instance]`. The
 * mutation gate found both: negating either changed nothing, and the `return []`
 * behind the second was unreachable code.
 *
 * Naming the invariant instead of asserting it makes it the type's job. There is
 * no index access here and so nothing to guard.
 */
interface Grouping {
  readonly first: GateInstanceLike;
  readonly members: Array<GateInstanceLike>;
}

export const gateGroups = (
  instances: ReadonlyArray<GateInstanceLike>,
): ReadonlyArray<GateGroup> => {
  const groups: Array<Grouping> = [];

  for (const instance of instances) {
    const existing = groups.find((group) => sameQuestion(group.first, instance));
    if (existing === undefined) groups.push({ first: instance, members: [instance] });
    else existing.members.push(instance);
  }

  return groups.map((group) => ({
    policy: group.first.policy,
    resource: group.first.resource,
    label: policyLabel(group.first.policy),
    instances: group.members,
    counts: countsOf(group.members),
    locatable: group.members.filter(isLocatable).length,
  }));
};

/**
 * The ids the lens can actually point at.
 *
 * Takes the instances rather than a `GateGroup`, because callers hold instances
 * — a panel joining an `asked()` row to the guards asking it has a list, not a
 * group, and the first version of this made it fabricate one.
 *
 * The unlocatable ones are left out rather than passed on to fail quietly
 * downstream: a hook has no node, so highlighting it is not a thing that can
 * happen, and a caller needs to be able to tell "highlighted nothing" from
 * "nothing to highlight".
 */
export const locatableIds = (
  instances: ReadonlyArray<GateInstanceLike>,
): ReadonlyArray<string> => instances.filter(isLocatable).map((instance) => instance.id);

/**
 * The instances asking a question, across every group.
 *
 * For joining an `asked()` row to the guards currently asking it. Returns an
 * empty array where a question has been asked and nothing is mounted — which is
 * a real and common state, not an error: a component that asked and unmounted
 * leaves its question behind in the atom layer.
 */
export const instancesAsking = (
  groups: ReadonlyArray<GateGroup>,
  policy: Policy,
  resource: Resource | undefined,
): ReadonlyArray<GateInstanceLike> =>
  groups.find(
    (group) => Equal.equals(group.policy, policy) && Equal.equals(group.resource, resource),
  )?.instances ?? [];

/**
 * A registry of live guards, as the dock model reads it.
 *
 * Structurally `@qadi/react`'s `GateRegistry`, and deliberately not imported from
 * it, for the reason `GateInstanceLike` is not (ADR-QD-053). The model subscribes
 * to it in its own scope, so a host hands the registry and wires nothing.
 *
 * `instances` must return the same array until something changed, as react's
 * registry does: the questions store keeps its snapshot by comparing that reference.
 */
export interface GateRegistryLike {
  readonly instances: () => ReadonlyArray<GateInstanceLike>;
  readonly subscribe: (listener: () => void) => () => void;
}

/** What the registry reads as: absent, the registry's own list, or why the read or the watch threw. */
export type RegistryRead = Data.TaggedEnum<{
  /** No registry was handed. */
  Unwatched: {};
  /** The registry's own array, never copied. */
  Read: { readonly instances: ReadonlyArray<GateInstanceLike> };
  /**
   * `instances` or `subscribe` threw. `reason` is `causeMessage`'s text of the throw, a
   * `Cause.pretty` trace whenever one renders, for the host's own process: it must not cross
   * a trust boundary.
   */
  Failed: { readonly reason: string };
}>;

export const RegistryRead = Data.taggedEnum<RegistryRead>();

/** What the questions thunk reads as: absent, its answer, or why it threw. */
export type AskedRead = Data.TaggedEnum<{
  /** No thunk was handed. */
  Unhanded: {};
  Read: { readonly questions: ReadonlyArray<AskedQuestionLike> };
  /**
   * The thunk, or comparing its answer, threw. `reason` is `causeMessage`'s text of the
   * throw, a `Cause.pretty` trace whenever one renders, for the host's own process: it must
   * not cross a trust boundary.
   */
  Failed: { readonly reason: string };
}>;

export const AskedRead = Data.taggedEnum<AskedRead>();

/** Both halves, in one value so no reader sees one without the other. */
export interface GatesSnapshot {
  readonly registry: RegistryRead;
  readonly asked: AskedRead;
}

/**
 * One asked question and the guards asking it right now; none is a real and common state.
 *
 * `asking` is `undefined` while the registry could not be read: the row then makes no claim
 * about who is asking, neither a list nor "nothing mounted".
 */
export interface QuestionRow {
  readonly question: AskedQuestionLike;
  readonly asking: ReadonlyArray<GateInstanceLike> | undefined;
}

/**
 * What the panel says about the registry: none handed over, none mounted, the guards, or a read that failed.
 *
 * `Failed` carries the reason the registry threw, as `DiagnosticsStatus.Stopped` and
 * `WiringRead.Failed` carry theirs: a host's registry that throws is stated and not swallowed.
 */
export type GatesView = Data.TaggedEnum<{
  Absent: {};
  Empty: {};
  Listed: {};
  Failed: { readonly reason: string };
}>;

export const GatesView = Data.taggedEnum<GatesView>();

/**
 * What the panel says about the questions asked.
 *
 * `Unsampled` is the case where no sample has been taken yet, which the panel
 * renders as nothing at all; `Absent` is a sample that was taken and carried no
 * question source. `Failed` is a question source that threw: stated with its reason, as
 * `GatesView.Failed` states the registry's, and no row is claimed.
 */
export type QuestionsView = Data.TaggedEnum<{
  Unsampled: {};
  Absent: {};
  Empty: {};
  Rows: { readonly rows: ReadonlyArray<QuestionRow> };
  Failed: { readonly reason: string };
}>;

export const QuestionsView = Data.taggedEnum<QuestionsView>();

/** The one value the questions store holds: the two views, and every guard for the lens. */
export interface QuestionsSnapshot {
  readonly gates: GatesView;
  readonly questions: QuestionsView;
  /** Every guard the registry lists: its own array, never a copy, or one constant when absent or unread. */
  readonly instances: ReadonlyArray<GateInstanceLike>;
}

/**
 * What the join reads: the feed's snapshot, the supplied questions, and whether the poll's lack of a sample matters.
 *
 * Supplied questions win, and that is `joinQuestions`' own branch on `supplied`. The poll's lack of a sample
 * matters only with nothing supplied, so a supplied list never carries an unsampled flag; `joinSourcesOf`
 * folds the poll's boolean into that shape, which keeps the store's key from moving with a flip the join
 * would ignore. With nothing supplied the thunk's read decides, in this order: its questions
 * (rows or none, withheld while unsampled), then its failure, stated whether or not unsampled, then
 * unsampled, then absent; `fromAsked` is that clause. The registry's read decides its own view and every
 * row's claim, independent of the questions; `fromRegistry` is that clause.
 */
export type JoinSources =
  | {
      readonly feed: GatesSnapshot;
      readonly supplied: ReadonlyArray<AskedQuestionLike>;
      readonly unsampled: false;
    }
  | {
      readonly feed: GatesSnapshot;
      readonly supplied: undefined;
      readonly unsampled: boolean;
    };

/** Folds the poll's lack of a sample into the join's sources: it matters only when no questions are supplied. */
export const joinSourcesOf = (
  feed: GatesSnapshot,
  supplied: ReadonlyArray<AskedQuestionLike> | undefined,
  pollUnsampled: boolean,
): JoinSources =>
  supplied === undefined
    ? { feed, supplied, unsampled: pollUnsampled }
    : { feed, supplied, unsampled: false };

const NO_INSTANCES: ReadonlyArray<GateInstanceLike> = [];
const GATES_ABSENT = GatesView.Absent();
const GATES_EMPTY = GatesView.Empty();
const GATES_LISTED = GatesView.Listed();
const QUESTIONS_UNSAMPLED = QuestionsView.Unsampled();
const QUESTIONS_ABSENT = QuestionsView.Absent();
const QUESTIONS_EMPTY = QuestionsView.Empty();

type RowOf = (question: AskedQuestionLike) => QuestionRow;

/** The questions as rows, or none when the list is empty. */
const rowsView = (questions: ReadonlyArray<AskedQuestionLike>, rowOf: RowOf): QuestionsView =>
  Arr.isReadonlyArrayNonEmpty(questions)
    ? QuestionsView.Rows({ rows: questions.map(rowOf) })
    : QUESTIONS_EMPTY;

/** What the registry's read decides: the gates view, every guard for the lens, and who is asking a question. */
interface RegistryJoin {
  readonly gates: GatesView;
  readonly instances: ReadonlyArray<GateInstanceLike>;
  readonly askingOf: (question: AskedQuestionLike) => ReadonlyArray<GateInstanceLike> | undefined;
}

const listing = (gates: GatesView, instances: ReadonlyArray<GateInstanceLike>): RegistryJoin => {
  const groups = gateGroups(instances);
  return {
    gates,
    instances,
    askingOf: (question) => instancesAsking(groups, question.policy, question.resource),
  };
};

/**
 * What the registry's read decides.
 *
 * A registry that could not be read lists no guard and makes no claim: every row's `asking` is
 * `undefined`, neither a list nor "nothing mounted".
 */
const fromRegistry: (read: RegistryRead) => RegistryJoin = Match.type<RegistryRead>().pipe(
  Match.tagsExhaustive({
    Unwatched: () => listing(GATES_ABSENT, NO_INSTANCES),
    Read: ({ instances }) =>
      listing(Arr.isReadonlyArrayNonEmpty(instances) ? GATES_LISTED : GATES_EMPTY, instances),
    Failed: ({ reason }) => ({
      gates: GatesView.Failed({ reason }),
      instances: NO_INSTANCES,
      askingOf: () => undefined,
    }),
  }),
);

/**
 * The questions view over the thunk's read, consulted only when no questions are supplied.
 *
 * A failed read is stated whether or not the poll has sampled; the other two are withheld until it has.
 */
const fromAsked: (read: AskedRead) => (unsampled: boolean, rowOf: RowOf) => QuestionsView =
  Match.type<AskedRead>().pipe(
    Match.tagsExhaustive({
      Unhanded: () => (unsampled: boolean) => (unsampled ? QUESTIONS_UNSAMPLED : QUESTIONS_ABSENT),
      Read: ({ questions }) => (unsampled: boolean, rowOf: RowOf) =>
        unsampled ? QUESTIONS_UNSAMPLED : rowsView(questions, rowOf),
      Failed: ({ reason }) => () => QuestionsView.Failed({ reason }),
    }),
  );

/**
 * Joins the asked questions to the guards asking them: the one place the panel's rows are decided.
 *
 * The panel used to pair a polled list with a `gates` prop in the view, so a row
 * could join two moments. This is pure over one `JoinSources`, and the store that calls it
 * reads both sources in the same step. A failed registry read leaves each row's `asking`
 * undefined and lists no guard, so no row claims "nothing mounted" about a registry
 * nobody could read.
 *
 * `JoinSources` states the precedence of the questions view. The two failures are independent: each
 * view states its own reason, and a failed questions read leaves the registry's view alone.
 */
export const joinQuestions = (sources: JoinSources): QuestionsSnapshot => {
  const registry = fromRegistry(sources.feed.registry);
  const rowOf: RowOf = (question) => ({ question, asking: registry.askingOf(question) });
  return {
    gates: registry.gates,
    questions:
      sources.supplied === undefined
        ? fromAsked(sources.feed.asked)(sources.unsampled, rowOf)
        : rowsView(sources.supplied, rowOf),
    instances: registry.instances,
  };
};
