---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
reviewed: 2026-12-02T21:30:00Z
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
  warning: 2
  info: 2
  total: 4
  necessity: 0
status: issues_found
---

# Phase 113: Code Review Report (iteration 2)

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

All eight iteration-1 fixes are correct and complete. The four remaining findings are new, and none touches the verdict.

**What I ran and read**
- The probe: 38 passed. `git diff 92e75ba0 -- packages/react/src` is empty, and `git status --porcelain -- packages spec` is clean.
- `node scripts/check-house-style.mjs`: 684 files clean. `node scripts/spec-revise.mjs --check`: every revision matches.
- A scratch copy of the test file with the model's spend branch set to `false` (deleted afterwards). It fails with 19 entries: the 2 disagreeing reads, 16 spends the model missed, and the announcement difference on "an answer for another subject ...". That matches ADR-QD-226's corrected 19/sixteen. The 20/seventeen figure is the pre-correction state.
- The 78 observations: summing the `expected` arrays gives 37 rows and 78 reads.

**Checks the caller asked for**

- **WR-01, the P-27 harness change: consistent, and nothing else moved.**
  - The write of `x` rebuilt the mounted reader before `give`, so that build saw no seed. The read after `give` has `rebuilt: true` because of that earlier build, and `seededFor` must be `undefined`.
  - The model is then stepped with `(Changed, x, -, false)`. It stays `Open`, serves "none" and announces nothing, as the base does.
  - A read that rebuilt nothing is still skipped at `:883`. P-24 #2, P-25 #1 and P-26 #1 take that path.
  - `collisions` cannot change. A collision needs two different outputs on one tuple, and an observation with `seededFor` undefined can never serve a seed. `disagreeing` cannot change: both of its rows and the replay rule are untouched.
  - I found no other row that passes a `seededFor` the build did not see after a rebuild. Every `give` followed by a rebuilding read (P-13, P-16, P-17, P-23 to P-37) is followed by a `mount` or a `set` after the grant.
- **WR-03, the `it.live`/`it.effect` split: sound.** The four `live: true` rows are exactly the four that use `Effect.gen` with `yield*`: P-02 with `Effect.sleep`, and P-08, P-09 and P-10 with `unobserved`. The other 33 are `Effect.sync` with no sleep. The metric reads (`rechecks`) pass under `it.effect`. The verdict test replays the four live rows, so it is correctly `it.live`.
- **WR-04, WR-05, WR-06, IN-01 and IN-02: the wording matches the observations.**
  - WR-04: the rows on `(One x, -, x, false)` are P-14, P-28 and P-30 (both reads).
  - WR-05: P-13 and P-20 spend. P-30 serves after the reset, because B's subject atom is never written and its standing never reaches `Held`. The standing reaches `Held` only through a build that saw the seed and its own subject.
  - WR-06: the `Open | Spent` argument is sound. Every colliding observation is a first read, or follows a read that served the seed (P-13 #1, P-20 #1, P-30 #1). So the model's state is `Open` on all of them, and an absorbing `Spent` cannot have served the earlier read.

## Warnings

### WR-01: the test header and `113-PROBE.md` still say the model is replayed over every observation; the harness now skips the reads that rebuilt nothing

**File:** `packages/react/test/SeedRecordAgreement.test.ts:11-19` (also `:883`; `113-PROBE.md`, section "Limits")

**Issue:**
- The header says "`admitModel`, replayed over every observation of every scenario". It also says "the model is stepped once per observation, not once per build of the atom".
- Since the harness fix, `replay` returns `[]` at `:883` for every observation with `rebuilt === false`. So the model is stepped once per observation that followed a rebuild, and not at the others.
- This is the same file-level description the harness fix was meant to make accurate. A reader judging how sound "disagreement is sound, agreement holds over these scenarios only" is would take the header to mean every one of the 78 reads was replayed.
- Concrete scenario: a reader checks "stepped once per observation" against ADR-QD-226 ("a read after which the count has not moved ... is not replayed") and finds a contradiction between the two sources.
- The probe's Limits section repeats the stale sentence.
- The harness fix is in the file, so only the header's description of it is wrong.

**Fix:** Add one sentence to the header, after "not once per build of the atom": "A read after which the reading atom was not rebuilt answers from the previous build, so the base took no step and nothing is replayed." Change "replayed over every observation of every scenario" to "replayed over every observation that followed a build". Make the same edit in the probe's Limits paragraph.

### WR-02: the cross-subject count is checked against a hand-typed id, not against the seed that was served, so ADR-QD-226's "a test and not a tally" overstates it

**File:** `packages/react/test/SeedRecordAgreement.test.ts:927-932`; `spec/decisions/226-...md:35-36`

**Issue:**
- `servedToAnother` counts reads where `out` starts with `seed ` and `subjectId !== seededFor`. `seededFor` is the id the test typed into `seen(...)`. It is not read from the seed the base served; `out` carries only that seed's evaluation id.
- The file already has a case where that typed id was wrong: P-27 passed `X` for a build that saw no seed, which iteration 1 corrected.
- Concrete failure: P-24 #2 is `give(seedForY); seen(Y)` with the registry's subject `y`. If a regression made the base serve `seed ex`, the seed for `x`, to the subject `y`, then `subjectId` (`y`) equals the typed `seededFor` (`Y`), so the count stays 0. The assertion the ADR leans on does not fire.
- The row's own literal (`NONE`, in part (a)) would still catch it, which is why this is a Warning and not a Blocker. The ADR's sentence still says the verdict test asserts the property over every observation, and it asserts a weaker one.

**Fix:** Derive the served seed's subject from the evaluation id that `out` carries. Keep a literal map such as `{ ex: X, ex2: X, ey: Y, e1: U1 }` and count a read as cross-subject when `subjectId !== undefined` and the map's value for the served id is not `subjectId`. Or say in the ADR that the count is "against the subject each row names for its seed".

## Info

### IN-01: `served` is declared twice, once inside `watch` and once at module scope

**File:** `packages/react/test/SeedRecordAgreement.test.ts:213` and `:863`

**Issue:** `watch`'s local `const served = AsyncResult.isSuccess(result) && isSeeded(result.value)` (a boolean) shadows the module-level `const served = (value: boolean): string` that `replay` uses. The local one is also unused apart from `answered: !served && ...` at `:227`. The file takes care to avoid the same clash elsewhere (`answered: answeredNow` at `:884`, because a module-level `answered` function exists). A later edit that moves `served(...)` into `watch` would call a boolean.

**Fix:** Rename the local to `seededRead`, or rename the module-level function to `servedText`.

### IN-02: the CCR-QD-506 row in `spec/README.md` names ADR-QD-226 at "Rev 1.0", and the ADR is at 1.4

**File:** `spec/README.md:443` (the CCR-QD-506 row)

**Issue:** The row says "`spec/decisions/226-...md` Rev 1.0 (ADR-QD-226 accepted: ...)". The ADR's revision is now 1.4 after four review-fix revisions. Neighbouring rows name the final revision (CCR-QD-505's change history: "names ADR-QD-225 Revision 1.1 and the close"). The row's prose was updated for the model's per-question state (spec README 1.497) but not for the revision, so the document that exists to index the change names an earlier text of it. `spec-revise.mjs --check` does not read a row's revision, so no gate fails.

**Fix:** Say "Rev 1.4" and bump the spec README revision, as the 1.497 edit did.

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
