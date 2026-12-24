---
phase: QD-130-built-site-gates
fixed_at: 2026-12-05T00:00:00Z
review_path: .planning/phases/QD-130-built-site-gates/130-REVIEW.md
iteration: 3
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase QD-130: Code Review Fix Report

## Iteration 3

Applied by the orchestrator after the third review (the fixer loop's cap), one commit: `25165fc1`.

### WR-01: A stale package count after `the`, `our`, `with`, `of`, `only` and similar leads passes, and digits regressed

**Status:** fixed (`25165fc1`). The lead list is split. `PICK_LEAD` (`plus`, `at least`, `just`, `only`, `or`, `start with`, `add`, `install`, …) always marks a subset; a determiner (`the`, `our`, `with`, `of`, …) marks one only when a restrictive clause follows the noun (`you`, `that`, `which`, `listed`, `below`, …). `our 2 packages`, `Qadi ships with 2 packages` and `a family of two packages` are refused; `Install the two packages you need` still passes. Planted: three cases, each failing against the old rule.

### WR-02: A heading or label that ends in a lead word hides the next block's package count

**Status:** fixed (`25165fc1`). Blocks are joined with a newline instead of a space, so neither a family pattern nor a lead reads across a block boundary. `<h2>Install</h2><p>2 packages, …</p>` is refused. Planted: one case, failing against the old join. The real site still yields the same 12 literals.

Iteration 2 is first; the iteration-1 record follows it unchanged.

## Iteration 2

**Fixed at:** 2026-12-05
**Source review:** .planning/phases/QD-130-built-site-gates/130-REVIEW.md (iteration 2)

**Summary:**
- Findings in scope: 3 (WR-01 to WR-03; IN-01 to IN-05 left open)
- Fixed: 3
- Skipped: 0

All edits are in `scripts/lib/website-claims.mjs`. Self-check is now 49 cases (38 before). Verification ran in the main checkout (the `website`
branch worktree) against the existing `apps/website/dist`, with no rebuild.

### WR-01: An attribute-bearing inline tag splits its paragraph into separate blocks

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** 5822ff51
**Applied fix:** `visibleBlocks` collects each `alt`, `aria-label` and `title` value and appends those blocks after the body blocks, so the tag no
longer cuts its paragraph; both reads (plain and joined) get the same extras, so the block-per-index alignment holds. Title and description metas stay
at their place. Five planted cases: a split word beside a `title` and an `aria-label`, a split phrase (`battle <a title>tested`), a package figure
split by an `aria-label` span, and the allow-listed sentence with a titled link round one word (must pass and not be stale). The four refusals and the
passing case fail against the pre-fix code.

### WR-02: The per-word `seen` dedupe lets a split word hide behind an allow-listed sentence

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** a87c20a3
**Applied fix:** `seen` is keyed by word and sentence text, so the plain and joined read of one sentence still report once, while a joined sentence that
differs (`It is compliant.` from `compli<b>ant</b>`) is a new key and is reported even when an admitted sentence in the same block named the same word.
Text, not sentence index, is the key: the two reads can split a block into a different number of sentences, and a text key can only over-report, never
hide. Planted: the review's case (refused) and its unsplit twin (refused); the split case fails against the pre-fix code.

### WR-03: The package-count skip hides stale figures in words while subset phrases still fail

**Status:** fixed (logic fix: requires human verification)
**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** f5ea27d0
**Applied fix:** The determiner-and-number-word heuristic is replaced by one rule that holds for digits and words alike. After a subset lead (`the`,
`these`, `those`, `any`, `other`, `another`, `which`, `your`, `our`, `its`, `their`, `plus`, `at least`, `at most`, `just`, `only`, `or`, `with`, `of`,
`add`, `install`, `first`, `last`, `next`) a package figure picks a subset, and a subset is never above the count, so only a figure above the count is
refused; anywhere else the figure must equal the count. Probed with a count of 3: `our twelve packages`, `the twelve public packages`, `our 4 packages`
refused (false passes closed); `plus two packages`, `at least two packages`, `one or two packages`, `just two packages`, `Start with 2 packages` and
`the two packages you need` pass (false failures closed); a bare `2 packages` and every iteration-1 planted case behave as before. The control gained one
passing sentence per shape; planted `our twelve packages`, `the twelve public packages`, `plus four packages`.

**Remaining limits (stated as `shortcut:` comments in the file):**
- A stale count below the real one written after a subset lead (`our two packages`, real count 3) passes: it cannot be told from a subset. A count that grew is
  still caught everywhere else.
- A subset lead outside the list reads as a count and is refused (reword, or extend the list).
- `Node N+` is already read against the floor's major, so `The CLI needs Node 18+` (a note about another tool) is still refused: a lower floor cannot be told
  from a stale one without opening a false pass. Reword it (`Node 18 is not supported` passes) or anchor the form to "Qadi requires". A planted case pins the refusal.

### Verification (iteration 2)

Run in the main checkout on the existing `apps/website/dist`:

- `node scripts/check-website-claims.mjs`: self-check passed (49 cases); 46 pages scanned, 12 fact literals agree (floor 6), 1 banned-phrase hit allow-listed
- `node scripts/check-website-links.mjs`: 46 pages, 3369 internal links resolve, 915 fragments, 41 docs pages reached (floor 2500)
- `node scripts/check-dod-table.mjs`: 31 steps match `pnpm check`, 229 references resolve
- `node scripts/check-website-doc-examples.mjs`: 106 blocks compile

`pnpm check`, `pnpm test` and mutation were not run (as instructed). oxlint on `scripts/lib/website-claims.mjs` is clean.

---

_Fixed: 2026-12-05_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_

# Iteration 1 record

**Fixed at:** 2026-12-05
**Source review:** .planning/phases/QD-130-built-site-gates/130-REVIEW.md (iteration 1)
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
