---
phase: QD-99-the-review-s-small-finds
fixed_at: 2026-11-30T06:19:42Z
review_path: .planning/phases/QD-99-the-review-s-small-finds/99-REVIEW.md
iteration: 3
findings_in_scope: 1
fixed: 1
skipped: 0
status: all_fixed
---

# Phase QD-99: Code Review Fix Report

**Fixed at:** 2026-11-30T06:19:42Z
**Source review:** .planning/phases/QD-99-the-review-s-small-finds/99-REVIEW.md
**Iteration:** 3

**Summary:**
- Findings in scope: 1 (fix_scope `all`: one info finding, no necessity finding)
- Fixed: 1 (IN-01), in 1 commit
- Skipped: 0

**Where verification ran:** in the main checkout. `workflow.use_worktrees` is `false`, so no worktree was created. The judges
that need a disposition (`unchanged`, `net-held`, `rows --close`, `stray`) ran on a scratch clone of `36b87add` made by
`99-check.mjs scratch --clone`. That clone held a planted disposition that was never committed. It named the seven iteration-1
shas, the four iteration-2 shas and `36b87add`. `scratch-clean` removed the clone, and `scratch-clean --check` passes.

**Gates at HEAD `36b87add`, all exit 0:**
- `99-check.mjs` modes:
  - On the scratch clone, with the planted disposition: `unchanged`, `net-held`, `rows --close`, `stray`.
  - In the main checkout: `timing`, `vocabulary`, `sources`, `identity`, `copy`, `members`, `budgets`, `scan-forbidden`,
    `scan-ids`, `trailers`, `records --close`.
- `node scripts/check-house-style.mjs`: 667 files clean, 3 declared switches, 90 type-test files.
- `pnpm build`.
- `pnpm exec vitest run --project core --project react --project devtools`: 260 files, 6135 tests passed.
- `node scripts/run-tstyche.mjs`: both passes, 130 suppressed errors matched.
- `pnpm spec:verify:strict`: 21 pass, 0 fail.

## Fixed Issues

### IN-01: "Neither can move to the other row" holds in one direction only: the timeline row's `body` and `sampled` fit the diagnostics row

**Files modified:** `packages/devtools/src/react/StoppedBox.tsx`, `spec/behaviors/28-devtools-screens.md`
**Commit:** `36b87add`
**Applied fix:** Both sentences now say only what the type enforces. They were edited in place, with no revision bump and no
Change History entry.
- **The `FEEDS` doc comment.** A third feed is a missing key (TS2741). The diagnostics row's `body` and `sampled` read its stop's
  `sampled`, which the timeline's stop does not have, so they cannot be moved to the timeline row. The timeline row's `body` and
  `sampled` read no stop. The prefix, the focus target, the lead and the two labels are plain strings. Moving any of these to the
  other row compiles, so `StopNotices.characterisation.test.tsx` is what pins each row's copy and `data-sampled`.
- **BEH-QD-834's paragraph.** It has the same wording: the type holds only the diagnostics row's `body` and `sampled` to the
  diagnostics stop, and the characterisation of the two notices pins everything else.

This changes a comment and a behaviour record's prose only. No code or test changed, so there was nothing to see fail. No other
place in `spec/`, `.changeset/`, `packages/*/src` or the website docs repeated the claim.

## Earlier-phase checks (`node .planning/phases/QD-99-the-review-s-small-finds/99-earlier-checks.mjs`)

It exits 1 at HEAD, as it did at `8b93bf1b`. I ran it on a scratch clone of `8b93bf1b` and at HEAD `36b87add`, and the two outputs
are byte-identical (23,804 bytes each). This commit moves no line. The ledger is not edited.

---

_Fixed: 2026-11-30T06:19:42Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 3_
