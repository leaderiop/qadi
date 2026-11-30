---
phase: QD-93-hydration-is-tested-through-its-plan
fixed_at: 2026-11-27T12:00:00Z
review_path: .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-REVIEW.md
iteration: 2
findings_in_scope: 1
fixed: 1
skipped: 0
status: all_fixed
---

# Phase QD-93: Code Review Fix Report

**Fixed at:** 2026-11-27
**Source review:** `.planning/phases/QD-93-hydration-is-tested-through-its-plan/93-REVIEW.md`
**Iteration:** 2

**Summary:**
- Findings in scope: 1 (info; `fix_scope: all`)
- Fixed: 1
- Skipped: 0

Worktrees were off (`workflow.use_worktrees: false`), so the fix was made and verified in the main checkout on
`arch-wave-17`. The edit is in place within this phase's unreleased spec revision; `node scripts/spec-revise.mjs --check`
passes with no version bump.

## Fixed Issues (iteration 2)

### IN-01: ADR-QD-078's Status line in `index.yaml` still omits an amendment the file's Status line carries

**Files modified:** `spec/decisions/index.yaml`
**Commit:** `fbf60dcf`
**Applied fix:** added `amended 2026-11-15 (a seed's fields are the wire's, ADR-QD-157)` to ADR-QD-078's `status`
string, between the 2026-11-10 revision note and the 2026-11-27 amendment, so it reads the same as the ADR file's Status
line. ADR-QD-052's and ADR-QD-183's index strings were compared with their files and already match exactly; no other
mismatch in the three.

## Skipped Issues

None.

## Iteration 1 (summary of the prior report)

Prior report: `93-REVIEW-FIX.iter2.md`. 9 of 9 findings fixed, 0 skipped.

| Finding | Fixed | Commit |
| ------- | ----- | ------ |
| WR-01: `PayloadTooDeep` was counted by no test | one arm row and one conformance row, seen failing on scratch variant `v93r1` | `8152c984` (evidence `75d1d2bf`, cycle record `be5f4a8d`) |
| WR-02: conformance `REASONS` had no exhaustiveness check | `REASON_SET` total by type, `REASONS` from `Record.keys` | `f71c9d79` |
| WR-03: BEH-QD-803 overstated what the hydrate planner meets | requirement qualified in BEH-QD-803, INV-QD-045, traceability | `28a4f46e` |
| IN-01: "pure planner" / "writes nothing" overclaim | BEH-QD-803 retitled, "a plan is not a read" paragraph, engine comments | `28a4f46e` |
| IN-02: seam rule was a per-file token count | new `[hydration-seam-calls]` check, seen failing on scratch variant `v93r2` | `0f885434` |
| IN-03: `disagreeing` fixture built by the unit under test | now a literal in `support/hydrationPlan.ts` | `f05be964` |
| IN-04: stale counts and failure-mode sentence | ADR-QD-206 counts, DoD sentence, three ADR Status lines | `282914c3` |
| IN-05: duplicated test helpers | shared `serverAllow`, `recordingLookup`, `saying` | `1d95c0c1`, `67179b61` |
| IN-06: `featureImportBad` message and `STRAY_EXPLAINED` matching | message reworded, second explained commit reported | `a73e37ef` |

Supporting commits: `75d1d2bf`, `be5f4a8d` (evidence and cycle records), `60410bbe` (`circular --record` accepts a
review fix's commit).

## Verification

Run in the main checkout after the iteration 2 commit:

- `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0.
- `pnpm spec:gates`: `dod-table: 27 step(s) match pnpm check, 193 reference(s) resolve`.
- `node 93-check.mjs close`: 53 checks, the stray-commit rule, the evidence and the no-release facts pass.
- `node 93-earlier-checks.mjs`: 73 runs, all match their rows.
- `node scripts/spec-revise.mjs --check`: every Revision matches its newest Change History entry.

---

_Fixed: 2026-11-27_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
