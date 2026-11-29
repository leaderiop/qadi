---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
plan: 03
subsystem: spec
tags: [adr, audit, circuit-breaker, spec]

requires:
  - phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
    provides: "105-01: the reserved CCR-QD-498"
provides:
  - "ADR-QD-158 Rev 1.5: the claimed-window rule and the bound's single source, stated before any source change"
  - "CCR-QD-498 opened (ADR: Unused)"
  - "the effect modules checked, with installed file:line"

affects: [105-04, 105-05, 105-06, 105-07, 105-08]

key-files:
  created: []
  modified:
    - spec/decisions/158-the-breakers-rules-are-one-transition-function.md
    - spec/README.md
    - spec/traceability.md

key-decisions:
  - "No new ADR: ADR-QD-158 is amended by a dated revision (1.4 to 1.5) adding lines only."
  - "Task 2's README row was written before Task 1's commit, because spec:verify:strict's CCR register coverage fails while the ADR cites CCR-QD-498 and README has no row."

requirements-completed: [AX-02, AX-03]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2
plan_head_before: bb22d4cf
plan_head_after: cd9e0949ed92cb796d175707120e6822dc5b6447
commits: 2

duration: 10min
completed: 2026-11-28
status: complete
---

# Phase 105 Plan 03: ADR-QD-158 amended Summary

ADR-QD-158 is at Rev 1.5 with the claimed half-open window rule (item 6), the sink-stated single bound and its `Duration.infinity` fallback (item 7), five rejected alternatives, the consequences and an `## Effect modules checked` table, and CCR-QD-498 is opened.

## Commits

- 1c67fd99 `docs(105-03): amend ADR-QD-158 with the claimed half-open window`
- cd9e0949 `docs(105-03): open CCR-QD-498 for the claimed half-open window`

## What was recorded

- Context: a dated paragraph naming the defect and the two regression describes.
- Decision 6 and 7, Alternatives (five), Consequences (patch, unchanged zero-bound tests, refusal order, 40 s longest claimed window with the defaults 30 s and 5 s, read from `AuditDecisionSinkLive.ts`).
- `## Effect modules checked`: every cited line confirmed in the installed `effect` before writing (`Duration.ts` 516, 679, 696, 891, 1516, 1890; `Number.ts` 1040, 1437; `Clock.ts` 192; `Effect.ts` 12714, 13086; `Option.ts` 385; `RelationshipResolver.ts:215` is `Math.min`).
- `spec/README.md` Rev 1.444: CCR-QD-498 row, opened. `spec/traceability.md` Rev 1.357: the ADR-QD-158 row names the claimed-window rule.
- `pnpm spec:verify:strict` 21 passed, 0 failed; `spec-revise --check` clean.

## Deviations from Plan

**1. [Rule 3 - Blocking] Ordering of the README row.** Task 1's verify (`spec:verify:strict`) fails on "CCR register coverage" while the ADR cites CCR-QD-498 and README has no row, so the README and traceability edits were made in the working tree before Task 1 was committed; each task was still committed separately and the two gates were run green on the combined tree.

**2. Task 2 acceptance wording.** "The table's last CCR row": the row sits after CCR-QD-497 as the action says, but the table is not sorted and older rows (CCR-QD-270 and below) follow it. The id-leak check of Task 2 counts whole changed lines, and the Document Control Change History cells that `spec-revise` rewrites carry pre-existing text (`D-20-b`, `D-01`) that matches; no text this plan added does.

## Known Stubs

None.

## Self-Check: PASSED

Commits 1c67fd99 and cd9e0949 are ancestors of HEAD; the Task 1 diff gate removed only the Revision and Change History rows; `git status --short packages` is empty.
