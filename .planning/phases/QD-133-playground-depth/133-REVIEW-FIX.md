---
phase: 133
fixed_at: 2026-12-06T00:00:00Z
review_path: /Users/mohammadalmechkor/Projects/Perso/qadi-website/.planning/phases/QD-133-playground-depth/133-REVIEW.md
iteration: 2
findings_in_scope: 1
fixed: 1
skipped: 0
status: all_fixed
---

# Phase 133: Code Review Fix Report

**Fixed at:** 2026-12-06
**Source review:** .planning/phases/QD-133-playground-depth/133-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 1
- Fixed: 1
- Skipped: 0

## Fixed Issues

### WR-01: `[worker-sinks]` misses `globalThis.Function(...)`, `window.Function(...)` and `self.Function(...)`

**Files modified:** `scripts/lib/website-bundle.mjs`
**Commit:** 4049da4b
**Applied fix:** The `Function(` pattern is now two branches: a global object (`globalThis`, `window`, `self`, with optional `?.` and whitespace) followed by `.Function(`, or a bare `Function(` not preceded by `.`. The review's suggested form was adapted: its first branch made the global prefix optional, which would have matched `x.Function(` too (the lookbehind there excludes only word characters), so the prefix is required in that branch. Added planted cases for `globalThis.Function("return this")()`, `window.Function(1)` and `self.Function(1)`, and extended the clean case with a non-global member (`x.Function(1)`, `n.window2.Function(1)`).
Status: fixed (a regex change; the planted cases are the check on its logic).

Planted cases without the fix (old pattern, `runBundleSelfCheck()`): the three new cases are reported as not judged as expected. With the fix: `[]`.

## Verification

Run in the main checkout (the `website` worktree), not an isolated worktree. Output is in `/private/tmp/claude-502/s/093317744701/scratchpad/`.

- `pnpm --filter @qadi/website build`: exit 0 (`build.out`)
- `node scripts/check-website-claims.mjs`: exit 0 (`claims.out`). The real built worker chunk does not trip `Function(`; total 181,331 B of 200,000 B gzip.
- `pnpm --filter @qadi/website test`: exit 0, 10 files, 268 tests (`test.out`)
- `pnpm exec oxlint scripts/lib`: exit 0, no output (`lint.out`)

---

_Fixed: 2026-12-06_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
