# ADR-QD-218 — A pending subject change reads as a re-check

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-218                                                       |
> | Revision       | 1.6                                                                |
> | Effective Date | 2026-11-28                                                         |
> | Status         | Accepted — amends ADR-QD-017, ADR-QD-093 and ADR-QD-195           |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.6 (2026-12-03): note: a held seed reads Pending while a subject change is pending (ADR-QD-228, CCR-QD-509)<br>1.5 (2026-11-28): SubjectAtom.ts is named as changed only by exporting its subject equality; the no-subject read is one atom per atom set<br>1.4 (2026-11-28): the close re-measured after the review fixes: 41 added lines on DecisionOutcome.ts, same scores<br>1.3 (2026-11-28): one subject equality shared with the subject atom, and one never-settling read for no subject (code review)<br>1.2 (2026-11-28): CCR-QD-497 completed: the close measured<br>1.1 (2026-11-28): (f): the suspending reader as shipped, and the rows measured for it (CCR-QD-497)<br>1.0 (2026-11-28): born (CCR-QD-497)                                |

---

## Context

`QadiProvider` writes a changed `subject` prop to its registry in its own effect, after commit, and not in render: writing
it during render was reverted (ticket 34, the newsroom reproduction, where a render-phase write reproducibly hung an
in-flight re-check on a page whose subject never changed). Child effects run before the parent's. So a child that mounts in
the render that changes X to Y reads, in that render, the settled result of the registry's subject, X, and can act on it in
its own effect before the registry holds Y. [BEH-QD-067](../behaviors/09-react.md#beh-qd-067-provider) accepted that window
as one frame, on the ground that the flash is visible and a re-check follows at once.

It was not one frame of a harmless flash. The window reaches every surface that reads a decision: both guards, `useCan`,
`useDecision`, `useProjected`, `usePolicies`, `useQuestions`, `useDecisionSuspense`, and the gate registry's recorded state
(a devtools panel shows the outgoing subject's allow as the current one). It is reached by a gate mounted in the changing
render, by a gate that reads after a reveal (an `<Activity>` shown after a change made while hidden), and under StrictMode's
second render. A child that writes the previous subject's allow into its own state, or fires a request from its effect, has
acted on a grant nobody gave the new subject, and no later re-check takes that back. A decision being re-checked is not a
decision ([ADR-QD-017](./017-stale-decisions-are-not-decisions.md)); here the re-check is certain, because the registry is
about to be told, and the read could not see it.

## Decision

**(a) Pending is a comparison of two subjects.** A subject change is pending while the provider's `subject` prop is not
equivalent to the registry's subject by `subjectEquivalence`, lifted over `Option` as `SubjectAtom.ts`'s `subjectsEqual` lifts it,
the one definition the registry's subject atom is held by as well, so the two cannot disagree: `undefined` equals only `undefined`. The comparison is structural, through `Equal.equals`: never `===`, and never by id alone.
A subject rebuilt each render with equal fields is not pending, and a subject with the same id whose roles or attributes
changed is, because its answers may change and showing the old ones would be the same stale allow.
[ADR-QD-217](./217-a-seed-is-read-only-by-its-own-subject.md) compares by id, and that is a different question: it decides
whose seed a registry may read, from a payload that withholds all but the id; this decides whether the subject moved at all.

**(b) The registry's subject is read in render, subscribed.** `useAtomValue(atoms.subject)` gives the snapshot
`@effect/atom-react` keeps for `useSyncExternalStore`. Nothing is written in render: no registry write and no atom write.
That is ticket 34's reason, and the newsroom e2e (`pnpm example`), its bisected reproduction, must keep passing.

**(c) The asked subject reaches the gates in the gate scope.** The provider holds the subject it was asked for in a ref and
replaces it only when the new prop is not equivalent to the held one. An equal subject rebuilt each render therefore keeps the
gate scope's identity, so it neither reads as pending nor re-renders every gate on every provider render. A render React
discards can leave the ref moved, but the ref holds only what was asked, never what was committed: the next render compares
the held subject against the registry's again, so it cannot read a discarded subject as committed. The public context value
keeps its shape; the asked subject travels in the gate scope (`useGate.ts`'s `GateScope`), which is not public.

**(d) `awaitingSubject` marks a result.** In `DecisionOutcome.ts`, beside `outcomeOf`, `awaitingSubject` takes a decision
result and whether a subject change is pending, and returns the result marked waiting (`AsyncResult.waiting`, which keeps a
failure's cause) while pending. `outcomeOf` therefore reads a marked `Allowed`, `Denied` or `Failed` as `Rechecking`, and a
`Pending` stays `Pending`: the old subject's denial and failure are as invalid as its allow. The call of the constructor is a
counted read of the decision-read gate (`RAW_DECISION_READ` matches `.waiting`, over every line of `packages/*/src`, comments
included), so `DecisionOutcome.ts`'s budget rises from 2 to 3, `awaitingSubject` joins the budget's names, and AGENTS.md §13
names it, all in the same change. The rule it protects holds: the read of a raw result stays in the one file that owns the
rule, and no third file joins the budget. A bare named import of the constructor was rejected, because it would not match the
gate's pattern and would hide a stale-read marker from its own gate.

**(e) Every surface reads the marked result.** The two guards, `useCan`, `useDecision`, `useProjected` (which projects to
`{}` while pending), `usePolicies`, `useQuestions` and the gate registry's recorded `state` all go through `useGates`, which
applies `awaitingSubject` once, to each question's result, before anything derives an outcome from it. The surfaces that hand
back a raw `DecisionResult` hand back the marked one: a raw reader sees `waiting`, the documented not-a-decision signal of
ADR-QD-017, and a reader through `outcomeOf` sees `Rechecking`. There is one rule and it is in one file
([ADR-QD-093](./093-a-decision-is-read-once.md)).

**(f) `useDecisionSuspense` while pending.** It suspends while pending, as a re-checking decision already suspends
([BEH-QD-068](../behaviors/09-react.md#beh-qd-068-hooks-and-components)). Two requirements bind the mechanism, and they pull
against each other. It never returns the previous subject's decision. It never holds a render that only the provider's commit
could release: the commit effect runs only when React commits the render that suspended.

React decides whether it can: a transition whose boundary was already revealed and which suspends again stays on the previous
screen (`shouldRemainOnPreviousScreen` in `react-dom-client.development.js`, and `shellBoundary` is `null` for such a
boundary), and a Suspense boundary above the provider suspends the provider's own commit with it. In both, the provider's
effect never runs while the reader waits for it, and a reader that waits for the registry's subject waits for a write only
its own suspension prevents.

The mechanism, decided at plan time without waiting for a measurement: while a subject change is pending, the reader reads
the decision of its question *asked for the provider's subject*, an evaluation in the atom set's runtime that settles without
the commit. One family, keyed structurally by the question and the subject, is built per provider by `makeSubjectDecisions`
from the atom set's runtime, held in a ref and rebuilt when `atoms.runtime` changes by identity, and handed to the gates in the
gate scope (c). Each of its atoms carries the computing atom's no-subject rule (a subject of `undefined` never answers) and
its decision key's reactivity, and reads no seed: a seed belongs to the registry's subject ([ADR-QD-217](./217-a-seed-is-read-only-by-its-own-subject.md)).

The two requirements are read together as follows. Where React commits the changing render, the reader resolves once the
registry holds the new subject, as every other surface does. Where it cannot commit until the reader resolves (a transition
over a revealed boundary, a boundary above the provider), it resolves with the new subject's own decision, because there the
resolution and settle clauses cannot both hold. The gate registry records the question's state, `Rechecking`, while pending
(e), so in those two cases the registry's entry and the render differ for the one commit before the registry holds the
subject. The rows measured for each case are recorded below, from revision 1.1.

With no subject the reader reads one never-settling atom, held by the family's closure and the same for every question, and not a family entry
per question: a read that never settles is never released, so one per question would hold a node and a key (the resource among them) for every
distinct question asked after a sign-out. A change to no subject still leaves the reader suspended.

> **Amended (2026-11-28).** The family is keyed by the question and a subject only; "released when nothing holds its atom" holds for it, and the
> no-subject read is the one atom that is not released, which is why it is one.

Two providers sharing one atom set each hold a family, so a pending window may evaluate one question twice. That is accepted.

Measured (revision 1.1): each case ran as a test in `packages/react/test/QadiProvider.pending.test.tsx` against the mechanism
as shipped, with the suspending reader's every render logged, and a result of `fail-on-stale` would have meant the reader
returned the previous subject's decision and `hold` that it never resolved.

| Row | Case | Result |
| --- | ---- | ------ |
| s1 | a reader already mounted under a boundary inside the provider, on a plain re-render | pass |
| s2 | a reader mounted in the changing render, with its own boundary | pass |
| s3 | a reader already mounted inside a revealed boundary, the change made in a transition | pass |
| s4 | a reader under a boundary above the provider | pass |
| sign-out | a reader after the subject becomes `undefined`: it stays on its fallback and logs no allow | pass |
| newsroom e2e | `pnpm example`, whose `SuspenseDemo` runs under a server-action user switch (ticket 34's reproduction) | pass, 30 tests |

No row failed on a stale decision and none held, and the reader's suspension and resolution each held as stated above. No
existing test's expectation moved and none of the failing-first expectations written for this change was amended, so no owner decision was
asked for.

**(g) Seeds.** [ADR-QD-217](./217-a-seed-is-read-only-by-its-own-subject.md)'s rule is unchanged. A seeded outcome is
marked like any other result, so no seed shows for the previous subject during the window.

**(h) What does not move.** `useSubject` returns the registry's subject, the one decisions are computed for, unmarked.
`RegistryOwner.ts` and the provider's commit effect are unchanged: the write stays where it is. `SubjectAtom.ts` changes
only by exporting its subject equality, which the pending check and the provider's asked subject share, so the three
cannot disagree on what counts as the same subject.

## Alternatives rejected

- **Moving the subject write into render.** Ticket 34 reverted it. Whether the write can move at all is its own
  investigation, and this decision does not need it: it marks the window instead of closing it at its source.
- **An `===` or id-only comparison.** `===` would read a subject rebuilt equal on every render as pending, flickering every
  gate each render. An id-only comparison would show the previous roles and attributes of a same-id subject, the stale allow
  again.
- **Marking in each surface.** Eight surfaces and the registry would each carry the rule. One rule in one file is the point of
  ADR-QD-093.
- **A bare named import of the constructor.** It would hide a counted read from its own gate (d).
- **Mapping `useSubject`.** Deferred: it returns the subject decisions are computed for, and returning the prop subject while
  pending would answer a different question.
- **For the suspending reader, waiting on the provider's commit.** React keeps the previous screen for a transition over a
  revealed boundary and the commit never runs (f): the render never resolves.
- **For the suspending reader, returning the registry's settled decision.** It answers for the previous subject, the defect.
- **A member of `QadiAtoms` holding the family.** A new public API, outside this decision's boundary.
- **A module-scope family or table.** Module-scope state AGENTS.md §13 keeps out of the package, and one that outlives every
  provider.

## Effect modules checked

The installed `effect` (4.1.2) and `@effect/atom-react` were read for a module that does each of these before code was written.

| Mechanism | Module and place | Used, or why not |
| --------- | ---------------- | ---------------- |
| Marking a result waiting (d) | `AsyncResult.waiting`, `node_modules/effect/src/reactivity/AsyncResult.ts:395` | Used. It keeps a failure's cause, so a marked `Failed` still carries it. |
| Comparing two subjects (a) | `Equivalence.mapInput`, `node_modules/effect/src/Equivalence.ts:591`, and `Option.makeEquivalence`, `node_modules/effect/src/Option.ts:3719` | Used, once, as `SubjectAtom.ts`'s exported `subjectsEqual`: the `Option` lift over `subjectEquivalence`, shared by the subject atom and the pending check. |
| The subscribed read of the registry's subject (b) | `useAtomValue`, `@effect/atom-react` `src/Hooks.ts:187` | Used. |
| The suspending read (f) | `useAtomSuspense`, `@effect/atom-react` `src/Hooks.ts:521`, with its one promise per atom at `:455` | Used, unchanged: the reader keeps `suspendOnWaiting: true`. |
| The asked subject's decision, one atom per question and subject (f) | `Atom.family`, `node_modules/effect/src/reactivity/Atom.ts:1608` (keys compared structurally, values weak) | Used. |
| Its evaluation in the atom set's runtime (f) | the runtime's `atom`, `node_modules/effect/src/reactivity/Atom.ts:751` | Used. |
| Its invalidation by the decision key (f) | `withReactivity`, `node_modules/effect/src/reactivity/Atom.ts:948` | Used, as the computing atom uses it. |
| The no-subject rule, a subject of `undefined` never answers (f) | `Effect.never`, `node_modules/effect/src/Effect.ts:1922` | Used, as the computing atom uses it. |
| Handing the asked subject to the evaluation (f) | `Effect.provideService`, `node_modules/effect/src/Effect.ts:13086` | Used. |
| The family's holder (f) | none | A React ref in the provider. No effect module keeps a value across one component's renders; the family's lifetime is the provider's. |
| The asked subject's holder (c) | none | A React ref in the provider, for the same reason: no effect module has a render lifetime. |

## Consequences

- The window is gone from every surface but `useSubject`: while a subject change is pending, no surface returns the previous
  subject's allow, denial or failure, and the registry's recorded state is `Rechecking`.
- One more counted read of the decision-read gate (`DecisionOutcome.ts`, 2 to 3).
- An equal subject costs one equivalence check per provider render and one per gate group render, and nothing else.
- A suspending reader costs one more evaluation per pending window, for the asked subject, released when nothing holds its atom; the no-subject read is one shared atom per atom set the provider holds and costs nothing per question (a swap of the
  atom set builds a new one, so a reader suspended across the swap keeps one node per swap, never one per question).
- The provider's commit effect and `RegistryOwner.ts` are unchanged, and `SubjectAtom.ts` only exports its equality, so ticket 34's reverted write stays
  reverted and the subject still reaches the registry after commit.
- Where a transition over a revealed boundary or a boundary above the provider is pending, the suspending reader and the
  gate registry's entry differ for one commit (f).
- Measured at the close, with one invocation at the base and at the close: `DecisionOutcome.ts` scored 100 at the base (8
  killed, none survived, 11 ignored) and 100 at the close (9 killed, none survived, 13 ignored), so its score did not fall.
  The 3 mutants on the 41 lines the change added are 1 killed and 2 ignored as static, none survived and none uncovered. No
  test was added to close a survivor and no Stryker disable comment was added. The suspending reader's mechanism is
  `asked-subject-evaluation`; its code (`SeededQuestion.ts`, `useGate.ts`, `QadiProvider.tsx`, `hooks.ts`) is in no file
  `stryker.react.mjs` mutates, so the close measures `DecisionOutcome.ts` alone, and the reader is held by the rows of
  revision 1.1's table.

> **Amended (2026-12-03, [ADR-QD-228](./228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), CCR-QD-509.** While a subject change is pending a held seed reads `Pending`, not `Rechecking`: `awaitingSubject` turns it into a first ask, because it was decided for the previous subject. Every other settled result still reads `Rechecking`.

_Related: [ADR-QD-017](./017-stale-decisions-are-not-decisions.md) · [ADR-QD-093](./093-a-decision-is-read-once.md) · [ADR-QD-195](./195-a-providers-registry-has-one-owner-for-its-lifetime.md) · [ADR-QD-217](./217-a-seed-is-read-only-by-its-own-subject.md) · [BEH-QD-067](../behaviors/09-react.md#beh-qd-067-provider) · [BEH-QD-068](../behaviors/09-react.md#beh-qd-068-hooks-and-components) · [INV-QD-094](../invariants.md#inv-qd-094-a-decision-being-re-checked-or-that-failed-never-reads-as-a-verdict) · [INV-QD-046](../invariants.md#inv-qd-046-instrumentation-never-changes-what-a-guard-renders) · [INV-QD-028](../invariants.md#inv-qd-028-a-seed-never-outlives-the-clients-own-answer)_
