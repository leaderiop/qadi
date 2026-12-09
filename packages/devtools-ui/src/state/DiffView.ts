/**
 * What the Diff view shows, as a pure function of the diff session's state (ADR-QD-247, BEH-QD-1009, DVPOL-03).
 *
 * `diffView` turns a `PolicyDiffState` and the panel's view state (which disclosures are open) into one layout the
 * panel paints: the base line, the run row, the summary, the three lists with their rows, the changed nodes and the
 * limits. It decides what to show and nothing else: the diff is `policyDiff`'s, every sentence is `policyDiffText`'s
 * or `dockText.diff`'s, and no policy is walked here beyond `inspect` reading the node a row's path names (INV-QD-478).
 * It imports neither React nor Effect UI.
 *
 * **The limits are part of every result.** A layout with a summary always carries the limits panel, so an empty list
 * can never read as a claim that nothing widened (INV-QD-495, T-125-62). **Synthesised witnesses are shown only to a
 * viewer holding the remedies grant**: no synthesised question is built without the grant (`DiffQuestions.ts`), and the
 * session drops a result when the grant changes, so a held result never holds one for a viewer without it. This view
 * filters only what it can name apart: the affected line's synthesised subject and the clause saying questions were
 * synthesised. A witness line or a failure lead prints its question's phrase as the result holds it (T-125-61).
 */
import * as Match from "effect/Match";
import { isAllowed } from "@qadi/core";
import type { EvaluationOutcome, Policy } from "@qadi/core";
import { FAILURE_IS_NOT_A_DENIAL, dockText, inspect, policyDiffText } from "@qadi/devtools";
import type {
  AffectedSubject,
  DiffBase,
  DiffFailure,
  DiffLimit,
  DiffQuestion,
  DiffResult,
  DiffRow,
  InspectNode,
  LeadParts,
  NodeLabels,
  PolicyDiffState,
  QuestionParts,
} from "@qadi/devtools";
import { Explanation } from "./ChangesSession.ts";
import { resourceText } from "./Words.ts";

/** Which disclosures are open: the panel's own state, which runs nothing. */
export interface DiffViewState {
  /** Rows (by key) whose subjects are all named. */
  readonly subjects: ReadonlyArray<string>;
  /** Rows (by key) whose two explanations are open. */
  readonly explanations: ReadonlyArray<string>;
  /** Whether the changed nodes are listed. */
  readonly changedNodes: boolean;
}

export const noDiffViewState: DiffViewState = { subjects: [], explanations: [], changedNodes: false };

/** `list` with `key` added when it was absent and removed when it was there. */
export const toggled = (list: ReadonlyArray<string>, key: string): ReadonlyArray<string> =>
  list.includes(key) ? list.filter((one) => one !== key) : [...list, key];

/** The two policies the state describes, as the session reads them. */
export interface Compared {
  readonly loaded: Policy;
  readonly draft: Policy;
}

/** What the view reads beyond the state. */
export interface DiffContext {
  readonly compared: Compared | undefined;
  /** Whether the viewer holds the remedies grant: without it no synthesised subject or clause is shown. */
  readonly granted: boolean;
}

/** The earlier-revision select, shown only when there is more than one earlier revision. */
export interface CompareView {
  readonly label: string;
  readonly selected: string;
  readonly options: ReadonlyArray<{ readonly value: string; readonly text: string }>;
}

/** The run row: the plan before the run, the button, and the progress or the reason a run ended as it did. */
export interface RunView {
  /** Said before the run and never after. */
  readonly plan: string | undefined;
  readonly source: string | undefined;
  readonly run: { readonly text: string; readonly disabled: boolean };
  /** `Stop the diff`, while a run is in flight. */
  readonly stop: string | undefined;
  readonly status: { readonly text: string; readonly warn: boolean } | undefined;
  /** One line saying how many of the questions moved since a held result ran; the run stays enabled, for a re-run. */
  readonly stale: string | undefined;
}

/** A row's affected line, with the control that names all of them when it names only eight. */
export interface AffectedView {
  readonly text: string;
  readonly toggle: { readonly text: string; readonly expanded: boolean } | undefined;
}

/** One column of an opened explanation. */
export interface ColumnView {
  readonly heading: string;
  readonly explanation: Explanation;
}

/** `Show both explanations`, and the two columns it opens. */
export interface DisclosureView {
  readonly button: string;
  readonly open: boolean;
  readonly columns: readonly [ColumnView, ColumnView] | undefined;
  /** The path of the branch the row is about, marked in each tree. */
  readonly path: string | undefined;
}

/** One row of a list: a widening or a narrowing, or a failure. */
export interface RowView {
  readonly key: string;
  readonly lead: string;
  readonly warn: boolean;
  /** The note of a row listed in both lists. */
  readonly note: string | undefined;
  readonly affected: AffectedView | undefined;
  readonly witness: string | undefined;
  readonly explanations: DisclosureView;
}

export type SectionId = "widenings" | "narrowings" | "failures";

/** One of the three lists. */
export interface SectionView {
  readonly id: SectionId;
  readonly heading: string;
  /** `partial`, after a cancelled run. */
  readonly partial: string | undefined;
  /** The widenings' extra line: allows where the loaded policy failed. */
  readonly extra: string | undefined;
  /** `None among these questions.`, when the list is empty. */
  readonly empty: string | undefined;
  readonly rows: ReadonlyArray<RowView>;
}

/** The changed nodes: a count behind a disclosure, then the lines and the note. */
export interface ChangedNodesView {
  readonly button: string;
  readonly open: boolean;
  readonly lines: ReadonlyArray<string>;
  readonly note: string;
}

/** One limit of the diff, worded; `warn` where it shrinks what was looked at. */
export interface LimitLine {
  readonly text: string;
  readonly warn: boolean;
}

/** What a result shows: the summary, the lists, the changed nodes and the limits. */
export interface ResultView {
  readonly summary: string;
  readonly sections: ReadonlyArray<SectionView>;
  readonly changedNodes: ChangedNodesView | undefined;
  readonly limits: { readonly heading: string; readonly lines: ReadonlyArray<LimitLine> };
}

/** The whole view. */
export interface DiffLayout {
  readonly base: string | undefined;
  readonly compare: CompareView | undefined;
  readonly identical: string | undefined;
  readonly run: RunView | undefined;
  readonly result: ResultView | undefined;
}

const nothing: DiffLayout = { base: undefined, compare: undefined, identical: undefined, run: undefined, result: undefined };

/** The node a path names, walking down from the root. */
const nodeAt = (root: InspectNode, path: string): InspectNode | undefined => {
  let node: InspectNode | undefined = root;
  while (node !== undefined && node.path !== path) {
    node = node.children.find((child) => path === child.path || path.startsWith(`${child.path}.`));
  }
  return node;
};

const questionOf = (question: DiffQuestion): QuestionParts => ({
  subject: policyDiffText.subject(question),
  action: question.input.action ?? "no action",
  resource: question.input.resource === undefined ? "no resource" : resourceText(question.input.resource),
});

/** What an outcome's allow lets a caller see, in words; every field when the allow names none. */
const fieldsWords = (outcome: EvaluationOutcome): string => {
  if (outcome._tag !== "Decided" || !isAllowed(outcome.decision)) return "no fields";
  const fields = outcome.decision.visibleFields;
  return fields === undefined ? "all fields" : fields.length === 0 ? "no fields" : fields.join(", ");
};

/** The ids of the duties `from` owes that `to` does not owe as often; every id of `from` when only their details differ. */
const obligationWords = (from: EvaluationOutcome, to: EvaluationOutcome): string => {
  const ids = (outcome: EvaluationOutcome): ReadonlyArray<string> =>
    outcome._tag === "Decided" && isAllowed(outcome.decision) ? outcome.decision.obligations.map(({ id }) => id) : [];
  const remaining = [...ids(to)];
  const extra = ids(from).filter((id) => {
    const at = remaining.indexOf(id);
    if (at === -1) return true;
    remaining.splice(at, 1);
    return false;
  });
  const listed = extra.length === 0 ? ids(from) : extra;
  return listed.length === 0 ? "a duty" : listed.join(", ");
};

/** One side's explanation: the policy zipped against its trace, or the sentence a failure has in place of a tree. */
const sideOf = (policy: Policy, outcome: EvaluationOutcome): Explanation =>
  outcome._tag === "Decided"
    ? Explanation.Tree({ node: inspect(policy, outcome.decision.trace) })
    : Explanation.Note({ text: FAILURE_IS_NOT_A_DENIAL });

const disclosureOf = (
  key: string,
  base: DiffBase,
  loaded: EvaluationOutcome,
  draft: EvaluationOutcome,
  path: string | undefined,
  view: DiffViewState,
  compared: Compared | undefined,
): DisclosureView => {
  const open = view.explanations.includes(key);
  const [loadedHeading, draftHeading] = policyDiffText.columns(base);
  return {
    button: dockText.diff.explanations(open),
    open,
    path,
    columns:
      open && compared !== undefined
        ? [
            { heading: loadedHeading, explanation: sideOf(compared.loaded, loaded) },
            { heading: draftHeading, explanation: sideOf(compared.draft, draft) },
          ]
        : undefined,
  };
};

const affectedOf = (
  key: string,
  subjects: ReadonlyArray<AffectedSubject>,
  view: DiffViewState,
  granted: boolean,
): AffectedView | undefined => {
  const named = granted ? subjects : subjects.filter((subject) => subject._tag === "Known");
  if (named.length === 0) return undefined;
  const expanded = view.subjects.includes(key);
  return {
    text: policyDiffText.affected(named, expanded),
    toggle: named.length > 8 ? { text: dockText.diff.subjects(expanded, named.length), expanded } : undefined,
  };
};

const rowView = (
  direction: "Widening" | "Narrowing",
  row: DiffRow,
  other: ReadonlyArray<DiffRow>,
  base: DiffBase,
  view: DiffViewState,
  context: DiffContext,
): RowView => {
  const key = `${direction}:${row.kind}:${row.path}`;
  const { compared } = context;
  const question = questionOf(row.witness);
  // The branch an allow came in through lives in the draft's tree, and one that went out in the loaded policy's.
  const branchOf = (): string => {
    if (compared === undefined) return row.path;
    const side = direction === "Widening" ? { policy: compared.draft, outcome: row.draft } : { policy: compared.loaded, outcome: row.loaded };
    return side.outcome._tag === "Decided"
      ? (nodeAt(inspect(side.policy, side.outcome.decision.trace), row.path)?.label ?? row.path)
      : row.path;
  };
  const parts: LeadParts = {
    action: question.action,
    resource: question.resource,
    branch: row.kind === "verdict" ? branchOf() : row.path,
    fields: fieldsWords(row.draft),
    obligation: direction === "Widening" ? obligationWords(row.loaded, row.draft) : obligationWords(row.draft, row.loaded),
  };
  return {
    key,
    lead: policyDiffText.lead(direction, row.kind, parts),
    warn: false,
    note: other.some((one) => one.kind === row.kind && one.witness === row.witness) ? policyDiffText.incomparable : undefined,
    affected: affectedOf(key, row.affected, view, context.granted),
    witness: policyDiffText.witness(question, row.loaded, row.draft),
    explanations: disclosureOf(key, base, row.loaded, row.draft, row.path, view, compared),
  };
};

const failureView = (failure: DiffFailure, index: number, base: DiffBase, view: DiffViewState, compared: Compared | undefined): RowView => {
  const key = `Failure:${String(index)}`;
  return {
    key,
    lead: policyDiffText.failure(questionOf(failure.question), failure),
    warn: true,
    note: undefined,
    affected: undefined,
    witness: undefined,
    explanations: disclosureOf(key, base, failure.loaded, failure.draft, undefined, view, compared),
  };
};

/** A limit's line; the two that shrink what was looked at read as warnings. */
const limitLine = (limit: DiffLimit): LimitLine => ({
  text: policyDiffText.limit(limit),
  warn: limit._tag === "Omitted" || limit._tag === "StrengtheningWithheld",
});

const changedNodesOf = (diff: DiffResult, view: DiffViewState, compared: Compared | undefined): ChangedNodesView | undefined => {
  if (diff.structural.length === 0) return undefined;
  const trees =
    view.changedNodes && compared !== undefined
      ? { before: inspect(compared.loaded, undefined), after: inspect(compared.draft, undefined) }
      : undefined;
  const labelsOf = (path: string): NodeLabels => ({
    before: trees === undefined ? undefined : nodeAt(trees.before, path)?.label,
    after: trees === undefined ? undefined : nodeAt(trees.after, path)?.label,
  });
  return {
    button: dockText.diff.changedNodes(view.changedNodes, diff.structural.length),
    open: view.changedNodes,
    lines: view.changedNodes ? diff.structural.map((change) => policyDiffText.changedNode(change, labelsOf(change.path))) : [],
    note: policyDiffText.changedNodesNote,
  };
};

/** The summary of a result: its three counts and how many questions it covers. */
const summaryOf = (diff: DiffResult): string =>
  policyDiffText.summary({
    widenings: diff.widenings.length,
    narrowings: diff.narrowings.length,
    failures: diff.failures.length,
    evaluated: diff.evaluated,
  });

const resultOf = (diff: DiffResult, base: DiffBase, partial: boolean, view: DiffViewState, context: DiffContext): ResultView => {
  const tag = partial ? policyDiffText.partial : undefined;
  const widenings = diff.widenings.map((row) => rowView("Widening", row, diff.narrowings, base, view, context));
  const narrowings = diff.narrowings.map((row) => rowView("Narrowing", row, diff.widenings, base, view, context));
  const failures = diff.failures.map((failure, index) => failureView(failure, index, base, view, context.compared));
  const section = (id: SectionId, heading: string, rows: ReadonlyArray<RowView>, extra?: string): SectionView => ({
    id,
    heading,
    partial: tag,
    extra,
    empty: rows.length === 0 ? policyDiffText.empty : undefined,
    rows,
  });
  return {
    summary: summaryOf(diff),
    sections: [
      section(
        "widenings",
        policyDiffText.heading.widenings(widenings.length),
        widenings,
        diff.allowedWhereLoadedFailed > 0 ? policyDiffText.allowedWhereLoadedFailed(diff.allowedWhereLoadedFailed) : undefined,
      ),
      section("narrowings", policyDiffText.heading.narrowings(narrowings.length), narrowings),
      section("failures", policyDiffText.heading.failures(failures.length), failures),
    ],
    changedNodes: changedNodesOf(diff, view, context.compared),
    limits: { heading: policyDiffText.limitsHeading, lines: diff.limits.map(limitLine) },
  };
};

const compareOf = (base: DiffBase): CompareView | undefined =>
  base._tag === "Revisions" && base.earlier.length > 1
    ? {
        label: dockText.diff.compareWith,
        selected: base.older,
        options: base.earlier.map((hash) => ({ value: hash, text: `${base.name}#${hash}` })),
      }
    : undefined;

/** The stale line of a held result, when some of its questions moved since it ran. */
const staleLine = (changed: number): string | undefined => (changed > 0 ? policyDiffText.stale(changed) : undefined);

const runButton = (disabled: boolean): RunView["run"] => ({ text: dockText.diff.run, disabled });

/** What the Diff view shows for `state`, `view` saying which disclosures are open. */
export const diffView = (state: PolicyDiffState, view: DiffViewState, context: DiffContext): DiffLayout =>
  Match.value(state).pipe(
    Match.tagsExhaustive({
      Unavailable: () => nothing,
      Identical: ({ base }) => ({ ...nothing, base: policyDiffText.base(base), identical: policyDiffText.identical }),
      Planned: ({ base, plan, questions }) => ({
        ...nothing,
        base: policyDiffText.base(base),
        compare: compareOf(base),
        run: {
          plan: policyDiffText.plan(plan),
          source: policyDiffText.questionsSource({ ...questions, synthesised: questions.synthesised && context.granted }),
          run: runButton(false),
          stop: undefined,
          status: undefined,
          stale: undefined,
        },
      }),
      Running: ({ base, done, total }) => ({
        ...nothing,
        base: policyDiffText.base(base),
        compare: compareOf(base),
        run: {
          plan: undefined,
          source: undefined,
          run: runButton(true),
          stop: dockText.diff.stop,
          status: { text: policyDiffText.running(done, total), warn: false },
          stale: undefined,
        },
      }),
      Cancelled: ({ base, partial, done, total, stale }) => ({
        ...nothing,
        base: policyDiffText.base(base),
        compare: compareOf(base),
        run: {
          plan: undefined,
          source: undefined,
          run: runButton(false),
          stop: undefined,
          status: { text: policyDiffText.cancelled(done, total), warn: false },
          stale: staleLine(stale),
        },
        result: partial === undefined ? undefined : resultOf(partial, base, true, view, context),
      }),
      Done: ({ base, diff, stale }) => ({
        ...nothing,
        base: policyDiffText.base(base),
        compare: compareOf(base),
        run: { plan: undefined, source: undefined, run: runButton(false), stop: undefined, status: undefined, stale: staleLine(stale) },
        result: resultOf(diff, base, false, view, context),
      }),
      RunFailed: ({ base, error }) => ({
        ...nothing,
        base: policyDiffText.base(base),
        compare: compareOf(base),
        run: {
          plan: undefined,
          source: undefined,
          run: runButton(false),
          stop: undefined,
          status: { text: policyDiffText.runFailed(error), warn: true },
          stale: undefined,
        },
      }),
    }),
  );

/**
 * What the polite region says when a run ends: the summary of a finished one, the cancel sentence of a stopped one, and
 * the failure of one that could not finish; `undefined` for a state that is no end.
 */
export const diffAnnouncement: (state: PolicyDiffState) => string | undefined = Match.type<PolicyDiffState>().pipe(
  Match.tagsExhaustive({
    Unavailable: () => undefined,
    Identical: () => undefined,
    Planned: () => undefined,
    Running: () => undefined,
    Cancelled: () => policyDiffText.cancelledAnnouncement,
    Done: ({ diff }) => summaryOf(diff),
    RunFailed: ({ error }) => policyDiffText.runFailed(error),
  }),
);
