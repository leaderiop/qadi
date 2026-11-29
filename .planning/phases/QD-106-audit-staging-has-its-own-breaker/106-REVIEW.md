---
phase: QD-106-audit-staging-has-its-own-breaker
reviewed: 2026-11-29T10:05:00Z
depth: standard
files_reviewed: 14
files_reviewed_list:
  - packages/audit/src/AuditDecisionSinkLive.ts
  - packages/audit/src/AuditPortReply.ts
  - packages/audit/src/AuditPortReplyInterpreter.ts
  - packages/audit/src/AuditWriteOutcome.ts
  - packages/audit/src/AuditWriteReport.ts
  - packages/audit/src/CircuitBreaker.ts
  - packages/audit/src/UnwrittenRow.ts
  - packages/audit/test/AuditSinkDeadline.test.ts
  - packages/audit/test/AuditLostAgreement.test.ts
  - packages/audit/test/AuditWriteExits.test.ts
  - packages/audit/test/driveExit.ts
  - packages/audit/test/observeLeaf.ts
  - packages/audit/test/CircuitBreaker.test.ts
  - packages/audit/test/Metrics.test.ts
findings:
  critical: 1
  warning: 3
  info: 4
  total: 8
  necessity: 0
status: issues_found
---

# Phase QD-106: Code Review Report

**Reviewed:** 2026-11-29T10:05:00Z
**Depth:** standard
**Files Reviewed:** 14
**Status:** issues_found

## Summary

I reviewed `git diff 23ed00a1..HEAD` on the 14 files, reading each changed file in full. I also read `withPermit`, `admit` and the transition function in `CircuitBreaker.ts`, since the change relies on them. `pnpm vitest run packages/audit` passes: 37 files, 824 tests.

Most of the design is implemented as decided:
- The stage permit settles when `stage` settles.
- Both staging calls run through `admitted.attempt`, so a defect, a timeout or a self-interrupt lands as `StageFailed` or `CommitFailed`.
- A caller's interruption releases a staging probe through the same `acquireUseRelease`.
- The breakers announce to separate metrics.
- The labels, lost words and counters match D-09 to D-11.
- I found no metric counted twice, and no unreported path except a caller's interruption, which was already unreported before this phase.

**One defect breaks half the phase's own goal.** On a sequential workload with the default `failureThreshold`, a hung `commit` never opens the staging breaker. Each record's successful `stage` resets the breaker's consecutive-failure count before its `commit` fails, so every record still waits `storeCallTimeout` on commit. I reproduced this with the real sink (CR-01). Every commit-leg test uses `failureThreshold: 1`, the one threshold at which the alternation still trips, so the suite cannot see it.

The other findings:
- A comment states a permit nesting the code does not have.
- A probe-bound test cannot fail on the regression its title names.
- The commit-leg regression never puts a shed commit on its path.
- Four documentation and test-harness nits.

The necessity rubric (`necessity-review.md`) was read. The one-line `probeBound = storeCallTimeout` binding is the single named binding D-05 asks for, so it is not a necessity finding.

## Narrative Findings (AI reviewer)

## Critical Issues

### CR-01: A hung commit never opens the staging breaker, because each record's successful stage resets the count

**File:** `packages/audit/src/AuditDecisionSinkLive.ts:261-264` (stage success recorded), `:236` (commit failure recorded); `packages/audit/src/CircuitBreaker.ts:276-279` (`successState` resets `consecutiveFailures` to 0)

**Issue:** The stage and the commit of each record share one breaker, and each records its own outcome through `admitted.attempt`. With a staging store whose `stage` answers and whose `commit` hangs or fails, each record works like this:
1. The stage succeeds and records `Success`, so `Closed{consecutiveFailures: 0}`.
2. The trail write succeeds.
3. The commit times out after `storeCallTimeout` and records `Failure`, so `Closed{consecutiveFailures: 1}`.
4. The next record's stage resets the count to 0.

The count alternates between 0 and 1, so it never reaches any `failureThreshold` of 2 or more. That includes the default of 5. The staging breaker never opens, and every decision waits the full deadline on commit forever.

This is the commit leg of D-13 ("With a hung commit and a healthy trail, every record waits on commit after the write"), and ADR-QD-219 rejects leaving it unfixed ("Half the defect stays: a hung staging store still holds every record on its commit"). Concurrent fan-out can trip the breaker only by luck, when at least `failureThreshold` commits fail before the next stage succeeds.

**Reproduction:** I ran a scratch vitest outside the repo against the real `AuditDecisionSinkLive()` with default options, `AuditTrailPortTest()` and `AuditStagingPortTest({ commit: () => AuditPortReply.Never() })`. It sent 20 sequential records, moving `TestClock` 6 s each.
- Every outcome was `Written/CommitFailed`.
- `commitCalls().length` was 20.
- No record was `CommitShed` or `StageShed`.

Each record waited 5 s.

**Why the suite misses it:** Every hung-commit test drives the sink at `failureThreshold: 1`:
- `AuditSinkDeadline.test.ts:318` and `:407`
- `driveExit.ts:191`
- `observeLeaf.ts:201`

At threshold 1, a single commit failure opens the breaker before the next stage can reset it.

**Fix:** D-01 and D-02 settled the design, so this needs an owner decision. Two options keep the one transition function:
```ts
// (a) A commit breaker of its own: a stage success can no longer erase commit failures.
const staging = yield* Effect.transposeOption(Option.map(yield* Effect.serviceOption(AuditStagingPort), (port) =>
  Effect.all({
    port: Effect.succeed(port),
    stageBreaker: makeCircuitBreaker({ ...rules, transitions: stagingBreakerTransitionsTotal }),
    commitBreaker: makeCircuitBreaker({ ...rules, transitions: stagingCommitBreakerTransitionsTotal }),
  })));
// commitEntry then takes guarded.commitBreaker.withPermit(...)
```
- **(b)** Keep one staging breaker, but make the stage's success count only once the record's staging is settled:
  - after a successful commit;
  - or after an unwritten trail, where no commit follows.

  The stage's failure is still recorded at once. This needs an `attempt` variant that defers the success, which is breaker code D-01 currently rules out.

Either way, add a regression test at the default `failureThreshold`, for example 6 sequential records with a hung commit. It should show that a later record settles without the clock moving, as `Written/CommitShed` or `Written/StageShed`.

## Warnings

### WR-01: The commit's staging permit is taken inside the trail permit, though the comment and ADR say it is not

**File:** `packages/audit/src/AuditDecisionSinkLive.ts:222-223`, against `:282-294` and `:310-313`

**Issue:**
- The comment on `commitEntry` says its permit is "taken after the trail write and never inside the trail's". ADR-QD-219 item 1 and D-02 say staging runs "outside the trail permit".
- `commitEntry` is called from `writtenStaging`, inside `attemptWrite`, which is the `use` of `trailBreaker.withPermit` (`:311`). So the commit's `acquireUseRelease` is nested in the trail's.
- The comment at `:271` ("The trail write and the commit after it") says the opposite of `:222`.

The trail's state is not harmed: its `attempt` has already settled, so its `releaseProbe` is a stale-generation no-op. But the trail's `qadi.audit.circuitBreaker.withPermit` span now covers the commit's latency of up to `storeCallTimeout`. A trace reader will attribute a slow staging store to the trail permit, and the next maintainer will trust a nesting rule the code does not hold.

**Fix:** Either correct the comment, and ADR item 1's "outside the trail permit", to say the commit is taken after the trail attempt has settled, nested in its scope, which changes no trail state. Or move the commit after `trailBreaker.withPermit` returns. The second also moves `emit` out of the trail scope, which the `:302-307` comment pins, so the comment fix is the smaller change.

### WR-02: "a claimed window is kept for one deadline" cannot fail if the bound regresses to two deadlines

**File:** `packages/audit/test/AuditSinkDeadline.test.ts:425-469`

**Issue:** The probe's write is a `Latch` that never settles, so `bounded` always ends it at the 6 s deadline, at the 7 s mark. Under the current 1× bound the window runs to 8 s, and under a regressed 2× bound to 14 s. Either way:
- the record at 6.999 s finds a claimed window and is `Skipped`;
- the probe fails at 7 s and reopens the breaker;
- 7.999 s is refused, and 8 s is the next probe.

The five outcomes are identical, so the test only tells a 1× bound from a 0 bound. Its title, and ADR-QD-219 item 13 ("becomes a one-deadline test"), claim it pins "one deadline". A regression back to `Duration.times(storeCallTimeout, 2)` passes it.

**Fix:** The two bounds differ only when the probe outlives its deadline, as with an adapter that makes itself uninterruptible, which the option's doc names. Script the write as an uninterruptible held call: wrap it in `Effect.uninterruptible`, or add a reply variant that does. Then:
- Release it between `reset + 1×` and `reset + 2×`.
- Under 1×, a record sent past `reset + 1×` reopens the window, the probe's late success is stale, and the next record is `Skipped`.
- Under 2×, the success closes the breaker.

Otherwise, retitle the test to the claim it can make: "a claimed window outlives the unclaimed one".

### WR-03: The commit-leg regression never sheds a commit, and its threshold hides CR-01

**File:** `packages/audit/test/AuditSinkDeadline.test.ts:401-421`

**Issue:** The test is titled "a hung commit: once the staging breaker is open, a record settles without waiting on commit". But the second record's *stage* is shed, and its expected outcome is `Written/StageShed`, so no commit is attempted or shed on its path. `CommitShed` is reached only through the `driveExit`/`observeLeaf` harness, which opens the breaker with a failing *stage* while the target's write is held. No test opens the breaker with commit failures and then sheds a commit.

Because it runs at `failureThreshold: 1`, the one threshold at which a stage success cannot reset the count first, this is the test that should have caught CR-01, and it cannot.

**Fix:** Add a row at the default threshold, or at least threshold 2, over several sequential records with a hung commit. Assert that a record settles without the clock moving, and that a commit is shed (`Written/CommitShed`) once commit failures alone have opened the breaker. This row fails today, which is CR-01.

## Info

### IN-01: The options' and metric docs still describe the trail alone

**File:** `packages/audit/src/AuditDecisionSinkLive.ts:47-51`; `packages/audit/src/AuditWriteReport.ts:188-190`

**Issue:**
- `failureThreshold` is still documented as "Consecutive `AuditWriteError`s", though it now also counts `AuditStagingError`s, stage and commit alike. Per CR-01, staging also does not get "consecutive" in the sense the doc implies.
- `qadi_audit_staging_total`'s description, "AuditStagingPort.stage attempts", now also counts `stage_shed`, which is not an attempt, and `commit_shed`, which is not a stage.

**Fix:** Name both error types in the `failureThreshold` doc. Note in `stagingTotal`'s doc comment that the series counts stage and commit outcomes, shed ones included. Leave the description string as it is, since it is part of the registry key (ADR-QD-123).

### IN-02: The `probeBound` doc still describes a multiplied bound

**File:** `packages/audit/src/CircuitBreaker.ts:93-103`

**Issue:** The doc says "the sink, from its deadline and the calls a probe makes" and "only a product of a checked positive deadline or `Duration.zero` reaches it". Since `probeBoundOf` was deleted, the sink passes `storeCallTimeout` itself, not a product, and there is no call count.

**Fix:** Change it to "the sink passes its checked `storeCallTimeout` (ADR-QD-219); a breaker built in a test passes `Duration.zero`".

### IN-03: The harness silently ignores some spec fields and can block on a mis-specified spec

**File:** `packages/audit/test/driveExit.ts:119-126`, `:154-157`

**Issue:**
- `trailReplyFor` returns `Held` for the target whenever `shed === "commit"`, so a spec combining that with `write: writeFails` silently becomes a successful write.
- `sendTarget` awaits `held.started` with no bound, so a spec with `shed: "commit"` plus `open: true`, a failing stage or `wired: false` never starts the held write and blocks until vitest's test timeout.

`specOf` in `AuditLostAgreement.test.ts` avoids both combinations today, so neither causes a failure now.

**Fix:** Die on contradictory specs at the top of `sendTarget`, for example `shed === "commit" && (open || !wired || spec.write._tag !== "Ok")`. Or bound the wait with `Effect.timeout`.

### IN-04: Six matrix rows re-run the "committed" scene; `as const` in a test

**File:** `packages/audit/test/AuditLostAgreement.test.ts:163-178`, `:206-217`

**Issue:**
- For `write failed` and `shed`, the "commit failed" and "commit shed" columns are the "committed" scene relabelled. `specOf` says so (`shed: "none"`, and a failing commit is never reached). So six of the eighteen rows add no coverage beyond the matching `committed` row.
- Lines 176 and 178 use `as const`, which AGENTS.md §6 lists as forbidden. Older tests set the precedent, but annotating the arms' return type removes the casts.

**Fix:** Type the arms `(): ExitSpec => ({ ... })` and drop the `as const`. Optionally collapse the impossible pairings into one row per trail outcome, with a comment that a commit never follows an unwritten trail.

---

_Reviewed: 2026-11-29T10:05:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
