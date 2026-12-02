---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 01
subsystem: testing
tags: [stryker, vitest-coverage, surface-diff, baseline]
requires: []
provides:
  - "109-mutation.mjs: record base|close, compare, fresh over Gates.ts, GatesFeed.ts, DockModel.ts, plus coverage base|close and coverage compare"
  - "Mutation, coverage and surface bases at phase_base, and the green base suites"
affects: [109-02, 109-11, 109-12]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_after: 75178b255b024423812dd1367d74ac29f77a9fdd
actuals:
  tokens: 24400
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["one-group Stryker scorer copied from the Phase 108 scorer, with a coverage pair"]
key-files:
  created:
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-mutation.mjs
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-mutation-base.json
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-coverage-base.json
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-surface-base.json
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
  modified: []
key-decisions:
  - "Coverage is taken by path filter, not --project devtools: vitest 5.1.0 instruments nothing under --project"
  - "coverage base takes phase_base from the mutation base record, so both bases name one commit"
requirements-completed: [WX-05, WX-06, WX-07]
duration: 25min
completed: 2026-12-01
---

# Phase 109 Plan 01: Instruments Summary

Mutation, coverage and surface bases for the three model files and the questions panel are fixed at `phase_base` bcf4b5df, before any `packages/` edit, with the four base suites green.

## Base values

phase_base: `bcf4b5df8b2bc68bde0d118b0de48974746e4ddf`

Stryker (251 mutants, exit 0, no open mutant): `Gates.ts` 100, `GatesFeed.ts` 100, `DockModel.ts` 100.

Coverage (lines / branches / functions / statements):

| File | Lines | Branches | Functions | Statements |
| ---- | ----- | -------- | --------- | ---------- |
| `Gates.ts` | 100 | 100 | 100 | 100 |
| `GatesFeed.ts` | 100 | 100 | 96 | 100 |
| `DockModel.ts` | 100 | 100 | 100 | 100 |
| `QuestionsPanel.tsx` | 100 | 100 | 100 | 100 |
| devtools total | 99.83 | 98.86 | 99.52 | 99.71 |

Surface: 953 exports over 10 entries. Base suites: devtools project 2186 tests, `pnpm test:tstyche` (508 tests), `pnpm test:bdd` (570 tests) and `pnpm typecheck` all exit 0.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Coverage run selected by path, not `--project devtools`**
- **Found during:** Task 2
- **Issue:** the plan's coverage command, with `--project devtools`, wrote a `coverage-summary.json` holding only a zero-file `total`; the same happens for `--project core`, so it is the vitest 5.1.0 `--project` filter, not the include globs.
- **Fix:** `pnpm exec vitest run packages/devtools/ --coverage.enabled …` (same include, excludes, reporter). The header of `109-mutation.mjs` and `109-RED-EVIDENCE.md` record the line, and the close must use it.
- **Files modified:** `109-mutation.mjs` (header), `109-RED-EVIDENCE.md`
- **Commit:** 75178b25

**2. [Rule 1 - Bug] `coverage base` wrote HEAD as `phase_base`**
- **Found during:** Task 2
- **Issue:** HEAD was the mutation-base docs commit, so `109-coverage-base.json`'s `phase_base` would differ from the mutation base's, failing the plan's same-`phase_base` check.
- **Fix:** `coverage base` reads `phase_base` from `109-mutation-base.json` and refuses when `git diff --stat <phase_base> -- packages` is not empty.
- **Files modified:** `109-mutation.mjs`
- **Commit:** 75178b25

## Notes

- A stray argument-less `node` process (my own typing error, a `node $D` with `$D` unset) was left idle; its kill was declined by the permission system and I left it. It holds no tree state, but a background task of that shell (`btuj1b3a6`) may stay open until it exits. Harmless to the bases, which were all written before.
- `pnpm build` left untracked-ignored `lib/` output; `git status --porcelain -- packages` stays empty.

## Known Stubs

None.

## Self-Check: PASSED

Files and both commits (583955dc, 75178b25) exist; `git diff --stat bcf4b5df..HEAD -- packages` is empty.
