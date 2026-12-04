---
phase: "QD-119"
slug: "example-app"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-04"
---

# Phase QD-119 — Validation Strategy

> Reconstructed after execution (State B: no VALIDATION.md existed). Every task carried an `<automated>` verify block,
> and every requirement maps to tests that run inside `pnpm check`.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (with `@effect/vitest`, happy-dom, `effect/ui` Play and HtmlScene) + Playwright 1.65.0 on Chromium |
| **Config file** | `examples/effect-ui-newsroom/vitest.config.ts`, `examples/effect-ui-newsroom/playwright.config.ts` |
| **Quick run command** | `pnpm --filter @qadi/example-effect-ui exec vitest run` |
| **Full suite command** | `pnpm --filter @qadi/example-effect-ui check` (typecheck, vitest, build, Chromium e2e); whole repo: `pnpm check` |
| **Estimated runtime** | ~20 s vitest (71 tests), ~60 s full example check, ~30 min `pnpm check` with mutation |

---

## Sampling Rate

- **After every task commit:** `pnpm --filter @qadi/example-effect-ui exec vitest run` (and `pnpm check:pr` at each plan's end)
- **After every plan wave:** `pnpm check:pr`
- **Before verification:** full `pnpm check` green — run 2 in `reports/119-09-check.log`, exit 0, mutation included
- **Max feedback latency:** ~20 s for the quick command

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 119-01-01 | 01 | 1 | EXAPP-01 | — | N/A | typecheck + unit | `pnpm --filter @qadi/example-effect-ui typecheck && pnpm --filter @qadi/example-effect-ui exec vitest run test/Catalog.test.ts` | ✅ | ✅ green |
| 119-01-02 | 01 | 1 | EXAPP-03 | — | every persona × policy oracle, legal hold (D-16a) | unit | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Catalog.test.ts` | ✅ | ✅ green |
| 119-02-01 | 02 | 2 | EXAPP-01, EXAPP-02 | — | page state carries keys and decisions, never the subject | ssr + hydration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Hydration.test.ts test/Adoption.ssr.test.ts` | ✅ | ✅ green |
| 119-02-02 | 02 | 2 | EXAPP-02 | — | A-for-B page adopts no seed, starts Pending | ssr + hydration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Hydration.test.ts test/Adoption.ssr.test.ts test/Article.test.ts` | ✅ | ✅ green |
| 119-03-01 | 03 | 3 | EXAPP-01, EXAPP-04 | — | `qadi_subject` cookie Secure, SameSite=Lax, cleared on sign-out | integration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Session.test.ts` | ✅ | ✅ green |
| 119-03-02 | 03 | 3 | EXAPP-01 | — | `private, no-store` + `Vary: Cookie` on every HTML status; open redirect refused (CR-01) | integration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Headers.test.ts` | ✅ | ✅ green |
| 119-03-03 | 03 | 3 | EXAPP-01 | — | no cross-request subject bleed | concurrency | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Concurrency.test.ts` | ✅ | ✅ green |
| 119-04-01 | 04 | 4 | EXAPP-03 | — | N/A | integration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Desk.test.ts` (two `/__decide` calls, 100 + 100) | ✅ | ✅ green |
| 119-04-02 | 04 | 4 | EXAPP-03 | — | N/A | integration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Desk.test.ts` | ✅ | ✅ green |
| 119-05-01 | 05 | 5 | EXAPP-03 | — | forged projection allowed by `/__decide` still 403 on both guarded routes | integration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Enforcement.test.ts` | ✅ | ✅ green |
| 119-05-02 | 05 | 5 | EXAPP-03 | — | concurrent forged publishes refused, draft stays draft | integration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Enforcement.test.ts test/Article.test.ts` | ✅ | ✅ green |
| 119-05-03 | 05 | 5 | EXAPP-03 | — | canary in a denied body reaches nothing the browser receives | integration | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Canary.test.ts` | ✅ | ✅ green |
| 119-06-01 | 06 | 6 | EXAPP-04, EXAPP-02 | — | previous subject's allow in no frame after a switch | play | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Switch.play.test.ts` | ✅ | ✅ green |
| 119-06-02 | 06 | 6 | EXAPP-04 | — | sign-out shows no Allowed frame; back after switch re-fetched as B | play | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Switch.play.test.ts test/Session.test.ts` | ✅ | ✅ green |
| 119-06-03 | 06 | 6 | EXAPP-02 | — | foreign page state renders the fresh branch once | unit | `pnpm --filter @qadi/example-effect-ui exec vitest run test/Fresh.test.ts` | ✅ | ✅ green |
| 119-07-01 | 07 | 7 | EXAPP-01 | — | headers and cookies in a real browser | e2e | `pnpm --filter @qadi/example-effect-ui exec playwright test e2e/session.spec.ts` | ✅ | ✅ green |
| 119-07-02 | 07 | 7 | EXAPP-02, EXAPP-03, EXAPP-04 | — | window, two requests, hidden action, forged 403, back after switch, canary | e2e | `pnpm --filter @qadi/example-effect-ui exec playwright test e2e/hydration.spec.ts` | ✅ | ✅ green |
| 119-07-03 | 07 | 7 | EXAPP-01 | — | N/A | e2e | `pnpm --filter @qadi/example-effect-ui exec playwright test e2e/layout.spec.ts && pnpm --filter @qadi/example-effect-ui check` | ✅ | ✅ green |
| 119-08-01 | 08 | 8 | EXAPP-04 | — | N/A | gate | `node scripts/check-dod-table.mjs` (29 steps; step 16 is the example) | ✅ | ✅ green |
| 119-08-02 | 08 | 8 | EXAPP-04 | — | N/A | gate | `node scripts/spec-revise.mjs --check && pnpm check:pr` | ✅ | ✅ green |
| 119-09-01 | 09 | 9 | EXAPP-04 | — | N/A | docs gate | website doc-examples check + website build | ✅ | ✅ green |
| 119-09-02 | 09 | 9 | EXAPP-04 | — | N/A | gate | `bash spec/scripts/verify-traceability.sh --strict` | ✅ | ✅ green |
| 119-09-03 | 09 | 9 | EXAPP-04 | — | N/A | gate | `pnpm check` (the newsroom's typecheck, step 15, fails on any moved name imported from `@qadi/react`; D-19 search `hits=0`) | ✅ | ✅ green |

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
- [x] Wave 0 covers all MISSING references (none)
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-04 (decided autonomously under /gsd-autonomous)

## Validation Audit 2026-12-04

| Metric | Count |
|--------|-------|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |

Known flakiness, recorded rather than hidden: one unidentified vitest failure in a single early 119-07 run (not seen
again in 10+ runs), and the `hydration.spec.ts:149` back-after-switch race fixed in `e1af18b1` (it waited for
`settled()`, which returns at once on a same-document navigation).
