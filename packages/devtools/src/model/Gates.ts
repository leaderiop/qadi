/**
 * Live guards, grouped by the question they ask.
 *
 * The companion to `Catalogue.ts`'s `policiesSeen`, and the answer to a
 * different question. `asked()` says a question **has been asked** and cannot
 * say by whom; this says who is asking it **right now** and what each of them
 * is currently rendering. A reader chasing "why is this button missing" needs
 * the second, and the React panel offered only the first.
 *
 * **Grouped by the policy's reference identity**, `@qadi/core`'s `gateKeyOf`: the policy's
 * hash joined with the resource's canonical key (ADR-QD-239). A react guard holding a body
 * and an Effect UI gate holding only a reference to the same policy are one group, and a
 * policy built twice is one group, so a group is still exactly an atom and the panel cannot
 * claim two questions where the evaluator sees one (BEH-QD-217). Two things the key cannot
 * promise are flagged and never hidden: a guard with no key is a group of its own, and a
 * 32-bit hash two different policies share is a `collided` group.
 *
 * Nothing in this file touches the DOM. A guard's `element` is `object` in core's
 * `GateInstance`, because a headless model has no business knowing what one is —
 * only whether the reader has something to point at. `react/Lens.ts` is where that
 * becomes an `Element`. The guards are core's own `GateInstance`, read from core's
 * `GateRegistry` (ADR-QD-239), so a binding and this model agree on one type.
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Equal from "effect/Equal";
import * as Match from "effect/Match";
import * as Option from "effect/Option";
import * as Record from "effect/Record";
import { definePolicies, GatePolicy, gateKeyOf, gateStates, isGateState } from "@qadi/core";
import type { GateInstance, GateState, Policy, PolicyRefWire, Resource } from "@qadi/core";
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
  /**
   * The key the group joins asked questions by; `none` is an unkeyable guard, which stands
   * alone and joins no asked question.
   */
  readonly key: Option.Option<string>;
  readonly policy: GatePolicy;
  /** Absent when the question is asked with no resource in scope. */
  readonly resource: Resource | undefined;
  /** A stable display name. Two distinct policies may share one. */
  readonly label: string;
  readonly instances: ReadonlyArray<GateInstance>;
  /** Non-zero states only, worst news first. */
  readonly counts: ReadonlyArray<GateStateCount>;
  /** How many of them the lens can actually point at. */
  readonly locatable: number;
  /**
   * Whether two `Body` members are different policies sharing one hash: such a group may
   * hold guards asking different questions, and is shown rather than merged silently.
   */
  readonly collided: boolean;
}

/** Whether the reader has something to point at for this instance. */
export const isLocatable = (self: GateInstance): boolean =>
  self.element !== undefined && self.element !== null;

const rank = (state: string): number => {
  const index = GATE_STATES.indexOf(state);
  // Unknown sorts after every known one, rather than to the front where
  // `indexOf`'s `-1` would put it.
  return index === -1 ? GATE_STATES.length : index;
};

const countsOf = (instances: ReadonlyArray<GateInstance>): ReadonlyArray<GateStateCount> =>
  // Only states that occurred. A row of zeros per state would be four fifths
  // noise on a panel that already lists the instances themselves — the opposite
  // call from `hydrationActivity`'s drop reasons, where the *closed set* is the
  // reassurance and a zero says "watched, and clean". `Array.groupBy` fits here
  // — `instance.state` is a plain string key.
  Record.toEntries(Arr.groupBy(instances, (instance): string => instance.state))
    .map(([state, group]) => ({ state, count: group.length }))
    .sort((a, b) => rank(a.state) - rank(b.state));

/**
 * A group under construction, carrying its first member **beside** the list.
 *
 * The shape is the point. Written as a bare `Array<GateInstance>` this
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
  readonly key: Option.Option<string>;
  readonly first: GateInstance;
  readonly members: Array<GateInstance>;
}

/** A reference's own text: everything before its last `#`, which only carries the hash. */
const refText = (ref: PolicyRefWire): string => {
  const hash = ref.lastIndexOf("#");
  return hash === -1 ? ref : ref.slice(0, hash);
};

/** The policies a host declares by name, as `Catalogue.policies` holds them. */
type DeclaredPolicies = Readonly<Record<string, Policy>>;

/** The one question a catalogue's declared names answer: what a policy is called. */
type Declared = Pick<ReturnType<typeof definePolicies>, "refOf">;

/**
 * A group's display name.
 *
 * A reference's own name, or for a body the name the host's catalogue declares it under when
 * it names exactly one, else the body's label. The name is display only: the key is the
 * policy's identity, so two names for one policy never split a group (ADR-QD-239).
 */
const labelOfPolicy = (policy: GatePolicy, declared: Declared | undefined): string =>
  Match.value(policy).pipe(
    Match.tagsExhaustive({
      Body: (body) =>
        declared === undefined
          ? policyLabel(body.policy)
          : Option.match(declared.refOf(body.policy), {
              onNone: () => policyLabel(body.policy),
              onSome: refText,
            }),
      Ref: ({ ref }) => refText(ref),
    }),
  );

/** The body a guard holds, if it holds one: a reference cannot be checked against another policy. */
const bodyOf = (policy: GatePolicy): Option.Option<Policy> =>
  Match.value(policy).pipe(
    Match.tagsExhaustive({
      Body: ({ policy: body }) => Option.some(body),
      Ref: () => Option.none(),
    }),
  );

/** Whether two `Body` members hold different policies, which one hash then joined. */
const isCollided = (members: ReadonlyArray<GateInstance>): boolean => {
  const [head, ...rest] = Arr.getSomes(members.map((member) => bodyOf(member.policy)));
  return rest.some((body) => !Equal.equals(head, body));
};

/**
 * Groups live guards by the question they ask, in first-seen order.
 *
 * One `Map` over `gateKeyOf`, linear in the guards **mounted right now**. A guard whose key is
 * `none` is a group of its own and is never merged with another unknown, so an unkeyable guard
 * is shown and never attributed to a question it may not ask.
 *
 * Order is the order they registered, which is mount order — so a group does
 * not jump around the panel as unrelated components re-render.
 *
 * `declaredPolicies` is the host's `Catalogue.policies`, if any, which only decides a `Body` group's label.
 */
export const gateGroups = (
  instances: ReadonlyArray<GateInstance>,
  declaredPolicies?: DeclaredPolicies | undefined,
): ReadonlyArray<GateGroup> => {
  const declared = declaredPolicies === undefined ? undefined : definePolicies(declaredPolicies);
  const groups: Array<Grouping> = [];
  const keyed = new Map<string, Grouping>();

  for (const instance of instances) {
    const key = gateKeyOf(instance.policy, instance.resource);
    const existing = Option.isSome(key) ? keyed.get(key.value) : undefined;
    if (existing !== undefined) {
      existing.members.push(instance);
      continue;
    }
    const created: Grouping = { key, first: instance, members: [instance] };
    groups.push(created);
    if (Option.isSome(key)) keyed.set(key.value, created);
  }

  return groups.map((group) => ({
    key: group.key,
    policy: group.first.policy,
    resource: group.first.resource,
    label: labelOfPolicy(group.first.policy, declared),
    instances: group.members,
    counts: countsOf(group.members),
    locatable: group.members.filter(isLocatable).length,
    collided: isCollided(group.members),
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
  instances: ReadonlyArray<GateInstance>,
): ReadonlyArray<string> => instances.filter(isLocatable).map((instance) => instance.id);

/**
 * The instances asking a question, across every group.
 *
 * For joining an `asked()` row to the guards currently asking it, by the row's key
 * (`gateKeyOf(GatePolicy.Body({ policy }), resource)`). Returns an empty array where a question
 * has been asked and nothing is mounted — which is a real and common state, not an error: a
 * component that asked and unmounted leaves its question behind in the atom layer.
 */
export const instancesAsking = (
  groups: ReadonlyArray<GateGroup>,
  key: string,
): ReadonlyArray<GateInstance> =>
  groups.find((group) => Option.isSome(group.key) && group.key.value === key)?.instances ?? [];

/** What the registry reads as: absent, the registry's own list, or why the read or the watch threw. */
export type RegistryRead = Data.TaggedEnum<{
  /** No registry was handed. */
  Unwatched: {};
  /** The registry's own array, never copied. */
  Read: { readonly instances: ReadonlyArray<GateInstance> };
  /**
   * `instances` or `subscribe` threw. `reason` is `causeMessage`'s text of the throw, a
   * `Cause.pretty` trace whenever one renders, for the host's own process: it must not cross
   * a trust boundary.
   */
  Failed: { readonly reason: string };
}>;

export const RegistryRead = Data.taggedEnum<RegistryRead>();

/** What the feed's question source reads as: absent, the supplied list or the thunk's answer, or why the thunk threw. */
export type AskedRead = Data.TaggedEnum<{
  /** Neither a thunk nor a supplied list was handed. */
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
  readonly asking: ReadonlyArray<GateInstance> | undefined;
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
 * `Absent` is no question source handed, neither a thunk nor a supplied list; `Empty` is a
 * source that answered no question. `Failed` is a question source that threw: stated with its
 * reason, as `GatesView.Failed` states the registry's, and no row is claimed.
 */
export type QuestionsView = Data.TaggedEnum<{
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
  readonly instances: ReadonlyArray<GateInstance>;
  /** The same guards grouped by the question they ask, with the groups that are unkeyable or collided flagged. */
  readonly groups: ReadonlyArray<GateGroup>;
}

const NO_INSTANCES: ReadonlyArray<GateInstance> = [];
const NO_GROUPS: ReadonlyArray<GateGroup> = [];
const GATES_ABSENT = GatesView.Absent();
const GATES_EMPTY = GatesView.Empty();
const GATES_LISTED = GatesView.Listed();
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
  readonly instances: ReadonlyArray<GateInstance>;
  readonly groups: ReadonlyArray<GateGroup>;
  readonly askingOf: (question: AskedQuestionLike) => ReadonlyArray<GateInstance> | undefined;
}

const listing = (
  gates: GatesView,
  instances: ReadonlyArray<GateInstance>,
  declaredPolicies: DeclaredPolicies | undefined,
): RegistryJoin => {
  const groups = gateGroups(instances, declaredPolicies);
  // One lookup per asked row, not a scan of the groups per row.
  const askingByKey = new Map<string, ReadonlyArray<GateInstance>>();
  for (const group of groups) {
    if (Option.isSome(group.key)) askingByKey.set(group.key.value, group.instances);
  }
  return {
    gates,
    instances,
    groups,
    // An asked row whose key is `none` joins nothing, as a guard whose key is `none` joins no row.
    askingOf: (question) =>
      Option.match(gateKeyOf(GatePolicy.Body({ policy: question.policy }), question.resource), {
        onNone: () => NO_INSTANCES,
        onSome: (key) => askingByKey.get(key) ?? NO_INSTANCES,
      }),
  };
};

/**
 * What the registry's read decides.
 *
 * A registry that could not be read lists no guard and makes no claim: every row's `asking` is
 * `undefined`, neither a list nor "nothing mounted".
 */
const fromRegistry = (read: RegistryRead, declaredPolicies: DeclaredPolicies | undefined): RegistryJoin =>
  Match.value(read).pipe(
    Match.tagsExhaustive({
      Unwatched: () => listing(GATES_ABSENT, NO_INSTANCES, declaredPolicies),
      Read: ({ instances }) =>
        listing(
          Arr.isReadonlyArrayNonEmpty(instances) ? GATES_LISTED : GATES_EMPTY,
          instances,
          declaredPolicies,
        ),
      Failed: ({ reason }) => ({
        gates: GatesView.Failed({ reason }),
        instances: NO_INSTANCES,
        groups: NO_GROUPS,
        askingOf: () => undefined,
      }),
    }),
  );

/**
 * The questions view over the feed's read, whichever source the feed read.
 *
 * The feed has already chosen between a supplied list and the thunk, so the join does not know
 * which one answered: a failed read is stated, a list is its rows or none, and no source is `Absent`.
 */
const fromAsked: (read: AskedRead) => (rowOf: RowOf) => QuestionsView = Match.type<AskedRead>().pipe(
  Match.tagsExhaustive({
    Unhanded: () => () => QUESTIONS_ABSENT,
    Read: ({ questions }) => (rowOf: RowOf) => rowsView(questions, rowOf),
    Failed: ({ reason }) => () => QuestionsView.Failed({ reason }),
  }),
);

/**
 * Joins the asked questions to the guards asking them: the one place the panel's rows are decided.
 *
 * The panel used to pair a polled list with a `gates` prop in the view, so a row
 * could join two moments. This is pure over one feed snapshot, the feed having already chosen
 * between a supplied list and the thunk, so no snapshot pairs a question from one moment with a
 * guard from another. A failed registry read leaves each row's `asking` undefined and lists no
 * guard, so no row claims "nothing mounted" about a registry nobody could read.
 *
 * The two failures are independent: each view states its own reason, and a failed questions
 * read leaves the registry's view alone.
 *
 * `declaredPolicies` is the host's declared names, if any; it moves a `Body` group's label and nothing else.
 */
export const joinQuestions = (
  feed: GatesSnapshot,
  declaredPolicies?: DeclaredPolicies | undefined,
): QuestionsSnapshot => {
  const registry = fromRegistry(feed.registry, declaredPolicies);
  const rowOf: RowOf = (question) => ({ question, asking: registry.askingOf(question) });
  return {
    gates: registry.gates,
    questions: fromAsked(feed.asked)(rowOf),
    instances: registry.instances,
    groups: registry.groups,
  };
};
