/**
 * The semantic diff of a loaded policy and a draft: ask both the same questions, and report where
 * their answers differ.
 *
 * **A widening is a witnessed pair of evaluations, never a reading of the structure.** Each
 * question runs through `simulate` twice, loaded then draft, sealed under fixtures and the
 * deterministic clock, so no host port is reached and nothing is recorded (INV-QD-491, INV-QD-042).
 * A row can be built only here, from the two outcomes `simulate` returned for one question (its
 * class is not exported, and a `DiffRow` is nominal), so a draft's wider access cannot be asserted
 * from a changed node (ADR-QD-247, BEH-QD-1004 to BEH-QD-1008, INV-QD-494). `structural` is the
 * part that reads the trees; its type has no verdict.
 *
 * **A pair is classified by the timeline diff's own change classes** (`OutcomeChange.ts`): the
 * verdict, the visible fields and the duties, each with the direction it runs from the loaded
 * outcome to the draft's. A pair in which only one side failed is a failure and never a verdict, and
 * an allow where the loaded policy failed is counted apart (`allowedWhereLoadedFailed`, INV-QD-006).
 *
 * **What it cannot say is part of the answer.** The diff covers the questions it was given and
 * nothing else, so every result carries `limits`, a closed list, and an empty list of widenings
 * reads as "none found among these questions", never as a claim that nothing widened (INV-QD-495).
 *
 * **The run is bounded and kept off the paint path.** `DIFF_QUESTION_BOUND` candidates run, in the
 * order given, and the rest are counted in `Omitted`; the run is chunked with a frame between
 * chunks (`runChunked`) and an interruption stops it between steps.
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import * as Order from "effect/Order";
import * as Result from "effect/Result";
import { explain, foldExplanationCases, isAllowed } from "@qadi/core";
import type { EvaluationOutcome, ExplanationCases, Policy } from "@qadi/core";
import { runChunked } from "./ChunkedRun.ts";
import type { ChunkProgress } from "./ChunkedRun.ts";
import { inspect } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
import { canonical, changesOf } from "./OutcomeChange.ts";
import type { ChangeKind } from "./OutcomeChange.ts";
import type { SkippedRemedy } from "./Remedies.ts";
import { simulate } from "./Simulation.ts";
import type { SimulationInput } from "./SimulationInput.ts";
import { fixtures } from "./SimulationSource.ts";

/** Where a known question came from; the subject it names is one the viewer already holds. */
export type KnownOrigin = "Pin" | "Simulator" | "Recorded";

interface QuestionOf {
  readonly input: SimulationInput;
  readonly subjectId: string;
}

/**
 * One question the diff asks, and where it came from.
 *
 * `input` is exactly what runs: a recorded question is built from its calibrated seed when it has one
 * (`DiffQuestions.ts`), so a row's witness is the question that was built and evaluated, never a second reading of it
 * (ADR-QD-247, BEH-QD-1010).
 *
 * A weakening says which known question it weakens (`of`) and which grant it drops (`edit`, the edit's label), because
 * the question is that subject without that grant. A synthesised question names the grants that were added to make it
 * (`grants`, the edit labels) and the known question it was built on (`of`), or `undefined` when it was built on the
 * empty subject and so names nobody. A record whose seed does not calibrate is a synthesised question with no grants and
 * `of: "Recorded"`: it asks the record's subject id on the replay's input, which holds nothing the record could show, so
 * it is named as that and never as the recorded subject.
 */
export type DiffQuestion =
  | (QuestionOf & { readonly from: "Pin" | "Simulator" | "Recorded" })
  | (QuestionOf & { readonly from: "Weakening"; readonly of: KnownOrigin; readonly edit: string })
  | (QuestionOf & { readonly from: "Synthesised"; readonly grants: ReadonlyArray<string>; readonly of: KnownOrigin | undefined });

/**
 * Who a row reaches: a subject the dock knows, or the grants of a synthesised one.
 *
 * `Known.edit` is the grant a weakening drops, so a weakened subject is never named as the subject it was made from;
 * `Synthesised.subjectId` is the known subject a synthesised question was built on, absent for the empty one.
 */
export type AffectedSubject = Data.TaggedEnum<{
  Known: { readonly subjectId: string; readonly from: KnownOrigin; readonly edit?: string };
  Synthesised: { readonly grants: ReadonlyArray<string>; readonly subjectId?: string };
}>;

export const AffectedSubject = Data.taggedEnum<AffectedSubject>();

/**
 * What the answer does not cover, a closed list the result always carries.
 *
 * `QuestionsOnly` and `ClockFixed` are on every `Diffed`; the others say why a part of the question
 * space was not asked or was answered by a stand-in.
 */
export type DiffLimit = Data.TaggedEnum<{
  QuestionsOnly: { readonly evaluated: number; readonly candidates: number };
  Omitted: { readonly omitted: number; readonly bound: number };
  StrengtheningWithheld: {};
  Unsynthesisable: { readonly skipped: ReadonlyArray<SkippedRemedy> };
  CustomAnsweredByDefault: {};
  ClockFixed: {};
  NoBase: {};
}>;

export const DiffLimit = Data.taggedEnum<DiffLimit>();

/**
 * A pair in which a side failed and the other did not, or both failed differently.
 *
 * Kept apart from both lists: a failed lookup is not a denial (INV-QD-006), so a draft that allows
 * where the loaded policy failed has widened nothing it can show, and is listed here.
 */
export interface DiffFailure {
  readonly question: DiffQuestion;
  readonly loaded: EvaluationOutcome;
  readonly draft: EvaluationOutcome;
}

/**
 * A node that differs between the two policies' trees.
 *
 * It has no verdict and no class of access, by design: a changed node says the policy text moved,
 * and only a pair of evaluations says what that does.
 */
export interface StructuralChange {
  readonly path: string;
  readonly change: "Added" | "Removed" | "Changed";
}

/** The class is module-private, so a row cannot be built from anything `simulate` did not return. */
class Row {
  protected readonly sealed = true;
  constructor(
    readonly kind: ChangeKind,
    readonly path: string,
    readonly witness: DiffQuestion,
    readonly loaded: EvaluationOutcome,
    readonly draft: EvaluationOutcome,
    readonly affected: ReadonlyArray<AffectedSubject>,
  ) {}
}

/**
 * One way a draft changes access: the class of the change (`kind`), the branch's path, one witness
 * question with both outcomes, and every subject the branch reaches among the questions asked.
 */
export type DiffRow = Row;

/** What a diff answers: the two policies are equal, or the questions and what they showed. */
export type PolicyDiff = Data.TaggedEnum<{
  Identical: {};
  Diffed: {
    readonly widenings: ReadonlyArray<DiffRow>;
    readonly narrowings: ReadonlyArray<DiffRow>;
    readonly failures: ReadonlyArray<DiffFailure>;
    /** Failures where the draft allows and the loaded policy failed: counted, never read as denials. */
    readonly allowedWhereLoadedFailed: number;
    readonly structural: ReadonlyArray<StructuralChange>;
    readonly limits: ReadonlyArray<DiffLimit>;
    /** Questions evaluated, each under both policies. */
    readonly evaluated: number;
  };
}>;

export const PolicyDiff = Data.taggedEnum<PolicyDiff>();

/** Most candidate questions a diff runs; the rest are counted in `Omitted`. */
export const DIFF_QUESTION_BOUND = 500;

/** Questions per chunk; the session passes it, and the replay's own comes from its measurement. */
export const DIFF_CHUNK = 50;

export interface PolicyDiffOptions {
  /** Questions per chunk; default {@link DIFF_CHUNK}. */
  readonly chunk?: number;
  /** What to yield after each chunk; the model's injected frame, else `Effect.yieldNow`. */
  readonly frame?: Effect.Effect<void> | undefined;
  readonly progress?: ChunkProgress | undefined;
  /**
   * Told each question's pair the moment both of its evaluations have finished, so a caller that interrupts the run
   * holds exactly the pairs that finished and can read them with {@link diffOfPairs}.
   */
  readonly onPair?: ((pair: DiffPair) => void) | undefined;
  /**
   * Limits the question set carries (`diffQuestions`: `StrengtheningWithheld`, `Unsynthesisable`),
   * listed after `Omitted`. `NoBase` and the rest are read here from the questions that ran.
   */
  readonly limits?: ReadonlyArray<DiffLimit> | undefined;
}

/** What a diff would do, said before it runs. */
export interface PolicyDiffPlan {
  /** Questions that will run: at most {@link DIFF_QUESTION_BOUND}. */
  readonly candidates: number;
  /** Two per candidate: the loaded policy's and the draft's. */
  readonly evaluations: number;
  /** Questions beyond the bound, which are not run. */
  readonly omitted: number;
  /** Always `false`: every run is under fixtures, so no host port is reached. */
  readonly causesIO: false;
}

export const policyDiffPlan = (questions: ReadonlyArray<DiffQuestion>): PolicyDiffPlan => {
  const candidates = Math.min(questions.length, DIFF_QUESTION_BOUND);
  return {
    candidates,
    evaluations: 2 * candidates,
    omitted: questions.length - candidates,
    causesIO: false,
  };
};

/** One question and the two outcomes `simulate` returned for it, loaded then draft. */
export interface DiffPair {
  readonly question: DiffQuestion;
  readonly loaded: EvaluationOutcome;
  readonly draft: EvaluationOutcome;
}

type Pair = DiffPair;

/**
 * The branch an allow came in through: from the root, into an `Any`'s or a table's first allowing
 * way, through a name or a duty, until a node with no such choice.
 *
 * A loop, not a recursion, so a deep policy cannot overflow the stack.
 */
const wayInOf = (root: InspectNode): string => {
  let node = root;
  for (;;) {
    const next =
      node.kind === "Any"
        ? node.children.find((child) => child.status === "Allowed")
        : node.kind === "Table"
          ? node.children.find((child) => child.status === "Allowed" && child.effect === "Permit")
          : node.kind === "Named" || node.kind === "Owing"
            ? node.children[0]
            : undefined;
    if (next === undefined) return node.path;
    node = next;
  }
};

interface Found {
  readonly direction: "Widening" | "Narrowing";
  readonly kind: ChangeKind;
  readonly path: string;
}

/**
 * How one pair differs, or no way at all.
 *
 * A failure on either side is never a verdict: it is a `Failure` unless both failed with the same
 * error tag, which is no change. A pair of decisions yields one `Found` per direction of each
 * class that differs, so two incomparable field sets are found twice, once each way.
 */
const classify = (
  loaded: Policy,
  draft: Policy,
  pair: Pair,
): { readonly _tag: "Failure" } | { readonly _tag: "Found"; readonly found: ReadonlyArray<Found> } => {
  if (pair.loaded._tag === "Failed" || pair.draft._tag === "Failed") {
    const same =
      pair.loaded._tag === "Failed" &&
      pair.draft._tag === "Failed" &&
      pair.loaded.error._tag === pair.draft.error._tag;
    return same ? { _tag: "Found", found: [] } : { _tag: "Failure" };
  }
  const changes = changesOf(pair.loaded, pair.draft);
  const found: Array<Found> = [];
  // Each branch is read once, and only when some class runs that way.
  let wideningPath: string | undefined;
  let narrowingPath: string | undefined;
  for (const change of changes) {
    if (change.widens) {
      wideningPath ??= wayInOf(inspect(draft, pair.draft.decision.trace));
      found.push({ direction: "Widening", kind: change.kind, path: wideningPath });
    }
    if (change.narrows) {
      narrowingPath ??= wayInOf(inspect(loaded, pair.loaded.decision.trace));
      found.push({ direction: "Narrowing", kind: change.kind, path: narrowingPath });
    }
  }
  return { _tag: "Found", found };
};

/** Who a question is, as a row lists it. The one reading the witness, the failure rows and the affected line all share. */
export const affectedOf = (question: DiffQuestion): AffectedSubject =>
  question.from === "Synthesised"
    ? AffectedSubject.Synthesised({
        grants: question.grants,
        ...(question.of === undefined ? {} : { subjectId: question.subjectId }),
      })
    : question.from === "Weakening"
      ? AffectedSubject.Known({ subjectId: question.subjectId, from: question.of, edit: question.edit })
      : AffectedSubject.Known({ subjectId: question.subjectId, from: question.from });

/** The order a question's origin is listed in: the ones the viewer holds first, a synthesised one last. */
const ORIGIN_RANK: Record<DiffQuestion["from"], number> = {
  Simulator: 0,
  Pin: 1,
  Recorded: 2,
  Weakening: 3,
  Synthesised: 4,
};

const originOrder: Order.Order<DiffQuestion> = Order.mapInput(
  Order.Number,
  (question: DiffQuestion) => ORIGIN_RANK[question.from],
);

/**
 * Branch paths in tree order: `$.2` before `$.10`, and a node before its children.
 *
 * Compared segment by segment as numbers; plain text would put `$.10` before `$.2`.
 */
const pathOrder: Order.Order<string> = (a, b) => {
  const segmentsA = a.split(".").slice(1);
  const segmentsB = b.split(".").slice(1);
  for (let index = 0; index < Math.min(segmentsA.length, segmentsB.length); index += 1) {
    const order = Order.Number(Number(segmentsA[index]), Number(segmentsB[index]));
    if (order !== 0) return order;
  }
  return Order.Number(segmentsA.length, segmentsB.length);
};

const KIND_RANK: Record<ChangeKind, number> = { verdict: 0, visibleFields: 1, obligations: 2 };

interface Group {
  readonly kind: ChangeKind;
  readonly path: string;
  readonly pairs: Array<Pair>;
}

/**
 * One row per class and branch; rows in path order, then class, then the witness's origin.
 *
 * Within a row the pairs run in origin order (the sort is stable, so input order breaks a tie) and
 * the first is the witness.
 */
const rowsOf = (
  found: ReadonlyArray<{ readonly kind: ChangeKind; readonly path: string; readonly pair: Pair }>,
): ReadonlyArray<DiffRow> => {
  const groups = new Map<string, Group>();
  for (const { kind, path, pair } of found) {
    const key = JSON.stringify([kind, path]);
    const group = groups.get(key);
    if (group === undefined) groups.set(key, { kind, path, pairs: [pair] });
    else group.pairs.push(pair);
  }
  const rows = [...groups.values()].map(({ kind, path, pairs }) => {
    const ordered = Arr.sort(
      pairs,
      Order.mapInput(originOrder, (pair: Pair) => pair.question),
    );
    // `pairs` is never empty, so the head exists; the guard is for the type checker only.
    const [witness] = ordered;
    return witness === undefined
      ? undefined
      : new Row(
          kind,
          path,
          witness.question,
          witness.loaded,
          witness.draft,
          Arr.dedupe(ordered.map((pair) => affectedOf(pair.question))),
        );
  });
  return Arr.sort(
    rows.filter((row) => row !== undefined),
    Order.combine(
      Order.mapInput(pathOrder, (row: Row) => row.path),
      Order.combine(
        Order.mapInput(Order.Number, (row: Row) => KIND_RANK[row.kind]),
        Order.mapInput(originOrder, (row: Row) => row.witness),
      ),
    ),
  );
};

/** One node of an explanation as the alignment reads it: where it sits below the root, and what it says. */
interface Node {
  readonly rel: string;
  readonly own: string;
  readonly custom: boolean;
}

const under = (index: number, nodes: ReadonlyArray<Node>): ReadonlyArray<Node> =>
  nodes.map((node) => ({ ...node, rel: `.${index}${node.rel}` }));

const self = (own: string, custom = false): ReadonlyArray<Node> => [{ rel: "", own, custom }];

/**
 * What each explanation node says of itself and not of its children, with its address relative to
 * the node: a parent adds `.i` for its `i`th child, so the root's nodes read `$` plus that address,
 * the same keys `explain`'s trace alignment uses. Adding a part to an `anyOf` therefore changes no
 * node but the new one.
 *
 * A table row's effect is read as part of its condition, so a changed effect is a changed node.
 */
const nodeCases: ExplanationCases<ReadonlyArray<Node>> = {
  Requirement: (node) =>
    self(
      `${node.kind} ${node.detail}${node.fields === undefined ? "" : ` fields ${JSON.stringify(node.fields)}`}`,
      node.kind === "custom",
    ),
  All: (node, parts) => [...self(`all ${node.fieldStrategy}`), ...parts.flatMap((part, i) => under(i, part))],
  Any: (node, parts) => [...self(`any ${node.fieldStrategy}`), ...parts.flatMap((part, i) => under(i, part))],
  Negated: (_node, part) => [...self("not"), ...under(0, part)],
  Named: (node, part) => [...self(`named ${node.label}`), ...under(0, part)],
  Owing: (node, part) => {
    const text = canonical(node.obligation);
    // shortcut: an obligation with no canonical text reads as its id alone, so two such duties of
    // one id compare equal; upgrade when an obligation can carry non-JSON attributes here.
    return [
      ...self(`owing ${Result.isSuccess(text) ? text.success : node.obligation.id}`),
      ...under(0, part),
    ];
  },
  Table: (node, rows) => [
    ...self(`table ${node.combining}`),
    ...rows.flatMap(({ row, result }, i) =>
      under(
        i,
        result.map((child) => (child.rel === "" ? { ...child, own: `${row.effect} ${child.own}` } : child)),
      ),
    ),
  ],
};

const nodesOf = (policy: Policy): ReadonlyMap<string, Node> =>
  new Map(foldExplanationCases(explain(policy), nodeCases).map((node) => [`$${node.rel}`, node]));

const parentOf = (path: string): string => path.slice(0, path.lastIndexOf("."));

/**
 * The nodes that differ between two policies' explanations, aligned by path, and whether either
 * holds a custom predicate.
 *
 * A node present on both sides with different words is `Changed`. A node on one side only is
 * `Added` or `Removed` when its parent is on both (the root of the part that came or went), and a
 * part's own descendants are not listed again. A part removed from the middle of an `anyOf` shifts
 * the ones after it, which reads as changes at their paths: the alignment is by path, not by
 * meaning, and says only what the text of the two trees does at each address. No verdict is
 * claimed anywhere here (INV-QD-494).
 */
const structuralOf = (
  loaded: Policy,
  draft: Policy,
): { readonly structural: ReadonlyArray<StructuralChange>; readonly custom: boolean } => {
  const before = nodesOf(loaded);
  const after = nodesOf(draft);
  const paths = Arr.sort([...new Set([...before.keys(), ...after.keys()])], pathOrder);
  const structural: Array<StructuralChange> = [];
  for (const path of paths) {
    const was = before.get(path);
    const is = after.get(path);
    if (was !== undefined && is !== undefined) {
      if (was.own !== is.own) structural.push({ path, change: "Changed" });
    } else if (is !== undefined) {
      if (before.has(parentOf(path))) structural.push({ path, change: "Added" });
    } else if (after.has(parentOf(path))) {
      structural.push({ path, change: "Removed" });
    }
  }
  const custom = [...before.values(), ...after.values()].some((node) => node.custom);
  return { structural, custom };
};

/**
 * Reads the pairs of a run, finished or not, into a result: the rows by class and branch, the failures and the limits.
 *
 * Pure, and the one place a pair becomes a row, so a run that finished and one that was stopped read their pairs the
 * same way. `plan` is what the run was meant to cover, so a stopped run's `QuestionsOnly` states `evaluated` of the
 * candidates it had, and `Omitted` the questions beyond the bound; `limits` are the question set's own.
 */
export const diffOfPairs = (
  loaded: Policy,
  draft: Policy,
  pairs: ReadonlyArray<DiffPair>,
  context: { readonly plan: PolicyDiffPlan; readonly limits: ReadonlyArray<DiffLimit> | undefined },
) => {
  const { plan } = context;
  const widenings: Array<{ readonly kind: ChangeKind; readonly path: string; readonly pair: Pair }> = [];
  const narrowings: Array<{ readonly kind: ChangeKind; readonly path: string; readonly pair: Pair }> = [];
  const failures: Array<DiffFailure> = [];
  let allowedWhereLoadedFailed = 0;
  for (const pair of pairs) {
    const classified = classify(loaded, draft, pair);
    if (classified._tag === "Failure") {
      failures.push(pair);
      if (pair.loaded._tag === "Failed" && pair.draft._tag === "Decided" && isAllowed(pair.draft.decision)) {
        allowedWhereLoadedFailed += 1;
      }
      continue;
    }
    for (const { direction, kind, path } of classified.found) {
      (direction === "Widening" ? widenings : narrowings).push({ kind, path, pair });
    }
  }

  const { structural, custom } = structuralOf(loaded, draft);
  return PolicyDiff.Diffed({
    widenings: rowsOf(widenings),
    narrowings: rowsOf(narrowings),
    failures,
    allowedWhereLoadedFailed,
    structural,
    limits: [
      DiffLimit.QuestionsOnly({ evaluated: pairs.length, candidates: plan.candidates }),
      ...(plan.omitted > 0
        ? [DiffLimit.Omitted({ omitted: plan.omitted, bound: DIFF_QUESTION_BOUND })]
        : []),
      ...(context.limits ?? []),
      ...(pairs.every(({ question }) => question.from === "Synthesised")
        ? [DiffLimit.NoBase()]
        : []),
      ...(custom ? [DiffLimit.CustomAnsweredByDefault()] : []),
      DiffLimit.ClockFixed(),
    ],
    evaluated: pairs.length,
  });
};

/**
 * Runs `loaded` and `draft` on every question and reports the widenings, narrowings and failures.
 *
 * `Identical` when the two policies are `Equal`, with no evaluation. Otherwise the first
 * {@link DIFF_QUESTION_BOUND} questions run in order, chunked, each as two sealed `simulate` calls
 * under fixtures and the deterministic clock; neither is configurable, so a caller cannot point
 * the diff at a live source (INV-QD-491).
 */
export const policyDiff = Effect.fn("qadi.devtools.policyDiff")(function* (
  loaded: Policy,
  draft: Policy,
  questions: ReadonlyArray<DiffQuestion>,
  options?: PolicyDiffOptions,
) {
  if (Equal.equals(loaded, draft)) return PolicyDiff.Identical();

  const plan = policyDiffPlan(questions);
  const candidates = questions.slice(0, plan.candidates);
  const run = { source: fixtures, clock: "deterministic" } as const;
  const pairs = yield* runChunked(
    candidates,
    { chunk: options?.chunk ?? DIFF_CHUNK, frame: options?.frame, progress: options?.progress },
    (question) =>
      Effect.gen(function* () {
        const before = yield* simulate(loaded, question.input, run);
        const after = yield* simulate(draft, question.input, run);
        const pair = { question, loaded: before, draft: after } satisfies DiffPair;
        options?.onPair?.(pair);
        return pair;
      }),
  );
  return diffOfPairs(loaded, draft, pairs, { plan, limits: options?.limits });
});
