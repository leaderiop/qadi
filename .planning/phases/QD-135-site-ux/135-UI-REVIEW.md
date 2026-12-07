# Phase 135 — UI Review

**Audited:** 2026-12-07
**Baseline:** 135-UI-SPEC.md (approved 2026-12-07)
**Screenshots:** captured (Chromium via Playwright; dev server http://localhost:4321 for layout, built `dist/` served on :4417 for search, since the dev server's search is a "production builds only" stub). Files in `.planning/ui-reviews/135-shots/` (gitignored).
**Interaction captures:** off (workflow.ui_interaction_capture not set); the menu, search and rail states below were driven by a Playwright script instead and are captured, not code-derived.

Widths covered: 360, 390, 768, 1280, 1440, 1920 on `/compare/` (standalone), `/docs/`, `/blog/introducing-qadi/`, a 404; the landing at 390/1440/1920; open menus (standalone, 404, docs) at 390; search on standalone and docs at 1440 and 390 (results and empty state); rail label at 1920; skip link focused; `dist/og/index.png`, `dist/og/docs/concepts/roles.png`, `dist/apple-touch-icon.png`.

Measured on every page and width: no page scrolls sideways (`scrollWidth == innerWidth`), no header control under 44×44, the Arabic wordmark shows and hides exactly per the tier table (hidden at 768 standalone and 404, shown at 768 docs, gloss from 1280).

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 4/4 | Every contract string ships verbatim; one minor dialog crowding note |
| 2. Visuals | 3/4 | 404 mobile menu shows an unlabelled icon-box for Search; docs menu icon off-centre |
| 3. Color | 3/4 | Search input focus is an off-palette blue ring, not Seal Gold; docs menu active row gets a teal bar + fill the standalone menu does not |
| 4. Typography | 4/4 | Brand lockup, Arabic run, blog roles and rail label all match the ramp |
| 5. Spacing | 2/4 | Landing nav links are `content-box`, so short links are 60px not 47px and the row rhythm breaks; bar heights 68/69/70 not 68 everywhere; og logo-to-title gap ~180px not 80 |
| 6. Experience Design | 3/4 | Search, empty state, menus, skip link and 44px targets work; 404 menu's Search row breaks the menu pattern |

**Overall: 19/24**

---

## Top 3 Priority Fixes

1. **WARNING — Landing nav links are content-box, so the link row is unevenly spaced only on `/`** — Home/Docs/Blog measure 60px wide on the landing vs 47px on `/compare/` (min-width 44 + 16 padding, because `landing.css` has no `box-sizing` reset); gaps visibly jump between Docs→Playground and Blog→Compliance at 1440 and 1920 — add `box-sizing: border-box` to `.navlink` (and `.nav-github`) in `apps/website/src/components/SiteNav.astro:181` and `:222`, so the component does not depend on the page's reset.
2. **WARNING — The 404's mobile menu renders Search as a bare 44px icon box with no label and no hairline above it** (`menu-404-390.png`), while the standalone menu has the contract's hairline + "Search" row — the 404 passes `chrome={false}` (`apps/website/src/components/Header.astro:29`), which flows to `<HeaderSearch standalone={chrome}>` at `apps/website/src/components/SiteNav.astro:75` — render the menu-row variant whenever the hamburger is rendered (`standalone={chrome || mobileToggle}`), or give the docs-shell button the same row style inside `#nav-links`.
3. **WARNING — Docs menu toggle icon sits top-left inside its 44px box** (svg at 339,21 in a box at 330,12: 9px from top/left instead of 14px; the X is off-centre too, `menu-docs-390.png`) — add `display: grid; place-items: center` (or `padding: 0`) to `.sl-menu-button` in `apps/website/src/styles/starlight.css:201`; the button grew from 32 to 44px without recentering Starlight's icon.

Further recommendations (minor):

4. **Search input focus ring is a light-blue box, not the 2px Seal Gold ring** on both shells (`search-compare.png`, `search-docs.png`) — the contract's "Seal Gold focus ring everywhere" — set Pagefind's input focus colour in `apps/website/src/styles/site-search.css` near the `:202` focus rule and the docs' `starlight.css`.
5. **Docs menu active row ("Docs") gets Starlight's teal left bar and filled background on top of the underline** (`menu-docs-390-foot.png`), and its rows start at 16px while the sidebar above starts at 24px — scope `MobileMenuFooter.astro` rows out of Starlight's `[aria-current]` sidebar style and match the sidebar inset.
6. **og card vertical gap**: the star-to-title gap renders ~180px (index) / ~170px (roles) rather than the contract's 80px, leaving short-title cards bottom-heavy (`dist/og/docs/concepts/roles.png`). If astro-og-canvas centres the block, record it as the plan-11-style amendment; otherwise fix in `apps/website/src/pages/og/[...route].ts`.
7. **Bar height**: measured 68 (standalone), 69 (docs, Starlight's 1px border on a 68px height), 70 (landing). Contract says 68 on every page; the 2px on the landing comes from the same content-box issue as fix 1 or the progress line. Make it 68 everywhere, or write the 1-2px into the contract.
8. **Brand inset differs across shells**: 20px (standalone) vs 16px (docs/404) under 45rem, and 48px vs 24px at 1280+, so the logo shifts when moving between docs and the rest. The spec's ≥80rem row says 48px with no docs exception. Align it, or add the exception to the spec.
9. **404 at 390**: the "Page not found" title sits about 30px under the bar, tighter than any other page's top spacing (`404-390.png`).
10. **Search dialog under 45rem**: "Close search" is flush against the input's right edge with no gap (`search-compare-mob-empty.png`); Starlight's own layout, shared by both shells.

---

## Detailed Findings

### Pillar 1: Copywriting (4/4)
- Header: Home / Docs / Playground / Compare / Blog / Compliance, "Search ⌘K", "GitHub" (capitalised) match the contract (`compare-1440.png`). Hamburger name "Toggle navigation menu", skip link "Skip to content" (`skip-1440.png`).
- 404: "Page not found", the tagline word for word, "Go to the home page" / "Open the docs" / "Search the site" (`404-1440.png`).
- Search: "33 results for role", empty state "No results for zzqqxx", "Close search" (Starlight's strings, as the contract allows when the dialog is reused).
- Blog: "← All posts", "{date} · {author}" meta (`post-390.png`).
- Minor, not scored down: on the dev server the dialog says "Search is only available in production builds…" (Starlight's dev stub; does not ship).

### Pillar 2: Visuals (3/4)
- Strong points: the lockup (star, qadi, divider, قاضي, · the judge) reads as one unit, and the Arabic sits on the gloss baseline with no clipped descender at every width. The og card and the apple-touch icon match the header mark (teal star, gold diamond, dark fill).
- 404 menu Search control is a visual orphan: a bordered icon box among plain text rows, with no hairline (fix 2).
- Docs menu toggle icon off-centre (fix 3).
- og card: big dead band between mark and title (fix 6).

### Pillar 3: Color (3/4)
- Teal stays on its listed uses: skip-link fill, star stroke, the rail's current pill and label, hero lit rule, blog links and back link, 404 primary. No red or green in any capture. Gold: the eyebrow, the hairline, the active underline, the focus ring on the skip link (`skip-1440.png`).
- Off palette: the search input's focus ring is a light-blue box on both shells (fix 4).
- Docs menu active row adds a teal bar and fill the standalone menu lacks. That is two active-state recipes for one link list (fix 5).
- Search result titles render in the dialog text colour, not Verdict Teal, Bright. `site-search.css:189` does this on purpose so standalone matches docs, which the contract allows when the dialog is reused. Not scored down.

### Pillar 4: Typography (4/4)
- Header links measure 13px IBM Plex Mono on both shells; the logotype is Marcellus; قاضي is IBM Plex Sans Arabic (in the header, the footer at 390 and the og card); the gloss is mono.
- Blog post at 390: Display h1 and Heading h2 in Marcellus, body in Plex Sans 16px, inline code in mono (`post-390.png`). The rail label at 1920 is 13px mono ("04 · packages", `rail-1920.png`).
- Not checked: whether 500 shows up anywhere off the Arabic run. That is a computed-weight sweep, and the phase's own gate pins it.

### Pillar 5: Spacing (2/4)
- The header's row rhythm differs between `/` and every other page (fix 1). This is the only page-to-page difference in the most-repeated element on the site.
- Bar height 68/69/70 against a contract of "68px on every page" (rec 7).
- Brand inset is not the same in both shells (rec 8). og gap is 80px in the contract and ~180px in the render (rec 6). Docs menu rows are inset 16px under a 24px sidebar (rec 5). 404 title crowded at 390 (rec 9).
- Clean: the standalone menu (rows 48px, hairline, 20px inset), the 8px lockup gaps, no sideways scroll at 360. The hero code panel scrolls inside itself at 390 instead of wrapping (`hero-code-390.png`).

### Pillar 6: Experience Design (3/4)
- Working: the standalone menu opens below a visible bar and the toggle turns into an X. The docs menu footer carries all six links and GitHub. Search opens from the header on both shells and shows results and an empty state. Esc and the full-screen close work under 45rem. The skip link is first in tab order, 44px, with the gold ring. The rail label shows at 1920 inside the gutter. No header control is under 44×44 at any width tested.
- 404 under 45rem: Search is in the menu, but it does not follow the row pattern every other menu uses (fix 2).
- Not exercised: no-JS `<noscript>` row, `/playground/` Search link and `#search` hand-off, Firefox/WebKit (the phase's e2e matrix covers them), reduced motion.

---

## Files Audited
- `apps/website/src/components/SiteNav.astro`, `Header.astro`, `HeaderSearch.astro`, `MobileMenuFooter.astro`
- `apps/website/src/styles/starlight.css`, `site-search.css`, `landing.css`
- `apps/website/src/content/docs/404.md`
- `apps/website/dist/og/index.png`, `dist/og/docs/concepts/roles.png`, `dist/apple-touch-icon.png`
- Rendered: `/`, `/compare/`, `/docs/`, `/blog/introducing-qadi/`, 404, at 360–1920

Registry audit: no shadcn and no third-party registries; skipped.
