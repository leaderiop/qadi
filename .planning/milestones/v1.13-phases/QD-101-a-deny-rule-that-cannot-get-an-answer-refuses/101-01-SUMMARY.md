---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 01
subsystem: testing
tags: [mutation-base, red-evidence, fast-check, vitest, rules, toPredicate, explain]

phase_base: 9a3743ce7eab4e9b6b64ef365e7661d1c97a546a
red_evidence: 101-RED-EVIDENCE.md

requires:
  - phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
    provides: effectiveEffect, ClosedUnionReaders.test.ts (the three-reader test pattern), 100-mutation.mjs and 100-RED-EVIDENCE.md (the analogs)
provides:
  - the mutation base of the eleven files the phase may touch, recorded at phase_base before any edit
  - 18 RED regressions (evaluate, toPredicate, explain) that fail on the unchanged source, and 8 green pins of what an established answer means
  - 101-red-window.mjs, the one statement of the still-red set and the plan that closes each entry
  - policyArbitrary draws "answers" and the answer worlds, so a property can draw undetermined answers
affects: [101-03, 101-04, 101-09, 101-10, 101-15]

plan_head_before: 9a3743ce7eab4e9b6b64ef365e7661d1c97a546a
plan_head_after: d824f3e0
actuals:
  tokens: 13800
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "RED describes and green pins told apart by describe title (-t \"is kept\" versus -t \"refuses in|explanation says\")"
    - "a closed WINDOW table of still-red describes, each with the plan whose SUMMARY closes it, checked against an unfiltered vitest JSON report"
    - "policyArbitrary draws option: default output byte-identical, answers swaps only the leaf entries of the per-tag Record"

key-files:
  created:
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-mutation.mjs
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-mutation-base.json
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-RED-EVIDENCE.md
    - .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-red-window.mjs
    - packages/core/test/UndeterminedDeny.test.ts
  modified:
    - packages/core/test/helpers.ts
    - packages/core/test/Predicate.test.ts

key-decisions:
  - "D-26 generators: fast-check extending helpers.ts policyArbitrary, not effect/Arbitrary: Arbitrary.schema (node_modules/effect/src/Arbitrary.ts:423) derives a value from a Schema, is not a fast-check arbitrary, and draws no port answers; rejected for AX-03"
  - "AnswerWorld absent values are missing properties (FastCheck.record requiredKeys), never undefined written, so a missing level is a resource with no level key and level: null stays a distinct present value"
  - "the RED explain describe holds three tests, all red on the base; the plan's second explain case (a table with no deny row says nothing about one) passes on the base, so it is folded into one test that first asserts the sentence is present"
  - "the ledger and spawn-toplevel sentinel for the commit guard were kept in the session scratchpad, because this worktree's git dir lives under the other checkout's .git"

requirements-completed: [DENY-02, DENY-04, AX-05, AX-06, AX-08]

coverage:
  - id: D1
    description: "The mutation base of the eleven touched files (Walk, LeafNeeds, Decision, Explanation, Simplify, Predicate, TraceDiff, SinkCodec, SinkWire, Inspect, HydrationEngine) is recorded at phase_base on the untouched tree, committed first"
    requirement: AX-05
    verification:
      - kind: other
        ref: "node .planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/101-mutation.mjs record base (11 files, phase_base 9a3743ce)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every RED regression per leaf kind (relationship, acted, ReferenceAbsent, null cell, string cell; DenyOverrides and FirstApplicable; PermitOverrides reason; toPredicate; explain) fails on the unchanged source on its assertion, with its text recorded"
    requirement: DENY-02
    verification:
      - kind: unit
        ref: "pnpm vitest run packages/core/test/UndeterminedDeny.test.ts -t \"refuses in|explanation says\" (18 failed, exit 1)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The pins of what an established answer means (ValueAbsent, missing resource key, NoneOnFile, undetermined permit row, not(...) unwired, failing lookup) pass on the unchanged source, sequential equal to concurrent"
    requirement: DENY-04
    verification:
      - kind: unit
        ref: "pnpm vitest run packages/core/test/UndeterminedDeny.test.ts -t \"is kept\" (8 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "policyArbitrary draws answers and the answer worlds exist; the default output is byte-identical, so every existing seeded property samples the same policies; the agreement properties pass on the base"
    requirement: AX-06
    verification:
      - kind: unit
        ref: "pnpm vitest run packages/core/test/Predicate.test.ts packages/core/test/Simplify.test.ts packages/core/test/Evaluate.test.ts (358 passed)"
        status: pass
    human_judgment: false
  - id: D5
    description: "101-red-window.mjs states the still-red set once and passes an unfiltered run only when every failing test sits in an opened entry"
    requirement: AX-06
    verification:
      - kind: other
        ref: "node 101-red-window.mjs --self-test (5 cases) and --open evaluate,toPredicate,explain over UndeterminedDeny.test.ts (exit 0, 12/3/3 failing)"
        status: pass
    human_judgment: false

duration: 15min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 01: Mutation base, RED regressions and answer generators Summary

**The eleven-file mutation base is recorded at `9a3743ce` before any edit, 18 RED regressions fail on the unchanged source (an undetermined Deny row still lets a later Permit win in evaluate, toPredicate and explain) beside 8 green pins of what an established answer means, and `policyArbitrary` can now draw the undetermined answers.**

## Performance

- **Duration:** 15 min (Stryker's three runs took 2 min, 35 s and 31 s)
- **Started:** 2026-11-27T09:37:00Z
- **Completed:** 2026-11-27T09:52:00Z
- **Tasks:** 3
- **Files modified:** 7 (5 created, 2 modified; no file under `packages/*/src`)

## Accomplishments

- Mutation base at `phase_base` 9a3743ce on the untouched tree: Walk 95.24, LeafNeeds 100, Decision 96.77, Explanation 99.13, Simplify 98.04, Predicate 100, TraceDiff 93.55, SinkCodec 96.77, SinkWire 100, Inspect 100, HydrationEngine 100. It is the first commit after `phase_base`.
- `UndeterminedDeny.test.ts`: 12 evaluate cases, 3 toPredicate cases and 3 explain cases, all failing on a verdict, reason, predicate or sentence assertion (never a compile or load error), and 8 pins that pass today and must pass after, each run sequentially and with `concurrency: "unbounded"` with the traces compared.
- `101-red-window.mjs`: a four-entry `WINDOW` (evaluate to 101-04, toPredicate to 101-10, explain to 101-09, predicate-agreement to 101-10), a self-test of five synthetic reports, and a run that passes only when every failing test sits in an entry whose closing plan has no SUMMARY. Run on the RED file with three keys open it exits 0 with 12, 3 and 3 failing.
- `helpers.ts`: `policyArbitrary({ draws: "answers" })` reaches all 16 tags with leaves that come back undetermined; `answerWorldArbitrary`, `answerWorldLayer`, `answerWorldResource` drive the ports from a world. The default output is identical to the old helper for four seeds and three option shapes (checked against `git show HEAD:...` in a removed scratch test).
- The three agreement properties pass on the base (both interpreters agree on the old reading); 10, 19 and 15 of their 120 sampled policies hold a Deny row over a leaf that can be undetermined. They turn red when 101-04 changes the walk and green when 101-10 moves the translation.

## Task Commits

1. **Task 1: scorer and mutation base** - `4e0882b6` (docs)
2. **Task 2: RED regressions, pins, evidence, red window** - `77911b2a` (test)
3. **Task 3: answer generators and agreement properties on the base** - `d824f3e0` (test)

**Plan metadata:** recorded in the `docs(101-01): complete ...` commit that follows.

## Files Created/Modified

- `.planning/phases/QD-101-.../101-mutation.mjs` - `record base|close` and `compare` over the three Stryker groups
- `.planning/phases/QD-101-.../101-mutation-base.json` - the base at `phase_base`
- `.planning/phases/QD-101-.../101-RED-EVIDENCE.md` - the failing text of every RED case, the pin count, the window runs and the agreement properties
- `.planning/phases/QD-101-.../101-red-window.mjs` - the still-red set and its checker
- `packages/core/test/UndeterminedDeny.test.ts` - RED regressions per reader and the pins
- `packages/core/test/helpers.ts` - `draws` option and the answer worlds
- `packages/core/test/Predicate.test.ts` - the translatable `leaf` also draws an unresolvable subject reference

## Decisions Made

- **Generators (D-26):** fast-check extending `policyArbitrary`. Rejected `effect/Arbitrary`: `Arbitrary.schema` (`node_modules/effect/src/Arbitrary.ts:423`) covers every tag but returns an effect `Arbitrary`, not a fast-check one, and draws no port answers (AX-03).
- **Absent values:** a missing property built with `FastCheck.record(..., { requiredKeys })` and a conditional spread, never `undefined` written (rejected: `clearance?: unknown` with `undefined` members, which would blur `level: null` and a missing key, the exact distinction the phase pins).
- **Explain RED shape:** three tests, each red on the base. Rejected: a separate "no deny row, no sentence" test, which passes today and would leave the describe not fully red; it is asserted inside a test that first requires the sentence.
- **Window by describe title:** the window identifies an entry by file and top-level describe title, so a plan closing an entry needs no edit to a test, only its SUMMARY.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Acceptance grep over-matches the mandated describe titles**
- **Found during:** Task 2
- **Issue:** `grep -nE "D-[0-9]{2}|..."` matches inside `ADR-QD-214` (`QD-214` contains `D-21`), and the plan mandates ADR ids in the four describe titles, so the criterion as written can never print nothing.
- **Fix:** Ran the intended check with a boundary, `(^|[^A-Z])D-[0-9]{2}\b|DENY-|AX-0|Phase 101|101-0`: it prints nothing. No test title carries a requirement id, a CONTEXT decision id, a plan id or a phase number.
- **Files modified:** none
- **Verification:** the boundary grep is empty; the four describe titles are present (count 4)

**2. [Rule 1 - Bug] `as const` in the first draft of the evaluate loop**
- **Found during:** Task 2 (criterion scan before the commit)
- **Issue:** `for (const combining of ["DenyOverrides", "FirstApplicable"] as const)` breaks the no-`as` house rule and the plan's own grep.
- **Fix:** A typed `OVERRIDING: ReadonlyArray<P.Combining>`.
- **Files modified:** packages/core/test/UndeterminedDeny.test.ts (before its commit)
- **Committed in:** 77911b2a

---

**Total deviations:** 2 auto-fixed (1 blocking criterion wording, 1 bug caught before commit)
**Impact on plan:** none on scope; no production file changed.

## Issues Encountered

- This worktree's git dir is `/Users/mohammadalmechkor/Projects/Perso/qadi/.git/worktrees/qadi-audit-fixes`, inside the other checkout, which the session constraints forbid touching. The commit protocol's per-plan ledger and spawn-toplevel sentinel were therefore kept in the session scratchpad; `plan_head_before` (`9a3743ce`) was recorded from `git rev-parse HEAD` before the first commit.
- Stryker was run in the foreground, one invocation at a time, each under ten minutes; none exited non-zero (all scores above the break threshold).

## Known Stubs

None.

## Threat Flags

None: no source file, endpoint or trust boundary changed.

## Next Phase Readiness

- 101-02 (the decision record) and 101-03 (the mark) can start; the RED file, the pins, the base and the window exist.
- A later plan must run an unfiltered suite through `101-red-window.mjs --open evaluate,toPredicate,explain,predicate-agreement <paths>` until its own SUMMARY exists, and the `predicate-agreement` entry stays open until 101-10 (the properties go red from 101-04).

## Self-Check: PASSED

- `101-mutation.mjs`, `101-mutation-base.json`, `101-RED-EVIDENCE.md`, `101-red-window.mjs`, `UndeterminedDeny.test.ts`, `helpers.ts`, `Predicate.test.ts` exist; `git diff 9a3743ce..HEAD -- packages/core/src packages/devtools/src packages/react/src` is empty.
- Commits `4e0882b6`, `77911b2a`, `d824f3e0` are on `audit-fixes` and `git log --format=%s 9a3743ce..HEAD` lists `docs(101-01): record the mutation base` first.
- RED selection exits 1 (18 failed), `-t "is kept"` exits 0 (8 passed), `--self-test` reports 5 cases, the window run exits 0 with no `OUTSIDE` line, `pnpm typecheck` and `node scripts/check-house-style.mjs` pass.

---
*Phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses*
*Completed: 2026-11-27*
