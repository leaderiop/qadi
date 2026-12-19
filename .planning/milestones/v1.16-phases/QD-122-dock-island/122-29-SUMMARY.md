---
phase: QD-122-dock-island
plan: 29
subsystem: devtools-react-entry
tags: [removal, devtools, react-entry, test-map, gate-13, gate-14, compiled-fences, dvisl-08]
status: complete

requires:
  - phase: QD-122-dock-island
    provides: "the island and its ported tests (plans 07-28), the three test maps (plans 21-23), the two examples already off the old dock (plans 26, 27)"
provides:
  - "@qadi/devtools/react with the hooks over the feeds only: DevtoolsDock and DevtoolsDockProps removed, no alias"
  - "sixteen old dock test files, two prop helpers and DevtoolsDock.tsx deleted against the maps"
  - "READMEs, website pages and the upgrading page mounting QadiDevtools / mountDevtools"
  - "the recorded assumption-delta decision (promote)"
affects: [QD-122 plan 30 (spec records), plan 31 (changeset and surface), plan 34 (view files, lens, theme, private hooks)]

key-files:
  deleted:
    - packages/devtools/src/react/DevtoolsDock.tsx
    - packages/devtools/test/react/ (sixteen test files and questionsProp.ts, gatesProp.ts, listed below)
  modified:
    - packages/devtools/src/react/index.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/test/manifest.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - scripts/check-package-install.mjs
    - scripts/lib/declaration-escape.mjs
    - scripts/check-house-style.mjs
    - spec/overview.md
    - spec/traceability.md
    - packages/devtools/README.md
    - packages/react/README.md
    - packages/react/src/DevtoolsFeed.ts
    - apps/website/src/content/docs/docs/packages/devtools.md
    - apps/website/src/content/docs/docs/packages/react/hooks.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - nine ported island tests (header comments only)

key-decisions:
  - "Assumption-delta decision (promote, decided autonomously): the island is the primary noun, mountDevtools(element, options) from @qadi/devtools-ui; QadiDevtools and devtoolsMount only forward to it; the old React dock is removed with no alias. The host-kinds invariant test (plan 25) passes after the removal."
  - "declaration-escape.mjs' sample now names DiagnosticsSnapshot, a type that still exists at @qadi/devtools/react, so the case still exercises a declared subpath next to a declared root."
  - "spec/overview.md: the dock row is deleted; its facts about the dock model's inputs (gates registry, questions cadence, the interval bounds that make configure throw, reading) move onto the DockModelInputs row instead of being lost."

requirements-completed: []

commits: 2
plan_head_before: 76b3ea99a36ba0585de6749b259140c27f2f6415
plan_head_after: 19696d75db75a5758d901225d76cfc67113aa4dd

actuals:
  tokens: 23000
  tasks: 2
  commits: 2

duration: about 1h
completed: 2026-12-06
---

# Phase QD-122 Plan 29: Remove the old React dock Summary

**`@qadi/devtools/react` is hooks-only: `DevtoolsDock` and its props are gone with no alias, the sixteen old dock tests that imported it are deleted against the maps (207 titles, all mapped and passing in the island), and every compiled document mounts `QadiDevtools` or `mountDevtools`.**

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 3658dee32 | export, file, sixteen tests, two helpers removed; surface pins, gate 14 probes, declaration-escape sample, overview rows |
| 2 | 19696d75d | fences (row 17), comments, upgrading entry, traceability re-pointing; full gate |

## Deleted files and the map that covers each

Before deleting, every `it(` title of each file was extracted and matched mechanically against the three committed maps (file and title), then each map row's island file and title was matched against the island file's text; 207 of 207 titles mapped, 0 unmapped, 0 missing island titles. `pnpm vitest run --project devtools-ui` passed first (76 files, 1022 tests). `git grep -l DevtoolsDock -- packages/devtools/test` listed exactly the expected files (manifest, surface.test, surface.tst and the seventeen `test/react/` files other than `gatesProp.ts`); no other importer.

| Deleted | Titles = map rows | Map |
| ------- | ----------------- | --- |
| `DevtoolsDock.test.tsx` | 69 | shell (Dock.test.ts); the Guards cases of it are rows of the same map |
| `DiagnosticsLifetime.test.tsx` | 8 | shell (Lifetimes.test.ts) |
| `DiagnosticsScreens.test.tsx` | 11 | panels |
| `DockFrame.announce.characterisation.test.tsx` | 10 | shell |
| `DockFrame.renders.test.tsx` | 3 | shell |
| `DockFrame.stops.characterisation.test.tsx` | 3 | shell |
| `Lens.dock.characterisation.test.tsx` | 10 | guards |
| `Lens.dock.test.tsx` | 4 | guards |
| `QuestionsPanel.characterisation.test.tsx` | 12 | guards |
| `QuestionsPanel.feed.characterisation.test.tsx` | 18 | guards |
| `QuestionsPanel.hydration.characterisation.test.tsx` | 13 | guards |
| `QuestionsPanel.thunk.test.tsx` | 5 | guards |
| `ServicesPanel.characterisation.test.tsx` | 16 | panels |
| `TimelineNotice.drops.test.tsx` | 6 | shell |
| `TimelineNotice.test.tsx` | 15 | shell |
| `useStopNotice.test.tsx` | 4 | shell (StopNotice.test.ts) |
| `questionsProp.ts`, `gatesProp.ts` | helpers | imported only by deleted files; no remaining importer |
| `src/react/DevtoolsDock.tsx` | source | its only importers were the deleted tests |

## Owner approval row 1 changes

| File | Old | New |
| ---- | --- | --- |
| `packages/devtools/test/surface.test.ts` | `REACT_VALUES` listed `"DevtoolsDock"` | entry removed |
| `packages/devtools/test/surface.tst.ts` | imported `DevtoolsDockProps` twice (type import, type re-export); pinned `DevtoolsDockProps["gates"]` inside "the dock model reads core's GateRegistry, and the dock's prop is the same type"; a whole test "the dock takes nine model inputs and two host props, each accepting undefined" pinned `keyof DevtoolsDockProps` and an all-undefined assignment | both imports removed; the first test is now "the dock model reads core's GateRegistry" (only the `DockModelInputs["gates"]` pin); the props test removed (the same nine inputs are `DockModelInputs`, pinned elsewhere) |
| `packages/devtools/test/manifest.test.ts` | the side-effects comment named `react/DevtoolsDock.test.tsx` as the "nothing self-mounts" test | names `packages/devtools-ui/test/ported/Dock.test.ts` (`renders only where the host puts it, and nothing on import`, shell map row) |
| `scripts/check-package-install.mjs` | `import { DevtoolsDock, type DevtoolsDockProps } from "@qadi/devtools/react"`; probe `expect("devtools dock", typeof DevtoolsDock, "function")`; the `dockProps: DevtoolsDockProps` literal | all three removed (the island's probes from plans 17 and 25 stand in their place); `gateRegistry` and the gates feed probes it shared stay |
| `scripts/lib/declaration-escape.mjs` | sample "a declared subpath and a declared root" imported `DevtoolsDockProps` | imports `DiagnosticsSnapshot`, which still exists at `@qadi/devtools/react` |
| `packages/devtools/src/react/index.ts` | two export lines and a header describing the dock | both lines removed, header says hooks only and points at the island |

## Owner approval row 17: fences changed

- `packages/devtools/README.md`: the "Two entry points" ts fence now imports `useTimeline` from `@qadi/devtools/react`; the "Keeping the Services and React panels current" fence imports `QadiDevtools` from `@qadi/devtools-ui/react`; prose names `mountDevtools` and `<QadiDevtools />` (those fences are `ts`, not compiled).
- `packages/react/README.md`: the comment-only fence reads `<QadiDevtools {...feed} source={source} />`.
- `apps/website/.../packages/devtools.md`: the "Two entry points" `ts` fence; the compiled `tsx` fence under "Keeping the Services and React panels current" now imports `QadiDevtools` from `@qadi/devtools-ui/react` and renders `<QadiDevtools {...feed} />`; description and "What it renders" prose.
- `apps/website/.../packages/react/hooks.md`: prose names `<QadiDevtools />`.
- `apps/website/.../reference/upgrading.md`: the two compiled `tsx` fences in "0.13: the questions have their own cadence" (the only compiled fences there that imported the dock): "Before" became an uncompiled `ts` fence (it names a removed export and is history), "After" is written against `QadiDevtools` with the same props (`diagnostics`, `questions`, `questionsIntervalMillis`), with one sentence linking the replacement; a new last entry "0.13: the React dock is replaced by the island" with Before (ts, uncompiled), After in React (`tsx`, compiled) and After with any other host (`typescript`, compiled), the tab rename (React to Guards) and the empty log's explanation. Other historical entries keep naming the old dock, as the plan's grep exempts this page.
- `pnpm spec:examples` (126 blocks) and `pnpm spec:website-examples` (110 blocks) pass.

Comments rewritten: `DockModel.ts` (moved into Task 1, its acceptance grep covers `packages/devtools/src`), `packages/react/src/DevtoolsFeed.ts` (two comments, now `QadiDevtools`), `scripts/check-house-style.mjs` ANY_BUDGET note ("a JSX comment of the old React dock", same point, no file name). The narrowed `git grep -e DevtoolsDock` exits 1.

## Deviations from Plan

**1. [Rule 3 - Blocking] `verify-traceability.sh --strict` failed after the deletions**
- **Found during:** Task 2 full gate
- **Issue:** `spec/traceability.md` §4 cited sixteen deleted test paths; the strict check (part of Task 2's verify) reports missing files. Plan 30 owns the new traceability rows but this plan's verify cannot pass without these.
- **Fix:** re-pointed each of the sixteen §4 rows' path cell to the island test file(s) its map rows name (for example `DevtoolsDock.test.tsx` to `Dock.test.ts` and `DockScreens.test.ts`; `TimelineNotice.test.tsx` to `TimelineNotice.test.ts`, `StoppedBox.test.ts` and `DockFrame.announce.characterisation.test.ts`), rest of each row unchanged; `node scripts/spec-revise.mjs` bumped `traceability.md` 1.460 to 1.461 with a history entry. Plan 30 still adds the new BEH and INV rows.
- **Files:** `spec/traceability.md`; **Commit:** 19696d75d

**2. [Rule 3 - Blocking] ported island tests' header comments named the old file**
- **Found during:** Task 2 narrowed grep (it covers `packages/`)
- **Fix:** nine header comments in `packages/devtools-ui/test/ported/` now say "the old React dock" / "the old dock test file"; no test code changed.
- **Commit:** 19696d75d

**3. [Placement] the `DockModel.ts` comment moved from Task 2 to Task 1**, because Task 1's acceptance (`git grep -e DevtoolsDock -- packages/devtools/src packages/devtools/test` exits 1) covers it. Commit 3658dee32.

**4. [Content kept] `spec/overview.md`** deleting the dock row would have dropped normative facts (gates type history, questions cadence, the interval bounds that make `configure` throw, `reading`); they now sit on the `DockModelInputs` row. The `useDiagnostics` and `@qadi/devtools/react` rows were rewritten.

## Gate results (repo-wide, after the last commit's content)

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` | 1 on the first run, then 0 (see below); final `pnpm exec vitest run --maxWorkers=6`: 463 files, 10641 tests, 0 |
| `pnpm test:tstyche` | 0 (108 files, 582 tests, 2 skipped as before) |
| `node scripts/check-house-style.mjs` | 0 (917 files clean, no budget row named a deleted file) |
| `pnpm spec:api` | 0 (1157 exports documented) |
| `pnpm spec:package` | 0 |
| `pnpm test:bdd` | 0 |
| `node scripts/spec-revise.mjs --check` | 0 |
| `bash spec/scripts/verify-traceability.sh --strict` | 0 (after deviation 1; 508 test paths exist) |
| `pnpm --filter @qadi/example-nextjs typecheck` | 0 |
| `pnpm lint`, `pnpm build`, `pnpm circular`, `pnpm spec:examples`, `pnpm spec:website-examples` | 0 each |

The first unrestricted `vitest run` (host load average about 170) failed one test, `packages/predicate-sql/test/EngineAgreement.test.ts` ("policies with a deny row that cannot be established agree with evaluate"), with `Test timed out in 30000ms`. It is a real-SQL-engine test unrelated to devtools; it passed alone (13 of 13, 11 s) and the whole suite passed with `--maxWorkers=6`. No budget table in AGENTS.md or `check-house-style.mjs` named a deleted file, so none changed. `pnpm-lock.yaml` is unchanged. The `122-29-base.sha` file is committed with Task 1. `requirements.mark-complete` was not run (instruction).

## Known Stubs

None.

## Threat Flags

None. The change removes a published export and tests; it adds no endpoint, auth path or file access.

## Self-Check: PASSED

- `122-29-base.sha`, this SUMMARY, `packages/devtools/src/react/index.ts`, `packages/devtools/test/surface.tst.ts` exist.
- `packages/devtools/src/react/DevtoolsDock.tsx` and all eighteen deleted test files and helpers are absent.
- Commits 3658dee32 and 19696d75d are ancestors of HEAD (`commits: 2` measured from the ledger).
- `git grep -q -e DevtoolsDock -- . ':!*CHANGELOG.md' ':!.changeset' ':!.planning' ':!reports' ':!spec' ':!AGENTS.md' ':!apps/website/src/content/docs/docs/reference/upgrading.md'` exits 1; `packages/devtools/src` and `packages/devtools/test` alone exit 1.
