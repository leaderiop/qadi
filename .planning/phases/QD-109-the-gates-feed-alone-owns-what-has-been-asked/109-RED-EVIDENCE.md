# Phase 109 RED evidence

phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf

`git diff bcf4b5df8b2bc68bde0d118b0de48974746e4ddf -- packages` is empty: no file under `packages/` has changed since the base.

`node --version`: v26.13.0

## Base suites

All four were run on the unchanged tree, stdin closed, one at a time with no other vitest or Stryker process running.

| Command | Result |
| ------- | ------ |
| `pnpm exec vitest run --project devtools --reporter=json --outputFile=reports/109-base.json` | exit 0, 118 files, 2186 tests passed, 0 failed |
| `pnpm test:tstyche` | exit 0, 90 files passed, 508 tests passed (2 skipped), 1103 assertions passed (6 skipped) |
| `pnpm test:bdd` | exit 0, 34 files, 570 tests passed |
| `pnpm typecheck` | exit 0 |

### Passing tests of the files this phase edits

| File | Passing tests |
| ---- | ------------- |
| `test/model/Gates.test.ts` | 38 |
| `test/model/Gates.join.characterisation.test.ts` | 2 |
| `test/model/GatesFeed.test.ts` | 36 |
| `test/model/DockModel.test.ts` | 69 |
| `test/model/DockModel.characterisation.test.ts` | 15 |
| `test/model/ConfigureRule.test.ts` | 20 |
| `test/react/QuestionsPanel.feed.characterisation.test.tsx` | 18 |
| `test/react/QuestionsPanel.characterisation.test.tsx` | 12 |
| `test/react/ConfigureFirstRender.characterisation.test.tsx` | 11 |
| `test/react/DiagnosticsScreens.test.tsx` | 11 |

## Mutation base

`pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/Gates.ts,packages/devtools/src/model/GatesFeed.ts,packages/devtools/src/model/DockModel.ts < /dev/null`
exited 0 (251 mutants, 2 minutes 20 seconds): `Gates.ts` 100 (67 killed), `GatesFeed.ts` 100 (126 killed), `DockModel.ts` 100 (58 killed), no open mutant.

## Coverage base (`109-coverage-base.json`)

| File | Lines | Branches | Functions | Statements |
| ---- | ----- | -------- | --------- | ---------- |
| `packages/devtools/src/model/Gates.ts` | 100 | 100 | 100 | 100 |
| `packages/devtools/src/model/GatesFeed.ts` | 100 | 100 | 96 | 100 |
| `packages/devtools/src/model/DockModel.ts` | 100 | 100 | 100 | 100 |
| `packages/devtools/src/react/QuestionsPanel.tsx` | 100 | 100 | 100 | 100 |
| devtools total (`packages/devtools/src/**`) | 99.83 | 98.86 | 99.52 | 99.71 |

The coverage run is `pnpm exec vitest run packages/devtools/ --coverage.enabled --coverage.include='packages/devtools/src/**' --coverage.exclude=packages/devtools/src/index.ts --coverage.exclude=packages/devtools/src/react/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/109-coverage-base < /dev/null` (118 files, 2186 tests passed).
It selects by path and not by `--project devtools`: with vitest 5.1.0 a `--project` filter instruments nothing (the summary holds a `total` of 0 files, for `core` as well as `devtools`), and the close must use the same line.

## Surface base (`109-surface-base.json`)

953 exports over 10 entries, taken after `pnpm build` at the same `phase_base`.

Plans 109-02 to 109-07 append their RED and scratch-variant evidence below.
