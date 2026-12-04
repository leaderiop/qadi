---
phase: "118"
slug: "binding"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-03"
---

# Phase 118 — Validation Strategy

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`), tstyche, cucumber BDD |
| **Config file** | `vitest.config.ts` (projects `effect-ui`, `react`, `core`); `tsconfig.tstyche.json` |
| **Quick run command** | `pnpm vitest run --project effect-ui --project react` |
| **Full suite command** | `pnpm check` (`pnpm check:pr` skips mutation) |
| **Estimated runtime** | ~7 seconds quick (70 files, 1157 tests) |

## Sampling Rate

- **After every task commit:** focused vitest file + `pnpm typecheck`
- **Before `/gsd-verify-work`:** `pnpm check` green on `d8e3c9b9`, exit 0
- **Audit re-run (2026-12-03):** vitest effect-ui + react 1157/1157; `pnpm test:tstyche` 552 passed, 2 skipped (by design); `pnpm test:bdd` 604/604

## Per-Requirement Verification Map

| Requirement | Plans | Test type | Automated command | Status |
|-------------|-------|-----------|-------------------|--------|
| EUI-01 spec, ADRs, features, AGENTS.md section | 01, 18 | gate | `spec/verify-traceability.sh --strict`; `pnpm check` | COVERED, green |
| EUI-02 package, barrels, graphs | 03 | gate + unit | `pnpm vitest run --project effect-ui packages/effect-ui/test/surface.test.ts`; gates 13, 14 | COVERED, green |
| EUI-03 import-closure house rule | 02 | gate | `pnpm check` (`effect-ui-imports`, planted self-test) | COVERED, green |
| EUI-04 five prototypes recorded | 04-06 | unit | `pnpm vitest run --project effect-ui packages/effect-ui/test/v4-ui-smoke.test.ts packages/effect-ui/test/hydration` | COVERED, green |
| EUI-05 `QadiSubject`, `SetSubject` | 07, 11 | unit + type | `.../Subject.test.ts`; `pnpm test:tstyche` (`Subject.tst.ts`) | COVERED, green |
| EUI-06 `decisionLayer`, batcher, WR-03 POST timeout (TestClock) | 08-10 | unit | `.../DecisionBatcher.test.ts`, `RemoteEvaluation.test.ts`, `DecisionLayer.test.ts` | COVERED, green |
| EUI-07 `decision`/`decisions` constructors, WR-01 pins | 11 | type + unit | `pnpm test:tstyche` (`Asking.tst.ts`, `Gates.tst.ts`); `.../Asking.test.ts` | COVERED, green |
| EUI-08 readers via `outcomeOf`; D-13b `visibleOf`/`isVisible`; D-13b `useProjected` | 12, 13 | unit | `.../Reading.test.ts`, `DecisionAt.test.ts`, `Reading.play.test.ts`; `pnpm vitest run --project react packages/react/test/hooks.test.tsx` | COVERED, green |
| EUI-08 D-13c `useCan`/`Can`/`Cannot` refuse obligated allow | 13 | unit | `pnpm vitest run --project react packages/react/test/hooks.test.tsx` | COVERED, green |
| EUI-09 headless `Can`/`Cannot` | 14 | unit + type | `.../Gates.test.ts`; `pnpm test:tstyche` (`Gates.tst.ts`) | COVERED, green |
| EUI-10 `RecheckDecisions`; WR-05 throwing `onSeedSuperseded` | 15 | unit | `.../Recheck.test.ts`, `hydration/StartupRecheck.test.ts` | COVERED, green |
| EUI-11 `readPageState`; WR-04 marker under `{}`, decoy refused | 16 | unit | `.../PageState.test.ts`, `hydration/PageStateFresh.test.ts` | COVERED, green |
| EUI-11/WR-02 keyless wire `Encoded` type | 16 | type + unit | `pnpm test:tstyche` (`ClientDecisionWire.tst.ts`); `pnpm vitest run --project core packages/core/test/ClientDecisionWire.test.ts` | COVERED, green |
| EUI-12 canary: no attribute/trace in state | 17 | unit | `.../Canary.play.test.ts` | COVERED, green |
| EUI-13 `subjectState` pin, smoke, peerUi | 04, 07, 19 | unit + type | `.../v4-ui-smoke.test.ts`; `pnpm test:tstyche` (`v4-ui-smoke.tst.ts`); `pnpm test:bdd` | COVERED, green |

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

## Manual-Only Verifications

All phase behaviors have automated verification.

## Validation Sign-Off

- [x] All tasks have automated verify
- [x] Sampling continuity maintained
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

## Validation Audit

| Gaps found | Resolved | Escalated |
|------------|----------|-----------|
| 0 | 0 | 0 |
