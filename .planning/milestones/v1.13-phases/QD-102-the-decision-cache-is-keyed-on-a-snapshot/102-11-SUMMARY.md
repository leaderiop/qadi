---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 11
subsystem: core
tags: [close, scans, edge-tally, merge-gate]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plans 01 to 10: the whole phase, ready to close"
provides:
  - "102-CLOSE.md: the structural, AX-08, changeset, budget and commit-order scans with commands and output"
  - "the 32-row edge tally (27 answered, 5 flagged)"
  - "pnpm check:pr exit 0 recorded: 18 of 19 steps, 7605 tests, 99.84% line coverage"
affects: []
tech-stack:
  added: []
  patterns: []
key-files:
  created:
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-CLOSE.md
  modified: []
key-decisions:
  - "the plan's empty --stat for scripts/check-house-style.mjs and AGENTS.md is superseded by the owner-directed commit ee6a446a (rule no-node-builtin-import, one AGENTS.md row); recorded as an in-phase gate change, not a budget move"
  - "the close records that the shipped encoder's cost was not re-measured after plan 10's restructure, and the A/B was not re-run"
requirements-completed: [AX-01, AX-03, AX-04, AX-07, AX-08]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: 87956ba81c2c773e2b3b8801549cc68a57b67977
plan_head_after: ebfae60ae46bcb107f3fb49e8fb176a7bc4accb4
commits: 2
status: complete
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
duration: 40min
completed: 2026-11-28
---

# Phase 102 Plan 11: The close scans and the merge gate Summary

**The phase closes clean: 619 added source lines hold no forbidden construct in code, nothing from Node entered `packages/*/src`, and `pnpm check:pr < /dev/null` exits 0.**

## What was done

- Task 1 (`5bf69130`): scanned the source diff (619 added lines, `LC_ALL=C`, non-empty guard, `/*` pathspecs) for each forbidden
  construct and for Node built-ins and globals; every hit is comment prose or `import * as`, and the seven `let`s are all inside
  function bodies. Changed source is `packages/core/src/` plus `packages/react/src/QadiAtoms.ts` only. Exactly two changesets
  (`@qadi/core` patch, `@qadi/react` patch). The AX-08 scan of 2747 added lines is empty. `test(102-02)` precedes `fix(102-05)`.
  The 32-row tally is written.
- Task 2 (`ebfae60a`): `pnpm check:pr < /dev/null` exit 0, 18 of 19 steps (mutation skipped, as the script requires), 310 test
  files and 7605 tests, 99.84% line coverage, 570 BDD tests.

## Deviations from Plan

### Recorded, not auto-fixed

**1. [Plan expectation superseded] the budget files moved by one owner-directed commit**
- **Found during:** Task 1, the `--stat` of the budget files
- **Issue:** the plan expected `scripts/check-house-style.mjs` and `AGENTS.md` to be unchanged since the phase base. They differ by `ee6a446a`
  (rule `no-node-builtin-import`, scope `packages/`, plus one row in AGENTS.md section 6), made during the phase at the owner's
  direction (runtime-agnostic library, 2026-11-28).
- **Fix:** none needed. It adds no budget and moves no table; it is recorded in `102-CLOSE.md` as an owner-directed gate change.
- **Commit:** `ee6a446a` (not this plan's)

**2. [Process] the plan commit ledger was written after the fact**
- The ledger file `gsd-plan-head-before-102-11` was created after the first commit rather than before it; its value is the parent of
  that commit (`87956ba8`, the head when the plan started), so `commits: 2` is the measured count.

## Honest records

- The A/B gate failed in all three runs; the owner accepted the cost (ADR-QD-216 Rev 1.1, CCR-QD-495). Plan 10 restructured the
  encoder afterwards, with the same answers, and the A/B was not re-run. The shipped encoder's cost was not re-measured.
- Mutation was not run by `check:pr`; plan 102-10's Stryker close covers the four core files.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `102-CLOSE.md` exists; commits `5bf69130` and `ebfae60a` are ancestors of HEAD.
