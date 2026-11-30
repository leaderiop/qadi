---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 04
subsystem: core
tags: [effect, authorization, rules-walk, deny-rules]
requires:
  - phase: QD-101
    provides: "101-03 mark on Trace and at the leaves (isUndetermined, denyMarked, denyFor)"
provides:
  - "evaluate: an undetermined Deny row applies as a refusal named rules[i] could not be established"
  - "the mark propagated through AllOf, AnyOf, Labeled, Obliged and Rules (Not untouched)"
  - "matrix, soundness property and consequence pins in UndeterminedDeny.test.ts"
affects: [101-05, 101-09, 101-10]
actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: d6a7abe95c6ed8566a24a060b3d6fc1134202e0a
plan_head_after: 6d26fd401fcd46377df3ef8e5ca9db0771d8facc
tech-stack:
  added: []
  patterns: ["conditional denyMarked/deny at each composite denial", "reference reading folded with foldPolicyCases at (polarity, optimism)"]
key-files:
  created: []
  modified:
    - packages/core/src/Walk.ts
    - packages/core/test/UndeterminedDeny.test.ts
key-decisions:
  - "A Deny row whose condition is undetermined takes part in the walk exactly like an applying Deny (same stop points); an undetermined Permit row is remembered by index (firstUndeterminedPermit) and never applies"
  - "The soundness property draws half its pairs forced open (filter on the reference) because a plain draw left 41 to 85 of 600 open; the property itself is unchanged"
requirements-completed: [DENY-01, DENY-03, DENY-04]
duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 04: The rules walk refuses an undetermined deny row Summary

**`evaluate` now refuses a table whose Deny row could not be asked, names the row (`rules[0] could not be established`), and carries the mark through every composite without moving a stop point.**

## Accomplishments

- `step` in `evaluateRules` reads `trace.undetermined` (never the reason): an undetermined Deny row applies, an undetermined Permit row does not apply and sets `firstUndeterminedPermit`. The deciding branch builds `rules[i] could not be established` (marked), `no rule applied` marked iff an open Permit row was evaluated, and `rules[i] denied` marked exactly when an evaluated open Permit row could have beaten it (any under `PermitOverrides`, a lower index under `FirstApplicable`, never under `DenyOverrides`).
- `AllOf` marks its denial iff the denying child is marked, `AnyOf` iff any denied child is (new `AnyOfFold.undetermined`), `Labeled` and `Obliged` copy the child's mark (Labeled by conditional spread, so an established node never carries the key). `Not` is untouched.
- 36-cell matrix (3 combinings x effect x condition x second row) with every verdict, reason and mark written as a literal; every case compares sequential and `concurrency: "unbounded"` traces.
- Seeded soundness property (`seed: 7331`, 600 runs, Not-free and custom-free samples, at least 200 open): open reference means a marked denial, an allow survives the pessimistic reading, an unmarked denial survives the optimistic one. It passed first time, no counterexample.
- Pins: `not` over a marked denial allows unmarked, conjunct order (the relationship port is asked zero times in the reversed order), null versus missing level, empty resource, FirstApplicable ordering, idempotency, empty table, reason text, marked refusal after an open permit, composites.

## Task Commits

1. **Task 1 (tracer): step, deciding branch and reason** - `eaacdd3a` (feat)
2. **Task 2a: the mark through the composites** - `5d1cc7d6` (feat)
3. **Task 2b: matrix, property and consequence tests** - `6d26fd40` (test)
4. **Task 3** needed no commit: no existing test moved.

## Decisions Made (autonomous)

- Open Permit rows are tracked by lowest index only (`firstUndeterminedPermit ??= index`); the mark rule needs only "is there one" and "is it below the deciding index". Rejected: a list of indexes (never read).
- The polarity reference reuses `LEAF_VERDICTS` and `isUndetermined` for leaf answers and `foldPolicyCases` for the fold, so it restates only the combining laws. Rejected: a hand-written leaf evaluator (a second statement of the matcher).
- The nine-leaf pool and one-or-two-leaf conditions for the wrapped samples: reaching 200 open samples from `policyArbitrary` alone was not possible (41 to 85 of 600), so half the draws are filtered to open worlds. Rejected: raising `numRuns` (plan fixes 600) and editing `answerWorldArbitrary` (101-01's file).

## ax03

- `effect/Match` and a lookup table were considered for `step`'s effect branching: the branch is a three-way boolean on already-computed facts, not a `_tag` dispatch, so neither fits (and `Match` on the hot per-row path is the cost AGENTS.md section 5a measures).
- `Schema`/`Predicate` modules do not apply to a conditional object spread. In tests, `Policy.foldPolicyCases` and `foldPolicy` are the repo's own exhaustive fold and were used instead of hand recursion.

## changed_tests

None. No existing test expectation moved: the whole core suite, the other six packages (3922 tests) and the BDD suite (568) passed with the walk change and no edit to an existing test. The four D-09 tests, the sealed-row describe of `Predicate.test.ts`, `PredicateWhenSteps.ts` and `predicates.feature` are byte-identical to the phase base; `Rules.test.ts` is unchanged (broken-lookup case passes).

## predicate_red

First counterexample of each still-red `predicate-agreement` test (all three: the old translation admits or asks differently from the new walk; closed by 101-10):

- `PROPERTY: the two interpreters agree, row by row`: a `Rules` table whose first condition is a `Labeled` `Rules` holding a `HasResourceAttribute("level", Lt("NaN"))` row with an out-of-union effect (read as Deny): the evaluator now refuses, the translated predicate admits (`actual: true, expected: false`).
- `PROPERTY: on resource-free trees the two interpreters make the same port calls and end the same way`: `FirstApplicable [Deny HasActed("never"), Deny HasNotActed("never")]` with `never` answering `Unknown`: the evaluator asks `acted:never` twice, the old translation once.
- `PROPERTY: a translation that succeeds agrees with the evaluator on every row, and a failure is typed`: a `Rules` table `[Permit AnyOf[ownerId Eq subjectId], null-effect Labeled level Gte 1 row, ...]`: the evaluator refuses where the old translation admits (`actual: true, expected: false`).

Window state after this plan: `evaluate` closed; `open: toPredicate :: 3 failing`, `open: explain :: 3 failing`, `open: predicate-agreement :: 3 failing`; no `OUTSIDE ::` and no `closed:` line.

## Deviations from Plan

**1. [Acceptance form] The title grep `(D-[0-9]|101-)` matches `ADR-QD-214`**
- The criterion's pattern also hits the `(ADR-QD-214)` suffix every describe of this file has carried since 101-01 (`QD-2` contains `D-2`). The intent (no CONTEXT decision ids or plan numbers in titles) holds: no title contains `D-05`-style ids or `101-`. Documentation only.

**2. [Rule 3 - Blocking test shape] Soundness property draws half its pairs forced open**
- Found during: Task 2. Plan asked for 600 runs and at least 200 open; the natural draw gave 41 to 85. Fix: wrap samples under a deny or permit row from a leaf pool and filter half the draws to open worlds. Files: `UndeterminedDeny.test.ts`. Commit `6d26fd40`.

**3. [Detail] Idempotency pin compares traces and verdict, not whole decisions**
- A decision carries a wall-clock duration that differs between two runs by design; the trace and the verdict are the deterministic part.

**Total deviations:** 3, all in test shape or documentation. **Impact:** none on behavior.

## Verification

- `101-red-window.mjs --open toPredicate,explain,predicate-agreement packages/core`: exit 0, 9 failing, all in the three opened keys; 3200 passed.
- `pnpm vitest run packages/devtools packages/react packages/http packages/audit packages/testing packages/promise`: 3922 passed. `pnpm --filter @qadi/features test`: 568 passed.
- `pnpm typecheck` and `pnpm lint` (house-style 650 files clean, 3 declared switches): exit 0. `Walk.ts`: `fnUntraced` 8, `switch (` 2, `undetermined: undefined` 0, no new `trace.reason` read.
- `PortAccess.ts`, `PortReading.ts` untouched.

## Known Stubs

None.

## Threat Flags

None. T-101-06 and T-101-07 are mitigated by the matrix, the property and the sequential/concurrent equality in every case.

## Issues Encountered

- `UndeterminedDeny.test.ts` is now about 740 lines; a split by describe is a later tidy-up, not done here.
- The ledger and sentinel files were kept in the session scratchpad (this worktree's git dir is inside the other checkout).

## Next Phase Readiness

101-05 owns the wire versions; 101-09 (`explain`) and 101-10 (`toPredicate`) close the nine remaining red tests listed above.

## Self-Check: PASSED

Commits `eaacdd3a`, `5d1cc7d6`, `6d26fd40` are on `audit-fixes`; `Walk.ts`, `UndeterminedDeny.test.ts` exist.
