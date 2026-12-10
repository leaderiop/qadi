---
phase: QD-126-exploring
plan: 36
subsystem: verification
tags: [final-gate, surface-compare, merge-gate, examples, mutation, website, devtools-ui]

requires:
  - phase: QD-126-exploring
    provides: plans 01 to 35, the whole built phase
provides:
  - "126-surface-after.json: the built tree's public surface, comparing equal to 126-surface-expected.txt (74 differences, 74 lines)"
  - "The website's @qadi/devtools-ui page holds the Policy work section phase 125 built (coverage, diff, replay, export, pins), ported from the package README"
  - "The repository's whole definition of done run for the phase: every step of pnpm check but pnpm example and pnpm mutation stepwise, the three examples, and the orchestrator's mutation run, all exit 0"
affects: [phase 126 close, release]

actuals:
  tokens: 6000
  tasks: 3
  commits: 2
plan_head_before: 78ac6a733a3b9302f9da235c9b2fd5ca35c3dba1
plan_head_after: af8276919f1675e43d854f0c4287c3913ac01bf5

tech-stack:
  added: []
  patterns:
    - "A final gate that is run stepwise from package.json, with the throwaway-config Next e2e, because the unmodified aggregate scripts would use the owner's tunnel ports"

key-files:
  created:
    - .planning/phases/QD-126-exploring/126-surface-after.json
  modified:
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - packages/devtools-ui/README.md

key-decisions:
  - "The website page's Policy work section is the package README's section verbatim (its one typescript fence compiles under pnpm spec:website-examples), plus the Inspector table's fifth sub-view Test and the pins storage key sentence the README already had"
  - "The README's and the page's 'Pins tab ... between Simulator and Guards' became 'between Simulator and Access': plans 25 and later put Access and Sandbox between them"

requirements-completed: [DVEXR-01, DVEXR-02, DVEXR-03, DVEXR-04]

coverage:
  - id: D1
    description: "The built tree's public surface moved by exactly the names ADR-QD-248 pre-stated: the compare's count equals the expected file's 74 lines and its sorted ADDED lines equal the expected file's, with no REMOVED, KIND or ENTRY line"
    requirement: DVEXR-01
    verification:
      - kind: command
        ref: "node scripts/surface-diff.mjs compare 126-surface-base.json 126-surface-after.json (2>&1) then the count and sorted-line equality in plan 36 Task 1"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every step of pnpm check except pnpm example and pnpm mutation passes, and the three examples pass with the owner's tunnel untouched"
    requirement: DVEXR-02
    verification:
      - kind: command
        ref: "stepwise run, logs in /private/tmp/claude-502/qadi-v116-kit/p126/gate36; every exit 0 (tables below)"
        status: pass
    human_judgment: false
  - id: D3
    description: "pnpm mutation passes: every Stryker suite at or above its break of 80 and the per-file floor check finds 34 files in 4 suites at 80 or more"
    requirement: DVEXR-03
    verification:
      - kind: command
        ref: "orchestrator's run, /private/tmp/claude-502/qadi-v116-kit/mut126/results.txt, every line rc=0 including perfile-final"
        status: pass
    human_judgment: false
  - id: D4
    description: "The website's devtools-ui page documents the Policy work tabs, pins, diff, replay, coverage and test export as phase 125 shipped them"
    requirement: DVEXR-04
    verification:
      - kind: command
        ref: "pnpm spec:website-examples (152 blocks compile) and pnpm website (47 pages)"
        status: pass
    human_judgment: false

duration: 2h 30m (about 2 hours of it waiting for the orchestrator's mutation run)
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 36: The final full gate Summary

**The phase's public surface compares equal to the 74 names ADR-QD-248 states, every merge-gate step, the three examples and the whole mutation chain pass, and the website's devtools-ui page now documents phase 125's Policy work.**

## Performance

- **Duration:** about 2 h 30 m (started 16:10, finished about 18:40, +01:00); the work itself was about 25 minutes, the rest was waiting for the orchestrator's mutation run
- **Tasks:** 3 (a docs task first, as the orchestrator's carry note directed, then the plan's 3 tasks, of which mutation was run by the orchestrator)
- **Files modified:** 3 (plus the new surface snapshot)

## Accomplishments

- **First task (docs only, carry note).** The website's `@qadi/devtools-ui` page lacked phase 125's "Policy work" section, a gap plan 35 found. It now holds the section as built: the Pins tab, where pins are kept (one key, `localStorage` or `sessionStorage` by mount, two tabs converging), what the pins key exposes, Copy as test and Export pins with the `testExport` example, the Policies tab's Diff view, Replay decisions, and Coverage. The Inspector table gained its fifth sub-view, Test, and the preferences paragraph names the second storage key. The package README stated "the eighth, between `Simulator` and `Guards`" for the Pins tab, which has been wrong since the Access and Sandbox tabs landed; both texts now say `Access`. Commit `c17495733`.
- **Task 1, the surface compare.** `pnpm build`, snapshot, compare with both streams captured: `surface-diff: 74 difference(s)`, 74 being the line count of `126-surface-expected.txt`; the sorted `ADDED`, `REMOVED`, `KIND` and `ENTRY` lines equal the expected file's. No `KIND` or `ENTRY` line, no `REMOVED` line. Plan 34's carry note asked to confirm the surface is unchanged by the Effect UI seam's `ownKey` member (the return type of `sandboxSeamOf`): it is, because the compare names only exports, and `sandboxSeamOf` is the one expected name there. Commit `af8276919`.
- **Task 2, every merge-gate step and the three examples**, below, all exit 0. Nothing was started, probed or stopped on 3211 or 3212: the Next example's e2e ran from an untracked `playwright.3299.config.ts` (3211 replaced by 3299, 3212 by 3298), run one project at a time and deleted in the same driver (`config-deleted` recorded, `ls` confirms it is absent). Ports 3221, 3222, 3231, 3298 and 3299 were free when checked before and after, so nothing was waited on and nothing was killed.
- **Task 3, mutation.** Run by the orchestrator (the owner's and orchestrator's instruction; I did not run Stryker and did not touch `reports/` or `.stryker-tmp`). The order differed from `check`'s own: the orchestrator ran it after the other steps, as the plan states. Every line of `/private/tmp/claude-502/qadi-v116-kit/mut126/results.txt` is `rc=0`, `perfile-final` included (below).

### `pnpm check`, step by step

`pnpm check` is twenty `pnpm` entries; `pnpm spec:gates` reports its definitions-of-done table as 33 steps once each entry is expanded (`dod-table: 33 step(s) match pnpm check, 258 reference(s) resolve`). The twenty, each run with `bash -c` in order:

| # | Step | Exit | Note |
| - | ---- | ---- | ---- |
| 1 | `pnpm typecheck` | 0 | `tsc -b tsconfig.json && tsc -p tsconfig.test.json` |
| 2 | `pnpm lint` | 0 | oxlint, then `check-house-style.mjs`: 1210 files clean, 3 declared switches, 113 type-test files |
| 3 | `pnpm circular` | 0 | |
| 4 | `pnpm test:tstyche` | 0 | 113 files, 638 passed, 2 skipped, in both passes |
| 5 | `pnpm coverage --maxWorkers=6` | 0 | 626 files passed, 12,785 tests; statements 98.63%, branches 95.9%, functions 98.44%, lines 99.22%, per-package thresholds met |
| 6 | `pnpm test:bdd` | 0 | 38 files, 608 tests |
| 7 | `pnpm spec:examples` | 0 | |
| 8 | `pnpm spec:verify:strict` | 0 | PASS 21, FAIL 0, SKIP 0 |
| 9 | `pnpm spec:gates` | 0 | |
| 10 | `pnpm spec:claims` | 0 | |
| 11 | `pnpm spec:api` | 0 | |
| 12 | `pnpm spec:package` | 0 | gate 14: 11 packages pack, resolve and authorize, 771 runtime exports; the sandbox probes under both conditions, the on-demand run with eleven tabs |
| 13 | `pnpm example` | not run as it is | replaced by the three example checks below, because it uses 3211 and 3212 |
| 14 | `pnpm mutation` | 0 | run by the orchestrator, see below |
| 15 | `pnpm spec:website-examples` | 0 | 152 blocks compile, run before and after the docs task |
| 16 | `pnpm website` | 0 | 47 pages |
| 17 | `pnpm spec:publish` | 0 | 11 packages, 6 documents, version 0.12.0 |
| 18 | `pnpm bench:self-test` | 0 | |
| 19 | `pnpm surface:self-test` | 0 | |
| 20 | `pnpm bench:criteria:self-test` | 0 | |

`pnpm build` (Task 1) exited 0 as well. `node scripts/check-house-style.mjs` and `node scripts/check-dod-table.mjs` were also run without a pipe before the docs commit and passed.

### The three examples

| Example | Command | Exit |
| ------- | ------- | ---- |
| Plain page (3231) | `pnpm --filter @qadi/example-plain-page check` | 0, 45 e2e passed |
| Effect UI newsroom (3221, 3222) | `pnpm --filter @qadi/example-effect-ui check` | 0, 58 e2e passed (this run holds `e2e/dev/banner.spec.ts` and `sandbox.spec.ts`) |
| Next newsroom | `pnpm typecheck` | 0 |
| | `pnpm exec vitest run --maxWorkers=6` | 0, 10 files, 62 tests |
| | `pnpm build` | 0 |
| | e2e `chromium` project, 3299 | 0, 40 passed |
| | e2e `development` project, 3298 | 0, 8 passed |

### Mutation (the orchestrator's run, `mut126/results.txt`)

| Suite | Exit | Final mutation score (break 80) |
| ----- | ---- | ------------------------------- |
| `@qadi/devtools` (`stryker.devtools.mjs`) | 0 | 92.74 |
| `@qadi/devtools-ui` (`stryker.devtools-ui.mjs`) | 0 | 91.55 |
| `perfile` (the per-file floor, first read) | 0 | 34 files in 4 suites at 80 or more |
| core (`stryker.config.mjs`) | 0 | 96.07 |
| `stryker.predicate-sql` | 0 | 95.45 |
| `stryker.predicate-prisma` | 0 | 92.44 |
| `stryker.audit` | 0 | 98.97 |
| `stryker.http` | 0 | 92.47 |
| `stryker.react` | 0 | 98.10 |
| `stryker.effect-ui` | 0 | 92.52 |
| `perfile-final` | 0 | `check-mutation-files: 34 file(s) in 4 suite(s) at 80 or more` |

Per-file scores (`perfile-final.log`; the only line that moved from the first read is `effect-ui/src/SandboxSeamLive.ts`, 87.50 to 87.72):

| Score | File |
| ----- | ---- |
| 88.28 | `packages/devtools-ui/src/state/AccessView.ts` |
| 84.78 | `packages/devtools-ui/src/state/MatrixGrid.ts` |
| 80.09 | `packages/devtools-ui/src/state/WhoCanView.ts` |
| 100.00 | `packages/devtools-ui/src/state/FaultsView.ts` |
| 96.21 | `packages/devtools-ui/src/state/SandboxView.ts` |
| 100.00 | `packages/devtools-ui/src/state/LaneView.ts` |
| 83.33 | `packages/devtools-ui/src/state/SandboxAnnouncements.ts` |
| 89.29 | `packages/devtools-ui/src/sandbox/SandboxController.ts` |
| 93.10 | `packages/devtools-ui/src/sandbox/SandboxLive.ts` |
| 85.54 | `packages/devtools-ui/src/banner/BannerHost.ts` |
| 89.09 | `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts` |
| 90.91 | `packages/devtools-ui/src/styles/Stylesheet.ts` |
| 91.67 | `packages/devtools/src/model/Grants.ts` |
| 95.59 | `packages/devtools/src/model/Candidates.ts` |
| 100.00 | `packages/devtools/src/model/MeasuredUnder.ts` |
| 86.05 | `packages/devtools/src/model/Matrix.ts` |
| 87.82 | `packages/devtools/src/model/MatrixSession.ts` |
| 97.60 | `packages/devtools/src/model/MatrixText.ts` |
| 92.70 | `packages/devtools/src/model/WhoCan.ts` |
| 89.64 | `packages/devtools/src/model/WhoCanSession.ts` |
| 99.06 | `packages/devtools/src/model/WhoCanText.ts` |
| 97.78 | `packages/devtools/src/model/PortFaults.ts` |
| 100.00 | `packages/devtools/src/model/FaultsSession.ts` |
| 100.00 | `packages/devtools/src/model/FaultsText.ts` |
| 91.84 | `packages/devtools/src/model/Sandbox.ts` |
| 100.00 | `packages/devtools/src/model/SandboxLane.ts` |
| 100.00 | `packages/devtools/src/model/SandboxText.ts` |
| 89.29 | `packages/devtools/src/model/ObservedResources.ts` |
| 92.86 | `packages/devtools/src/model/SandboxHolds.ts` |
| 91.90 | `packages/devtools/src/model/Coverage.ts` (was 78.77 at the 125 close) |
| 100.00 | `packages/devtools/src/model/Verdict.ts` (was 70.00 at the 125 close) |
| 87.72 | `packages/effect-ui/src/SandboxSeamLive.ts` |
| 94.03 | `packages/react/src/SandboxSeamLive.ts` |
| 100.00 | `packages/react/src/SandboxRead.ts` |

The four modules plan 30 was told to raise are all at or above 80 now: `Coverage.ts` 91.90, `Verdict.ts` 100.00, `TimeTravelLive.ts` 89.09, `Stylesheet.ts` 90.91.

## Owner-approved expectation changes (on record, per `126-CONTEXT.md` `<specifics>`)

This plan changed no test expectation. The record of the approvals the phase used, with the plans whose SUMMARYs cite each (read from the SUMMARYs by grep, so a plan that used an item without naming it is not listed):

| Item | What was approved | Plans |
| ---- | ----------------- | ----- |
| 1 | The seal mode `"sinkAndCache"` renamed `"sealed"`, also sealing metrics, spans and logs, with every golden and pin that spelled the old name | 03, 04, 35 |
| 2 | One closed `Grant` with `fetchGrant` replacing `RemediesGrant`/`fetchRemediesGrant`; `remediesGrant` becomes `grants` | 06, 07, 35 |
| 3 | The tab list gains `Access` and `Sandbox`, the mount options become seventeen, new stores and bounds join the store-name pins, the agreement corpus gains its four members | 09, 11, 12, 13, 17, 18, 20, 25, 35 |
| 4 | The `#sandbox` import condition in devtools-ui, react and effect-ui, held by `sandbox-dev-only` | 11, 21, 22, 23, 35 |
| 5 | The four span-count expectations in `ImpactReplay.test.ts`, `ImpactReplaySession.test.ts`, `PolicyDiff.test.ts` and `ReplaySeed.test.ts` (tracing is off under the seal; plan 04 also made `ReplaySeed.test.ts` count through the answers so it can fail again) | 03, 04 |
| 6 | `@qadi/effect-ui` gains `sandboxSeamOf(gates)` and becomes an optional peer of `@qadi/devtools-ui` | 23, 24, 35 |
| 7 | Plan 05's two widened route pins (`DevtoolsRouteAddress.tst.ts` six members, `surface.tst.ts` `whoCan` key) | 05 |
| 8 | Standing: a pre-phase pin that only adds a planned member to a closed union | 06 to 09, 12, 14 to 18, 20, 22 to 29, 35 (recorded in each SUMMARY under item 8) |
| 9 | The plain-page axe scan accepts a scroll-edge result by measured geometry (replaces two selector rows) | 25 and the 2026-12-10 fix after it |
| 10 | The side dock's banner offset folded into the base `.qd-dock--right` rule, the pre-phase pin in `ShellStyles.test.ts` moved from `top: 0` to the offset | 26, 27 |

## The planner's findings and their outcome

- **Banner pin 4 and the lane toolbar pin moved to the Effect UI newsroom** (the plain page's production build has no binding, so the banner cannot show there). Outcome: built by plan 32 in `examples/effect-ui-newsroom/e2e/dev/banner.spec.ts` (pin 4 in both placements, host `!important` rules leave the banner visible, the lane-present Log toolbar one row, the real Sandbox subject select inside a 280 px dock); it passes in this run's Effect UI example check (58 passed).
- **The corrected surface compare.** The compare prints to standard error and exits 1 on any difference, so a surface check that read only standard output or only the exit code would pass or fail for the wrong reason. Outcome: Task 1 captures `2>&1`, reads the count line and the sorted change lines, and refuses any `KIND` or `ENTRY` line; none is present.

The count of `126-surface-expected.txt` grew from the 69 planned to 74 through reviewed `ccr-surface` (CCR-QD-568) rows, each edited in the file and in ADR-QD-248's Surface section together, as the carry notes direct. Commits that touched the expected file (this plan edited it in no way; `git diff --quiet HEAD -- 126-surface-expected.txt` exits 0): `3f1b86504` (plan 02, the pre-stated list), `4c2fdadd5` (plan 10, the matrix names with `MeasuredSource` and `MatrixOptions`), `045fe2af2` (plan 12, `WhoCanOptions` and the who-can names), `7bb865a1d` (plan 22, `listHolds`), `da64132fb` (plan 24, `sandboxSeamOf`), each citing CCR-QD-568.

## Task Commits

1. **First task (docs): the website's Policy work section** - `c17495733` (docs)
2. **Task 1: the surface compare** - `af8276919` (test)
3. **Tasks 2 and 3** produced no file change; they are runs. Mutation was run by the orchestrator.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The Pins tab's position in README and website text**
- **Found during:** the docs task
- **Issue:** the package README (and so the page it was ported to) said the Pins tab sits between `Simulator` and `Guards`; Access and Sandbox sit between them since plans 25 and 12 and later.
- **Fix:** both read `Access`.
- **Files modified:** `packages/devtools-ui/README.md`, `apps/website/src/content/docs/docs/packages/devtools-ui.md`
- **Commit:** `c17495733`

**Total deviations:** 1 auto-fixed (a stale sentence). **Impact:** none.

Two departures from the plan's text, both instructed by the orchestrator: mutation was run by the orchestrator, not by this plan, and the plan's `pnpm example` replacement was the stepwise form it describes. `pnpm coverage` took `--maxWorkers=6` as the owner's load rule requires.

## Issues Encountered

None. No step needed a rerun, and no deferred item was added.

## Known Stubs

None found in the files this plan touched (a docs port and a generated snapshot).

## Threat Flags

None: no code, route or storage surface changed.

## User Setup Required

None.

## Notes for the orchestrator

- No release, version or publish was made (no `changeset version`, no `changeset publish`, no `pnpm publish`).
- `.planning/config.json` carries the owner's uncommitted change and was neither edited nor staged. The untracked `.planning/milestones/...` `.gitkeep` and `.review-diagnostics`, `.planning/phases/QD-124-explaining/.ui-review/`, `.agents/`, `.codex/` and the `*REVIEW*.iter*.md` files were not touched.
- `spec/traceability.md`: every `examples/...` path it cites exists (checked after plan 34, rechecked here), and the check-package-install check labels it cites (3e, 3g, 3h, 3i, 3j) are the labels the script's gate-14 output and comments use; none was renumbered.
- The requirements DVEXR-01 to DVEXR-04 are not marked complete here, as instructed.

## Self-Check: PASSED

- `126-surface-after.json` exists; commits `c17495733` and `af8276919` are ancestors of HEAD.
- `git diff --quiet HEAD -- 126-surface-expected.txt` exits 0.
- `examples/nextjs-newsroom/playwright.3299.config.ts` is absent; nothing listens on 3221, 3222, 3231, 3298 or 3299.
