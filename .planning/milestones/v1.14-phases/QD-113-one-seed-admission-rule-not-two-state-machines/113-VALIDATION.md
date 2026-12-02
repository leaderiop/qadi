---
phase: "113"
slug: "one-seed-admission-rule-not-two-state-machines"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 113: Validation Strategy

> This file was rebuilt after execution from the six PLAN and SUMMARY files (State B). No draft had been seeded.
>
> The probe's verdict was NOT_REDUNDANT, so the phase took Branch N:
> - Plans 02–04, the merge, ended at their gate as not taken.
> - Plan 05 wrote the records.
> - Plan 06 closed the phase.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 + @effect/vitest (`--project react`); spec gates; `113-close.mjs` |
| **Quick run command** | `pnpm exec vitest run --project react packages/react/test/SeedRecordAgreement.test.ts < /dev/null` |
| **Phase judges** | `113-PROBE.md` frontmatter (`verdict`, `branch`, `disagreeing`, `collisions`); `node .planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-close.mjs` (9 checks) and its `--self-test` (23 failing inputs) |
| **Full suite command** | `pnpm check:pr < /dev/null`, which was green at `b107517e` |
| **Estimated runtime** | quick run about 2 s; close script a few seconds; `spec:verify:strict` about 2.4 min; full suite several minutes |

## Sampling Rate

- **After every task commit:** the touched test file under vitest, then `pnpm typecheck`, `pnpm lint` and house-style.
- **Before verification:** `pnpm check:pr < /dev/null` must be green. No mutation run applies, because no `src` file changed (WX-05 is vacuous in Branch N).
- **Max feedback latency:** under 30 seconds per task, excluding the strict spec gate.

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 113-01-01 | 01 | 1 | WX-06 | phase base and the seven seed suites' base counts | `113-base-counts.json`, `phase_base` 92e75ba0 | yes | green |
| 113-01-02 | 01 | 1 | SADM-01 | the probe: 37 characterisation rows plus the verdict test (38 tests), green on the unchanged source | quick run (38/38) | yes | green |
| 113-01-03 | 01 | 1 | SADM-01 / WX-06 | the verdict recorded; D-13's two scratches seen failing and reverted (model spend → 20 entries; one literal flip → its row) | `113-PROBE.md` frontmatter; `113-RED-EVIDENCE.md` | yes | green |
| 113-02..04-01 | 02–04 | 2–4 | SADM-02 / SADM-03 / SADM-04 | branch gate: reads `branch: N` and ends the plan as not taken | each plan's gate one-liner; three `status: not-taken` SUMMARYs | yes | green (not taken) |
| 113-05-01..03 | 05 | 5 | SADM-01 / SADM-04 / WX-02 | ADR-QD-226 records the decision; ADR-QD-217 rev 1.8; BEH-QD-845 / INV-QD-022 cite the probe; the CCR-QD-506 row names 7 unused ids | `pnpm spec:verify:strict` (21/0) at both spec commits; `node scripts/spec-revise.mjs --check` | yes | green |
| 113-06-01 | 06 | 6 | WX-01 / WX-03 / WX-04 / WX-07 | close checks: trailers, paths, ids, lockfile, reservation, house-style, rules unchanged, public unchanged, package diff empty | `113-close.mjs` (9/9 ok); `--self-test` (`self-test ok 23`) | yes | green |
| 113-06-02 | 06 | 6 | WX-01..07 | the merge gate | `pnpm check:pr < /dev/null` exit 0 at `b107517e` (gates 10–13 quoted in `113-CLOSE.md`) | yes | green |

*Status: green means the check ran green on 2026-12-02. For the long scripts (`check:pr`, `spec:verify:strict`), it means the result recorded in plans 05 and 06.*

## Wave 0 Requirements

- [x] `SeedRecordAgreement.test.ts`, green on the unchanged source (plan 01)
- [x] `113-PROBE.md`, with the machine-read verdict (plan 01)
- [x] `113-close.mjs` and its self-test (plan 06)

No framework install was needed.

## Manual-Only Verifications

None. The first-run harness correction is described in `113-PROBE.md` and ADR-QD-226. It took the first run from 4 disagreeing rows to 2, and the two that remain disagree in both runs. That correction is a review item for the code review, not a manual check.

## Validation Sign-Off

- [x] All tasks have automated verify or Wave 0 dependencies
- [x] Sampling continuity holds
- [x] Wave 0 covers all missing references
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-02

## Validation Audit 2026-12-02

| Metric | Count |
|--------|-------|
| Requirements audited | 11 (SADM-01..04, WX-01..07) |
| Covered | 11 (SADM-02 and SADM-03 are covered by the branch gate, superseded per ADR-QD-226) |
| Partial | 0 |
| Missing | 0 |

**Checks run at validation time, all green:**
- the probe re-run independently: 38/38
- `pnpm typecheck`: clean

**The post-merge gate:** `pnpm run build` exited 0. `pnpm test` passed 337 files and 8694 tests, which is 8656 at Phase 112's close plus the probe's 38.

No tests were written and no source was edited during validation.
