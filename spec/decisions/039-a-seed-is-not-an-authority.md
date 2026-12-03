# ADR-QD-039 — A seed is not an authority, so it lives in its own atom

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-039                                   |
> | Revision       | 1.6                                            |
> | Effective Date | 2026-10-04                                     |
> | Status         | Accepted                                       |
> | Author         | Qadi Engineering                               |
> | Classification | Architectural Decision                         |
> | Change History | 1.6 (2026-12-03): amendment: a seed reads as a decision only for its own subject key (ADR-QD-228, CCR-QD-509)<br>1.5 (2026-12-02): a dated note: the closure lookup takes one question, the guarantee unchanged (ADR-QD-225, CCR-QD-505)<br>1.4 (2026-11-28): amended by ADR-QD-217: a seed is read only by its own subject (CCR-QD-496)<br>1.3 (2026-11-26): note: hydrateDecisions is declared in the part-public HydrationEngine.ts and is structural over the hydrate capability (ADR-QD-204, CCR-QD-483)<br>1.2 (2026-11-12): Amendment: the seed is held by its question and reached through a grant (ADR-QD-149, CCR-QD-427)<br>1.1 (2026-10-04): The seed lives in `HydrationEngine.ts`, and the lookup is a closure capability of the atom set (`QadiAtoms.hydrate`) rather than a module-scope `WeakMap`; `HydrationSeed.ts` is removed (ADR-QD-078, CCR-QD-156)<br>1.0 (2026-08-23): Initial release (CCR-QD-052) |

_Amends: [ADR-QD-028](./028-decision-hydration.md), which decided the payload and
said nothing about what happens to a seed once the client answers._

---

## Context

[ADR-QD-028](./028-decision-hydration.md) seeded a server-rendered decision
straight into the decision atom, through `QadiProviderProps.initialValues`. It
assumed, without saying so, that the client's own evaluation would then replace
it. **For most of the policies this library can express, it did not.**

`AtomRegistry` marks a seeded node `preserveInitialValueOnBuild`. When that node
first builds it runs the read, and then — if the node is still awaiting a value —
keeps the seed and discards what the read returned. An effect that settles
*asynchronously* escapes this, because it publishes on a later turn through
`setSelf`, which clears the flag. An effect that settles **synchronously**
publishes by returning, so its value is the one discarded.

Every policy that needs no resolver settles synchronously: `hasPermission`,
`hasRole`, and every composite built from them. `AttributeResolverNone` is the
shipped default. So the common case was:

- the server sends an allow;
- the client evaluates, decides **deny**, and that denial is thrown away;
- the seed stands for the life of the page.

A subject kept a control they no longer qualified for — a client-side
authorization bypass, reachable with no attacker and no misconfiguration beyond
the server's answer having gone out of date. It is a strictly worse instance of
what [ADR-QD-017](./017-stale-decisions-are-not-decisions.md) exists to prevent:
*a stale allow is invisible, and is a grant nobody authorised.*

`Hydration.test.ts` could not see it. Every test there read the registry on the
tick it was built, which asserts a seed is **present** and can never observe
whether it is ever **superseded**.

Note what ADR-QD-017 did *not* catch, because the distinction matters for the
invariant this ADR adds: the bypassed value is not `waiting`. `currentDecision`
returns it, and every consumer in the package is correct by ADR-QD-017's rule.
**ADR-QD-017 guards the flag; this defect never set the flag.**

## Decision

**The seed lives in its own atom, and the decision a consumer reads is a
derivation over both.**

```ts
const combined = Atom.readable((get): DecisionResult => {
  const result = get(computed);
  if (!AsyncResult.isInitial(result)) return result;
  const seeded = get(seed);
  return seeded === undefined ? result : AsyncResult.success(seeded);
});
```

`Initial` is the only state in which this client has never answered for itself.
The moment it has — allow, deny **or failure** — that answer is authoritative and
the seed is spent.

Three consequences of that gate are deliberate:

- **A failure is not covered by a seed.** An attribute-store outage on the client
  surfaces as a failure, not as the server's stale allow. Masking it would be
  [INV-QD-006](../invariants.md) in reverse.
- **A re-check does not fall back.** After an invalidation the result is
  `Success(previous, waiting: true)` — not `Initial` — so the seed stays spent.
  Falling back there would resurrect something older than the value being
  re-checked.
- **A seed does not survive its own node.** The seed atom is an ordinary state
  atom, so when the last consumer unmounts and the node is collected, a remount
  reads `undefined` and the client simply decides. Nothing re-seeds.

`hydrateDecisions` writes to the seed atom, found through a package-internal
lookup that is deliberately out of the barrel: a consumer able to reach a seed atom
could write an authorization decision straight into the registry, past both the
subject check and the evaluator.

> **Amended in CCR-QD-156 ([ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md)).**
> That lookup was `HydrationSeed.ts`, a module-scope `WeakMap` keyed on the atom
> set's object identity, and it is gone. The seed atoms and the precedence rule
> now live in `HydrationEngine.ts` (`makeSeededQuestion`), and the capability to
> seed is a closure the atom set owns: `QadiAtoms.hydrate`, built inside
> `makeQadiAtoms` over its own families, which `hydrateDecisions` delegates to.
> ADR-QD-039's real requirement was that no consumer can *reach* a seed atom, and
> a closure meets it — the atoms are unreachable by reflection or import, with no
> symbol-keyed property to enumerate. What the side table added beyond that was
> a failure mode: a spread copy of an atom set, whose decision atoms are the real
> ones, was refused whole as `UnregisteredAtoms`. That was a property of the
> keying, not a defence of anything, and it is removed rather than reported.

> **Amended 2026-11-12 (CCR-QD-427, [ADR-QD-149](./149-a-seed-is-held-by-its-question.md)).**
> The seed no longer lives in a seed atom a registry may drop. Its question's handle holds it, and
> a registry reaches it through a grant node `hydrate` gave that registry, so the third
> consequence above ("A seed does not survive its own node") no longer holds: a seed now outlasts a
> registry's removal of an idle node and lasts until this client answers or the question's row is
> forgotten. The requirement that no consumer can reach a seed holds, and the precedence is still
> a property of the derivation: `Initial` is the only state the seed covers, in flight or not, and
> a re-check after an invalidation is `Success(previous, waiting)` and never falls back.

> **Amended (2026-11-28, [ADR-QD-217](./217-a-seed-is-read-only-by-its-own-subject.md), CCR-QD-496).**
> A seed covers an `Initial` result only while its registry's subject is the seed's subject id or has never
> been defined. A subject that is another, or a defined subject that leaves, spends the seed for that registry,
> and it is never read there again. That a seed is not an authority, and that the client's answer supersedes it,
> are unchanged.

## Alternatives considered

**Force the evaluation onto a later turn when a seed is present**, so the
synchronous case takes the asynchronous path and the seed is displayed for
exactly one frame before being replaced. This preserves ADR-QD-028's observable
behaviour completely. Rejected: it buys that fidelity with a scheduler-timing
dependency in the one code path where being wrong is a grant, and it costs a
re-render per hydrated policy. Correctness here should not rest on when an effect
happens to settle — which is precisely the property that failed.

**Clear the seed once consumed.** Unnecessary: the seed atom's lifetime already
does it, and a write during a derivation is a worse thing to own.

**Seed `waiting: true`.** Makes the seed invisible to `currentDecision`, which
deletes the feature ADR-QD-028 exists for, and does not fix the discard.

## Consequences

- (+) The bypass is closed, and closed by construction rather than by timing.
  Precedence between the server's answer and the client's is now written down in
  one expression.
- (+) The rule generalises past hydration: *a seeded value is a first-paint
  cover, never an authority.*
- (–) **This narrows ADR-QD-028's second stated benefit.** BEH-QD-148 required a
  hydrated decision to keep the server's `evaluationId`, "because correlating a
  client-side decision with a server-side log entry is the one thing an
  identifier is for". That still holds of the payload and of the seeded decision,
  but for a synchronously-evaluated policy the client answers on the first read,
  so a consumer never observes the seed and reads its own id. This is the honest
  outcome — the decision on screen is the one this client made, and reporting the
  server's id for it would be a lie — but it is a narrowing, and BEH-QD-148 is
  amended to say where the guarantee applies.
- (–) There are now two atoms per question instead of one. They are created
  together and keyed together, so nothing a consumer touches changes shape.

> **Note (2026-11-26, ADR-QD-204, CCR-QD-483).** `hydrateDecisions` is declared in
> `HydrationEngine.ts`, a part-public module: the barrel names an exact list of its names, those are public
> (the two entry points and the payload and option types, and `InitialValues`, `HydrationMismatch` and
> `HydrationMismatchReporter` through the re-exports of `QadiProvider.tsx` and `QadiAtoms.ts`), and every name
> it does not list is package-private. It takes any value with a `hydrate` method of `QadiAtoms`'s signature. The capability to seed is still a closure
> the atom set owns, and a seed is still not an authority ([ADR-QD-204](204-named-barrels-and-visibility-only-files-folded-away.md)).

## Amendment (2026-12-02, ADR-QD-225, CCR-QD-505)

The closure lookup takes one question, `(question: AskedQuestion) => SeedSlot`, where it took a policy and a resource
([ADR-QD-225](./225-the-hydration-planner-returns-seeds-it-does-not-plant-them.md)). Who builds it (`QadiAtoms.hydrate`, the one place) and what it can reach (the book's `open` and nothing wider) are
unchanged, and so is the guarantee this record decides: a seed is not an authority, and the atom set alone holds the capability to seed.

## Amendment (2026-12-03, [ADR-QD-228](./228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), CCR-QD-509)

A seed stays no authority: it reads as a decision only for its own subject key while a result waits, and a seed with no key, or read with no current key, reads `Pending`.
