---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 12
subsystem: testing
tags: [close, audit, merge-gate, budgets, characterisation]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plans 01-11: the guarded store call, the matrix move, the gate, the spec and the mutation, coverage and surface closes"
provides:
  - "the evidence's Plan 12 section: the six audits, D-05 at the head and the merge gate's run"
affects: []

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: cfc855cf3552112128042abe0a4030b287cd3b9e
plan_head_after: 157397fa21296f08c19f6e0f6b93c7d5cd42933d

actuals:
  tokens: 6000
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns:
    - "the phase close reruns every phase-scoped audit against the base record, then runs the merge gate last and alone"

key-files:
  created: []
  modified:
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md

key-decisions:
  - "The one literal mismatch with the plan's acceptance line (a doc-comment sentence in the sink naming `Effect.timeoutOrElse`, present at the base) was recorded and left, not edited: it is not a call and the plan lists no source file to change."

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 12: The phase close Summary

**Every phase audit passes at the head and `pnpm check:pr` exits 0 on `cfc855cf`, with nothing pushed, merged or released.**

## Results

| Audit | Result |
| ----- | ------ |
| Characterisation (`110-characterisation-audit.mjs`) | exit 0: three files unchanged, `CircuitBreakerTable.test.ts` and `CircuitBreaker.test.ts` within OA-1, `AuditSinkDeadline.test.ts` within OA-2 (13 moved tests), four more unchanged |
| Store call | `makeCircuitBreaker` named only in `CircuitBreaker.ts` and `GuardedStoreCall.ts`; sink code lines: `probeBound` 0, `commitEntry` 0, `makeGuardedStoreCall(` 3; house-style gate exit 0 (682 files clean) |
| Budgets | `budgets ok` (15 base constants, 16 at the head): only the one `GuardedStoreCall.tst.ts` row in `NOT_CALLABLE_PIN_BUDGET` and the new `GUARDED_STORE_CALL_BUDGET` differ; AGENTS.md removes 0 lines (16 added); `pnpm-lock.yaml` identical |
| Ids and constructs | 0 ids over 218 added src and feature lines and 0 in added test titles; none of the ten construct patterns is a real hit (the 10 ` as ` hits are six `import * as` lines and four prose words) |
| Commits | 39 commits in `PB..HEAD`, each with exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; 0 forbidden paths |
| Cycles | `pnpm circular` exit 0 |
| D-05 | no `packages/core/src` file differs from the base; `AUDIT_HAND_LAYER_BUDGET` identical and empty; `PORT_DOUBLE_BUDGET` identical; no `fnUntraced` or `switch` added |
| WX-07 tracking | `arch-wave-18` has no upstream; `git ls-remote --heads origin arch-wave-18` prints nothing |
| Merge gate | `pnpm check:pr < /dev/null` exit 0 (18 of 19 steps; mutation skipped by design) on `cfc855cf3552112128042abe0a4030b287cd3b9e` |

## Deviations from Plan

### Recorded, not changed

**1. `git grep -l timeoutOrElse -- packages/audit/src` prints two files, not one**
- **Found during:** Task 1, step 2.
- **Issue:** The plan's acceptance line expects only `GuardedStoreCall.ts`. `AuditDecisionSinkLive.ts` line 88 (line 91 at the base) is a doc-comment sentence on the `deadline` option, "The limit is `Effect.timeoutOrElse`'s, shared with core's `…TimingOut` ports". The code call lives only in `GuardedStoreCall.ts:83`; the sink's old call was removed by plan 05.
- **Action:** None. The sentence is pre-existing, still true, not code, and outside `files_modified`; it is recorded in the evidence.

Otherwise: none - the plan executed as written. No fix commit was needed, and no budget, threshold, base record or characterisation value was edited.

## Known Stubs

None.

## Self-Check: PASSED

- `110-RED-EVIDENCE.md` contains `## Plan 12: the phase close`; commit `157397fa` (`docs(110-12): the phase closes green`) carries one trailer and only that file.
- `git status --porcelain -- packages spec scripts AGENTS.md .changeset` prints nothing.
