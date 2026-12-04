# ADR-QD-217 — A seed is read only by its own subject

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-217                                   |
> | Revision       | 1.9                                            |
> | Effective Date | 2026-11-28                                     |
> | Status         | Accepted — amends ADR-QD-039 and ADR-QD-149    |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.9 (2026-12-03): note: the seed's subject key is a second, per-seed guard; the per-registry rule is unchanged (ADR-QD-228, CCR-QD-509)<br>1.8 (2026-12-02): dated note: (c)'s split re-checked and kept (CCR-QD-506)<br>1.7 (2026-11-28): dated note: the record of the subjects held is the registry's, shared by every atom set in it (CCR-QD-496)<br>1.6 (2026-11-28): dated note amended: an atom-set swap keeps the rule; every commit writes every carried atom set (CCR-QD-496)<br>1.5 (2026-11-28): dated note: the gap's code review; one initial value for the subject atom, a sign-out after a reset is a departure, the residual is pinned, and an atom-set swap is not yet seen (CCR-QD-496)<br>1.4 (2026-11-28): the gap's measured mutation close (CCR-QD-496)<br>1.3 (2026-11-28): dated note: the literal rule; a per-registry record of the subjects a registry has held spends the seed whether or not its question was read (CCR-QD-496)<br>1.2 (2026-11-28): dated note: a spend is what a read of the question sees; a change made and undone while nothing reads it is not seen (CCR-QD-496)<br>1.1 (2026-11-28): links BEH-QD-845, INV-QD-022 and INV-QD-317; the measured mutation close (CCR-QD-496)<br>1.0 (2026-11-28): born (CCR-QD-496)            |

---

## Context

A seed is one server decision made for one subject id (`SeededDecision.ts`: each seed carries the `subjectId` it was
made for). `hydrate` checks the payload's subject id against the subject passed to it (`HydrationEngine.ts:646`) and builds
every seed with that id. After that, nothing compares a seed with the subject the registry actually holds.
`SeededQuestion.ts`'s `read` serves the seed whenever the computed result is `Initial` and this registry's client has not
answered; it reads the computation, never the subject. The computation returns `Effect.never` while the subject is
`undefined`, so its result stays `Initial` for good. The registry's one piece of per-registry state is a flag set only by
the client's first answer of its own.

Each of the following was probed on the base, through a real `Atom.runtime` whose `AttributeResolver` never answers, a seed
for subject `x` (an allow) and the policy `hasAttribute("standing", eq(literal("good")))`. In each, `read` returned the
seed, an allow for a subject that is no longer, or never was, the one asking:

- the subject is X with the check pending, then becomes Y (the seed is served before and after);
- the subject is X with the check pending, then becomes `undefined` (the seed is served right after, and after a real turn:
  it stays up for good);
- the subject is `undefined` from mount, then becomes Y (the seed is served after Y arrives);
- the subject is X, then Y, then X (the seed is served throughout, and nothing spends it, so "never comes back" is vacuous);
- the subject is Y from mount with an X seed (the seed is served);
- a provider whose `subject` is Y, given `initialValues` hydrated for X, renders the allow.

A seed is not an authority ([ADR-QD-039](./039-a-seed-is-not-an-authority.md)): it covers `Initial` and nothing else, and
every doubt spends it. A seed made for another subject is the largest doubt there is, and it was the one nothing checked.

## Decision

**(a) Where the rule lives.** In `read`, and only there. It is the one place that holds both the registry's subject and this
registry's seed. `hydrate` cannot hold it: it sees a subject passed as an argument, never a provider's, and a provider's
subject moves after `hydrate` has run. The rule runs on every build of `read`, before the existing `Initial` branch.

**(b) Subjects compare by id.** The registry's subject id against the seed's `subjectId`. The payload withholds the rest of
the subject, so there is nothing to compare structurally against, and `hydrate`'s own check is by id: one rule, one
comparison. `subjectEquivalence` stays the subject atom's equality. It decides whether the computation re-runs, not whose
seed this is. A same-id subject whose roles or attributes changed keeps the seed until its own first answer: that is the
first-paint cover of BEH-QD-151 and the subject atom already re-runs the computation for it, so the client's answer
supersedes the seed as soon as it exists (INV-QD-028).

**(c) The standing.** A seed's standing in a registry is a closed union:

| Standing    | Meaning                                                              |
| ----------- | -------------------------------------------------------------------- |
| `Unclaimed` | no defined subject has been seen in this registry yet                |
| `Held`      | the last defined subject seen in this registry is the seed's         |
| `Spent`     | the seed is spent in this registry, and nothing brings it back       |

One step takes the standing, the registry's subject id (or `undefined`), whether this registry holds a seed and its
`subjectId`, and whether the question is `answered` (the computed result is not `Initial`), and returns the next standing and
whether the step announces a re-check. The subject is checked before the answer (e):

| Standing              | Subject                                        | Answered | Next        | Announces |
| --------------------- | ---------------------------------------------- | -------- | ----------- | --------- |
| `Spent`               | any                                            | any      | `Spent`     | no        |
| `Unclaimed` / `Held`  | defined, its id differs from the seed's        | any      | `Spent`     | no        |
| `Held`                | `undefined`                                    | any      | `Spent`     | no        |
| `Unclaimed` / `Held`  | the seed's id, or `undefined` while `Unclaimed` | yes      | `Spent`     | yes       |
| `Unclaimed` / `Held`  | the seed's id                                  | no       | `Held`      | no        |
| `Unclaimed`           | `undefined`                                    | no       | `Unclaimed` | no        |

With no seed in this registry the only move is an answer to `Spent`, with no announcement: that keeps "a grant given after
the client has answered is never read". The seed is served exactly when the next standing is not `Spent` and the result is
`Initial`. Without the `Unclaimed` and `Held` split, "spend when the subject is `undefined`" would spend every seed under
`subject={undefined}` from mount and take away the first frame the seed exists for; only a defined subject that leaves
spends it.

The step lives in a package-private `packages/react/src/SeedStanding.ts` and is dispatched by a table indexed by the
standing (`Record<SeedStanding, …>`): a key the code itself wrote, so a missing row is a compile error and no fail-closed
row is needed. That is AGENTS.md §5a's third dispatch form (CCR-QD-458; `SharedComputation.ts`'s `afterReset` and
`afterLastLeave` are the precedent). The file holds no `AsyncResult` token (`answered` is a boolean `read` already derives),
so `DECISION_READ_BUDGET` is unchanged. It is not exported from the barrel.

Rejected: a second boolean `spent` beside the announcement flag (two booleans allow four states where three exist, and
"announced" was only ever "spent by an answer"), and a `Data.TaggedEnum` (nothing carries a payload, and a literal union is
what `outcomeOf`'s siblings use).

**(d) The subscribed read, and the diamond's second rebuild.** `read` reads the subject atom with a subscribed `get`, and
`get.addFinalizer(live())` stays the first statement, so a question is still counted live before its subject is read. The
non-subscribing one-shot read (`Atom.ts:183`, `get.once`) was probed and is not enough: it closes "the subject is Y from mount"
and the provider case, and leaves "another subject while pending" open, because the computation rebuilds from `Initial` to an
equal `Initial` and so does not notify `read` (`AtomRegistry.ts:1007-1020`, `:1036-1050`). With the direct dependency `read`
depends on the subject twice over, directly and through the computation, and the registry rebuilds a valid child once per
changed parent (`affectedBy`, `AtomRegistry.ts:1058-1063`, answers `true` for a valid node): one extra rebuild of `read` per
subject change, never per evaluation. The probe of this variant passed every other test of the React suite (713 of 714) and
every render-sequence test of `QadiProvider.test.tsx` unchanged.

One existing expectation moves, and the owner approved moving it on 2026-11-28 (asked once, answering "Amend the test"):
`SeededQuestion.test.ts`'s "counts the question live before its computation reads the subject, once per computation" expected
`["live", "release", "live after subject"]` and now expects `["live", "release", "live after subject", "release", "live after subject"]`.
Its subject, that a question is counted live before the subject is read, still holds, and the liveness count stays balanced
(each `live` has its `release`). No render sequence moves. The non-subscribing variant that kept the old expectation green
left the defect open, and no third design was found that closes both.

**(e) The subject is checked before the answer.** A policy that needs no resolver answers in the same build as a subject
change. If the answer were checked first, a change from X to Y would announce a re-check that compares X's seed with Y's
decision: a false mismatch, counted in `qadi_hydration_mismatches_total` and reported through `onHydrationMismatch`. On the
base it is announced. Checking the subject first spends the seed with no announcement, so the events stay true.

**(f) Per registry, and a recycle.** The state stays in the per-registry `WeakMap` and its value changes from an announcement
flag to the seed's standing, starting `Unclaimed`; two providers over one atom set each get their own first answer, as
before. A recycle is `reset` on the same registry object ([ADR-QD-195](./195-a-providers-registry-has-one-owner-for-its-lifetime.md),
[ADR-QD-199](./199-a-providers-registry-lifetime-has-a-react-free-owner.md)): it clears every node, the grant node with it
(`AtomRegistry.ts:727-738`), and re-applies no `initialValues`, so after any recycle the registry finds no seed. The
`WeakMap` key is the same object, so the standing survives, and `Spent` stays `Spent`. A new registry starts `Unclaimed` and
holds only the grants it was built with ([ADR-QD-149](./149-a-seed-is-held-by-its-question.md)); a host passing an X payload
to a provider whose subject is Y has the seed spent on that registry's first read. Nothing clears `Spent`, so there is no code
path that could bring a spent seed back.

**(g) Spent silently.** No new `HydrationEvent` variant and no new metric. `Rechecked` and `qadi_hydration_rechecks_total`
mean this client re-answered its own seed, which Y's answer is not, so it is neither counted nor compared. (e) makes the
existing events true where they could lie. A seed counted by `qadi_hydration_seeded_total` and never re-checked is already
normal (a seeded question no gate mounts), so no metric reads wrongly. A new variant would need a new `@qadi/core` metric, a
row in the metric table and a reporter, for an observation nobody asked for.

**(h) `hydrate` is unchanged.** No provider argument and no signature change. `initialValues` are opaque by design (ADR-QD-039,
ADR-QD-149) and the subject is not part of them. The provider seeds its subject when it builds its registry
(`RegistryOwner.ts:62-64`), so the first `read` of a seeded question already holds the provider's subject and (c) spends a
foreign seed before anything renders it. Binding a provider's subject into `hydrateDecisions` was rejected: a public signature
change with no gain over (c), and it would still need the `read` rule for every later subject change.

**(i) Tests, mutation, no bench.** The regressions are written at the atom-graph level in `SeededQuestion.test.ts`, through
`makeSeededQuestion` with a real `Atom.runtime` whose resolver never answers (it builds no port error, so `PORT_DOUBLE_BUDGET`
is untouched), on the base first, each failing text recorded. `SeedStanding.test.ts` is an exhaustive table test, one row per
cell and the no-seed rows, with a property that once `Spent` the standing is `Spent` and nothing is announced after it.
`QadiProvider.seed.test.tsx` shows end to end that a provider whose subject is Y, given an X payload, renders the pending node
and never the allow, and that a provider mounted for X shows the seed, then never again after its subject moves to Y and back.
`SeedStanding.ts` joins `stryker.react.mjs`'s mutate list with a floor of no surviving and no uncovered mutant. `SeededQuestion.ts`
stays out of that list (the gate mutates what decides, and the deciding now lives in `SeedStanding.ts`) and its score is
measured at the base and at the close with the same invocation, and may not fall. There is no bench: `@qadi/react` has none,
and the added work per build of `read` is one registry read of a kept-alive atom, one `getNodes().get` and one table lookup,
constant and not per policy node.

> **Measured 2026-11-28 (CCR-QD-496).** `SeededQuestion.ts`, mutated alone with one invocation at the base and at the close:
> 91.94 at the base (57 killed, 5 survived) and 93.55 at the close (58 killed, 4 survived), so its score did not fall. `SeedStanding.ts`,
> mutated alone at the close: 29 mutants, 29 killed, none survived and none uncovered, a score of 100.

**(j) Effect-native check.** The installed `effect` was read for a module that does this before one was written:

| Module | Where | Why it does not fit |
| ------ | ----- | ------------------- |
| `Hydration.dehydrate` | `effect/reactivity/Hydration.ts:94` | Carries no subject and decodes nothing untrusted; it serialises atoms, so it cannot hold a rule about whose seed a registry may read. |
| `Hydration.hydrate` | `effect/reactivity/Hydration.ts:166` | The same: it writes values into a registry, with no subject, and the payload's own check is `hydrate`'s in `HydrationEngine.ts`, which cannot see a provider's subject (ADR-QD-039). |
| `Atom.once` (`get.once`) | `Atom.ts:183` | The effect-native non-subscribing read; probed in (d) and it leaves "another subject while pending" open, because `read` is then never rebuilt by a subject change the computation answers with an equal `Initial`. |
| `AtomRegistry.reset` | `AtomRegistry.ts:727-738` | Read for (f): it clears nodes and re-applies no initial values, which is what makes `Spent` permanent across a recycle with no code of its own. |
| `AtomRegistry` `affectedBy` | `AtomRegistry.ts:1058-1063` | Read for (d): the reason the direct dependency costs one extra rebuild per change, which the one moved expectation records. |
| `Match` | `effect/Match` | The rule is a three-state transition over plain values: `Match.value` rebuilds per call, and a hoisted matcher adds a closure for three rows. A `Record` indexed by the standing is the house form for a key the code wrote (§5a). |

## Alternatives rejected

- **The rule in `hydrate`.** It cannot see a provider's subject, and a subject moves after it has run.
- **Comparing with `subjectEquivalence`.** The payload withholds all but the id, so there is nothing to compare with, and the
  equality it states decides a re-run, not whose seed this is.
- **The non-subscribing read (`get.once`).** Probed and insufficient (d).
- **Checking the answer before the subject.** A false mismatch in the metric and the reporter (e).
- **A second boolean beside the flag, or a tagged enum.** (c).
- **A new `HydrationEvent` for a seed spent by a subject change.** Not asked for, and it would move a `@qadi/core` metric
  and its table (g).
- **Binding a provider into `hydrateDecisions`.** (h).

## Consequences

- A seed is never read by another subject, never after its own subject leaves, and never again once spent; a subject unknown
  from mount still sees the seed, until the client answers.
- A same-id subject whose roles or attributes changed still sees the seed until its own first answer (b); narrowing that needs
  the seed to carry more than an id, which the payload withholds on purpose.
- One liveness-order pin moves (d); no render sequence does.
- `@qadi/react` takes a patch release. No export changes, so `spec/overview.md` and the API-surface and packed-install gates
  see nothing; no budget table moves.
- Out of scope, and stated: the render in which a provider's `subject` prop has changed and the registry still holds the old
  subject (the next change's), a seed-withdrawn event and a React bench.

> **Amended 2026-11-28 (CCR-QD-496).** "Never again once spent" is stated for what a read of the question
> sees. The standing is stepped when the question's reader is built, and the reader is removed one
> macrotask after its last gate unmounts, so a subject change made and undone while nothing reads the
> question (X to Y to X, or X to signed out to X, with no gate mounted for it) is not seen. On remount the
> standing is still `Held` and X's own seed covers X's first frames again, exactly as on a fresh mount. That
> is not a cross-subject leak: whenever the reader is built the current subject is checked first, so another
> subject, or a registry with no subject after one was seen, never reads the seed. The precise rule: a seed
> is spent when a read of its question sees another subject, a sign-out or this client's own answer, and a
> spent seed never comes back; a change made and undone while nothing reads that question is not seen, so the
> original subject's own seed may cover its first frames again, and no other subject can ever read it.
> Closing the gap needs a per-question subscription or a registry-side event, and was judged not worth the
> machinery for a same-id stale cover that the client's own first answer supersedes. Pinned by the
> "stepped when its question is read" describe in `SeededQuestion.test.ts`.

> **Amended 2026-11-28, the literal rule (CCR-QD-496).** This note supersedes the one above, which stays as history. The owner
> decided, asked once and answering "Make it literal": a seed is spent in a registry once that registry has held a subject with
> another id, or a defined subject has left it, **whether or not anything read the seed's question at the time**. A spent seed
> never comes back: not when the first subject returns, not through a recycle, not through a refresh. X to Y to X and X to
> signed out to X spend the seed with a gate mounted and with none.
>
> **The record.** What a registry has held is a closed union, `SubjectsHeld`: `None`, `One` (an id) and `Changed` (a second id
> seen, or a defined subject left). The subject atom keeps it (`SubjectAtom.ts`, `makeSubjectAtom`), eagerly, with no reader of
> any question needed: its write folds the previous and the next subject (every `registry.set`, which every provider commit and
> recycle makes), and its build folds the value it returns (the first read of a registry's initial subject). The record is a
> `WeakMap` keyed by the registry and owned by the atom set, so `reset`, which clears every node, does not clear it, and the
> registry's collection does. The write context carries no registry, so the subject is a kept-alive atom whose value is its own
> registry: the build reads `AtomContext.registry` and hands the write one.
>
> **The fold.** `Changed` absorbs everything. A defined previous subject followed by `undefined` is `Changed`. Otherwise the
> previous and then the next id are learned, where learning `undefined` keeps the record, learning an id into `None` is `One` of
> it, the same id keeps `One`, and another id is `Changed`. A record spends a seed made for id S when it is `Changed`, or `One`
> of an id other than S. The fold is a `Match.tagsExhaustive` over the record's tag (AGENTS.md section 5a), built once at module
> scope: it runs per subject write, not per policy node.
>
> **Where `read` consults it.** After its subscribed subject read and before the standing's table. A record that spends the seed
> spends it silently (no event and no count, as in (g)); otherwise the table steps exactly as (c) and (d) say. A question with no
> seed is stepped by the table alone, so a seed granted later for the subject the registry holds still covers.
>
> **A refresh keeps the subject.** The subject atom's build returns its own last value, so `registry.refresh(atoms.subject)`
> keeps the subject whether or not anything has read the node. A refresh that reset the subject would be a sign-out no write
> announced, and it would also be a way to spend or to keep a seed the record never saw. The equality the atom compares with is
> `subjectEquivalence` lifted over `Option` (`Equivalence.mapInput(Option.makeEquivalence(subjectEquivalence),
> Option.fromUndefinedOr)`): the same relation as before, with the hand-written `undefined` guards, which were equivalent
> mutants, gone.
>
> **The residual, stated and not pinned.** A subject a registry was built with (`initialValues`) that nothing reads or writes
> before a `reset` is never recorded: `AtomRegistry.make` applies initial values without calling the atom's write, and the only
> reset-time hook, `onNodeRemoved`, is a single public slot that belongs to the host or to devtools. No provider takes this path:
> every provider commit writes the subject.
>
> **Rejected.** A per-question subscription: the reader is removed when nothing reads the question, and holding it alive keeps
> the computing atom running for every question ever asked. A registry-side event: the single `onNodeAdded` and `onNodeRemoved`
> slots are not this library's to take.
>
> **What was checked and used** (the installed `effect`, read before the design was written):
>
> | Module | Where | Use |
> | ------ | ----- | --- |
> | `Atom.writable` | `effect/reactivity/Atom.ts:420` | The subject atom, so a write folds the record. |
> | `AtomContext.self` and `AtomContext.registry` | `Atom.ts:174-205` | The build reads its own last value and hands the write its registry. |
> | `WriteContext` | `Atom.ts:215` | Carries no registry, which is why the registry travels as the atom's value. |
> | `Atom.readable` | `Atom.ts:401` | Considered for the record's own atom and not used: a record in an atom is a node `reset` clears. |
> | `Atom.keepAlive` | `Atom.ts:1747` | The subject stays built, so its write is always the one that folds. |
> | `Atom.withEquality` | `Atom.ts:1843` | The relation above, unchanged in meaning. |
> | `AtomRegistry.reset` | `AtomRegistry.ts:727` | Clears every node and the record outlives it: the reason the record is a `WeakMap`. |
> | `initialValues` through `setInitialValue` | `AtomRegistry.ts:505`, `:953` | Applied without the write: the residual. |
> | `onNodeAdded` and `onNodeRemoved` | `AtomRegistry.ts:479-480` | Single public slots: rejected as a hook. |
> | `Equivalence.mapInput` | `effect/Equivalence.ts:591` | Lifts the subject relation over `Option`. |
> | `Option.makeEquivalence` | `effect/Option.ts:3719` | The same, one level down. |
> | `Option.fromUndefinedOr` and `Option.getOrUndefined` | `Option.ts:1140`, `:1279` | The two directions between a subject and an `Option`. |
> | `Match.tagsExhaustive` | `effect/Match` | The fold, and the table of what spends a seed: a missing tag is a compile error. |
> | `Data.taggedEnum` | `effect/Data` | Considered and not used: the record is compared by tag and id only, so structural equality is not needed. |
>
> **What moves.** One existing expectation, owner-approved: the row of `SeededQuestion.test.ts` that pinned the narrowed reading
> now asserts the seed is spent, and its describe is retitled "a seed is spent by every subject its registry has held, whether or
> not its question was read at the time". The provider describe "a seed is never shown again once its provider's subject has
> changed, whether or not a gate was reading it" pins the rule through a provider.

> **Measured 2026-11-28, the gap (CCR-QD-496).** One Stryker run per file, each with `pnpm exec stryker run stryker.react.mjs
> --ignorePatterns .claude --mutate <file> < /dev/null`, the invocation the phase's mutation script names. `SeededQuestion.ts`: 93.55 at
> the gap close (58 killed, 4 survived), a tie with its phase close of 93.55; the four survivors are the phase close's own and none
> is on a line the gap added or changed. `QadiAtoms.ts`: 100 at the gap close (25 killed, none survived) against 89.47 at the gap base
> (34 killed, 4 survived, 1 ignored), the four survivors having been the hand-written `undefined` guards the record's `Option`
> equivalence removed. The floor of `SeedStanding.ts` and `SubjectAtom.ts`, mutated together at the gap close: 74 killed, 0 timed
> out, 0 survived, 0 without coverage and 25 ignored (`SeedStanding.ts` 61 killed and 25 ignored, `SubjectAtom.ts` 13 killed), a
> score of 100 for each. No Stryker disable comment was added. `SubjectAtom.ts` joined `stryker.react.mjs`'s mutate list, so the
> permanent react mutation gate reaches it.

> **Amended 2026-11-28, the gap's code review (CCR-QD-496).** Corrections to the literal rule's note above, which stays as
> history, and one path the record does not yet see.
>
> **A read records the initial subject only when the node was given one value.** The note above says the build folds the
> value it returns at "the first read of a registry's initial subject". That holds for a node given one initial value: its
> first read builds it. A registry given two entries for the subject atom marks the node valid at the second
> (`setInitialValue`, `AtomRegistry.ts:953`), with no build, so a read records nothing and the subject is recorded at the
> node's first write. `makeRegistryOwner` now gives its registry exactly one entry for the seed atom set's subject atom: the
> host's last entry for it when the host gives one, `seed.subject` otherwise, then every other host entry in order. Pinned by
> `RegistryOwner.test.ts` RO17 and RO18 and by `SubjectAtom.test.ts`'s "a registry given two initial subjects is not built by
> a read, and records the last at its first write".
>
> **A sign-out written over a node a reset emptied is a departure.** The write folded the node's current value as the
> previous subject, and after a `reset` that is a fresh node's `undefined`, so X, a `reset`, signed out and X again kept X's
> seed. When the node reads `undefined`, the write now takes the record's one id as the previous subject. The pure fold in
> `SeedStanding.ts` is unchanged. Pinned by `SubjectAtom.test.ts`'s "a sign-out written over a node a reset emptied is a
> change" and `SeededQuestion.test.ts`'s "a sign-out written after a reset spends the seed given again after it".
>
> **The residual is pinned.** The note above calls it "stated and not pinned"; `SubjectAtom.test.ts`'s "an initial subject is
> recorded at its first read, not before" pins it, asserting the record is `None` straight after `AtomRegistry.make` and `One`
> after the first read. The residual is now: a subject a registry was built with that nothing reads or writes before a
> `reset` is never recorded, and neither is one given as a second entry for the subject atom that nothing writes before a
> `reset`. No provider takes either path: the provider gives one entry, and every provider commit writes the subject.
>
> **Every write path folds.** `registry.update`, `registry.modify` and a change undone inside one `Atom.batch` go through the
> atom's write; `SubjectAtom.test.ts` pins all three. Writing a derived copy of the subject atom (`Atom.keepAlive`,
> `withLabel` or `withEquality` over `atoms.subject`) folds this atom set's record while the original node keeps its value,
> so it spends seeds for a subject the questions never saw change; that fails closed and is left as it is.
>
> **A swap of the provider's atom set (amended the same day).** The record is per atom set, so a provider whose `atoms`
> prop goes from one atom set to another and back would serve the first set's seed again after the registry held another
> subject while the second set was committed. `makeRegistryOwner` keeps every atom set its registry has carried, and each
> commit writes the subject to all of them, the committed set first. A recycle keeps the records, so it still writes back
> only the latest set's subject, and `RegistryOwner.test.ts` RO10 is unchanged. RO19 pins the swap (it fails without the
> change), RO20 is its control, and RO21 and RO22 pin which sets are carried; `RegistryOwner.ts` mutated alone: 30 killed,
> none survived. An atom-set swap is still reported as `atomsReplaced`.
>
> **Measured.** No existing expectation moved. `SeedStanding.ts` and `SubjectAtom.ts`, mutated together: 75 killed, 0
> survived, 0 without coverage and 27 ignored (`SubjectAtom.ts` 14 killed and 2 ignored, the module-scope match of the
> record's one id). `RegistryOwner.ts`, mutated alone: 28 killed, a score of 100. No Stryker disable comment was added.

> **Amended 2026-11-28, the record is the registry's (CCR-QD-496).** Re-verification found a path the note above leaves
> open: a provider built with one atom set and given initial values hydrated through another, which it never carried until a
> later commit, served the second set's seed for X after the registry had held X, then Y, then X through the first. The
> record was kept per atom set, and the second set's record had seen nothing. By the owner's decision of 2026-11-28, asked
> once and answering "Key on the registry", the record is now one `WeakMap` keyed by the registry at `SubjectAtom.ts`'s
> module scope, shared by every atom set in that registry, which is what "a per-registry record" said from the 1.3 note on.
> Two atom sets in one registry that hold different subjects now spend each other's seeds, which fails closed. The record is
> not an atom, so `makeRegistryOwner` still writes every carried atom set on each commit: that write is what makes a
> question a set read before a swap read again (RO19 fails without it). The sets are written in the order they were first
> carried, not "the committed set first" as the swap paragraph above says. The one flipped row, with the owner's approval:
> `SubjectAtom.test.ts`'s "two atom sets on one registry keep two records" is now "... share one record", and its last
> assertion moved from `One` to `Changed`. Added: `SubjectAtom.test.ts`'s "an atom set that never wrote reads the record its
> registry's other set kept", `RegistryOwner.test.ts` RO23 (the path, red before the change), RO24 (its control) and RO25
> (the build's atom set is carried before a first commit to another set, which the shared record left to the write alone).
> No other expectation moved. Mutation: `SeedStanding.ts` and `SubjectAtom.ts` together 74 killed, 0 survived, 0 without
> coverage (`SeedStanding.ts` 61, `SubjectAtom.ts` 13); `RegistryOwner.ts` alone: 30 killed, 0 survived (one survivor at first, the seed set carried from the build, which RO25 kills). No Stryker disable comment was added.

> **Amended 2026-12-02 (ADR-QD-226, CCR-QD-506).** (c)'s split re-checked against the record in
> [ADR-QD-226](./226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md) and kept; the residual of note 1.5 is now pinned
> by the probe.

> **Amended (2026-12-03, [ADR-QD-228](./228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md), CCR-QD-509.** The per-registry standing rule is unchanged. The seed's `subjectKey` is a second, per-seed guard in `outcomeOf`: a waiting seed reads as its verdict only for the key it carries.

---

_Related: [ADR-QD-039](./039-a-seed-is-not-an-authority.md) · [ADR-QD-149](./149-a-seed-is-held-by-its-question.md) · [ADR-QD-155](./155-a-seeded-question-owns-its-computing-atom.md) · [ADR-QD-195](./195-a-providers-registry-has-one-owner-for-its-lifetime.md) · [ADR-QD-199](./199-a-providers-registry-lifetime-has-a-react-free-owner.md) · [CCR-QD-496](../README.md) · [INV-QD-022](../invariants.md#inv-qd-022-a-hydrated-decision-belongs-to-the-subject-that-hydrates-it-and-is-read-only-by-that-subject) · INV-QD-028 · [INV-QD-317](../invariants.md#inv-qd-317-a-seed-outlives-a-registrys-idle-removal-but-never-the-clients-answer-or-its-questions-row) · [BEH-QD-845](../behaviors/19-hydration.md#beh-qd-845-a-seed-is-spent-when-its-registrys-subject-is-another-or-leaves) · BEH-QD-151 · BEH-QD-517_
