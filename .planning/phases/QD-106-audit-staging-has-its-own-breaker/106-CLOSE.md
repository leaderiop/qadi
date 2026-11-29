# Phase 106 close record

phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363 (read from `106-mutation-base.json`, non-empty)
gap_base: 2840be62aed7418c6d38071fc9dae27f17e4fb1c (`git log -1 --format=%H --grep='^docs(106): create gap closure plans'`, non-empty; an ancestor of the head)
head at scan: 7aa0608e (`docs(106-21): record the plan that re-takes the mutation close`); 74 commits in `"$PHASE_BASE"..HEAD`, 30 of
them after `"$GAP_BASE"`, every one with a `(106…)` scope (72 `(106-NN)`, and the two `docs(106):` commits that created the gap
closure plans and recorded the code review)

This record was taken once after the phase's first nine commits' worth of plans (106-01 to 106-12, on the one-staging-breaker
code) and is re-taken here, in place, after the gap closure of plans 106-13 to 106-21 (the code review's findings, three
breakers). Every scan below was re-run over `"$PHASE_BASE"..HEAD` on the three-breaker code; its commands and outputs replace
the first close's.

Scratch files (the diffs and their added lines) live in the session scratchpad, not in the repo. Every scan below ran under
`LC_ALL=C`, with `grep -E` on literal ASCII tokens, in a shell that first read `PHASE_BASE` and `GAP_BASE` and refused an empty
value. Each git command's output was captured into a variable or a file before it was piped, so a failed `git diff` cannot read as
a clean scan.

## Scans

### 1. AX-04 constructs in added code lines under `packages/*/src` (every package)

```
$ git diff --name-status "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
M	packages/audit/src/AuditDecisionSinkLive.ts
M	packages/audit/src/AuditPortReply.ts
M	packages/audit/src/AuditPortReplyInterpreter.ts
M	packages/audit/src/AuditWriteOutcome.ts
M	packages/audit/src/AuditWriteReport.ts
M	packages/audit/src/CircuitBreaker.ts
M	packages/audit/src/UnwrittenRow.ts
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
877f8729 feat(106-16): a scripted store call that a deadline waits for
91dc3ff5 test(106-15): the shed words and the deadline loop name the breaker that opened
668ca1b3 fix(106-14): stage and commit each run under a breaker of their own, the commit after the trail permit
76da7d23 fix(106-07): staging runs under its own breaker, outside the trail permit
57764ea6 feat(106-06): the staging breaker's transitions metric, declared once and listed
5e784c05 refactor(106-06): a breaker is told its transitions metric
07698c79 feat(106-05): the staging unions gain their shed variants and words
b5cd1005 test(106-04): a held store call, and the live probe is the held trail write
```

Seven modified paths, all in `@qadi/audit`, none added or removed, in exactly the eight commits above (the seven files the
mutation records cover; the three the gap closure added are `668ca1b3`, `91dc3ff5` and `877f8729`). `git diff -U0` over the `/*`
pathspec (the bare `'packages/*/src'` selects nothing) gives **258 added lines**, the same 258 the mutation record
`106-mutation-fresh.json` found; with the four blank lines and the comment lines (`^\+\s*(//|\*|/\*)`, 118) removed, **136
added code lines**. Both counts are non-empty, so the scan cannot pass vacuously. One `grep -cE` per construct over the 136 code
lines, every hit read:

| Construct | Pattern | Hits |
| --------- | ------- | ---- |
| `switch (` | `switch \(` | 0 |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | 0 |
| an `as` cast (or `as const`) | `\bas [A-Za-z{(]` | 0 |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` and `\]!` | 0 |
| an angle-bracket cast | `<[A-Z][A-Za-z]*>\(` | 0 |
| `any` | `\bany\b` | 0 |
| `async` / `await` | `\basync\b\|\bawait\b` | 2, not the keyword: `Held: (reply) => answer((ok) => Effect.andThen(reply.started.open, Effect.andThen(reply.release.await, ok)))` and the `HeldUninterruptibly` arm's `Effect.uninterruptible(Effect.andThen(reply.started.open, Effect.andThen(reply.release.await, ok)))`, both in `AuditPortReplyInterpreter.ts`, where `await` is the property `Latch.await`, an `Effect` |
| `console.` | `console[.]` | 0 |
| the process environment object | `process[.]env` | 0 |
| ambient time | `Date[.]now\|new Date\(\|performance[.]now` | 0 |
| `Record<string, unknown>` | `Record<string, unknown>` | 0 |
| `Stryker disable` | `Stryker disable` | 0 |
| a module-scope `let` or `var` | `^\+(export )?(let\|var) ` | 0 |
| any `let` or `var` | `^\+\s*(export )?(let\|var) ` | 0 |
| a Node built-in or global | `node:\|require\(\|\bBuffer\b\|__dirname\|\bprocess\.` | 0 |
| `orDie` | `orDie` | 0 |
| `catchTags` | `catchTags` | 0 |
| `Effect.either` / `effect/Either` | `Effect\.either\|effect/Either` | 0 |
| a Promise or `.then` | `Promise\|\.then\(` | 0 |
| a bulkhead | `withPermitsIfAvailable\|Semaphore` | 0 |
| `Object.hasOwn` (a new table dispatch) | `Object\.hasOwn` | 0 |

The two hits are `Latch` property reads and are recorded as such. No finding.

### 2. Budgets move only with their table

```
$ d=$(git diff -U0 "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs); echo "$d"
@@ -778 +778 @@ const NOT_CALLABLE_PIN_BUDGET = {
-  "packages/audit/test/AuditPortReply.tst.ts": { callable: 2, constructable: 0 },
+  "packages/audit/test/AuditPortReply.tst.ts": { callable: 3, constructable: 0 },
@@ -2446,2 +2446,2 @@ const METRIC_ID_LITERAL_BUDGET = {
-  // The four audit pins: writes, circuit-breaker transitions, staging, entries lost.
-  "packages/audit/test/Metrics.test.ts": 4,
+  // The six audit pins: writes, the trail's, the stage's and the commit's circuit-breaker transitions, staging, entries lost.
+  "packages/audit/test/Metrics.test.ts": 6,
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs
c1b76d2f test(106-15): the stage and commit metrics pinned, and three breakers shown independent
57764ea6 feat(106-06): the staging breaker's transitions metric, declared once and listed
1246524b feat(106-04): pin Held, the negative-pin budget and the overview row
$ git diff -U0 "$PHASE_BASE"..HEAD -- AGENTS.md
-| `packages/audit/test/AuditPortReply.tst.ts` | 2 | 0 | `AuditPortReply.Fail`, `AuditPortReply.Latch`: plain return |
+| `packages/audit/test/AuditPortReply.tst.ts` | 3 | 0 | `AuditPortReply.Fail`, `AuditPortReply.Latch`, `AuditPortReply.Held`: plain return |
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- AGENTS.md
1246524b feat(106-04): pin Held, the negative-pin budget and the overview row
$ printf '%s\n' "$d" | grep -E '^[+-][^+-]' | grep -cE 'PORT_DOUBLE_BUDGET|AUDIT_HAND_LAYER_BUDGET'
0
$ git diff --stat "$PHASE_BASE"..HEAD -- scripts AGENTS.md
 AGENTS.md                     | 2 +-
 scripts/check-house-style.mjs | 6 +++---
 2 files changed, 4 insertions(+), 4 deletions(-)
```

Exactly two budget entries changed, both the ones the design moves. `NOT_CALLABLE_PIN_BUDGET`'s `AuditPortReply.tst.ts` entry
(`callable: 2` to `3`, the new `Held` pin) moved in `1246524b`, the same commit that changed its `AGENTS.md` row (`2` to `3`,
naming `AuditPortReply.Held`), and `[not-callable-pin-table]` checks the two together; the gap closure adds no negative pin
(plan 106-16 moved a closed positive pin, `the reply union is exactly the eight modes`), so that entry and its row stand as
the first close recorded them. `METRIC_ID_LITERAL_BUDGET`'s `Metrics.test.ts` entry moved twice: 4 to 5 in `57764ea6` (the
staging breaker's id pin) and now 5 to 6 in `c1b76d2f` (the staging metric replaced by the stage's and the commit's, plan
106-15, with the pins and the comment in the same commit); that budget has no `AGENTS.md` table. No line naming
`PORT_DOUBLE_BUDGET` or `AUDIT_HAND_LAYER_BUDGET` changed (the count above is 0), and no other script is in the diff
(`SWITCH_BUDGET`, `UNTRACED_BUDGET`, `MODULE_STATE_BUDGET`, `ANY_BUDGET`, `HAS_CUSTOM_BUDGET`, `UNTRUSTED_DECODE_BUDGET` untouched).

### 3. No new breaker code: `CircuitBreaker.ts`'s added code lines

```
$ cb=$(git diff -U0 "$PHASE_BASE"..HEAD -- packages/audit/src/CircuitBreaker.ts)
$ printf '%s\n' "$cb" | grep -E '^\+' | grep -vE '^\+\+\+' | grep -vE '^\+\s*(//|\*|/\*)'
+  readonly transitions: Metric.Frequency;
+export const trailBreakerTransitionsTotal = Metric.frequency("qadi_audit_circuit_breaker_transitions_total", {
+export const stageBreakerTransitionsTotal = Metric.frequency("qadi_audit_stage_circuit_breaker_transitions_total", {
+  description: "Stage circuit breaker state transitions, by the state transitioned to.",
+  preregisteredWords: CIRCUIT_BREAKER_STATUSES,
+});
+
+export const commitBreakerTransitionsTotal = Metric.frequency("qadi_audit_commit_circuit_breaker_transitions_total", {
+  description: "Commit circuit breaker state transitions, by the state transitioned to.",
+  preregisteredWords: CIRCUIT_BREAKER_STATUSES,
+});
+
+const announceTransition = (
+  transitions: Metric.Frequency,
+  to: CircuitBreakerStatus,
+): Effect.Effect<void> => Metric.update(transitions, to);
+      if (announced !== undefined) yield* announceTransition(options.transitions, announced);
$ printf '%s\n' "$cb" | grep -E '^-' | grep -vE '^---' | grep -vE '^-\s*(//|\*|/\*)'
-export const transitionsTotal = Metric.frequency("qadi_audit_circuit_breaker_transitions_total", {
-const announceTransition = (to: CircuitBreakerStatus): Effect.Effect<void> =>
-  Metric.update(transitionsTotal, to);
-      if (announced !== undefined) yield* announceTransition(announced);
$ printf '%s\n' "$cb" | grep -E '^\+' | grep -vE '^\+\+\+' | grep -vE '^\+\s*(//|\*|/\*)' | grep -cE 'withPermit|admit|transition\(|Match\.|switch|Closed|Open|HalfOpen'
0
```

Seventeen added code lines (two blank lines and two `});` among them): the `transitions` option, the three metric
declarations (the trail's is the old `transitionsTotal` renamed, its id and description kept; the stage's and the commit's
each have their own id and description), `announceTransition`'s parameter and the one call that passes it. The removed
lines are the old name's declaration line, the one-parameter `announceTransition` and its call. No transition function, no
`withPermit` line, no staging branch (the last grep prints 0): `CircuitBreaker.ts` is the same breaker told which metric to
announce to, and the gap closure's second breaker is a second construction of it in `AuditDecisionSinkLive.ts`, not new
breaker code.

### 4. Unchanged files

```
$ s=$(git diff --stat "$PHASE_BASE"..HEAD -- pnpm-lock.yaml packages/audit/src/index.ts packages/audit/src/SinkOptionChecks.ts stryker.audit.mjs); echo "[$s]"; test -z "$s"; echo $?
[]
0
```

Empty. No package was installed or upgraded (`pnpm-lock.yaml`), no export was added or removed (`packages/audit/src/index.ts`),
no option was added (`SinkOptionChecks.ts`), and the mutation configuration (`stryker.audit.mjs`) is untouched.

### 5. AX-08: no decision, requirement, plan or phase id in an added line

Over the whole phase: `git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec`, added lines
(`^\+[^+]`): **1990** (non-empty), in 43 files: the three `.changeset` files, the two website pages, `packages/audit/README.md`,
the seven `packages/audit/src` files, seventeen `packages/audit/test` files, and thirteen `spec` files (`spec/README.md`,
`25-inspection.md`, `33-audit-pipeline.md`, ADR 056, 126, 158, 159, 161, 219, `decisions/index.yaml`, `invariants.md`,
`overview.md`, `traceability.md`).

```
$ P='(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|STAGE-0|AX-0|106-[0-9]|Phase 106'
$ grep -E '^\+[^+]' full.diff | grep -nE "$P"
1472:+> | Change History | 1.451 (2026-11-29): CCR-QD-499 completed again: the close re-taken after three breakers<br>1.450 ... (one line)
1969:+| `AuditPortReply` | type + constructors | `AuditPortReply.ts` — a per-call answer for the shipped doubles: Ok, ... HeldUninterruptibly (...)  ...
```

The scan as the plan states it finds **two lines, and neither is a finding.** Both are lines a revision rewrites whole, so
their old text shows as added. Line 1472 is the `Change History` cell of `spec/README.md`, one line `spec-revise.mjs`
re-renders as a whole each time it prepends an entry; its matches are `ARCH-20 D-20-b` and `D-01 approved`, text of earlier
revisions (the same cell matched in phases 103 to 105). Line 1969 is the `AuditPortReply` row of `spec/overview.md`, which
gained the `Held` and `HeldUninterruptibly` mentions; its one match is the `D-05)` the row already carried at the base. To prove
it and not read it, the matched tokens of each file in the diff were compared between the base and the head:

```
$ while read f; do a=$(git show "${PHASE_BASE}:${f}" | grep -oE "$P" | sort | md5); b=$(grep -oE "$P" "$f" | sort | md5); ...; done < files.txt
same match multiset at base and head: 42 of the 43 files (spec/README.md 42 lines, spec/decisions/161 13, 159 9, 056 7, 126 6,
  spec/overview.md 4, spec/invariants.md 4, spec/traceability.md 4, spec/decisions/index.yaml 3, UnwrittenRow.test.ts 3,
  CircuitBreaker.ts 2, and one line each in AuditPortReply.ts, AuditPortReply.tst.ts, AuditWriteOutput.test.ts,
  CircuitBreaker.test.ts; the other twenty-seven carry 0)
different: packages/audit/test/AuditLostAgreement.test.ts: base 3 matches (the two describe titles `(D-06a)` and `(D-06)`), head 1
```

In 42 files the multiset of matched tokens is identical at base and head, so the phase added none. In the forty-third,
`AuditLostAgreement.test.ts`, the head holds fewer than the base (plan 106-08 dropped the two legacy `(D-06a)` title tags while
retitling those describes, recorded in `106-08-SUMMARY.md`), and none of its added lines matches. The one new file, `spec/decisions/219-…md`,
and the new changeset carry 0. The plan's literal command over the whole phase therefore prints a count of 2, not 0; the proof
above is why that count is not a finding, and rewriting the old history text to make it 0 would corrupt the record `AGENTS.md`
section 15 exempts. That reading is the one flagged assumption for AX-08.

Over the gap closure alone, a check that needs no such reading: `git diff -U0 "$GAP_BASE"..HEAD -- packages features apps/website .changeset spec`
was captured into a scratch file, and a one-off `node` script read it per file (`+++ b/` headers), counting, in lines beginning
`+` and not `+++`, and in lines beginning `-` and not `---`, the matches of the same pattern, printing each file whose added
count exceeds its removed count and exiting 1 if any does:

```
$ git diff -U0 "$GAP_BASE"..HEAD -- packages features apps/website .changeset spec > gap.diff; echo $?
0
$ node gap-check.js gap.diff; echo "exit=$?"
ok   added 1 removed 1  spec/README.md
ok   added 1 removed 1  spec/overview.md
files 35 (added lines 765, removed lines 316), with a match 2, over 0
exit=0
```

Thirty-five files changed in the gap range, 765 lines added and 316 removed (non-empty). Only two files carry a match at
all, and in each the one added match is the re-rendered old line, matched by one removed line (the `Change History` cell, the
`AuditPortReply` row), so no file's added count exceeds its removed count: the gap closure added no id to any shipped file,
test, BDD scenario, changeset, website page or spec line of its own. Exit status 0.

### 6. Hygiene

```
$ n=$(git log --name-only --format= "$PHASE_BASE"..HEAD); printf '%s\n' "$n" | sort -u | grep -E '^\.planning/(milestones/|config\.json$|state\.json$)'
$ echo $?
1
$ git rev-list --count "$PHASE_BASE"..HEAD
74
$ git log --format=%s "$PHASE_BASE"..HEAD | grep -cE '^[a-z]+\(106(-[0-9]+)?\):'
74
$ for h in $(git rev-list "$PHASE_BASE"..HEAD); do c=$(git log -1 --format=%B $h | grep -cxF 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'); [ "$c" = 1 ] || echo BAD; done
(no output; 0 commits with the trailer other than once)
$ git merge-base --is-ancestor "$GAP_BASE" HEAD; echo $?
0
$ git rev-list --count "$GAP_BASE"..HEAD
30
$ git branch -a --contains HEAD
* audit-fixes
```

No commit in the range touches `.planning/milestones`, `.planning/config.json` or `.planning/state.json`; all 74 commits carry a
`(106…)` scope (72 name a plan of this phase in their subject, and the two `docs(106):` commits are the gap closure's planning
commits), and each carries the trailer exactly once. The gap base is an ancestor of the head, with 30 commits after it. `git branch -a --contains HEAD`
lists only the local `audit-fixes`: this phase ran no `git push`, release, publish or merge, and no `changeset version`.

## Requirements

| Requirement | Evidence |
| ----------- | -------- |
| STAGE-01 | `106-RED-EVIDENCE.md`: `## Base suites` (37 files, 760 tests), `## RED` (`9685e3ec`, `red 2 by-assertion 2 outside 0 unloaded 0 passed 760`: stage leg and commit leg both fail by `the record waited on the staging store: expected false to be true`, on the unchanged source), `## Moved assertions`, `## GREEN` (`76da7d23`, `regressions 2 passed 2`; the suite 781 passed). Both RED tests precede the phase's first `packages/*/src` commit `b5cd1005`, itself only the `Held` double. D-12: the two owner-approved sink-test changes (2026-11-28, `AuditSinkDeadline.test.ts`: the live-probe regression re-scripted through the held trail write, `b5cd1005`; the two-deadline test made a one-deadline test, `be32e22a`) and the deleted `probeBoundOf` row (`76da7d23`), all recorded in `106-04-SUMMARY.md`, `106-07-SUMMARY.md` and ADR-QD-219 item 13; D-13 (the regression, both legs, after the fix a record settles with the clock still); D-03 (stage, write, commit in that order; `a record stages, then writes, then commits`). Gap closure (D-19, 2026-11-29): the code review's CR-01 showed the commit leg still waited at the default threshold, so plan 106-13 added a regression at the default `failureThreshold`, `a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit` (`921f3ed7`, RED `red 1 by-assertion 1 passed 824`, first failure `the record waited on the staging store: expected false to be true`, on the reviewed source, `106-RED-EVIDENCE.md` `## RED (the default failureThreshold)`), and plan 106-14 (`668ca1b3`) made it pass with the commit breaker below (`106-RED-EVIDENCE.md` `## GREEN (three breakers)`: 826 of 826, the three regressions pass). The owner-approved move of the commit-leg regression (title `a hung commit: once the commit breaker is open, a record settles without waiting on commit`, outcomes `["Written/CommitFailed", "Written/CommitShed"]`, two stage calls) was made in `668ca1b3` and nowhere else; the one-deadline test keeps its title, claim and outcomes, and plan 106-16 (`877f8729`, `5f19e7eb`) strengthened its scene (`AuditPortReply.HeldUninterruptibly`) and added the companion `with staging wired, a claimed window is not aged out before one deadline`, each failing under the wrong bound and passing as written (`## Discrimination (one deadline)`). |
| STAGE-02 | The sink's three `makeCircuitBreaker` calls (`AuditDecisionSinkLive.ts:199` `transitions: trailBreakerTransitionsTotal`, `:207` `stageBreaker` with `stageBreakerTransitionsTotal`, `:208` `commitBreaker` with `commitBreakerTransitionsTotal`; the last two built together by `Effect.all` inside `Effect.transposeOption`, so only when `AuditStagingPort` is wired, D-01, D-19); one permit per store call (`stageEntry` `:273` takes the stage breaker's, `commitEntry` `:248` the commit breaker's, the trail's `:328` for the write alone), the stage permit settling before the trail permit and the commit permit taken after the trail permit is released (`Effect.flatten` of the trail permit's answer, so the commit never runs inside the trail's, review finding WR-01); one `probeBound = storeCallTimeout` binding read by all three (`:193`, D-05; `probeBoundOf` has 0 hits in `packages`); `CircuitBreakerOptions.transitions` required, `trailBreakerTransitionsTotal`, `stageBreakerTransitionsTotal` and `commitBreakerTransitionsTotal` declared once in `CircuitBreaker.ts` with their own ids (D-08, D-19, scan 3), listed in `spec/behaviors/25-inspection.md`'s metric table (Rev 1.44, `[metric-table]`) and pinned in `Metrics.test.ts` through their exports (`c1b76d2f`, 6 id pins); the independence rows (`the three breakers move independently, each on its own metric`, `CircuitBreakerTable.test.ts`'s `a breaker announces its transitions to the metric it is given, and to no other`, D-04); the commit breaker held to the stage breaker's rules at their edges (plan 106-17: `the commit breaker opens at failureThreshold commit failures, a stage success between them resetting nothing`, `a record at the commit breaker's reset is its probe; one a millisecond before is shed`, `interrupting a record while its commit is the commit probe releases the claim, and the next window's record is the probe`, `while one record's commit is the commit probe, a concurrent record's commit is shed`, and `a record's commit takes its permit after the trail permit is released`, the three `qadi.audit.circuitBreaker.withPermit` spans siblings under the record span); no bulkhead (scan 1: 0 hits for `withPermitsIfAvailable` or `Semaphore`, D-07). |
| STAGE-03 | The full unions in `AuditWriteOutcome.ts` (`WrittenStaging` six arms, `UnwrittenStaging` four, never `old \| "New"`, D-09), `UnwrittenRow.ts` (`LostWord` `not_wired \| failed \| shed`, `StageShed` is `Lost` with `shed`, D-10), `AuditWriteReport.ts` (`stage_shed`, `commit_shed`, `LOST_CLAUSE.shed`, `COMMIT_SHED`, the two counters and the `shed` rows under `write_failed` and `skipped_open`, D-11), the fifteen leaves in both harnesses and `AuditWriteExits.test.ts` / `AuditWriteOutput.test.ts` (`106-05-SUMMARY.md`, `106-08-SUMMARY.md`), the eighteen-row breaker-state matrix in `AuditLostAgreement.test.ts` (trail by staging, each row asserting path, durability, labels, log level and the `onOutcome` entry, D-14), the never-silent property in `Agreement.test.ts` (`PROPERTY: a record is never silently dropped`, seed 2026, 40 runs) and the seven staging-breaker rows in `AuditDecisionSinkLive.test.ts`. The gap closure moved no union: it renamed the breaker in the words (`and stage breaker open`, `because the commit breaker is open`, `AuditWriteReport.ts`'s `LOST_CLAUSE.shed` and `COMMIT_SHED`) and settled the eleven moved assertions of `## Moved assertions (three breakers)` in plan 106-15 (all design-forced, none a regression); the harness's commit-shed scene now opens the real commit breaker with a failing commit (no held write), and the eighteen expected rows of the matrix are unchanged and pass (`106-15-SUMMARY.md`). |
| STAGE-04 | `.changeset/audit-staging-has-its-own-breaker.md` (`"@qadi/audit": minor`: the new arms, the new words, the new metric, `Held`, D-17), the upgrade-guide section `## 0.13: audit staging has its own circuit breaker` (a before fence and a compiled after fence, `83ea4099`), ADR-QD-219 (Rev 1.1, thirteen numbered decisions, `## Effect modules checked`, `a0f11ae6`) and the amended ADR-QD-158, 056, 126, 161 (`ff125d4d`) and 159 (`1a12ddc4`), BEH-QD-251, 252, 379, 380 and 578 to 580 and INV-QD-051, 052, 106, 335 and 341 restated each under its own dated amendment note (`ddde222b`, `039a6e45`, with `106-09-SUMMARY.md`'s classification of every statement), `spec/traceability.md` Rev 1.360, `spec/overview.md` Rev 1.154, `spec/README.md` Rev 1.449 (D-16, D-17, D-18: both unions written in full, so a later fold of `unwrittenRow` into `AuditWriteOutcome.ts` rebases mechanically). Plans 106-18 to 106-20 restated them for three breakers: ADR-QD-219 Rev 1.3 (`## Amendment (2026-11-29, CCR-QD-499)`, its `Effect modules checked (amendment)` table and the rejected alternative) and a dated note under the 2026-11-28 amendment of ADR-QD-158, 126, 056, 161 and 159 (`72adf92f`, `ef440290`); the changeset, the upgrade guide's `## 0.13: audit staging has its own circuit breaker`, `packages/audit/README.md` and the capabilities page naming the stage and commit breakers, their two metrics, `and stage breaker open` and `HeldUninterruptibly` (`26469c01`, `ae39c39b`); BEH-QD-251, 252 and 379 and INV-QD-051, 052, 106, 335 and 341 each with a 2026-11-29 note (`c19bff09`, `d1981bcb`); `spec/traceability.md` Rev 1.361, `spec/overview.md` Rev 1.155 and `spec/README.md` Rev 1.451 (`c8bf84d7`, `d5c11c9b`). |
| AX-01 | `pnpm check:pr < /dev/null`, exit 0, on the committed tree at the head named in `## Gate` below (taken again after the gap closure). |
| AX-02 | CCR-QD-499 reserved by `node scripts/next-id.mjs` in `106-01` (`106-01-SUMMARY.md`, with ADR-QD-219; no BEH or INV id was born: the existing ones are restated), opened in `a0f11ae6` (`spec/README.md` Rev 1.446), its document list extended in `1a12ddc4` and `5114fed0` (Rev 1.447, 1.448) and completed with the close in `abd1df13` (Rev 1.449); `pnpm spec:verify:strict` PASS 21, FAIL 0 (`106-09-SUMMARY.md`, `106-11-SUMMARY.md`). Gap closure: `spec/README.md`'s row reopened in `c8bf84d7` (Rev 1.450, every document the gap closure moved listed) and completed again in `d5c11c9b` (Rev 1.451, the re-taken scores); `pnpm spec:verify:strict` PASS 21, FAIL 0 (`106-18-SUMMARY.md`, `106-20-SUMMARY.md`, `106-21-SUMMARY.md`). |
| AX-03 | ADR-QD-219's `## Effect modules checked` section (`a0f11ae6`): `Effect.transposeOption` `Effect.ts:2789`, `Effect.serviceOption` `:12714`, `Effect.timeoutOrElse` `:9148`, `Effect.acquireUseRelease` `:13740`, `Effect.exit` `:3916`, `Option.match` `Option.ts:418`, `Exit.isFailure` `Exit.ts:435`, `Metric.frequency` `Metric.ts:2592`, `Metric.Frequency` `:328`, `Metric.update` `:3117`, `Latch.make` `Latch.ts:200` and the `Latch` interface `:54`, and the one module not used, `Semaphore.withPermitsIfAvailable` `Semaphore.ts:120`, with the reason. Plan 106-18 added ADR-QD-219's `Effect modules checked (amendment)` table (`Effect.all` `Effect.ts:507`, `Effect.flatten` `:3084`, `Effect.uninterruptible` `:15427` used; `Duration.times` `Duration.ts:1890` used only in the discrimination runs, never in shipped code). |
| AX-04 | Scans 1 to 3, re-run over the phase and the gap closure: 0 forbidden constructs in 136 added code lines of `packages/audit/src` (the two `await` hits are the `Latch.await` property, in `Held` and `HeldUninterruptibly`); exactly two budget entries moved (`Metrics.test.ts` 4 to 6 across `57764ea6` and `c1b76d2f`, no table; `AuditPortReply.tst.ts` `callable: 2` to `3` with its `AGENTS.md` row in the same commit `1246524b`), `PORT_DOUBLE_BUDGET` and `AUDIT_HAND_LAYER_BUDGET` unchanged; `CircuitBreaker.ts`'s 17 added code lines are the option, `announceTransition`'s parameter and its call, and the three declarations, with no transition function, `withPermit` or staging-branch line. |
| AX-05 | `106-mutation-base.json` (one invocation, at the base) and `106-mutation-close.json` and `106-mutation-fresh.json` re-taken in plan 106-21 (`e9c17580`) with the same invocation (`pnpm exec stryker run stryker.audit.mjs --ignorePatterns .claude`, alone, stdin closed): no file below its base (`CircuitBreaker.ts` 91.56 to 92.21 with 12 open survivors, none on an added line, `AuditDecisionSinkLive.ts`, `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts`, `AuditPortReplyInterpreter.ts` 100 to 100, `AuditPortReply.ts` 100 over no mutant), `compare` and `fresh` both exit 0, 258 added lines, 86 mutants on them, 55 killed, 31 ignored as static, 0 Survived, 0 NoCoverage (`106-21-SUMMARY.md`); `stryker.audit.mjs` unchanged (scan 4). Coverage figures in `## Gate`. |
| AX-06 | `106-RED-EVIDENCE.md`: `## Base suites`, `## RED` with the failing text of both legs, `## Moved assertions` and `## GREEN`; the `test(106-02)` commit `9685e3ec` precedes the phase's first `packages/*/src` change `b5cd1005` and the fix `76da7d23`. Gap closure: `106-RED-EVIDENCE.md` `## RED (the default failureThreshold)` (`921f3ed7`, before the fix `668ca1b3`), `## Moved assertions (three breakers)` with `### Final edits (three breakers)`, `## GREEN (three breakers)` and `## Discrimination (one deadline)`. |
| AX-07 | One new minor changeset, `.changeset/audit-staging-has-its-own-breaker.md`, front matter `"@qadi/audit": minor`, naming the public unions it breaks, the labels, the metric and `Held`; the unreleased probe changeset's one parenthesis made true again (`83ea4099`); scan 4: `packages/audit/src/index.ts`, `SinkOptionChecks.ts` and `pnpm-lock.yaml` unchanged, so no export was added or removed (D-06: no option, no `SinkOptionChecks.ts` line) and gates 13 and 14 have nothing new to name or probe; `spec/overview.md`'s `AuditPortReply` row lists `Held` and its two breakers sentence (Rev 1.154). The same changeset (`"@qadi/audit": minor`) was restated in plan 106-19 for the stage and commit breakers and their two metrics, with no new changeset and no version change; scan 4 still shows the barrel, `SinkOptionChecks.ts` and the lockfile unchanged; `spec/overview.md`'s `AuditPortReply` row lists `HeldUninterruptibly` and its `AuditDecisionSinkOptions` row names three breakers (Rev 1.155); nothing was released. |
| AX-08 | Scans 5 and 6: no id of the phase's own in an added line outside two lines that re-render old text (token multisets equal at base and head in 42 of 43 files, fewer at head in the other), and over the gap closure alone the per-file added count of matches never exceeds the removed count (35 files, exit 0); no commit touching `.planning/milestones`, `config.json` or `state.json`, the trailer once per commit on all 74, and nothing pushed, released, published or merged; no plan, decision or requirement id in shipped source, test titles, BDD, changesets or website text. |

Decisions D-01 to D-19 and where each is held: D-01 STAGE-02 (staging's breakers, built only when staging is wired,
`AuditDecisionSinkLive.ts:207,208`, two since D-19); D-02 STAGE-02 (a permit per call, `:273`, `:248`, `CommitShed`); D-03 STAGE-01 and STAGE-04
(stage, write, commit in order, BEH-QD-251's "skips the write, not the stage"); D-04 STAGE-02 (independence rows); D-05 STAGE-02
and AX-03 (`probeBound`, `probeBoundOf` deleted, `Duration.infinity` rule unchanged in `CircuitBreaker.ts`, scan 3); D-06 AX-07
and STAGE-04 (no option; `SinkOptionChecks.ts` and the barrel empty in scan 4); D-07 STAGE-02 and AX-03 (no bulkhead, scan 1,
`Semaphore` not used); D-08 STAGE-02 (the required `transitions` option, the two exports, the inspection table row); D-09 STAGE-03
(the full unions); D-10 STAGE-03 (`LostWord` `shed`, `StageShed` is `Lost`); D-11 STAGE-03 (`stage_shed`, `commit_shed`, the
counters); D-12 STAGE-01 and AX-06 (the owner, 2026-11-28: the live-probe regression re-scripted through `Held`, the two-deadline
test made a one-deadline test, the `probeBoundOf` row deleted, all in `AuditSinkDeadline.test.ts`; `Held` with its interpreter
arm, `AuditPortReply.test.ts` and `.tst.ts` rows, the overview row and the upgrade-guide line); D-13 STAGE-01 and AX-06
(`106-RED-EVIDENCE.md`); D-14 STAGE-03 (the matrix, the never-silent property, the interruption and independence rows); D-15
AX-05 (the mutation records, one invocation); D-16 STAGE-04, AX-02 and AX-03 (ADR-QD-219, the four amended ADRs, the restated
BEH and INV entries, the traceability rows, the CCR row); D-17 STAGE-04 and AX-07 (the changeset and the 0.13 section, the same
four things); D-18 STAGE-04 (both unions written in full); D-19 STAGE-01, STAGE-02 and STAGE-04 (the owner, 2026-11-29, amending D-01, D-02, D-04, D-05
and D-08 on the code review's CR-01: a breaker each for `stage` and `commit`, three in all, so a stage's success cannot reset the
commit's failure count; the default-threshold regression of plan 106-13, the three-breaker code of plan 106-14, the commit
breaker's edge rows of plan 106-17, ADR-QD-219's amendment and the restated documents of plans 106-18 to 106-20).

The owner question's answer: no owner checkpoint fired in this phase beyond the ones the owner had already answered in advance
(D-12, 2026-11-28, and the one move D-19 approved on 2026-11-29, `106-CONTEXT.md`): `106-07-SUMMARY.md` records "owner
checkpoint: not triggered (no row of class (c))", `106-08-SUMMARY.md` and `106-11-SUMMARY.md` record no moved assertion beyond the
design-forced rows, `106-14-SUMMARY.md` records "owner checkpoint: not triggered (no (c) row)" over its eleven design-forced
rows (the one approved move, the commit-leg regression's title, outcomes and stage-call count, made as stated), and
`106-16-SUMMARY.md` records "owner checkpoint: not triggered" (the one-deadline test's scene failed under the doubled bound
without a change to its title, claim or outcomes). This plan fired none either.

## Edge tally

Eighteen rows, read from the `[edge ...]` lines of plans 106-05, 106-06, 106-08, 106-09 and 106-10 (the first close's thirteen) and
of plans 106-13, 106-15, 106-16 and 106-17 (five more; none in 106-01 to 106-04, 106-07, 106-11, 106-12, 106-14 or 106-18 to
106-21). The Status column is the must-have's own disposition. Titles are the current ones: the gap closure renamed the
staging breaker's tests to the stage breaker's (plan 106-15).

| Requirement and category | Status | Plan and where it is held |
| ------------------------ | ------ | ------------------------- |
| STAGE-03 ordering | covered | 106-05. `AuditWriteOutcome.test.ts`'s rows `Written, stage shed` (`["stage_shed"]`) and `Written, commit shed` (`["staged", "commit_shed"]`), asserted with `deepStrictEqual` against `describeAuditWriteOutcome`; `AuditWriteOutput.test.ts`'s `BY_LEAF` rows. |
| STAGE-03 adjacency | covered | 106-05. Fifteen distinct leaves (`covers exactly fifteen distinct leaves`), `StageShed` and `StageFailed`, `CommitShed` and `CommitFailed` each its own row with its own staging word, and `UnwrittenRow.tst.ts`'s `the lost words are exactly not_wired, failed and shed`. |
| STAGE-02 ordering | covered | 106-06. `CircuitBreakerTable.test.ts`'s `a breaker announces its transitions to the metric it is given, and to no other`: trips a breaker given the stage metric, reads `Open` there and nothing on the trail's or the commit's (plan 106-15 added the commit metric to the same row). |
| STAGE-01 adjacency | covered | 106-08. `AuditDecisionSinkLive.test.ts`'s `the stage breaker opens at failureThreshold stage failures, not one before` and `a record at the stage breaker's reset is its probe; one a millisecond before is shed`. |
| STAGE-01 empty | covered | 106-08. `with no staging port, neither the stage nor the commit breaker exists` (no `…Staged` word, the stage and commit metrics read nothing) and `Agreement.test.ts`'s `a sequence of zero records reports nothing`. |
| STAGE-01 ordering | covered | 106-08. `a record stages, then writes, then commits`, read from one shared call log, with the trail breaker open it stages only. |
| STAGE-01 idempotency | covered | 106-08. `Agreement.test.ts`'s `PROPERTY: a record is never silently dropped`: repeated evaluation ids (0 to 4), one `onOutcome` per record in order with its own entry, with staging shed neither is dropped. |
| STAGE-01 concurrency | covered | 106-08. `interrupting a record while its stage is the stage probe releases the claim, and the next window's record is the probe` and `while one record's stage is the stage probe, a concurrent record's stage is shed`. |
| STAGE-02 adjacency | covered | 106-08, extended by 106-15. `the three breakers move independently, each on its own metric`: stage alone `{0,1,0}`, write alone `{1,0,0}`, stage and write `{1,1,0}` and commit alone `{0,0,1}` (paths `["Written/CommitFailed", "Written/CommitShed"]`), each announcing `Open` once on its own metric and the others reading nothing. |
| STAGE-02 empty | covered | 106-08, renamed by 106-15. The same `with no staging port, neither the stage nor the commit breaker exists` row: an unwired sink builds one breaker and neither the stage nor the commit metric reads an occurrence. |
| STAGE-03 empty | covered | 106-08. `Refused` stays its own row with no staging word (`AuditWriteOutcome.test.ts` row `Refused`, path `Refused`); the matrix's not-wired column carries no staging word; an empty sequence reports nothing. |
| STAGE-01 adjacency | covered | 106-13. At the default threshold of five: `AuditSinkDeadline.test.ts`'s `a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit` (`921f3ed7`; RED `by-assertion 1` on the reviewed source, passing from `668ca1b3`): five hung commits end `Written/CommitFailed`, and the records after the fifth shed their commit with the clock still. |
| STAGE-02 empty | covered | 106-15. With no staging port wired neither the stage breaker nor the commit breaker is built: `with no staging port, neither the stage nor the commit breaker exists` reads both new metrics and finds neither moved, every outcome `…NotWired`, failing writes tripping the trail breaker alone. |
| STAGE-01 adjacency | covered | 106-16. The window is pinned on both sides: `with staging wired, a claimed window is kept for one deadline, the write's` (its scene strengthened with `AuditPortReply.HeldUninterruptibly`, title, claim and outcomes kept) fails under `probeBound = Duration.times(storeCallTimeout, 2)`, and the companion `with staging wired, a claimed window is not aged out before one deadline` fails under `Duration.zero`; both pass as written (`106-RED-EVIDENCE.md` `## Discrimination (one deadline)`). |
| STAGE-02 adjacency | covered | 106-17. `AuditDecisionSinkLive.test.ts`'s `the commit breaker opens at failureThreshold commit failures, a stage success between them resetting nothing` (threshold 2: two records `Written/CommitFailed`, the third `Written/CommitShed`, every stage reaching the store) and `a record at the commit breaker's reset is its probe; one a millisecond before is shed`. |
| STAGE-02 concurrency | covered | 106-17. `interrupting a record while its commit is the commit probe releases the claim, and the next window's record is the probe` and `while one record's commit is the commit probe, a concurrent record's commit is shed` (the shed commit never reaches the store); the nesting row `a record's commit takes its permit after the trail permit is released` pins review finding WR-01. |
| STAGE-04 classification | covered | 106-09. `106-09-SUMMARY.md`'s `## Classification`: every statement about one breaker, the probe bound's two calls, the eleven leaves or the six unwritten leaves, each with its verdict (restated or confirmed), and the three unlisted ones found by the `breaker` grep across `spec/` restated too. |
| STAGE-04 unclassified | flagged, unresolved | 106-10. The coming release's heading is assumed to be `0.13` (`packages/audit/package.json` is `0.12.0`, published; `upgrading.md` already carries the `## 0.13: …` sections); the new section is appended after the last of them (`upgrading.md:1584`). That 0.13 is the heading the next release takes is an assumption, left `unresolved`: a release the owner decides, never made here. |

Tally: **18 rows, 17 covered, 1 flagged and unresolved (STAGE-04 unclassified), 0 residual.** The assumption flagged in scan 5
(the two re-rendered old-text lines) is an AX-08 reading, not an edge.

## Review findings

`106-REVIEW.md` (status `issues_found`: 1 critical, 3 warnings, 4 info) was answered by the gap closure of plans 106-13 to 106-21.
One row per finding; every one is addressed and none is rejected. The evidence is read from the plans' SUMMARYs and the tree, not
assumed.

| Finding | What it found | Disposition | Where it is held |
| ------- | ------------- | ----------- | ---------------- |
| CR-01 | At any `failureThreshold` of 2 or more (the default is 5) a hung `commit` never opened the staging breaker, because each record's successful `stage` reset the shared breaker's failure count before its `commit` failed | addressed (D-19, owner-approved 2026-11-29: a breaker each for `stage` and `commit`) | Plan 106-13: the RED regression `a hung commit at the default failureThreshold: once the commit breaker is open, later records settle without waiting on commit` (`921f3ed7`, `by-assertion 1`). Plan 106-14: the stage and commit breakers (`668ca1b3`, `AuditDecisionSinkLive.ts:207,208`), the regression passing, `106-RED-EVIDENCE.md` `## GREEN (three breakers)`. Plan 106-17: the commit breaker's count, reset, interruption and concurrency rows (`d16f53ac`, `697cd02c`), the first being `the commit breaker opens at failureThreshold commit failures, a stage success between them resetting nothing`. |
| WR-01 | The commit's permit was taken inside the trail permit, though the comment and ADR-QD-219 said it was not | addressed (the commit now runs after the trail permit is released, so the comment and the ADR were right and the code was made to match) | Plan 106-14 (`668ca1b3`): `attemptWrite` answers the rest of the record as an effect and `record` runs it through `Effect.flatten` once `trailBreaker.withPermit` has returned (`AuditDecisionSinkLive.ts:328`). Plan 106-17 (`ae38486b`): `a record's commit takes its permit after the trail permit is released`, the three `qadi.audit.circuitBreaker.withPermit` spans siblings under the record span. Plan 106-18 (`72adf92f`): ADR-QD-219's amendment states the nesting. |
| WR-02 | `with staging wired, a claimed window is kept for one deadline, the write's` could not fail if the probe bound regressed to two deadlines | addressed | Plan 106-16: `AuditPortReply.HeldUninterruptibly` (`877f8729`), the test's scene strengthened with its title, claim and outcomes kept, and the companion `with staging wired, a claimed window is not aged out before one deadline` (`5f19e7eb`); the discrimination runs (as written pass, doubled fails the first, zero fails the companion) are in `106-RED-EVIDENCE.md` `## Discrimination (one deadline)`. The one-deadline test's owner checkpoint did not fire. |
| WR-03 | The commit-leg regression never shed a commit, and its threshold hid CR-01 | addressed | Plan 106-13 added the default-threshold regression above, which sheds a commit after five failed commits; plan 106-14 made the owner-approved move of `a hung commit: once the commit breaker is open, a record settles without waiting on commit` to `["Written/CommitFailed", "Written/CommitShed"]` (`668ca1b3`); plan 106-15 (`d1b0dafe`) made the shared harness open the commit breaker with a failing commit, so `Written.CommitShed` is reached through a real open commit breaker in the exits, the matrix and the output tests. |
| IN-01 | The `failureThreshold` and `qadi_audit_staging_total` docs still described the trail alone | addressed | Plan 106-14 (`668ca1b3`): the option docs name `AuditWriteError` for the trail breaker and `AuditStagingError` for the stage and commit breakers (`AuditDecisionSinkLive.ts:53`), and `stagingTotal` has a doc comment saying it counts stage and commit outcomes, shed ones included; its description string is unchanged (it is part of the registry key, ADR-QD-123). |
| IN-02 | The `probeBound` doc still described a multiplied bound | addressed | Plan 106-14 (`668ca1b3`): `CircuitBreaker.ts`'s doc reads "The sink passes its checked `storeCallTimeout`, because each permit covers one store call (ADR-QD-219); a breaker built directly in a test passes `Duration.zero`." |
| IN-03 | The harness silently ignored some spec fields and could block on a mis-specified spec | addressed | Plan 106-15 (`d1b0dafe`): `driveExit.ts` no longer has `HeldLatches` or the held-write branch, `trailReplyFor` no longer overrides the target's write, `commitReplyFor` is new, `sendTarget` loses its `held` parameter and `observeLeaf.ts` loses the latches; there is no unbounded wait left to block on, and no spec field is overridden. |
| IN-04 | Six matrix rows re-ran the committed scene, and `as const` appeared in a test | addressed | Plan 106-15 (`d1b0dafe`): `specOf`'s arms are typed `(): ExitSpec => …` with no `as const` (0 hits in `AuditLostAgreement.test.ts`, `driveExit.ts`, `observeLeaf.ts`), and the commit-shed column is `shed: "commit"` under every trail outcome, so the column reaches its leaf through a real open commit breaker; the eighteen expected rows are unchanged and pass. |

Eight findings, eight rows, eight addressed, none rejected.

## Gate

Precondition: `git status --porcelain` showed only ` M .planning/config.json`, `?? .planning/state.json` and this plan's uncommitted `106-CLOSE.md`, and `ps -axo pid,command | grep -iE 'vitest|stryker'` printed nothing. The tree was at `7aa0608e` (`docs(106-21): record the plan that re-takes the mutation close`), after the last commit of the phase's code, specification, documentation and records, so the gate ran on the committed phase with the two untracked-state files and this record outside it; the gate changed no tracked file (`git status --porcelain` after it was the same three lines).

```
$ pnpm check:pr < /dev/null > check-pr-106-22.log 2>&1; echo "GATE_EXIT=$?"
GATE_EXIT=0
```

**Exit status 0** (AX-01) at head `7aa0608e`. The full output is in the session scratchpad (`check-pr-106-22.log`, 620 lines, not in the repo). `pnpm check` has 19 steps and `check:pr` ran 18, so the count equals `check`'s steps minus one, and the one skipped is `pnpm mutation`, as `scripts/run-check.mjs` requires (the phase's own Stryker records, re-taken in plan 106-21, cover it, AX-05). Steps, in order: `pnpm typecheck`, `lint`, `circular`, `test:tstyche`, `coverage`, `test:bdd`, `spec:examples`, `spec:verify:strict`, `spec:gates`, `spec:claims`, `spec:api`, `spec:package`, `example`, `spec:website-examples`, `website`, `spec:publish`, `bench:self-test`, `surface:self-test`. No step reported a failure.

The last 30 lines of its output:

```
11:31:02 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
11:31:02 [starlight:pagefind] Building search index with Pagefind...
11:31:02 [starlight:pagefind] Found 45 HTML files.
11:31:02 [starlight:pagefind] Finished building search index in 133ms.
11:31:02 [build] 45 page(s) built in 1.02s
11:31:02 [build] Complete!

[run-check 16/18] pnpm spec:publish

> qadi-monorepo@0.4.0 spec:publish /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes
> node scripts/check-publish-status.mjs

publish-status: 9 package(s) and 6 document(s) agree on version (0.12.0)

[run-check 17/18] pnpm bench:self-test

> qadi-monorepo@0.4.0 bench:self-test /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes
> node scripts/bench/analyze.mjs --self-test

self-test: 25 passed

[run-check 18/18] pnpm surface:self-test

> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
GATE_EXIT=0
```

Test and coverage lines:

```
 Test Files  313 passed (313)
      Tests  7881 passed (7881)
All files          |    99.7 |    98.84 |   99.65 |   99.86
 core/src          |   99.66 |    98.63 |   99.78 |    99.9
 react/src         |   99.73 |     98.8 |   99.24 |    99.7
 predicate-sql/src |    98.3 |      100 |   97.14 |   98.24
 ...ate-prisma/src |    98.3 |    96.55 |     100 |     100
 ...ools/src/model |   99.85 |    99.47 |   99.87 |   99.94
 ...ools/src/react |   99.25 |    96.81 |   98.44 |   99.51
```

`@qadi/core` is at 99.66 / 98.63 / 99.78 / 99.9, above its 95% threshold, and every other package is above 90% (the thresholds are enforced in config, so a shortfall fails step 5). The text report prints only files under 100%, and it prints no row for `@qadi/audit`: every `packages/audit/src` file is at 100% on all four measures, including `CircuitBreaker.ts` and `AuditDecisionSinkLive.ts` (AX-05). Other steps: `pnpm test:tstyche` run twice (rule off, rule on), 83 files each (455 passed and 1 skipped with the rule off, 454 passed and 2 skipped with it on, the skips by design); `pnpm test:bdd` 34 files, 570 tests passed; `pnpm spec:verify:strict` PASS 21, FAIL 0, SKIP 0; `pnpm example` 43 unit tests passed and the newsroom e2e 30 passed; `bench:self-test` 25 passed; `surface:self-test` 25 passed. The suite grew from 7872 tests (the first close) to 7881, and from 7808 (phase 105's close).

## Verdict

The phase closes again after the review's gap closure, with clean scans and a green merge gate, on the three-breaker code (trail, stage and commit). Findings: none that needs a fix. Every review finding is addressed (CR-01, WR-01, WR-02, WR-03, IN-01, IN-02, IN-03, IN-04: eight rows, eight addressed, none rejected). The forbidden-construct scan has two hits that are `Latch.await` property reads, not the keyword; exactly the two designed budget entries moved (the pin budget with its `AGENTS.md` row in one commit, the metric-id budget to 6 with its pins in one commit); `CircuitBreaker.ts` gained only the option, the parameter and the three declarations; the lockfile, barrel, options validation and Stryker configuration are unchanged; the gap closure added no id of the phase's own to any shipped line (35 files, exit 0), and the one flagged reading is scan 5's whole-phase one (two re-rendered lines of old text carry old ids, proven by token multisets). The owner-approved moves are the ones recorded: on 2026-11-28 the live-probe regression re-scripted through `Held`, the two-deadline test made a one-deadline test and the `probeBoundOf` row deleted, and on 2026-11-29 (D-19) the commit-leg regression's title, outcomes and stage-call count; no owner checkpoint fired beyond them, and the eleven moved assertions of the three-breaker change were all design-forced. The edge tally has 18 rows: 17 covered, 1 flagged and unresolved (STAGE-04 unclassified, the `0.13` heading, a release the owner decides), 0 residual. No settings or milestone file is in any commit, the trailer is once on every commit, and nothing was pushed, released, published or merged.
