---
phase: QD-125-policy-work
plan: 01
subsystem: spec
tags: [adr, spec, spike-criteria, surface-snapshot, ccr-ledger]

requires:
  - phase: QD-124-explaining
    provides: ADR-QD-246's shape, the remedies grant, POLICY_WALK_BUDGET, the surface-diff workflow
provides:
  - ADR-QD-247 stating D-01 to D-40, the bounds and the replay-source spike's pre-registered criteria
  - 125-01-base.sha and 125-surface-base.json (the phase base and the public surface before it)
  - spike/criteria.json (S1 to S5 in the 122 spike's shape), committed before any spike code
  - The CCR, ADR, BEH and INV id ledger for the phase
affects: [125-02 to 125-34, spike plan 25, replay plans 26 to 29, records plans]

actuals:
  tokens: 21000
  tasks: 3
  commits: 3

plan_head_before: aebb0433123e61f9353851d2bba43ba9fdbe2920
plan_head_after: 9d0906e864b58d1673687eb637cc9d6bf5b2f84a

tech-stack:
  added: []
  patterns: [pre-registered spike criteria committed before spike code, ids reserved by role and ledgered]

key-files:
  created:
    - spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md
    - .planning/phases/QD-125-policy-work/125-01-base.sha
    - .planning/phases/QD-125-policy-work/125-surface-base.json
    - .planning/phases/QD-125-policy-work/spike/criteria.json
  modified:
    - spec/decisions/index.yaml
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "Pin run-rebuild reading: a new subjectKey closes the run, so the next run's pin session runs each pin once on first resolution as after a reload; within a run only a touching edit re-runs a pin"
  - "Export placeholder alphabet: the closed prefix stand_in_ and a counter (stand_in_1, stand_in_2, ...)"
  - "Diff and replay are two sessions over the held draft, so a spike stop leaves the diff session whole"
  - "Bounds: PIN_BOUND 200, PIN_TEXT_BOUND 1,000,000 characters, DIFF_QUESTION_BOUND 500, COVERAGE_REVISION_BOUND 50, COVERAGE_NODE_BOUND 2,000 per revision, REPLAY_FLIP_BOUND 200, replay chunk at most 100"

patterns-established:
  - "A spec-only plan: ADR first, criteria in prose and in the machine-readable file in one plan, no packages edit"

requirements-completed: []

coverage:
  - id: D1
    description: "ADR-QD-247 states every decision D-01 to D-40 with rejected alternatives, bounds and the owner's approvals"
    requirement: "DVPOL-01"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
    human_judgment: true
    rationale: "Whether the ADR states each decision faithfully is a reading, not an assertion a script makes"
  - id: D2
    description: "Spike criteria S1 to S5 and the decision rule, in the ADR and in criteria.json, before any spike code"
    requirement: "DVPOL-04"
    verification:
      - kind: other
        ref: "criteria.json ids S1..S5 and every measure has name, op, bound, scope; git ls-files packages/devtools/spike prints nothing"
        status: pass
    human_judgment: false
  - id: D3
    description: "Base sha and surface snapshot recorded before the first packages edit; no packages, examples or scripts file changed"
    verification:
      - kind: other
        ref: "git diff --name-only $(cat 125-01-base.sha) -- packages examples scripts prints nothing"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-12-08
status: complete
---

# Phase 125 Plan 01: Spec first, part one Summary

**ADR-QD-247 states Phase 125's forty decisions with their bounds, and the replay-source spike's S1 to S5 and decision rule are committed in the ADR and in criteria.json before any spike code.**

## Performance

- **Duration:** 20 min
- **Completed:** 2026-12-08T15:25:00Z
- **Tasks:** 3
- **Files modified:** 7 (4 created, 3 modified)

## Accomplishments

- The phase base (`aebb0433123e61f9353851d2bba43ba9fdbe2920`) and the public surface before it (1,217 exports over 15 entries, from a clean `pnpm build`) are recorded before any `packages/` edit.
- ADR-QD-247 (Accepted, Revision 1.2) covers pins, export, the diff, replay, coverage and process, each with its rejected alternatives, the bounds with reasons and the two owner approval rounds; it is indexed, traced and registered as CCR-QD-561.
- `spike/criteria.json` holds S1 to S5 with the generator seeds in `inputs`, and the ADR's `Pre-registered criteria` section states the same measures, bounds and D-24's rule. `git ls-files packages/devtools/spike` prints nothing.

## Task Commits

1. **Task 1: base sha, surface snapshot, CCR ledger, ADR-QD-247 with index, traceability and CCR rows** - `269001fd5` (docs)
2. **Task 2: the pre-registered spike criteria, in the ADR and in `criteria.json`** - `c96ef2b14` (docs)
3. **Task 3: the assumption-delta record (two island storage keys); nothing outside spec and planning changed** - `9d0906e86` (docs)

**Plan metadata:** the commit that adds this SUMMARY, STATE.md and ROADMAP.md (docs: complete plan)

## Id ledger (36 rows: 1 ADR, 24 BEH, 7 INV, 4 CCR)

The ADR, BEH and INV ids are the ones D-39 reserved, used in D-39's order and not re-reserved. The four CCRs were reserved with `node scripts/next-id.mjs CCR`, one call per role, in this order. Only `ccr-adrs` has a register row (README) so far: later plans cite `ccr-surface`, `ccr-claims` and `ccr-behaviors` only when they open the row, because the CCR coverage check fails on a cited id with no row (see notes).

| Role | Kind | Id |
| ---- | ---- | -- |
| adr-policy-work | ADR | ADR-QD-247 |
| ccr-adrs | CCR | CCR-QD-561 |
| ccr-surface | CCR | CCR-QD-562 |
| ccr-claims | CCR | CCR-QD-563 |
| ccr-behaviors | CCR | CCR-QD-564 |
| beh-pin-content | BEH | BEH-QD-994 |
| beh-pin-storage | BEH | BEH-QD-995 |
| beh-pin-badge | BEH | BEH-QD-996 |
| beh-pin-expectation | BEH | BEH-QD-997 |
| beh-pin-draft | BEH | BEH-QD-998 |
| beh-pins-tab | BEH | BEH-QD-999 |
| beh-export-source | BEH | BEH-QD-1000 |
| beh-export-shape | BEH | BEH-QD-1001 |
| beh-export-placeholders | BEH | BEH-QD-1002 |
| beh-export-actions | BEH | BEH-QD-1003 |
| beh-diff-lists | BEH | BEH-QD-1004 |
| beh-diff-questions | BEH | BEH-QD-1005 |
| beh-diff-affected | BEH | BEH-QD-1006 |
| beh-diff-limits | BEH | BEH-QD-1007 |
| beh-diff-structural | BEH | BEH-QD-1008 |
| beh-diff-view | BEH | BEH-QD-1009 |
| beh-replay-source | BEH | BEH-QD-1010 |
| beh-replay-calibration | BEH | BEH-QD-1011 |
| beh-replay-result | BEH | BEH-QD-1012 |
| beh-replay-summary | BEH | BEH-QD-1013 |
| beh-replay-chunking | BEH | BEH-QD-1014 |
| beh-coverage | BEH | BEH-QD-1015 |
| beh-never-asked | BEH | BEH-QD-1016 |
| beh-coverage-overlay | BEH | BEH-QD-1017 |
| inv-pin-store-decoder | INV | INV-QD-490 |
| inv-sealed-simulation | INV | INV-QD-491 |
| inv-export-literals | INV | INV-QD-492 |
| inv-export-source | INV | INV-QD-493 |
| inv-witness-only | INV | INV-QD-494 |
| inv-replay-sound | INV | INV-QD-495 |
| inv-coverage-session | INV | INV-QD-496 |

## Files Created/Modified

- `spec/decisions/247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md` - the phase ADR (the `Surface` section holds the breaking-shape table and leaves the pre-stated `ADDED` lines to plan 02)
- `.planning/phases/QD-125-policy-work/125-01-base.sha`, `125-surface-base.json` - the base and the surface before the phase
- `.planning/phases/QD-125-policy-work/spike/criteria.json` - what `verdict.mjs` (plan 25) judges
- `spec/decisions/index.yaml`, `spec/traceability.md` (Rev 1.472), `spec/README.md` (Rev 1.601, the CCR-QD-561 row) - registration

## Decisions Made

- The ADR records the autonomous readings the plan flagged: the run-rebuild reading of D-04, `stand_in_N` as the placeholder alphabet, two sessions for diff and replay.
- Bounds and reasons are in the ADR's table; the replay chunk is fixed by the spike (at most 100).
- No owner-approved expectation change was exercised in this plan (no test or code changed); the six approvals are recorded in the ADR for the plans that need them.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The CCR register coverage check rejected a cited but unregistered id**
- **Found during:** Task 1 (first `verify-traceability.sh --strict` run)
- **Issue:** the README row for CCR-QD-561 first said the phase "reserves CCR-QD-561 to CCR-QD-564"; the check fails on any cited CCR with no register row, so 564 read as drift.
- **Fix:** reworded to name the four roles without citing 562 to 564; those ids appear only in this SUMMARY (not under `spec/`), and each later plan opens its row where it first cites the id.
- **Files modified:** `spec/README.md`
- **Committed in:** `269001fd5`

---

**Total deviations:** 1 auto-fixed (1 blocking). **Impact:** none on scope; a later plan that cites CCR-QD-562, 563 or 564 under `spec/` must add its README row in the same commit.

## Issues Encountered

- `pnpm build` ran in 0.4 s (an up-to-date incremental build), so the surface snapshot reflects the committed `lib/` of the base commit.
- The tracer gate re-ran Task 1's verify after its commit and it passed (`PASS 21, FAIL 0`), so Tasks 2 and 3 expanded.

## User Setup Required

None - no external service configuration required.

## Notes for later plans

- ADR-QD-247's `## Surface` section has the breaking-shape table only. Plan 02 (the behaviours) states the pre-stated surface lines in `surface-diff.mjs` compare form, as ADR-QD-246 does, and bumps the ADR citing `ccr-surface` (CCR-QD-562) after adding its README row.
- `ccr-claims` is CCR-QD-563 and `ccr-behaviors` is CCR-QD-564: reserved, not yet in the register.
- Amended ADRs (246, 245, 242, 241) still need their dated notes naming ADR-QD-247; the ADR says the plan that builds each change writes them.
- The `.planning/config.json` working-tree change was not touched.
- Requirements DVPOL-01 to DVPOL-05 are not marked complete (the orchestrator marks them at phase close).

## Next Phase Readiness

Ready for 125-02. The ADR and the criteria exist in git before any spike code.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-08*

## Self-Check: PASSED

- `125-01-base.sha`, `125-surface-base.json`, `spike/criteria.json` and ADR-QD-247 exist on disk.
- Commits `269001fd5`, `c96ef2b14` and `9d0906e86` are ancestors of HEAD; `git rev-list --count aebb04331..HEAD` was 3 before this SUMMARY.
- `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` pass (21 pass, 0 fail); no `-NEXT` id in the ADR; `git diff --name-only $(cat 125-01-base.sha) -- packages examples scripts` prints nothing.
