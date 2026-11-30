---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 03
subsystem: spec
tags: [adr, spec, react, subject-change, ccr]

requires:
  - phase: QD-104 plan 01
    provides: ids ADR-QD-218, CCR-QD-497, BEH-QD-846
provides:
  - ADR-QD-218, the pending mapping, its alternatives and the effect modules checked
  - the open CCR-QD-497 row, the index entry and the regression file's traceability row
  - dated notes on ADR-QD-017, ADR-QD-093 and ADR-QD-195

affects: [104-04, 104-05, 104-06, 104-07, 104-08, 104-09, 104-10]

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec
ids: ADR-QD-218, CCR-QD-497, BEH-QD-846

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: caa987fab5652f09ba54f2dd61b8e2c90ff3b038
plan_head_after: 993ef0c25a45660b3081001bc438c8a75dcee96a
commits: 2

tech-stack:
  added: []
  patterns: ["a dated Amended note under the text it qualifies, history kept"]

key-files:
  created:
    - spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md
  modified:
    - spec/decisions/index.yaml
    - spec/README.md
    - spec/traceability.md
    - spec/decisions/017-stale-decisions-are-not-decisions.md
    - spec/decisions/093-a-decision-is-read-once.md
    - spec/decisions/195-a-providers-registry-has-one-owner-for-its-lifetime.md

key-decisions:
  - "The CCR row names the amended ADRs by note, not by revision number, so it holds whatever the later plans bump."
  - "ADR-QD-195 gets two notes, one under the recycle item and one under the behaviour table, as the plan asked."

requirements-completed: [AX-02, AX-03, SUBJ-04]

status: complete
duration: 20min
completed: 2026-11-28
---

# Phase 104 Plan 03: The Decision Before the Code Summary

**ADR-QD-218 records the pending mapping (subject equivalence, the subscribed read, `awaitingSubject`, the asked-subject family for the suspending reader) with every effect module checked at its `file:line`, opens CCR-QD-497, traces the regression file, and notes the three ADRs that accepted the one-frame window.**

## Accomplishments

- `spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md`: Context, Decision (a) to (h), Alternatives rejected, Effect modules checked, Consequences. Every `file:line` in the table was read in the installed `effect` 4.1.2 and `@effect/atom-react` before it was written.
- `spec/decisions/index.yaml` entry, the open `CCR-QD-497` row after CCR-QD-496 in `spec/README.md`, and the `QadiProvider.pending.test.tsx` row beside the seed test's in `spec/traceability.md`.
- A dated note in ADR-QD-017 (under the bullet that accepts the window), ADR-QD-093 (under the "unchanged on purpose" paragraph) and ADR-QD-195 (under the recycle item and under the behaviour table). No existing line was removed apart from the two Document Control rows a revision moves.

## Task Commits

1. Task 1: `bb447782` docs(104-03): record the pending subject mapping
2. Task 2: `993ef0c2` docs(104-03): amend ADR-QD-017, ADR-QD-093 and ADR-QD-195 for the pending subject

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] ADR-QD-017 has no Document Control table**
- **Found during:** Task 2
- **Issue:** `spec-revise.mjs` reported `spec/decisions/017-stale-decisions-are-not-decisions.md has no Revision / Change History rows`, so there is no revision to move for it. The plan said to bump each of the three.
- **Fix:** Added the dated note only. `node scripts/spec-revise.mjs --check` and `pnpm spec:verify:strict` pass (21 pass, 0 fail).
- **Files modified:** `spec/decisions/017-stale-decisions-are-not-decisions.md`
- **Commit:** `993ef0c2`

`spec/decisions/index.yaml` carries no Document Control table either, so it was not bumped (the plan said "if it carries one").

## Issues Encountered

None. `pnpm spec:verify:strict` takes about 4 minutes and ran in the background.

## Known Stubs

None.

## Threat Flags

None. No file touched is code; the amended ADRs lost no line (T-104-05).

## Self-Check: PASSED

- `spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md` exists; both commits are ancestors of HEAD.
- The five headings are present; `AsyncResult.ts:395` is cited; no plan-local id appears in the ADR or in the rows added to the README and traceability.
- The diff gate on the amending commit reports zero removed lines other than the Document Control rows.
