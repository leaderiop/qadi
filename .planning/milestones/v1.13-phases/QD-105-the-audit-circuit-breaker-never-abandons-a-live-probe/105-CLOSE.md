# Phase 105 close record

phase_base: 0cda2bd87fc55e4d95af4c13586f77f6644fce14 (read from `105-mutation-base.json`, non-empty)
head at scan: caffce52 (`docs(105-07): complete the mutation close plan`); 26 commits in `"$PHASE_BASE"..HEAD`

Scratch files (the diffs and their added lines) live in the session scratchpad, not in the repo. Every scan below ran under
`LC_ALL=C`, with `grep -E` on literal ASCII tokens, in a shell that first read `PHASE_BASE` from the record and refused an empty
value. Each git command's output was captured into a variable or a file before it was piped, so a failed `git diff` cannot read as
a clean scan.

## Scans

### 1. AX-04 constructs in added code lines under `packages/*/src` (every package)

```
$ git diff --name-status "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
M	packages/audit/src/AuditDecisionSinkLive.ts
M	packages/audit/src/CircuitBreaker.ts
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
7bab3c1a fix(105-04): a claim at the unclaimed limit reopens the window and is lost
4820219f fix(105-04): a claimed half-open window lasts as long as its probe can
```

Two modified paths, both in `@qadi/audit`, none added or removed, in exactly the two `fix(105-04)` commits. `git diff -U0` over the
`/*` pathspec (the bare `'packages/*/src'` selects nothing) gives **100 added lines**; with comment lines (`^\+\s*(//|\*|/\*)`)
removed, **35 added code lines**. Both counts are non-empty, so the scan cannot pass vacuously. One `grep -nE` per construct over
the 35 code lines, every hit read:

| Construct | Pattern | Hits |
| --------- | ------- | ---- |
| `switch (` | `switch \(` | 0 |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | 0 |
| an `as` cast | `\bas [A-Za-z{(]` | 1, not a cast: `import * as Duration from "effect/Duration";` (the submodule namespace import AGENTS.md section 1 requires) |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` | 0 |
| `any` | `\bany\b` | 0 |
| `async` / `await` | `\basync\b\|\bawait\b` | 0 |
| `console.` | `console[.]` | 0 |
| the process environment object | `process[.]env` | 0 |
| ambient time | `Date[.]now\|new Date\(\|performance[.]now` | 0 |
| `Record<string, unknown>` | `Record<string, unknown>` | 0 |
| `Stryker disable` | `Stryker disable` | 0 |
| a module-scope `let` or `var` | `^\+(export )?(let\|var) ` | 0 |
| any `let` or `var` | `^\+\s*(export )?(let\|var) ` | 0 |
| a Node built-in or global | `node:\|require\(\|\bBuffer\b\|__dirname\|\bprocess\.` | 0 |
| `orDie` | `Effect\.orDie\|orDie` | 0 |
| `catchTags` | `catchTags` | 0 |
| `Effect.either` / `effect/Either` | `Effect\.either\|effect/Either` | 0 |
| a Promise or `.then` | `Promise\|\.then\(` | 0 |

The one hit is a namespace import and is recorded as such, not counted as code. No finding.

### 2. Budgets move only with their table

```
$ s=$(git diff --stat "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs AGENTS.md); echo "[$s]"
[]
```

Empty: no budget moved (`SWITCH_BUDGET`, `UNTRACED_BUDGET`, `MODULE_STATE_BUDGET`, `ANY_BUDGET`, `HAS_CUSTOM_BUDGET`,
`PORT_DOUBLE_BUDGET`, `AUDIT_HAND_LAYER_BUDGET`, `UNTRUSTED_DECODE_BUDGET` all untouched), and `AGENTS.md` is unchanged.

### 3. Lockfile, public surface and locked files unchanged

```
$ s=$(git diff --stat "$PHASE_BASE"..HEAD -- pnpm-lock.yaml packages/audit/src/index.ts packages/audit/src/SinkOptionChecks.ts \
    spec/overview.md stryker.audit.mjs apps/website scripts/check-house-style.mjs AGENTS.md); echo "[$s]"
[]
```

Empty. No package was installed or upgraded (`pnpm-lock.yaml`), no public name was added or removed (`packages/audit/src/index.ts`,
`spec/overview.md`), `AuditDecisionSinkOptions`'s validation (`SinkOptionChecks.ts`) and the mutation configuration
(`stryker.audit.mjs`) are untouched, and the website needs no sentence (D-12): `grep -ciE 'half-open|halfopen|half open'
apps/website/src/content/docs/docs/packages/audit/capabilities.md` printed `0` in `105-06-SUMMARY.md`, and `apps/website` is
unchanged here.

### 4. AX-08: no decision, requirement, plan or phase id in an added line

`git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec`, added lines (`^\+`, not `^\+\+\+`): **598**
(non-empty). Files in the diff: `.changeset/audit-live-probe-not-abandoned.md`, the two `packages/audit/src` files, five
`packages/audit/test` files, and `spec/README.md`, `spec/behaviors/33-audit-pipeline.md`, `spec/decisions/158-…md`,
`spec/invariants.md`, `spec/traceability.md`.

```
$ grep -nE '(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|PROBE-0|AX-0|105-0|Phase 105' ax8.added
484:+> | Change History | 1.445 (2026-11-28): CCR-QD-498 completed: the close measured<br>1.444 ... (one line; exit 0, 1 line matched)
```

The scan as the plan states it finds **one line, and it is not a finding**. It is the `Change History` cell of `spec/README.md`,
which is one line that every revision rewrites whole, so a new entry shows the cell's entire old text as added; the same line
matched in phases 103 and 104. The matches are old history text (`D-20-b`, `D-01 approved`, ...), not text this phase wrote. To
prove it and not read it, the matched tokens of each file in the diff were compared between the base and the head:

```
$ for f in <every file in the diff>; do a=$(git show "${PHASE_BASE}:${f}" | grep -oE "$P" | sort | md5); b=$(grep -oE "$P" "$f" | sort | md5); ...; done
same match multiset: all 13 files (spec/README.md 42 lines, spec/invariants.md 4, spec/traceability.md 4, CircuitBreaker.ts 2,
  CircuitBreaker.test.ts 1, the other eight 0)
$ git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec ':!spec/README.md' | grep -E '^\+' | grep -vE '^\+\+\+' | grep -cE "$P"
0
```

The multiset of matched tokens is identical at the base and at the head in every file, so the phase added none; outside
`spec/README.md` the added lines hold 0. The two entries this phase wrote to that cell (1.444, 1.445) name only ADR, CCR, BEH and
INV ids, which the codebase treats as allowed. That reading is the one flagged assumption for AX-08. The two source files and
`CircuitBreaker.test.ts` carry matches that predate the phase (the multiset proof), and no line this phase added to them does.

The one other pre-existing item outside the phase, a `(D-04)` test title at `packages/react/test/GateWriter.useGates.test.tsx:146`,
is in no added line (this phase touches no `packages/react` file) and was not edited.

### 5. Hygiene

```
$ n=$(git log --name-only --format= "$PHASE_BASE"..HEAD); printf '%s\n' "$n" | sort -u | grep -E '^\.planning/(milestones/|config\.json$|state\.json$)'
$ echo $?
1
$ git rev-list --count "$PHASE_BASE"..HEAD
26
$ for h in $(git rev-list "$PHASE_BASE"..HEAD); do c=$(git log -1 --format=%B $h | grep -cxF 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'); [ "$c" = 1 ] || echo BAD; done
(no output; 0 commits with the trailer other than once)
```

No commit in the range touches `.planning/milestones`, `.planning/config.json` or `.planning/state.json`, and each of the 26
commits carries the trailer exactly once. `git branch -a --contains HEAD` lists only the local `audit-fixes`: this phase ran no
`git push`, release, publish or merge, and no `changeset version`.

## Requirements

| Requirement | Evidence |
| ----------- | -------- |
| PROBE-01 | `105-RED-EVIDENCE.md`: the base suites pass (37 files, 736 tests), then the two regressions fail on the unchanged source (D-07: the pure `step` row and the wired sink row, `07b16aa8`, after the zero-bound fixture edit `9192e3fe`, D-10), with the failing text recorded. Both pass in `4820219f` (`fix(105-04)`), `## Green` records `probe 2 failed 0 unloaded 0 passed 739`; the claimed window is `halfOpenAt + resetTimeoutMillis + probeBoundMillis` and an unclaimed one is unchanged (D-01, D-02). |
| PROBE-02 | The claimed and unclaimed limits one millisecond either side (`7b679261`, `CircuitBreakerTransition.test.ts` O6 to O11, H1, the generated property), the never-settles and hung-probe rows (`CircuitBreaker.test.ts`'s `a claimed probe that never settles` unchanged, H1 and the Table's two hold rows; D-01 rejection (b), D-08), the bound's single source `probeBoundOf` in `AuditDecisionSinkLive.ts` (two store calls with staging, one without, times `storeCallTimeout`; D-03) with `AuditSinkDeadline.test.ts`'s sink rows (`6f98cdd5`), and the unchanged options interface: `AuditDecisionSinkOptions`, `SinkOptionChecks.ts` and `packages/audit/src/index.ts` are empty in scan 3, `probeBound` required only on the package-private `CircuitBreakerOptions` (D-04). |
| PROBE-03 | The `Duration.infinity` rows at three levels (O10/O11 through `probeBoundMillisOf`, the Table's infinity row, the sink's infinity row; D-06), the boundary rows at each (D-08, D-05's ceil and `Number.MAX_SAFE_INTEGER` cap in `probeBoundMillisOf`'s table, `6f98cdd5`), and the mutation close: `105-mutation-close.json` `CircuitBreaker.ts` 85.29 to 91.56, `AuditDecisionSinkLive.ts` 100 to 100, `105-mutation-fresh.json` 33 and 3 mutants on the added lines, 0 Survived or NoCoverage (D-09). |
| PROBE-04 | ADR-QD-158 Rev 1.5 (`1c67fd99`: decision items 6 and 7, five rejected alternatives, `## Effect modules checked`), BEH-QD-251 and BEH-QD-379 restated, INV-QD-052's Source and Enforcement sentence (`89977c90`), with their traceability rows (`49c53049`), all in place with dated notes and every old line kept (D-11). |
| AX-01 | `pnpm check:pr < /dev/null`, exit 0, in `## Gate` below. |
| AX-02 | CCR-QD-498 reserved by `node scripts/next-id.mjs` in `105-01` (`105-01-SUMMARY.md`), opened in `cd9e0949` (`spec/README.md` Rev 1.444, `ADR: Unused`, D-11: no new ADR, no BEH or INV) and completed with the close in `bbde73d5` (Rev 1.445); `pnpm spec:verify:strict` 21 PASS, 0 FAIL (`105-03-SUMMARY.md`, `105-07-SUMMARY.md`). |
| AX-03 | ADR-QD-158's `## Effect modules checked` section (`1c67fd99`): each module named with its `file:line` in the installed `effect`, among them `Duration.ts` 516, 679, 696, 891, 1516 and `Duration.times` at 1890 (D-03), `Number.ts` 1040 and 1437, `Clock.ts` 192, `Option.ts` 385. |
| AX-04 | Scans 1 and 2: 0 forbidden constructs in 35 added code lines of `packages/audit/src`; no budget, `AGENTS.md` or house-style script line moved. |
| AX-05 | `105-mutation-base.json` (`CircuitBreaker.ts` 85.29, 20 open; `AuditDecisionSinkLive.ts` 100), `105-mutation-close.json` (91.56 with 13 open, all among the base's 20; 100, close_head `0808fd63`) and `105-mutation-fresh.json` (76 and 27 added lines, 33 and 3 mutants, none Survived or NoCoverage) from the one invocation `pnpm exec stryker run stryker.audit.mjs --ignorePatterns .claude --mutate <the two files>`; `105-mutation.mjs compare` and `fresh` both exit 0; re-measured after the code review's fixes at close_head `e4c72a96`: 91.56 with 13 open and 100 with 0 open, fresh 85 and 30 added lines, 33 and 3 mutants, 0 open (an intermediate run at the boolean `probeBoundOf` showed 98.08 with one survivor on the layer's call site, closed by moving the staging check back into `probeBoundOf`, `e4c72a96`); `stryker.audit.mjs` unchanged (scan 3). Coverage figures in `## Gate`. |
| AX-06 | `105-RED-EVIDENCE.md`: `## Base suites`, `## Fixture edit`, `## RED` (rows 1 and 2 with the failing text), `## The check` (`red 2 failed 2 outside 0 unloaded 0 passed 736`) and `## Green`; both `test(105-02)` commits (`9192e3fe`, `07b16aa8`) precede the phase's first `packages/*/src` commit `4820219f`, and the Task 2 RED (`eef29b4f`) precedes its fix `7bab3c1a`. |
| AX-07 | One changeset, `.changeset/audit-live-probe-not-abandoned.md`, front matter `"@qadi/audit": patch`, ending `No option, export or type changes.` (`49c53049`, D-12); scan 3: `packages/audit/src/index.ts`, `SinkOptionChecks.ts`, `spec/overview.md` and `apps/website` unchanged, so gates 13 and 14 have no added or removed export to name or probe. |
| AX-08 | Scans 4 and 5: no id of the phase's own in an added line outside the one rewritten history cell (token multisets identical at base and head in all 13 files), no commit touching `.planning/milestones`, `config.json` or `state.json`, the trailer once per commit, and nothing pushed, released, published or merged. D-10 holds: no existing assertion moved (`105-04-SUMMARY.md`, `105-07-SUMMARY.md`). |

Decisions D-01 to D-12 and where each is held: D-01 and D-02 PROBE-01 and PROBE-02 (the claimed window and `Claim`'s unclaimed
age-out, `4820219f`, `7bab3c1a`); D-03 PROBE-02 and AX-03 (`probeBoundOf`, `Duration.times`); D-04 PROBE-02 (required
`probeBound`, the zero fixture); D-05 PROBE-03 (`probeBoundMillisOf` rounding and cap); D-06 PROBE-03 (the infinity rows); D-07
PROBE-01 and AX-06 (`105-RED-EVIDENCE.md`); D-08 PROBE-02 and PROBE-03 (the boundary rows); D-09 PROBE-03 and AX-05 (the mutation
records); D-10 PROBE-01 and AX-08 (the fixture edit moved no assertion); D-11 PROBE-04 and AX-02 (ADR-QD-158 Rev 1.5, CCR-QD-498,
BEH-QD-251, BEH-QD-379, INV-QD-052); D-12 AX-07 (the one patch changeset, the website untouched).

The owner question's answer: no owner checkpoint fired (`105-04-SUMMARY.md`: "Not reached (owner question not reached): no test
that passed on the phase base failed after either change, so no expectation moved"; `105-07-SUMMARY.md`: "Owner question: no
owner checkpoint fired."). This plan fired none either.

## Edge tally

Five rows, read from the `[edge ...]` lines of plans 105-02 to 105-06 (none in 105-01, 105-03, 105-07 or 105-08). The Status
column is the must-have's own disposition. The hung-probe edge is written with the single word `hung` in the row key so the tally's
own shape check reads it.

| Requirement and category | Disposition | Plan and where it is held |
| ------------------------ | ----------- | ------------------------- |
| PROBE-01 unclassified | flagged, unresolved | 105-02. D-07.2 states a store answering in 3 s per stage and per write; the audit doubles have no delayed Ok and a hand-built port layer is refused by `AUDIT_HAND_LAYER_BUDGET`. The sink row keeps what D-07.2 measures (reset 5000, a probe still running at 5 s, a second record reading the breaker at 5 s into the window, the probe's write landing, the breaker then Closed) and makes the probe long by a stage that runs to a 6 s deadline; the 3 s-per-call shape is not asserted at the sink. That this reading is what D-07.2 means is an assumption, left `unresolved`. |
| PROBE-02 recalled | resolved | 105-04. `CircuitBreaker.test.ts`'s `a claimed probe that never settles (a caller that forgot) still ages out of half-open` passes unchanged under the zero bound (D-10), its comment edited only to name the probe bound (`105-04-SUMMARY.md`). |
| PROBE-02 hung | resolved | 105-05 (the hung-probe edge). A probe that never settles is released at its claimed limit and the next window's fresh probe is claimable; the stale probe's late `Success` and `Release` change nothing: H1 in `CircuitBreakerTransition.test.ts` and the two hold rows in `CircuitBreakerTable.test.ts` (`7b679261`, `bac1414f`). |
| PROBE-03 infinity | resolved | 105-05. `Duration.infinity` reaches the breaker as one more cooldown and never as `Infinity` in a sum: O10 and O11 through `probeBoundMillisOf(Duration.infinity, ...)`, the Table's infinity row, the sink's infinity row (`7b679261`, `bac1414f`, `6f98cdd5`). |
| PROBE-04 unclassified | flagged, unresolved | 105-06. D-11 says INV-QD-052 and BEH-QD-251 "move" and are "restated in place with dated notes"; the plan reads that as text added in place (a new REQUIREMENT line, a Source sentence, dated notes) with every existing line kept, not a rewrite of the old REQUIREMENT, because the old half-open sentence stays true for a probe that ends. An assumption, left `unresolved`; `105-06-SUMMARY.md` records D-11 read that way (`89977c90`). |

Tally: **5 rows, 3 resolved, 2 flagged and unresolved (PROBE-01 unclassified, PROBE-04 unclassified), 0 residual.**

## Gate

Precondition: `git status --porcelain` showed only ` M .planning/config.json` and `?? .planning/state.json`; `git status --short packages` was empty. The tree was at `7f3f5103` (`docs(105-08): scan the phase's whole diff and tally its requirements`), after the last commit of the phase's code and records. A `pgrep -f "vitest|stryker"` before the run listed a Stryker run belonging to another session (a clone under the system temp directory, `.../T/qd97/clone-close-core-static`, started from the main checkout, not from this worktree and not part of this phase); none of this phase's processes was running, and the gate ran to completion regardless of that load.

```
$ pnpm check:pr < /dev/null
...
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
GATE_EXIT=0
```

**Exit status 0** (AX-01). The full output is in the session scratchpad (`check-pr-105-08.log`, 620 lines, not in the repo). `pnpm check` has 19 steps and `check:pr` ran 18, so the count equals `check`'s steps minus one, and the one skipped is `pnpm mutation`, as `scripts/run-check.mjs` requires. Steps, in order: `pnpm typecheck`, `lint`, `circular`, `test:tstyche`, `coverage`, `test:bdd`, `spec:examples`, `spec:verify:strict`, `spec:gates`, `spec:claims`, `spec:api`, `spec:package`, `example`, `spec:website-examples`, `website`, `spec:publish`, `bench:self-test`, `surface:self-test`. No step reported a failure.

Test and coverage lines:

```
 Test Files  313 passed (313)
      Tests  7808 passed (7808)
All files          |    99.7 |    98.84 |   99.65 |   99.86
 core/src          |   99.66 |    98.63 |   99.78 |    99.9
 react/src         |   99.73 |     98.8 |   99.24 |    99.7
 predicate-sql/src |    98.3 |      100 |   97.14 |   98.24
 ...ate-prisma/src |    98.3 |    96.55 |     100 |     100
 devtools/src/model |  99.85 |    99.47 |   99.87 |   99.94
 devtools/src/react |  99.25 |    96.81 |   98.44 |   99.51
```

`@qadi/core` is above its 95% threshold and every other package above 90% (the thresholds are enforced in config, so a shortfall fails step 5). The text report prints only files under 100%, and it prints no row for `@qadi/audit`: every `packages/audit/src` file is at 100% on all four measures, including `CircuitBreaker.ts` and `AuditDecisionSinkLive.ts`. Other steps: `pnpm test:tstyche` run twice (rule off, rule on), 83 files each; `pnpm test:bdd` 34 files, 570 tests passed; `pnpm spec:verify:strict` PASS 21, FAIL 0, SKIP 0; `pnpm example` 43 unit tests passed and the newsroom e2e 30 passed; `bench:self-test` 25 passed; `surface:self-test` 25 passed. Mutation was not run by `check:pr`; the phase's own Stryker records (`105-mutation-base.json`, `105-mutation-close.json`, `105-mutation-fresh.json`) cover `CircuitBreaker.ts` and `AuditDecisionSinkLive.ts`, the two mutated files the phase changed.

## Verdict

The phase closes with clean scans and a green merge gate. No finding: no forbidden construct in 35 added code lines, no budget, `AGENTS.md`, lockfile, barrel, options validation, Stryker configuration, API table or website file changed, no id of the phase's own in an added line (the one `spec/README.md` history-cell match is old text, proven by identical token multisets), no settings or milestone file in any commit, the trailer once on every commit, and no existing test assertion moved. Nothing was pushed, released, published or merged.
