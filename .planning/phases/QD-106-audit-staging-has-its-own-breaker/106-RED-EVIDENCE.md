# Phase 106 RED evidence

phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363

`git diff "$PHASE_BASE" -- packages` is empty: every run below is on the unchanged tree.

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/audit < /dev/null` | exit 0; Test Files 37 passed (37); Tests 760 passed (760) |
| `pnpm typecheck < /dev/null` | exit 0 (`tsc -b tsconfig.json && tsc -p tsconfig.test.json`) |

The thirteen files this phase edits, passing tests per file as vitest reported them (verbose reporter):

| File | Passing tests |
| ---- | ------------- |
| `packages/audit/test/AuditSinkDeadline.test.ts` | 19 |
| `packages/audit/test/AuditDecisionSinkLive.test.ts` | 36 |
| `packages/audit/test/AuditPortReply.test.ts` | 9 |
| `packages/audit/test/CircuitBreaker.test.ts` | 28 |
| `packages/audit/test/CircuitBreakerTable.test.ts` | 21 |
| `packages/audit/test/CircuitBreakerOptions.test.ts` | 40 |
| `packages/audit/test/Metrics.test.ts` | 19 |
| `packages/audit/test/AuditWriteOutcome.test.ts` | 36 |
| `packages/audit/test/UnwrittenRow.test.ts` | 15 |
| `packages/audit/test/AuditWriteExits.test.ts` | 22 |
| `packages/audit/test/AuditWriteOutput.test.ts` | 12 |
| `packages/audit/test/AuditLostAgreement.test.ts` | 20 |
| `packages/audit/test/Agreement.test.ts` | 1 |

## RED

Commit of the regressions: `9685e3ec` (`test(106-02): a record waits on a hung staging store whatever its breakers say`). `git diff "$PHASE_BASE" -- packages/audit/src` is empty: the source is the unchanged base.

Describe: `a record does not wait on a staging store its breaker has shed (ADR-QD-219)`, in `packages/audit/test/AuditSinkDeadline.test.ts`:

- `a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting`
- `a hung commit: once the staging breaker is open, a record settles without waiting on commit`

Command: `pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-red.json < /dev/null` (exit 1, as expected).

Counts the check printed: `red 2 by-assertion 2 outside 0 unloaded 0 passed 760` (failed 2 in total: the two above; the 760 passed are the base's 760).

First line of each failure message, as vitest printed it (an assertion, not a timeout):

- stage leg: `AssertionError: the record waited on the staging store: expected false to be true`
- commit leg: `AssertionError: the record waited on the staging store: expected false to be true`

These two turn green in plan 106-07, and every other audit test stays green from here to there except that an assertion only plan 106-07's inventory may move.

## Moved assertions

Inventory of `pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-07-inventory.json` after the source change (779 passed, 2 failed, no unloaded file). The two regressions pass and are not rows. No row is class (c): no owner checkpoint.

| file:line | title | before | after (the run) | class | regression mark / RED-evidence hit |
| --------- | ----- | ------ | --------------- | ----- | ---------------------------------- |
| `packages/audit/test/AuditSinkDeadline.test.ts:325` | `a stage past the deadline changes only the staging status and does not move the breaker` | `["Written/StageFailed", "Written/Committed"]` | `["Written/StageFailed", "Written/StageShed"]` | (b) design-forced: the staging breaker opened at the first staging timeout under the test's `failureThreshold: 1`, so the second record's stage is shed | no mark in the title, the describe (`AuditDecisionSinkLive — the deadline's boundaries`) or the lines above; no `*-RED-EVIDENCE.md` hit |
| `packages/audit/test/AuditSinkDeadline.test.ts:325` | `a commit past the deadline changes only the staging status and does not move the breaker` | `["Written/CommitFailed", "Written/Committed"]` | `["Written/CommitFailed", "Written/StageShed"]` | (b) design-forced: the commit timeout opened the staging breaker, so the second record's stage is shed | no mark; no `*-RED-EVIDENCE.md` hit |

Removed in Task 1, class (a) D-12, step A (forced by the deleted function): the row `the bound is the deadline times the store calls a probe makes before it settles` (`AuditSinkDeadline.test.ts`, was lines 513-526) and the `probeBoundOf` import, with `AuditStagingPort` from the import line.

Observed, not a row: `with staging wired, a claimed window is kept for two deadlines, the stage's and the write's` still passed in this run; D-12 step B replaces it in Task 3.

### Final edits (Task 3)

- Both (b) rows: the fixture kept `failureThreshold: 1` (the test is about the trail breaker not moving at a threshold of one, and `trail.written().length === 2` keeps that meaning); the assertion moved, second expected outcome `Written/Committed` to `Written/StageShed` for both legs, because the staging breaker opened at the first staging timeout. A fixture edit that kept the old value would have changed what the test is about (a staging store that never fails is not a test of a staging timeout), so the assertion moved. A one-line comment states why.
- D-12 step B (owner-approved, 2026-11-28; reason: the trail probe is now one store call, so its claimed window is kept for one deadline): `with staging wired, a claimed window is kept for two deadlines, the stage's and the write's` is replaced by `with staging wired, a claimed window is kept for one deadline, the write's`, same describe, scripted as the plan states (resetTimeoutMs 1000, storeCallTimeout 6 s; expected `["WriteFailed/Staged", "Skipped/Staged", "WriteFailed/Staged", "Skipped/Staged", "Written/Committed"]`).
- The live-probe regression `a probe still running when the reset timeout passes settles, and its success closes the breaker` was re-scripted in plan 106-04 and is untouched here; it passes.

## GREEN

After the source change, `pnpm vitest run packages/audit/test/AuditSinkDeadline.test.ts -t "a record does not wait on a staging store its breaker has shed" --reporter=json --outputFile=reports/106-07-green.json`: `regressions 2 passed 2`.

- `a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting`: passes (`WriteFailed/StageFailed`, `Skipped/StageShed`)
- `a hung commit: once the staging breaker is open, a record settles without waiting on commit`: passes (`Written/CommitFailed`, `Written/StageShed`)

Whole audit suite after Task 3 (`pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-07.json`): 37 files, 781 passed, 0 failed, 0 unloaded; `failed 0 one-deadline 1 two-deadline 0 unloaded 0`. `pnpm typecheck`, `pnpm lint` (house-style clean) and `pnpm circular` pass.

## RED (the default failureThreshold)

Regression: `a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit`, in `packages/audit/test/AuditSinkDeadline.test.ts`, describe `a record does not wait on a staging store its breaker has shed (ADR-QD-219)`. `git status --porcelain -- packages/audit/src` was empty for the run: the source is the reviewed code, unedited.

Command: `pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-13-red.json < /dev/null` (exit 1, as expected).

Check line, verbatim: `red 1 outside 0 unloaded 0 by-assertion 1 passed 824`

First line of the failure message, as vitest printed it (an assertion, not a timeout): `AssertionError: the record waited on the staging store: expected false to be true`

Clock arithmetic: five hung commits each started at 0, 6, 12, 18 and 24 s and timed out 5 s later, so with a breaker of its own for commit the fifth failure opens it at 29 s, and the sixth and seventh records at 30 s sit inside the 30 s reset and shed their commit without waiting; on today's code one breaker serves both staging calls, each stage's success resets the count the failed commit raised, and the sixth record waits.

The regression commit is recorded in `106-13-SUMMARY.md`.

## Moved assertions (three breakers)

Inventory of `pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-14-inventory.json` after the source change of plan 106-14 and the identifier swap (`stagingBreakerTransitionsTotal` to `stageBreakerTransitionsTotal` in three test files, no assertion edited): 825 tests, 814 passed, 11 failed, 0 unloaded files; `pnpm typecheck` passes. The three regressions of `a record does not wait on a staging store its breaker has shed (ADR-QD-219)` pass (the commit-leg one after the owner-approved move, 2026-11-29, recorded in the plan's SUMMARY, not a row). Every other test of the 825 passes.

Regression check, for every row: no `*-RED-EVIDENCE.md` outside this one lists any of these titles; in this file the only hit is the first row, which is this phase's own earlier row of `## Moved assertions` (plan 106-07, class (b)), not a regression; no row's title, describe title or the comment lines above it carry "regression", "RED", "ticket #" or "issue #" (the one `regression` in `AuditSinkDeadline.test.ts` is its file header, which does not count).

| file:line | title | before | after (the run) | class | regression check |
| --------- | ----- | ------ | --------------- | ----- | ---------------- |
| `packages/audit/test/AuditSinkDeadline.test.ts:326` | `a commit past the deadline changes only the staging status and does not move the breaker` | `[outcome, "Written/StageShed"]` = `["Written/CommitFailed", "Written/StageShed"]` | `["Written/CommitFailed", "Written/CommitShed"]` | (b) design-forced: the commit breaker opened at the first commit timeout under `failureThreshold: 1`, where the one staging breaker did before; the second record's stage is admitted (the stage breaker is closed) and its commit is shed | no mark; hit only the row of plan 106-07 in `## Moved assertions` above (this phase's own earlier move of this row), no other file |
| `packages/audit/test/AuditWriteExits.test.ts:181` | `wired, staging breaker opens while the write runs` | `outcomePath` `"Written.CommitShed"` (the row's `path`) | `"Written.Committed"` | (b) design-forced: the harness opens the breaker for the commit leaf with a failing stage (`driveExit.ts`, the `shed` record), which now opens only the stage breaker, so the target's commit is admitted | no mark; no hit |
| `packages/audit/test/AuditLostAgreement.test.ts:100` | `Written.CommitShed: warns, durability Trail, no lost counter` | `o.lines.map(level)` `["Warn"]` | `[]` | (b) design-forced: same harness scene (`observeLeaf` over `driveExit`); the commit is admitted, so no commit-shed line is logged | no mark; no hit |
| `packages/audit/test/AuditLostAgreement.test.ts:239` | `written × commit shed: Written.CommitShed` | `` `${outcome._tag}.${outcome.staging._tag}` `` `"Written.CommitShed"` (row at line 200) | `"Written.Committed"` | (b) design-forced: same harness scene | no mark; no hit |
| `packages/audit/test/AuditWriteOutput.test.ts:226` | `Written.CommitShed: one warning, durable in the trail, staged and commit_shed, no lost counter` | `o.path` `"Written.CommitShed"` (row at line 187) | `"Written.Committed"` | (b) design-forced: same harness scene. Behind it, not yet reached, the row's line pin (:195) ends `because the staging breaker is open`, which D-19 changes to `because the commit breaker is open` | no mark; no hit |
| `packages/audit/test/AuditWriteOutput.test.ts:228` | `WriteFailed.StageShed: one warning, Lost, lost.write_failed.shed` | line (:206) `audit entry dropped: trail write failed and staging breaker open` | `audit entry dropped: trail write failed and stage breaker open` | (b) design-forced: the breaker's name in a word (`LOST_CLAUSE.shed`) | no mark; no hit |
| `packages/audit/test/AuditWriteOutput.test.ts:228` | `Skipped.StageShed: one warning, Lost, lost.skipped_open.shed` | line (:215) `audit entry dropped: circuit breaker open and staging breaker open` | `audit entry dropped: circuit breaker open and stage breaker open` | (b) design-forced: the breaker's name in a word | no mark; no hit |
| `packages/audit/test/AuditWriteOutcome.test.ts:237` | `Written, commit shed: its projection is exactly the documented report` | row (:90-:106) log message ends `because the staging breaker is open` | ends `because the commit breaker is open` | (b) design-forced: the breaker's name in a word (`COMMIT_SHED`) | no mark; no hit |
| `packages/audit/test/AuditWriteOutcome.test.ts:237` | `WriteFailed, stage shed: its projection is exactly the documented report` | row (:152-:166) log message `audit entry dropped: trail write failed and staging breaker open` | `audit entry dropped: trail write failed and stage breaker open` | (b) design-forced: the breaker's name in a word | no mark; no hit |
| `packages/audit/test/AuditWriteOutcome.test.ts:237` | `Skipped, stage shed: its projection is exactly the documented report` | row (:212-:226) log message `audit entry dropped: circuit breaker open and staging breaker open` | `audit entry dropped: circuit breaker open and stage breaker open` | (b) design-forced: the breaker's name in a word | no mark; no hit |
| `packages/audit/test/Metrics.test.ts:129` | `the staging breaker's transitions metric is declared once, with its own id` | `stageBreakerTransitionsTotal.id` (the swapped export, read as the staging breaker's) `"qadi_audit_staging_circuit_breaker_transitions_total"`; behind it (:135) description `Staging circuit breaker state transitions, by the state transitioned to.` | id `"qadi_audit_stage_circuit_breaker_transitions_total"`; description `Stage circuit breaker state transitions, by the state transitioned to.` | (b) design-forced: the renamed metric export now reads the stage metric's id and description | no mark; no hit |

Unrun, because the first failing assertion of its test stopped it (to be settled with the rows above): the words at `AuditWriteOutput.test.ts:195`, `AuditWriteOutcome.test.ts:102` (counted above), and `Metrics.test.ts:135`.

No row is class (c): the owner checkpoint is not triggered.

### Final edits (three breakers)

Each of the eleven rows above, in the order of the table. "Fixture" or "assertion" says what moved.

- `AuditSinkDeadline.test.ts:311-325` (row 1, assertion): the loop's tuples gain a fourth element, the second outcome each leg ends on (`Written/StageShed`, `Written/CommitShed`), and the assertion reads `[outcome, shed]`. `failureThreshold: 1` and `trail.written().length === 2` stay, because the test is about the trail breaker not moving. Reason: the first staging timeout counted against the stage breaker or the commit breaker, whichever call hung, and that breaker opened at threshold one; a fixture edit would have changed what the test is about. The comment says so; the title is unchanged.
- `AuditWriteExits.test.ts:151` (row 2, fixture and title): not the expected value. The harness's commit-shed scene was re-staged (`driveExit.ts`: the `shed` record's commit fails, opening the commit breaker, sent before the target), and the row's expected `Written.CommitShed` is back as the harness now reaches it. Retitled `wired, commit breaker open, write ok`.
- `AuditLostAgreement.test.ts:97` (row 3) and the matrix row `written x commit shed` (row 4): fixture, through the same harness change. Their expected values (`["Warn"]`, `Written.CommitShed`) are the original ones again. In the matrix the commit-shed column now opens the commit breaker under every trail outcome, so its three rows are three real scenes; the eighteen expected rows are unchanged.
- `AuditWriteOutput.test.ts` row 5 (`Written.CommitShed: …`): fixture, same harness change; its word pin (:195) now ends `because the commit breaker is open`, copied from `COMMIT_SHED` in `AuditWriteReport.ts` (assertion, the breaker's name in a word).
- `AuditWriteOutput.test.ts:206` and `:215` (rows 6 and 7, assertion): `... and stage breaker open`, from `LOST_CLAUSE.shed`.
- `AuditWriteOutcome.test.ts:102` (row 8), `:162` (row 9) and `:222` (row 10), assertion: the same three words.
- `Metrics.test.ts` (row 11, assertion and test split): `the stage breaker's transitions metric is declared once, with its own id` pins `qadi_audit_stage_circuit_breaker_transitions_total` and `Stage circuit breaker state transitions, by the state transitioned to.`; a sibling `the commit breaker's transitions metric …` pins the commit metric's id and description. `METRIC_ID_LITERAL_BUDGET`'s entry for the file moves 5 to 6 in the same commit.
- `AuditSinkDeadline.test.ts` `with staging wired, a claimed window is kept for one deadline, the write's` (plan 106-16, WR-02, scene only): the probe's write is now `AuditPortReply.HeldUninterruptibly`, so it outlives its 7 s deadline and the window's age decides; the scene's clock steps (8 s, 8.5 s, 8.999 s, 9 s) and its comment moved. Title, claim, options and the five expected outcomes are unchanged. A companion `with staging wired, a claimed window is not aged out before one deadline` pins the other side.
- `AuditPortReply.tst.ts` `the reply union is exactly the seven modes` (plan 106-16, design-forced): retitled `…the eight modes` and its union gains `"HeldUninterruptibly"`; a closed pin names every member.

Retitles, a title only, body and expectations untouched unless said:

- `AuditDecisionSinkLive.test.ts`: describe `the stage and commit breakers (ADR-QD-219)`; `…while its stage is the stage probe…` (two tests); `the stage breaker opens at failureThreshold stage failures, not one before`; `a record at the stage breaker's reset is its probe; one a millisecond before is shed`; `with no staging port, neither the stage nor the commit breaker exists` (its body reads both metrics); `the two breakers move independently …` became `the three breakers move independently, each on its own metric` (its scene takes the commit reply and reads three transitions; a commit-only scene is added).
- `AuditWriteExits.test.ts`: `wired, stage breaker open, write ok`, `wired, stage breaker open, write fails`, `wired, stage breaker open, trail breaker open`.
- Kept as it was: `a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting`.
- `CircuitBreakerTable.test.ts`: `a breaker announces its transitions to the metric it is given, and to no other` now also reads the commit metric.
- Source doc lines only: `AuditWriteOutcome.ts` `StageShed` (both unions) says the stage breaker, `CommitShed` the commit breaker.

## GREEN (three breakers)

Whole audit suite after the three tasks of plan 106-15 (`pnpm vitest run packages/audit --reporter=json --outputFile=reports/106-15.json`): 826 tests, 826 passed, 0 failed, 0 unloaded files; `regressions 3` of `a record does not wait on a staging store its breaker has shed (ADR-QD-219)` pass, among them the commit leg ending `["Written/CommitFailed", "Written/CommitShed"]`. `pnpm typecheck`, `pnpm lint` (house-style clean) and `pnpm test:tstyche` (83 files, 454 passed, 2 skipped by design) pass.

## Discrimination (one deadline)

Plan 106-16, review finding WR-02. `probeBound` in `AuditDecisionSinkLive.ts` is `storeCallTimeout`; each run below replaced that one line temporarily, ran `pnpm vitest run packages/audit/test/AuditSinkDeadline.test.ts -t "the probe's bound comes from the sink" < /dev/null`, and restored the file with `git checkout -- packages/audit/src/AuditDecisionSinkLive.ts`.

The weakness, on the unchanged test (the old scene, with an interruptible `Latch` probe), with `const probeBound = Duration.times(storeCallTimeout, 2);`: `Tests  2 passed | 19 skipped (21)`. The test passed under a bound of two deadlines, because the probe's own timeout reopens the breaker at its deadline before any window ages out.

With the strengthened scene and the companion:

| `probeBound` | `kept for one deadline, the write's` | `not aged out before one deadline` | first failing assertion |
| ------------ | ------------------------------------ | ---------------------------------- | ----------------------- |
| `storeCallTimeout` (as written) | pass | pass | none |
| `Duration.times(storeCallTimeout, 2)` | fail | pass | `expected [ 'WriteFailed/Staged', …(4) ] to deeply equal [ 'WriteFailed/Staged', …(4) ]`: received `"Skipped/Staged"` where `"Written/Committed"` was expected (the probe at 9 s) |
| `Duration.zero` | pass | fail | `expected [ 'WriteFailed/Staged', …(4) ] to deeply equal [ 'WriteFailed/Staged', …(4) ]`: received `"Written/Committed"` where `"Skipped/Staged"` was expected (9.499 s) |

Under the zero bound the neighbouring test `with no deadline, a hung probe's window is kept one more cooldown, and the next probe writes` also fails (`"Written/NotWired"` where `"Skipped/NotWired"`): a second guard of the same side, not relied on.

Restore checks: after each of the three runs `git status --porcelain -- packages/audit/src` printed nothing. As written, the whole file passes.
