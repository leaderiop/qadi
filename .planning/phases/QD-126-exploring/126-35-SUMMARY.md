---
phase: QD-126-exploring
plan: 35
subsystem: documentation
tags: [readme, website, changesets, upgrade-guide, re-verification, devtools, sandbox, who-can]

requires:
  - phase: QD-126-exploring
    provides: the matrix, who-can, faults, the sandbox and view-as as built (plans 02 to 34), the spec and the six changesets as earlier plans wrote them
provides:
  - "READMEs of @qadi/devtools, @qadi/devtools-ui, @qadi/react, @qadi/effect-ui and @qadi/http, and the website pages for devtools, devtools-ui, effect-ui and http, describe the phase as built with compiled examples"
  - "Six changesets, minor each, with a Breaking paragraph and an Upgrade line per breaking change"
  - "The 0.13 upgrade guide holds one section per breaking change, including the Sandbox tab, the banner and the #sandbox condition"
  - "A re-verification record: every file this phase changed that a phase 120 to 125 SUMMARY names as a key file, with its earlier tests, exit and covering plan"
affects: [126-36, release]

actuals:
  tokens: 17100
  tasks: 3
  commits: 2
plan_head_before: 3c7d0c414cd3f1affead4e765ca8bbdc8c6949e5
plan_head_after: 6cbbd5bd1117745b09178d5a201f5fae88ebd95e

tech-stack:
  added: []
  patterns:
    - "A doc-example scratch config emits no declarations, because an example is never emitted"
    - "One upgrade-guide section per breaking changeset paragraph"

key-files:
  created: []
  modified:
    - packages/devtools/README.md
    - packages/devtools-ui/README.md
    - packages/react/README.md
    - packages/effect-ui/README.md
    - packages/http/README.md
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - apps/website/src/content/docs/docs/packages/effect-ui.md
    - apps/website/src/content/docs/docs/packages/http.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - .changeset/devtools-exploring.md
    - .changeset/devtools-ui-exploring.md
    - .changeset/react-sandbox-seam.md
    - .changeset/effect-ui-sandbox-seam.md
    - scripts/lib/extract-code-fences.mjs

key-decisions:
  - "The doc-example scratch tsconfig sets declaration false (Rule 3): TS2883 fired on every effect-ui example once plan 24 made @qadi/effect-ui a linked optional peer of @qadi/devtools-ui, and an example is never emitted"
  - "The guide's one 'the dock model gains the matrix' section is split into matrix, who-can, faults and lane sections so each breaking changeset paragraph has its own section"
  - "The Sandbox tab is marked Breaking in both the devtools (TabId) and devtools-ui (tab count) changesets, because D-30 lists TabId gaining sandbox as breaking"
  - "No test path needed adding to spec/traceability.md: every test file a phase 126 plan created is already in a row, and the files it lacks are helpers (support/, fixtures, dock.ts)"

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]

coverage:
  - id: D1
    description: "The five package READMEs and the four website pages describe the matrix, who-can and its grant, port faults, the sandbox and view-as as built, with every typescript fence compiling"
    requirement: DVEXR-01
    verification:
      - kind: automated
        ref: "pnpm spec:examples (177 blocks compile); pnpm spec:website-examples (151 blocks compile)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Six changesets exist, minor each, each breaking change with a Breaking paragraph and an Upgrade line"
    requirement: DVEXR-02
    verification:
      - kind: automated
        ref: "pnpm exec changeset status; for f in the six: test -f && grep -q ': minor'"
        status: pass
    human_judgment: false
  - id: D3
    description: "The upgrade guide's 0.13 sections cover every breaking changeset paragraph, one section each, and nothing is released"
    requirement: DVEXR-03
    verification:
      - kind: automated
        ref: "pnpm website (47 pages); git diff base -- packages/*/package.json has no added version line"
        status: pass
    human_judgment: true
    rationale: "That each guide section states the same change as its changeset paragraph is a reading, recorded as the pair list below"
  - id: D4
    description: "Phases 120 to 125 re-verified for every file this phase changed that one of their SUMMARYs names as a key file"
    requirement: DVEXR-04
    verification:
      - kind: unit
        ref: "pnpm vitest run --maxWorkers=6 (626 files passed, 3 skipped, 12785 tests); pnpm test:tstyche (113 files, both passes); example vitests (16 + 10 files); bash spec/scripts/verify-traceability.sh --strict (21 pass, 0 fail)"
        status: pass
      - kind: e2e
        ref: "plain-page playwright 45 passed; effect-ui-newsroom playwright 58 passed; nextjs-newsroom playwright 48 passed (throwaway 3299/3298 config)"
        status: pass
      - kind: integration
        ref: "node scripts/check-package-install.mjs (gate 14, exit 0)"
        status: pass
    human_judgment: false

duration: 32min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 35: READMEs, changesets and upgrade notes verified, and the earlier phases re-verified Summary

**The five packages' READMEs and four website pages now describe the matrix, who-can, faults and the development-only sandbox with compiled examples, the six minor changesets and the 0.13 upgrade guide agree one section per breaking paragraph, and phases 120 to 125 re-ran green over all 146 files this phase touched that they name as key files.**

## Performance

- **Duration:** 32 min
- **Started:** 2026-12-10T14:41:00Z
- **Completed:** 2026-12-10T15:13:00Z
- **Tasks:** 3
- **Files modified:** 15 (plus this SUMMARY)

## Accomplishments

- `@qadi/devtools` README and page: the who-can grant (the server's `whoCan` option, `/__who-can`) and an "Exploring access" section with a compiled example each for `accessMatrix`, `whoCan`, the port faults (`PortFault`, `applyFaults`, `faultsText`) and the sandbox's holds (`listHolds`, `candidateSubjectOf`).
- `@qadi/devtools-ui` README and page: an "Exploring access" section (Access, faults, Sandbox, the banner, view-as, the `#sandbox` condition, nothing persisted, the React and Effect UI differences) with a compiled mount using `subjects`; the dock is eleven tabs; the website options table gains `testExport` and `subjects` and reads seventeen.
- `@qadi/react` README: `ProvidedDevtoolsFeed` lists `sandbox` and a "sandbox seam" section; `@qadi/effect-ui` README and page: `sandboxSeamOf` with a compiled example; `@qadi/http` README and page: a compiled `whoCanRoute` and `devtoolsRoutes({ whoCan })` example.
- Changesets: `TabId` gaining `"sandbox"` is now `**Breaking.**`, the devtools changeset names the stores (`grants`, `matrix`, `whoCan`, `faults`, `sandboxLane`), the two removed names and `rawRecordJson`'s wider parameter, the devtools-ui Sandbox tab is `**Breaking.**` (tab count), and the effect-ui and react changesets state the seam members (`ownKey`, its absence in React).
- Upgrade guide: the matrix, who-can, faults and lane paragraphs are four sections (each with a compiled example), the Sandbox tab, the banner and the `#sandbox` condition is a new section, and the older `Record<TabId, string>` example gained its `sandbox` row.
- Re-verification: the whole vitest suite, tstyche in both passes, both example vitest suites, all three browser suites, gate 14 and strict traceability are green.

## Task Commits

1. **Task 1: package pages (tracer)** - `7d7c7c021` (docs)
2. **Task 2: changesets and the upgrade guide** - `6cbbd5bd1` (docs)
3. **Task 3: re-verification** - no source change: every check passed and `spec/traceability.md` needed no row. This SUMMARY holds the record.

**Plan metadata:** the commit that adds this file (docs: complete plan)

The tracer gate: Task 1's `<verify>` (`pnpm spec:examples && pnpm spec:website-examples`) was re-run end to end after the pages were written, and passed (`177` and `151` blocks), before Task 2.

## Changeset and guide pairs (Task 2)

| Changeset paragraph (`**Breaking.**`) | Guide section (`## 0.13: ...`) |
| ------------------------------------- | ------------------------------ |
| core: `EvaluationShadowing` is `"none" \| "sealed"` | a sealed evaluation also seals metrics, spans and log lines |
| http: `DevtoolsRoute` gains `"whoCan"`, `whoCanRoute` | who-can has its own grant route |
| devtools: one `Grant` replaces `RemediesGrant` and `fetchRemediesGrant` | one grant concept replaces the remedies grant |
| devtools: the dock model gains the matrix (`matrix`, `subjects`, `TabId` `"access"`) | the dock model gains the matrix |
| devtools: the dock model gains who-can | the dock model gains who-can |
| devtools: the dock model gains port faults | the dock model gains port faults |
| devtools: the dock model gains the sandbox's lane | the dock model gains the sandbox's lane |
| devtools: `TabId` gains `"sandbox"`, `dockText.sandbox` | the Sandbox tab, the banner and the `#sandbox` condition |
| devtools-ui: the Access tab and `subjects` (seventeenth option) | the dock's Access tab and the subjects option |
| devtools-ui: the Sandbox tab (eleven tabs), banner, `@qadi/effect-ui` optional peer | the Sandbox tab, the banner and the `#sandbox` condition (shared with the row above, one change from two packages) |

The react and effect-ui changesets carry no `**Breaking.**` paragraph (D-30: the internal `#sandbox` condition and one new export), so they need no section of their own; the Sandbox section states both seams. No guide section names an absent change.

No `version` line was added to any `packages/*/package.json` since the phase base, and no `changeset version`, `changeset publish` or publish command was run (`pnpm exec changeset status` is read-only).

## Re-verification (Task 3)

Method. The key files are the `key-files` lists of every SUMMARY in `.planning/phases/QD-120-*` to `QD-125-*`; files changed since `126-01-base.sha` (`183bb8d9f`) that are code (packages, examples, scripts, features) and named by one of them are the 146 rows below (docs, spec and the website are covered by the example gates and `pnpm website`). "Earlier tests re-run" counts the earlier phase's own test files in the same package that name the module (a test file lists itself); where a file has none, it is covered by the whole suite, by tstyche, by its example's browser suite or by its own gate, as the column says. The exits come from these runs, all on this tree:

| Run | Result |
| --- | ------ |
| `pnpm vitest run --maxWorkers=6` | exit 0: 626 files passed, 3 skipped (the generated goldens `erased-resource-field`, `reduced-resource-field`, `unseeded-grants`, skipped by their own text since before the base), 12785 tests |
| `pnpm test:tstyche` | exit 0: 113 files in both passes (tstyche tsconfig, then `tsconfig.test.json`) |
| `examples/effect-ui-newsroom` `pnpm test`, `examples/nextjs-newsroom` `pnpm test` | exit 0: 16 files / 92 tests, 10 files / 62 tests |
| plain page: build, bundle sentinel, `playwright test` (port 3231) | exit 0: 45 passed |
| Effect UI newsroom: `build:e2e`, `build:dev`, sentinel, `playwright test` (3221/3222, both free) | exit 0: 58 passed |
| Next newsroom: `next build`, then `playwright test` from the throwaway `playwright.3299.config.ts` (3299/3298), deleted in the same command | exit 0: 48 passed |
| `node scripts/check-package-install.mjs` (gate 14) | exit 0: 11 packages pack, resolve and authorize |
| `bash spec/scripts/verify-traceability.sh --strict` | exit 0: 21 pass, 0 fail, 0 skip |
| `pnpm spec:examples`, `pnpm spec:website-examples`, `pnpm website`, `node scripts/check-house-style.mjs` | exit 0 |

Nothing failed, so no run was repeated. `spec/traceability.md` is unchanged: every test file a phase 126 plan created is already in a row (the 17 files it lacks are helpers: `test/support/*`, `matrixFixtures.ts`, `onlyRemedies.ts`, `onlyWhoCan.ts`, `evaluationRuns.ts`, `CountingRoute.ts`, `e2e/dev/dock.ts`), and no row still says "not yet written".

Phase 125 was re-verified without touching `.planning/phases/QD-125-policy-work/` (its tests are among the rows: phases column `125`).

Covering plans are the plans of this phase whose commits touched the file (`(126-NN)` in the commit subject); the owner-approved expectation changes the earlier phases' tests took in this phase are recorded in those plans' own SUMMARYs, section "Owner-approved expectation changes": plan 03 (item 1, core seal tests), plan 04 (items 1 and 5: the 19 goldens, `runners.ts`, `SimulationSource.test.ts`, `PinExport.test.ts`, the four span-count tests), plan 06 and plan 07 (item 2, grants store names; item 8, `Preset.test.ts`), plans 09, 11, 17 and 20 (items 3 and 8, the four agreement members), plans 10, 12, 18 and 20 (item 3, store-name pins), plans 13 and 25 (item 3, ten then eleven tabs), plan 16 (item 8, `RunAnnouncements`), plans 22 and 23 (items 4, 6 and 8), plan 27 (item 10, the side dock's banner offset). No earlier-phase expectation changed in this plan.

### The 146 rows

| File | Phases | Earlier tests re-run | Exit | Covering 126 plans |
| --- | --- | --- | --- | --- |
| `examples/effect-ui-newsroom/README.md` | 122,123,124,125 | doc examples | 0 | 32 |
| `examples/effect-ui-newsroom/e2e/devtools.spec.ts` | 122,123,124 | 1 e2e | 0 | 32 |
| `examples/effect-ui-newsroom/src/client/devtools.ts` | 122,123,125 | 1 vitest, 2 e2e | 0 | 32 |
| `examples/effect-ui-newsroom/src/domain/devtools.ts` | 122,124 | 1 vitest, 3 e2e | 0 | 32 |
| `examples/effect-ui-newsroom/src/domain/users.ts` | 122,124 | 3 vitest, 4 e2e | 0 | 32 |
| `examples/effect-ui-newsroom/src/server/app.ts` | 122,123,124 | 3 vitest, 3 e2e | 0 | 32 |
| `examples/effect-ui-newsroom/test/devtools-routes.test.ts` | 122,123,124 | 1 vitest | 0 | 32 |
| `examples/nextjs-newsroom/README.md` | 122,123,124 | 1 e2e | 0 | 33 |
| `examples/nextjs-newsroom/e2e/production.spec.ts` | 123 | 1 e2e | 0 | 33 |
| `examples/nextjs-newsroom/src/ui/Shell.tsx` | 123 | 1 vitest, 1 e2e | 0 | 33 |
| `examples/plain-page/README.md` | 122,123,124,125 | doc examples | 0 | 13,31 |
| `examples/plain-page/e2e/a11y.spec.ts` | 122,123,124 | 1 e2e | 0 | 13,25 |
| `examples/plain-page/e2e/dock.ts` | 122,123 | full suite | 0 | 31 |
| `examples/plain-page/e2e/isolation.spec.ts` | 122,123,124,125 | 1 e2e | 0 | 13,25 |
| `examples/plain-page/e2e/production.spec.ts` | 123 | 1 e2e | 0 | 31 |
| `examples/plain-page/src/main.ts` | 122,123 | full suite | 0 | 31 |
| `examples/plain-page/vite.config.ts` | 122,123 | suite build | 0 | 31 |
| `packages/devtools-ui/README.md` | 122,123,124,125 | doc examples | 0 | 13,35 |
| `packages/devtools-ui/package.json` | 122,123,124 | 3 vitest | 0 | 21,24 |
| `packages/devtools-ui/src/IslandOptions.ts` | 124 | full suite | 0 | 24 |
| `packages/devtools-ui/src/Mount.ts` | 122,123,124,125 | 38 vitest, 1 tstyche | 0 | 07,24,25,26,28,32 |
| `packages/devtools-ui/src/MountDevtools.ts` | 123,124 | 7 vitest, 1 tstyche | 0 | 24 |
| `packages/devtools-ui/src/Options.ts` | 122,123,125 | 12 vitest, 1 tstyche | 0 | 13 |
| `packages/devtools-ui/src/dock/Log.tsx` | 124 | 15 vitest | 0 | 27 |
| `packages/devtools-ui/src/dock/Popover.tsx` | 124,125 | 1 vitest | 0 | 26,27 |
| `packages/devtools-ui/src/dock/Renderer.tsx` | 123,124,125 | 3 vitest | 0 | 25,26,27 |
| `packages/devtools-ui/src/dock/Shell.tsx` | 122,124,125 | 4 vitest, 1 tstyche | 0 | 13,14,19,25,27,28 |
| `packages/devtools-ui/src/dock/panels/DiffPanel.tsx` | 125 | full suite | 0 | 07 |
| `packages/devtools-ui/src/dock/panels/Inspector.tsx` | 124,125 | 16 vitest | 0 | 27 |
| `packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx` | 124 | full suite | 0 | 27 |
| `packages/devtools-ui/src/dock/panels/Simulator.tsx` | 125 | 8 vitest | 0 | 15,16,19 |
| `packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx` | 124 | full suite | 0 | 16 |
| `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts` | 122,123,124,125 | 3 vitest | 0 | 13,24 |
| `packages/devtools-ui/src/lens/Driver.ts` | 122 | 2 vitest | 0 | 26 |
| `packages/devtools-ui/src/lens/Geometry.ts` | 122 | 4 vitest | 0 | 26 |
| `packages/devtools-ui/src/react/QadiDevtools.tsx` | 122,123 | 3 vitest, 1 tstyche | 0 | 24 |
| `packages/devtools-ui/src/state/InspectorView.ts` | 124,125 | 2 vitest | 0 | 27 |
| `packages/devtools-ui/src/state/StatusStrip.ts` | 122,124,125 | 1 vitest | 0 | 19,25 |
| `packages/devtools-ui/src/state/StopCard.ts` | 124,125 | full suite | 0 | 13,25 |
| `packages/devtools-ui/src/state/Tabs.ts` | 122,124,125 | 2 vitest | 0 | 13,25 |
| `packages/devtools-ui/src/state/WhyNotView.ts` | 124 | 2 vitest | 0 | 16 |
| `packages/devtools-ui/src/styles/Stylesheet.ts` | 122,124,125 | 14 vitest | 0 | 14,15,16,19,25,26,27,29 |
| `packages/devtools-ui/test/Mount.test.ts` | 122,123,125 | 1 vitest | 0 | 07,13 |
| `packages/devtools-ui/test/Options.test.ts` | 122,123,125 | 1 vitest | 0 | 13 |
| `packages/devtools-ui/test/Preset.remedies.test.ts` | 124 | 1 vitest | 0 | 07 |
| `packages/devtools-ui/test/Preset.test.ts` | 123 | 1 vitest | 0 | 07 |
| `packages/devtools-ui/test/dock/DiffGrant.test.ts` | 125 | 1 vitest | 0 | 07 |
| `packages/devtools-ui/test/dock/Popover.test.ts` | 124,125 | 1 vitest | 0 | 07,27 |
| `packages/devtools-ui/test/dock/RemediesAbsent.test.ts` | 124 | 1 vitest | 0 | 07 |
| `packages/devtools-ui/test/dock/Shell.test.ts` | 124,125 | 1 vitest | 0 | 13,25,29 |
| `packages/devtools-ui/test/effect-ui/TimeTravel.test.ts` | 124 | 1 vitest | 0 | 30 |
| `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` | 122,123 | 1 vitest | 0 | 24 |
| `packages/devtools-ui/test/lens/Driver.test.ts` | 122 | 1 vitest | 0 | 26 |
| `packages/devtools-ui/test/lens/Geometry.test.ts` | 122 | 1 vitest | 0 | 26 |
| `packages/devtools-ui/test/react/QadiDevtools.test.tsx` | 122,123 | 1 vitest | 0 | 24 |
| `packages/devtools-ui/test/state/InspectorView.test.ts` | 124,125 | 1 vitest | 0 | 27,29 |
| `packages/devtools-ui/test/state/StatusStrip.test.ts` | 122,124 | 1 vitest | 0 | 19,25 |
| `packages/devtools-ui/test/state/Tabs.test.ts` | 122 | 1 vitest | 0 | 13,25 |
| `packages/devtools-ui/test/styles/Stylesheet.test.ts` | 122,125 | 1 vitest | 0 | 30 |
| `packages/devtools-ui/test/styles/theme.contrast.test.ts` | 122,125 | 1 vitest | 0 | 26 |
| `packages/devtools-ui/test/surface.tst.ts` | 122,123,124,125 | 1 tstyche | 0 | 13 |
| `packages/devtools-ui/tsconfig.src.json` | 122,123 | suite build | 0 | 24 |
| `packages/devtools-ui/vitest.config.ts` | 122,123,124 | suite build | 0 | 21,22,24 |
| `packages/devtools/README.md` | 120,121,122,123,124,125 | 1 vitest | 0 | 07,35 |
| `packages/devtools/src/index.ts` | 120,121,122,123,124,125 | 41 vitest, 2 tstyche | 0 | 06,10,12,18,20,22,24 |
| `packages/devtools/src/model/Coverage.ts` | 125 | 5 vitest, 1 tstyche | 0 | 30 |
| `packages/devtools/src/model/DiffQuestions.ts` | 125 | 4 vitest | 0 | 06 |
| `packages/devtools/src/model/DockModel.ts` | 121,122,123,124,125 | 20 vitest, 2 tstyche | 0 | 06,10,12,16,18,20 |
| `packages/devtools/src/model/DockSession.ts` | 121,124,125 | 3 vitest, 1 tstyche | 0 | 13,25 |
| `packages/devtools/src/model/DockText.ts` | 125 | 3 vitest, 1 tstyche | 0 | 13,14,19,25,26,27,29 |
| `packages/devtools/src/model/ExportTest.ts` | 125 | 6 vitest, 2 tstyche | 0 | 03 |
| `packages/devtools/src/model/Inspect.ts` | 120 | 1 vitest, 1 tstyche | 0 | 11 |
| `packages/devtools/src/model/ModelBounds.ts` | 121,122,124,125 | 3 vitest, 1 tstyche | 0 | 06,10,12,18,20 |
| `packages/devtools/src/model/PolicyDiff.ts` | 125 | 13 vitest, 1 tstyche | 0 | 11 |
| `packages/devtools/src/model/PolicyDiffSession.ts` | 125 | 4 vitest, 1 tstyche | 0 | 06 |
| `packages/devtools/src/model/RawRecord.ts` | 124 | 3 vitest, 1 tstyche | 0 | 27 |
| `packages/devtools/src/model/RemoteDiagnostics.ts` | 123,124 | 1 vitest, 1 tstyche | 0 | 06 |
| `packages/devtools/src/model/SimulationSession.ts` | 124 | 2 vitest, 1 tstyche | 0 | 06,15,18 |
| `packages/devtools/src/model/Verdict.ts` | 120 | 3 vitest, 1 tstyche | 0 | 30 |
| `packages/devtools/src/model/WhatIf.ts` | 124 | 1 tstyche | 0 | 17 |
| `packages/devtools/src/model/WhyNot.ts` | 124 | 8 vitest, 1 tstyche | 0 | 11 |
| `packages/devtools/src/model/WhyNotSession.ts` | 124 | 1 vitest, 1 tstyche | 0 | 06 |
| `packages/devtools/src/server/DevtoolsServer.ts` | 123,124 | 1 vitest, 1 tstyche | 0 | 05 |
| `packages/devtools/test/agreement/Agreement.test.ts` | 121,124,125 | 1 vitest | 0 | 09,11,17,20 |
| `packages/devtools/test/agreement/AgreementFeature.ts` | 121,124,125 | full suite | 0 | 09,11,17,20 |
| `packages/devtools/test/agreement/runners.ts` | 121,124,125 | full suite | 0 | 04,06,09,11,17,20 |
| `packages/devtools/test/exported/asserted-pins.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/catalog-form.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/composite-fields-obligation.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/decision-has-role.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/erased-resource-field.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/failing-port.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-acted.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-action.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-attribute.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-custom.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-not-acted.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-permission.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-relationship.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-resource-attribute.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/leaf-has-signature.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/exported/unseeded-grants.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/model/ConfigureInputs.tst.ts` | 121 | 1 tstyche | 0 | 06,10 |
| `packages/devtools/test/model/Coverage.test.ts` | 125 | 1 vitest | 0 | 30 |
| `packages/devtools/test/model/DiffQuestions.test.ts` | 125 | 1 vitest | 0 | 06 |
| `packages/devtools/test/model/DockModel.listeners.test.ts` | 121,122,124,125 | 1 vitest | 0 | 06,10,12,18,20 |
| `packages/devtools/test/model/DockModel.remedies.test.ts` | 124 | 1 vitest | 0 | 06 |
| `packages/devtools/test/model/DockModel.test.ts` | 121,122,124,125 | 1 vitest | 0 | 06,10,12,18,20 |
| `packages/devtools/test/model/DockSession.test.ts` | 121 | 1 vitest | 0 | 13,25 |
| `packages/devtools/test/model/DockText.test.ts` | 125 | 1 vitest | 0 | 13,14,19,25,26,27 |
| `packages/devtools/test/model/ExportTest.noleak.property.test.ts` | 125 | 1 vitest | 0 | 18 |
| `packages/devtools/test/model/ImpactReplay.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/model/ImpactReplaySession.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/model/Inspect.test.ts` | 120 | 1 vitest | 0 | 11 |
| `packages/devtools/test/model/ModelBounds.test.ts` | 121,122,124,125 | 1 vitest | 0 | 06,10,12,18,20 |
| `packages/devtools/test/model/PolicyDiff.property.test.ts` | 125 | 1 vitest | 0 | 06 |
| `packages/devtools/test/model/PolicyDiff.sealed.test.ts` | 125 | 1 vitest | 0 | 06 |
| `packages/devtools/test/model/PolicyDiff.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/model/PolicyDiffSession.test.ts` | 125 | 1 vitest | 0 | 06 |
| `packages/devtools/test/model/RawRecord.test.ts` | 124 | 1 vitest | 0 | 27,29 |
| `packages/devtools/test/model/ReplaySeed.test.ts` | 125 | 1 vitest | 0 | 04 |
| `packages/devtools/test/model/ReplaySeedUpgrade.test.ts` | 125 | 1 vitest | 0 | 06 |
| `packages/devtools/test/model/WhyNot.test.ts` | 124 | 1 vitest | 0 | 11 |
| `packages/devtools/test/model/WhyNotSession.test.ts` | 124 | 1 vitest | 0 | 06 |
| `packages/devtools/test/server/DevtoolsServer.test.ts` | 123,124 | 1 vitest | 0 | 05 |
| `packages/devtools/test/surface.test.ts` | 120,121,122,123,124,125 | 1 vitest | 0 | 06,10,12,18,20,22,24 |
| `packages/devtools/test/surface.tst.ts` | 120,121,122,123,124,125 | 1 tstyche | 0 | 05,06,10,12,18,20 |
| `packages/effect-ui/src/DecisionLayer.ts` | 121 | 2 vitest | 0 | 23,24 |
| `packages/http/README.md` | 120,123,124 | doc examples | 0 | 05,35 |
| `packages/http/src/DevtoolsCors.ts` | 120,124 | full suite | 0 | 05 |
| `packages/http/src/DevtoolsRouteAddress.ts` | 120,124 | full suite | 0 | 05 |
| `packages/http/src/DevtoolsRoutes.ts` | 120,124 | 2 vitest | 0 | 05 |
| `packages/http/src/index.ts` | 120,124 | 9 vitest, 1 tstyche | 0 | 05 |
| `packages/http/test/DevtoolsCors.test.ts` | 120,124 | 1 vitest | 0 | 05 |
| `packages/http/test/DevtoolsRouteAddress.test.ts` | 124 | 1 vitest | 0 | 05 |
| `packages/http/test/DevtoolsRouteAddress.tst.ts` | 120,124 | 1 tstyche | 0 | 05 |
| `packages/http/test/DevtoolsRoutes.test.ts` | 124 | 1 vitest | 0 | 05 |
| `packages/react/README.md` | 122,123 | doc examples | 0 | 35 |
| `packages/react/src/DevtoolsFeed.ts` | 121,122,123 | 2 vitest | 0 | 22 |
| `packages/react/src/QadiProvider.tsx` | 121,123 | 2 vitest | 0 | 22,24 |
| `packages/react/src/hooks.ts` | 121 | full suite | 0 | 24 |
| `packages/react/src/useGate.ts` | 121,122 | 1 vitest | 0 | 22 |
| `scripts/check-bundle-sentinel.mjs` | 123 | its gate | 0 | 21 |
| `scripts/check-house-style.mjs` | 120,121,122,123,124,125 | its gate | 0 | 13,14,15,16,19,21,24,25,26,30 |
| `scripts/check-package-install.mjs` | 120,121,122,123,124,125 | its gate (`node scripts/check-package-install.mjs`, gate 14) | 0 | 05,07,10,12,13,18,20,21,22,23,24,25,26 |
| `scripts/lib/extract-code-fences.mjs` | 122,123 | its gate | 0 | 35 |


## Decisions Made

- The doc-example scratch config sets `declaration: false` and `declarationMap: false` (Rule 3, below).
- The guide's matrix section is split four ways, so each `**Breaking.**` paragraph has its own section, as the plan's truth states.
- The website `@qadi/devtools-ui` page got the two option rows and the tab list it lacked (`testExport`, `subjects`, eleven tabs), because it said "fifteen options" and "eight tabs" beside the new sections. Phase 125's "Policy work" section is still not on that page; it was never there and is outside this plan.
- `@qadi/react`'s website pages gain nothing: none lists the feed's members, as the plan's flagged assumption said; the README, which does, gains `sandbox`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `pnpm spec:website-examples` was red at HEAD: TS2883 on every effect-ui example**
- **Found during:** Task 1 (the verify command)
- **Issue:** since plan 24 linked `@qadi/effect-ui` into `packages/devtools-ui/node_modules`, TypeScript named a package-private type (`StartupRecheck`, `HydrationMarker`, `SandboxSeam`) only through that symlinked path and refused the inferred export as not portable, in `effect-ui_md_0`, `_4`, `_5`, `_6` and `_7`. It reproduced with this plan's page edits reverted.
- **Fix:** the scratch tsconfig both checkers share (`scripts/lib/extract-code-fences.mjs`) sets `declaration: false` and `declarationMap: false`; an example is never emitted, so no declaration is wanted. `spec:examples` stayed at 177 blocks.
- **Files modified:** `scripts/lib/extract-code-fences.mjs`
- **Verification:** `pnpm spec:website-examples` compiles 151 blocks; `pnpm spec:examples` compiles 177.
- **Committed in:** `7d7c7c021`

**2. [Rule 1 - Bug] The guide's `Record<TabId, string>` example lacked `sandbox`**
- **Found during:** Task 1 (the same verify command)
- **Issue:** plan 25 added `"sandbox"` to `TabId`, so the older section "the dock explains a decision, and remedies need a grant" no longer compiled.
- **Fix:** the example gains `sandbox: "Sandbox"`.
- **Files modified:** `apps/website/src/content/docs/docs/reference/upgrading.md`
- **Verification:** `pnpm spec:website-examples` compiles 151 blocks.
- **Committed in:** `6cbbd5bd1`

**3. [Rule 1 - Bug] The website `@qadi/devtools-ui` page said fifteen options and eight tabs**
- **Found during:** Task 1
- **Fix:** the options table gains `testExport` and `subjects` and reads seventeen; the tab sentence lists the eleven tabs.
- **Files modified:** `apps/website/src/content/docs/docs/packages/devtools-ui.md`
- **Committed in:** `7d7c7c021`

---

**Total deviations:** 3 auto-fixed (1 blocking, 2 bugs)
**Impact on plan:** no scope creep. The first is a gate that was already red before this plan; it was found only because this plan is the first to run `spec:website-examples`.

## Issues Encountered

- `node scripts/e2e.mjs` (the Effect UI example's runner) exits 1 with no output when run outside pnpm, because it execs a bare `playwright`; `pnpm exec playwright test` in the example directory ran the same suite (58 passed). Not changed: `pnpm check` runs it under pnpm.

## Known Stubs

None.

## Threat Flags

None: this plan adds documentation, changeset text and a scratch-config option, and no endpoint, auth path or storage.

## Authentication Gates

None.

## Owner-approved expectation changes

None in this plan. The earlier changes are listed by plan in the re-verification section above.

## Next Phase Readiness

- Plan 36 can run the final gate. Notes for it:
  - the whole `pnpm check` chain includes `pnpm spec:website-examples`, which was red before this plan and is green now;
  - the owner's carry-note about `pnpm mutation` (not re-run end to end since plan 30) still stands;
  - the website's `@qadi/devtools-ui` page still lacks phase 125's "Policy work" section (a documentation lag older than this phase, left alone).
- Never run `changeset version` or `changeset publish`: six changesets are pending, and `pnpm exec changeset status` lists every public package as a minor bump.

## Self-Check: PASSED

- Commits `7d7c7c021` and `6cbbd5bd1` are ancestors of `HEAD`.
- The five READMEs, the four pages, the four changesets and the guide exist and are tracked; `.changeset/core-sealed-evaluation.md` and `http-who-can-route.md` are unchanged from earlier plans and valid.
- Every row of the table above exited 0.

---
*Phase: QD-126-exploring*
*Completed: 2026-12-10*
