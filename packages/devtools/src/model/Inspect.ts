/**
 * The policy, zipped against what actually happened to it.
 *
 * `explain(policy)` says what a policy *requires* and knows nothing about any
 * particular evaluation; a `Trace` says what happened and carries only
 * `policyTag`, a string. Neither alone can render the inspector's central
 * panel, which is the requirement tree with a verdict on every node.
 *
 * **The alignment is core's** (`foldAligned`, INV-QD-103): which trace node
 * belongs to which part of the explanation, and what a part with no trace node
 * means, is a fact `evaluateNode` and `explain` produce, so core states it and
 * this module only presents it. Where the trace has **fewer** children than the
 * explanation has parts, those parts were short-circuited.
 *
 * **A short-circuited node is not a denied one**, and this is the single place
 * in the tool where getting a distinction wrong becomes a security misreading.
 * `INV-QD-005` says a branch that is never reached performs no lookup; a
 * reviewer who reads such a node as "denied" concludes their policy rejected
 * something it never examined. `NeverResolved` is a third status for exactly
 * that reason, in the same spirit as `Error` being a third verdict.
 *
 * Zipping the `Explanation` rather than the `Policy` is deliberate: the two have
 * the same shape node for node, and the explanation already carries the phrasing
 * for permission keys, matchers and value references. Walking the policy would
 * mean writing that phrasing a second time, and a second implementation of
 * anything is what this library exists to remove.
 */
import type * as Arr from "effect/Array";
import * as Data from "effect/Data";
import * as Match from "effect/Match";
import * as Schema from "effect/Schema";
import { Combining, explain, FieldStrategy, foldAligned, tracePathKey } from "@qadi/core";
import type {
  Allow,
  DecisionRecordOutcome,
  EvaluationError,
  Explanation,
  Obligation,
  ObligationOutcome,
  ObligationRecord,
  Policy,
  RuleEffect,
  Trace,
  WithheldKept,
} from "@qadi/core";
import type { TimelineEntry } from "./Timeline.ts";

/**
 * `NeverResolved` is not "unknown" — it is a fact, and a useful one: this
 * branch was not needed to reach the verdict.
 */
export type NodeStatus = "Allowed" | "Denied" | "NeverResolved";

/** Mirrors the `Explanation` union, one for one. */
export type InspectKind =
  | "Requirement"
  | "All"
  | "Any"
  | "Negated"
  | "Named"
  | "Owing"
  | "Table";

export interface InspectNode {
  /**
   * Address of this node from the root, as `$.0.2`: core's `tracePathKey` of
   * the path that reaches it.
   *
   * Stable across renders and unique within a tree, so it serves as a React key
   * and as the thing a "jump to this node" link carries.
   */
  readonly path: string;
  readonly kind: InspectKind;
  /** What this node requires, in the explanation's own words. */
  readonly label: string;
  /** The qualifier: the requirement's kind, a combining algorithm, a duty's id. */
  readonly detail: string | undefined;
  readonly status: NodeStatus;
  /** Why, when the trace gave a reason. A denial always carries one. */
  readonly reason: string | undefined;
  /**
   * True when this node's evaluation denied and its answer could not be established.
   *
   * Read from the aligned node's trace mark (`Trace.undetermined`), never from `reason`:
   * the wording of a reason is not a contract a reader may parse (INV-QD-040, ADR-QD-214).
   * It is a flag beside `status` rather than a fourth `NodeStatus`, because the node is
   * still `Denied`; a reviewer needs to see the refusal and that it was not a "no".
   */
  readonly undetermined: boolean;
  /**
   * Fields visible when this node allowed.
   *
   * `undefined` is the **top** of the lattice and means *all fields*, not none
   * ([INV-QD-004](../../../../spec/invariants.md)). A renderer that shows an
   * empty list here understates a grant into a denial of everything, which is
   * the one direction of error a reviewer would act on.
   */
  readonly visibleFields: ReadonlyArray<string> | undefined;
  /** Fields this leaf itself narrows to, if it narrows. */
  readonly restrictsFields: ReadonlyArray<string> | undefined;
  /**
   * Duties this node contributed.
   *
   * Present even on a node an enclosing `Not` discarded, because the trace
   * records them there too — which is what makes dropping them defensible
   * rather than silent (ADR-QD-019).
   */
  readonly obligations: ReadonlyArray<Obligation>;
  /** `Permit` or `Deny` when this node is a row of a rule table. */
  readonly effect: RuleEffect | undefined;
  /** Where a rule table's row stands in the order its rows win, lower first; `undefined` for any other node. */
  readonly precedence: number | undefined;
  readonly children: ReadonlyArray<InspectNode>;
}

/**
 * The tree for one policy and the trace of one evaluation of it.
 *
 * `trace` may be absent — a failed evaluation produced none — and the whole
 * tree is then `NeverResolved`, which is truthful: nothing was decided.
 *
 * Built by core's `foldAligned`, so it is stack-safe for any nesting depth:
 * `explain` is, and the tree built from its output used to overflow at about
 * 1,759 levels (ARCH-02 C3d).
 */
export const inspect = (policy: Policy, trace: Trace | undefined): InspectNode =>
  foldAligned<InspectNode>(explain(policy), trace, (node, children) => ({
    path: node.key,
    ...shapeOf(node.explanation),
    status: statusOf(node.trace),
    reason: node.trace?.reason,
    undetermined:
      node.trace !== undefined && !node.trace.allowed && node.trace.undetermined === true,
    visibleFields: node.trace?.visibleFields,
    obligations: node.trace?.obligations ?? [],
    effect: node.effect,
    precedence: node.precedence,
    children,
  }));

/**
 * The display form of a `TracePath`: `"the root"` for `[]`, otherwise core's
 * `tracePathKey`, which is the `path` of the node it names.
 *
 * The one place a path is worded for a screen (ARCH-22). The key itself
 * is core's; this adds only the sentence for the root, which `"$"` does not read
 * as.
 */
export const describeTracePath = (path: ReadonlyArray<number>): string =>
  path.length === 0 ? "the root" : tracePathKey(path);

/**
 * The tree for a timeline row, or nothing.
 *
 * **Nothing** for an orphan, for a failed evaluation and for a withheld record, and the caller must
 * render that as an error panel rather than as an empty tree. An empty
 * requirement tree reads as "no requirements", which reads as "allowed" — the
 * exact inversion INV-QD-006 exists to prevent.
 */
export const inspectEntry = (entry: TimelineEntry): InspectNode | undefined => {
  if (entry._tag !== "TimelineDecision") return undefined;
  const outcome = entry.decision.outcome;
  if (outcome._tag !== "Decided") return undefined;
  return inspect(entry.decision.policy, outcome.decision.trace);
};

/**
 * Where a decision's obligations stand: none owed, owed and not yet reported,
 * or reported with the gate's outcome.
 *
 * A closed union rather than the nested ternary each screen used to write over
 * "is there a report, and were there duties?" (ARCH-67). A report wins
 * over the duty count: an outcome that arrived is shown whatever the decision
 * listed.
 */
export type ObligationState = Data.TaggedEnum<{
  NoneOwed: {};
  Unreported: {};
  Reported: { readonly outcome: ObligationOutcome };
}>;

export const ObligationState = Data.taggedEnum<ObligationState>();

/**
 * What a decision came to, read once: a failure, a denial with its tree, or an
 * allow with its tree, fields and duties, each with its obligation state.
 *
 * The Inspector and the Simulator each re-derived this from the outcome, and two
 * readings of one record are two places that can disagree (ARCH-67). A
 * failure carries no tree, because an empty one would read as "allowed"
 * (INV-QD-006); an allow's `fields` of `undefined` means every field
 * (INV-QD-004). A withheld record is its own reading, with no tree for the same
 * reason: what it kept is `kept` and nothing else (BEH-QD-909).
 */
export type RecordOutcome = Data.TaggedEnum<{
  Failed: { readonly error: EvaluationError; readonly obligation: ObligationState };
  Withheld: { readonly kept: WithheldKept; readonly obligation: ObligationState };
  Denied: { readonly tree: InspectNode; readonly obligation: ObligationState };
  Allowed: {
    readonly tree: InspectNode;
    readonly fields: Allow["visibleFields"];
    readonly duties: ReadonlyArray<Obligation>;
    readonly obligation: ObligationState;
  };
}>;

export const RecordOutcome = Data.taggedEnum<RecordOutcome>();

const obligationState = (
  duties: ReadonlyArray<Obligation>,
  reported: ObligationRecord | undefined,
): ObligationState => {
  if (reported !== undefined) return ObligationState.Reported({ outcome: reported.outcome });
  return duties.length === 0 ? ObligationState.NoneOwed() : ObligationState.Unreported();
};

/**
 * The one read of an outcome against its policy and, when one arrived, the
 * obligation gate's report.
 *
 * Public (ADR-QD-242), so an island reads an outcome against its policy and chooses its own
 * sentences, and `inspectEntry` stays the public read of a row's tree. `ObligationState` and
 * `RecordOutcome` are exported as types only, because a finished run in the
 * simulator's snapshot carries its reading (BEH-QD-430); their constructors
 * stay private too.
 */
export const readOutcome = (
  policy: Policy,
  outcome: DecisionRecordOutcome,
  reported: ObligationRecord | undefined,
): RecordOutcome =>
  Match.value(outcome).pipe(
    Match.tagsExhaustive({
      Failed: ({ error }) =>
        RecordOutcome.Failed({ error, obligation: obligationState([], reported) }),
      Withheld: ({ kept }) =>
        RecordOutcome.Withheld({ kept, obligation: obligationState([], reported) }),
      Decided: ({ decision }) =>
        Match.value(decision).pipe(
          Match.tagsExhaustive({
            Deny: (deny) =>
              RecordOutcome.Denied({
                tree: inspect(policy, deny.trace),
                obligation: obligationState([], reported),
              }),
            Allow: (allow) =>
              RecordOutcome.Allowed({
                tree: inspect(policy, allow.trace),
                fields: allow.visibleFields,
                duties: allow.obligations,
                obligation: obligationState(allow.obligations, reported),
              }),
          }),
        ),
    }),
  );

/** True when nothing in this subtree was evaluated. */
export const isNeverResolved = (node: InspectNode): boolean => node.status === "NeverResolved";

/**
 * A trace that stops at the root.
 *
 * Distinguishable from short-circuiting, and the distinction is the whole point
 * of saying it: a composite that short-circuits always evaluates at least its
 * first child, so a root that *was* resolved while **every** child was not can
 * only mean the trace was truncated before it reached the reader.
 * No producer in this repository ships such a trace — a hydration trace the
 * server withholds is `Withheld`, not cut short (ADR-QD-078) — but a hand-built or
 * foreign trace, or a replay's `TraceUndisclosed` baseline, can be one, and
 * wording it as "never resolved" would blame the evaluator for somebody's
 * disclosure decision.
 *
 * It takes an `InspectNode` rather than a `Trace` because a `Trace` alone
 * cannot answer it: a node with no children might be a truncated composite or
 * an ordinary leaf, and only the policy beside it distinguishes the two.
 *
 * Lives here rather than in the inspector because a replay needs the same
 * judgement — a baseline whose trace was truncated cannot be compared against,
 * and must say so rather than reporting a difference the reader would read as
 * behavioural.
 */
export const isTruncated = (node: InspectNode): boolean =>
  node.status !== "NeverResolved" &&
  node.children.length > 0 &&
  node.children.every(isNeverResolved);

/**
 * Every node of the tree, parents before children.
 *
 * An explicit-stack pre-order loop rather than a fold: folding would concatenate
 * a result array per level, which for a 100k-deep chain is about 5·10⁹ element
 * copies. Children are pushed in reverse so they pop in order.
 */
export const flattenTree = (node: InspectNode): ReadonlyArray<InspectNode> => {
  const flat: Array<InspectNode> = [];
  const stack: Array<InspectNode> = [node];
  for (let next = stack.pop(); next !== undefined; next = stack.pop()) {
    flat.push(next);
    for (const child of next.children.toReversed()) stack.push(child);
  }
  return flat;
};

interface Shape {
  readonly kind: InspectKind;
  readonly label: string;
  readonly detail: string | undefined;
  readonly restrictsFields: ReadonlyArray<string> | undefined;
}

/**
 * A value outside its closed union, shown as it is — a string quoted, so `""`
 * reads as a value — and said to be outside, and evaluated fail-closed.
 *
 * Decode rejects such a value, so only a policy built in code carries one, and
 * the evaluator then reads it fail-closed: an `allOf`/`anyOf` exposes no fields
 * and a rule table is walked as `DenyOverrides` (ADR-QD-092). Showing `Xor`
 * bare beside `Intersection` would read as a fourth strategy. Which algorithm
 * stands in is core's to say, not this panel's, so it is not restated here;
 * `renderExplanation` names it (ADR-QD-092 amendment, CCR-QD-183).
 */
const outsideUnion = (value: unknown): string => {
  const shown =
    typeof value === "string"
      ? JSON.stringify(value)
      : typeof value === "object" && value !== null
        ? "an object"
        : String(value);
  return `${shown} (outside the union, evaluated fail-closed)`;
};

/**
 * Membership is the public schema's — the same literals decode admits — since
 * `@qadi/core`'s own law-table guard is not on its root surface.
 */
const isFieldStrategy = Schema.is(FieldStrategy);
const isCombining = Schema.is(Combining);

const strategy = (self: FieldStrategy): string =>
  isFieldStrategy(self) ? self : outsideUnion(self);
const algorithm = (self: Combining): string => (isCombining(self) ? self : outsideUnion(self));

/**
 * The node's own presentation.
 *
 * Built once at module scope per AGENTS.md §5a, and it returns data rather than
 * closures — the trace-zipping is core's `foldAligned`, so this stays a pure
 * description of one node's shape.
 */
const shapeOf: (self: Explanation) => Shape = Match.type<Explanation>().pipe(
  Match.tagsExhaustive({
    Requirement: (e) => ({
      kind: "Requirement" as const,
      label: e.detail,
      detail: e.kind,
      restrictsFields: e.fields,
    }),
    All: (e) => ({
      kind: "All" as const,
      label: "all of",
      detail: strategy(e.fieldStrategy),
      restrictsFields: undefined,
    }),
    Any: (e) => ({
      kind: "Any" as const,
      label: "any of",
      detail: strategy(e.fieldStrategy),
      restrictsFields: undefined,
    }),
    Negated: () => ({
      kind: "Negated" as const,
      label: "not",
      detail: undefined,
      restrictsFields: undefined,
    }),
    Named: (e) => ({
      kind: "Named" as const,
      label: e.label,
      detail: "named",
      restrictsFields: undefined,
    }),
    Owing: (e) => ({
      kind: "Owing" as const,
      label: "obliged",
      detail: e.obligation.id,
      restrictsFields: undefined,
    }),
    Table: (e) => ({
      kind: "Table" as const,
      label: "rules",
      detail: algorithm(e.combining),
      restrictsFields: undefined,
    }),
  }),
);

const statusOf = (trace: Trace | undefined): NodeStatus =>
  trace === undefined ? "NeverResolved" : trace.allowed ? "Allowed" : "Denied";

/**
 * The branch an allow came in through, as the nodes it passes: from the root, into an `Any`'s or a table's first allowing
 * way, through a name or a duty, until a node with no such choice.
 *
 * The one reading of that branch: the policy diff reads the last node's `path` and who-can words each node's `label`, so the
 * two cannot disagree about which way in they mean (BEH-QD-1026). A loop, not a recursion, so a deep policy cannot overflow the
 * stack, and it reads only `InspectNode` kinds, never a policy tag. The root is the first node and the last is the deciding one.
 */
export const wayIn = (root: InspectNode): Arr.NonEmptyReadonlyArray<InspectNode> => {
  const way: [InspectNode, ...Array<InspectNode>] = [root];
  for (let node = root; ; ) {
    const next =
      node.kind === "Any"
        ? node.children.find((child) => child.status === "Allowed")
        : node.kind === "Table"
          ? node.children.find((child) => child.status === "Allowed" && child.effect === "Permit")
          : node.kind === "Named" || node.kind === "Owing"
            ? node.children[0]
            : undefined;
    if (next === undefined) return way;
    way.push(next);
    node = next;
  }
};
