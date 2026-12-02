---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 04
subsystem: devtools
tags: [tracer, gates-feed, supplied-list, precedence, devtools]
requires: ["109-03"]
provides:
  - "GatesFeedInputs.supplied: a list that wins inside the feed, with the thunk neither read nor ticked"
  - "feedInputsOf maps the reading's questions into the gates record's supplied"
  - "Seen-failing scratch evidence that the identity memo and the supplied branch are each load-bearing"
affects: [109-05, 109-07]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: a966acfde48b3d3f3a13303aaa46f69c52e0c9e2
plan_head_after: fb412225f18f964e94ceb478fc68e71a6eee9462
commits: 2
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["precedence stated once, in the feed that holds the answer, not in the join that reads it"]
key-files:
  created: []
  modified:
    - packages/devtools/src/model/GatesFeed.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/test/model/GatesFeed.supplied.test.ts
    - packages/devtools/test/model/ConfigureInputs.tst.ts
    - packages/devtools/test/model/ConfigureRule.test.ts
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
key-decisions:
  - "The supplied branch keeps the previous Read by array identity, not Equal.equals (a deviation from D-06's wording, recorded in 109-RED-EVIDENCE.md and measured at the dock in 109-05)"
requirements-completed: []
duration: 25min
completed: 2026-12-01
---

# Phase 109 Plan 04: A supplied list wins inside the gates feed Summary

A dock's `reading.questions` now reaches the gates feed as `supplied` through `feedInputsOf` and wins there: the host thunk is neither read nor ticked while a list is held, and taking the list away reads the thunk in that configure and restarts the cadence.

## Commits

- `17856a3c` feat(109-04): a supplied list wins inside the gates feed, and the thunk is not read
- `fb412225` docs(109-04): record the tracer and the memo it needs

## What changed

- `GatesFeed.ts`: `GatesFeedInputs.supplied` (listed in `completeGatesInputs`); `askedOutcome` returns a `Read` of the supplied list before touching the thunk; `cadence()` stops while a list is supplied; the configure step re-reads and re-schedules when `supplied` moved. `AskedRead`, `GatesSnapshot` and `RegistryRead` are unchanged (D-07).
- `DockModel.ts`: `feedInputsOf`'s gates record carries `supplied: inputs.reading?.questions`. The questions store, the join, `Gates.ts` and the panel are untouched.
- Tests the field forces: the supplied test's input records are inlined into literals, the gates record type pin gains `supplied`, `ConfigureRule.test.ts` gains a `supplied` mover (CR14), CR12's `supplied: undefined` and CR24's mapping assertions by identity.

## Results

Targeted run (84 tests): only the three dock poll rows fail, exactly the rows plan 109-05 turns green. The dock's supplied row, all six feed rows, the ordering pin and the feed panel's cell 8 pass. `pnpm test:tstyche`, `pnpm typecheck`, `pnpm lint` and the characterisation audit exit 0.

## Scratch evidence (reverted, `git diff --quiet -- packages` exits 0)

- Equal-memo variant: "a fresh list equal to the held one is read as the list handed" fails, `expected +0 to equal 1`.
- No-branch variant: 9 of 10 fail, among them "a supplied list wins and the thunk is never called ..." with `expected 1 to equal +0`.

## Deviations from Plan

### D-06 memo wording

**[Plan-directed deviation, not a rule fix]** The supplied branch compares the held array by identity, where D-06 says `Equal.equals`. The plan names this itself; the dock's join reads the list by identity today and D-17 forbids moving any other characterisation value. Proven load-bearing by the Equal-memo scratch above.

### Auto-fixed Issues

**1. [Rule 1 - Bug] Type narrowing lost across repeated `getSnapshot()` calls**
- **Found during:** Task 1, `pnpm typecheck`
- **Issue:** the new `GatesObserved.questions` read narrowed one `feed.getSnapshot().asked` call and read another, TS2339
- **Fix:** read the snapshot once into `{ asked, registry }`
- **Files modified:** `packages/devtools/test/model/ConfigureRule.test.ts`
- **Commit:** `17856a3c`

## Known Stubs

None.

## Threat Flags

None. T-109-09, T-109-10 and T-109-11 are mitigated as planned (cadence stopped while a list is held; the thunk is not called so no failure text is stated; the identity memo is pinned by a seen-failing scratch).

## Self-Check: PASSED

- `packages/devtools/src/model/GatesFeed.ts`, `DockModel.ts` and the three test files exist and are committed in `17856a3c`.
- `109-RED-EVIDENCE.md` holds exactly one `## Plan 04: the tracer`, committed in `fb412225`.
- Both commits are ancestors of HEAD; `git rev-list --count a966acfd..HEAD` is 2.
