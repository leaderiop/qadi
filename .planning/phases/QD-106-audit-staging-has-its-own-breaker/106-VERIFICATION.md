---
phase: QD-106-audit-staging-has-its-own-breaker
verified: 2026-11-29T12:30:00Z
status: passed
score: 14/14 must-haves verified
covered_files: [".changeset/audit-staging-has-its-own-breaker.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-01-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-01-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-02-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-02-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-03-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-03-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-04-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-04-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-05-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-05-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-06-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-06-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-07-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-07-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-08-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-08-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-09-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-09-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-10-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-10-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-11-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-11-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-12-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-12-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-13-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-13-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-14-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-14-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-15-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-15-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-16-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-16-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-17-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-17-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-18-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-18-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-19-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-19-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-20-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-20-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-21-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-21-SUMMARY.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-22-PLAN.md",".planning/phases/QD-106-audit-staging-has-its-own-breaker/106-22-SUMMARY.md","AGENTS.md","apps/website/src/content/docs/docs/reference/upgrading.md","packages/audit/src/AuditDecisionSinkLive.ts","packages/audit/src/AuditPortReply.ts","packages/audit/src/AuditPortReplyInterpreter.ts","packages/audit/src/AuditWriteOutcome.ts","packages/audit/src/AuditWriteReport.ts","packages/audit/src/CircuitBreaker.ts","packages/audit/src/UnwrittenRow.ts","packages/audit/test/Agreement.test.ts","packages/audit/test/AuditDecisionSinkLive.test.ts","packages/audit/test/AuditLostAgreement.test.ts","packages/audit/test/AuditSinkDeadline.test.ts","packages/audit/test/CircuitBreakerTable.test.ts","packages/audit/test/Metrics.test.ts","scripts/check-house-style.mjs","scripts/check-package-install.mjs","spec/behaviors/25-inspection.md","spec/invariants.md","spec/overview.md"]
covered_digest: "v4:sha256:dcab140c6488b9e82f478b30ead24bf809f9e14fc9d949224fa2d3fedbe48d6b"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: human_needed
  previous_score: 13/14
  gaps_closed:
    - "AX-07: gate 14 probes every changed public signature (83ba08c8 adds the audit probe to the packed consumer)"
  gaps_remaining: []
  regressions: []
---

# Phase 106: Audit staging has its own breaker. Verification Report

**Phase Goal:** A hung staging store cannot slow every decision: stage and commit run under their own breaker instance, outside the trail permit, and a record is never silently dropped.
**Verified:** 2026-11-29T12:30:00Z
**Status:** passed
**Re-verification:** Yes. The previous run (2026-11-29T12:05:00Z) ended `human_needed` at 13/14, with one open item, the AX-07 gate-14 question. Three commits have landed since then: `83ba08c8`, `39c09595` and `de608de4`. This report replaces the hand-edited copy that `de608de4` committed.

## What changed since the previous run

| Commit | Files | Checked |
|--------|-------|---------|
| `83ba08c8` test(106): probe the audit outcome unions and the held replies in the packed consumer | `scripts/check-package-install.mjs` (+39 −1) | I read the diff. The `FIXTURE` consumer now imports `AuditPortReply`, `UnwrittenStaging` and `WrittenStaging` from `@qadi/audit`. It builds `Match.type<WrittenStaging>().pipe(Match.tagsExhaustive({...}))` over all six tags and `Match.type<UnwrittenStaging>()` over all four. It runs `expect` on `WrittenStaging.StageShed()`, `WrittenStaging.CommitShed()` and `UnwrittenStaging.StageShed()`, and on the `_tag` of `AuditPortReply.Held(latches)` and `AuditPortReply.HeldUninterruptibly(latches)`. The fixture is type-checked with `npx tsc -p` against the packed `.d.ts` (`:1237`; a failure calls `fail(...)`). It is then run, and a failing `expect` throws (`:696-700`). |
| `39c09595` docs(106): say a match over AuditPortReply needs two more arms, drop a decision id from a test title | `upgrading.md` (one sentence), `AuditLostAgreement.test.ts` (title only) | The 0.13 bullet now ends "`AuditPortReply` is a union too, so an exhaustive match over it needs two more arms." The describe title loses `(D-06)`. No assertion changed. |
| `de608de4` docs(106): verify the phase goal | `106-VERIFICATION.md` | The coordinator's hand edit (status passed, truth 14 VERIFIED). This run supersedes it. |

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1 / STAGE-01: a regression written on the phase base is RED and green after | ✓ VERIFIED (regression check) | Each RED commit is an ancestor of its fix: `9685e3ec` of `b5cd1005` and `76da7d23`, and `921f3ed7` of `668ca1b3`. Failing text is in `106-RED-EVIDENCE.md`. The three regressions (`AuditSinkDeadline.test.ts:381,401,423`) pass at HEAD. Nothing in src changed since the previous run. |
| 2 | A record never waits on a stage or commit that its breaker has shed, at any `failureThreshold` | ✓ VERIFIED (regression check) | A refused permit's arm returns `StageShed` or `CommitShed` without a store call (`AuditDecisionSinkLive.ts:251,276`). Each breaker is moved only by its own call. Tests cover thresholds 1, 2 and the default 5 (`AuditSinkDeadline.test.ts:381,401,423`; `AuditDecisionSinkLive.test.ts:942,972`). |
| 3 | Trail, stage and commit are three independent breakers, and stage and commit are built only when staging is wired | ✓ VERIFIED (regression check) | `:199`, `:207`, `:208`, each with its own `Ref` (`CircuitBreaker.ts:497`). Tests: `AuditDecisionSinkLive.test.ts:1055` and `:1147`. |
| 4 | Each permit guards exactly one store call bounded by `storeCallTimeout`, and each probe bound is one deadline | ✓ VERIFIED (regression check) | `bounded` (`:221-237`) wraps each call, and one `probeBound = storeCallTimeout` binding is shared (`:193`). The window rows for trail, stage and commit each discriminate on their own (`74311fb3`). |
| 5 | The stage runs before the trail permit, and the commit after it is released | ✓ VERIFIED (regression check) | `Effect.flatten(trailBreaker.withPermit(...))` (`:328`). Tests: `:1169` (three sibling permit spans) and `:1107` (stage, then write, then commit). |
| 6 | SC2: the stage and commit breakers have their own transitions metrics, each declared once and listed | ✓ VERIFIED (regression check) | `CircuitBreaker.ts:446,459,470`; `25-inspection.md:927-929`; `Metrics.test.ts:116,135,147`; `CircuitBreakerTable.test.ts:450`. |
| 7 | SC3: the unions gain full `StageShed`/`CommitShed` variants with their words | ✓ VERIFIED (regression check) | `AuditWriteOutcome.ts:43-70` (6 + 4 arms); `UnwrittenRow.ts:16,40`; `AuditWriteReport.ts:218-241`. The packed consumer now also compiles exhaustive matches over both unions (truth 14). |
| 8 | Every shed outcome is reported: a counter, a warning where D-11 asks for one, its durability and `onOutcome` | ✓ VERIFIED (regression check) | Lost `StageShed`: the `entries_lost{staging:"shed"}` counter, a warn line ending "and stage breaker open", and `onOutcome`. `CommitShed`: `staged` + `commit_shed`, a warn line, durability Trail. `Written.StageShed`: counter and `onOutcome`, no line (D-11). Tests: the 18-row matrix (`AuditLostAgreement.test.ts:225`) and the never-silent property (`Agreement.test.ts:148`). The title-only edit in `39c09595` changes no assertion. |
| 9 | SC4 / STAGE-04: a `@qadi/audit` minor changeset, an upgrade-guide entry, and the spec moved | ✓ VERIFIED | The changeset is unchanged and minor. The upgrade guide's 0.13 section now also says an exhaustive match over `AuditPortReply` needs two more arms, which matches the changeset's Breaking paragraph, so the info finding from the previous run is closed. The spec is unchanged since the previous run. |
| 10 | The house-style budgets moved only with their tables | ✓ VERIFIED (regression check) | `83ba08c8` touches only `check-package-install.mjs`, and no budget lives in that file. The budget diff since base is as before: `NOT_CALLABLE_PIN_BUDGET` moved with its AGENTS.md row in `1246524b`; `METRIC_ID_LITERAL_BUDGET` went from 4 to 6. |
| 11 | AX-01: `pnpm check:pr` is green | ✓ VERIFIED | Reported as exit 0 at `39c09595` (7883 tests, BDD 570, package-install 9 packages, 529 runtime exports). `de608de4` changes only this report. My own runs at HEAD: `pnpm vitest run packages/audit` (37 files, 835 passed), and gate 14 alone (exit 0, see the spot-checks). |
| 12 | AX-04: no forbidden construct was added | ✓ VERIFIED (regression check) | No `packages/*/src` file changed since the previous scan (0 hits). The new probe is in a script, which is outside src. |
| 13 | AX-05 / AX-06 / AX-08: mutation and coverage held, RED-first, no ids in shipped text | ✓ VERIFIED | The mutation records stand: no src change since plan 106-21, so the close covers this tree. I re-scanned AX-08 over added lines in `packages`, `features`, `.changeset` and `apps/website` since base: 0. `39c09595` also removes the one older `(D-06)` from `AuditLostAgreement.test.ts`. |
| 14 | AX-07: overview names added exports, gate 14 probes every changed public signature, each edited package has a changeset | ✓ VERIFIED | Previously ? UNCERTAIN. Now based on my own evidence. `83ba08c8` makes the packed consumer import the changed public types and constructors from the installed `@qadi/audit`. It compiles exhaustive `Match.tagsExhaustive` matches over `WrittenStaging` (6 arms) and `UnwrittenStaging` (4 arms) against the packed `.d.ts`; `tagsExhaustive` refuses a missing arm at compile time. It builds the three shed variants and checks their tags at runtime, and calls `AuditPortReply.Held` and `HeldUninterruptibly`. I ran `node scripts/check-package-install.mjs < /dev/null` once at HEAD: exit 0, "9 package(s) pack, resolve and authorize (529 runtime export(s))", and the tracked tree was unchanged afterwards. I did not run the negative case (an arm removed) myself, because it needs an edit to the script, which this run may not make. The coordinator's TS2345 report is what `tagsExhaustive` gives for a missing arm. The overview rows and the changeset are as verified before. |

**Score:** 14/14 truths verified (0 present but behaviour-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/audit/src/AuditDecisionSinkLive.ts` | three breakers, one permit per store call | ✓ VERIFIED | unchanged since the previous run |
| `packages/audit/src/CircuitBreaker.ts` | required `transitions` option, three metrics | ✓ VERIFIED | unchanged |
| `packages/audit/src/AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts` | full unions, shed words and counters | ✓ VERIFIED | unchanged |
| `packages/audit/src/AuditPortReply.ts`, `AuditPortReplyInterpreter.ts` | `Held`, `HeldUninterruptibly` | ✓ VERIFIED | unchanged |
| `scripts/check-package-install.mjs` | gate-14 probe of the changed audit surface | ✓ VERIFIED | new in `83ba08c8`; compiled and run against the packed artifact |
| `.changeset/audit-staging-has-its-own-breaker.md` | minor | ✓ VERIFIED | |
| `apps/website/.../reference/upgrading.md` | 0.13 section | ✓ VERIFIED | now names the `AuditPortReply` break; the `0.13` heading is the owner's call at release (known) |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `record` | `stageBreaker.withPermit` | `stageEntry` | WIRED | `:273` |
| `record` | `trailBreaker.withPermit` | `Effect.flatten` | WIRED | `:328` |
| `attemptWrite` (Written) | `commitBreaker.withPermit` | `Staged.commit()` → `commitEntry` | WIRED | `:248`, `:281`, `:312` |
| `makeCircuitBreaker` | each metric | `options.transitions` → `announceTransition` | WIRED | `CircuitBreaker.ts:524` |
| outcome | metrics, log, `onOutcome` | `Effect.tap(emit)` | WIRED | `:326,329` |
| gate 14 consumer | `@qadi/audit` packed `.d.ts` | `npx tsc -p` on the sandbox, then `node` | WIRED | `check-package-install.mjs:1237`, the `expect` throw at `:696-700` |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real | Status |
|----------|------|--------|------|--------|
| shed outcomes | `StageShed`/`CommitShed` | the breaker's `Refused` permit (from the `Ref` state) | yes | ✓ FLOWING |
| transitions metrics | the status announced | `step` → `announced` | yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| The audit suite, including the regressions, matrix and property | `pnpm vitest run packages/audit < /dev/null` (no vitest or Stryker process running beforehand) | 37 files, 835 passed | ✓ PASS |
| Gate 14 with the new audit probe | `node scripts/check-package-install.mjs < /dev/null` | exit 0; 9 packages, 529 runtime exports; `git status` unchanged afterwards | ✓ PASS |
| RED before the fix | `git merge-base --is-ancestor` (3 pairs) | all ancestors | ✓ PASS |

### Probe Execution

Step 7c: not applicable. The phase declares no `scripts/*/tests/probe-*.sh`.

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| STAGE-01 | RED on base; no wait once the breaker is open | ✓ SATISFIED | truths 1, 2 |
| STAGE-02 | its own breakers, own permits, outside the trail permit, own metrics | ✓ SATISFIED | truths 3 to 6 |
| STAGE-03 | full shed variants; never silently dropped | ✓ SATISFIED | truths 7, 8 |
| STAGE-04 | minor changeset, upgrade guide, spec | ✓ SATISFIED | truth 9 |
| AX-01 to AX-06, AX-08 | cross-cutting | ✓ SATISFIED | truths 10 to 13 |
| AX-07 | overview, gate 14, changeset | ✓ SATISFIED | truth 14 |

There are no orphaned requirements.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `packages/audit/test/AuditSinkDeadline.test.ts` | 381 | the title says "staging breaker" | ℹ️ Info | kept on purpose as the recorded RED title (`106-REVIEW.md` IN-01) |
| `packages/audit/test/UnwrittenRow.test.ts` | 48, 64 | `(D-05)`, `(D-05a)` in describe titles | ℹ️ Info | both predate this phase; no added line carries an id |

There are no TBD, FIXME or XXX markers and no stubs in the phase's src files.

### Human Verification Required

None. The AX-07 item from the previous run is closed by `83ba08c8`, and I checked that above.

### Gaps Summary

There are no gaps. The phase goal holds in the code. Trail, stage and commit each run under their own breaker, and each breaker guards one bounded store call. The stage runs before the trail permit and the commit after it. A shed call never reaches the store, so a record does not wait on a store whose breaker has shed it, at any threshold. Every outcome is emitted once, with its counter, its durability and `onOutcome`, and with a warning on every Lost leaf and on `CommitShed`. Gate 14 now compiles and runs the changed audit unions and replies against the packed package. Out of scope, as instructed: UF-1 (a caller interrupting `record` emits no outcome; carried to the milestone audit) and the `0.13` heading (the owner's call at release).

---

_Verified: 2026-11-29T12:30:00Z_
_Verifier: Claude (gsd-verifier)_
