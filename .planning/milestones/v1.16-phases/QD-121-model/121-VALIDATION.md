---
phase: "121"
slug: model
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 121 — Validation Strategy

> Reconstructed from the 20 plans and summaries. Every requirement was cross-referenced to a test
> that pins it. Targeted run: 95 vitest files, 2092 tests green; `pnpm test:tstyche` (107 files, both
> passes) and `pnpm test:bdd` (38 files, 608 tests) green. No gap was found, so no test was added.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`), tstyche, cucumber BDD |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `pnpm vitest run <path> < /dev/null` |
| **Full suite command** | `pnpm check:pr` |
| **Estimated runtime** | ~10 s targeted, minutes for the full gate |

## Sampling Rate

- **After every task commit:** the quick command on the touched files
- **After every plan wave:** `pnpm vitest run`, `pnpm test:tstyche`, `pnpm test:bdd`
- **Before verify-work:** `pnpm spec:verify:strict && pnpm check:pr` green
- **Max feedback latency:** 10 s

## Per-Task Verification Map

| Plan | Wave | Requirement | Behavior | Test file (title anchor) | Status |
|------|------|-------------|----------|--------------------------|--------|
| 01 | 1 | DVMOD-05, 06 | spec and ADRs for the registry contract | `pnpm spec:verify:strict` | green |
| 02 | 2 | DVMOD-01..04, 07, 08, DVDATA-07 | spec and ADR-QD-241 (bench criteria) | `pnpm spec:verify:strict`; `packages/devtools/bench/model.criteria.json` | green |
| 03 | 3 | DVMOD-05 | registry contract and store in core, keyed by `PolicyRef`, writer reachable only from its registry | `packages/core/test/GateRegistry.test.ts`, `GateRegistry.store.test.ts`, `GateRegistry.tst.ts`, `surface.test.ts` | green |
| 04 | 4 | DVMOD-05 | react implements core's contract | `packages/react/test/GateWriter.reconcile.test.ts`, `GateWriter.test.tsx` | green |
| 05 | 5 | DVMOD-05 | BDD and example use core's contract | `features/features/gate-instances/gate-instances.steps.test.ts`, `examples/nextjs-newsroom/test/dock-wiring.test.tsx` | green |
| 06, 07 | 6, 7 | DVMOD-05 | ref-keyed join; 48 characterisation rows decide the same | `packages/devtools/test/model/Gates.join.characterisation.test.ts`, `Gates.test.ts`, `GatesKey.test.ts`, `react/QuestionsPanel.gates.test.tsx` | green |
| 08 | 8 | DVMOD-06, 05 | `Can`/`Cannot` register through `decisionLayer({ gates })` | `packages/effect-ui/test/GateRegistration.test.ts` (DVMOD-06 a Cannot registers with kind Cannot), `v4-ui-smoke.test.ts` | green |
| 09 | 9 | DVMOD-06 | hydration counters written by effect-ui, read by the dock | `packages/effect-ui/test/HydrationCounts.test.ts`, `PageState.test.ts` | green |
| 10, 11 | 10, 11 | DVMOD-01 | incremental pairing equals the old pairing (oracle) | `packages/devtools/test/model/PairingOracle.property.test.ts`, `PairIndex.test.ts`, `DockSession.test.ts` | green |
| 12, 13 | 12, 13 | DVMOD-02 | batches through an injected scheduler; 5,000-record backlog one bulk insert, one notify | `TimelineStore.acceptMany.test.ts` (a 5,000-record backlog is one bulk insert), `FrameBatch.test.ts`, `TimelineFeed.frames.test.ts` | green |
| 14 | 14 | DVMOD-01, 02 | bench flat 500 to 5,000; backlog under 100 ms | `packages/devtools/bench/` verdicts B1, B2 by `scripts/bench/criteria.mjs` (ADR-QD-241) | green |
| 15 | 15 | DVDATA-07 | per-stage loss ledger, unknown never zero, eviction not a drop | `DropLedger.test.ts` (DL1, DL14), `TimelineFeed.drops.test.ts` (DVDATA-07, DD2, DD8), `react/TimelineNotice.drops.test.tsx` | green |
| 16 | 16 | DVMOD-03 | every store bounded, reports capacity and occupancy | `packages/devtools/test/model/ModelBounds.test.ts`, `DockModel.test.ts` | green |
| 17 | 17 | DVMOD-07 | `questionsIntervalMillis` bounded, refusal at every entry point | `packages/devtools/test/model/IntervalBound.test.ts` | green |
| 18 | 18 | DVMOD-04 | `makeDockModel` public, lens-session rule held | `packages/devtools/test/model/PublicModel.test.ts`, `surface.test.ts`, `surface.tst.ts` | green |
| 19 | 19 | DVMOD-08 | agreement corpus, verdict compared on three parts, wrong or silent runner fails | `packages/devtools/test/agreement/Agreement.test.ts` | green |
| 20 | 20 | all | docs, changesets, traceability, expectation-change table | `pnpm spec:verify:strict`, `pnpm check:pr` | green |

### Requirement status

| Requirement | Status |
|-------------|--------|
| DVMOD-01..08, DVDATA-07 | COVERED |

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

## Manual-Only Verifications

All phase behaviors have automated verification. The bench verdicts B1 and B2 are decided by the
bench criteria record and are not re-run per commit: wall-clock timing is machine-dependent, so the
unit tests pin the bulk-insert shape (one insert, one notify) instead of a millisecond figure.

## Validation Sign-Off

- [x] All tasks have automated verify
- [x] No 3 consecutive tasks without automated verify
- [x] Wave 0 not needed
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-05
