---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 13
subsystem: react
tags: [gap-closure, tests, mutation, seed, subject-atom]
status: complete

requires:
  - phase: QD-103
    provides: plan 103-12 (SubjectAtom.ts, SubjectsHeld, holdSubject, spendsSeed, stepSeedIn)
provides:
  - one row per cell of holdSubject (27), per record of spendsSeed (4), the stepSeedIn composition (10), case rows and three properties
  - SubjectAtom.test.ts, the subject atom and its record on a bare registry
  - SubjectAtom.ts under the permanent react mutation gate
  - the gap's mutation close and zero-survivor floor records

affects: [103-14, 103-15]

requirements-completed: [SEED-02, SEED-03, AX-05]

estimate:
  tokens: 110000
  raw_tokens: 110000
  tasks: 2
  confidence: low
actuals:
  tokens: 9000
  tasks: 2
  commits: 3
plan_head_before: 5235c7f29e75eb00773a2c37e39c80e1bd954bb5
plan_head_after: aff88980f3d3ded57a63a970c6084900cfb9bd3d
commits: 3

key-files:
  created:
    - packages/react/test/SubjectAtom.test.ts
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-gap-close.json
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-floor-gap.json
  modified:
    - packages/react/test/SeedStanding.test.ts
    - stryker.react.mjs

key-decisions:
  - "No row was needed to kill a mutant: the rows of Task 1 left the rule code with zero open mutants on the first run."

duration: 8min
completed: 2026-11-28
---

# Phase 103 Plan 13: The rule's tables and the gap's mutation close Summary

**Every cell of the record's fold, spend test and composed step is a row with its expected value written out, the subject atom is pinned on a bare registry, and the rule code (`SeedStanding.ts`, `SubjectAtom.ts`) measures 100% with no open mutant.**

## Accomplishments

- `SeedStanding.test.ts` (additions only; the only removed lines are the two import lines, extended): 27 `holdSubject` rows, 4 `spendsSeed` rows,
  10 `stepSeedIn` rows, the case rows (`holdSubject(One x, x, X)` is `Changed`; `spendsSeed(One X, x)` is true; plus `spendsSeed` of an id differing in
  case), and three properties of 200 runs each (once `Changed` always `Changed`; a fold twice equals once; once a record spends a seed made for `x`
  every later record spends it). Records are literals; no expected value comes from the function under test.
- `SubjectAtom.test.ts` (new, 12 rows): an unseen registry is `None`; an initial subject is recorded at its first read and not before; an unset subject
  reads as `undefined` and records nothing; writes `x`, `y` give `Changed`; a fresh object with the same id is `One x`; `undefined` then `x` is `One x`;
  `x` then `undefined` is `Changed`; an equal write notifies no subscriber and `y` notifies once; a refresh keeps subject and record; a `reset` keeps the
  record and a later write cannot undo it; two registries and two atom sets on one registry keep two records.
- `stryker.react.mjs`: `SubjectAtom.ts` is the eighth and last `mutate` entry, after `SeedStanding.ts`; header line 4 rewrapped, one sentence added after
  the `SeedStanding.ts` one; the older plan-local id line and `thresholds`/report path are untouched (`D-53-g` count 1; the commit removes exactly one line).

## Measurements

Test run before the gate: the two files 90 passed; `packages/react` 825 passed; `pnpm typecheck`, `pnpm lint` (house-style: 655 files clean) clean.

| File | Run | Score | Killed | Timeout | Survived | NoCoverage | Open |
| ---- | --- | ----- | ------ | ------- | -------- | ---------- | ---- |
| `SeedStanding.ts` | floor gap | 100 | 61 | 0 | 0 | 0 | none |
| `SubjectAtom.ts` | floor gap | 100 | 13 | 0 | 0 | 0 | none |
| `SeededQuestion.ts` | gap close | 93.55 (phase close: 93.55, a tie) | 58 | 0 | 4 | 0 | lines 179 (x2), 78, 200: all outside the gap's lines |
| `QadiAtoms.ts` | gap close | 100 (gap base: 89.47) | 25 | 0 | 0 | 0 | none |

`floor gap` rc 0; `compare gap` rc 0:

```
packages/react/src/SeededQuestion.ts  base 93.55  gap close 93.55
packages/react/src/QadiAtoms.ts  base 89.47  gap close 100
```

Step 2b outputs (line check against `gap_base` `9f8c6ad0`):

```
gap lines checked: 13, open: 0     (packages/react/src/SeededQuestion.ts, after run 2)
gap lines checked: 6, open: 0      (packages/react/src/QadiAtoms.ts, after run 3)
```

Close heads: the floor was taken at `047cc293` (the mutate list commit, source unchanged since plan 12); the records were committed at `aff88980`, and
`git diff --stat aff88980 -- 'packages/*/src/*'` is empty. Source files changed since the gap base: five (`QadiAtoms.ts`, `RegistryOwner.ts`,
`SeededQuestion.ts`, `SeedStanding.ts`, `SubjectAtom.ts`). No `Stryker disable`/`restore` comment in any of the four mutated files.

Rows added by Step 3 to kill a mutant: none; there was no mutant on a gap line and no open mutant on the rule code, and `SeededQuestion.ts` held its bar.
The four `SeededQuestion.ts` survivors predate the gap (they are the phase close's own, 93.55) and sit on lines the gap did not add or change.

## Deviations from Plan

**1. [Process] The mutation-gate commit was amended once.** The first version of the header edit rewrote two comment lines where the acceptance criterion allows
one removed line; it was amended (unpushed, own commit) before any measurement so the committed diff removes exactly one line. Commit `047cc293`.

Otherwise none; no expectation of an existing test moved (the two approved changes belong to plans 103-04 and 103-11 and were not touched here).

## Task Commits

1. Task 1: `c6278664` test(103-13): the record's fold and the subject atom, row by row
2. Task 2: `047cc293` test(103-13): SubjectAtom.ts joins the react mutation gate; `aff88980` test(103-13): the gap's mutation close and floor

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. Tests, a mutate list entry and measurement records only.

## Self-Check: PASSED

- `packages/react/test/SubjectAtom.test.ts`, `103-mutation-gap-close.json`, `103-mutation-floor-gap.json` exist; `c6278664`, `047cc293`, `aff88980` are ancestors of HEAD.
