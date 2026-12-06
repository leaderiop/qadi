---
phase: QD-134-landing-value
plan: 04
subsystem: website-pages
tags: [astro, packages, facts, pages-css, LAND-03]
requires:
  - phase: QD-134-landing-value
    provides: "plan 02's split landing components and plan 03's Packages.astro with the Promise callout"
provides:
  - "site-packages.js: joinPackages(facts, cards) and notYetVerb(names), the one server-only facts join"
  - "/packages/: a standalone page in the Compliance shell listing every package from the facts"
  - "pages.css: the shared token block and blocks of the standalone index pages"
affects: [QD-134 plans 05-11]
tech-stack:
  added: []
  patterns: ["one server-only join called from page frontmatter only, held away from landing.js by a vitest", "a shared stylesheet for standalone pages that carry no animation"]
key-files:
  created:
    - apps/website/src/data/site-packages.js
    - apps/website/src/pages/packages.astro
    - apps/website/src/styles/pages.css
    - apps/website/test/site-packages.test.ts
    - apps/website/e2e/index-pages.spec.ts
  modified:
    - apps/website/src/pages/index.astro
    - apps/website/src/components/landing/Packages.astro
    - apps/website/playwright.config.ts
key-decisions:
  - "joinPackages is generic over the fact type, so index.astro keeps the full facts rows (dir included) that Hero and Status type against"
  - "Packages.astro renders its verb through notYetVerb, so the landing count line and the /packages/ lede share one plural rule; the built landing stayed byte-identical"
  - "The vitest checks landing.js import specifiers for compare, because its prose says 'compare' (the compare recap), and checks the text for site-packages, website-facts and part11"
  - "No pages.css rule for reduced motion: nothing on the page moves"
requirements-completed: []
status: complete
duration: 25 min
completed: 2026-12-06
commits: 2
plan_head_before: e0c0c856a913299be588d756df7920bcecb48f6e
plan_head_after: ba249f8f5c8a93e83804484b1c96fe3b58cf1ff6
actuals:
  tokens: 6000
  tasks: 2
  commits: 2
coverage:
  - deliverable: "The join is one server-only helper and the landing is byte-identical after the move"
    verification:
      - { kind: command, ref: "cmp reports/134-04/before/index.html reports/134-04/after/index.html (exit 0, no output); cmp apps/website/dist/index.html against the before build after the generic-typing fix (exit 0)", status: pass }
      - { kind: command, ref: "vitest run test/site-packages.test.ts (8 passed): the four throws, peer exceptions, notYetVerb, landing.js imports no server module", status: pass }
    human_judgment: false
  - deliverable: "/packages/ lists every package in order with its release state, peer line and install line from facts, and fits 320 px"
    verification:
      - { kind: command, ref: "playwright test e2e/index-pages.spec.ts --project=chromium (6 passed); pnpm website (433 passed, 2 skipped)", status: pass }
    human_judgment: false
  - deliverable: "The claims and link gates pass with /packages/ in the built site"
    verification:
      - { kind: command, ref: "node scripts/check-website-claims.mjs (exit 0); node scripts/check-website-links.mjs (48 pages, 3440 internal links resolve, exit 0)", status: pass }
    human_judgment: false
---

# Phase QD-134 Plan 04: /packages/ and the one package facts join Summary

`/packages/` is live as a standalone Astro page in the Compliance shell, and the package facts join now lives in one server-only helper, `site-packages.js`, that the landing and the new page both call.

## The join move

`index.astro` called an inline join (`releasedByName`, `seenCards`, `packageRows`, the three throws, the peer exceptions and the three released/unreleased lists). It now calls `joinPackages(facts, packages)` and destructures the same names, with one added throw, `[facts] no package card to list`, for an empty card list. `notYetVerb(names)` returns `"is"` for one name and `"are"` otherwise, and `Packages.astro` uses it where it had an inline ternary.

`cmp` result: `reports/134-04/before/index.html` against `reports/134-04/after/index.html` exits 0 with no output, so the built landing is byte-identical across the move. After the typing fix below, `apps/website/dist/index.html` also compares equal to the before build.

## /packages/ as rendered

Facts at the build: version 0.12.0, shared `effect` peer `^4.0.0`, ten packages.

- Released (9, each with a `pnpm add <name>` line): `@qadi/audit`, `@qadi/core`, `@qadi/devtools`, `@qadi/http`, `@qadi/predicate-prisma`, `@qadi/predicate-sql`, `@qadi/promise`, `@qadi/react`, `@qadi/testing`.
- Unreleased (1, "not yet on npm" pill, no install line): `@qadi/effect-ui`.
- Peer exception (1): `@qadi/effect-ui` peers on `effect@~4.2.0`.
- Lede as rendered: "10 packages at 0.12.0. 9 are on npm; @qadi/effect-ui is not yet."
- `grep -o "pnpm add @qadi/" apps/website/dist/packages/index.html | wc -l` prints 9, equal to the released count; `peers on` appears once.
- Cards are in `packageBase` order, each name an `h2` link to its docs page, with its tag pill and description. The page carries no script and no animation (`document.getAnimations().length` is 0).

## Commands

| Command | Result |
|---------|--------|
| `pnpm --filter @qadi/website exec astro build --outDir .../reports/134-04/before` and `.../after` | exit 0 each; `cmp` of the two `index.html` files exit 0 |
| `pnpm --filter @qadi/website exec vitest run test/site-packages.test.ts` | 8 passed |
| `pnpm --filter @qadi/website exec playwright test e2e/index-pages.spec.ts --project=chromium` | 6 passed |
| `pnpm --filter @qadi/website typecheck` | exit 0 (0 errors, 0 warnings, 0 hints) |
| `pnpm --filter @qadi/website exec tsc --noEmit -p .` | exit 0 |
| `pnpm exec oxlint` on the three new JS and TS files | exit 0, no output |
| `pnpm website` | exit 0 (433 passed, 2 skipped) |
| `node scripts/check-website-claims.mjs` | exit 0 |
| `node scripts/check-website-links.mjs` | exit 0 |

Exit codes and logs are in `/private/tmp/claude-502/s/093317744701/scratchpad/` (`final-website.log`, `final-website.code`, `f-tc.log`, `f-tsc.log`, `f-claims.log`, `f-links.log`).

## Commits

- `8f7daa086` feat(134-04): /packages/ and one server-only package facts join
- `ba249f8f5` feat(134-04): /packages/ cards, peers and install lines from facts

## Deviations from Plan

**1. [Rule 1 - Bug] The join's first typing rejected the real facts rows.** Found during Task 1: `astro check` failed because `joinPackages` typed `facts.packages` as a fixed `PackageFact[]`, and `Hero`'s props want the full row with `dir`. Fix: the join is generic over the fact type (`@template {PackageFact} Fact`), so `peerExceptions` keeps the reader's own row type. Files: `apps/website/src/data/site-packages.js`. Commit `8f7daa086`.

**2. [Constraint] The plan commit ledger lives in the scratchpad, not the git dir.** Protocol 0c writes under `git rev-parse --git-dir`, which for this linked worktree resolves inside the other checkout's `.git/worktrees/`, a path the hard constraints forbid writing. The base was recorded in `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-134-04` instead (`e0c0c856a913299be588d756df7920bcecb48f6e`).

**3. [Plan wording] `compare` is checked as an import path only.** `landing.js` says "compare" in prose (the compare recap), so a text check would fail on a comment. The vitest reads the file's import specifiers for `compare`, and its text for `site-packages`, `website-facts` and `part11`, as the plan words it.

**4. [Plan wording] `Packages.astro` changed.** The plan said "nothing changes yet" there; its inline `is/are` ternary became `notYetVerb(unreleasedNames)` so the landing and the lede share the plural rule the plan names. The built landing is unchanged (`cmp` equal).

## Known Stubs

None.

## Threat Flags

None. T-134-10 is mitigated by the vitest (`landing.js` imports no server module, and the join is called only in page frontmatter); T-134-11 by the join's throws and by every count rendering from `readFacts`.

## Self-Check: PASSED

- Created files exist: `apps/website/src/data/site-packages.js`, `apps/website/src/pages/packages.astro`, `apps/website/src/styles/pages.css`, `apps/website/test/site-packages.test.ts`, `apps/website/e2e/index-pages.spec.ts`.
- Commits `8f7daa086` and `ba249f8f5` are ancestors of HEAD.
- `.planning/config.json` and `.planning/state.json` were left uncommitted, as instructed; no LAND requirement was marked complete (D-06a).
