# Phase 111 RED evidence

phase_base: fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f

`git diff fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f -- packages` is empty: every base below was taken on the unchanged tree, before any
file under `packages/` moved. `node --version` printed `v26.13.0`.

## Base suites

Every command ran from the repository root with stdin closed, alone (no other vitest, Stryker or bench process of this repo running),
on `phase_base`.

| Command | Result |
| ------- | ------ |
| `pnpm exec vitest run --project core --reporter=json --outputFile=reports/111-base.json` | exit 0; 98 files, 3994 passed, 0 failed |
| `pnpm exec vitest run --project devtools packages/devtools/test/model/Remedies.test.ts` | exit 0; 1 file, 80 passed |
| `pnpm test:tstyche` | exit 0; both passes (rule off, rule on); 92 files, 510 passed, 2 skipped (the deliberate blocks of `FloatingEffectPins.tst.ts`) |
| `pnpm test:bdd` | exit 0; 34 files, 570 passed |
| `pnpm typecheck` | exit 0 |

The passing counts of the seven core test files this phase reads or edits, read from `reports/111-base.json`:

| File | Passing tests |
| ---- | ------------- |
| `packages/core/test/LeafVerdict.test.ts` | 15 |
| `packages/core/test/LeafNeeds.test.ts` | 25 |
| `packages/core/test/UndeterminedDeny.test.ts` | 146 |
| `packages/core/test/LeafMatrix.test.ts` | 5 |
| `packages/core/test/LeafRowAgreement.test.ts` | 7 |
| `packages/core/test/FixtureJudgementLeaf.test.ts` | 4 |
| `packages/core/test/Predicate.test.ts` | 123 |

The 15 titles of `LeafVerdict.test.ts` (the cells OA-1 moves into the golden before the file is retired), all passing at the base:

1. every leaf's answer through evaluate HasActed and HasNotActed scope Resource: the polarity's own answer allows, Unknown denies, the opposite denies
2. every leaf's answer through evaluate HasActed and HasNotActed scope Any: the same cells, with no resource in the request
3. every leaf's answer through evaluate HasRelationship Related allows; Unrelated and Unknown deny with distinct reasons
4. every leaf's answer through evaluate HasCustom true allows, false denies naming the predicate
5. every leaf's answer through evaluate HasSignature a matching signature allows; none on file and none matching are distinct denials
6. every leaf's answer through evaluate HasRole, HasPermission and HasAction role and permission: held allows, a subject with none denies
7. every leaf's answer through evaluate HasRole, HasPermission and HasAction action: the request's own verb allows, another denies naming both
8. every leaf's answer through evaluate HasAttribute and HasResourceAttribute subject side: Held, NotHeld, a Neq NotHeld, ValueAbsent, ReferenceAbsent and Incomparable
9. every leaf's answer through evaluate HasAttribute and HasResourceAttribute resource side: the same five verdicts and a Neq NotHeld
10. every leaf that folds, through toPredicate role and permission fold to the same answer evaluate gives
11. every leaf that folds, through toPredicate action folds against the request's action
12. every leaf that folds, through toPredicate a subject attribute folds True only for Held
13. every leaf that folds, through toPredicate scope Any history folds True exactly when the answer is the polarity's own
14. every leaf that folds, through toPredicate a leaf keyed by the row or by an external lookup is refused with its reason
15. every leaf that folds, through toPredicate a resource attribute compiles to a row filter that admits the rows evaluate allows

## Mutation base

Invocation (identical at base and close): `pnpm exec stryker run stryker.config.mjs --mutate packages/core/src/Walk.ts,packages/core/src/Predicate.ts,packages/core/src/LeafNeeds.ts,packages/core/src/PortAccess.ts,packages/core/src/Compare.ts < /dev/null`
(exit 0, overall score 98.34, 2 minutes 26 seconds, no `--ignorePatterns` needed). Record: `111-mutation-base.json`.

| File | Score | Open | Ignored |
| ---- | ----- | ---- | ------- |
| `packages/core/src/Walk.ts` | 95.73 | 15 | 30 |
| `packages/core/src/Predicate.ts` | 100 | 0 | 26 |
| `packages/core/src/LeafNeeds.ts` | 100 | 0 | 23 |
| `packages/core/src/PortAccess.ts` | 100 | 0 | 31 |
| `packages/core/src/Compare.ts` | 100 | 0 | 16 |

## Coverage base

Invocation: `pnpm exec vitest run packages/core/ --coverage.enabled --coverage.include='packages/core/src/**' --coverage.exclude=packages/core/src/index.ts --coverage.reporter=json-summary --coverage.reportsDirectory=reports/111-coverage-base < /dev/null`
(exit 0, 98 files, 3994 passed). Record: `111-coverage-base.json`.

| File | Lines | Branches | Functions | Statements |
| ---- | ----- | -------- | --------- | ---------- |
| `packages/core/src/Walk.ts` | 100 | 97.82 | 100 | 100 |
| `packages/core/src/Predicate.ts` | 100 | 100 | 100 | 100 |
| `packages/core/src/LeafNeeds.ts` | 100 | 100 | 100 | 100 |
| `packages/core/src/PortAccess.ts` | 100 | 100 | 100 | 100 |
| `packages/core/src/Compare.ts` | 100 | 100 | 100 | 100 |
| core total | 99.9 | 98.69 | 99.79 | 99.67 |

## Surface base

`node scripts/surface-diff.mjs snapshot <phase dir>/111-surface-base.json --phase-base fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f`
after `pnpm build`: 954 exports over 10 entry points of 9 packages (`@qadi/audit`, `@qadi/core`, `@qadi/devtools` with
`@qadi/devtools/react`, `@qadi/http`, `@qadi/predicate-prisma`, `@qadi/predicate-sql`, `@qadi/promise`, `@qadi/react`,
`@qadi/testing`). The public `isHeld` is in the record. Record: `111-surface-base.json`.

## Bench gate (fixed before any timing)

Written and committed before the first timing of this phase, the A/A run included.

- Bench file: `packages/core/bench/Evaluate.bench.ts`.
- Invocation, the one inside `111-ab.sh`, identical for every arm and every round:
  `pnpm exec vitest bench --run --reporter=json --outputFile=<out>/<arm>-<i>.json packages/core/bench/Evaluate.bench.ts`.
- Three rounds per arm, interleaved by `111-ab.sh` (head, patched, head, patched, head, patched), one bench alone on the host: the
  script refuses to start while a vitest bench or a Stryker run is running, and no other vitest, Stryker or bench process of this
  repo runs beside it.
- Per workload the decision statistic is the median of the per-run minima (`latency.min`) of each arm.
- A workload is slower only when the candidate's delta is strictly greater than max(10%, the base arm's spread of its per-run
  minima), the spread being (max - min) / median of the base arm's three minima (`Math.max(0.1, rSpread)` in `111-analyze.mjs`).
- The gate passes only when no workload is slower, read as the last line `# gate: pass` of `analysis.tsv`. The analyzer exits 0
  whatever the gate says.
- The workloads `111-analyze.mjs` requires (it refuses a run set that lacks one): both `leaf-heavy` workloads, both `scoped-heavy`
  workloads, `custom-heavy`, `acted-heavy`, `translate` and `attribute-hit`, each as `evaluate :: <bench name>`; every other
  workload of the file is still compared and gated.
- At the close the phase head is the candidate arm; the reverse patch `git diff HEAD "$PB" -- packages/core/src` (with `PB` the
  `phase_base` above) makes the base arm, applied and reversed by `111-ab.sh` around each base run.
- A failing gate is reported, not argued; the gate is not changed after a timing.
- The analyzer's `--self-test` prints `self-test: 4 passed`; its second case, "+15% with a 5% reference spread fails", is the
  gate's shown failure.

Recorded invocation for plan 111-12, to repeat unchanged. The unpatched arm is the phase head (the candidate) and the patched arm is
the base, made by the reverse patch `git diff HEAD "$PB" -- packages/core/src > reports/111-bench-reverse.patch`:
`bash .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-ab.sh reports/111-bench-reverse.patch reports/111-bench-close 3 head base`,
then `node .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-analyze.mjs reports/111-bench-close base head`
(reference arm `base`, candidate arm `head`). The A/A below ran the same way with the labels `base` (unpatched) and `noop` (the
comment-only patch).

## Bench base (A/A)

Run alone on the unchanged tree: `bash .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-ab.sh .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-bench-noop.patch reports/111-bench-base 3 base noop < /dev/null`
(the patch appends one comment line to `Walk.ts`; exit 0, `packages/core/src` clean afterwards), then
`node .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-analyze.mjs reports/111-bench-base base noop < /dev/null`.

`meta.txt`: head `3be80ccba7a5de4ee261587c6db21616c812ff55`, patch sha256 `4ac0883d18a47ba3e44fe7319424c6b3df549b0f258b8ed12d7b3eb7f5880c5b`,
head label `base`, patched label `noop`, 3 rounds, node v26.13.0, cpu Apple M3 Pro, start 2026-12-02T02:55:05Z.

The base arm's median of per-run minima and its spread, per required workload (all `evaluate :: <name>`), with the noop arm's delta:

| Workload | Base median min (ns) | Base spread | Noop delta | Verdict |
| -------- | -------------------- | ----------- | ---------- | ------- |
| leaf-heavy, matchers reference action and resource | 10791 | 5.4% | 0.8% | ok |
| leaf-heavy, matchers reference neither | 11333 | 5.1% | -2.9% | ok |
| scoped-heavy, resource-scoped port leaves, id present | 78250 | 2.9% | -5.4% | ok |
| scoped-heavy, Any-scoped port leaves | 64958 | 3.3% | -4.5% | ok |
| custom-heavy, HasCustom leaves | 47917 | 1.8% | -4.2% | ok |
| acted-heavy, both polarities, Resource and Any | 67042 | 0.8% | -3.6% | ok |
| translate, an attribute miss and 4 Any-scoped acted leaves | 44500 | 3.9% | -6.0% | ok |
| attribute-hit, HasAttribute leaves the subject carries | 16875 | 5.4% | -3.7% | ok |

Last five lines of `analysis.tsv`:

```
# workloads: 44
# slower: 0
# geomean_d_min_pct: -1.73
# worst_d_min: 8.2 evaluate :: wide — allOf of 8
# gate: pass
```

The A/A printed `# gate: pass`: the host is quieter than the band, so no rerun was needed. These are the base numbers ADR-QD-163's
re-measure clause starts from.

Plans 111-02 to 111-08 append their evidence below.

## Plan 02: the golden

`packages/core/test/LeafJudgement.characterisation.test.ts` was added by `6a5bce1a` (`test(111-02): pin every leaf's decision, mark and fold on the base`)
and gained three rows in `323d4d8f` (`test(111-02): pin the open and the empty row of a resource attribute's fold`), both on the phase base:
`git diff --quiet fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f HEAD -- packages/core/src` exited 0 at each commit and again when the scratches below
had been reverted, so `git diff "$PB" -- packages/core/src` was empty whenever the golden ran.

Green on the base: `pnpm exec vitest run --project core packages/core/test/LeafJudgement.characterisation.test.ts < /dev/null --reporter=json --outputFile=reports/111-golden-base.json` printed 65 passed, 0 failed (`reports/111-golden-base.json`,
untracked). The golden's imports are `@effect/vitest`, `effect/Effect`, `effect/Result`, `../src/index.ts` and `./helpers.ts` only; no port error is
built with `new` (each failure row is `scriptedPort(<port>, () => PortReply.fail("down"))`); `pnpm typecheck` exit 0 and
`node scripts/check-house-style.mjs` clean (683 files) with the golden in place.

Each row builds its own subject, request, options and layer (the table calls the port factories per row) and the adapter reads nothing a row wrote.
The mark is read as `Object.hasOwn(trace, "undetermined")` plus the value `true`: a key present with any other value reads `other` and no row
expects it. The not-fold column is what tells two outcomes that fold alike apart: `HasAttribute/NotHeld` (established) folds to `False` and its
negation to `True`, `HasAttribute/ReferenceAbsent` (undetermined) folds to `False` and its negation to `False`, and the same pair holds for
`HasActed/Any/NotActed` against `HasActed/Any/Unknown`, `HasNotActed/Any/Acted` against `HasNotActed/Any/Unknown`, and the resource-attribute
`ValueAbsent` against `ReferenceAbsent`. The empty and single inputs are rows: a subject with none (`HasRole/not held`, `HasPermission/not held`),
an empty signature list (`HasSignature/none on file`), no resource id (`MissingResourceId` for `HasRelationship`, `HasActed`, `HasNotActed`,
`HasSignature`), no action (`MissingAction` for `HasAction`, `HasAttribute`, `HasResourceAttribute`) and no resource (`MissingResource`).

### Scratch (i): the mark dropped

File edited: `packages/core/src/Walk.ts`. Command: `pnpm exec vitest run --project core packages/core/test/LeafJudgement.characterisation.test.ts < /dev/null`. Exit 1, in `evaluateHasRelationship` the `denyFor("HasRelationship", outcome, …)` call became `deny("HasRelationship", …)`; 64 passed, 1 failed.

Failing rows:

- `HasRelationship/Unknown: denies, marked undetermined; is refused by toPredicate`: `AssertionError: HasRelationship/Unknown: evaluate: expected { _tag: 'Denies', …(4) } to deeply equal { _tag: 'Denies', …(4) }` (the mark column: `true` expected, `absent` read)

Undone with `git checkout -- packages/core/src/Walk.ts`; `git status --porcelain -- packages` printed nothing afterwards: reverted.

### Scratch (ii): an open fold established

File edited: `packages/core/src/Predicate.ts`. Command: `pnpm exec vitest run --project core packages/core/test/LeafJudgement.characterisation.test.ts < /dev/null`. Exit 1, `answered` became `established(constant(isHeld(outcome)))` for every outcome; 60 passed, 5 failed.

Failing rows:

- `HasAttribute/ReferenceAbsent`, `HasAttribute/Incomparable`, `HasAttribute/a composite matcher carries its inner open answer out`, `HasActed/Any/Unknown`, `HasNotActed/Any/Unknown` (each `...: negation's fold: expected { _tag: 'Folds', …(1) } to deeply equal { _tag: 'Folds', …(1) }`: `False` expected, `True` read)

Undone with `git checkout -- packages/core/src/Predicate.ts`; `git status --porcelain -- packages` printed nothing afterwards: reverted.

### Scratch (iii): a sentence changed

File edited: `packages/core/src/Walk.ts`. Command: `pnpm exec vitest run --project core packages/core/test/LeafJudgement.characterisation.test.ts < /dev/null`. Exit 1, `ACTED_DENIAL.Unknown` read `no history is on hand for '${{event}}'` instead of `is available`; 61 passed, 4 failed.

Failing rows:

- `HasActed/Resource/Unknown`, `HasNotActed/Resource/Unknown`, `HasActed/Any/Unknown`, `HasNotActed/Any/Unknown` (each `...: evaluate: expected { _tag: 'Denies', …(4) } to deeply equal { _tag: 'Denies', …(4) }`: the reason and trace reason)

Undone with `git checkout -- packages/core/src/Walk.ts`; `git status --porcelain -- packages` printed nothing afterwards: reverted.

### Scratch (iv): an absence check skipped

File edited: `packages/core/src/Walk.ts`. Command: `pnpm exec vitest run --project core packages/core/test/LeafJudgement.characterisation.test.ts < /dev/null`. Exit 1, the two `absenceOf` lines of `evaluateNode`'s `HasAction` case were removed; 64 passed, 1 failed.

Failing rows:

- `HasAction/no action: fails with MissingAction; fails toPredicate with MissingAction`: `AssertionError: HasAction/no action: evaluate: expected { _tag: 'Denies', …(4) } to deeply equal { _tag: 'Fails', failure: { …(2) } }`

Undone with `git checkout -- packages/core/src/Walk.ts`; `git status --porcelain -- packages` printed nothing afterwards: reverted.

### Scratch (v): a port failure turned into a denial

File edited: `packages/core/src/Walk.ts`. Command: `pnpm exec vitest run --project core packages/core/test/LeafJudgement.characterisation.test.ts < /dev/null`. Exit 1, `evaluateHasCustom` caught `CustomPredicateError` with `Effect.catchTag` and answered the denial; 64 passed, 1 failed.

Failing rows:

- `HasCustom/the registry fails: fails with CustomPredicateError; is refused by toPredicate`: `AssertionError: HasCustom/the registry fails: evaluate: expected { _tag: 'Denies', …(4) } to deeply equal { _tag: 'Fails', failure: { …(3) } }`

Undone with `git checkout -- packages/core/src/Walk.ts`; `git status --porcelain -- packages` printed nothing afterwards: reverted.

Every scratch failed with an assertion failure on named rows, not a type, collection or setup error. After the fifth, the golden ran green again
on the restored tree (65 passed, 0 failed), `git status --porcelain -- packages` printed nothing, and `git diff --quiet fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f -- packages/core/src` exited 0.

### OA-1 mapping

Every one of the 15 tests of `LeafVerdict.test.ts` (titles as recorded under Base suites, describe path first) has each cell label it asserts in a golden
row of the same `cell` with the same literal: the extraction of the 63 `expectAllow`/`expectDeny`/`expectFold`/`expectRefusal` calls finds 63 cell labels
and 33 reason strings, 96 in all, and all 96 occur verbatim in the golden (the golden's rows hold each literal reason as `denies(..., "<reason>")` or
`refused(..., "<reason>")`). Tests 10 to 13 map to the same rows as tests 6 to 9 and 2: one row carries the evaluate and the fold column of a cell.
Test 14's refusals are the `refused(...)` column of every row of that leaf, and test 15's row filter is the `admits` column of three rows. `LeafVerdict.test.ts`
is not deleted in this plan.

| # | `LeafVerdict.test.ts` test | Cells it asserts | Golden rows holding them |
| - | ------------------------- | ---------------- | ------------------------ |
| 1 | every leaf's answer through evaluate HasActed and HasNotActed scope Resource: the polarity's own answer allows, Unknown denies, the opposite denies | HasActed/Resource/Acted; HasActed/Resource/NotActed; HasActed/Resource/Unknown; HasNotActed/Resource/NotActed; HasNotActed/Resource/Acted; HasNotActed/Resource/Unknown | HasActed/Resource/Acted; HasActed/Resource/NotActed; HasActed/Resource/Unknown; HasNotActed/Resource/NotActed; HasNotActed/Resource/Acted; HasNotActed/Resource/Unknown |
| 2 | every leaf's answer through evaluate HasActed and HasNotActed scope Any: the same cells, with no resource in the request | HasActed/Any/Acted; HasActed/Any/NotActed; HasActed/Any/Unknown; HasNotActed/Any/NotActed; HasNotActed/Any/Acted; HasNotActed/Any/Unknown | HasActed/Any/Acted; HasActed/Any/NotActed; HasActed/Any/Unknown; HasNotActed/Any/NotActed; HasNotActed/Any/Acted; HasNotActed/Any/Unknown |
| 3 | every leaf's answer through evaluate HasRelationship Related allows; Unrelated and Unknown deny with distinct reasons | HasRelationship/Related; HasRelationship/Unrelated; HasRelationship/Unknown | HasRelationship/Related; HasRelationship/Unrelated; HasRelationship/Unknown |
| 4 | every leaf's answer through evaluate HasCustom true allows, false denies naming the predicate | HasCustom/true; HasCustom/false | HasCustom/true; HasCustom/false |
| 5 | every leaf's answer through evaluate HasSignature a matching signature allows; none on file and none matching are distinct denials | HasSignature/matched; HasSignature/matched with a signer role; HasSignature/none on file; HasSignature/none on file, with a signer role; HasSignature/none matching; HasSignature/none matching, with a signer role | HasSignature/matched; HasSignature/matched with a signer role; HasSignature/none on file; HasSignature/none on file, with a signer role; HasSignature/none matching; HasSignature/none matching, with a signer role |
| 6 | every leaf's answer through evaluate HasRole, HasPermission and HasAction role and permission: held allows, a subject with none denies | HasRole/held; HasRole/not held; HasPermission/held; HasPermission/not held | HasRole/held; HasRole/not held; HasPermission/held; HasPermission/not held |
| 7 | every leaf's answer through evaluate HasRole, HasPermission and HasAction action: the request's own verb allows, another denies naming both | HasAction/held; HasAction/not held | HasAction/held; HasAction/not held |
| 8 | every leaf's answer through evaluate HasAttribute and HasResourceAttribute subject side: Held, NotHeld, a Neq NotHeld, ValueAbsent, ReferenceAbsent and Incomparable | HasAttribute/Held; HasAttribute/NotHeld; HasAttribute/Neq NotHeld; HasAttribute/ValueAbsent; HasAttribute/ReferenceAbsent; HasAttribute/Incomparable | HasAttribute/Held; HasAttribute/NotHeld; HasAttribute/Neq NotHeld; HasAttribute/ValueAbsent; HasAttribute/ReferenceAbsent; HasAttribute/Incomparable |
| 9 | every leaf's answer through evaluate HasAttribute and HasResourceAttribute resource side: the same five verdicts and a Neq NotHeld | HasResourceAttribute/Held; HasResourceAttribute/NotHeld; HasResourceAttribute/Neq NotHeld; HasResourceAttribute/ValueAbsent; HasResourceAttribute/ReferenceAbsent; HasResourceAttribute/Incomparable | HasResourceAttribute/Held; HasResourceAttribute/NotHeld; HasResourceAttribute/Neq NotHeld; HasResourceAttribute/ValueAbsent; HasResourceAttribute/ReferenceAbsent; HasResourceAttribute/Incomparable |
| 10 | every leaf that folds, through toPredicate role and permission fold to the same answer evaluate gives | HasRole/held; HasRole/not held; HasPermission/held; HasPermission/not held | HasRole/held; HasRole/not held; HasPermission/held; HasPermission/not held |
| 11 | every leaf that folds, through toPredicate action folds against the request's action | HasAction/held; HasAction/not held | HasAction/held; HasAction/not held |
| 12 | every leaf that folds, through toPredicate a subject attribute folds True only for Held | HasAttribute/Held; HasAttribute/NotHeld; HasAttribute/ValueAbsent; HasAttribute/Incomparable; HasAttribute/ReferenceAbsent | HasAttribute/Held; HasAttribute/NotHeld; HasAttribute/ValueAbsent; HasAttribute/Incomparable; HasAttribute/ReferenceAbsent |
| 13 | every leaf that folds, through toPredicate scope Any history folds True exactly when the answer is the polarity's own | HasActed/Any/Acted; HasActed/Any/NotActed; HasActed/Any/Unknown; HasNotActed/Any/NotActed; HasNotActed/Any/Acted; HasNotActed/Any/Unknown | HasActed/Any/Acted; HasActed/Any/NotActed; HasActed/Any/Unknown; HasNotActed/Any/NotActed; HasNotActed/Any/Acted; HasNotActed/Any/Unknown |
| 14 | every leaf that folds, through toPredicate a leaf keyed by the row or by an external lookup is refused with its reason | HasActed/Resource; HasNotActed/Resource; HasRelationship; HasCustom; HasSignature | HasActed/Resource/Acted; HasActed/Resource/NotActed; HasActed/Resource/Unknown; HasActed/Resource/the history fails; HasActed/Resource/no resource id; HasNotActed/Resource/NotActed; HasNotActed/Resource/Acted; HasNotActed/Resource/Unknown; HasNotActed/Resource/the history fails; HasNotActed/Resource/no resource id; HasRelationship/Related; HasRelationship/Unrelated; HasRelationship/Unknown; HasRelationship/the resolver fails; HasRelationship/no resource id; HasCustom/true; HasCustom/false; HasCustom/the registry fails; HasSignature/matched; HasSignature/matched with a signer role; HasSignature/Any/matched; HasSignature/none on file; HasSignature/none on file, with a signer role; HasSignature/none matching; HasSignature/none matching, with a signer role; HasSignature/the history fails; HasSignature/no resource id |
| 15 | every leaf that folds, through toPredicate a resource attribute compiles to a row filter that admits the rows evaluate allows | row filter over `{state:"open"}`, `{state:"closed"}`, `{}` | HasResourceAttribute/an open row; HasResourceAttribute/a closed row; HasResourceAttribute/an empty row |

## Plan 03: the characterisation audit

`.planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-characterisation-audit.mjs` compares the working tree with `phase_base`
(`fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f`, from `111-mutation-base.json`) and exits 1 on any `FAIL`. `GOLDEN_AT` is
`323d4d8f013dcd26789ee31172a64f8e371fc11e`, the last commit that touched the golden. On the unchanged tree it prints `unchanged` for the golden,
`LeafVerdict.test.ts`, `LeafNeeds.test.ts`, `LeafNeeds.tst.ts`, `UndeterminedDeny.test.ts` and `LeafRowAgreement.test.ts`, and one summary line
`unchanged 406 files under packages/core/test, packages/devtools/test, features` for the base files outside the editable set (rule 1 prints a
line per file only when it fails). Each scratch below was one edit, run with `node <audit> < /dev/null`, then undone with
`git checkout -- <that one file>` (the one file moved aside with `mv` was moved back); `git status --porcelain -- packages features` printed nothing
and the audit exited 0 after each.

### Rule 1: a base file outside the editable set

Edit: `packages/core/test/PortFacts.characterisation.test.ts` line 263, the expected `'{"value":5}'` became `'{"value":6}'`. Exit 1:

`FAIL PortFacts.characterisation.test.ts :: differs from phase_base`

reverted.

### Rule 2: the golden

Edit: `packages/core/test/LeafJudgement.characterisation.test.ts` line 446, `has no predicate form` became `has no predicate formx`. Exit 1:

`FAIL LeafJudgement.characterisation.test.ts :: differs from GOLDEN_AT 323d4d8f`

reverted.

### Rule 3: OA-1, the retirement of `LeafVerdict.test.ts`

Edit: `packages/core/test/LeafVerdict.test.ts` moved with `mv` to `reports/LeafVerdict.test.ts.scratch`, and this file's `### OA-1 mapping` heading renamed in the
working copy. Exit 1 (the deletion has no deleting commit and no mapping):

`FAIL LeafVerdict.test.ts :: deleted with no deleting commit; the evidence has no '### OA-1 mapping' heading; 15 base titles are not in the mapping: scope Resource: the polarity's own answer allows, ...`

reverted (`mv` back, `git checkout --` of this file).

### Rule 4: OA-2, `LeafNeeds.test.ts` (two scratches, each run alone)

(a) Inside a protected block. Edit: line 393, `"Performed",` became `"Performedx",` inside `isHeld is true for Held only, and agrees with holds over the five verdicts`. Exit 1:

`FAIL LeafNeeds.test.ts :: base lines removed outside the OA-2 regions: 393:"Performed",; protected block changed: isHeld is true for Held only, and agrees with holds over the five verdicts`

reverted.

(b) Adjacency, the first line of the block that directly follows an OA-2 test. Edit: line 384, the opening line of the `isHeld` test, which follows the OA-2 test
`gives the two attribute rows the matcher's own verdict (D-04)`; `() => {` became `()  => {` (the title and every other line unchanged). Exit 1:

`FAIL LeafNeeds.test.ts :: base lines removed outside the OA-2 regions: 384:it("isHeld is true for Held only, and agrees with holds over; protected block changed: isHeld is true for Held only, and agrees with holds over the five verdicts`

reverted. The boundary is exact: the OA-2 test's last line is the last one the rule frees, and the next block's first line is not.

Not a scratch of the rule's failing side, but its allowed side, to show the rule is not a blanket refusal: removing the first three OA-2 tests, the `LEAF_UNDETERMINED (ADR-QD-214)` describe and its import
line, and dropping ` (D-04)` from the fourth title printed `ok LeafNeeds.test.ts (header, imports, the OA-2 tests, the judgement describe and the barrel list only (OA-2))`, exit 0; reverted.

### Rule 5: OA-2, `LeafNeeds.tst.ts`

Edit: a new `test("a scratch pin", …)` block holding `expect<LeafVerdicts>().type.not.toBeCallableWith(1);` appended at the end. Exit 1:

`FAIL LeafNeeds.tst.ts :: a negative pin was added: 139:expect<LeafVerdicts>().type.not.toBeCallableWith(1);`

reverted. (The allowed side: deleting both row-type pins, lines 112-124, printed `ok`, exit 0; reverted.)

### Rule 6: D-21, `UndeterminedDeny.test.ts`

Edit: line 629, inside the rules matrix `it.effect` block, `verdict === "allow"` became `verdict !== "allow"`. Exit 1:

`FAIL UndeterminedDeny.test.ts :: base lines removed outside imports and the adapter: 629:assert.strictEqual(isAllowed(decision), verdict === "allow",; lines added outside imports and the adapter: 629:assert.strictEqual(isAllowed(decision), verdict !== "allow",`

reverted. (The allowed side: editing `answerOf`'s body and adding a top-level `ANSWER_OF_KIND` printed `ok`, exit 0; adding a top-level `NOT_THE_ADAPTER`
printed `FAIL UndeterminedDeny.test.ts :: lines added outside imports and the adapter: 647:const NOT_THE_ADAPTER = 1;`; both reverted.)

### Rule 7: D-21, `LeafRowAgreement.test.ts`

Edit: line 13, `import * as Effect from "effect/Effect";` became `... "effect/Effectx";`. Exit 1:

`FAIL LeafRowAgreement.test.ts :: base lines removed outside the first comment: 13:import * as Effect from "effect/Effect";; lines added outside the first comment: 13:import * as Effect from "effect/Effectx";`

reverted.

### The empty case

A copy of the audit (outside the repository, with the OA-2 title `answers a relationship, a custom predicate and a signature` replaced by one the base never had) on the unchanged tree printed
`FAIL LeafNeeds.test.ts :: OA-2 test not in the base: a title the base never had`, exit 1: a named title missing from the base is a FAIL, not a pass over nothing.

After the last scratch: `git status --porcelain -- packages features` printed nothing, `git diff --quiet fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f -- packages/core/src`
exited 0, and the audit printed only `unchanged` lines, exit 0.


## Plan 04: the tracer

Tracer commit: `4f14a4e9b46ead842f6b306cf8351229c41a72ae` (`refactor(111-04): judge the acted leaves once, translated by both interpreters`), on top of `0ad1205c`.

### The accessor needs no cast

`judgementOf` as committed (`packages/core/src/LeafNeeds.ts`):

```ts
export const judgementOf = <O extends LeafOutcome>(outcome: O): LeafJudgement<O> =>
  LEAF_JUDGEMENTS[outcome];
```

It typechecks with no cast, no `!` and no `any` under `node_modules/.bin/tsc --version` = `Version 7.0.2+effect-tsgo.0.67.5`: the table's mapped type `{ readonly [O in LeafOutcome]: LeafJudgement<O> }` indexed by the generic `O` resolves to `LeafJudgement<O>`. `pnpm typecheck` exit 0. The fallback (rows indexing the table with their own outcome) was not needed and plans 111-05 and 111-06 use `judgementOf`. `judgementOf(ACTED_ROWS.HasActed(answer))` infers `O` as the row's outcome union, and `LeafJudgement` distributes over it, so `LeafVerdictRows`' acted rows are typed `(answer: ActedResult) => LeafJudgement<ActedOutcome>`.

### Gates at the tracer commit

- core project, `--reporter=json` to `reports/111-04-core.json`: 0 failed of 4060; the golden `LeafJudgement.characterisation.test.ts` ran 65 assertions, all passed.
- `pnpm test:tstyche`: exit 0, 92 files, 510 passed, 2 skipped.
- `node scripts/check-house-style.mjs`: `683 file(s) clean (3 declared switch(es), 92 type-test file(s))`.
- characterisation audit, exit 0: `unchanged` for the golden, `LeafVerdict.test.ts`, `LeafRowAgreement.test.ts` and the 406 other files; `ok LeafNeeds.test.ts (header, imports, the OA-2 tests, the judgement describe and the barrel list only (OA-2))`, `ok LeafNeeds.tst.ts (header, imports and the two row-type pins only (OA-2))`, `ok UndeterminedDeny.test.ts (imports and the adapter declarations only (D-21))`.
- forbidden constructs added on src lines since phase base: 0; `PortAccess.ts`, `DecisionHistory.ts`, `SignatureMatch.ts` unchanged; no new file in `packages/core/src`.

### Circular verdict

`pnpm circular`: `No circular dependency found!` (247 files). No file was added or moved: `Walk.ts` and `Predicate.ts` already imported `LeafNeeds.ts`, which already imported `Compare.ts`; `Compare.ts` gained only a type.

### The identity test, seen failing

The new `judgementOf` test (`answers the table's own constant, so every read of one outcome shares one value`) was run on a scratch that made `judgementOf` return a fresh object, `({ ...LEAF_JUDGEMENTS[outcome] })`, with `pnpm exec vitest run --project core packages/core/test/LeafNeeds.test.ts -t "answers the table"`. It failed on its assertion:

`AssertionError: Held: expected { _tag: 'Held', outcome: 'Held' } to equal { _tag: 'Held', outcome: 'Held' }` / `Compared values have no visual difference.` at `test/LeafNeeds.test.ts:434`.

The scratch was undone with `git checkout -- packages/core/src/LeafNeeds.ts`; `git status --porcelain -- packages` printed nothing.

### Recorded choice

A leaf's denial is built only by `LEAF_TRACE`'s `Refused` and `Undetermined` entries; no other function taking a leaf tag returns a denial. A shared unrestricted builder would be a second way to build a leaf denial (for ADR-QD-224).


## Plan 05: the binary and attribute leaves

Commits, on top of `641b8160`:

- `dcc77978` `refactor(111-05): judge the permission, role and action leaves once`
- `e91d5355` `refactor(111-05): judge the attribute leaves once and fold every leaf through its judgement`

### Gates at each commit

- core project, `--reporter=json` to `reports/111-05a-core.json` and `reports/111-05b-core.json`: 0 failed of 4060 at both; the golden `LeafJudgement.characterisation.test.ts` ran 65 assertions at each, all passed (65 at the tracer commit).
- `pnpm typecheck` exit 0, `pnpm test:tstyche` exit 0 (92 files, 510 passed, 2 skipped) at both.
- `node scripts/check-house-style.mjs`: `683 file(s) clean (3 declared switch(es), 92 type-test file(s))` at both. `pnpm circular`: `No circular dependency found!` at both.
- characterisation audit, exit 0 at both, with the same lines: `unchanged LeafJudgement.characterisation.test.ts`, `unchanged LeafVerdict.test.ts`, `unchanged LeafRowAgreement.test.ts`, `unchanged 406 files under packages/core/test, packages/devtools/test, features`; `ok LeafNeeds.test.ts (header, imports, the OA-2 tests, the judgement describe and the barrel list only (OA-2))`, `ok LeafNeeds.tst.ts (header, imports and the two row-type pins only (OA-2))`, `ok UndeterminedDeny.test.ts (imports and the adapter declarations only (D-21))`.

### Counts the verify steps printed

- After `dcc77978`: binary deny calls 0 (base 3), constant folds 0 (base 5); `PERMISSION_DENIAL[outcome]`, `ROLE_DENIAL[outcome]` and `ACTION_DENIAL[outcome]` read 3 times in `Walk.ts` (base 0).
- After `e91d5355`: second readings in `Predicate.ts` 0 (base 10), column lines changed 0, forbidden constructs added 0, no untracked file in `packages/core/src`.
- `Effect.succeed(p.judged)` appears twice in `Predicate.ts`, not once as the acceptance line says: the `Column` arm already read it at the base, and the `Constant` arm now does too. `denyFor(` has two call sites left (relationship, signature) beside its declaration, which the pattern `denyFor(` does not match.

### The absence rows

The golden's `MissingAction` and `MissingResource` rows passed at both commits (all 65 assertions passed at each). The `absenceOf` lines of the `HasAction`, `HasAttribute` and `HasResourceAttribute` arms in `Walk.ts` and `Predicate.ts` were not edited, and stay first in each arm.

## Plan 06: the last leaves, and one statement of the bit

Commits, on top of `c4b22c10`:

- `67bb18c5` `refactor(111-06): judge the relationship, custom and signature leaves once`
- `9971b43f` `refactor(111-06): build a leaf's denial only from its judgement`

### Gates at each commit

- core project, `--reporter=json` to `reports/111-06a-core.json` and `reports/111-06b-core.json`: 0 failed of 4060 at both; the golden `LeafJudgement.characterisation.test.ts` ran 65 assertions at each, all passed. At the second commit the describe `evaluate and toPredicate agree where both apply (D-11)` ran 2 assertions, both passed, and `LeafRowAgreement.test.ts` and `UndeterminedDeny.test.ts` passed with the rest of the project.
- `pnpm typecheck` exit 0, `pnpm test:tstyche` exit 0 (92 files, 510 passed, 2 skipped) at both.
- `node scripts/check-house-style.mjs`: `683 file(s) clean (3 declared switch(es), 92 type-test file(s))` at both. `pnpm circular`: `No circular dependency found!` at both.
- characterisation audit, exit 0 at both. At the second commit: `unchanged LeafJudgement.characterisation.test.ts`, `unchanged LeafVerdict.test.ts`, `unchanged 406 files under packages/core/test, packages/devtools/test, features`; `ok LeafNeeds.test.ts (… (OA-2))`, `ok LeafNeeds.tst.ts (… (OA-2))`, `ok UndeterminedDeny.test.ts (imports and the adapter declarations only (D-21))`, `ok LeafRowAgreement.test.ts (first comment only (D-21))`.

### Counts the verify steps printed

- `readingOf` identical to the phase base: `true`, 2109 characters, after the first commit.
- After `9971b43f`: `LEAF_UNDETERMINED` lines in `packages/core/src` 0 (base 7), leaf deny calls and `denyFor` lines in `Walk.ts` 0 (base 10), forbidden constructs added 0 (base 0). `isHeld` outside comments in `Walk.ts` 0 (base 10). `leafTrace("Has(Relationship|Custom|Signature)"` 3 (base 0). `type CompositeTag = Exclude<Policy["_tag"], LeafPolicy["_tag"]>` 1 (base 0). `describe("LEAF_JUDGEMENTS"` 1 and `describe("LEAF_UNDETERMINED` 0 in `LeafNeeds.test.ts`.
- No new file in `packages/core/src`.

### One step moved

`denyFor` was deleted in the first commit, not the second: once the relationship and signature arms read the judgement it had no caller, and `noUnusedLocals` made `pnpm typecheck` fail (TS6133) with it left in place, so the first commit could not be green on its own. The deletion carried its two imports (`LEAF_UNDETERMINED`, `isHeld`) with it. The second commit then deleted the table itself and restricted the deny family.

### What did not move

`git diff` from the phase base of `packages/core/src/index.ts`, `spec/overview.md` and `packages/core/src/PortAccess.ts` is empty: no export moved, so gate 13 and gate 14 have nothing new to probe (WX-03). `isHeld` stays exported by `LeafNeeds.ts` for the barrel and `@qadi/devtools`' `Remedies.ts`. A port failure and a `MissingResourceId` still leave `readLeaf`'s error channel untouched: the three arms are `Effect.map` over it.


## Plan 07: the compile failures

Each scratch is one edit of `packages/core/src`, run with `pnpm typecheck > reports/111-07-<letter>.txt 2>&1 < /dev/null` (every run exited 2), and undone with `git checkout -- <that file>`; `git status --porcelain -- packages` printed nothing after each.

### Scratch (a)

Edit: `Walk.ts`, `evaluateHasRelationship`: the `leafTrace(...)` result replaced by `deny("HasRelationship", "x")` (with `void related; void resourceId;` so the two bindings stay read). The leaf tag is not a `CompositeTag`. The second line is the unused `RELATIONSHIP_DENIAL` the edit leaves behind.

Command: `pnpm typecheck` (exit 2).

```text
packages/core/src/Walk.ts(334,7): error TS6133: 'RELATIONSHIP_DENIAL' is declared but its value is never read.
packages/core/src/Walk.ts(374,17): error TS2345: Argument of type '"HasRelationship"' is not assignable to parameter of type 'CompositeTag'.
```

Reverted: `git checkout -- packages/core/src/Walk.ts`.

### Scratch (b)

Edit: `Walk.ts`, `LEAF_TRACE`: `Undetermined` written as `(policyTag, reason) => LEAF_TRACE.Refused(policyTag, reason)`, so the marked entry returns the unmarked denial.

Command: `pnpm typecheck` (exit 2).

```text
packages/core/src/Walk.ts(171,40): error TS2322: Type 'EstablishedDenial' is not assignable to type 'MarkedDenial'.
  Type 'EstablishedDenial' is not assignable to type '{ readonly allowed: false; readonly undetermined: true; }'.
    Types of property 'undetermined' are incompatible.
      Type 'undefined' is not assignable to type 'true'.
```

Reverted: `git checkout -- packages/core/src/Walk.ts`.

### Scratch (c)

Edit: `Predicate.ts`, `LEAF_JUDGED`: `Undetermined` written as `established(FALSE)`, so an open leaf folds as an established `False`.

Command: `pnpm typecheck` (exit 2).

```text
packages/core/src/Predicate.ts(171,3): error TS2322: Type '{ readonly holds: { readonly _tag: "False"; }; readonly cannot: { readonly _tag: "False"; }; }' is not assignable to type '{ readonly holds: { readonly _tag: "False"; }; readonly cannot: { readonly _tag: "True"; }; }'.
  The types of 'cannot._tag' are incompatible between these types.
    Type '"False"' is not assignable to type '"True"'.
```

Reverted: `git checkout -- packages/core/src/Predicate.ts`.

### Scratch (d)

Edit: `LeafNeeds.ts`, `LEAF_JUDGEMENTS`: `Unknown` written as `{ _tag: "Refused", outcome: "Unknown" }`, a gap filed as an answer.

Command: `pnpm typecheck` (exit 2).

```text
packages/core/src/LeafNeeds.ts(366,14): error TS2322: Type '"Refused"' is not assignable to type '"Undetermined"'.
```

Reverted: `git checkout -- packages/core/src/LeafNeeds.ts`.

### Scratch (e)

Edit: `LeafNeeds.ts`, `LEAF_JUDGEMENTS`: `ValueAbsent` written as `{ _tag: "Undetermined", outcome: "ValueAbsent" }`, an answer filed as a gap.

Command: `pnpm typecheck` (exit 2).

```text
packages/core/src/LeafNeeds.ts(362,18): error TS2322: Type '"Undetermined"' is not assignable to type '"Refused"'.
```

Reverted: `git checkout -- packages/core/src/LeafNeeds.ts`.

### Scratch (f)

Edit: `Walk.ts`, `LEAF_TRACE.Refused`: `undetermined: false` added to its literal, so the established denial carries the key.

Command: `pnpm typecheck` (exit 2).

```text
packages/core/src/Walk.ts(170,5): error TS2322: Type 'false' is not assignable to type 'undefined'.
```

Reverted: `git checkout -- packages/core/src/Walk.ts`.

### Pins seen failing

Each pin of the test `a judgement's kind is decided by its outcome's type` in `packages/core/test/LeafNeeds.tst.ts`, with its expected type changed in the working copy, run as `pnpm test:tstyche > reports/111-07-pin<n>.txt 2>&1 < /dev/null` (every run exited 1 in pass 1 of 2, the file `fail`, every other file `pass`), and restored from a copy kept outside the repository; after the seventh the file's diff against `HEAD` was the added test and the import lines only. The failure tstyche printed, verbatim:

#### Pin 1: `LeafJudgement<"ValueAbsent">` is `RefusedJudgement<"ValueAbsent">`

Scratch: expected type written as `UndeterminedJudgement<"ValueAbsent">`.

```text
Error: Type 'RefusedJudgement<"ValueAbsent">' is not the same as type 'UndeterminedJudgement<"ValueAbsent">'.

  144 | test("a judgement's kind is decided by its outcome's type", () => {
  145 |   // An answer, not a gap: a missing value and an empty history say the rule does not apply.
  146 |   expect<LeafJudgement<"ValueAbsent">>().type.toBe<UndeterminedJudgement<"ValueAbsent">>();
      |                                                    ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  147 |   expect<LeafJudgement<"NoneOnFile">>().type.toBe<RefusedJudgement<"NoneOnFile">>();
  148 |   expect<LeafJudgement<"NotHeld">>().type.toBe<RefusedJudgement<"NotHeld">>();
  149 |   // A gap, not an answer: an absent reference and an unconfirmed relationship or history.

        at ./packages/core/test/LeafNeeds.tst.ts:146:52 ❭ a judgement's kind is decided by its outcome's type
```

Restored.

#### Pin 2: `LeafJudgement<"NoneOnFile">` is `RefusedJudgement<"NoneOnFile">`

Scratch: expected type written as `UndeterminedJudgement<"NoneOnFile">`.

```text
Error: Type 'RefusedJudgement<"NoneOnFile">' is not the same as type 'UndeterminedJudgement<"NoneOnFile">'.

  145 |   // An answer, not a gap: a missing value and an empty history say the rule does not apply.
  146 |   expect<LeafJudgement<"ValueAbsent">>().type.toBe<RefusedJudgement<"ValueAbsent">>();
  147 |   expect<LeafJudgement<"NoneOnFile">>().type.toBe<UndeterminedJudgement<"NoneOnFile">>();
      |                                                   ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  148 |   expect<LeafJudgement<"NotHeld">>().type.toBe<RefusedJudgement<"NotHeld">>();
  149 |   // A gap, not an answer: an absent reference and an unconfirmed relationship or history.
  150 |   expect<LeafJudgement<"ReferenceAbsent">>().type.toBe<UndeterminedJudgement<"ReferenceAbsent">>();

        at ./packages/core/test/LeafNeeds.tst.ts:147:51 ❭ a judgement's kind is decided by its outcome's type
```

Restored.

#### Pin 3: `LeafJudgement<"NotHeld">` is `RefusedJudgement<"NotHeld">`

Scratch: expected type written as `UndeterminedJudgement<"NotHeld">`.

```text
Error: Type 'RefusedJudgement<"NotHeld">' is not the same as type 'UndeterminedJudgement<"NotHeld">'.

  146 |   expect<LeafJudgement<"ValueAbsent">>().type.toBe<RefusedJudgement<"ValueAbsent">>();
  147 |   expect<LeafJudgement<"NoneOnFile">>().type.toBe<RefusedJudgement<"NoneOnFile">>();
  148 |   expect<LeafJudgement<"NotHeld">>().type.toBe<UndeterminedJudgement<"NotHeld">>();
      |                                                ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  149 |   // A gap, not an answer: an absent reference and an unconfirmed relationship or history.
  150 |   expect<LeafJudgement<"ReferenceAbsent">>().type.toBe<UndeterminedJudgement<"ReferenceAbsent">>();
  151 |   expect<LeafJudgement<"Unknown">>().type.toBe<UndeterminedJudgement<"Unknown">>();

        at ./packages/core/test/LeafNeeds.tst.ts:148:48 ❭ a judgement's kind is decided by its outcome's type
```

Restored.

#### Pin 4: `LeafJudgement<"ReferenceAbsent">` is `UndeterminedJudgement<"ReferenceAbsent">`

Scratch: expected type written as `RefusedJudgement<"ReferenceAbsent">`.

```text
Error: Type 'UndeterminedJudgement<"ReferenceAbsent">' is not the same as type 'RefusedJudgement<"ReferenceAbsent">'.

  148 |   expect<LeafJudgement<"NotHeld">>().type.toBe<RefusedJudgement<"NotHeld">>();
  149 |   // A gap, not an answer: an absent reference and an unconfirmed relationship or history.
  150 |   expect<LeafJudgement<"ReferenceAbsent">>().type.toBe<RefusedJudgement<"ReferenceAbsent">>();
      |                                                        ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~
  151 |   expect<LeafJudgement<"Unknown">>().type.toBe<UndeterminedJudgement<"Unknown">>();
  152 |   // A binary leaf cannot be marked undetermined.
  153 |   expect<Extract<LeafJudgement<BinaryOutcome>, { readonly _tag: "Undetermined" }>>().type.toBe<never>();

        at ./packages/core/test/LeafNeeds.tst.ts:150:56 ❭ a judgement's kind is decided by its outcome's type
```

Restored.

#### Pin 5: `LeafJudgement<"Unknown">` is `UndeterminedJudgement<"Unknown">`

Scratch: expected type written as `RefusedJudgement<"Unknown">`.

```text
Error: Type 'UndeterminedJudgement<"Unknown">' is not the same as type 'RefusedJudgement<"Unknown">'.

  149 |   // A gap, not an answer: an absent reference and an unconfirmed relationship or history.
  150 |   expect<LeafJudgement<"ReferenceAbsent">>().type.toBe<UndeterminedJudgement<"ReferenceAbsent">>();
  151 |   expect<LeafJudgement<"Unknown">>().type.toBe<RefusedJudgement<"Unknown">>();
      |                                                ~~~~~~~~~~~~~~~~~~~~~~~~~~~
  152 |   // A binary leaf cannot be marked undetermined.
  153 |   expect<Extract<LeafJudgement<BinaryOutcome>, { readonly _tag: "Undetermined" }>>().type.toBe<never>();
  154 |   // The table holds exactly one judgement of its own kind per outcome.

        at ./packages/core/test/LeafNeeds.tst.ts:151:48 ❭ a judgement's kind is decided by its outcome's type
```

Restored.

#### Pin 6: a binary leaf cannot be marked: `Extract<LeafJudgement<BinaryOutcome>, { readonly _tag: "Undetermined" }>` is `never`

Scratch: the extracted tag written as `"Refused"` (a binary leaf can be refused, so the type is not `never`).

```text
Error: Type 'RefusedJudgement<"NotHeld">' is not the same as type 'never'.

  151 |   expect<LeafJudgement<"Unknown">>().type.toBe<UndeterminedJudgement<"Unknown">>();
  152 |   // A binary leaf cannot be marked undetermined.
  153 |   expect<Extract<LeafJudgement<BinaryOutcome>, { readonly _tag: "Refused" }>>().type.toBe<never>();
      |                                                                                           ~~~~~
  154 |   // The table holds exactly one judgement of its own kind per outcome.
  155 |   expect<typeof LEAF_JUDGEMENTS>().type.toBe<LeafJudgements>();
  156 | });

        at ./packages/core/test/LeafNeeds.tst.ts:153:91 ❭ a judgement's kind is decided by its outcome's type
```

Restored.

#### Pin 7: `typeof LEAF_JUDGEMENTS` is `LeafJudgements`

Scratch: expected type written as `LeafJudgements["Held"]`.

```text
Error: Type 'LeafJudgements' is not the same as type 'HeldJudgement'.

  153 |   expect<Extract<LeafJudgement<BinaryOutcome>, { readonly _tag: "Undetermined" }>>().type.toBe<never>();
  154 |   // The table holds exactly one judgement of its own kind per outcome.
  155 |   expect<typeof LEAF_JUDGEMENTS>().type.toBe<LeafJudgements["Held"]>();
      |                                              ~~~~~~~~~~~~~~~~~~~~~~
  156 | });
  157 | 

        at ./packages/core/test/LeafNeeds.tst.ts:155:46 ❭ a judgement's kind is decided by its outcome's type
```

Restored.

## Plan 08: the matrix tested once

Two commits: `524c9516 test(111-08): test each judgement kind's two translations once` (adds `describe("a judgement's two translations")` to
`LeafNeeds.test.ts`, three tests, one per kind, over one any-scope `HasActed` leaf through `evaluate` and through `toPredicate` of the leaf and of its
negation; the leaf's fields ride a field-carrying twin, because `toPredicate` refuses a field-restricting policy) and `632ef7be test(111-08): retire the
per-interpreter leaf matrix into the golden` (deletes `LeafVerdict.test.ts` per OA-1 and repoints its traceability row). The golden's frozen commit
`323d4d8f` is an ancestor of the deleting commit.

### The translation describe, shown failing

Scratch: in `Walk.ts`, `ACTED_DENIAL.NotPerformed`'s sentence `has not performed` became `has never performed`. One test failed, the refused kind's:

```text
FAIL  |core| test/LeafNeeds.test.ts > a judgement's two translations > a refused judgement denies with its sentence, unmarked, and its negation folds to True
AssertionError: expected 'subject \'u1\' has never performed \'…' to equal 'subject \'u1\' has not performed \'ap…'
  actual: "subject 'u1' has never performed 'approve'",
  expected: "subject 'u1' has not performed 'approve'",
Tests  1 failed | 28 passed (29)
```

Restored with `git checkout -- packages/core/src/Walk.ts`; `git status --porcelain -- packages/core/src` was empty. With the tree restored the core project is
green (4063 passed, 0 failed; the three translation tests among them), the audit printed `ok` for `LeafNeeds.test.ts`, `node scripts/check-house-style.mjs`
printed `683 file(s) clean` (`PORT_DOUBLE_BUDGET` unchanged), `pnpm test:tstyche` and `pnpm spec:verify:strict` (PASS 21, FAIL 0, SKIP 0) were green.

### The OA-1 mapping check, re-run on the base content before the deletion

```text
cells 63 strings 96 missing 0
```

(the base `LeafVerdict.test.ts` read with `git show fbfd6b9c:packages/core/test/LeafVerdict.test.ts`, every `expectAllow`/`expectDeny`/`expectFold`/`expectRefusal`
cell label and every deny reason found verbatim in the golden). The one-for-one table is `### OA-1 mapping` under Plan 02.

### The deletion and the audit

Before the deleting commit the audit printed `FAIL LeafVerdict.test.ts :: deleted with no deleting commit` and nothing else on that line: rule 3 reads
`git log --diff-filter=D base..HEAD`, so an uncommitted deletion cannot satisfy it by construction, and its other checks (titles mapped, ordering after the
golden) were not named. After the commit: `ok LeafVerdict.test.ts (retired after the golden, all 15 titles mapped (OA-1))`, audit exit 0, the golden
`unchanged`, `unchanged 406 files under packages/core/test, packages/devtools/test, features`.

### Spec

`spec/traceability.md` §4: the row for `LeafVerdict.test.ts` is replaced by one for `packages/core/test/LeafJudgement.characterisation.test.ts` (same ids,
BEH-QD-606 to BEH-QD-610, INV-QD-353, INV-QD-354, ADR-QD-167); `node scripts/spec-revise.mjs` bumped it 1.384 to 1.385 (2026-12-02). After the edit
`pnpm spec:verify` printed `PASS: 21 FAIL: 0 SKIP: 0` and `node scripts/spec-revise.mjs --check` printed `every Revision matches its newest Change History entry`.
The prose in `spec/behaviors/*.md`, `spec/invariants.md` and ADR-QD-167 that still says `Pinned by LeafVerdict.test.ts` is plan 111-10's restatement; no gate reads it.

## Plan 11: the close

Taken at HEAD `6ccc1efe` after the last commit that touches `packages/` (plan 111-10 touched none; `git status --porcelain -- packages` empty), with
the base's invocations, one run at a time. Phase base `fbfd6b9c`.

### Mutation (`111-mutation.mjs record close`, `compare`, `fresh`)

Run: `pnpm exec stryker run stryker.config.mjs --mutate packages/core/src/Walk.ts,...Predicate.ts,...LeafNeeds.ts,...PortAccess.ts,...Compare.ts`, exit 0,
overall 98.36. `compare` passes with no static credit (no file fell), so no evidence run, no `111-stryker-static.config.mjs`.

| File | Base score | Close score | Open | Ignored (base, close) | Killed (base, close) |
| ---- | ---------- | ----------- | ---- | --------------------- | -------------------- |
| `Walk.ts` | 95.73 | 95.83 | 15, same 15 | 30, 43 | 336, 345 |
| `Predicate.ts` | 100 | 100 | 0 | 26, 26 | 361, 361 |
| `LeafNeeds.ts` | 100 | 100 | 0 | 23, 55 | 58, 58 |
| `PortAccess.ts` | 100 | 100 | 0 | 31, 31 | 44, 44 |
| `Compare.ts` | 100 | 100 | 0 | 16, 16 | 92, 92 |

`fresh` exits 0: added lines / mutants on them, `Walk.ts` 173 / 50, `Predicate.ts` 48 / 18, `LeafNeeds.ts` 113 / 50, `PortAccess.ts` 0 / 0, `Compare.ts`
14 / 1; open on added lines 0 everywhere, so `111-mutation-equivalent.json` does not exist. `stryker.config.mjs` and `vitest.config.ts` unchanged since
the base; the golden changed only in `(111-02)` commits; the characterisation audit exits 0.

### Coverage (`pnpm exec vitest run packages/core/ --coverage.enabled ...`, 98 files, 4048 tests)

| File | Lines base / close | Branches base / close (pct, covered/total) |
| ---- | ------------------ | ------------------------------------------ |
| `Walk.ts` | 100 / 100 | 97.82 (135/138) / 97.5 (117/120) |
| `Predicate.ts` | 100 / 100 | 100 / 100 |
| `LeafNeeds.ts` | 100 / 100 | 100 / 100 |
| `PortAccess.ts` | 100 / 100 | 100 / 100 |
| `Compare.ts` | 100 / 100 | 100 / 100 |
| core total | 99.9 / 99.9 | 98.69 / 98.68 (floor 95 held on all four measures) |

`LeafNeeds.ts` at close: lines 100, branches 100, functions 100, statements 100. `Predicate.ts` likewise.

**Decision (orchestrator, decided autonomously 2026-12-02):** judge per-file coverage on uncovered counts, not on the percentage. `coverage compare` first
failed on `Walk.ts` branches 97.82 to 97.5. The same 3 branches are uncovered before and after: three `??` fallbacks, `resource ?? NO_RESOURCE`,
`child.reason ?? "the obliged policy denied"` and `trace.reason ?? "a required policy denied"`, at `Walk.ts` 496, 578 and 635 at the close, 379, 460 and 517
at the base. The 18 covered branches that left `Walk.ts` for `LeafNeeds.ts` shrank the denominator, 138 to 120, so the percentage fell with no branch losing
coverage. No test can cover them (a denied trace always carries a `reason`; `absenceOf` rules the absent resource out; `Walk.ts` exports only `evaluateNode`
and `walk`), and dropping them would be a source change outside this phase made to move a number, so it was rejected. WX-05's coverage clause is the
thresholds (core at least 95), which hold; the percentage compare was this plan's own stricter gate. The scorer change is its own commit, `6ccc1efe`: records
store covered/total beside the percentages; a file passes when each measure's uncovered count is at most the base's; both percentages are still printed;
the 95 floor on the core total is unchanged. The base counts were read from the original base run's raw output (`reports/111-coverage-base/coverage-summary.json`),
not re-taken, and every existing base percentage is unchanged.

Seen failing: a scratch close record with one more uncovered `Walk.ts` branch (covered 116 of 120) made the new compare exit 1 with
`branches: 4 uncovered at close, 3 at the base`; the real record exits 0.

### Surface (`pnpm build`, then `node scripts/surface-diff.mjs snapshot` and `compare`)

```text
surface-diff: equal, 954 exports over 10 entries
```

`isHeld` and `LeafOutcome` are among the unchanged names. `packages/devtools/src/model/Remedies.ts` is unchanged since the base and
`pnpm exec vitest run --project devtools packages/devtools/test/model/Remedies.test.ts` passes, 80 tests.

## Plan 12: the bench close

Run alone at HEAD `da4d2f2c`, the gate of `## Bench gate (fixed before any timing)` unchanged: `git log --format=%s 3de324ff..HEAD` over `packages/core/bench`, `111-analyze.mjs` and `111-ab.sh` prints nothing, so no bench file, analyzer or runner changed after the gate was fixed. The head is the candidate arm (label `head`),
the reverse patch's tree the base arm (label `base`, the analyzer's reference), the labels the recorded invocation of plan 111-01 uses.

Reverse patch: `git diff HEAD fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f -- packages/core/src > 111-bench.patch`, `git apply --check` passes, sha256
`83ecc16f65e0ab23335c6a0c8414079a5511b19799e8f6162fd85c9a36c5faa6`, `4 files changed, 140 insertions(+), 348 deletions(-)`.

Run: `bash .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-ab.sh .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-bench.patch reports/111-bench-close 3 head base < /dev/null`
(exit 0, `done.txt` "src restored to HEAD"), then `node .../111-analyze.mjs reports/111-bench-close base head < /dev/null`. After it
`git status --porcelain --untracked-files=all -- packages` prints nothing. One run, no rerun.

`meta.txt`: head `da4d2f2c24ceb361da24d147e35addc35119517b`, patch sha256 as above, head label `head`, patched label `base`, 3 rounds, node v26.13.0,
cpu Apple M3 Pro, start 2026-12-02T14:35:29Z.

Median of per-run minima per required workload (all `evaluate :: <name>`; base = patched arm, candidate = head), band = max(10%, base spread):

| Workload | Base min (ns) | Candidate min (ns) | Delta | Base spread | Band | Verdict |
| -------- | ------------- | ------------------ | ----- | ----------- | ---- | ------- |
| leaf-heavy, matchers reference action and resource | 10417 | 11000 | 5.6% | 2.4% | 10.0% | ok |
| leaf-heavy, matchers reference neither | 10459 | 11042 | 5.6% | 4.0% | 10.0% | ok |
| scoped-heavy, resource-scoped port leaves, id present | 72334 | 79292 | 9.6% | 4.8% | 10.0% | ok |
| scoped-heavy, Any-scoped port leaves | 61333 | 65375 | 6.6% | 6.2% | 10.0% | ok |
| custom-heavy, HasCustom leaves | 44833 | 47792 | 6.6% | 5.0% | 10.0% | ok |
| acted-heavy, both polarities, Resource and Any | 63084 | 68208 | 8.1% | 8.3% | 10.0% | ok |
| translate, an attribute miss and 4 Any-scoped acted leaves | 41500 | 43500 | 4.8% | 8.9% | 10.0% | ok |
| attribute-hit, HasAttribute leaves the subject carries | 15541 | 16542 | 6.4% | 7.0% | 10.0% | ok |

Every required workload is inside its band, one (scoped-heavy, id present, 9.6%) within 0.4 points of it. The candidate arm is slower across the whole file
(geomean of the per-workload minima +4.80%), which the gate's per-workload band tolerates and does not hide.

Last five lines of `analysis.tsv`:

```
# workloads: 44
# slower: 0
# geomean_d_min_pct: 4.80
# worst_d_min: 9.6 evaluate :: scoped-heavy — allOf of 8 resource-scoped port leaves, id present
# gate: pass
```

## Plan 13: the phase close

Head audited: `e22b2a602e2cf5d026dae5e7278e6269624469a7`; base `PB` = `fbfd6b9c6dfebe159bbb679bec1acacdd2ce891f` (`111-mutation-base.json`). 45 commits from the base to the head.
Before any audit: `git status --porcelain -- packages spec scripts AGENTS.md .changeset` printed nothing, and no vitest or Stryker process had this repo as its cwd
(the only repo-cwd process was the hung zsh wrapper 45231, not a test run).

### 1. Characterisation (LJUDG-01, D-03)

`node 111-characterisation-audit.mjs`, exit 0:

```text
unchanged 406 files under packages/core/test, packages/devtools/test, features
unchanged LeafJudgement.characterisation.test.ts
ok LeafVerdict.test.ts (retired after the golden, all 15 titles mapped (OA-1))
ok LeafNeeds.test.ts (header, imports, the OA-2 tests, the judgement describe and the barrel list only (OA-2))
ok LeafNeeds.tst.ts (header, imports and the two row-type pins only (OA-2))
ok UndeterminedDeny.test.ts (imports and the adapter declarations only (D-21))
ok LeafRowAgreement.test.ts (first comment only (D-21))
```

`git log --format=%s "$PB"..HEAD -- packages/core/test/LeafJudgement.characterisation.test.ts` prints only plan 111-02's two commits:
`test(111-02): pin the open and the empty row of a resource attribute's fold` and `test(111-02): pin every leaf's decision, mark and fold on the base`.

### 2. Structure (LJUDG-02, LJUDG-03, LJUDG-04, D-05, D-06, D-24)

```text
LEAF_UNDETERMINED 0 leafDeny 0 predicateSecondReads 0 leafTrace 9 judged 5 tables 13
```

`LEAF_UNDETERMINED` 0 lines (7 at the base); leaf denial or `denyFor` outside comment lines 0 (10 at the base); second readings in `Predicate.ts` 0 (10 at the base);
translator tables 13 lines. `LeafVerdict.test.ts` is absent; `LeafNeeds.test.ts` holds `describe("LEAF_JUDGEMENTS"` (line 467) and `describe("a judgement's two translations"` (line 500).
`grep -rln 'leafTrace\|LEAF_TRACE' packages/core/src` prints exactly `packages/core/src/Walk.ts`; `grep -rln 'LEAF_JUDGED' packages/core/src` prints exactly `packages/core/src/Predicate.ts`.
`git diff --quiet "$PB" -- packages/core/src/PortAccess.ts packages/core/src/DecisionHistory.ts packages/core/src/SignatureMatch.ts` exit 0;
`git diff --name-status "$PB" -- packages/core/src` lists only `M` lines (`Compare.ts`, `LeafNeeds.ts`, `Predicate.ts`, `Walk.ts`); `node scripts/check-house-style.mjs`:
`house-style: 682 file(s) clean (3 declared switch(es), 92 type-test file(s))`.

Two readings of the plan's own counting, recorded rather than hidden:

- The plan's thresholds `leafTrace(` at least 10 and `judged(` at least 6 count each declaration as a hit ("one declaration and nine arms"), but both declarations are
  `const leafTrace = <J …>(` and `const judged = (judgement …` and contain neither literal. The literal counts are 9 and 5: nine `leafTrace(` call lines
  (`Walk.ts` 287 for `HasActed` and `HasNotActed` together, 372, 396, 414, 460, 470, 483, 499, 515) covering all ten leaf tags, and five `judged(` uses
  (`Predicate.ts` 495, 498, 504, 743, 747). Counted as the plan states it, declaration included (`\bleafTrace\b` in `Walk.ts`, `\bjudged\(|const judged =` in `Predicate.ts`),
  the counts are 10 and 6, and the rest of that check passes. No source changed for this; the miscount is in the check's pattern.
- `grep -c 'switch (policy._tag)' packages/core/src/Walk.ts` prints 2, not 1: line 276 is a doc comment (`` `switch (policy._tag)` keeps dispatching in one glance ``), which the
  base carries too (line 198). The one code switch is `evaluateNode`'s, line 457; the base's was line 344. A construct hit inside a doc comment is read and recorded, not counted as code.

### 3. Surface (D-11)

`git diff --quiet "$PB" -- packages/core/src/index.ts spec/overview.md packages/core/test/surface.test.ts packages/devtools/src/model/Remedies.ts` exit 0;
`pnpm exec vitest run --project devtools packages/devtools/test/model/Remedies.test.ts`: 1 file, 80 tests passed. Plan 11 recorded `surface-diff: equal, 954 exports over 10 entries`.

### 4. Budgets (WX-04)

```text
budgets ok 16
```

Sixteen `*_BUDGET` constants, compared line by line in file order with the base's: none differs, none added, none removed. `git diff --quiet "$PB" -- scripts/check-house-style.mjs`
exit 0 (the whole script is byte-identical to the base), and `git diff --quiet "$PB" -- AGENTS.md pnpm-lock.yaml` exit 0.

### 5. Ids and constructs (WX-04, WX-07, D-04)

Over the `+` lines of `git diff -U0 "$PB" -- packages features .changeset`: ids in added lines 0 (pattern: a D-number, `LJUDG-`, `WX-0`, `ARCH-149`, a plan id, `Phase 111`).
Over the `+` lines of `packages/core/src`: `: any`/`<any>`, `switch (`, `fnUntraced`, `async `/`await `, console, `process.env`, `Date.now`, `new Date(`, `Record<string, unknown>`,
`Stryker disable`, the non-null `!.` and `^+let ` each count 0. The ` as [A-Za-z{(]` pattern has 5 hits, every one English prose in a doc comment
(`as one value`, `read as established`, `as a judgement`, `folded as an established`, `folding an open answer as an established`, in the added doc blocks of `LeafNeeds.ts` and `Predicate.ts`); none is a type assertion. Read and recorded, not counted as code.

### 6. Commits (WX-07, D-01, D-04)

45 commits from `$PB` to the head: each carries exactly one `Co-Authored-By` trailer whose value is `Claude Opus 5.5 <noreply@anthropic.com>`; forbidden paths committed: 0.
`git for-each-ref --format='%(refname:short) [%(upstream:short)] [%(upstream:track)]' refs/heads/arch-wave-18` prints `arch-wave-18 [] []`: no upstream, no
`branch.arch-wave-18.remote` configured, and `git ls-remote --heads origin arch-wave-18` printed nothing. The branch is still absent from the remote; nothing was pushed.

### 7. Cycles

`pnpm circular`: `Processed 247 files`, `No circular dependency found!`, exit 0.

### The merge gate (WX-01)

`pnpm check:pr < /dev/null`, run alone in the background at head `e22b2a602e2cf5d026dae5e7278e6269624469a7` (no other vitest, Stryker, tsc or bench process of this repo ran
beside it), one run, exit 0. `check:pr` is `node scripts/run-check.mjs --skip-mutation`, which removes exactly one step and refuses otherwise: it printed
`run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).` This phase's mutation evidence is plan 111-11's run.

Steps it printed, in order: 1 `pnpm typecheck`, 2 `pnpm lint`, 3 `pnpm circular`, 4 `pnpm test:tstyche`, 5 `pnpm coverage`, 6 `pnpm test:bdd`, 7 `pnpm spec:examples`,
8 `pnpm spec:verify:strict`, 9 `pnpm spec:gates`, 10 `pnpm spec:claims`, 11 `pnpm spec:api`, 12 `pnpm spec:package`, 13 `pnpm example`, 14 `pnpm spec:website-examples`,
15 `pnpm website`, 16 `pnpm spec:publish`, 17 `pnpm bench:self-test`, 18 `pnpm surface:self-test`.

Totals the run printed: coverage run 335 test files and 8652 tests passed; coverage summary Statements 99.71% (8400/8424), Branches 98.85% (3549/3590), Functions 99.66% (3282/3293),
Lines 99.86% (7405/7415); BDD 34 files and 570 tests passed; the example app 7 files and 43 tests passed.
After the run `git status --porcelain -- packages spec scripts AGENTS.md .changeset` printed nothing and the head was unchanged.

Last 20 lines:

```text
> node scripts/check-publish-status.mjs

publish-status: 9 package(s) and 6 document(s) agree on version (0.12.0)

[run-check 17/18] pnpm bench:self-test

> qadi-monorepo@0.4.0 bench:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/bench/analyze.mjs --self-test

self-test: 25 passed

[run-check 18/18] pnpm surface:self-test

> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
(exit 0)
```

Nothing was pushed, merged, published or released.
