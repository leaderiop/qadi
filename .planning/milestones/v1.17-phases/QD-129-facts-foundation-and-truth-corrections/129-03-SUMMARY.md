---
phase: QD-129-facts-foundation-and-truth-corrections
plan: 03
subsystem: scripts
tags: [publish-status, dod, spec, gate]
requires: ["129-01"]
provides:
  - "scripts/check-publish-status.mjs reads four Markdown documents only"
  - "DoD row 27 and step 27's paragraph at Revision 1.29, CCR-QD-534"
affects: [apps/website]
key-files:
  modified:
    - scripts/check-publish-status.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md
key-decisions:
  - "The two homepage entries leave TARGETS; VERSION, STALE_PHRASES, --fix and both [missing-anchor] refusals are untouched"
requirements-completed: []
duration: 10 min
completed: 2026-12-05
status: complete
commits: 1
plan_head_before: cf5beb5b4cbbe937ee558fa816a5a4ef7f812049
plan_head_after: ba8e767625182a0c7a653fc073038d74bc33bd4c
actuals:
  tokens: 4000
  tasks: 2
  commits: 1
---

# Phase 129 Plan 03: Publish-status gate stops reading the homepage Summary

`check-publish-status.mjs` now checks `README.md`, `CONTRIBUTING.md`, `spec/roadmap.md` and `apps/website/PRODUCT.md` only, so plan 04 can rewrite the hero without failing it; DoD row 27 and its paragraph say what the gate checks now.

## Results

- Reserved CCR id: `CCR-QD-534` (`node scripts/next-id.mjs CCR`); its row sits in `spec/README.md` after CCR-QD-527.
- Gate line: `publish-status: 10 package(s) and 4 document(s) agree on version (0.12.0)`.
- `node scripts/check-dod-table.mjs`: `dod-table: 29 step(s) match pnpm check, 222 reference(s) resolve`.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry (DoD at 1.29).
- `bash spec/scripts/verify-traceability.sh --strict`: `PASS: 21   FAIL: 0   SKIP: 0`.
- Acceptance greps: `index.astro` and `apps/website/src` count 0 in the script; 4 `TARGETS` entries.
- Commit: `ba8e7676` (one commit for both tasks, as the plan requires).

## Deviations from Plan

None - plan executed exactly as written. The plan's one-commit rule meant Task 1 and Task 2 share commit `ba8e7676`.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `scripts/check-publish-status.mjs`, `spec/process/definitions-of-done.md`, `spec/README.md` modified as listed.
- Commit `ba8e7676` is an ancestor of HEAD.
