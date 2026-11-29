---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 20
subsystem: docs
tags: [gap-closure, spec, circuit-breaker, traceability]
requires: ["106-17", "106-18"]
provides:
  - "the behaviours, invariants, traceability rows, overview rows and the CCR-QD-499 register row say three breakers (trail, stage, commit), the commit after the trail permit, the new words and HeldUninterruptibly, with the replaced words kept in dated notes"
affects: ["106-21"]
tech-stack:
  added: []
  patterns: ["a restated normative sentence keeps its old words in a dated `Amended in CCR-QD-499 (2026-11-29)` note"]
key-files:
  created: []
  modified:
    - spec/behaviors/33-audit-pipeline.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/overview.md
    - spec/README.md
key-decisions:
  - "Tests are named in traceability and the invariants by their current titles, quoted; the kept stage-leg regression title (`a hung stage: once the staging breaker is open`) stays as titled."
status: complete
requirements-completed: []
plan_head_before: 8008f3e5
plan_head_after: c8bf84d7859ce96779291113866f3c4ba93ebab7
commits: 3
duration: 30min
completed: 2026-11-29
actuals:
  tokens: 16000
  tasks: 3
  commits: 3
---

# Phase 106 Plan 20: The specification says three breakers Summary

The audit behaviours, invariants, traceability rows, overview rows and the CCR-QD-499 register row now state three breakers, the commit after the trail permit, the `stage breaker open` clause and `AuditPortReply.HeldUninterruptibly`, and every sentence they replaced is kept in a dated note.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | c19bff09 | BEH-QD-251, 252 and 379 restated: a stage failure counts on the stage breaker and a commit failure on the commit breaker, a stage's success never resets the commit breaker's count, a hung commit at the default threshold opens it and later records end `Written/CommitShed`, the commit runs after the trail permit is released and the outcome is emitted once after it, the two `StageShed` warn lines end `and stage breaker open`. Three 2026-11-29 notes; no earlier note removed. |
| 2 | d1981bcb | INV-QD-051, 052, 106, 335 and 341 restated for three breakers, INV-QD-335's metric sentence naming `stageBreakerTransitionsTotal` and `commitBreakerTransitionsTotal`; the evidence names the default-threshold regression, the commit breaker's count, reset, interruption and concurrency rows, the permit-nesting row, the one-deadline window test and its companion. Five 2026-11-29 notes. |
| 3 | c8bf84d7 | Traceability rows renamed to the current test titles and the ADR-QD-219 row names three breakers; the overview's `AuditDecisionSinkOptions` row names the trail, stage and commit breakers and its `AuditPortReply` row names `HeldUninterruptibly`; the CCR-QD-499 row is reopened at 1.450 and lists each document and revision moved since the gap base. |

## New Revisions

| Document | Revision | Id lines re-rendered |
| -------- | -------- | -------------------- |
| `spec/behaviors/33-audit-pipeline.md` | 1.37 to 1.38 | BEH-QD-251, 252 and 379 |
| `spec/invariants.md` | 1.247 to 1.248 | INV-QD-051, 052, 106, 335 and 341 |
| `spec/traceability.md` | 1.360 to 1.361 | the audit test rows, the ADR-QD-219 row, the INV-QD-106/335/341/051/052 rows |
| `spec/overview.md` | 1.154 to 1.155 | `AuditDecisionSinkOptions`, `AuditPortReply`, the `@qadi/audit` section prose |
| `spec/README.md` | 1.449 to 1.450 | the CCR-QD-499 row |

## Verification

- `node scripts/spec-revise.mjs --check`, `pnpm spec:verify:strict` (PASS 21, FAIL 0, SKIP 0), `pnpm spec:examples` (125 blocks) and `node scripts/check-api-surface.mjs` (945 exports) pass.
- Task 1 check: 0 unquoted `staging breaker` lines in the behaviours; 3 `Amended in CCR-QD-499 (2026-11-29)` notes; 2 `and stage breaker open`; 0 earlier `Amended` lines removed against the gap base.
- Task 2 check: 0 unquoted `staging breaker`, `stagingBreaker` or `two breakers` lines in the invariants; 5 notes dated 2026-11-29; 0 earlier notes removed.
- Task 3 check: the three named test titles are in the traceability, `HeldUninterruptibly` is in the overview, 0 unquoted `staging breaker` rows in the traceability.

## `stagingBreakerTransitionsTotal` after this plan

`git grep -n stagingBreakerTransitionsTotal -- spec packages website .changeset` shows four hits, each an old name kept on purpose:

| File:line | Why it stays |
| --------- | ------------ |
| `spec/decisions/158-the-breakers-rules-are-one-transition-function.md:197` | The 2026-11-28 amendment's own text, which a 2026-11-29 note directly under it (line 201) already amends. |
| `spec/decisions/219-audit-staging-runs-under-its-own-breaker.md:57` | Accepted decision item 8, kept as written; its Amendment section (2026-11-29) says the metric was replaced by the stage and commit breakers' exports. |
| `spec/invariants.md:4232` | The replaced words of INV-QD-335 quoted in its 2026-11-29 amendment note. |
| `spec/traceability.md` | No hit: the live rows (INV-QD-335, ADR-QD-219, `Metrics.test.ts`) now name the stage and commit exports. `packages`, `website`, `.changeset`: no hit. |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing] `Metrics.test.ts` declaration-pin count**
- **Found during:** Task 3.
- **Issue:** the traceability row said "the five declaration pins, `stagingBreakerTransitionsTotal` among them"; the file holds six `.id` pins now (one metric became two).
- **Fix:** row reads "the six declaration pins, the stage and commit breakers' transitions totals among them".
- **Files modified:** `spec/traceability.md`.
- **Commit:** c8bf84d7.

**2. [Rule 2 - Missing] Prose the plan did not list**
- **Issue:** `spec/overview.md`'s `@qadi/audit` section said "two internal circuit breakers (one for the trail, one for staging)", and INV-QD-335's Enforcement said "both metrics' ids".
- **Fix:** both read three breakers / the three metrics. `spec/README.md`'s row also lists `packages/audit/README.md` among the documents moved.
- **Commit:** d1981bcb, c8bf84d7.

No test expectation moved, no gate loosened, no budget changed.

## Known Stubs

None.

## Self-Check: PASSED

- Files modified exist: the five spec documents listed above.
- Commits `c19bff09`, `d1981bcb`, `c8bf84d7` are ancestors of HEAD.
