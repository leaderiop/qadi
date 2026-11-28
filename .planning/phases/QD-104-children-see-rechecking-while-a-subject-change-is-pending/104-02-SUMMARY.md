---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 02
subsystem: testing
tags: [react, regression, red-window, subject-change, suspense]

requires:
  - phase: QD-104 plan 01
    provides: ids ADR-QD-218, CCR-QD-497, BEH-QD-846; the phase base d7a18d07
provides:
  - the window RED describe (14 rows), the kept describe (4 rows) and the suspense RED describe (4 rows), all in one new test file
  - 104-red-window.mjs, the window the code plans run through (window closed by 104-04, suspense by 104-06)
  - the failing text of every regression on the unchanged source

affects: [104-03, 104-04, 104-05, 104-06, 104-07, 104-08, 104-09, 104-10]

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec
ids: ADR-QD-218, CCR-QD-497, BEH-QD-846

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: a778e542084ef24ea4da211c875bcdc57691a3c7
plan_head_after: de9d7eeede6076e9019c8d918a0565fb8c9a78fd
commits: 3

tech-stack:
  added: []
  patterns: ["a child logs what it read in an effect with no dependency list, so every committed render is seen", "a red window script keyed by top-level describe title"]

key-files:
  created:
    - packages/react/test/QadiProvider.pending.test.tsx
    - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-red-window.mjs
  modified:
    - .planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/104-RED-EVIDENCE.md

key-decisions:
  - "W9 holds the failing question open with a sibling under the first subject: with no earlier answer there is no Failed to map, and the first read would be Pending."
  - "Each suspense row waits for the new subject's decision before it asserts on the log, so a failure on the wait and a failure on the stale Allow read differently."

requirements-completed: [SUBJ-01, AX-06, AX-08]

status: complete
duration: 25min
completed: 2026-11-28
---

# Phase 104 Plan 02: The Regressions on the Base Summary

**Eighteen RED rows fail on the unchanged source on the previous subject's outcome, four kept rows pass, and `104-red-window.mjs --open window,suspense packages/react` exits 0 (848 other react tests pass).**

## Accomplishments

- `packages/react/test/QadiProvider.pending.test.tsx`: three top-level describes, all titled with ADR-QD-218. Window: `useCan`, `<Can>`, `<Cannot>`, `useDecision` through `outcomeOf`, `useProjected`, `usePolicies`, `useQuestions`, the gate registry's state, a failure, a same-id change of grants, a sign-out, a seed hydrated for the previous subject, StrictMode, and an `<Activity>` hide and reveal. Kept: an equal subject rebuilt each render never reads `Rechecking`, re-renders no hoisted gate, and two `renderToString` rows render the verdict. Suspense: a reader already mounted under an inside boundary, one mounted in the changing render, one in a revealed boundary with the change in `startTransition`, one under a boundary above the provider.
- Every window row fails on the intended assertion (the previous subject's allow or failure is in the child's log), and the two rows with controls (W5, W9) pass their controls first, so they can fail. Every suspense row reaches `decided:Deny` inside the 3000 ms bound and fails only on the stale `Allow` in the log.
- Every wait is a real turn (`settle()`, or a real 50 ms timeout), not `TestClock`: the registry's work is a real macrotask that no test clock controls.
- `104-red-window.mjs` is `103-red-window.mjs` with only the usage lines, the error prefix and `WINDOW` changed; its five self-test cases pass. `104-RED-EVIDENCE.md` now carries `## RED` (all eighteen titles with their failing text) and `## Kept on the base`.

## Task Commits

1. Task 1: `b6f26d57` test(104-02): a child acts on the previous subject's outcome while a subject change is pending
2. Task 2: `d076c9bc` test(104-02): useDecisionSuspense returns the previous subject's decision while a subject change is pending
3. Task 3: `de9d7eee` docs(104-02): the failing text on the base and the red window

## Deviations from Plan

None - plan executed exactly as written. Two details the plan left open: W9 gets a sibling that keeps the question mounted under the first subject (see key-decisions), and W8 collects `instances().map(state)` from a registry subscription as the plan states.

## Issues Encountered

`pgrep -fl 'stryker|vitest'` once matched another session's `git diff` whose arguments name `stryker.audit.mjs`; no Stryker or vitest process was running. `git diff d7a18d07 -- packages/react/src` was empty before every run, and `git diff --name-only d7a18d07..HEAD -- packages` lists only the new test file. No existing test file was edited; `hooks.test.tsx` and `edges.test.tsx` (32 tests) pass unchanged. `.planning/config.json` and `.planning/state.json` carry the owner's unrelated changes and were not staged.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `QadiProvider.pending.test.tsx`, `104-red-window.mjs`, `104-RED-EVIDENCE.md`: present.
- `b6f26d57`, `d076c9bc`, `de9d7eee` are ancestors of HEAD; `git rev-list --count a778e542..HEAD` was 3 at write time.
