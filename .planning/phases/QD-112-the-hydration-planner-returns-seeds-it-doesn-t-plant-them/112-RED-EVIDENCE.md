# Phase 112 RED evidence

phase_base: 2f4110485f49d0d5493d19a3f66889867a4a753a

`git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages` is empty when every base below was taken. node v26.13.0.
No bench gate: hydration runs once per page and no ADR carries a re-measure clause for it.

## Base suites

Every command ran from the repository root with stdin closed, alone (no other vitest or Stryker process of this repository), one at a time.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm exec vitest run --project react --reporter=json --outputFile=reports/112-base.json` | 0 | 50 files, 921 passed, 0 failed |
| `pnpm test:tstyche` (tsconfig.tstyche.json pass, then tsconfig.test.json pass) | 0 | 92 type-test files passed in each pass; 512 passed + 1 skipped, then 511 passed + 2 skipped, of 513 |
| `pnpm test:bdd` | 0 | 34 files, 570 passed |
| `pnpm typecheck` | 0 | clean |
| `node scripts/check-house-style.mjs` | 0 | `house-style: 682 file(s) clean (3 declared switch(es), 92 type-test file(s))` |
| `pnpm build` | 0 | clean (the surface base follows it) |

Passing counts of the five test files this phase edits, read from `reports/112-base.json`:

| File | Passed / total |
| ---- | -------------- |
| `HydrationPlan.test.ts` | 43 / 43 |
| `HydrationConformance.test.ts` | 21 / 21 |
| `HydrationEngine.test.ts` | 11 / 11 |
| `HydrationSeedFields.test.ts` | 8 / 8 |
| `SeededQuestion.test.ts` | 34 / 34 |

## Bases recorded beside this file

- Mutation (`112-mutation-base.json`, `pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/QadiAtoms.ts,packages/react/src/SeededQuestion.ts`, no `--ignorePatterns` needed; 272 mutants, 662 tests in the dry run): `HydrationEngine.ts` 100 (open 0, ignored 43), `QadiAtoms.ts` 100 (open 0, ignored 0), `SeededQuestion.ts` 88.16 (open 9, ignored 2).
- Coverage (`112-coverage-base.json`, selected by path; 50 files, 921 tests): `HydrationEngine.ts` and `QadiAtoms.ts` 100 on every measure; `SeededQuestion.ts` lines 100, branches 93.33, functions 100, statements 100; react total lines 99.71, branches 98.79, functions 99.24, statements 99.73. Counts, not only percentages, are stored; the close is judged on uncovered counts.
- Surface (`112-surface-base.json`, after `pnpm build`): 954 exports over 10 entries.

## Reserved ids

`cat "$(git rev-parse --git-common-dir)/qadi-reserved-ids.json"` at the base (the close checks it is unchanged):

```json
{ "CCR": 507, "ADR": 227, "BEH": 877, "INV": 462 }
```

## Structure base

`node 112-structure.mjs --at 2f4110485f49d0d5493d19a3f66889867a4a753a --expected` (the expected head value beside each key; every base value equals the value read at planning). The `src` group holds from the first code plan on, the `test` group from the plan that deletes the recording double, and the `tokens` group at every head.

```
engine.planHydration.hold 1  (head: 0)
engine.planHydration.seedFor 2  (head: 0)
engine.planHydration.initialValues 3  (head: 0)
engine.hydrateWith.planHydration 1  (head: 1)
engine.hydrateWith.emitHydrate 1  (head: 1)
engine.hydrateWith.hold 0  (head: 1)
engine.decl.plannedSeed 0  (head: 1)
engine.decl.planHydrationNoLookup 0  (head: 1)
engine.decl.planHydrationWithLookup 1  (head: 0)
engine.import.askedQuestion 0  (head: 1)
seeded.lookupTakesQuestion 0  (head: 1)
seeded.lookupTakesPolicyResource 1  (head: 0)
atoms.openQuestionSeed 0  (head: 1)
atoms.openRecordSeed 1  (head: 0)
atoms.openRecordRead 1  (head: 1)
src.hold.HydrationEngine.ts 1  (head: 1)
src.hold.QadiProvider.tsx 1  (head: 1)
src.files 22  (head: 22)
test.recordingLookup 9  (head: 0)
test.seedCall 4  (head: 0)
test.lookupFiles HydrationEngine.test.ts,HydrationSeedFields.test.ts,support/hydrationPlan.ts  (head: HydrationEvent.tst.ts,HydrationPlanHasNoEffect.test.ts)
test.supportInitialValues 1  (head: 0)
```

`tokens` (every other count of the ten files and eight kinds is 0; each head count is at most its base, a file absent at the base counts 0, and the three `src` files hold 0 `async`, `await`, `switch`, `untraced`, `any`, `let` and `nonnull`):

```
tokens.src/HydrationEngine.ts.as 1
tokens.test/HydrationPlan.test.ts.as 1
tokens.test/HydrationConformance.test.ts.as 1
tokens.test/HydrationEngine.test.ts.as 1
tokens.test/HydrationEngine.test.ts.async 4
tokens.test/HydrationEngine.test.ts.await 4
tokens.test/HydrationSeedFields.test.ts.as 3
```

At the base, `node 112-structure.mjs --check tokens` exits 0.

## Plan 02: the D-18 premise

Taken at `2f4110485f49d0d5493d19a3f66889867a4a753a` with `git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages` empty and no vitest or Stryker process of this repository running (pid 45231 is the hung leftover shell, left alone). Each command ran alone, from the repository root, with stdin closed.

| Command | Exit | Result |
| ------- | ---- | ------ |
| `pnpm exec vitest run --project react packages/react/test/HydrationPayload.test.ts packages/react/test/SeededQuestion.test.ts` | 0 | 2 files, 75 passed |
| `pnpm exec vitest run --project react packages/react/test/SeedWindowPremise.test.ts` (scratch probe, never staged, deleted afterwards) | 0 | 1 file, 3 passed |

The probe built a fresh `makeQadiAtoms(EvaluationServicesNone)` per test, called `hydrateDecisions(atoms, payload, alice)`, and read through `AtomRegistry.make({ initialValues: [[atoms.subject, undefined], ...pairs] })` with `currentDecision(registry.get(atoms.decision(policy, resource)))?.evaluationId`. The registry had no subject.

| Probe | Payload | Value read |
| ----- | ------- | ---------- |
| one entry | `envelope([good("p1")])` | `"p1"` |
| two entries for one question | `envelope([good("p2"), good("p3")])`; `atoms.asked()` held one question | `"p3"` (the later grant) |
| one entry with a resource | `{ ...good("p4"), resource: { id: "d1" } }`, read under that resource | `"p4"` |

The premise holds: a registry with no subject serves a hydrated seed through a real atom set, the later of two entries for one question wins, and an entry with a resource is served under that resource. `git status --porcelain -- packages` printed nothing after the probe was deleted.

## Plan 02: the RED test

`packages/react/test/HydrationPlanHasNoEffect.test.ts`, written on the base with `git diff 2f4110485f49d0d5493d19a3f66889867a4a753a -- packages/react/src` empty. Its adapter, between `// ---- adapter ----` and `// ---- end adapter ----`, holds `lookupOf(book)` (the book-backed lookup, written as `QadiAtoms.hydrate` writes it) and `planOf(book, payload)`.

Command, run alone from the repository root with stdin closed: `pnpm exec vitest run --project react packages/react/test/HydrationPlanHasNoEffect.test.ts`

Result: 1 failed, 3 passed (4 tests). `pnpm typecheck` is clean and `node scripts/check-house-style.mjs` reports `683 file(s) clean` on the base.

The failing test is `planning one payload twice opens no question and holds no seed`, by its first assertion alone (the one combined record):

```
AssertionError: expected { …(2) } to deeply equal { asked: [], held: [] }

- Expected
+ Received

  {
-   "asked": [],
-   "held": [],
+   "asked": [
+     {
+       "policyTag": "HasRole",
+     },
+   ],
+   "held": [
+     "e1",
+     "e1",
+   ],
  }
```

The three others pass on the base: `hydrateWith opens each planned question and holds each planned seed once`, `every planned seed is held before any drop is reported`, and `hydrateDecisions opens each verified entry's question in its atom set, in payload order`.

The plan's JSON-reporter check printed `red-as-stated` (four tests, exactly one failed, and it is the planning-twice test).

Commit: `2ae85366` as first made; this line was then amended into the same commit, so the commit that holds it has another hash (read it with `git log --format=%h -1 -- packages/react/test/HydrationPlanHasNoEffect.test.ts`).
