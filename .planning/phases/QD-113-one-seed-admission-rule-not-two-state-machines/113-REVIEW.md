---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
reviewed: 2026-12-02T20:45:00Z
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
  warning: 6
  info: 2
  total: 8
  necessity: 0
status: issues_found
---

# Phase 113: Code Review Report

**Reviewed:** 2026-12-02
**Depth:** standard
**Files Reviewed:** 8
**Status:** issues_found

## Summary

The probe is sound as evidence for the verdict it reached. I re-ran it (38 passed). I checked the two surviving disagreements against
`SeededQuestion.ts`, `SeedStanding.ts` and `SubjectAtom.ts`, and the base does behave as recorded.

- **P-13:** the first read sees subject `x` and seed `X`, so `open` returns `Held`. The reset leaves the record `One x` (the subject
  atom's build folds `(undefined, undefined)`, a no-op). The second read has `subjectId === undefined` and standing `Held`, so
  `open("Held")` returns `spentSilently`. The model folds `One x` with `undefined`, which does not spend a seed for `x`.
- **P-20:** the record is `None` because a node with two initial entries is not built. The standing is `Held` from the first read.
  The same path then spends the seed.

`admitModel` matches D-09 line for line, in order. `disagreeing` is computed per D-10 (first differing observation, with its
index and inputs). No observation serves a seed to a defined subject other than the seed's own, which I checked against the 78
observations in `113-PROBE.md`.

**The harness correction is legitimate and cannot hide a real step.**
- `live()` is the first statement of `read`, so every step of the base is preceded by a build count.
- A read with an unchanged per-question count therefore had no build in any registry. The base took no step, and a merged rule would
  take none either.
- A per-question count can only over-replay. In the two-registry scenarios (P-31, P-36) a rebuild in the other registry makes a
  read count as rebuilt, and its inputs are unchanged, so no entry follows.
- The fix removes P-26 #1 and P-32 #1. It could only move the verdict from N toward R, and P-13 and P-20 stay, so it did not move it.
- P-32 #1 is the one removed read that is informative: the record says `Changed` while a seed is still served to subject `x`. The
  probe notes it and it is not a cross-subject serve.

No BLOCKER. The defects are in what some rows and titles claim, and in four statements in the spec that the test file or the base
does not support.

## Warnings

### WR-01: three rows pin a stale cached read under a title that names a rule, and one replays the model on an input the build never saw

**File:** `packages/react/test/SeedRecordAgreement.test.ts:612-627` (P-24), `:628-641` (P-25), `:656-670` (P-27)

**Issue:** `give(...)` writes the grant atom, which `seededIn` reads through `getNodes` without subscribing. Nothing rebuilds the
reading atom, so the read after `give` returns the previous build's value. `113-PROBE.md` already records this: P-24 #2, P-25 #1 and
P-26 #1 are "not replayed (no build)". The literals are correct as characterisation, but the titles name rules the rows cannot test.
- **P-25**, "a second seed for an answered subject is not announced again", expects `["Deny", 1], ["Deny", 1]`. The second read cannot
  announce whatever the rule is, because no step runs. If `Spent` stopped absorbing, the row would still pass. The same holds for P-24
  ("is spent") and P-27 ("is spent").
- **P-27** goes further. `registry.set(set.atom, x)` rebuilds the mounted reader, with no grant yet. `give` then arrives after that
  build. `seen(X)` at `:668` counts as rebuilt, so `replay` hands the model `seededFor = X` for a build whose `seeded` was
  `undefined`. This is the same class of harness error the first-run fix removed for P-26 and P-32. It agrees only because both
  outputs are "none". The model fed the true input also gives "none".

The verdict is unaffected, but ADR-QD-226 and the traceability row present the 37 rows as pinning "what the base reads".

**Fix:** Make each of these rows force a build after the grant, then read. For example, after `give`, write the subject again with a
fresh object that has the same or another id, or remount after `unobserved`. Alternatively retitle P-24, P-25 and P-27 as P-23 and
P-26 are titled ("... is not read before the next build"), so the title claims only the stale read. Pass the `seededFor` the build
saw: `watch` should record the grant's subject from `seededIn` at build time rather than take it from the test.

### WR-02: the verdict test's title states the opposite of what it asserts

**File:** `packages/react/test/SeedRecordAgreement.test.ts:913`

**Issue:** The title is "the record with the current subject folded in agrees with the standing on every read of every scenario".
The test then asserts `disagreeing` equals two entries and `collisions` equals two entries, so on the base the title is false. A
reader of the test list, or of a failure message, sees a claim of agreement over a test whose passing proves disagreement. D-06 gave
the describe title as a question for this reason.

**Fix:** Title the test for what it pins, for example "the record with the current subject folded in disagrees with the standing on
exactly two reads, and the base gives two answers on two input tuples".

### WR-03: every row uses `it.live`, though only four need a real macrotask

**File:** `packages/react/test/SeedRecordAgreement.test.ts:903`

**Issue:** The house rule is `it.live` only where a real macrotask is needed. `SeededQuestion.test.ts` follows it: plain `it` for
synchronous rows, `it.live` for the `unobserved` and real-turn rows. Here the loop at `:902-911` makes all 37 characterisation rows
`it.live`. Only P-02 (`Effect.sleep` for "a real turn") and P-08, P-09, P-10 (`unobserved`) need a real clock. The rest build their
scenario inside `Effect.sync`. The verdict test also needs `it.live`, because it runs those four.

**Fix:** Give `Scenario` a `live: boolean`, true for those four. Use `it.effect` for the others, or plain `it` over `Effect.runSync`
as `SeededQuestion.test.ts` does.

### WR-04: ADR-QD-226 lists a row as one the rejected rule would break, and it is not

**File:** `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md:114-119`

**Issue:** Alternative (iii) is "read a record of one id with an `undefined` subject as a departure". The ADR says it "fails closed on
the rows where the base serves the seed on the same tuple" and lists four rows, one of which is "a subject given as a second initial
value, never written before a reset, spends nothing afterwards" (P-18). Its observation in `113-PROBE.md:166` is
`(One x, x, x, false)`: `x` is written after the reset, so the subject is defined. Rule (iii) never fires there.
- The rows on the tuple `(One x, -, x, false)` are P-14, P-28 and P-30 (both reads).
- The rejected rule's cost is three rows, not four.
- The ADR's stated reason is that the cost is a behaviour change on rows that currently serve the seed. A wrong member weakens
  the argument for a reader who checks it.

**Fix:** Remove "a subject given as a second initial value, never written before a reset, spends nothing afterwards" from the list at
lines 116-117.

### WR-05: the second residual is stated as "never read before the reset", and the base's condition is narrower

**File:** `spec/behaviors/19-hydration.md:579-583`; `spec/decisions/226-...md:131-133`; `spec/traceability.md:280`

**Issue:** BEH-QD-845, ADR-QD-226 Consequences and the traceability row 280 each say that a question read while its own subject was
held has its seed spent after a reset, "one never read before the `reset` still serves it".
- **Counterexample in the probe:** "a seed read through an atom set that never wrote, then a reset with no subject written" (P-30).
  The question is read before the reset, with its own subject undefined, and still serves the seed after it.
- **The condition in `SeedStanding.ts:63-79`:** `Held` is reached only by a build that saw the seed and its own subject.
  `seededFor === undefined` returns `{ next: standing }`, so a question read while its subject was held but before the seed was
  given is still `Unclaimed`. Such a question serves the seed after a reset (not in the matrix; this follows from the source).
- BEH-QD-845 is normative. As written it asks for behaviour the base does not have.

**Fix:** Say "read, with its seed given, while its own subject was held" for the first half and "never read with its seed given while
its own subject was held" for the second. Apply the same wording in the ADR's Consequences and in the traceability cell.

### WR-06: the model is described as having "answered yet" as its only per-question fact, and its state is `Spent`

**File:** `spec/decisions/226-...md:29-30,69`; `spec/traceability.md:799`; `spec/README.md` (CCR-QD-506 row)

**Issue:** `admitModel` (`SeedRecordAgreement.test.ts:55-74`) carries `Open | Spent`, and `Spent` is also set by a subject spend. The
D-19 text deliberately rejected a boolean `answeredYet` for that reason. The ADR, the traceability row and the CCR row all describe
the model as "a reference rule whose only per-question fact is whether the question has been answered". They also conclude that "no
rule whose only per-question state is 'answered yet' can reproduce the base, whatever its formula". The collision tuple's fifth
coordinate is `answeredBefore` (`:881-883`), not "spent before".
- The conclusion does hold for an `Open | Spent` rule, because no colliding observation follows a subject spend. Every colliding
  observation is a first read, or a read after a seed was served.
- Neither the test nor the ADR shows that. A reader cannot tell whether the collision argument covers the merge that Branch R
  planned.

**Fix:** Describe the model as "whether the question is spent" in the three files. Either add a `spentBefore` coordinate to the
tuple and re-record `collisions`, or say in the ADR that no colliding observation was preceded by a subject spend.

## Info

### IN-01: "0 of 78 observations served a seed to another subject" is not enforced by the test file

**File:** `packages/react/test/SeedRecordAgreement.test.ts:943-951`; `spec/decisions/226-...md:34-36`

**Issue:** The 78 and the "0" are hand-counted from `113-PROBE.md`. I recounted 78 and found no violation. Nothing in the test
asserts it, and D-11's stop condition is the reason the probe exists. A later literal edit could break it unnoticed.

**Fix:** In the verdict test, assert over every observation that `out` is a seed only when `subjectId === undefined || subjectId === seededFor`.
Then the ADR's sentence is a test, not a count.

### IN-02: two small count claims do not match their evidence

**File:** `spec/decisions/226-...md:101-103`; `.planning/phases/QD-113-.../113-RED-EVIDENCE.md` (Plan 01)

**Issue:**
- The ADR says the scratch listed "the two above and eighteen reads on which the shipped reads spend the seed and the model did not".
  One of the eighteen, "an answer for another subject ...", is `base none/0 model none/1`. The model spends there and also announces.
  It is seventeen such reads and one announcement difference.
- `113-RED-EVIDENCE.md` says the first run had four failures, with three literals corrected (P-23, P-26, P-32) plus the verdict test.
  `113-PROBE.md` and the ADR say four literals were corrected, including P-30. If P-30 failed on the first run there were five failures.

**Fix:** Say "seventeen reads the model did not spend and one it announced". Reconcile the first-run failure count with the four
corrected literals.

---

_Reviewed: 2026-12-02_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
