---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 05
subsystem: react
tags: [react, tests, subject-change, mutation-pins]

requires:
  - phase: QD-104 plan 04
    provides: subjectPending, awaitingSubject
  - phase: QD-104 plan 06
    provides: the suspending reader (no packages/react/src file changes under this plan's runs)
provides:
  - the subjectPending table (8 rows) and the awaitingSubject properties (4) in DecisionOutcome.test.ts
  - the grouped-results describe (2 rows) in hooks.rerender.test.tsx

affects: [104-09, 104-10]

actuals:
  tokens: 5000
  tasks: 2
  commits: 2
plan_head_before: 2c8463a311462bc4a4254d80e3638408c78ca46e
plan_head_after: 7121e773e06409acadee382becd665fae1d461bf
commits: 2

key-files:
  created: []
  modified:
    - packages/react/test/DecisionOutcome.test.ts
    - packages/react/test/hooks.rerender.test.tsx

key-decisions:
  - "SUBJ-02 and SUBJ-03 are marked complete: every surface (useCan, Can, Cannot, useDecision, useProjected, usePolicies, useQuestions, the gate registry, useDecisionSuspense) and every case the requirement names are pinned and green in QadiProvider.pending.test.tsx (StrictMode W13, Activity W14, SSR K3/K4, inline subject K1/K2), and the newsroom e2e passed in plans 04 and 06. SUBJ-04 is not touched. AX-05 is not re-marked: the mutation re-take belongs to the close plan."

requirements-completed: [SUBJ-02, SUBJ-03]

status: complete
duration: 10min
completed: 2026-11-28
---

# Phase 104 Plan 05: Pin the Predicate, the Marker and the Grouped Read Summary

**Twelve rows in `DecisionOutcome.test.ts` pin `subjectPending`'s structural comparison and `awaitingSubject`'s three cases, and two rows in `hooks.rerender.test.tsx` pin the grouped record's identity and key order across a subject change; tests only, no source change.**

## Accomplishments

- `describe("subjectPending")`: 8 rows (undefined/undefined, either side missing, same object, fresh equal subject, same id with a role added, another id, equal nested attributes built separately). The fresh-equal and nested rows fail under an identity comparison, the role-added row under an id-only comparison, and all under a dropped negation.
- `describe("awaitingSubject")`: 4 properties over the file's `resultArbitrary`: not pending returns the same object; pending reads `Pending` for `Initial` and `Rechecking` otherwise; a waiting result comes back as the same object; a failure keeps its cause.
- `describe("grouped results across a subject change")`: an equal subject rebuilt each render leaves the record `Object.is` the settled one; in the render where the subject changes, a mounting child reads keys `read,admin` in order and no `Allowed` before the first `Denied`.

## Verification

- `DecisionOutcome.test.ts`: 19 passed (7 existing + 12 new). `hooks.rerender.test.tsx`: 4 passed (2 existing + 2 new). Whole `packages/react`: 884 passed.
- `tsc -p tsconfig.test.json`, `oxlint packages/react/test` and `check-house-style` clean.
- Spot check of the grouped rows against a temporary one-token change to `useGate.ts` (since reverted, tree clean): forcing `pending` to `false` turns the key-order row red (`Allowed` read before the denial); forcing it to `true` turns the identity row red. No existing line of either file was removed.

## Deviations from Plan

None. The plan's second row needed a placeholder child under the empty provider because `QadiProvider` requires `children`; that is a test detail, not a change of behaviour pinned.

## Known Stubs

None.

## Self-Check: PASSED

- 6c38df1f and 7121e773 are on `audit-fixes`; both test files exist; the working tree holds only the two unrelated local `.planning` changes.
