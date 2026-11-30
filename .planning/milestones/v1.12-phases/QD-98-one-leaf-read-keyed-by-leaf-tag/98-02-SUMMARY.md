---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 02
subsystem: testing
tags: [coverage, public-surface, madge, api-surface, baseline, core, http]

requires:
  - phase: QD-98-one-leaf-read-keyed-by-leaf-tag
    provides: 98-mutation.mjs (coverage base, landed coverage-base and surface-base judges)
provides:
  - "98-coverage-base.json: core and http coverage totals and the nine touched core files' covered and total per metric at phase_base"
  - "98-surface-base.json: the built public surface of every public package at phase_base (951 names over 10 entry points)"
  - "the api-surface (946), madge (244 files, no cycle), core and http vitest, tstyche, house-style and bench counts at phase_base"
affects: [98-03, 98-04, 98-12, 98-14, 98-18, 98-19]

phase_base: 1e791b0316ed1472d651d7ee6d9732e75dd9cf97
plan_head_before: d48d9ede6f5c6eff9eaeaee8193ab7e00bc39d90
plan_head_after: ad67250dc0a6cb9c6ef2a21ecc7f2c04283b372f
commits: 2
coverage_commit: 4645648c
surface_commit: ad67250d
api_surface: 946
surface_snapshot_total: 951
madge: 244 files, no cycle

estimate:
  tokens: 70000
  tasks: 2
actuals:
  tokens: 23500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["coverage compared per touched file as covered over total", "surface snapshot compared name by name and kind by kind"]

key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-coverage-base.json
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-surface-base.json
  modified: []

key-decisions:
  - "The surface record is judged against the snapshot's own total, 951, as plan 01 set SURFACE_TOTAL. Gate 13 prints 946, and 946 stays the figure every per-commit proof cites for check-api-surface.mjs"

requirements-completed: []
requirements-addressed: [WX-03, WX-05]

duration: 2 min (wall clock as the system reports it; the runs themselves were the work)
completed: 2026-11-29
status: complete
---

# Phase 98 Plan 02: the coverage and surface bases Summary

**The coverage base (core 95+ and http 90+ per metric, with the nine touched core files per file) and the built public-surface base of all ten entry points. Both were taken on the unchanged tree and each was committed alone, coverage first. Every base count plan 03 copies is written below as measured.**

## Performance

- **Started:** 2026-11-29T10:22:30Z
- **Completed:** 2026-11-29T10:24:32Z (system clock)
- **Tasks:** 2
- **Files created:** 2 records, plus this summary

## Accomplishments

- `98-mutation.mjs coverage base` ran its two path-filtered vitest coverage runs from the root, one after the other, with reports under the scratch root. It wrote `98-coverage-base.json` with `head` equal to `phase_base`. No root `.vitest/` was left.
- `98-surface-base.json` holds the built surface at `phase_base`. It names `MissingResourceId` (kind `both`) under `@qadi/core` and `MissingResourceIdResponse` (kind `value`) under `@qadi/http`, and nowhere names `ScopedName` or `leafName`. `node scripts/check-api-surface.mjs` printed exactly 946, so the WX-03 boundary holds.
- `landed coverage-base`, `landed surface-base` and `landed base` all print ok.
- No file outside `.planning/` differs between `phase_base` and HEAD. The clean-tree status prints nothing.

## Measurement (at phase_base, never carried from Phase 97)

| Measure | Result |
| ------- | ------ |
| `node scripts/check-api-surface.mjs` | `api-surface: 946 export(s) documented across 9 package(s)` |
| `98-surface-base.json` total | 951 names over 10 entry points (audit 72, core 548, devtools 142, devtools/react 15, http 75, predicate-prisma 10, predicate-sql 6, promise 4, react 62, testing 17) |
| `pnpm circular` | `Processed 244 files (68 warnings)`, `No circular dependency found!` |
| `pnpm exec vitest run --project core` | 92 test files, 2885 tests, all passed |
| `pnpm exec vitest run --project http` | 15 test files, 310 tests, all passed |
| `node scripts/run-tstyche.mjs`, pass 1 (`tsconfig.tstyche.json`, floatingEffect off) | 87 test files; tests 482 passed, 1 skipped, 483 total; assertions 1062 passed, 3 fixme, 3 skipped, 1068 total |
| `node scripts/run-tstyche.mjs`, pass 2 (`tsconfig.test.json`, floatingEffect on) | 87 test files; tests 481 passed, 2 skipped, 483 total; assertions 1062 passed, 6 skipped, 1068 total |
| `node scripts/check-house-style.mjs` | `house-style: 659 file(s) clean (3 declared switch(es), 87 type-test file(s))` |
| `grep -c "bench(" packages/core/bench/Evaluate.bench.ts` | 37 |
| `grep -rn "without a relation" packages features` | no line (exit 1): the RED phrase is free at the base |

## coverage_base (98-coverage-base.json)

| Package | Files | Lines | Functions | Branches | Statements | Floor |
| ------- | ----- | ----- | --------- | -------- | ---------- | ----- |
| core | 92 | 99.89 | 99.78 | 98.4 | 99.64 | 95 |
| http | 22 | 100 | 100 | 100 | 100 | 90 |

Touched core files, covered of total (lines, functions, branches, statements):

| File | Lines | Functions | Branches | Statements |
| ---- | ----- | --------- | -------- | ---------- |
| `PortAccess.ts` | 59/59 | 29/29 | 12/12 | 64/64 |
| `ScopedLeaf.ts` | 4/4 | 3/3 | 6/6 | 5/5 |
| `PortDescription.ts` | 13/13 | 9/9 | 2/2 | 14/14 |
| `Errors.ts` | 12/12 | 3/3 | 0/0 | 12/12 |
| `DecisionHistory.ts` | 58/58 | 35/35 | 11/12 | 60/60 |
| `SignatureHistory.ts` | 65/65 | 39/39 | 28/28 | 69/69 |
| `RelationshipResolver.ts` | 32/32 | 18/18 | 6/6 | 37/37 |
| `Walk.ts` | 167/167 | 46/46 | 104/107 | 182/182 |
| `Predicate.ts` | 178/178 | 92/92 | 67/67 | 207/207 |

The coverage runs' test counts match the plain project runs (core 92 files and 2885 tests, http 15 files and 310 tests).

## Task Commits

1. **Task 1: coverage base (tracer)** - `4645648c` `docs(98-02): record the coverage base`. The tracer gate re-ran `landed coverage-base`, which printed ok, before Task 2 began.
2. **Task 2: surface base** - `ad67250d` `docs(98-02): record the surface base`

**Plan metadata:** the `docs(98-02): complete the coverage and surface bases plan` commit that carries this summary, STATE.md and ROADMAP.md.

## Decisions Made

- The surface record's `head` field is the commit the snapshot was taken on, `4645648c` (the coverage commit, which changes only `.planning/`). Its `phase_base` field is `phase_base`. The built `lib/` is the `phase_base` source, because nothing outside `.planning/` differs.

## Deviations from Plan

None. The plan states the surface record's total as 946, but per plan 01's recorded deviation the snapshot totals 951. The five names `@qadi/devtools` and `@qadi/devtools/react` share are counted once per entry point. The scorer already judges 951 (`SURFACE_TOTAL`), and gate 13's 946 was checked separately. No record was edited.

## Issues Encountered

None. No Stryker, vitest or bench process from another checkout was running at any point (checked with `ps` before the first run). Every heavy runner ran alone, in the background, one after the other.

## Effect-native module check

Not applicable. This plan only ran committed scripts and wrote records under `.planning/`.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 03 copies the Measurement table above into `98-RED-EVIDENCE.md`'s `## Measurement:` block.
- Built `lib/` output from `phase_base` is in place (gitignored).

## Self-Check: PASSED

- `98-coverage-base.json`, `98-surface-base.json` and `98-02-SUMMARY.md` exist.
- `4645648c` and `ad67250d` are ancestors of HEAD, in that order. Each holds exactly its one record and the one trailer.
- `landed coverage-base`, `landed surface-base` and `landed base` print ok.
- No `.vitest/` or `.stryker-tmp/` is left, and the clean-tree status prints nothing.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*
