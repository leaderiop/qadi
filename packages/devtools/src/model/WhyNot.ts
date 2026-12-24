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
import { flattenTree, inspect, isNeverResolved, isTruncated } from "./Inspect.ts";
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
  /**
   * What holds this branch, empty when it is open. A deny row that was asked and did not match counts as out of the
   * way, though meeting a requirement it shares with the branch would make it match: only a run can tell.
   */
  readonly blockedBy: ReadonlyArray<WhyNotBlocker>;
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
    /**
     * The blocked ones among the omitted, absent when none is: how many, and the paths of what holds them. What a
     * summary needs to count the whole list without ever saying a branch the bound cut could have allowed.
     */
    readonly omittedBlocked?: { readonly branches: number; readonly by: ReadonlyArray<string> };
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

/** A part by its words. A negation's own label is the bare word, so it is named with what it negates. */
export const partLabel = (node: InspectNode): string => {
  const [negated] = node.children;
  return node.kind === "Negated" && negated !== undefined ? `${node.label} ${partLabel(negated)}` : node.label;
};

/** What a `Deny` row puts in the way: its condition held, or could not be established. */
const blockerOfRow = (row: InspectNode): ReadonlyArray<WhyNotBlocker> =>
  row.status === "Allowed"
    ? [WhyNotBlocker.DenyRowMatched({ path: row.path, label: row.label })]
    : row.status === "Denied" && row.undetermined
      ? [WhyNotBlocker.DenyRowUndetermined({ path: row.path, label: row.label })]
      : [];

const permitRows = (table: InspectNode): ReadonlyArray<InspectNode> =>
  table.children.filter((row) => row.effect !== "Deny");

/** Whether `row` wins over `way`, a row of the same table, where both apply. */
const winsOver = (row: InspectNode, way: InspectNode): boolean => (row.precedence ?? 0) < (way.precedence ?? 0);

/** The `Deny` rows of `table` that win over its row `way`. */
const denyRowsOver = (table: InspectNode, way: InspectNode): ReadonlyArray<InspectNode> =>
  table.children.filter((row) => row.effect === "Deny" && winsOver(row, way));

/** The `Deny` rows that win over at least one way through `table`, or every one when it has no way. */
const denyRowsOverSome = (table: InspectNode): ReadonlyArray<InspectNode> => {
  const ways = permitRows(table);
  return table.children.filter(
    (row) => row.effect === "Deny" && (ways.length === 0 || ways.some((way) => winsOver(row, way))),
  );
};

/**
 * What no alternative removes: a denied `Negated`, a `Deny` row whose condition held, and a `Deny` row
 * whose condition could not be established (its `Trace.undetermined` mark, ADR-QD-214), where the
 * table refused rather than guess. A `Deny` row that wins over no `Permit` row of its table blocks
 * nothing and is not read.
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
            label: partLabel(node.children[0] ?? node),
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
          emit: denyRowsOverSome(node).flatMap(blockerOfRow),
          descend: permitRows(node),
        }
      : nothing,
};

type Unranked = Omit<WhyNotBranch, "rank">;

/**
 * What stands between a node and its allow: something that held (`Held`), something nobody
 * established (`Unknown`), or nothing but requirements to meet (`Open`).
 */
type Hold = "Held" | "Unknown" | "Open";

/** Every one of `parts` must allow, so the worst of them is the whole's. */
const everyPart = (parts: ReadonlyArray<Hold>): Hold =>
  parts.includes("Held") ? "Held" : parts.includes("Unknown") ? "Unknown" : "Open";

/** One of `ways` is enough, so the best of them is the whole's: held only when every way is. */
const oneWay = (ways: ReadonlyArray<Hold>): Hold =>
  ways.length === 0 || ways.includes("Open") ? "Open" : ways.includes("Unknown") ? "Unknown" : "Held";

/** A row that was asked and did not match is out of the way as things stand, which an edit may change. */
const holdOfRow = (row: InspectNode): Hold =>
  isNeverResolved(row) ? "Unknown" : blockerOfRow(row).length === 0 ? "Open" : "Held";

type HoldOf = (node: InspectNode, at: (child: InspectNode) => Hold) => Hold;

const everyChild: HoldOf = (node, at) => everyPart(notAllowed(node.children).map(at));

const holdOf: { readonly [K in InspectKind]: HoldOf } = {
  Requirement: () => "Open",
  Negated: (node) => (node.status === "Denied" && !node.undetermined ? "Held" : "Unknown"),
  All: everyChild,
  Named: everyChild,
  Owing: everyChild,
  // A way that allows, as an answered leaf inside a node nobody asked does, is open whatever holds the others.
  Any: (node, at) => oneWay(node.children.map((child) => (child.status === "Allowed" ? "Open" : at(child)))),
  Table: (node, at) => {
    const ways = permitRows(node);
    return ways.length === 0
      ? everyPart(denyRowsOverSome(node).map(holdOfRow))
      : oneWay(ways.map((way) => everyPart([...notAllowed([way]).map(at), ...denyRowsOver(node, way).map(holdOfRow)])));
  },
};

/** A tree as a branch is read from it: each node by its path, and what holds each. */
interface View {
  readonly at: (node: InspectNode) => InspectNode;
  readonly hold: (node: InspectNode) => Hold;
}

/** Folds the tree once, leaves first and without recursion, as `flattenTree` allows. */
const viewOf = (root: InspectNode): View => {
  const byPath = new Map<string, InspectNode>();
  const holds = new Map<InspectNode, Hold>();
  const hold = (node: InspectNode): Hold => holds.get(node) ?? "Open";
  for (const node of flattenTree(root).toReversed()) {
    byPath.set(node.path, node);
    holds.set(node, holdOf[node.kind](node, hold));
  }
  return { at: (node) => byPath.get(node.path) ?? node, hold };
};

/**
 * The negations and `Deny` rows inside `part` that stand in its way, read through the nodes `enter`
 * admits: an alternative of an open part says nothing about it, so it is never entered.
 */
const guards = (part: InspectNode, enter: (node: InspectNode) => boolean): ReadonlyArray<InspectNode> => {
  const inside = (node: InspectNode) => into(notAllowed(node.children).filter(enter));
  return enter(part)
    ? walkWith<InspectNode>(
        {
          Requirement: () => nothing,
          Negated: here,
          All: inside,
          Named: inside,
          Owing: inside,
          Any: inside,
          Table: (node) => ({
            emit: denyRowsOverSome(node).filter((row) => holdOfRow(row) !== "Open"),
            descend: notAllowed(permitRows(node)).filter(enter),
          }),
        },
        part,
      )
    : [];
};

const blockerOfGuard = (guard: InspectNode): ReadonlyArray<WhyNotBlocker> =>
  guard.effect === "Deny" ? blockerOfRow(guard) : walkWith(blockers, guard);

/** One way in: the alternative, and the `Deny` rows that win over the way taken to it. */
interface Route {
  readonly to: InspectNode;
  readonly over: ReadonlyArray<InspectNode>;
}

/** The {@link alternatives}, in the tree's order, each with the rows that win over the way to it. */
const routes = (root: InspectNode): ReadonlyArray<Route> => {
  const found: Array<Route> = [];
  const stack: Array<Route> = [{ to: root, over: [] }];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    const { to: node, over } = next;
    const step = alternatives[node.kind](node);
    for (const to of step.emit) found.push({ to, over });
    for (const child of step.descend.toReversed()) {
      const added = node.kind === "Table" ? denyRowsOver(node, child) : [];
      // The list is shared until a row joins it, so a deep chain without one stays linear.
      stack.push({ to: child, over: added.length === 0 ? over : [...over, ...added] });
    }
  }
  return found;
};

/** A branch is measured when no leaf is unknown: none never asked and none unestablished. */
const isMeasured = (
  neverAsked: ReadonlyArray<InspectNode>,
  undetermined: ReadonlyArray<InspectNode>,
): boolean => neverAsked.length === 0 && undetermined.length === 0;

/**
 * A leaf is never asked when the trace did not reach it, could not be established when its denial
 * carries the undetermined mark, and denied otherwise: a guess is never counted as a denial.
 *
 * A negation or `Deny` row nobody asked, over the branch or inside a part that is not open, joins
 * `neverAsked`: nobody knows whether it holds.
 */
const branchOf = ({ to, over }: Route, view: View): Unranked => {
  const rows = over.map(view.at);
  const parts = walkWith(leaves, to)
    .map(view.at)
    .filter((leaf) => leaf.status !== "Allowed");
  const asked = parts.filter((leaf) => !isNeverResolved(leaf));
  const standing = (enter: (node: InspectNode) => boolean) => [
    ...rows,
    ...asked.flatMap((leaf) => guards(leaf, enter)),
  ];
  const neverAsked = [
    ...parts.filter(isNeverResolved),
    ...standing((node) => view.hold(node) !== "Open").filter(isNeverResolved),
  ];
  const undetermined = asked.filter((leaf) => leaf.undetermined);
  return {
    path: to.path,
    label: to.label,
    measured: isMeasured(neverAsked, undetermined),
    denied: asked.filter((leaf) => !leaf.undetermined),
    neverAsked,
    undetermined,
    blockedBy: standing((node) => view.hold(node) === "Held").flatMap(blockerOfGuard),
    evaluatedOnRequest: false,
  };
};

/**
 * Measured branches first; within each, open before blocked, then by denied count, then by how many
 * leaves the trace left unknown; ties by path. A branch with an unknown leaf is never ranked among the
 * measured.
 */
const closestFirst: Order.Order<Unranked> = Order.combineAll([
  Order.mapInput(Order.Number, (branch: Unranked) => (branch.measured ? 0 : 1)),
  Order.mapInput(Order.Number, (branch: Unranked) => (branch.blockedBy.length === 0 ? 0 : 1)),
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
  const view = viewOf(root);
  const ordered = ranked(routes(root).map((route) => branchOf(route, view)));
  const listed = ordered.slice(0, WHY_NOT_BRANCH_BOUND);
  const blocked = ordered.slice(WHY_NOT_BRANCH_BOUND).filter((branch) => branch.blockedBy.length > 0);
  return WhyNot.Denied({
    branches: listed,
    blockers: walkWith(blockers, root),
    omitted: ordered.length - listed.length,
    ...(blocked.length === 0
      ? {}
      : {
          omittedBlocked: {
            branches: blocked.length,
            by: [...new Set(blocked.flatMap((branch) => branch.blockedBy.map(({ path }) => path)))],
          },
        }),
    bound: WHY_NOT_BRANCH_BOUND,
  });
};

/**
 * The branch a surface shows as the closest: the first open one, else the first.
 *
 * The one rule the summary, the guard popover and who-can read, so they cannot name different branches.
 */
export const closestBranch = (denied: {
  readonly branches: ReadonlyArray<WhyNotBranch>;
}): WhyNotBranch | undefined => denied.branches.find((branch) => branch.blockedBy.length === 0) ?? denied.branches[0];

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

/** The decision's tree with each answered leaf replaced by the tree of its own run, rebuilt leaves first. */
const answeredTree = (root: InspectNode, runs: ReadonlyMap<string, InspectNode | undefined>): InspectNode => {
  const built = new Map<InspectNode, InspectNode>();
  const rebuild = (tree: InspectNode, step: (node: InspectNode, children: ReadonlyArray<InspectNode>) => InspectNode) => {
    for (const node of flattenTree(tree).toReversed()) {
      built.set(node, step(node, node.children.map((child) => built.get(child) ?? child)));
    }
    return built.get(tree) ?? tree;
  };
  return rebuild(root, (node, children) => {
    const run = runs.get(node.path);
    return run === undefined
      ? { ...node, children }
      : {
          // The run numbered its tree from its own root, and knows nothing of the row the leaf is.
          ...rebuild(run, (inner, parts) => ({ ...inner, path: `${node.path}${inner.path.slice(1)}`, children: parts })),
          effect: node.effect,
          precedence: node.precedence,
        };
  });
};

/**
 * The reading after the never-asked leaves in `runs` were run on request, each with the tree of its own
 * run, or `undefined` for one that read a field nothing supplied, which measures nothing.
 *
 * Every branch that had a leaf run is read again over the decision's tree `root` with those answers in
 * it, by the rule `whyNot` uses, and tagged `evaluatedOnRequest`; the list is re-ranked by the same
 * order, so a branch measured by a run sorts among the measured ones. Which branches are listed,
 * `blockers` and what the bound left out are the decision's own and stay as they were. Nothing is run here.
 */
export const remeasure = (
  root: InspectNode,
  denied: Denied,
  runs: ReadonlyMap<string, InspectNode | undefined>,
): Denied => {
  const view = viewOf(answeredTree(root, runs));
  const byPath = new Map(routes(root).map((route) => [route.to.path, route]));
  const remeasured = denied.branches.map((branch): Unranked => {
    const route = byPath.get(branch.path);
    return route === undefined || !branch.neverAsked.some((leaf) => runs.has(leaf.path))
      ? branch
      : { ...branchOf(route, view), evaluatedOnRequest: true };
  });
  return WhyNot.Denied({ ...denied, branches: ranked(remeasured) });
};
