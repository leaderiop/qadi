# Phase 110 RED evidence

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b

`git diff 49e3c804865485ed199321b06aba880ffc36fc5b -- packages` is empty: every record and every suite run below was taken on the unchanged tree.
`node --version` printed `v26.13.0`.

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm exec vitest run --project audit --reporter=json --outputFile=reports/110-base.json` | exit 0, 852 passed, 0 failed |
| `pnpm test:tstyche` | exit 0, 90 files passed, 508 tests passed, 2 skipped |
| `pnpm test:bdd` | exit 0, 34 files, 570 tests passed |
| `pnpm typecheck` | exit 0 |

| File (`packages/audit/test/`) | Passing tests |
| ----------------------------- | ------------- |
| `AuditSinkDeadline.test.ts` | 24 |
| `AuditDecisionSinkLive.test.ts` | 48 |
| `CircuitBreaker.test.ts` | 28 |
| `CircuitBreakerTable.test.ts` | 22 |
| `CircuitBreakerOptions.test.ts` | 40 |
| `CircuitBreakerTransition.test.ts` | 37 |
| `Metrics.test.ts` | 21 |
| `AuditEntry.characterisation.test.ts` | 21 |
| `AdmissionOrder.characterisation.test.ts` | 73 |

### `AuditSinkDeadline.test.ts` titles at the base (24)

Marked per 110-CONTEXT.md OA-2: 13 move to the guarded call's own test, 11 stay.

| # | Title (describe, then test) | OA-2 |
| - | --------------------------- | ---- |
| 1 | a store call that never settles: a trail write that never settles does not stall evaluate | stays |
| 2 | a store call that never settles: with failureThreshold 1, the first hung write opens the breaker and later records are Skipped | moves |
| 3 | a store call that never settles: a hung half-open probe settles and reopens the breaker | moves |
| 4 | a store call that never settles: a hung stage settles as StageFailed and the write still happens | stays |
| 5 | a store call that never settles: a hung commit's cause is the staging error for its entry, carrying a TimeoutError | moves |
| 6 | a store call that never settles: a healthy store under the default deadline is Written and Committed | stays |
| 7 | a store call that never settles: a healthy store under a one-millisecond deadline is Written and Committed | stays |
| 8 | a store call that never settles: a hung commit settles as CommitFailed after a successful write | stays |
| 9 | the deadline's boundaries: a caller interrupting a write before the deadline is not a store failure (BEH-QD-251) | moves |
| 10 | the deadline's boundaries: a caller interrupting a half-open probe releases the claim: a later record is the probe | moves |
| 11 | the deadline's boundaries: a write that interrupts itself is a failed attempt: WriteFailed, then Skipped | moves |
| 12 | the deadline's boundaries: storeCallTimeout: Duration.infinity opts out: a hung write is still pending after an hour | moves |
| 13 | the deadline's boundaries: storeCallTimeout: Duration.zero is refused when the layer is built | stays |
| 14 | the deadline's boundaries: a stage past the deadline changes only the staging status and does not move the breaker | stays |
| 15 | the deadline's boundaries: a commit past the deadline changes only the staging status and does not move the breaker | stays |
| 16 | a live probe is not abandoned at the reset timeout (ADR-QD-158): a probe still running when the reset timeout passes settles, and its success closes the breaker | moves |
| 17 | a record does not wait on a staging store its breaker has shed (ADR-QD-219): a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting | stays |
| 18 | a record does not wait on a staging store its breaker has shed (ADR-QD-219): a hung commit: once the commit breaker is open, a record settles without waiting on commit | stays |
| 19 | a record does not wait on a staging store its breaker has shed (ADR-QD-219): a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit | stays |
| 20 | the probe's bound comes from the sink (ADR-QD-158): with staging wired, a claimed window is kept for one deadline, the write's | moves |
| 21 | the probe's bound comes from the sink (ADR-QD-158): a held stage probe's claimed window is kept for one deadline, the stage's | moves |
| 22 | the probe's bound comes from the sink (ADR-QD-158): a held commit probe's claimed window is kept for one deadline, the commit's | moves |
| 23 | the probe's bound comes from the sink (ADR-QD-158): with staging wired, a claimed window is not aged out before one deadline | moves |
| 24 | the probe's bound comes from the sink (ADR-QD-158): with no deadline, a hung probe's window is kept one more cooldown, and the next probe writes | moves |

The tests of this file that read "a hung half-open probe settles and reopens the breaker" and the rest of the 13 above are the ones OA-2 moves; the base has 13 and 11, as CONTEXT says.

## Coverage base

`pnpm exec vitest run packages/audit/ --coverage.enabled … --coverage.reportsDirectory=reports/110-coverage-base` (37 files, 852 tests, exit 0), recorded by `110-mutation.mjs coverage base` into `110-coverage-base.json`:

| File | Lines | Branches | Functions | Statements |
| ---- | ----- | -------- | --------- | ---------- |
| `packages/audit/src/AuditDecisionSinkLive.ts` | 100 | 100 | 100 | 100 |
| `packages/audit/src/CircuitBreaker.ts` | 100 | 100 | 100 | 100 |
| `packages/audit/src/GuardedStoreCall.ts` | absent | absent | absent | absent |
| audit total | 100 | 100 | 100 | 100 |

## Mutation base

`pnpm exec stryker run stryker.audit.mjs --mutate packages/audit/src/AuditDecisionSinkLive.ts,packages/audit/src/CircuitBreaker.ts,packages/audit/src/GuardedStoreCall.ts` on the unchanged tree with no other repository vitest or Stryker process running. Stryker 10.1.1 only warned (`Glob pattern "packages/audit/src/GuardedStoreCall.ts" did not result in any files`), exit 0; final score 94.37. Per file: `AuditDecisionSinkLive.ts` 100, `CircuitBreaker.ts` 92.21 (12 open), `GuardedStoreCall.ts` absent. These equal the figures ADR-QD-219 closed with.

## Surface base

`pnpm build`, then `node scripts/surface-diff.mjs snapshot … --phase-base <phase_base>`: 954 exports over 10 entries, in `110-surface-base.json`.

Plans 110-02 to 110-08 append their RED, discrimination and gate evidence below.

## Plan 02: the store-call characterisation

`packages/audit/test/StoreCallOutcomes.characterisation.test.ts` (commit `test(110-02): pin every audit store call's outcomes and its probe's bound`) was written and run on the unchanged sink: `git diff 49e3c804865485ed199321b06aba880ffc36fc5b -- packages/audit/src` is empty.

Base run: `pnpm exec vitest run --project audit packages/audit/test/StoreCallOutcomes.characterisation.test.ts --reporter=json --outputFile=reports/110-02-char.json` — **30 passed, 0 failed** (21 matrix rows, 9 probe-bound rows). `tsc -p tsconfig.test.json --noEmit` exit 0, `node scripts/check-house-style.mjs` exit 0 (680 files clean).

### Forecast misses

None. Every row's `outcomes`, `opened` and `calls` equal the forecast literal of the plan; no row's literal was rewritten after its first run.

### Discrimination

Each scratch was made alone on `packages/audit/src/AuditDecisionSinkLive.ts`, run, recorded and undone with `git checkout -- packages/audit/src/AuditDecisionSinkLive.ts`. Every failure below is an `AssertionError` raised at an `assert.deepStrictEqual` inside the named row (a row-level assertion, not a type, collection or setup error); the suite had no collection message in any run.

| Scratch | Variant | Rows failed (of 30) | Failing titles | First assertion message |
| ------- | ------- | ------------------- | -------------- | ----------------------- |
| a (first try) | the write's `bounded(...)` moved outside `admitted.attempt(...)`, nothing else changed | 3 | `a write past its deadline is a failed attempt, and only the trail breaker opened`; `a claimed window of the write breaker is kept for one deadline`; `a claimed window of the write breaker is not aged out before one deadline` | `AuditWriteError:` thrown by `orElse`: the timeout's error escaped `record` unfolded. Not an assertion failure, so this try is not counted; it is kept as a note, and scratch a was redone below so that the failure is an assertion. |
| a | the write's deadline wraps the attempt (`bounded(admitted.attempt(trailPort.write(entry)), …)`), its timeout folded into a failed exit by `Effect.catch(… => Effect.succeed(Exit.fail(error)))` so `record` still answers | 2 | `a write past its deadline is a failed attempt, and only the trail breaker opened` (the write deadline row); `a claimed window of the write breaker is not aged out before one deadline` | `AssertionError: expected { outcomes: [ …(2) ], …(2) } to deeply equal { outcomes: [ …(2) ], …(2) }` at the matrix row's `assert.deepStrictEqual` (the deadline is not counted, so `opened.trail` reads 0 and the next record is not shed); `AssertionError: expected [ 'WriteFailed/Staged', …(4) ] to deeply equal [ 'WriteFailed/Staged', …(4) ]` at the probe row |
| b | `probeBound` is `Duration.times(storeCallTimeout, 2)` | 3 | `a claimed window of the write breaker is kept for one deadline`; `a claimed window of the stage breaker is kept for one deadline`; `a claimed window of the commit breaker is kept for one deadline` (exactly the three kept-one-deadline rows) | `AssertionError: expected [ 'WriteFailed/Staged', …(4) ] to deeply equal [ 'WriteFailed/Staged', …(4) ]`; the stage and commit rows likewise on `'Written/StageFailed'` and `'Written/CommitFailed'` |
| c | `probeBound` is `Duration.zero` | 6 | `a claimed window of the write breaker is not aged out before one deadline`; `a claimed window of the stage breaker is not aged out before one deadline`; `a claimed window of the commit breaker is not aged out before one deadline` (the three not-aged rows); and the three no-deadline rows (`with no deadline, a hung write probe's window is kept one more cooldown, and the next probe writes`, and the stage and commit twins) | `AssertionError: expected [ 'WriteFailed/Staged', …(4) ] to deeply equal [ 'WriteFailed/Staged', …(4) ]` and its stage and commit twins; the no-deadline rows on `'WriteFailed/NotWired'`, `'Written/StageFailed'`, `'Written/CommitFailed'` |

Scratch (a) failed the write-deadline row family as the plan requires ("at least the write deadline row"). Scratch (b)'s list is the three kept-one-deadline rows and nothing else; scratch (c)'s list holds the three not-aged rows, plus the three no-deadline rows, which a zero bound also breaks. After the last `git checkout`, `git status --porcelain -- packages` printed nothing.

## Plan 03: the characterisation audit and the BRKR-04 adapter

### The audit (`110-characterisation-audit.mjs`)

`node .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-characterisation-audit.mjs < /dev/null` compares the working tree with `phase_base` (read from `110-mutation-base.json`) and prints one line per file. The plan says "eleven named files"; its rules name ten distinct files (the two base characterisations, `StoreCallOutcomes.characterisation.test.ts`, the three files with a per-file rule, and the four no-loss files), and the audit prints those ten. No base file under `packages/audit/test` whose name contains `characterisation` exists besides the two named, so no eleventh line arises.

Clean run, before any plan-110 test edit (exit 0, no FAIL):

```
unchanged AuditEntry.characterisation.test.ts
unchanged AdmissionOrder.characterisation.test.ts
unchanged StoreCallOutcomes.characterisation.test.ts
unchanged CircuitBreakerTable.test.ts
unchanged CircuitBreaker.test.ts
unchanged AuditSinkDeadline.test.ts
unchanged AuditDecisionSinkLive.test.ts
unchanged CircuitBreakerTransition.test.ts
unchanged CircuitBreakerOptions.test.ts
unchanged Metrics.test.ts
```

### The audit seen failing

Each scratch was undone with `git checkout --` of the one file; `git diff --quiet -- packages` exited 0 afterwards.

| # | Scratch | Rule that fired | Printed line (exit 1) |
| - | ------- | --------------- | --------------------- |
| 1 | `packages/audit/test/CircuitBreakerTable.test.ts` line 149, O3's `generation: 2` changed to `generation: 3` | header, imports and `peek` only (OA-1) | `FAIL CircuitBreakerTable.test.ts :: changed lines outside header, imports and peek: base 149:assert.deepStrictEqual(yield* peek(breaker), { probe: true,  now 149:assert.deepStrictEqual(yield* peek(breaker), { probe: true, ` |
| 2 | one comment line appended to `packages/audit/test/StoreCallOutcomes.characterisation.test.ts` | byte-identical to its adding commit | `FAIL StoreCallOutcomes.characterisation.test.ts :: differs from its adding commit 9c9512a0` |

### The OA-2 rule seen accepting the real move, and refusing a changed value

Two further scratches on `packages/audit/test/AuditSinkDeadline.test.ts`, each undone with `git checkout --` of that file, to see that the rule that plans 110-06 and 110-08 will rely on holds in both directions:

- the 13 moved tests deleted, with the two describes they empty, and nothing else: `ok AuditSinkDeadline.test.ts (the 13 moved tests only (OA-2))`. The first try failed on the comment and the `heldStagingProbe` helper declared one level inside the emptied describe "the probe's bound comes from the sink (ADR-QD-158)" (its only users are moved tests, so it leaves with the describe). The plan words that allowance as "a top-level `const`", which would refuse the real move; the audit therefore also allows a `const` declared one level inside an emptied describe, when no line of the now file names it.
- the same file with a kept test's expected value edited (`"Written/Committed"` to `"Written/Committedx"`): `FAIL … base lines removed outside the moved tests: …` and `lines added outside header and imports: …`.

### The BRKR-04 adapter, read without the permit's fields (OA-1)

The owner approved the permit shrink on 2026-12-01 ("Shrink the permit (Recommended)"). This plan changes only how the tests read, on the unshrunk breaker (`git diff --quiet -- packages/audit/src` exits 0 after both scratch breakers below).

- `CircuitBreakerTable.test.ts`: `peek` reads the permit's `_tag` and nothing else. Inside `withPermit`'s `use`, for an admitted permit, `probe` is whether `Effect.currentSpan`'s `qadi.audit.probe` attribute is `true` (`Effect.currentSpan` reads the permit's own `qadi.audit.circuitBreaker.withPermit` span, annotated before `use` runs, so no `collectingTracer` was needed), and `generation` is the sum of `Metric.value(OPTIONS.transitions).occurrences` (every row runs under `isolatedMetrics`). The header sentence that read the generation through `Admitted.generation` now says it is read as the announcement total, which equals the generation by INV-QD-335. No expected value, row or other declaration changed; the imports did not change.
- `CircuitBreaker.test.ts`: `permitOf` and the race row read the probe through one new helper, `kindOf`, from the same span attribute, and keep their answers (`"probe"`, `"admitted"`, `"refused"`). The `Permit` type joined the type import.
- Passing counts under the new readers (`reports/110-03-adapter.json` against `reports/110-base.json`, 0 failed): `CircuitBreakerTable.test.ts` 22 before and 22 after, `CircuitBreaker.test.ts` 28 before and 28 after. The 13 `{ probe, generation }` cells (O1, O3, O5, S2, S3, F2, F3, F4, C1, C3, R1 and the two probe-age rows) pass with their literal expected values.
- The audit prints `ok CircuitBreakerTable.test.ts (header, imports and peek only (OA-1))` and `ok CircuitBreaker.test.ts (imports, permitOf and the race row only (OA-1))`. `tsc -p tsconfig.test.json --noEmit` exits 0; `node scripts/check-house-style.mjs` exits 0 (680 files clean); the code lines of both files read `p.probe` or `p.generation` 0 times (base 3).

### Discrimination of the two readings

Each scratch was made alone on `packages/audit/src/CircuitBreaker.ts`, both test files run, and the file undone with `git checkout --`.

| Scratch | Variant | Failed | Failing titles (first message) |
| ------- | ------- | ------ | ------------------------------ |
| (i) | `qadi.audit.probe` annotated `false` always | 13 of 50 | the nine probe-true cells O3, O5, F3, F4, C1, C3, R1 and the two probe-age rows (`expected { probe: false, generation: 2 } to deeply equal { probe: true, generation: 2 }`, the probe-age rows with `generation: 4`); "ten concurrent callers racing a fresh half-open window yield exactly one probe" (`exactly one caller is the probe: expected +0 to equal 1`); and three `permitOf` rows of `CircuitBreaker.test.ts` (`claim the one probe, never settle it: expected 'admitted' to equal 'probe'`) |
| (ii) | the transitions metric not updated for `HalfOpen` | 19 of 50 | the generation cells F3, C1, C3 and the two probe-age rows fail on the generation itself (`expected { probe: true, generation: 1 } to deeply equal { probe: true, generation: 2 }`, and `generation: 2` against `4`); the `announced` column fails O3, O4, O5, S1, S3, F1, F4, C2, C4, R1, R2 and the third probe-age row (`expected [ +0, 1, +0 ] to deeply equal [ +0, 1, 1 ]`); and two `CircuitBreaker.test.ts` rows, "a released probe announces exactly one more Open transition" (`expected +0 to equal 1`) and the reference-model property (`HalfOpen transitions for {…}`) |

Cost, as OA-1 states it: the generation reading is now derived from the announcement count the `announced` column already pins, so a cell no longer checks the generation independently of the announcements. `CircuitBreakerTransition.test.ts` still pins `State.generation` through `step` directly, and scratch (ii) shows the generation cells still fail when an announcement is lost.

## Plan 04: the tracer

### The RED run, before the module existed

`packages/audit/test/GuardedStoreCall.test.ts` was written first and run alone (`pnpm exec vitest run --project audit packages/audit/test/GuardedStoreCall.test.ts`): the suite failed to load, 0 tests collected. First failure: `Error: Cannot find module '../src/GuardedStoreCall.ts' imported from …/packages/audit/test/GuardedStoreCall.test.ts`. This is a missing module, not an assertion; the rows were seen failing on an assertion in the scratch below, where the module exists.

### Green after the module and the sink's commit path

`reports/110-04-tracer.json`, 0 failed: `GuardedStoreCall.test.ts` 8 passed, `StoreCallOutcomes.characterisation.test.ts` 30, `AuditSinkDeadline.test.ts` 24, `AuditDecisionSinkLive.test.ts` 48. `pnpm typecheck`, `node scripts/check-house-style.mjs` (682 files clean) and `110-characterisation-audit.mjs` (no FAIL) pass.

The first green attempt failed 11 rows (commit-call counts too high by the number of shed commits, `expected 7 to equal 5`): the sink passed `guarded.port.commit(handle)` as the call, which calls the port's method before the permit is taken, so a shed commit reached the store's call log. The call is now `Effect.suspend(() => guarded.port.commit(staged.value))`, so the port is called only under an admitted permit.

### The deadline's placement seen to discriminate

Scratch on `packages/audit/src/GuardedStoreCall.ts` only (D-03): `Effect.timeoutOrElse` around the admitted `attempt(call)` instead of around the call inside it, so a deadline interrupts the attempt. Undone with `git checkout --` of that one file; `git diff --quiet -- packages` exited 0. `reports/110-04-scratch.json`: 4 failed, 34 passed.

| Failing title | First message |
| ------------- | ------------- |
| what one guarded store call answers a call past its deadline is Failed and counts, so the next run is Shed | `expected { first: 'Failed', second: 'Ok', …(1) } to deeply equal { first: 'Failed', …(2) }` |
| what one guarded store call answers the instance's own error carries the entry and a timeout cause that names the deadline | `expected 'scratch' to equal 'audit store call did not settle withi…'` (the scratch's own placeholder message; this row does not discriminate the placement) |
| what the sink answers for a staging commit a commit past its deadline is a failed attempt, and only the commit breaker opened | `expected { outcomes: [ …(2) ], …(2) } to deeply equal { outcomes: [ …(2) ], …(2) }` |
| the bound of a half-open probe, per store call a claimed window of the commit breaker is not aged out before one deadline | `expected [ 'Written/CommitFailed', …(4) ] to deeply equal [ 'Written/CommitFailed', …(4) ]` |

The guarded deadline row and the characterisation's commit deadline row both fail on an assertion: a deadline outside the attempt is not counted, so the breaker stays closed (`second: 'Ok'`).

### The cycle verdict

`pnpm circular` on the clean tree: `✔ No circular dependency found!`

### For plan 110-09

The sink never reads a breaker's status, so `GuardedStoreCall` has no `status` member.

## Plan 05: the sink keeps only the order

The whole audit project after the move (`reports/110-05-audit.json`): 890 passed, 0 failed. `GuardedStoreCall.test.ts` 8, `StoreCallOutcomes.characterisation.test.ts` 30, `AuditSinkDeadline.test.ts` 24, `AuditDecisionSinkLive.test.ts` 48. `pnpm typecheck`, `node scripts/check-house-style.mjs` (682 files clean) and `110-characterisation-audit.mjs` (no FAIL) pass. The sink's stage and write calls are suspended like the commit's (`Effect.suspend(() => guarded.port.stage(entry))`, `Effect.suspend(() => trailPort.write(entry))`), so a shed call never reaches the store, and the characterisation's call-count rows hold their literal values.

Both scratches below are on `packages/audit/src/AuditDecisionSinkLive.ts` only, each undone with `git checkout --` of that file; `git diff --quiet -- packages` exited 0 after each.

### (a) Write before stage

`record` runs the trail's guarded call first and stages after. `reports/110-05-scratch-a.json`: 4 failed of 78, all assertion failures.

| Failing title | First message |
| ------------- | ------------- |
| the stage and commit breakers (ADR-QD-219) a record stages, then writes, then commits | `expected [ 'write', 'stage', 'commit' ] to deeply equal [ 'stage', 'write', 'commit' ]` |
| AuditDecisionSinkLive — the assembled pipeline a probe interrupted while staging releases its claim at once — the next probe comes resetTimeoutMs later, not twice that | `a fresh probe is admitted one resetTimeoutMs after the interrupt: expected 7 to equal 6` |
| what the sink answers for a trail write a caller interrupting a write before its deadline counts nothing, and the next record is admitted | `expected { …(3) } to deeply equal { …(3) }` |
| what the sink answers for a staging stage a caller interrupting a stage before its deadline counts nothing, and the next record is admitted | `expected { …(3) } to deeply equal { …(3) }` |

### (b) Commit inside the trail permit

The trail's call is the write followed by the staged commit (`Effect.tap(trailPort.write(entry), () => writtenStaging(staged))`), so the commit's permit is taken inside the trail's. The scratch leaves `writeOutcomeOf`'s `Ok` arm running the commit again, so it commits twice and fails more rows than the nesting alone would: 23 failed of 78, all assertion failures. The row this scratch is for:

| Failing title | First message |
| ------------- | ------------- |
| the stage and commit breakers (ADR-QD-219) a record's commit takes its permit after the trail permit is released | `expected 4 to equal 3` (the `withPermit` spans are no longer three direct children of `qadi.audit.record`) |

Others failing with it include "a record stages, then writes, then commits" (`expected [ Array(4) ] to deeply equal [ 'stage', 'write', 'commit' ]`) and "with staging wired, a successful write commits the staged entry" (`expected 2 to equal 1`), all from the second commit.

### The cycle verdict

`pnpm circular` on the clean tree: `✔ No circular dependency found!`

### The sink's size

`wc -l packages/audit/src/AuditDecisionSinkLive.ts`: 338 at the phase base `49e3c804`, 340 after plan 04, 306 after this plan.

## Plan 06: the matrix moves

The owner approved the move on 2026-12-01 (AskUserQuestion during the autonomous run): OA-2, "Move the matrix (Recommended)". The 13 tests of `AuditSinkDeadline.test.ts` that 110-CONTEXT.md OA-2 lists leave it for `GuardedStoreCall.test.ts`, each re-expressed at the guarded call with its options and clock literals and its expected values kept; the 11 it lists as staying are untouched.

Tag correspondence used below: `WriteFailed`, `StageFailed`, `CommitFailed` are `Failed`; `Skipped`, `StageShed`, `CommitShed` are `Shed`; `Written`, `Committed`, `Staged` are `Ok`. The staging suffix of an outcome (`/NotWired`, `/Staged`, `/Committed`) has no counterpart, because a guarded call has no staging. An attempt count (`trail.attempts()`) is the count of calls the script started (`reached`); a shed run never starts its call. Guarded rows are in the describe "a guarded store call's deadline and the bound of its probe".

### The 13, base against guarded

| Moved test (describe: title at base) | Base expected | Guarded row (title now, in `GuardedStoreCall.test.ts`) | Guarded expected | Agree |
| ------------------------------------ | ------------- | ------------------------------------------------------ | ---------------- | ----- |
| a store call that never settles: with failureThreshold 1, the first hung write opens the breaker and later records are Skipped | outcomes `["WriteFailed/NotWired", "Skipped/NotWired", "Skipped/NotWired"]`; attempts 1 | the first call to hang past its deadline opens the breaker, and later runs are Shed without reaching the store | `{ answered: ["Failed", "Shed", "Shed"], reached: 1 }` | yes |
| a store call that never settles: a hung half-open probe settles and reopens the breaker | outcomes `["WriteFailed/NotWired", "WriteFailed/NotWired"]`, then the rest `["Skipped/NotWired"]`; attempts 2 | a probe that hangs past its deadline is Failed and reopens the breaker, so a later run is Shed | `{ afterProbe: ["Failed", "Failed"], answered: ["Failed", "Failed", "Shed"], reached: 2 }` | yes |
| a store call that never settles: a hung commit's cause is the staging error for its entry, carrying a TimeoutError | outcome `Written`, staging `CommitFailed`; the cause is an `AuditStagingError` whose `entry` is the staged entry and whose `cause` is a `TimeoutError` with message `"audit store call did not settle within 2s"` | a call that hangs past its deadline fails with the instance's error, for its entry, caused by a timeout at that deadline | result `Failed`; `instanceOf AuditStagingError`; `error.entry` is the run's entry; `Cause.isTimeoutError(cause)` with message `"audit store call did not settle within 2s"` (instance built with `AuditStagingError` and the commit's metric, 2 s deadline, clock moved by 2 s) | yes (`Written` has no counterpart) |
| the deadline's boundaries: a caller interrupting a write before the deadline is not a store failure (BEH-QD-251) | outcomes `["Written/NotWired"]` ("the breaker is still Closed"); attempts 2 | a caller interrupting a run inside the deadline is not a store failure, and the next run is Ok | `{ interrupted: true, answered: ["Ok"], reached: 2, opened: 0 }` | yes (`interrupted` and `opened` state the interruption and the Closed breaker the base's message states) |
| the deadline's boundaries: a caller interrupting a half-open probe releases the claim: a later record is the probe | outcomes `["WriteFailed/NotWired", "Skipped/NotWired", "Written/NotWired"]`; attempts 3 | a caller interrupting a half-open probe releases the claim, so a later run is the probe | `{ answered: ["Failed", "Shed", "Ok"], reached: 3 }` | yes |
| the deadline's boundaries: a write that interrupts itself is a failed attempt: WriteFailed, then Skipped | outcomes `["WriteFailed/NotWired", "Skipped/NotWired"]`; attempts 1 | a call that interrupts itself is a failed attempt: Failed, then Shed | `{ answered: ["Failed", "Shed"], reached: 1 }` | yes |
| the deadline's boundaries: storeCallTimeout: Duration.infinity opts out: a hung write is still pending after an hour | the one-hour bound ended it (`Option.isNone(settled)`); outcomes `[]`; attempts 1 | Duration.infinity opts out of the deadline: a hung call is still pending after an hour | `{ endedByTheTestsBound: true, answered: [], reached: 1 }` | yes |
| a live probe is not abandoned at the reset timeout (ADR-QD-158): a probe still running when the reset timeout passes settles, and its success closes the breaker | outcomes `["WriteFailed/Staged", "Skipped/Staged", "Written/Committed", "Written/Committed"]`; writes 2 | a probe still running when the reset timeout passes settles, and its success closes the breaker | `{ answered: ["Failed", "Shed", "Ok", "Ok"], written: 2 }` | yes |
| the probe's bound comes from the sink (ADR-QD-158): with staging wired, a claimed window is kept for one deadline, the write's | `["WriteFailed/Staged", "Skipped/Staged", "WriteFailed/Staged", "Skipped/Staged", "Written/Committed"]` | a claimed window is kept for one deadline, for a write | `["Failed", "Shed", "Failed", "Shed", "Ok"]` (steps 7 s, 500 ms, 499 ms; reset 1 s, deadline 6 s) | yes |
| the probe's bound comes from the sink (ADR-QD-158): a held stage probe's claimed window is kept for one deadline, the stage's | `["Written/StageFailed", "Written/StageShed", "Written/StageFailed", "Written/StageShed", "Written/Committed"]` | a claimed window is kept for one deadline, for a stage | `["Failed", "Shed", "Failed", "Shed", "Ok"]` (instance built with `AuditStagingError` and the stage's metric) | yes |
| the probe's bound comes from the sink (ADR-QD-158): a held commit probe's claimed window is kept for one deadline, the commit's | `["Written/CommitFailed", "Written/CommitShed", "Written/CommitFailed", "Written/CommitShed", "Written/Committed"]` | a claimed window is kept for one deadline, for a commit | `["Failed", "Shed", "Failed", "Shed", "Ok"]` (instance built with `AuditStagingError` and the commit's metric) | yes |
| the probe's bound comes from the sink (ADR-QD-158): with staging wired, a claimed window is not aged out before one deadline | `["WriteFailed/Staged", "Skipped/Staged", "WriteFailed/Staged", "Skipped/Staged", "Written/Committed"]` | a claimed window is not aged out before one deadline | `["Failed", "Shed", "Failed", "Shed", "Ok"]` (steps 6999 ms, 501 ms, 999 ms) | yes |
| the probe's bound comes from the sink (ADR-QD-158): with no deadline, a hung probe's window is kept one more cooldown, and the next probe writes | `["WriteFailed/NotWired", "Skipped/NotWired", "Skipped/NotWired", "Skipped/NotWired", "Written/NotWired", "Written/NotWired"]`; attempts 4 | with no deadline, a hung probe's window is kept one more cooldown, and the next probe runs | `{ answered: ["Failed", "Shed", "Shed", "Shed", "Ok", "Ok"], reached: 4 }` | yes |

Two differences of input, neither of expected value. The three held-probe rows over a real port error (`AuditWriteError`, `AuditStagingError` twice) open their breaker with a call that dies, not one that fails, because a test builds none of those errors by hand (`PORT_DOUBLE_BUDGET`); the breaker counts a defect and a typed failure alike. The rows over `StoreDown` fail with it.

### The 11 that stay

Run of the audit project (`reports/110-06-audit.json`, 897 passed, 0 failed): `AuditSinkDeadline.test.ts` holds exactly these 11 titles and all pass, and no moved title is left in it. The audit script prints `ok AuditSinkDeadline.test.ts (the 13 moved tests only (OA-2))` and no FAIL on any of the ten lines; the other nine are `unchanged` or `ok` as before.

1. a store call that never settles: a trail write that never settles does not stall evaluate
2. a store call that never settles: a hung stage settles as StageFailed and the write still happens
3. a store call that never settles: a healthy store under the default deadline is Written and Committed
4. a store call that never settles: a healthy store under a one-millisecond deadline is Written and Committed
5. a store call that never settles: a hung commit settles as CommitFailed after a successful write
6. the deadline's boundaries: storeCallTimeout: Duration.zero is refused when the layer is built
7. the deadline's boundaries: a stage past the deadline changes only the staging status and does not move the breaker
8. the deadline's boundaries: a commit past the deadline changes only the staging status and does not move the breaker
9. a record does not wait on a staging store its breaker has shed (ADR-QD-219): a hung stage: once the staging breaker is open, a record with the trail breaker open settles without waiting
10. a record does not wait on a staging store its breaker has shed (ADR-QD-219): a hung commit: once the commit breaker is open, a record settles without waiting on commit
11. a record does not wait on a staging store its breaker has shed (ADR-QD-219): a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit

### The guarded file

28 rows, all passing: the 8 of plan 04, the 13 above, 2 unclaimed-window rows and 5 option rows (three refusals in the order storeCallTimeout, failureThreshold, resetTimeoutMs, and two acceptances: the sink's defaults and `Duration.infinity`). `StoreCallOutcomes.characterisation.test.ts` still passes 30.

The unclaimed-window rows read the clock the way `CircuitBreakerTable.test.ts`'s C3 and C4 do: the window is observed at 10 s, the claim is made at 19.999 s (`Ok`, Open announced once) or at 20 s (`Shed`, Open announced twice). A plain run at 20 s on the test clock answers `Ok`, because a window nobody observed at 10 s begins when it is first observed; so the plan's "a run at 20 s" needs the observe-then-claim reading to be the unclaimed limit.

### The doubled bound seen failing (scratch)

Scratch on `packages/audit/src/GuardedStoreCall.ts` only: `probeBound: deadline` became `probeBound: Duration.times(deadline, 2)`; `pnpm exec vitest run --project audit packages/audit/test/GuardedStoreCall.test.ts packages/audit/test/StoreCallOutcomes.characterisation.test.ts --reporter=json --outputFile=reports/110-06-scratch.json` exited 1 with 6 failed and 52 passed. Every failure is an `AssertionError` at the row's own final `deepStrictEqual` (a line of the row, not a setup, type or collection error). Undone with `git checkout -- packages/audit/src/GuardedStoreCall.ts`; `git diff --quiet -- packages/audit/src` exited 0.

| File | Failing row | First message | Line |
| ---- | ----------- | ------------- | ---- |
| `GuardedStoreCall.test.ts` | a claimed window is kept for one deadline, for a write | `AssertionError: expected [ 'Failed', 'Shed', 'Failed', …(2) ] to deeply equal [ 'Failed', 'Shed', 'Failed', …(2) ]` | 507 |
| `GuardedStoreCall.test.ts` | a claimed window is kept for one deadline, for a stage | the same message | 512 |
| `GuardedStoreCall.test.ts` | a claimed window is kept for one deadline, for a commit | the same message | 517 |
| `StoreCallOutcomes.characterisation.test.ts` | a claimed window of the write breaker is kept for one deadline | `AssertionError: expected [ 'WriteFailed/Staged', …(4) ] to deeply equal [ 'WriteFailed/Staged', …(4) ]` | 456 |
| `StoreCallOutcomes.characterisation.test.ts` | a claimed window of the stage breaker is kept for one deadline | `AssertionError: expected [ 'Written/StageFailed', …(4) ] to deeply equal [ 'Written/StageFailed', …(4) ]` | 468 |
| `StoreCallOutcomes.characterisation.test.ts` | a claimed window of the commit breaker is kept for one deadline | `AssertionError: expected [ 'Written/CommitFailed', …(4) ] to deeply equal [ 'Written/CommitFailed', …(4) ]` | 480 |

The not-aged-out rows and the no-deadline rows did not fail: a doubled bound only lengthens a window kept to the deadline, and `Duration.infinity` doubled is still infinity. The bound rows that discriminate this scratch are the three kept-one-deadline rows in each file, as the plan expects.

## Plan 07: the type pin and the gate

### The pin before its budget row

With `packages/audit/test/GuardedStoreCall.tst.ts` written and no row for it, `node scripts/check-house-style.mjs < /dev/null` printed one violation, on the new file:

`packages/audit/test/GuardedStoreCall.tst.ts  [not-callable-pin] 1 negative callable and 0 negative constructable pin(s); NOT_CALLABLE_PIN_BUDGET says none.`

With the row in `NOT_CALLABLE_PIN_BUDGET` and the row in AGENTS.md section 6's type-pin table, house style printed `house-style: 682 file(s) clean` and `pnpm test:tstyche` passed in both passes (the tstyche tsconfig, then `tsconfig.test.json` with `floatingEffect` on): 91 files, the new one among them.

### The pin under a scratch option type that admits a bound

Scratch on `packages/audit/src/GuardedStoreCall.ts` only: `GuardedStoreCallOptions` gained `readonly probeBound?: Duration.Duration;`. `pnpm test:tstyche < /dev/null` exited 1, in the first pass and again in the second, with one failed file and the other 90 passing:

`Error: Type is callable with the given argument.` at `./packages/audit/test/GuardedStoreCall.tst.ts:28:58`, in the test `a guarded store call takes no probe bound: its deadline is the bound`, on the line `expect<Params<typeof makeGuardedStoreCall>>().type.not.toBeCallableWith({`.

Undone with `git checkout -- packages/audit/src/GuardedStoreCall.ts`; `git diff --quiet -- packages/audit/src` exited 0.

### The guarded-store-call gate failing once per check

Each scratch edited one file and was undone with `git checkout -- <that file>`; `git diff --quiet -- packages scripts AGENTS.md` exited 0 afterwards and house style printed `house-style: 682 file(s) clean`. Every run below printed the line shown and the closing `house-style violation(s)` count. The sink's own doc comment names `Effect.timeoutOrElse` (about line 88) and does not count, because the scan blanks comments and strings: the clean tree passes with it.

1. The sink names the breaker's constructor in code (`const scratchBreaker = makeCircuitBreaker;` appended to `packages/audit/src/AuditDecisionSinkLive.ts`), a token in a file the budget does not list:
   `packages/audit/src/AuditDecisionSinkLive.ts:307  [guarded-store-call] The audit breaker's constructor or a store call's timeout outside the guarded store call.`
2. One extra token in the guarded module (`const scratchTimeout = Effect.timeoutOrElse;`, a count of 4):
   `packages/audit/src/GuardedStoreCall.ts  [guarded-store-call] declares 3 guarded store call token(s), found 4 at line(s) 23, 75, 83, 114.`
3. The count moving down (the one `Effect.timeoutOrElse` replaced by `Effect.timeout`):
   `packages/audit/src/GuardedStoreCall.ts  [guarded-store-call] declares 3 guarded store call token(s), found 2 at line(s) 23, 75.`
4. An entry renamed in the names map (`["makeGuardedStoreCallRenamed"]`):
   `packages/audit/src/GuardedStoreCall.ts  [guarded-store-call-names] GUARDED_STORE_CALL_BUDGET_NAMES names `makeGuardedStoreCallRenamed`, but no such declaration appears in this file's code: it was renamed without the budget's names following.`
5. A count moved in AGENTS.md's table (`GuardedStoreCall.ts` 3 to 4):
   `AGENTS.md  [guarded-store-call-table] section 6 lists packages/audit/src/GuardedStoreCall.ts (4), which GUARDED_STORE_CALL_BUDGET does not match.`

## Plan 08: the permit shrinks

The owner's answer, recorded 2026-12-01 (OA-1): "Shrink the permit (Recommended)". The breaker's handed permit becomes `Admitted { attempt }`; `admit` keeps the probe flag and the window's generation in a module-private `Admission` that `withPermit` reads for its span annotation and its release.

### The pin on the unshrunk breaker (RED)

`packages/audit/test/CircuitBreaker.tst.ts` written first, run with `pnpm test:tstyche < /dev/null` against the breaker as it was at the base. Both passes (the tstyche tsconfig, then `tsconfig.test.json`) printed the same two expectation failures and nothing else, `Test files: 1 failed, 91 passed, 92 total`, `Assertions: 2 failed, 1106 passed` in the first pass:

```
Error: Type 'Admitted' has property 'probe'.
  11 |   expect<Admitted>().type.not.toHaveProperty("probe");
       at ./packages/audit/test/CircuitBreaker.tst.ts:11:46 ❭ a handed permit carries its attempt and neither the probe flag nor the generation

Error: Type 'Admitted' has property 'generation'.
  12 |   expect<Admitted>().type.not.toHaveProperty("generation");
       at ./packages/audit/test/CircuitBreaker.tst.ts:12:46 ❭ a handed permit carries its attempt and neither the probe flag nor the generation
```

The positive line (`toHaveProperty("attempt")`) passed, so the file fails for the two negations and for nothing else.

### Green after the shrink

- `pnpm test:tstyche`: 92 files passed in both passes, `Assertions: 1108 passed`.
- `pnpm typecheck`, `node scripts/check-house-style.mjs` (`house-style: 682 file(s) clean`) and the characterisation audit (no FAIL; `CircuitBreakerTable.test.ts` and `CircuitBreaker.test.ts` `ok` under OA-1, `AuditSinkDeadline.test.ts` `ok` under OA-2, the rest `unchanged`) all exit 0.
- The audit project, `pnpm exec vitest run --project audit`: 897 passed, 0 failed. Passing counts of the four breaker files, base then now: `CircuitBreakerTable` 22 and 22, `CircuitBreaker` 28 and 28, `CircuitBreakerOptions` 40 and 40, `CircuitBreakerTransition` 37 and 37.
- The frozen-declaration check (`step`, `Rules`, `probeBoundMillisOf`, `State` and its three classes, the five events and `Event`, `Transition`, the three transitions metrics, `announceTransition`, `Refused`, `ENTER`, `decide`, each compared with its text at the base) printed `frozen`.

### Discrimination: the admission record feeds the span and the release

Each scratch edited `packages/audit/src/CircuitBreaker.ts` only and was undone with `git checkout -- packages/audit/src/CircuitBreaker.ts`; `git diff --quiet -- packages` exited 0 after each. Run over `CircuitBreakerTable.test.ts`, `CircuitBreaker.test.ts` and `GuardedStoreCall.test.ts`. Every failure below is an `AssertionError` inside the named row.

**(i) `qadi.audit.probe` annotated `false` always**: 13 failed, 65 passed.

- `CircuitBreaker.test.ts`: "ten concurrent callers racing a fresh half-open window yield exactly one probe" (`exactly one caller is the probe: expected +0 to equal 1`); "a claimed probe that never settles (a caller that forgot) still ages out of half-open" (`expected 'admitted' to equal 'probe'`); "the probe claim resets on the next half-open window, whichever direction closed the last one" (`expected 'admitted' to equal 'probe'`); "withPermit releases an unsettled probe when use is interrupted anywhere" (`expected 'admitted' to equal 'probe'`).
- `CircuitBreakerTable.test.ts`, each `expected { probe: false, generation: N } to deeply equal { probe: true, generation: N }`: O3, O5, F3, F4, C1, C3, R1, and the two ADR-QD-158 window rows ("a probe holding a 4 s bound keeps its window to 13 999 ms after the claim, then the window reopens and a fresh probe claims the next", "a probe with no bound of its own keeps its window one more cooldown, to 19 999 ms after the claim").

**(ii) the release arm always `Effect.void`**: 5 failed, 73 passed.

- `CircuitBreaker.test.ts`: "withPermit releases an unsettled probe when use is interrupted anywhere" (`the claim is released at once: expected 'HalfOpen' to equal 'Open'`); "a released probe announces exactly one more Open transition" (`the trip, then the release: expected 1 to equal 2`); "the probe claim resets on the next half-open window, whichever direction closed the last one" (`expected 'HalfOpen' to equal 'Open'`).
- `CircuitBreakerTable.test.ts`: "R1: an interrupted probe reopens, measured from the release" (`the claim is released at once: expected 'HalfOpen' to equal 'Open'`).
- `GuardedStoreCall.test.ts`: "a caller interrupting a half-open probe releases the claim, so a later run is the probe" (a `toEqual` mismatch on the answered list and the next run's kind).

### The header sentence, outside D-17's literal list

The module header's sentence that named `AuditDecisionSinkLive.ts` as the file that constructs the breaker was false after plan 05, which moved the construction into `GuardedStoreCall.ts`. It now names `GuardedStoreCall.ts`, constructing it when the sink's layer is built. It is outside D-17's literal list of fixed declarations, which is code, and none of those declarations changed; no other header sentence changed.

## Plan 11: the close

The close was measured with the base's own instruments, on the committed tree, alone (no other vitest or Stryker process of this repository running), and no configuration, threshold or base record was edited (`git diff --quiet <phase_base> -- stryker.audit.mjs stryker.config.mjs vitest.config.ts` exits 0; `StoreCallOutcomes.characterisation.test.ts` has the one commit `test(110-02): …` since the base).

### Mutation

`pnpm exec stryker run stryker.audit.mjs --mutate packages/audit/src/AuditDecisionSinkLive.ts,packages/audit/src/CircuitBreaker.ts,packages/audit/src/GuardedStoreCall.ts`, identical to the base's line.

**First close run** (at `35bb4e03`, before any plan-11 commit): final score 98.59, exit 0. `AuditDecisionSinkLive.ts` 100, `GuardedStoreCall.ts` 100, `CircuitBreaker.ts` 97.95 with 3 survivors: two `ConditionalExpression` on `CircuitBreaker.ts` lines 574 and 578 (lines the phase did not add) and one `BooleanLiteral` on line 583, `probe: false` to `probe: true` in the refused admission, a line the phase added. `110-mutation.mjs compare` exited 0; `fresh` exited 1 on the line-583 mutant.

That mutant is distinguishable: a refused admission annotated `qadi.audit.probe` true on its `withPermit` span (and, on a failing `use`, would release a probe it never held). Closed with one row in `CircuitBreaker.test.ts`, "a refused permit is never annotated as a probe, however the refusal came about" (`babd06d0`).

**Close run, after that row**: final score 100.00, exit 0, no mutant open and no equivalent entry written (`110-mutation-equivalent.json` does not exist).

| File | Base score | Close score | Open | Added lines | Mutants on them | Open on them |
| ---- | ---------: | ----------: | ---: | ----------: | --------------: | -----------: |
| `AuditDecisionSinkLive.ts` | 100 | 100 | 0 | 92 | 38 | 0 |
| `CircuitBreaker.ts` | 92.21 (12 open) | 100 | 0 | 27 | 17 | 0 |
| `GuardedStoreCall.ts` | absent; judged against the sink's 100 through `RENAMED` | 100 (18 killed) | 0 | 112 | 19 | 0 |

Close counts: the sink 49 killed, the breaker 144 killed and 2 timed out, the guarded call 18 killed; 0 survived, 0 without coverage. `compare` and `fresh` both exit 0. The two non-added-line survivors of the first run (574, 578) did not survive the second; they were not separately attributed to the new row or to run-to-run variation, and neither is on an added line.

### Coverage

`pnpm exec vitest run packages/audit/ --coverage.enabled --coverage.include='packages/audit/src/**' --coverage.exclude=packages/audit/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/110-coverage-close` (39 files, 898 tests, exit 0), recorded by `110-mutation.mjs coverage close`; `coverage compare` exits 0.

| File | Base lines / branches / functions / statements | Close lines / branches / functions / statements |
| ---- | ---------------------------------------------- | ----------------------------------------------- |
| `AuditDecisionSinkLive.ts` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `CircuitBreaker.ts` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `GuardedStoreCall.ts` | absent (sink's 100) | 100 / 100 / 100 / 100 |
| audit total | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |

### Surface

`pnpm build`, then `node scripts/surface-diff.mjs snapshot … 110-surface-close.json` (954 exports over 10 entries) and `node scripts/surface-diff.mjs compare 110-surface-base.json 110-surface-close.json`:

```
surface-diff: equal, 954 exports over 10 entries
```

## Plan 12: the phase close

Run at head `cfc855cf3552112128042abe0a4030b287cd3b9e` against the phase base `PB = 49e3c804865485ed199321b06aba880ffc36fc5b` (`110-mutation-base.json`'s `phase_base`), 39 commits in `PB..HEAD`, with `git status --porcelain -- packages spec scripts AGENTS.md .changeset` printing nothing first. Every command ran with `< /dev/null`.

### 1. Characterisation (SCALL-01, OA-1, OA-2)

`node 110-characterisation-audit.mjs` exits 0. Its last lines:

```
unchanged AuditEntry.characterisation.test.ts
unchanged AdmissionOrder.characterisation.test.ts
unchanged StoreCallOutcomes.characterisation.test.ts
ok CircuitBreakerTable.test.ts (header, imports and peek only (OA-1))
ok CircuitBreaker.test.ts (imports, permitOf and the race row only (OA-1))
ok AuditSinkDeadline.test.ts (the 13 moved tests only (OA-2))
unchanged AuditDecisionSinkLive.test.ts
unchanged CircuitBreakerTransition.test.ts
unchanged CircuitBreakerOptions.test.ts
unchanged Metrics.test.ts
```

### 2. The store call (SCALL-02, SCALL-03)

- `git grep -l makeCircuitBreaker -- packages/audit/src` prints exactly `packages/audit/src/CircuitBreaker.ts` and `packages/audit/src/GuardedStoreCall.ts`.
- `git grep -l timeoutOrElse -- packages/audit/src` prints `packages/audit/src/AuditDecisionSinkLive.ts` and `packages/audit/src/GuardedStoreCall.ts`, not the one file the acceptance line names. The sink's hit is line 88 (line 91 at the base), a doc-comment sentence on the `deadline` option ("The limit is `Effect.timeoutOrElse`'s, shared with core's `…TimingOut` ports"). The phase did not add it (the same sentence is at base line 91; the one phase commit `git log -S` finds, `c4964e67`, removed the code call) and it is not a call: the one code reference is `GuardedStoreCall.ts:83`, `Effect.timeoutOrElse(call, {`, and the sink's old call (base line 226) is gone. The sentence is still true and the doc comment is outside the plan's `files_modified`, so it is left as it is and recorded here.
- Over the sink's code lines (comment lines dropped), `probeBound` counts 0, `commitEntry` counts 0 and `makeGuardedStoreCall(` counts 3.
- `node scripts/check-house-style.mjs` exits 0: `house-style: 682 file(s) clean (3 declared switch(es), 92 type-test file(s))`.

### 3. Budgets (WX-04)

- The budget-constant comparison prints `budgets ok` (15 base `*_BUDGET` constants, 16 at the head): every base constant is identical except `NOT_CALLABLE_PIN_BUDGET`, which gains exactly the one `GuardedStoreCall.tst.ts` row (`callable: 1, constructable: 0`), and the one new `GUARDED_STORE_CALL_BUDGET`. No `CircuitBreaker.tst.ts` row was added: plan 08's type test carries no negative callable or constructable pin, and the head's house-style gate passes, so the budget agrees with the files.
- `git diff -U0 PB -- AGENTS.md` removes 0 lines (`1 file changed, 16 insertions(+)`).
- `git diff --quiet PB -- pnpm-lock.yaml` exits 0.

### 4. Ids and constructs (WX-04, WX-07)

- Over the 218 lines the phase added to `packages/audit/src` and `features`, the id pattern (a D-number, a requirement id, `ARCH-148`, a plan id or `Phase 110`) counts 0; over the added `packages/audit/test` lines that contain `it(`, `it.effect(`, `describe(` or `test(` it counts 0.
- Over the added src lines: ` as [A-Za-z{(]` has 10 hits, each read: six are `import * as` lines in `GuardedStoreCall.ts` and four are prose in doc comments ("as its own checked deadline", "as a failed attempt", "as an interruption"), so none is a cast. `[A-Za-z0-9_)\]]!\.` 0; `: any\b|<any>` 0; `switch \(` 0; `fnUntraced` 0; `async |await ` 0; `console\.|process\.env|Date\.now|new Date\(` 0; `Record<string, unknown>` 0; `Stryker disable` 0; `^\+let ` 0.

### 5. Commits (WX-07)

- Every one of the 39 commits in `PB..HEAD` carries exactly one `Co-Authored-By` trailer, and its value is exactly `Claude Opus 5.5 <noreply@anthropic.com>` (no sha printed by the check).
- Forbidden paths (`.planning/config.json`, `.planning/state.json`, `.agents/`, `.codex/`, `assets/`, `reports/`, `.planning/milestones/`, any `.iter` file) in `git log --name-only PB..HEAD`: 0.
- Tracking state: `git for-each-ref --format='%(refname:short) upstream=[%(upstream:short)] track=[%(upstream:track)]' refs/heads/arch-wave-18` prints `arch-wave-18 upstream=[] track=[]`; `git rev-parse --abbrev-ref arch-wave-18@{upstream}` prints `fatal: no upstream configured for branch 'arch-wave-18'`; `git ls-remote --heads origin arch-wave-18` exits 0 and prints nothing (no such remote branch). Nothing was pushed, merged or released.

### D-05 at the head

- No file of `packages/core/src` differs from the base (`git diff --name-only PB -- packages/core/src` prints nothing), so no `PORT_NAMES` entry and no `Ports.ts` line names an audit port.
- No `Effect.fnUntraced` or `switch` was added (step 4, and `UNTRACED_BUDGET` and `SWITCH_BUDGET` are among the identical constants).
- `AUDIT_HAND_LAYER_BUDGET` is identical to the base and still empty (one line, `{}`); `PORT_DOUBLE_BUDGET` is identical to the base, so its audit rows equal the base.

### 6. Cycles

`pnpm circular` exits 0: `Processed 247 files (995ms) (69 warnings)`, `No circular dependency found!`.

### The merge gate (WX-01)

`pnpm check:pr < /dev/null` ran last and alone (no other vitest or Stryker process of this repository running), after every phase commit and with no other command changing the tree in between (`git status --porcelain -- packages spec scripts AGENTS.md .changeset` prints nothing before and after). It ran on head `cfc855cf3552112128042abe0a4030b287cd3b9e` and exited **0**. Its last 20 lines:

```
> qadi-monorepo@0.4.0 spec:publish /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/check-publish-status.mjs

publish-status: 9 package(s) and 6 document(s) agree on version (0.12.0)

[run-check 17/18] pnpm bench:self-test

> qadi-monorepo@0.4.0 bench:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/bench/analyze.mjs --self-test

self-test: 25 passed

[run-check 18/18] pnpm surface:self-test

> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

The mutation step is the one `check:pr` skips; the phase's mutation close is the Plan 11 section above. The commit that records this section follows the head the gate ran on and changes only this file.
