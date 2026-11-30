---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 06
subsystem: testing
tags: [hydration, planners, house-style, budget, red-evidence, madge]

requires:
  - phase: QD-93 plan 02
    provides: "93-check.mjs modes export-only, seam, scan-forbidden, commit, circular --record, variant, scratch"
  - phase: QD-93 plan 05
    provides: "93-earlier-checks.mjs rehearsed against the export and seam subjects"
provides:
  - "planDehydration, planHydration, DehydrationPlan and HydrationPlan exported in place from HydrationEngine.ts, none in the barrel"
  - "HYDRATION_SEAM_BUDGET, HYDRATION_SEAM_BUDGET_NAMES, HYDRATION_SEAM_TOKEN, HYDRATION_SEAM_LINES and the checks [hydration-seam], [hydration-seam-names], [hydration-seam-table] in scripts/check-house-style.mjs"
  - "AGENTS.md section 13 bullet 'The hydration seam has one caller per side.' and its | Hydration seam | Count | Why | table"
  - "93-RED-EVIDENCE.md Plan 06: two madge verdicts, the rule seen failing three ways, the test-scope control"
affects: [QD-93 plan 07, QD-93 plan 09, QD-93 plan 12]

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: d47012c60f080ceb8830ba26f85af5e5cceefc00
plan_head_after: 5c76cee3a68ed1af0473845486fd48c1d6330a93

tech-stack:
  added: []
  patterns: ["a package-private test surface guarded in source by a counted house-style budget, with a names guard and a table in AGENTS.md, rather than by non-export"]

key-files:
  created:
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-06-SUMMARY.md
  modified:
    - packages/react/src/HydrationEngine.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-RED-EVIDENCE.md

key-decisions:
  - "The seam budget's first-landing counts are 6, 1 and 2, exactly as predicted: the engine's two declarations, two entry-point calls, emitAll's call and the emitter import; the event module's declaration; the seeded question's import and call (decided autonomously)"
  - "The names-guard failure text reads 'it was renamed without the budget's names following', not the copied 'any more' wording, because the phase's scan-ids judge reads 'any more' as change-narrating text (decided autonomously)"
  - "Variant labels are 'hydration-seam: <what>', as plan 03 settled, so the close's evidence judge reads the first token as the mode (decided autonomously)"

requirements-completed: []

duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 93 Plan 06: The planners exported and the hydration seam guarded Summary

**The two hydration planners and both plan types are exported in place from `HydrationEngine.ts` (barrel untouched), and the very next commit adds the standing `HYDRATION_SEAM_BUDGET` rule with its AGENTS.md section 13 table; the rule was seen failing on a second planner call in `QadiAtoms.ts`, a disagreeing table count and a stale name.**

phase_base: a79258fa533ee4dbf8e249d06378d1b60444eb8b

## Commits

| Task | Commit | Subject |
| ---- | ------ | ------- |
| 1 | `8b0d4259` | refactor(93-06): export the two hydration planners and name their plans |
| 2 | `5c696235` | chore(93-06): count the hydration seam's callers in library source |
| 3 | `5c76cee3` | docs(93-06): record the export's madge verdict and the seam rule seen failing |

## Task 1: the export

Exactly the D-16 lines in `packages/react/src/HydrationEngine.ts`: `export` on `planDehydration`, `planHydration` and `interface HydrationPlan`; `planDehydration`'s return type line is `): DehydrationPlan => {`; `export interface DehydrationPlan { payload; events }` with the doc `/** What a dehydration writes, and the events it implies. */` sits directly above `HydrationPlan`'s doc. Event types stay the full union. No body line, doc comment or import changed. Run: `tsc -p packages/react/tsconfig.src.json --noEmit` clean, `vitest --project react` 45 files / 705 tests green, `pnpm circular` no cycle. `93-check.mjs export-only`, `commit` and `unchanged packages/react/src/index.ts` pass.

## Task 2: the seam rule

`scripts/check-house-style.mjs`: header paragraph for the fourteenth budget; `HYDRATION_SEAM_BUDGET` (three entries, one reason comment each), `HYDRATION_SEAM_BUDGET_NAMES`, `HYDRATION_SEAM_TOKEN = /\bplanDehydration\b|\bplanHydration\b|\bemitHydration\b/g`, `HYDRATION_SEAM_LINES` beside the untrusted-decode budget; a collector in the line loop under the same `!isTestFile && rel.startsWith("packages/")` guard; and the three checks after the untrusted-decode ones. The AGENTS.md table is found by `/^\|\s*Hydration seam\s*\|\s*Count\s*\|\s*Why\s*\|/`, a header the section 7a check's `Location | Count | Why` regex cannot match, so neither check reads the other's table.

Measured counts equal the prediction: `HydrationEngine.ts` 6, `HydrationEvent.ts` 1, `SeededQuestion.ts` 2. The scan blanks comments, so `{@link planDehydration}` on a doc continuation line and the `{@link emitHydration}` in the event module's header are not counted (the first run printed no `[hydration-seam]` failure before the table existed). AGENTS.md section 13 gains the bullet after the `outcomeOf` bullet, then the table, both free of plan, phase, decision and requirement ids.

Run: `node scripts/check-house-style.mjs` exit 0 (650 files clean); `check-dod-table`, `check-api-surface` (943), `check-doc-examples` (122 blocks) pass; `93-check.mjs seam`, `commit`, `scan-ids`, `scan-forbidden` pass; `pnpm circular` no cycle.

## Task 3: seen failing

Three blocks in `93-RED-EVIDENCE.md` under `## Plan 06`, each `result: seen failing` from a fresh clone at the seam commit, plus the two `- circular:` lines and a control note:

| Label | Edit | Failing check |
| ----- | ---- | ------------- |
| `hydration-seam: a second planHydration call in QadiAtoms.ts` | `QadiAtoms.ts` imports and calls `planHydration` | `QadiAtoms.ts:28, 336 [hydration-seam]` |
| `hydration-seam: an AGENTS.md row whose count disagrees (table)` | the `HydrationEvent.ts` row says 2 | `[hydration-seam-table] section 13 lists …HydrationEvent.ts (2)` |
| `hydration-seam: emitAll renamed to emitEach … (names)` | declaration and both calls renamed | `[hydration-seam-names] … names emitAll` |

Control (not evidence): a planner call added to `packages/react/test/DecisionOutcome.test.ts` in a fourth clone leaves `check-house-style.mjs` at exit 0. `scratch-clean` ran and `scratch-clean --check` passes. `93-earlier-checks.mjs` exits 0 (73 runs, all match) with the export and seam subjects present; `trailers` reports 16 commits since phase_base, each with the one trailer.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Names-guard message wording**
- **Found during:** Task 2
- **Issue:** the failure text copied from the untrusted-decode guard says "any more", which `93-check.mjs scan-ids` rejects as phase-relative wording in an added line.
- **Fix:** reworded to "it was renamed without the budget's names following".
- **Files modified:** scripts/check-house-style.mjs
- **Commit:** `5c696235` (fixed before the commit)

### Departures from the plan's text (decided autonomously)

- The plan's Task 3 grep `label: <name>$` matches no line the evidence writer produces (a block's heading is `### <label>`); labels are `hydration-seam: <what>` as plan 03 settled, and were checked as `^### hydration-seam: ` (3 blocks, 0 `passed, not evidence`). The plan's literal grep was not run, for the same reason plan 03 recorded.
- The `variant` kind used is `house-style` with the clone edited beforehand; `variant` does not make the edit itself.
- The `## Plan 06` heading and the control note were inserted before the two `- circular:` lines `circular --record` had already appended, so the plan's records sit under their heading.

**Total deviations:** 1 auto-fixed (Rule 1), 3 departures from the plan's text. **Impact:** none on shipped code.

## Issues Encountered

None.

## Assumption flagged by the plan

The house-style rule plus ADR-QD-099's closed `exports` map and the named barrel hold what the planners' non-export held, for package source and for consumers. Measured here: `index.ts` is byte-identical to the base, `check-api-surface` still reads 943, and a second in-package caller fails the gate. The `exports` map was not edited.

## Known Stubs

None.

## Threat Flags

None. T-93-09 is mitigated (the rule, seen failing on a second caller); T-93-10 holds (`index.ts` unchanged, api surface 943, `exports` untouched).

## Next Phase Readiness

Plan 07 can write the plan golden against the exported planners. Plan 09 swaps `emitHydration` for the three per-side emitters and must move the token (to `SEAM_STAGES.after`), the budget counts and the AGENTS.md table in one commit.

## Self-Check: PASSED

- Files: `packages/react/src/HydrationEngine.ts`, `scripts/check-house-style.mjs`, `AGENTS.md` and `93-RED-EVIDENCE.md` exist; `export const planDehydration`, `export interface DehydrationPlan`, `HYDRATION_SEAM_BUDGET` and `| Hydration seam | Count | Why |` are present.
- Commits `8b0d4259`, `5c696235` and `5c76cee3` are ancestors of HEAD, each with exactly one trailer; `93-check.mjs commit` passes for each.
- `commits:` measured from the ledger: 3 (`d47012c6..5c76cee3`).

---
*Phase: QD-93-hydration-is-tested-through-its-plan*
*Completed: 2026-11-27*
