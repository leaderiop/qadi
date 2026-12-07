---
phase: QD-135-site-ux
plan: 07
subsystem: website
status: complete
tags: [header, mobile-menu, inert, noscript, e2e]
requires: ["135-06"]
provides:
  - the standalone mobile menu as a panel below the bar, with Search and GitHub as rows
  - the page behind an open menu inert and locked, closed by Esc, a link, or widening to 45rem
  - a no-script row of the six links under 45rem
  - D-16's six-page check at 360 px in three engines
affects: [135-12]
tech-stack:
  added: []
  patterns: ["inert on every body child that does not hold the toggle", "a class on html for the scroll lock, no style attribute written"]
key-files:
  modified:
    - apps/website/src/components/SiteNav.astro
    - apps/website/src/styles/site-search.css
    - apps/website/src/layouts/SitePage.astro
    - apps/website/e2e/header.spec.ts
decisions:
  - "The bar goes opaque (no backdrop filter) while the panel is open, because a backdrop filter makes the bar the containing block of its fixed descendants and would put the panel's inset inside the 68px bar"
  - "The nav underline moved from the link's ::after to a label span's ::after, so it sits under the word on a full-width row; the bar tiers draw it where they did"
  - "Only a nav link or the GitHub row closes the menu; the Search row and a result inside its dialog do not, and Esc in an open dialog closes the dialog and not the menu"
metrics:
  tasks: 2
  commits: 2
  plan_head_before: 095fcff88
  plan_head_after: 8ad834631
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 095fcff88
plan_head_after: 8ad834631
completed: 2026-12-07
---

# Phase 135 Plan 07: The standalone mobile menu Summary

Below 45rem the standalone hamburger opens a panel fixed under the bar (`inset: 68px 0 0 0`, Chamber, scrolls inside itself, `overscroll-behavior: contain`) holding the six links, a hairline, Search and GitHub as full-width rows of at least 48 px, with the page behind it inert and locked, and D-16's six-page 360 px check passes in Chromium, Firefox and WebKit.

## What was built

- **Panel.** The base tier's old full-height panel (padding 90px 20px 20px) is replaced. Closed, the list is `display: none`, so the landing gains no height. Open, it is a flex column with no gap; rows are `min-height: 48px`, padding 0, label left-aligned; GitHub drops its border and shows its word at every width; `site-search.css` gives the Search wrapper a `::before` hairline, a full-width 48 px trigger with icon and word, and hides the shortcut hint. No slide; only the toggle's X morph animates, and `prefers-reduced-motion` still turns it off.
- **Behaviour.** The script has `open()` and `close({ restoreFocus })`. Open adds `nav-open`, sets `aria-expanded`, adds `nav-menu-open` to `html` (`overflow: hidden`, a `:global` rule) and sets `inert` on every element child of `body` that does not hold the toggle. Close reverses each step and may focus the toggle. Esc (not while the search dialog is open), a click on a nav link or GitHub, and `matchMedia("(min-width: 45rem)")` changing to a match close it. The script no-ops without a toggle.
- **No script.** `SitePage`'s head holds a `<noscript><style is:inline>` for below 45rem: the hamburger is `display: none`, the list is a static wrapped row under the bar. Search's wrapper stays `hidden` since only script shows it.
- **Specs** (`header.spec.ts`): the open menu at 390 px (rows in order, 48 px, full width, `main` and the footer inert, `html` overflow hidden, Esc returns focus); widening to 800 px closes it; Search row opens the dialog and Esc in the dialog leaves the menu open; Compare navigates; six pages at 360x900 (`/`, `/docs/`, a post, `/compliance/`, `/playground/`, `/compare/`) read the list, the brand to `/`, `withoutHitArea44` empty, and Search works (or the playground's link targets `/docs/#search`); the 360x640 and 360x320 scroll backstop; a `javaScriptEnabled: false` page.

## Verification run

- `playwright test e2e/header.spec.ts e2e/nav.spec.ts` after Task 1: 120 passed in chromium, firefox and webkit. `header.spec.ts` after Task 2: 141 passed in the same three.
- `csp.spec.ts` and `landing-budget.spec.ts` (Chromium): 8 passed. Landing height 7514 desktop and 13160 mobile, under the 7650 / 13200 ceilings (mobile headroom 40 px, unchanged: the closed panel adds none).
- `check-website-claims.mjs` exit 0 (`[site-header]` included), `check-website-links.mjs` passes (51 pages, 3992 links), `vitest run` 329 passed, `pnpm --filter @qadi/website typecheck` 0 errors, warnings and hints.
- Acceptance: `inert` in `SiteNav.astro` 6 (baseline 0); `padding: 90px 20px 20px` 0 (baseline 1); `<noscript>` in `dist/features/index.html` 1 (baseline 0); `at 360 px` in `header.spec.ts` 1.

## Commits

- `5aa923790` feat(135-07): the standalone menu panel with Search and GitHub rows
- `8ad834631` test(135-07): the menu reaches the one list at 360 px on six pages, and without script

## Deviations from Plan

**1. [Rule 1 - Bug] The bar's backdrop filter would have broken the fixed panel.** `.site-nav` has `backdrop-filter`, which makes it the containing block of fixed descendants, so `inset: 68px 0 0 0` resolved inside the 68 px bar (a zero-height panel). While the panel is open (`.site-nav:has(.nav-links.nav-open)`) the bar has no backdrop filter and a solid Chamber ground, the same as the panel. Files: `SiteNav.astro`.

**2. [Plan wording] The nav label became a span.** The plan asks for "the underline drawn under the word" on full-width rows; the link's `::after` spans its box, so the link's text is now `<span class="navlink-label">` and the underline is that span's `::after` (as `MobileMenuFooter` does). The bar tiers draw it at the same place (about 1 px apart). The span adds no text; the link list read by every gate is unchanged.

**3. [Plan wording] The no-script list has no inline padding of its own.** The plan says "20px inline padding"; the header already pads 20 px, so a second would double the indent. The list is `flex: 1 1 100%` inside the header's padding.

**4. [Plan wording] The Search row does not close the menu.** Closing it would leave the trigger undrawn when its dialog opens (an undrawn modal, plan 06's deviation 1). The menu stays open under the dialog, and focus returns to the trigger on close. Plan 06's capturing keydown guard needed no change: with the panel open the trigger is drawn and Control+K opens the dialog; with it closed the trigger has no box and the shortcut does nothing.

**5. [Addition] A 360x320 pass of the backstop.** At 360x640 the whole panel fits (about 440 px of 572), so the scroll claim could not be exercised; the same test also runs at a height of 320, where the panel must scroll, GitHub must come into view at its end, and the page behind must not move.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. The no-script block is a style only; `csp.spec.ts` passes unchanged (T-135-11). Nothing was installed (T-135-SC).

## Self-Check: PASSED

Modified files present. Commits `5aa923790` and `8ad834631` are ancestors of HEAD. No scratch preview was started; port 4321 was never touched.
