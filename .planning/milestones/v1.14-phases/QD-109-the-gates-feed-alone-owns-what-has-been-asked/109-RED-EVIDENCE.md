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

## Plan 03: the characterisation audit and the forecast

`109-characterisation-audit.mjs` (run from the repo root, stdin closed) compares the working tree with `phase_base` and prints one line per characterisation file under `packages/devtools/test`. Its rules are those of the plan: the 12 files that are not named are byte-identical to the base; the feed panel's changed `GOLDEN` keys are a subset of cells 3, 5 and 6 plus the owner's `approvedKeys`; the panel golden's, a subset of `approvedKeys`; ConfigureFirstRender changes only its header and `STARTING`/`STARTING_B`, to the base value with `questions=Unsampled` replaced by the recorded `startingLine`; the lens file changes only its header, its imports and `snapshotOf` (the declaration runs to the line before the next blank one); the join golden passes `109-golden.mjs retained`, or `halves` with exactly the 12 unsampled cells moved.

Seen passing on the unchanged tree (every file `unchanged`, the join golden `ok`): exit 0.

Seen failing once. A scratch edit of one character of the feed panel's `"1 thunk rows, live poll"` value (`padding: 12px` to `padding: 13px`), a key outside cells 3, 5 and 6:

```
FAIL react/QuestionsPanel.feed.characterisation.test.tsx :: GOLDEN key moved without approval: 1 thunk rows, live poll
ok model/Gates.join.characterisation.test.ts
```

Exit 1. A second scratch edit, one character of ConfigureFirstRender's `OFF` line, failed too (`line 131 added outside the two lines`). Both were reverted with `git checkout -- <file>`, and the audit exits 0 again; `git diff --quiet -- packages` exits 0.

### The forecast, first run

Scratch: `packages/devtools/src/model/Gates.ts`, `fromAsked`: the `Unhanded` arm answers `QUESTIONS_ABSENT` whatever `unsampled` says, and the `Read` arm answers `rowsView(questions, rowOf)` whatever `unsampled` says. Alone (no other vitest or Stryker process), `pnpm exec vitest run --project devtools --reporter=json --outputFile=reports/109-forecast.json < /dev/null`: 2196 tests, 21 failed. Reverted with `git checkout -- packages/devtools/src/model/Gates.ts`; `git diff --quiet -- packages` exits 0.

Characterisation files that fail: `QuestionsPanel.feed`, `QuestionsPanel`, `ConfigureFirstRender`, and no other. `DockModel.characterisation`, `QuestionsPanel.hydration`, `Lens.dock`, `Lens.questions`, `DockFrame.*`, `StopNotices` and `ServicesPanel` do not move, and the join golden (both `it`s) passes.

Every other failing test, by file:

| File | Test | Why it fails | Covered by |
| ---- | ---- | ------------ | ---------- |
| `DockModel.questions.test.ts` | a supplied list wins and the thunk is never called, at configure or on the cadence | plan 02's RED: the feed does not own precedence yet | D-15 |
| `GatesFeed.supplied.test.ts` | five tests (feed read is the list; list taken away; fresh equal list; moving only the thunk or the interval; list over a throwing thunk) | plan 02's RED: the feed does not own precedence yet | D-15 |
| `DockModel.test.ts` | M32 b "a poll that has not sampled reads Unsampled, and Absent once it has" | the poll no longer decides the view | D-16 |
| `DockModel.test.ts` | the questions store moves once per key field | the "unsampled flag" mover row no longer moves; the "poll's status" quiet row is plan 02's RED | D-16 |
| `DockModel.test.ts` | J4 "a Starting poll withholds the thunk's rows but states its failure" | rewritten as the property it now states | D-16 |
| `DockModel.test.ts` | J6 "the questions input is paced by its own interval" | plan 02's RED: the cadence still follows the diagnostics interval | D-12 |
| `Gates.test.ts` | joinQuestions "no questions is Unsampled while the poll has not sampled, and Absent once it has" | the unsampled flag is gone | D-08, D-16 |
| `DiagnosticsScreens.test.tsx` | D5 "a poll stopped before any sample states the stop and withholds the not-handed copy" | `qadi-questions-absent` is now shown | owner decision |

The characterisation moves, with the value the run measured. The cells' markup is quoted as the `GOLDEN` source writes it (escaped quotes), the part that differs from the base value, which the base value lacks entirely and which sits between the pick button's `</div>` and the hydration block's `<div style=\"margin-top: 10px;\" …>`:

| File | Test or key | Base value | Forecast value | Covered by |
| ---- | ----------- | ---------- | -------------- | ---------- |
| `QuestionsPanel.feed.characterisation.test.tsx` | `3 thunk handed, poll starting` (1533 chars) | no question block, no absent note | 3590 chars: three question blocks, `doc:read` (`no resource`, with `highlight 1` and its `Can` / `Allowed` instance), `doc:read` (`doc-1`, `asked, nothing mounted`) and `admin` (`no resource`, `asked, nothing mounted`) | D-17 |
| `QuestionsPanel.feed.characterisation.test.tsx` | `5 no thunk, poll starting` (1533 chars) | no question block, no absent note | 1731 chars: `<p style=\"color: #8b93a3;\" data-testid=\"qadi-questions-absent\">No atom set was handed to the dock. Pass <code>questions</code> — usually <code>atoms.asked()</code> — to list what has been asked.</p>` | D-17 |
| `QuestionsPanel.feed.characterisation.test.tsx` | `6 thunk handed, stopped before a sample` (2449 chars) | no question block | 4506 chars: the same three question blocks as cell 3 | D-17 |
| `QuestionsPanel.characterisation.test.tsx` | `questions absent, unsampled` (1533 chars) | no absent note | 1731 chars: the same `qadi-questions-absent` paragraph as cell 5 | owner decision |
| `ConfigureFirstRender.characterisation.test.tsx` | `STARTING` (C1, C2) | `const STARTING = "diag=Starting unsampled=true gates=Listed[a] questions=Unsampled";` | `diag=Starting unsampled=true gates=Listed[a] questions=Rows` | owner decision (D-17 forecast `Absent`; the test hands `questions: asked`) |
| `ConfigureFirstRender.characterisation.test.tsx` | `STARTING_B` (C7, C8, C9) | `const STARTING_B = "diag=Starting unsampled=true gates=Listed[b] questions=Unsampled";` | `diag=Starting unsampled=true gates=Listed[b] questions=Rows` | owner decision |
| `DiagnosticsScreens.test.tsx` | D5: `queryByTestId("qadi-questions-absent")` expected `null` | the not-handed copy is withheld | `<p style="color: #8b93a3;" data-testid="qadi-questions-absent">No atom set was handed to the dock. Pass <code>questions</code> — usually <code>atoms.asked()</code> — to list what has been asked.</p>` | owner decision |

The base cells 3, 5 and 6 and the golden's "questions absent, unsampled" read the poll's lack of a sample as `Unsampled`, which draws nothing; the forecast draws the thunk's view in its place, and only there. The three question blocks of cells 3 and 6 are the rows of `ASKED` (`canRead`, `canRead` on `doc-1`, `isAdmin`), joined to the one mounted guard.

### The forecast, second run (the cadence change of plan 109-07)

Both scratches: the one above, and in `DockModel.ts`'s `feedInputsOf` the gates record's `intervalMillis: inputs.diagnostics?.intervalMillis` replaced by `intervalMillis: undefined`. Alone, `--outputFile=reports/109-forecast-cadence.json`: 2196 tests, 25 failed. Both files reverted with `git checkout --`; `git diff --quiet -- packages` exits 0.

No characterisation fails here that did not fail in the first run: the feed panel's cell built with `diagnostics: { collector: dying(1), intervalMillis: 10 }` does not move, so this run needs no cadence-only input addition to a characterisation cell. The four tests that newly fail are plan 109-07's inventory, none a characterisation:

- `ConfigureRule.test.ts`: CR24 "a complete dock record maps onto its feeds, the diagnostics interval reaching the gates, …"
- `DockRegistryReads.test.tsx`: "a re-render that moves an input of the gates feed reads the registry once"
- `QuestionsPanel.thunk.test.tsx`: Q1 "a thunk that throws is stated in the questions panel, and the poll keeps running"
- `QuestionsPanel.thunk.test.tsx`: Q4 "a thunk that throws and then answers mends with no residue"

### The three moves D-17 does not name

1. `QuestionsPanel.characterisation.test.tsx`, "questions absent, unsampled": its view becomes `Absent`.
2. `ConfigureFirstRender.characterisation.test.tsx`, `STARTING` and `STARTING_B`: `questions=Unsampled` becomes `questions=Rows`, because the test hands `questions: asked`; D-17 forecast `Absent`.
3. `DiagnosticsScreens.test.tsx`, D5: a poll stopped before any sample shows the not-handed copy instead of withholding it.

Task 2's comparison: the forecast lists exactly these three, plus D-17's named cells 3, 5 and 6, and no cadence-only input change. The owner's recorded answer (below) covers all of them.

## Plan 03: the owner's decision

The orchestrator put the three moves above to the owner in one AskUserQuestion on 2026-12-01, before this plan ran. The owner's answer, verbatim: "Approve all (Recommended)". It approves amending the panel golden's "questions absent, unsampled" to the `Absent` view, ConfigureFirstRender's `STARTING`/`STARTING_B` to the measured `questions=Rows`, and DiagnosticsScreens D5 to show the not-handed copy, and it also approves cadence-only input additions (`questionsIntervalMillis` added where a cell set only the diagnostics `intervalMillis`, expected values unchanged). The forecast needed none of those additions.

`109-owner-decision.json` records `decision: "approve"`, `date: "2026-12-01"`, `approvedKeys: ["questions absent, unsampled"]`, `startingLine: "questions=Rows"`, `d5: "approved"` and the forecast values. The audit reads `approvedKeys` and `startingLine` from it. Plans 109-04 onward may run.

## Plan 04: the tracer

Commit 17856a3c (`feat(109-04): a supplied list wins inside the gates feed, and the thunk is not read`). Run alone, stdin closed, `reports/109-tracer.json`: 84 tests, 3 failed, and the 3 are exactly the dock rows plan 109-05 turns green (the two poll rows and the no-source row). `pnpm test:tstyche`, `pnpm typecheck`, `pnpm lint` and the characterisation audit exit 0.

### RED to green

| File | Title | Base | Now |
| ---- | ----- | ---- | --- |
| `DockModel.questions.test.ts` | a supplied list wins and the thunk is never called, at configure or on the cadence | red | green |
| `GatesFeed.supplied.test.ts` | a supplied list is the feed's read, and the thunk is neither called nor ticked | red | green |
| `GatesFeed.supplied.test.ts` | a configure that takes the list away reads the thunk in that configure and restarts its cadence | red | green |
| `GatesFeed.supplied.test.ts` | a fresh list equal to the held one is read as the list handed | red | green |
| `GatesFeed.supplied.test.ts` | while a list is supplied, moving only the thunk or the interval calls nothing and publishes nothing | red | green |
| `GatesFeed.supplied.test.ts` | a supplied list wins over a thunk that throws, and no failure is stated | red | green |
| `GatesFeed.supplied.test.ts` | a configure that hands a thunk publishes once, and that publish already carries the thunk's read | green | green |
| `QuestionsPanel.feed.characterisation.test.tsx` | 8 a supplied list wins over the thunk | green | green |
| `DockModel.questions.test.ts` | the three poll rows (starting; stopped before a sample; no source) | red | red (plan 109-05) |

### Scratch variants

Each run alone, then reverted with `git checkout -- packages/devtools/src/model/GatesFeed.ts`; `git diff --quiet -- packages` exits 0 after each.

| Scratch | Edit | Expected | Observed | Verdict |
| ------- | ---- | -------- | -------- | ------- |
| Equal memo | in the supplied branch, `previous.questions === supplied` replaced by `Equal.equals(previous.questions, supplied)` (D-06's wording), run `GatesFeed.supplied.test.ts` | "a fresh list equal to the held one is read as the list handed" fails | 6 tests, 1 failed: `a fresh list equal to the held one is read as the list handed`, `AssertionError: expected +0 to equal 1` (the feed kept the held read, so the fresh list was never published) | the row distinguishes the two memos; identity is load-bearing |
| No branch | the supplied branch made unreachable, so the thunk is read while a list is supplied as the join used to, run `GatesFeed.supplied.test.ts` and `DockModel.questions.test.ts` | the "never called" rows fail with a non-zero thunk count | 10 tests, 9 failed: `a supplied list wins and the thunk is never called, at configure or on the cadence`, `AssertionError: expected 1 to equal +0`; `a configure that takes the list away ...`, `expected 1 to equal +0`; `while a list is supplied, moving only the thunk or the interval ...`, `expected 1 to equal +0`; the feed-read row, `a fresh list` row and the throwing-thunk row fail too, and the 3 poll rows keep failing as on the base | the precedence lives in the feed, and nothing else holds it |

### The D-06 deviation

D-06 words the supplied branch's memo as `Equal.equals`; the tracer keeps the previous `Read` only when it already holds the same array (identity). The dock's join reads the supplied list by identity today, and D-17 forbids moving any other characterisation value, so a fresh equal list has to publish a `Read` of the list handed, as the base showed it. The Equal-memo scratch above fails a pinned row, so the choice is seen, not argued. Plan 109-05 measures the dock-level consequence when the join reads the feed alone. The thunk branch keeps its `Equal.equals` memo unchanged.

## Plan 05: the join reads the feed alone

Commit 43738fec (`refactor(109-05): the questions view is decided by the gates feed alone`). Run alone, stdin closed, `reports/109-05.json`: 2193 tests, 1 failed, and the 1 is `DockModel.test.ts` J6 (plan 109-07's), no file failed to load. `pnpm test:tstyche` (90 files, 508 tests passed, 2 skipped), `pnpm typecheck`, `pnpm lint` and `109-characterisation-audit.mjs` exit 0; the audit prints `ok` for the feed panel, the panel golden, ConfigureFirstRender, the lens questions file and the join golden, and `unchanged` for the other 12. `git diff` of the join golden shows no added or removed `expected:` line.

### RED to green

| File | Title | Plan 02 base | Now |
| ---- | ----- | ------------ | --- |
| `DockModel.questions.test.ts` | a thunk's rows are shown while the diagnostics poll is starting | red | green |
| `DockModel.questions.test.ts` | a thunk's rows are shown after the diagnostics poll stopped before its first sample | red | green |
| `DockModel.questions.test.ts` | with no question source handed, a starting poll reads as absent | red | green |
| `DockModel.questions.test.ts` | a supplied list wins and the thunk is never called, at configure or on the cadence | red | green (since plan 04) |
| `DockModel.test.ts` | the questions store moves once per key field (quiet rows "the poll's status", "the poll's stop before a sample") | red | green |
| `DockModel.test.ts` | J6: the questions input is paced by its own interval, never by the diagnostics interval | red | red (plan 109-07) |

### Scratch variants

Each run alone, then reverted with `git checkout -- <file>`; `git diff --quiet -- packages` exits 0 after each.

| Scratch | Edit | Expected | Observed | Verdict |
| ------- | ---- | -------- | -------- | ------- |
| Two parents | `DockModel.ts`: the questions store takes `parents: [gatesFeed, shownReading]`, key `() => ({ feed: gatesFeed.getSnapshot(), status: shownReading.getSnapshot().status })`, `compute: (k) => joinQuestions(k.feed)`; run `DockModel.test.ts`, `DockModel.questions.test.ts`, `ConfigureRule.test.ts` | "the questions store moves once per key field" fails on a quiet status row | 4 failed: CR22, M34, "the questions store moves once per key field", J6. The table test stops at its first failing quiet row, which is "the poll's status while questions are supplied": `AssertionError: a status flip with supplied questions keeps the snapshot: expected { gates: { _tag: 'Absent' }, …(2) } to equal { gates: { _tag: 'Absent' }, …(2) }`. A scratch copy of `DockModel.test.ts` (deleted, never committed) whose table ran only the row "the poll's status" fails too: `AssertionError: a status flip with a thunk keeps the snapshot: expected { gates: { _tag: 'Absent' }, …(2) } to equal { gates: { _tag: 'Absent' }, …(2) }` | the single parent is load-bearing; the poll's status moves the store the moment it is a parent |
| Equal memo | `GatesFeed.ts` supplied branch: `previous.questions === supplied` replaced by `Equal.equals(previous.questions, supplied)`; run `DockModel.characterisation.test.ts`, `DockModel.test.ts`, `QuestionsPanel.feed.characterisation.test.tsx`, `GatesFeed.supplied.test.ts`, `DockModel.questions.test.ts`, `ConfigureRule.test.ts` | a row that re-supplies an equal fresh list names the held array, not the one handed | 3 failed: `GatesFeed.supplied.test.ts` "a fresh list equal to the held one is read as the list handed" (`expected +0 to equal 1`); `DockModel.characterisation.test.ts` "a guard, two moving configures and a repeat notify the stores in one fixed order" (`expected [ 'questions', 'services', …(2) ] to deeply equal [ 'questions', 'services', …(3) ]`: the repeat configure publishes nothing to the questions store); J6 as before. No feed panel cell moved | the identity memo is held at the dock by one characterisation row as well as by the feed's own test, which is what D-17's "no other characterisation value moves" needs |

### The inventory of moved expectations

Every row is the working-tree change of commit 43738fec outside the join golden's `TABLE`.

| File | Test or key | Before | After | Covered by |
| ---- | ----------- | ------ | ----- | ---------- |
| `DockModel.test.ts` | M32 title | "…the questions view says unsampled, absent, empty or rows" | "…says absent, empty or rows" | D-16 |
| `DockModel.test.ts` | M32 b | "a poll that has not sampled reads Unsampled, and Absent once it has…"; asserts `Unsampled` while Starting | "M32 b: with no question source, the questions view is Absent before the poll samples and after"; asserts `Absent` at both points | D-15, D-16 |
| `DockModel.test.ts` | J4 | "a Starting poll withholds the thunk's rows but states its failure"; `Unsampled` | "J4: a Starting poll does not withhold the thunk's rows, and a thunk's failure is stated"; `Rows` for the answering thunk, `Failed` for `down` | D-15, D-16 |
| `DockModel.test.ts` | `questionsMoves` row "the unsampled flag" | a mover (1 notification on the poll's first sample) | removed; the services table's row of that name stays (ADR-QD-198) | D-16 |
| `ConfigureRule.test.ts` | CR22 (measured) | questions 2 while the poll layer is building, 3 once built; title "…2, 2, 2, 2, 0, 1, 0, 2, 1, 1 and 0 … one more on four stores" | questions 1 and 1; title "…2, 2, 2, 2, 0, 1, 0, 1, 1, 1 and 0 … one more on three stores" (the shown reading no longer moves the questions store) | D-09, measured |
| `Gates.test.ts` | `sourcesWith` | `joinSourcesOf(...)` with `supplied` and `pollUnsampled` | `feedWith({ registry, asked })`; rows that passed `supplied` pass `asked: AskedRead.Read({ questions })` | D-08 |
| `Gates.test.ts` | "no questions is Unsampled while the poll has not sampled, and Absent once it has" | two asserts | "no question source handed reads Absent" | D-08, D-16 |
| `Gates.test.ts` | the failed-and-unsampled loop | failed read, and failed read with `pollUnsampled` | "a failed read of the question source is stated with its reason": the failed read only | D-08 |
| `Gates.test.ts` | "supplied questions win over a thunk's failure, which is then not stated" | present | deleted (that precedence is the feed's, pinned by `GatesFeed.supplied.test.ts`'s throwing-thunk row) | D-06, D-16 |
| `Gates.join.mutation.test.ts` | the whole file | pins `joinSourcesOf` | `git rm`; its only subject is gone | D-16 |
| `Gates.tst.ts` | the join pin | "the join's input cannot carry supplied questions and an unsampled flag together" | "the join takes the feed's snapshot and nothing beside it"; still 2 callable pins | D-08 |
| `surface.tst.ts` | `@ts-expect-error` pins of `joinSourcesOf` and `JoinSources` | 2 pins | deleted: the names no longer exist | D-08 |
| `Lens.adapter.test.tsx`, `Lens.questions.characterisation.test.tsx` | the input to `joinQuestions` | `joinSourcesOf({ registry, asked: Unhanded }, [], false)` | `{ registry, asked: AskedRead.Read({ questions: [] }) }`; imports only | D-17 (lens file: the audit's header, imports and `snapshotOf`) |
| `questionsPanelInput.ts` | doc | an `unsampled` paragraph | removed (the view has no such case) | D-08 |
| `QuestionsPanel.feed.characterisation.test.tsx` | `GOLDEN` cell 3 | 1531 chars, no question block | 3588 chars (3590 as source): three question blocks | D-17, equal to the forecast |
| same | `GOLDEN` cell 5 | 1531 chars | 1729 chars (1731): the `qadi-questions-absent` paragraph, byte-equal to the forecast's | D-17 |
| same | `GOLDEN` cell 6 | 2447 chars | 4504 chars (4506): the same three blocks | D-17 |
| `QuestionsPanel.characterisation.test.tsx` | "questions absent, unsampled" | 1531 chars | 1729 chars (1731): the absent paragraph | owner decision |
| `ConfigureFirstRender.characterisation.test.tsx` | `STARTING`, `STARTING_B` | `questions=Unsampled` | `questions=Rows` (`startingLine`) | owner decision |
| `DiagnosticsScreens.test.tsx` | D5 | "…and withholds the not-handed copy"; `isNull(qadi-questions-absent)` | "…and shows the not-handed copy"; `isNotNull(qadi-questions-absent)` | owner decision |

The four moved goldens were measured by a scratch copy of each characterisation file (deleted) that appended the actual markup to a file in place of the assertion, and compared with the forecast: the lengths equal the forecast's counts (3590, 1731, 4506, 1731 as source, two quote characters more than the parsed value); removing the inserted question blocks (cells 3 and 6) or the absent paragraph (cell 5 and the panel golden) from the measured value gives the base value exactly; the paragraph equals the forecast's text. The audit then exits 0.

### Deviations

- **The join golden's adapter and the structural registry (D-18).** The adapter builds each cell's feed with a structural registry (`{ instances: () => own array, subscribe: () => () => {} }`), not `makeGateRegistryDouble`: the dock's path reads `instances()`, and the golden names the registry's own array by identity, which the structural registry keeps.
- **The throw values (D-18).** `causeMessage(Cause.die(new Error("thunk threw")))` is `Error: thunk threw` followed by a stack trace naming checkout paths; `causeMessage(Cause.die("thunk threw"))` is `Error: thunk threw`. Neither is the cell's `thunk threw`, so the fallback applies: each cell's feed throws the cell's own reason text as a bare string, the adapter asserts the feed's stated reason contains the cell's text and the cell's own tag, and it joins the cell's own `Failed` read. A `Failed` asked read whose cell supplies a list is the feed's `Read` of the list (the thunk is not read), and the adapter keeps it.
- **A verify grep that cannot reach 0.** The plan's second verify command counts `git grep -e "Unsampled: "` hits in devtools src and test and expects 0. Three hits remain by the plan's own text: `isUnsampled: (status…` (`DiagnosticsFeed.ts`, which the services and hydration keys keep, ADR-QD-198) and the golden's `pollUnsampled` field and its use (`Cell` and the axes do not change until plan 109-06). The other four names have 0 hits.

## Plan 06: the join golden's second commit

Commit a0f28fcf (`test(109-06): the join golden loses its poll axis, 96 cells to 48`).

`node 109-golden.mjs retained` before the edit (plan 02 section): exit 1, `kept 48 now 96`. After: exit 0, `kept 48 now 48`. The 48 kept rows are the base table's `poll=sampled` rows, ids stripped of ` poll=sampled`, same order, `expected` literals untouched (a script over the file text removed each unsampled row and stripped the suffix; the adapter did not name `pollUnsampled`, so nothing there changed).

Row counts: 96 at base, 96 after the flip (plan 02), 48 now. `/usr/bin/grep -c '^  { id: "registry='` is 48; the only `poll` left in the file is the header's dated line. Counts the golden asserts now: 48 rows and 48 distinct ids, 24 cells with no registry array, 12 with the empty registry.

`109-characterisation-audit.mjs`: exit 0, `ok model/Gates.join.characterisation.test.ts`. The golden alone: `Tests  2 passed (2)`. `pnpm typecheck`: exit 0.

`pnpm exec vitest run --project devtools --reporter=json --outputFile=reports/109-06.json`: 2193 tests, 2192 passed, one failed: `J6: the questions input is paced by its own interval, never by the diagnostics interval` (plan 109-07's). `pnpm test:tstyche`: 90 files, 508 passed, 2 skipped, exit 0.

## Plan 07: the questions' own cadence

Commits 0fe17af5 (`feat(109-07): the questions have their own cadence`) and b12c834e (`feat(109-07): export the questions' default cadence`).

`pnpm exec vitest run --project devtools --reporter=json --outputFile=reports/109-07.json`, alone, stdin closed, after the first commit: 2194 tests, 0 failed, 0 failed suites. J6 ("the questions input is paced by its own interval, never by the diagnostics interval") was the one failure after plan 06 and is green now; the one added test is `with no interval handed, the cadence is the questions default` in `GatesFeed.test.ts`.

### The cadence-inventory rows moved (plan 03's second forecast)

| File | Test | Before | After |
| ---- | ---- | ------ | ----- |
| `ConfigureRule.test.ts` | CR24 | title "…the diagnostics interval reaching the gates…"; `on` handed only `diagnostics: { layer, intervalMillis: 250 }` and expected `on.gates.intervalMillis` 250 | title "…each with its own interval…"; `on` also hands `questionsIntervalMillis: 300` and expects `on.gates.intervalMillis` 300 and `on.diagnostics.intervalMillis` 250; `off.gates.intervalMillis` stays `undefined` |
| `DockRegistryReads.test.tsx` | "a re-render that moves an input of the gates feed reads the registry once" | `inputs(interval)` added `diagnostics: { layer, intervalMillis: interval }` | `inputs(interval)` hands `questionsIntervalMillis: interval`, no diagnostics; assertion unchanged (reads +1) |
| `QuestionsPanel.thunk.test.tsx` | Q1, Q4 | `diagnostics: { intervalMillis: 10 }` paced the thunk | `questionsIntervalMillis: 10` paces it; `diagnostics` stays because both assert `status()` is `Live` |
| same | Q2, Q3 | `diagnostics: { intervalMillis: 10 }` | `questionsIntervalMillis: 10`, no diagnostics |
| same | Q5 | `diagnostics: { intervalMillis: 10 }` | unchanged: no thunk tick is awaited, and it asserts `status()` |

`questionsProp`'s parameter is `DevtoolsDockProps` now. The ninth input is also listed in `dockMovers`, CR16, CR17, `ConfigureInputs.tst.ts`, `DockModel.listeners.test.ts` (`wanted()` hands 700 ms; `applied` asserts at least 3 thunk reads after its 2-second tick) and `surface.tst.ts`'s dock pin.

No characterisation file was edited. `109-characterisation-audit.mjs`: exit 0 after the first commit; every characterisation `ok` or `unchanged`.

### Verdicts

- `pnpm typecheck`: exit 0. `pnpm lint`: exit 0 (`house-style: 679 file(s) clean`). `pnpm test:tstyche`: 90 files, 508 tests passed, 2 skipped.
- `pnpm build` then `node scripts/check-api-surface.mjs` (gate 13): exit 0, `api-surface: 949 export(s) documented across 9 package(s)`.
- `pnpm circular`, after `GatesFeed.ts` dropped its `Diagnostics.ts` import: `✔ No circular dependency found!` (`Processed 246 files (2.3s) (69 warnings)`).

### Deviations

- **`surface.tst.ts` moved into the first commit.** The plan lists it in Task 2, but the dock pin there lists every key of `DevtoolsDockProps`, so `pnpm test:tstyche` (a Task 1 verify) fails the moment `DockModelInputs` gains the field. Its title and keys changed in `0fe17af5`; the barrel, `surface.test.ts` and `overview.md` rows followed in `b12c834e`.

## Plan 11: the close

Taken at HEAD `2224e632` (both tests below committed), alone on the tree, stdin closed, with the base's recorded invocations (the Stryker line and the path-selected coverage line in the `109-mutation.mjs` header). No Stryker configuration, `vitest.config.ts` or base record was edited (`git diff --stat bcf4b5df -- stryker.devtools.mjs stryker.config.mjs vitest.config.ts` is empty).

### Mutation

| File | Base | First close | Final close |
| ---- | ---- | ----------- | ----------- |
| `Gates.ts` | 100 | 100 | 100 |
| `GatesFeed.ts` | 100 | 99.31 (one survivor) | 100 |
| `DockModel.ts` | 100 | 100 | 100 |

The one survivor: `GatesFeed.ts` line 288, `ConditionalExpression` -> `false` on `now.supplied !== undefined` in `cadence`'s stop condition, so a supplied list beside a thunk forked a poll that read nothing. Two tests were added to `GatesFeed.supplied.test.ts`: "a tick that finds the thunk's list unchanged reads no registry and publishes nothing" (written first, from a misreading of the line, and it did not kill the mutant; it pins `tick`'s early return and stays) and "a supplied list leaves no pending sleep, built with it or configured to it, and the thunk beside it stays uncalled" (counts sleeps pending on the clock, as T9 does; it killed the mutant). The close was re-taken: `compare` exit 0, `fresh` exit 0 (mutants on added lines: `Gates.ts` 9, `GatesFeed.ts` 32, `DockModel.ts` 3, none open). No `109-mutation-equivalent.json` was written: no equivalent mutant is argued. `109-characterisation-audit.mjs` ran before each test commit: every characterisation `ok` or `unchanged`.

### Coverage

`pnpm exec vitest run packages/devtools/ --coverage.enabled …` (2196 tests, 119 files, all passed). `coverage compare` exit 0.

| File | Base (lines / branches / functions / statements) | Close |
| ---- | ------------------------------------------------ | ----- |
| `Gates.ts` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `GatesFeed.ts` | 100 / 100 / 96 / 100 | 100 / 100 / 96 / 100 |
| `DockModel.ts` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `QuestionsPanel.tsx` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| devtools total | 99.83 / 98.86 / 99.52 / 99.71 | 99.83 / 98.86 / 99.52 / 99.71 |

### Surface

`pnpm build`, then `node scripts/surface-diff.mjs snapshot …/109-surface-close.json` (954 exports over 10 entries), then `compare` of the base and the close:

```
ADDED @qadi/devtools DEFAULT_QUESTIONS_INTERVAL_MILLIS (value)
surface-diff: 1 difference(s)
```

One added value and nothing removed or re-kinded; the compare's exit 1 is its "differences found" status.

## Plan 12: the phase close

Taken at HEAD `7360b23e`, `PB` = `bcf4b5df8b2bc68bde0d118b0de48974746e4ddf` (the base record's `phase_base`; 39 commits in `PB..HEAD`), stdin closed, no vitest or Stryker process on the tree.

### The five audits

1. Characterisations. `node 109-characterisation-audit.mjs` exit 0: every characterisation is `unchanged` except the approved moves (`react/QuestionsPanel.feed`, `react/QuestionsPanel`, `react/ConfigureFirstRender`, `react/Lens.questions`, `model/Gates.join`, each `ok`). `node 109-golden.mjs retained` exit 0, last line `kept 48 now 48`.
2. Ids (WX-07). Added lines under `packages/*/src` and `features` that carry a D-number, GOWN-, WX-0, ARCH-147, a plan id or `Phase 109`: 0. Added `it(`, `it.effect(`, `describe(` or `test(` lines under `packages/*/test` (31 of them) that carry one: 0. Five src files changed (`index.ts`, `DockModel.ts`, `Gates.ts`, `GatesFeed.ts`, `QuestionsPanel.tsx`), no `features` file.
3. House rules (WX-04). Over the 88 added src lines the counts of ` as [A-Za-z{(]`, `!.`, `: any|<any>`, `switch (`, `fnUntraced`, `async |await `, `console.|process.env|Date.now|new Date(`, `Record<string, unknown>`, `Stryker disable` and `^+let ` are 0, except one hit of the cast pattern: the doc comment "questions either as a list or as a thunk to read" (`as a`, a word in prose, not a cast). `git diff --quiet bcf4b5df -- AGENTS.md scripts/check-house-style.mjs pnpm-lock.yaml` exit 0: no budget, rule or dependency moved.
4. Commits (D-01, D-04). Each of the 39 commits in `PB..HEAD` carries exactly one `Co-Authored-By` value, `Claude Opus 5.5 <noreply@anthropic.com>`; the forbidden-path scan over `git log --name-only` prints 0.
5. GOWN spot checks. `git grep -n -e joinSourcesOf -e JoinSources -e QUESTIONS_UNSAMPLED -- packages/devtools` prints nothing. `pnpm circular` exit 0 ("No circular dependency found", 246 files).

Note on the plan's own command: the pathspec `'packages/*/src'` that steps 2 and 3 give matches no file (git's pathspec needs the trailing `/*` for a glob over a directory), so run as written it counts 0 over an empty diff. The numbers above use `'packages/*/src/*'`, `'packages/*/test/*'` and `'features/*'`, which select the diff shown in the stat.

### The merge gate

`pnpm check:pr < /dev/null`, alone on the tree (no vitest or Stryker process before it started), at HEAD `7360b23e`: exit 0. It ran 18 of 19 steps (`pnpm mutation` is the one `check:pr` skips; the phase's mutation close is the Plan 11 section). No step was rerun and no budget, threshold, base record or characterisation value was edited to get here. Last lines of the run:

```
[run-check 16/18] pnpm spec:publish
publish-status: 9 package(s) and 6 document(s) agree on version (0.12.0)

[run-check 17/18] pnpm bench:self-test
self-test: 25 passed

[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
EXIT=0
```
