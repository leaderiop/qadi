---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
fixed_at: 2026-11-28T00:00:00Z
review_path: .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 103: Code Review Fix Report

**Fixed at:** 2026-11-28
**Source review:** `.planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (fix_scope `all`)
- Fixed: 5
- Skipped: 0 (one sub-item of WR-02 and one of WR-01 deliberately not changed, see below)

**Where verification ran:** the main checkout (`workflow.use_worktrees` is `false`), so every number below is
reproducible from the tree in front of you. Vitest ran from the repo root.

## Fixed Issues

### WR-01: A seed comes back if its subject leaves and returns while the reader is not built

**Files modified:** `packages/react/test/SeededQuestion.test.ts`, `.changeset/react-seed-read-only-by-its-own-subject.md`,
`apps/website/src/content/docs/docs/packages/react/hydration.md`, `spec/behaviors/19-hydration.md` (Rev 1.34),
`spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md` (Rev 1.2), `spec/README.md` (Rev 1.433)
**Commit:** 31a9b862
**Applied fix:** Per the orchestrator's decision, no runtime change. The rule is now stated precisely and pinned:
a seed is spent when a read of its question sees another subject, a sign-out or this client's own answer, and a
spent seed never comes back; a change made and undone while nothing reads the question is not seen, so the original
subject's own seed may cover its first frames again, and no other subject can ever read it. Narrowed in the
changeset, the website paragraph, BEH-QD-845 (requirement and the X to Y to X paragraph) and BEH-QD-517 (requirement),
a dated "Amended 2026-11-28 (CCR-QD-496)" note under ADR-QD-217, and the CCR-QD-496 row in `spec/README.md`.
BEH-QD-151 makes no such claim and is unchanged. Two new tests in a new describe (additions only), using real
`Effect.sleep` for the idle removal:
- X to Y to X with no reader mounted, then mount: X's seed is served again. Observed exactly as stated.
- X to Y with no reader mounted, then mount under Y: not served, and stays spent after Y to X with the reader
  mounted. Observed exactly as stated.

The second half of WR-01 (a grant given after another subject was seen, `open` keeping `Unclaimed` when no seed is
held) is unreachable in production, since grants come only through `initialValues` and `reset` clears the node. No
code change; recorded here only.

**Status:** fixed (documentation and test pins, no runtime change; the rule wording merits a human read).

### WR-02: Claims made in the changeset, the docs and the ADR have no test

**Files modified:** `packages/react/test/QadiProvider.seed.test.tsx`, `packages/react/test/SeededQuestion.test.ts`
**Commit:** 2170d40e
**Applied fix:** Additions only.
- Provider-level sign-out: a seed for u1, provider subject u1, then `subject={undefined}`: the seed is not shown after
  the sign-out and not again when u1 returns while the gate is mounted.
- StrictMode: the seed for u1 shows once for u1 and is not shown for u2; and a second row where the client
  disagrees with the seed under StrictMode reports exactly one mismatch.
- Recycle: RO13 in `RegistryOwner.test.ts` is a host-subscription row and does not pin a spent seed (RO7 pins that a
  recycle returns no grant, not that the standing stays spent). So one row was added in `SeededQuestion.test.ts`
  (the unit that owns the per-registry standing): spend the seed with another subject, `registry.reset()`, give the
  same grant again, and the seed is still not read. I placed it there rather than in `RegistryOwner.test.ts` because a
  seeded question cannot be reached from the owner's headless setup without extra machinery.
- Sanity check: with the per-registry state map temporarily replaced by a fresh state on every read, six of the new
  and existing spend rows fail, including the new sign-out and recycle rows. Reverted before commit.

Skipped sub-item: the metric-delta test ("an answer for another subject is neither reported ... nor counted") is left
as is. The delta read is the documented pattern, because the counter is written off fiber into the default registry.

### IN-01: Nested ternary in the spend condition is hard to read

**Files modified:** `packages/react/src/SeedStanding.ts`, `.planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-mutation-floor.json`
**Commit:** fc8ac4bc
**Applied fix:** The ternary is two plain `if` statements with the same behaviour, and the 105-column line is wrapped.
The table test passes (32 tests). Stryker re-measured `SeedStanding.ts` alone with the invocation in
`103-mutation.mjs`'s header: 30 mutants, 30 killed, 0 survived, 0 uncovered (the extra mutant comes from the added
branch); `103-mutation.mjs floor` exits 0, and the refreshed `103-mutation-floor.json` is committed.

### IN-02: `stryker.react.mjs` header contradicts itself

**Files modified:** `stryker.react.mjs`
**Commit:** 7262624a
**Applied fix:** The seed standing joins the opening list of mutated modules, the "mutated too" sentence is gone, and the
covering-tests sentence is rewrapped.

### IN-03: `SeedState` comment still describes the old flag

**Files modified:** `packages/react/src/SeededQuestion.ts`
**Commit:** 82383a17
**Applied fix:** The lead paragraph now describes what one registry has done with one question's seed, and keeps the
per-registry argument in one reworded sentence group.

## Gates run after the changes

- `pnpm vitest run packages/react`: 757 passed.
- `pnpm typecheck`, `pnpm lint` (oxlint and house-style, 653 files clean): clean.
- `pnpm spec:verify:strict`: 21 PASS, 0 FAIL, 0 SKIP. `node scripts/spec-revise.mjs --check`: every Revision matches.
- `pnpm spec:website-examples`: 83 blocks compile.
- Mutation floor: `SeedStanding.ts` 30 killed, 0 open.

---

_Fixed: 2026-11-28_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
