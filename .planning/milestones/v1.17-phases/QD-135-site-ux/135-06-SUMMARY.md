---
phase: QD-135-site-ux
plan: 06
subsystem: website
status: complete
tags: [search, pagefind, starlight, header, csp, links-gate, site-header-gate]
requires: ["135-05"]
provides:
  - HeaderSearch.astro, the one Search in every header (Starlight's dialog, or the playground's link to /docs/#search)
  - site-search.css, the outline-button trigger for both shells and the docs' token values for the standalone dialog
  - SITE_PAGES entries with indexed and search, and pageFacts(path)
  - the `#search` rule in the links gate and the search-control rule in [site-header]
affects: [135-07, 135-12]
tech-stack:
  added: []
  patterns: ["the page registry decides per-page facts for the shell, the header and the gates", "a probe of pagefind-entry.json stands in for Pagefind's missing load-error hook"]
key-files:
  created:
    - apps/website/src/components/HeaderSearch.astro
    - apps/website/src/styles/site-search.css
  modified:
    - apps/website/src/components/SiteNav.astro
    - apps/website/src/components/Header.astro
    - apps/website/src/data/site-pages.js
    - apps/website/src/layouts/SitePage.astro
    - apps/website/src/styles/starlight.css
    - apps/website/test/site-nav.test.ts
    - apps/website/e2e/header.spec.ts
    - scripts/lib/website-links.mjs
    - scripts/lib/website-head.mjs
decisions:
  - "Starlight's <Search /> is the path (Trial A's verdict held); no @pagefind/default-ui dependency was added, so the fallback paragraph was not used"
  - "A failed Pagefind load is not retried by its UI, so the next open that finds the index answering reloads the page on #search"
  - "The shortcut and #search are inert while the standalone trigger sits in the closed menu panel, so no undrawn modal can make the page inert"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: e142c3bdb2419cd24e3c1cdfc990657871b4020a
  plan_head_after: c1b348cb0d210152f63f2bff4972727851628011
actuals:
  tokens: 36000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: e142c3bdb2419cd24e3c1cdfc990657871b4020a
plan_head_after: c1b348cb0d210152f63f2bff4972727851628011
completed: 2026-12-07
---

# Phase 135 Plan 06: Search on every header Summary

One `HeaderSearch` puts Starlight's Pagefind dialog on every header (docs and standalone, opened by click, Control+K or `#search`), gives the playground a link to it under an unchanged CSP, indexes the six standalone page types (41 pages to 47), shows a retryable error when the index cannot be reached, and teaches the links and header gates about `#search` and the search control.

## Path taken

Starlight's component, as Trial A verdict said: `<Search />` renders on a standalone page. The fallback (own markup plus `@pagefind/default-ui`) was not needed and nothing was installed.

## What was built

- **Component.** `HeaderSearch.astro` renders `<div class="qadi-search" data-search-control>` around `<Search />`, `hidden` on the standalone shell and un-hidden by its script. `SiteNav` renders it between the links and GitHub on both shells (the `extra` slot is gone); `Header.astro` no longer imports `Search`. The script sets `aria-keyshortcuts="Control+K Meta+K"`, returns focus to the trigger on close, and opens the dialog for `#search` before dropping the fragment with `history.replaceState`.
- **Styles.** `site-search.css`: the trigger is an outline button, 44 px high, icon-only and 44 px wide below 80rem, with the word and the hint from 80rem; the playground link shares the rule. A block scoped to `.site-nav .qadi-search` (the standalone bar) sets the docs' token values and the dialog's utilities; docs keep Starlight's own. `starlight.css` lost the old unbordered trigger block.
- **Registry.** `SITE_PAGES` entries carry `indexed` and `search`; `pageFacts(path)` answers for a registered path or any `/blog/<slug>/`. `SitePage` puts `data-pagefind-body` on `main` when `indexed`.
- **Playground.** `a[data-search-link][href="/docs/#search"]` with the magnifier and the word (from 80rem), no hint, no `aria-keyshortcuts`, no `site-search`. Its scripts are all external; the CSP literal is unchanged.
- **Error state.** On each open (a `MutationObserver` on the dialog's `open` attribute, so click, shortcut and `#search` all count) the script requests `/pagefind/pagefind-entry.json` with `cache: "no-store"`. A failure prepends `p[data-search-error][role=alert]` ("Search could not load. Check your connection and try again, or browse the docs." with the link to `/docs/`); the trigger stays enabled.
- **Gates.** `checkLinks` accepts `#search` only on a page holding `<site-search` (2 planted cases, 18 total). `[site-header]` requires one `site-search` with one `button[data-open-modal]` in the list, or on `/playground/` exactly one search link to `/docs/#search` and no dialog (7 planted cases, 18 total).

## Copied token values (as they compute on built `/docs/`)

`--sl-color-white oklch(93% .006 260)`, `-gray-1 oklch(85% .006 260)`, `-gray-2 oklch(68% .01 260)`, `-gray-3 oklch(60% .01 260)`, `-gray-4 oklch(42% .012 260)`, `-gray-5 oklch(30% .013 260)`, `-gray-6 oklch(19% .014 260)`, `-black oklch(13% .012 260)`, `-text oklch(68% .01 260)`, `-text-accent` and `-accent-high oklch(78% .13 195)`, `-accent oklch(72% .15 195)`, `-accent-low oklch(30% .08 195)`, `-text-invert oklch(13% .012 260)`, `-backdrop-overlay #545864a8`, `--sl-text-xl 1.25rem`, `-sm .875rem`, `-2xs .75rem`, `--sl-shadow-lg` (five-layer shadow), `--__sl-font var(--font-plex-sans)`.

## Index

`dist/pagefind/pagefind-entry.json` `languages.en.page_count`: **47** (baseline 41). `data-pagefind-body`: 1 in `compliance`, 0 in the landing, the playground, the blog index and `404.html`.

## Verification run

- `playwright test e2e/header.spec.ts` in chromium, firefox and webkit: 108 passed. Whole Chromium suite: 384 passed, 2 skipped (pre-existing). `csp.spec.ts` unchanged and passing.
- `vitest run`: 329 passed (11 in `site-nav.test.ts`, 3 new). `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints.
- `node scripts/check-website-links.mjs`: self-check 18 cases; 51 pages, 3992 links, 994 fragments. `node scripts/check-website-claims.mjs`: `[site-header]` self-check 18 cases, 51 pages hold the one header list; landing ceilings 7650 / 13200 px untouched (the header's height did not change).
- Acceptance greps: `<site-search` in `dist/features` 1, `dist/docs` 1, `dist/playground` 0; `data-search-link` in the playground 1; `Search.astro` in `Header.astro` 0; `Search could not load` in `HeaderSearch.astro` 1; `button[data-open-modal] {` in `starlight.css` 0.

## Commits

- `46c29792` feat(135-06): one Search on every header, Starlight's dialog on both shells
- `ece9657ed` feat(135-06): standalone content pages in the index, and the playground's Search link
- `c1b348cb0` feat(135-06): Search's error state, and [site-header] requires a search control

## Deviations from Plan

**1. [Rule 1 - Bug] The shortcut and `#search` opened an undrawn modal.** Below 45rem a standalone page's trigger sits in the closed menu panel, so `Control+K` or `#search` called `showModal()` on a dialog with a `display: none` ancestor: modal, inert page, nothing drawn. A capturing `keydown` listener now stops Starlight's handler while the trigger has no box, and `#search` only clicks a drawn trigger (it still drops the fragment). A spec covers it at 360 px. Plan 07's panel may make the trigger drawn there; the guard then does nothing.

**2. [Rule 1 - Bug] A failed Pagefind load is not retried by its UI.** The plan's spec expects results after the index comes back. Pagefind's UI keeps its failed state, so the probe, when the next open finds the index answering while an error line is shown, sets `#search` and reloads. Commit c1b348cb0.

**3. [Rule 1 - Bug] Page-level rules leaked into the standalone dialog.** The pages' unlayered `a { color }`, `a:hover { text-decoration }`, `:focus-visible` gold ring and body line height (1.6) outranked Starlight's layered rules, so a result title was teal and the rows tighter than on `/docs/`. `site-search.css` carries four scoped rules (result-link colour and hover, dialog line height 1.75, `outline: revert` on focus) so the dialog matches. The focus ring colour still differs by the UA colour scheme (the standalone page is `color-scheme: dark`, the docs are not); left as is.

**4. [Plan wording] Spec compares the dialog surface, not `.dialog-frame`.** The frame is transparent on every page; the colour the reader sees is the `dialog`'s `background-color`, so the equality spec reads that, with a check it is not transparent.

**5. [Plan wording] Only the utilities the dialog needs are defined.** `.sl-hidden`, `.sl-flex`, `md:sl-hidden`, `md:sl-flex` and `md:sl-block` are defined at `:where()` specificity; the trigger's label and hint are governed by the trigger rules instead. The plan named four utilities; `md:sl-hidden` (the dialog's Cancel button) was the one it missed.

**6. [Plan wording] The old `starlight.css` trigger block was deleted in Task 3 as planned, but the playground link carries no `qadi-search-link` class**: `a[data-search-link]` is the styling hook.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. The playground renders a link and no `site-search`; `[site-header]` refuses a playground header holding the dialog (T-135-09). Only registry-`indexed` pages carry `data-pagefind-body`, and the index count is 47 (T-135-10). No package was installed (T-135-SC).

## Self-Check: PASSED

Created files found: `HeaderSearch.astro`, `site-search.css`. Commits `46c29792`, `ece9657ed` and `c1b348cb0` are ancestors of HEAD. The scratch preview on port 4331 is stopped; port 4321 was never touched.
