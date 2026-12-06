# ADR-QD-243 — A gate instance carries the id of the decision it renders

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-243                                                       |
> | Revision       | 1.3                                                                |
> | Effective Date | 2026-12-05                                                         |
> | Status         | Accepted — amends ADR-QD-239, ADR-QD-240                           |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.3 (2026-12-06): The Decision's lead sentence says the marker was not built (CCR-QD-549)<br>1.2 (2026-12-06): The marker bullet records the owner's choice unlocatable-effect-ui: no marker was built (CCR-QD-547)<br>1.1 (2026-12-06): a settled seed answers its own evaluation id, so an Effect UI gate links and flashes (CCR-QD-544)<br>1.0 (2026-12-05): accepted, with the effect-ui marker the lens locates a registered gate by (CCR-QD-544) |

---

## Context

The dock's lens ([ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md)) finishes in the island
([ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md)): a viewer picks a guard on
the page and is taken to the decision it rendered, and a guard that asks again flashes. Both need a join the registry does not
hold.

A `GateInstance` ([ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md)) names
its policy, its resource and its render state. The timeline names a decision by `evaluationId`, the key pairing already uses.
Between the two there is only `gateKeyOf`, which joins a guard to the *questions* asked, not to the one decision it renders. A
join through the key is also wrong for two reasons a viewer would meet:

- **A redacted resource changes the canonical key.** The decision a sink recorded was for the redacted subject, so a key built from
  the guard's own resource does not find it.
- **A re-decision with the same verdict is invisible.** If a component asks again and gets the same answer, nothing in the
  instance changes, so the registry shows nothing and the dock cannot say that this guard re-asks too often, which is the thing
  that makes such a component worth finding.

[ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md) registers an Effect UI gate with
`element: undefined`, so an Effect UI gate is enumerable and never locatable, and the lens cannot outline a `Can` that no
React marker wraps.

## Decision

**A `GateInstance` gains `readonly decisionId: string | undefined`, the `evaluationId` of the decision the instance currently
renders. An Effect UI gate that is registered was to render inside a marker element it hands to the registry, and that marker was not built (revision 1.2, the owner's choice `unlocatable-effect-ui`): it hands the registry `element: undefined`.** Three points.

### 1. The field, and when it is defined

`decisionId` is the `evaluationId` of the client decision the instance renders: the `decision` of an `Allowed` outcome holding an
`Allow`, and of a `Denied` outcome holding a `Deny`. It is `undefined`

- while the outcome is `Pending` or `Rechecking`, because there is no current answer to point at and a re-check is exactly
  when the previous one is no longer trusted ([ADR-QD-017](./017-stale-decisions-are-not-decisions.md));
- for `Failed`, which holds no decision.

A settled seed is not among them: a `SeededAllow` and a `SeededDeny` carry the `evaluationId` of the decision they were
rebuilt from, so `decisionId` answers it. This is the amendment of 2026-12-06 (CCR-QD-544). As first written this ADR gave a
seed no id, on the premise that a seed carries no evaluation id, and that premise is false: every Effect UI gate renders a seed,
because the binding wraps its own evaluation as one, so no Effect UI gate would ever have linked or flashed. A hydrated seed's id
is the server's evaluation, which links to a record only when the dock's log holds it, and otherwise the link says so.

The dock says why when it is `undefined` ("re-checking", "failed"); the field itself is only the identity.

### 2. One read, in both bindings

Each binding fills the field from the same read its render already makes, and from nothing else. `outcomeOf` is core's single
reading of a decision result ([ADR-QD-228](./228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md)),
so there is no second reading to disagree with the render.

- `@qadi/react`'s reconcile writes `decisionId` with the state it already writes.
- `@qadi/effect-ui`'s registration (`GateRegistration.ts`) reads it through the same `readKeyed` the gate renders through
  ([ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md)).

A change of `decisionId` alone is a registry write: an instance whose state is unchanged but whose decision id moved is a
re-decision, and a registry that dropped it would hide the very re-asking this field exists to show. The registry still holds
who is asking, what it renders now and where, and never a verdict to reuse: the id is an identity for a link, and nothing
reads an answer through it (INV-QD-480, AGENTS.md section 13).

This gives the island two things, both pure functions of the model:

- **The gate-to-decision link.** An exact join from an instance to the timeline entry whose `evaluationId` equals its
  `decisionId`. A gate with no decision id has no link, and says why.
- **The flash on re-decide.** A model function compares two consecutive questions snapshots and answers the gate ids whose last
  defined `decisionId` changed. A re-decision with the same verdict still flashes.

### 3. A registered Effect UI gate renders inside a marker

> **Amended 2026-12-06 (the owner's choice `unlocatable-effect-ui`, CCR-QD-544, CCR-QD-547): the marker was not built.**
> The text below is history. An Effect UI gate cannot gain a marker only when registered without moving its unregistered
> output or its pinned types: `Can` and `Cannot` are headless components whose view is the consumer's closure, so the gate
> has no element of its own; `p.part` only decorates an element the consumer applies it to; a view and its parts get no
> services (`PartsContext`), so they cannot read whether the gate is registered; and the two workarounds, a wrapper or a
> registered flag through a new query entry or shared owner, break the pinned `Gates.tst.ts` types (`Story.parts(Can, …)`,
> `Component.Props<typeof Can>`) or the dehydrated output. The owner chose to keep Effect UI gates unlocatable: the registered
> gate hands the registry `element: undefined`, as [ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md)
> states and which stays, the unregistered render is unchanged, and the dock lists the gate as `not locatable: headless, it
> has no node of its own` and links it to its decision through its seed's `evaluationId`. DVISL-07's on-page outline of an
> Effect UI `Can` is a recorded known gap. A pin in `GateRegistration.test.ts` fails if `element` ever stops being
> `undefined`, which reopens this decision. BEH-QD-954 states the behaviour as built.

A registered `Can` or `Cannot` (only on the client, only with `decisionLayer({ gates })`, only through `GateRegistration.ts`)
renders inside a `display: contents` marker element whose node it hands to the registry as `element`, through an `effect/ui`
`Mount` (the one allowed `effect/ui` import, AGENTS.md section 13a). It replaces the `element: undefined` of
[ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md), whose own text left the lens
marker to this phase.

Unregistered, a gate renders exactly as it does today: off means absent ([ADR-QD-053](./053-a-gate-can-be-found.md)). If the
installed `Mount` and `Component.define` cannot give a headless gate a marker without changing its unregistered render, the plan
that adds it stops and the owner decides, because that would change pinned effect-ui render output.

### Rejected

- **Joining by `gateKeyOf` against records.** A redacted resource changes its canonical key, and a re-decision with the same
  verdict would not show.
- **Flashing on a state change only.** The state does not change when the same verdict comes back, and that is the case this
  exists for.

## Consequences

**Breaking for any writer that builds a `GateInstance`** (a literal gains `decisionId`), and for the two bindings' tests that pin
their written instances: each expected record gains `decisionId`, the decision's `evaluationId` or `undefined`. A registration
count that moves because a same-state re-decision is now a write is listed with them. The changesets of `@qadi/core`, `@qadi/react` and
`@qadi/effect-ui` say so.

**The id is an identity for a link.** A guard's decision id is never a reason to reuse an answer (INV-QD-480).

**Records amended.** [ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md) (the
instance's fields) and [ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md) (the
registration's `element` and the `decisionId` it writes).

## Alternatives considered

- **Keeping the decision in the instance.** Rejected: that is a retained verdict, which ADR-QD-053 forbids.
- **A second registry for decision ids.** Rejected: two registries of one guard, and a join between them to get back to the one
  instance.
- **Locating an Effect UI gate by selector.** Rejected for the reason ADR-QD-052 gives: a string contract between two packages that
  do not import each other fails silently when one spelling drifts.

## What enforces it

A required field is a compile error at every literal. `outcomeOf` is the only read, which `DECISION_READ_BUDGET` already holds.
BEH-QD-952 to BEH-QD-954 and INV-QD-480 state what it decides.

## Related

[ADR-QD-017](./017-stale-decisions-are-not-decisions.md), [ADR-QD-053](./053-a-gate-can-be-found.md),
[ADR-QD-193](./193-the-highlight-lens-is-a-headless-session-the-dock-model-owns.md),
[ADR-QD-228](./228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md),
[ADR-QD-239](./239-the-gate-registry-contract-lives-in-core-keyed-by-the-policys-reference-identity.md),
[ADR-QD-240](./240-effect-ui-registers-its-gates-and-counts-its-hydration-where-the-dock-reads-it.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md).
