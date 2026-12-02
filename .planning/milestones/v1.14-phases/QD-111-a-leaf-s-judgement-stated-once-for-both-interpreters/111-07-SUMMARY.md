---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 07
subsystem: core
tags: [leaf-judgement, type-tests, compile-failure-evidence, tstyche]
requires:
  - phase: QD-111
    provides: "plan 06's single statement of the bit: LEAF_TRACE, LEAF_JUDGED and LEAF_JUDGEMENTS, the deny family typed by CompositeTag"
provides:
  - "LeafNeeds.tst.ts: the test a judgement's kind is decided by its outcome's type, seven positive pins"
  - "111-RED-EVIDENCE.md: six scratch edits each failing pnpm typecheck, and seven pins each seen failing once, quoted verbatim"
affects: [QD-111 plans 08 to 13]
actuals:
  tokens: 6500
  tasks: 2
  commits: 2
plan_head_before: 94bf68e25fafd4aaa0d89ea438b5cb041da428a8
plan_head_after: ae0e167e001c90d6f28c09c1607ec23c9d52f128
tech-stack:
  added: []
  patterns:
    - "a negative claim about the compiler is evidenced by a reverted scratch and its verbatim diagnostic; the kept pins are positive"
key-files:
  created: []
  modified:
    - packages/core/test/LeafNeeds.tst.ts
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md
key-decisions:
  - "The kept pins are positive only, so NOT_CALLABLE_PIN_BUDGET and its AGENTS.md table did not move."
requirements-completed: []
duration: 55min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 07: Dropping or Misplacing the Undetermined Bit Does Not Compile Summary

**Six scratch edits of the judgement table, the trace table, the fold table and the deny family each fail `pnpm typecheck`, and seven positive type pins hold the kind of each outcome family in `pnpm test:tstyche`; no production code changed.**

Commits: `227a2000` (`test(111-07): pin each outcome's judgement kind`), `ae0e167e` (`docs(111-07): record the compile failures and the pins`).

## The six compile failures

Each was run as `pnpm typecheck > reports/111-07-<letter>.txt` (exit 2) and undone with `git checkout -- <file>`; `git status --porcelain -- packages` printed nothing after each. Diagnostics are quoted verbatim in `111-RED-EVIDENCE.md`, `## Plan 07: the compile failures`.

| Scratch | Edit | Diagnostic |
| ------- | ---- | ---------- |
| (a) | `Walk.ts`: `evaluateHasRelationship` returns `deny("HasRelationship", "x")` | TS2345 at `Walk.ts(374,17)`: `'"HasRelationship"' is not assignable to parameter of type 'CompositeTag'` (plus TS6133 for the then-unused `RELATIONSHIP_DENIAL`) |
| (b) | `LEAF_TRACE.Undetermined` returns `LEAF_TRACE.Refused(...)` | TS2322 at `Walk.ts(171,40)`: `'EstablishedDenial' is not assignable to type 'MarkedDenial'` |
| (c) | `LEAF_JUDGED.Undetermined` set to `established(FALSE)` | TS2322 at `Predicate.ts(171,3)`: `cannot._tag` `"False"` is not `"True"` |
| (d) | `LEAF_JUDGEMENTS.Unknown` written `Refused` | TS2322 at `LeafNeeds.ts(366,14)`: `'"Refused"' is not assignable to type '"Undetermined"'` |
| (e) | `LEAF_JUDGEMENTS.ValueAbsent` written `Undetermined` | TS2322 at `LeafNeeds.ts(362,18)`: `'"Undetermined"' is not assignable to type '"Refused"'` |
| (f) | `LEAF_TRACE.Refused` adds `undetermined: false` | TS2322 at `Walk.ts(170,5)`: `'false' is not assignable to type 'undefined'` |

No scratch compiled, so no corrective `refactor` commit was needed.

## The seven pins

`LeafNeeds.tst.ts` gained one test, `a judgement's kind is decided by its outcome's type`: `ValueAbsent`, `NoneOnFile` and `NotHeld` are `RefusedJudgement` of themselves; `ReferenceAbsent` and `Unknown` are `UndeterminedJudgement` of themselves; `Extract<LeafJudgement<BinaryOutcome>, { readonly _tag: "Undetermined" }>` is `never`; `typeof LEAF_JUDGEMENTS` is `LeafJudgements`. Positive only: no `toBeCallableWith` or `toBeConstructableWith`, so `NOT_CALLABLE_PIN_BUDGET` is unchanged. Each pin was seen failing once with its expected type changed in the working copy (tstyche's text verbatim in `### Pins seen failing`), then restored from a copy; the final diff against `HEAD~` is the test plus the import lines.

## Gates at the test commit

`pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0 in both passes (92 files; 512 passed, 1 skipped in pass 1; 511 passed, 2 skipped in pass 2); `node scripts/check-house-style.mjs`: `683 file(s) clean (3 declared switch(es), 92 type-test file(s))`; `pnpm circular`: no cycle; characterisation audit exit 0 (`unchanged LeafJudgement.characterisation.test.ts`, `unchanged LeafVerdict.test.ts`, `ok LeafNeeds.tst.ts (header, imports and the two row-type pins only (OA-2))`). `git diff --quiet 94bf68e2 HEAD -- packages/core/src` holds.

## Deviations from Plan

**1. [Rule 1 - Scratch needed adjusting] Two pin scratches changed form**
- **Found during:** Task 2
- **Issue:** the planned scratch of the `never` pin (`never` to `HeldJudgement`) fails with "The type argument cannot be of the 'never' type" (the subject is `never`, which `rejectNeverType` refuses), which shows the option and not the pin; and swapping the last pin's expected type for an unrelated one first failed on an unused import.
- **Fix:** the `never` pin's scratch changed the extracted tag to `"Refused"` (so the subject is `RefusedJudgement<"NotHeld">`, not `never`); the last pin's scratch writes `LeafJudgements["Held"]`. Both fail with "is not the same as type" and are recorded verbatim.
- **Files modified:** none kept.

**2. [Rule 3 - Blocking] The import statements of `LeafNeeds.tst.ts` changed**
- **Issue:** the plan says added lines only, but the new test needs `LEAF_JUDGEMENTS`, `BinaryOutcome`, `LeafJudgements`, `RefusedJudgement` and `UndeterminedJudgement`, and a second import of the same module would duplicate it. The audit's rule 5 allows import lines to change in this file; it exited 0.
- **Commit:** `227a2000`

## Known Stubs

None.

## Threat Flags

None. T-111-16 is mitigated: the six recorded failures show the misplacements are refused by `tsc`, and the seven pins run in `pnpm test:tstyche`, which `pnpm check` runs.

## Self-Check: PASSED

- `227a2000` and `ae0e167e` are ancestors of HEAD; `packages/core/test/LeafNeeds.tst.ts` holds the test title once; `### Pins seen failing` appears once in the evidence file; `git status --porcelain -- packages` prints nothing.
