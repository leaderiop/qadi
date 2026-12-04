---
phase: "117"
slug: "http"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-03"
---

# Phase 117 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`) + tstyche |
| **Config file** | `vitest.config.ts` (projects `core`, `http`); `tsconfig.tstyche.json` |
| **Quick run command** | `pnpm vitest run --project http packages/http/test/DecisionsRoute.test.ts` |
| **Full suite command** | `pnpm check` |
| **Estimated runtime** | ~10 seconds quick; ~30 minutes full (with mutation) |

---

## Sampling Rate

- **After every task commit:** focused vitest file + `pnpm typecheck`
- **After every plan wave:** `pnpm check:pr` (logs `reports/117-0N-check-pr.log`, each `exit=0`)
- **Before `/gsd-verify-work`:** `pnpm check` green — `reports/117-check.log`, commit `b6cccb8f`, `exit=0`, mutation 98.68 / 98.71
- **Max feedback latency:** ~10 seconds

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 117-01-01 | 01 | 1 | DROUTE-03 | T-117-02 | `TooLarge` in the closed refusal union; a reply carrying it decodes | unit + type | `pnpm vitest run --project core packages/core/test/DecisionsWire.test.ts`; `pnpm test:tstyche` (`DecisionsWire.tst.ts`) | ✅ | ✅ green |
| 117-01-02 | 01 | 1 | DROUTE-04 | T-117-01 | unkeyed-subject warning carries only the `qadi.key_refusal` tag; no subject, attribute or key | unit | `pnpm vitest run --project core packages/core/test/DecisionsWire.test.ts` | ✅ | ✅ green |
| 117-01-03 | 01 | 1 | DROUTE-04 | T-117-03 | records and changeset; spec gates | gate | `pnpm check` (spec-revise, traceability, api-surface) | ✅ | ✅ green |
| 117-02-01 | 02 | 2 | DROUTE-01 | T-117-04 | alice's own batch answered through `enforceSubject`, both headers | integration | `pnpm vitest run --project http packages/http/test/DecisionsRoute.test.ts` ("answers alice's own batch…") | ✅ | ✅ green |
| 117-02-02 | 02 | 2 | DROUTE-01, DROUTE-02 | T-117-04, T-117-05, T-117-06 | another subject's key → 403, no port read; nothing registered; both headers on 200/400/403/413/502/500; empty 500 body, fixed log line; concurrent and repeated requests | integration + type | `pnpm vitest run --project http packages/http/test/DecisionsRoute.test.ts`; `pnpm test:tstyche` (`DecisionsRoute.tst.ts`) | ✅ | ✅ green |
| 117-02-03 | 02 | 2 | DROUTE-04 | T-117-07 | BEH-QD-888 states "presentation, not enforcement"; README, overview, changeset | gate | `pnpm check` (doc examples, api-surface gate 13, package-install gate 14) | ✅ | ✅ green |
| 117-03-01 | 03 | 3 | DROUTE-03 | T-117-10, T-117-11, T-117-12 | 10 000-level resource → 400 `TooDeep`; 101 rows → 413 `TooManyRows`; over-cap body → 413 `TooLarge`; no `RangeError`, no 500 | integration | `pnpm vitest run --project http packages/http/test/DecisionsRoute.test.ts` ("refuses hostile sizes…") | ✅ | ✅ green |
| 117-03-02 | 03 | 3 | DROUTE-03 | T-117-10 | 262 144 bytes read, 262 145 refused; cap before rows, depth before rows; UTF-8 bytes; bad `maxBodyBytes` throws | integration | `pnpm vitest run --project http packages/http/test/DecisionsRoute.test.ts` ("byte cap and its edges") | ✅ | ✅ green |
| 117-03-03 | 03 | 3 | DROUTE-04 | — | cap tests recorded in BEH-QD-888 and traceability; package gates | gate | `pnpm spec:api`; `pnpm spec:package`; `pnpm check` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

The one flaky test found ("answers the same request twice…", differing `durationMillis`) was fixed in `54e74378` and passed 5 of 5 reruns and the full gate.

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
- [x] Feedback latency < 15s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-03

## Validation Audit

| Gaps found | Resolved | Escalated |
|------------|----------|-----------|
| 0 | 0 | 0 |
