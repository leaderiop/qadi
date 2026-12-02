---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
plan: 05
subsystem: spec
tags: [adr, hydration, seed-standing, probe, branch-n]

requires:
  - phase: QD-113-one-seed-admission-rule-not-two-state-machines
    provides: "113-PROBE.md, verdict NOT_REDUNDANT, branch N"
provides:
  - "ADR-QD-226: the seed's standing and the registry's subject record stay two"
  - "CCR-QD-506, naming BEH-QD-868 to 872 and INV-QD-459 and 460 unused"
  - "ADR-QD-217 Revision 1.8 dated note; BEH-QD-845's second residual; the probe in BEH-QD-845's Tests and INV-QD-022's enforcement"
affects: [QD-113 plan 06]

actuals:
  tokens: 14000
  tasks: 3
  commits: 2

plan_head_before: ad0138da880211a2db326cce58c95c71fb3de0ba
plan_head_after: a1a5d9a3f120505fb75354a6849c24dee58bee72

key-files:
  created:
    - spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md
  modified:
    - spec/decisions/index.yaml
    - spec/README.md
    - spec/traceability.md
    - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
    - spec/behaviors/19-hydration.md
    - spec/invariants.md

key-decisions:
  - "Both records stay: the standing's Held survives a reset the record does not see, so no rule whose only per-question state is 'answered yet' reproduces the base (two collisions, two disagreeing rows)."

requirements-completed: [SADM-01, SADM-04, WX-02, WX-07]

completed: 2026-12-02
status: complete
branch_read: N
---

# Phase QD-113 Plan 05: The records stay two Summary

**ADR-QD-226 records that the per-question seed standing and the per-registry subject record stay two, quoting the probe's two disagreeing rows and two collisions verbatim; no file under `packages/` changed.**

## What was done

- Task 1: read `branch: N` from `113-PROBE.md` (no `fallthrough:` line), so the plan ran in its Branch N form.
- Task 2 (`77dbaf85`): ADR-QD-226 at Revision 1.0 with Context, Decision, Evidence, Alternatives rejected (i) to (iii), Consequences and Related; its `index.yaml` entry; the CCR-QD-506 row; the ADR-QD-226 and `SeedRecordAgreement.test.ts` traceability rows.
- Task 3 (`a1a5d9a3`): ADR-QD-217 Revision 1.8 with the one dated note and no other text change; BEH-QD-845's second residual with the dated note and the probe in its Tests; INV-QD-022's enforcement; the BEH-QD-845 and INV-QD-022 traceability rows; the CCR-QD-506 row completed.
- Revisions: spec/README.md 1.496, traceability 1.394, ADR-QD-217 1.8, 19-hydration 1.45, invariants 1.275.

## What the ADR states beyond the plan's list

- The harness fix is in the evidence, not hidden: the first run listed 4 disagreeing rows, a harness correction removed two artefacts (the second reads of the late-grant row and the derived-copy row), leaving 2, and those 2 appear in both runs, so the verdict does not depend on the fix.
- The four corrected characterisation literals (late second grant, late grant on an already-read question, the atom set that never wrote, the derived-copy write) are stated with what the base returned and why.
- The two scratches: the model's spend line replaced by `false` made the verdict test list 20 entries; one flipped literal failed only its own row.
- The owner's three answers of 2026-12-02, each "Approve (Recommended)", are recorded as conditional on the merge and unused.
- The ADR names no phase number, D-number, OA- id or scenario label (`grep` count 0); rows are named by test title.

## Verification

- `pnpm spec:verify:strict`: 21 passed, 0 failed, at each commit (reports/113-05-verify.txt, reports/113-05-verify-close.txt, untracked).
- `node scripts/spec-revise.mjs --check`, `check-dod-table.mjs`, `check-devtools-claims.mjs`, `check-api-surface.mjs`: all pass.
- `git diff <phase_base> --name-only -- packages/react/src packages/core/src AGENTS.md scripts stryker.react.mjs .changeset` prints nothing.
- No reserved id beyond ADR-QD-226 and CCR-QD-506 is spent: `## BEH-QD-868..872` and `## INV-QD-459/460` headings count 0 in both files; all seven are in the CCR row's Unused list.
- Each commit carries exactly one Opus 5.5 trailer.

## Deviations from Plan

None. The plan executed as written. One wording choice: BEH-QD-845's second residual is worded as the plan gives it, and the probe's committed rows (the question read while its subject was held is spent after a reset, the one never read still serves it) agree with it, so no difference needed naming.

## Known Stubs

None.

## Threat Flags

None. The change is records only; `pnpm-lock.yaml` and every package file are untouched.

## Self-Check: PASSED

- ADR-QD-226 file, its index entry and the CCR-QD-506 row exist; commits `77dbaf85` and `a1a5d9a3` are ancestors of HEAD.
