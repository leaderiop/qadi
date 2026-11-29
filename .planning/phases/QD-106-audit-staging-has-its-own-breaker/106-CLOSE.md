# Phase 106 close record

phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363 (read from `106-mutation-base.json`, non-empty)
head at scan: 8b4aa2ff (`docs(106-11): complete the mutation close plan`); 39 commits in `"$PHASE_BASE"..HEAD`, every one with a
`(106-NN)` scope

Scratch files (the diffs and their added lines) live in the session scratchpad, not in the repo. Every scan below ran under
`LC_ALL=C`, with `grep -E` on literal ASCII tokens, in a shell that first read `PHASE_BASE` from the record and refused an empty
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
76da7d23 fix(106-07): staging runs under its own breaker, outside the trail permit
57764ea6 feat(106-06): the staging breaker's transitions metric, declared once and listed
5e784c05 refactor(106-06): a breaker is told its transitions metric
07698c79 feat(106-05): the staging unions gain their shed variants and words
b5cd1005 test(106-04): a held store call, and the live probe is the held trail write
```

Seven modified paths, all in `@qadi/audit`, none added or removed, in exactly the five commits above (the seven files the
mutation records cover). `git diff -U0` over the `/*` pathspec (the bare `'packages/*/src'` selects nothing) gives **191 added
lines**, the same 191 the mutation record `106-mutation-fresh.json` found; with comment lines (`^\+\s*(//|\*|/\*)`) removed (83
comment lines), **108 added code lines**. Both counts are non-empty, so the scan cannot pass vacuously. One `grep -nE` per
construct over the 108 code lines, every hit read:

| Construct | Pattern | Hits |
| --------- | ------- | ---- |
| `switch (` | `switch \(` | 0 |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | 0 |
| an `as` cast (or `as const`) | `\bas [A-Za-z{(]` | 0 |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` and `\]!` | 0 |
| an angle-bracket cast | `<[A-Z][A-Za-z]*>\(` | 0 |
| `any` | `\bany\b` | 0 |
| `async` / `await` | `\basync\b\|\bawait\b` | 1, not the keyword: `Held: (reply) => answer((ok) => Effect.andThen(reply.started.open, Effect.andThen(reply.release.await, ok)))` in `AuditPortReplyInterpreter.ts`, where `await` is the property `Latch.await`, an `Effect`, the one the plan names |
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

The one hit is a `Latch` property read and is recorded as such. No finding.

### 2. Budgets move only with their table

```
$ d=$(git diff -U0 "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs); echo "$d"
@@ -778 +778 @@ const NOT_CALLABLE_PIN_BUDGET = {
-  "packages/audit/test/AuditPortReply.tst.ts": { callable: 2, constructable: 0 },
+  "packages/audit/test/AuditPortReply.tst.ts": { callable: 3, constructable: 0 },
@@ -2446,2 +2446,2 @@ const METRIC_ID_LITERAL_BUDGET = {
-  // The four audit pins: writes, circuit-breaker transitions, staging, entries lost.
-  "packages/audit/test/Metrics.test.ts": 4,
+  // The five audit pins: writes, the trail and the staging circuit-breaker transitions, staging, entries lost.
+  "packages/audit/test/Metrics.test.ts": 5,
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs
57764ea6 feat(106-06): the staging breaker's transitions metric, declared once and listed
1246524b feat(106-04): pin Held, the negative-pin budget and the overview row
$ git diff -U0 "$PHASE_BASE"..HEAD -- AGENTS.md
-| `packages/audit/test/AuditPortReply.tst.ts` | 2 | 0 | `AuditPortReply.Fail`, `AuditPortReply.Latch`: plain return |
+| `packages/audit/test/AuditPortReply.tst.ts` | 3 | 0 | `AuditPortReply.Fail`, `AuditPortReply.Latch`, `AuditPortReply.Held`: plain return |
$ git show --stat --format='%h %s' 1246524b
1246524b feat(106-04): pin Held, the negative-pin budget and the overview row
 AGENTS.md                                 |  2 +-
 packages/audit/test/AuditPortReply.tst.ts |  11 ++++++++---
 scripts/check-house-style.mjs             |  2 +-
 spec/overview.md                          |  6 +++---
$ printf '%s\n' "$d" | grep -E '^[+-][^+-]' | grep -cE 'PORT_DOUBLE_BUDGET|AUDIT_HAND_LAYER_BUDGET'
0
$ git diff --stat "$PHASE_BASE"..HEAD -- scripts
 scripts/check-house-style.mjs | 3 insertions(+), 3 deletions(-)
```

Exactly two budget entries changed, both the ones the design moves. `NOT_CALLABLE_PIN_BUDGET`'s `AuditPortReply.tst.ts` entry
(`callable: 2` to `3`, the new `Held` pin) moved in `1246524b`, the same commit that changed its `AGENTS.md` row (`2` to `3`,
naming `AuditPortReply.Held`), and `[not-callable-pin-table]` checks the two together. `METRIC_ID_LITERAL_BUDGET`'s
`Metrics.test.ts` entry (4 to 5, the staging breaker's id pin) moved in `57764ea6`; that budget has no `AGENTS.md` table. No line
naming `PORT_DOUBLE_BUDGET` or `AUDIT_HAND_LAYER_BUDGET` changed (the count above is 0), and no other script is in the diff
(`SWITCH_BUDGET`, `UNTRACED_BUDGET`, `MODULE_STATE_BUDGET`, `ANY_BUDGET`, `HAS_CUSTOM_BUDGET`, `UNTRUSTED_DECODE_BUDGET` untouched).

### 3. No new breaker code: `CircuitBreaker.ts`'s added code lines

```
$ cb=$(git diff -U0 "$PHASE_BASE"..HEAD -- packages/audit/src/CircuitBreaker.ts)
$ printf '%s\n' "$cb" | grep -E '^\+' | grep -vE '^\+\+\+' | grep -vE '^\+\s*(//|\*|/\*)'
+  readonly transitions: Metric.Frequency;
+export const trailBreakerTransitionsTotal = Metric.frequency("qadi_audit_circuit_breaker_transitions_total", {
+export const stagingBreakerTransitionsTotal = Metric.frequency("qadi_audit_staging_circuit_breaker_transitions_total", {
+  description: "Staging circuit breaker state transitions, by the state transitioned to.",
+  preregisteredWords: CIRCUIT_BREAKER_STATUSES,
+});
+
+const announceTransition = (
+  transitions: Metric.Frequency,
+  to: CircuitBreakerStatus,
+): Effect.Effect<void> => Metric.update(transitions, to);
+      if (announced !== undefined) yield* announceTransition(options.transitions, announced);
```

Twelve added code lines (the blank line and the `});` closing `stagingBreakerTransitionsTotal` among them): the `transitions` option, the two metric declarations (the trail's is the old `transitionsTotal` renamed, its id and
description kept), `announceTransition`'s parameter and the one call that passes it. The removed lines are the old name's doc
sentence, `transitionsTotal`'s declaration line, the one-parameter `announceTransition` and its call. No transition function, no
`withPermit` line, no staging branch: `CircuitBreaker.ts` is the same breaker told which metric to announce to.

### 4. Unchanged files

```
$ s=$(git diff --stat "$PHASE_BASE"..HEAD -- pnpm-lock.yaml packages/audit/src/index.ts packages/audit/src/SinkOptionChecks.ts stryker.audit.mjs); echo "[$s]"; test -z "$s"; echo $?
[]
0
```

Empty. No package was installed or upgraded (`pnpm-lock.yaml`), no export was added or removed (`packages/audit/src/index.ts`),
no option was added (`SinkOptionChecks.ts`), and the mutation configuration (`stryker.audit.mjs`) is untouched.

### 5. AX-08: no decision, requirement, plan or phase id in an added line

`git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec`, added lines (`^\+[^+]`): **1547**
(non-empty), in 43 files: the three `.changeset` files, the two website pages, `packages/audit/README.md`, the seven
`packages/audit/src` files, seventeen `packages/audit/test` files, and thirteen `spec` files (`spec/README.md`, `25-inspection.md`,
`33-audit-pipeline.md`, ADR 056, 126, 158, 159, 161, 219, `decisions/index.yaml`, `invariants.md`, `overview.md`,
`traceability.md`).

```
$ printf '%s\n' "$d" | grep -E '^\+[^+]' | grep -nE '(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|STAGE-0|AX-0|106-0|Phase 106'
1171:+> | Change History | 1.449 (2026-11-29): CCR-QD-499 completed: ... (one line)
1527:+| `AuditPortReply` | type + constructors | `AuditPortReply.ts` — a per-call answer for the shipped doubles: Ok, ... Held (...)  ...
```

The scan as the plan states it finds **two lines, and neither is a finding.** Both are lines a revision rewrites whole, so
their old text shows as added. Line 1171 is the `Change History` cell of `spec/README.md`; its matches are `ARCH-20 D-20-b` and
`D-01 approved`, text of earlier revisions (the same cell matched in phases 103 to 105). Line 1527 is the `AuditPortReply` row of
`spec/overview.md`, which gained the `Held` mention; its one match is the `D-05)` the row already carried at the base. To prove it
and not read it, the matched tokens of each file in the diff were compared between the base and the head:

```
$ while read f; do a=$(git show "${PHASE_BASE}:${f}" | grep -oE "$P" | sort | md5); b=$(grep -oE "$P" "$f" | sort | md5); ...; done
same match multiset at base and head: 42 of the 43 files (spec/README.md 42 lines, spec/decisions/161 13, 159 9, 056 7, 126 6,
  spec/overview.md 4, spec/invariants.md 4, spec/traceability.md 4, spec/decisions/index.yaml 3, UnwrittenRow.test.ts 3,
  CircuitBreaker.ts 2, and one line each in AuditPortReply.ts, AuditPortReply.tst.ts, AuditWriteOutput.test.ts,
  CircuitBreaker.test.ts; the other twenty-seven carry 0)
different: packages/audit/test/AuditLostAgreement.test.ts: base 3 matches (the two describe titles `(D-06a)` and `(D-06)`), head 1
$ git diff -U0 "$PHASE_BASE"..HEAD -- packages/audit/test/AuditLostAgreement.test.ts | grep -E '^\+[^+]' | grep -cE "$P"
0
$ git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec ':!spec/README.md' | grep -E '^\+[^+]' | grep -cE "$P"
1   (the overview row's `D-05)`, in the multiset-equal file spec/overview.md)
```

In 42 files the multiset of matched tokens is identical at base and head, so the phase added none. In the forty-third,
`AuditLostAgreement.test.ts`, the head holds fewer than the base (plan 106-08 dropped the two legacy `(D-06a)` title tags while
retitling those describes, recorded in `106-08-SUMMARY.md`), and none of its added lines matches. So the phase added no id of its
own to any shipped line; the two lines the literal command counts are old text re-rendered whole. That reading is the one flagged
assumption for AX-08. The one new file, `spec/decisions/219-…md`, and the new changeset carry 0. The plan's literal command (the
verify block's third) therefore prints a count of 2, not 0; the proof above is why that count is not a finding, and rewriting the
old history text to make it 0 would corrupt the record `AGENTS.md` section 15 exempts.

### 6. Hygiene

```
$ n=$(git log --name-only --format= "$PHASE_BASE"..HEAD); printf '%s\n' "$n" | sort -u | grep -E '^\.planning/(milestones/|config\.json$|state\.json$)'
$ echo $?
1
$ git rev-list --count "$PHASE_BASE"..HEAD
39
$ node -e '<the verify block fourth-command script>'
commits 39 bad 0
$ for h in $(git rev-list "$PHASE_BASE"..HEAD); do c=$(git log -1 --format=%B $h | grep -cxF 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'); [ "$c" = 1 ] || echo BAD; done
(no output; 0 commits with the trailer other than once)
$ git branch -a --contains HEAD
* audit-fixes
```

No commit in the range touches `.planning/milestones`, `.planning/config.json` or `.planning/state.json`; all 39 commits name a
plan of this phase in their subject, and each carries the trailer exactly once. `git branch -a --contains HEAD` lists only the
local `audit-fixes`: this phase ran no `git push`, release, publish or merge, and no `changeset version`.

## Requirements

| Requirement | Evidence |
| ----------- | -------- |
| STAGE-01 | `106-RED-EVIDENCE.md`: `## Base suites` (37 files, 760 tests), `## RED` (`9685e3ec`, `red 2 by-assertion 2 outside 0 unloaded 0 passed 760`: stage leg and commit leg both fail by `the record waited on the staging store: expected false to be true`, on the unchanged source), `## Moved assertions`, `## GREEN` (`76da7d23`, `regressions 2 passed 2`; the suite 781 passed). Both RED tests precede the phase's first `packages/*/src` commit `b5cd1005`, itself only the `Held` double. D-12: the two owner-approved sink-test changes (2026-11-28, `AuditSinkDeadline.test.ts`: the live-probe regression re-scripted through the held trail write, `b5cd1005`; the two-deadline test made a one-deadline test, `be32e22a`) and the deleted `probeBoundOf` row (`76da7d23`), all recorded in `106-04-SUMMARY.md`, `106-07-SUMMARY.md` and ADR-QD-219 item 13; D-13 (the regression, both legs, after the fix a record settles with the clock still); D-03 (stage, write, commit in that order; `a record stages, then writes, then commits`). |
| STAGE-02 | The sink's two `makeCircuitBreaker` calls (`AuditDecisionSinkLive.ts:186` `transitions: trailBreakerTransitionsTotal`, `:191` `transitions: stagingBreakerTransitionsTotal`, the second inside `Effect.transposeOption`, so built only when `AuditStagingPort` is wired, D-01); one permit per store call (`stageEntry` `:231`, `commitEntry` `:256`, each `guarded.breaker.withPermit`, the trail's `:311` for the write alone, so the stage permit settles before and outside the trail permit, D-02); one `probeBound = storeCallTimeout` binding read by both (`:180`, D-05; `probeBoundOf` has 0 hits in `packages`); `CircuitBreakerOptions.transitions` required, `trailBreakerTransitionsTotal` and `stagingBreakerTransitionsTotal` declared once in `CircuitBreaker.ts` with their own ids (D-08, scan 3), listed in `spec/behaviors/25-inspection.md`'s metric table (Rev 1.43, `[metric-table]`) and pinned in `Metrics.test.ts` (`57764ea6`); the independence rows (`the two breakers move independently, each on its own metric`, `CircuitBreakerTable.test.ts`'s `a breaker announces its transitions to the metric it is given, and to no other`, D-04); no bulkhead (scan 1: 0 hits for `withPermitsIfAvailable` or `Semaphore`, D-07). |
| STAGE-03 | The full unions in `AuditWriteOutcome.ts` (`WrittenStaging` six arms, `UnwrittenStaging` four, never `old \| "New"`, D-09), `UnwrittenRow.ts` (`LostWord` `not_wired \| failed \| shed`, `StageShed` is `Lost` with `shed`, D-10), `AuditWriteReport.ts` (`stage_shed`, `commit_shed`, `LOST_CLAUSE.shed`, `COMMIT_SHED`, the two counters and the `shed` rows under `write_failed` and `skipped_open`, D-11), the fifteen leaves in both harnesses and `AuditWriteExits.test.ts` / `AuditWriteOutput.test.ts` (`106-05-SUMMARY.md`, `106-08-SUMMARY.md`), the eighteen-row breaker-state matrix in `AuditLostAgreement.test.ts` (trail by staging, each row asserting path, durability, labels, log level and the `onOutcome` entry, D-14), the never-silent property in `Agreement.test.ts` (`PROPERTY: a record is never silently dropped`, seed 2026, 40 runs) and the seven staging-breaker rows in `AuditDecisionSinkLive.test.ts`. |
| STAGE-04 | `.changeset/audit-staging-has-its-own-breaker.md` (`"@qadi/audit": minor`: the new arms, the new words, the new metric, `Held`, D-17), the upgrade-guide section `## 0.13: audit staging has its own circuit breaker` (a before fence and a compiled after fence, `83ea4099`), ADR-QD-219 (Rev 1.1, thirteen numbered decisions, `## Effect modules checked`, `a0f11ae6`) and the amended ADR-QD-158, 056, 126, 161 (`ff125d4d`) and 159 (`1a12ddc4`), BEH-QD-251, 252, 379, 380 and 578 to 580 and INV-QD-051, 052, 106, 335 and 341 restated each under its own dated amendment note (`ddde222b`, `039a6e45`, with `106-09-SUMMARY.md`'s classification of every statement), `spec/traceability.md` Rev 1.360, `spec/overview.md` Rev 1.154, `spec/README.md` Rev 1.449 (D-16, D-17, D-18: both unions written in full, so a later fold of `unwrittenRow` into `AuditWriteOutcome.ts` rebases mechanically). |
| AX-01 | `pnpm check:pr < /dev/null`, exit 0, in `## Gate` below. |
| AX-02 | CCR-QD-499 reserved by `node scripts/next-id.mjs` in `106-01` (`106-01-SUMMARY.md`, with ADR-QD-219; no BEH or INV id was born: the existing ones are restated), opened in `a0f11ae6` (`spec/README.md` Rev 1.446), its document list extended in `1a12ddc4` and `5114fed0` (Rev 1.447, 1.448) and completed with the close in `abd1df13` (Rev 1.449); `pnpm spec:verify:strict` PASS 21, FAIL 0 (`106-09-SUMMARY.md`, `106-11-SUMMARY.md`). |
| AX-03 | ADR-QD-219's `## Effect modules checked` section (`a0f11ae6`): `Effect.transposeOption` `Effect.ts:2789`, `Effect.serviceOption` `:12714`, `Effect.timeoutOrElse` `:9148`, `Effect.acquireUseRelease` `:13740`, `Effect.exit` `:3916`, `Option.match` `Option.ts:418`, `Exit.isFailure` `Exit.ts:435`, `Metric.frequency` `Metric.ts:2592`, `Metric.Frequency` `:328`, `Metric.update` `:3117`, `Latch.make` `Latch.ts:200` and the `Latch` interface `:54`, and the one module not used, `Semaphore.withPermitsIfAvailable` `Semaphore.ts:120`, with the reason. |
| AX-04 | Scans 1 to 3: 0 forbidden constructs in 108 added code lines of `packages/audit/src` (the one `await` hit is the `Latch.await` property); exactly two budget entries moved (`Metrics.test.ts` 4 to 5, `AuditPortReply.tst.ts` `callable: 2` to `3` with its `AGENTS.md` row in the same commit `1246524b`), `PORT_DOUBLE_BUDGET` and `AUDIT_HAND_LAYER_BUDGET` unchanged; `CircuitBreaker.ts`'s 12 added code lines are the option, `announceTransition`'s parameter and its call, and the two declarations. |
| AX-05 | `106-mutation-base.json` and `106-mutation-close.json` from one invocation each (`pnpm exec stryker run stryker.audit.mjs --ignorePatterns .claude`, alone, stdin closed), and `106-mutation-fresh.json`: no file below its base (`CircuitBreaker.ts` 91.56 to 91.56 with the same 13 open survivors, `AuditDecisionSinkLive.ts` 100 to 100, `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts`, `AuditPortReplyInterpreter.ts` 100 to 100, `AuditPortReply.ts` 100 over no mutant), `compare` and `fresh` both exit 0, 191 added lines, 71 mutants on them, 44 killed, 27 ignored as static, 0 Survived, 0 NoCoverage (`106-11-SUMMARY.md`, `ed29e857`); `stryker.audit.mjs` unchanged (scan 4). Coverage figures in `## Gate`. |
| AX-06 | `106-RED-EVIDENCE.md`: `## Base suites`, `## RED` with the failing text of both legs, `## Moved assertions` and `## GREEN`; the `test(106-02)` commit `9685e3ec` precedes the phase's first `packages/*/src` change `b5cd1005` and the fix `76da7d23`. |
| AX-07 | One new minor changeset, `.changeset/audit-staging-has-its-own-breaker.md`, front matter `"@qadi/audit": minor`, naming the public unions it breaks, the labels, the metric and `Held`; the unreleased probe changeset's one parenthesis made true again (`83ea4099`); scan 4: `packages/audit/src/index.ts`, `SinkOptionChecks.ts` and `pnpm-lock.yaml` unchanged, so no export was added or removed (D-06: no option, no `SinkOptionChecks.ts` line) and gates 13 and 14 have nothing new to name or probe; `spec/overview.md`'s `AuditPortReply` row lists `Held` and its two breakers sentence (Rev 1.154). |
| AX-08 | Scans 5 and 6: no id of the phase's own in an added line outside two lines that re-render old text (token multisets equal at base and head in 42 of 43 files, fewer at head in the other), no commit touching `.planning/milestones`, `config.json` or `state.json`, the trailer once per commit, and nothing pushed, released, published or merged; no plan, decision or requirement id in shipped source, test titles, BDD, changesets or website text. |

Decisions D-01 to D-18 and where each is held: D-01 STAGE-02 (the second `makeCircuitBreaker`, built only when staging is wired,
`AuditDecisionSinkLive.ts:186,191`); D-02 STAGE-02 (a permit per call, `:231`, `:256`, `CommitShed`); D-03 STAGE-01 and STAGE-04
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
four things); D-18 STAGE-04 (both unions written in full).

The owner question's answer: no owner checkpoint fired in this phase beyond the one the owner had already answered in advance
(D-12, 2026-11-28, `106-DISCUSSION-LOG.md`): `106-07-SUMMARY.md` records "owner checkpoint: not triggered (no row of class
(c))", and `106-08-SUMMARY.md` and `106-11-SUMMARY.md` record no moved assertion beyond the design-forced rows. This plan fired
none either.

## Edge tally

Thirteen rows, read from the `[edge ...]` lines of plans 106-05, 106-06, 106-08, 106-09 and 106-10 (none in 106-01 to 106-04,
106-07, 106-11 or 106-12). The Status column is the must-have's own disposition.

| Requirement and category | Status | Plan and where it is held |
| ------------------------ | ------ | ------------------------- |
| STAGE-03 ordering | covered | 106-05. `AuditWriteOutcome.test.ts`'s rows `Written, stage shed` (`["stage_shed"]`) and `Written, commit shed` (`["staged", "commit_shed"]`), asserted with `deepStrictEqual` against `describeAuditWriteOutcome`; `AuditWriteOutput.test.ts`'s `BY_LEAF` rows. |
| STAGE-03 adjacency | covered | 106-05. Fifteen distinct leaves (`covers exactly fifteen distinct leaves`), `StageShed` and `StageFailed`, `CommitShed` and `CommitFailed` each its own row with its own staging word, and `UnwrittenRow.tst.ts`'s `the lost words are exactly not_wired, failed and shed`. |
| STAGE-02 ordering | covered | 106-06. `CircuitBreakerTable.test.ts`'s `a breaker announces its transitions to the metric it is given, and to no other`: trips a breaker given the staging metric, reads `Open` there and nothing on the trail's. |
| STAGE-01 adjacency | covered | 106-08. `AuditDecisionSinkLive.test.ts`'s `the staging breaker opens at failureThreshold staging failures, not one before` and `a record at the staging reset is its probe; one a millisecond before is shed`. |
| STAGE-01 empty | covered | 106-08. `with no staging port, no staging breaker exists` (no `…Staged` word, the staging metric reads nothing) and `Agreement.test.ts`'s `a sequence of zero records reports nothing`. |
| STAGE-01 ordering | covered | 106-08. `a record stages, then writes, then commits`, read from one shared call log, with the trail breaker open it stages only. |
| STAGE-01 idempotency | covered | 106-08. `Agreement.test.ts`'s `PROPERTY: a record is never silently dropped`: repeated evaluation ids (0 to 4), one `onOutcome` per record in order with its own entry, with staging shed neither is dropped. |
| STAGE-01 concurrency | covered | 106-08. `interrupting a record while its stage is the staging probe releases the claim, and the next window's record is the probe` and `while one record's stage is the staging probe, a concurrent record's stage is shed`. |
| STAGE-02 adjacency | covered | 106-08. `the two breakers move independently, each on its own metric`: both open on one record, each announcing `Open` once on its own metric; one failing alone leaves the other closed. |
| STAGE-02 empty | covered | 106-08. The same `with no staging port, no staging breaker exists` row: an unwired sink builds one breaker and the staging metric reads zero. |
| STAGE-03 empty | covered | 106-08. `Refused` stays its own row with no staging word (`AuditWriteOutcome.test.ts` row `Refused`, path `Refused`); the matrix's not-wired column carries no staging word; an empty sequence reports nothing. |
| STAGE-04 classification | covered | 106-09. `106-09-SUMMARY.md`'s `## Classification`: every statement about one breaker, the probe bound's two calls, the eleven leaves or the six unwritten leaves, each with its verdict (restated or confirmed), and the three unlisted ones found by the `breaker` grep across `spec/` restated too. |
| STAGE-04 unclassified | flagged, unresolved | 106-10. The coming release's heading is assumed to be `0.13` (`packages/audit/package.json` is `0.12.0`, published; `upgrading.md` already carries the `## 0.13: …` sections); the new section is appended after the last of them (`upgrading.md:1584`). That 0.13 is the heading the next release takes is an assumption, left `unresolved`: a release the owner decides, never made here. |

Tally: **13 rows, 12 covered, 1 flagged and unresolved (STAGE-04 unclassified), 0 residual.** The assumption flagged in scan 5
(the two re-rendered old-text lines) is an AX-08 reading, not an edge.

## Gate

Precondition: `git status --porcelain` showed only ` M .planning/config.json` and `?? .planning/state.json`, and `pgrep -f "vitest|stryker"` printed nothing. The tree was at `ed70dae7` (`docs(106-12): scan the phase's whole diff and tally its requirements`), after the last commit of the phase's code, spec, documentation and records; the gate changed no tracked file (`git status --porcelain` after it was the same two lines).

```
$ pnpm check:pr < /dev/null > check-pr-106-12.log 2>&1; echo "GATE_EXIT=$?"
GATE_EXIT=0
```

**Exit status 0** (AX-01). The full output is in the session scratchpad (`check-pr-106-12.log`, 620 lines, not in the repo). `pnpm check` has 19 steps and `check:pr` ran 18, so the count equals `check`'s steps minus one, and the one skipped is `pnpm mutation`, as `scripts/run-check.mjs` requires (the phase's own Stryker records cover it, AX-05). Steps, in order: `pnpm typecheck`, `lint`, `circular`, `test:tstyche`, `coverage`, `test:bdd`, `spec:examples`, `spec:verify:strict`, `spec:gates`, `spec:claims`, `spec:api`, `spec:package`, `example`, `spec:website-examples`, `website`, `spec:publish`, `bench:self-test`, `surface:self-test`. No step reported a failure.

The last 30 lines of its output:

```
09:53:12 [@astrojs/sitemap] `sitemap-index.xml` created at `dist`
09:53:12 [starlight:pagefind] Building search index with Pagefind...
09:53:12 [starlight:pagefind] Found 45 HTML files.
09:53:12 [starlight:pagefind] Finished building search index in 150ms.
09:53:12 [build] 45 page(s) built in 1.11s
09:53:12 [build] Complete!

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
      Tests  7872 passed (7872)
All files          |    99.7 |    98.84 |   99.65 |   99.86
 core/src          |   99.66 |    98.63 |   99.78 |    99.9
 react/src         |   99.73 |     98.8 |   99.24 |    99.7
 predicate-sql/src |    98.3 |      100 |   97.14 |   98.24
 ...ate-prisma/src |    98.3 |    96.55 |     100 |     100
 ...ools/src/model |   99.85 |    99.47 |   99.87 |   99.94
 ...ools/src/react |   99.25 |    96.81 |   98.44 |   99.51
```

`@qadi/core` is at 99.66 / 98.63 / 99.78 / 99.9, above its 95% threshold, and every other package is above 90% (the thresholds are enforced in config, so a shortfall fails step 5). The text report prints only files under 100%, and it prints no row for `@qadi/audit`: every `packages/audit/src` file is at 100% on all four measures, including `CircuitBreaker.ts` and `AuditDecisionSinkLive.ts` (AX-05). Other steps: `pnpm test:tstyche` run twice (rule off, rule on), 83 files each; `pnpm test:bdd` 34 files, 570 tests passed; `pnpm spec:verify:strict` PASS 21, FAIL 0, SKIP 0; `pnpm example` 43 unit tests passed and the newsroom e2e 30 passed; `bench:self-test` 25 passed; `surface:self-test` 25 passed. The suite grew from 7808 tests (phase 105's close) to 7872.

## Verdict

The phase closes with clean scans and a green merge gate. Findings: none that needs a fix. The forbidden-construct scan has one hit that is a `Latch.await` property, not the keyword; exactly the two designed budget entries moved, the pin budget with its `AGENTS.md` row in one commit; `CircuitBreaker.ts` gained only the option, the parameter and the two declarations; the lockfile, barrel, options validation and Stryker configuration are unchanged; the one flagged reading is scan 5's (two re-rendered lines of old text carry old ids, proven by token multisets), and the one flagged edge is STAGE-04's `0.13` heading. No settings or milestone file is in any commit, the trailer is once on every commit, and nothing was pushed, released, published or merged.
