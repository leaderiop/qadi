---
phase: QD-129-facts-foundation-and-truth-corrections
fixed_at: 2026-12-05T00:00:00Z
review_path: .planning/phases/QD-129-facts-foundation-and-truth-corrections/129-REVIEW.md
iteration: 1
findings_in_scope: 4
fixed: 4
skipped: 0
status: all_fixed
---

# Phase QD-129: Code Review Fix Report

**Source review:** 129-REVIEW.md
**Iteration:** 1
**Scope:** critical_warning. The five Info findings (IN-01 to IN-05) remain open in REVIEW.md.

**Summary:**
- Findings in scope: 4
- Fixed: 4
- Skipped: 0

`workflow.use_worktrees` is `false` in `.planning/config.json`, so all edits and commits were made in
the `website` checkout directly. No temp branch or recovery sentinel exists.

## Fixed Issues

### WR-01: The homepage's effect peer range is wrong for `@qadi/effect-ui`

**Files modified:** `scripts/lib/website-facts.mjs`, `apps/website/src/pages/index.astro`
**Commit:** 2da6f869
**Applied fix:** `readFacts` now resolves each public package's own `peerDependencies.effect`
(a literal range, or the named `catalog:<name>` entry in `pnpm-workspace.yaml`) into
`packages[].effectPeer`. The top-level `effectPeer` stays the `peer` catalog's range. The hero line and
the status card name any package whose range differs (today `@qadi/effect-ui`: `~4.2.0`).
Three planted self-check cases were added (no effect peer, unknown catalog, bare `catalog:`), and the
control's package `b` peers `peerUi`, so the exception path is exercised.

### WR-02: Proof bars hand-typed and mislabelled, contradicting the rule this phase added

**Files modified:** `scripts/lib/website-facts.mjs`, `apps/website/src/data/landing-content.js`, `apps/website/src/pages/index.astro`
**Commit:** d0d98c74
**Applied fix:** `readFacts` returns `coverage: { workspace, core }`, read from the root
`vitest.config.ts` threshold block (comment-stripped, brace-matched, and each threshold must state one
number across lines, functions, branches and statements). `proofBars` takes the facts and renders
"coverage threshold" bars. The status card row reads from the same fact. The circular-import bar was
dropped: it was a constant `0` with no reader, and `pnpm circular` is already one of the counted
merge-gate steps. Three planted self-check cases were added (no vitest config, no core threshold, a
threshold stating two numbers).

### WR-03: The gate cannot catch the `@qadi/effect-ui` exception in PRODUCT.md going stale

**Files modified:** `apps/website/PRODUCT.md`
**Commit:** 170d00f9
**Applied fix:** Removed the hand-typed package list, the "Ten" count, the version literal and the
"every package except `@qadi/effect-ui`" exception sentence. The bullet now says the homepage renders
the package set, version and npm status from `scripts/lib/website-facts.mjs`, so there is nothing left
to go stale. The publish-status anchors are unchanged and `check-publish-status.mjs` still passes.
**For the orchestrator:** PRODUCT.md no longer holds package names, a count or an npm exception, so
`.planning/todos/pending/130-product-package-set-gate.md` has nothing left to guard and can be closed.

### WR-04: The blog post contradicts itself on release status

**Files modified:** `apps/website/src/content/blog/introducing-qadi.md`
**Commit:** 4d1dcba1
**Applied fix:** "These packages shipped with this post" is now "These were the packages when this post
was written", and "could still move before the first release" is now "may still move, since the
packages are pre-1.0".

## Verification

Run in the main `website` checkout (no worktree), Node v26.13.0.

- `node scripts/check-website-doc-examples.mjs`: website-facts self-check passed (15 cases); facts read
  0.12.0, 10 packages, 9 on npm, Node >=22.12.0, effect ^4.0.0, 29 merge-gate steps;
  landing-samples 2 samples match; landing-names 36 names checked; 106 blocks compile.
- `node scripts/check-publish-status.mjs`: 10 packages and 4 documents agree on version (0.12.0).
- `node scripts/check-dod-table.mjs`: 29 steps match `pnpm check`, 222 references resolve.
- `node scripts/check-api-surface.mjs`: 1029 exports documented across 10 packages.
- `pnpm website`: ran, did not skip. `astro check` 0 errors, 0 warnings. Build completed, 46 pages.
  Built `dist/index.html` contains "coverage threshold" labels and "takes effect@~4.2.0".
- `pnpm exec oxlint` on `scripts/lib/website-facts.mjs` and `landing-content.js`: exit 0, no output.

## Notes

- Commit trailers use `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`, the model that wrote
  them, rather than the Opus trailer named in the run rules.
- `.planning/config.json` and `.planning/state.json` were left uncommitted. No file owned by the
  parallel v1.16 branch was touched. No `pnpm check` step or DoD row was added or amended.

---

_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
