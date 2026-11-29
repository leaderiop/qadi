---
phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed
plan: 01
subsystem: testing
tags: [vitest, fast-check, stryker, closed-union, fail-closed, effect-v4]

requires:
  - phase: none
    provides: first plan of the phase
provides:
  - the mutation base of the six touched files at phase_base, and the scorer that judges the close against it
  - ClosedUnionReaders.test.ts, one test per out-of-union value per reader, failing on the unchanged source
  - the shared OUTSIDE_UNION value list and the two twin agreement properties
  - devtools regressions for the aligned tree, PolicyTree and Remedies
  - 100-RED-EVIDENCE.md, the failing text of every RED case
affects: [100-02, 100-03, 100-04, 100-06]

phase_base: f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083
plan_head_before: f97ff6cee1d2fc80df133f2ca5ffb7d14e91d083
plan_head_after: 420ca507b61fde4c0374c5070bccc0217fa5c5d1
red_evidence: 100-RED-EVIDENCE.md

estimate:
  tokens: 150000
  tasks: 3
actuals:
  tokens: 60000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "an out-of-union policy value is built through JSON.parse into a typed variable, never a cast"
    - "a twin property pairs the written tree with the tree whose out-of-union value is written as the member it is read as"

key-files:
  created:
    - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-mutation.mjs
    - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-mutation-base.json
    - .planning/phases/QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed/100-RED-EVIDENCE.md
    - packages/core/test/ClosedUnionReaders.test.ts
  modified:
    - packages/core/test/helpers.ts
    - packages/core/test/Predicate.test.ts
    - packages/devtools/test/model/Inspect.test.ts
    - packages/devtools/test/model/Remedies.test.ts
    - packages/devtools/test/react/VerdictTreatment.test.tsx

key-decisions:
  - "Both Stryker invocations carry --ignorePatterns .claude: in this linked worktree .claude/* are symlinks into another checkout and the sandbox copy died on them (ENOTSUP). It changes no source, test, config or mutant; the close must use the same flag. Rejected: editing stryker*.mjs (prohibited) or removing the symlinks (they belong to the orchestrator)."
  - "The describe around the two twin properties is titled 'an out-of-union value reads as the member that permits least (ADR-QD-213)', not 'is indistinguishable from the member it is read as': the plan's own acceptance check counts exactly two 'indistinguishable from' lines and the two property titles are those two."
  - "The row-by-row property draws a rule effect half from the members and half from the out-of-union values (oneof of two constantFrom), so in-union Permit and Deny rows keep their weight; a flat constantFrom over 14 values would have starved them."
  - "The literal-answer checks (DenyOverrides Permit-then-X denies, FirstApplicable single X denies, PermitOverrides X-then-Permit allows) and the toPredicate folds-to-False check are their own tests per value, so RED case (a) and (b) fail on their own text instead of hiding behind an earlier assertion."
  - "The per-plan commit ledger file (gsd-plan-head-before) was not written: the worktree's git dir is inside the other checkout's .git and the session may not write there. plan_head_before is the phase_base the base record already carries, and commits is measured from it."

patterns-established:
  - "Mutation base and close share one invocation per group and one scorer; compare passes on a tie and names new open mutants on a drop"

requirements-completed: [EFFX-01, AX-05, AX-06, AX-08]

duration: 40min
completed: 2026-11-27
status: complete
---

# Phase 100 Plan 01: RED regressions and the mutation base Summary

**The mutation base of the six touched files is recorded at f97ff6ce, and 231 + 4 + 14 RED tests fail on the unchanged source with their text written down, while the preserved-behaviour pins stay green.**

## Performance

- **Duration:** about 40 min
- **Tasks:** 3
- **Files modified:** 10 (4 created, 6 test or helper edits; nothing under `packages/*/src`)

## Accomplishments

- `100-mutation.mjs` (`record base|close`, `compare`) and `100-mutation-base.json` at `phase_base` f97ff6ce. Base scores: Policy.ts 98.65 (2 open), ScopedLeaf.ts 100, Walk.ts 95.24 (13 open), Predicate.ts 100, Explanation.ts 98.70 (3 open), Remedies.ts 100. The core run scored 98.10 over 1212 mutants; the devtools run 100.00 over 288.
- `ClosedUnionReaders.test.ts`: 239 tests. Per value (12 shared, plus `"permit"` for the effect and `"any"`, `"resource"` for the scope) and per reader: evaluate under the three algorithms, a concurrent evaluation, `toPredicate` (twin and agreement with `evaluate`, plus the folds-to-False case), `explain`/`renderExplanation`; the three scoped leaves for evaluate, the missing-id failure and the explain detail; the `isAnyActedLeaf` equals not-`isResourceScoped` table. 231 fail on the base, 8 pass (the 6 preserved-behaviour pins and the `"Any"`/`"Resource"` rows of the agreement table).
- `Predicate.test.ts`: the shared tree generator now draws out-of-union rule effects, and two seeded twin properties (seed 213, 150 pairs, at least 20 differing pairs asserted) state that an out-of-union effect is a Deny and an out-of-union scope is Resource to both interpreters. On the base the row-by-row property, a second property sharing the generator, and both twins fail; the rest of the file (103 tests) passes.
- devtools: 13 `inspect` regressions and the `PolicyTree` regression fail on the base (the latter first on `xor when`, then a `TypeError` for a non-string); the `remedyEdits` pin passes before and after.
- `100-RED-EVIDENCE.md` names the phase base, each command, and for every RED test its full title and first failure line (a `TypeError` for `42`, `true`, `{}`, `null`, `undefined` in `renderExplanation`).

## Task Commits

1. **Task 1: scorer and mutation base** - `2513a993` (docs)
2. **Task 2: three-reader regressions and pins** - `fd55b125` (test)
3. **Task 3: agreement properties and devtools regressions** - `420ca507` (test)

**Plan metadata:** the docs commit that carries this file.

## Files Created/Modified

- `.planning/phases/QD-100-.../100-mutation.mjs` - the scorer, with the two exact invocations in its header
- `.planning/phases/QD-100-.../100-mutation-base.json` - phase_base and per-file counts and open mutants
- `.planning/phases/QD-100-.../100-RED-EVIDENCE.md` - the failing text of every RED case
- `packages/core/test/ClosedUnionReaders.test.ts` - the per-value, per-reader regressions and pins
- `packages/core/test/helpers.ts` - `OUTSIDE_UNION` and `OutsideUnion`
- `packages/core/test/Predicate.test.ts` - generator change and the two twin properties
- `packages/devtools/test/model/Inspect.test.ts`, `Remedies.test.ts`, `react/VerdictTreatment.test.tsx` - the devtools regressions and pin

## Decisions Made

See `key-decisions`. Each autonomous choice names the option it rejected.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Stryker could not copy the sandbox in a linked worktree**
- **Found during:** Task 1
- **Issue:** `.claude/agents` and its siblings are symlinks into another checkout; Stryker's sandbox copy failed with `ENOTSUP: copyfile`.
- **Fix:** added `--ignorePatterns .claude` to both invocations and recorded it in the scorer header. No config file, source or mutant changed.
- **Files modified:** `100-mutation.mjs` header only
- **Verification:** both runs completed and `record base` accepted both reports
- **Committed in:** 2513a993

**2. [Rule 3 - Blocking] The describe title and the acceptance count disagreed**
- **Found during:** Task 3
- **Issue:** the plan's describe title and its two property titles all contain `indistinguishable from`, while its acceptance check counts exactly two lines.
- **Fix:** the describe is titled `an out-of-union value reads as the member that permits least (ADR-QD-213)`; the two property titles are the plan's exact text.
- **Committed in:** 420ca507

**3. [Rule 2 - Correctness of evidence] Extra standalone RED tests**
- **Found during:** Task 2
- **Issue:** a single per-value evaluate or toPredicate test stops at its first failing assertion, so the DenyOverrides case and the folds-to-False case would never have shown their own failure on the base.
- **Fix:** those checks are separate tests per value (39 more tests than a loop would give).
- **Committed in:** fd55b125

---

**Total deviations:** 3 auto-fixed (2 blocking, 1 evidence)
**Impact on plan:** none on scope; every RED case of the context map fails on its own text.

## Issues Encountered

None beyond the deviations. `pnpm exec tsc -p tsconfig.test.json`, `oxlint` and `scripts/check-house-style.mjs` are clean on the new and changed test files.

## Known Stubs

None.

## Threat Flags

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

100-02 can write its tracer against `ClosedUnionReaders.test.ts` (`-t "is a Deny"`) and the Predicate twin; 100-03 against `-t "is Resource|is one test"`. `100-mutation.mjs record close` and `compare` are ready for 100-06, run with the same `--ignorePatterns .claude` flag.

## Self-Check: PASSED

- Files exist: `100-mutation.mjs`, `100-mutation-base.json`, `100-RED-EVIDENCE.md`, `ClosedUnionReaders.test.ts`
- Commits exist: `2513a993`, `fd55b125`, `420ca507`
- `git diff --stat f97ff6ce..HEAD -- packages/core/src packages/devtools/src` is empty

---
*Phase: QD-100-a-rule-effect-or-leaf-scope-outside-its-union-fails-closed*
*Completed: 2026-11-27*
