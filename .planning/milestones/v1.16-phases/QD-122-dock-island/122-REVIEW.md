---
phase: QD-122-dock-island
reviewed: 2026-12-06T00:00:00Z
depth: standard
files_reviewed: 250
files_reviewed_list:
  - .changeset/config.json
  - .github/workflows/check.yml
  - apps/website/astro.config.mjs
  - examples/effect-ui-newsroom/e2e/decideQuiet.ts
  - examples/effect-ui-newsroom/e2e/devtools.spec.ts
  - examples/effect-ui-newsroom/e2e/hydration.spec.ts
  - examples/effect-ui-newsroom/e2e/layout.spec.ts
  - examples/effect-ui-newsroom/package.json
  - examples/effect-ui-newsroom/src/client/devtools.ts
  - examples/effect-ui-newsroom/src/client/main.ts
  - examples/effect-ui-newsroom/src/client/start.ts
  - examples/effect-ui-newsroom/src/domain/devtools.ts
  - examples/effect-ui-newsroom/src/domain/users.ts
  - examples/effect-ui-newsroom/src/server/app.ts
  - examples/effect-ui-newsroom/src/ui/App.ts
  - examples/effect-ui-newsroom/src/ui/Devtools.ts
  - examples/effect-ui-newsroom/test/devtools-routes.test.ts
  - examples/nextjs-newsroom/e2e/decision-log.spec.ts
  - examples/nextjs-newsroom/e2e/dock.ts
  - examples/nextjs-newsroom/e2e/island.spec.ts
  - examples/nextjs-newsroom/e2e/lens.spec.ts
  - examples/nextjs-newsroom/e2e/ssr.spec.ts
  - examples/nextjs-newsroom/package.json
  - examples/nextjs-newsroom/src/client/Dock.tsx
  - examples/nextjs-newsroom/src/client/DockMount.tsx
  - examples/nextjs-newsroom/test/dock-wiring.test.tsx
  - examples/plain-page/.gitignore
  - examples/plain-page/e2e/a11y.spec.ts
  - examples/plain-page/e2e/csp-and-modal.spec.ts
  - examples/plain-page/e2e/dock.ts
  - examples/plain-page/e2e/isolation.spec.ts
  - examples/plain-page/e2e/keyboard.spec.ts
  - examples/plain-page/index.html
  - examples/plain-page/package.json
  - examples/plain-page/playwright.config.ts
  - examples/plain-page/src/HostWidget.ts
  - examples/plain-page/src/hostile.css
  - examples/plain-page/src/main.ts
  - examples/plain-page/tsconfig.json
  - examples/plain-page/vite.config.ts
  - features/features/devtools-screens/devtools-screens.steps.test.ts
  - features/package.json
  - package.json
  - packages/core/src/DecisionOutcome.ts
  - packages/core/src/GateRegistry.ts
  - packages/core/src/index.ts
  - packages/core/test/DecisionOutcome.decisionId.test.ts
  - packages/core/test/GateRegistry.store.test.ts
  - packages/core/test/GateRegistry.test.ts
  - packages/core/test/GateRegistry.tst.ts
  - packages/core/test/surface.test.ts
  - packages/devtools-ui/package.json
  - packages/devtools-ui/src/Mount.ts
  - packages/devtools-ui/src/MountDevtools.ts
  - packages/devtools-ui/src/Options.ts
  - packages/devtools-ui/src/Preferences.ts
  - packages/devtools-ui/src/ToggleKey.ts
  - packages/devtools-ui/src/dock/Focus.ts
  - packages/devtools-ui/src/dock/Log.tsx
  - packages/devtools-ui/src/dock/Popover.tsx
  - packages/devtools-ui/src/dock/Renderer.tsx
  - packages/devtools-ui/src/dock/Shell.tsx
  - packages/devtools-ui/src/dock/Store.ts
  - packages/devtools-ui/src/dock/panels/DecisionPanels.tsx
  - packages/devtools-ui/src/dock/panels/DiagnosticsNotice.tsx
  - packages/devtools-ui/src/dock/panels/Inspector.tsx
  - packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx
  - packages/devtools-ui/src/dock/panels/PolicyTree.tsx
  - packages/devtools-ui/src/dock/panels/QuestionsPanel.tsx
  - packages/devtools-ui/src/dock/panels/RoleViewer.tsx
  - packages/devtools-ui/src/dock/panels/ServicesPanel.tsx
  - packages/devtools-ui/src/dock/panels/Simulator.tsx
  - packages/devtools-ui/src/dock/panels/StoppedBox.tsx
  - packages/devtools-ui/src/dock/panels/VerdictTag.tsx
  - packages/devtools-ui/src/dock/panels/WhatIfTable.tsx
  - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
  - packages/devtools-ui/src/effect-ui/index.ts
  - packages/devtools-ui/src/index.ts
  - packages/devtools-ui/src/lens/Driver.ts
  - packages/devtools-ui/src/lens/Flash.ts
  - packages/devtools-ui/src/lens/Geometry.ts
  - packages/devtools-ui/src/lens/Overlay.ts
  - packages/devtools-ui/src/react/QadiDevtools.tsx
  - packages/devtools-ui/src/react/index.ts
  - packages/devtools-ui/src/state/Announcer.ts
  - packages/devtools-ui/src/state/Grid.ts
  - packages/devtools-ui/src/state/GridSession.ts
  - packages/devtools-ui/src/state/GuardsView.ts
  - packages/devtools-ui/src/state/LogRow.ts
  - packages/devtools-ui/src/state/Pill.ts
  - packages/devtools-ui/src/state/Shell.ts
  - packages/devtools-ui/src/state/StatusStrip.ts
  - packages/devtools-ui/src/state/StopCard.ts
  - packages/devtools-ui/src/state/Tabs.ts
  - packages/devtools-ui/src/state/VerdictTreatment.ts
  - packages/devtools-ui/src/styles/Stylesheet.ts
  - packages/devtools-ui/src/styles/Theme.ts
  - packages/devtools-ui/src/styles/Tokens.ts
  - packages/devtools-ui/test/Mount.test.ts
  - packages/devtools-ui/test/Options.test.ts
  - packages/devtools-ui/test/Preferences.test.ts
  - packages/devtools-ui/test/ToggleKey.test.ts
  - packages/devtools-ui/test/dock/Guards.test.ts
  - packages/devtools-ui/test/dock/Log.test.ts
  - packages/devtools-ui/test/dock/PanelStyles.test.ts
  - packages/devtools-ui/test/dock/Panels.test.ts
  - packages/devtools-ui/test/dock/Popover.test.ts
  - packages/devtools-ui/test/dock/Shell.test.ts
  - packages/devtools-ui/test/dock/ShellStyles.test.ts
  - packages/devtools-ui/test/dock/Simulator.test.ts
  - packages/devtools-ui/test/dock/StopCard.test.ts
  - packages/devtools-ui/test/dock/StopCardStyles.test.ts
  - packages/devtools-ui/test/dock/StoppedBox.test.ts
  - packages/devtools-ui/test/dock/act.ts
  - packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts
  - packages/devtools-ui/test/effect-ui/Mount.canary.test.ts
  - packages/devtools-ui/test/effect-ui/support.ts
  - packages/devtools-ui/test/host-kinds/HostKinds.test.tsx
  - packages/devtools-ui/test/lens/Click.test.ts
  - packages/devtools-ui/test/lens/Driver.test.ts
  - packages/devtools-ui/test/lens/Flash.test.ts
  - packages/devtools-ui/test/lens/Geometry.test.ts
  - packages/devtools-ui/test/lens/Lifecycle.test.ts
  - packages/devtools-ui/test/lens/Overlay.test.ts
  - packages/devtools-ui/test/lens/ShadowHitTest.test.ts
  - packages/devtools-ui/test/ported/ConfigureFirstRender.characterisation.test.ts
  - packages/devtools-ui/test/ported/DecisionLog.test.ts
  - packages/devtools-ui/test/ported/DiagnosticsNotice.test.ts
  - packages/devtools-ui/test/ported/DiagnosticsScreens.test.ts
  - packages/devtools-ui/test/ported/Dock.test.ts
  - packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts
  - packages/devtools-ui/test/ported/DockFrame.renders.test.ts
  - packages/devtools-ui/test/ported/DockFrame.stops.characterisation.test.ts
  - packages/devtools-ui/test/ported/DockRegistryReads.test.ts
  - packages/devtools-ui/test/ported/DockScreens.test.ts
  - packages/devtools-ui/test/ported/Inspector.test.ts
  - packages/devtools-ui/test/ported/Lens.dock.characterisation.test.ts
  - packages/devtools-ui/test/ported/Lens.dock.test.ts
  - packages/devtools-ui/test/ported/Lens.questions.characterisation.test.ts
  - packages/devtools-ui/test/ported/Lifetimes.test.ts
  - packages/devtools-ui/test/ported/PolicyExplorer.test.ts
  - packages/devtools-ui/test/ported/QuestionsPanel.characterisation.test.ts
  - packages/devtools-ui/test/ported/QuestionsPanel.feed.characterisation.test.ts
  - packages/devtools-ui/test/ported/QuestionsPanel.gates.test.ts
  - packages/devtools-ui/test/ported/QuestionsPanel.hydration.characterisation.test.ts
  - packages/devtools-ui/test/ported/QuestionsPanel.key.test.ts
  - packages/devtools-ui/test/ported/QuestionsPanel.test.ts
  - packages/devtools-ui/test/ported/QuestionsPanel.thunk.test.ts
  - packages/devtools-ui/test/ported/RoleViewer.test.ts
  - packages/devtools-ui/test/ported/ServicesPanel.characterisation.test.ts
  - packages/devtools-ui/test/ported/ServicesPanel.reading.test.ts
  - packages/devtools-ui/test/ported/ServicesPanel.test.ts
  - packages/devtools-ui/test/ported/Simulator.test.ts
  - packages/devtools-ui/test/ported/StopNotice.test.ts
  - packages/devtools-ui/test/ported/StopNotices.characterisation.test.ts
  - packages/devtools-ui/test/ported/TimelineNotice.drops.test.ts
  - packages/devtools-ui/test/ported/TimelineNotice.test.ts
  - packages/devtools-ui/test/ported/WhatIfTable.test.ts
  - packages/devtools-ui/test/react/QadiDevtools.test.tsx
  - packages/devtools-ui/test/state/Announcer.test.ts
  - packages/devtools-ui/test/state/Grid.property.test.ts
  - packages/devtools-ui/test/state/Grid.test.ts
  - packages/devtools-ui/test/state/GridSession.test.ts
  - packages/devtools-ui/test/state/GuardsView.test.ts
  - packages/devtools-ui/test/state/LogRow.test.ts
  - packages/devtools-ui/test/state/Pill.test.ts
  - packages/devtools-ui/test/state/Shell.property.test.ts
  - packages/devtools-ui/test/state/Shell.test.ts
  - packages/devtools-ui/test/state/StatusStrip.test.ts
  - packages/devtools-ui/test/state/StopCard.test.ts
  - packages/devtools-ui/test/state/Tabs.test.ts
  - packages/devtools-ui/test/state/VerdictTreatment.test.ts
  - packages/devtools-ui/test/styles/Stylesheet.test.ts
  - packages/devtools-ui/test/styles/contrast.ts
  - packages/devtools-ui/test/styles/cssRule.test.ts
  - packages/devtools-ui/test/styles/cssRule.ts
  - packages/devtools-ui/test/styles/theme.contrast.test.ts
  - packages/devtools-ui/test/support/fixtures.ts
  - packages/devtools-ui/test/support/gatesInput.ts
  - packages/devtools-ui/test/support/lensDock.ts
  - packages/devtools-ui/test/support/lensPage.ts
  - packages/devtools-ui/test/support/mountDock.ts
  - packages/devtools-ui/test/support/questionsInput.ts
  - packages/devtools-ui/test/support/recordingRenderer.ts
  - packages/devtools-ui/test/support/servicesInput.ts
  - packages/devtools-ui/test/support/simulation.ts
  - packages/devtools-ui/test/support/timelines.ts
  - packages/devtools-ui/test/surface.test.ts
  - packages/devtools-ui/test/surface.tst.ts
  - packages/devtools-ui/tsconfig.json
  - packages/devtools-ui/tsconfig.src.json
  - packages/devtools-ui/vitest.config.ts
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/Connection.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/Explanation.ts
  - packages/devtools/src/model/GateLink.ts
  - packages/devtools/src/model/HydrationView.ts
  - packages/devtools/src/model/ModelBounds.ts
  - packages/devtools/src/model/PortCards.ts
  - packages/devtools/src/model/StopLedger.ts
  - packages/devtools/src/model/TimelineFeed.ts
  - packages/devtools/src/model/TimelineStore.ts
  - packages/devtools/src/react/index.ts
  - packages/devtools/test/helpers.ts
  - packages/devtools/test/manifest.test.ts
  - packages/devtools/test/model/Connection.test.ts
  - packages/devtools/test/model/DockModel.listeners.test.ts
  - packages/devtools/test/model/DockModel.test.ts
  - packages/devtools/test/model/Explanation.test.ts
  - packages/devtools/test/model/Explanation.words.test.ts
  - packages/devtools/test/model/GateLink.test.ts
  - packages/devtools/test/model/Gates.join.characterisation.test.ts
  - packages/devtools/test/model/Gates.test.ts
  - packages/devtools/test/model/ModelBounds.test.ts
  - packages/devtools/test/model/PairingOracle.property.test.ts
  - packages/devtools/test/model/PortCards.test.ts
  - packages/devtools/test/model/PublicModel.test.ts
  - packages/devtools/test/model/Redecided.property.test.ts
  - packages/devtools/test/react/useSimulationSession.test.tsx
  - packages/devtools/test/react/useStoreSnapshot.test.tsx
  - packages/devtools/test/surface.test.ts
  - packages/devtools/test/surface.tst.ts
  - packages/effect-ui/src/GateRegistration.ts
  - packages/effect-ui/src/Gates.ts
  - packages/effect-ui/test/GateRegistration.test.ts
  - packages/react/src/DevtoolsFeed.ts
  - packages/react/src/GateWriter.ts
  - packages/react/src/useGate.ts
  - packages/react/test/DeveloperSignalReporters.test.tsx
  - packages/react/test/GateRegistry.store.test.ts
  - packages/react/test/GateWriter.decisionId.test.tsx
  - packages/react/test/GateWriter.reconcile.test.ts
  - packages/react/test/GateWriter.reconcile.tst.ts
  - packages/react/test/GateWriter.test.tsx
  - pnpm-workspace.yaml
  - scripts/check-dod-table.mjs
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - scripts/lib/declaration-escape.mjs
  - scripts/lib/extract-code-fences.mjs
  - scripts/lib/renderer-sink-scan.mjs
  - spec/behaviors/index.yaml
  - spec/decisions/index.yaml
  - stryker.devtools-ui.mjs
  - tsconfig.build.json
  - tsconfig.json
  - vitest.config.ts
  - spec/traceability.md
  - spec/process/definitions-of-done.md
findings:
  critical: 0
  warning: 37
  info: 22
  total: 59
  necessity: 2
status: issues_found
---

# Phase QD-122: Code Review Report

**Reviewed:** 2026-12-06
**Depth:** standard
**Files Reviewed:** 250 (every file the phase added or changed outside `.planning`, `*.md`, `pnpm-lock.yaml` and snapshots, diffed from 122-01's base `1c7f04d1e`; plus `spec/traceability.md` and `spec/process/definitions-of-done.md`, read by group C)
**Status:** issues_found

Four parallel `gsd-code-reviewer` runs split the scope by area. Their finding ids use disjoint ranges: A 01–29, B1 30–59, B2 60–89, C 90–119.

## Summary

**Group A (packages/devtools-ui/src).**

Group A is the island's whole `src`. No security defect was found: no HTML sink, no `style=`/`cssText` write, no `setAttribute("style")`, open roots everywhere, no `switch`, no `async`, no `any`/`as`, no Node built-in, and the dock-side `<style>` text holds no host string. Resource safety is sound in the lens driver (every document/window listener is an `acquireRelease`, the overlay scope is closed in `close()` and by the finalizer, the flash fiber is `forkScoped`), the toggle listener, the announcer and the React renderer (reverse release order: React root, popover, container, grid, filters, announcer). The defects are in the stylesheet, one mount-record bug, a spec-vs-code gap in `configure`, and a body of renderer code that breaks the "renderer decides nothing" rule (AGENTS.md §13b, INV-QD-478) while its file headers claim it does not.

Each UI-audit Stylesheet claim was checked against the code; the audit's line numbers are stale (tablist is line 120 not 100, `.qd-ink--deny` is 212 not 207, the transition rule is 275 not 274), but every claim holds. Results are WR-01, WR-03 to WR-07 and IN-09.

**Group B2 (devtools model, core, react, effect-ui).**

Scope was the dock model and gate-registry contract: core's `GateRegistry`/`DecisionOutcome`, the devtools model names made public (connection, explanation, `makeExternalStore`/`ExternalStore`, gate link), and the three gate writers (react, effect-ui). I read all non-test source files in full, skimmed the new tests, and ran `check-house-style.mjs` (clean, so named-barrel order, `switch`, `as`, `node:*` rules all hold), `check-api-surface.mjs` (clean) and the eight new devtools model/surface test files (144 pass).

Checked as asked:

- **`decisionId` is a link, never a verdict.** Confirmed. It is produced by one function (`decisionIdOf`), carried through both writers, and consumed only for equality dedupe in `GateHandle.update`, `gateDecisionLink`'s `find`, and `redecidedGates`'s flash comparison. No path decides, reuses or caches a decision from it. No finding.
- **New public model names.** `ConnectionView`, `StoppedFeed`, `DockExplanation`, `GateDecisionLink`, `StoreBound` are closed `Data.TaggedEnum`s with `Match.tagsExhaustive`; there is no `Record<string, unknown>`, no `switch`, no `node:*`, and every effectful constructor is `Effect.fn` or a plain function returning an Effect. Findings WR-61, WR-64 and IN-61 are the exceptions.
- **Barrel ordering.** Hand-checked `packages/devtools/src/index.ts` against the module-path and name order rules; the house-style gate agrees. No finding.
- **Stale doc comments.** See WR-62 and WR-63.

**Group C (examples, scripts, root config, spec indexes).**

Read every file in scope. Ran `node scripts/check-house-style.mjs` (clean, 870 files) and `node scripts/check-dod-table.mjs` (passes, 236 references). Both pass while the problems below stand. That is the finding. Both gates are weaker than their descriptions. No server was started and no Playwright run was made, so e2e findings are from reading.

Checked and found sound:
- **ADR-QD-243 traceability row.** It matches the ADR at Rev 1.2. The seed's own `evaluationId`, `element: undefined`, "not locatable", BEH-QD-952 to 954, INV-QD-480 and CCR-QD-547 are all in the ADR and `spec/behaviors/36-devtools-island.md`. Every `packages/...` path it cites exists. Nothing is invented. The defect is next door (WR-96).
- **`decideQuiet`.** It cannot hang on a page that never calls `/__decide`. `settle()` runs right after the in-flight scan with an empty set and resolves 500 ms later. The callers also wait for `decisionFetches().length > 0` first. The 500 ms window equals what `networkidle` used. A request stuck in flight would wait out the test timeout, which is the intended failure.
- **Plain-page CSP.** The header is `style-src 'self'; script-src 'self'` on `vite preview`. `csp-and-modal.spec.ts` asserts the exact header value. It also proves the policy bites by injecting a `<style>` and expecting one `securitypolicyviolation`, so the clean runs are not vacuous.
- **Preview port.** 3231 is distinct from 3211 and 3221. `strictPort` is on and `reuseExistingServer` is false.
- **axe scope.** There is no `exclude` and no `disableRules`. Scope is `include({ fromShadowDom })` on the dock and overlay roots, and it asserts `passes > 0`. The gaps are in WR-95.
- **Release surface.** `.changeset/config.json` adds `@qadi/devtools-ui` to the `fixed` group. Every package is at 0.12.0 and the examples are private and not listed. `check.yml` gains only a comment edit and one `upload-artifact` path that matches the Stryker `htmlReporter` path. Neither releases anything.
- **`devtools-ui-imports` source rows.** The `src/` rows match AGENTS.md section 13b exactly: `state/` and `lens/` have neither `react*` nor `effect/ui*`, `react/` has `react` only, `effect-ui/` has `effect/ui` only, and `dock/` has `react` and `react-dom/client` only. A non-literal specifier is refused in every row before any extras apply. The test-side rows diverge (WR-93).

## Critical Issues

None.

## Warnings

### WR-01: Focus ring is clipped on every tab and rail item (audit claim confirmed)

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:120,226,227` (global ring at 272, only `[role="row"]` inset at 273)
**Issue:** `.qd-tablist` is `overflow-x: auto` (the other axis computes to `auto`), `.qd-rail` is `overflow: auto`, and the ring is `outline: 2px` plus `outline-offset: 2px`, so it sits 4px outside the border box. A `.qd-tab` is the same height as its scroller, and a `.qd-rail-item` is `width: 100%` of its scroller, so the ring is clipped at the scrollport edge: top and bottom of every tab, the left of the first, and the top, left and right of every rail item. Only the 4px slivers over adjacent tabs survive. `[role="row"]:focus-visible` is the only inset rule (273), and `Stylesheet.test.ts:160` pins only that.
**Scenario:** A keyboard user arrows along the tablist. The focus indicator is a pair of 4px vertical slivers over the neighbouring tabs, or nothing at the ends (WCAG 2.4.7 and 2.4.11 at risk).
**Fix:**
```ts
`.qd-tab:focus-visible, .qd-rail-item:focus-visible { outline-offset: -2px; }`,
```
Add a pin beside the `[role="row"]` one. Needs a Chromium pass; the clipping rule is deterministic CSS.

### WR-02: The tabpanel's focus ring is clipped on three sides by `.qd-dock-body`

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:108,131`; focus callers `dock/Shell.tsx:386`, `dock/panels/StoppedBox.tsx:39`, `dock/Popover.tsx`/`QuestionsPanel` via `panelFocus`
**Issue:** Not in the audit. `.qd-dock-body` has `overflow-x: hidden`, which makes its `overflow-y` compute to `auto`, so it clips painting at its padding box. `.qd-panel` (`tabindex="0"`, `data-focus="panel"`) is its flex child, full width, with `flex: 1` to the bottom edge. Its 4px outside ring is therefore cut on the left, right and bottom. This element is the one the island focuses programmatically with `focusWithRing` after a popover action, `Show decision`, a restart and a grid Enter.
**Scenario:** The user presses Enter on a grid row. Focus moves to the tabpanel and the "ring shows" fallback (`data-programmatic-focus`) draws a ring that is visible only along the top edge.
**Fix:** `.qd-panel:focus-visible, .qd-panel[data-programmatic-focus] { outline-offset: -2px; }`, or give `.qd-panel` 4px of margin inside the body. Same family as WR-01; fix both together.

### WR-03: `.qd-ink--deny` uses weight 700, which the contract forbids (audit claim confirmed)

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:212`
**Issue:** UI-SPEC "Typography": "Weights are exactly 400 and 600. No 500, no 700." The only 700 in the sheet is `.qd-ink--deny { font-weight: 700 }`. It is the one place the three-weight scale is breached, and it is on the deny colour, so it reads as a second emphasis channel the contract did not define. No test pins it.
**Scenario:** A denied policy node renders heavier than ALLOW and ERROR marks and than every other 600 emphasis; the UI-SPEC check fails.
**Fix:** `font-weight: 600`. Add `expect(ISLAND_CSS).not.toMatch(/font-weight: (500|700)/)` to the style test.

### WR-04: Heading line height, label weight and header tracking depart from the UI-SPEC (audit claim confirmed)

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:75,181,218,242` (headings), `123,154,173,237,243,252` (labels), `162,204` (tracking)
**Issue:** The spec rows: Heading 14px/600/line-height 1.2; Label 11px/600; headers upper-case with 0.05em tracking. In the code no rule sets any `line-height` except `:host` and `RESTATED` (1.5), so `.qd-popover-title`, `.qd-card-title`, `.qd-heading` and `.qd-count` take 1.5, not 1.2. `.qd-label`, `.qd-tab-count`, `.qd-tag`, `.qd-small`, `.qd-count-label` and `.qd-table th` (explicitly `font-weight: 400`) are 11px at 400, so Label differs from Body only by 1px; only `.qd-row--header` and `.qd-lens-chip` carry 600. `.qd-row--header` is upper-case with no `letter-spacing`; `.qd-insp-heading` writes `0.6px` where the spec says `0.05em` (0.55px at 11px, so only the unit is wrong).
**Scenario:** The "step from Body is carried by weight, case and tracking" never happens: a tag or a count label is indistinguishable from body text, and headings are 16% taller than designed.
**Fix:** Add `line-height: 1.2` to the four heading rules; a shared `.qd-label`-role rule with `font-weight: 600` for the label classes; `letter-spacing: 0.05em` on `.qd-row--header` and `.qd-insp-heading`. Pin each in `Stylesheet.test.ts`.

### WR-05: The spacing scale is declared and read twice; `.qd-guard-line` is off-scale (audit claim confirmed)

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:22-24` (declared), `207,239` (the only two `var(--qd-space-*)` reads), `238`, `131`
**Issue:** `:host` emits `--qd-space-xs` to `--qd-space-3xl`, but a count of `var(--qd-space-` in the sheet is 2, against about 88 hard-coded `padding`, `margin` and `gap` declarations. `.qd-guard-line { padding: 2px 0 }` (238) is not a multiple of 4 and is on no scale step. `.qd-panel { padding: 8px }` (131) where the contract's "default panel padding" is `lg` (16px); `.qd-inspector`, `.qd-services`, `.qd-roles`, `.qd-guards` and `.qd-sim` use 4px and `.qd-explorer-main` 12px, so five different panel paddings exist.
**Scenario:** A scale change (the reason the tokens exist) edits `SPACING` and moves two rules; the rest silently keep the old numbers, and nothing fails because the test pins only the declarations (`Stylesheet.test.ts:137`).
**Fix:** Replace the repeated literals with `var(--qd-space-*)` (or generate them from `SPACING` in the template strings), set `.qd-guard-line` to `var(--qd-space-xs) 0`, and either set `.qd-panel` to `lg` or record the 8px choice in the spec's exceptions table.

### WR-06: `.qd-flash`, `@keyframes qd-flash` and `--qd-flash-color` are dead CSS (audit claim confirmed)

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:276-278`; pinned by `packages/devtools-ui/test/styles/Stylesheet.test.ts:172-180`
**Issue:** Repo-wide grep (src, other packages, examples, excluding `.planning`/`lib`) finds `qd-flash` and `--qd-flash-color` only in these three lines and in the test that pins them. Nothing sets the custom property and no element carries the class: the lens flash is `.qd-lens-box--flash` with `qd-lens-pulse` and `--qd-verdict` (69, 78, 79, `Overlay.ts:103`), and `Driver.ts` and `Flash.ts` never name `.qd-flash`. With the property unset, `var(--qd-flash-color)` is invalid at computed time, so the animation would paint nothing anyway. The `600ms` is also a second literal of `FLASH_MS`, which the live rule (79) imports. The UI-SPEC motion budget names the dock fade and the lens flash "and nothing else".
**Scenario:** A reader tuning the flash edits `.qd-flash` and sees no change; the test passes against a rule that can never match.
**Fix:** Delete lines 276 and 277, the `.qd-flash {...}` clause inside the reduced-motion block (278) and the three `.qd-flash` assertions (test lines 172-173, 179-180, and the "pulses the flash for 600 ms" half of the title).

### WR-07: Redundant `transition: opacity` rule and its reduced-motion pins (owner-approved 2026-12-06)

**File:** `packages/devtools-ui/src/styles/Stylesheet.ts:275` and the `.qd-pill, .qd-dock { transition: none; }` clause in line 278; pins at `test/styles/Stylesheet.test.ts:171,177`
**Issue:** Nothing ever changes the opacity of `.qd-pill` or `.qd-dock` (the pill and the dock are swapped by React, not faded in place), so `transition: opacity 120ms linear` never runs. The real 120 ms fade is the `@keyframes qd-dock-fade` with its `no-preference` media query (132-133), which already makes reduced motion instant "by never being declared". Owner-approved 2026-12-06: delete the `transition` rule and the `transition: none` override and their two test assertions; the keyframe fade stays.
**Scenario:** None harmful; two rules and two pins describe a fade that does not exist and invite a future change to the wrong one.
**Fix:** Remove both rules and update the test title to "fades the dock in 120 ms, and reduced motion makes the lens flash static".

### WR-08: `unmount` is not idempotent; a stale handle deletes a newer mount's record

**File:** `packages/devtools-ui/src/Mount.ts:203-207`
**Issue:** `unmount` does `MOUNTED.delete(element)` unconditionally. BEH-QD-933 says "`unmount` twice, and a `configure` after `unmount`, MUST do nothing." The second call of an old handle, made after the same element was mounted again, removes the second mount's record while it is live. `configure` after `unmount` also does not do nothing: it still runs `validateMountOptions` (which can throw) and writes `unknownParents`/`onInvalidate`.
**Scenario:** The React wrapper or a host unmounts handle 1, remounts the element (handle 2), and a late duplicate `handle1.unmount()` runs (a double cleanup, `Activity` toggling). `MOUNTED` no longer holds handle 2, so a third `mountDevtools(element)` succeeds and two docks live on one element; the guard that throws "already holds a mounted dock" is bypassed.
**Fix:**
```ts
unmount: () => {
  if (MOUNTED.get(element) !== handle) return; // already unmounted, or replaced
  model = undefined;
  MOUNTED.delete(element);
  Effect.runFork(Fiber.interrupt(fiber));
},
configure: (next) => {
  if (MOUNTED.get(element) !== handle) return;
  ...
}
```
(`handle` is the `const` declared just above, so the closures can read it.)

### WR-09: `DevtoolsHandle.configure` accepts `shell` and silently ignores it

**File:** `packages/devtools-ui/src/Mount.ts:114-115,197-202`; `Options.ts:36-43`; spec `spec/behaviors/36-devtools-island.md:93-96`
**Issue:** `modelInputsOf` strips `shell`, and `makeShellSessions` reads `options.shell` once at mount. `configure({ shell: { theme: "dark" } })` is validated and then does nothing. The spec's own example calls exactly that and says "A later change of inputs is one call". `Mount.test.ts:84` passes `shell` to `configure` and asserts nothing about it, so the gap is unpinned. The React wrapper and the Effect UI mount forward every option change to `configure`, so a host that drives `theme` or `placement` from state sees no effect.
**Scenario:** `<QadiDevtools shell={{ theme: dark ? "dark" : "light" }} />`: toggling `dark` changes nothing, and no error is raised.
**Fix:** Either apply `shell.theme` and `shell.placement` through `ShellSessions` (a `configureShell` that treats a host change as a host default, below the user's stored choice), or narrow `configure`'s parameter type to omit `shell`, throw on an untyped `shell` change, and fix the spec example.

### WR-10: Renderer words and composes sentences in `dock/`, against §13b and the files' own headers

**File:** `packages/devtools-ui/src/dock/panels/WhatIfTable.tsx:27-48,62,106,118,154`; `dock/panels/Simulator.tsx:66-76,134-138`; `dock/Popover.tsx:73,123,143,148,156,160,165,214`; `dock/panels/PolicyExplorer.tsx:132`; `dock/panels/RoleViewer.tsx:89`
**Issue:** AGENTS.md §13b: "a component in `src/dock/` paints what a function of `src/state/` or a public name of `@qadi/devtools` answered and forwards commands: no counting, ranking, wording, key mapping or bound of its own (INV-QD-478)." `WhatIfTable.tsx` declares its own `plural`, a `WORDING` table of difference phrases, a `DIRECTIONS` tooltip table, builds the "allowed -> denied" sentence, the "N further pair(s) was/were not tried" sentence and the "N variation(s) of M evaluation(s)" count line, and dedups kinds with `new Set`, while its header says "The components decide nothing". `Simulator.tsx`'s `Duration` branches on the clock and composes two sentences, though its header says the run's reading is the model's. `Popover.tsx`'s header says "Every word and every choice is `src/state/GuardsView.ts`'s", but `Why:`, `Decision `, `No decision to link: `, `Open in inspector`, `Open in Guards`, `Guard: ${kind}` and the ` · ` join are written in the component. `PolicyExplorer` and `RoleViewer` pluralize inline.
**Scenario:** The mutation run that holds `state/` and `lens/` (`stryker.devtools-ui.mjs`) never sees these branches, so a wrong plural or a swapped allowed/denied label ships with no test failing; and a second renderer must re-implement them.
**Fix:** Move each sentence builder into `state/` (`WhatIfView.ts`, a `popoverViewOf` field per sentence, a `simulationDuration` view) as pure functions the mutation run covers; leave the components painting strings. Correct the three headers either way.

### WR-11: Counting and bounds decided in the renderer

**File:** `packages/devtools-ui/src/dock/Popover.tsx:143`; `dock/Shell.tsx:193,246-253,290`; `dock/panels/QuestionsPanel.tsx:156,181`; `dock/Log.tsx:289`
**Issue:** `evaluationId.slice(0, 8)` is a bound of the renderer's own (Popover 143). The strip's `guards` count and its "registry readable" rule (`gates._tag === "Listed" || "Empty" ? instances.length : undefined`, Shell 290), the lens button's `handed` rule, its `aria-pressed = picking || popover !== undefined` and its toggle-or-close branch (Shell 193, 246-253), the `highlight N` count from filtering `asking` by `Locatable` (QuestionsPanel 156, 181) and the row stripe `index % 2 === 1` (Log 289) are each a decision, a count or a ranking made in `dock/`, which §13b forbids. Shell.tsx:249 also hard-codes the disabled-lens sentence.
**Scenario:** The abbreviation length or the "registry readable" rule changes in one renderer and not the other; none of it is under the mutation gate.
**Fix:** Add `decisionIdShort`, `stripGuardsCount`, `lensToggleView` (`pressed`, `disabledReason`, `action`), `highlightableCount` and a `rowParity` to `state/` and have the components read them.

### WR-12: Three status-strip items are permanent placeholders, and "no redaction stated" can be false

**File:** `packages/devtools-ui/src/dock/Shell.tsx:284-293`; `state/StatusStrip.ts:97-102`
**Issue:** The shell hard-codes `wiring: undefined, portCallsCollected: undefined, erased: undefined`. The comment says each "reads as unknown", but `erasesItem(undefined)` returns `no redaction stated` with the `Muted` tone, and `StripInput.erased` is documented as "`undefined` when there is no record or it states none". The log rows do carry `erased` (`LogRow.erasedInputOf`), so records that state erased classes exist while the strip keeps saying none are stated. The `sink unknown` and `port calls unknown` items are honest, but they can never leave `NotHanded`, so those two strip items are dead UI.
**Scenario:** A deployment redacts resource ids in its sink; the Log shows `(erased)` marks on rows while the strip reads "no redaction stated", telling the reviewer the opposite of what the rows say, in a tool whose job is to say what a decision log holds.
**Fix:** Feed `erased` from the newest decision record's `erased` (the model already exposes the entries), or have `erasesItem` answer "redaction unknown" for `undefined`. Remove or wire `wiring` and `portCallsCollected`.

### WR-13: A second `scrollIntoView` call in `dock/`, against AGENTS.md §13

**File:** `packages/devtools-ui/src/dock/Shell.tsx:218`
**Issue:** §13 (`@qadi/react calls no DOM API`) states `dock/panels/QuestionsPanel.tsx` "makes one `scrollIntoView` call, from a ref". `Shell.tsx:218` adds `onFocus={(event) => event.currentTarget.scrollIntoView(...)}` on every tab. No gate reads this, so the house rule and the code disagree silently. `scrollIntoView` also scrolls every scrollable ancestor, including the host page if any ancestor of the fixed dock scrolls.
**Scenario:** A reader trusting §13 audits one call site and misses the one that runs on every tab focus.
**Fix:** Either drop it (the tablist already scrolls a focused child into view natively on focus) or add `dock/Shell.tsx` to §13's sentence; prefer a scoped `tablist.scrollLeft` adjustment through the ref over a whole-ancestor scroll.

### WR-14: `invalidate` and the explorer commands are passed straight to `onClick`

**File:** `packages/devtools-ui/src/dock/panels/QuestionsPanel.tsx:345`; `dock/panels/PolicyExplorer.tsx:49,93`
**Issue:** `onClick={invalidate}` calls the host's `onInvalidate` with a React `MouseEvent` as its first argument. The type is `() => void`, but TypeScript accepts any `(opts?: X) => void` there, and hosts typically hand a function such as an atom registry or query client `invalidate(options?)`. The same pattern passes the event to `session.apply` and `session.load` (typed `() => void` today, so harmless until one gains a parameter).
**Scenario:** The host passes `invalidate: (filters?: Filters) => void`; clicking `invalidate all` calls it with a `MouseEvent` as `filters`, narrowing or breaking the invalidation.
**Fix:** `onClick={() => invalidate()}`, `onClick={() => session.apply()}`, `onClick={() => session.load()}`.

### WR-15: The polite live region stays silent for a repeated identical summary

**File:** `packages/devtools-ui/src/state/Announcer.ts:154-161`
**Issue:** `tick` uses `polite.set(text)`; `makeExternalStore.set` returns without notifying when the value is `===`. For the alert the authors correctly use `publish` and empty the region on a restart so the same sentence re-announces; the polite side has no equivalent. A region whose text node is unchanged is not announced again by assistive technology regardless.
**Scenario:** A steady trickle of one allowed record per interval yields `1 new: 1 allowed` every 3 s. The first is announced and every later one is silent, so a screen-reader user concludes traffic stopped.
**Fix:** In `tick`, when nothing arrived (`text === undefined`) and the region is non-empty, `polite.set("")`, so the next identical sentence is a change. Pin with a `TestClock` test: two ticks separated by a quiet tick announce twice.

### WR-16: A defect after the model accepts its inputs is swallowed; `mountDevtools` returns a live-looking handle with no dock

**File:** `packages/devtools-ui/src/Mount.ts:145-194`
**Issue:** Only `ModelRefusedInputs` is turned into a throw. Any other synchronous defect in the forked program (`createRoot` on a detached container, `showPopover`-style DOM errors, a throwing store subscriber in `makeLensDriver`, `adoptIslandStyles` on a hostile realm) kills the fiber, the scope closes and removes the host, `refusals` is empty, and `mountIsland` records and returns a normal handle. The caller sees success; the runtime logs the defect.
**Scenario:** A page whose `element` is in a document with no `defaultView` mounts "successfully" and shows nothing; `unmount()` later works on a dead fiber.
**Fix:** After `runFork`, check `fiber.pollUnsafe()` (or `Exit` via `Effect.exit` on the program) for a failed exit and rethrow its squashed cause the same way the refusal is, leaving no record of the element.

### WR-30: `mountDock`'s `afterEach` unmounts outside `act`, which causes about 600 of the act warnings (the known Panels item)

**File:** `packages/devtools-ui/test/support/mountDock.ts:99-104` (also `test/dock/Panels.test.ts:402-408`, `test/dock/StoppedBox.test.ts:11-16`)

**Cause.** `test/dock/act.ts` sets `IS_REACT_ACT_ENVIRONMENT = true` at import. The cleanup then calls
`handle.unmount()` (and `root.unmount()` in the draw-alone helpers) synchronously, outside `act`. React 19.3's
`root.unmount()` goes through `scheduleUpdateOnFiber`, which calls `warnIfUpdatesNotWrappedWithActDEV`. So every test
that mounts a dock logs "An update to Root inside a test was not wrapped in act(...)".

**Evidence.**
- With `--reporter=default`, 602 of the 684 notices name `Root`.
- Every one of Panels.test.ts's 23 tests logs exactly one, as the afterEach reaches it.
- Tests that unmount inside `inAct` themselves (the first three in Shell.test.ts) log none.
- I reproduced it in a scratch probe: an unmount in `afterEach` outside `act` prints the notice, and wrapping it in `act` prints nothing.
- Run from `packages/devtools-ui`, that probe printed nothing without `--reporter=default`, which is why the warnings go unseen.

**Impact.** The noise buries any real "update after test ended" warning. A new genuine act problem cannot be told apart from the existing 600.

**Fix.** Make the cleanup async and unmount inside `act`. `support/` may import `../dock/act.ts`, as `fixtures.ts` already does.

```ts
// test/support/mountDock.ts
import { inAct } from "../dock/act.ts";
afterEach(async () => {
  for (const { container, handle } of mounted.splice(0)) {
    await inAct(() => handle.unmount());
    container.remove();
  }
});
```

Apply the same change to the `hosts` cleanup in Panels.test.ts and StoppedBox.test.ts. Better, extract the three
copies of "draw a component alone" (see IN-37) into one helper that does it.

### WR-31: Gate-registry writes made outside `inAct` re-render the Strip, Toolbar, QuestionsPanel, Log and DecisionGrid out of act

**File:** `packages/devtools-ui/test/dock/Popover.test.ts` (15 `page.register(...)` calls, for example 65, 120, 140), `test/dock/Guards.test.ts` (11 calls, for example 84, 85, 112), `test/support/lensPage.ts:33-50`

**Issue.** After the dock is mounted and open, the tests call `page.register(...)`, which is `writer.register(...)` on the registry. That publishes to the dock's `useSyncExternalStore` subscribers synchronously, and nothing wraps it in `act`.

**Evidence.**
- The default-reporter run shows 29 "update to Strip", 28 "Toolbar", 13 "QuestionsPanel", 3 "Log" and 3 "DecisionGrid" notices.
- Their stderr headers name Popover.test.ts (14 tests) and Guards.test.ts (7 tests).
- The tests pass only because a later `inAct(...)` happens to flush the scheduled render. The register-to-assert ordering relies on that luck, not on `act`.

**Second source, same class.** `test/effect-ui/DevtoolsMount.test.ts` logs 11 notices (`Root`, `Dock`). It imports `decisionRecord` and `sourceOf` from `support/fixtures.ts`. `fixtures.ts:46` imports `../dock/act.ts`, whose module-level `Reflect.set(globalThis, "IS_REACT_ACT_ENVIRONMENT", true)` then flips the flag for a test that, by design, drives React without `act` (the Effect UI host). Any test that imports `fixtures.ts` inherits the flag whether or not it uses `act`.

**Fix.**
- Give `gatePage()` a register wrapper that runs inside `inAct`, or write `await inAct(() => page.register(...))` at the call sites (it is synchronous, so `inAct` is enough).
- Split the pure data builders (`decisionRecord`, `sourceOf`) out of `fixtures.ts` so effect-ui tests do not import `act.ts`.
- Or have `inAct` set the flag only for the duration of the call and restore it afterwards. That removes the global side effect, but it also stops React reporting out-of-act updates in other tests, so prefer the first two.

### WR-32: The "no listener is left behind" test (T-122-35) compares call counts, not the listeners that are still registered

**File:** `packages/devtools-ui/test/lens/Lifecycle.test.ts:30-50, 96-97`

**Issue.** `counting()` increments `added` and `removed` on every call of `addEventListener` and `removeEventListener`, and the test asserts `removed === added`.

**Failure scenarios.**
- The driver adds `document.addEventListener("click", h, true)` and removes it as `removeEventListener("click", h)`, a capture mismatch. The browser keeps the capture listener, the counts are equal, and the test passes.
- A stray `removeEventListener` for something never added cancels out a genuine leak.

**Impact.** The test's headline claim ("every listener it added is removed") is not what it asserts.

**Fix.** Track the live set keyed the way the DOM keys listeners.

```ts
const live = new Set<string>();
const id = (t: string, l: unknown, o: unknown) =>
  `${t}|${String(l)}|${typeof o === "boolean" ? o : (o as AddEventListenerOptions | undefined)?.capture ?? false}`;
// wrap add => live.add(id(...)), remove => live.delete(id(...))
// assert: live.size === 0 after Scope.close
```

Use a `WeakMap<Function, number>` for listener identity (stringifying a function is fragile), and keep the `added > 0` guard.

### WR-33: The seven DOM verdict-treatment cases still claim what the originals did, but two assertions are weaker than the deleted ones

**File:** `packages/devtools-ui/test/dock/Panels.test.ts:456-466, 542-566`, `test/state/VerdictTreatment.test.ts:35-47`

**Mapping.** I diffed against `git show cc017beb5^:packages/devtools/test/react/VerdictTreatment.test.tsx`: 7 DOM cases (4 PolicyTree, 2 VerdictTag, 1 QuestionsPanel) plus 3 `treatmentOf` cases. All ten titles are present. The seven DOM cases keep their rows, marks, words and the 13 out-of-union effects, and the Guards case keeps its `[text, treatment]` pairs. The `treatmentOf` cases moved to `state/VerdictTreatment.test.ts` with `ink` changed to `tone`.

**Weakened.**
- **"draws a denial solid and a failure outlined".**
  - The old test asserted the rendered inline `background` equals `denySolid` and the `borderColor` equals the error colour.
  - The new one asserts `declared(".qd-verdict--error").get("border-color")` is `not.toBe("transparent")`. That passes for `undefined`, for `red`, or for any colour at all. It would pass if the declaration were deleted.
  - The `background` and `font-weight` lines do guard that the rule exists, so only the border and the colour comparison are loose.
  - The colour comparison now compares the strings `var(--qd-on-deny-solid)` and `var(--qd-warn)`, not resolved colours.
- **"a denied node is not drawn in the error amber".** The old test compared the element's computed colour with the error colour. The new one compares two isolated rule texts, `.qd-ink--deny` and `.qd-ink--error`, via `declarationsOf`. It never applies the cascade, so a later, more specific rule that recolours the mark would not be seen. `QuestionsPanel.characterisation` pins the class names but not the cascade.
- **"NEVER SHOWS A DENIAL LIKE A FAILURE".** The old test also asserted allow's ink differs from deny's and from error's. The new one compares only tone names (`Set(...).size === 3`), not what the stylesheet draws for the allow tone.

**Fix.**
- Assert `get("border-color")` is exactly the intended token, `"var(--qd-warn)"`.
- Add `expect(drawn("allow").get("color")).not.toBe(drawn("deny").get("color"))`, and the same against `error`.
- Resolve the tokens through the theme map (`DARK`/`LIGHT` in `styles/contrast.ts`) so a token collision such as `--qd-deny` and `--qd-warn` resolving to the same hex fails.
- Treat the Chromium plan-28 spec as the cascade check. The map row says "Computed values in a real browser are plan 28's Chromium check", which is fine. Say so in the title or a comment, so the stylesheet-text checks are not read as the rendered claim.

### WR-34: Fixed sleeps, tick counts and single-flush waits stand in for waiting on a condition, and the negative cases can pass vacuously under load

**Files:**
- `test/ported/Simulator.test.ts:216, 226`
- `test/ported/Lifetimes.test.ts:55, 155`
- `test/support/simulation.ts:117` and `test/dock/Simulator.test.ts:47` (5 and 6 `setTimeout(0)` ticks)
- `test/dock/StopCard.test.ts:125`
- `test/effect-ui/support.ts:36-38` (`settle`)
- `test/react/QadiDevtools.test.tsx:21-26`

**Issue.** The pattern is "do X, wait a fixed amount, assert the absence of Y."

**Failure scenarios.**
- `ported/Simulator.test.ts` "is dropped when the policy changes while it runs": the resolver sleeps 40 ms and the test waits 120 ms, then asserts `qadi-simulator-result` is null. If the stale run is broken but the machine stalls so the 120 ms timer and the 40 ms timer both expire in the same loop turn, the assertion can run before the stale result commits. The regression would pass the test.
- `Lifetimes` L2 and the K-case wait 30 ms and 50 ms and assert that no second connection or build happened. A late open lands after the assertion.
- The positive paths wait a hard-coded number of `setTimeout(0)` ticks (5 and 6) or 20 `Effect.yieldNow` calls (`settle`) for "a detached fiber to finish". That is fragile to any change in how many scheduler hops the production code takes. It also relies on Effect's `yieldNow` and React's scheduler interleaving the same way.
- `QadiDevtools.test` reads the row count after one `act(async () => {})` flush.

**Fix.**
- Positive waits: `vi.waitFor` on the observable, as `Lifetimes` already does for the opens.
- Negative waits: drive a latch or `Deferred`. For C4, release the 40 ms resolver by a latch after switching policy, `await` its completion, then assert. For "no second connection", make the source's open observable and wait on a following known-later event.
- Where the production code is Effect-only, use `TestClock.adjust`, as `Lifecycle.test.ts` does.

### WR-35: `HostKinds.test.tsx` spawns a child process while collecting the file

**File:** `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx:128` (`const reaches = reachesOfWrappers();` inside the `describe` callback), with the helper at 78-120

**Issue.** `describe` bodies run at collection time. `reachesOfWrappers()` does `mkdtempSync`, `writeFileSync` and `execFileSync(process.execPath, [SCAN, ...], { timeout: 120_000 })` synchronously there.
- If the scan script is missing, the child exits non-zero or the timeout fires, the whole file fails to collect. The three unrelated "mounts through mountDevtools" cases above it go red with no per-test message.
- The child runs even when the file is filtered out with `-t`.
- It adds a synchronous 120 s worst case before the workers can report.
- It depends on `scripts/lib/signature-leaf-scan.mjs`, an unrelated rule's helper, by relative path. A rename there breaks this package's tests at collection.

**Fix.** Compute lazily: `let reaches: ReturnType<typeof reachesOfWrappers>; beforeAll(() => { reaches = reachesOfWrappers(); });`, or call it inside each `it`. Consider whether the wrapper-import check belongs in `scripts/check-house-style.mjs`, which owns that scan, instead of a unit test.

### WR-36: Cleanup of hand-mounted docks and mocks sits at the end of the test body, so one failure leaks state into the following tests of the same file

**Files:**
- `test/dock/Shell.test.ts:58-62` (the first three tests), `:511-541` (the announcer test: a React root, a scope and a host)
- `test/Mount.test.ts` (`handle.unmount()` at the end of nearly every case; the `element` is never removed from `document.body`; `frame.mockRestore()` at 155 and 166-167)
- `test/dock/StoppedBox.test.ts:73, 79` (`removeEventListener("error", heard)` and `quiet.mockRestore()` after the assertions, with no `afterEach` restore)
- `test/lens/Driver.test.ts:402` (`document.addEventListener("click", ...)` is never removed)
- `test/effect-ui/DevtoolsMount.test.ts` and `test/host-kinds/HostKinds.test.tsx` (`yield* page.end` / `handle.unmount()` as the last statement)

**Issue and failure scenario.**
- When an early `expect` fails, the rest of the body never runs.
- The dock stays mounted with its `window` toggle-key listener, and the mock stays installed. In StoppedBox's case, `console.error` stays muted for the rest of the file, which hides the diagnostics of the very failure being investigated.
- The next test then runs against a dirty `window` and `document`, so one real failure fans out into several cascading ones.

**Fix.**
- Register cleanup the way `mountDock` does, with an `afterEach` over a `mounted` list.
- For the Effect tests use `Effect.ensuring(page.end)` or `it.scoped` with `Effect.acquireRelease`.
- Add `afterEach(() => vi.restoreAllMocks())` to Mount.test.ts and StoppedBox.test.ts.
- For the Driver case, register the listener with `{ signal }` from an `AbortController`.

### WR-60: Effect UI gates never flash on a re-decision, because each decision change re-registers under a fresh id

**File:** `packages/effect-ui/src/GateRegistration.ts:90-93` (consumer: `packages/devtools/src/model/GateLink.ts:119-132`)
**Issue:** `gateRegistration` puts `entry.state` and `entry.decisionId` in the Subscription's deps. A change in either closes the old scope (unregister) and starts a new one, which calls `registration.nextId()` and so registers under a new id (the file header, lines 14-16, says as much). `redecidedGates` keys its memory by `GateInstance.id`: `last.get(id)` for the new id is `undefined`, so `before !== undefined` is false and nothing is added to `flashed`. The DVISL-07 flash therefore works for `binding: "react"` gates (whose `update` keeps the id) and never for `binding: "effect-ui"` gates.
The effect-ui test at `GateRegistration.test.ts:~255` pins only that the re-registration carries the new id; no test asserts the instance id is preserved or that `redecidedGates` flashes across it.
**Failure scenario:** An Effect UI `Can` re-decides to the same verdict with a new `evaluationId` (a subject refresh). The registry shows one instance, with id `qadi-effect-ui-gate-1` replaced by `qadi-effect-ui-gate-2`. The lens driver runs `redecidedGates(remembered, instances)`: the new id is unseen, nothing flashes, and the old id's memory is dropped. A picked guard (`pickedOf` by id) also loses its selection on every state change.
**Fix:** Keep the registry id stable across state changes. Mint the id once per mounted gate (hold it in `GateModel` or take it from `init`) and pass it as a dep. Then the close-then-start swap re-registers under the same id (no collision, because the old entry is unregistered first). Alternatively key `redecidedGates` by something stable such as `binding` + `kind` + `gateKeyOf`. Add a test that the instance id does not change across a decision change.

### WR-61: `CallRow` is named by a public type but is not exported

**File:** `packages/devtools/src/model/PortCards.ts:41,63`; `packages/devtools/src/index.ts:155-156`
**Issue:** `CallsView.Listed.calls` is `ReadonlyArray<CallRow>`, and `CallsView` (value and type) and `PortCardRow` are public, but `CallRow` is not in the barrel. ADR-QD-241, as stated in `DockModel.ts:39-42`, says every type a public member names is named in the root. The devtools-ui test already works around it (`packages/devtools-ui/test/ported/ServicesPanel.test.ts:34-35`: "`CallRow` is not a public name, so it is read off the `Listed` arm"). Any host or island that wants to type a helper taking one row has to use `Extract<CallsView, ...>["calls"][number]`.
**Fix:** Add `CallRow` to the type group at `index.ts:156` (`export type { CallRow, CardTone, PortCardRow, ServicesView }`, name order holds), plus its row in `spec/overview.md` and its line in `test/surface.tst.ts`. Then drop the workaround in `ServicesPanel.test.ts`.

### WR-62: Doc comments still call newly public names "package-private" / "out of the barrel"

**File:** `packages/devtools/src/model/StopLedger.ts:6`; `packages/devtools/src/model/HydrationView.ts:15-17`; and, outside the listed scope but the same defect, `packages/devtools/src/model/ExternalStore.ts:5` and `packages/devtools/src/model/Inspect.ts:217`
**Issue:** The barrel now exports all four, so each comment says the opposite of what the code does.
- `StopLedger.ts:6`: "Package-private (ADR-QD-099)." The barrel exports `noStops`, `recordStop`, `stoppedKey`, `announcesStop`, `StopLedger` (`index.ts:197-198`).
- `HydrationView.ts:15-17`: "the dock model holds the result, a panel rendered alone reads `unwiredHydration`, and no barrel exports either." `unwiredHydration` and `HydrationDropsView` are exported at `index.ts:114`; `hydrationView` is the only unexported one.
- `ExternalStore.ts:5`: "Internal scaffolding, kept out of the barrel (AGENTS.md §9)." `makeExternalStore`, `ExternalStore` and `ReadableStore` are exported at `index.ts:74-75`. The header's later "Exported from this module only, not from a barrel, as `sameFields` is" sentences remain true for `callAll`, `idleStore`, `makePairWriter` and the rest.
- `Inspect.ts:217`: `readOutcome` is "Package-private: the screens consume it", but it is exported at `index.ts:123`.
- `PortCards.ts:17` ("nothing else exports it") is accurate for `portCards` but reads as covering `CallsView`/`isPortName`; consider naming which are public.

This is the AGENTS.md §15 failure mode (a claim true when written, now disconnected from the code), and the gate cannot catch it.
**Fix:** Reword each to state which names are public (ADR-QD-241/242) and which stay internal, e.g. in `ExternalStore.ts`: "`makeExternalStore` and the two store types are public (ADR-QD-242); the helpers below stay out of the barrel."

### WR-63: Doc comments name a removed dock, panels, lens and `theme.ts` in `@qadi/devtools`

**File:** `packages/devtools/src/index.ts:9-10`; `packages/devtools/src/react/index.ts:15-16`; `packages/devtools/src/model/DockModel.ts:41`
**Issue:**
- `index.ts:9-10`: "The dock that renders it is a separate entry point, `@qadi/devtools/react`." The dock moved to `@qadi/devtools-ui`; `@qadi/devtools/react` now holds only hooks (its own header says so at `react/index.ts:9-10`, so the two headers contradict each other).
- `react/index.ts:15-16`: "The panels and the pick-gesture lens are package-private, and `theme.ts` is internal scaffolding as before." `src/react/` has no panels, lens or `theme.ts` (`ls`: only `use*.ts` and `index.ts`).
- `DockModel.ts:41`: "and the island of a later phase builds on it." `@qadi/devtools-ui` exists and builds on it.

No `DevtoolsDock` or `DevtoolsDockProps` identifier survives in the 51 files (grep clean); these are the remaining descriptions of the removed surface.
**Fix:** `index.ts`: "The dock that renders it is `@qadi/devtools-ui`; `@qadi/devtools/react` holds the hooks over the feeds." `react/index.ts`: delete the panels/lens/`theme.ts` sentence. `DockModel.ts`: "and `@qadi/devtools-ui`'s island builds on it."

### WR-64: `withoutId` takes `string`, so a new `GateState` silently reads as `Unreported`

**File:** `packages/devtools/src/model/GateLink.ts:45-50`
**Issue:** `withoutId: (state: string) => GateDecisionLink` matches on three string literals and ends in `Match.orElse(() => Unreported())`. `gateDecisionLink` passes `instance.state`, a closed `GateState`. The widening discards the compile-time guarantee the rest of this file relies on (`gateLinkReason` is `tagsExhaustive`), and the doc comment even says "a settled or unrecognised state is `Unreported`", so a sixth `GateState` compiles and shows "this gate reported no decision id", the wrong words for what is probably a new in-flight state. This is the widen-instead-of-close pattern the project avoids (closed union over widening).
**Fix:** Type it `Match.type<GateState>()` with explicit `Allowed`/`Denied` arms returning `Unreported()` and `Match.exhaustive`. Keep `import type { GateState } from "@qadi/core"`.

### WR-65: `ForeignLog` compares a remote process's wall clock with this page's clock

**File:** `packages/devtools/src/model/Explanation.ts:168-176` (with `DockModel.ts:536`, `Explanation.ts:403`)
**Issue:** `foreignOf` counts a port call when `call.at >= connectedAt`. `call.at` is `Number(span.status.startTime / 1_000_000n)` (`PortCalls.ts:320`), stamped by the process that made the call (the server, for `elsewhere`). `connectedAt` is `Clock.currentTimeMillis` read in the browser's model scope (`makeSilenceWindow`). The two are different machines' clocks, so the rule "started after the connection opened" is only as good as their skew.
**Failure scenario:** A server whose clock is 10 s behind the developer's laptop: every call made in the first 10 s after the connection reads as before the connection, so `ForeignLog` never fires although the stream really shows the wrong log. With the server 10 s ahead, calls from before the connection count as foreign, and the card claims "Decisions are being made in the server, but not in this log" for a decision the stream simply could not have delivered.
**Fix:** Do not compare across clocks. Either record, when the connection opens, the newest `at` already present in the elsewhere reading (a baseline taken from the same clock) and count only calls above it, or use the call-count delta of the elsewhere reading since the window began. At minimum state the skew limit in the `ForeignLog` doc and the card text.

### WR-66: The unkeyable-hash sentinel is duplicated between core's `GateRegistry` and `PolicyCatalog`

**File:** `packages/core/src/GateRegistry.ts:336`; `packages/core/src/PolicyCatalog.ts:98`
**Issue:** `const UNKEYABLE_HASH = "00000000"` is declared separately in both files. `gateKeyOf` relies on its equality with the one `PolicyCatalog.refFor` writes to turn an unkeyable ref into `none` ("never a shared fallback key, so two unknowns cannot merge", `GateRegistry.ts:358-359`). If either literal changes, every unkeyable Effect UI gate shares one `00000000:<resource>` key and merges silently in the panel. `GateRegistry.ts` is a leaf whose imports are allow-listed, but `PolicyCatalog.ts` is already on that list.
**Fix:** `export const UNKEYABLE_HASH` from `PolicyCatalog.ts` and import it (a one-line import, `gate-registry-leaf` still holds), or move `refHashOf` into `PolicyCatalog.ts` next to `policyHashOf` so the sentinel has one home.

### WR-90: `devtools-ui-renderer` sink token set is incomplete, and what it covers is bypassable by form

**File:** `scripts/lib/renderer-sink-scan.mjs:21` and the plants at `scripts/check-house-style.mjs:5107`
**Issue:** The rule matches an identifier whose text is exactly one of five names, or a string used as an element-access index. Nothing else is read. INV-QD-478 and section 13b promise "every string reaches the DOM as a text node". I ran the scan on a scratch file. Only the template-literal index was reported. Each of these passed clean:
- `el.setHTMLUnsafe(s)`
- `Document.parseHTMLUnsafe(s)`
- `document.write(s)`
- `iframe.srcdoc = s`
- `range.createContextualFragment(s)`
- `Effect.runSyncExit(p)`
- `Effect.runSyncWith(r)(p)`
- `Reflect.set(el, "innerHTML", s)`
- `Object.assign(el, { "innerHTML": s })`
- `Object.assign(el, { ["outerHTML"]: s })`

The first five are real HTML sinks (`setHTMLUnsafe` and `parseHTMLUnsafe` in current Chromium, Firefox and Safari). The `runSync` family has three more members in the installed `effect` (`runSyncExit`, `runSyncWith`, `runSyncExitWith`) that run an effect without interruption exactly as `runSync` does. Answer to the known item: yes, `setHTMLUnsafe`, `parseHTMLUnsafe`, `srcdoc` and `createContextualFragment` belong. `document.write` and `writeln` belong too, but matched on a `document` receiver, because a bare `write` identifier would flag any stream.
Self-test gap: each existing token has a plant. The template-literal index branch (`el[\`innerHTML\`]`) has none, and there is no plant for a string-keyed or computed-keyed object literal, so those branches are unpinned.
**Fix:**
```js
const TOKENS = new Set([
  "innerHTML", "outerHTML", "insertAdjacentHTML", "dangerouslySetInnerHTML",
  "setHTMLUnsafe", "parseHTMLUnsafe", "srcdoc", "createContextualFragment",
]);
const isRunSync = (text) => /^runSync/.test(text); // runSync, runSyncExit, runSyncWith, runSyncExitWith
// also: PropertyAssignment names that are a StringLiteral or ComputedPropertyName holding a string in TOKENS;
// a call whose callee is PropertyAccess `document.write|writeln`.
```
Add one plant per new token and per new form, and a `Reflect.set(el, "innerHTML", s)` plant expecting a hit via the string-argument branch (or document it as out of reach). Update the four-name list in AGENTS.md section 13b, the rule's header comment and INV-QD-478 in the same change.

### WR-91: Plan 28 and plan 30 renumbering left stale step and gate references in prose that the checker did not catch

**File:** multiple. Current table: 17 plain-page, 18 core stryker, 19 devtools, 20 sql, 21 prisma, 22 audit, 23 http, 24 react, 25 effect-ui, 26 devtools-ui, 27 website doc-examples, 28 website build, 29 publish-status, 30 analyze, 31 surface-diff, 32 criteria.
**Issue:** Each reference below names the wrong command today.
- `spec/process/definitions-of-done.md:48` (row 24): "scored by step 17". Core is step 18, and 17 is the plain-page example.
- `definitions-of-done.md:163`: "see step 18" for the devtools mutation run. It is 19.
- `definitions-of-done.md:171` and `:315`: "Steps 17–25 (the nine Stryker suites)". The nine suites are 18–26.
- Paragraph headings and cross-references whose numbers are off by one:
  - `:221` "Step 18 is new here" (devtools, now 19)
  - `:232` "Steps 19 and 20 ... step 18" (sql and prisma, now 20 and 21; devtools, now 19)
  - `:239` "Step 21" (audit, now 22)
  - `:248` and `:258` "Step 22 ... steps 18–21" (http, now 23; range now 19–22)
  - `:266` "Step 23" (react, now 24)
  - `:291` "the way step 18 scopes `@qadi/devtools`" (now 19)
  - `:294` "Step 24" (effect-ui, now 25)
  - `:305` "Step 25 ... moved to 26 through 31" (devtools-ui is 26, and the later steps are 27–32)
  - `:330` "Step 28 is new in CCR-QD-109" (publish-status, now 29)
  - `:388` "Step 17 is new in CCR-QD-026" (core mutation, now 18), which now collides with table row 17.
- `.github/workflows/check.yml:157`: "steps 17–25". It should read 18–26.
- `CONTRIBUTING.md:169`: `check-publish-status.mjs` "(merge gate 28)". It is 29.
- `spec/roadmap.md:50` says "the **thirty-one** numbered steps". It is thirty-two.
- `spec/roadmap.md:53`: website gates "steps 26–27" (should be 27–28).
- `spec/roadmap.md:57`: surface-diff "step 30" (should be 31).
- `spec/roadmap.md:58`: criteria "step 31" (should be 32).
- `spec/roadmap.md:201`: "`stryker run` is step 17" (should be 18).
- `spec/decisions/056-audit-companion-package.md:291`: "gate 21" for audit (now 22).
- `spec/decisions/093-a-decision-is-read-once.md:104`: "step 23" for react (now 24).
- `spec/decisions/206-hydration-is-tested-through-its-plan.md:148`: "step 23" (now 24).
- `spec/decisions/098-mutation-runs-stay-sequential.md:21`: "steps 17–24" (now 18–26).
- `apps/website/src/pages/compliance.astro:585`: audit "gate 20". It was already stale before this phase and is now 22. The checker never reads `apps/website`.
- `scripts/check-house-style.mjs:143-146` correctly says 15, 16, 28. It is silent on 17.

**Fix:** Correct each number. Add a paragraph for step 17 beside steps 15 and 16 (plan 28 gave it a row and no prose). Update `README`/`CONTRIBUTING.md:64-66,94-95` to name the plain-page example. Then fix the checker so it would have caught these (WR-92).

### WR-92: `check-dod-table.mjs` check 3 cannot detect most stale references, so "236 references resolve" is a false assurance

**File:** `scripts/check-dod-table.mjs:162-174` (identifiers), `:263-296` (paragraph test)
**Issue:** A reference passes when its paragraph contains any token of the named step. The tokens include the step's alias and its bare command word, and those are shared across many steps:
- `stryker` and `mutation` are the tokens of all nine Stryker steps.
- `pnpm` and `example` are the tokens of steps 15, 16 and 17.
- The table (lines 17-50) has no blank line, so the whole table is one paragraph and contains every token of every step.

So "step 17" in row 24 passes. "gate 21" next to `stryker.audit.mjs` passes because `stryker` is present. Every item in WR-91 passed this check, which is why a clean run printed "236 references resolve". The scan roots also omit `apps/website`, `examples/*/README.md` and `packages/*/README.md`. The README count check (check 4) reads only README.md's "all N gates" and not the roadmap's.
**Fix:**
```js
// a reference is judged against its own table row when it sits in the table, else its paragraph
const unit = line.startsWith("|") ? line : paragraph;
// tokens: the script basename or the full command text only; the bare word counts only if no other step shares it
const unique = (token) => identifiers.filter((s) => s.has(token)).length === 1;
```
Also fail a reference whose paragraph names a unique token of a different step (the existing `[stale]` path), widen the scan roots, and check the roadmap's "thirty-one".

### WR-93: `devtools-ui-imports` test rows are looser than AGENTS.md section 13b states

**File:** `scripts/check-house-style.mjs:4927-4958` (rows, `DEVTOOLS_UI_TEST_EXTRAS`, `devtoolsUiImportRefusal`) and the plants at `:4890-4908`
**Issue:** Section 13b gives `test/react/`, `test/effect-ui/` and `test/host-kinds/` rows of their own and says the others follow their source rows. The implementation does two other things:
1. `DEVTOOLS_UI_TEST_EXTRAS` lets every other test directory reach `effect/ui/testing`, `effect/ui/html/testing` and `@testing-library/react`. A test under `test/state/` or `test/lens/` (whose source directories reach neither React nor `effect/ui*`) may import `effect/ui/testing`. A plant makes this explicit (`effect/ui/testing import in a test`, `refused: false`). Section 13b does not mention it.
2. The `test/react/` row refuses only `effect/ui*`. It admits the whole React family, including `react-dom/server` and `react/jsx-runtime`. A plant pins `react-dom/client` in `test/react` as allowed. Section 13b says `react/` reaches `react` only and that `test/react/` "also reaches `@testing-library/react`".

The rule's header comment ("reaches the React family") matches the code, not AGENTS.md. Binding rules and the rule disagree.
**Fix:** Either narrow the code (EXTRAS only for the three own-row directories, `test/react/` to `react` and `@testing-library/react` plus whatever real tests need) or amend section 13b to state exactly what the code allows. Do not leave the two different.

### WR-94: The packed-island probe in check 3d decides by fixed 100 ms sleeps

**File:** `scripts/check-package-install.mjs:802` (`const settle = () => new Promise((resolve) => setTimeout(resolve, 100));`) used after the mount and after the pill click
**Issue:** The mount and the open render are asynchronous (the dock model batches through an injected frame, and React renders). The probe waits 100 ms and then asserts the pill exists, then waits 100 ms and asserts the region and seven tabs exist. This is merge gate 14. On a loaded CI leg (the 22.12.0 leg, or a machine already running Stryker in parallel) a slow frame yields "the mount rendered no collapsed pill" or "the click opened no region". The package is fine and the gate is red.
**Fix:** Poll until the condition holds or a deadline passes, and report the last observed state:
```js
const until = async (probe, ms = 5000) => { const end = Date.now() + ms; for (;;) { const v = probe(); if (v) return v; if (Date.now() > end) return v; await new Promise((r) => setTimeout(r, 20)); } };
```

### WR-95: The a11y spec reads only `violations`, so axe's "needs review" results are discarded, and WCAG 2.2 is not requested

**File:** `examples/plain-page/e2e/a11y.spec.ts:32-40` (`TAGS` at `:15`)
**Issue:** `violationsIn` returns `results.violations` only. `results.incomplete` is never read. For colour contrast axe reports as `incomplete` exactly the cases it cannot decide: overlapped elements, a fixed panel over a page behind it, and text over a translucent surface. The dock is a `position: fixed` overlay with a fade and a top-layer popover, so these are the likely shapes of an undecided contrast result. A real contrast failure there is silently green. The spec header says nothing is "narrowed to make a state pass", but a discarded result class narrows in effect. `TAGS` also stops at `wcag21aa`, so WCAG 2.2 target size (2.5.8) on the dock's small controls is not tested.
**Fix:** Assert `results.incomplete` has no `color-contrast` entry (or print and fail on any `incomplete` rule not on an explicit, reasoned allow-list), and add `wcag22aa` to `TAGS` or record in the header why it is out.

### WR-96: `spec/decisions/index.yaml` still says ADR-QD-240 was amended so that "a registered gate renders a marker", which ADR-QD-243 Rev 1.2 reversed

**File:** `spec/decisions/index.yaml:792` (the same text sits at `spec/decisions/240-...md:10` and `:202`)
**Issue:** ADR-QD-243 Rev 1.2 (2026-12-06) records that the marker was not built: a registered Effect UI gate hands the registry `element: undefined`, and a pin in `GateRegistration.test.ts` fails if that changes. The ADR-QD-240 status text in the index still reads "amended 2026-12-05 (ADR-QD-243: a registered gate renders a marker and writes `decisionId`)". A reader of the index is told the opposite of what was built. ADR-QD-243's own Decision lead sentence ("and an Effect UI gate that is registered renders inside a marker element") is also left as written, and only section 3 carries the amendment banner.
**Fix:** Change the index status for 240 to "amended 2026-12-05 and 2026-12-06 (ADR-QD-243: a registered gate writes `decisionId`; the marker was not built)". Fix the same text in the ADR-QD-240 status row and Note, and amend ADR-QD-243's lead sentence to say the marker was not built.

## Info

### IN-01: Doc comments name things that no longer exist or lean on "today"

**File:** `lens/Geometry.ts:5`; `state/LogRow.ts:4,21,36`; `state/StopCard.ts:7,20,59`; `state/Tabs.ts:10`; `dock/Shell.tsx:318`; `dock/panels/Inspector.tsx:5`, `PolicyExplorer.tsx:11`, `QuestionsPanel.tsx:19`, `RoleViewer.tsx:13`, `WhatIfTable.tsx:12`
**Issue:** `Geometry.ts` says "Moved from `@qadi/devtools`'s `react/Lens.ts`", and `packages/devtools/src/react/` has no `Lens.ts`. "The old dock" (`StopCard.ts:59`, `LogRow.ts:36`, `Shell.tsx:318`) and "today's words" (ten sites) name a predecessor (`DevtoolsDock`, now deleted) and a date nobody can read back. `Mount.ts:5`'s "package-private `IslandRenderer`" is accurate (out of the barrel) and was not changed. Doc-comment shape rule: the summary line should say what it is, history after.
**Fix:** Replace with "the former `DevtoolsDock`'s wording, kept verbatim" and cite the ADR, or drop the history; remove the dead `react/Lens.ts` path.

### IN-02: `open()` does not close its scope when acquisition throws

**File:** `packages/devtools-ui/src/lens/Driver.ts:196-213`
**Issue:** `Scope.makeUnsafe()` is created, then `Effect.runSync(... Scope.provide(scope))` may throw (`document.body` is `null` while the page still parses, `attachShadow`, `showPopover`). The scope is dropped without `Scope.close`, so anything acquired before the throw (the host `<div>` on `body`) stays, and the throw propagates from inside the lens session's subscriber into the `Lens` button's click.
**Fix:** `try { ... } catch (error) { Effect.runSync(Scope.close(scope, Exit.void)); throw error; }`.

### IN-03: The flash fiber's wake queue grows while flashes overlap

**File:** `lens/Driver.ts:120,248,267-269`
**Issue:** Every re-decision `offerUnsafe`s a token to an unbounded queue, but a token is consumed only when `flashes.size === 0`. Re-decisions that arrive faster than 600 ms for a long time accumulate tokens; each is drained one loop turn at a time later. Harmless in size terms, but a one-slot queue is the intended shape.
**Fix:** `Queue.sliding(1)` instead of `Queue.unbounded`.

### IN-04: `newest.current` is written during render

**File:** `dock/Log.tsx:187-188`
**Issue:** The "what counts as new" ref is assigned in the render body. A render React starts and discards (a concurrent update) leaves the ref at a value from a render that never committed; the header says "what counts as new ... are calls into `src/state/**`".
**Fix:** Move the anchor into `GridSession` (set it when `follow` becomes `Anchored`), or write it in a layout effect.

### IN-05: The popover does not follow its guard on scroll or resize

**File:** `dock/Popover.tsx:96-100`; `lens/Driver.ts:206-207`
**Issue:** The driver redraws the outline boxes on `scroll` and `resize`, but `place()` runs only when the picked id or container changes (the comment says so for registrations). The popover is `position: fixed`, so after a scroll it stays at its viewport spot while the outlined guard moves away.
**Fix:** Call `place()` from the driver's `draw` when a popover is open, or document the detach.

### IN-06: Duplicated helpers

**File:** `state/LogRow.ts:67-74` vs `state/GuardsView.ts:31-34` (same "id else keys" resource text); `count`/`toLocaleString("en-US")` in `Pill.ts:37`, `Announcer.ts:41`, `Tabs.ts:54`; two separate dropped-sentence tables `Pill.ts:39` and `Announcer.ts:43` that already differ on `AtLeast {0}` (one says `dropped: unknown`, the other nothing; the Announcer one is documented, the divergence is not cross-referenced).
**Fix:** One `resourceText` and one `formatCount`, imported; cross-reference the two drop tables.

### IN-07: `QadiDevtools` forwards `configure` on every parent render

**File:** `react/QadiDevtools.tsx:48-52`; spec `spec/behaviors/36-devtools-island.md:869`
**Issue:** The spec says "a render that changed nothing configures nothing", but `applied.current === props` compares the props object, which React recreates on every parent render, so each parent render calls `configure`. It is harmless (the model compares per field, and `ExternalStore.set` skips equal values) except that inline `unknownParents={[...]}` arrays notify each time.
**Fix:** Say "object identity" in the spec and comment, or compare the option fields.

### IN-08: Closed-by-construction lists that are not closed

**File:** `dock/panels/Simulator.tsx:48` (`CLOCKS`); `state/LogRow.ts:22` (`VERDICT_OPTIONS`)
**Issue:** Both are `ReadonlyArray<Union>` literals, so a member added to `EvaluationClock` or `Verdict` compiles with no control offered, unlike the codebase's `Record<Union, …>` pattern used everywhere else here (`TAB_LABELS`, `DOT_CLASS`, `BUCKET`).
**Fix:** Derive each from a `Record<Union, true>` keys list.

### IN-09: Remaining UI-audit Stylesheet claims, verified

**File:** `styles/Stylesheet.ts:80,129`; no `:hover` rule for `.qd-tab` or `.qd-row--body`
**Issue:** Confirmed as stated by the audit: forced-colours rules exist only for the four lens outlines (80), so the selected row (`background` plus inset `box-shadow`), `aria-pressed` fill, tab underline, verdict tag fills and strip dots lose their cue under `forced-colors: active`; `.qd-strip-dot--absent` uses the deny verdict colour on a decorative dot (129); `.qd-tab` and `.qd-row--body` have no hover state while `.qd-button` and `.qd-separator` do. No fix needed in this review beyond the audit's own recommendations.

---

_Reviewed: 2026-12-06_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

### IN-37: "Draw one component alone into a host" is written three times, each with the unmount defect

**File:** `test/dock/Panels.test.ts:402-416`, `test/dock/StoppedBox.test.ts:11-25`, `test/dock/Shell.test.ts:507-533`

**Issue.** Each file has its own `createRoot` + `act` + cleanup helper. Only the Shell case closes its scope.

**Fix.** Put one `drawAlone(element)` in `test/dock/draw.ts` that registers an `afterEach`, unmounts in `act` and removes the host. That also fixes WR-30 at the root.

### IN-38: `effect: catalog:peerUi` makes `~4.2.0` a required peer for every host, though only the optional `./effect-ui` subpath uses `effect/ui`

**File:** `packages/devtools-ui/package.json:46-50`

**What I checked against AGENTS.md section 16.**
- `exports` is a closed list: `.`, `./react`, `./effect-ui`. There is no wildcard, and each entry has `types`, `bun`, `import` and `default`, matching `@qadi/effect-ui`.
- `files` is `lib`, `src`, `README.md`, matching the siblings.
- `workspace:^` is used for `@qadi/core` and `@qadi/devtools`.
- `tsconfig.src.json` references both of them.
- The package is in the root `tsconfig.json` and `tsconfig.build.json`.
- `peerUi` exists in `pnpm-workspace.yaml` with the reason documented.
- `react` and `react-dom` at `>=19.2.4` are required peers. That is correct, because the renderer is React.

**Issue.** Nothing outside `src/effect-ui/` imports `effect/ui`. A plain-page or React host on `effect@4.3` therefore gets a peer-range conflict with `~4.2.0` for a feature it never loads.

**Fix.**
- This is a documented decision (`pnpm-workspace.yaml`), so I rate it Info.
- If it is revisited, split `./effect-ui` into its own package, or declare `effect/ui` through an optional peer.
- Keep `effect: catalog:peer` (`^4.0.0`) for the rest.

### IN-39: The module comments of `src/react/index.ts` and `src/effect-ui/index.ts` say each wrapper is a separate entry so a host "does not load React" or "does not load `effect/ui`", but the root pulls React in anyway

**File:** `packages/devtools-ui/src/react/index.ts:3-5`, `src/effect-ui/index.ts:3-5` (these src files are outside this group; noted because the package-file review turned it up)

**Issue.**
- `src/MountDevtools.ts:1` imports `./dock/Renderer.tsx`, which imports React.
- Both the root `.` entry and `devtoolsMount` import `MountDevtools.ts`, so an Effect UI host that mounts the dock loads React through every entry.
- Only `effect/ui` is genuinely avoided by the root and the React entry.

**Fix.** Reword the comments (React is always loaded; `effect/ui` is only loaded by `./effect-ui`). The `exports` map itself is correct.

### IN-40: The package's `test` script does not work from the package directory

**File:** `packages/devtools-ui/package.json:38` (`"test": "vitest run"`)

**Issue.**
- `cd packages/devtools-ui && npx vitest run` fails 46 of 76 files with `TypeError: Cannot read properties of undefined (reading 'config')` at the first `describe` from `@effect/vitest`.
- From the repo root the same files pass (`npx vitest run --project devtools-ui`, 1029 tests).
- `packages/devtools` shows the same failure, so this is repo-wide and not new to this phase.
- CI uses the root project, so nothing breaks today, but `pnpm --filter @qadi/devtools-ui test` is advertised and unusable.

**Fix.** Point the script at the root project, for example `vitest run --root ../.. --project devtools-ui`, or drop the per-package script. I did not find the underlying `@effect/vitest` resolution cause.

### IN-41: Several suites assert whole `outerHTML` strings and the stylesheet's declarations verbatim, so they pin the implementation

**File:** `test/ported/QuestionsPanel.characterisation.test.ts` (12 cases, whole-panel `GOLDEN`), `QuestionsPanel.feed`, `.hydration` and `ServicesPanel.characterisation` (about 60 more), `test/dock/ShellStyles.test.ts`, `PanelStyles.test.ts`

**Issue.**
- These are change detectors. Renaming one class, or changing one `z-index` or one px value in `Stylesheet.ts`, fails several tests at once, with a multi-kilobyte string diff.
- They state their purpose (characterisation of the old behaviour, and happy-dom computing no styles). That is a defensible choice, so I do not rate it higher.

**Fix.** If churn becomes a cost, cut the goldens to the behaviour-bearing nodes (the test ids and `data-*` attributes) and keep the full-string pin only for the six cases that came from the old file's dated owner decisions.

### IN-42: Two negative checks lean on optional chaining for the step that triggers the effect

**File:** `test/dock/Guards.test.ts:159` (`highlight?.click()` then "no box"), `test/dock/Shell.test.ts:435, 447` (`roles?.click()`, `tabsOf(dock)[5]?.click()`)

**Issue.**
- These tests drive the interaction with `?.`, so a missing element makes the step a silent no-op.
- In the Shell cases a later assertion fails anyway. The aria-id test at 447 would still pass with the Simulator tab never opened, because its `ids.length` check does not depend on which tab is selected.

**Fix.** Fetch the element with a throwing helper (`getByRole`) in the aria-id test, and assert `aria-selected` on the clicked tab before the reference checks.

---

_Reviewed: 2026-12-06T16:30:00Z_
_Reviewer: Claude (gsd-code-reviewer), group B1_
_Depth: standard_

### IN-60: `firstSentence` returns the empty string when the text has no `". "`

**File:** `packages/devtools/src/model/Explanation.ts:334`
**Issue:** `text.slice(0, text.indexOf(". ") + 1)` is `slice(0, 0)` when `indexOf` is `-1`, so `explanationAlert` would announce `"<title> "` with a trailing space and no sentence. Both current `stoppedText` bodies contain `". "`, so nothing breaks today; a future body of one sentence would.
**Fix:** `const at = text.indexOf(". "); return at === -1 ? text : text.slice(0, at + 1);`

### IN-61: Small convention and robustness points in the model

**File:** `packages/devtools/src/model/Connection.ts:63-93`; `packages/devtools/src/model/DockModel.ts:416-425`
**Issue:**
- `watchConnections` is an effectful function written as a plain function returning `Effect.gen`; AGENTS.md §5 asks for `Effect.fn` ("Name it when a span is wanted"), and every sibling constructor (`makeSilenceWindow`, `makeObservedTimelineFeed`) follows it. Not in the untraced budget either way.
- `DockModel.ts:423` assigns `railDeclared` inside the rail's `compute` before `catalogueOf` runs. If `catalogueOf` throws, the derived store commits nothing (its documented contract) but `railDeclared` has already moved, so `bounds` would state the sightings capacity against a declaration the held rows were not made from. Assign it after `catalogueOf` returns.
**Fix:** Wrap `watchConnections` in `Effect.fn("qadi.devtools.watchConnections")`; reorder the `railDeclared` assignment after the `catalogueOf` call.

---

_Reviewed: 2026-12-06_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

Note: this partial uses WR-60..66 and IN-60..61 as assigned for group B2; no critical findings.

### IN-97: `check-dod-table.mjs` needs a hand-edited word list for every added step, and the failure message does not say so

**File:** `scripts/check-dod-table.mjs:341-352`
**Issue:** `WORDS` stops at "thirty-two" and the count check is `total[1] !== WORDS[steps.length]`. At the 33rd step, `WORDS[33]` is `undefined`. README saying "thirty-three" still fails, with the message "says all thirty-three gates and `pnpm check` runs 33". That message points at README, which is correct. Plans 28 and 30 each had to extend this list.
**Fix:** Accept a numeral (`/all (\d+) gates/`) or build the word from a small converter, so the edit is README only.

### IN-98: `TYPES_ONLY_ROOTS` is an empty map with a "checked in both directions" claim

**Category:** necessity
**File:** `scripts/check-package-install.mjs:340`
**Issue:** `const TYPES_ONLY_ROOTS = new Map();` is documented "Empty today: `@qadi/devtools-ui` left it with `mountDevtools`." The branch it guards (`TYPES_ONLY_ROOTS.has(name)` at the check-3 loop) can never be taken, and a listed name that never prints would not fail either, so "both directions" does not hold. This is generality without an instance: the exemption has no member and the gate does not need one to pass.
**Fix:** Delete the map and its branch. Re-add it with its first real member and a test of the listed-but-absent case.

### IN-99: `stryker.devtools-ui.mjs` and its DoD row still tolerate patterns that match no file, after every named file exists

**Category:** necessity
**File:** `stryker.devtools-ui.mjs:16-18` and `spec/process/definitions-of-done.md:50,310` ("as they land")
**Issue:** The header says a pattern matching no file "is not an error" because the modules "arrive with the plans that write them". All seven `mutate` entries now match files (`state/`, `lens/`, `styles/`, `Mount.ts`, `Options.ts`, `Preferences.ts`, `ToggleKey.ts`). The tolerance is now only a way for a mistyped path to pass with fewer mutants than intended.
**Fix:** Drop the sentence and the "as they land" wording. If a guard is wanted, have `check-dod-table.mjs` fail when a `mutate` pattern resolves to no file.

### IN-100: Documentation lags the plain-page example and `effect-ui-imports` widening

**Files:** `CONTRIBUTING.md:64-66,94-95`, `scripts/check-house-style.mjs:143-146`, `AGENTS.md:1048`
**Issue:**
- Step 17 (plain-page) drives Chromium too. CONTRIBUTING lists only steps 15 and 16 under Playwright and has no "Where to look" row for it.
- The `check-house-style.mjs` header lists the examples exercised by 15 and 16 only.
- The `effect-ui-imports` rule now covers five sibling packages (`devtools` added at `check-house-style.mjs:4739`), but AGENTS.md section 13a still says `packages/{core,http,react,testing}/src`.

**Fix:** Edit all three in the same change as WR-91.

### IN-101: The Effect UI example's whole-server decision stream is guarded by a permission any visitor can obtain

**File:** `examples/effect-ui-newsroom/src/domain/users.ts` (editor persona gets `devtools:read`) with `src/server/app.ts` (`devtoolsRoutes(readDevtools, canReadDevtools, log)`) and `test/devtools-routes.test.ts`
**Issue:** The personas are an unsigned selector, as the file comment says. `POST /session {"user":"editor"}` gives a visitor `devtools:read`, and `/__decisions` and its backlog then serve every recorded decision, including other subjects' ids and resources. This is a demo, and the test correctly pins the 403 for the other personas. People copy examples, though, and the permission is presented as the protection.
**Fix:** One sentence in `src/domain/devtools.ts` (or the example README) saying the guard is only as strong as the session, and that a real app puts authentication in front of `/__decisions`.

---

_Reviewed: 2026-12-06_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

---

_Reviewer: gsd-code-reviewer (four parallel groups), merged by the orchestrator_
