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
