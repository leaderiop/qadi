---
phase: QD-116-core
plan: 02
subsystem: core
tags: [move, hydration, seed, verdict-table, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 01
    provides: the sink type renamed EvaluationOutcome, ADR-QD-228, CCR-QD-509 and the first 0.13 upgrade section
provides:
  - "@qadi/core owns the seed records, their six field structs, SeedEntry and the closed verdict table behind seedEntryOf, seededDecisionOf and seedEntryAgrees"
  - "@qadi/react exports none of the moved names and its hydration engine holds no Allow/Deny branch"
affects: [QD-116-core plans 03 to 11]

actuals:
  tokens: 126000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["closed verdict table module-private, three exported functions over it", "optional policy tag so a wire codec with no policy can reuse the agreement rule"]

key-files:
  created:
    - packages/core/test/SeededDecision.test.ts
    - packages/core/test/SeededDecision.tst.ts
    - .changeset/core-seed-records.md
    - .changeset/react-seed-records-moved.md
  modified:
    - packages/core/src/SeededDecision.ts
    - packages/core/src/index.ts
    - packages/react/src/HydrationEngine.ts
    - packages/react/src/index.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/traceability.md
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "SeedEntry, seedEntryOf, seededDecisionOf and seedEntryAgrees(entry, policyTag?) are the public names; the table, its row type and the correlation helpers stay module-private (ADR-QD-228, BEH-QD-878)"

requirements-completed: [CMOV-02, CWIRE-09]

duration: 20min
completed: 2026-12-03
status: complete
plan_head_before: eb93d6f12c8ce731a46da91ceadd2fce046d35d5
plan_head_after: de6cdc3421c7427ab2ff98dba61b22fe7fb1251c
commits: 3
---

# Phase QD-116 Plan 02: Move the seed records into core Summary

**The seed records, their field structs and the Allow/Deny verdict table moved from `@qadi/react` to `@qadi/core` behind `seedEntryOf`, `seededDecisionOf` and `seedEntryAgrees`; react's hydration engine now calls those three and keeps no verdict branch, with no re-export and no payload byte changed.**

## Performance

- **Completed:** 2026-12-03T01:51Z
- **Tasks:** 3
- **Files modified:** 47 (698 insertions, 446 deletions)

## Accomplishments
- `packages/core/src/SeededDecision.ts` (moved with `git mv`) holds `SeededAllow`, `SeededDeny`, `SeededDecision`, `ClientDecision`, both disclosures, both seed-field structs, both withheld lists, `permits`, `isSeeded`, the schema `SeedEntry`, and the module-private `VERDICTS` table with its three exported functions. It imports only core modules and no reader.
- `HydrationEngine.ts` lost the table, `AllowEntry`/`DenyEntry`, `entryOf`, `seedOf`, `claimOf` and `entryAgrees`; its entry schema is core's `SeedEntry`, and it calls `seedEntryOf`, `seededDecisionOf` and `seedEntryAgrees(entry.decision, policy._tag)`.
- `@qadi/react`'s barrel exports none of the moved names; every react importer reads them from `@qadi/core`.
- New `SeededDecision.test.ts` (6 tests, one a 200-run property over `policyArbitrary` and `answerWorldArbitrary` pinning key order, agreement and `permits` against `isAllowed`) and `SeededDecision.tst.ts` (the four seed pins, with the `isAllowed` negative pin and its twin).
- Records: overview rows moved and extended, BEH-QD-878, ADR-QD-228 Rev 1.1, dated notes on ADR-QD-028 (Rev 1.2) and ADR-QD-157 (Rev 1.4), traceability rows, the CCR-QD-509 row, a minor core changeset, a Breaking react changeset and a `## 0.13: the seed records import from @qadi/core` upgrade section.

## Evidence

- Baseline `pnpm vitest run --project core --project react`: `Test Files 150 passed (150)`, `Tests 5016 passed (5016)`. After: `Test Files 151 passed (151)`, `Tests 5022 passed (5022)` (the six new core tests; react's count is unchanged by this plan).
- `pnpm circular`: "No circular dependency found!" before and after.
- `pnpm typecheck` 0 `error TS`; `pnpm test:tstyche` 93 files (was 92), exit 0; `node scripts/check-house-style.mjs`: `685 file(s) clean (3 declared switch(es), 93 type-test file(s))`.
- Acceptance greps: `seedEntryOf|seededDecisionOf|seedEntryAgrees` exported consts 3; `VERDICTS`/`Row` exports in core 0; `git grep VERDICTS|new SeededAllow|new SeededDeny -- packages/react/src` empty (baseline 6 lines, 7 in the engine); react `./SeededDecision.ts` and `../src/SeededDecision.ts` importers 0 (baseline 12 and 16); `packages/core/test/SeededDecision.tst.ts` 1 hit in each of `scripts/check-house-style.mjs` and `AGENTS.md`, `packages/react/test/Hydration.tst.ts` 0 in both; `not.toBeCallableWith` in react's `Hydration.tst.ts` 0, in core's 1; react `surface.test.ts` moved names 0 (baseline 4); `^## BEH-QD-878:` 1; BEH-QD-878 in the traceability matrix 4; `**Breaking.**` in the react changeset 1; `import type { SeededAllow } from "@qadi/react"` in the upgrade guide 1.
- Moved-name import check over all tracked ts/tsx/md/mdx (excluding the exempt paths): prints nothing (baseline 3 files). `git diff --name-status eb93d6f1 -- packages/react/src` lists `D packages/react/src/SeededDecision.ts`.
- Records: `spec-revise.mjs --check` ok; `verify-traceability.sh --strict` PASS 21, FAIL 0; `spec:api` 957 exports documented; `spec:website-examples` 93 blocks compile; `spec:examples` 126 blocks; `spec:package` 9 packages, 541 runtime exports, no declaration escape.
- Revisions: overview 1.163, 19-hydration 1.47, ADR-QD-228 1.1, ADR-QD-028 1.2, ADR-QD-157 1.4, react-integration appendix 1.6, traceability 1.400, spec README 1.504.
- `pnpm check:pr` exit 0; last lines of `reports/116-02-check-pr.log`:

```
[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Task Commits

1. **Task 1: seed records and verdict table into core** - `5772b00d` (refactor)
2. **Task 2: type pins, budget row, AGENTS.md row, doc fences** - `48162152` (test)
3. **Task 3: records, changesets, upgrade section; merge gate** - `de6cdc34` (docs); `pnpm check:pr` green first time, no fix commit

**Plan metadata:** the docs commit following this summary.

## Decisions Made
- `seedEntryAgrees` checks the policy tag only when one is given, as the plan fixed; the engine always passes `policy._tag`, so react's behaviour is unchanged.
- No expectation of any existing test was edited, only import lines.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5**
- **Found during:** Task 1 commit
- **Issue:** the plan's run rules name `Claude Opus 5.5`; this session's attribution instruction (and the orchestrator's note) name `Claude Sonnet 5.5`.
- **Fix:** each commit carries exactly one `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` line; the count is 1 for all three.
- **Commits:** `5772b00d`, `48162152`, `de6cdc34`

**2. [Rule 3 - Blocking] Surface lists, `Hydration.tst.ts` repoint and the upgrade After fence landed one task early**
- **Found during:** Task 1 verification (`surface.test.ts` for both packages went red once the names moved) and Task 2 verification (`pnpm spec:website-examples` failed on the compiled After fence naming `SeededAllow` from `@qadi/react`).
- **Fix:** the two surface lists and the import lines of `Hydration.tst.ts` changed in the Task 1 commit so every commit is green; the upgrade guide's After fence import changed in the Task 2 commit. The pin split, budget row and AGENTS.md row stayed in Task 2.
- **Commits:** `5772b00d`, `48162152`

**3. [Rule 3 - Blocking] Three react test files and one tst file not listed in the plan import moved names from the react barrel**
- **Found during:** Task 1 typecheck
- **Issue:** `HydrationRender.test.tsx`, `QadiProvider.test.tsx` and `HydrationVocabulary.tst.ts` import `isSeeded` or `SeededDecision` from `../src/index.ts`.
- **Fix:** import lines only, moved to `@qadi/core`. No assertion changed.
- **Commit:** `5772b00d`

**4. [Note] Core's own type test imports relatively**
- The plan says the moved pins import "every name from `@qadi/core`"; every other file under `packages/core/test` imports `../src/*.ts`, and a core module never imports its own package, so `SeededDecision.tst.ts` and `SeededDecision.test.ts` import relatively.

**5. [Note] Docs touched beyond the plan's list**
- `spec/appendices/react-integration.md` was revised (Rev 1.6) because its two compiled fences changed; the `hooks.md` and `react-integration.md` fences merge the moved name into their existing `@qadi/core` import line instead of adding a second line.
- `spec/traceability.md` rows for INV-QD-045 and BEH-QD-148 name no react `SeededDecision.ts`, so they needed no repoint; the cells that did (INV-QD-333, INV-QD-059, INV-QD-170, and the two source-module lists) were repointed.

**Total deviations:** 1 attribution, 3 sequencing/blocking fixes, 2 notes. **Impact:** none on behaviour or the wire.

## Issues Encountered
- A react comment that named the old table by its identifier tripped the plan's own `git grep VERDICTS -- packages/react/src` check; reworded to name core's table.

## Known Stubs
None.

## Threat Flags
None. T-116-04 (agreement rule), T-116-05 (payload bytes) and T-116-06 (a seed read as an evaluation) are mitigated as planned: `SeedRecordAgreement.test.ts`, `HydrationPayload.test.ts` and `HydrationSeedFields.test.ts` pass unedited, the new property pins key order, and the `isAllowed` negative pin and twin live in core with their budget row.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- Core now holds the seed records, so plan 116-03 can move the decision readers beside them. ADR-QD-228 (Rev 1.1) and the CCR-QD-509 row are open for the next revisions.

## Self-Check: PASSED
- Files exist: `packages/core/src/SeededDecision.ts`, `packages/core/test/SeededDecision.test.ts`, `packages/core/test/SeededDecision.tst.ts`, `.changeset/core-seed-records.md`, `.changeset/react-seed-records-moved.md`; `packages/react/src/SeededDecision.ts` absent.
- Commits `5772b00d`, `48162152` and `de6cdc34` are ancestors of HEAD.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
