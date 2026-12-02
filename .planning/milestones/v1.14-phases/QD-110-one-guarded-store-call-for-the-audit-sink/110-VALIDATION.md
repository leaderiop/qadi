---
phase: "110"
slug: "one-guarded-store-call-for-the-audit-sink"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-02"
---

# Phase 110 — Validation Strategy

> Reconstructed after execution from the twelve PLAN and SUMMARY files (State B: no draft was seeded).

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 + @effect/vitest (`--project audit`); tstyche (`pnpm test:tstyche`); spec gates; madge (`pnpm circular`); Stryker via `110-mutation.mjs` |
| **Quick run command** | `pnpm exec vitest run --project audit packages/audit/test/StoreCallOutcomes.characterisation.test.ts packages/audit/test/GuardedStoreCall.test.ts packages/audit/test/AuditSinkDeadline.test.ts packages/audit/test/CircuitBreaker.test.ts packages/audit/test/CircuitBreakerTable.test.ts packages/audit/test/AuditDecisionSinkLive.test.ts packages/audit/test/surface.test.ts < /dev/null` |
| **Phase judges** | `110-characterisation-audit.mjs`, `110-mutation.mjs` (compare, fresh, coverage compare) |
| **Full suite command** | `pnpm check:pr < /dev/null` (green at cfc855cf) |
| **Estimated runtime** | quick ~3 s; tstyche ~20 s; full suite several minutes |

## Sampling Rate

- After every task commit: the touched test files under vitest or tstyche; the characterisation audit.
- Before verification: `pnpm check:pr < /dev/null` green; mutation taken separately (check:pr skips it).
- Max feedback latency: under 30 seconds per task.

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|-----------|-------------------|-------------|--------|
| 110-02-01/02 | 02 | 2 | SCALL-01 | characterisation (30 rows: 21 outcome matrix, 9 probe bound) driven through the sink | quick run: `StoreCallOutcomes.characterisation.test.ts` | yes | green |
| 110-03-01..03 | 03 | 3 | SCALL-01 / SCALL-03 / WX-06 | audit of 10 characterisation files, owner approvals OA-1 and OA-2 on file | `node .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-characterisation-audit.mjs` (exit 0) | yes | green |
| 110-04-01/02, 05-01/02 | 04, 05 | 4, 5 | SCALL-02 | unit (28 rows) + sink integration; absence of `probeBound`/`commitEntry` in the sink | quick run: `GuardedStoreCall.test.ts`, `AuditDecisionSinkLive.test.ts`; `git grep -e probeBound -e commitEntry -- packages/audit/src` finds 0 | yes | green |
| 110-06-01/02 | 06 | 6 | SCALL-03 / SCALL-04 | the 13 deadline rows moved (OA-2), 11 kept | quick run: `GuardedStoreCall.test.ts`, `AuditSinkDeadline.test.ts`; characterisation audit | yes | green |
| 110-07-01/02 | 07 | 7 | SCALL-03 / WX-04 | type pin + house-style budget `GUARDED_STORE_CALL_BUDGET` | `pnpm test:tstyche` (`GuardedStoreCall.tst.ts`); `node scripts/check-house-style.mjs` (682 files clean) | yes | green |
| 110-08-01/02 | 08 | 8 | SCALL-03 | permit carries only `attempt` (OA-1); frozen declarations byte-identical | quick run: `CircuitBreaker.test.ts`, `CircuitBreakerTable.test.ts`; `CircuitBreaker.tst.ts` | yes | green |
| 110-09-01/02, 10-01/02 | 09, 10 | 9, 10 | SCALL-04 / WX-02 | records / spec gates | `pnpm spec:verify:strict` (21/0); `node scripts/spec-revise.mjs --check`; `pnpm spec:examples` | yes | green |
| 110-10-02 | 10 | 10 | WX-03 | patch changeset, surface unchanged | `surface.test.ts`; `node scripts/check-api-surface.mjs`; `.changeset/audit-one-guarded-store-call.md` | yes | green |
| 110-01, 11 | 01, 11 | 1, 11 | WX-05 | mutation + coverage + surface | `110-mutation.mjs compare`, `fresh`, `coverage compare`; `node scripts/surface-diff.mjs compare` (equal, 954) | yes | green |
| 110-02..08 | 02-08 | 2-8 | WX-06 | seen-RED record | `110-RED-EVIDENCE.md`; characterisation audit | yes | green |
| 110-04, 05, 07, 08, 12 | 04-12 | — | WX-04 / WX-07 | scan | Plan 12 task 1 commands (store-call count, budget comparison, id and construct scan, trailer count, stray paths, upstream absent) | yes | green |
| 110-12 | 12 | 12 | WX-01 | full suite | `pnpm check:pr < /dev/null` (exit 0 at cfc855cf) | yes | green |

*Status: green = ran green on 2026-12-02 at validation time unless the command is a long script (mutation, check:pr), whose green is the recorded plan 11 and 12 result.*

## Wave 0 Requirements

- [x] `110-mutation.mjs` with base, coverage and surface records (plan 01)
- [x] `StoreCallOutcomes.characterisation.test.ts` (plan 02)
- [x] `110-characterisation-audit.mjs` (plan 03)

No framework install needed.

## Manual-Only Verifications

All phase behaviors have automated verification. The owner's approvals OA-1 and OA-2 (2026-12-01) are quoted in ADR-QD-223 and their scope is checked by the characterisation audit.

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
| Requirements audited | 11 (SCALL-01..04, WX-01..07) |
| Covered | 11 |
| Partial | 0 |
| Missing | 0 |

Run at validation: the 7 quick-run files (169 tests green), the characterisation audit (exit 0), the two phase type tests under tstyche (2 passed), house-style (682 files clean), `pnpm spec:verify:strict` (21 pass), `pnpm circular` (clean). The post-merge gate ran `pnpm run build` and `pnpm test` (8598 passed). No tests written, no source edited.
