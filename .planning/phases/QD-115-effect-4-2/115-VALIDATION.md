---
phase: "115"
slug: "effect-4-2"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-03"
---

# Phase 115 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 via `@effect/vitest` 4.2.0 |
| **Config file** | `vitest.config.ts` (workspace projects; core's project is `core`) |
| **Quick run command** | `pnpm vitest run --project core packages/core/test/v4-api-smoke.test.ts < /dev/null` |
| **Full suite command** | `pnpm check < /dev/null` (`pnpm check:pr` without mutation) |
| **Estimated runtime** | ~2 s quick; ~200 s `check:pr`; ~1,720 s full |

---

## Sampling Rate

- **After every task commit:** Run the quick command
- **After every plan wave:** Run `pnpm check:fast` (wave 1) / `pnpm check:pr` then `pnpm check` (wave 2)
- **Before `/gsd-verify-work`:** Full suite must be green
- **Max feedback latency:** 2 seconds (quick)

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 115-01-01 | 01 | 1 | EF42-01 | — | Lockfile resolves 4.2.0 only; no new package name | integration | `pnpm install --frozen-lockfile` + `node -e 'process.exit(require("effect/package.json").version === "4.2.0" ? 0 : 1)'` | ✅ | ✅ green |
| 115-01-02 | 01 | 1 | EF42-02 | — | N/A | unit | `pnpm vitest run --project core packages/core/test/v4-api-smoke.test.ts` (16 passed) | ✅ | ✅ green |
| 115-01-03 | 01 | 1 | EF42-03 | — | N/A | other | `node scripts/spec-revise.mjs --check && bash spec/scripts/verify-traceability.sh --strict` | ✅ | ✅ green |
| 115-02-01 | 02 | 2 | EF42-03 | — | N/A | e2e gate | `pnpm check:pr < /dev/null` (`reports/115-check-pr.log` ends `exit=0`) | ✅ | ✅ green |
| 115-02-02 | 02 | 2 | EF42-03 | — | N/A | e2e gate | `pnpm check < /dev/null` (`reports/115-check.log` ends `exit=0`, 7 Stryker scores ≥ 80) | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

---

## Manual-Only Verifications

All phase behaviors have automated verification.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 2s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-03
