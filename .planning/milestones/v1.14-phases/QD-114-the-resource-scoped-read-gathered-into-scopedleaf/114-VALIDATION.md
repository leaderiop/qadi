---
phase: "114"
slug: "the-resource-scoped-read-gathered-into-scopedleaf"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 114: Validation Strategy

> This file was rebuilt after execution from plan 01's PLAN and SUMMARY (State B). No draft had been seeded.
>
> The phase closed as a recorded rejection (ADR-QD-227). There is no code change and no test was added. Every check is one of three kinds:
> - a re-read of the base;
> - a spec gate;
> - the merge gate.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | spec gates (`spec:verify:strict`, `spec-revise --check`), house-style, `pnpm circular`, vitest suites run unchanged inside `check:pr` |
| **Quick run command** | `node scripts/spec-revise.mjs --check < /dev/null` |
| **Phase judges** | `114-EVIDENCE.md` frontmatter (`phase_base`, `stop`) and its quoted ledger greps; `114-CLOSE.md` (empty diff, commits, trailers, paths, reservation, gate lines) |
| **Full suite command** | `pnpm check:pr < /dev/null`, which exited 0 in plan 01 |
| **Estimated runtime** | quick run about 1 s; `spec:verify:strict` about 2.4 min; `check:pr` about 15 min |

## Sampling Rate

- **After every task commit:** the task's own verify command. Task 2's command runs `spec:verify:strict`.
- **Before verification:** `pnpm check:pr < /dev/null` must be green. No mutation, coverage or bench run applies, because no `src` file changed (WX-05 is vacuous).
- **Max feedback latency:** under 30 seconds per task, excluding the strict spec gate and `check:pr`.

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 114-01-01 | 01 | 1 | SCOPE-01 | phase base recorded; D-07 ledger re-verified at the base; stop checks S1–S5 | `114-EVIDENCE.md` frontmatter `phase_base: fb978bbf…`, `stop: no` | yes | green |
| 114-01-02 | 01 | 1 | SCOPE-01 / SCOPE-02 / WX-02 | ADR-QD-227 records the rejection with alternatives (i)–(vi); `index.yaml`, the traceability row and the CCR-QD-507 row (7 unused ids) | `pnpm spec:verify:strict` (21/0); `node scripts/spec-revise.mjs --check` | yes | green |
| 114-01-03 | 01 | 1 | SCOPE-03 / WX-01 / WX-03 / WX-04 / WX-07 | dated notes on ADR-QD-203, -211 and -189, which differ only in note, Revision and Change History lines; the merge gate; the close | `pnpm check:pr < /dev/null` exit 0 (gate lines quoted in `114-CLOSE.md`); the empty package diff | yes | green |

*Status: green means the check ran green on 2026-12-02, as recorded in plan 01.*

## Wave 0 Requirements

- [x] `114-EVIDENCE.md`, with the machine-read base and stop verdict (plan 01, task 1)

No framework install and no new test were needed. A rejection adds no behaviour, so it adds no test (D-03).

## Manual-Only Verifications

None.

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
| Requirements audited | 10 (SCOPE-01..03, WX-01..07) |
| Covered | 10 (SCOPE-02 is covered by the recorded rejection and is superseded per ADR-QD-227) |
| Partial | 0 |
| Missing | 0 |

**The post-merge gate:** `pnpm run build` exited 0. `pnpm test` passed 337 files and 8694 tests, the same counts as at Phase 113's close, as expected with no code or test change.

No tests were written and no source was edited during validation.
