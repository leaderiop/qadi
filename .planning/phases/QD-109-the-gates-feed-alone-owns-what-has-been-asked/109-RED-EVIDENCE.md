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

## Plan 02: regressions red on the base

Commit f53c0bbc (`test(109-02): the questions view, the feed's precedence and the questions cadence, red on the base`). Run on the unchanged source (`git diff --quiet -- packages/devtools/src` exits 0), stdin closed: `pnpm exec vitest run --project devtools <the three files> --reporter=json --outputFile=reports/109-red-02.json` exits 1, no file failed to load, and no other row of `DockModel.test.ts` failed. `pnpm typecheck` and `pnpm lint` exit 0 on the base: every input record that carries a field the base lacks is bound to a `const` first.

| File | Title | Base |
| ---- | ----- | ---- |
| `DockModel.questions.test.ts` | a thunk's rows are shown while the diagnostics poll is starting | red |
| `DockModel.questions.test.ts` | a thunk's rows are shown after the diagnostics poll stopped before its first sample | red |
| `DockModel.questions.test.ts` | with no question source handed, a starting poll reads as absent | red |
| `DockModel.questions.test.ts` | a supplied list wins and the thunk is never called, at configure or on the cadence | red |
| `GatesFeed.supplied.test.ts` | a supplied list is the feed's read, and the thunk is neither called nor ticked | red |
| `GatesFeed.supplied.test.ts` | a configure that takes the list away reads the thunk in that configure and restarts its cadence | red |
| `GatesFeed.supplied.test.ts` | a fresh list equal to the held one is read as the list handed | red |
| `GatesFeed.supplied.test.ts` | while a list is supplied, moving only the thunk or the interval calls nothing and publishes nothing | red |
| `GatesFeed.supplied.test.ts` | a supplied list wins over a thunk that throws, and no failure is stated | red |
| `GatesFeed.supplied.test.ts` | a configure that hands a thunk publishes once, and that publish already carries the thunk's read | green |
| `DockModel.test.ts` | the questions store moves once per key field (new quiet row "the poll's status") | red |
| `DockModel.test.ts` | J6: the questions input is paced by its own interval, never by the diagnostics interval | red |

The new quiet row "the poll's stop before a sample" shares the table test with "the poll's status", so the test reports once. It was seen green on the base by a scratch copy of `DockModel.test.ts` (deleted, never committed) whose status row returned 0: "the questions store moves once per key field" passed, 1 passed. That covers the stop row, and `questionsMoves` is untouched.

First failure line of each red row, ANSI stripped, as vitest printed it:

- starting poll rows: `AssertionError: expected 'Unsampled' to equal 'Rows'`
- stopped-before-a-sample rows: `AssertionError: expected 'Unsampled' to equal 'Rows'`
- starting poll, no source: `AssertionError: expected 'Unsampled' to equal 'Absent'`
- supplied list at the dock: `AssertionError: expected 1 to equal +0`
- feed read is the list: `AssertionError: expected [ { policy: { …(2) } } ] to equal [ { policy: { …(2) } } ]`
- list taken away: `AssertionError: expected 1 to equal +0`
- fresh equal list: `AssertionError: expected +0 to equal 1`
- moving only the thunk or the interval: `AssertionError: expected 1 to equal +0`
- list over a throwing thunk: `AssertionError: expected true to be false`
- quiet row "the poll's status": `AssertionError: a status flip with a thunk keeps the snapshot: expected { gates: { _tag: 'Absent' }, …(2) } to equal { gates: { _tag: 'Absent' }, …(2) }` (with that assertion removed, the same row fails `AssertionError: the poll's status: expected 1 to equal +0`)
- J6: `AssertionError: expected 2 to equal 1`

## Plan 02: the join golden's first commit

Commit 70a587bb (`test(109-02): the join golden's unsampled half reads as its sampled half`).

`node 109-golden.mjs halves` before the edit: exit 1, `rows 96 same 36 diff 12`, differing ids:

```
registry=Unwatched asked=Unhanded supplied=absent poll=unsampled
registry=Unwatched asked=Empty supplied=absent poll=unsampled
registry=Unwatched asked=Listed supplied=absent poll=unsampled
registry=Empty asked=Unhanded supplied=absent poll=unsampled
registry=Empty asked=Empty supplied=absent poll=unsampled
registry=Empty asked=Listed supplied=absent poll=unsampled
registry=Listed asked=Unhanded supplied=absent poll=unsampled
registry=Listed asked=Empty supplied=absent poll=unsampled
registry=Listed asked=Listed supplied=absent poll=unsampled
registry=Failed asked=Unhanded supplied=absent poll=unsampled
registry=Failed asked=Empty supplied=absent poll=unsampled
registry=Failed asked=Listed supplied=absent poll=unsampled
```

After the edit: exit 0, `rows 96 same 48 diff 0`. `node 109-golden.mjs retained` exits 1 (`kept 48 now 96`): the axis is still there, so the check is seen failing.

The golden through the unchanged adapter (`pnpm exec vitest run --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts`): exit 1, 1 failed and 1 passed. The first `it` fails on its first cell:

```
AssertionError: registry=Unwatched asked=Unhanded supplied=absent poll=unsampled: expected { gates: 'Absent', …(4) } to deeply equal { gates: 'Absent', …(4) }
-   "questions": "Absent",
+   "questions": "Unsampled",
```

Scratch variant of the join:

- scratch: `packages/devtools/src/model/Gates.ts`, `fromAsked`
- edit: the `Unhanded` and `Read` arms ignore `unsampled` (`Unhanded: () => () => QUESTIONS_ABSENT`, `Read` returns `rowsView(questions, rowOf)`)
- expected: both `it`s pass, so the flipped half is exactly what the join decides once the poll leaves it
- observed: `Tests  2 passed (2)`
- verdict: confirmed
- revert: `git checkout -- packages/devtools/src/model/Gates.ts`; `git diff --quiet -- packages/devtools/src` exits 0

`pnpm circular` is not touched by this plan (no src or import change).
