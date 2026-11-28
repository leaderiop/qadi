# Phase 103 close record

phase_base: b84c3febbbf3abfb6b2c86b7caaf085faab9185e (read from `103-mutation-base.json`, non-empty)
head at scan: 11e73313 (`docs(103-08): complete the close and records plan`)

Scratch files (the diffs and their added or removed lines) live in the session scratchpad, not in the repo. Every scan below ran
under `LC_ALL=C`, with `grep -E` on literal ASCII tokens, in a shell that first set `PHASE_BASE` and refused an empty value.

## The structural scan (added lines of the source diff)

`git diff "$PHASE_BASE"..HEAD -- 'packages/*/src/*'` exit 0, kept the lines starting `+` and not `+++`: **130 added lines**
(non-empty, so the scan cannot pass vacuously; the pathspec is the `/*` form, the bare `'packages/*/src'` selects nothing). One
`grep -nE` per construct, every hit read:

| Construct | Pattern | Result |
| --------- | ------- | ------ |
| `switch (` | `switch \(` | none |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | none |
| an `as` cast | `\bas [A-Za-z{(]` | 1 hit, not a cast: line 20 of the added lines, a doc comment ("answers in the same build as a subject change, and an answer given for another"). The wider `\bas\b` finds the same one line and nothing else, so there is no `import * as` and no cast among the added lines. |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` | none |
| `any` | `\bany\b` | none |
| `async` / `await` | `\basync\b\|\bawait\b` | none |
| `console.` | `console[.]` | none |
| the process environment object | `process[.]env` | none |
| ambient time | `Date[.]now\|new Date\(\|performance[.]now` | none |
| `Record<string, unknown>` | `Record<string, unknown>` | none |
| `Stryker disable` | `Stryker disable` | none |
| a module-scope `let` or `var` | `^\+(export )?(let\|var) ` (column 0) | none |
| any `let` or `var` | `^\+\s*(export )?(let\|var) ` | none |
| a Node built-in or global | `node:\|require\(\|from "(fs\|path\|os\|crypto\|util\|child_process\|buffer\|stream\|events)"\|\bBuffer\b\|__dirname\|__filename\|\bprocess\.\|\bsetImmediate\b\|\bglobal\.\|globalThis\.process` | none |

The one hit is English prose in a comment, recorded as such and not counted as code. No hit is a finding.

## Changed source paths

```
$ git diff --name-status "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
A	packages/react/src/SeedStanding.ts
M	packages/react/src/SeededQuestion.ts
```

Exactly the two paths the plan names, both in `@qadi/react`. Outside `packages/*/src` the phase's non-planning paths are the
changeset, the website's hydration page, three `packages/react/test` files, nine files under `spec/`, and `stryker.react.mjs` (the
mutation config, which plan 103-05 extended to reach the new module):

```
$ git diff --name-only "$PHASE_BASE"..HEAD | grep -v '^\.planning/'
.changeset/react-seed-read-only-by-its-own-subject.md
apps/website/src/content/docs/docs/packages/react/hydration.md
packages/react/src/SeedStanding.ts
packages/react/src/SeededQuestion.ts
packages/react/test/QadiProvider.seed.test.tsx
packages/react/test/SeedStanding.test.ts
packages/react/test/SeededQuestion.test.ts
spec/README.md
spec/behaviors/09-react.md
spec/behaviors/19-hydration.md
spec/decisions/031-decision-cache.md
spec/decisions/039-a-seed-is-not-an-authority.md
spec/decisions/149-a-seed-is-held-by-its-question.md
spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
spec/decisions/index.yaml
spec/invariants.md
spec/traceability.md
spec/urs.md
stryker.react.mjs
```

## The expectation scan (removed lines of the test diff)

`git diff "$PHASE_BASE"..HEAD -- 'packages/*/test/*'` exit 0; test paths: `M packages/react/test/QadiProvider.seed.test.tsx`,
`A packages/react/test/SeedStanding.test.ts`, `M packages/react/test/SeededQuestion.test.ts`. Removed lines (`^-` without `^---`):
**3**, every one read.

| Removed line | File | Reading |
| ------------ | ---- | ------- |
| `import { EvaluationServicesNone, hasRole, isAllowed, makeSubject, makeSubjectId } from "@qadi/core";` | `SeededQuestion.test.ts` | An import line rewritten to a longer multi-line list that keeps all five names and adds those the new tests use (`AttributeResolver`, `EvaluationIdLive`, `eq`, `hasAttribute`, `hydrationRechecksTotal`, `literal`). No assertion. |
| `// The recompute disposes the reader (release) and reads it again (live), in that order.` | `SeededQuestion.test.ts` | The comment of the approved expectation, replaced with one that says why the order now holds two rebuilds. |
| `assert.deepStrictEqual(order, ["live", "release", "live after subject"]);` | `SeededQuestion.test.ts` | **The one expectation the owner approved on 2026-11-28** (the liveness-order array): it now reads `["live", "release", "live after subject", "release", "live after subject"]`, two rebuilds on a subject change, once through the question's computation and once through its own subscribed subject read. Recorded in `103-04-SUMMARY.md`'s "The amendment". |

No other assertion was removed or changed in an existing test. `QadiProvider.seed.test.tsx` has no removed line: it only gained
rows. No finding.

## Budgets, lockfile and public surface

```
$ git diff --stat "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs AGENTS.md pnpm-lock.yaml packages/react/src/index.ts spec/overview.md
$
```

Empty, exit 0. `scripts/check-house-style.mjs` and `AGENTS.md` are unchanged, so `DECISION_READ_BUDGET`, `MODULE_STATE_BUDGET`
and `SWITCH_BUDGET` did not move and no budget changed without its table. `pnpm-lock.yaml` is unchanged: no package was installed
or upgraded. `packages/react/src/index.ts` and `spec/overview.md` are unchanged: no public name was added or removed.

## The changeset

```
$ git diff --name-only --diff-filter=A "$PHASE_BASE"..HEAD -- .changeset
.changeset/react-seed-read-only-by-its-own-subject.md
```

Exactly one file; its front matter is exactly `"@qadi/react": patch`.

## AX-08: no decision, requirement, plan or phase id in shipped source, tests, features, examples, changesets or website

`git diff "$PHASE_BASE"..HEAD -- 'packages/*/src/*' 'packages/*/test/*' features examples .changeset apps/website` exit 0, **460
added lines** (non-empty). `grep -nE '(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|\b(SEED|AX)-0[0-9]\b|103-0[0-9]|\b[Pp]hase 103\b|\bQD-103\b|\bplan 0[0-9]\b'`
over them: no output, grep exit 1. The ids the repository's own spec uses (ADR, INV, BEH, CCR) are allowed, as the codebase and
phase 102 already treat them; that reading is the plan's one flagged assumption for AX-08.

## Commit order (AX-06) and the rest of the tree

`git log --reverse --format='%h %s' "$PHASE_BASE"..HEAD`, filtered to the code-bearing kinds, in order:

```
472dfaf2 test(103-02): a seed is read by another subject and after its subject leaves
09097eac test(103-02): a provider shows a seed hydrated for another subject
b63cfc1b fix(103-04): a seed is read only by its own subject
d07d09fe test(103-05): every cell of the seed's standing, and a spent seed never comes back
0055d9d2 chore(103-05): mutate the seed's standing in the react gate
7ecd8d16 chore(103-07): patch changeset for a seed read only by its own subject
```

Both `test(103-02)` commits precede `fix(103-04): a seed is read only by its own subject`, and it is the only `packages/*/src`
commit. The failing text on the base is in `103-RED-EVIDENCE.md`. `git branch -a --contains HEAD` lists only the local
`audit-fixes` (no remote ref contains `HEAD`); this phase ran no `git push`, release, publish or merge. No path under
`.planning/milestones`, and neither `.planning/config.json` nor `.planning/state.json`, is in `git diff --name-only
"$PHASE_BASE"..HEAD` (the grep for them exits 1).

## Edge tally

The edge tally below is read from the plans. They carry 31 explicit `[edge ...]` lines (`grep -ohE '\[edge [A-Z]+-0[0-9] [a-z]+\]' 103-*-PLAN.md`, none repeated). One row
per requirement and category, with the 4 requirements the edge probe could not classify carried as flagged assumptions (their
`must_haves.truths` entries carry `status: flagged-assumption`): **35 rows: 31 answered by a named plan's truth and 4 flagged**.

| Requirement | Category | Plan | Where it is answered |
| ----------- | -------- | ---- | -------------------- |
| SEED-01 | unclassified (flagged) | 103-02 | the two defects are pinned by RED rows (a) and (b) that fail on the base (`103-RED-EVIDENCE.md`); that those rows cover "the two defects" is an assumption |
| SEED-02 | unclassified (flagged) | 103-04 | a same-id subject whose roles or attributes changed keeps the seed until its own first answer; narrowing that needs the seed to carry more than the id, which the payload withholds; that reading is an assumption |
| SEED-03 | adjacency | 103-05 | the table separates the seed's own id from a touching one, including an id differing only in case |
| SEED-03 | empty | 103-05 | with no seed the only move is an answer to `Spent`, silently; a subject `undefined` from mount stays `Unclaimed` |
| SEED-03 | ordering | 103-05 | the property holds over every order of observations; the X, then Y, then X sequence ends `Spent` |
| SEED-03 | concurrency | 103-05 | two registries over one atom set keep separate standings |
| SEED-04 | unclassified (flagged) | 103-06 | restating INV-QD-022 and BEH-QD-151 is taken to mean adding the read half and a dated note, keeping every existing sentence as history; that reading is an assumption |
| AX-01 | adjacency | 103-09 | `check:pr` is `check` minus only `pnpm mutation`; plan 103-08's Stryker close and floor measured `SeededQuestion.ts` and `SeedStanding.ts`, which that step would have reached |
| AX-01 | empty | 103-09 | the gate run below names each step, and their number equals `check`'s steps minus one |
| AX-01 | ordering | 103-09 | the gate runs last, on a tree with nothing but the never-staged planning files dirty |
| AX-02 | adjacency | 103-03 | each id written is one plan 103-01 reserved; the ADR's file number equals its Document ID (`pnpm spec:verify:strict`) |
| AX-02 | empty | 103-03 | no BEH is written in the decision plan; a reserved id the phase does not use is named `Unused`, never silent |
| AX-02 | encoding | 103-03 | ids are written in the register's own spelling, with no numbering placeholder |
| AX-02 | ordering | 103-03 | the ADR and the CCR row are committed before the phase's one `packages/*/src` commit |
| AX-03 | adjacency | 103-04 | ids compare with `===` on the id alone: a fresh subject object with the seed's id keeps the seed, any other id spends it |
| AX-03 | empty | 103-04 | a registry given no grant whose subject stays `undefined` reads the computed result and creates no grant node |
| AX-03 | encoding | 103-04 | ids compare as the branded strings with no case folding or normalisation, as `hydrate` does |
| AX-03 | ordering | 103-04 | within one build the subject is checked before the answer, so a synchronous answer for another subject is neither reported nor counted |
| AX-03 | concurrency | 103-04 | an answer settling after the subject changed is never compared with that subject's seed; the standing is per registry |
| AX-04 | adjacency | 103-09 | the structural scan above: the one `as` hit read as comment prose, never counted as code |
| AX-04 | empty | 103-09 | the scan's added-line files are non-empty (130 and 460 lines) and the pathspecs are the `/*` forms |
| AX-04 | encoding | 103-09 | the scans ran under `LC_ALL=C` with `grep -E` on literal ASCII tokens |
| AX-04 | ordering | 103-09 | no budget moved: the `--stat` of `scripts/check-house-style.mjs` and `AGENTS.md` is empty |
| AX-05 | boundary | 103-08 | `103-mutation.mjs compare` passes a score equal to its base and fails one below it; `floor` passes 0 open and fails 1 |
| AX-05 | precision | 103-08 | scores are compared as computed from Stryker's JSON with the formula kept from phase 102; a drop of 0.01 fails |
| AX-05 | concurrency | 103-08 | Stryker ran alone, the close and the floor one after the other, with `packages/` clean before and after |
| AX-06 | adjacency | 103-02 | the kept same-id row passes on the base and after; every RED row uses a different id |
| AX-06 | empty | 103-02 | the red window refuses a report that selected no tests or failed to load a file |
| AX-06 | encoding | 103-02 | every row builds subjects with `makeSubject({ id })` and seeds with `makeSubjectId`, so the id compared is the branded string |
| AX-06 | ordering | 103-02 | both RED commits precede the phase's `packages/*/src` commit (the commit order above) |
| AX-07 | adjacency | 103-07 | one changeset, for `@qadi/react` only; the other unreleased changesets are untouched |
| AX-07 | empty | 103-07 | no export added or removed: `spec/overview.md` and `packages/react/src/index.ts` unchanged (the `--stat` above) |
| AX-07 | encoding | 103-07 | the changeset's front matter is the one line `"@qadi/react": patch`, spelt as the existing changesets spell it |
| AX-07 | ordering | 103-07 | the changeset is not versioned here: no `changeset version` or publish ran |
| AX-08 | unclassified (flagged) | 103-09 | the AX-08 scan above; spec ids (ADR, INV, BEH, CCR) are taken as allowed |

## The merge gate

Precondition: `git status --porcelain` showed only ` M .planning/config.json` and `?? .planning/state.json` (never staged), and no
vitest or Stryker process was running (`pgrep` empty). The tree was at `c2d151b9` (`docs(103-09): the close scans`), the last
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
 Test Files  311 passed (311)
      Tests  7648 passed (7648)
Statements   : 99.69% ( 8091/8116 )
Branches     : 98.85% ( 3468/3508 )
Functions    : 99.62% ( 3159/3171 )
Lines        : 99.84% ( 7142/7153 )
 core/src          |   99.66 |    98.63 |   99.78 |    99.9
 react/src         |   99.55 |    99.09 |   98.71 |   99.51
```

`pnpm test:bdd`: 34 files, 570 tests passed. `pnpm test:tstyche` ran both passes (83 files each). Core is above its 95% threshold
and every other package above 90% (the thresholds are enforced in config, so a shortfall would have failed step 5). Mutation was
not run by `check:pr`; the phase's own Stryker close and floor (`103-mutation-close.json`, `103-mutation-floor.json`, plan 103-08)
measured `SeededQuestion.ts` and `SeedStanding.ts`, which that step would have reached.

## Verdict

The phase closes with clean scans and a green merge gate. No finding: no code hit in the structural scan, no expectation moved
beyond the one the owner approved, no budget, lockfile or public surface moved. Nothing was pushed, released, published or merged.
