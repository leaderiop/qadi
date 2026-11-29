# Phase 104 close record

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec (read from `104-mutation-base.json`, non-empty)
head at scan: 011d6a01 (`docs(104-09): complete the mutation close plan`); 29 commits in `"$PHASE_BASE"..HEAD`

Scratch files (the diffs and their added lines) live in the session scratchpad, not in the repo. Every scan below ran under
`LC_ALL=C`, with `grep -E` on literal ASCII tokens, in a shell that first read `PHASE_BASE` from the record and refused an empty
value. Each git command's output was captured into a variable or a file before it was piped, so a failed `git diff` cannot read as
a clean scan.

## Scans

### 1. AX-04 constructs in added code lines under `packages/*/src` (every package)

```
$ git diff --name-status "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
M	packages/react/src/DecisionOutcome.ts
M	packages/react/src/QadiProvider.tsx
M	packages/react/src/SeededQuestion.ts
M	packages/react/src/hooks.ts
M	packages/react/src/useGate.ts
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
4c58a692 fix(104-06): useDecisionSuspense reads the asked subject's decision while a subject change is pending
2ec269fa fix(104-04): every surface reads Rechecking while a subject change is pending
```

Five modified paths, all in `@qadi/react`, none added or removed, in exactly the two `fix` commits. `git diff -U0` over the `/*`
pathspec (the bare `'packages/*/src'` selects nothing) gives **171 added lines**; with comment lines (`^\+\s*(//|\*|/\*)`) removed,
**92 added code lines**. Both counts are non-empty, so the scan cannot pass vacuously. One `grep -nE` per construct over the 92
code lines, every hit read:

| Construct | Pattern | Hits |
| --------- | ------- | ---- |
| `switch (` | `switch \(` | 0 |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | 0 |
| an `as` cast | `\bas [A-Za-z{(]` | 2, neither a cast: `import * as Equivalence from "effect/Equivalence";` and `import * as Option from "effect/Option";` (the submodule namespace imports AGENTS.md section 1 requires) |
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

The two hits are namespace imports and are recorded as such, not counted as code. No finding. (Plan 104-04's acceptance scan, which
matches ` as [A-Z{]`, hits the same two imports; its summary records that reading.)

### 2. Budgets move only with their table

```
$ git diff -U0 "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs
-  // `outcomeOf`'s `AsyncResult.isInitial(` and `result.waiting` — the read itself.
-  "packages/react/src/DecisionOutcome.ts": 2,
+  // `outcomeOf`'s `AsyncResult.isInitial(` and `result.waiting` — the read itself —
+  // and `awaitingSubject`'s one call that marks a result as a re-check, the write
+  // that read is fed by.
+  "packages/react/src/DecisionOutcome.ts": 3,
-  "packages/react/src/DecisionOutcome.ts": ["outcomeOf"],
+  "packages/react/src/DecisionOutcome.ts": ["outcomeOf", "awaitingSubject"],
$ git log --format=%H "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs
2ec269fa8cdaabe8b3bba54c70e5dd4da3ff9b5e
$ git log --format=%H "$PHASE_BASE"..HEAD -- AGENTS.md
2ec269fa8cdaabe8b3bba54c70e5dd4da3ff9b5e
```

The only budget that moved is `DECISION_READ_BUDGET` for `DecisionOutcome.ts`, 2 to 3, its names gaining `awaitingSubject`
(`DECISION_READ_BUDGET_NAMES`), and `AGENTS.md`'s section 13 sentence naming `awaitingSubject` is in the same commit,
`2ec269fa` (`fix(104-04): every surface reads Rechecking while a subject change is pending`). No other budget (`SWITCH_BUDGET`,
`UNTRACED_BUDGET`, `MODULE_STATE_BUDGET`, `ANY_BUDGET`, `HAS_CUSTOM_BUDGET`) is in the diff.

### 3. Lockfile and public surface unchanged

```
$ git diff --stat "$PHASE_BASE"..HEAD -- pnpm-lock.yaml packages/react/src/index.ts spec/overview.md
$
```

Empty, exit 0. No package was installed or upgraded, and no public name was added or removed.

### 4. AX-08: no decision, requirement, plan or phase id in an added line

`git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec`, added lines (`^\+`, not `^\+\+\+`): **1424**
(non-empty).

```
$ grep -nE '(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|SUBJ-0|AX-0|104-0|Phase 104' ax8.added
1050: ...                                   (one line; exit 0, 1 line matched)
```

The scan as the plan states it finds **one line, and it is not a finding**. It is line 1050 of the added lines: the `Change History`
cell of `spec/README.md`, which is one line that every revision rewrites whole, so a new entry shows the cell's entire old text as
added. The matches are `D-20-b` and `D-01 approved`, in the 1.150 and 1.124 entries, which pre-date the phase. To prove that and
not read it, the matched tokens of each file were compared between the base and the head:

```
$ for f in spec/README.md spec/invariants.md spec/traceability.md; do
    a=$(git show "${PHASE_BASE}:${f}" | grep -oE "$P" | sort | md5); b=$(grep -oE "$P" "$f" | sort | md5); ...; done
same match multiset: spec/README.md (42 lines)
same match multiset: spec/invariants.md (4 lines)
same match multiset: spec/traceability.md (4 lines)
$ git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec ':!spec/README.md' | grep -E '^\+' | grep -vE '^\+\+\+' | grep -cE "$P"
0
```

The multiset of matched tokens is identical at the base and at the head in the three spec files, so the phase added none; outside
`spec/README.md` the added lines hold 0. The two entries this phase wrote to that cell (1.440, 1.441) name only ADR, CCR, BEH and INV
ids, which the codebase and phases 102 and 103 treat as allowed. That reading is the one flagged assumption for AX-08.

No existing test line was edited beyond the five removed lines below (`git diff -U0 "$PHASE_BASE"..HEAD -- 'packages/*/test/*'`,
removed lines, `^-` without `^---`): two import lines rewritten to carry a name a new test uses (`DecisionOutcome.test.ts`,
`SeededQuestion.test.ts`; `import { currentDecision, outcomeOf } ...` and `import { makeSeededQuestion } ...`), and three
comment lines of `QadiProvider.test.tsx` (the ticket 34 note, rewritten to name where the window is now pinned). No assertion was
removed or changed, and no owner checkpoint fired (104-04 and 104-06 both record "not triggered").

### 5. Hygiene

```
$ n=$(git log --name-only --format= "$PHASE_BASE"..HEAD); printf '%s\n' "$n" | grep -E '^\.planning/(milestones/|config\.json$|state\.json$)'
$ echo $?
1
$ git rev-list --count "$PHASE_BASE"..HEAD
29
$ for h in $(git rev-list "$PHASE_BASE"..HEAD); do c=$(git log -1 --format=%B $h | grep -cxF 'Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>'); [ "$c" = 1 ] || echo BAD; done
$ (no output; 0 commits with the trailer other than once)
```

No commit in the range touches `.planning/milestones`, `.planning/config.json` or `.planning/state.json`, and each of the 29
commits carries the trailer exactly once. `git branch -a --contains HEAD` lists only the local `audit-fixes`: this phase ran no
`git push`, release, publish or merge, and no `changeset version`.

### 6. Decision-read counts per `packages/react/src` file

```
$ node --input-type=module -e 'import {RAW_DECISION_READ as R} from "./scripts/lib/raw-decision-read.mjs"; ...'
[["DecisionOutcome.ts",3],["SeededQuestion.ts",2]]
```

Base: `[["DecisionOutcome.ts",2],["SeededQuestion.ts",2]]`. The one added counted token is `awaitingSubject`'s, which the budget in
scan 2 carries. `useGate.ts` and `hooks.ts` hold none.

## Requirements

| Requirement | Evidence |
| ----------- | -------- |
| SUBJ-01 | `104-RED-EVIDENCE.md`: the eleven subject-change suites pass on the base (144 tests), then 14 window rows and 4 suspense rows (W1 to W14, S1 to S4 of `QadiProvider.pending.test.tsx`) fail on the unchanged source on the previous subject's allow (`b6f26d57`, `d076c9bc`, `de9d7eee`). The same rows pass in `2ec269fa` (window) and `4c58a692` (suspense). |
| SUBJ-02 | `2ec269fa`: `useGates` marks every result while the asked subject is not the registry's, by `subjectEquivalence`, with a subscribed `useAtomValue` and no render-phase write; W1 to W11 cover `useCan`, `<Can>`, `<Cannot>`, `useDecision`, `useProjected`, `usePolicies`, `useQuestions`, the gate registry (W8), a failure (W9), a same-id change (W10) and a sign-out (W11). `4c58a692`/`f08cf33c`: the suspending reader's rows S1 to S4 and its sign-out row (`104-06-SUMMARY.md`). |
| SUBJ-03 | The mapping is `subjectPending` and `awaitingSubject` beside `outcomeOf` in `DecisionOutcome.ts`; StrictMode (W13), `<Activity>` (W14), SSR (K3, K4, `renderToString` rows), the inline-subject rows (K1, K2); `pnpm example` (newsroom e2e, 30 passed, in `104-04-SUMMARY.md` and `104-06-SUMMARY.md`, and again in this phase's `pnpm check:pr` below). |
| SUBJ-04 | `9f530328`, `a3db0b4b`: BEH-QD-067 rewritten (its replaced text quoted in a dated `> **Amended**` note), BEH-QD-068, BEH-QD-749 and the new BEH-QD-846; INV-QD-094, INV-QD-046 and INV-QD-028 restated; `react-integration.md` sections 8 and 9; the window scan finds the accepted one-frame text only in `>` notes, Change History cells and CCR rows (`104-07-SUMMARY.md`). |
| AX-01 | `pnpm check:pr < /dev/null`, exit 0, in `## Gate` below. |
| AX-02 | `ADR-QD-218`, `CCR-QD-497` and `BEH-QD-846` reserved by `node scripts/next-id.mjs` in `7bd27531`'s plan (`104-01-SUMMARY.md`), no INV needed; the ADR at `spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md`, the CCR row in `spec/README.md` (Rev 1.441), the BEH and INV changes in `spec/behaviors/09-react.md` and `spec/invariants.md`, the rows in `spec/traceability.md`; `pnpm spec:verify:strict` 21 PASS, 0 FAIL, 0 SKIP (`104-09-SUMMARY.md`). |
| AX-03 | The ADR's `## Effect modules checked` section (`bb447782`): each module named with its `file:line` in the installed `effect` 4.1.2 and `@effect/atom-react`, for example `AsyncResult.ts:395`. |
| AX-04 | Scans 1 and 2: 0 forbidden constructs in 92 added code lines; the one budget that moved, `DECISION_READ_BUDGET` for `DecisionOutcome.ts`, did so in the same commit as its AGENTS.md sentence (`2ec269fa`). |
| AX-05 | `104-mutation-base.json` (100, 8 killed, 0 open), `104-mutation-close.json` (100, 9 killed, 0 open, `close_head` `b6b5da8c`; re-measured after the review fixes at `e22a71a6`: still 100, 9 killed, 0 open, `45ce623f`); `SubjectAtom.ts`, touched by the review fix `6dc64e18`, measured with the same invocation at the phase base `d7a18d07` and at `4177fe32`: 100 and 100, 13 killed, 0 survived, 0 no coverage (`104-VERIFICATION.md`) and `104-mutation-fresh.json` (46 added lines, 3 mutants on them, 0 open; 41 added lines and 3 mutants, 0 open, at the re-measure) from the one invocation `pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate packages/react/src/DecisionOutcome.ts`; `104-mutation.mjs compare` exit 0 (`base 100  close 100`). Plan 104-06's code (`SeededQuestion.ts`, `useGate.ts`, `hooks.ts`, `QadiProvider.tsx`) is in no file `stryker.react.mjs` mutates (its `mutate` list is `DecisionOutcome.ts`, `QuestionBook.ts`, `HydrationEvent.ts`, `SweepScheduler.ts`, `RegistryLease.ts`, `RegistryOwner.ts`, `SeedStanding.ts`, `SubjectAtom.ts`, and `git diff --stat "$PHASE_BASE"..HEAD -- stryker.react.mjs` is empty). Coverage figures in `## Gate`. |
| AX-06 | `104-RED-EVIDENCE.md`: the base suites pass, then each of the 18 RED rows with its failing text and the 4 kept rows; both `test(104-02)` commits (`b6f26d57`, `d076c9bc`) precede the phase's first `packages/*/src` commit `2ec269fa`. |
| AX-07 | One changeset, `.changeset/react-a-pending-subject-change-reads-rechecking.md`, front matter `"@qadi/react": patch`, ending `No export changes.` (`cdd16c65`); scan 3: `spec/overview.md` and `packages/react/src/index.ts` unchanged, so gates 13 and 14 have no added or removed export to name or probe. The requirement list of plan 104-10 does not include AX-07, so it is evidenced here and not re-marked. |
| AX-08 | Scans 4 and 5: no id of the phase's own in an added line outside the one rewritten history cell (token multisets identical at base and head), no commit touching `.planning/milestones`, `config.json` or `state.json`, the trailer once per commit, and nothing pushed, released, published or merged. |

The suspending reader's mechanism, verbatim from `104-06-SUMMARY.md`: `mechanism: asked-subject-evaluation (decided autonomously at
plan time): while pending, the suspending reader reads its question asked for the provider's subject, an evaluation that settles
without the provider's commit.` Its second autonomous decision, also verbatim: where React commits the changing render (s1, s2) the
reader resolves once the registry holds the new subject and its decision settles; where React cannot commit until the reader resolves
(s3, s4) it resolves with the new subject's own decision, because there the resolution clause and the settle clause cannot both hold.
No owner answer was asked in this phase: no existing test expectation moved, so the checkpoint did not fire.

## Edge tally

Nine rows, read from the `[edge ...]` lines of plans 104-02 to 104-07. Plan 104-06's four edge rows fold into three of them, not new
rows: its sign-out edge into SUBJ-02 empty, its same-atom edge into SUBJ-02 adjacency, and its two ordering edges into SUBJ-03 ordering.

| Requirement and category | Disposition | Plan | Where it is held |
| ------------------------ | ----------- | ---- | ---------------- |
| SUBJ-01 unclassified | flagged | 104-02 | The requirement names one child, one surface (`useCan`) and one transition (X to Y); the rows extend it to every surface, a sign-out, a same-id change, a seed, StrictMode and Activity. That this extension is what the requirement means is an assumption; no other path (a provider remount, an atoms swap) is asserted RED. |
| SUBJ-02 adjacency | resolved | 104-04, 104-05, 104-06 | `DecisionOutcome.test.ts`'s `subjectPending` rows: a fresh equal subject is not pending, a same-id subject with a role added is; K1 and K2 for the inline subject; 104-06's same-atom edge: an equal question and an equal subject built separately open the same asked atom (the `SeededQuestion.test.ts` sharing row). |
| SUBJ-02 empty | resolved | 104-04, 104-05, 104-06 | `undefined` against `undefined` is not pending, an `Initial` result marked while pending still reads `Pending`, an empty record marks nothing (`awaitingSubject` rows); 104-06's sign-out edge: a change to `undefined` leaves the reader suspended and never shows the previous allow (`useDecisionSuspense across a sign-out`, and the graph row where `undefined` stays `Initial`). |
| SUBJ-02 ordering | resolved | 104-04, 104-05 | Pending is computed once per `useGates` call and applied to every entry, keys and order kept: the grouped-results rows in `hooks.rerender.test.tsx` (`read,admin` order, no `Allowed` before the first `Denied`; identity kept for an equal subject); W8 records `Rechecking` before the commit effect writes the subject. |
| SUBJ-03 adjacency | resolved | 104-04 (rows from 104-02) | K1 and K2: an inline subject rebuilt each render never reads `Rechecking` and re-renders no hoisted gate; W13: StrictMode's double render adds no pending frame. |
| SUBJ-03 empty | resolved | 104-04 (rows from 104-02) | K3 and K4: the server's first render is not pending because the registry is built holding the provider's subject; a subject `undefined` from mount is not pending. |
| SUBJ-03 ordering | flagged | 104-04, 104-06, 104-07 | W14: a reveal across a change reads `Rechecking` on its first frame. For the suspending reader (104-06's two ordering edges): a reader under a boundary inside the provider resolves after the commit effect; one whose boundary is above the provider, or whose change came in a transition, resolves from the asked subject's evaluation, which needs no commit. **Flagged** gate-registry note: the recorded `Rechecking` and the suspending reader's render differ for one commit under a transition or a boundary above the provider (s3, s4); INV-QD-046's restatement states it. |
| SUBJ-04 empty | resolved | 104-07 | The scan for `one-frame`, `for one frame` and `the one frame` in `09-react.md`, `react-integration.md` and `invariants.md` finds only `>` notes, Change History cells and CCR rows (0 outside them). |
| SUBJ-04 encoding | resolved | 104-03, 104-05 | The ADR states the equality as `subjectEquivalence` (structural, through `Equal.equals`), never `===` and never id-only, and contrasts it with ADR-QD-217's id comparison; the fresh-equal-subject and nested-attributes rows fail under `===`, the same-id row under an id-only comparison. |

Tally: **9 rows, 7 resolved, 2 flagged (SUBJ-01 unclassified, SUBJ-03 ordering), 0 residual.**

## Gate

Precondition: `git status --porcelain` showed only ` M .planning/config.json`, ` M .../104-mutation-fresh.json` (the `fresh` check re-run at `011d6a01`, which moved only its `close_head`; committed with this record) and `?? .planning/state.json`; `git status --short packages` was empty; `pgrep -f "vitest|stryker"` printed nothing (exit 1). The tree was at `011d6a01` (`docs(104-09): complete the mutation close plan`), the last commit of the phase's code and records.

```
$ pnpm check:pr < /dev/null
...
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
GATE_EXIT=0
```

**Exit status 0** (AX-01). The full output is in the session scratchpad (`check-pr-104-10.log`, 620 lines, not in the repo). `pnpm check` has 19 steps and `check:pr` ran 18, so the count equals `check`'s steps minus one, and the one skipped is `pnpm mutation`, as `scripts/run-check.mjs` requires. Steps, in order: `pnpm typecheck`, `lint`, `circular`, `test:tstyche`, `coverage`, `test:bdd`, `spec:examples`, `spec:verify:strict`, `spec:gates`, `spec:claims`, `spec:api`, `spec:package`, `example`, `spec:website-examples`, `website`, `spec:publish`, `bench:self-test`, `surface:self-test`. No step reported a failure.

Test and coverage lines:

```
 Test Files  313 passed (313)
      Tests  7781 passed (7781)
All files          |    99.7 |    98.84 |   99.65 |   99.86
 core/src          |   99.66 |    98.63 |   99.78 |    99.9
 react/src         |   99.73 |     98.8 |   99.23 |    99.7
 predicate-sql/src |    98.3 |      100 |   97.14 |   98.24
 ...ate-prisma/src |    98.3 |    96.55 |     100 |     100
 devtools/src/model |  99.85 |    99.47 |   99.87 |   99.94
 devtools/src/react |  99.25 |    96.81 |   98.44 |   99.51
```

Core is above its 95% threshold and every other package above 90% (the thresholds are enforced in config, so a shortfall fails step 5). Other steps: `pnpm test:bdd` 34 files, 570 tests passed; `pnpm spec:verify:strict` PASS 21, FAIL 0, SKIP 0; `pnpm example` 43 unit tests passed and the newsroom e2e 30 passed; `bench:self-test` 25 passed; `surface:self-test` 25 passed. Mutation was not run by `check:pr`; the phase's own Stryker records (`104-mutation-base.json`, `104-mutation-close.json`, `104-mutation-fresh.json`) cover `DecisionOutcome.ts`, the one mutated file the phase changed.

## Verdict

The phase closes with clean scans and a green merge gate. No finding: no forbidden construct in 92 added code lines, the one budget that moved did so with its AGENTS.md sentence in one commit, no lockfile, barrel or API-table change, no id of the phase's own in an added line, no settings or milestone file in any commit, and no existing test assertion moved. Nothing was pushed, released, published or merged.
