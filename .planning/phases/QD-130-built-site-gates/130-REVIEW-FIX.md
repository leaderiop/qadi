---
phase: QD-130-built-site-gates
fixed_at: 2026-12-05T00:00:00Z
review_path: .planning/phases/QD-130-built-site-gates/130-REVIEW.md
iteration: 1
findings_in_scope: 5
fixed: 5
skipped: 0
status: all_fixed
---

# Phase QD-130: Code Review Fix Report

**Fixed at:** 2026-12-05
**Source review:** .planning/phases/QD-130-built-site-gates/130-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 5 (CR-01, WR-01 to WR-04; IN-* left open)
- Fixed: 5
- Skipped: 0

All edits are in `scripts/lib/website-claims.mjs` (WR-01 also in `scripts/check-website-claims.mjs`). Each false-pass fix plants
a self-check case; every planted case was run against the pre-fix `checkClaims` and the new cases fail there. Verification ran in the main
checkout (the `website` branch worktree), against the existing `apps/website/dist`, with no site rebuild.

## Fixed Issues

### CR-01: `all N merge-gate steps` is read by no claim pattern (false pass)

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** bce6e3a3
**Applied fix:** Families two and three now share one `GATE_NOUN` (`gate`, `gates`, `gate steps`, `gate gates`), so a figure family two leaves to
`all N ...` is always one family three reads. Planted `all N merge-gate steps` in digits and in words; the control gained the agreeing form.

### WR-01: The claims gate has no floor and requires no landing page, so an emptied or partial scan passes

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`, `scripts/check-website-claims.mjs`
**Commit:** ad9b815b
**Applied fix:** `checkClaims` returns `[empty-input]` when `/index.html` is absent, `[claim-floor]` when fewer literals than `floor` are read (the
script passes `CLAIM_FLOOR = 6`, against 12 measured on 2026-12-05), and `[stale-allow]` for an allow-list entry no sentence used. Three planted cases.

### WR-02: Legitimate docs prose fails `[fact-literal]` with no escape path

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** 7ab2bd70 (plus 90baaefa, a comment reword that kept the file clear of check-dod-table's numbered-gate scan)
**Applied fix:** Patterns anchored to claim context, no allow-list and no scope change (docs stay scanned):
- A figure after "merge gate" is a count only as `merge-gate steps N` or `merge gate N steps`.
- A number word after a determiner (`the two packages you need`) is not the package count; the same figure in digits is still read.
- `Node N` is read only with an operator or precise to the minor; `Node N or later` / `Node N+` is read against the floor's major; a bare `Node 20` is a compatibility note.
- A bare `release 0.11.0` is no longer a version literal (`version `, `v`, `npm at`, `@qadi/pkg@` stay).
The control gained one passing sentence per shape, each of which the old code refused. Every existing planted disagreeing case still fails, and a
Node-major case was added.
Residual, by design: an upgrade note that names an earlier Qadi version must write it unanchored (`since 0.11.0`), because `version 0.4.1` (planted)
and `version 0.11.0` cannot be told apart.

### WR-03: `[banned-phrase]` reads only text and description metas, and a split or spelled-around word evades it

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** 6cf42bb3
**Applied fix:** `og:title` and `twitter:title` metas and every `alt`, `aria-label` and `title` attribute are blocks of their own. The banned scan also runs on a
variant read with no space at an inline tag, so `compli<b>ant</b>` is whole; a word found by both is reported once. A hyphen in a banned word also matches a space;
`bullet-proof`, `certify`, `certifies`, `certifying` were added. Seven planted cases; the control gained an inline-split and an `alt` that must pass.
`non-compliant` stays refused, as before.

### WR-04: Several stale-figure forms are not read

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** 95e254ad
**Applied fix:** The version anchor accepts `Qadi `, `Qadi release `, `Qadi version ` and a `^` or `~` after `@qadi/<pkg>@`. A bare `N gates` is read as a gate
count when N is within five of the real one (a farther figure counts some other gates, a documented shortcut in the file). Four planted cases.

## Verification

Run in the main checkout on the existing `apps/website/dist` (not rebuilt, no site source changed):

- `node scripts/check-website-links.mjs`: 46 pages, 3369 internal links resolve, 915 fragments, 41 docs pages reached (floor 2500)
- `node scripts/check-website-claims.mjs`: self-check passed (38 cases); 46 pages scanned, 12 fact literals agree (floor 6), 1 banned-phrase hit allow-listed
- `node scripts/check-dod-table.mjs`: 31 steps match `pnpm check`, 229 references resolve
- `node scripts/check-website-doc-examples.mjs`: 106 blocks compile

`pnpm check`, `pnpm test` and the mutation suite were not run (as instructed). oxlint on `scripts/lib/website-claims.mjs` and `scripts/check-website-claims.mjs` is clean.

---

_Fixed: 2026-12-05_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
