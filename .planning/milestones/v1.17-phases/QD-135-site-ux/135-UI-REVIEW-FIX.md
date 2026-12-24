---
phase: 135
fixed_at: 2026-12-07T19:30:00Z
review_path: .planning/phases/QD-135-site-ux/135-UI-REVIEW.md
iteration: 1
findings_in_scope: 10
fixed: 9
skipped: 1
status: partial
---

# Phase 135: UI Review Fix Report

**Fixed at:** 2026-12-07
**Source review:** `.planning/phases/QD-135-site-ux/135-UI-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 10 (the 3 priority fixes and the 7 further items)
- Fixed: 9, in 9 commits
- Skipped: 1 (the og card's logo-to-title gap: the renderer cannot produce 80 px; the UI-SPEC figure is amended, in its own commit)

Every spec below was run against the unfixed source first and failed, then passed with the fix, in Chromium, and in Firefox and WebKit as well because `header.spec.ts` is in the cross-engine set. The negative run reverted only the CSS of that finding (`git apply -R`), rebuilt, ran the spec, and re-applied it. Items 1 and 7 share one cause on the landing (below), so item 7's own spec was run against the unfixed docs border only.

**Verification** ran in the main checkout (`apps/website`, a fresh `astro build` of 51 pages, `astro preview` on port 4329 for Playwright). No isolated worktree was used, so every figure is reproducible from this tree. A scratch preview on 4331 was used for measuring and killed after. The owner's dev server on 4321 was not touched.

| Command | Result |
| ------- | ------ |
| `pnpm exec playwright test` (all four projects: Chromium, Chromium editor, Firefox, WebKit) | 857 passed, 30 skipped, 0 failed (7.6 min). The skips are the existing engine and mode skips (classic-scrollbar spec in Firefox and WebKit, the search-index scope and icon specs outside Chromium, two editor-state specs) |
| `pnpm --filter @qadi/website exec vitest run` | 21 files, 349 tests passed |
| `node scripts/check-website-claims.mjs` | exit 0 |
| `node scripts/check-website-links.mjs` | exit 0 (51 pages, 4046 internal links, 204 head assets) |
| `astro check` | 0 errors, 0 warnings, 0 hints |

**Landing ceilings** (`landing-budget.spec.ts`, three engines, never raised): desktop 7,368 px (Chromium), 7,430 px (Firefox), 7,368 px (WebKit) against 7,650, so 220 px of headroom at worst. Mobile 12,944 / 13,022 / 13,012 px against 13,200, so 178 px at worst. Both are at least 100 px under, and the landing is 2 px shorter than before at every width because its bar is now 68 px, not 70.

## Fixed Issues

### Priority 1: Landing nav links are content-box, so the link row is unevenly spaced only on `/`

**Status:** fixed
**Files modified:** `apps/website/src/components/SiteNav.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** 0caae65c5
**Applied fix:** `.navlink`, `.nav-github` and `.nav-toggle` set `box-sizing: border-box`, so the component no longer depends on a page's reset (the landing loads none). Measured on the built landing before the fix: Home/Docs/Blog 60 px wide against 47.2 px on `/compare/`, and the GitHub button 46 px high.
**Test:** `header.spec.ts`, "the six links and the GitHub button measure the same on the landing as on every other page": the width and height of each of the six links and the GitHub button on `/`, `/docs/`, a blog post, `/compliance/` and `/features/` equal `/compare/`'s, to 0.1 px, at 1440 in three engines.

### Priority 2: The 404's mobile menu renders Search as a bare icon box with no label and no hairline

**Status:** fixed
**Files modified:** `apps/website/src/styles/site-search.css`, `apps/website/e2e/header.spec.ts`
**Commit:** 8a3b187d1
**Applied fix:** the review's cause was the 404's `chrome={false}`, but the visible fault was in the CSS: the menu-row rules selected `.site-nav .nav-links.nav-open`, and `.site-nav` is on the standalone bar only. They now select `.nav-links.nav-open`, which is the open menu on both shells. `HeaderSearch`'s `standalone` prop is unchanged, so the 404's search wrapper is not hidden-until-script and nothing changes for a reader without JavaScript.
**Test:** `header.spec.ts`, "the 404's menu shows Search as the same labelled row, under the same hairline, as a standalone page's": at 390 it opens `/features/`'s menu and the 404's and requires the same left edge, width, height, border (0), font size, visible word "Search" and a 1 px `::before` hairline, and at least 48 px high. Failed before the fix.

### Priority 3: Docs menu toggle icon sits top-left inside its 44 px box

**Status:** fixed
**Files modified:** `apps/website/src/styles/starlight.css`, `apps/website/e2e/header.spec.ts`
**Commit:** a9ffb2145
**Applied fix:** `.sl-menu-button` is already a flex row (`sl-flex`), so it takes `align-items: center; justify-content: center`.
**Test:** `header.spec.ts`, "the docs menu button holds its icon in the middle, closed and open": the visible icon's centre is within 0.5 px of the button's on both axes, closed and with the menu open (the X). Before the fix the offset was 5 px.

### Item 4: Search input focus ring is the browser's blue box, not the 2 px Seal Gold ring

**Status:** fixed
**Files modified:** `apps/website/src/styles/site-search.css`, `apps/website/e2e/header.spec.ts`
**Commit:** 3814d3242
**Applied fix:** Pagefind's input has no focus style, and the standalone sheet explicitly reverted to the browser's. One rule now gives every focusable control in the dialog `outline: 2px solid` Seal Gold at 2px offset on both shells. A second selector under `#starlight__search` outranks Starlight's id-selected 1px teal outline on the clear button, which the same contract line covers. Checked by screenshot: the ring sits inside the dialog frame and is not clipped.
**Test:** `header.spec.ts`, "the focused input and clear button in the search dialog wear the 2px Seal Gold ring at 2px offset on every shell": on `/`, `/features/` and `/docs/` the focused input and, after one Tab, the clear button compute `solid`, `2px`, offset `2px` and a colour equal to Seal Gold's computed `oklch(0.75 0.13 80)`, in Chromium, Firefox and WebKit. Failed before the fix.

### Item 5: Docs menu active row gets Starlight's teal bar and fill, and starts at 16 px under a 24 px sidebar

**Status:** fixed
**Files modified:** `apps/website/src/styles/starlight.css`, `apps/website/src/components/MobileMenuFooter.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** 7f8f87393
**Applied fix:** the sidebar's current-page rule (and its hover and focus forms) now excludes `[data-menu-link]`, so the header rows keep only the underline. The rows take `padding-inline: 8px`, so their words start at 24 px, as the sidebar's do.
**Test:** `header.spec.ts`, "the menu's current header row has no sidebar bar or fill, and its words start where the sidebar's do": at 390 on `/docs/` the "Docs" row has `box-shadow: none`, a transparent background, a 1 px underline, and the first header row, the last one and the GitHub row start at the same x as the first sidebar item (24 px). The box-shadow assertion failed before the fix (`2px 0 0 inset` teal).

### Item 7: Bar height is 68, 69 and 70

**Status:** fixed
**Files modified:** `apps/website/src/styles/starlight.css`, `apps/website/e2e/header.spec.ts`
**Commit:** c621535f7
**Applied fix:** the landing's 70 was item 1's content-box GitHub button (fixed in 0caae65c5). The docs and 404 bar's 69 was Starlight's 1 px `border-bottom` on an auto-height bar; `header.header` now has `border-bottom: 0` and the gold hairline is its edge. The review's alternative, writing 1 to 2 px into the contract, was not taken: the contract already says 68 and the cause was a defect.
**Test:** `header.spec.ts`, "the bar is 68px high on the landing, a standalone page, the docs and the 404" at 390 and 1440 in three engines: `/`, `/compare/`, a post, `/docs/`, `/docs/concepts/roles/` and the 404 all measure exactly 68. It failed on the three docs-shell pages before the fix.

### Item 8: Brand inset differs across shells

**Status:** fixed
**Files modified:** `apps/website/src/styles/starlight.css`, `apps/website/e2e/header.spec.ts`
**Commit:** 7e1763e25
**Applied fix:** the docs and 404 bar's inline padding is now the standalone bar's tiers (20 px, 24 px from 45rem, 48 px from 60rem) through one custom property on `header.header`. The end padding follows where the page has no sidebar or from 50rem; a page with a sidebar keeps Starlight's wider end padding below 50rem, which leaves room for its menu button. Measured before: the brand's left edge was 16 px (docs) against 20 px under 45rem, and 24 px against 48 px at 1280 and 1440. The UI-SPEC's width table row for docs under 50rem is amended to say so (commit 98a6d264e).
**Test:** `header.spec.ts`, "the brand's inset from the edge is the same on the landing, a standalone page, the docs and the 404 at every matrix width": the brand link's left edge on `/`, `/compare/`, `/docs/` and the 404 is identical at all fifteen matrix widths, and is 20 at 390, 24 at 768 and 48 at 1440. The insets differed at most of the fifteen widths before the fix. The existing "header holds one row with no overlap at every matrix width" specs on `/features/` and `/docs/` and the classic-scrollbar spec still pass with the wider docs padding.

### Item 9: 404 at 390, the title sits about 30 px under the bar

**Status:** fixed
**Files modified:** `apps/website/src/styles/starlight.css`, `apps/website/e2e/header.spec.ts`
**Commit:** 3e653edd1
**Applied fix:** Starlight pads a splash hero's top only from 50rem. Below it, `[data-has-hero] .hero` takes `padding-top: 2.5rem`, the floor of Starlight's own wide clamp. The title was 24 px under the bar at 360 and 390 (the review read about 30), and is now about 64 px (24 plus the 40 added), against 48 px on the landing and 66 px on `/compare/`.
**Test:** `header.spec.ts`, "the title is at least 48px under the bar below 50rem, as the tightest other page's is": the 404's `h1` top minus the bar's bottom at 360, 390, 719 and 799, in three engines. Failed before the fix (24).

### Item 10: Search dialog under 45rem, "Close search" flush against the input's right edge

**Status:** fixed
**Files modified:** `apps/website/src/styles/site-search.css`, `apps/website/e2e/header.spec.ts`
**Commit:** 72267c58d
**Applied fix:** the review called this Starlight's layout, shared by both shells, and measured it: the button was 6 px under the input's edge on a standalone page and 20 px on the docs (whose button also took the browser's font, so the two shells' buttons were different widths). Starlight sizes the input's right margin for its own "Cancel" (5rem), and the dialog is full screen below 50rem, not 45rem. Below 50rem the margin is now 7rem and the button takes Plex Sans 16 px on both shells: both buttons are 100 px wide and 12 px clear of the input. Starlight's own `--sl-search-cancel-space` is overridden, not its markup.
**Test:** `header.spec.ts`, "the close button clears the input by at least 8px on a standalone page and the docs" at 360, 390, 719 and 799 in three engines, plus equal button width on both shells. Failed before the fix (a gap of -5.8 px).

## Skipped Issues

### Item 6: og card vertical gap (the star-to-title gap renders about 180 px, not 80 px)

**File:** `apps/website/src/pages/og/[...route].ts`
**Reason:** skipped: the renderer cannot produce 80 px, so the figure in the contract is amended, as plan 11 did for the same line. `astro-og-canvas` 0.13.3 bottom-anchors the title-and-wordmark paragraph (`naturalTop = height - padding - paragraph height`) and clamps its top to `[logo bottom + padding, logo bottom + 2 x padding]` (`generateOpenGraphImage.js`, lines 214 to 217), where `padding` is the one number that also sets the card's 80 px margin. The logo's bottom is at 176, so the title block's top is between 256 and 336, a gap of 80 to 160 px by box. A one-line title (every docs card) is short, so it is clamped to the 336 maximum: 160 px. The site card's two-line title gives about 129 px. A pixel scan of `dist/og/*.png` finds the star's ink at rows 84 to 171 and the first title ink at row 349 on `roles.png` (178 px of dead band, 160 of it box and about 18 of line-gap and glyph margin) and 318 on `index.png` (147 px). Getting 80 px would need a block 294 px tall, which a card with a one- or two-line title does not have, and the only other lever is the shared `padding`, which also moves the 80 px card margin the contract fixes. The review itself offered the amendment when the renderer centres the block.
**Change made:** `135-UI-SPEC.md` (the Spacing exception 7 and the og card's stack, both) now say 80 to 160 px, 160 px for a one-line title, with the measured figures. Commit 98a6d264e, which also carries item 8's amended docs-bar row. No source change.
**Original issue:** the star-to-title gap reads about 180 px (index) and 170 px (roles) against the contract's 80 px, leaving short-title cards bottom-heavy.

---

_Fixed: 2026-12-07_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
