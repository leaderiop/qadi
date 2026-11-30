---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 02
subsystem: testing
tags: [phase-check, self-test, evidence, hydration, react]

requires:
  - phase: QD-93 plan 01
    provides: phase_base a79258fa533ee4dbf8e249d06378d1b60444eb8b and the 35-row subject table the check parses
provides:
  - "93-check.mjs: every mode of the phase (base, commit, unchanged, trailers, scratch, scratch-clean, variant, seen-failing, scan-ids, scan-forbidden, export-only, plan-golden-held, shape, seam, circular, barrel, stryker, rows, changesets, records, close) and a --self-test of 481 planted cases"
  - "93-RED-EVIDENCE.md, born with its header and the Plan 02 heading, appended by later plans"
affects: [QD-93 plans 03-18]

actuals:
  tokens: 150000
  tasks: 2
  commits: 1
plan_head_before: a338115ab6c31796ec7e7096cf7a1bc3a99a48cd
plan_head_after: 14619e4ab7dc05090a706a03f29c1786e8dd4fd8

tech-stack:
  added: []
  patterns: ["pure judges over text with thin git/tree readers; a self-test that plants each defect class and never reads the tree's real constants"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-check.mjs
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md
  modified: []

key-decisions:
  - "PHASE_COMMITS is parsed from the subject table of the first plan at start, not copied as a literal; the script fails every mode on fewer than 30 rows, a repeated subject or a subject outside the phase's shape (decided autonomously)"
  - "The planner export judge applies the expected edits to the parent text and compares with whitespace collapsed, accepting the block above the plan interface or above its comment run, so it does not depend on how git aligns a diff (decided autonomously)"
  - "No absolute line number: seeded-question and rows ranges come from git diff against phase_base; a shifted-file self-test case holds it (decided autonomously)"
  - "A mode that never writes is held by judgeNoTreeWrites over the script's own source before its self-test, planted with a git commit call (decided autonomously)"

requirements-completed: []

duration: one session
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 02: The phase check Summary

**One shared check for the whole phase: 21 modes plus a 481-case self-test, each mode a pure judge over text behind a thin git/tree reader, and the evidence file the later plans append their seen-failing blocks to.**

## Performance

- **Tasks:** 2 (one commit holds both, as the plan requires)
- **Files created:** 2
- **Commit:** `14619e4a chore(93-02): add the phase check`

## Accomplishments

- `93-check.mjs --self-test` ends `self-test: 481 passed`; `base` prints `a79258fa533ee4dbf8e249d06378d1b60444eb8b`; `rows --inventory` prints one open row per base title of the four touched test files (88 rows); `pnpm exec oxlint` is clean.
- Only `scratch`, `variant`, `scratch-clean` and `circular --record` write; `variant` writes a passed run as `result: passed, not evidence` and exits 1.
- The check refuses to run unless the cwd is the repo root and its directory starts with `QD-93-`.
- `barrel` was run against the base tree and passes (equal surface, gate 13 documents 943); the tree and the ignored build outputs were left clean.
- Ported from the earlier phase's check by assembling its tested judges (blanker, budget scanner, diff parser, commit, evidence, scratch and vitest helpers) and replacing its feed/join judges with the hydration ones: export-only, plan-golden-held, shape, seam, stryker, rows, changesets, records, close.

## Task Commits

1. Tasks 1 and 2 (the check and its evidence file): `14619e4a` - chore(93-02): add the phase check

## Deviations from Plan

None - plan executed exactly as written. The two tasks share one commit by the plan's own deliverable.

Two points the plan left open, decided autonomously: the commit trailer is the Opus line the run rules and the check's `TRAILER` require, not the Sonnet line of the session attribution note; the `circular` verdict is not recorded because this commit touches no `packages/` file and no house-style script.

## Known Stubs

None.

## Notes for later plans

- `<tmp>/qd93` already exists from plan 01 (`build.log`, `coverage-base*`, `phase_base`, `stryker-base.log`); `scratch-clean --check` fails while it does, so `close` expects it removed with `scratch-clean` after the last scratch use.
- Most modes fail on the base tree by design (shape, seam, stryker, export-only, changesets, plan-golden-held, rows); they pass as the phase lands.

## Self-Check: PASSED

- 93-check.mjs and 93-RED-EVIDENCE.md exist; `14619e4a` is an ancestor of HEAD, carries the one trailer, and `93-check.mjs commit "chore(93-02): add the phase check" ...` exits 0.
