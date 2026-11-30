---
phase: QD-96-gate-kind-facts-live-beside-gatekind
fixed_at: 2026-11-28T00:00:00Z
review_path: .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-REVIEW.md
iteration: 2
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase QD-96: Code Review Fix Report (iteration 2)

**Fixed at:** 2026-11-28
**Source review:** .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 2
- Fixed: 2
- Skipped: 0

## Fixed Issues

### IN-01: Rule comment still tells history instead of the present fact

**Files modified:** `scripts/check-house-style.mjs`
**Commit:** f7f99757
**Applied fix:** Lines 3-4 of the rule's comment now read "...and this rule alone holds the claim that the leaf is React-free." The comment keeps the same number of lines.

### IN-02: The self-test reads the pattern only

**Files modified:** `scripts/check-house-style.mjs`
**Commit:** f7f99757
**Applied fix:**
- The rule's pattern now also reads a block comment between `import(` and the specifier. `const hooks = import(/* c */ "react");` is added to the refused list.
- The self-test gained a check that the rule is `raw: true` and its `files` list is exactly `packages/react/src/GateWriter.ts`.
- Failing run: on a scratch clone (`git clone --shared` under the scratchpad, since deleted), `raw: true` was flipped to `raw: false` in the rule. `node scripts/check-house-style.mjs` exited 1 and printed `[react-free-write-side-self-test] the rule is not raw, or does not list exactly GateWriter.ts.`

## Verification

The gates ran in the main checkout (`workflow.use_worktrees` is false), so there is no worktree to tear down.

These exited 0:
- the `96-check.mjs` modes `net-held`, `literals`, `base-pins-held`, `rows --close`, `shape --stage derived`, `comments --stage derived`, `rule`, `unchanged`, `scan-forbidden` and `scan-ids`
- `node scripts/check-house-style.mjs` (656 files clean)

`git diff --numstat 860c43e9 -- scripts/check-house-style.mjs` shows 86 added and 0 deleted.

vitest and tstyche were not re-run: the commit changes no test or source file.

---

_Fixed: 2026-11-28_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
