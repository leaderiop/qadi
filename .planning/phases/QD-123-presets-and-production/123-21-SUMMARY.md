---
phase: QD-123-presets-and-production
plan: 21
subsystem: testing
tags: [surface-diff, merge-gate, stryker, mutation, roadmap, traceability]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "Plans 01 to 20: the presets, the on-demand mount, the sentinel, the specification and the release notes"
provides:
  - "123-surface-after.json: the final public-surface snapshot; its compare against 123-surface-base.json prints exactly the lines of 123-surface-expected.txt"
  - "Phase 123 success criterion 1 reads returns { layer, routes, ingest } and cites ADR-QD-245"
  - "The merge gate is green: all 19 steps of pnpm check:pr, and the nine pnpm mutation runs"
  - "The two on-demand test files load the dock's modules at import, so the devtools-ui mutation run counts module constants as static again (75.97 to 93.56)"
affects: []

actuals:
  tokens: 27000
  tasks: 3
  commits: 3
plan_head_before: 8316620675d41f72b8d45f98a3d8f5c27a87aa93
plan_head_after: 11bc81106e28f746de51bbc610a8bd55ba3635e3

tech-stack:
  added: []
  patterns:
    - "A test of a lazily imported module imports it at the top of the file too, so Stryker's per-test coverage keeps its module-scope code static"

key-files:
  created:
    - .planning/phases/QD-123-presets-and-production/123-surface-after.json
  modified:
    - .planning/ROADMAP.md
    - packages/devtools-ui/test/OnDemand.test.ts
    - packages/devtools-ui/test/OnDemand.subject.test.ts

key-decisions:
  - "The mutation break was fixed at its cause (two test files that import the dock inside a test), not by moving a threshold or an ignore list"
  - "Only the failing Stryker run was repeated after the fix; the other eight had already passed in the same chain on sources the fix does not touch"

requirements-completed: [DVPRE-05, DVPRE-01, DVPRE-02, DVPRE-03, DVPRE-04]

duration: 98min
completed: 2026-12-07

coverage:
  - id: D1
    description: "The final surface snapshot's compare against the base equals the presets ADR's pre-stated list: six ADDED names and the new @qadi/devtools/server entry point, no removal, no kind change"
    requirement: "DVPRE-05"
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 123-surface-base.json 123-surface-after.json, diffed against 123-surface-expected.txt (empty diff)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The four names of @qadi/devtools/server are in the snapshot: DevtoolsDeployment, DevtoolsServer, DevtoolsServerOptions (types), devtoolsServer (value)"
    requirement: "DVPRE-01"
    verification:
      - kind: other
        ref: "123-surface-after.json entry @qadi/devtools/server (count 4)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The earlier phases' files this phase changed (86) still pass their tests"
    verification:
      - kind: integration
        ref: "pnpm vitest run --maxWorkers=6 (449 files, 10550 tests) and the three example checks inside pnpm check:pr"
        status: pass
    human_judgment: false
  - id: D4
    description: "ROADMAP success criterion 1 names ingest"
    requirement: "DVPRE-05"
    verification:
      - kind: other
        ref: "/usr/bin/grep -n 'returns `{ layer, routes, ingest }`' .planning/ROADMAP.md prints one line"
        status: pass
    human_judgment: false
  - id: D5
    description: "pnpm check:pr (19 steps) and pnpm mutation (9 runs) are green"
    requirement: "DVPRE-05"
    verification:
      - kind: integration
        ref: "pnpm check:pr exit 0; pnpm mutation: eight runs exit 0 in the chain, devtools-ui exit 0 after the fix"
        status: pass
    human_judgment: false

# Metrics
---

# Phase 123 Plan 21: The Surface Diff, the Re-verification and the Merge Gate Summary

**The presets' public surface moved by exactly the pre-stated six names and one entry point, `pnpm check:pr` passes all 19 steps, and `pnpm mutation` passes all nine runs after a two-line test fix that restored the devtools-ui mutation score from 75.97 to 93.56.**

## Performance

- **Duration:** 98 min (mostly the two mutation runs: 63 min for the chain, 15 min for the repeat)
- **Started:** 2026-12-07T11:57:20Z
- **Completed:** 2026-12-07T13:32Z
- **Tasks:** 3
- **Files modified:** 4 (and one created)

## Accomplishments

- `pnpm build`, then `surface-diff.mjs snapshot` (1173 exports over 15 entries), then `compare` against plan 01's base: six `ADDED` lines (`@qadi/devtools` `fetchDiagnostics`, `FetchDiagnosticsOptions`, `RemoteDiagnostics`; `@qadi/devtools-ui` `DevtoolsLoad`; `@qadi/react` `useProvidedDevtoolsFeed`, `ProvidedDevtoolsFeed`) and the one `ENTRY @qadi/devtools/server` line. No `REMOVED`, no kind change. The sorted diff against `123-surface-expected.txt` is empty, and the snapshot's `@qadi/devtools/server` entry holds the four names the expected file's comments list. No plan added an unrecorded name, so the expected file is unchanged.
- The 86 files this phase changed that the phase 120 to 122 SUMMARYs name as key files were intersected and re-run (table below). Every one passes; one (`packages/devtools/test/manifest.test.ts`) is the edit plan 05 recorded as owner-approved (E0.1).
- `spec/traceability.md` needed no row: every test path a phase-123 plan created on disk is already in it (checked path by path), and `bash spec/scripts/verify-traceability.sh --strict` passes (PASS 21, FAIL 0, SKIP 0).
- ROADMAP success criterion 1 of phase 123 now reads `returns { layer, routes, ingest }` with the ADR-QD-245 parenthesis; one line changed.
- `pnpm check:pr` passes all 19 steps and `pnpm mutation` passes all nine runs.

## Task Commits

1. **Task 1: the surface diff end to end** - `be70f0792` (chore): `123-surface-after.json`.
2. **Task 2: the roadmap criterion's third key** - `270e03133` (docs). The re-verification itself changes no file.
3. **Task 3: the merge gate** - `11bc81106` (test): the mutation fix below. The gate runs themselves change no file.

**Plan metadata:** the SUMMARY, STATE, ROADMAP and REQUIREMENTS commit that follows.

## Merge gate

Path taken: **the committed config as is.** `lsof -nP -iTCP:3211 -sTCP:LISTEN` printed nothing before the run, so the owner's tunnel was not up; no 3299 copy was made (`examples/nextjs-newsroom/playwright.3299.config.ts` does not exist) and nothing was signalled or killed. Port 3221 was free as well. After the runs, 3211, 3299 and 3221 had no listener and no Stryker process remained.

`pnpm check:pr` (`scripts/run-check.mjs --skip-mutation`), one run, 512 s, exit 0:

| # | Step | Exit | Result |
|---|------|------|--------|
| 1 | `pnpm typecheck` | 0 | |
| 2 | `pnpm lint` | 0 | warnings only, none in this plan's files |
| 3 | `pnpm circular` | 0 | |
| 4 | `pnpm test:tstyche` | 0 | both passes: 109 files, 601 tests passed (1 skipped) and 600 passed (2 skipped) |
| 5 | `pnpm coverage` | 0 | 449 files, 10550 tests |
| 6 | `pnpm test:bdd` | 0 | |
| 7 | `pnpm spec:examples` | 0 | |
| 8 | `pnpm spec:verify:strict` | 0 | PASS 21, FAIL 0, SKIP 0 |
| 9 | `pnpm spec:gates` | 0 | |
| 10 | `pnpm spec:claims` | 0 | |
| 11 | `pnpm spec:api` | 0 | |
| 12 | `pnpm spec:package` | 0 | gate 14, packed-package probe |
| 13 | `pnpm example` | 0 | Next: vitest 48, e2e 42 (port 3211, production project and the development project); effect-ui: vitest 80, e2e 31; plain-page: e2e 32 |
| 14 | `pnpm spec:website-examples` | 0 | |
| 15 | `pnpm website` | 0 | |
| 16 | `pnpm spec:publish` | 0 | |
| 17 | `pnpm bench:self-test` | 0 | 25 passed |
| 18 | `pnpm surface:self-test` | 0 | 25 passed |
| 19 | `pnpm bench:criteria:self-test` | 0 | 11 passed |

`pnpm mutation` (nine Stryker runs chained by `&&`; break threshold 80 each):

| Run | Config | Score | Exit |
|-----|--------|-------|------|
| 1 | `stryker.config.mjs` (core) | 96.16 | 0 |
| 2 | `stryker.devtools.mjs` | 96.67 | 0 |
| 3 | `stryker.predicate-sql.mjs` | 95.45 | 0 |
| 4 | `stryker.predicate-prisma.mjs` | 92.44 | 0 |
| 5 | `stryker.audit.mjs` | 98.97 | 0 |
| 6 | `stryker.http.mjs` | 92.02 | 0 |
| 7 | `stryker.react.mjs` | 98.74 | 0 |
| 8 | `stryker.effect-ui.mjs` | 94.69 | 0 |
| 9 | `stryker.devtools-ui.mjs` | 75.97, **exit 1** | see deviation 2 |
| 9 (repeat, after the fix) | `stryker.devtools-ui.mjs` | 93.56 | 0 |

The full chain was run once; after the fix only run 9 was repeated, because the fix touches two devtools-ui test files and no other run reads them. The fix was also checked by `pnpm typecheck` (exit 0), `pnpm lint`, `node scripts/check-house-style.mjs` (893 files clean), `node scripts/check-dod-table.mjs` and `pnpm vitest run --project devtools-ui` (84 files, 1124 tests), all exit 0. The `check:pr` run above ran before the fix; the fix adds an import line to two test files and changes no case.

## Phase 120 to 122 files this phase changed

Each row's tests were run by the step named, all exit 0. "Covering plan" is the phase-123 plan whose SUMMARY lists the file as a key file.

| File | Tests run | Exit | Covering plan(s) |
|------|-----------|------|------------------|
| `AGENTS.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 06, 19 |
| `apps/website/src/content/docs/docs/packages/devtools-ui.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 20 |
| `apps/website/src/content/docs/docs/packages/devtools.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 20 |
| `apps/website/src/content/docs/docs/reference/upgrading.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 20 |
| `examples/effect-ui-newsroom/e2e/devtools.spec.ts` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/effect-ui-newsroom/package.json` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/effect-ui-newsroom/README.md` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/effect-ui-newsroom/src/client/devtools.ts` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/effect-ui-newsroom/src/client/main.ts` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/effect-ui-newsroom/src/server/app.ts` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/effect-ui-newsroom/src/ui/Devtools.ts` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/effect-ui-newsroom/test/devtools-routes.test.ts` | `pnpm example` effect-ui check: vitest 80, e2e 31 | 0 | 18 |
| `examples/nextjs-newsroom/e2e/decision-log.spec.ts` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 17 |
| `examples/nextjs-newsroom/e2e/dock.ts` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 17 |
| `examples/nextjs-newsroom/e2e/island.spec.ts` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 17 |
| `examples/nextjs-newsroom/e2e/lens.spec.ts` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 17 |
| `examples/nextjs-newsroom/e2e/ssr.spec.ts` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 17 |
| `examples/nextjs-newsroom/README.md` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 17 |
| `examples/nextjs-newsroom/src/client/Dock.tsx` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 08, 16 |
| `examples/nextjs-newsroom/src/client/DockMount.tsx` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 16 |
| `examples/nextjs-newsroom/test/dock-wiring.test.tsx` | `pnpm example` Next check: vitest 48, e2e 42 | 0 | 16 |
| `examples/plain-page/e2e/a11y.spec.ts` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/e2e/csp-and-modal.spec.ts` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/e2e/dock.ts` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/e2e/isolation.spec.ts` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/e2e/keyboard.spec.ts` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/package.json` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/README.md` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/src/main.ts` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `examples/plain-page/vite.config.ts` | `pnpm example` plain-page check: e2e 32 | 0 | 15 |
| `packages/core/src/DecisionLog.ts` | vitest project core | 0 | 02 |
| `packages/core/test/DecisionLog.test.ts` | vitest project core | 0 | 02 |
| `packages/devtools-ui/package.json` | vitest project devtools-ui | 0 | 07, 10, 12 |
| `packages/devtools-ui/README.md` | `pnpm spec:examples`, `pnpm spec:website-examples` | 0 | 19, 20 |
| `packages/devtools-ui/src/dock/Renderer.tsx` | vitest project devtools-ui | 0 | 14 |
| `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts` | vitest project devtools-ui | 0 | 11, 12 |
| `packages/devtools-ui/src/index.ts` | vitest project devtools-ui | 0 | 12 |
| `packages/devtools-ui/src/Mount.ts` | vitest project devtools-ui | 0 | 07, 08, 09, 12 |
| `packages/devtools-ui/src/MountDevtools.ts` | vitest project devtools-ui | 0 | 12 |
| `packages/devtools-ui/src/Options.ts` | vitest project devtools-ui | 0 | 07, 08, 09, 12 |
| `packages/devtools-ui/src/react/QadiDevtools.tsx` | vitest project devtools-ui | 0 | 10 |
| `packages/devtools-ui/test/effect-ui/DevtoolsMount.test.ts` | vitest project devtools-ui | 0 | 11 |
| `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` | vitest project devtools-ui | 0 | 10, 11 |
| `packages/devtools-ui/test/Mount.test.ts` | vitest project devtools-ui | 0 | 08 |
| `packages/devtools-ui/test/Options.test.ts` | vitest project devtools-ui | 0 | 07, 12 |
| `packages/devtools-ui/test/react/QadiDevtools.test.tsx` | vitest project devtools-ui | 0 | 10 |
| `packages/devtools-ui/test/support/mountDock.ts` | vitest project devtools-ui | 0 | 08 |
| `packages/devtools-ui/test/surface.tst.ts` | `pnpm test:tstyche` | 0 | 08, 09, 11, 12 |
| `packages/devtools-ui/tsconfig.src.json` | vitest project devtools-ui | 0 | 07, 10 |
| `packages/devtools-ui/vitest.config.ts` | vitest project devtools-ui | 0 | 07, 10, 12 |
| `packages/devtools/README.md` | `pnpm spec:examples`, `pnpm spec:website-examples` | 0 | 20 |
| `packages/devtools/src/index.ts` | vitest project devtools | 0 | 04 |
| `packages/devtools/src/model/Diagnostics.ts` | vitest project devtools | 0 | 04 |
| `packages/devtools/src/model/DiagnosticsWire.ts` | vitest project devtools | 0 | 02 |
| `packages/devtools/src/model/DockModel.ts` | vitest project devtools | 0 | 04 |
| `packages/devtools/src/model/Explanation.ts` | vitest project devtools | 0 | 04 |
| `packages/devtools/test/manifest.test.ts` | vitest project devtools | 0 | 05 (owner-approved row, E0.1) |
| `packages/devtools/test/model/DiagnosticsWire.test.ts` | vitest project devtools | 0 | 02 |
| `packages/devtools/test/model/Explanation.test.ts` | vitest project devtools | 0 | 04 |
| `packages/devtools/test/surface.test.ts` | vitest project devtools | 0 | 04, 05 |
| `packages/devtools/test/surface.tst.ts` | `pnpm test:tstyche` | 0 | 04, 06 |
| `packages/devtools/vitest.config.ts` | vitest project devtools | 0 | 05 |
| `packages/http/README.md` | `pnpm spec:examples`, `pnpm spec:website-examples` | 0 | 20 |
| `packages/react/README.md` | `pnpm spec:examples`, `pnpm spec:website-examples` | 0 | 20 |
| `packages/react/src/DevtoolsFeed.ts` | vitest project react | 0 | 10 |
| `packages/react/src/index.ts` | vitest project react | 0 | 10 |
| `packages/react/src/QadiProvider.tsx` | vitest project react | 0 | 10 |
| `pnpm-lock.yaml` | `pnpm lint`, `pnpm spec:package`, `pnpm spec:gates` | 0 | 05, 07, 10 |
| `scripts/check-house-style.mjs` | `pnpm lint`, `pnpm spec:package`, `pnpm spec:gates` | 0 | 03, 05, 06, 10 |
| `scripts/check-package-install.mjs` | `pnpm lint`, `pnpm spec:package`, `pnpm spec:gates` | 0 | 14 |
| `scripts/lib/extract-code-fences.mjs` | `pnpm lint`, `pnpm spec:package`, `pnpm spec:gates` | 0 | 19 |
| `spec/behaviors/36-devtools-island.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 19 |
| `spec/behaviors/index.yaml` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 19 |
| `spec/decisions/053-a-gate-can-be-found.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01 |
| `spec/decisions/099-entry-points-are-a-closed-list.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01 |
| `spec/decisions/236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01 |
| `spec/decisions/237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01 |
| `spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01 |
| `spec/decisions/index.yaml` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01 |
| `spec/devtools-spec/00-overview.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 19 |
| `spec/devtools-spec/01-shell.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 19 |
| `spec/devtools-spec/02-screens.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 19 |
| `spec/invariants.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 19 |
| `spec/overview.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 02, 04, 05, 08, 09, 10, 11, 12, 20 |
| `spec/README.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01, 19, 20 |
| `spec/traceability.md` | `pnpm spec:verify:strict`, `spec:gates`, `spec:api`, `spec:claims`, `website` | 0 | 01, 19 |

## Decisions Made

- The mutation break was repaired at its cause. The break threshold, `ignoreStatic` and the mutate list are untouched.
- Only the failing Stryker run was repeated (see Merge gate).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Task 1's automated verify cannot pass as written**
- **Found during:** Task 1
- **Issue:** `surface-diff.mjs compare` prints its lines to stderr and exits 1 whenever the snapshots differ, which is the expected case here. The plan's command redirects stdout only and chains the compare with `&&`, so it captured an empty file and stopped at the compare's exit 1.
- **Fix:** Ran the compare with `2>&1` into the scratch file, ignored its exit 1 (it means "differences found"), and ran the plan's sorted `diff` of the `ADDED|REMOVED|CHANGED` lines unchanged, plus a `diff` of the `ENTRY` lines. Both are empty. No expected line was edited.
- **Files modified:** none
- **Verification:** `diff` exit 0 on both; `grep -cE '^REMOVED|CHANGED|kind'` on the compare prints 0.

**2. [Rule 1 - Bug] `stryker.devtools-ui.mjs` scored 75.97, under its break threshold of 80**
- **Found during:** Task 3 (`pnpm mutation`, run 9 of 9; plan 122 recorded 94.71 for the same config)
- **Issue:** `OnDemand.test.ts` and `OnDemand.subject.test.ts` (plans 12 and 13) load `src/mount/Eager.ts` with a dynamic `import()` inside a test. That load pulls in the dock's state, styles and lens modules for the first time inside those two tests, so Stryker's per-test coverage credits every module-scope constant to them instead of treating it as static code (`ignoreStatic: true`). 200 `Stylesheet.ts`, 43 `Tokens.ts` and 19 `VerdictTreatment.ts` mutants then ran against only those two tests, which assert nothing about them, and survived. The 2318 mutants of the run (1847 after the fix) show the same shift. `reports/mutation-devtools-ui/mutation.json` named the two tests as the only coverers.
- **Fix:** A side-effect `import "../src/mount/Eager.ts"` at the top of each file, with a comment saying why. The module is then evaluated at import, before any test, as it is in every other test file, and the dynamic loads become cache hits. No case, expectation or assertion changed.
- **Files modified:** `packages/devtools-ui/test/OnDemand.test.ts`, `packages/devtools-ui/test/OnDemand.subject.test.ts`
- **Verification:** `stryker.devtools-ui.mjs` alone: 93.56, exit 0 (1696 killed, 32 timed out, 107 survived, 12 uncovered). Both files pass (24 tests); typecheck, lint, house style, DoD table and the devtools-ui project (1124 tests) pass.
- **Committed in:** `11bc81106`

---

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug)
**Impact on plan:** The first only changes how the verify is run. The second is a test-structure fix inside the phase's own files; no gate was skipped or weakened.

## Issues Encountered

None beyond the two deviations above.

## User Setup Required

None - no external service configuration required.

## Threat Flags

None. No file this plan created or changed adds network, auth or file-access surface.

## Next Phase Readiness

Phase 123 has no plan left. Its gate is green by the repository's definition (`pnpm check` is the 19 `check:pr` steps plus `pnpm mutation`). The owner has not been asked for anything: nothing was released, pushed or published.

## Self-Check: PASSED

- `123-surface-after.json` exists; its compare against the base equals the expected list.
- Commits `be70f0792`, `270e03133` and `11bc81106` are ancestors of HEAD.
- `examples/nextjs-newsroom/playwright.3299.config.ts` does not exist; ports 3211, 3299 and 3221 have no listener; no Stryker process runs.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*
