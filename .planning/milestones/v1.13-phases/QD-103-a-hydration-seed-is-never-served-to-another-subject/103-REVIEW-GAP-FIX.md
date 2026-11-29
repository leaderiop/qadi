---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
fixed_at: 2026-11-28T07:40:00Z
review_path: .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-REVIEW-GAP.md
iteration: 1
findings_in_scope: 7
fixed: 7
skipped: 0
status: all_fixed
---

# Phase 103 (gap closure): Code Review Fix Report

**Fixed at:** 2026-11-28T07:40:00Z
**Source review:** `103-REVIEW-GAP.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 7 (every finding, by the orchestrator's decisions)
- Fixed: 7 (WR-02, IN-01 to IN-05 by the fixer; WR-01 by the orchestrator, see the follow-up at the end)
- Skipped: 0 (WR-01 was held at first because the fixer's version moved RO10; the follow-up fixes it without moving any expectation)

**Where verification ran:** the main checkout, `/Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes`,
branch `audit-fixes` (`workflow.use_worktrees` is `false`, so no worktree was made).

## Fixed Issues

### WR-02: Two initial values for the subject atom skip the build that records

**Files modified:** `packages/react/src/RegistryOwner.ts`, `packages/react/src/SubjectAtom.ts`,
`packages/react/src/QadiAtoms.ts`, `packages/react/test/RegistryOwner.test.ts`,
`packages/react/test/SubjectAtom.test.ts`
**Commit:** 613dac2b
**Applied fix:** `makeRegistryOwner` gives the registry exactly one initial value for the seed atom
set's subject atom. That value is the host's last entry for the atom when the host gives one, and
`seed.subject` otherwise. Every other host entry follows in order. The `as const` tuple is gone. The
`SubjectAtom.ts` header, the `QadiAtoms.ts` comment and the owner's doc comment now say what is true:
a node given one initial value records it at its first build. A hand-built registry given two
entries records the subject at its first write. The ADR wording is corrected in its 1.5 note (see
the spec commit).
**Verification:** RO17 fails without the fix and passes with it. RO18 checks that the last entry
wins and that a seed for the read subject is kept. A new `SubjectAtom.test.ts` row pins the
two-entry path on a bare registry. RO11 and RO7 are unchanged and pass. Typecheck and lint pass.

### IN-01: A sign-out written into a node a reset emptied is not recorded

**Files modified:** `packages/react/src/SubjectAtom.ts`, `packages/react/test/SubjectAtom.test.ts`,
`packages/react/test/SeededQuestion.test.ts`
**Commit:** dd5c0635
**Applied fix:** when the node reads `undefined`, the write folds with the record's one id as the
previous subject. That id comes from `heldId`, a module-scope `Match.tagsExhaustive`. `fold` now
takes ids. `SeedStanding.ts` and its rows are untouched.
**New rows:**
- `SubjectAtom.test.ts`: x, reset, undefined, x gives `Changed`.
- `SubjectAtom.test.ts`: x, reset, x stays `One` (the control).
- `SubjectAtom.test.ts`: a sign-out after two initial values is `Changed`. This row kills the `??`
  to `&&` mutant.
- `SeededQuestion.test.ts`: after a reset and a re-grant, x, signed out, x again does not serve the
  seed.
- `SeededQuestion.test.ts`: the control twin. After a reset and a re-grant, x written again keeps
  the seed.

**Verification:** both decided rows fail without the fix and pass with it. This fix changes logic
and needs a human to confirm it.

### IN-02: Writing a derived copy of the subject atom spends seeds

**Files modified:** `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md`
**Commit:** 8fd6bd98
**Applied fix:** no code change. The ADR's 1.5 note says that writing a copy made with `keepAlive`,
`withLabel` or `withEquality` over `atoms.subject` folds the record, that this fails closed, and
that it is left as it is.

### IN-03: The ADR says the residual is not pinned, and a test pins it

**Files modified:** `spec/decisions/217-a-seed-is-read-only-by-its-own-subject.md`,
`spec/behaviors/19-hydration.md`
**Commit:** 8fd6bd98
**Applied fix:** the 1.5 note and BEH-QD-845 now say that `SubjectAtom.test.ts`'s "an initial subject
is recorded at its first read, not before" pins the residual. They also restate the residual with
the two-entry case.

### IN-04: No test drives `update`, `modify` or `Atom.batch` through the record

**Files modified:** `packages/react/test/SubjectAtom.test.ts`
**Commit:** 2fbf0b90
**Applied fix:** three rows. `registry.update` after x gives `Changed`. `registry.modify` returns the
previous value and gives `Changed`. A change and its undo inside one `Atom.batch` give `Changed`.

### IN-05: An unwrapped 157-column line in `SeededQuestion.ts`

**Files modified:** `packages/react/src/SeededQuestion.ts`
**Commit:** 7f7c7dc0
**Applied fix:** the header clause is re-wrapped to about ninety columns. This touches the comment
only.

### Spec

**Commit:** 8fd6bd98, together with IN-02 and IN-03.

| Document | Revision | What changed |
| -------- | -------- | ------------ |
| ADR-QD-217 | 1.5 | A dated note: one initial value, the reset-time sign-out, the residual pinned, every write path, the derived copy, the atom-set swap not yet seen, and the measurements |
| `19-hydration.md` | 1.36 | BEH-QD-845 names the record's writers, the pinned residual and the open swap, and its test list names RO17 and RO18 |
| `traceability.md` | 1.352 | The `SubjectAtom.test.ts`, `SeededQuestion.test.ts` and `RegistryOwner.test.ts` rows, BEH-QD-845's tests, and INV-QD-417's "RO1 to RO18" |
| `README.md` | 1.436 | The CCR-QD-496 row, extended |

`pnpm spec:verify:strict` passed 21 checks with 0 failures. `node scripts/spec-revise.mjs --check`
passed. The changeset and the website were not edited: no sentence there became false through these
fixes.

### Mutation floor

**Commit:** 9ebf06be. `103-mutation-floor-gap.json` was refreshed by the floor command.

## Skipped Issues

### WR-01: The record is per atom set, so a provider that swaps atom sets brings an old set's seed back

**File:** `packages/react/src/RegistryOwner.ts:78-82`
**Reason:** the decided fix moves an existing expectation. The fix kept every carried atom set in a
closure-owned `Set`, seeded with the seed's set. A commit moved the committed set to the end and
wrote the subject to every carried set, so the latest set was written last. The recycle wrote the
latest subject to every carried set. With that applied, `pnpm vitest run packages/react < /dev/null`
gave:

```
 FAIL  |react| test/RegistryOwner.test.ts > makeRegistryOwner > RO10 a commit whose write throws has already recorded the latest for a later recycle
AssertionError: expected { id: 'u2', roles: Set{}, …(2) } to be undefined

- Expected:
undefined

+ Received:
{
  "attributes": {},
  "id": "u2",
  "permissions": Set {
    "doc:read",
  },
  "roles": Set {},
}

 ❯ test/RegistryOwner.test.ts:275:47
    273|     fire();
    274|     expect(owner.registry.get(second.subject)).toBe(otherReader);
    275|     expect(owner.registry.get(first.subject)).toBeUndefined();

 Test Files  1 failed | 46 passed (47)
      Tests  1 failed | 824 passed (825)
```

RO10 builds its owner over `first`, which is the seed's atom set, so it is carried. The decision says
the recycle writes the latest subject to every carried set, so `first.subject` reads `otherReader`.
Nothing else failed. The change was rolled back with `git checkout`, and the diff is kept in the
scratchpad (`wr01.diff`). The ADR's 1.5 note, BEH-QD-845 and the CCR row state the swap as not yet
seen.
**Original issue:** `commit` writes only the committed atom set's subject atom. A provider whose
`atoms` prop is swapped away and back serves the first set's seed again after the registry held
another subject.

## Verification

| Check | Result |
| ----- | ------ |
| `pnpm vitest run packages/react < /dev/null` | 47 files, 836 tests passed (825 at the start; 11 rows added: 3 for WR-02, 5 for IN-01, 3 for IN-04) |
| `pnpm typecheck`, `pnpm lint`, `pnpm circular` | All pass |
| `103-red-window.mjs packages/react` | Exit 0, 836 passed |
| Stryker on `SeedStanding.ts` and `SubjectAtom.ts` | 75 killed, 0 survived, 0 no coverage, 27 ignored. `SubjectAtom.ts` has 14 killed and 2 ignored: Stryker's static mutants in the module-scope `heldId` match. The floor command reports 100 for each file. |
| Stryker on `RegistryOwner.ts` | 28 killed, 0 survived, 0 no coverage, a score of 100 |

**Expectations:** no existing expectation moved in any committed change.

---

_Fixed: 2026-11-28T07:40:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

## Orchestrator follow-up: WR-01 fixed (2026-11-28)

The fixer's version also wrote every carried atom set at the recycle, which moved RO10's assertion that the seed's atom set keeps no subject after a recycle. The orchestrator fixed WR-01 without that: the record survives a reset, so only a commit has to write every carried set, and the recycle still writes back only the latest. RO10 is unchanged and no existing expectation moved.

- `19fdeadb`: `makeRegistryOwner` keeps the atom sets its registry has carried, and `commit` writes the subject to each. RO19 (the swap the review probed: fails without the change) and RO20 (its control).
- Follow-up commit: one loop over every carried set, with no filter, which removes an equivalent mutant. RO21 pins that the seed's set is carried before its first commit; RO22 that a set first committed later is carried from that commit.
- `RegistryOwner.ts` mutated alone: 30 killed, 0 survived. `packages/react`: 840 passed. Typecheck, lint and circular are clean.
- Spec: ADR-QD-217 1.6, `19-hydration.md` 1.37 (BEH-QD-845), `09-react.md` 3.27 (BEH-QD-766), `traceability.md` 1.353, `spec/README.md` 1.437 (the CCR-QD-496 row). `spec:verify:strict` 21/0/0, and `spec-revise --check` passes.

WR-01: **fixed**.
