---
phase: QD-99-the-review-s-small-finds
plan: 02
subsystem: testing
tags: [coverage, public-surface, vitest, madge, tstyche, phase-judges]

requires:
  - phase: QD-99-the-review-s-small-finds
    provides: "99-mutation.mjs (coverage base, landed coverage-base, landed surface-base) and phase_base in 99-mutation-base.json (plan 01)"
provides:
  - "99-coverage-base.json: core, react and devtools coverage totals and every touched src file's covered and total per metric at phase_base"
  - "99-surface-base.json: the built public surface of every public package at phase_base, 951 exports over 10 entries"
  - "The base counts plan 03 copies into the evidence file's Measurement block (madge, vitest per project, tstyche both passes, house style, oxlint, surface total, gate 13)"
affects: [99-03, 99-07, 99-08, 99-09, 99-10, 99-11, 99-15]

actuals:
  tokens: 22080
  tasks: 2
  commits: 2
plan_head_before: 2d7e3496e9e75a35ed17e3287be7e1855f927b56
plan_head_after: 96cfd3be89d0010f82f4ae9468cc55c47234368b

tech-stack:
  added: []
  patterns:
    - "Coverage is path-filtered per package (test dir plus --coverage.include/exclude), never --project, its reports under the scratch root"
    - "The surface base is taken from the built lib/ right after pnpm build on the clean tree, with --phase-base recorded"

key-files:
  created:
    - .planning/phases/QD-99-the-review-s-small-finds/99-coverage-base.json
    - .planning/phases/QD-99-the-review-s-small-finds/99-surface-base.json
  modified: []

key-decisions:
  - "The scorer read the real coverage summaries and the real snapshot correctly on first use, so 99-mutation.mjs was not edited and plan 02's commits hold only their one record each"
  - "The surface snapshot's total is 951 over 10 entries while gate 13 prints 946 over 9 packages; both are recorded, because the snapshot counts the names @qadi/devtools and @qadi/devtools/react share once per entry point"

requirements-completed: []

coverage:
  - id: D1
    description: "The coverage base of core, react and devtools at phase_base, every floor met and every touched file recorded, committed alone"
    requirement: WX-05
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs landed coverage-base"
        status: pass
      - kind: unit
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs --self-test (self-test: 248 passed; plants a record with no file, a missing touched file and a total below its floor)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The surface base of every public package at phase_base, naming the five hydration types and the two port values with their kinds, committed alone after the coverage base"
    requirement: WX-03
    verification:
      - kind: other
        ref: "node .planning/phases/QD-99-the-review-s-small-finds/99-mutation.mjs landed surface-base"
        status: pass
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 99-surface-base.json 99-surface-base.json (equal, 951 exports over 10 entries)"
        status: pass
      - kind: other
        ref: "node scripts/check-api-surface.mjs (946 export(s) documented across 9 package(s))"
        status: pass
    human_judgment: false
  - id: D3
    description: "The base counts for plan 03's Measurement block, each with its command"
    requirement: WX-03
    verification:
      - kind: other
        ref: "pnpm circular; pnpm exec vitest run --project core|http|react|devtools; node scripts/run-tstyche.mjs; node scripts/check-house-style.mjs; pnpm exec oxlint (each exit 0)"
        status: pass
    human_judgment: false

duration: 3min
completed: 2026-11-29
status: complete
---

# Phase 99 Plan 02: The coverage base and the surface base Summary

**The coverage base and the built public surface, both taken at `phase_base` `90292c45` on the unchanged tree. Coverage: core 92 files, react 19, devtools 73, all above their floors, with all 20 touched src files recorded. Surface: 951 exports over 10 entries, and gate 13 reads 946. Each record is committed alone. Every base count plan 03 copies is listed below.**

phase_base: 90292c451c57269190bedf3ab86b4b62d24e4f4e
coverage_base_record: 0209840b (`docs(99-02): record the coverage base`, `99-coverage-base.json`)
surface_base_record: 96cfd3be (`docs(99-02): record the surface base`, `99-surface-base.json`)

## Performance

- **Duration:** about 3 min of wall clock (2026-11-29T22:01:13Z to 22:04:02Z)
- **Tasks:** 2
- **Files created:** 2 records, plus this summary

## Base counts (for plan 03's `## Measurement:` block)

All were measured at `phase_base`, with nothing outside `.planning/` changed. Each ran alone from the repository root with stdin closed (`< /dev/null`).

| Measure | Command | Figure |
| ------- | ------- | ------ |
| madge | `pnpm circular` | `Processed 244 files (840ms) (68 warnings)`, `✔ No circular dependency found!` |
| vitest core | `pnpm exec vitest run --project core` | 95 files passed, 3246 tests passed, 0 skipped |
| vitest http | `pnpm exec vitest run --project http` | 16 files passed, 312 tests passed, 0 skipped |
| vitest react | `pnpm exec vitest run --project react` | 47 files passed, 735 tests passed, 0 skipped |
| vitest devtools | `pnpm exec vitest run --project devtools` | 115 files passed, 2124 tests passed, 0 skipped |
| tstyche pass 1 | `node scripts/run-tstyche.mjs` (`tsconfig.tstyche.json`, floatingEffect off) | Test files 88 passed of 88; Tests 496 passed, 1 skipped, 497 total; Assertions 1076 passed, 3 fixme, 3 skipped, 1082 total; Suppressed 124 matched of 124 |
| tstyche pass 2 | the same run (`tsconfig.test.json`, floatingEffect on) | Test files 88 passed of 88; Tests 495 passed, 2 skipped, 497 total; Assertions 1076 passed, 6 skipped, 1082 total; Suppressed 124 matched of 124 |
| house style | `node scripts/check-house-style.mjs` | `house-style: 664 file(s) clean (3 declared switch(es), 88 type-test file(s))` |
| oxlint | `pnpm exec oxlint` | exit 0, 0 errors, 53 warnings, every one in the owner's untracked `.codex/hooks/` (no tracked file warns). oxlint 1.92.0 prints no summary line. `pnpm exec oxlint --ignore-pattern '.codex/**'` prints nothing and exits 0 |
| surface snapshot | `node scripts/surface-diff.mjs compare 99-surface-base.json 99-surface-base.json` | `surface-diff: equal, 951 exports over 10 entries` |
| gate 13 | `node scripts/check-api-surface.mjs` | `api-surface: 946 export(s) documented across 9 package(s)` |

## The coverage base

Command per package, from the record: `pnpm exec vitest run packages/<pkg>/test --coverage.enabled "--coverage.include=packages/<pkg>/src/**" --coverage.exclude=packages/<pkg>/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=<S>/coverage-base-<pkg>`, run through `node <D>99-mutation.mjs coverage base`. Each run wrote its reports under the scratch root `<S>`, never into the tree.

| Package | Floor | Files | Lines | Functions | Branches | Statements |
| ------- | ----- | ----- | ----- | --------- | -------- | ---------- |
| core | 95 | 92 | 99.89 | 99.78 | 98.41 | 99.64 |
| react | 90 | 19 | 99.5 | 98.68 | 99.04 | 99.54 |
| devtools | 90 | 73 | 99.83 | 99.52 | 98.78 | 99.71 |

Touched files, covered/total (lines, functions, branches, statements):

| File | Lines | Functions | Branches | Statements |
| ---- | ----- | --------- | -------- | ---------- |
| `core/src/DecisionHistory.ts` | 65/65 | 39/39 | 11/12 | 67/67 |
| `core/src/SignatureHistory.ts` | 72/72 | 43/43 | 28/28 | 76/76 |
| `core/src/SignatureMatch.ts` | 5/5 | 3/3 | 7/7 | 5/5 |
| `react/src/HydrationEvent.ts` | 33/33 | 16/16 | 2/2 | 38/38 |
| `react/src/HydrationEngine.ts` | 96/96 | 27/27 | 37/37 | 103/103 |
| `react/src/DeveloperSignals.ts` | 59/59 | 31/31 | 22/22 | 63/63 |
| `react/src/GateWriter.ts` | 59/59 | 14/14 | 25/25 | 62/62 |
| `react/src/QadiAtoms.ts` | 29/29 | 11/11 | 8/8 | 31/31 |
| `react/src/SeededQuestion.ts` | 44/44 | 7/7 | 27/28 | 47/47 |
| `react/src/SeededDecision.ts` | 18/19 | 9/10 | 0/0 | 20/21 |
| `devtools/src/model/DiagnosticsFeed.ts` | 41/41 | 20/20 | 10/10 | 45/45 |
| `devtools/src/model/TimelineFeed.ts` | 27/27 | 21/21 | 4/4 | 31/31 |
| `devtools/src/model/TimelineStore.ts` | 25/25 | 10/10 | 12/12 | 31/31 |
| `devtools/src/model/ExternalStore.ts` | 54/54 | 20/20 | 25/25 | 63/63 |
| `devtools/src/model/HydrationView.ts` | 10/10 | 6/6 | 14/14 | 11/11 |
| `devtools/src/react/QuestionsPanel.tsx` | 67/67 | 34/34 | 32/32 | 71/71 |
| `devtools/src/react/useSimulationSession.ts` | 19/19 | 9/9 | 14/16 | 24/24 |
| `devtools/src/react/StoppedBox.tsx` | 16/16 | 5/5 | 10/10 | 18/18 |
| `devtools/src/react/TimelineNotice.tsx` | 11/11 | 4/4 | 0/0 | 12/12 |
| `devtools/src/react/DiagnosticsNotice.tsx` | 21/21 | 8/8 | 2/2 | 26/26 |

The record's `head` and `phase_base` both equal `90292c45`. The file counts match each package's `src/` minus its `index.ts` (20, 74 and 93 files on disk). The vitest totals of the coverage runs match the plain `--project` runs above.

## The surface base

The snapshot was taken by `node scripts/surface-diff.mjs snapshot 99-surface-base.json --phase-base 90292c451c57269190bedf3ab86b4b62d24e4f4e`, right after `pnpm build` (exit 0) on the clean tree. Entries (names, of which `both`):

| Entry | Names | Both |
| ----- | ----- | ---- |
| `@qadi/audit` | 72 | 22 |
| `@qadi/core` | 548 | 72 |
| `@qadi/devtools` | 142 | 10 |
| `@qadi/devtools/react` | 15 | 2 |
| `@qadi/http` | 75 | 9 |
| `@qadi/predicate-prisma` | 10 | 1 |
| `@qadi/predicate-sql` | 6 | 1 |
| `@qadi/promise` | 4 | 0 |
| `@qadi/react` | 62 | 4 |
| `@qadi/testing` | 17 | 0 |

`@qadi/react` lists `HydrationDrop`, `HydrationDropReporter`, `HydrationMismatch`, `HydrationMismatchReporter` and `DecisionEntry`, each as `type`. `@qadi/core` lists `decisionHistoryPort` and `signatureHistoryPort`, each as `value`. The ten entries are every `exports` key, with a types target, of the nine public packages. The total is 951 against gate 13's 946: the snapshot counts the names `@qadi/devtools` and `@qadi/devtools/react` share once per entry point, which matches the Phase 98 close.

## Task Commits

1. **Task 1 (tracer): the coverage base**: `0209840b` `docs(99-02): record the coverage base`, holding only `99-coverage-base.json`, with the one trailer. Tracer gate (auto mode): `landed coverage-base` passed again after the commit, so expansion went ahead.
2. **Task 2: the surface base and the base counts**: `96cfd3be` `docs(99-02): record the surface base`, holding only `99-surface-base.json`, with the one trailer.

Both are plan commits two and three after `phase_base`. No commit from `phase_base` to either changes a file outside `.planning/`.

## Decisions Made

See key-decisions. Effect-native module check: not applicable. No code was written, and the records are produced by committed phase scripts and repo scripts.

## Deviations from Plan

None. The plan was executed as written.

## Issues Encountered

- A script from the owner's other checkout (`qadi-audit-fixes`, `stryker-core.sh`) sat in its own quiet-wait loop (`quiet.sh`) for the whole plan. No Stryker process from it started before or during any coverage run, the build or any measurement, so no run overlapped one. It was not signalled.
- A root `coverage/` directory from an earlier run (gitignored, timestamped before this plan) is in the tree. It was left alone, because this plan's coverage reports went under the scratch root. No root `.vitest/` or `.stryker-tmp/` was left.

## User Setup Required

None.

## Next Phase Readiness

Plan 03 is next: the phase check's shared modes. It copies the base counts above into `99-RED-EVIDENCE.md`'s `## Measurement:` block. Every code commit compares against `99-surface-base.json` (equal, 946 at gate 13), and the coverage close compares against `99-coverage-base.json`.

---
*Phase: QD-99-the-review-s-small-finds*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: 99-coverage-base.json, 99-surface-base.json
- FOUND: 0209840b and 96cfd3be are ancestors of HEAD
- `landed coverage-base: ok`, `landed surface-base: ok`
