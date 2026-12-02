---
phase: QD-113-one-seed-admission-rule-not-two-state-machines
fixed_at: 2026-12-02T21:00:00Z
review_path: .planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-REVIEW.md
iteration: 1
findings_in_scope: 8
fixed: 8
skipped: 0
status: all_fixed
---

# Phase QD-113: Code Review Fix Report

**Fixed at:** 2026-12-02
**Source review:** `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 8 (WR-01 to WR-06, IN-01, IN-02)
- Fixed: 8
- Skipped: 0

**Scope decision.** The two info items, IN-01 and IN-02, were decided into scope autonomously on 2026-12-02 because they are cheap
accuracy fixes. The rejected option was leaving them for a later phase.

**Where verification ran.** `workflow.use_worktrees` is `false` in `.planning/config.json`, so every edit and commit ran in the main
checkout on `arch-wave-18` (no worktree, no temp branch, no recovery sentinel). The numbers below are reproducible from this tree.

**Verification.** After each test-file commit: `pnpm exec vitest run --project react packages/react/test/SeedRecordAgreement.test.ts`
(38 passed), `pnpm typecheck` (clean), `pnpm lint` (exit 0; its warnings are all in the untracked `.codex/` hooks) and
`node scripts/check-house-style.mjs` (684 files clean). Before each spec commit: `node scripts/spec-revise.mjs --check` (every revision
matches) and `pnpm spec:verify:strict` alone (PASS 21, FAIL 0, SKIP 0). After the last commit `git status --porcelain -- packages spec`
is empty and `git diff 92e75ba0 -- packages/react/src` is empty. No expected value of the probe moved: `disagreeing` and `collisions`
are byte-identical, and no row's literal changed.

## Fixed Issues

### WR-01: three rows pin a stale cached read under a title that names a rule, and one replays the model on an input the build never saw

**Files modified:** `packages/react/test/SeedRecordAgreement.test.ts`, `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-PROBE.md`
**Commit:** ec558fd0
**Applied fix:** Retitled P-24, P-25 and P-27 to say what each pins (a read that rebuilds nothing returns the cached value), with no
value change. P-27's second read now passes `undefined` as the seed's subject, because the write of the seed's subject rebuilt the
reader before the grant and that build saw no seed; the observation reads `(Changed, x, -, false)`. The test stays green with the
same `disagreeing` and `collisions`, so the stated-limitation path was not needed. `113-PROBE.md` carries the new titles, the P-27
observation and a paragraph in its harness-fixes section.

### WR-02: the verdict test's title states the opposite of what it asserts

**Files modified:** `packages/react/test/SeedRecordAgreement.test.ts`
**Commit:** 0fce7a47
**Applied fix:** The verdict test now reads "the record with the current subject folded in and the standing disagree on exactly two
reads, and the base gives two answers on two input tuples". No id, P-NN label, phase or plan number in it.

### WR-03: every row uses `it.live`, though only four need a real macrotask

**Files modified:** `packages/react/test/SeedRecordAgreement.test.ts`
**Commit:** 9ad1f9db
**Applied fix:** `Scenario` gained an optional `live: true`, set on the four rows whose body awaits (the real turn, and the three that
use `unobserved`); the loop runs those under `it.live` and the other 33 under `it.effect`. The verdict test stays `it.live` because it
replays those four. Counts unchanged: 38 passed.

### IN-01: "0 of 78 observations served a seed to another subject" is not enforced by the test file

**Files modified:** `packages/react/test/SeedRecordAgreement.test.ts`
**Commit:** e679cb21
**Applied fix:** A new assertion in the verdict test counts, over every recorded observation, the reads that served a seed to a
defined subject other than the seed's own, and expects 0. It is new, so no existing expectation moved. ADR-QD-226's sentence about the
count now says the verdict test asserts it (that ADR edit is in the IN-02 commit, not a separate one).

### WR-04: ADR-QD-226 lists a row as one the rejected rule would break, and it is not

**Files modified:** `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md`
**Commit:** 1c8b014e
**Applied fix:** Alternative (iii) now names three rows on the tuple `(One x, -, x, false)` (P-14, P-28, P-30 both reads) and drops the
P-18 row, whose observation is `(One x, x, x, false)`. ADR revision 1.0 to 1.1.

### WR-05: the second residual is stated as "never read before the reset", and the base's condition is narrower

**Files modified:** `spec/behaviors/19-hydration.md`, `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md`, `spec/traceability.md`
**Commit:** 11f7b591
**Applied fix:** BEH-QD-845, the ADR's Consequences and the traceability row now say: read, with its seed given, while its own subject
was held, then read again after a `reset` with no subject written, has its seed spent; one never read with its seed given while its own
subject was held, even one read before the `reset`, still serves it. Checked against P-13 and P-20 (spent) and P-30 (read before the
reset with its own subject undefined, still serves). The ADR adds that the standing reaches `Held` only through a build that saw the
seed and its own subject (`SeedStanding.ts`). Revisions: BEH doc 1.45 to 1.46, ADR 1.1 to 1.2, traceability 1.394 to 1.395.

### WR-06: the model is described as having "answered yet" as its only per-question fact, and its state is `Spent`

**Files modified:** `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md`, `spec/traceability.md`, `spec/README.md`, `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-PROBE.md`
**Commit:** 4322c55a
**Applied fix:** The model is described as "whether the question is spent (`Open` or `Spent`, which an answer or a subject spend sets)"
in the ADR, the traceability row, the CCR-QD-506 row and `113-PROBE.md`. The ADR and the probe now state why the collision conclusion
still holds, checked against the recorded observations: P-13 #1, P-20 #1 and P-30 #1 follow a read that served the seed, and every
other colliding read (P-03, P-06, P-14, P-17, P-28, P-30 #0, P-33, P-34 at #0) is the first read of its question, so no colliding
observation follows a spend. The `collisions` literal, whose fifth coordinate is "answered before", was not changed. Revisions: ADR 1.2
to 1.3, traceability 1.395 to 1.396, spec README 1.496 to 1.497.

### IN-02: two small count claims do not match their evidence

**Files modified:** `spec/decisions/226-the-seeds-standing-and-the-registrys-subject-record-stay-two.md`, `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-PROBE.md`, `.planning/phases/QD-113-one-seed-admission-rule-not-two-state-machines/113-RED-EVIDENCE.md`
**Commit:** 6e461300
**Applied fix:**
- The scratch's 20 entries are now read as the two disagreeing reads, seventeen spends the model missed, and one announcement
  difference, in the ADR and in the RED evidence. I re-ran that scratch on the corrected file (the model's spend line set to `false`,
  reverted with `git checkout --`): it lists 19 entries, sixteen of them spends, because P-27's corrected read no longer carries a seed.
  Both documents say so.
- The first run's failures are 5, not 4: four corrected literals (P-23, P-26, P-30, P-32) plus the verdict test. The ADR, `113-PROBE.md`
  and `113-RED-EVIDENCE.md` now agree on four literals. The first run's output was not kept, so the five is inferred from each
  literal having been corrected because its row failed; the RED evidence says so. ADR revision 1.3 to 1.4.

## Skipped Issues

None.

## Limits and notes

- IN-01's ADR sentence rides in the IN-02 commit (both touch the ADR's numbers), so that commit is not purely IN-02.
- `.planning/config.json` is modified in the working tree and was never staged, as before this run.
- `113-CONTEXT.md`, the plan files and the SUMMARY files still say "answered yet" and the old scratch numbers. They are the plans and
  history the phase was run from, and were left as written.

---

_Fixed: 2026-12-02_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
