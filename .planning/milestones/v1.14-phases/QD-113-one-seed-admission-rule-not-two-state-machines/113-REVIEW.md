---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
reviewed: 2026-12-02T21:45:00Z
depth: standard
files_reviewed: 8
files_reviewed_list:
  - packages/react/test/SeedRecordAgreement.test.ts
  - spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md
  - spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md
  - spec/behaviors/19-hydration.md
  - spec/invariants.md
  - spec/traceability.md
  - spec/README.md
  - spec/decisions/index.yaml
findings:
  critical: 0
  warning: 0
  info: 0
  total: 0
  necessity: 0
status: clean
---

# Phase 113: Code Review Report (iteration 3)

**Reviewed:** 2026-12-02T21:45:00Z
**Depth:** standard
**Files Reviewed:** 8
**Status:** clean

## Summary

Iteration 3 re-reviewed the whole diff against `92e75ba0` and the two fix commits (`88434fdb`, `69e99b61`) in particular. All four iteration-2 findings are fixed correctly and completely, and the fixes introduced nothing new.

Verification performed:

- `npx vitest run packages/react/test/SeedRecordAgreement.test.ts` from the repo root: 38 passed (37 scenarios and the verdict test).
- `node scripts/check-house-style.mjs`: 684 files clean.
- Grep of the test file for `as` assertions, non-null `!`, `any`, `switch` and ids or P-NN labels in titles: none.

**WR-02 (cross-subject count) fixed.** At `SeedRecordAgreement.test.ts:217` `servedSeed` is `result.value` narrowed through the `isSeeded` type predicate, so there is no `as`, `!` or `any`. `servedFor` (`:231`) is read from `servedSeed?.subjectId`, the served value itself, and the filter at `:932-937` compares the registry's subject with `servedFor`. The filter still requires `out` to start with `seed `, which implies `servedSeed` is defined, so the compared value is never `undefined`. `expect(servedToAnother).toBe(0)` is still asserted at `:964`. I counted the `expected` rows across the 37 scenarios: 78 observations, matching "0 of 78" in ADR-QD-226 and in `113-PROBE.md`. The count runs over every observation, not only the replayed ones, as the ADR says. The ADR text added at Rev 1.5 states the new reading accurately.

**WR-01 (replay rule) fixed.** The test header (`:12-21`), the PROBE Limits section and the ADR "harness fix" paragraph agree: the model is stepped only at observations that followed a build of the reading atom, and a read that rebuilt nothing is not replayed. The code matches. `replay` skips `!observation.rebuilt` at `:888`. `index` is the position in the unfiltered list, so the `#n` locations in the pinned `disagreeing` and `collisions` literals are unchanged. The pinned literals (two disagreeing reads, two collisions) pass as written, and no observed literal was touched.

**IN-01 (shadowing local) fixed.** The old `served` boolean inside `watch` is now `servedSeed`, so it no longer shadows the module-level `served` helper at `:868`.

**IN-02 (CCR row revision) fixed.** The CCR-QD-506 row in `spec/README.md` names ADR-QD-226 at Rev 1.5. The README revision and Change History moved together to 1.498. The ADR's own Revision is 1.5 and its Change History carries the matching WR-02 entry. `spec/decisions/index.yaml` and `spec/traceability.md` are consistent with these, and no remaining doc says "every observation" about the replay, which would now contradict it.

No source file changed, as intended. The intended-design items (four corrected literals P-23, P-26, P-30 and P-32, P-37, the owner's three conditional approvals recorded as unused, and the history-keeping CONTEXT, PLAN and SUMMARY files) were left alone.

---

_Reviewed: 2026-12-02T21:45:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
