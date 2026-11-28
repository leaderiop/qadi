---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
plan: 06
subsystem: audit
tags: [spec, circuit-breaker, traceability, changeset]

requires:
  - phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
    provides: "105-03 ADR-QD-158 Rev 1.5; 105-04 claimed window; 105-05 boundary rows"
provides:
  - "BEH-QD-251 states the claimed half-open window, its bound and the lost late claim"
  - "BEH-QD-379 states the Duration.infinity fallback"
  - "INV-QD-052 Source and Enforcement carry the claim's unclaimed age-out"
  - "traceability rows for the breaker tests name the new rows"
  - "@qadi/audit patch changeset"
affects: [105-07, 105-08]

key-files:
  created:
    - .changeset/audit-live-probe-not-abandoned.md
  modified:
    - spec/behaviors/33-audit-pipeline.md
    - spec/invariants.md
    - spec/traceability.md

key-decisions:
  - "D-11 read as text added in place: one new REQUIREMENT, one Source sentence, dated notes, every existing line kept."

requirements-completed: [PROBE-04]

actuals:
  tokens: 6500
  tasks: 2
  commits: 2
plan_head_before: 107915f0
plan_head_after: 49c53049e32e2ed0978013084b972f4d095741ec
commits: 2

duration: 20min
completed: 2026-11-28
status: complete
---

# Phase 105 Plan 06: Spec restatement and changeset Summary

BEH-QD-251, BEH-QD-379 and INV-QD-052 now say what the breaker does (a claimed half-open window lasts as long as its probe can, a late claim is lost), with dated CCR-QD-498 notes and history intact.

## Commits

- 89977c90 `docs(105-06): restate the breaker's half-open window in BEH-QD-251, BEH-QD-379 and INV-QD-052` (Task 1)
- 49c53049 `docs(105-06): trace the claimed half-open window's rows and add the changeset` (Task 2)

## Revisions moved (`scripts/spec-revise.mjs`)

| File | Revision |
| ---- | -------- |
| `spec/behaviors/33-audit-pipeline.md` | 1.35 -> 1.36 |
| `spec/invariants.md` | 1.245 -> 1.246 |
| `spec/traceability.md` | 1.357 -> 1.358 |

`pnpm spec:verify:strict` (21 PASS, 0 FAIL), `node scripts/spec-revise.mjs --check` and `pnpm spec:examples` (125 blocks compile) all exit 0. No spec line was removed other than the Document Control rows (Task 1's diff gate: 0). No id of any kind in the added spec text outside the CCR/ADR/BEH/INV ids themselves (0 matches for D-numbers, requirement ids, plan ids, phase numbers), none at all in the changeset.

## Website grep (D-12)

`grep -ciE 'half-open|halfopen|half open' apps/website/src/content/docs/docs/packages/audit/capabilities.md` printed `0`, and a recursive grep over `apps/website/src/content/docs/docs/packages/audit/` found no match. `git diff --stat -- apps/website spec/overview.md packages` is empty.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] First INV-QD-052 edit rewrote two existing lines**
- **Found during:** Task 1 diff gate
- **Issue:** appending the new sentences to the end of the Source's last line and the Enforcement's last line made git show those two lines as removed, which breaks "lines added only".
- **Fix:** the new text moved onto fresh lines (the Source sentences start a new line; the Enforcement addition is its own sentence) so no existing line changes. Done before the commit.
- **Files modified:** `spec/invariants.md`

**2. [Plan acceptance count off by one]** The plan expects `grep "CircuitBreakerTransition.test.ts" spec/traceability.md | grep -c INV-QD-052` to be 1 (base 0). The base was already 1, because the INV-QD-052 matrix row (line 396) names that file and the id. It is 2 now: the matrix row plus the test file's own row, which gained `INV-QD-052`. The intent (the file's row names INV-QD-052) holds.

Otherwise the plan executed as written. The flagged assumption (D-11 means text added in place) was taken as the plan states it.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `.changeset/audit-live-probe-not-abandoned.md` exists and is `"@qadi/audit": patch`.
- Commits 89977c90 and 49c53049 are ancestors of HEAD.
- `git status --short packages/` empty.
