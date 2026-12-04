---
phase: QD-116-core
plan: 03
subsystem: core
tags: [move, decision-readers, outcomeOf, raw-read-budget, doc-fence, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 02
    provides: the seed records in @qadi/core, so the readers can import them beside their definition
provides:
  - "@qadi/core owns DecisionOutcome<E>, DecisionResult<E>, outcomeOf and currentDecision, generic in the error with EvaluationError as the default"
  - "@qadi/react exports none of them; subjectPending and awaitingSubject live in packages/react/src/SubjectPending.ts, unchanged"
  - "DECISION_READ_BUDGET re-keyed (core DecisionOutcome.ts 2, SeededQuestion.ts 2, SubjectPending.ts 1) and the doc-fence trigger widened to @qadi/(react|core|effect-ui)"
affects: [QD-116-core plans 04 to 11]

actuals:
  tokens: 110000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["generic tagged enum via Data.TaggedEnum.WithGenerics<1> with a default type argument", "shared Pending/Rechecking typed DecisionOutcome<never>", "per-call Match.value for the one arm that carries the caller's error"]

key-files:
  created:
    - packages/react/src/SubjectPending.ts
    - packages/core/test/DecisionOutcome.test.ts
    - packages/core/test/DecisionOutcome.tst.ts
    - packages/react/test/SubjectPending.test.ts
    - .changeset/core-decision-readers.md
    - .changeset/react-decision-readers-moved.md
  modified:
    - packages/core/src/DecisionOutcome.ts
    - packages/core/src/index.ts
    - packages/react/src/index.ts
    - packages/react/src/QadiAtoms.ts
    - packages/react/src/components.tsx
    - packages/react/src/hooks.ts
    - packages/react/src/useGate.ts
    - scripts/check-house-style.mjs
    - scripts/lib/raw-decision-read.mjs
    - stryker.react.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/09-react.md
    - spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md
    - spec/decisions/093-a-decision-is-read-once.md
    - spec/traceability.md
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "DecisionOutcomeDefinition (the WithGenerics interface) is exported from DecisionOutcome.ts but kept out of the barrel; declaration emit and the packed-artifact gate accept it, so no new public name was needed (ADR-QD-228)"

requirements-completed: [CMOV-02, CMOV-05, CWIRE-09]

duration: 75min
completed: 2026-12-03
status: complete
plan_head_before: f640673bcdf0734c56b6ceba70ad30da0d9464db
plan_head_after: bfb03f48130466dfb213ea03f647220dd5f472b9
commits: 3
---

# Phase QD-116 Plan 03: Move the decision readers into core Summary

**`outcomeOf`, `currentDecision`, `DecisionOutcome<E>` and `DecisionResult<E>` moved from `@qadi/react` to `@qadi/core` (generic in the error, default `EvaluationError`, no change to any reading); react's `subjectPending` and `awaitingSubject` sit in `SubjectPending.ts`; `DECISION_READ_BUDGET` and the doc-fence trigger follow, with no re-export and no new opt-out.**

## Accomplishments
- `packages/core/src/DecisionOutcome.ts` (moved with `git mv`) imports only `./Decision.ts`, `./Errors.ts` and `./SeededDecision.ts` types plus effect; `outcomeOf` keeps its order (`Initial`, then `waiting`, then the variant). Its raw reads are exactly `AsyncResult.isInitial(` and `.waiting` (2).
- React's `useGate.ts`, `hooks.ts`, `components.tsx` and `QadiAtoms.ts` read from `@qadi/core`; its barrel dropped both `DecisionOutcome` groups; `packages/react/src/DecisionOutcome.ts` is gone and no react source or test imports a `DecisionOutcome.ts` path.
- Tests moved with import-line changes only: the pure `outcomeOf` tests and properties to core, the `subjectPending` and `awaitingSubject` blocks to react's `SubjectPending.test.ts`, the atom-driven rows stay in react's `DecisionOutcome.test.ts`. Core's `DecisionOutcome.tst.ts` carries the five outcome pins plus one new pin that the generic carries the error; react's keeps the `GateRenderState` pin.
- Gates: `DECISION_READ_BUDGET` is `packages/core/src/DecisionOutcome.ts: 2`, `packages/react/src/SeededQuestion.ts: 2`, `packages/react/src/SubjectPending.ts: 1` (names `outcomeOf`, `makeSeededQuestion`, `awaitingSubject`); `IMPORTS_QADI_REACT` became `IMPORTS_DECISION_READER` (`/\bfrom\s+["']@qadi\/(?:react|core|effect-ui)["']/`); Stryker's react run mutates `SubjectPending.ts` and core's glob already covers `DecisionOutcome.ts`; DoD row 22 and AGENTS.md §13 name the new files.
- Records: overview rows and paragraph moved to the core section, BEH-QD-307 restated and BEH-QD-066's listing generic, ADR-QD-228 Rev 1.2, dated note on ADR-QD-093 (Rev 1.3), traceability, CCR-QD-509 extended, DoD Rev 1.23, a minor core changeset, a Breaking react changeset and a `## 0.13: the decision readers import from @qadi/core` upgrade section.

## Evidence
- `pnpm vitest run --project core --project react`: before `Test Files 151 passed (151)`, `Tests 5022 passed (5022)`; after `Test Files 153 passed (153)`, `Tests 5022 passed (5022)` (two test files added, no test lost or added: the same tests moved). With devtools: `Test Files 272 passed`, `Tests 7218 passed`.
- `pnpm circular`: "No circular dependency found!" before and after. `pnpm typecheck` clean. `pnpm test:tstyche`: both passes, 94 files (was 93), 513 tests passed, 2 skipped (the characterisation blocks), exit 0.
- `node scripts/check-house-style.mjs`: `688 file(s) clean (3 declared switch(es), 94 type-test file(s))`. Measured budget counts 2 / 2 / 1, as the plan fixed; no `[decision-read-budget]` complaint.
- Doc gates: `pnpm spec:examples` 126 blocks compile; `pnpm spec:website-examples` 94 blocks compile (93 before plus the new upgrade After fence); `pnpm spec:gates` dod-table 27 steps match, 207 references resolve. 0 fences tripped the widened trigger, no opt-out added (`qadi:raw-decision-read` count across spec, website, READMEs and AGENTS.md is 2, as at the base).
- Acceptance greps: core `outcomeOf`/`currentDecision` exported consts 2; react `awaitingSubject` 1; moved-name import check over all tracked ts/tsx/md/mdx (exempt paths excluded) prints nothing; `IMPORTS_QADI_REACT` 0; old react `DecisionOutcome.ts` path 0 in stryker, DoD, AGENTS.md and the house-style script; overview reader row above the `### @qadi/react` heading only; `ADR-QD-228` in ADR-QD-093 2; `**Breaking.**` in the react changeset 1.
- Records: `spec-revise.mjs --check` ok; `verify-traceability.sh --strict` PASS 21, FAIL 0; `spec:api` 957 exports documented; `spec:package` 9 packages, 541 runtime exports, no declaration escape.
- `pnpm example`: exit 0, last line `30 passed (16.9s)` (Playwright e2e green, as expected for an unchanged reading).
- `pnpm check:pr`: exit 0, last lines of `reports/116-03-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Task Commits
1. **Task 1 (tracer): the readers into core, SubjectPending.ts, the budget re-keyed** - `f3a43fe2` (refactor)
2. **Task 2: fence trigger, Stryker, DoD table, AGENTS.md, every doc and example import** - `e7f5a206` (chore)
3. **Task 3: records, changesets, upgrade section; example and merge gate green** - `bfb03f48` (docs); no fix commit needed

**Plan metadata:** the docs commit following this summary.

## Decisions Made
- The `WithGenerics` interface (`DecisionOutcomeDefinition`) is exported from the module and not the barrel; the packed-artifact gate accepts the declaration, so the public surface stays the four named names.
- `settled` is generic and builds its `Match.value` per call, because its `Failed` arm carries the caller's error; it runs once per read, not per policy node, so §5a's hot-path concern does not apply. The shared `PENDING`/`RECHECKING` and `verdict` stay hoisted, typed `DecisionOutcome<never>`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5**
- The plan's run rules name `Claude Opus 5.5`; this session's attribution names `Claude Sonnet 5.5` (the orchestrator accepted it for plans 01 and 02). Each commit carries exactly one `Co-Authored-By:` line.

**2. [Rule 1 - Bug] One type pin's subject needed the instantiation form once the reader became generic**
- **Found during:** Task 1, `pnpm test:tstyche`.
- **Issue:** the moved pin `expect<ReturnType<typeof outcomeOf>>().type.toBe<DecisionOutcome>()` read `Cause<unknown>` once `outcomeOf` was generic, because `ReturnType` of a generic function instantiates its parameter with `unknown`.
- **Fix:** the pin's subject is `ReturnType<typeof outcomeOf<EvaluationError>>`; the asserted type (`DecisionOutcome`, the default) is unchanged, so the claim is the same one the plan said must keep compiling. No runtime expectation changed anywhere.
- **Commit:** `f3a43fe2`

**3. [Rule 3 - Blocking] Three react test files and the first commit's staging**
- `DeveloperSignalReporters.test.tsx`, `QadiProvider.pending.test.tsx` and `hooks.test.tsx` (not in the plan's list) imported moved names from `../src/index.ts`; import lines only, moved to `@qadi/core`.
- The first `git add` aborted on the already-staged rename's old path and the commit captured only the rename; I amended my own unpushed commit to hold the whole change (`f3a43fe2`).

**4. [Note] Test helpers not needed after the move were dropped from react's `DecisionOutcome.test.ts`**
- `evaluatedDeny`, `seededAllow`, `seededDeny`, `denyTrace`, `cause`, `FastCheck` and `Cause` leave with the blocks that used them; no assertion changed. Core's and react's `SubjectPending` test each carry a local copy of the constants and `resultArbitrary` (test scope).

**5. [Note] Docs touched beyond the plan's list**
- `spec/overview.md` GateRenderState row, `spec/process/definitions-of-done.md` (Rev 1.23), `spec/appendices/react-integration.md` (Rev 1.7), `packages/react/src/hooks.ts` and `GateWriter.ts` comments, and fence imports in `hydration-reactivity.md`, `packages/react/README.md` and the newsroom example were repointed or reworded. INV-QD-022 and INV-QD-028 evidence cells name no moved file, so they were left for plan 116-04's behaviour change.

**Total deviations:** 1 attribution, 1 pin subject form, 1 sequencing, 2 notes. **Impact:** none on behaviour or the wire.

## Issues Encountered
None beyond the above.

## Known Stubs
None.

## Threat Flags
None. T-116-09 (raw reads) is mitigated by the re-keyed budget and the widened fence trigger; T-116-37 (a changed reading) by the unedited moved tests, including "never reads a waiting result as an answer" and "carries a failure's cause, and nothing else".

## User Setup Required
None.

## Next Phase Readiness
- The readers and the budget are in place; plan 116-04 changes `outcomeOf` (the covered re-check) and `awaitingSubject` on top of this move, and owns the amendment of `DecisionOutcome.test.ts:364-368`'s original expectation. ADR-QD-228 (Rev 1.2) and CCR-QD-509 are open for the next revisions.

## Self-Check: PASSED
- Files exist: `packages/core/src/DecisionOutcome.ts`, `packages/react/src/SubjectPending.ts`, `packages/core/test/DecisionOutcome.test.ts`, `packages/core/test/DecisionOutcome.tst.ts`, `packages/react/test/SubjectPending.test.ts`, both changesets; `packages/react/src/DecisionOutcome.ts` absent.
- Commits `f3a43fe2`, `e7f5a206` and `bfb03f48` are ancestors of HEAD.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
