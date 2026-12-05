---
phase: QD-132-playground-core
fixed_at: 2026-12-05T23:30:00Z
review_path: .planning/phases/QD-132-playground-core/132-REVIEW.md
iteration: 2
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase QD-132: Code Review Fix Report (iteration 2)

**Fixed at:** 2026-12-05T23:30:00Z
**Source review:** .planning/phases/QD-132-playground-core/132-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 2 (WR-07, WR-08; WR-01 to WR-06 were resolved in iteration 1)
- Fixed: 2
- Skipped: 0

Verification ran in the main checkout (no worktree). `pnpm --filter @qadi/website check` exited 0 (66 e2e tests passed) and `node scripts/check-website-claims.mjs` exited 0 (bundle self-check now 18 cases).

## Fixed Issues

### WR-07: `[worker-sinks]` scans `total` minus `initial`

**Files modified:** `scripts/lib/website-bundle.mjs`
**Commit:** 15d4e6e8
**Applied fix:** The sink scan now walks `figures.files.total`, so a chunk shared by the page and the worker is scanned. Added the planted case "eval( in a chunk the page and the worker both import" (page and worker both `import"./shared.js"`, which holds `eval("1")`), expecting `[worker-sinks] /_astro/shared.js holds eval(`. Before the fix `runBundleSelfCheck()` listed that case as unjudged; after it returns `[]`. The real build is clean over `total`.

### WR-08: A stale reply neither clears nor re-arms the run timer

**Files modified:** `apps/website/src/playground/page.js`, `apps/website/e2e/states.spec.ts`
**Commit:** da4648b8
**Applied fix:** `page.js` tracks `unanswered` run ids (a `Set`, oldest first). `post()` adds the id and arms the 3 s cap only when none is pending. Every `outcome` or `defect` reply, stale or current, goes through `answered()`, which removes the id, clears the timer and re-arms it for the next oldest outstanding run, or leaves it clear when none is left. `stopWorker()` clears the set. `show()` no longer clears the timer itself. New e2e test: a stub worker answers each request only when the next arrives, the visitor resubmits every 2 s of frozen page time, and the worker is still `running` at 7 s after the first run, then `stopped` 3 s after the last reply re-armed the cap. It failed on the iteration 1 code (`stopped` at the second resubmit) and passes now. WR-01's frozen-clock test and the WR-02 stale-reply test still pass.

Status note: this is timing logic, so treat it as "fixed: requires human verification". One accepted edge: if the newest run is answered while an older one is still outstanding (only possible if the evaluator interleaves runs), the older run's cap can still show Stopped over that result.

---

_Fixed: 2026-12-05T23:30:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
