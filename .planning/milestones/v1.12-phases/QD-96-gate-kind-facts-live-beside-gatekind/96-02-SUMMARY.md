---
phase: QD-96-gate-kind-facts-live-beside-gatekind
plan: 02
subsystem: testing
tags: [coverage, public-surface, madge, api-surface, baseline, react]

requires:
  - phase: QD-96-gate-kind-facts-live-beside-gatekind
    provides: 96-mutation.mjs (coverage base, landed coverage-base and surface-base judges)
provides:
  - "96-coverage-base.json: the react coverage totals and the per-file counts of GateWriter.ts and useGate.ts at phase_base"
  - "96-surface-base.json: the built public surface at phase_base, the baseline every code commit's surface compare reads"
  - "the api-surface (943), madge (244 files, no cycle), react vitest, house-style and tstyche counts at phase_base"
affects: [96-03, 96-09, 96-12, 96-14, 96-19]

phase_base: 860c43e903db1b401bd0bff09c563bb536e088db
plan_head_before: 215c2b42d8c17207f4cc3ec7ac4d6972262b16fd
plan_head_after: fdd6363e60cd4725707eacb2d6d2adbef328fe8e
commits: 2
coverage_commit: 221622900537c372fed0ca083f08830180eb2519
surface_commit: fdd6363e60cd4725707eacb2d6d2adbef328fe8e
api_surface: 943
madge: 244 files, no cycle

actuals:
  tokens: 20300
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["a record measured on the unchanged tree and judged by a committed scorer before every later compare"]

key-files:
  created:
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-coverage-base.json
    - .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-surface-base.json
  modified: []

key-decisions:
  - "No decision beyond the plan: every figure is recorded as measured, and none differs from the plan's expected figure."

requirements: [WX-01, WX-03, WX-05]
requirements-completed: []

duration: 25 min
completed: 2026-11-28
status: complete
---

# Phase 96 Plan 02: The coverage base, the built surface and the baseline counts Summary

**The react coverage (lines 99.5, functions 98.68, branches 99.04, statements 99.54) and the built public surface (948 exports over 10 entries) recorded at `phase_base`, each committed alone and judged by its landed check, with api-surface at 943, madge at 244 files with no cycle, and the react vitest, house-style and tstyche counts taken on the real base.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-11-28
- **Tasks:** 2
- **Files:** 2 created under `.planning/`, nothing outside it

## Accomplishments

- Coverage base, `96-mutation.mjs coverage base` alone from the root (19 react files): totals lines 99.5, functions 98.68, branches 99.04, statements 99.54, all matching the plan. Committed alone as `22162290` `docs(96-02): record the coverage base`; `landed coverage-base` exits 0.
- Built surface base: `pnpm build` first (exit 0), then `scripts/surface-diff.mjs snapshot` (948 exports over 10 entries). The snapshot names `QadiProvider`, `makeGateRegistry`, `outcomeOf` and `GateKind` once each and none of `KIND_FACTS`, `KindFacts`, `GateIdentity` or `sameIdentity`. Committed alone as `fdd6363e` `docs(96-02): record the surface base`; `landed surface-base` exits 0 (it exited 1 with "found 0" before the commit existed, which is the failing direction).
- `api_surface: 943` (`node scripts/check-api-surface.mjs`: 943 export(s) documented across 9 package(s)). The snapshot's 948 is the same surface counted per entry point, as in the previous phase, not a different count.
- `madge: 244 files, no cycle` (`pnpm circular`: processed 244 files, no circular dependency found).

## coverage

| File | lines | functions | branches | statements |
| ---- | ----- | --------- | -------- | ---------- |
| `GateWriter.ts` | 58/58 | 14/14 | 26/26 | 61/61 |
| `useGate.ts` | 41/41 | 14/14 | 13/14 | 48/48 |

`GateWriter.ts` is 100 on all four; `useGate.ts` is 100/100/92.85/100. Both as the plan states. The record's `head` is `phase_base`: the scorer writes the commit whose `packages/` tree the run measured, and `landed coverage-base` requires it (the plan text says the plan 01 commit; the tree is identical, so the measurement is the same, and the scorer's rule is the one that binds).

## counts at phase_base (copied by plan 03 into the `## Measurement:` block of `96-RED-EVIDENCE.md`)

| Count | Command | Figure |
| ----- | ------- | ------ |
| react vitest | `pnpm exec vitest run --project react` | 46 files, 731 tests passed |
| house-style | `node scripts/check-house-style.mjs` | 655 files clean, 3 declared switches, 86 type-test files |
| tstyche, pass 1 (tsconfig.tstyche.json) | `pnpm test:tstyche packages/react` | 9 files, 61 tests, 164 assertions, 15 suppressed |
| tstyche, pass 2 (tsconfig.test.json) | same command | 9 files, 61 tests, 164 assertions, 15 suppressed |
| api-surface | `node scripts/check-api-surface.mjs` | 943 |
| madge | `pnpm circular` | 244 files, no cycle |

## Measured, not expected

- vitest 731 tests in 46 files and house-style 655 files with 86 type-test files equal the prototype's figures.
- tstyche measures 61 tests in 9 react type-test files (164 assertions) where the prototype's 65 tests in 10 files already include this phase's new `GateKindFacts.tst.ts`: ten files minus the one new file is the nine read here, and the four-test difference is that file's pins. The base is read, not derived; nothing is edited to match.

## Task Commits

1. **Task 1: Tracer, the coverage base** - `22162290` (docs)
2. **Task 2: The built surface base, counts, summary** - `fdd6363e` (docs)

**Plan metadata:** the plan's docs commit (summary, state, roadmap).

## Files Created/Modified

- `.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-coverage-base.json` - react coverage at `phase_base`
- `.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-surface-base.json` - built public surface at `phase_base`

## Deviations from Plan

None - plan executed exactly as written. One note: the orchestrator asked for `landed surface-base` to run before the commit so a scorer defect shows early; the judge reads the commit, so it can only fail before it ("found 0", observed) and pass after (observed). The snapshot's names were checked by hand before the commit with the same eight names the judge reads. No scorer defect appeared.

## Issues Encountered

A Stryker run from another checkout (`qadi-audit-fixes`) was active on the machine during the coverage run; it shares no files with this tree and the coverage figures match the plan exactly. No `.vitest/` or `.stryker-tmp/` was left.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 03: the coverage base, the surface base and the counts exist. Requirements WX-01, WX-03 and WX-05 are not marked complete; they close at verification.

## Self-Check: PASSED

- `96-coverage-base.json` and `96-surface-base.json` exist; commits `22162290` and `fdd6363e` are ancestors of HEAD, each holds exactly its one file and the one trailer.
- `landed coverage-base` and `landed surface-base` exit 0; no `.vitest/`, `.stryker-tmp/` or scratch file is left; nothing outside `.planning/` changed.

---
*Phase: QD-96-gate-kind-facts-live-beside-gatekind*
*Completed: 2026-11-28*
