/**
 * Why a decision denied: the alternatives that could have allowed, closest first.
 *
 * A reading of `inspect`'s tree and nothing else: every status is the recorded trace's, aligned by
 * core's `foldAligned`, and this module runs no evaluation (INV-QD-486). It names no policy tag, and
 * its one walk of a policy is `subPolicyAt`, which only addresses a part for `simulate` to run, so a
 * second evaluator cannot grow here (ADR-QD-246, `POLICY_WALK_BUDGET`).
 */
import * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Order from "effect/Order";
import { childrenOf, isAllowed } from "@qadi/core";
import type { Policy, Trace } from "@qadi/core";
import { inspect, isNeverResolved, isTruncated } from "./Inspect.ts";
import type { InspectKind, InspectNode } from "./Inspect.ts";
import type { TimelineEntry } from "./Timeline.ts";

/**
 * Something that stopped a part from allowing, which no alternative removes.
 *
 * A negated requirement whose inner part held, a deny row whose condition matched and a deny row
 * whose condition could not be established are not branches: satisfying them would be the wrong
 * fix, as `remedyEdits` already treats the first two.
 */
export type WhyNotBlocker = Data.TaggedEnum<{
  DenyRowMatched: { readonly path: string; readonly label: string };
  NegatedHeld: { readonly path: string; readonly label: string };
  DenyRowUndetermined: { readonly path: string; readonly label: string };
}>;

export const WhyNotBlocker = Data.taggedEnum<WhyNotBlocker>();

/** One alternative that could have allowed, with what the trace says about each of its leaves. */
export interface WhyNotBranch {
  /** 1-based, over the list as returned: measured branches first. */
  readonly rank: number;
  readonly path: string;
  readonly label: string;
  /** True when no leaf was never asked and none could not be established. */
  readonly measured: boolean;
  readonly denied: ReadonlyArray<InspectNode>;
  readonly neverAsked: ReadonlyArray<InspectNode>;
  readonly undetermined: ReadonlyArray<InspectNode>;
  /** False from `whyNot`: only an evaluate-all run sets it. */
  readonly evaluatedOnRequest: boolean;
}

export type WhyNot = Data.TaggedEnum<{
  NotADenial: { readonly reason: "Allowed" | "Failed" | "Withheld" | "Orphan" };
  Undisclosed: {};
  Denied: {
    readonly branches: ReadonlyArray<WhyNotBranch>;
    readonly blockers: ReadonlyArray<WhyNotBlocker>;
    readonly omitted: number;
    readonly bound: number;
  };
}>;

export const WhyNot = Data.taggedEnum<WhyNot>();

/**
 * How many branches `whyNot` lists.
 *
 * A reviewer reads a screen of branches, and fifty covers every policy in the agreement corpus with
 * room; the list says what it left out (ADR-QD-246).
 */
export const WHY_NOT_BRANCH_BOUND = 50;

/**
 * What reading one node of the tree yields: the values it gives and the nodes to read next.
 *
 * Every reading below is a table over `InspectKind`, indexed by a kind `inspect` wrote itself, so a
 * kind added there is a compile error here and no row can be reached with a value outside the union.
 */
interface Step<A> {
  readonly emit: ReadonlyArray<A>;
  readonly descend: ReadonlyArray<InspectNode>;
}

type Reading<A> = { readonly [K in InspectKind]: (node: InspectNode) => Step<A> };

const nothing: Step<never> = { emit: [], descend: [] };
const here = <A>(value: A): Step<A> => ({ emit: [value], descend: [] });
const into = (descend: ReadonlyArray<InspectNode>): Step<never> => ({ emit: [], descend });

const notAllowed = (nodes: ReadonlyArray<InspectNode>): ReadonlyArray<InspectNode> =>
  nodes.filter((node) => node.status !== "Allowed");

/**
 * Applies a reading from the root down, parents before children, in the order the tree holds them.
 *
 * An explicit stack and not recursion, as `flattenTree` does: a tree built from a caller-held policy
 * of any depth must not overflow here (ARCH-02).
 */
const walkWith = <A>(reading: Reading<A>, root: InspectNode): ReadonlyArray<A> => {
  const found: Array<A> = [];
  const stack: Array<InspectNode> = [root];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    const step = reading[next.kind](next);
    for (const value of step.emit) found.push(value);
    for (const child of step.descend.toReversed()) stack.push(child);
  }
  return found;
};

/**
 * The alternatives that could have allowed: a requirement or an `All`, reached from the root through
 * `Named`, `Owing`, the not-allowed parts of an `Any` and the not-allowed `Permit` rows of a `Table`.
 *
 * A `Negated` has none: what it holds is a blocker, not something to satisfy.
 */
const alternatives: Reading<InspectNode> = {
  Requirement: here,
  All: here,
  Any: (node) => into(notAllowed(node.children)),
  Named: (node) => into(node.children),
  Owing: (node) => into(node.children),
  Table: (node) => into(notAllowed(node.children).filter((row) => row.effect === "Permit")),
  Negated: () => nothing,
};

/**
 * The leaves of one alternative: an `All`'s not-allowed parts through nested `All`, `Named` and
 * `Owing`, and any other node itself.
 *
 * An `All` with no not-allowed part is its own leaf, so a branch is never listed without one.
 */
const leaves: Reading<InspectNode> = {
  Requirement: here,
  Any: here,
  Table: here,
  Negated: here,
  All: (node) => {
    const parts = notAllowed(node.children);
    return parts.length === 0 ? here(node) : into(parts);
  },
  Named: (node) => into(node.children),
  Owing: (node) => into(node.children),
};

/**
 * What no alternative removes: a denied `Negated`, a `Deny` row whose condition held, and a `Deny` row
 * whose condition could not be established (its `Trace.undetermined` mark, ADR-QD-214), where the
 * table refused rather than guess.
 *
 * Read only through denied nodes, and never into a blocker or a `Deny` row, whose condition
 * allowing or denying says nothing about a part that could have allowed.
 */
const blockers: Reading<WhyNotBlocker> = {
  Requirement: () => nothing,
  Negated: (node) =>
    node.status === "Denied"
      ? here(
          WhyNotBlocker.NegatedHeld({
            path: node.path,
            label: node.children[0]?.label ?? node.label,
          }),
        )
      : nothing,
  All: (node) => (node.status === "Denied" ? into(node.children) : nothing),
  Any: (node) => (node.status === "Denied" ? into(node.children) : nothing),
  Named: (node) => (node.status === "Denied" ? into(node.children) : nothing),
  Owing: (node) => (node.status === "Denied" ? into(node.children) : nothing),
  Table: (node) =>
    node.status === "Denied"
      ? {
          emit: node.children
            .filter((row) => row.effect === "Deny")
            .flatMap((row): ReadonlyArray<WhyNotBlocker> =>
              row.status === "Allowed"
                ? [WhyNotBlocker.DenyRowMatched({ path: row.path, label: row.label })]
                : row.status === "Denied" && row.undetermined
                  ? [WhyNotBlocker.DenyRowUndetermined({ path: row.path, label: row.label })]
                  : [],
            ),
          descend: node.children.filter((row) => row.effect !== "Deny"),
        }
      : nothing,
};

type Unranked = Omit<WhyNotBranch, "rank">;

/** A branch is measured when no leaf is unknown: none never asked and none unestablished. */
const isMeasured = (
  neverAsked: ReadonlyArray<InspectNode>,
  undetermined: ReadonlyArray<InspectNode>,
): boolean => neverAsked.length === 0 && undetermined.length === 0;

/**
 * A leaf is never asked when the trace did not reach it, could not be established when its denial
 * carries the undetermined mark, and denied otherwise: a guess is never counted as a denial.
 */
const branchOf = (alternative: InspectNode): Unranked => {
  const parts = walkWith(leaves, alternative);
  const neverAsked = parts.filter(isNeverResolved);
  const undetermined = parts.filter((leaf) => !isNeverResolved(leaf) && leaf.undetermined);
  const denied = parts.filter((leaf) => !isNeverResolved(leaf) && !leaf.undetermined);
  return {
    path: alternative.path,
    label: alternative.label,
    measured: isMeasured(neverAsked, undetermined),
    denied,
    neverAsked,
    undetermined,
    evaluatedOnRequest: false,
  };
};

/**
 * Measured branches first, by denied count; the rest by denied count, then by how many leaves the
 * trace left unknown; ties by path. A branch with an unknown leaf is never ranked among the measured.
 */
const closestFirst: Order.Order<Unranked> = Order.combineAll([
  Order.mapInput(Order.Number, (branch: Unranked) => (branch.measured ? 0 : 1)),
  Order.mapInput(Order.Number, (branch: Unranked) => branch.denied.length),
  Order.mapInput(
    Order.Number,
    (branch: Unranked) => branch.neverAsked.length + branch.undetermined.length,
  ),
  Order.mapInput(Order.String, (branch: Unranked) => branch.path),
]);

const ranked = (branches: ReadonlyArray<Unranked>): ReadonlyArray<WhyNotBranch> =>
  Arr.sort(branches, closestFirst).map((branch, index) => ({ ...branch, rank: index + 1 }));

const denial = (root: InspectNode): WhyNot => {
  if (isTruncated(root)) return WhyNot.Undisclosed();
  const ordered = ranked(walkWith(alternatives, root).map(branchOf));
  const listed = ordered.slice(0, WHY_NOT_BRANCH_BOUND);
  return WhyNot.Denied({
    branches: listed,
    blockers: walkWith(blockers, root),
    omitted: ordered.length - listed.length,
    bound: WHY_NOT_BRANCH_BOUND,
  });
};

/**
 * The reading of one denial: what could have allowed, from a policy and the trace of the evaluation that denied it.
 *
 * The one ranking: the timeline's `whyNot(entry)` delegates here and who-can reads a denied row's closest branch from
 * it, so the two cannot rank differently (BEH-QD-1026). Runs nothing. The caller says the trace is a denial's: this reads
 * whatever trace it is given as one.
 */
export const whyNotOf = (policy: Policy, trace: Trace | undefined): WhyNot => denial(inspect(policy, trace));

/**
 * The reading of one timeline entry: what could have allowed, or why there is nothing to read.
 *
 * Runs nothing: a denial is read from `inspect`, and every other entry is a `NotADenial` the
 * inspector has its own panels for (INV-QD-006).
 */
export const whyNot: (entry: TimelineEntry) => WhyNot = Match.type<TimelineEntry>().pipe(
  Match.tagsExhaustive({
    TimelineOrphan: () => WhyNot.NotADenial({ reason: "Orphan" }),
    TimelineDecision: ({ decision: record }) =>
      Match.value(record.outcome).pipe(
        Match.tagsExhaustive({
          Failed: () => WhyNot.NotADenial({ reason: "Failed" }),
          Withheld: () => WhyNot.NotADenial({ reason: "Withheld" }),
          Decided: ({ decision }) =>
            isAllowed(decision)
              ? WhyNot.NotADenial({ reason: "Allowed" })
              : whyNotOf(record.policy, decision.trace),
        }),
      ),
  }),
);

type Denied = Extract<WhyNot, { readonly _tag: "Denied" }>;

/**
 * What a sub-run of one never-asked leaf said.
 *
 * `Undetermined` is a denial the evaluator could not establish (its `Trace.undetermined` mark,
 * ADR-QD-214): a guess is no more a denial after a run on request than before it. `Unsupplied` is an
 * answer, either way, that read a field nothing supplied (`WhyNotSupply.ts`), so it measures nothing.
 */
export type LeafAnswer = "Allowed" | "Denied" | "Undetermined" | "Unsupplied";

/** The distinct never-asked leaves of the listed branches, in list order. */
export const neverAskedLeaves = (denied: Denied): ReadonlyArray<InspectNode> =>
  Arr.dedupeWith(
    denied.branches.flatMap((branch) => branch.neverAsked),
    (a, b) => a.path === b.path,
  );

/**
 * The sub-policy at the path of `target` (a node or a branch), found by walking the explanation tree and the policy together.
 *
 * Trace child `i` is policy child `i` (INV-QD-103), so core's `childrenOf` is the one way down the
 * policy and no policy tag is named here. Only a child whose path leads to `target` is entered, and
 * the stack is explicit so a policy of any depth cannot overflow it. `undefined` when the tree and the
 * policy do not agree, which a tree built from this policy never produces.
 */
export const subPolicyAt = (
  policy: Policy,
  root: InspectNode,
  target: { readonly path: string },
): Policy | undefined => {
  const leadsToTarget = (node: InspectNode): boolean =>
    node.path === target.path || target.path.startsWith(`${node.path}.`);
  const stack: Array<readonly [Policy, InspectNode]> = [[policy, root]];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    const [here, node] = next;
    if (node.path === target.path) return here;
    const parts = childrenOf(here);
    node.children.forEach((child, index) => {
      const part = parts[index];
      if (part !== undefined && leadsToTarget(child)) stack.push([part, child]);
    });
  }
  return undefined;
};

/**
 * The reading after the leaves in `answers` were run on request.
 *
 * A leaf that allowed leaves its branch's lists; one that denied joins `denied`; one that could not be
 * established joins `undetermined`; an unsupplied one stays in `neverAsked`. Every branch that had a leaf run is tagged `evaluatedOnRequest`,
 * `measured` is recomputed, and the list is re-ranked by the order `whyNot` uses, so a branch measured
 * by a run sorts among the measured ones. Blockers, `omitted` and `bound` are the decision's own and
 * stay as they were. Nothing is run here.
 */
export const remeasure = (denied: Denied, answers: ReadonlyMap<string, LeafAnswer>): Denied => {
  const remeasured = denied.branches.map((branch): Unranked => {
    const asked = branch.neverAsked.filter((leaf) => answers.has(leaf.path));
    if (asked.length === 0) return branch;
    const answeredAs = (answer: LeafAnswer) =>
      asked.filter((leaf) => answers.get(leaf.path) === answer);
    const neverAsked = branch.neverAsked.filter(
      (leaf) => !answers.has(leaf.path) || answers.get(leaf.path) === "Unsupplied",
    );
    const undetermined = [...branch.undetermined, ...answeredAs("Undetermined")];
    return {
      ...branch,
      denied: [...branch.denied, ...answeredAs("Denied")],
      neverAsked,
      undetermined,
      measured: isMeasured(neverAsked, undetermined),
      evaluatedOnRequest: true,
    };
  });
  return WhyNot.Denied({
    branches: ranked(remeasured),
    blockers: denied.blockers,
    omitted: denied.omitted,
    bound: denied.bound,
  });
};
