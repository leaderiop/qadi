---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
fixed_at: 2026-11-29T00:00:00Z
review_path: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-REVIEW.md
iteration: 3
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase 98: Code Review Fix Report (iteration 3)

**Fixed at:** 2026-11-29
**Source review:** .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-REVIEW.md
**Iteration:** 3

**Summary:**
- Findings in scope: 2 (fix_scope `all`)
- Fixed: 2
- Skipped: 0

`workflow.use_worktrees` is `false`, so the fixes were edited, verified and committed in the main checkout. Every gate below
ran there. The seen-failing variants ran on the scratch clone outside the tree, which is clean again.

## Fixed Issues

### IN-01: `ActedLeafEvent.test.ts`, its traceability row and INV-QD-442 still describe the read order from before `57f07230`

**Files modified:** `packages/core/test/ActedLeafEvent.test.ts`, `spec/traceability.md`, `spec/invariants.md`
**Commit:** 0a888e3c
**Applied fix:** all three texts now give the order the code has. The judgement reads the leaf's members first, once, each
through its own guarded read. It reads the site only after that, over the copy. So a throwing `event` fails as
`DecisionHistoryUnavailable` naming `leaf.event`, with no `event` of its own, before the site is read. The test header, the
`ActedLeafEvent.test.ts` row (`spec/traceability.md:691`) and INV-QD-442's Enforcement were each edited in place. There is no
revision bump and no Change History entry, and each record's Source still names its deciding declaration. Only wording
changed, so there is no behaviour to see failing. `records --close` and `pnpm spec:verify:strict` (21/21) pass.

### IN-02: `ActedLeafEvent.test.ts`'s "at every scope and site" covers 5 of the 8 scope and site pairs

**Files modified:** `packages/core/test/ActedLeafEvent.test.ts`
**Commit:** 67e74693
**Applied fix:** the hand-listed `ROWS` (5 pairs) is now `SCOPES` × `SITE_NAMES`, the same lists `FixtureJudgementLeaf.test.ts`
uses. That covers all 8 pairs, `withNonStringId` at both scopes and `Any`/`withoutId` included. The title stays as it was and is
now true. Each fact is pinned in one place: `ActedLeafEvent.test.ts` pins the throwing `event`, and
`FixtureJudgementLeaf.test.ts`'s acted case pins the throwing `scope`. No title was added, renamed or deleted, so `98-ROWS.md`
needs no row. Neither file is in the ledger.
**Seen failing** (scratch clone at 0a888e3c, `packages/core/src/DecisionHistory.ts` mutated):
- Variant A, the guarded event read removed (`event: Result.succeed(leaf.event)`): the new test fails (`Error: boom`).
- Variant B, the event read left unguarded only at a site whose resource id is a number: the new test fails (`Error: boom`, at
  `withNonStringId`). The old 5-pair test passes under it, and so does `FixtureJudgementLeaf.test.ts` (4/4). So before this fix,
  that pair was pinned nowhere.
- Restored: the new test passes.

## Verification

Both fixes ran in the main checkout, before each commit:
- `98-check.mjs` `shape`, `names`, `scan-forbidden`, `scan-ids`, `landed slice`, `landed keyed` and `records --close` exit 0.
- `node scripts/check-house-style.mjs` exits 0.
- `pnpm build` exits 0.
- `pnpm exec vitest run --project core --project http` passes: 111 files, 3558 tests.
- `node scripts/run-tstyche.mjs` exits 0.
- `pnpm spec:verify:strict` passes 21 of 21.
- `pin-bound.sh` exits 0.

## Judge refusals these commits add

These are the expected refusals that wait for the orchestrator's disposition, madge record and judge correction (limit 10):
- `stray`, `0a888e3c`: "touches packages/core/test/ActedLeafEvent.test.ts, spec/invariants.md, spec/traceability.md and has no
  explanation … no row of the disposition table names its sha; no STRAY_EXPLAINED entry names its sha"
- `stray`, `67e74693`: "touches packages/core/test/ActedLeafEvent.test.ts and has no explanation … no row of the disposition
  table names its sha; no STRAY_EXPLAINED entry names its sha"
- `circular`, `0a888e3c`: "the evidence holds 0 - circular: lines for 0a888e3c …, not one"
- `circular`, `67e74693`: "the evidence holds 0 - circular: lines for 67e74693 …, not one"

These judges add none:
- `unchanged` and `net-held`: their failing lines are all older commits, and neither names either sha.
- `rows --close`: its 14 lines are the same before and after these commits. The `ActedLeafEvent.test.ts` titles it lists are
  older and unchanged.
- `trailers`: exit 0.
- `98-earlier-checks.mjs`: the exit lines at 7aacc2d5 and at 67e74693, run on the scratch clone, are identical.
- `typing --variant`: not run, because it takes a variant file and neither commit touches typed source.

---

_Fixed: 2026-11-29_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 3_
