---
phase: "93"
slug: "hydration-is-tested-through-its-plan"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-11-27"
---

# Phase 93 — Validation Strategy

> Reconstructed after execution from the eighteen PLAN and SUMMARY files (State B: no draft was seeded). Where a
> SUMMARY departs from its plan, the SUMMARY's recorded deviation is what was validated.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest + @effect/vitest (runtime); tstyche in two passes (`scripts/run-tstyche.mjs`); `scripts/check-house-style.mjs`; `scripts/check-api-surface.mjs` (gate 13); madge (`pnpm circular`); Stryker (`stryker.react.mjs`) |
| **Config file** | `vitest.config.ts`, `packages/react/vitest.config.ts`; `tstyche.json`; `tsconfig.tstyche.json`; `tsconfig.test.json`; `tsconfig.build.json` |
| **Quick run command** | `pnpm exec vitest run --project react packages/react/test/HydrationPlan.test.ts packages/react/test/HydrationConformance.test.ts packages/react/test/HydrationEvent.test.ts packages/react/test/HydrationEngine.test.ts packages/react/test/HydrationSeedFields.test.ts < /dev/null` |
| **Phase judge** | `93-check.mjs <mode>` (`--self-test` 486, `close` 53 checks), `93-earlier-checks.mjs` (73 runs, `--self-test` 62), `93-mutation.mjs` (`--self-test` 140) |
| **Full suite command** | `pnpm check:pr < /dev/null` |
| **Mutation** | `93-mutation.mjs` over `HydrationEngine.ts`, `HydrationEvent.ts`, `SeededQuestion.ts`, base `93-mutation-base.json`, close `93-mutation-close.json`, full react run `93-mutation-full.json` |
| **Estimated runtime** | quick under 2 s; `93-check.mjs close` about 1 min; full suite several minutes; mutation tens of minutes |

---

## Sampling Rate

- **After every task commit:** `93-check.mjs commit "<subject>" <paths>`; the touched test files under vitest or tstyche.
- **After every plan:** `pnpm run build` and `pnpm exec vitest run`, and the `execute:wave:post` gates, all non-blocking.
- **Before verification:** `pnpm check:pr < /dev/null` green (18 of 19 steps, mutation measured by plan 17);
  `93-check.mjs close` (53 checks and the no-release facts); `93-earlier-checks.mjs` (73 runs match their rows).
- **Max feedback latency:** under 30 seconds per task, not counting the phase gate and mutation.

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 93-06 | 06 | 6 | HPLAN-02 / WX-04 | — | `planDehydration` and `planHydration` exported from `HydrationEngine.ts` yet absent from the barrel and the `exports` map; only the engine calls them, only each side's entry point calls its emitter | house-style budget + judge | `node scripts/check-house-style.mjs` (`HYDRATION_SEAM_BUDGET`: engine 8, event 3, seeded question 2, matching the AGENTS.md section 13 table); `93-check.mjs seam`, `93-check.mjs export-only` | ✅ | ✅ green |
| 93-07, 93-08 | 07, 08 | 7, 8 | HPLAN-03 / WX-06 | — | every planner exit is pinned as a value (payload or initial values plus events); each side's counts, reports and order are asserted, counted before announced, a throwing reporter included; counters read as deltas of the default registry | golden + conformance | `pnpm exec vitest run --project react packages/react/test/HydrationPlan.test.ts packages/react/test/HydrationConformance.test.ts` (43 and 20 tests); `93-check.mjs plan-golden-held`, `93-check.mjs rows` against `93-ROWS.md` | ✅ | ✅ green |
| 93-09, 93-10 | 09, 10 | 9, 10 | HPLAN-01 / WX-04 | — | each side's events form a closed union and its emitter takes a required slot; an event of another side is refused by the compiler, each negative pin with a positive twin, no `toBeCallableWith` so the not-callable budget is unchanged | unit + type test | `pnpm exec vitest run --project react packages/react/test/HydrationEvent.test.ts`; `node scripts/run-tstyche.mjs packages/react/test/HydrationEvent.tst.ts` (11 blocks, 45 assertions, both passes); `93-check.mjs shape` | ✅ | ✅ green |
| 93-11 | 11 | 11 | HPLAN-03 / HPLAN-04 | — | the engine tests drive the public `dehydrateDecisions` entry; a plan is asserted as a value, not through a spy | unit | `pnpm exec vitest run --project react packages/react/test/HydrationEngine.test.ts packages/react/test/HydrationSeedFields.test.ts` | ✅ | ✅ green |
| 93-12 | 12 | 12 | HPLAN-04 / HPLAN-02 | — | the internal `dehydrateWith` is gone and its three test importers retarget; `dehydrateDecisions`, its TSDoc and its `reporterFor` entry stay; `hydrateWith` stays distinct; `HydrationDropEvents.test.ts` deleted with each title accounted for | judge + circular | `93-check.mjs rows`, `93-check.mjs circular`, `pnpm circular` | ✅ | ✅ green |
| 93-13, 93-14, 93-15 | 13, 14, 15 | 13–15 | HPLAN-05 / WX-02 | — | ADR-QD-206 recorded, ADR-QD-078 amended, ADR-QD-183 buckets kept; BEH-QD-801..804 (805 unused); INV-QD-431 and INV-QD-432; traceability rows; CCR-QD-485; engine admitted to the react mutation run | spec gates + judge | `pnpm spec:verify:strict`, `pnpm spec:gates`, `pnpm spec:examples`; `93-check.mjs records --close`, `93-check.mjs stryker` | ✅ | ✅ green |
| 93-16 | 16 | 16 | WX-03 | — | exactly one changeset, a react patch; `spec/overview.md` names every export (gate 13); built surface equals `93-surface-base.json` | judge + script | `93-check.mjs changesets`, `93-check.mjs barrel`; `node scripts/check-api-surface.mjs` | ✅ | ✅ green |
| 93-13, 93-17 | 13, 17 | 13, 17 | WX-05 / HPLAN-05 | — | no touched file's mutation score falls: `HydrationEngine.ts` 126 of 126, `HydrationEvent.ts` 37 of 37 (two static mutants proven at `:242` and `:298`), `SeededQuestion.ts` 57 of 62 (5 inherited from the base); full react run 99.08; coverage identical to the base (lines 99.5) | mutation + coverage | `93-mutation.mjs compare`, `93-mutation.mjs landed close`, `93-mutation.mjs landed coverage-close`, `93-mutation.mjs landed full` | ✅ | ✅ green |
| all | 03, 05, 07–12 | — | WX-06 | — | every new check seen failing once on a scratch variant (golden, conformance, type pins, budget rows, phase and earlier checks) | scratch variants | `93-check.mjs seen-failing <file>` against `93-RED-EVIDENCE.md` | ✅ | ✅ green |
| all | 02, 06 | — | WX-04 / WX-07 | — | no forbidden forms added; no decision, requirement or phase ids in source or titles; one trailer per commit; no release, push, merge or version-packages | judge | `93-check.mjs scan-forbidden`, `scan-ids`, `trailers`, `close` | ✅ | ✅ green |
| close | 02, 04, 05, 18 | 2, 4, 5, 18 | WX-01 | — | merge gate green; earlier phases' tree-reading checks match the ledger | full suite + script | `pnpm check:pr < /dev/null` (plan 18, 18 of 19 steps); `93-earlier-checks.mjs` | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `93-mutation.mjs`, `93-mutation-base.json`, `93-coverage-base.json`, `93-surface-base.json` (plan 01)
- [x] `93-check.mjs` with `--self-test` (plan 02)
- [x] `93-ROWS.md` ledger and the phase check seen failing (plan 03)
- [x] `93-earlier-checks.mjs` with `--self-test`, rehearsed on a planted clone (plans 04, 05)
- [x] the planner golden and conformance tables, born green on the base (plans 07, 08)

No framework install: vitest, tstyche, madge, oxlint and Stryker are present.

---

## Manual-Only Verifications

All phase behaviors have automated verification. Two runs were done by hand and their results recorded:

- The static-mutant run with `ignoreStatic: false` (plan 17): the two static mutants in `HydrationEvent.ts` (`:242`,
  `:298`) were proven static and recorded as `STATIC_PROVEN`.
- The earlier phases' history-reading checks (base, id and forbidden scans, trailers, `records --close`, changesets)
  cannot run: v1.11 reached `main` as one squash commit, so their bases are not ancestors of `arch-wave-17`. Recorded by
  name in `93-04-SUMMARY.md`; the tree-reading checks and pinned rows still run.

`pnpm check:pr` was not re-run for this audit (too long); plan 18's SUMMARY records it exit 0.

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 30s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-11-27

---

## Validation Audit 2026-11-27

Reconstructed by validate-phase at HEAD 7a104ccb (base a79258fa). No tests written, no source edited.

| Metric | Count |
|--------|-------|
| Requirements audited | 12 (HPLAN-01..05, WX-01..07) + 6 records (BEH-QD-801..804, INV-QD-431..432) |
| Covered, run green, seen failing | 18 |
| Partial | 0 |
| Missing | 0 |

Commands run at HEAD: the five react test files (94 tests), `run-tstyche.mjs` on `HydrationEvent.tst.ts` (11 tests,
45 assertions), `check-house-style.mjs` (652 files clean, 3 declared switches), `93-check.mjs close` (53 checks),
`93-check.mjs --self-test` (486), `93-earlier-checks.mjs` (73 runs), `93-earlier-checks.mjs --self-test` (62),
`93-mutation.mjs --self-test` (140), and `seen-failing` on `HydrationPlan.test.ts` (43 titles),
`HydrationConformance.test.ts` (20) and `HydrationEvent.tst.ts` (11). `scratch-clean` removed the scratch root and
`--check` confirmed it; `git status --porcelain -- packages scripts spec` is empty and no `.stryker-tmp/` or `.vitest/`
remains.
