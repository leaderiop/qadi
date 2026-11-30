---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 07
subsystem: docs
tags: [changeset, upgrade-guide, key-refusal, release-notes]
requires: ["108-05"]
provides:
  - "Breaking minor changeset for @qadi/core, patch for @qadi/devtools"
  - "0.13 upgrade entry with a compiled TooLarge match"
affects: [108-10]
key-files:
  created:
    - .changeset/core-port-request-key-walks-under-a-budget.md
  modified:
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - packages/devtools/src/model/Capture.ts
key-decisions:
  - "The entry is appended at the end of upgrading.md: the last 0.13 entry was the file's last, so no heading sits between"
requirements-completed: []
duration: 10 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
commits: 1
plan_head_before: 936593b2445a1ac095b19fa2ea92b97a36a4da5a
plan_head_after: a003d0e2
actuals:
  tokens: 2800
  tasks: 2
  commits: 1
---

# Phase 108 Plan 07: Release notes Summary

A consumer upgrading now reads that `KeyRefusal` gains `TooLarge` (Breaking), what each consumer does with a refused request, and a compiled four-arm match.

## Accomplishments

- `.changeset/core-port-request-key-walks-under-a-budget.md`: `"@qadi/core": minor`, `"@qadi/devtools": patch`, opens `**Breaking.**`, states the 262,144 code-unit bound, each consumer's answer, ends with the upgrade-guide pointer. No ids in it.
- `upgrading.md` lines 1663-1706: `## 0.13: a port request key refuses a value too large to key`, directly after the decision stream reader entry, no new release heading; `Before:` `ts` fence, `After:` `typescript` fence (compiles; `pnpm spec:website-examples` reports 86 blocks compile), ADR-QD-221 line.
- `Capture.ts`: the capture map's doc and the `capturing` comment name "too large to key"; the diff against the phase base holds comment lines only.

## Verification

`pnpm spec:website-examples` exit 0; `pnpm typecheck` exit 0; `pnpm lint` exit 0 (house-style clean; one oxlint warning, an unused `FILES` in plan 01's `108-mutation.mjs`, pre-existing and out of scope). No vitest or Stryker run by this plan (another session's Stryker was running; not touched).

## Deviations from Plan

None - plan executed exactly as written. No test expectation moved.

## Self-Check: PASSED

Commit a003d0e2 exists; the three files exist.
