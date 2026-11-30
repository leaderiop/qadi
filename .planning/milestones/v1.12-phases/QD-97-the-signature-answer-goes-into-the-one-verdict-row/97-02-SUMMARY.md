---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 02
subsystem: testing
tags: [coverage, public-surface, madge, api-surface, baseline, core, devtools]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: 97-mutation.mjs (coverage base, landed coverage-base and surface-base judges)
provides:
  - "97-coverage-base.json: core and devtools coverage totals and the touched files' covered and total per metric at phase_base"
  - "97-surface-base.json: the built public surface of every public package at phase_base (948 names over 10 entry points)"
  - "the api-surface (943), madge (244 files, no cycle), core and devtools vitest, tstyche and house-style counts at phase_base"
affects: [97-03, 97-09, 97-12, 97-17, 97-18]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 562d7ae9
plan_head_after: d3cc3675f922ca22b2f0736c42816cec495d0b88
commits: 3
coverage_commit: 1fea84b5
scorer_fix_commit: da888c68
surface_commit: d3cc3675
api_surface: 943
surface_snapshot_total: 948
madge: 244 files, no cycle

actuals:
  tokens: 9000
  tasks: 2
  commits: 3

tech-stack:
  added: []
  patterns: ["coverage compared per touched file as covered over total", "surface snapshot compared name by name and kind by kind"]

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-coverage-base.json
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-surface-base.json
  modified:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-mutation.mjs

key-decisions:
  - "The surface snapshot's own total (948, names summed over ten entry points) is what the scorer judges the record by; gate 13's 943 counts the five names @qadi/devtools and @qadi/devtools/react share once per package, and is checked separately"

requirements-completed: []
requirements-addressed: [WX-03, WX-05]

duration: 15 min
completed: 2026-11-28
status: complete
---

# Phase 97 Plan 02: the coverage and surface bases Summary

**The coverage base (core 95+, devtools 90+ per metric, eight core files and `Remedies.ts` per file) and the built public-surface base of all ten entry points, both taken on the unchanged tree and committed first and alone, with every base count of the evidence file's measurement block written down as measured.**

## Performance

- **Duration:** 15 min
- **Tasks:** 2
- **Files modified:** 3 (two records created, the scorer corrected)

## Accomplishments

- `97-mutation.mjs coverage base` ran its two path-filtered vitest coverage runs from the root (reports under the scratch root) and wrote `97-coverage-base.json` with `head` equal to `phase_base`.
- `97-surface-base.json` holds the built surface at `phase_base`; `@qadi/core` names `SignatureAnswer`, `signatureAnswerFromSignatures` and `actedAnswerFromEvents` and none of `isHeld`, `LeafOutcome`, `SignatureOutcome`, `ActedOutcome`, `signatureOutcomeFromSignatures`, `actedOutcomeFromEvents`. `node scripts/check-api-surface.mjs` printed exactly 943 (the WX-03 boundary holds).
- Both `landed coverage-base` and `landed surface-base` pass, and `landed base` still passes after the scorer fix.

## base_counts (measured at phase_base, never carried from Phase 96's react figures)

| Measure | Result |
| ------- | ------ |
| `node scripts/check-api-surface.mjs` | 943 export(s) documented across 9 package(s) |
| `97-surface-base.json` total | 948 names over 10 entry points (audit 72, core 545, devtools 142, devtools/react 15, http 75, predicate-prisma 10, predicate-sql 6, promise 4, react 62, testing 17) |
| `pnpm circular` | 244 files processed (68 warnings), no circular dependency found |
| `vitest run --project core` | 89 test files, 2876 tests, all passed |
| `vitest run --project devtools` | 115 test files, 2124 tests, all passed |
| `node scripts/run-tstyche.mjs`, pass 1 (`tsconfig.tstyche.json`, floatingEffect off) | 87 test files; 482 tests passed, 1 skipped, 483 total; assertions 1060 passed, 3 fixme, 3 skipped, 1066 total |
| `node scripts/run-tstyche.mjs`, pass 2 (`tsconfig.test.json`, floatingEffect on) | 87 test files; 481 tests passed, 2 skipped, 483 total; assertions 1060 passed, 6 skipped, 1066 total |
| `node scripts/check-house-style.mjs` | 656 file(s) clean (3 declared switch(es), 87 type-test file(s)) |

The core Stryker count in the plan's probe (2441 tests) is a different measure (the tests Stryker's initial run selects); the 2876 above is the whole core project.

## coverage_base (97-coverage-base.json)

| Package | Files | Lines | Functions | Branches | Statements | Floor |
| ------- | ----- | ----- | --------- | -------- | ---------- | ----- |
| core | 92 | 99.89 | 99.78 | 98.4 | 99.64 | 95 |
| devtools | 72 | 99.83 | 99.52 | 98.78 | 99.71 | 90 |

Touched files, covered of total (lines, functions, branches, statements):

| File | Lines | Functions | Branches | Statements |
| ---- | ----- | --------- | -------- | ---------- |
| core `SignatureMatch.ts` | 5/5 | 3/3 | 3/3 | 5/5 |
| core `LeafNeeds.ts` | 34/34 | 20/20 | 32/32 | 40/40 |
| core `SignatureHistory.ts` | 65/65 | 39/39 | 28/28 | 69/69 |
| core `DecisionHistory.ts` | 54/54 | 33/33 | 7/8 | 56/56 |
| core `PortAccess.ts` | 61/61 | 29/29 | 12/12 | 66/66 |
| core `Walk.ts` | 167/167 | 46/46 | 104/107 | 182/182 |
| core `ScopedLeaf.ts` | 4/4 | 3/3 | 6/6 | 5/5 |
| core `Predicate.ts` | 178/178 | 92/92 | 67/67 | 207/207 |
| devtools `Remedies.ts` | 166/166 | 115/115 | 67/67 | 192/192 |

`index.ts` is excluded from the coverage include by the scorer's own `--coverage.exclude` (the plan's command), so it is not a touched file of the record.

## Task Commits

1. **Task 1: coverage base (tracer)** - `1fea84b5` (docs) `docs(97-02): record the coverage base`
2. **Scorer correction (deviation, below)** - `da888c68` (fix) `fix(97-02): judge the surface base against the snapshot's own total`
3. **Task 2: surface base** - `d3cc3675` (docs) `docs(97-02): record the surface base`

**Plan metadata:** the `docs(97-02): complete the surface and coverage bases plan` commit that carries this summary, STATE.md and ROADMAP.md.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The scorer judged the surface record against gate 13's figure instead of the snapshot's**
- **Found during:** Task 2 (first real `surface-base` record)
- **Issue:** `97-mutation.mjs` had `SURFACE_TOTAL = 943` and refused a surface record whose `total` was not 943. The snapshot `scripts/surface-diff.mjs` writes sums names over every entry point (10, including `@qadi/devtools/react`), so its total is 948: five names (`AskedQuestionLike`, `DiagnosticsOptions`, `DiagnosticsSnapshot`, `DiagnosticsStatus`, `TimelineStatus`) appear in both `@qadi/devtools` and `@qadi/devtools/react`. `scripts/check-api-surface.mjs` counts per package and prints 943. The plan said the record carries "the total 943", conflating the two figures. The WX-03 boundary itself (gate 13's count is exactly 943, and the three names the move removes are there) holds, so no record was edited to fit.
- **Fix:** `SURFACE_TOTAL` is 948 with a comment naming the difference, and the self-test's pin on the constant reads 948. The record was not edited.
- **Files modified:** `.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-mutation.mjs`
- **Verification:** `node 97-mutation.mjs --self-test` ends `self-test: 188 passed`; oxlint is clean; `landed base`, `landed coverage-base` and `landed surface-base` all print ok.
- **Committed in:** `da888c68`, its own commit before the surface base (the plan's table has the surface commit hold exactly the one record, so the fix could not ride in it). Plan 03's stray/commit check needs a `STRAY_EXPLAINED` entry for this subject, and plan 04's compare of the surface record with a later snapshot is by name and kind, not by total; the `total` at and after the move is 951 (948 + 6 added - 3 removed), against gate 13's 946.

---

**Total deviations:** 1 auto-fixed (1 bug in the scorer's judged constant).
**Impact on plan:** The records are exactly what the plan asked for; the extra commit is a `.planning/` script fix with no change outside `.planning/`.

## Issues Encountered

- Another repository's vitest and bench processes (`qadi-audit-fixes`) were running during Task 1 on the same machine. They share no working tree with this one, so no heavy runner of this tree overlapped; the coverage figures are exact counts and do not depend on timing.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 03 copies the counts above into `97-RED-EVIDENCE.md`'s `## Measurement:` block and adds `da888c68` to `STRAY_EXPLAINED`.
- Built `lib/` output is in place at `phase_base` (gitignored); the tree is clean apart from the owner's own paths.

## Self-Check: PASSED

- `97-coverage-base.json`, `97-surface-base.json` and `97-02-SUMMARY.md` exist.
- `1fea84b5`, `da888c68` and `d3cc3675` are ancestors of HEAD, each carrying the one trailer.
- `landed coverage-base`, `landed surface-base` and `landed base` print ok.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
