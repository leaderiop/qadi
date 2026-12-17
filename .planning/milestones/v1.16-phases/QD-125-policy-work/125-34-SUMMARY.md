---
phase: QD-125-policy-work
plan: 34
subsystem: testing
tags: [merge-gate, surface-diff, mutation, playwright, traceability]

requires:
  - phase: QD-125-policy-work
    provides: plans 01 to 33, the pre-stated surface, the examples' e2e and the as-built spec
provides:
  - "the after-phase public surface snapshot, equal to its pre-stated list (81 ADDED, 0 REMOVED, 0 CHANGED)"
  - "every step of `check` run stepwise with exit 0, the three examples' checks, the Next e2e from the throwaway 3299/3298 copy, and all nine mutation runs above their break threshold"
  - "ten test paths added to the traceability rows that lacked them"
affects: [phase 125 close-out, phase verification]

actuals:
  tokens: 70800
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns: ["the merge gate is run stepwise, never `pnpm check:pr` or `pnpm example`, so the owner's tunnel on 3211 and 3212 is never touched"]

key-files:
  created: [.planning/phases/QD-125-policy-work/125-surface-after.json]
  modified:
    - spec/traceability.md
    - packages/devtools/test/model/PolicyDiff.property.test.ts
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "The surface compare is read from captured stdout and stderr together (`2>&1`): the script reports on stderr and exits 1 on any difference, so the plan's `> file` alone would pass whatever changed."
  - "Mutation ran per configuration with `--concurrency 6` (the owner's load rule); the nine configurations, their order and their break thresholds are `pnpm mutation`'s."
  - "A load-induced timeout in a test this phase wrote is fixed with an explicit timeout (the convention `PairingOracle.property.test.ts` already follows); an unrelated pre-existing predicate-sql timeout under a load average of 245 was rerun with fewer workers, not edited."

requirements-completed: [DVPOL-01, DVPOL-02, DVPOL-03, DVPOL-04, DVPOL-05]

coverage:
  - id: D1
    description: "The public surface moved by exactly the pre-stated names for the owner-overridden replay path: 81 ADDED, 0 REMOVED, 0 CHANGED"
    requirement: "DVPOL-01"
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 125-surface-base.json 125-surface-after.json, ADDED/REMOVED/CHANGED lines diffed against 125-surface-expected.txt: empty"
        status: pass
    human_judgment: false
  - id: D2
    description: "No earlier phase's behaviour regressed in a file this phase touched, and every phase 125 test is traced"
    requirement: "DVPOL-02"
    verification:
      - kind: unit
        ref: "pnpm vitest run --maxWorkers=6 (554 files, 11,787 tests); bash spec/scripts/verify-traceability.sh --strict (21 pass, 0 fail)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The merge gate, the three examples, the Next e2e on 3299/3298 and every mutation configuration pass with the owner's tunnel untouched"
    requirement: "DVPOL-05"
    verification:
      - kind: e2e
        ref: "playwright: newsroom 44, Next 39 chromium + 5 development, plain page 35"
        status: pass
      - kind: other
        ref: "stryker run, nine configurations, each above break 80"
        status: pass
    human_judgment: false

duration: 3h 23m
completed: 2026-12-09
status: complete
plan_head_before: 2344cd8b9d490456dfe186c4c06d5f902b2376e7
plan_head_after: e8f637af4144c8f1800e66f28fd0589c595a4a3b
---

# Phase 125 Plan 34: The Phase Gate Summary

**The surface moved by exactly the 81 pre-stated names on the owner-overridden replay path, no earlier phase regressed, and every merge-gate step, the three examples' e2e (newsroom 44, Next 39 + 5, plain page 35) and all nine mutation runs pass with ports 3211 and 3212 untouched.**

## Performance

- **Duration:** 3h 23m (mutation was about two and a half hours of it)
- **Started:** 2026-12-09T10:01:39Z
- **Completed:** 2026-12-09T13:25:00Z
- **Tasks:** 3 of 3
- **Files modified:** 4 (one created)

## The spike's path

`125-25-STOP.md` does not exist; `125-25-STOP-overridden.md` does (the owner's fourth-round decision to ship the replay source as measured; `spike/verdict.json` stays `stops` and was not edited). The compare therefore used the full `125-surface-expected.txt` (81 lines), not `125-surface-expected-stopped.txt`. Neither expected file was edited: `git diff --quiet HEAD -- <both>` exits 0.

## Task 1: the surface diff

`pnpm build` exit 0; `surface-diff.mjs snapshot` wrote 1,298 exports over 15 entries (the base held 1,217; 1,217 + 81 = 1,298). The compare, captured with `2>&1`, reports `81 difference(s)`: **81 ADDED, 0 REMOVED, 0 CHANGED**, no kind change, and `diff <(sorted ADDED/REMOVED/CHANGED of the compare) <(the same of 125-surface-expected.txt)` is empty. The compare itself exits 1 by design whenever any difference exists.

## Task 2: earlier phases' files this phase changed

`git diff --name-only aebb04331 HEAD` (planning files excluded) holds 205 files; 75 of them are key files of a phase 120 to 124 SUMMARY. `pnpm vitest run --maxWorkers=6` ran the whole suite (554 files, 11,787 tests, 2 skipped, exit 0); `pnpm test:tstyche`, `pnpm test:bdd`, both example e2e suites and the spec gates cover the non-vitest rows. Every row passed. "Group" is the owner-approval group of 125-CONTEXT `<specifics>`: 1 the tab list and the explorer's `Diff` view, 2 new stores, bounds and agreement members, 3 sixteen mount options, 4 a second island storage key, 5 the Inspector's `Test` sub-view, 6 the `Tree | JSON | Diff` segment.

| File | Earlier phase's tests re-run | Exit | Covering phase-125 plan (owner-approval group) |
| ---- | ---- | ---- | ---- |
| `examples/effect-ui-newsroom/README.md` | newsroom e2e (44) and vitest | 0 | 31 (none: additive) |
| `examples/effect-ui-newsroom/src/client/devtools.ts` | newsroom e2e (44) and vitest | 0 | 31 (none: additive) |
| `examples/plain-page/README.md` | plain-page e2e (35) | 0 | 08, 23 (group 1) |
| `examples/plain-page/e2e/a11y.spec.ts` | plain-page e2e (35) | 0 | 08 (group 1) |
| `examples/plain-page/e2e/isolation.spec.ts` | plain-page e2e (35) | 0 | 08, 23 (group 1, 5) |
| `packages/devtools-ui/README.md` | `spec:examples`, `spec:api` | 0 | 13, 33 (group 3) |
| `packages/devtools-ui/src/Mount.ts` | `Mount.test.ts`, `effect-ui/DevtoolsMount.test.ts`, `effect-ui/Mount.canary.test.ts` | 0 | 07, 13 (group 4) |
| `packages/devtools-ui/src/Options.ts` | `Options.test.ts` | 0 | 13 (group 3) |
| `packages/devtools-ui/src/Preferences.ts` | `Preferences.test.ts` | 0 | 07 (group 4) |
| `packages/devtools-ui/src/dock/Popover.tsx` | `dock/Popover.test.ts` | 0 | 09 (round three (7)) |
| `packages/devtools-ui/src/dock/Renderer.tsx` | the `devtools-ui` project's suite | 0 | 09, 13 (none: additive) |
| `packages/devtools-ui/src/dock/Shell.tsx` | `state/Shell.test.ts`, `state/Shell.property.test.ts`, `dock/Shell.test.ts` and more | 0 | 08, 09, 13, 20, 23 (group 1, 6) |
| `packages/devtools-ui/src/dock/panels/Inspector.tsx` | `ported/Inspector.test.ts`, `state/InspectorView.test.ts`, `dock/InspectorViews.test.ts` | 0 | 09, 13 (group 5) |
| `packages/devtools-ui/src/dock/panels/PolicyTree.tsx` | the `devtools-ui` project's suite | 0 | 23 (group 6) |
| `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts` | `effect-ui/DevtoolsMount.test.ts` | 0 | 13 (none: additive) |
| `packages/devtools-ui/src/mount/Eager.ts` | the `devtools-ui` project's suite | 0 | 07 (none: additive) |
| `packages/devtools-ui/src/state/InspectorView.ts` | `state/InspectorView.test.ts`, `dock/InspectorViews.test.ts` | 0 | 13 (group 5) |
| `packages/devtools-ui/src/state/StatusStrip.ts` | `state/StatusStrip.test.ts` | 0 | 08 (group 1) |
| `packages/devtools-ui/src/state/StopCard.ts` | `state/StopCard.test.ts`, `dock/StopCardStyles.test.ts`, `dock/StopCard.test.ts` | 0 | 08 (group 1) |
| `packages/devtools-ui/src/state/Tabs.ts` | `state/Tabs.test.ts` | 0 | 08 (group 1) |
| `packages/devtools-ui/src/styles/Stylesheet.ts` | `styles/Stylesheet.test.ts` | 0 | 08, 09, 13, 20, 23, 29 (group 1, 5, 6) |
| `packages/devtools-ui/test/Mount.test.ts` | `Mount.test.ts` in the `devtools-ui` project | 0 | 07 (group 4) |
| `packages/devtools-ui/test/OnDemand.test.ts` | `OnDemand.test.ts` in the `devtools-ui` project | 0 | 07 (none: additive) |
| `packages/devtools-ui/test/Options.test.ts` | `Options.test.ts` in the `devtools-ui` project | 0 | 13 (group 3) |
| `packages/devtools-ui/test/Preferences.test.ts` | `Preferences.test.ts` in the `devtools-ui` project | 0 | 07 (group 4) |
| `packages/devtools-ui/test/SubjectRebuild.test.ts` | `SubjectRebuild.test.ts` in the `devtools-ui` project | 0 | 07 (none: additive) |
| `packages/devtools-ui/test/dock/InspectorViews.test.ts` | `dock/InspectorViews.test.ts` in the `devtools-ui` project | 0 | 09, 13 (group 5) |
| `packages/devtools-ui/test/dock/Popover.test.ts` | `dock/Popover.test.ts` in the `devtools-ui` project | 0 | 09 (round three (7)) |
| `packages/devtools-ui/test/dock/Shell.test.ts` | `dock/Shell.test.ts` in the `devtools-ui` project | 0 | 08, 13 (group 1) |
| `packages/devtools-ui/test/state/InspectorView.test.ts` | `state/InspectorView.test.ts` in the `devtools-ui` project | 0 | 13 (group 5) |
| `packages/devtools-ui/test/state/StatusStrip.test.ts` | `state/StatusStrip.test.ts` in the `devtools-ui` project | 0 | 08 (group 1) |
| `packages/devtools-ui/test/state/Tabs.test.ts` | `state/Tabs.test.ts` in the `devtools-ui` project | 0 | 08 (group 1) |
| `packages/devtools-ui/test/styles/Stylesheet.test.ts` | `styles/Stylesheet.test.ts` in the `devtools-ui` project | 0 | 07, 08, 20, 23, 29 (group 5, 6) |
| `packages/devtools-ui/test/styles/theme.contrast.test.ts` | `styles/theme.contrast.test.ts` in the `devtools-ui` project | 0 | 08, 23 (group 6) |
| `packages/devtools-ui/test/support/lensPage.ts` | the `devtools-ui` project's suite | 0 | 07 (none: additive) |
| `packages/devtools-ui/test/support/mountDock.ts` | the `devtools-ui` project's suite | 0 | 07 (none: additive) |
| `packages/devtools-ui/test/surface.tst.ts` | `pnpm test:tstyche` | 0 | 13 (group 3) |
| `packages/devtools/README.md` | `spec:examples`, `spec:api` | 0 | 33 (none: additive) |
| `packages/devtools/src/index.ts` | the `devtools` project's suite | 0 | 05, 12, 19, 22, 28 (none: additive) |
| `packages/devtools/src/model/DockModel.ts` | `model/DockModel.diff.test.ts`, `model/DockModel.listeners.test.ts`, `model/DockModel.test.ts` and more | 0 | 06, 19, 21, 27 (group 2) |
| `packages/devtools/src/model/DockSession.ts` | `model/DockSession.test.ts` | 0 | 08 (group 1) |
| `packages/devtools/src/model/ExplorerSession.ts` | `model/ExplorerSession.test.ts`, `model/ExplorerSessionRefusal.test.ts` | 0 | 19 (group 1) |
| `packages/devtools/src/model/ModelBounds.ts` | `model/ModelBounds.test.ts` | 0 | 06, 19, 21, 27 (group 2) |
| `packages/devtools/src/model/TimelineDiff.ts` | `model/TimelineDiff.test.ts`, `model/TimelineDiffText.test.ts` | 0 | 15 (none: additive) |
| `packages/devtools/src/model/TimelineDiffText.ts` | `model/TimelineDiffText.test.ts` | 0 | 27 (none: additive) |
| `packages/devtools/src/model/TimelineFeed.ts` | `model/TimelineFeed.stop.test.ts`, `model/TimelineFeed.test.ts`, `model/TimelineFeed.frames.test.ts` and more | 0 | 21 (group 2) |
| `packages/devtools/test/agreement/Agreement.test.ts` | `agreement/Agreement.test.ts` in the `devtools` project | 0 | 06, 12, 17, 27, 28 (group 2) |
| `packages/devtools/test/agreement/AgreementFeature.ts` | the `devtools` project's suite | 0 | 06, 12, 17, 27 (group 2) |
| `packages/devtools/test/agreement/runners.ts` | the `devtools` project's suite | 0 | 06, 12, 17, 27, 28 (group 2) |
| `packages/devtools/test/helpers.ts` | the `devtools` project's suite | 0 | 10 (none: additive) |
| `packages/devtools/test/model/DockModel.listeners.test.ts` | `model/DockModel.listeners.test.ts` in the `devtools` project | 0 | 06, 19, 21, 27 (group 2) |
| `packages/devtools/test/model/DockModel.test.ts` | `model/DockModel.test.ts` in the `devtools` project | 0 | 06, 08, 19, 21, 27 (group 2) |
| `packages/devtools/test/model/DockSession.test.ts` | `model/DockSession.test.ts` in the `devtools` project | 0 | 08 (group 1) |
| `packages/devtools/test/model/ModelBounds.test.ts` | `model/ModelBounds.test.ts` in the `devtools` project | 0 | 06, 19, 21, 27 (group 2) |
| `packages/devtools/test/surface.test.ts` | `surface.test.ts` in the `devtools` project | 0 | 05, 12, 19, 22, 28 (group 2) |
| `packages/devtools/test/surface.tst.ts` | `pnpm test:tstyche` | 0 | 05, 06, 12, 19, 21, 22, 27, 28 (group 1, 2) |
| `scripts/check-house-style.mjs` | `pnpm lint` (house-style gate) | 0 | 11 (none: additive) |
| `scripts/check-package-install.mjs` | `pnpm spec:package` (gate 14) | 0 | 08, 28, 30 (group 1) |
| `spec/README.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 01, 02, 32 |
| `spec/behaviors/28-devtools-screens.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 32 |
| `spec/behaviors/36-devtools-island.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 32 |
| `spec/behaviors/37-devtools-presets.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 32 |
| `spec/behaviors/38-devtools-explaining.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 02, 32 |
| `spec/behaviors/index.yaml` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 02 |
| `spec/decisions/241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 02 |
| `spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 02 |
| `spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 02 |
| `spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 02 |
| `spec/decisions/index.yaml` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 01 |
| `spec/devtools-spec/01-shell.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 32 |
| `spec/devtools-spec/02-screens.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 32 |
| `spec/devtools-spec/README.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 32 |
| `spec/invariants.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 02, 25, 32 |
| `spec/overview.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 05, 12, 19, 20, 22, 28, 32 |
| `spec/traceability.md` | `verify-traceability --strict`, `spec:gates`, `spec:claims`, `spec:api` | 0 | 01, 02, 25, 32 |

Ten phase 125 test files had no traceability row naming them (the nine exported leaf, role and named-pin goldens and `arbitraries.test.ts`); BEH-QD-1001 and BEH-QD-1004 now name them (`54b44458f`, traceability 1.479, CCR-QD-564). `verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0.

## Task 3: every merge-gate step (stepwise, never `pnpm check:pr` or `pnpm example`)

`check`'s steps in `package.json` order, each through `bash -c`, `pnpm example` and `pnpm mutation` removed from the loop:

| # | Step | Exit | Note |
| - | ---- | ---- | ---- |
| 1 | `pnpm typecheck` | 0 | |
| 2 | `pnpm lint` | 0 | |
| 3 | `pnpm circular` | 0 | |
| 4 | `pnpm test:tstyche` | 0 | |
| 5 | `pnpm coverage` | 1, 1, then 0 | see Deviations 2 and 3; the passing run is `pnpm coverage --maxWorkers=6`: statements 98.85%, branches 96.41%, functions 98.69%, lines 99.36% |
| 6 | `pnpm test:bdd` | 0 | |
| 7 | `pnpm spec:examples` | 0 | |
| 8 | `pnpm spec:verify:strict` | 0 | |
| 9 | `pnpm spec:gates` | 0 | |
| 10 | `pnpm spec:claims` | 0 | |
| 11 | `pnpm spec:api` | 0 | |
| 12 | `pnpm spec:package` (gate 14) | 0 | |
| 13 | `pnpm example`, replaced by the three examples' own checks | - | below |
| 14 | `pnpm mutation` | 0 | run last, alone; below |
| 15 | `pnpm spec:website-examples` | 1, then 0 | see Deviation 4 |
| 16 | `pnpm website` | 0 | |
| 17 | `pnpm spec:publish` | 0 | |
| 18 | `pnpm bench:self-test` | 0 | |
| 19 | `pnpm surface:self-test` | 0 | |
| 20 | `pnpm bench:criteria:self-test` | 0 | |

After the two fixes, `pnpm typecheck`, `pnpm lint` and `pnpm circular` were re-run: all exit 0.

**Examples (in place of `pnpm example`):**

| Step | Exit | Count |
| ---- | ---- | ----- |
| `pnpm --filter @qadi/example-effect-ui check` (typecheck, vitest, both builds, bundle sentinel, `scripts/e2e.mjs` on 3221/3222) | 0 | 85 unit tests; newsroom e2e 44 passed |
| `pnpm --filter @qadi/example-plain-page check` (typecheck, build, bundle sentinel, playwright on 3231) | 0 | 35 passed |
| Next: `pnpm typecheck` | 0 | |
| Next: `pnpm exec vitest run --maxWorkers=6` | 0 | 59 tests, 9 files |
| Next: `pnpm build` | 0 | |
| Next: e2e `--project chromium` from the untracked `playwright.3299.config.ts` (3211 to 3299, 3212 to 3298) | 0 | 39 passed |
| Next: e2e `--project development`, same copy | 0 | 5 passed |

The copy was deleted by the same script whatever the exits; `ls examples/nextjs-newsroom/playwright*` shows only the committed `playwright.config.ts`. 3221, 3222, 3231, 3299 and 3298 were free when each run started; **nothing was started, probed, bound or stopped on 3211 or 3212**, and no server of mine is left running. Not run: `playwright install --with-deps chromium` (the Next example's own `check` includes it; the plan's step list does not, and the browser was already installed).

**`pnpm mutation`**, each configuration of its chain in its order, `pnpm exec stryker run <config> --concurrency 6`, all exit 0 and above break 80:

| Configuration | Score |
| ------------- | ----- |
| `stryker.config.mjs` (core) | 96.08 |
| `stryker.devtools.mjs` | 92.07 |
| `stryker.predicate-sql.mjs` | 95.45 |
| `stryker.predicate-prisma.mjs` | 92.44 |
| `stryker.audit.mjs` | 98.97 |
| `stryker.http.mjs` | 92.59 |
| `stryker.react.mjs` | 98.74 |
| `stryker.effect-ui.mjs` | 94.69 |
| `stryker.devtools-ui.mjs` | 90.44 |

## Task Commits

1. **Task 1: the surface diff** - `7885d00f2` (test): `125-surface-after.json`; 81 ADDED, 0 REMOVED, 0 CHANGED.
2. **Task 2: the last traceability paths** - `54b44458f` (docs): ten test paths, traceability 1.479.
3. **Task 3: the gate, two fixes it forced** - `86a0471f5` (fix: explicit timeout on the diff's property sweeps), `e8f637af4` (fix: the upgrade guide's `TabId` table and example name `Pins`).

**Plan metadata:** the commit that adds this SUMMARY, `STATE.md` and `ROADMAP.md` (docs: complete plan). `commits: 4` is measured (`git rev-list --count 2344cd8b9..HEAD` at the SUMMARY write).

## Owner-approved expectation changes recorded for the phase

This plan changed no existing expectation. The phase's approved changes, each with the plans that made them (from their SUMMARYs):

- **Round one (2026-12-08):** (1) `Pins` tab and `ExplorerView "Diff"`: plans 08 (tab list, `Tabs`/`StopCard`/`Shell`/`DockSession` tests, plain-page `a11y.spec.ts`, `isolation.spec.ts`, README, gate-14 probe), 19 (explorer views); (2) new stores, bounds and agreement members: plans 06, 19, 21, 27 (`ModelBounds`, `DockModel`, `DockModel.listeners`, `surface.tst.ts`) and 06, 12, 17, 27 (`pins`, `exportTest`, `policyDiff`, `impactReplay`); (3) sixteen mount options: plan 13; (4) a second island storage key: plan 07.
- **Round two (2026-12-08):** (5) the Inspector's `Test` sub-view: plan 13 (and plan 23's `isolation.spec.ts` allowance for `.qd-subtabs`); (6) the `Tree | JSON | Diff` segment: plan 20 (`PolicyExplorer.test.ts`) and plan 23.
- **Round three (2026-12-09):** (7) `Popover.test.ts`'s order test expects `["Decision e1", "Open in inspector", "Pin question", "Close"]`: plan 09, commit `5995d7d28`.
- **Fourth round (2026-12-09):** the owner shipped the replay source as measured over the spike's `stops` verdict (ADR-QD-247 "Owner decision", rev 1.6; plans 26 to 29; `125-25-STOP.md` renamed `125-25-STOP-overridden.md`). Not an expectation change.
- **Autonomous fix (2026-12-09, orchestrator, commits `e04f05c89..da2dd32a5`, CCR-QD-564):** a Named pin's export resolves its name through one `policyNamed(declared, name)` in `Catalogue.ts` and writes a running test (the newsroom golden `pin-export.txt` is a running `it.effect`); a recorded diff question is built on its calibrated seed, `Weakening` carries `edit`, `Synthesised` carries `of`, and `policyDiffText.subject` is the one phrase. Counts unchanged: 21 stores, 27 bound rows, surface 81 ADDED / 0 unexpected. The full devtools and devtools-ui suites (4,562 tests) and the newsroom e2e (44) were green after it, and again here.
- **Plan-directed updates of tests written in this phase:** `PolicyDiff.property.test.ts` (created in `41c85eb36`, plan 17) gained an explicit timeout in this plan (Deviation 2).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan's surface verify passes whatever changed**
- **Found during:** Task 1
- **Issue:** `surface-diff.mjs compare` writes its report to stderr and exits 1 on any difference, so the plan's `> $T` captures nothing and the `diff` of two empty lists would pass (carry note 22, plan 05).
- **Fix:** captured `> $T 2>&1` and diffed the `ADDED`/`REMOVED`/`CHANGED` lines of that text against the expected file; counted the three kinds separately.
- **Files modified:** none. **Verification:** 81 / 0 / 0 and an empty diff.

**2. [Rule 1 - Bug] A property test of this phase timed out under coverage on a loaded host**
- **Found during:** Task 3, step 5 (`pnpm coverage`, first run)
- **Issue:** `PolicyDiff.property.test.ts` P1 (written in plan 17) took 5,177 ms against vitest's 5 s default; uncontended it takes 0.4 s, and 0.85 s under coverage alone. The host's load average was 175 to 245 (the owner's other project's tests). This is the timing flake plan 22's note anticipated.
- **Fix:** an explicit `60_000` on both of the file's tests, the convention `PairingOracle.property.test.ts` already follows; no assertion changed. tsc over `tsconfig.test.json` 0 errors.
- **Files modified:** `packages/devtools/test/model/PolicyDiff.property.test.ts`
- **Committed in:** `86a0471f5`

**3. [Not a defect of this phase] An unrelated pre-existing timeout under extreme load**
- **Found during:** Task 3, step 5 (`pnpm coverage`, second run)
- **Issue:** `packages/predicate-sql/test/EngineAgreement.test.ts` ("policies with a deny row that cannot be established agree with evaluate") hit its 30 s timeout under a load average of 245. Phase 125 touches no predicate package; the test, present at `aebb04331`, was not edited and no expectation of it moved.
- **Fix:** reran the step as `pnpm coverage --maxWorkers=6` (the owner's load rule; the same command and thresholds), which passed. Recorded here so a later reader of a red coverage run on a busy host knows the file.

**4. [Rule 1 - Bug] The upgrade guide's compiled `TabId` example no longer compiled**
- **Found during:** Task 3, step 15 (`pnpm spec:website-examples`)
- **Issue:** phase 125's `pins` tab made `Record<TabId, string>` in `apps/website/.../reference/upgrading.md` (section "0.13: the dock explains a decision, and remedies need a grant") miss `pins` (TS2741), and its `After` union omitted the tab. Introduced by plan 08's `TabId` change; no plan touched the guide.
- **Fix:** `pins: "Pins"` in the example and `"pins"` between `"simulator"` and `"questions"` in the union.
- **Files modified:** `apps/website/src/content/docs/docs/reference/upgrading.md`
- **Verification:** `check-website-doc-examples.mjs`: 134 blocks compile; `pnpm website` exit 0.
- **Committed in:** `e8f637af4`

**5. [Environment] Mutation capped at six workers**
- Stryker's default is a worker per core; on this host (load 70 to 245) the owner's rule caps vitest at six, so each configuration of `pnpm mutation`'s chain ran as `stryker run <config> --concurrency 6`. Same nine configurations, order and break thresholds; the predicate-sql config sets its own concurrency and the flag overrides it.

**Total deviations:** 3 auto-fixed (Rules 1), 2 environment notes. **Impact on plan:** none on scope; the two fixes are one test timeout and one doc table.

## Issues Encountered

None beyond the above. Carry notes for later plans or the phase close-out:

- `StructuralChange`, `NodeRequirement` and the replay types were settled in plans 19 and 28; the compare agrees, so nothing remains open on the surface.
- The review notes still open (not gate failures): `PolicyDiffSession` (76.92) and `DiffView` (77.82) per-module mutation scores below 80 (plan 30's note; the per-config scores above all clear break), the replay plan recomputed on each timeline notification (a shortcut), and `ExportTest.ts` `PORT_FAILURES` as a hand-kept table of the five port error tags.
- `.planning/WINDOWS.md`: no stub, skipped test or unrun verify was added by this plan.

## Known Stubs

None added by this plan.

## Threat Flags

None. No file this plan created introduces network, auth or schema surface.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

The phase's own gate is done: surface exact, regression rows green, merge-gate steps and mutation pass, the owner's tunnel untouched. Remaining for the close-out: the orchestrator marks DVPOL-01 to DVPOL-05 (not marked here), verifies the phase, and reviews the open notes above.

## Self-Check: PASSED

- `125-surface-after.json` exists; commits `7885d00f2`, `54b44458f`, `86a0471f5`, `e8f637af4` are ancestors of HEAD.
- `examples/nextjs-newsroom/playwright.3299.config.ts` does not exist; `125-surface-expected.txt` and `125-surface-expected-stopped.txt` are unchanged against HEAD.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
