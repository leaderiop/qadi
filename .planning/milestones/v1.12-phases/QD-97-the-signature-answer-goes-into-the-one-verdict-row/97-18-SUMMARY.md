---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
plan: 18
subsystem: testing
tags: [coverage, merge-gate, phase-close, earlier-phase-ledger]

requires:
  - phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
    provides: "the coverage base (plan 02), the move (plan 12), the records and guide (plans 15, 16), the mutation close (plan 17)"
provides:
  - "the coverage close of core and devtools, equal to its base on every touched file and on both totals"
  - "pnpm check:pr at exit 0 on the phase's HEAD, API surface 946"
  - "the closing record of the phase, with the one new defect the close found (the barrel judge) reported"
affects: [phase review, phase verification]

phase_base: cdb174c98b37620bcb9351b84a64e6c82e8a6446
plan_head_before: 528e143db710ef0d522b5fa3974eb8b98c0f7303
plan_head_after: 8e81bee0a97f2ee3c5f773876ed8f2cb432b7ff3
commits: 1

actuals:
  tokens: 1000
  tasks: 3
  commits: 1

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-coverage-close.json
  modified: []

key-decisions:
  - "The barrel judge's refusal of every mention of SignatureMatch is reported, not corrected, because the only table row that lists 97-check.mjs after plan 11 is the post-review judge correction, which is not this plan's and whose subject must stay unique"
  - "No earlier-phase ledger commit, no madge-verdict commit, no re-taken-measures commit and no judge-correction commit exist: no prediction was falsified and no review fix exists"

requirements-completed: []

coverage:
  - id: D1
    description: "The coverage close of core and devtools is measured by path-filtered runs, meets both floors and every touched file's base, and is committed alone"
    requirement: WX-05
    verification:
      - kind: other
        ref: "node 97-mutation.mjs coverage close; node 97-mutation.mjs landed coverage-close"
        status: pass
    human_judgment: false
  - id: D2
    description: "The merge gate passes on the phase's HEAD"
    requirement: WX-01
    verification:
      - kind: integration
        ref: "pnpm check:pr < /dev/null (18 of 19 steps, mutation excluded), exit 0"
        status: pass
    human_judgment: false
  - id: D3
    description: "The phase check's barrel judge passes on HEAD"
    requirement: WX-01
    verification:
      - kind: other
        ref: "node 97-check.mjs barrel: exit 1 on two reasons, both the same judge defect (reported below)"
        status: fail
    human_judgment: true
    rationale: "The built surface, the nine delta lines, 946 and the install probe all pass; the judge's own text-match on the leaf module's name contradicts the shape judge and the move, so whether to correct the judge is the orchestrator's call after the review"
  - id: D4
    description: "WX-07 is held: no id or phase-relative wording and none of the forbidden forms in the lines the phase added outside .planning"
    requirement: WX-07
    verification:
      - kind: other
        ref: "node 97-check.mjs scan-ids; node 97-check.mjs scan-forbidden"
        status: pass
    human_judgment: true
    rationale: "WX-07 is a flagged assumption: whether a sentence reads as written for a stranger is judged by the review, never auto-resolved"

duration: 20min
completed: 2026-11-28
status: complete
---

# Phase QD-97 Plan 18: the coverage close, the merge gate and the phase close Summary

**The coverage close equals its base on every touched file and on both totals (core 99.89/99.78/98.4/99.64, devtools 99.83/99.52/98.78/99.71), `pnpm check:pr` exits 0 with 946 exports documented, the earlier-phase ledger holds on 121 runs, and the one red item the close found beyond the two known ones is the barrel judge refusing a type export the move makes on purpose.**

## Performance

- **Duration:** about 20 min (coverage, the merge gate, the barrel and close runs, each alone)
- **Completed:** 2026-11-28
- **Tasks:** 3
- **Commits by this plan:** 1 (`8e81bee0`), plus the metadata commit

## Accomplishments

- Task 1 (tracer): `node 97-mutation.mjs coverage close` ran path-filtered for core (92 files, 2885 tests) and devtools (72 files, 2124 tests) and exited 0; `97-coverage-close.json` is committed alone as `8e81bee0` and `landed coverage-close` and the `commit` judge pass on it. No `.vitest/` or coverage directory remains; `scratch-clean` then `scratch-clean --check` pass.
- Task 2: the earlier-phase ledger, `pnpm check:pr`, `barrel` and `close` were each run alone. The ledger and `pnpm check:pr` exit 0; `barrel` and `close` exit 1 on the items listed under "Close and barrel results".
- Task 3: this record.

## Task Commits

1. **Task 1 (tracer): the coverage close** - `8e81bee0` (docs: `docs(97-18): record the coverage close`)
2. **Task 2: the merge gate, ledger, barrel and close** - no commit: every prediction of the ledger held (no reconcile commit), no review fix exists (no madge-verdict, re-taken-measures or judge-correction commit)
3. **Task 3: the closing record** - this file, in the metadata commit

## Commits since `phase_base` (cdb174c98b37620bcb9351b84a64e6c82e8a6446), in order, before the metadata commit of this plan

| Plan | Commit | Subject |
| ---- | ------ | ------- |
| 01 | 1f766185 | docs(97-01): record the mutation base |
| 01 | 562d7ae9 | docs(97-01): complete the mutation base plan |
| 02 | 1fea84b5 | docs(97-02): record the coverage base |
| 02 | da888c68 | fix(97-02): judge the surface base against the snapshot's own total |
| 02 | d3cc3675 | docs(97-02): record the surface base |
| 02 | 4681b81c | docs(97-02): complete the coverage and surface bases plan |
| 03 | 08dce1df | chore(97-03): add the phase check's shared modes |
| 03 | a9a1fde5 | docs(97-03): complete the shared modes of the phase check plan |
| 04 | fd586f86 | chore(97-04): add the phase check's net, rows, shape and proof modes |
| 04 | 31dfc965 | docs(97-04): complete the net, rows, shape and proof modes plan |
| 05 | e5eea4bf | docs(97-05): record the base titles of the edited test files |
| 05 | faf196b5 | docs(97-05): record the phase check's shared modes seen failing |
| 05 | 27e38cf9 | docs(97-05): complete the rows ledger and shared modes seen failing plan |
| 06 | 01f0f255 | chore(97-06): add the phase check's barrel, stryker, changesets, rule, quotes, records and close modes |
| 06 | 4f68e2e5 | docs(97-06): record the phase check's phase modes seen failing |
| 06 | cdb27eb6 | docs(97-06): complete the phase modes seen failing plan |
| 07 | 691e293a | chore(97-07): add the earlier-phase checks |
| 07 | 1e1f6b39 | docs(97-07): complete the earlier-phase checks plan |
| 08 | 60c57e25 | chore(97-08): correct the earlier-phase ledger the rehearsal falsified |
| 08 | e64768d6 | docs(97-08): record the earlier-phase checks seen failing |
| 08 | fb0d09b4 | docs(97-08): complete the earlier-phase rehearsal plan |
| 09 | a0dce5a8 | test(97-09): pin the signature and acted rows against the port and the span |
| 09 | 7efde405 | docs(97-09): record the base rows' proof |
| 09 | 8ec2804a | docs(97-09): complete the base rows plan |
| 10 | 1465e957 | docs(97-10): record the base rows seen failing |
| 10 | c3d7f51b | docs(97-10): complete the base rows seen failing plan |
| 11 | 7ce8df32 | chore(97-11): make the signature row's leaf-ness a standing rule |
| 11 | db5ecb81 | docs(97-11): record the rule's proof and its variants seen failing |
| 11 | 5ee9c1a8 | docs(97-11): complete the signature row's leaf rule plan |
| 12 | d13fe2ff | refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives |
| 12 | 861771ce | docs(97-12): record the move's proof |
| 12 | b5b10304 | docs(97-12): complete the signature and acted rows move plan |
| 13 | c9a254d9 | docs(97-13): record the moved rows seen failing across the move |
| 13 | 88379fc5 | docs(97-13): complete the moved rows seen failing plan |
| 14 | bf3b3d28 | chore(97-14): add the breaking core changeset and the devtools patch changeset |
| 14 | eff52ae2 | docs(97-14): complete the changesets plan |
| 15 | fc5f916a | docs(97-15): record the signature row decision |
| 15 | 3a5e5528 | docs(97-15): note the decisions the move amends |
| 15 | be42bcba | docs(97-15): state that nothing outside a leaf's row decides held |
| 15 | f1d2103e | docs(97-15): complete the decision, notes and records plan |
| 16 | 2a98a41e | docs(97-16): add the 0.13 upgrade-guide entry |
| 16 | ed6188c0 | docs(97-16): complete the upgrade-guide entry plan |
| 17 | c5ab470e | test(97-17): kill the open mutants of the row files |
| 17 | 588adcf5 | docs(97-17): record the mutation close |
| 17 | 528e143d | docs(97-17): complete the mutation close plan |
| 18 | 8e81bee0 | docs(97-18): record the coverage close |

46 commits at the close, each with the one trailer (`97-check.mjs trailers`).

## Surface delta

The built public surface differs from `97-surface-base.json` by exactly the move's nine lines, and the API surface gate reports 946 exports (943 at the base): three removed (`SignatureAnswer` type, `signatureAnswerFromSignatures`, `actedAnswerFromEvents`) and six added (`signatureOutcomeFromSignatures`, `actedOutcomeFromEvents`, `isHeld`, `LeafOutcome`, `SignatureOutcome`, `ActedOutcome`). The `barrel` judge's surface-compare and figure checks raised no reason; the run's `pnpm check:pr` printed `api-surface: 946 export(s) documented across 9 package(s)`.

## Mutation base and close (from plan 17, re-read by `landed close` at HEAD)

Counts are detected (killed plus timeout) over valid.

| File | normal base | normal close | static base | static close |
| ---- | ----------- | ------------ | ----------- | ------------ |
| SignatureMatch.ts | 14/14 | 19/19 | 16/16 | 21/21 |
| LeafNeeds.ts | 73/73 | 58/58 | 96/96 | 74/74 |
| SignatureHistory.ts | 109/110 | 109/110 | 143/144 | 143/144 |
| DecisionHistory.ts | 64/64 | 74/74 | 103/103 | 119/119 |
| PortAccess.ts | 51/51 | 51/51 | 75/75 | 74/75 |
| core static, pooled (equivalents leaving valid) | | | 433/433 | 431/431 |
| Remedies.ts | 288/288 | 284/284 | 353/353 | 349/349 |

Pooled core static comparison: 433/433 to 431/431, the acted rows' move from `LeafNeeds.ts` to `DecisionHistory.ts` read as no fall. Devtools static pooled: 353/353 to 349/349. `landed close` at HEAD prints: no open mutant an earlier file did not have, none on a line added or changed since the base, every close-clean file clean in both groups, every Ignored mutant on an added line Killed when run static, every score that fell lost only killed mutants.

`EQUIVALENT` entries (two, each with its reason):

- `SignatureHistory.ts:409` ConditionalExpression `false` on `row.resourceId === undefined ? undefined : makeResourceId(row.resourceId)`: `makeResourceId` is `Brand.nominal`, the identity at run time, so both arms return the same value for every row (the base's one survivor, at line 423 there).
- `PortAccess.ts:315` StringLiteral `""` on `need: "Always"`: `need` is read only as `call.need === "ByScope"` in `readScoped`, so `"Always"` and `""` take the same branch; the literal is a compile-time discriminant.

Unmeasured by this scorer, each with the reason that the committed gate measures it (the coverage close covers all four): `Walk.ts`, `index.ts`, `ScopedLeaf.ts`, `Predicate.ts`.

## Coverage base and close

Path-filtered runs (never `--project`); core 92 files, devtools 72 files at both base and close. Each touched file's covered over total, base to close, compared by cross-multiplication by `coverage close`.

| Package | lines | functions | branches | statements |
| ------- | ----- | --------- | -------- | ---------- |
| core total, base and close | 99.89 | 99.78 | 98.4 | 99.64 |
| devtools total, base and close | 99.83 | 99.52 | 98.78 | 99.71 |

Floors: core 95, devtools 90, both met on all four metrics.

| Touched file | base to close (lines; functions; branches; statements) |
| ------------ | ----------------------------------------------------- |
| SignatureMatch.ts | 5/5 to 5/5; 3/3 to 3/3; 3/3 to 7/7; 5/5 to 5/5 |
| LeafNeeds.ts | 34/34 to 31/31; 20/20 to 17/17; 32/32 to 24/24; 40/40 to 37/37 |
| SignatureHistory.ts | 65/65; 39/39; 28/28; 69/69 (unchanged) |
| DecisionHistory.ts | 54/54 to 58/58; 33/33 to 35/35; 7/8 to 11/12; 56/56 to 60/60 |
| PortAccess.ts | 61/61 to 59/59; 29/29; 12/12; 66/66 to 64/64 |
| Walk.ts | 167/167; 46/46; 104/107; 182/182 (unchanged, same three uncovered branches as the base) |
| ScopedLeaf.ts | 4/4; 3/3; 6/6; 5/5 (unchanged) |
| Predicate.ts | 178/178; 92/92; 67/67; 207/207 (unchanged) |
| Remedies.ts (devtools) | 166/166; 115/115; 67/67; 192/192 (unchanged) |

Two files sit below 100 percent on one metric, `DecisionHistory.ts` branches (7/8 to 11/12) and `Walk.ts` branches (104/107); both carry the same single or triple shortfall at the base, and `DecisionHistory.ts` gained four branches and covered all four.

## Madge verdicts

Three code commits since `phase_base` (`a0dce5a8`, `d13fe2ff`, `c5ab470e`), each with its madge line of 244 files and no cycle, from a clone of its own sha (`97-check.mjs circular` at HEAD: "3 code commits since phase_base, each with its madge line of 244 files and no cycle"). `pnpm circular` inside `pnpm check:pr` at HEAD also passed. No review fix exists, so there is no further madge line.

## `pnpm check:pr`

Run alone on HEAD `8e81bee0` in the background, stdin closed: **exit 0**, "ran 18 of 19 steps; `pnpm mutation` was skipped". The steps: typecheck, lint, circular, test:tstyche (both passes), coverage (319 files, 7074 tests, all files 99.68 / 98.74 / 99.61 / 99.84), test:bdd (34 files, 568 tests), spec:examples, spec:verify:strict, spec:gates, spec:claims, spec:api (`api-surface: 946 export(s) documented across 9 package(s)`), spec:package, example (7 files, 43 tests), spec:website-examples, website (45 pages), spec:publish, bench:self-test, surface:self-test. No `.vitest/`, `.stryker-tmp/` or `.website-doc-examples` remained afterwards.

## Earlier-phase ledger

`node 97-earlier-checks.mjs` at HEAD: **exit 0**, "earlier-checks: 121 runs, all match their rows". Every prediction held, so there is no `chore(97-18): reconcile the earlier-phase ledger with the landed commits` commit. The rows that read non-zero are the ledger's own computed rows, each as the ledger states: 85 `three-predicates`, 86 and 87 `pinned-check` rows (RegistryLease.ts, helpers.ts, ConfigurePrologue), 87 `prologue-shape`, 88 to 91 `pinned-check` rows, 92 `gatesfeed-body-held`, 93 `records` (5 entries), 94 `records` (4 entries), 96 `rule` (21 RULES entries), 96 `unchanged` (spec/overview.md), 96 `records` (2 entries), 96 `changesets` (3 added), plus the `--all-applied` rows of 90 and 91.

## Close and barrel results

### `97-check.mjs barrel` (run alone): exit 1, two reasons, one defect in the judge

```
the built entry packages/core/lib/index.d.ts names SignatureMatch: the leaf module stays out of the barrel
packages/core/src/index.ts is missing or names SignatureMatch
```

Every other check of `barrel` passed: `judgeBarrel` accumulates every reason, and these two are all it reported, so the build, the `surface-diff compare` (the nine lines exactly), gate 13's 946, the house-style and install gates (the packed install probe) and the exports-map check (no `SignatureMatch` in `packages/core/package.json`) held.

The two reasons are one defect. `judgeBarrel` refuses any text match of `\bSignatureMatch\b` in the built entry and in the source barrel. The move deliberately adds `export type { SignatureOutcome } from "./SignatureMatch.ts";` to `packages/core/src/index.ts` (line 578; `lib/index.d.ts` line 110): `SignatureOutcome` is one of the nine delta lines the same judge requires, and it is declared in the leaf module, so its type export must name that module. The shape judge requires exactly that line (`97-check.mjs` line 1941, `["./SignatureMatch.ts", true, "SignatureOutcome"]`; its self-test "a barrel with SignatureOutcome from the wrong module fails"), and `shape` passes. The two judges contradict each other on the same line of the same file. The plan's intent, the module out of the barrel and the `exports` map, holds: no value of `SignatureMatch.ts` is exported, no `export *` names it and the `exports` map has no entry for it.

Not corrected here. The only table row that lists `97-check.mjs` after plan 11 is `chore(97-18): correct a phase judge after the review`, conditioned on a judge edited after the review and reserved to the orchestrator; a commit with that subject made now would collide with the one made after the review (`97-check.mjs commit` requires exactly one commit with a table subject). The correction to make there: in `judgeBarrel`, replace the two `\bSignatureMatch\b` tests with one that refuses `SignatureMatch` in any statement of the barrel other than the single type group naming `SignatureOutcome` (for the built entry, the one `export type { SignatureOutcome } from "./SignatureMatch.ts";` line), keep the exports-map test as it is, and add a passing self-test row for that line beside the existing refusing rows (the `export *` and `import { signatureMatches }` forms of lines 4557 and 4561 and 4392 keep failing).

### `97-check.mjs close`: exit 1 at its third judge, `stray`

```
97-check.mjs base: ok: base: phase_base cdb174c98b37620bcb9351b84a64e6c82e8a6446 descends from 76eef07c with nothing outside .planning/ changed, on arch-wave-17, arch-wave-16 kept
97-check.mjs trailers: ok: trailers: 46 commits since phase_base, each with the one trailer
97-check.mjs stray exited 1
7ce8df32 chore(97-11): make the signature row's leaf-ness a standing rule touches AGENTS.md, scripts/check-house-style.mjs and has no explanation: it holds paths its table row does not give: AGENTS.md; it touches AGENTS.md, scripts/check-house-style.mjs, outside .planning/, so it is no metadata commit; no row of the disposition table names its sha; no STRAY_EXPLAINED entry names its sha
```

`close` stops at the first non-zero child, so the rest were run one by one, each its own process with stdin closed, in the close's order. Results:

| Judge | Exit | Reading |
| ----- | ---- | ------- |
| stray | 1 | the known item (1): the `chore(97-11)` row's `AGENTS.md`, misread as `scripts/AGENTS.md` by the judge; the commit is the plan's own (AGENTS.md takes exactly one added line) |
| unchanged | 0 | 372 files of 23 paths equal `phase_base`, 2 grown by the rule's commit only |
| net-held | 0 | 268 test files byte-identical, none deleted or renamed |
| base-pins-held | 0 | `LeafRowAgreement.test.ts` as its birth commit made it |
| shape | 0 | the eight files hold the rows as the move leaves them |
| rows --close | 0 | 210 base titles of 9 files, each with its fate, none open |
| rule | 0 | `signature-row-leaf`: 9 planted lines refused, 3 legitimate ones let through |
| stryker | 0 | both configs the base's, no line switches a mutant off |
| changesets | 0 | the Breaking minor for core, the patch for devtools and the pending changeset |
| quotes | 1 | the known item (2): `scripts/check-house-style.mjs:3722` names `signatureAnswerFromSignatures` (a planted-form fixture of the rule; the orchestrator's note said 3721, the same line) |
| records --close | 0 | including `check-doc-examples` and `spec:verify:strict` |
| proof | 0 | 4 code or gate commits, each one block of 7 steps |
| circular | 0 | 3 code commits, 244 files, no cycle |
| evidence --plan 05, 06, 08, 10, 11, 13, 17 | 0 each | every token seen failing |
| scan-ids | 0 | no id or phrase in the added lines |
| scan-forbidden | 0 | 676 added source and test lines judged |
| scratch-clean --check | 0 | |
| 97-mutation.mjs landed close, landed coverage-close | 0 | |
| 97-earlier-checks.mjs | 0 | 121 runs |

The per-commit `commit` judges were not run one by one; `stray` judges every commit's subject and paths against the table and reports only `7ce8df32`, and the plan-18 commit's own `commit` judge passed. So `close` is red on the two known items and `barrel` is red on the one new judge defect above; every other check passes.

## Reported to the owner

- **The `LeafNeeds` row that cannot be expressed under the row's new argument.** In `answers a relationship, a custom predicate and a signature` of `LeafNeeds.test.ts`, `assert.strictEqual(LEAF_VERDICTS.HasSignature({ matched: true, onFile: 0 }), "Held")` is the one removed assertion (table four of `97-ROWS.md`): a matched answer with nothing on file has no list under the row's new argument. Named in the rows ledger by file, title and exact text; nothing else was removed.
- **Literals that changed value:** none. No literal expectation changed value, only shape; every literal table of `LeafRowAgreement.test.ts` is as its birth commit made it (`base-pins-held`).
- **`pnpm spec:examples` between the move and the records:** green on the move commit (122 blocks compile, plan 12) and green at HEAD (`pnpm check:pr` step 7); no compiled spec fence names a removed symbol.
- **Unmeasured touched files:** `Walk.ts`, `index.ts`, `ScopedLeaf.ts`, `Predicate.ts` for mutation, because the committed gate measures them (coverage unchanged on all four, above).
- **The barrel judge defect** above, and the two known `close` items, for the review.
- **Optional rows:** none exist. No review fix exists, so there is no madge-verdict row, no re-taken-measures row and no judge-correction row; the earlier-phase ledger needed no reconcile commit.

## State of each flagged assumption

- **SROW-01** (an agreement test pins `askSignature`, the fixture judgement and the span over the signature and acted rows; `Remedies` is characterised): the rows are written and green (`LeafRowAgreement.test.ts`, plan 09), shown failing (plans 10 and 13) and green at HEAD (`pnpm check:pr`, 319 files, 7074 tests). Left to the review and the verifier: that each literal is the right behaviour, judged by the specification the row cites, never auto-resolved.
- **SROW-03** (the fixture judgement returns the row's outcome and `Remedies` reads held only through core's `isHeld`): pinned by the agreement and moved agreement tests and by the `shape` judge (`Remedies.ts` reads `isHeld`, compares with `"Held"` by hand nowhere). Left to the ADR and the review: that the outcome names are the right public vocabulary.
- **SROW-04** (the Breaking change ships with a Breaking minor changeset and an upgrade-guide entry, the surface records move together): `changesets`, `spec:api` (946) and the install probe pass. Left to the owner: whether a host reads `matched` or `onFile` anywhere this repository cannot see, reported through the Breaking changeset; and to the review and verifier: that the guide's prose tells a host exactly what to do.
- **SROW-05** (ADR-QD-210 records the phase, the amended ADRs, two mutation baselines re-taken): `records --close` passes and the mutation and coverage closes pass against their bases. Left to the review and the verifier: that each record sentence is the right account of the move and that the row files' tests expect the right behaviour.
- **WX-07** (no id or phase-relative wording in shipped text): `scan-ids` and `scan-forbidden` pass over the added lines (676 source and test lines judged). Left to the review: whether a sentence reads as written for a stranger.

## Deviations from Plan

**1. [Rule 3 - Blocking, reported not fixed] The barrel judge refuses the type export the move makes**
- **Found during:** Task 2 (`97-check.mjs barrel`)
- **Issue:** two `\bSignatureMatch\b` text matches in `judgeBarrel` contradict the shape judge and the nine-line surface delta (`SignatureOutcome` is declared in the leaf module).
- **Fix:** none. The only table row that edits `97-check.mjs` here is reserved to the orchestrator after the review, and a second commit with its subject would break the one-commit rule. The correction is stated above.
- **Files modified:** none
- **Verification:** the other `barrel` checks passed; `shape` passes.

**2. [Observation] `close` stops at its first red judge**
- **Found during:** Task 2
- **Issue:** `close` ran base, trailers and `stray` and stopped at `stray`, hiding every later judge, `quotes` included.
- **Fix:** ran the remaining judges one by one, in the close's order, each its own process with stdin closed (table above). `quotes` is the second known item and no other judge is red.

**Total deviations:** 1 reported judge defect, 1 observation. **Impact:** the plan's must-have that `barrel` passes is not met by the judge as written; every fact it checks holds.

## Issues Encountered

None beyond the two deviations. No second heavy runner ran beside another; no scratch file, `.vitest/`, `.stryker-tmp/` or `.website-doc-examples` is left; the tree holds no change but the owner's.

## Known Stubs

None.

## Threat Flags

None.

## Next Phase Readiness

The phase is closed apart from the code review: the orchestrator adds the optional post-review rows, and corrects the barrel judge in `chore(97-18): correct a phase judge after the review` together with the two known items (`stray`'s AGENTS.md row, `quotes`' fixture line). No requirement was marked complete; requirements close at verification.

## Self-Check: PASSED

- `97-coverage-close.json` exists; `8e81bee0` is an ancestor of HEAD, holds exactly its row's path with the one trailer (`97-check.mjs commit`, `landed coverage-close`).
- `pnpm check:pr` exit 0, earlier-phase ledger exit 0, `landed close` and `landed coverage-close` exit 0; `barrel` and `close` exit codes as recorded above, not hidden.

---
*Phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row*
*Completed: 2026-11-28*
