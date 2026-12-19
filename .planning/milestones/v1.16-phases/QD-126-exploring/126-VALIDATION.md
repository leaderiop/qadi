---
phase: "126"
slug: exploring
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-10"
---

# Phase 126 — Validation Strategy

> Reconstructed from the 36 plans and summaries, `126-CONTEXT.md`, `126-UI-SPEC.md` and `126-THREAT-MODEL.md`. Every DVEXR requirement
> and every ROADMAP success criterion was cross-referenced to the tests that pin it, and each cited file was confirmed to exist. Two
> `<verify>` paths do not resolve as written and both are accounted for: plan 28's `packages/http/test/DevtoolsRouteList.test.ts` lives
> at `packages/devtools/test/server/DevtoolsRouteList.test.ts` (plan 28 deviation 1: `@qadi/http` cannot import `devtoolsServer`), and the
> example-relative paths (`e2e/...`, `test/Bundle.test.ts`) resolve under their example's directory.
> Targeted runs this audit, all green: the `devtools` and `devtools-ui` vitest projects (356 files, 5507 tests: 5504 passed, 3 skipped by
> design, the exported goldens `erased-resource-field`, `reduced-resource-field` and `unseeded-grants`, written `it.effect.skip`);
> the react, effect-ui, http and core files of plans 03, 05, 22 and 23 (11 files, 94 tests); `node scripts/check-house-style.mjs`
> (1210 files clean, 113 type-test files).
> Not re-run here (shared ports, no servers): Playwright, `pnpm spec:package` (gate 14), `pnpm mutation`, `pnpm check`. They rest on plan
> 36's recorded stepwise gate at `cc5fa09b6`: every `pnpm check` step exit 0 (tstyche 113 files both passes; coverage 12,785 tests,
> statements 98.63, branches 95.9; spec:verify:strict 21/0/0; gate 14; website 47 pages), the surface compare (74 differences, equal to
> `126-surface-expected.txt`), the plain page e2e 45, the Effect UI newsroom vitest 92 + e2e 58, the Next newsroom vitest 62, build and
> e2e 40 `chromium` + 8 `development` (3299/3298 copy), and the nine mutation runs (core 96.07, devtools 92.74, predicate-sql 95.45,
> predicate-prisma 92.44, audit 98.97, http 92.47, react 98.10, effect-ui 92.52, devtools-ui 91.55; per-file floor 80 on 34 files).
> **No gap.** Every stated behaviour has an automated test.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, `TestClock`, fast-check, happy-dom), tstyche (two passes), the agreement corpus (`packages/devtools/test/agreement`, matrix, who-can, faults and sandbox members), sealed tests (`*.sealed.test.ts`), Playwright (three examples), Stryker |
| **Config file** | `vitest.config.ts`; `tsconfig.tstyche.json`; `stryker.devtools.mjs`, `stryker.devtools-ui.mjs`; each example's `playwright.config.ts` |
| **Quick run command** | `pnpm exec vitest run --maxWorkers=6 --project <p> <paths> < /dev/null` |
| **Full suite command** | `pnpm check:pr` (and `pnpm check` with mutation for a release) |
| **Estimated runtime** | ~170 s devtools + devtools-ui vitest, ~3 s the seam/route files, ~10 min `check:pr` |

## Sampling Rate

- **After every task commit:** the quick command on the touched test files
- **After every plan wave:** the touched project(s), `node scripts/check-house-style.mjs`, `pnpm test:tstyche <package>`
- **Before verify-work:** `pnpm spec:verify:strict && pnpm check:pr` green
- **Max feedback latency:** 180 s

## Per-Task Verification Map

`vt` = `pnpm vitest run --project <p> --maxWorkers=6`; `hs` = `node scripts/check-house-style.mjs`; `pw` = `pnpm exec playwright test`.
Paths under `packages/<p>/test/` are relative to it.

| Plan | Wave | Requirement | Test Type | Automated Command (from `<verify>`) | File Exists | Status |
|------|------|-------------|-----------|-------------------------------------|-------------|--------|
| 01 | 1 | all | doc | `spec-revise --check`, `verify-traceability --strict` | yes | green |
| 02 | 2 | all | doc | BEH-QD-1019..1042, INV-QD-497..504 greps; expected surface list | yes | green |
| 03 | 3 | all | unit | `vt core EvaluationEnvironment.test.ts ShippedSinkReports.test.ts`; `test:tstyche packages/core` | yes | green |
| 04 | 4 | all | unit | `vt devtools ExportTest.golden.test.ts ExportTest.test.ts exported` | yes | green |
| 05 | 5 | DVEXR-02 | integration | `vt http WhoCanRoute.test.ts DevtoolsRoutes.test.ts DevtoolsRouteAddress.test.ts`; `vt devtools server` | yes | green |
| 06 | 6 | DVEXR-02 | unit | `vt devtools model/Grants.test.ts` | yes | green |
| 07 | 7 | DVEXR-02 | unit | `vt devtools-ui Mount.test.ts` | yes | green |
| 08 | 8 | DVEXR-01, 02 | unit+property | `vt devtools Candidates.test.ts Candidates.property.test.ts MeasuredUnder.test.ts` | yes | green |
| 09 | 9 | DVEXR-01 | unit+sealed | `vt devtools Matrix.test.ts Matrix.sealed.test.ts agreement` | yes | green |
| 10 | 10 | DVEXR-01 | unit | `vt devtools MatrixText.test.ts MatrixSession.test.ts DockModel.matrix.test.ts surface.test.ts` | yes | green |
| 11 | 11 | DVEXR-02 | unit+sealed | `vt devtools WhoCan.test.ts WhoCan.sealed.test.ts WhyNot.test.ts Inspect.test.ts agreement` | yes | green |
| 12 | 12 | DVEXR-02 | unit | `vt devtools WhoCanText.test.ts WhoCanSession.test.ts DockModel.whoCan.test.ts` | yes | green |
| 13 | 13 | DVEXR-01, 02 | unit+rule | `vt devtools-ui state/Tabs… Options.test.ts Mount.test.ts`; `hs` (`dock-panel-words`, planted) | yes | green |
| 14 | 14 | DVEXR-01 | component | `vt devtools-ui dock/AccessPanel.test.ts state/AccessView.test.ts styles/AccessStyles.test.ts dock/AccessFocus.test.ts` | yes | green |
| 15 | 15 | DVEXR-01 | component+property | `vt devtools-ui state/MatrixGrid.test.ts state/MatrixGrid.property.test.ts dock/MatrixGrid.test.ts dock/Simulator.test.ts` | yes | green |
| 16 | 16 | DVEXR-02 | component | `vt devtools-ui dock/WhoCanPanel.test.ts dock/WhoCanAbsent.test.ts state/WhoCanView.test.ts` | yes | green |
| 17 | 17 | DVEXR-04 | unit+sealed | `vt devtools PortFaults.test.ts PortFaults.sealed.test.ts Simulation.test.ts agreement` | yes | green |
| 18 | 18 | DVEXR-04 | unit | `vt devtools FaultsText.test.ts FaultsSession.test.ts DockModel.faults.test.ts` | yes | green |
| 19 | 19 | DVEXR-04 | component | `vt devtools-ui dock/FaultList.test.ts state/FaultsView.test.ts styles/FaultStyles.test.ts state/StatusStrip.test.ts` | yes | green |
| 20 | 20 | DVEXR-03, 04 | unit+sealed | `vt devtools Sandbox.test.ts Sandbox.sealed.test.ts SandboxLane.test.ts SandboxText.test.ts agreement` | yes | green |
| 21 | 21 | DVEXR-03, 04 | unit+rule+bundle | `vt devtools-ui sandbox`; `hs` (`sandbox-dev-only`, planted); newsroom `test/Bundle.test.ts` + bundle sentinel | yes | green |
| 22 | 22 | DVEXR-03, 04 | component | `vt react SandboxSeam.test.tsx SandboxSeamOff.test.ts SandboxSeed.test.tsx` | yes | green |
| 23 | 23 | DVEXR-03, 04 | component | `vt effect-ui SandboxSeam.test.ts SandboxSeamOff.test.ts hydration/SandboxSeed.test.ts` | yes | green |
| 24 | 24 | DVEXR-03, 04 | component | `vt devtools-ui react/SandboxReact.test.tsx effect-ui/SandboxEffectUi.test.ts sandbox` | yes | green |
| 25 | 25 | DVEXR-03, 04 | component | `vt devtools-ui dock/SandboxPanel.test.ts state/SandboxView.test.ts dock/SandboxFocus.test.ts` | yes | green |
| 26 | 26 | DVEXR-03, 04 | component | `vt devtools-ui banner styles/BannerStyles.test.ts` | yes | green |
| 27 | 27 | DVEXR-03, 04 | component | `vt devtools-ui dock/Popover.test.ts state/LaneView.test.ts dock/LaneLog.test.ts`; `vt devtools RawRecord.test.ts` | yes | green |
| 28 | 28 | DVEXR-03 | component+integration | `vt devtools-ui react/ViewAsReact.test.tsx effect-ui/ViewAsEffectUi.test.ts`; `vt devtools server/DevtoolsRouteList.test.ts` (moved from http, deviation 1) | yes | green |
| 29 | 29 | DVEXR-03 | component | `vt devtools-ui dock/ViewAsPanel.test.ts dock/ViewAsAbsent.test.ts` | yes | green |
| 30 | 30 | all | mutation | `stryker.devtools.mjs`, `stryker.devtools-ui.mjs` + `check-mutation-files.mjs` | yes | green (recorded) |
| 31 | 31 | DVEXR-01, 02, 04 | e2e | plain page `pw e2e/access.spec.ts e2e/access-widths.spec.ts e2e/production.spec.ts` | yes | green (recorded) |
| 32 | 32 | all | e2e | newsroom `pw --project development e2e/dev/exploring.spec.ts e2e/dev/sandbox.spec.ts e2e/dev/banner.spec.ts` | yes | green (recorded) |
| 33 | 33 | DVEXR-03, 04 | e2e | Next newsroom `pw --config playwright.3299.config.ts e2e/dev/sandbox.spec.ts e2e/production.spec.ts`; `test/SandboxBundle.test.ts` | yes | green (recorded) |
| 34 | 34 | all | doc | `verify-traceability --strict`, `spec:examples`, `spec:claims`, `spec:api`, `spec:gates` | yes | green (recorded) |
| 35 | 35 | all | doc | `spec:website-examples`, changesets, whole vitest run | yes | green (recorded) |
| 36 | 36 | all | gate | surface compare; every `pnpm check` step; `pnpm mutation` | yes | green (recorded) |

## Per-Requirement Coverage

| Requirement / SC | Behaviour | Pinned by | Status |
|------------------|-----------|-----------|--------|
| DVEXR-01 / SC1 | matrix cells Allow, Deny, Allow-with-obligation in batch through `decideEach` | `Matrix.test.ts`, `Matrix.sealed.test.ts`, `DockModel.matrix.test.ts`, `MatrixText.test.ts` | COVERED |
| | a cell opens its explanation on click | `dock/MatrixGrid.test.ts`, `state/MatrixGrid.test.ts`, `dock/Simulator.test.ts`, `SimulationSession.test.ts`, e2e `access.spec.ts`, `exploring.spec.ts` | COVERED |
| | snapshot by default, live only when chosen, cost shown | `Matrix.test.ts`, `MatrixSession.test.ts`, `MatrixText.test.ts`, `dock/AccessPanel.test.ts` | COVERED |
| DVEXR-02 / SC2 | allowed with granting path, denied with closest path, through `decideSubjects` | `WhoCan.test.ts`, `WhoCan.sealed.test.ts`, `WhoCanText.test.ts`, `dock/WhoCanPanel.test.ts` | COVERED |
| | only behind the who-can permission | `WhoCanRoute.test.ts`, `Grants.test.ts`, `DockModel.whoCan.test.ts`, `WhoCanSession.test.ts` (withdrawal), `dock/WhoCanAbsent.test.ts`, `server/DevtoolsRouteList.test.ts` | COVERED |
| | live ports an explicit opt-in | `WhoCan.test.ts`, `WhoCanText.test.ts`, `state/WhoCanView.test.ts` | COVERED |
| DVEXR-03 / SC3 | re-decides guards as a chosen subject through the sealed environment | `Sandbox.viewas.test.ts`, `Sandbox.sealed.test.ts`, `react/ViewAsReact.test.tsx`, `effect-ui/ViewAsEffectUi.test.ts`, seed rule in `react/SandboxSeed.test.tsx`, `effect-ui/hydration/SandboxSeed.test.ts` | COVERED |
| | persistent banner | `banner/BannerHost.test.ts`, `banner/BannerEnds.test.ts`, `styles/BannerStyles.test.ts`, e2e `banner.spec.ts` | COVERED |
| | persists nothing | `sandbox/SandboxPersists.test.ts`, e2e `sandbox.spec.ts` | COVERED |
| | tags its records | `SandboxLane.test.ts`, `state/LaneView.test.ts`, `dock/LaneLog.test.ts`, `RawRecord.test.ts` | COVERED |
| | no server route | `server/DevtoolsRouteList.test.ts` (404 on GET and POST for any view/sandbox/impersonation path) | COVERED |
| | refused outside development | `sandbox/SandboxOff.test.ts`, `react/SandboxSeamOff.test.ts`, `effect-ui/SandboxSeamOff.test.ts`, `sandbox-dev-only` rule, newsroom `Bundle.test.ts`, Next `SandboxBundle.test.ts`, bundle sentinel, gate 14 under both conditions, e2e `production.spec.ts` | COVERED |
| DVEXR-04 / SC4 | Fail, Kill, Timeout, Slow per port through `scriptedPort`, sealed | `PortFaults.test.ts` (each fault, live double called zero times), `PortFaults.sealed.test.ts`, agreement | COVERED |
| | hold Pending or Rechecking per question | `Sandbox.test.ts`, `sandbox/SandboxController.test.ts`, `react/SandboxHold.test.tsx`, `effect-ui/SandboxEffectUi.test.ts`, `state/SandboxView.test.ts` | COVERED |
| | active faults listed with a one-click reset | `dock/FaultList.test.ts`, `state/FaultsView.test.ts`, `state/StatusStrip.test.ts`, e2e `access.spec.ts` | COVERED |
| | refused outside development | as DVEXR-03's row (holds go through the same `#sandbox` seam); fault evidence closed by type in `PortFaults.test.ts` | COVERED |

## Manual-Only Verifications

All phase behaviors have automated verification.

## Gaps

None.

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 180 s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-10

## Validation Audit 2026-12-10

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
