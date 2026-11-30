---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 02
subsystem: testing
tags: [coverage, public-surface, madge, api-surface, benchmark, baseline]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: 95-mutation.mjs (coverage base, landed coverage-base and surface-base judges)
provides:
  - 95-coverage-base.json, the devtools and model coverage and the five touched files' counts at phase_base
  - 95-surface-base.json, the built public surface at phase_base
  - the api-surface count (943), the madge count (244 files, no cycle) and the measured cost of D-24
affects: [QD-95 plans 03, 19, 20, 21]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 7301d44996158332350c4adda1ca53d2235db2d5
plan_head_after: 317b140a12846984ef9d80853d0d2270be9ed68e
commits: 2
coverage_commit: 5c5ade40
surface_commit: 317b140a12846984ef9d80853d0d2270be9ed68e
api_surface: 943
madge: 244 files, no cycle

actuals:
  tokens: 14000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["throwaway cost probe on a scratch clone, removed afterwards"]

key-files:
  created:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-coverage-base.json
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-surface-base.json
  modified: []

key-decisions:
  - "The cost of D-24 is stated as measured, not expected: the parts compare ran 1.0-4.0 ns per call and sameFields 160.6-165.6 ns per call"

requirements: [WX-05, WX-03]
requirements-completed: []

duration: 12 min
completed: 2026-11-27
status: complete
---

# Phase 95 Plan 02: The coverage base, the built surface, the export count, the madge count and the pair writer's measured cost Summary

**The coverage base and the built public surface recorded at `phase_base`, each committed alone and judged by its landed check, with the api-surface count at 943, madge at 244 files with no cycle, and the held-snapshot cost measured on a scratch clone (parts compare about 1-4 ns, `sameFields` about 160-166 ns per call).**

## Performance

- **Duration:** about 12 min
- **Completed:** 2026-11-27T21:30Z
- **Tasks:** 2
- **Files modified:** 2 created under `.planning/`, nothing outside it

## Accomplishments

- Coverage base measured alone with `95-mutation.mjs coverage base` at `phase_base` (111 files, 2092 tests passed): devtools totals lines 99.83, functions 99.52, branches 98.78, statements 99.71 over 72 files (floor 90). Model sum over `src/model/`: lines 1818/1819, functions 792/793, branches 1129/1135, statements 2090/2093 (floor 95). Committed alone as `5c5ade40` `docs(95-02): record the coverage base`; `landed coverage-base` exits 0.
- Built surface base: `pnpm build` first, then `scripts/surface-diff.mjs snapshot` (948 exports over 10 entries) at `phase_base`. Committed alone as `317b140a12846984ef9d80853d0d2270be9ed68e` `docs(95-02): record the surface base`; `landed surface-base` exits 0 (and before the commit it exited 1 with "found 0").
- `api_surface: 943` (`node scripts/check-api-surface.mjs`: 943 export(s) documented across 9 package(s)). The surface snapshot's 948 is the same surface counted per entry point (a name exported from two entries counts twice), not a different count.
- `madge: 244 files, no cycle` (`pnpm circular`: processed 244 files, no circular dependency found).
- The cost of D-24 was measured on a scratch clone of `phase_base` that is removed; no file outside `.planning/` changed and no cost file is in the repository.

## coverage

| File | lines | functions | branches | statements |
| ---- | ----- | --------- | -------- | ---------- |
| ConfigurePrologue.ts | 8/8 | 2/2 | 4/4 | 10/10 |
| ExternalStore.ts | 49/49 | 18/18 | 21/21 | 57/57 |
| TimelineFeed.ts | 29/29 | 23/23 | 4/4 | 33/33 |
| DiagnosticsFeed.ts | 45/45 | 22/22 | 14/14 | 49/49 |
| GatesFeed.ts | 86/86 | 19/20 | 50/50 | 94/94 |

## cost

Node v26.13.0, scratch clone of `phase_base`, `sameFields` imported from the clone's `ExternalStore.ts` (type stripping), 2·10^5 warm-up calls then 2·10^6 timed calls per form, `process.hrtime.bigint()`, run alone.

| run | parts ns/call | sameFields ns/call | node |
| --- | ------------- | ------------------ | ---- |
| 1 | 1.28 | 165.60 | v26.13.0 |
| 2 | 1.00 | 163.64 | v26.13.0 |
| 3 | 4.03 | 160.58 | v26.13.0 |

Allocation: comparing the two parts of a held snapshot by identity allocates nothing; `sameFields` over a freshly built two-field literal allocates the literal, two `Object.entries` arrays with their tuples and a `Map`.

Measured, not expected: D-24 expected 2-5 ns and about 180-190 ns. The parts compare measured 1.0-1.3 ns in two runs (below the expected band, the loop inlines two identity checks) and 4.0 ns in the third; `sameFields` measured 160.6-165.6 ns, below the expected band. The ratio, about 40-160x, is the figure plan 03 copies into the `## Measurement:` block of `95-RED-EVIDENCE.md`.

## Task Commits

1. **Task 1: Tracer, the coverage base** - `5c5ade40` (docs)
2. **Task 2: The built surface base, counts, cost, summary** - `317b140a` (docs)

**Plan metadata:** the plan's docs commit (summary, state, roadmap).

## Files Created/Modified

- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-coverage-base.json` - coverage at `phase_base`
- `.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-surface-base.json` - built surface at `phase_base`

## Decisions Made

None beyond the plan; the cost figures are recorded as measured.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None. The tracer gate passed: `landed coverage-base` exited 0 before the surface work began.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for plan 03: the surface base, the coverage base and the cost figures exist. Requirements WX-05 and WX-03 are not marked complete; they close at verification.

## Self-Check: PASSED

- `95-coverage-base.json` and `95-surface-base.json` exist; commits `5c5ade40` and `317b140a` are ancestors of HEAD, each holds exactly its one file and the one trailer.
- `landed coverage-base` and `landed surface-base` exit 0; no `.vitest/`, `.stryker-tmp/` or cost file is left; nothing outside `.planning/` changed.

---
*Phase: QD-95-the-configure-prologue-owns-the-held-input*
*Completed: 2026-11-27*
