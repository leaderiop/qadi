# Phase 103 gap close record

gap_base: 9f8c6ad03f39ac4e620a2c48812a73b37946d45f (read from `103-mutation-gap-base.json`, non-empty)
head at scan: 873620fb (`docs(103-15): the CCR row and the ADR record the gap's close`), 19 commits after the gap base

This is the gap's own record, as `103-CLOSE.md` is the phase's. `103-CLOSE.md` is not touched (its `git diff --stat` from the gap base is
empty, below). Scratch files (the diffs and their added or removed lines) live in the session scratchpad, not in the repo. Every scan ran
under `LC_ALL=C`, with `grep -E` on literal ASCII tokens, in a shell that first set `GAP_BASE` and refused an empty value:

```
GAP_BASE=$(node -p 'require("./.planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-gap-base.json").gap_base') && : "${GAP_BASE:?}"
```

The owner's decision of 2026-11-28, "Make it literal", is what the gap implements: a seed is spent by every subject its registry has held,
whether or not its question was read at the time.

## The structural scan (added lines of the source diff)

`git diff "$GAP_BASE"..HEAD -- 'packages/*/src/*'` exit 0, kept the lines starting `+` and not `+++`: **191 added lines** (non-empty, so
the scan cannot pass vacuously; the pathspec is the `/*` form). One `grep -nE` per construct, every hit read:

| Construct | Pattern | Result |
| --------- | ------- | ------ |
| `switch (` | `switch \(` | none |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | none |
| an `as` cast | `\bas [A-Za-z{(]` | 8 hits, none a cast: lines 18, 129, 130, 131, 132 are namespace imports (`import * as Match`, `import * as Equivalence`, `import * as Option`, `import * as Atom`, `import type * as AtomRegistry`); lines 21, 161, 169 are doc or line comments ("as far as a seed is concerned", "as a real change", "as a change either"). The wider `\bas\b` finds the same eight lines and nothing else, so there is no `as` assertion among the added lines. |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` | none |
| `any` | `\bany\b` | 2 hits, both comments: line 160 ("treats *any* referentially") and line 177 ("before any gate reads it"). No `any` type. |
| `async` / `await` | `\basync\b\|\bawait\b` | none |
| `console.` | `console[.]` | none |
| the process environment object | `process[.]env` | none |
| ambient time | `Date[.]now\|new Date\(\|performance[.]now` | none |
| `Record<string, unknown>` | `Record<string, unknown>` | none |
| `Stryker disable` | `Stryker disable` | none |
| a module-scope `let` or `var` | `^\+(export )?(let\|var) ` (column 0) | none |
| any `let` or `var` | `^\+\s*(export )?(let\|var) ` | none |
| a Node built-in or global | `node:\|require\(\|from "(fs\|path\|os\|crypto\|util\|child_process\|buffer\|stream\|events)"\|\bBuffer\b\|__dirname\|__filename\|\bprocess\.\|\bsetImmediate\b\|\bglobal\.\|globalThis\.process` | none |

Every hit is a namespace import or English prose in a comment, recorded as such and not counted as code. No hit is a finding.

## Changed source paths

```
$ git diff --name-status "$GAP_BASE"..HEAD -- 'packages/*/src/*'
M	packages/react/src/QadiAtoms.ts
M	packages/react/src/RegistryOwner.ts
M	packages/react/src/SeedStanding.ts
M	packages/react/src/SeededQuestion.ts
A	packages/react/src/SubjectAtom.ts
```

Exactly the five paths the plan names, all in `@qadi/react`: `QadiAtoms.ts` (builds its subject atom with `makeSubjectAtom()`),
`RegistryOwner.ts` (comments only), `SeedStanding.ts` (additions), `SeededQuestion.ts` (`read` consults the record) and `SubjectAtom.ts`
(new, out of the barrel). The non-planning paths outside `packages/*/src` that the gap changed:

```
$ git diff --name-only "$GAP_BASE"..HEAD | grep -v '^\.planning/'
.changeset/react-seed-read-only-by-its-own-subject.md
apps/website/src/content/docs/docs/packages/react/hydration.md
packages/react/src/QadiAtoms.ts
packages/react/src/RegistryOwner.ts
packages/react/src/SeedStanding.ts
packages/react/src/SeededQuestion.ts
packages/react/src/SubjectAtom.ts
packages/react/test/QadiAtoms.test.ts
packages/react/test/QadiProvider.seed.test.tsx
packages/react/test/RegistryOwner.test.ts
packages/react/test/SeedStanding.test.ts
packages/react/test/SeededQuestion.test.ts
packages/react/test/SubjectAtom.test.ts
spec/README.md
spec/behaviors/09-react.md
spec/behaviors/19-hydration.md
spec/decisions/199-a-providers-registry-lifetime-has-a-react-free-owner.md
spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
spec/invariants.md
spec/traceability.md
stryker.react.mjs
```

## The expectation scan (removed lines of the test diff)

`git diff "$GAP_BASE"..HEAD -- 'packages/*/test/*'` exit 0; test paths: `M QadiAtoms.test.ts`, `M QadiProvider.seed.test.tsx`,
`M RegistryOwner.test.ts`, `M SeedStanding.test.ts`, `M SeededQuestion.test.ts`, `A SubjectAtom.test.ts`. Removed lines (`^-` without
`^---`): **12**, non-empty, every one read:

| Removed line | File | Reading |
| ------------ | ---- | ------- |
| `describe("a seed's standing is stepped when its question is read, not when its subject changes (ADR-QD-217)", () => {` | `SeededQuestion.test.ts` | A title, retitled to the literal rule (plan 103-11): "a seed is spent by every subject its registry has held, whether or not its question was read at the time". The owner's approval of 2026-11-28 covers it. |
| `it.live("a subject change made and undone while nothing reads the question is not seen: its own seed covers again", () =>` | `SeededQuestion.test.ts` | The title of the one row the owner flipped ("Make it literal"), retitled "... spends the seed". |
| `assert.strictEqual(decisionIn(registry, q), seedForX);` | `SeededQuestion.test.ts` | **The one owner-approved assertion** of the gap: the flipped row's last assertion, now `assert.isUndefined(decisionIn(registry, q));`. |
| `const subject = Atom.make<AuthSubject \| undefined>(undefined).pipe(Atom.keepAlive);` (2 lines) | `SeededQuestion.test.ts` | The two helpers `questionOf` and `pendingQuestionOf` (plan 103-12): each built a plain kept-alive atom and now builds `makeSubjectAtom()` and passes `heldIn`. Setup, not an assertion. |
| `import type { AuthSubject } from "@qadi/core";` | `SeededQuestion.test.ts` | The type import the two helpers no longer need (plan 103-12). |
| `import type { SeedStanding } from "../src/SeedStanding.ts";` and `import { stepSeed } from "../src/SeedStanding.ts";` | `SeedStanding.test.ts` | Import lines extended to name the added exports (plan 103-13); both names are still imported. No assertion. |
| `// render. \`subjectsEqual\` (\`QadiAtoms.ts\`) gives the \`subject\` atom` | `QadiAtoms.test.ts` | A comment line (plan 103-12) that named the equality's old home; the equality is now `subjectEquivalence` lifted over `Option` in `SubjectAtom.ts`. |
| the three comment lines starting `// A commit writes the subject without reading it first.` | `RegistryOwner.test.ts` | A comment (plan 103-12) that now names where the subject is recorded. No assertion. |

No other assertion was removed or changed in an existing test. `QadiProvider.seed.test.tsx` has no removed line: it only gained rows.
The liveness array of plan 04 is untouched (it is not among the removed lines). No finding.

## Budgets, lockfile and public surface

```
$ git diff --stat "$GAP_BASE"..HEAD -- scripts/check-house-style.mjs AGENTS.md pnpm-lock.yaml packages/react/src/index.ts spec/overview.md
$
```

Empty, exit 0. `scripts/check-house-style.mjs` and `AGENTS.md` are unchanged, so `DECISION_READ_BUDGET`, `MODULE_STATE_BUDGET` and
`SWITCH_BUDGET` did not move and no budget changed without its table. `pnpm-lock.yaml` is unchanged: no package was installed or upgraded.
`packages/react/src/index.ts` and `spec/overview.md` are unchanged: no public name was added or removed (`SubjectAtom.ts` is out of the
barrel).

```
$ git diff --stat "$GAP_BASE"..HEAD -- .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-CLOSE.md
$
```

Empty: the phase's own close record stays as it was written.

## The changeset

```
$ git diff --name-only --diff-filter=A "$GAP_BASE"..HEAD -- .changeset
$
```

Empty: no changeset was added in the gap. The one the phase added is modified (it states the literal rule), and its front matter is still
the one line `"@qadi/react": patch`.

## AX-08: no decision, requirement, plan or phase id in shipped source, tests, features, examples, changesets or website

`git diff "$GAP_BASE"..HEAD -- 'packages/*/src/*' 'packages/*/test/*' features examples .changeset apps/website` exit 0, **661 added
lines** (non-empty). `grep -nE '(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|\b(SEED|AX)-0[0-9]\b|103-[01][0-9]|\b[Pp]hase 103\b|\bQD-103\b|\bplan 1[0-5]\b'`
over them: no output, grep exit 1. The ids the repository's own spec uses (ADR, INV, BEH, CCR) are allowed, as the codebase and the
phase's own close already treat them.

## Commit order (AX-06), remote and the rest of the tree

`git log --reverse --format='%h %s' "$GAP_BASE"..HEAD`, the code-bearing kinds in order:

```
d97f08c2 test(103-10): the gap's mutation commands and the base of QadiAtoms.ts
6ea3665f test(103-11): a seed is spent by every subject its registry has held
0fb7ae01 test(103-11): a provider never shows a seed again once its subject changed, gate or no gate
1cd0ad93 fix(103-12): a seed is spent by every subject its registry has held
c6278664 test(103-13): the record's fold and the subject atom, row by row
047cc293 test(103-13): SubjectAtom.ts joins the react mutation gate
aff88980 test(103-13): the gap's mutation close and floor
```

Both `test(103-11)` commits precede `fix(103-12): a seed is spent by every subject its registry has held`, and the ADR amendment
(`216cffe6`, plan 103-10) precedes both. `git branch -r --contains HEAD` prints nothing (exit 0) and `git branch -a --contains HEAD` lists
only the local `audit-fixes`: no remote ref contains `HEAD`; the gap ran no `git push`, release, publish or merge. No path under
`.planning/milestones`, and neither `.planning/config.json` nor `.planning/state.json`, is in `git diff --name-only "$GAP_BASE"..HEAD`
(the grep for them exits 1).

## Mutation (from plan 103-13's records)

| File | Score | Killed | Timeout | Survived | No coverage | Ignored | Against |
| ---- | ----- | ------ | ------- | -------- | ----------- | ------- | ------- |
| `SeededQuestion.ts` | 93.55 | 58 | 0 | 4 | 0 | 2 | phase close 93.55 (a tie); the 4 survivors are on lines 179 (x2), 78 and 200, none a gap line |
| `QadiAtoms.ts` | 100 | 25 | 0 | 0 | 0 | 0 | gap base 89.47 (34 killed, 4 survived, 1 ignored) |
| `SeedStanding.ts` | 100 | 61 | 0 | 0 | 0 | 25 | floor of zero open mutants |
| `SubjectAtom.ts` | 100 | 13 | 0 | 0 | 0 | 0 | floor of zero open mutants |

## The gap's edge tally

The gap's edge tally is read from plans 103-10 to 103-15. They carry 16 explicit `[edge ...]` and flagged lines
(`grep -ohE '\[edge [A-Z]+-0[0-9] [a-z]+\]' 103-1[0-5]-PLAN.md`, plus the one flagged assumption of plan 103-12). One row per requirement
and category: **16 rows: 15 answered by a named plan's truth and 1 flagged**. Each row starts `| GAP-` so the rows never read as the
phase tally's.

| Row | Category | Plan | Where it is answered |
| --- | -------- | ---- | -------------------- |
| GAP-AX-05 | boundary | 103-10 | the gap base is a measurement, not a gate: `QadiAtoms.ts` was recorded at 89.47 with its Stryker report written; `record gap-base` refuses only a report that lacks `QadiAtoms.ts` or holds another file |
| GAP-AX-02 | ordering | 103-10 | the ADR amendment (`216cffe6`) landed before any code of the gap: the rule the red rows and the fix follow was stated first |
| GAP-AX-06 | adjacency | 103-11 | each red row fails at the assertion its title states (the nine failing texts are in `103-11-SUMMARY.md`), and the two kept rows pass on the base |
| GAP-AX-06 | ordering | 103-11 | `git log` above: both `test(103-11)` commits precede `fix(103-12)` |
| GAP-AX-03 | adjacency | 103-12 | a fresh subject object with the seed's id, and `undefined` then the seed's id, keep the seed (the two kept rows); an id differing only in case is another subject (rows of plan 103-13) |
| GAP-AX-03 | empty | 103-12 | a registry given no grant reads the computed result and the record creates no grant node; a question with no seed is stepped by the table alone |
| GAP-AX-03 | ordering | 103-12 | within one build the subject is read, then the record, then the answer; a recycle keeps the record because it lives outside the registry's nodes |
| GAP-AX-03 | concurrency | 103-12 | two registries over one atom set keep two records, and two atom sets over one registry keep two (`SubjectAtom.test.ts`) |
| GAP-SEED-02 | residual (flagged) | 103-12 | a subject a registry was built with that nothing reads or writes before a `reset` is never recorded; no provider takes this path, because every provider commit writes the subject; stated in ADR-QD-217, not pinned, a flagged assumption |
| GAP-AX-05 | boundary | 103-13 | `compare gap` passed `SeededQuestion.ts` at a tie (93.55 against 93.55) and `QadiAtoms.ts` above its base; `floor gap` passed with 74 killed and none open |
| GAP-AX-05 | concurrency | 103-13 | the Stryker runs ran one at a time, with no vitest, bench or other Stryker process running |
| GAP-SEED-03 | encoding | 103-13 | `holdSubject(One x, x, X)` is `Changed` and `spendsSeed(One X, x)` is true: an id differing only in case is another subject |
| GAP-AX-07 | ordering | 103-14 | the docs changed after the code and its tests (plans 103-12, 103-13), so every Source and Tests name they cite existed when the gates read them |
| GAP-AX-08 | adjacency | 103-14 | spec ids are allowed in the changeset and the website; the AX-08 scan above finds no decision, requirement, plan or phase id in 661 added lines |
| GAP-AX-01 | ordering | 103-15 | the gate section below ran after every other commit of the gap, on a tree whose only dirty paths were the never-staged planning files |
| GAP-AX-04 | empty | 103-15 | the scans refused an empty diff: the added-line files hold 191 and 661 lines and the removed-line file 12, and the pathspecs are the `/*` forms |

## Verdict of the scans

No finding: no code hit in the structural scan, no expectation moved beyond the one the owner approved ("Make it literal"), no budget,
lockfile or public surface moved, and the changed source paths are exactly the five named. Nothing was pushed, released, published or
merged.

## The merge gate

Precondition: `git status --porcelain` showed only ` M .planning/config.json` and `?? .planning/state.json` (never staged), and no vitest,
bench or Stryker process was running (`pgrep` empty). The tree was at `ee317a11` (`docs(103-15): the gap close scans`), the last commit of
the gap's code, specs and records, so the gate ran after every other commit of the gap.

**A first run failed and is recorded as it was.** `pnpm check:pr < /dev/null` at the same `ee317a11` stopped at step 5, `pnpm coverage`,
with one test out of 7722: `packages/predicate-sql/test/EngineAgreement.test.ts`, "policies with a deny row that cannot be established
agree with evaluate", `Error: Test timed out in 30000ms`. The machine's load average was 68 at the time (an unrelated `rustc` build and the
Spotlight indexer were running); the gap did not touch `packages/predicate-sql` (`git diff --stat "$GAP_BASE"..HEAD -- packages/predicate-sql`
is empty). The same file run alone passed in 3.7 s (`13 passed`). No test, budget or gate was edited; the gate was run again, unchanged.

```
$ pnpm check:pr < /dev/null
...
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
GATE_EXIT=0
```

**Exit code 0** (second run). `pnpm check` has 19 steps and `check:pr` ran 18, so the count equals `check`'s steps minus one, and the one
skipped is `pnpm mutation`, as `scripts/run-check.mjs` requires; the gap's files were measured with `stryker.react.mjs` by plan 103-13
(the table above). The steps, in order:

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

Test and coverage lines (the `pnpm coverage` step):

```
 Test Files  312 passed (312)
      Tests  7722 passed (7722)
Statements   : 99.69% ( 8133/8158 )
Branches     : 98.86% ( 3480/3520 )
Functions    : 99.62% ( 3177/3189 )
Lines        : 99.84% ( 7178/7189 )
 core/src          |   99.66 |    98.63 |   99.78 |    99.9
 react/src         |   99.57 |    99.13 |    98.8  |   99.53
```

`pnpm test:bdd`: 34 files, 570 tests passed. `pnpm example`: 7 files, 43 tests passed. `pnpm test:tstyche` ran both passes (83 files
each). `@qadi/react` is above its 90% threshold, core above its 95% and every other package above 90% (the thresholds are enforced in
config, so a shortfall would have failed step 5).

Tail of the output:

```
[run-check 18/18] pnpm surface:self-test

> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Verdict

The gap closes with clean scans and a green merge gate (exit 0). No finding: no code hit in the structural scan, no expectation moved
beyond the one the owner approved ("Make it literal"), no budget, lockfile or public surface moved. Nothing was pushed, released,
published or merged.
