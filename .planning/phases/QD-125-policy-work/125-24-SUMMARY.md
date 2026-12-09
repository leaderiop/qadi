---
phase: QD-125-policy-work
plan: 24
subsystem: devtools
tags: [replay, spike, simulation, calibration, remedies]

requires:
  - phase: QD-125-policy-work
    provides: "criteria.json committed in plan 01 (git order is the proof); the agreement corpus and arbitraries of plan 17; the remedy requirement fold (Remedies.ts)"
provides:
  - "remediesByPath(policy, input) in Remedies.ts: each requirement at its tracePathKey path with the edit, skip or met mark remedyEdits builds"
  - "packages/devtools/spike/replay-source/: the candidate source (D-22), the ground truth, seeded records and the harness, run by the package script spike:replay"
  - ".planning/phases/QD-125-policy-work/spike/results.json: a measured value for every S1 to S5 measure and record, plus a detail scope"
affects: [125-25, 125-26, 125-27, 125-28, 125-29]

actuals:
  tokens: 22000
  tasks: 3
  commits: 3
plan_head_before: 07a83221b48acce167f6efe20980b5e6251c431d
plan_head_after: d1e203cb85504556273d682baf7b10455703c4dd

tech-stack:
  added: []
  patterns:
    - "a requirement fold that carries the way to each leaf as a linked trail, so the fold stays linear and stack-safe"
    - "a seeded measurement harness whose seeds, counts and generators are read from the committed criteria"

key-files:
  created:
    - packages/devtools/test/model/RemediesPath.test.ts
    - packages/devtools/spike/replay-source/Source.ts
    - packages/devtools/spike/replay-source/truth.ts
    - packages/devtools/spike/replay-source/records.ts
    - packages/devtools/spike/replay-source/harness.spike.ts
    - packages/devtools/spike/replay-source/vitest.config.ts
    - packages/devtools/spike/replay-source/tsconfig.json
    - .planning/phases/QD-125-policy-work/spike/results.json
  modified:
    - packages/devtools/src/model/Remedies.ts
    - packages/devtools/package.json

key-decisions:
  - "remediesByPath shares the one requirement fold (requirementsOf now answers each requirement with its trail), so POLICY_WALK_BUDGET for Remedies.ts stays 4 and the budget table and AGENTS.md need no edit"
  - "Judged readings are the stricter ones: three seeds pooled, the weaker of the allowed and denied variant per leaf kind, single-leaf questions in the corpus' own shape (ports wired with the rows they read), answered_share over generated drafts and not the record's own policy"
  - "calibration is also checked by an oracle that runs the seed through evaluate (truth.ts) and not through simulate, so uncalibrated_answered is not the source marking its own work"

patterns-established:
  - "Spike harness: the criteria file is the only source of seeds and counts; results.json is written as results[candidate][scope][name], with extras under scope detail"

requirements-completed: [DVPOL-04]

duration: 40min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 24: The replay-source spike's measurement Summary

**remediesByPath (each requirement at its tracePathKey path) and a replay candidate seeded from a record's recorded leaves, measured against evaluate on S1 to S5 into results.json, with no verdict and no criterion touched.**

Note on `requirements-completed`: copied from the plan's frontmatter; the orchestrator marks DVPOL-04 at phase close, and nothing here marks it. Plan 25 judges the numbers below.

## Performance

- **Duration:** about 40 min
- **Tasks:** 3 (one tracer, two auto)
- **Files:** 2 modified, 8 created

## Accomplishments

- `remediesByPath` in `Remedies.ts`: the requirement fold carries a trail of child indices, so each requirement is answered at the key `inspect` and `diffTraces` use for its leaf (`$`, `$.1.2`), with `Edit`, `Skip` or `Met`. A `Not` child and a deny row still take their index. `RemediesPath.test.ts` pins the path against `inspect` for every corpus and blocker question and 300 generated policies, and the edit labels and skips against `remedyEdits`.
- The candidate `Source.ts`, exactly D-22: base seed, recorded-leaf edits composed with `composeEdits`, calibration (empty `diffTraces` and empty `changesOf`), the draft rule (`Equal` to a recorded leaf, or `HasAction`, or `HasResourceAttribute`), `Failed`, and the refusals before any run (`Withheld`, `RecordedFailure`, `Erased`). Every verdict is the return of `simulate`; `evaluate` is imported only by `truth.ts`.
- The harness measures S1 to S5 and writes `results.json`. The seeds, counts and generator list are read from `criteria.json`; no bound is read or compared anywhere.

## Measured values (printed, not judged)

Each value is followed by the pre-registered threshold, for plan 25's convenience.

| Criterion | Scope | Measure | Measured | Threshold |
| --------- | ----- | ------- | -------- | --------- |
| S1 | all | misclassified_pairs | 0 | == 0 |
| S1 | all | answered_on_refused_records | 0 | == 0 |
| S2 | all | uncalibrated_answered | 0 | == 0 |
| S2 | built_to_fail | built_to_fail_counted | 100 | >= 100 |
| S3 | all | calibrated_share | 0.6925 | >= 0.6 |
| S3 | HasPermission | calibrated_share | 1 | >= 0.9 |
| S3 | HasRole | calibrated_share | 1 | >= 0.9 |
| S3 | HasAction | calibrated_share | 1 | >= 0.9 |
| S3 | HasRelationship | calibrated_share | 0 | >= 0.9 |
| S3 | HasActed | calibrated_share | 0 | >= 0.9 |
| S3 | HasNotActed | calibrated_share | 0 | >= 0.9 |
| S3 | HasSignature | calibrated_share | 1 | >= 0.9 |
| S3 | HasResourceAttribute | calibrated_share | 1 | >= 0.9 |
| S3 | pairs | answered_share | 0.3310 | >= 0.3 |
| S3 (record) | HasAttribute | calibrated_share | 0.6262 | not judged |
| S3 (record) | HasCustom | calibrated_share | 0 | not judged |
| S4 | source_module | policy_walk_identifiers | 0 | == 0 |
| S4 | harness | evaluate_imports_outside_ground_truth | 0 | == 0 |
| S5 | median_of_3_runs | end_to_end_median_ms | 500.98 | <= 10000 |
| S5 | slowest_chunk | chunk_p95_ms | 2.12 | <= 50 |
| S5 (record) | harness | chunk_size | 25 | not judged |

## How each measure was taken (the choices a reader of the verdict must know)

- **Seeds.** Each of the three seeds in `criteria.json` produces its own corpus run and 2,000 generated pairs, its own 100 erased, 50 withheld and 100 built-to-fail records, and its own draft draws (`rng(seed + 1)`), and the tallies are pooled: 6,000 generated records, 69 corpus-shaped records (the corpus, its blocker questions and the field-restricted one, once per seed), 17,670 generated pairs, 300 erased and 150 withheld records, 1,741 refused pairs. `built_to_fail_counted` is the smallest per-seed count.
- **Drafts.** Up to five per record, one per weakening kind that has a place in the policy (all nine generators), shuffled by the seeded generator. A draft equal to the record's own policy is judged separately (`detail.generated_records.identity*`): 0 misclassified.
- **S1 truth.** The record is captured from a sink on the real evaluation; the draft's truth is `evaluate(draft)` on the true input (fixtures, roles, permissions, attributes), classified by `changesOf(recorded outcome, truth outcome)`. A pair is misclassified when the source says `Same` and the truth has a change, or `Changed` with a kind other than the truth's first change. Erased records come from a sink's real `Redaction` projection (`Paths(["id"])`, `Paths([])`, `IdOnly`); withheld ones are written out as `minimalRecord` does (core keeps that builder private); failed records are the generated questions whose evaluation failed (631 of 6,000), counted into `answered_on_refused_records`.
- **S2.** `uncalibrated_answered` counts records answered `Same` or `Changed` that an oracle says do not reproduce. The oracle runs the source's seed through `evaluate` (not `simulate`) and compares the trace and change classes. Source and oracle disagreed on no record (`oracleDisagreements: 0`). Built-to-fail records are the three kinds of `builtToFailQuestions` (an allowed attribute under `not`, the criteria's denied attribute under `not`, a `HasCustom` leaf whose registered predicate answered true); only records the oracle verifies as not reproducing are counted: 100 of 100 generated per seed, all refused `DoesNotReproduce`.
- **S3.** `all` is the generated records only (corpus-shaped records add 0.0005 when included: `detail.calibrated_share_with_corpus` 0.6930); failed generated records stay in the denominator. Per leaf kind: each leaf variant over 40 sampled inputs per seed, made well formed the way the corpus' own questions are (action, resource, and the rows each port reads, an empty list being an answer), the failing ones left out and counted. The value is the weaker of the allowed and the denied variant. `answered_share` is over the generated records' pairs with generated drafts, corpus-shaped pairs included, the erased and withheld sets excluded; the draft equal to the record's own policy would answer exactly the calibrated records (0.6925) and is recorded only as `detail.answered_share_identity_draft`.
- **S4.** The house-style policy-walk scan (`scripts/lib/policy-walk-scan.mjs`, started on a copy in a scratch directory the way the gate does) over `Source.ts`: 0, with a planted `foldPolicyCases` violation counted as 1 as a control. The `evaluate` word in code (comments and strings blanked) outside `truth.ts`: 0.
- **S5.** 5,000 records of one base policy (a table with a deny row, a duty, an `anyOf`, a permission and a resource attribute) over inputs drawn from the corpus arbitrary, against the draft `DropAllOfPart`; 2,655 calibrate. Both passes chunked with `Effect.yieldNow` between chunks, `Effect.timed` per chunk. Chunk sizes 25, 50, 100 measured once each (p95 2.2, 3.8, 7.4 ms in the run that wrote the file) and 25 kept; three counted runs at 494, 503 and 501 ms. `chunk_p95_ms` is the worst of the three runs' p95.

## What the numbers are made of (for plan 25 and the owner)

- The three S3 per-kind values at 0 are not noise. `HasRelationship` and `HasActed` calibrate every allowed question and no denied one, `HasNotActed` neither variant. Cause, confirmed by running the seed: a denied `HasRelationship` over a wired resolver says "subject has no 'owner' relation" and is determinate; the seed carries no relationship rows, so the replay's port is unwired and says "no resolver could confirm the relation" and is undetermined (`ReasonChanged`, `UndeterminedChanged`). An allowed `HasNotActed` is allowed because the history port answered "no events"; the seed has no history rows, so the port is unwired and denies (`VerdictChanged`). The seed cannot say "this port answered nothing".
- With the sampled inputs left as drawn (ports unwired in the truth as well as in the replay) the same measure reads `HasRelationship` 1, `HasActed` 0.857 (the allowed 78 of 91), `HasNotActed` 0 (no allowed question exists there), and is recorded as `detail.<Kind>_single_leaf_unwired_ports`. It is not the judged value: an unwired port in the truth is not the corpus' own question shape, and it flatters the denied variants. The choice was made after a first run showed no allowed `HasNotActed` question under it, and both readings are in the file.
- `HasCustom` allowed 0 of 63: a registered predicate cannot be seeded (no form vocabulary, ADR-QD-055), as D-22 says.
- `HasAttribute` denied calibrates 129 of 206 and allowed 154 of 154.
- 1,214 of 6,000 generated records are `DoesNotReproduce`, 631 `RecordedFailure`; 5,093 generated pairs are `UnrecordedLeaf`; `answered_share` sits 0.031 above its bound. The source answered `Failed` for 78 generated pairs and in 16 of them the truth decided (`failedWhereTruthDecided`): not judged by S1 (only `Same` and `Changed` are), recorded.
- The answered pairs split 7,568 `Same` (identity pairs included) and 2,422 `Changed`; no misclassification in 17,853 judged pairs.

## Task Commits

1. **Task 1 (tracer): remediesByPath and one record end to end** - `c7f61eb4b` (feat)
2. **Task 2: S1, S2 and S3 measured** - `049de476f` (test)
3. **Task 3: S4 and S5 measured, results complete** - `d1e203cb8` (test)

**Plan metadata:** the commit that adds this file (docs).

## Files Created/Modified

- `packages/devtools/src/model/Remedies.ts` - `remediesByPath`, `RemedyAt`; the requirement fold carries a trail
- `packages/devtools/test/model/RemediesPath.test.ts` - path, requirement-set and position pins
- `packages/devtools/spike/replay-source/Source.ts` - the candidate source (seedOf, calibrate, against, replay)
- `packages/devtools/spike/replay-source/truth.ts` - the one `evaluate` importer: truth outcome, captured record, withheld record
- `packages/devtools/spike/replay-source/records.ts` - seeded questions, drafts, erased and built-to-fail sets, single-leaf questions
- `packages/devtools/spike/replay-source/harness.spike.ts` - S1 to S5 and results.json
- `packages/devtools/spike/replay-source/vitest.config.ts`, `tsconfig.json` - the spike's own runner and typecheck
- `packages/devtools/package.json` - the `spike:replay` script (reverted in plan 25)
- `.planning/phases/QD-125-policy-work/spike/results.json` - the measured values

## Decisions Made

See `key-decisions`. In short: one shared fold for the path, the stricter reading wherever the criteria text allowed two, and an `evaluate`-based oracle for calibration honesty.

## Deviations from Plan

None - plan executed exactly as written.

Owner-approved expectation changes: none. No existing test or pin was changed. `criteria.json` is untouched (`git log` shows only plan 01's commit; the diff against the phase base is the file's creation).

Two things stated for the record, neither a deviation: `Source.ts` indexes a policy's nodes by path with core's `foldPolicy`, a children-alike fold that the policy-walk scan does not count (S4 reads 0) but that is a policy traversal all the same, needed to join a trace path to the leaf the draft rule compares; and it reads two leaf tags by name (`HasAction`, `HasResourceAttribute`) because D-22 names them.

## Issues Encountered

None. The first S3 run, before the single-leaf questions were made well formed, is described above; its readings are kept in the file.

## Known Stubs

None.

## Threat Flags

None. The spike adds no network, auth or file-access surface; `results.json` and `node:fs` writes are in a directory outside `src` that plan 25 deletes.

## Notes for later plans

- 125-25: read `results.json` and `criteria.json` only; `scripts/lib/policy-walk-scan.mjs` and the harness show how S4 was taken. The spike directory, the `spike:replay` script and (if it stops) nothing else must go at the verdict; `remediesByPath` and `RemediesPath.test.ts` stay in `src` and `test` either way (plan flagged assumption). If the verdict stops, `remediesByPath` stays package-private and tested.
- 125-25, ADR "Measured" addendum: the figures above, including the cause of the three S3 misses, are the addendum's material. The harness is deterministic from the seeds apart from timings.
- 125-26: `Source.ts` exposes `seedOf` (a `Seeded` with the seed and the tree, or a refusal), `calibrate`, `against(calibrated, draft)` and `replay`. `ReplaySeed = Calibrated { input } | Unreplayable { reason }` as built there. The seed is the base plus the composed edits, applied with `composeEdits(...).apply(base)`.
- Any plan using `Remedies.ts`: `requirementsOf` now answers `ReadonlyArray<Located>` (requirement and trail), not requirements; `remediesByPath` is exported from the module and not from the barrel. A `Not` child and a deny row still take their index, so the paths of the leaves after them match the trace.
- `pnpm exec tsc -p packages/devtools/spike/replay-source/tsconfig.json --noEmit` typechecks the spike (the root test config does not include `spike/`).

## Self-Check: PASSED

- Files: Source.ts, truth.ts, records.ts, harness.spike.ts, vitest.config.ts, tsconfig.json, RemediesPath.test.ts and results.json exist.
- Commits `c7f61eb4b`, `049de476f`, `d1e203cb8` are on the branch; `git rev-list --count` from the ledger base gives 3.
- Every `criteria[].measures[]` and `records[]` entry has a value in results.json; `tsc -p tsconfig.test.json`, the spike's tsconfig, `node scripts/check-house-style.mjs` (policy-walk budget for Remedies.ts still 4), and the devtools model tests (135 files, 2,704 tests) pass.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
