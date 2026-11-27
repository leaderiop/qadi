# ADR-QD-213 — A closed-union policy field read in process fails closed

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-213                                   |
> | Revision       | 1.0                                            |
> | Effective Date | 2026-11-27                                     |
> | Status         | Accepted — extends CCR-QD-174 and ADR-QD-092 to the rule effect and the leaf scope |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.0 (2026-11-27): born (CCR-QD-492)            |

---

## Context

Decode refuses a rule `effect` or a leaf `scope` outside its union
([ADR-QD-006](./006-field-strategy-always-encoded.md)), but a policy built in code is not decoded, so
a value outside either union reaches the interpreters as written. Two unions were already read
fail-closed for that reason ([ADR-QD-092](./092-field-strategy-meaning-lives-beside-the-lattice.md):
`combining` as `DenyOverrides`, a field strategy as granting no field). The other two were not, and
each widened what a caller could do.

- **A rule `effect` outside `"Permit" | "Deny"` was a Permit row.** The walk compared the effect
  with `"Deny"` and read everything else as Permit, so an earlier such row won under
  `DenyOverrides` and was read as a grant. `toPredicate` read the same row the other way round: its
  plan matched the two literals, so a row with another effect appeared in neither the permit list
  nor the deny list of its formula, and the two interpreters disagreed
  ([INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows)).
  The rendering threw on a non-string effect, against
  [BEH-QD-141](../behaviors/18-explanation.md).
- **A leaf `scope` outside `"Resource" | "Any"` was subject-wide.** `isResourceScoped` held for
  `"Resource"` and nothing else, so every other value went without a resource id and asked about
  the subject's whole history: a resource-scoped `hasActed` could allow on any resource, and the
  missing-id check never fired
  ([INV-QD-288](../invariants.md#inv-qd-288-a-scoped-port-read-never-reaches-its-port-without-a-resource-id)).

## Decision

**(a) The family rule.** A value outside a closed union that a policy field carries is read as the
member that fails closed: `combining` as `DenyOverrides` ([CCR-QD-174](../README.md)), a field
strategy as granting no field ([ADR-QD-092](./092-field-strategy-meaning-lives-beside-the-lattice.md)),
a rule `effect` as `Deny`, a leaf `scope` as `"Resource"`. `Deny` is the effect that cannot permit
what the author's lost effect would have refused. `"Resource"` is the narrower question and
needs a resource id.

**(b) One normaliser per fact, beside its union, read by every reader.** `Policy.ts` holds
`effectiveEffect` and `isRuleEffect` beside `RuleEffect`; `ScopedLeaf.ts` holds `isResourceScoped`
and `isHistoryScope` beside the leaves. The readers go through them: the walk's decisive test and
its deciding branch, `toPredicate`'s plan rows, the rendering, `foldAligned`, `@qadi/devtools`'
remedies; and for the scope, the scoped read, `scopedResourceIdOf` and `requireResourceId`.
Normalising only the deciding branch was not enough, because an earlier Permit row would still win
under `DenyOverrides`.

**(c) The rendering names the written value and its reading, and never throws**
([INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy),
[BEH-QD-141](../behaviors/18-explanation.md)). `foldAligned` gives each row position the evaluated
effect, so a position's `effect` is what the row is evaluated as, while `Row.effect` keeps the
written value for the rendering to name.

**(d) What is public.** `effectiveEffect` is exported from `@qadi/core`, because `@qadi/devtools`
reads a rule's effect and must read it as the evaluator does. `effectiveCombining` stays
package-private, because devtools reads no combining value. `isRuleEffect` and `isHistoryScope`
stay out of the barrel: only core's rendering asks membership.

**(e) `PortAccess.ts` is not edited.** Its route and its missing-id check already read
`isResourceScoped`, so the one-line change in `ScopedLeaf.ts` reaches them, and `isAnyActedLeaf`
is pinned equal to `!isResourceScoped` for every value by a test. Its comment near line 339 ("only
when its `scope` is not `"Resource"`") is now stale: a leaf goes without an id when its scope is
`"Any"`. The comment is left for milestone v1.12, which owns that file's edits.

**(f) `PortReading.ts` is unchanged.** It reads a scope literal the port read wrote itself, closed
by construction.

## Alternatives rejected

- **`Schema.is(RuleEffect)` for membership** (`effect/Schema`, `Schema.ts:1461` in effect 4.1.2).
  It would run per row per evaluation, and the rule is not membership but a fail-closed comparison
  against one literal. No module in effect 4.1.2 maps a literal toward a fail-closed member. Where
  membership is needed (the rendering) the house's own `Object.hasOwn` table idiom is used, as
  `isCombining` and `isFieldStrategy` do.
- **Reading an out-of-union scope as `"Any"`.** It widens the question, so a resource-scoped
  `hasActed` would allow on any resource.
- **Refusing such a policy at evaluation time.** `evaluate` has no refusal channel for a well-typed
  policy, and the other two union fields already read closed.
- **Normalising only the deciding branch.** An earlier Permit row would still win under
  `DenyOverrides` and `toPredicate` would still drop the row.

## Consequences

- `"Resource"` is the narrower question and needs a resource id. For `hasActed` and `hasSignature`
  that only denies more. For `hasNotActed` it can allow where a subject-wide reading denied (the
  subject acted on another resource but not this one). That is accepted, because no decoded policy
  carries such a value, `"Resource"` is the reading every other reader of the scope takes, and the
  alternative widens `hasActed`. With no resource id such a leaf fails `MissingResourceId`, as
  `"Resource"` does.
- `Policy.ts` gains one public value, `effectiveEffect`; `isRuleEffect` and `isHistoryScope` are
  package-private.
- `SWITCH_BUDGET`, `UNTRACED_BUDGET` and the other budgets are unchanged: both normalisers are a
  comparison and an own-property table, not a `switch`.
- The decoded path is unchanged: decode already refuses these values.

---

_Related: [CCR-QD-174](../README.md) · [CCR-QD-183](../README.md) · [ADR-QD-006](./006-field-strategy-always-encoded.md) · [ADR-QD-092](./092-field-strategy-meaning-lives-beside-the-lattice.md) · [ADR-QD-134](./134-a-resource-scoped-port-read-is-one-read.md) · [INV-QD-018](../invariants.md#inv-qd-018-a-predicate-admits-exactly-the-rows-the-evaluator-allows) · [INV-QD-021](../invariants.md#inv-qd-021-every-policy-explains) · [INV-QD-031](../invariants.md#inv-qd-031-a-rendered-explanation-denotes-exactly-one-policy) · [INV-QD-288](../invariants.md#inv-qd-288-a-scoped-port-read-never-reaches-its-port-without-a-resource-id) · [INV-QD-445](../invariants.md#inv-qd-445-a-closed-union-policy-field-outside-its-union-is-read-as-the-member-that-fails-closed) · [BEH-QD-111](../behaviors/15-rules.md) · [BEH-QD-092](../behaviors/12-history.md) · [BEH-QD-141](../behaviors/18-explanation.md) · [BEH-QD-319](../behaviors/18-explanation.md)_
