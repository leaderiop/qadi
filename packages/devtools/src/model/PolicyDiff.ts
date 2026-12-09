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
 * **What it cannot say is part of the answer.** The diff covers the questions it was given and
 * nothing else, so every result carries `limits`, a closed list, and an empty list of widenings
 * reads as "none found among these questions", never as "no new access" (INV-QD-495).
 *
 * **The run is bounded and kept off the paint path.** `DIFF_QUESTION_BOUND` candidates run, in the
 * order given, and the rest are counted in `Omitted`; the run is chunked with a frame between
 * chunks (`runChunked`) and an interruption stops it between steps.
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Effect from "effect/Effect";
import * as Equal from "effect/Equal";
import { isAllowed } from "@qadi/core";
import type { EvaluationOutcome, Policy } from "@qadi/core";
import { runChunked } from "./ChunkedRun.ts";
import type { ChunkProgress } from "./ChunkedRun.ts";
import { inspect } from "./Inspect.ts";
import type { InspectNode } from "./Inspect.ts";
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
 * A weakening says which known question it weakens (`of`), because the subject it names is that
 * question's, and a synthesised question names the grants that were added to make it
 * (`grants`, the edit labels), because its subject exists nowhere.
 */
export type DiffQuestion =
  | (QuestionOf & { readonly from: KnownOrigin })
  | (QuestionOf & { readonly from: "Weakening"; readonly of: KnownOrigin })
  | (QuestionOf & { readonly from: "Synthesised"; readonly grants: ReadonlyArray<string> });

/** Who a row reaches: a subject the dock knows, or the grants of a synthesised one. */
export type AffectedSubject = Data.TaggedEnum<{
  Known: { readonly subjectId: string; readonly from: KnownOrigin };
  Synthesised: { readonly grants: ReadonlyArray<string> };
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
    readonly path: string,
    readonly witness: DiffQuestion,
    readonly loaded: EvaluationOutcome,
    readonly draft: EvaluationOutcome,
    readonly affected: ReadonlyArray<AffectedSubject>,
  ) {}
}

/**
 * One way a draft changes access: the branch's path, one witness question with both outcomes, and
 * every subject the branch reaches among the questions asked.
 */
export type DiffRow = Row;

/** What a diff answers: the two policies are equal, or the questions and what they showed. */
export type PolicyDiff = Data.TaggedEnum<{
  Identical: {};
  Diffed: {
    readonly widenings: ReadonlyArray<DiffRow>;
    readonly narrowings: ReadonlyArray<DiffRow>;
    readonly failures: ReadonlyArray<DiffFailure>;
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
const DIFF_CHUNK = 50;

export interface PolicyDiffOptions {
  /** Questions per chunk; default {@link DIFF_CHUNK}. */
  readonly chunk?: number;
  /** What to yield after each chunk; the model's injected frame, else `Effect.yieldNow`. */
  readonly frame?: Effect.Effect<void> | undefined;
  readonly progress?: ChunkProgress | undefined;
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

interface Pair {
  readonly question: DiffQuestion;
  readonly loaded: EvaluationOutcome;
  readonly draft: EvaluationOutcome;
}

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

type Classified =
  | { readonly _tag: "Widening"; readonly path: string }
  | { readonly _tag: "Narrowing"; readonly path: string }
  | { readonly _tag: "Failure" };

/**
 * How one pair differs by verdict, or `undefined` when it does not.
 *
 * A failure on either side is never a verdict: it is a `Failure` unless both failed with the same
 * error tag, which is no change.
 */
const classify = (loaded: Policy, draft: Policy, pair: Pair): Classified | undefined => {
  if (pair.loaded._tag === "Failed" || pair.draft._tag === "Failed") {
    const same =
      pair.loaded._tag === "Failed" &&
      pair.draft._tag === "Failed" &&
      pair.loaded.error._tag === pair.draft.error._tag;
    return same ? undefined : { _tag: "Failure" };
  }
  const before = isAllowed(pair.loaded.decision);
  const after = isAllowed(pair.draft.decision);
  if (before === after) return undefined;
  return after
    ? { _tag: "Widening", path: wayInOf(inspect(draft, pair.draft.decision.trace)) }
    : { _tag: "Narrowing", path: wayInOf(inspect(loaded, pair.loaded.decision.trace)) };
};

const affectedOf = (question: DiffQuestion): AffectedSubject =>
  question.from === "Synthesised"
    ? AffectedSubject.Synthesised({ grants: question.grants })
    : AffectedSubject.Known({
        subjectId: question.subjectId,
        from: question.from === "Weakening" ? question.of : question.from,
      });

interface Group {
  readonly witness: Pair;
  readonly affected: Array<AffectedSubject>;
}

/** One row per branch, in the order the branches were first met; the first pair is the witness. */
const rowsOf = (found: ReadonlyArray<readonly [string, Pair]>): ReadonlyArray<DiffRow> => {
  const groups = new Map<string, Group>();
  for (const [path, pair] of found) {
    const group = groups.get(path);
    if (group === undefined) groups.set(path, { witness: pair, affected: [affectedOf(pair.question)] });
    else group.affected.push(affectedOf(pair.question));
  }
  return [...groups].map(
    ([path, { witness, affected }]) =>
      new Row(path, witness.question, witness.loaded, witness.draft, Arr.dedupe(affected)),
  );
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
        return { question, loaded: before, draft: after } satisfies Pair;
      }),
  );

  const widenings: Array<readonly [string, Pair]> = [];
  const narrowings: Array<readonly [string, Pair]> = [];
  const failures: Array<DiffFailure> = [];
  for (const pair of pairs) {
    const found = classify(loaded, draft, pair);
    if (found === undefined) continue;
    if (found._tag === "Widening") widenings.push([found.path, pair]);
    else if (found._tag === "Narrowing") narrowings.push([found.path, pair]);
    else failures.push(pair);
  }

  return PolicyDiff.Diffed({
    widenings: rowsOf(widenings),
    narrowings: rowsOf(narrowings),
    failures,
    structural: [],
    limits: [
      DiffLimit.QuestionsOnly({ evaluated: pairs.length, candidates: plan.candidates }),
      ...(plan.omitted > 0
        ? [DiffLimit.Omitted({ omitted: plan.omitted, bound: DIFF_QUESTION_BOUND })]
        : []),
      ...(candidates.every((question) => question.from === "Synthesised")
        ? [DiffLimit.NoBase()]
        : []),
      DiffLimit.ClockFixed(),
    ],
    evaluated: pairs.length,
  });
});
