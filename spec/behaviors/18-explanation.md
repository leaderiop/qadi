# 18 — Policy Explanation

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-18                                    |
> | Revision       | 1.16                                            |
> | Effective Date | 2026-10-07                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.16 (2026-12-23): BEH-QD-319: an aligned position carries its rule row's `precedence` (CCR-QD-643)<br>1.15 (2026-11-27): BEH-QD-838: the negation sentence states that it does not allow when its operand cannot be established (ADR-QD-215, CCR-QD-494)<br>1.14 (2026-11-27): BEH-QD-838: the explanation and the inspector show a deny row that cannot be established; BEH-QD-139's rule-table example restated (ADR-QD-214, CCR-QD-493)<br>1.13 (2026-11-27): BEH-QD-141 extends rendering totality to a rule effect and a leaf scope; BEH-QD-319 says a position's effect is the effect the row is evaluated as (ADR-QD-213, CCR-QD-492)<br>1.12 (2026-11-16): BEH-QD-593: a tag outside the union now throws a TypeError, not Match's absurd error; the class is not to be relied on (ARCH-98, review iteration 2 IN-01)<br>1.11 (2026-11-16): BEH-QD-593: a tag outside the union throws before any child's arm runs (ARCH-98, review iteration 1 IN-02)<br>1.10 (2026-11-16): BEH-QD-593 and BEH-QD-595: foldTrace reads the arity record; renderTrace and diffTraces read no arity (ARCH-98, CCR-QD-442)<br>1.9 (2026-11-14): BEH-QD-542: explain reads literals through valueLabel; an unwalkable list is the fixed words (ARCH-88, CCR-QD-432)<br>1.8 (2026-11-14): BEH-QD-542: a literal with no JSON form is explained by a fixed rule, and never throws (ARCH-88, CCR-QD-432)<br>1.7 (2026-10-07): BEH-QD-144 — `renderTrace` is stack-safe and caps indentation (`indentLimit`); BEH-QD-319 added — `foldAligned` and `foldTrace` (ADR-QD-101, CCR-QD-191)<br>1.6 (2026-10-07): BEH-QD-303 gains `foldExplanationCases`, `ExplanationCases` and `RowResult`; `explain` and `renderExplanation` fold case-wise (ADR-QD-090 amendment, CCR-QD-190)<br>1.5 (2026-10-06): BEH-QD-139 — a `fieldStrategy` or `combining` outside its closed union MUST appear verbatim with what it is evaluated as; BEH-QD-141 — `renderExplanation` MUST NOT throw on one; BEH-QD-137 — an empty `All` carrying one is not atomic (ADR-QD-092 amendment, CCR-QD-183)<br>1.4 (2026-10-04): BEH-QD-141 — `explain` and `renderExplanation` MUST NOT exhaust the call stack, matchers included; BEH-QD-303 added (`foldExplanation`) (ADR-QD-090, CCR-QD-170)<br>1.3 (2026-09-07): BEH-QD-139 gains an explicit requirement that `fieldStrategy` and `HasRelationship.depth` appear when non-default; `depth` was missing from the rendering entirely (INV-QD-031, issue 45, CCR-QD-114)<br>1.2 (2026-08-23): BEH-QD-137 — a rendering denotes exactly one policy; composite children are parenthesised (ADR-QD-042, INV-QD-031, CCR-QD-057)<br>1.1 (2026-08-23): BEH-QD-144 — `renderTrace`, the decision-side counterpart to `renderExplanation` (ADR-QD-039, CCR-QD-053)<br>1.0 (2026-07-26): Initial release (CCR-QD-028) |

_Previous: [17 — Concurrent Evaluation](./17-concurrency.md)_

---

## BEH-QD-137: An explanation is a tree

> **See:** [ADR-QD-027](../decisions/027-policy-explanation.md)

```ts
export const explain: (policy: Policy) => Explanation;
export const renderExplanation: (explanation: Explanation, options?: RenderOptions) => string;
```

```
REQUIREMENT: `explain` MUST return a structured `Explanation`, not a string.
             `renderExplanation` MUST be the only place the library assembles
             prose about a policy.
```

The same reason `Predicate` is abstract
([ADR-QD-024](../decisions/024-predicate-output.md)): Qadi owns no dialect. An
administrative interface renders a role as a link and a field restriction as a
chip list; from a string it would have to parse back what Qadi had just finished
formatting.

`RenderOptions.term` exists so the default rendering is useful without being the
only one — a caller swaps backticks for markup in one argument.

> **Invariant:** [INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy)
> **See:** [ADR-QD-042](../decisions/042-a-projection-is-not-an-identity.md)

```
REQUIREMENT: Two policies that are not equivalent MUST NOT render to the same
             sentence. A composite child MUST be parenthesised.
```

Only an **atomic** explanation renders bare as a child: a `Requirement`, or an
`All`/`Any`/`Table` with no parts, since those render fixed sentences — "always
allows (an empty conjunction)" — with no loose end for a following word to
attach to. Everything else is wrapped — including an empty `All` whose
`fieldStrategy` is outside the closed union, which carries a trailing clause
saying so ([BEH-QD-139](#beh-qd-139-restrictions-are-stated-not-only-requirements)).

```
anyOf([admin, allOf([editor, onCall])])
  → either requires role `admin` or (requires role `editor` and requires role `onCall`)

allOf([anyOf([admin, editor]), onCall])
  → (either requires role `admin` or requires role `editor`) and requires role `onCall`
```

Without the parentheses those two produced a byte-identical sentence, and they
are not the same policy — the first admits a lone `admin`. Since this rendering
is the only thing an administrative screen shows, a reviewer had no way to
recover which policy they were reading.

The same flattening left an obligation ambiguous: `allOf([x, obliged(o, y)])`
read as though the whole policy owed `o`, when only the second branch does.

```
REQUIREMENT: The top-level explanation MUST NOT be wrapped.
```

Nothing follows it, so there is nothing to run into, and wrapping it would put
brackets around every sentence the library produces for no gain. A single
requirement, and a flat conjunction of them, read exactly as they always did.

## BEH-QD-138: Explanation takes no subject

```
REQUIREMENT: `explain` MUST be a pure function of the policy. It MUST NOT require
             `CurrentSubject`, a resource, an action, or any service.
```

This is the whole distinction between explanation and
[the trace](./05-evaluator.md). An explanation that varied by subject *is* a
trace, and the difference has a security consequence: "what does this rule say" is
safe to show on a screen listing policies the viewer cannot satisfy, and "what
would it say for you" leaks whether they satisfy them.

The signature carries the requirement — there is no services parameter to pass.

## BEH-QD-139: Restrictions are stated, not only requirements

> **Invariant:** [INV-QD-021](../invariants.md#inv-qd-021-every-policy-explains),
> [INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy)

```
REQUIREMENT: A field set, an obligation, a label and a rule table's combining
             algorithm MUST each appear in the explanation of a policy carrying
             them.
```

```
REQUIREMENT: An `All`/`Any` composite's `fieldStrategy` and a `HasRelationship`
             policy's `depth` MUST each appear when they depart from the
             default, since two non-equivalent policies differing only there
             would otherwise render identically (INV-QD-031).
```

> **Corrected (CCR-QD-114).** Neither requirement above was written down before
> now, and `HasRelationship.depth` was dropped from the rendering entirely
> until this change — `hasRelationship("owner")` and
> `hasRelationship("owner", { depth: 1 })` rendered to the same sentence.
> `fieldStrategy` had already been fixed in code (`Explanation.ts`'s
> `fieldStrategyClause`) without this document ever saying so was a
> requirement, which is the gap this correction closes for both at once.

Rendering `hasPermission(read, { fields: ["id"] })` as "requires permission
doc:read" **overstates the grant**. The error direction matters: understating a
requirement makes a policy look stricter than it is, which is merely misleading,
while understating a restriction makes it look more permissive — and that is the
one a reviewer would act on.

```
REQUIREMENT: An `All`/`Any` whose `fieldStrategy` is outside the closed union,
             and a rule table whose `combining` is, MUST name that value
             verbatim and say how it is evaluated: an `All`/`Any` at every part
             count, an empty `allOf` included, that it exposes no fields and is
             evaluated fail-closed; a non-empty rule table, the algorithm it is
             walked under. An empty `anyOf` and an empty rule table deny whatever
             their value, and their sentences do not change.
```

> **Added in CCR-QD-183** ([ADR-QD-092](../decisions/092-field-strategy-meaning-lives-beside-the-lattice.md)'s
> amendment). Decode rejects such a value, so only a policy built in code
> carries one, and the evaluator reads it fail-closed. The rendering threw on
> most of them; where it did not, it was the error direction this section is
> about — `allOf([hasRole("editor", { fields: ["a"] })], { fieldStrategy: "Xor" })`
> rendered "requires role `editor`, exposing only `a`" for a policy that
> exposes no fields at all. Under a known strategy one part discloses exactly
> itself, so a one-part composite needs no clause; under an unknown one it
> does not, so the clause is said at every part count.

```
allOf([a, b], { fieldStrategy: "Xor" })
  → requires role `editor`, exposing only `a` and requires role `admin`, exposing
    only `b`, but exposing no fields: its field strategy "Xor" is outside the
    closed union and is evaluated fail-closed

rules([permitWhen(a), denyWhen(b)], { combining: "toString" })
  → a rule table where the combining algorithm "toString" is outside the closed
    union and is evaluated under DenyOverrides, so any applying deny row wins,
    and a deny row whose condition cannot be established applies:
    [0] permit when …; [1] deny when …
```

A string is quoted, so `""` and `"__proto__"` read as values rather than as
missing words; a non-string from an untyped caller is shown as itself (`42`),
an object as "an object". The algorithm named is whatever `effectiveCombining`
answers — the same function both interpreters walk the table under — so the
sentence cannot drift from the decision.

```
REQUIREMENT: An advisory obligation MUST be distinguishable from a binding one.
```

## BEH-QD-140: An empty composite says what it means

```
REQUIREMENT: An empty `allOf`, an empty `anyOf` and an empty rule table MUST each
             render as an explicit statement of their outcome, not as an empty
             list.
```

That an empty conjunction *allows* and an empty disjunction *denies* is the least
guessable property of the ADT. A reader shown an empty list would have to know the
convention; a reader shown "always allows (an empty conjunction)" would not.

## BEH-QD-141: Explanation is total

> **Invariant:** [INV-QD-021](../invariants.md#inv-qd-021-every-policy-explains)

```
REQUIREMENT: Every `Policy` variant, every `Matcher` and every `ValueRef` MUST
             have an explanation arm, enforced by `Match.tagsExhaustive` so that
             adding a variant without one is a compile error.
```

```
REQUIREMENT: `explain` MUST NOT fail and MUST NOT refuse a policy.
             `renderExplanation` MUST NOT throw for any explanation `explain`
             returns — including one built from a policy assembled in code
             whose `fieldStrategy`, `combining`, a rule's `effect` or a leaf's
             `scope` is outside its closed union.
```

> **Extended in CCR-QD-492.** The totality requirement covers a rule `effect` and
> a leaf `scope` too. A rule whose `effect` is outside `"Permit" | "Deny"` is
> rendered with the written value and the effect it is evaluated as (`Deny`), and
> a history or signature leaf whose `scope` is outside `"Resource" | "Any"` with
> the written value and the `"Resource"` reading, neither throwing for a
> non-string value.
> [ADR-QD-213](../decisions/213-a-closed-union-policy-field-read-in-process-fails-closed.md)

> **Extended in CCR-QD-183.** `explain` itself never threw on such a policy;
> `renderExplanation` did, through a `Match.exhaustive` over the closed union,
> for every unknown string, every `Object.prototype` key and the empty string —
> an `allOf`/`anyOf` of two parts or more and any non-empty rule table.
> [ADR-QD-092](../decisions/092-field-strategy-meaning-lives-beside-the-lattice.md)
> had recorded it as "left alone: rendering, not a decision"; its 2026-10-06
> amendment closes it.

```
REQUIREMENT: `explain` and `renderExplanation` MUST NOT exhaust the call stack for
             any caller-held policy, whatever its nesting depth or width and
             including a deeply nested matcher.
```

Deliberately unlike `toPredicate`, which refuses what it cannot translate
([BEH-QD-123](./16-predicates.md)). A partial *translation* returns wrong rows,
so refusing is the safe answer; a partial *explanation* is just an incomplete
description, and a policy a reviewer cannot read at all is worse than one they can
only partly act on.

## BEH-QD-542: A literal with no JSON form is explained by a fixed rule, and never throws

A policy literal is a caller's value, and a bigint, a cycle, or a `toJSON` or getter
that throws has no JSON text; a bigint such as `10n` is written `10n`.

```
REQUIREMENT: `explain` MUST write a literal that has JSON text as that text, a
             bigint literal as its digits followed by `n`, an `undefined`,
             function or symbol literal as the word `undefined`, and any other
             literal as the fixed words `a value with no JSON form`; writing it
             MUST NOT throw.
```

```
REQUIREMENT: `explain` MUST write a list of literals that has no JSON text
             element by element, each element by the rule above.
```

```
REQUIREMENT: The fixed words MUST carry none of the literal's content, including
             the message of a `toJSON` or getter that throws.
```

[BEH-QD-141](#beh-qd-141-explanation-is-total) already required `explain` not to
fail, and a bigint or a cycle literal made it throw. Every literal that was written
before is written the same (a list of a function and `undefined` is still
`[null,null]`), except an object whose `toJSON` gives nothing, which has no JSON
form and takes the fixed words. `explain` reads every literal through
`@qadi/core`'s `valueLabel`, the one label rule, built on `valueText`
([ADR-QD-154](../decisions/154-one-value-to-text-function-exported-by-core.md)), the
one guarded function the devtools remedy label, search text and simulator form read
too. A list with no JSON text is written element by element, or as the fixed words
when it cannot be walked (a revoked proxy, a throwing `get` trap). The devtools rail and inspector, which label and draw a policy through
`explain`, no longer fall over on such a policy.

## BEH-QD-142: The third interpreter, and its cost

```
REQUIREMENT: The explanation tree MUST contain exactly one node per policy node.
```

A composite that silently dropped a child could still render as fluent prose, so
the structural correspondence is asserted rather than inferred from the text.

This is the third walk over the policy tree, after `evaluate` and `toPredicate`.
A new variant now costs an arm in three places. That is the accepted price of the
exhaustive match, and the alternative — a default arm — is what makes a variant
silently unexplained.

## BEH-QD-143: Worked example

```typescript
import {
  allOf,
  explain,
  hasPermission,
  hasRole,
  obligation,
  obliged,
  permission,
  renderExplanation,
} from "@qadi/core";

const canPublish = allOf([
  hasRole("editor"),
  obliged(
    obligation("audit.log"),
    hasPermission(permission("doc", "publish"), { fields: ["id", "title"] }),
  ),
]);

// "requires role `editor` and requires permission `doc:publish`, exposing only
//  `id`, `title`, and owes `audit.log`"
//
// No subject, no services, no Effect: `explain` is one of the few genuinely
// synchronous functions in the public API.
const sentence: string = renderExplanation(explain(canPublish));

// The tree is the point. An admin interface walks it and renders a role as a link.
const tree = explain(canPublish);
const isConjunction: boolean = tree._tag === "All";
```

## BEH-QD-144: A decision renders too, and it is a different rendering

> **See:** [ADR-QD-039](../decisions/039-a-seed-is-not-an-authority.md),
> [ADR-QD-027](../decisions/027-policy-explanation.md)

```ts
export const renderTrace: (trace: Trace, options?: RenderTraceOptions) => string;
```

```
REQUIREMENT: `renderTrace` MUST mark every node with its verdict, and MUST
             render a node's `reason` where it has one.
```

```
REQUIREMENT: It MUST render an `undefined` `visibleFields` as no restriction,
             never as an empty set.
```

```
REQUIREMENT: It MUST NOT exhaust the call stack, and MUST NOT throw, for a trace of
             any nesting depth. A line deeper than `options.indentLimit` (default
             `DEFAULT_MAX_DEPTH`, 64) MUST keep `indentLimit` levels of indent and be
             prefixed `(depth N) `, so a trace evaluated under the default bound
             renders unchanged. `indentLimit: Infinity` MUST give full indentation;
             a limit below 0 or `NaN` MUST mean none.
```

`renderExplanation` says what a *rule* requires and takes no subject.
`renderTrace` says what *happened* to one subject and is meaningless without
them. Keeping the two apart is [ADR-QD-027](../decisions/027-policy-explanation.md)'s
central distinction, and having both renderings in one document is the clearest
place to see it: they take different arguments, answer different questions, and
neither can be derived from the other.

The second requirement is [INV-QD-004](../invariants.md) restated at the
rendering layer. `undefined` is the **top** of the visibility lattice — every
field — so printing it as an empty list would say the opposite of what it means,
and a reader would conclude an allow exposed nothing.

**A rendered trace shows what was evaluated, not what was asked.** Children after
the decisive one are absent from `children` rather than marked, because the
evaluator discards them ([INV-QD-020](../invariants.md)) so that a trace cannot
depend on a performance switch. Recovering "which branches were never reached"
requires the `Policy` alongside the trace; `renderTrace` deliberately does not
take one, so it never claims a count it cannot support.

```typescript
import { renderTrace, type Decision } from "@qadi/core";

declare const decision: Decision;

// ✗ AllOf — subject lacks role `editor`
//   ✓ HasPermission
//   ✗ HasRole — subject lacks role `editor`
const why: string = renderTrace(decision.trace);

// The same tree with the caller's own emphasis, for a terminal that has none.
const plain: string = renderTrace(decision.trace, { term: (t) => t });

// A trace evaluated under a large `maxDepth` renders too: past `indentLimit`
// levels a line says its depth instead of indenting further.
const deep: string = renderTrace(decision.trace, { indentLimit: 8 });
```

A trace's nesting is bounded only by the `maxDepth` its evaluation ran under, which a
caller may raise, so the walk is an explicit-stack loop and a trace of any depth
renders ([INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)).
Full indentation is quadratic in characters (a chain of n nodes renders about n² of
them, and the string limit is reached near 23,000 levels), which is what the cap
removes; the field sentence and the default `term` are `Wording.ts`'s, shared with
`renderExplanation`.

## BEH-QD-303: An explanation folds bottom-up through the same seam

> **Invariant:** [INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)
> **See:** [ADR-QD-090](../decisions/090-a-tree-is-folded-through-one-seam.md)

```ts
export const foldExplanation: <R>(
  self: Explanation,
  combine: (node: Explanation, children: ReadonlyArray<R>) => R,
) => R;

export interface RowResult<R> {
  readonly row: Row;
  readonly result: R;
}

export interface ExplanationCases<R> {
  readonly Requirement: (node: Requirement) => R;
  readonly All: (node: All, parts: ReadonlyArray<R>) => R;
  readonly Any: (node: Any, parts: ReadonlyArray<R>) => R;
  readonly Negated: (node: Negated, part: R) => R;
  readonly Named: (node: Named, part: R) => R;
  readonly Owing: (node: Owing, part: R) => R;
  readonly Table: (node: Table, rows: ReadonlyArray<RowResult<R>>) => R;
}

export const foldExplanationCases: <R>(self: Explanation, cases: ExplanationCases<R>) => R;
```

```
REQUIREMENT: `foldExplanation` MUST combine a node only after its children, in the
             order the node lists them (`Table` rows in row order), combine a
             shared subtree once, and MUST NOT exhaust the call stack.
```

```
REQUIREMENT: `foldExplanationCases` MUST hand a `Negated`, `Named` or `Owing` arm
             exactly its one part's result, as `R`, and a `Table` arm one
             `{ row, result }` per row in row order, `row` being the table's own
             row.
```

`explain` was already stack-safe and the code reading its output was not:
`renderExplanation(explain(not^n(…)))` overflowed at about n = 734, lower than
`explain` itself handles. `renderExplanation` now folds through `foldExplanationCases`, the case-wise form of this fold ([BEH-QD-318](./25-inspection.md)): a `Table` row's condition arrives paired with its row, so a rendering cannot read one out of step with the other.

## BEH-QD-319: An explanation and a trace fold together

> **Invariant:** [INV-QD-103](../invariants.md#inv-qd-103-a-trace-lines-up-with-its-policys-explanation-position-by-position),
> [INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)
> **See:** [ADR-QD-101](../decisions/101-the-alignment-of-an-explanation-with-a-trace-is-cores.md)

```ts
export interface AlignedNode {
  readonly explanation: Explanation;
  readonly trace: Trace | undefined;
  readonly key: string;
  readonly effect: RuleEffect | undefined;
  readonly precedence: number | undefined;
}

export const foldAligned: <R>(
  explanation: Explanation,
  trace: Trace | undefined,
  combine: (node: AlignedNode, children: ReadonlyArray<R>) => R,
) => R;

export interface TraceCases<R> {
  readonly HasRole: (node: Trace) => R;
  // …the other nine leaf tags, likewise
  readonly AllOf: (node: Trace, children: ReadonlyArray<R>) => R;
  readonly AnyOf: (node: Trace, children: ReadonlyArray<R>) => R;
  readonly Rules: (node: Trace, children: ReadonlyArray<R>) => R;
  readonly Not: (node: Trace, child: R | undefined) => R;
  readonly Obliged: (node: Trace, child: R | undefined) => R;
  readonly Labeled: (node: Trace, child: R | undefined) => R;
}

export const foldTrace: <R>(self: Trace, cases: TraceCases<R>) => R;
```

```
REQUIREMENT: `foldAligned` MUST call `combine` once per position of the explanation
             tree, bottom-up, children before their parent in the order the node
             lists them (`Table` rows in row order), and MUST NOT merge two positions
             that share one explanation node.
```

```
REQUIREMENT: A position's `trace` MUST be the `i`th child of its parent's trace, and
             `undefined` when the parent has no `i`th child or has no trace. Its `key`
             MUST equal `tracePathKey` of the path that reaches it, and its `effect`
             MUST be the effect the row is evaluated as (`effectiveEffect` of the
             row's effect) for a `Table` row's condition and `undefined` elsewhere.
             The written value stays on the explanation's row.
```

```
REQUIREMENT: A position's `precedence` MUST be, for a `Table` row's condition, where
             that row stands in the order its table's rows win, the lower of two
             applying rows deciding: the rows of the combining's decisive effect
             first and then the others, each in their own order, and the row order
             under `FirstApplicable`. It MUST be `undefined` elsewhere.
```

Core owns that order (`rulesDecisiveEffect`), so a reader of a trace, the devtools why-not among them,
takes it from here and holds no copy of the combining rules (ADR-QD-101).

```
REQUIREMENT: `foldTrace` MUST combine a node after its children, a shared child once,
             and MUST throw on a cycle. A leaf arm MUST receive no children, a wrapper
             arm its first child's result or `undefined`, and `AllOf`/`AnyOf`/`Rules`
             one result per child. Neither fold MAY exhaust the call stack.
```

`explain` shares a subtree by identity — `anyOf([not(p), p])` has one `p` explanation
reached by two paths — so a fold memoised by node would hand the second occurrence the
first one's trace and key. `foldAligned` folds fresh position frames and never does.
A part with no trace child was not reached (short-circuiting, [INV-QD-005](../invariants.md)),
and neither was anything beneath it: the position reads as *unexamined*, never as denied.
The pairing is by construction; a trace that does not belong to the explanation yields a
fold over a mismatched pair and is not an error.

```typescript
import { explain, foldAligned, hasRole, not, type Trace } from "@qadi/core";

declare const trace: Trace;

// One line per position: its address, and whether evaluation reached it.
const lines: ReadonlyArray<string> = foldAligned<ReadonlyArray<string>>(
  explain(not(hasRole("admin"))),
  trace,
  (node, children) => [
    `${node.key} ${node.trace === undefined ? "not reached" : node.trace.allowed ? "allowed" : "denied"}`,
    ...children.flat(),
  ],
);
```

## BEH-QD-593: foldTrace hands each arm its tag's children by the record

> **Invariant:** [INV-QD-348](../invariants.md#inv-qd-348-foldtrace-hands-an-arm-what-the-record-says-and-a-leafs-foreign-children-never-reach-a-fold),
> [INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)
> **See:** [ADR-QD-164](../decisions/164-policy-tag-arity-is-stated-once.md)

```
REQUIREMENT: `foldTrace` MUST hand an arm the children its tag's arity names in the
             arity record: no child for a `Leaf`, even when the node carries some;
             for a `Wrapper`, its first child's result, or `undefined` when the node
             has none; and for a `Many`, every child's result in order. A leaf's
             foreign children MUST NOT be walked.
```

The shape is `traceShapeOf`, one read of the record (it was a `leafTags` list and a
`Match.whenOr` chain that nothing tied to `childrenOf`). Pinned by `TraceShape.test.ts`,
written on the phase base by hand from INV-QD-090 and independent of the record: a node
carrying three children under every one of the 16 tags, each arm's view of them, and the
order of the visit. `PolicyArity.test.ts` pins that `foldTrace` agrees with the record, and
that a node whose tag is outside the union (a caller-held trace may carry one, `"constructor"`
and `"__proto__"` included) has no arity: the fold throws on opening it, before any child's arm
runs, at the same point as the base's `Match.exhaustive`. The error is now a `TypeError` (the
node's arity reads as no row of the per-arity table, which is then called), not that match's
`absurd` error, and callers should not rely on its class; both are fail-closed defects, never an
allow. The test pins that it throws and that no arm runs, not the class, so a fallback that gave
such a tag an arity (a `?? "Many"` or an `Object.hasOwn` default) fails it.

## BEH-QD-595: renderTrace and diffTraces walk every present child and read no arity

> **Invariant:** [INV-QD-090](../invariants.md#inv-qd-090-a-pure-walk-over-a-caller-held-tree-never-exhausts-the-call-stack)
> **See:** [ADR-QD-164](../decisions/164-policy-tag-arity-is-stated-once.md)

```
REQUIREMENT: `renderTrace` MUST render every child a node carries, a leaf's included,
             and `diffTraces` MUST compare every child position present in either
             tree, under every tag. Neither MAY read the arity record.
```

Both keep their own explicit-stack walks (`renderTrace` is pre-order with indentation and
writes a line when it meets a node; `diffTraces` walks two trees in lockstep), so neither
reads an arity and a leaf's foreign children are shown and compared, where `foldTrace`
drops them (BEH-QD-593; ADR-QD-164 says why a shared fold fits neither). Pinned by
`PolicyArity.test.ts`, which renders and diffs a node carrying three children under each of
the 16 tags, and by `TraceShape.test.ts` on the fold's side.

## BEH-QD-838: The explanation and the inspector show a deny row that cannot be established

> **See:** [ADR-QD-214](../decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md),
> [ADR-QD-215](../decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md)
> **Invariant:** [INV-QD-446](../invariants.md#inv-qd-446-a-deny-row-whose-condition-cannot-be-established-refuses-in-every-reader),
> [INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy)

```
REQUIREMENT: The sentence of a rule table with at least one row evaluated as `Deny`
             MUST say `, and a deny row whose condition cannot be established
             applies` after its combining text. A table with no such row, and an
             empty table, MUST read as before.
```

`explain` takes no subject and no trace, so its static rendering cannot say which
row was marked; it states the rule the table is walked under, because a rendering
that kept the old sentence would describe a policy the evaluator no longer runs
([INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy)).
The sentence is chosen by the row's evaluated effect, so a row whose written effect is
outside the union, which is evaluated as `Deny`, earns it too. Leaf sentences do not
change: they already say what could not be confirmed.

```
REQUIREMENT: `InspectNode.undetermined` MUST be true exactly when the aligned node's
             trace is a denial carrying the `undetermined` mark, and MUST be read from
             that field, never from the reason text. `NodeStatus` stays
             `Allowed | Denied | NeverResolved`: an undetermined denial is a denial.
```

A node with no trace, an allow and an established denial each read `undetermined:
false`. `PolicyTree` shows `could not be established` beside a marked denied node when
statuses are shown, and `renderTrace` and the What-If table word the same mark
(`UndeterminedChanged`, in `TraceDiff.ts`). A reviewer who read a refusal that could not be
established as a refusal that was decided would conclude the policy answered a question
nobody could answer; the field is how the inspector tells them apart without parsing
a sentence that may be reworded.

```
REQUIREMENT: The sentence of a negation MUST read `does not hold that <operand>,
             and does not allow when that cannot be established`, whatever its
             operand is. `renderTrace` and `diffTraces` MUST read a marked `Not`
             node as any other marked denial, with no new member.
```

> **Amended 2026-11-27 (ADR-QD-215, CCR-QD-494).** A `Not` over a denial that could not be
> established now denies and carries the mark
> ([BEH-QD-840](./15-rules.md#beh-qd-840-a-negation-of-a-condition-that-cannot-be-established-refuses)),
> so the aligned `Not` node reads `undetermined` through the field above. The clause is
> unconditional because `explain` takes no subject and no trace and cannot know whether
> any operand cannot be established; a rendering that said a negated condition holds
> whenever its operand does not would describe a policy the evaluator no longer runs
> ([INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy)).

---

_Previous: [17 — Concurrent Evaluation](./17-concurrency.md)_
