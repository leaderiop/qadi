---
phase: QD-93-hydration-is-tested-through-its-plan
plan: 13
subsystem: react
tags: [mutation, stryker, definition-of-done, hydration]
status: complete

requires:
  - phase: QD-93 plan 12
    provides: "the planners are the engine's asserted surface, so the engine is decision logic worth a standing mutation gate"
provides:
  - "stryker.react.mjs mutates HydrationEngine.ts (SeededQuestion.ts stays out), its header names the engine, why it belongs and its four covering tests"
  - "definitions-of-done row 22 and its paragraph name the config's real seven-file list, revision 1.22"
affects: [QD-93 plan 14, QD-93 plan 17]

actuals:
  tokens: 4500
  tasks: 2
  commits: 1
plan_head_before: 7f0c09eb9ac45d5f97df833e3ed4a7c6127f0d39
plan_head_after: af2eb59184ee657bfe7de3264182af939ea5d155

tech-stack:
  added: []
  patterns: ["a file that decides joins the package's standing mutation list with its reason in the config header"]

key-files:
  created: []
  modified:
    - stryker.react.mjs
    - spec/process/definitions-of-done.md

key-decisions:
  - "The two tasks land as one commit, as the plan's output line and Task 2 specify (decided autonomously: the plan names one commit subject)"
  - "The step-22 paragraph cites ADR-QD-206 as plain text, not a link: that record is born in plan 14, so a link would dangle until then (decided autonomously)"
  - "Other records in the paragraph are plain text too, rather than guessed link targets (decided autonomously)"

requirements-completed: []

duration: 8 min
completed: 2026-11-27
---

# Phase 93 Plan 13: The hydration engine in the react mutation run Summary

`stryker.react.mjs` now mutates `HydrationEngine.ts` with its reason and covering tests in the header, and the Definition of Done's row 22 and step-22 paragraph name all seven files the config mutates.

## Accomplishments

- `mutate` gained `packages/react/src/HydrationEngine.ts` after `HydrationEvent.ts`; `SeededQuestion.ts` stays out. No other key changed (`thresholds`, `ignoreStatic`, `coverageAnalysis` untouched).
- Header: the opening list names the engine, a new sentence after the `RegistryOwner.ts` one gives why the engine belongs and why `SeededQuestion.ts` stays out, and the covering-test sentence adds `HydrationPlan.test.ts`, `HydrationConformance.test.ts`, `HydrationEngine.test.ts`, `HydrationPayload.test.ts`. The line holding the historical `D-53-g` is byte-for-byte unchanged.
- Definition of Done: row 22 lists the seven files; the paragraph says "mutates seven files", keeps the first two sentences, adds one for each other file with its record (ARCH-60, ADR-QD-206, ADR-QD-148, ADR-QD-195, ADR-QD-199), and "those files are neither". Command and the 80% break unchanged. One `spec-revise` bump, 1.21 to 1.22, dated 2026-11-27 (CCR-QD-485).

## Verification

- `node scripts/check-dod-table.mjs`: 27 steps match, 192 references resolve.
- `93-check.mjs stryker`, `scan-ids`, `records`, and `commit` (after the commit): all exit 0.
- `node scripts/check-house-style.mjs`: 652 files clean.
- `93-earlier-checks.mjs`: 73 runs, all match their rows.
- The full Stryker score (at or above 80) is plan 17's; not run here.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `stryker.react.mjs` and `spec/process/definitions-of-done.md`: FOUND, committed in af2eb591 (ancestor of HEAD).
