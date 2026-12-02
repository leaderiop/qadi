# ADR-QD-215 — `not(...)` and a composite matcher keep an open answer open

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-215                                   |
> | Revision       | 1.3                                            |
> | Effective Date | 2026-11-27                                     |
> | Status         | Accepted — amends ADR-QD-214 and ADR-QD-020; amended 2026-12-02 (ADR-QD-224: VERDICT_UNDETERMINED keeps its values, typed by OpenVerdict) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.3 (2026-12-02): amended: VERDICT_UNDETERMINED typed by OpenVerdict, values unchanged (ADR-QD-224, CCR-QD-504)<br>1.2 (2026-11-27): (f): a hole in a sparse array is skipped, as before; an explicit undefined stays a missing element (CCR-QD-494)<br>1.1 (2026-11-27): links BEH-QD-840 and BEH-QD-841, the behaviours that state it (CCR-QD-494)<br>1.0 (2026-11-27): born (CCR-QD-494)            |

---

## Context

[ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md) made a `Deny` row whose condition
cannot be established refuse. Its review found two shapes that still fail open. Both are defects of the
same kind as the one it closed: a question that has no answer is read as an answer.

**WR-01: `not(...)` inverts a refusal.** `Not` allowed whenever its child denied, so it could not tell
"the child's condition is false" from "the child's condition could not be answered":

```ts
not(
  rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
    combining: "DenyOverrides",
  }),
);
```

Under the default `RelationshipResolverNever` the table refuses, marked, because its `Deny` row cannot be
established, and `not` turns that refusal into an allow. `not(hasActed(e))` under an unwired history port
allows for the same reason. [ADR-QD-020](./020-decision-history-port.md) said "`not(undetermined)` is
established-true" and ADR-QD-214 kept it, recording as a consequence that the change was not monotone
under `Not`. That sentence is the defect: it is a refusal read as a yes.

**WR-02: a composite matcher reads an inner open answer as "does not hold".** `fieldMatch`, `someMatch`,
`everyMatch` and `size` read an inner `ReferenceAbsent` or `Incomparable` as `NotHeld`, so a `Deny` row over
one is established and does not apply, and a later `Permit` row wins:

```ts
rules([
  denyWhen(hasResourceAttribute("meta", fieldMatch("ownerId", eq(subject("missing"))))),
  permitWhen(hasRole("member")),
]);
```

The same comparison written directly against the field refuses. ADR-QD-214 recorded the gap as
deferred. It is closed here.

A missing attribute and "nothing on file" stay answers: `ValueAbsent` and `NoneOnFile` mean "the rule does
not apply", the owner's rule for absence, and this record does not reopen it.

## Decision

**(a) `Not` is three-valued.** A `Not` reads its one child, as before, and answers by the child's kind:

| The child | `Not` | Reason | Marked |
| --------- | ----- | ------ | ------ |
| a marked denial (could not be established) | denies | `negated policy could not be established` | yes |
| an established denial | allows | none | no |
| an allow | denies | `negated policy allowed` | no |

In Kleene terms `not(U) = U`. The soundness property of ADR-QD-214 (c), that if Kleene logic over the
evaluated answers says undetermined the node is marked, now holds for every node, and the `Not` exception
is gone. Nothing new is evaluated: `Not` evaluates its one child, as today
([INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation)). A refusal carries no fields and no
obligations ([ADR-QD-019](./019-obligations.md)), and the new reason names the node and never a cause, as
`rules[i] could not be established` does
([INV-QD-029](../invariants.md#inv-qd-029-a-denial-names-only-what-was-consulted)).

This is the owner's decision (AskUserQuestion, 2026-11-27). It replaces ADR-QD-020's "`not(undetermined)`
is established-true", and the pins that asserted it flip with the change, each with its reason.

**(b) What it changes, stated and not hidden.**

- `not(rules([denyWhen(U), permitWhen(P)]))` refuses under every combining that allowed it.
- `not(hasActed(e))` and `not(hasRelationship(r))` refuse while the port is unwired or answers `Unknown`.
- `permitWhen(not(U))` is an undetermined `Permit` row, so it does not apply.
- `denyWhen(not(U))` applies, now marked, so the newsroom shape `denyWhen(not(hasActed(...)))` keeps
  refusing.
- The property "the walk never allows more than the walk before ADR-QD-214" now holds for every policy,
  `Not` included. ADR-QD-214 retracted it for policies with a `Not`; that retraction is itself retracted.
- No policy spelling restores "unknown means allow". `hasNotActed(e)` is the spelling of "has not done e"
  and, like `hasActed(e)`, refuses under `Unknown`
  ([INV-QD-014](../invariants.md#inv-qd-014-an-unwired-history-port-denies-both-polarities)), so it is not a
  way back to the old reading. The reading is expressed only by answering the question: wiring the port so
  history or a relationship resolver says `NotPerformed` or `Unrelated`, or comparing a field directly. The
  advice ADR-QD-214 gave, to write `permitWhen(allOf([not(...), ...]))` where "unknown means allow" was
  meant, is withdrawn, because it now refuses.

**(c) `toPredicate`.** The plan run's `Negation` gives, from existing `Predicate` tags only,

```ts
{ holds: and([negate(holds), negate(cannot)]), cannot }
```

`cannot` implies `negate(holds)` for every node, so a child that cannot be established stays marked and
denies, and an established denial still allows. No new `Predicate` tag is added, because a new tag breaks
both renderers' exhaustive matches. The renderers need no change unless the differential property of
[INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows) finds
one; a renderer source change is then a finding, reported, and not made in this phase. ADR-QD-214 (g)'s
line that `Not` reads only `holds` is amended.

**(d) `explain`, `renderTrace` and the inspector.** The aligned `Not` node carries the mark through its
trace, so `InspectNode.undetermined`, `renderTrace` and `diffTraces` (`UndeterminedChanged`) read it with no
new member. `renderExplanation`'s negation sentence is

> does not hold that `<operand>`, and does not allow when that cannot be established

The clause is unconditional because `explain` takes no subject and no trace, so it cannot know whether any
operand cannot be established
([INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy)): a
rendering that stated "a negated condition holds whenever its operand does not" would describe a policy the
evaluator no longer runs.

**(e) `Simplify`.** No rewrite in it touches `Not` or a composite matcher, so it gains no source change.
[INV-QD-024](../invariants.md#inv-qd-024-simplification-changes-the-tree-and-nothing-a-caller-can-observe)'s
property over (allowed, undetermined) draws both, with `Not` over open children and composites over open
inner answers. A counterexample is a finding, fixed by restricting the rewrite and not by weakening the
property.

**(f) A composite carries an inner open answer out.** Inside a composite matcher, an inner
`ReferenceAbsent` or `Incomparable` is the composite's verdict. An inner `ValueAbsent` (an element or field
that is missing) is an answer and reads `NotHeld`, its reason text unchanged. The composite's own
`ValueAbsent` (its value is `undefined`) and `Incomparable` (its value has the wrong shape) are unchanged.
Per matcher:

- `fieldMatch(f, m)`: `m`'s verdict on the field, with an inner `ValueAbsent` read as `NotHeld`.
- `someMatch(m)`: `Held` at the first `Held` element, and it stops there. Otherwise the first undetermined
  verdict in element order, if any. Otherwise `NotHeld`. An empty array is `NotHeld`.
- `everyMatch(m)`: `NotHeld` at the first established non-holding element (`NotHeld`, or `ValueAbsent` read
  as `NotHeld`), and it stops there. Otherwise the first undetermined verdict in element order, if any.
  Otherwise `Held`. An empty array is `Held`.
- `size(m)`: `m`'s verdict on the length, so `size(eq(subject("limit")))` with `limit` absent carries
  `ReferenceAbsent` out.
- Nested composites compose by the same rule.
- A hole in a sparse array is not an element and is skipped, as `Array.prototype.some` and `.every` skipped it
  before this record. An explicit `undefined` is an element, and a missing one.

A matcher may read every element because a matcher is pure over values already resolved (the `Matcher.ts`
doc): reading an element spends no lookup, so INV-QD-005 and
[INV-QD-017](../invariants.md#inv-qd-017-a-rule-list-stops-at-the-first-rule-that-cannot-be-overridden),
which bound lookups, do not apply inside it. "The first in element order" makes the verdict, and with it the
reason, deterministic. `evaluateMatcher`'s boolean is unchanged for every input, since `holds` of either
carried verdict is false.

**(g) Where the fact lives.** The change is inside `judgeMatcher`'s existing composite arms, with no new
`switch` and no new arm, so `SWITCH_BUDGET` is unchanged. The verdict half of the undetermined table becomes
one closed `Record<Verdict, boolean>` in `Compare.ts`, named `VERDICT_UNDETERMINED`, package-private and not
in the barrel. `Matcher.ts`'s composite arms read it to decide which inner verdict to carry out, and
`LeafNeeds.ts`'s `LEAF_UNDETERMINED` spreads it for the five outcomes that are also verdicts, so the fact
is stated once. It cannot sit in `LeafNeeds.ts`, because `LeafNeeds.ts` imports `judgeMatcher` from
`Matcher.ts` and `Matcher.ts` cannot import `LeafNeeds.ts`: that is a cycle `pnpm circular` refuses. A
`Verdict` added later is TS2741 in the table until it says which kind it is. The leaf already maps its
verdict through `LEAF_UNDETERMINED`, so the walk's mark, `explain` and `toPredicate`'s subject-side constant
pair follow with no second statement. A resource-side composite stays refused by `toPredicate`, unchanged.
ADR-QD-214's reading that a composite speaks for itself (and the "D-08-b" sentences in `Matcher.ts` and
`Walk.ts` that say so) is superseded for the undetermined verdicts only.

**(h) Reasons.** `DENIAL_TEXT` is unchanged. It names only the leaf's attribute and the fact, so a carried
`ReferenceAbsent` reads `has no reference value to compare against` and a carried `Incomparable` reads
`is not a value this matcher can compare`, and no reference name enters a reason. A composite never names a
reference it did not read, which keeps
[INV-QD-029](../invariants.md#inv-qd-029-a-denial-names-only-what-was-consulted) as it was.

## Alternatives rejected

- **`Not` keeps its established-true reading and a rewrite is advised.** It leaves
  `not(rules([denyWhen(U), permitWhen(P)]))` allowing from an unanswerable question, which is the defect
  and not a spelling. The advised rewrite cannot work either: `hasNotActed` refuses under `Unknown`.
- **A `Not` that evaluates more than its one child.** It is unnecessary: the child already says whether
  its refusal was marked.
- **A new `Predicate` tag for negation of an open answer.** The pair `{ holds, cannot }` needs none, and a
  new tag breaks both renderers' exhaustive matches.
- **A second undetermined list in `Matcher.ts` or in the walk.** Two statements of one fact is the defect
  this library keeps having
  ([ADR-QD-213](./213-a-closed-union-policy-field-read-in-process-fails-closed.md)), and the verdict table
  in `Compare.ts` is the one place both `Matcher.ts` and `LeafNeeds.ts` can read.
- **Carrying `ValueAbsent` out of a composite.** It is an answer under the owner's rule for absence.
- **A composite reason that names the inner reference.** The composite did not resolve a name the reason
  could honestly claim for every element, and INV-QD-029 forbids naming what was not consulted.

## Consequences

- **A policy allowed because a `Not` or a composite read an open question as an answer is now refused.**
  This is breaking, and folds into the unreleased 0.13 minor with ADR-QD-214. The release notes give each
  newly refused shape with a before and after, and the explicit rewrite: answer the question by wiring the
  port, or compare the field directly.
- **`judgeMatcher` is public and now reports the carried verdicts.** `evaluateMatcher`'s boolean is
  unchanged for every input, so `@qadi/devtools`' `Remedies.ts`, which reads `!== "Held"`, is unaffected.
  An array with one incomparable element refuses in a `Deny` row where it used to be skipped.
- **The walk never allows more than the walk before ADR-QD-214, for every policy.** The retracted
  consequence of ADR-QD-214, that the change is not monotone under `Not`, no longer holds.
- **Cost.** `someMatch` and `everyMatch` replace `Array.some` and `Array.every` with a loop that reads
  elements until a deciding verdict; the determined path is held to the A/B gate of the phase.
- `SWITCH_BUDGET`, `UNTRACED_BUDGET` and the other budgets are unchanged: the table is a `Record`, no
  `switch` is added, and no `Predicate` tag is added.
- The invariant, the behaviours and the traceability rows that state this are linked here when they exist,
  by the plan that writes them.

## Amendment (2026-12-02, ADR-QD-224, CCR-QD-504)

**`VERDICT_UNDETERMINED` keeps its values and its reader.** `Compare.ts`'s table is the same five entries read by the same composite arms in `Matcher.ts`; its annotation is now literal-typed by `OpenVerdict`, `"ReferenceAbsent" | "Incomparable"`, which `LeafNeeds.ts`'s judgement type reads too, so the value-level table and the type-level union cannot disagree. See [ADR-QD-224](./224-a-leafs-judgement-is-stated-once-for-both-interpreters.md).

---

_Related: [ADR-QD-019](./019-obligations.md) · [ADR-QD-020](./020-decision-history-port.md) · [ADR-QD-091](./091-comparison-semantics-have-one-owner.md) · [ADR-QD-213](./213-a-closed-union-policy-field-read-in-process-fails-closed.md) · [ADR-QD-214](./214-a-deny-rule-that-cannot-get-an-answer-refuses.md) · [CCR-QD-494](../README.md) · [BEH-QD-840](../behaviors/15-rules.md#beh-qd-840-a-negation-of-a-condition-that-cannot-be-established-refuses) · [BEH-QD-841](../behaviors/04-matchers.md#beh-qd-841-a-composite-matcher-carries-out-an-answer-it-cannot-get) · [INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation) · [INV-QD-014](../invariants.md#inv-qd-014-an-unwired-history-port-denies-both-polarities) · [INV-QD-017](../invariants.md#inv-qd-017-a-rule-list-stops-at-the-first-rule-that-cannot-be-overridden) · [INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows) · [INV-QD-024](../invariants.md#inv-qd-024-simplification-changes-the-tree-and-nothing-a-caller-can-observe) · [INV-QD-029](../invariants.md#inv-qd-029-a-denial-names-only-what-was-consulted) · [INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy) · [INV-QD-446](../invariants.md#inv-qd-446-a-deny-row-whose-condition-cannot-be-established-refuses-in-every-reader)_
