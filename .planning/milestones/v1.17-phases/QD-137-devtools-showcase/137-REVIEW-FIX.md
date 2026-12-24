---
phase: QD-137-devtools-showcase
fixed_at: 2026-12-23T13:00:00Z
review_path: .planning/phases/QD-137-devtools-showcase/137-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase 137: Code Review Fix Report

**Source review:** `137-REVIEW.md`. Only WR-03, IN-01, IN-02, IN-04 and IN-07 were in this run; the others are planned separately.

## Fixed Issues

### WR-03: Some dock words the page quotes are checked by nothing

**Files modified:** `scripts/lib/website-captures.mjs`, `scripts/check-website-claims.mjs`, `examples/nextjs-newsroom/e2e/dev/showcase.spec.ts`, `spec/README.md`, `spec/process/definitions-of-done.md` (Rev 1.42)
**Commit:** e9f3103eb (CCR-QD-640)
**Applied fix:** Step 36 (`node scripts/check-website-claims.mjs`) gains `[showcase-code]`, which reads 117 distinct pieces of inline code. The walk's header now claims only the rows' words.

**Differs from the request:** a second closed list, `SHOWCASE_QUOTES` (22 entries), holds what no whole string spells (composed sentences, parts of a longer string, words of modules that are not dock text modules). Each entry names the parts it comes from and their files, and the parts must give every letter. `SHOWCASE_TYPED` (6 entries) holds only what the reader types. An unused entry in either fails. JSX text of the example counts as a string there (`viewing as`, `switch`).

**Planted violation:** `viewing as` renamed to `signed in as` in `Shell.tsx`; the gate exited 1 with `[showcase-code] "viewing as" is no row's word, ...`; reverted, exit 0.

**Limit:** a one-word piece (`Deny`, `id`) stays green while any source still spells it.

### IN-01: A composed word's own part is not checked

**Commit:** d83bfb5dc
**Applied fix:** The limit is stated in the rule's comment. It was not closed: the added part is mostly a runtime value that no source spells.

### IN-02: The image budget refuses a data or remote image

**Commit:** 420ef2179
**Applied fix:** `data:` images are skipped, `srcset` is split as a browser splits it, and a remote image has its own message. Two planted cases, red first.

### IN-04: The clock changeset promises too much

**Commit:** 9baebbfc1
**Applied fix:** It now promises a finish for a run with `Slow` or `Timeout` armed, as the README does.

### IN-07: A doc comment on a constant

**Commit:** f32f50ad1
**Applied fix:** `HEIGHT` moved above the comment.

## Quoted by the page with no source

Only what the reader types: the two `localhost:3210` URLs, `localhost`, `127.0.0.1`, `standing:"good"` and `inGoodStanding` (a menu choice no string literal spells). `Hydration` comes from the string `hydration`, drawn in capitals by the stylesheet.

## Verification

Run in the website worktree on branch `website`: the website build, step 36, `check-dod-table.mjs`, `check-devtools-claims.mjs`, `check-house-style.mjs`, `spec-revise.mjs --check`, `spec:verify:strict`, oxlint on the two scripts. Not run: the Playwright walk, `pnpm check`, coverage, mutation, package builds.

---

_Fixer: Claude (gsd-code-fixer)_
