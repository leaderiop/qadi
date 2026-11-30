# Phase 102 close record

phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37 (read from `102-mutation-base.json`, non-empty)
head at scan: 87956ba8 (`docs(102-10): complete the mutation close and records plan`)

Scratch files (the diffs and their added lines) live in the session scratchpad, not in the repo. Every scan below ran under
`LC_ALL=C`, with `grep -E` on literal ASCII tokens, in a shell that first set `PHASE_BASE` and refused an empty value.

## The structural scan (added lines of the source diff)

`git diff "$PHASE_BASE"..HEAD -- 'packages/*/src/*'` exit 0, kept the lines starting `+` and not `+++`: **619 added lines**
(non-empty, so the scan cannot pass vacuously; the pathspec is the `/*` form, the bare `'packages/*/src'` selects nothing). One
`grep -nE` per construct, every hit read:

| Construct | Pattern | Result |
| --------- | ------- | ------ |
| `switch (` | `switch \(` | none |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | none |
| an `as` cast | `\bas [A-Za-z{(]` | 27 hits, none a cast. Four are `import * as Option`, `import * as Result` (twice) and `import * as Data`, the namespace-import form the house rules require. The other 23 are English in `/** */` and `//` comments ("as it stands", "as the walk writes it", "as its memory"). A second grep for `\bas\b` on added lines that are not comments and not `import * as` is empty (exit 1). |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` | none |
| `any` | `\bany\b` | 2 hits, both English in doc comments ("`undefined` for any other value", "any other goes to the plain walk"). Neither is the type. |
| `async` / `await` | `\basync\b\|\bawait\b` | none |
| `console.` | `console[.]` | none |
| the process environment object | `process[.]env` | none |
| ambient time | `Date[.]now\|new Date\(\|performance[.]now` | none |
| `Record<string, unknown>` | `Record<string, unknown>` | none |
| `Stryker disable` | `Stryker disable` | none |
| a module-scope `let` or `var` | `^\+(export )?(let\|var) ` (column 0) | none |
| any `let` or `var` | `^\+\s*(export )?(let\|var) ` | 7 hits, every one indented inside a function body: `let held` (inside an `Effect.sync` closure, `DecisionCache.ts`), `let spent` (the walker's closure state, `Question.ts`), `let remaining` (`walkRest`), `let used` four times (the encoder's local counters). None is at module scope. |
| a Node built-in or global | `node:\|require\(\|from "(fs\|path\|os\|crypto\|util\|child_process\|buffer\|stream\|events)"\|\bBuffer\b\|__dirname\|__filename\|\bprocess\.\|\bsetImmediate\b\|\bglobal\.\|globalThis\.process` | none |

No hit is a finding. Nothing from Node entered `packages/*/src` over the phase.

## Changed source paths

```
$ git diff --name-only "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
packages/core/src/AuthSubject.ts
packages/core/src/DecisionCache.ts
packages/core/src/PortKey.ts
packages/core/src/Question.ts
packages/core/src/SharedComputation.ts
packages/react/src/QadiAtoms.ts
$ ... | grep -v '^packages/core/src/'
packages/react/src/QadiAtoms.ts
```

Only `packages/core/src/` paths and `packages/react/src/QadiAtoms.ts` changed.

## Budgets, lockfile and public surface

```
$ git diff --stat "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs AGENTS.md pnpm-lock.yaml packages/core/src/index.ts packages/react/src/index.ts spec/overview.md
 AGENTS.md                     |  1 +
 scripts/check-house-style.mjs | 23 ++++++++++++++++++++---
 2 files changed, 21 insertions(+), 3 deletions(-)
```

`pnpm-lock.yaml`, `packages/core/src/index.ts`, `packages/react/src/index.ts` and `spec/overview.md` are unchanged. No public name
was added or removed, and no package was installed or upgraded.

`scripts/check-house-style.mjs` and `AGENTS.md` did move, by one commit, **`ee6a446a chore(house-style): refuse a Node built-in in
package source`**, made during the phase at the owner's direction (the runtime-agnostic-library rule of 2026-11-28). It is a
deliberate in-phase gate change, not a budget move, and the plan's expectation of an empty `--stat` for these two files is
superseded by it:

- `scripts/check-house-style.mjs` gains the rule `no-node-builtin-import` (every `node:` specifier and the bare spellings of the
  built-ins, in a static or dynamic import, an `export ... from` or a `require`), scoped by a new `under` key to `packages/`, so
  `features/step-definitions` (which run on Node by design) stay out of it. The rule's own hits today: zero.
- `AGENTS.md` gains one row in section 6's "Forbidden" table naming the rule.
- No `*_BUDGET` constant and no budget table changed. The commit touches only those two files.

## The changesets

```
$ git diff --name-only --diff-filter=A "$PHASE_BASE"..HEAD -- .changeset
.changeset/core-decision-cache-snapshot-key.md
.changeset/react-subject-equivalence-doc.md
```

Exactly two files. The frontmatter of the first is exactly `"@qadi/core": patch`, of the second exactly `"@qadi/react": patch`.
Neither names both packages.

## AX-08: no decision, requirement, plan or phase id in shipped source, tests, bench, features, examples, changesets or website

`git diff "$PHASE_BASE"..HEAD -- 'packages/*/src/*' 'packages/*/test/*' 'packages/*/bench/*' features examples .changeset apps/website`
exit 0, **2747 added lines** (non-empty). `grep -nE 'D-[0-9]{2}\b|\b(CKEY|AX)-0[0-9]\b|\b102\b|102-[0-9]{2}|\bPhase 102\b|\bQD-102\b|\bplan [0-9]{2}\b'`
over them: no output, grep exit 1. The ids the repository's own spec uses (ADR, INV, BEH, CCR, ARCH) are allowed, as the codebase and
phase 101.1 already treat them; that reading is the plan's one flagged assumption for AX-08.

## Commit order (AX-06)

`git log --reverse --format='%h %s' "$PHASE_BASE"..HEAD`, filtered to the test and fix kinds, in order:

```
a8d664e1 test(102-01): add the decision cache workloads the A/B gate reads
d58eab3e test(102-02): the decision cache serves an object changed in place and scans colliding keys
94fa3c42 test(102-04): the budgeted walker refuses in O(limit)
97f01b66 test(102-04): the question key agrees with the tuple's key and refuses over the bound
518c15c7 fix(102-05): key the decision cache on a snapshot of the question
9ccaac02 test(102-05): the snapshot key's guards at the cache and the in-flight table
```

`test(102-02)` precedes `fix(102-05)`, and precedes every `packages/*/src` commit of the phase. The failing text on the base is in
`102-RED-EVIDENCE.md`. Nothing was pushed, released, published or merged (no remote ref contains `HEAD`; this plan ran no `git push`),
and no path under `.planning/milestones`, and neither `.planning/config.json` nor `.planning/state.json`, is in the phase's diff.

## Recorded honestly: the encoder's cost after plan 10

The A/B gate failed in all three runs (`102-BENCH.md`). The owner accepted the measured cost on 2026-11-28 (ADR-QD-216
Revision 1.1, CCR-QD-495). Plan 10 then restructured the question encoder for mutation testing (`e63ee197`, the encoder hands each
child exactly the room left for it), with the same answers, and **did not re-run the A/B**. The cost the owner accepted was measured
on the encoder as it stood before that restructure. The shipped encoder's cost was not re-measured after it, and this plan did not
run the A/B either.

## Edge tally

The plans carry 27 explicit `[edge ...]` lines (`grep -ohE '\[edge [A-Z]+-0[0-9] [a-z]+\]' 102-*-PLAN.md` lists 27, none repeated).
The edge tally counts one row per category, with the 5 requirements whose edge probe could not classify them carried as flagged assumptions
(their `must_haves.truths` entries carry `status: flagged-assumption`), the tally is **32 rows: 27 answered by a named plan's truth
and 5 flagged**. The requirement ids are the plan's own frontmatter ids.

| Requirement | Category | Plan | Where it is answered |
| ----------- | -------- | ---- | -------------------- |
| CKEY-01 | unclassified (flagged) | 102-02 | the three defects are pinned by RED text that fails on the base (`102-RED-EVIDENCE.md`); the plan's reading of "the three defects" is an assumption |
| CKEY-02 | empty | 102-04 | an empty question part keys and stays distinct (`resource` undefined, `{}`, absent) |
| CKEY-02 | encoding | 102-04 | the key's length is counted in UTF-16 code units, astral characters count two |
| CKEY-03 | unclassified (flagged) | 102-05 | a refused question's only observables are its decision and one `miss`; that list is an assumption |
| CKEY-04 | empty | 102-01 | `bench/workloads.txt` has no blank line and every key names a present test and bench; `analyze.mjs` refuses the rest |
| CKEY-04 | adjacency | 102-04 | the policy memo never makes two equal policies differ or two different ones agree |
| CKEY-04 | ordering | 102-06 | the A/B arm order alternates by round and is recorded; the verdict is read on per-round medians |
| CKEY-05 | unclassified (flagged) | 102-08 | "the affected invariants" is taken to be the six the plan names; that reading is an assumption |
| AX-01 | adjacency | 102-11 | `check:pr` is `check` minus only `pnpm mutation`; plan 102-10's Stryker close measured the four core files it would have |
| AX-01 | empty | 102-11 | the gate run below names each step, and their number equals `check`'s steps minus one |
| AX-01 | ordering | 102-11 | the gate runs last, on a tree with nothing but the never-staged planning files dirty |
| AX-02 | unclassified (flagged) | 102-03 | the ids written are the ones plan 102-01 reserved; that they are the right ones is an assumption |
| AX-03 | adjacency | 102-05 | two equal key strings built separately reach one claim and one entry |
| AX-03 | empty | 102-05 | an empty cache answers `miss`, `size` is 0, `clear` on it is harmless; a refused question leaves `size` 0 |
| AX-03 | encoding | 102-05 | the Map compares by UTF-16 code units: NFC and NFD forms are two questions |
| AX-03 | ordering | 102-05 | eviction follows insertion order and a hit does not move an entry (capacities 0, 1 and 2) |
| AX-03 | concurrency | 102-05 | a refused question is neither claimed nor coalesced; a `clear` during one is safe |
| AX-04 | adjacency | 102-11 | the structural scan above: every `as` and `any` hit read as comment prose or `import * as`, none counted as code |
| AX-04 | empty | 102-11 | the scan's added-line file is non-empty (619 and 2747 lines) and the pathspecs are the `/*` forms |
| AX-04 | encoding | 102-11 | the scans ran under `LC_ALL=C` with `grep -E` on literal ASCII tokens |
| AX-04 | ordering | 102-11 | no budget moved: the `--stat` above shows one rule added by `ee6a446a`, no `*_BUDGET` or budget table touched |
| AX-05 | boundary | 102-10 | `102-mutation.mjs compare` passes a score equal to its base and fails one below it by any amount |
| AX-05 | precision | 102-10 | scores are compared as computed from Stryker's JSON, with no rounding; coverage thresholds read in `check:pr` |
| AX-05 | concurrency | 102-10 | Stryker ran alone, with `packages/` clean before and after |
| AX-06 | adjacency | 102-02 | structurally equal questions share an entry and unequal ones do not; the kept pins pass on the base |
| AX-06 | empty | 102-02 | the red window refuses a report that selected no tests or failed to load a file |
| AX-06 | ordering | 102-02 | the RED commit precedes every `packages/*/src` commit (the commit order above) |
| AX-07 | adjacency | 102-09 | one changeset names only `@qadi/core`, one only `@qadi/react`, none both (the changeset section above) |
| AX-07 | empty | 102-09 | no export added or removed: `spec/overview.md` and both barrels unchanged |
| AX-07 | encoding | 102-09 | each changeset spells its package name and bump as the existing ones do |
| AX-07 | ordering | 102-09 | the changesets are not versioned here: no `changeset version` or publish ran |
| AX-08 | unclassified (flagged) | 102-11 | the AX-08 scan above; spec ids (ADR, INV, BEH, CCR, ARCH) are taken as allowed |

## The merge gate

Precondition: `git status --porcelain` showed only ` M .planning/config.json` and `?? .planning/state.json` (never staged), and no
vitest, bench or Stryker process was running (`pgrep` empty). The tree was at `5bf69130` (`docs(102-11): the close scans`), the last
commit of the phase's code and records.

```
$ pnpm check:pr < /dev/null
...
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
GATE_EXIT=0
```

**Exit code 0.** `pnpm check` has 19 steps and `check:pr` ran 18, so the count equals `check`'s steps minus one, and the one skipped
is `pnpm mutation`, as `scripts/run-check.mjs` requires. The steps, in order:

1. `pnpm typecheck`
2. `pnpm lint`
3. `pnpm circular`
4. `pnpm test:tstyche`
5. `pnpm coverage`
6. `pnpm test:bdd`
7. `pnpm spec:examples`
8. `pnpm spec:verify:strict`
9. `pnpm spec:gates`
10. `pnpm spec:claims`
11. `pnpm spec:api`
12. `pnpm spec:package`
13. `pnpm example`
14. `pnpm spec:website-examples`
15. `pnpm website`
16. `pnpm spec:publish`
17. `pnpm bench:self-test`
18. `pnpm surface:self-test`

No step reported a failure and none selected nothing (the gate fails a step that selects no tests or files).

Tail of the output:

```
[run-check 17/18] pnpm bench:self-test
self-test: 25 passed

[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

Test and coverage lines (the `pnpm coverage` step):

```
 Test Files  310 passed (310)
      Tests  7605 passed (7605)
Statements   : 99.69% ( 8079/8104 )
Branches     : 98.85% ( 3458/3498 )
Functions    : 99.62% ( 3155/3167 )
Lines        : 99.84% ( 7132/7143 )
 core/src          |   99.66 |    98.63 |   99.78 |    99.9
 react/src         |   99.54 |    99.04 |   98.68 |    99.5
```

`pnpm test:bdd`: 34 files, 570 tests passed. Core is above its 95% threshold and every other package above 90% (the thresholds are
enforced in config, so a shortfall would have failed step 5). Mutation was not run by `check:pr`; the phase's own Stryker close
(`102-mutation-close.json`, plan 102-10) measured the four core files that step would have.

## Verdict

The phase closes with clean scans and a green merge gate. One in-phase gate change is recorded above as owner-directed
(`ee6a446a`). The shipped encoder's cost was not re-measured after plan 10's restructure. Nothing was pushed, released or merged.
