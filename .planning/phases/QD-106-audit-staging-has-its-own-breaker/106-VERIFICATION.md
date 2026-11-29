---
phase: QD-106-audit-staging-has-its-own-breaker
verified: 2026-11-29T12:05:00Z
status: passed
score: 14/14 must-haves verified
covered_files: [".changeset/audit-staging-has-its-own-breaker.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-01-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-01-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-02-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-02-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-03-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-03-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-04-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-04-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-05-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-05-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-06-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-06-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-07-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-07-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-08-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-08-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-09-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-09-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-10-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-10-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-11-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-11-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-12-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-12-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-13-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-13-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-14-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-14-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-15-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-15-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-16-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-16-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-17-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-17-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-18-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-18-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-19-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-19-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-20-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-20-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-21-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-21-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-22-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-22-SUMMARY.md","AGENTS.md","apps/website/src/content/docs/docs/reference/upgrading.md","packages/audit/src/AuditDecisionSinkLive.ts","packages/audit/src/AuditPortReply.ts","packages/audit/src/AuditPortReplyInterpreter.ts","packages/audit/src/AuditWriteOutcome.ts","packages/audit/src/AuditWriteReport.ts","packages/audit/src/CircuitBreaker.ts","packages/audit/src/UnwrittenRow.ts","packages/audit/test/Agreement.test.ts","packages/audit/test/AuditDecisionSinkLive.test.ts","packages/audit/test/AuditLostAgreement.test.ts","packages/audit/test/AuditSinkDeadline.test.ts","packages/audit/test/CircuitBreakerTable.test.ts","packages/audit/test/Metrics.test.ts","scripts/check-house-style.mjs","spec/behaviors/25-inspection.md","spec/invariants.md","spec/overview.md"]
covered_digest: "v4:sha256:d81a55fc5ed10c1a2829ad351c9dd1fa1636db576b51424826002e9c13c3742c"
behavior_unverified: 0
overrides_applied: 0
human_verification: []
resolved_human_verification:
  - item: "AX-07: gate 14 probes the changed audit unions and replies"
    resolution: "Resolved autonomously on 2026-11-29 by adding the probe (option b), as phases 100 and 101 did: `83ba08c8` makes the packed consumer compile an exhaustive Match over WrittenStaging (six tags) and UnwrittenStaging (four), build the shed variants and call AuditPortReply.Held and HeldUninterruptibly. Gate 14 exits 0, and exits 1 with TS2345 when the CommitShed arm is removed. `pnpm check:pr` exits 0 at `39c09595`."
---

# Phase 106: Audit staging has its own breaker. Verification Report

**Phase Goal:** A hung staging store cannot slow every decision: stage and commit run under their own breaker instance, outside the trail permit, and a record is never silently dropped.
**Verified:** 2026-11-29T12:05:00Z
**Status:** passed (AX-07 resolved after this report: see the note under truth 14)
**Re-verification:** No. This is the first verification (no earlier VERIFICATION.md).

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1 / STAGE-01: a regression written on the phase base is RED and green after | ✓ VERIFIED | The RED commits come before the fixes. `9685e3ec` (test only, `AuditSinkDeadline.test.ts` +53) is an ancestor of `b5cd1005` and `76da7d23`. `921f3ed7` (the default-threshold regression) is an ancestor of the fix `668ca1b3`. The failing text is in `106-RED-EVIDENCE.md` `## RED` and `## RED (the default failureThreshold)`. All three regressions (`AuditSinkDeadline.test.ts:381,401,423`) pass at HEAD in my run. |
| 2 | A record never waits on a stage or commit that its breaker has shed, at any `failureThreshold` | ✓ VERIFIED | Code: `stageEntry`'s `Refused` arm returns `StageShed` and `commitEntry`'s `Refused` arm returns `CommitShed`, with no store call (`AuditDecisionSinkLive.ts:251,276`). Only a stage's `attempt` moves `stageBreaker`, and only a commit's `attempt` moves `commitBreaker`, so neither count can be reset by the other call. Tests: threshold 1 (`:381`, `:401`), threshold 2 (`AuditDecisionSinkLive.test.ts:942`, `:972`, "a stage success between them resetting nothing"), and the default of 5 (`AuditSinkDeadline.test.ts:423`: 5 × `CommitFailed`, then `CommitShed` settled with the clock still, 5 commit calls). `settledWithoutTheClock` polls the fiber with no clock movement. |
| 3 | Trail, stage and commit breakers are three independent instances, built only when staging is wired | ✓ VERIFIED | There are three `makeCircuitBreaker` calls (`:199`, and `:207`/`:208` inside `Effect.transposeOption(Option.map(serviceOption(AuditStagingPort)…))`). Each call makes its own `Ref` (`CircuitBreaker.ts:497`). Tests: "the three breakers move independently, each on its own metric" (`AuditDecisionSinkLive.test.ts:1055`: stage alone `{0,1,0}`, trail alone `{1,0,0}`, both `{1,1,0}`, commit alone `{0,0,1}`), and "with no staging port, neither the stage nor the commit breaker exists" (`:1147`). |
| 4 | Each breaker's permit guards exactly one store call, bounded by `storeCallTimeout`, and each probe bound is one deadline | ✓ VERIFIED | `bounded` (`Effect.timeoutOrElse`, `:221-237`) wraps each of `stage`, `write` and `commit` inside its own permit's `attempt`. There is one `probeBound = storeCallTimeout` binding (`:193`), shared by all three through `rules`. The window rows "a held stage/commit probe's claimed window is kept for one deadline" (`74311fb3`) and the trail row each fail on their own under a doubled bound (`106-REVIEW.md` fix disposition, IN-03). |
| 5 | The stage runs before the trail permit, and the commit runs after the trail permit is released (outside the trail permit) | ✓ VERIFIED | `record` (`:325-329`) does `flatMap(stageEntry, staged => Effect.flatten(trailBreaker.withPermit(permit => attemptWrite(...))))`. `attemptWrite` returns the commit as an inner effect, which runs after `withPermit`'s release. Test: "a record's commit takes its permit after the trail permit is released" (`:1169`, three sibling permit spans under the record span). Order: "a record stages, then writes, then commits" (`:1107`), and with the trail breaker open the record stages only. |
| 6 | SC2: the stage and commit breakers each report their own transitions metric, declared once and listed in `25-inspection.md` | ✓ VERIFIED | `CircuitBreaker.ts:446,459,470` declare three `Metric.frequency`, each with its own id and description. The trail's metric keeps `qadi_audit_circuit_breaker_transitions_total`. `transitions` is a required `CircuitBreakerOptions` field (`:116`) read by `announceTransition`. `25-inspection.md:927-929` has three rows. `Metrics.test.ts:116,135,147` pins them through their exports. `CircuitBreakerTable.test.ts:450` "announces its transitions to the metric it is given, and to no other". No stale `stagingBreakerTransitionsTotal` or `qadi_audit_staging_circuit_breaker…` remains in src, docs, changeset or website. |
| 7 | SC3: the closed unions gain full `StageShed`/`CommitShed` variants, with their `UnwrittenRow` and report words | ✓ VERIFIED | `WrittenStaging` has 6 arms and `UnwrittenStaging` 4 (`AuditWriteOutcome.ts:43-70`), each written out in full. `LostWord = "not_wired" \| "failed" \| "shed"`, and `StageShed → Lost/shed` (`UnwrittenRow.ts:16,40`). `StagingLabel` gains `stage_shed` and `commit_shed`; `STAGING_COUNTERS` and `LOST_COUNTERS` each gain their `shed` rows (`AuditWriteReport.ts:218-241`). |
| 8 | Every shed outcome is reported: a counter, a warning where D-11 asks for one, its durability and `onOutcome` | ✓ VERIFIED | `Skipped`/`WriteFailed.StageShed` give Lost: the `entries_lost{staging:"shed"}` counter, a warn line "audit entry dropped: … and stage breaker open" with the `evaluationId`, and `onOutcome` with the entry. `Written.CommitShed` gives `staged` + `commit_shed`, a warn line (`COMMIT_SHED`), durability Trail, and `onOutcome`. `Written.StageShed` gives the `stage_shed` counter, durability Trail and `onOutcome`, with no log line. That is the D-11 decision ("as `StageFailed` under `Written` does"), and the entry is durable in the trail. Tests: the 18-row trail × staging matrix (`AuditLostAgreement.test.ts:225`); "over the eight unwritten leaves, a warning is exactly a lost entry" (`:67`); `PROPERTY: a record is never silently dropped` (`Agreement.test.ts:148`, 40 runs, seed 2026, threshold 1 or 2, wired or not: one `onOutcome` per record in order, the trail equal to the Written outcomes, each lost entry counted and warned). |
| 9 | SC4 / STAGE-04: a `@qadi/audit` minor changeset and an upgrade-guide entry ship, and the BEH/INV/ADR/traceability entries move | ✓ VERIFIED | `.changeset/audit-staging-has-its-own-breaker.md` (`"@qadi/audit": minor`) names both staging breakers, `StageShed`/`CommitShed`, the new words, both new metrics, and `Held`/`HeldUninterruptibly` as breaking. `upgrading.md` has `## 0.13: audit staging has its own circuit breaker`, with a compiled `typescript` after-fence (gate `spec:website-examples` green in `check:pr`). `spec/invariants.md` (INV-QD-052 paragraph, `:2518-2524`) states the three-breaker shape and keeps the old text as dated amendments. `spec:verify:strict` passed in `check:pr`. |
| 10 | The house-style budgets moved only with their tables | ✓ VERIFIED | `git diff 23ed00a1..HEAD -- scripts AGENTS.md`, re-run: `NOT_CALLABLE_PIN_BUDGET` `AuditPortReply.tst.ts` went from 2 to 3, together with its AGENTS.md row (2 to 3, naming `Held`) in one commit, `1246524b`. `METRIC_ID_LITERAL_BUDGET` `Metrics.test.ts` went from 4 to 6 (that budget has no AGENTS.md table; `[metric-table]` checks the inspection table). No other budget line moved. |
| 11 | AX-01: `pnpm check:pr` is green | ✓ VERIFIED | The record shows exit 0 at `91b0eff9`. `git diff --stat 91b0eff9..HEAD` shows only `106-SECURITY.md` and `106-VALIDATION.md`, so no code has changed since the gate. I ran `pnpm vitest run packages/audit` at HEAD: 37 files, 835 tests, exit 0. |
| 12 | AX-04: no forbidden construct was added | ✓ VERIFIED | I re-scanned the added non-comment lines under `packages/*/src` since base for `switch (`, `fnUntraced`, `as` casts, `any`, `console.`, `process.env`, `Date.now`/`new Date(`, `Record<string, unknown>`, `Stryker disable`, module-scope `let`/`var`, `orDie` and `catchTags`: 0 hits. `index.ts`, `SinkOptionChecks.ts`, `pnpm-lock.yaml` and `stryker.audit.mjs` are unchanged. |
| 13 | AX-05 / AX-06 / AX-08: mutation and coverage held, RED-first, no ids in shipped text | ✓ VERIFIED | Mutation: `106-mutation-close.json` and `-fresh.json` (plan 106-21) put no file below its base, with 0 Survived and 0 NoCoverage on added lines (not re-run, as instructed). Coverage is enforced inside `check:pr`. RED-first: ancestry, truth 1. AX-08: I re-scanned added lines in `packages`, `features`, `.changeset` and `apps/website` for `D-NN`, `STAGE-0`, `AX-0`, `106-N` and `Phase 106`: 0. |
| 14 | AX-07: gate 14 probes every changed public signature | ✓ VERIFIED (after `83ba08c8`) | Resolved: `scripts/check-package-install.mjs`'s packed consumer now compiles an exhaustive `Match.tagsExhaustive` over `WrittenStaging` and `UnwrittenStaging`, builds `StageShed`/`CommitShed`, and calls `AuditPortReply.Held`/`HeldUninterruptibly`; gate 14 fails with TS2345 when an arm is removed; `pnpm check:pr` exit 0 at `39c09595` (7883 tests, BDD 570). Originally: `spec/overview.md` covers the changed exports (the `AuditPortReply` row names `Held` and `HeldUninterruptibly`, and the `AuditDecisionSinkOptions` row names three breakers). The changeset is present. However, `scripts/check-package-install.mjs` has no commit in this phase, and its packed consumer does not touch `WrittenStaging`, `UnwrittenStaging` or `AuditPortReply`, which are public types whose shape changed (new arms, new runtime constructors). The phase's reading is "no export added or removed, so nothing to probe" (`106-CLOSE.md` AX-07). Phases 100 and 101 did add gate-14 probes for their behaviour changes. This goes to the owner. |

**Score:** 13/14 truths verified (0 present but behaviour-unverified; 1 uncertain)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/audit/src/AuditDecisionSinkLive.ts` | three breakers, stage/write/commit each under its own permit | ✓ VERIFIED | 338 lines; read in full |
| `packages/audit/src/CircuitBreaker.ts` | required `transitions` option, three metric declarations, no new transition code | ✓ VERIFIED | `withPermit`/`admit`/`attempt` unchanged in shape; the metric is passed in |
| `packages/audit/src/AuditWriteOutcome.ts` | full unions | ✓ VERIFIED | 6 + 4 arms |
| `packages/audit/src/UnwrittenRow.ts` | `shed` word, `StageShed → Lost` | ✓ VERIFIED | |
| `packages/audit/src/AuditWriteReport.ts` | shed labels, counters, clauses | ✓ VERIFIED | `LOST_CLAUSE.shed = "stage breaker open"`, `COMMIT_SHED` |
| `packages/audit/src/AuditPortReply.ts` and `AuditPortReplyInterpreter.ts` | `Held`, `HeldUninterruptibly` | ✓ VERIFIED | |
| `.changeset/audit-staging-has-its-own-breaker.md` | minor | ✓ VERIFIED | |
| `apps/website/.../reference/upgrading.md` | 0.13 section | ✓ VERIFIED | heading assumption is the owner's call (known) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `record` | `stageBreaker.withPermit` | `stageEntry` | WIRED | `:273` |
| `record` | `trailBreaker.withPermit` | `Effect.flatten` | WIRED | `:328` |
| `attemptWrite` (Written) | `commitBreaker.withPermit` | `writtenStaging` → `Staged.commit()` → `commitEntry` | WIRED | the commit runs after the trail release (`:248`, `:281`, `:312`) |
| `makeCircuitBreaker` | each metric | `options.transitions` → `announceTransition` | WIRED | `CircuitBreaker.ts:524` |
| outcome | metrics, log, `onOutcome` | `Effect.tap(emit)` → `emitWriteOutcome` | WIRED | emitted once per record (`:326,329`) |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real | Status |
|----------|------|--------|------|--------|
| shed outcomes | `StageShed`/`CommitShed` | the breaker's `Refused` permit (from the `Ref` state) | yes | ✓ FLOWING |
| transitions metrics | the status announced | `step` → `announced` in `run` | yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| The audit suite, including every regression, matrix and property row above | `pnpm vitest run packages/audit < /dev/null` (run once, with no vitest or Stryker process running beforehand) | 37 files, 835 passed, exit 0 | ✓ PASS |
| RED before the fix | `git merge-base --is-ancestor` (9685e3ec→b5cd1005, 9685e3ec→76da7d23, 921f3ed7→668ca1b3) | all ancestors | ✓ PASS |

### Probe Execution

Step 7c: not applicable (the phase declares no `scripts/*/tests/probe-*.sh`).

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| STAGE-01 | RED on base; no wait on staging once its breaker is open | ✓ SATISFIED | truths 1, 2 |
| STAGE-02 | Staging under its own breaker(s), own permit, outside the trail permit, own metric | ✓ SATISFIED | truths 3 to 6 (D-19's three breakers) |
| STAGE-03 | Full shed variants; never silently dropped | ✓ SATISFIED | truths 7, 8 |
| STAGE-04 | Minor changeset, upgrade guide, spec moved | ✓ SATISFIED | truth 9 |
| AX-01 to AX-06, AX-08 | cross-cutting | ✓ SATISFIED | truths 10 to 13 |
| AX-07 | overview, gate 14, changeset | ✓ SATISFIED | truth 14 (probe `83ba08c8`) |

No orphaned requirements. REQUIREMENTS.md maps STAGE-01 to STAGE-04 to Phase 106, and the plans claim all of them.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `packages/audit/test/AuditSinkDeadline.test.ts` | 381 | title says "staging breaker" where the code has a stage breaker | ℹ️ Info | Kept on purpose as the recorded RED title (`106-REVIEW.md` IN-01) |
| `apps/website/.../upgrading.md` | ~1594 | describes `Held`/`HeldUninterruptibly` as "new replies" but does not say that an exhaustive match over `AuditPortReply` breaks; the changeset does say so (IN-02 fix) | ℹ️ Info | The consumer doc is slightly less complete than the changeset |
| `packages/audit/test/AuditLostAgreement.test.ts` | 47 | `(D-06)` in a describe title | ℹ️ Info | Comes from before this phase (the phase removed two such tags and added none), so it is not an AX-08 finding for this phase |

There are no TBD, FIXME or XXX markers in the phase's src files, and no stubs.

### Human Verification Required

#### 1. AX-07: should gate 14 probe the changed audit unions?

**Test:** Decide whether the new `WrittenStaging`/`UnwrittenStaging` arms and the new `AuditPortReply.Held`/`HeldUninterruptibly` constructors count as "changed public signatures" under AX-07.
**Expected:** Either accept the phase's reading with an override (below), or add a packed-consumer probe in `scripts/check-package-install.mjs`: call `AuditPortReply.Held`, and compile an exhaustive match over `WrittenStaging` that includes `StageShed`/`CommitShed`.
**Why human:** This is a reading of the requirement, not a code fact.

If you accept the reading, add this to the frontmatter:

```yaml
overrides:
  - must_have: "AX-07: gate 14 probes every changed public signature"
    reason: "No export added or removed and no function signature changed; the union arms are type-level additions in the same module, emitted to the same .d.ts, and covered by the compiled upgrade-guide fence"
    accepted_by: "<owner>"
    accepted_at: "<ISO timestamp>"
```

### Gaps Summary

There are no blocking gaps. The phase goal holds in the code. Trail, stage and commit each run under their own `makeCircuitBreaker` instance, and each permit guards one bounded store call. The stage runs before the trail permit and the commit after it is released. A shed stage or commit never touches the store, so at any threshold (1, 2 and the default 5 are tested) a record does not wait on a store whose breaker has shed it. Every outcome is emitted once, with its counter, its durability and `onOutcome`, and with a warning on every Lost leaf and on `CommitShed`. The one open item is an interpretive AX-07 question about gate 14, which goes to the owner. The known items (UF-1, a caller interrupting `record` emits no outcome; and the `0.13` heading) are out of scope here, as instructed.

---

_Verified: 2026-11-29T12:05:00Z_
_Verifier: Claude (gsd-verifier)_
