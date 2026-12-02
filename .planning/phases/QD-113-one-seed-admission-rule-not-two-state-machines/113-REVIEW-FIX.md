---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
fixed_at: 2026-12-02T22:00:00Z
review_path: .planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-REVIEW.md
iteration: 2
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase 113: Code Review Fix Report (iteration 2)

**Fixed at:** 2026-12-02
**Source review:** .planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 4
- Fixed: 4
- Skipped: 0

**Autonomous decision (2026-12-02):** IN-01 and IN-02 are in scope although the default scope is critical and warning. They are cheap accuracy fixes. The rejected option was leaving them as recorded notes.

**Where verification ran:** the main checkout, no worktree (the probe test, typecheck, lint, house-style and `pnpm spec:verify:strict` all ran in `/Users/mohammadalmechkor/Projects/Perso/qadi`).

## Fixed Issues

### WR-01: the header and the probe's Limits still said every observation is replayed

**Files modified:** `packages/react/test/SeedRecordAgreement.test.ts`, `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-PROBE.md`
**Commits:** 88434fdb (test header), 69e99b61 (probe Limits)
**Applied fix:** The header now says the model is replayed over every observation that followed a build of the reading atom, and that a read after which the atom was not rebuilt answers from the previous build, so nothing is replayed. The probe's Limits paragraph says the same. Comment-only change in the test; every expected value is byte-identical.

### WR-02: the cross-subject count compared against a hand-typed id

**Files modified:** `packages/react/test/SeedRecordAgreement.test.ts`, `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md` (Rev 1.4 to 1.5)
**Commits:** 88434fdb (test), 69e99b61 (ADR)
**Applied fix:** `SeededAllow` and `SeededDeny` carry `subjectId` (the "typed by that struct's Type plus the subject" shape), and `isSeeded` narrows to them, so no `as`, `!` or `any` was needed. `watch` now records `servedFor`, the served seed's own `subjectId`, on each observation, and the verdict test's `servedToAnother` counts `subjectId !== servedFor` instead of `subjectId !== seededFor`. ADR-QD-226's "a test and not a tally" sentence now states what the count reads. The ADR's "78 observations" and "0 of 78" are unchanged because the count is still 0.

The row `seededFor` values are unchanged and still feed the model; only the count changed.

**Bite shown on a scratch.** I temporarily changed `servedFor` to report subject `Y` for every served seed, then ran the probe. The verdict test failed with `expected 30 to be +0` at the `servedToAnother` assertion (37 other tests passed). I restored the file from a copy kept outside the repo (a `git checkout --` would also have reverted the uncommitted fix, so a copy was the safe revert), confirmed `servedSeed?.subjectId` is back, and the probe passed 38 of 38 again. The scratch was never committed.

### IN-01: the local `served` shadowed the module-level `served`

**File modified:** `packages/react/test/SeedRecordAgreement.test.ts`
**Commit:** 88434fdb
**Applied fix:** The boolean local in `watch` is gone, replaced by `servedSeed` (the served seed or `undefined`). `answered` is now `servedSeed === undefined && !AsyncResult.isInitial(result)`, which is the same value as before. The module-level `served(value: boolean)` is the only `served` left.

### IN-02: the CCR-QD-506 row named ADR-QD-226 at Rev 1.0

**Files modified:** `spec/README.md` (Rev 1.497 to 1.498)
**Commit:** 69e99b61
**Applied fix:** The row now says "Rev 1.5", the ADR's final revision after the WR-02 bump. No other spec file names an ADR-QD-226 revision.

## Verification

- `pnpm exec vitest run --project react packages/react/test/SeedRecordAgreement.test.ts`: 38 of 38. The vitest processes seen running belonged to another project (awthaq), not this repo; no Stryker was running here.
- `pnpm typecheck`: clean. `pnpm lint`: nothing reported for the changed file (the warnings are all in `.codex/hooks`). `node scripts/check-house-style.mjs`: 684 files clean.
- `node scripts/spec-revise.mjs --check`: every revision matches. `pnpm spec:verify:strict` (run alone): 21 passed, 0 failed, 0 skipped.
- `git diff 92e75ba0 -- packages/react/src` is empty. `git status --porcelain -- packages spec` is empty after the commits.
- Both commits end with exactly `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` (`git log -1 --format='%(trailers)'`). Nothing outside the named files was staged; `113-REVIEW-FIX.md` is not committed.

---

_Fixed: 2026-12-02_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
