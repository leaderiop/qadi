---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 15
subsystem: devtools
tags: [gates-feed, failure-memo, effect-result, red-evidence]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the gates feed on `makeConfigure` and `makePairWriter` (plans 12 and 14), the base's memo pins GF1 to GF8 (plan 09) and their variants (plan 10)
provides:
  - `makeFailureMemo` at module scope in `GatesFeed.ts`, one instance per source (`registryFailures`, `askedFailures`), each read an `effect/Result` outcome run through its memo
  - `registryKey` and `askedKey` deleted
  - the memo commit's proof block (9 steps at exit 0) and madge line (244 files, no cycle)
  - four `## Plan 15` blocks, each of D-31's variants re-applied against the memo and seen failing
affects: [QD-95 plan 16 onward]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: ba462a3f0eaf9b201174990a80fa0280cbacf4a2
plan_head_after: bbbb45ae5071a377a49db686eb155fda07625c37
commits: 2

actuals:
  tokens: 4500
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["a source's read is an `effect/Result` outcome (`Result.fail(stated(thrown))` or `Result.succeed(read)`) handed to one closure that owns the failure key"]

key-files:
  created: []
  modified:
    - packages/devtools/src/model/GatesFeed.ts
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-COMMITS.md
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "no helper of our own for the outcome: `Result.succeed`, `Result.fail`, `Result.isSuccess`, `.success` and `.failure` of the installed `effect/Result` carry it"

requirements: [CPRO-04, WX-06]
requirements-completed: []

duration: 12 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 15: The gates feed's failure memo Summary

**`GatesFeed.ts` states "keep the previous `Failed` while its key repeats" once as `makeFailureMemo`, built twice with explicit type arguments; each read is a `Result` outcome (`registryOutcome`, `askedOutcome`) run through its source's memo, and the two hand key variables are gone.**

## Accomplishments

- Task 1 (tracer): `import * as Result from "effect/Result"` beside the other `effect/*` imports, the memo after `snapshotOf`, `registryFailures` and `registryOutcome` with the base's order (a held watch failure, then no registry, then `instances()` with the kept `Read` reference, a throw as `Result.fail(stated(thrown))`). `GatesFeed.failures.test.ts` passed 8 of 8 and the source typechecked.
- Task 2: `askedFailures` and `askedOutcome` the same way (no thunk is `UNHANDED`; the thunk is read through `inputs.held().questions`; the `Equal.equals` reference rule is unchanged). `registryKey` and `askedKey` appear nowhere in `src`, `test`, `spec` or `features`; no comment named them any more, so none needed re-pointing. The memo holds its key in its closure, compares it with `===`, forgets it first on every read, and reads the reason only as `failedOf`'s argument. `Gates.ts` is untouched, so no public `Failed` carries a key.
  Checks, all green before the commit: the whole devtools project (2113 tests), `test:tstyche packages/devtools` (75), `check-house-style.mjs` (654 files clean), `net-held`, `base-pins-held`, `shape`, `comments --stage memo`, `unchanged` (14 paths equal `phase_base`), `scan-ids`; after the commit `scan-forbidden` (1011 added lines) and `commit`.
- Task 3: `proof --record` for `602bd22d` wrote 9 steps at exit 0 (api-surface 943, surface equal at 948 exports over 10 entries, tstyche 75, vitest 2113, madge 244 files with no cycle). `## Plan 15` sits above its madge line. D-31's four variants were written against the memo on a scratch clone of HEAD and each run through `variant --plan 15`:

| Variant | Edit in the clone's `GatesFeed.ts` | Red GF rows | Whole devtools project |
| ------- | ---------------------------------- | ----------- | ---------------------- |
| `memo-reason-after` | the memo stores and compares `outcome.failure.reason` | GF1, GF5 | 5 of 2113 red (also GatesFeed.test.ts T2, G38, G43) |
| `memo-always-keep-after` | the `&& previousKey === key` term deleted | GF2, GF6 | 5 red (also T2, G38, G45) |
| `memo-remembers-after` | a closure-held `{ key, read }` cell no read clears, returned on a repeated key | GF3, GF7 | 2 red, those two |
| `memo-key-throws-after` | `stated`'s `try`/`catch` removed | GF4, GF8 | 6 red (also GatesFeed.test.ts T3, G46, QuestionsPanel.feed.characterisation 18, QuestionsPanel.thunk Q2) |

  Each variant failed exactly the two GF rows of its plan 10 twin and left the other six green. `earlier-checks`: 90 runs, all match their rows, `92-check.mjs gatesfeed-body-held` among them.

## Task Commits

1. **Task 1 (tracer) and Task 2: the memo, both sources** - `602bd22d` (refactor), one commit as the plan's table has one code subject
2. **Task 3: the memo's proof and its table seen failing against it** - `bbbb45ae` (docs)

**Plan metadata:** the commit that carries this summary with STATE.md and ROADMAP.md.

## Decisions Made

- The outcome type is `effect/Result` as the plan states; nothing in `effect/Result` was missing, so no helper of our own was written (`Result.succeed`, `Result.fail`, `Result.isSuccess`, `.success`, `.failure`).

## Deviations from Plan

None - plan executed exactly as written.

## Findings

- Deleting only the memo's per-read forget (`key = undefined;`) leaves the whole devtools project green (2113 of 2113), as deleting the base's two key clears did. The snapshot's previous read is then a `Read`, so a new `Failed` is built anyway; the forget guards against a memo that outlives its read, which `memo-remembers-after` writes. Recorded in that block.
- The memo does not change the write-after reach at the prologue (plan 13's note that GF5 to GF8 turn red with it): no prologue file was touched.
- The variants' whole-project reach is wider than the GF rows: `GatesFeed.test.ts` T2, G38, G43, G45, T3 and G46 and two react rows fail under them too, so those rows also pin the memo's behaviour.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-95-26 (a hostile `Error` whose `name` getter throws) is held: `stated` keeps its `try` and `memo-key-throws-after` fails GF4 and GF8. T-95-27 (the key leaking onto a public `Failed`) is held: the key stays in the memo's closure, `Gates.ts` equals `phase_base` and the surface compare is equal.

## Self-Check: PASSED

- `proof`, `circular`, `evidence --plan 15` (four tokens), `commit` for both subjects, `trailers` (38 commits since the base, each with the one trailer) and `scratch-clean --check` exit 0.
- Commits `602bd22d` and `bbbb45ae` are ancestors of HEAD; no scratch file is left in the repository, and `git status` shows only the owner's pre-existing working-tree state beside this summary.
