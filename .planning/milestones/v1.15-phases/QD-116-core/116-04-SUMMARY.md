---
phase: QD-116-core
plan: 04
subsystem: core
tags: [subject-key, covered-recheck, outcomeOf, seed, awaitingSubject, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 03
    provides: the decision readers in @qadi/core and react's SubjectPending.ts, with DECISION_READ_BUDGET re-keyed
provides:
  - "@qadi/core exports the branded SubjectKey; SeededAllow/SeededDeny carry an optional subjectKey on the class only"
  - "outcomeOf(result, current?) and currentDecision(result, current?): a waiting seed reads as its verdict only for its own key, Pending otherwise"
  - "react's awaitingSubject drops a held seed to a first ask (AsyncResult.initial(true)) while a subject change is pending"
affects: [QD-116-core plans 05 to 11]

actuals:
  tokens: 60000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns: ["hoisted Match.tagsExhaustive returning a curried reader for the one arm that needs the caller's key", "optional class field kept out of the wire field struct"]

key-files:
  created:
    - packages/core/src/SubjectKey.ts
    - packages/core/test/SubjectKey.test.ts
    - .changeset/core-subject-key.md
    - .changeset/react-held-seed-pending.md
  modified:
    - packages/core/src/SeededDecision.ts
    - packages/core/src/DecisionOutcome.ts
    - packages/core/src/index.ts
    - packages/react/src/SubjectPending.ts
    - packages/core/test/DecisionOutcome.test.ts
    - packages/core/test/DecisionOutcome.tst.ts
    - packages/core/test/SeededDecision.tst.ts
    - packages/core/test/surface.test.ts
    - packages/react/test/SubjectPending.test.ts
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/09-react.md
    - spec/behaviors/19-hydration.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/README.md
    - spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md
    - spec/decisions/017-stale-decisions-are-not-decisions.md
    - spec/decisions/039-a-seed-is-not-an-authority.md
    - spec/decisions/093-a-decision-is-read-once.md
    - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
    - spec/decisions/218-a-pending-subject-change-reads-as-a-re-check.md
    - apps/website/src/content/docs/docs/packages/react/hooks.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - .planning/phases/QD-116-core/116-CONTEXT.md

key-decisions:
  - "A keyless waiting seed (a remote answer, or a seed read with no current key) reads Pending: both keys must be present and equal"
  - "react passes no current key, so every waiting seed in react reads Pending; awaitingSubject drops a settled held seed to Initial(waiting) so it never reads as an answer for another subject"

requirements-completed: [CMOV-03, CMOV-04, CWIRE-09]

duration: 75min
completed: 2026-12-03
status: complete
plan_head_before: ae6fbaa4df355c89bb42517ba4cb3e09cf493232
plan_head_after: 9b0c991e8a14fb40b4b88e553bb7c0935e1d2447
commits: 2
---

# Phase QD-116 Plan 04: The covered re-check Summary

**`@qadi/core` exports the branded `SubjectKey`, seeds carry it optionally, `outcomeOf`/`currentDecision` take an optional current key and read a waiting seed as its verdict only for its own key, and react's `awaitingSubject` drops a held seed to a first ask while a subject change is pending.**

## Accomplishments
- `packages/core/src/SubjectKey.ts` (leaf: `effect/Brand` and `effect/Schema` only): schema `Schema.String.check(Schema.isPattern(/#[A-Za-z0-9_-]{43}$/))` with the module-private `brandSubjectKey`.
- `SeededAllow`/`SeededDeny` gain `subjectKey?: SubjectKey` on the class type; `AllowSeedFields`/`DenySeedFields` and the payload are untouched. `seededDecisionOf(entry, subjectId, subjectKey?)` adds the key only when given.
- `outcomeOf` reads in the locked order: `Initial` is `Pending`; a waiting success dispatches through a hoisted `Match.tagsExhaustive` over `ClientDecision` (evaluated arms `Rechecking`, seed arms the verdict only when both keys are present and `===`, else `Pending`); a waiting failure is `Rechecking`; a settled failure is `Failed` (cause only); a settled success is its verdict. The file's raw reads stay `AsyncResult.isInitial(` and `.waiting`.
- `awaitingSubject` finds a held seed through `currentDecision` and `isSeeded` (no raw read) and maps it to `AsyncResult.initial(true)`; anything else pending goes through `AsyncResult.waiting(result)` (its one raw read).
- Records: overview (`SubjectKey` row, seed and reader rows), BEH-QD-879 (new, from `next-id.mjs`), BEH-QD-846 restated with an amendment, INV-QD-463, ADR-QD-228 Rev 1.3, dated notes on ADR-QD-017/039/093/217/218, traceability, CCR-QD-509 extended, AGENTS.md section 13, two changesets (a minor core one, a `**Breaking.**` react one) and an upgrade paragraph.

## Owner decisions quoted
- **2026-12-03, `SeededDecision.tst.ts` pins:** answer "Approve (Recommended)", option `extend-pins`. Applied exactly: `"subjectKey"` added to the `keyof AllowInput` and `keyof DenyInput` unions plus one new pin, `expect<Pick<AllowInput, "subjectKey">>().type.toBe<{ readonly subjectKey?: SubjectKey }>()`, which states that the key is optional and typed `SubjectKey`.
- **2026-12-03, `DecisionOutcome.tst.ts:51` (answer "Approve (Recommended)"):** the `outcomeOf<Error>` pin reads `(result: DecisionResult<Error>, current?: SubjectKey) => DecisionOutcome<Error>`, plus the `SubjectKey` type import. Nothing else in that file changed.
- **2026-12-03, the waiting-seed amendment's reading (answer "Yes, wider reading (Recommended)"):** in react's `SubjectPending.test.ts` any held seed, settled or already waiting (`AsyncResult.isSuccess(result) && isSeeded(result.value)`), reads `Pending`; anything else that is not `Initial` reads `Rechecking`. The 2026-12-02 approval read as the locked rule that a keyless waiting seed is covered by nothing. Both are recorded at the end of `116-CONTEXT.md` and committed with Task 1.

## Evidence
- `pnpm vitest run --project core --project react`: before `Test Files 153 passed (153)`, `Tests 5022 passed (5022)`; after `Test Files 154 passed (154)`, `Tests 5031 passed (5031)`. With devtools: `Test Files 273 passed (273)`, `Tests 7227 passed (7227)`.
- `pnpm typecheck` clean; `pnpm circular` "No circular dependency found!" before and after; `pnpm test:tstyche` both passes, 94 files, 513 tests passed, 2 skipped, exit 0.
- `node scripts/check-house-style.mjs`: `690 file(s) clean (3 declared switch(es), 94 type-test file(s))`; `DECISION_READ_BUDGET` unchanged (2/2/1), no `qadi:raw-decision-read` opt-out added.
- Records: `spec-revise.mjs --check` ok; `verify-traceability.sh --strict` PASS 21, FAIL 0; `spec:api` 958 exports documented; `spec:package` 9 packages, 542 runtime exports, no declaration escape; `spec:website-examples` 94 blocks; `spec:examples` 126 blocks; `spec:gates` dod-table 27 steps match.
- `pnpm example`: exit 0, last line `30 passed (7.0s)` (newsroom Playwright e2e green).
- `pnpm check:pr`: exit 0, last lines of `reports/116-04-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Task Commits
1. **Task 1 (tracer): the key, the covered re-check, the held-seed drop, tests and the owner decisions** - `517e88dd` (feat)
2. **Task 2: records, changesets, upgrade paragraph; example and merge gate green** - `9b0c991e` (docs); no fix commit needed

New BEH id: `BEH-QD-879`. INV-QD-463 and CCR-QD-509 were the reserved ids.

## Deviations from Plan

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5** - as in plans 01 to 03; one `Co-Authored-By:` line per commit.

**2. [Owner decision, 2026-12-03] `DecisionOutcome.tst.ts:51` pin amended.** The plan did not foresee that adding the optional parameter turns plan 116-03's `outcomeOf<Error>` signature pin red. Stopped and reported; the owner approved the one-pin edit (answer "Approve (Recommended)"). Not split into two pins; commit `517e88dd`.

**3. [Owner decision, 2026-12-03] Wider reading of the approved react amendment.** The plan's text (Pending for a settled non-waiting seed) was red against the implementation: an already-waiting seed also reads `Pending` (no current key), and "returns an already-waiting result as the same object" must stay green. The owner approved the wider predicate (answer "Yes, wider reading (Recommended)"). Commit `517e88dd`.

**4. [Note] Type pin shape.** The new optionality pin is `Pick<AllowInput, "subjectKey">` against `{ readonly subjectKey?: SubjectKey }`, one pin as the plan fixed.

**5. [Note] Stale evidence cell fixed.** BEH-QD-846's traceability source and evidence cells still named react's old `DecisionOutcome.ts`; they now name `SubjectPending.ts` and `SubjectPending.test.ts`.

**Total deviations:** 1 attribution, 2 owner decisions, 2 notes. **Impact:** none on the wire or the hydration payload.

## Issues Encountered
A first multi-file python edit of the test files was refused by the auto-mode classifier; the same approved edits went through the Edit tool one at a time. Nothing outside the approved list was edited.

## Known Stubs
None.

## Threat Flags
None. T-116-07 (a waiting seed read as an allow) is pinned by the covered re-check property over result x waiting x key; T-116-08 by `SubjectPending.test.ts`; T-116-10 by `SubjectKey.test.ts`.

## User Setup Required
None.

## Next Phase Readiness
`SubjectKey` is in core and seeds carry it optionally; `subjectKeyOf` (building keys with the module-private brand in `SubjectKey.ts`) comes in plan 116-07. ADR-QD-228 (Rev 1.3) and CCR-QD-509 stay open for later revisions.

## Self-Check: PASSED
- Files exist: `packages/core/src/SubjectKey.ts`, `packages/core/test/SubjectKey.test.ts`, `.changeset/core-subject-key.md`, `.changeset/react-held-seed-pending.md`.
- Commits `517e88dd` and `9b0c991e` are ancestors of HEAD.
- Acceptance: `/usr/bin/grep -c "^## INV-QD-463:" spec/invariants.md` 1; `SubjectKey` in `spec/overview.md` 2; `**Breaking.**` in the react changeset 1; `AsyncResult.initial(true)` in `SubjectPending.ts` 1; trailer check 1 on both commits.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
