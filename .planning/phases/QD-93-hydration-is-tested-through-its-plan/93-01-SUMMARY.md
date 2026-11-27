---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 01
subsystem: testing
tags: [stryker, vitest-coverage, surface-diff, mutation-base, react, hydration]

requires:
  - phase: QD-82, QD-71, QD-42
    provides: the earlier mutation records the base is printed beside
provides:
  - "phase_base a79258fa533ee4dbf8e249d06378d1b60444eb8b and the scorer 93-mutation.mjs (record base|close|full, compare, coverage, landed, self-test)"
  - "the mutation base of HydrationEngine.ts, HydrationEvent.ts and SeededQuestion.ts, measured on the unchanged tree"
  - "the react coverage base and the built public surface at phase_base"
affects: [QD-93 plans 02-18, mutation close, coverage close, full react run, surface compare]

actuals:
  tokens: 60000
  tasks: 2
  commits: 3
plan_head_before: a79258fa533ee4dbf8e249d06378d1b60444eb8b
plan_head_after: 6c18aabe95b6f243aa75a53f71081d6f9d86c681

tech-stack:
  added: []
  patterns: ["one-group scorer ported from the earlier phase's, with a close-clean rule for the engine and a module-scope allowance for new static mutants in place of the moved-declaration machinery"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-mutation.mjs
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-mutation-base.json
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-coverage-base.json
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-surface-base.json
  modified: []

key-decisions:
  - "The cross-check prints each re-taken count beside the earlier record's and judges none: each record predates the file's last change; it only fails when the record cannot be read or states another figure than the one the scorer names (decided autonomously, as the plan states)"
  - "Module-scope spans are read from the source text (a column-0 line starts a statement), because the installed TypeScript 7 ships no synchronous parser to import; a split fails closed (decided autonomously)"
  - "An Ignored mutant of the close beyond its base's count of its kind passes only on an added module-scope line named by a STATIC_PROVEN entry (one entry per mutant, file, mutator, replacement, line text, reason); mutants on added lines are taken as the extra ones so an untouched line is never charged"
  - "The 92 scorer's EXAMINED and proof-title machinery is dropped; nothing moves between files, so no MOVED_STATIC either"

requirements-completed: [WX-05, WX-03]

duration: 12min
completed: 2026-11-27
status: complete
---

# Phase QD-93 Plan 01: the phase base measured end to end Summary

**The phase scorer (140 self-test checks) and the three base records of the hydration files, measured on the unchanged tree and committed alone and first: mutation 128/128, 33/33 and 57/62, react coverage at 99.5 lines, and a 943-name built surface.**

## Performance

- **Duration:** 12 min
- **Tasks:** 2 of 2
- **Files created:** 4 (the scorer and the three base records), plus this summary

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b

(`7ee6f7b5` is its ancestor and nothing outside `.planning/` differs between the two; branch `arch-wave-17`.)

## Accomplishments

- `93-mutation.mjs`: one `react` group over `HydrationEngine.ts`, `HydrationEvent.ts`, `SeededQuestion.ts` with `invocation(side)` the same string both sides; modes `record base|close [--restart]|full`, `compare`, `coverage base|close`, `landed base|coverage-base|surface-base|close|coverage-close|full`, `--self-test`. Constants `CLOSE_CLEAN = [HydrationEngine.ts]`, `EQUIVALENT = []`, `STATIC_PROVEN = []`, `UNMEASURED_WHY`, `STATIC_UNMEASURED`, `CROSS_CHECK`. The self-test (`self-test: 140 passed`) plants every case the plan lists and reads no real allowance; oxlint is clean; the script names no literal phase directory (only the `QD-93-` prefix and the wave prefixes it searches).
- The base refuses a file with no valid mutant, a dirty `packages` or `stryker.react.mjs`, and a report whose `mutate` is not the three files or whose `disableBail` is true.
- All three base records are the first three plan commits after `phase_base`, each with exactly its paths and the one trailer; `landed base`, `landed coverage-base` and `landed surface-base` all print `ok`.

## base_record

Commit `18039283` (`docs(93-01): record the mutation base`, a child of `phase_base`). Invocation (also the close invocation, no `RENAMED` map since no `src` file is created or deleted):
`pnpm exec stryker run stryker.react.mjs --mutate packages/react/src/HydrationEngine.ts,packages/react/src/HydrationEvent.ts,packages/react/src/SeededQuestion.ts`

| File | killed | survived | noCoverage | timeout | ignored | valid |
| ---- | ------ | -------- | ---------- | ------- | ------- | ----- |
| `HydrationEngine.ts` | 128 | 0 | 0 | 0 | 44 | 128 |
| `HydrationEvent.ts` | 32 | 0 | 0 | 1 | 8 | 33 |
| `SeededQuestion.ts` | 57 | 5 | 0 | 0 | 2 | 62 |

Open mutants of `HydrationEngine.ts` at the base: none (no Survived, no NoCoverage). Plan 17 therefore needs to kill none inherited; any open mutant the phase's edits introduce there must be killed or named in `EQUIVALENT`.

Open mutants of `SeededQuestion.ts` (inherited, outside the phase; the file must not fall): line 165 `LogicalOperator` and `ConditionalExpression -> true`, line 73 `StringLiteral -> ""`, line 186 `ConditionalExpression -> false`, line 196 `ObjectLiteral -> {}`.

Cross-check prints (printed, not judged; each record predates `bbd3a5c5`):

| File | Re-taken | Record | Record's figure |
| ---- | -------- | ------ | --------------- |
| `HydrationEvent.ts` | 33/33 | `82-mutation-close.json` | 33/33 |
| `HydrationEngine.ts` | 128/128 | `71-mutation-close.json` | 128/128 |
| `SeededQuestion.ts` | 57/62 | `42-mutation-after.json` | 57/62 (score 0.9193548387096774) |

Whole run on the three files: 97.76 (217 killed, 1 timeout, 5 survived), above the configuration's break of 80.

## coverage_base

Commit `94800c22`. React package, 19 files, measured at `phase_base`: lines 99.5, functions 98.68, branches 99.04, statements 99.54 (each at least 90).

| File | lines | functions | branches | statements |
| ---- | ----- | --------- | -------- | ---------- |
| `HydrationEngine.ts` | 100/100 | 29/29 | 37/37 | 108/108 |
| `HydrationEvent.ts` | 25/25 | 14/14 | 2/2 | 28/28 |
| `SeededQuestion.ts` | 44/44 | 7/7 | 27/28 | 47/47 |

## surface_base

Commit `6c18aabe`. `node scripts/surface-diff.mjs snapshot` of the built tree at `phase_base`: 948 exports over 10 entries; the `@qadi/react` entry names 62 (it holds `dehydrateDecisions` and `hydrateDecisions` as values, `DehydrateOptions`, `DehydratedDecisions`, `DehydratedEntry`, `HydrateOptions` as types; no `dehydrateWith`, `planDehydration` or `planHydration`).
`node scripts/check-api-surface.mjs` last line: `api-surface: 943 export(s) documented across 9 package(s)`.

The snapshot's 948 counts the `@qadi/devtools/react` subpath entry as its own entry; gate 13's 943 counts documented names per package, so the two differ by design and the 943 is the gate's figure.

## Deviations from Plan

None - plan executed exactly as written. (The scorer's `STATIC_PROVEN` entries are `{ file, mutator, replacement, lineText, reason }`, one per mutant, where the plan said only that an entry "names it"; the shape is a choice within the plan, recorded above.)

## Known Stubs

None. `EQUIVALENT`, `STATIC_PROVEN` and `EXAMINED`-style allowances are deliberately empty at the base; plan 17 fills them only with a reason no test can reach the mutant.

## Issues Encountered

None. `reports/` and `lib/` are gitignored; no `.stryker-tmp/` or `.vitest/` was left behind.

## Next Phase Readiness

Ready for plan 02 (`93-check.mjs`). Every later plan reads `phase_base` from `93-mutation-base.json`. `git status --porcelain -- packages spec scripts` prints nothing.

## Self-Check: PASSED

- Created files exist: the scorer, the three base records.
- Commits `18039283`, `94800c22`, `6c18aabe` exist on `arch-wave-17` with the one trailer each.
