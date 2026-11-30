---
phase: QD-95-the-configure-prologue-owns-the-held-input
fixed_at: 2026-11-28T00:00:00Z
review_path: .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-REVIEW.md
iteration: 3
findings_in_scope: 3
fixed: 3
skipped: 0
status: all_fixed
---

# Phase QD-95: Code Review Fix Report (iteration 3)

**Fixed at:** 2026-11-28
**Source review:** .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-REVIEW.md
**Iteration:** 3

**Summary:**
- Findings in scope: 3 (WR-01, IN-01, IN-02)
- Fixed: 3, one part of IN-02 held back (see below)
- Skipped: 0

## Fixed Issues

### WR-01: A read that re-enters `configure` publishes its stale result over the nested configure's snapshot

**Files modified:** `packages/devtools/src/model/GatesFeed.ts`, `packages/devtools/test/model/GatesFeed.reentry.test.ts`, `spec/README.md`, `spec/behaviors/28-devtools-screens.md`, `spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md`, `spec/decisions/208-the-configure-prologue-owns-the-held-input.md`, `spec/invariants.md`, `spec/traceability.md`
**Commit:** 752840e9
**Status:** fixed: requires human verification (logic change in re-entrancy handling; the red-then-green runs below are the evidence)

**Applied fix, both halves of the orchestrator's design:**
1. Stale publish. A feed-local `let generation = 0` inside `makeGatesFeed`'s body (never module scope). The configure steps bump it first (`const seen = ++generation`). The steps, `onRegistry` and `tick` each capture it before their reads and publish only when it is unchanged afterwards. Step order is otherwise as before (watch, asked read and cadence, registry read, publish). After a nested configure inside the outer thunk read, the outer steps' `cadence()` supersedes the nested run and forks one run over the held inputs (RE7 checks the held thunk is read once per interval).
2. Memo key drift. `makeFailureMemo` lost its closure `let key`; it holds a `WeakMap<R, string>` local to the memo (`R extends object`), recording the key of each `Failed` it builds. A new failure with the same key as `previous`'s entry returns `previous`, otherwise it builds a `Failed`, records its key and returns it. The memo holds no mutable variable. No public `Failed` carries the key (RE3 passes). `95-check.mjs shape` and `comments` accept the new form.

**Tests added** (`GatesFeed.reentry.test.ts`, RE6 to RE10; RE1 to RE5, GF1 to GF8, CH1 to CH6 and CP1 to CP9 untouched and green):
- RE6: a registry whose `instances()` configures the feed with a registry that reads fine; the snapshot's registry part is that registry's read.
- RE7: the same for the questions thunk; the asked part is the held thunk's answer, and after one interval the held thunk was read exactly once more and the outer thunk not again.
- RE8: key drift. The nested read leaves a `Failed` under key A stored while the outer read failed under key B; a later failure under B builds a new `Failed` stating B, not the stored A one.
- RE9: a registry notification whose read configures the feed with another registry publishes nothing over it.
- RE10: a tick whose thunk configures the feed with another thunk publishes nothing over it.

**Red-then-green (run in the main checkout, the test file added first, source untouched):**
- Against the HEAD source (6c5f9a06), `vitest run --project devtools packages/devtools/test/model/GatesFeed.reentry.test.ts`: 5 failed, 5 passed. RE6 (`expected [] to equal [ { id: 'b' ... } ]`: the stale empty registry read overwrote the nested one), RE7 and RE10 (`expected +0 to equal 1`: the stale empty answer overwrote the nested thunk's), RE8 (`expected 'Error: the failure of the source held...' to include 'the first failure'`: the stale overwrite shows the outer failure), RE9 (`expected [ Array(2) ] to equal [ { id: 'b' ... } ]`). RE1 to RE5 passed.
- With only the generation guard applied (closure key kept), the same file: 9 passed, 1 failed. RE8 alone stayed red (`expected 'Error: the first failure...' to include 'the failure of the source held last'`): the guard keeps the nested `Failed` in the store while the closure key is the outer read's, so a later failure under B returned the stored A one. This is the key-drift half shown red on its own.
- With the guard and the `WeakMap` memo: all 10 rows of the file pass, and `GatesFeed*` (3 files, 54 tests) pass.

The spec was edited in place and dated 2026-11-28, with no second revision bump of `spec/README.md` or `spec/traceability.md`: BEH-QD-814 (a second MUST for the overtaken read, the key-per-`Failed` requirement, prose and Pinned-by RE1 to RE10), INV-QD-436 (Source and Enforcement), ADR-QD-208 (Change History cell, the memo bullet, a new "a read the host code overtakes publishes nothing" bullet, the `MODULE_STATE_BUDGET` bullet, What enforces it, the "No behaviour moved" exceptions now two, a rejected-alternative line), the ADR-QD-169 note, the `spec/README.md` CCR-QD-487 entry, the BEH-QD-616/28-devtools-screens amendment banner (no `Pinned by` or `Enforcement:` in any banner or note), and the traceability rows for BEH-QD-814, INV-QD-436, ADR-QD-208 and the reentry test file. INV-QD-419 is byte-identical.

### IN-01: ADR-QD-208 says "Five code commits" and "each of the five commits"

**Files modified:** `spec/decisions/208-the-configure-prologue-owns-the-held-input.md`
**Commit:** 76dc0a25
**Applied fix:** `git log e32704f0..HEAD -- packages/devtools/src` lists seven commits at the time of the edit: four refactor commits (950e3356 pair writer, a615307a prologue move, ebcb4ef1 gates publish, 602bd22d memo) and three review fixes (51bbc54d, 6c5f9a06, 752840e9). The ADR now says so, says the fifth phase commit (97d00cbb) added the characterisation pins and changed tests only, that `pnpm circular` judged each of the five phase commits acyclic (the phase's own proof ledger has exactly those five blocks), and that the review fixes add no file and no import (checked: no import line differs between 602bd22d and HEAD in `packages/devtools/src`). The "after each of the five commits" line in What enforces it is reworded to the five phase commits and the close; "One commit for all five changes" became "all four code changes" (four source-changing commits). `pnpm circular` at the close: no cycle.

### IN-02: ADR-QD-208 describes the edited test files and the amended ADRs inconsistently

**Files modified:** `spec/decisions/208-the-configure-prologue-owns-the-held-input.md`
**Commit:** 76dc0a25
**Status:** fixed. The test-files half here; the Status-line half after the loop by the orchestrator, in the table commit `4b8b48ad` (see "After the loop").

- Fixed: the "No behaviour moved" paragraph said every existing devtools test except the prologue's contract file passes unedited. It now says "except the prologue's contract file and the three type tests added to `ExternalStore.tst.ts`".
- Held back, needs a decision: making ADR-QD-208's Status line agree with the four "amended 2026-11-28 (ADR-QD-208 ...)" statuses means editing the line `Accepted — amends ADR-QD-192 and ADR-QD-200; notes ADR-QD-169; keeps ADR-QD-191, ADR-QD-194 and ADR-QD-099`, which the phase judge pins verbatim: `95-check.mjs`, `const ADR208_STATUS` (line 1564), read at lines 1831 (ADR file) and 1840 (`spec/decisions/index.yaml` entry), with self-test rows at lines 3126 and 3131. I changed the three places (ADR-QD-208, `index.yaml`, the traceability row) to "amends ADR-QD-169, ADR-QD-192, ADR-QD-196 and ADR-QD-200; keeps ...", and `95-check.mjs records --close` then failed with exactly those two lines ("Status is not" and "has not the status"). Per the binding rule that judges are not edited, I reverted those three places to the pinned text before the commit, and `records --close` passes again. To close this half, the owner either approves editing `ADR208_STATUS` in `95-check.mjs` (and the ADR, index and traceability row together), or accepts the "notes" versus "amended" wording as is.

## Verification (run in the main checkout, no worktree: `workflow.use_worktrees` is `false`)

- `pnpm exec vitest run --project devtools --outputFile <scratchpad>`: 2124 tests passed (2119 before, plus RE6 to RE10); no `.vitest/` left. Run on the final source; the later commit touched only a spec file.
- `node scripts/run-tstyche.mjs`: 476 passed, 2 skipped (the expected skips), no failure.
- `node scripts/check-house-style.mjs`: 655 files clean.
- `pnpm spec:verify:strict`: PASS 21, FAIL 0, SKIP 0 (re-run after the final commit).
- `node scripts/check-doc-examples.mjs`: 122 blocks compile.
- `tsc -p tsconfig.test.json`: exit 0. `pnpm circular`: no circular dependency.
- Phase checks, from the repository root: `net-held` (136 files byte-identical), `base-pins-held`, `rows`, `shape`, `comments`, `scan-ids`, `scan-forbidden` (run after the commit, as it reads HEAD), `records --close`, `unchanged` (14 paths equal the base) and `trailers` all pass. `95-earlier-checks.mjs`: 90 runs, all match their rows.
- Mutation and coverage records (`95-mutation-close.json`, `95-coverage-close.json`) were taken before this fix and are not re-run or edited; `GatesFeed.ts` changed since.

## After the loop (orchestrator, decided autonomously 2026-11-28)

- **IN-02, the Status-line half.** ADR-QD-205 and ADR-QD-207 list under "amends" every decision they add dated notes to, so
  ADR-QD-208's status now reads `Accepted — amends ADR-QD-169, ADR-QD-192, ADR-QD-196 and ADR-QD-200; keeps ADR-QD-191,
  ADR-QD-194 and ADR-QD-099` in the decision, its `index.yaml` entry and its traceability row. The judge pins that line, and a
  review fix may touch no judge, so the change is a table commit: `95-01-PLAN.md` gains the row
  `docs(95-17): name every decision the prologue move amends in its status` (33 rows, 30 required), `95-check.mjs`'s
  `ADR208_STATUS` and `95-earlier-checks.mjs`'s row count move with it, in the one commit `4b8b48ad`. `records --close`,
  `--self-test` (710) and the earlier-checks `--self-test` (92) pass.
- **WR-01, a surviving mutant.** Stryker over the five model files after this iteration (the plan-19 invocation) gave 296
  killed, 1 timeout and 1 survivor: `++generation` → `--generation` in `GatesFeed.ts`, an equivalent mutant (the counter
  only needs to change), leaving the file at 99.21% against a 100% base. `11172d4f` replaces the counter with a token: each
  configure's steps make a fresh object and set `latest` to it, and a read publishes only when the object it saw is still
  `latest`, compared by identity. No equivalent mutant remains: `GatesFeed.ts` alone gives 126 of 126 killed. ADR-QD-208,
  BEH-QD-814 and the CCR-QD-487 row say "token" for "counter". The three GatesFeed test files pass (54).

---

_Fixed: 2026-11-28_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 3_
