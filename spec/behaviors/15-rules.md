# 15 — Rule Tables

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-BEH-15                                    |
> | Revision       | 1.4                                            |
> | Effective Date | 2026-07-26                                     |
> | Status         | Effective                                      |
> | Author         | Qadi Engineering                               |
> | Classification | Functional Specification                       |
> | Change History | 1.4 (2026-11-27): BEH-QD-840: a negation of a condition that cannot be established refuses; the not-is-not-monotone consequence replaced (ADR-QD-215, CCR-QD-494)<br>1.3 (2026-11-27): BEH-QD-837: a deny row whose condition cannot be established applies; BEH-QD-111 amended (ADR-QD-214, CCR-QD-493)<br>1.2 (2026-11-27): BEH-QD-111 — a rule effect outside the union decides as Deny in both interpreters and is rendered named (ADR-QD-213, CCR-QD-492)<br>1.1 (2026-10-05): BEH-QD-112 — a `combining` outside the union decides as `DenyOverrides` in both interpreters (ADR-QD-092, CCR-QD-174)<br>1.0 (2026-07-26): Initial release (CCR-QD-019) |

_Previous: [14 — Subject Sets](./14-subject-sets.md)_

---

## BEH-QD-111: A rule carries an effect of its own

> **See:** [ADR-QD-023](../decisions/023-combining-algorithms.md),
> [ADR-QD-213](../decisions/213-a-closed-union-policy-field-read-in-process-fails-closed.md)

```ts
export type Combining = "FirstApplicable" | "DenyOverrides" | "PermitOverrides";
export type RuleEffect = "Permit" | "Deny";

export interface Rule {
  readonly condition: Policy;
  readonly effect: RuleEffect;
}

export const permitWhen: (condition: Policy) => Rule;
export const denyWhen: (condition: Policy) => Rule;
export const rules: (
  rules: ReadonlyArray<Rule>,
  options?: { readonly combining?: Combining },
) => Policy;
```

```
REQUIREMENT: A rule's `condition` is evaluated for APPLICABILITY, not outcome.
             Allowing means "this rule applies"; `effect` says what applying
             means.
```

> **Amended 2026-11-27 (ADR-QD-214, CCR-QD-493).** "This rule applies" meant that the
> condition allowed. A `Deny` row whose condition is a denial that could not be
> established now applies too; [BEH-QD-837](#beh-qd-837-a-deny-row-whose-condition-cannot-be-established-applies)
> states the rule, and a `Permit` row still applies only when its condition allowed.

```
REQUIREMENT: An `effect` value outside the union MUST decide as `Deny`, in
             `evaluate` and `toPredicate` alike, and `explain` MUST render it
             named, with the effect it is evaluated as.
```

Decode rejects such a value, so only a rule built in process carries one. Every
interpreter reads a rule's effect through `effectiveEffect`, which answers `Permit`
for `"Permit"` and `Deny` for anything else, so the walk, the predicate's plan, the
rendering and the aligned tree cannot disagree about which rows permit. It used to
walk as `Permit`, to appear in neither formula list of `toPredicate`, and to make
`renderExplanation` throw on a non-string value. `Deny` is the one fallback that
cannot permit what the author's lost effect would have refused
([ADR-QD-213](../decisions/213-a-closed-union-policy-field-read-in-process-fails-closed.md),
[INV-QD-445](../invariants.md#inv-qd-445-a-closed-union-policy-field-outside-its-union-is-read-as-the-member-that-fails-closed)).

That second bit is the whole of E3. Boolean composition has one bit per child, so
under `anyOf` a child that denies and a child that is irrelevant are the same
event — evaluation moves on. In a rule list they are opposites: a row that
matches and carries a deny effect **stops the walk and refuses**, while a row
that does not match is skipped.

The recurring demand behind [25 — RuBAC](../models/25-rubac.md) is the **explicit
deny**: a row saying "and if this matches, refuse", visible as its own row,
addable without rewriting the rules around it. Before this it had to be hoisted
into a negated guard clause ahead of every permit — which grows a second
conjunction of exceptions the moment one deny should apply to only some permits,
and which inherits `not`'s inversion of the fail-closed default.

## BEH-QD-112: Exactly one rule decides

| Combining | The deciding rule |
| --------- | ----------------- |
| `FirstApplicable` | the first rule that applies |
| `DenyOverrides` | the first applying `Deny`; failing that, the first applying `Permit` |
| `PermitOverrides` | the first applying `Permit`; failing that, the first applying `Deny` |

```
REQUIREMENT: A `combining` value outside the union MUST decide as
             `DenyOverrides`, in `evaluate` and `toPredicate` alike.
```

Decode rejects such a value, so only a table built in process carries one. It used
to walk as `FirstApplicable` (`"Xor"`) or as an algorithm with no decisive effect
(`"toString"`), and `toPredicate` threw on it. `DenyOverrides` is the one fallback
that cannot permit what the author's lost algorithm would have refused
([ADR-QD-092](../decisions/092-field-strategy-meaning-lives-beside-the-lattice.md)).

```
REQUIREMENT: The decision's visible-field set and obligations MUST be the
             deciding rule's alone.
```

A rule that applied but did not decide granted nothing, so it conditions
nothing — [ADR-QD-019](../decisions/019-obligations.md)'s sentence applied
unchanged, and the same rule a losing `anyOf` branch follows under `First`.

Two consequences, both simplifications over what
[25 — RuBAC](../models/25-rubac.md) forecast:

- **`Rules` carries no `fieldStrategy`.** With one deciding rule there is nothing
  to merge. A caller who wants several branches' field sets merged writes an
  `anyOf` inside a condition, where the strategy already lives.
- **Obligations need no new merge rule.** They are the deciding rule's.

```
REQUIREMENT: A deciding rule whose effect is `Deny` MUST contribute neither
             visible fields nor obligations, whatever its own condition's trace
             holds.
```

This is `Not`'s rule for `Not`'s reason: a refusal permits nothing, so it
conditions nothing, and knowing a row *refused* says nothing about which fields
are safe. What is new is that the condition of a `Deny` row may well have
allowed — inside a `Deny` row applicability and permission point in opposite
directions — so it is the first place in the library where an allowing subtree
contributes nothing to the decision above it. The condition's own trace node
keeps both, so a reviewer can still see what the row matched on.

## BEH-QD-113: No rule applying is a denial

```
REQUIREMENT: A rule list in which no rule applies MUST deny, and so MUST an
             empty one.
```

There is no default-permit spelling. `allOf([])` allows vacuously; a rule list
must not, or a table emptied by an administrator would grant everything. A caller
wanting a default-permit row writes one whose condition always applies —
`permitWhen(allOf([]))` — and the awkwardness of that spelling falls on the
widening side, which is the side worth making deliberate.

XACML's `NotApplicable` stays collapsed into `Deny`, per
[26 — XACML](../models/26-xacml.md): under fail-closed defaults a policy that did
not apply is a policy that did not permit, and every safe enforcement point maps
it to a denial anyway. The distinction survives where it belongs, in the trace.

## BEH-QD-114: Order is meaning

```
REQUIREMENT: Rules MUST be evaluated in array order, and a reordered list MUST
             be able to decide differently.
```

Stated as a requirement because it is the one property no existing test could
have caught. `AllOf` and `AnyOf` are order-*observable* — the trace and the
resolver calls differ — but never order-*dependent*: their verdict is the same
whatever order the children are written in. A rule list is the first construct in
Qadi where moving a row changes the answer, and it is what an operator
maintaining a rule table relies on most.

## BEH-QD-115: A rule list stops at the first rule that cannot be overridden

> **Invariant:** [INV-QD-017](../invariants.md#inv-qd-017-a-rule-list-stops-at-the-first-rule-that-cannot-be-overridden)

| Combining | Stops at | Must otherwise |
| --------- | -------- | -------------- |
| `FirstApplicable` | the first applying rule — nothing overrides anything | — |
| `DenyOverrides` | the first applying `Deny` | evaluate every rule to permit |
| `PermitOverrides` | the first applying `Permit` | evaluate every rule to deny |

`FirstApplicable` is not in tension with
[ADR-QD-013](../decisions/013-short-circuit-default.md); it is sequential
short-circuiting made explicit rather than inferred from a boolean operator, and
it is the default for that reason.

The overrides forfeit short-circuiting in one direction, and that **inverts the
cost profile of the rest of the library**, where allowing is the cheap outcome:
under `DenyOverrides` a permit is the expensive answer, because nothing-denied is
knowable only by asking everything. That is the algorithm's meaning rather than
an implementation shortfall, which is why
[INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation) names this
invariant instead of enumerating a third node.

```
REQUIREMENT: A failure inside a condition MUST fail the evaluation rather than
             read as that row not applying
             ([INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)).
             A resolver outage inside a rule table must not surface as the table
             falling through to its default deny.
```

## BEH-QD-116: The trace names the row that hit

```
REQUIREMENT: The `Rules` trace node MUST name the deciding row, in both
             directions, and its children MUST be the conditions actually
             evaluated, in order.
```

`Rules` is the only node in the library whose *allowing* trace carries a
`reason`. `Trace.reason` was documented as "why the node denied"; a rule table's
first diagnostic question is **which row hit**, and it is asked as often of a
grant as of a refusal. Answering it only for denials would leave the more common
half of a firewall-shaped debugging session unanswerable.

Because the walk stops early, the children are also the record of what was
*paid for*: a `FirstApplicable` table that decided on row 0 has one child, and a
`DenyOverrides` table that permitted has as many children as it has rows.

## BEH-QD-117: Worked example

A tenancy rule table with an explicit deny at the top — the shape an operator
ports out of a firewall, an API gateway or a hand-rolled `for (const rule of
rules)` loop.

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  EvaluationIdLive,
  allOf,
  currentSubjectLayer,
  decide,
  denyWhen,
  eq,
  hasAttribute,
  hasResourceAttribute,
  hasRole,
  literal,
  makeSubject,
  permitWhen,
  rules,
  subjectId,
  portsLayer,
} from "@qadi/core";

const table = rules(
  [
    // The rows that refuse, as rows. Each is addable without touching the rest.
    denyWhen(hasAttribute("status", eq(literal("suspended")))),
    denyWhen(hasResourceAttribute("legalHold", eq(literal(true)))),
    // The rows that permit.
    permitWhen(hasResourceAttribute("ownerId", eq(subjectId()))),
    permitWhen(hasRole("editor")),
    // No row applying is already a denial, so this final row is needed only to
    // widen — and `allOf([])` is the condition that always applies.
    permitWhen(allOf([])),
  ],
  { combining: "DenyOverrides" },
);

const program = decide(table, {
  resource: { id: "doc-1", ownerId: "u-1", legalHold: false },
}).pipe(
  Effect.provide(
    currentSubjectLayer(
      makeSubject({ id: "u-1", roles: ["editor"], attributes: { status: "active" } }),
    ),
  ),
  Effect.provide(
    Layer.mergeAll(
      portsLayer(),
      EvaluationIdLive,
    ),
  ),
);
```

Under `DenyOverrides` this asks every row, because a permit is only knowable once
nothing has denied. Swapping to `FirstApplicable` stops at row 2 and answers the
same here — and would answer differently the moment a deny row sat below a permit
that applied.

## BEH-QD-837: A deny row whose condition cannot be established applies

> **See:** [ADR-QD-214](../decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md),
> [ADR-QD-023](../decisions/023-combining-algorithms.md)
>
> **Invariant:** [INV-QD-446](../invariants.md#inv-qd-446-a-deny-row-whose-condition-cannot-be-established-refuses-in-every-reader)

```
REQUIREMENT: A `Deny` row whose condition is a denial that could not be
             established MUST apply, in `evaluate`, `toPredicate` and `explain`
             alike. Which answers cannot be established is the leaf table of
             ADR-QD-214, and no other document restates it.
```

```
REQUIREMENT: Under `DenyOverrides` and `FirstApplicable` such a row MUST decide
             and stop the walk, as an applying `Deny` row does. Under
             `PermitOverrides` an applying `Permit` row anywhere MUST still win;
             when none applies, the undetermined `Deny` row MUST be the
             deciding row.
```

```
REQUIREMENT: An undetermined `Permit` row MUST NOT apply, and its denial MUST
             NOT be read as a refusal that decides.
```

```
REQUIREMENT: The reason of a refusal decided by such a row MUST read
             `rules[i] could not be established`, naming the row and never a
             cause, and the refusal MUST carry no visible fields and no
             obligations.
```

```
REQUIREMENT: A `Rules` denial MUST be marked undetermined exactly when an
             evaluated undetermined answer could have turned it into an allow,
             by the `Rules` marking rule of ADR-QD-214, and the sequential and
             the concurrent walk MUST give identical traces.
```

The member example is the whole defect. A member is asked whether a relationship
holds, and the default `RelationshipResolverNever` answers `"Unknown"`, so the
`Deny` row's condition could not be answered. It used to read as "does not
apply", and the `Permit` row behind it allowed the member. It now refuses:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  EvaluationIdLive,
  check,
  currentSubjectLayer,
  denyWhen,
  hasRelationship,
  hasRole,
  makeSubject,
  permitWhen,
  portsLayer,
  rules,
} from "@qadi/core";

const table = rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
  combining: "DenyOverrides",
});

// `false`: no resolver can say whether the member is blocked, so the deny row
// applies and the permit row behind it never gets to allow.
const allowed = check(table, { resource: { id: "doc-1" } }).pipe(
  Effect.provide(
    Layer.mergeAll(
      portsLayer(),
      currentSubjectLayer(makeSubject({ id: "u-1", roles: ["member"] })),
      EvaluationIdLive,
    ),
  ),
);
```

Five consequences follow, and each is stated by
[ADR-QD-214](../decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md), the first
as amended by [ADR-QD-215](../decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md):

- **`not(...)` keeps a refusal that could not be established.**
  `not(rules([denyWhen(U), permitWhen(P)]))` refuses, marked, where `U` has no
  answer, so the walk never allows a policy the walk before ADR-QD-214 refused
  ([BEH-QD-840](#beh-qd-840-a-negation-of-a-condition-that-cannot-be-established-refuses)).
  No spelling of the policy restores "unknown means allow": `hasNotActed(e)`
  refuses under an unwired port as `hasActed(e)` does
  ([INV-QD-014](../invariants.md#inv-qd-014-an-unwired-history-port-denies-both-polarities)).
  The reading is written by answering the question, which is wiring the port so
  history or a relationship resolver says `NotPerformed` or `Unrelated`, or
  comparing a field directly.
- **A `null` cell is not a missing key.** A resource whose `level` is `null` has
  no order against a bound, so a `Deny` row on `level >= 3` applies; a resource
  with no `level` key means the row does not apply, which is the rule for an
  absent attribute and is unchanged.
- **Order decides what is marked.** An `AllOf` that stops at an undetermined child
  is marked, where a later child that would have settled it false is never
  evaluated: the walk refuses more and asks no further port.
- **`denyWhen(hasSignature(...))` with no signature store wired does not apply.**
  Nothing on file is an answer, not an undetermined one.
- **A leaf that is a failure stays a failure** ([INV-QD-006](../invariants.md#inv-qd-006-failure-is-not-denial)):
  an outage in a port fails the evaluation and is never turned into this refusal.

## BEH-QD-840: A negation of a condition that cannot be established refuses

> **See:** [ADR-QD-215](../decisions/215-not-and-a-composite-matcher-keep-an-open-answer-open.md),
> [ADR-QD-020](../decisions/020-decision-history-port.md),
> [ADR-QD-214](../decisions/214-a-deny-rule-that-cannot-get-an-answer-refuses.md)
>
> **Invariant:** [INV-QD-446](../invariants.md#inv-qd-446-a-deny-row-whose-condition-cannot-be-established-refuses-in-every-reader)

```
REQUIREMENT: A `Not` whose child is a denial that could not be established
             MUST deny and carry the mark, with the reason `negated policy
             could not be established`. It MUST carry no visible fields and no
             obligations, and the reason MUST name the node and never a cause.
```

```
REQUIREMENT: A `Not` whose child is an established denial MUST allow, and a
             `Not` whose child allows MUST deny with the reason `negated policy
             allowed`. Neither is marked.
```

```
REQUIREMENT: `evaluate`, `toPredicate` and `explain` MUST agree: where the
             evaluator refuses a `Not` because its child could not be
             established, the translation MUST admit no row there, and the
             trace MUST carry the mark that `renderTrace` and `diffTraces`
             read.
```

In Kleene terms `not(U)` is `U`. A negation inverted a refusal because it could not tell "the
condition is false" from "the condition could not be answered", so a table such as the one below
allowed under the default `RelationshipResolverNever`, which answers `"Unknown"`:

```typescript
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import {
  EvaluationIdLive,
  check,
  currentSubjectLayer,
  denyWhen,
  hasRelationship,
  hasRole,
  makeSubject,
  not,
  permitWhen,
  portsLayer,
  rules,
} from "@qadi/core";

const table = not(
  rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], {
    combining: "DenyOverrides",
  }),
);

// `false`: no resolver can say whether the member is blocked, so the table
// refuses, and `not` keeps that refusal and does not turn it into an allow.
const allowed = check(table, { resource: { id: "doc-1" } }).pipe(
  Effect.provide(
    Layer.mergeAll(
      portsLayer(),
      currentSubjectLayer(makeSubject({ id: "u-1", roles: ["member"] })),
      EvaluationIdLive,
    ),
  ),
);
```

`permitWhen(not(U))` is an undetermined `Permit` row, so it does not apply, and `denyWhen(not(U))`
applies, now marked. The `Not` evaluates
its one child, as it always did, and reads the mark the child already carries
([INV-QD-005](../invariants.md#inv-qd-005-short-circuit-preservation)).

---

_Previous: [14 — Subject Sets](./14-subject-sets.md)_
