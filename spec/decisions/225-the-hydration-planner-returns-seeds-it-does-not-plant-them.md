# ADR-QD-225 — The hydration planner returns seeds; it does not plant them

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-225                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-02                                                         |
> | Status         | Accepted — amends ADR-QD-206, ADR-QD-149, ADR-QD-212, ADR-QD-039 and ADR-QD-078 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-02): a dated note: what HydrationPlanHasNoEffect.test.ts holds at the head (code review finding WR-01, CCR-QD-505)<br>1.1 (2026-12-02): the close's mutation, coverage and surface (CCR-QD-505)<br>1.0 (2026-12-02): accepted (ARCH-150, CCR-QD-505)                  |

---

## Context

`planHydration` was handed the atom set's seed lookup and, for every verified entry, held the rebuilt seed through it inside
the planning loop. With the library's lookup that one call performed every side effect hydration has: `book.open` admitted a
book entry the first time a question was seen (so `asked()` grew and, past `maxTrackedQuestions`, the book signalled the
atom set's sweep), the book's `build` allocated the question's grant atom, its computing atom and its reader, and `hold`
minted a fresh `SeedGrant` and wrote it into the question's own seed map. Planning the same payload twice therefore planted
two seeds, and the planner's own doc comment ("a plan is not a read") and BEH-QD-803 both said so. The plan's `initialValues`
field was the result of those holds, so the plan golden could see a seed only through a recording lookup double in its test
support.

There was **no live defect**. The planner is package-private and `hydrateWith` calls it once per hydration, so no public path
repeated the effect, and every count, report, seed and question `hydrateDecisions` produced was right. What was wrong is that
[ADR-QD-206](./206-hydration-is-tested-through-its-plan.md) called the planner pure while it planted seeds, and that nothing but
a review kept the next edit from planting more. A test written on the phase base shows it: planning one payload twice left
`asked()` holding the entry's question and the holds as two evaluation ids (`held: ["e1", "e1"]`) where an empty question list
and no holds were expected, and it was the only one of the four new tests that failed there.

## Decision

1. **The planner takes no lookup, and its signature is what makes planning free of effects.** `planHydration(payload, subject)`
   decodes, checks the subject, verifies each entry and rebuilds each seed exactly as before, and where it called the lookup it
   now appends the question and the seed to its result. Every exit keeps its events byte for byte: the three refusals, the
   empty payload's no event, and `Seeded({ count })`, with `count` the number of planned seeds. A planner that still took the
   capability could still use it, so a lazy or read-only parameter would have left the guarantee to review.
2. **A plan is `{ seeds, events }`.** `HydrationPlan` is `{ readonly seeds: ReadonlyArray<PlannedSeed>; readonly events:
   ReadonlyArray<HydrateEvent> }` and `PlannedSeed` is `readonly [question: AskedQuestion, seed: SeededDecision]`, with
   `AskedQuestion` imported as a type from `QuestionBook.ts`, which imports nothing local, so no import cycle can form. Both
   are exported in place from `HydrationEngine.ts` for tests and for declaration emission and kept out of the barrel and the
   `exports` map ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)), as `HydrationPlan` already was. `initialValues` is what
   `hydrateWith` returns, not what a plan holds.
3. **One planned seed per verified entry.** The question is the record `book.open` received before, `{ policy, resource }` of the
   entry, so `asked()` lists the same questions in the same order after `hydrateDecisions`. Two entries for one question stay two
   planned seeds and two holds, and a registry given both pairs keeps the later grant, as before. De-duplicating in the plan
   would lower `qadi_hydration_seeded_total`, a behaviour change this decision does not own.
4. **`hydrateWith` plans, holds every planned seed in plan order, emits, and returns.** In that order: `planHydration(payload,
   subject)`, then `plan.seeds.map(([question, seed]) => seedFor(question).hold(seed))` written in its own body, then
   `emitHydrate`, then the pairs. Every question is open and every seed is held before any count moves or any reporter runs,
   which is the order the plan-then-emit arrangement produced when the holds happened inside the plan. `hydrateWith` is the one
   place hydration opens a question, and the one call of a seed slot's `hold` in the package. It is not the one place any
   question is opened: `atoms.decision` opens questions through the same book too. The opening and holding is not factored into
   a module-scope helper, so "the one place" is one function body, and no declaration sits between `hydrateWith` and its two
   seam calls, which `[hydration-seam-calls]` reads.
5. **The lookup takes the question.** `HydrationSeedLookup` is `(question: AskedQuestion) => SeedSlot`, still declared in
   `SeededQuestion.ts` directly after `SeedSlot` (BEH-QD-832), and `QadiAtoms.hydrate` passes `(question) =>
   book.open(question).seed`. The plan carries the question as one value, the book takes it as one value, and the lookup no longer
   splits it into two arguments to rebuild the record it was given.
6. **The closure and the hop stay.** `QadiAtoms.hydrate` is still the one place the lookup is built, `hydrateWith` is handed the
   lookup and not the atoms, and `hydrateDecisions` still delegates to the target's `hydrate`
   ([ADR-QD-039](./039-a-seed-is-not-an-authority.md), [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md)).
7. **The seam rule holds without an edit, and no hold rule is added.** `HYDRATION_SEAM_BUDGET` stays `HydrationEngine.ts` 8,
   `HydrationEvent.ts` 3 and `SeededQuestion.ts` 2, and AGENTS.md §13's table is unchanged. After decision 1 the planner's
   signature cannot reach a slot and `QadiAtoms.ts` is the only module holding the book, so the type and closure scope hold
   what a text rule on `.hold(` would restate, and such a rule would also count `RegistryOwner`'s unrelated `hold()`.
8. **No planner module.** The planner keeps the codec (`decodeEnvelope`, `decodeEntry`, `decodePolicy`, `entryAgrees`,
   `rebuild`), all module-private, and a planner moved out of `HydrationEngine.ts` would have to export it. That is why
   [ADR-QD-206](./206-hydration-is-tested-through-its-plan.md)'s rejection of a planner module stands now that the planner needs
   no lookup: its reason was the codec as much as the lookup.
9. **No public surface moves, so the change is a patch.** The barrel names the same exports from this module, the `exports` map
   is unchanged, `spec/overview.md` names neither planner, plan type nor lookup, and `dehydrateDecisions` and
   `hydrateDecisions` keep their signatures and behaviour.
10. **A seed's content is asserted on the plan, and `hydrateWith` is driven through a real atom set.** What a seed holds (its
    tag, evaluation id, subject, disclosure, mark, fields, and its question's policy and resource) is the planner's work, so a
    test reads it from `planHydration(payload, subject).seeds`. What `hydrateWith` does (counts, reports, one pair per planned
    seed, the questions it opens) is read from `makeQadiAtoms(…)` through `hydrateDecisions`, `atoms.asked()` and a registry
    built from the returned pairs. The recording lookup double in the test support is deleted, and the only hand-written lookup
    left in any test is the book-backed one of the new `HydrationPlanHasNoEffect.test.ts`, which mirrors the library's own line
    for line. A double that returned `[atom, decision]` made the pair's value the decision, which the real slot never does (it
    returns an opaque grant, [ADR-QD-149](./149-a-seed-is-held-by-its-question.md)), so such tests pinned a shape the library
    does not have.
11. **No bench gate.** Hydration runs once per page, not per evaluation, no ADR carries a re-measure clause for it and
    `packages/react` has no bench. The change replaces one inline call per seed with one pair allocation and one later call,
    and a bench would measure a once-per-page path with no decision attached to its number.

### The owner's answers

Three of these choices change what an existing characterisation or regression test asserts, though no literal expected value
changed, and a pinned assertion is the owner's to move. They were asked once, and answered:

> **OA-1, 2026-12-02:** "Approve (Recommended)". `HydrationConformance.test.ts`'s hydrate side reads its seeds from the plan and
> drives `hydrateWith` through a real atom set; the identity check between a returned pair's value and the decision the lookup
> held is removed, because a real slot's pair holds an opaque grant.

> **OA-2, 2026-12-02:** "Approve (Recommended)". The named `HydrationEngine.test.ts` tests and `HydrationSeedFields.test.ts`'s
> `seedsOf` read seeds from the plan and drive `hydrateWith` through a real atom set; the two pair-atom identity checks and the
> pair-count check are removed.

> **OA-3, 2026-12-02:** "Retitle (Recommended)". The `HydrationPlan.test.ts` row is retitled "an entry's resource is planned with
> its policy", its expected value unchanged, and the plan record's two lookup consistency checks are gone, because neither a
> lookup nor `initialValues` remains on a plan.

No fallback was taken: the file-local recording lookups, and the old row title, were not used.

## Alternatives rejected

- **A lookup parameter called lazily or read-only.** A planner that still takes the capability can still use it; the type, not a
  review, makes planning free of effects.
- **A deferred plan, `(lookup) => InitialValues`.** The effect is postponed, not removed, and a function cannot be compared with
  a literal.
- **Parallel `questions` and `seeds` arrays.** Two lists to keep aligned by index.
- **A `Map` keyed by question.** It would merge two entries for one question, changing `Seeded.count` and the number of holds.
- **Keeping the field name `initialValues`.** The pairs are not initial values until `hydrateWith` holds them.
- **De-duplicating repeated questions in the plan.** A behaviour change with its own count consequence (decision 3).
- **Emit, then hold.** A reporter that reads the atom set (`asked()`, or a sweep it triggers) would see a book without the
  payload's questions.
- **A `holdSeeds` helper.** It makes a second function that opens and holds.
- **A lazy iterable as `initialValues`.** Holds would wait for a provider to build its registry, which moves when `asked()` grows
  and when a sweep can be signalled.
- **Keeping the lookup as `(policy, resource)`.** It restates the book's key at the one call site.
- **Handing `hydrateWith` the book.** The book also has `sweep` and `asked`, a wider capability than
  [ADR-QD-039](./039-a-seed-is-not-an-authority.md)'s "the lookup is a closure capability of the atom set".
- **A `SEED_HOLD_BUDGET`.** Decision 7.
- **A planner module.** Decision 8.
- **A Breaking minor that publishes the plan.** Nothing outside the package needs a plan, and
  [ADR-QD-099](./099-entry-points-are-a-closed-list.md) and [ADR-QD-206](./206-hydration-is-tested-through-its-plan.md) keep it
  package-private.
- **A hydration bench.** Decision 11.
- **Keeping hand-written lookups for `hydrateWith`'s tests.** They pin a pair shape the library never produces (decision 10).

## Effect modules checked

| Module | Name | Verdict |
| ------ | ---- | ------- |
| `effect/Array` | `map` | Not used. The pairs come from `ReadonlyArray`'s own `map` over the plan's seeds, which the house reads without a wrapper, and nothing in the module states "hold each in order and return the results" any more directly. |
| `effect/Data`, `effect/Equal` | `Data.struct`, `Equal.equals` | Not used. A plan is compared structurally in tests (`deepStrictEqual`), and no production code compares two plans, so giving the plan value equality would be an API for a caller that does not exist. |
| `effect/Tuple` | — | Not used. `PlannedSeed` is a labelled `readonly` tuple type, built and destructured in place at its two sites. |

## Consequences

**What a caller observes is unchanged.** No export, type a consumer can name, payload byte, seed, count, report or order moves,
and no question `asked()` lists after `hydrateDecisions` differs. The change moves where an effect happens, not whether it
happens. The change is a `@qadi/react` patch.

**What stands.** [ADR-QD-206](./206-hydration-is-tested-through-its-plan.md) (the plan is the test surface, the seam rule and
its budget, no planner module), [ADR-QD-039](./039-a-seed-is-not-an-authority.md) and
[ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md) (the lookup is a closure the atom set owns, and `hydrateDecisions`
delegates to it), [ADR-QD-099](./099-entry-points-are-a-closed-list.md) (the plan types stay package-private),
[ADR-QD-149](./149-a-seed-is-held-by-its-question.md) (a question holds its seeds and a registry a grant) and
[ADR-QD-212](./212-five-small-facts-each-stated-once-where-it-is-read.md) (`HydrationSeedLookup` is declared beside `SeedSlot`) are
amended only where they name the planner holding a seed or the lookup's two parameters.

**Where each property is now asserted.** That planning has no effect: the planner's type, pinned in `HydrationEvent.tst.ts`, and the compile error
any caller that passes a lookup would hit (see the note below for what `HydrationPlanHasNoEffect.test.ts` holds). What a plan holds: `HydrationPlan.test.ts`'s golden through its
adapter alone, with its expected table byte for byte. What `hydrateWith` does: the conformance table and the engine tests,
through a real atom set. The planner's parameters, the plan's seeds and the lookup's parameter are pinned by three positive type
pins in `HydrationEvent.tst.ts`; no negative pin was added, so `NOT_CALLABLE_PIN_BUDGET` is unchanged.

**What the records now say.** ADR-QD-206, ADR-QD-149, ADR-QD-212, ADR-QD-039 and ADR-QD-078 each carry a dated amendment section
and a revision. The mutation, coverage and surface close are below, with the base each is judged against.

### The close

`SWITCH_BUDGET`, `UNTRACED_BUDGET` and `NOT_CALLABLE_PIN_BUDGET` are unchanged: the phase adds no `switch`, no `Effect.fnUntraced` and no
negative type pin. The base is `2f4110485f49d0d5493d19a3f66889867a4a753a`, the close is taken on the committed head after the
behaviours, invariants and changeset, with the base's invocations unchanged and each run alone.

**Mutation** (`stryker.react.mjs`, the three files mutated together with `--mutate`, exit 0, overall 96.05 at the close). No file fell,
so no static or equivalent mutant was credited and no test was added for the close: the scorer's compare passed on the raw scores. The
mutants on the 34 lines `HydrationEngine.ts` gained and the 2 lines `QadiAtoms.ts` gained are all killed (11 and 1 mutants, none open).
`SeededQuestion.ts`'s 9 open mutants are the same 9 as at the base, keyed by status, mutator, replacement and mutated text; they are the
seed-precedence survivors [ADR-QD-155](./155-a-seeded-question-owns-its-computing-atom.md) names, measured and not credited, and
the phase gained 6 lines there, all type-only, with no mutant on them.

| File | Base | Close | Open at close | Credited |
| ---- | ---- | ----- | ------------- | -------- |
| `HydrationEngine.ts` | 100 | 100 | 0 | none |
| `QadiAtoms.ts` | 100 | 100 | 0 | none |
| `SeededQuestion.ts` | 88.16 | 88.16 | 9 | none |

**Coverage** (`packages/react`, selected by path, 51 files and 925 tests at the close). A file passes when each measure's uncovered count is
at most the base's, which is how the close is judged; the percentages are for reading. `HydrationEngine.ts` gained a line, a function and
two statements, all covered, so every count of uncovered code is unchanged. The react total's floor of 90 holds on all four measures.

| File | Lines | Branches | Functions | Statements |
| ---- | ----- | -------- | --------- | ---------- |
| `HydrationEngine.ts` | 96/96 base, 97/97 close | 37/37, 37/37 | 27/27, 28/28 | 103/103, 105/105 |
| `QadiAtoms.ts` | 27/27, 27/27 | 4/4, 4/4 | 10/10, 10/10 | 29/29, 29/29 |
| `SeededQuestion.ts` | 52/52, 52/52 | 28/30, 28/30 (2 uncovered, both) | 12/12, 12/12 | 56/56, 56/56 |
| react total | 690/692, 691/693 | 246/249, 246/249 | 263/265, 264/266 | 755/757, 757/759 |

**Surface**, after `pnpm build`, from `node scripts/surface-diff.mjs compare` of the base and close snapshots:

```text
surface-diff: equal, 954 exports over 10 entries
```

`git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages/react/src/index.ts packages/react/package.json spec/overview.md
packages/react/test/surface.test.ts` prints nothing. The measurement records are `112-mutation-base.json`, `112-mutation-close.json`,
`112-coverage-base.json`, `112-coverage-close.json`, `112-surface-base.json` and `112-surface-close.json` in the phase directory.

> **Note (2026-12-02, code review, finding WR-01).** "Where each property is now asserted" and the Consequences said
> `HydrationPlanHasNoEffect.test.ts` pins that planning has no effect, red on the phase base and green after. It was red on the base,
> where the planner took the lookup, so it is the evidence that the effect existed and is gone. At the head its runtime check pins that
> two plans of one payload are equal. Its open-nothing and hold-nothing check holds by construction, because `planOf` no longer hands the
> planner the book, so it passes for any planner. What stops a lookup from returning is the positive type pin on
> `Parameters<typeof planHydration>` in `HydrationEvent.tst.ts`, together with the compile error any such caller would hit. The test is
> not amended, because a regression test's expectation is the owner's to move and the change would add nothing the type pin does not
> give. The decision is unchanged.

---

_Related: [ADR-QD-039](./039-a-seed-is-not-an-authority.md) · [ADR-QD-078](./078-a-seed-is-its-own-type-and-the-payload-is-versioned.md) · [ADR-QD-080](./080-a-gate-registry-belongs-to-its-atom-set.md) · [ADR-QD-099](./099-entry-points-are-a-closed-list.md) · [ADR-QD-103](./103-a-question-is-opened-once.md) · [ADR-QD-149](./149-a-seed-is-held-by-its-question.md) · [ADR-QD-206](./206-hydration-is-tested-through-its-plan.md) · [ADR-QD-212](./212-five-small-facts-each-stated-once-where-it-is-read.md) · BEH-QD-863 to BEH-QD-867 · INV-QD-457 and INV-QD-458_
