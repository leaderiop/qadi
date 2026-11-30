---
phase: QD-106-audit-staging-has-its-own-breaker
reviewed: 2026-11-29T11:40:00Z
depth: standard
files_reviewed: 13
files_reviewed_list:
  - packages/audit/src/AuditDecisionSinkLive.ts
  - packages/audit/src/CircuitBreaker.ts
  - packages/audit/src/AuditWriteOutcome.ts
  - packages/audit/src/AuditWriteReport.ts
  - packages/audit/src/AuditPortReply.ts
  - packages/audit/src/AuditPortReplyInterpreter.ts
  - packages/audit/test/AuditSinkDeadline.test.ts
  - packages/audit/test/AuditDecisionSinkLive.test.ts
  - packages/audit/test/AuditLostAgreement.test.ts
  - packages/audit/test/driveExit.ts
  - packages/audit/test/observeLeaf.ts
  - packages/audit/test/Metrics.test.ts
  - packages/audit/test/AuditPortReply.test.ts
findings:
  critical: 0
  warning: 1
  info: 3
  total: 4
  necessity: 0
status: issues_found
---

# Phase QD-106: Code Review Report (iteration 2)

**Reviewed:** 2026-11-29T11:40:00Z
**Depth:** standard
**Files Reviewed:** 13
**Status:** issues_found

## Summary

I reviewed `git diff 2840be62..HEAD`, plans 106-13 to 106-22, on the 13 files. I read each one in full, plus
`withPermit`, `admit`, `attempt` and the transition arms in `CircuitBreaker.ts`, which the fix relies on.

Runs:
- `pnpm vitest run packages/audit` passes: 37 files, 833 tests.
- `node scripts/check-house-style.mjs` passes: 656 files clean.
- I also ran scratch probes outside the repo, against the real sink, in
  `/private/tmp/claude-502/-Users-mohammadalmechkor-Projects-Perso-qadi-audit-fixes/9023bd0f-ced0-4726-92f3-3111fb1e2820/scratchpad/probe/iter2.test.ts`.

D-19 is implemented as decided, and all eight iteration-1 findings are resolved:
- There are three independent breakers: `AuditDecisionSinkLive.ts:199` and `:203-213`.
- Each permit guards exactly one store call.
- The commit runs after the trail permit is released (`:325-329`, `Effect.flatten`).
- The outcome is emitted once, after the commit.

I checked each defect class the brief asked about. None of them turned up a fault in the shipped code:
- **A record waiting on a shed store.**
  - Stage leg: only a stage's `attempt` moves the stage breaker, and a failed stage never reaches a commit.
  - Commit leg: only a commit's `attempt` moves the commit breaker (`:248-259`).
  - So neither count can be reset by the other call, at any `failureThreshold`.
  - Probe P1 (default options, 20 sequential records, hung commit) gives: 5× `CommitFailed`, then `CommitShed`, with one
    probe per 30 s reset, so 7 commit calls in all.
  - Probe P2 (stage and commit both hung) gives: 5× `StageFailed`, then `StageShed`, with no commit calls.
- **Permits.**
  - Every `Admitted` arm calls `attempt` exactly once. So no probe claim is left to the age-out on a successful `use`.
  - The stage permit's `use` returns `Staged({ commit })`, a closure that is only *built* there.
  - The trail permit's `use` returns the rest of the record as a value.
  - So no permit is held across another breaker's call. The test "a record's commit takes its permit after the trail permit
    is released" (`AuditDecisionSinkLive.test.ts:1169`) pins that all three permit spans are children of `qadi.audit.record`.
- **Emitted once on the `Effect.flatten` path.** The inner effect is run once. `Effect.tap(emit)` is applied once, outside
  the permit (`:329`). Every arm of the inner effect has `E = never`.
- **Interruption between the trail release and the commit.**
  - The commit's `admit` is the uninterruptible acquire of its own `acquireUseRelease`.
  - An interruption before acquire claims nothing. One after it releases the probe through the release hook.
  - "interrupting a record while its commit is the commit probe releases the claim, and the next window's record is the
    probe" pins this.
  - The record then emits no outcome, the same as a caller's interruption has always behaved, so the fix opens no new
    unreported path.
- **Span and metric scope.**
  - The commit's `withPermit` span and `emitWriteOutcome`'s span are now children of `qadi.audit.record`, not of the trail
    permit.
  - Metric updates do not depend on the enclosing span.
- **StageShed and CommitShed counters and labels** match D-09 to D-11 and D-19 (`AuditWriteReport.ts:75-86`, `:112-140`):
  - `CommitShed` counts `staged` and `commit_shed`, and is not lost.
  - `StageShed` counts `stage_shed`, and is lost only with an unwritten trail.
- **Vacuous tests.** I traced the new tests against the old single-breaker code, and each new regression fails there.
  Probe P3 runs the window scene against a copy of the sink with `probeBound = Duration.times(storeCallTimeout, 2)`. The
  two runs give different outcome lists:
  - with the 1× bound: `…, "Written/Committed"`;
  - with the 2× bound: `…, "Skipped/Staged"`.

**The one new Warning is in the test double.** `HeldUninterruptibly` turns any failure that lands before `release.open`
into a test timeout followed by a hook timeout (WR-01). I reproduced it. It is bounded by vitest's timeouts, not
unbounded.

The necessity rubric was read. No finding is a necessity finding.

I did not run Stryker, `pnpm typecheck` or tstyche.

## Iteration 1 findings

| ID | Finding | Disposition | Evidence |
| -- | ------- | ----------- | -------- |
| CR-01 | A hung commit never opened the staging breaker above threshold 1 | **Resolved** | There are separate `stageBreaker` and `commitBreaker` instances (`AuditDecisionSinkLive.ts:203-213`), and the commit uses `commitBreaker.withPermit` (`:248`). Tests: "a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit" (`AuditSinkDeadline.test.ts:423`), and "the commit breaker opens at failureThreshold commit failures, a stage success between them resetting nothing" (`AuditDecisionSinkLive.test.ts:972`). Probe P1 shows 5 `CommitFailed`, then sheds, with 7 commit calls in 20 records. |
| WR-01 | The commit's permit was nested in the trail permit, against the comment | **Resolved** | The trail permit's `use` returns the remainder, and `Effect.flatten` runs it after release (`AuditDecisionSinkLive.ts:300-315`, `:325-329`). The comments at `:239-242` and `:288-290` now match the code. Test: "a record's commit takes its permit after the trail permit is released" (`AuditDecisionSinkLive.test.ts:1169`). |
| WR-02 | The probe-bound test could not tell a 1× bound from a 2× bound | **Resolved** | The probe's write is `HeldUninterruptibly`, released at 8.5 s (`AuditSinkDeadline.test.ts:460`). A companion test, "…not aged out before one deadline" (`:508`), pins the bound from below. Probe P3: the 2× mutant ends `Skipped/Staged` where the 1× bound ends `Written/Committed`. |
| WR-03 | The commit-leg regression never shed a commit, and hid CR-01 at threshold 1 | **Resolved** | The threshold-1 row now expects `["Written/CommitFailed", "Written/CommitShed"]` with 2 stage calls (`AuditSinkDeadline.test.ts:401-421`). The default-threshold row was added (`:423`). |
| IN-01 | The option and metric docs described the trail alone | **Resolved** | The `failureThreshold` doc names both error types and all three breakers (`AuditDecisionSinkLive.ts:51-58`). `stagingTotal` has a doc comment (`AuditWriteReport.ts:188-194`). |
| IN-02 | The `probeBound` doc described a multiplied bound | **Resolved** | `CircuitBreaker.ts:100-106` says the sink passes its checked `storeCallTimeout`. |
| IN-03 | The harness ignored spec fields and could block on `held.started` | **Resolved** | The `Held` path and `HeldLatches` are deleted. `trailReplyFor` no longer overrides `write`. `commitReplyFor` opens the commit breaker with a real commit failure (`driveExit.ts:111-147`). `sendTarget` has no unbounded await left. |
| IN-04 | Duplicate matrix rows, and `as const` in a test | **Resolved** | The arms are typed `(): ExitSpec =>` with no `as const` (`AuditLostAgreement.test.ts:174-178`). In the unwritten-trail commit columns the breaker is now really open, and the test pins `commitCalls: 0` (`:254`). The optional collapse of rows was not taken. |

## Narrative Findings (AI reviewer)

## Warnings

### WR-01: `HeldUninterruptibly` turns any failure before `release.open` into a test timeout and a hook timeout

**File:** `packages/audit/src/AuditPortReplyInterpreter.ts:32-35`. Used at
`packages/audit/test/AuditSinkDeadline.test.ts:488-492` and `:534-538`.

**Issue:** The reply wraps `release.await` in `Effect.uninterruptible`. Suppose anything fails or dies between
`probeStarted.await` and `release.open`. For example, a regression in the sink makes `record("at-one-deadline")` defect.
Then the test fiber ends, and its scope interrupts the forked probe record. That interruption waits for ever on a latch
nobody will open.

I reproduced this with probe P4: a held write, then `assert.fail(...)`.
- vitest reports `Test timed out in 3000ms`, then `Hook timed out in 10000ms`.
- The real `AssertionError` shows only as a logged line.
- The fiber stays parked in the worker.

So the hang is bounded by vitest's `testTimeout` and `hookTimeout`, not unlimited. But a red regression in these two
window tests is misreported as a timeout and costs about 13 s.

No step there can fail today, so this is latent. It will bite exactly when a regression lands.

**Fix:** Open the latch on every exit of each scene that uses the reply. Probe P5 shows the same red assertion then
reports as itself in 9 ms:
```ts
yield* Effect.gen(function* () {
  // …the scene…
}).pipe(Effect.ensuring(release.open), Effect.provide(sink.layer));
```
Also say in the `HeldUninterruptibly` doc (`AuditPortReply.ts:42-44`) that a test using it must open `release` on every
path.

## Info

### IN-01: Single-breaker wording left behind

**File:**
- `packages/audit/test/AuditSinkDeadline.test.ts:381`
- `packages/audit/src/AuditDecisionSinkLive.ts:134`, `:156-157`
- `packages/audit/src/AuditWriteReport.ts:72`, `:136-139`, `:172`, `:206`
- `packages/audit/src/AuditWriteOutcome.ts:83`, `:85`

**Issue:**
- The test title still says "once the staging breaker is open". The breaker is now the stage breaker.
- `StageResult`'s doc and the `writtenStaging` comment say the commit runs "under its own staging permit". It is the commit
  breaker's permit.
- With three breakers, "the breaker" in the `failed_open`, `skipped_open`, `WriteFailed` and `Skipped` docs no longer says
  which one.
- So does the logged clause `"circuit breaker open"`. A Skipped/StageShed entry logs "audit entry dropped: circuit breaker
  open and stage breaker open", which names one breaker and leaves the other unnamed.

**Fix:**
- Rename the title to "the stage breaker".
- Say "the commit breaker's permit" in both comments.
- Say "the trail breaker" in the docs.
- Changing the log word to "trail breaker open" is a wording-contract change (D-09 to D-11), so it is the owner's call.

### IN-02: The changeset does not list the new `AuditPortReply` variants as breaking

**File:** `.changeset/audit-staging-has-its-own-breaker.md`. The variants are declared at
`packages/audit/src/AuditPortReply.ts:53-54`.

**Issue:**
- `AuditPortReply` is public (`packages/audit/src/index.ts:33`).
- `Held` (new in this phase, not on `main`) and `HeldUninterruptibly` (new in this range) widen its closed union.
- So a consumer's exhaustive `Match.tagsExhaustive` over `AuditPortReply` stops compiling.
- The changeset's **Breaking** paragraph names only the `WrittenStaging` and `UnwrittenStaging` arms.

**Fix:** Add "a match over `AuditPortReply` gains `Held` and `HeldUninterruptibly`" to the Breaking paragraph.

### IN-03: The stage and commit breakers' one-deadline probe window is pinned only through the trail

**File:** `packages/audit/src/AuditDecisionSinkLive.ts:193-198`, `:207-208`. The tests are at
`packages/audit/test/AuditSinkDeadline.test.ts:460-552`.

**Issue:**
- D-05 and D-19 say each breaker's probe bound is `storeCallTimeout`.
- Both window tests hold a *trail* probe. No test holds a stage or commit probe past its deadline.
- The bound is safe today, because all three breakers read the one `rules` object.
- But an edit that gave the staging breakers their own options would leave their claimed window unpinned.

**Fix:** Optionally, add one row of the same shape where the held, uninterruptible call is the commit probe, with
`commit: HeldUninterruptibly` on call 1 after a failing call 0. It would assert the same 1× outcome sequence.

---

_Reviewed: 2026-11-29T11:40:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## Fix disposition (iteration 2)

Fixed 2026-11-29 by gsd-code-fixer, in the main checkout of the `audit-fixes` worktree (no extra worktree:
`workflow.use_worktrees` is `false`). Gates run there after the last fix commit:
- `pnpm vitest run packages/audit`: 37 files, 835 tests passed (833 before, plus the two IN-03 rows).
- `pnpm typecheck`: exit 0.
- `pnpm lint` (oxlint and `check-house-style.mjs`): exit 0, 656 files clean.

| ID | Disposition | Commit | Evidence |
| -- | ----------- | ------ | -------- |
| WR-01 | **Fixed** | `1377c020` | Both `HeldUninterruptibly` scenes in `AuditSinkDeadline.test.ts` end `.pipe(Effect.ensuring(release.open), Effect.provide(sink.layer))`. The `HeldUninterruptibly` doc in `AuditPortReply.ts` says a test using it opens `release` on every exit. No expected outcome, title or assertion changed. A planted `assert.fail` after the 8 s adjust, then reverted, reported `AssertionError: planted` in about 300 ms, not a timeout. |
| IN-01 | **Fixed, in part** | `c57c9e6f` | Comments only. `StageResult`'s doc and the `writtenStaging` comment (`AuditDecisionSinkLive.ts`) now say "the commit breaker's permit". "The trail breaker" replaces "the breaker" / "the circuit breaker" in the `UnwrittenStaging`, `WriteFailed` and `Skipped` docs (`AuditWriteOutcome.ts`) and the `writesTotal` and `failed_open` docs (`AuditWriteReport.ts`). The `NotWrittenBecause` doc says "circuit breaker open" is the trail breaker's. |
| IN-01 (title) | **Kept, with reason** | — | The title "a hung stage: once the staging breaker is open, …" (`AuditSinkDeadline.test.ts:381`) is a recorded RED regression, kept as recorded. |
| IN-01 (log word) | **Kept, with reason** | — | The logged clause "circuit breaker open" is a fixed report contract (D-09 to D-11). Only its doc comment now names the trail breaker. |
| IN-02 | **Fixed** | `9fdac012` | The changeset's Breaking paragraph says the public `AuditPortReply` union gains `Held` and `HeldUninterruptibly`, so an exhaustive match over it needs two more arms. |
| IN-03 | **Fixed** | `74311fb3` | Two rows beside the trail row, "a held stage probe's claimed window is kept for one deadline, the stage's" and "a held commit probe's claimed window is kept for one deadline, the commit's", share one scene (`heldStagingProbe`). The scene uses `AuditStagingPortTest` and `AuditPortReply` only, so no hand-built layer and no hand-built port error is added. Discrimination, each mutant reverted: with the sink's `probeBound` doubled, all three window rows fail. With only the stage breaker's bound doubled, only the stage row fails. With only the commit breaker's bound doubled, only the commit row fails. |
