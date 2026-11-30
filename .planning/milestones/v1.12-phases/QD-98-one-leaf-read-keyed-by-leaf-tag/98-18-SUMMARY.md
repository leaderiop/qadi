---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 18
subsystem: mutation-testing
tags: [stryker, mutation-close, LEAF_READS, ScopedLeaf, PortAccess]
status: complete
requires:
  - 98-01 (the mutation base `98-mutation-base.json` and the scorer `98-mutation.mjs`)
  - 98-13 (the committed verdict, `verdict: lands`, which makes the static group pooled over PortAccess.ts, Walk.ts and Predicate.ts)
  - 98-14 to 98-16 (the code the close measures)
provides:
  - "`98-mutation-close.json`: the close of both core groups at 6b198ae1, judged by `compare` against the base"
affects:
  - 98-19 (the review and the phase close read the committed close record)
actuals:
  tokens: 88000
  tasks: 2
  commits: 1
plan_head_before: 6b198ae1e78f4e490e8888c4022ea7f210dc6b2c
plan_head_after: c33d8cc9d3e7fdb9e7be86d336dbdc1cb8e8b3dc
tech-stack:
  added: []
  patterns:
    - "A static RuntimeError whose reason is \"An error occurred outside of a test run\" counts as the detected counterpart of a normal-Ignored mutant on a changed line (a module-scope mutant that stops the suite loading)"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-mutation-close.json
  modified: []
key-decisions:
  - "The scorer defect the halted run found was fixed by the orchestrator in 6b198ae1 (chore(98-18): correct the phase judges before the mutation close), decided autonomously under the owner's complete-and-clean rule, before this continuation measured"
  - "A static run whose one open mutant was a Timeout on an unchanged line (DecisionHistory.ts:151, the service tag literal) was taken again, alone, on the same HEAD; the second run killed it. No EQUIVALENT entry, no test and no scorer edit"
requirements-completed: []
coverage:
  - id: D1
    description: "The mutation close of the nine touched core files, both groups on one HEAD, judged against the base: no score fell, no open mutant on a changed line"
    requirement: WX-05
    verification:
      - kind: other
        ref: "node 98-mutation.mjs compare (exit 0 at c33d8cc9; exit 1 on the first static run's Timeout, and exit 1 at 5afede3c before the scorer fix)"
        status: pass
      - kind: other
        ref: "node 98-mutation.mjs landed close (exit 0 at c33d8cc9; exit 1 in a scratch clone at 6b198ae1: found 0 commits)"
        status: pass
      - kind: other
        ref: "node 98-check.mjs stray (47 commits since phase_base, each explained) and commit \"docs(98-18): record the mutation close\""
        status: pass
    human_judgment: false
duration: about 25 min for this continuation (two static runs of about 7 min each, one normal run of 1 min)
completed: 2026-11-29
---

# Phase 98 Plan 18: The mutation close of the touched core files Summary

**I measured both core groups at `6b198ae1` with the corrected scorer and `compare` passes. No touched file's score fell. `PortAccess.ts` holds 44/44, with 7 killed mutants moved to module scope. `ScopedLeaf.ts` rises to 12/12. The static pool rises from 665/678 to 668/681. No open mutant stands on a changed line, so I did not need a kill commit.**

## Tracer: core normal

Measured by `node <D>98-mutation.mjs run close normal < /dev/null` on a scratch clone of HEAD `5afede3c`, alone (the owner's
`qadi-audit-fixes` vitest run was waited out before the start, never signalled), 1 min 7 s, dry run 2878 tests. Counts are
killed / timeout / survived / no coverage / valid (ignored in brackets); a score is (killed + timeout) / valid, compared with
its base as the integer cross-product close-detected x base-valid against base-detected x close-valid.

| File | Close | Base | Cross-product | Reading |
| ---- | ----- | ---- | ------------- | ------- |
| `PortAccess.ts` | 44 / 0 / 0 / 0 / 44 (31) | 51 / 0 / 0 / 0 / 51 (24) | 44x51 = 2244 vs 51x44 = 2244 | equal; 7 killed mutants fewer, all moved to module scope (the `LEAF_READS` table and `leafRead`), so Ignored in `normal` |
| `ScopedLeaf.ts` | 12 / 0 / 0 / 0 / 12 (2) | 11 / 0 / 0 / 0 / 11 (2) | 12x11 = 132 vs 11x12 = 132 | equal (100%), one killed mutant more |
| `PortDescription.ts` | 16 / 0 / 0 / 0 / 16 (11) | 16 / 0 / 0 / 0 / 16 (11) | 256 vs 256 | equal |
| `Errors.ts` | 1 / 0 / 0 / 0 / 1 (35) | 1 / 0 / 0 / 0 / 1 (35) | 1 vs 1 | equal |
| `DecisionHistory.ts` | 74 / 0 / 0 / 0 / 74 (50) | 74 / 0 / 0 / 0 / 74 (48) | 5476 vs 5476 | equal; 2 Ignored more (the description's intersection and `leafName`) |
| `SignatureHistory.ts` | 109 / 0 / 1 / 0 / 110 (39) | 109 / 0 / 1 / 0 / 110 (37) | 11990 vs 11990 | equal; the one survivor is the base's `EQUIVALENT` ternary (`:414`, not a changed line) |
| `RelationshipResolver.ts` | 29 / 0 / 0 / 0 / 29 (40) | 29 / 0 / 0 / 0 / 29 (38) | 841 vs 841 | equal; 2 Ignored more |
| `Walk.ts` | 263 / 0 / 11 / 2 / 276 (27) | 260 / 0 / 11 / 2 / 273 (27) | 263x273 = 71799 vs 260x276 = 71760 | above; the 13 open mutants are the base's 13, none on a changed line |
| `Predicate.ts` | 282 / 0 / 0 / 0 / 282 (22) | 282 / 0 / 0 / 0 / 282 (22) | 79524 vs 79524 | equal |

Open mutants on a line added or changed since `phase_base`: **none** in the `normal` group. The open mutants of the close are
`SignatureHistory.ts:414` (`ConditionalExpression -> false`, named in `EQUIVALENT` since the base) and `Walk.ts`'s thirteen
(`:426` and `:478` `StringLiteral -> ""` NoCoverage on the `?? "…"` fallback reasons; `:399`, `:414`, `:432`, `:547`, `:567`,
`:681`, `:695`, `:776`, `:799` `depth + 1 -> depth - 1` and `:696`, `:803` `{ concurrency } -> {}` Survived), each the base's
own, on lines the phase did not change.

Ignored `normal` mutants on changed lines, to be Killed in `static` (Task 2): `PortAccess.ts` 7 (`:431` `leafRead`, `:538`,
`:577`, `:623`, `:628`, `:633` the table's reads, `:611` the `LEAF_READS` object), and in each scoped description the
intersection-built object, its `port`/`method` literals, `wire`, `question`, `toQuestion`, `fromQuestion`, `invoke`, `make`,
`failure`, `none` and `leafName` (`DecisionHistory.ts` 15 at `:284`-`:329`, `RelationshipResolver.ts` 15 at `:319`-`:374`,
`SignatureHistory.ts` 14 at `:268`-`:331`). Most of those lines are changed only by re-indentation under the
`{ ...makePortDescription({ … }), leafName }` spread.

`.stryker-tmp/` was not left; `scratch-clean` removed the scratch root and `scratch-clean --check` passed. Nothing committed.

## Task 2 (halted at `compare`): static, normal again, record, compare

`run close static` (6 min 56 s), then `run close normal` again (1 min 5 s), both at HEAD `5afede3c`, alone; `record close`
exit 0; `compare` **exit 1**.

Static, per file (close / base, detected of valid): `ScopedLeaf.ts` 14/14 vs 13/13, `PortDescription.ts` 27/27 vs 27/27,
`Errors.ts` 36/36 vs 36/36, `DecisionHistory.ts` 120/120 vs 119/119, `SignatureHistory.ts` 144/145 vs 143/144 (the `EQUIVALENT`
`:414` ternary), `RelationshipResolver.ts` 64/65 vs 63/64 (the base's `"qadi/RelationshipResolver"` tag survivor at `:130`, not a
changed line). Pooled on `verdict: lands` over `PortAccess.ts`, `Walk.ts`, `Predicate.ts`: 668/681 vs 665/678 (668x678 = 452904
vs 665x681 = 452865, above). No open mutant stands on a changed line in either group, and every score holds or rises.

`compare` fails on one rule only: twelve Ignored `normal` mutants on changed lines that the `static` close does not report
Killed. In the `static` report each is `RuntimeError`, "An error occurred outside of a test run … Cannot read properties of
undefined (reading 'answer')", raised while the test files import (`PortFacts.characterisation.test.ts`, `Evaluate.test.ts`,
`Predicate.test.ts` and others): the mutant empties a port description at module scope, so the module graph fails to load.

| File | Line | Mutator -> replacement | Line text |
| ---- | ---- | ---------------------- | --------- |
| `DecisionHistory.ts` | 284 | ObjectLiteral -> `{}` | the `{ ...makePortDescription({ … }), leafName }` object |
| `DecisionHistory.ts` | 285 | ObjectLiteral -> `{}` | `...makePortDescription({` |
| `DecisionHistory.ts` | 297 | ObjectLiteral -> `{}` | `wire: {` |
| `DecisionHistory.ts` | 317 | ArrowFunction -> `() => undefined` | `make: (name, call) => ({ name, hasActed: call }),` |
| `SignatureHistory.ts` | 268, 269, 291, 318 | the same four | the same four lines of `signatureHistoryPort` |
| `RelationshipResolver.ts` | 319, 320, 336, 363 | the same four | the same four lines of `relationshipResolverPort` |

Neither closing route the plan allows is open. A test cannot turn a load failure into a `Killed`: while any existing test file
fails to import, the run errors outside a test. The existing files may not be edited. `EQUIVALENT` cannot name one either:
`judge()` looks for the static counterpart in `open` (Survived, NoCoverage or Timeout), and an entry with `status: "RuntimeError"`
matches no open mutant, so `equivalentReasons` reports it stale. These mutants are not equivalent anyway. The same thing held at
the base, where the rule did not fire because those lines had not changed yet: each scoped file counts 3 mutants fewer in
`static` than in `normal` (122/119, 147/144, 67/64). At the close it is 4 fewer (124/120, 149/145, 69/65); the fourth is the new
outer spread object. This is a scorer defect. The plan does not allow editing the scorer here; plan 19's
`chore(98-19): correct a phase judge after the review` row is where it gets fixed. Nothing was committed, and the unjudged
`98-mutation-close.json` was moved out of the tree (copy kept in the orchestrator's scratchpad, `evidence98-18/`).

## Continuation: Task 2 on the corrected scorer

After the halt, the orchestrator landed `6b198ae1` `chore(98-18): correct the phase judges before the mutation close` (see
Deviations). The continuation started on a clean tree at HEAD `6b198ae1`. The scratch root was absent, there was no `.stryker-tmp/`
and no `.vitest/`, and `landed base` passed. `check base` exits 1 by design at any commit after `phase_base` (`mustBeHead`), so
`landed base` stands in for it, as it did in the first run. The owner's `qadi-audit-fixes` checkout had a `waitrun.sh` loop
waiting to start a vitest run. It was never signalled. Its wait condition matches its own command line, so it did not start a
vitest or Stryker process during any of these runs.

Runs, each alone, in the background, stdin closed and waited on. Each one left no `.stryker-tmp/`.

1. `run close normal`: 1 min 4 s. The counts are exactly those of the tracer table above.
2. `run close static` (first): 7 min 10 s, with a load average near 19. `record close` exited 0. `compare` exited **1** on one
   reason: `packages/core/src/DecisionHistory.ts:151 still has an open Timeout mutant in the static close: StringLiteral -> ""`.
   That mutant replaces `"qadi/DecisionHistory"`, the `Context.Service` tag, on a line the phase did not change. It had no
   `coveredBy` and no `killedBy`, and it was Killed both in the base and in the halted run at `5afede3c`. The code it measures
   is byte-identical at `6b198ae1`, which changed `.planning/` only. A Timeout counts as detected in the score, so the file
   still read 120/120. `DecisionHistory.ts` is a close-clean file, though, and the scorer counts a Timeout as open. The run's
   report and record are kept outside the tree (scratchpad `evidence98-18b/static-run1.json`, `close-run1.json`).
3. `run close static` (second, same HEAD, nothing changed): 7 min 25 s. `DecisionHistory.ts` 120/120 Killed, 0 Timeout. Every
   other file is unchanged from the first static run.
4. `record close` exited 0, and `compare` exited **0**: "no file has an open mutant its base did not have, no open mutant sits
   on a line added or changed since the phase base, every untouched file closes equal to its base, every close-clean file is
   clean in both groups, every Ignored mutant on an added line is Killed when run static or stops the suite loading, and every
   score that fell lost only killed mutants".

Both groups of the record carry `head: 6b198ae1…`, the parent of the close commit. The record's `runtimeErrorMutants`
holds 4 per scoped description (`DecisionHistory.ts`, `SignatureHistory.ts`, `RelationshipResolver.ts`), all
`outsideTestRun`, and 0 in every other file. These are the twelve mutants of the halt table. They now count as the static
counterpart that empties a module-scope description.

### Close against base, per file

`normal` (detected / valid, base -> close):

| File | Base | Close | Reading |
| ---- | ---- | ----- | ------- |
| `PortAccess.ts` | 51/51 | 44/44 | equal (100%); 7 killed mutants moved to module scope (Ignored 24 -> 31) |
| `ScopedLeaf.ts` | 11/11 | 12/12 | equal (100%), one killed mutant more |
| `PortDescription.ts` | 16/16 | 16/16 | equal |
| `Errors.ts` | 1/1 | 1/1 | equal |
| `DecisionHistory.ts` | 74/74 | 74/74 | equal (Ignored 48 -> 50) |
| `SignatureHistory.ts` | 109/110 | 109/110 | equal; the survivor is the base's `EQUIVALENT` `:414` ternary |
| `RelationshipResolver.ts` | 29/29 | 29/29 | equal (Ignored 38 -> 40) |
| `Walk.ts` | 260/273 | 263/276 | above (71799 vs 71760); the 13 open mutants are the base's own |
| `Predicate.ts` | 282/282 | 282/282 | equal |

`static`. The committed verdict is `lands`, so the group is pooled over `PortAccess.ts`, `Walk.ts` and `Predicate.ts` and
compared per file elsewhere:

| Set | Base | Close | Cross-product |
| --- | ---- | ----- | ------------- |
| pooled `PortAccess.ts` + `Walk.ts` + `Predicate.ts` | 665/678 | 668/681 | 668x678 = 452904 vs 665x681 = 452865, above |
| `ScopedLeaf.ts` | 13/13 | 14/14 | equal (100%) |
| `PortDescription.ts` | 27/27 | 27/27 | equal |
| `Errors.ts` | 36/36 | 36/36 | equal |
| `DecisionHistory.ts` | 119/119 | 120/120 | equal (100%) |
| `SignatureHistory.ts` | 143/143 | 144/144 | equal (the `EQUIVALENT` `:414` survivor leaves valid on both sides) |
| `RelationshipResolver.ts` | 63/64 | 64/65 | above (64x64 = 4096 vs 63x65 = 4095); the survivor is the base's `:130` tag literal |

The static group's open mutants are `PortAccess.ts:315` (`need: "Always"` -> `""`, Survived), `SignatureHistory.ts:414`
(`EQUIVALENT`), `RelationshipResolver.ts:130` (the base's tag survivor) and `Walk.ts`'s 13 (the base's own). `compare` maps none
of them to a line added or changed since `phase_base`. `PortAccess.ts:315` sits in the pooled set, and the pool did not fall.

### Every open mutant and what closed it

- On a changed line, in either group: **none**, so the plan's skip rule holds and there is no kill commit. `98-COMMITS.md`,
  `98-RED-EVIDENCE.md` and `98-mutation.mjs` are unchanged. `EQUIVALENT` gained no entry.
- The twelve normal-Ignored mutants on changed lines in the scoped descriptions (the halt table) are closed by their static
  RuntimeError counterpart, "An error occurred outside of a test run". That rule is the scorer correction in `6b198ae1`. The
  other Ignored mutants on changed lines (`PortAccess.ts`'s 7 and the rest of each description) are Killed in `static`.
- Open mutants on unchanged lines (`SignatureHistory.ts:414`, `RelationshipResolver.ts:130`, `PortAccess.ts:315`, `Walk.ts`'s
  13) are the base's own, and the base-against-close rule allows them.

## Performance

- **Duration:** about 25 min for the continuation (normal 1 min 4 s; static 7 min 10 s and 7 min 25 s; judges and records)
- **Completed:** 2026-11-29
- **Tasks:** 2 of 2 (Task 1 from the halted run, Task 2 here)
- **Files modified:** 1 committed (`98-mutation-close.json`), plus this SUMMARY

## Task Commits

1. **Task 1 (tracer):** no commit, as the plan orders it
2. **Task 2:** `c33d8cc9` `docs(98-18): record the mutation close` (exactly `<D>98-mutation-close.json`; one trailer, read back)

The orchestrator's earlier `6b198ae1` `chore(98-18): correct the phase judges before the mutation close` is not counted in
this continuation's `commits:`, which is measured from it.

**Plan metadata:** the commit `docs(98-18): complete the mutation close plan`

## Verification

- `node <D>98-mutation.mjs compare`: exit 0 at `c33d8cc9`. Failing direction: exit 1 on the first static run (the Timeout
  above), and exit 1 at `5afede3c` in the halted run (the twelve RuntimeErrors).
- `node <D>98-mutation.mjs landed close`: `landed close: ok` at `c33d8cc9`. Failing direction: in a scratch clone at
  `6b198ae1` with the same record, it exits 1 with "exactly one commit must be "docs(98-18): record the mutation close", found
  0".
- `node <D>98-check.mjs stray`: "47 commits since phase_base, each explained".
- `node <D>98-check.mjs commit "docs(98-18): record the mutation close" <D>98-mutation-close.json`: passes.
- `scratch-clean` removed the scratch root, and `scratch-clean --check` passes. There is no `.stryker-tmp/` and no `.vitest/`,
  and the judged-path `git status --porcelain` is empty.
- Unchanged: `98-mutation-base.json`, `stryker.config.mjs` and every `stryker.*.mjs`. There was no full `pnpm mutation` and
  no `// Stryker disable`.
- Effect-native module check: not applicable (no source changed).

## Decisions Made

- The first static run's open Timeout was on an unchanged line, on a mutant that was Killed in the base and in the halted
  run, and the code was identical. I measured again, alone and on the same HEAD, and did not touch the judgement: no
  `EQUIVALENT` entry, no test and no scorer edit. The second run killed it. Both runs are named here, and the first run's
  report is kept outside the tree.

## Deviations from Plan

### Scorer correction (orchestrator, before this continuation)

**1. [Rule 1 - Bug] The static judge could not count a module-scope load failure as detected**
- **Found during:** Task 2 of the halted run (`compare` at `5afede3c`)
- **Issue:** twelve normal-Ignored mutants on changed lines empty a port description at module scope. In `static` they are
  `RuntimeError` "An error occurred outside of a test run", which neither a test nor an `EQUIVALENT` entry can close (see the
  halt section).
- **Fix:** the orchestrator decided it autonomously under the owner's complete-and-clean rule and landed it as `6b198ae1`
  `chore(98-18): correct the phase judges before the mutation close`. `98-mutation.mjs`'s `staticJudge` counts a static
  RuntimeError whose `statusReason` starts with "An error occurred outside of a test run" as the detected counterpart of a
  normal-Ignored mutant, and nothing else. `proof --record` reads the existing ledger. `LAYOUT_ROOTS` gains `features/`. The
  commit table gains this row (37 rows).
- **Files modified:** `98-mutation.mjs`, `98-check.mjs`, `98-earlier-checks.mjs`, `98-01-PLAN.md`
- **Commit:** `6b198ae1`

### Measurement

**2. [Rule 3 - Blocking] A Timeout on an unchanged line in the first static run**
- **Found during:** Task 2, the first `compare` of this continuation
- **Issue:** `DecisionHistory.ts:151` (`"qadi/DecisionHistory"` -> `""`) timed out under load. The mutant was Killed at the
  base and at `5afede3c`, on identical code.
- **Fix:** I ran `static` again, alone, on the same HEAD. The mutant was Killed, then `record close` and `compare` passed.
  Nothing was edited.
- **Commit:** none (measurement only)

### Precondition

**3. `check base` replaced by `landed base`.** `check base` exits 1 at any commit after `phase_base` (`mustBeHead`) by design,
so `landed base` was run, as in the halted run.

## Issues Encountered

- The owner's `qadi-audit-fixes` `waitrun.sh` was present during all three runs and was never signalled. Its wait loop matches
  its own command line, so it did not start a runner that overlapped them.

## User Setup Required

None.

## Next Phase Readiness

- Ready for 98-19 (the review and the phase close). The committed close record is what it reads.

## Self-Check: PASSED

- FOUND: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-mutation-close.json (tracked at c33d8cc9)
- FOUND: c33d8cc9 (ancestor of HEAD)
- FOUND: 6b198ae1 (ancestor of HEAD)

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*
