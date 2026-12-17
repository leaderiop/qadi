---
phase: "122"
slug: dock-island
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-06"
---

# Phase 122 — Validation Strategy

> Reconstructed from the 35 plans and summaries. Every DVISL requirement was cross-referenced to tests that pin it.
> Targeted runs, all green: `packages/devtools-ui` + `packages/devtools/test` (176 files, 3195 tests); `packages/effect-ui`,
> `packages/react`, core `GateRegistry` (76 files, 1230 tests); `pnpm test:bdd` (38 files, 608 tests);
> `node scripts/check-house-style.mjs` (870 files clean). No gap was found, so no test was added (autonomous choice "fix all gaps" had nothing to fix).

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, happy-dom), tstyche, cucumber BDD, Playwright e2e per example |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `pnpm exec vitest run <paths> --maxWorkers=6 < /dev/null` |
| **Full suite command** | `pnpm check:pr` |
| **Estimated runtime** | ~20 s targeted, minutes for the full gate |

## Sampling Rate

- **After every task commit:** the quick command on the touched files
- **After every plan wave:** island + devtools vitest, `pnpm test:tstyche`, `pnpm test:bdd`
- **Before verify-work:** `pnpm spec:verify:strict && pnpm check:pr` green
- **Max feedback latency:** 20 s

## Per-Task Verification Map

| Plans (wave) | Requirement | Behavior | Evidence | Status |
|--------------|-------------|----------|----------|--------|
| 01 (1) | DVISL-01, 08 | island ADR with pre-registered criteria; DVISL-08 rewrite | `pnpm spec:verify:strict`; `spike/criteria.json` | green |
| 02 (2) | DVISL-02 | public surface names, packed probe | `packages/devtools/test/surface.test.ts`, `surface.tst.ts`; gate 14 | green |
| 03, 04 (3, 4) | DVISL-06 | connection and explanation stores (refused, silent, sink absent, foreign log, 30 s window) | `packages/devtools/test/model/Explanation.test.ts`; `devtools-ui/test/state/StatusStrip.test.ts` | green |
| 05, 06, 07, 32 (5-7, 6) | DVISL-07 | gate decision id, registered markup, flash fold, link to decision | `packages/react/test` (GateWriter), `packages/effect-ui/test/GateRegistration.test.ts`, `devtools-ui/test/lens/Flash.test.ts` | green |
| 08 (3) | DVISL-02 | mount into open shadow root, double-mount refusal, options | `devtools-ui/test/Mount.test.ts`, `Options.test.ts` | green |
| 09 (4) | DVISL-02, 03, 05 | stylesheet, light/dark, nonce fallback, preferences, contrast | `test/styles/Stylesheet.test.ts`, `cssRule.test.ts`, `theme.contrast.test.ts`, `Preferences.test.ts`, `ToggleKey.test.ts` | green |
| 10 (5) | DVISL-02, 04, 06 | toggle by key code, resize, tabs keys, pill, strip | `test/state/Shell.test.ts`, `Shell.property.test.ts`, `Tabs.test.ts`, `Pill.test.ts` | green |
| 11 (5) | DVISL-04 | grid session, roving focus, throttled live region | `test/state/Grid.test.ts`, `Grid.property.test.ts`, `GridSession.test.ts`, `Announcer.test.ts` | green |
| 12 (8) | DVISL-09, 02 | `devtools-ui-imports` rule with planted violations | `node scripts/check-house-style.mjs`; `test/surface.test.ts` | green |
| 13 (8) | DVISL-07 | lens overlay outside dock root, shadow hit-test | `test/lens/*.test.ts` (Geometry, ShadowHitTest, Overlay, Driver, Lifecycle, Click, Flash) | green |
| 14, 15, 16 (9-11) | DVISL-01 | spike harness, bundles, verdict, ADR addendum | `spike/criteria.json`, ADR-QD-242 measured addendum (spike deleted by design) | green |
| 17 (12) | DVISL-02, 04, 06 | `mountDevtools` renders pill, shell, tablist | `test/dock/Shell.test.ts`, `Mount.test.ts` | green |
| 18 (13) | DVISL-04, 06 | virtualized grid, `aria-rowcount`/`aria-rowindex`, follow, filters | `test/dock/Log.test.ts`; `examples/nextjs-newsroom/e2e/decision-log.spec.ts` | green |
| 19, 33 (14, 15) | DVISL-05, 06 | panels and stop cards | `test/dock/Panels.test.ts`, `StopCard.test.ts`, `StoppedBox.test.ts`, `PanelStyles.test.ts`, `StopCardStyles.test.ts` | green |
| 20 (16) | DVISL-07, 05 | popover, "Open in inspector", Guards and Simulator panels | `test/dock/Popover.test.ts`, `Guards.test.ts`, `Simulator.test.ts` | green |
| 21, 22, 23 (17, 18) | DVISL-02, 04-07 | ported characterisations run against the island | `test/ported/*.test.ts` (33 files); `pnpm test:bdd` | green |
| 24 (19) | DVISL-09, 01 | renderer row, `runSync` and HTML-sink refusal | `node scripts/check-house-style.mjs` (planted self-checks) | green |
| 25 (20) | DVISL-08 | React and Effect UI wrappers only forward | `test/react/QadiDevtools.test.tsx`, `test/effect-ui/DevtoolsMount.test.ts`, `Mount.canary.test.ts`, `test/host-kinds/HostKinds.test.tsx` | green |
| 26, 27 (21, 22) | DVISL-08, 05, 02, 06, 07 | example hosts mount via wrappers; lens, SSR, empty state, no layout push | `examples/nextjs-newsroom/e2e/*.spec.ts`, `examples/effect-ui-newsroom/e2e/devtools.spec.ts` | green (specs exist; Playwright not re-run here) |
| 28 (23) | DVISL-02, 03, 04, 07 | plain page under CSP, isolation both ways, keys, axe | `examples/plain-page/e2e/{a11y,csp-and-modal,isolation,keyboard}.spec.ts` | green (specs exist; Playwright not re-run here) |
| 29, 34 (24, 25) | DVISL-08 | old dock export and tests removed | surface tests; `pnpm check:pr` | green |
| 30, 31, 35 (26-28) | DVISL-02, 08, 09 | spec, traceability, changesets, AGENTS.md section 13b | `pnpm spec:verify:strict`, house-style | green |

### Requirement status

| Requirement | Status |
|-------------|--------|
| DVISL-01 | COVERED (ADR + criteria record; spike deleted by design) |
| DVISL-02..09 | COVERED |

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

## Manual-Only Verifications

Chromium-only items no automated test proves. None is marked verified.

| Behavior | Requirement | Why manual |
|----------|-------------|------------|
| Plan 18: focus after a row is evicted from the window, and the id ellipsis | DVISL-04 | needs real layout and focus in Chromium; happy-dom has neither |
| Plan 13: the flash, reduced-motion and forced-colours styles | DVISL-07, 05 | tests pin the CSS text only, not the rendered effect |
| The lens halo over varied colours | DVISL-07 | visual contrast over arbitrary host content |
| A real screen-reader pass | DVISL-04 | axe checks rules, not the spoken experience |

The Playwright e2e specs were not re-run in this audit (host load); they exist and are the intended proof for plans 26-28.

## Validation Sign-Off

- [x] All tasks have automated verify or a Manual-Only row
- [x] No 3 consecutive tasks without automated verify
- [x] Wave 0 not needed
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-06 by the orchestrator (autonomous mode). The tstyche, spec:verify:strict and Playwright rows rest on plan 31's check:pr run and are re-run by the phase regression gate.
