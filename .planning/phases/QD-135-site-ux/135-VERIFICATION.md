---
phase: QD-135-site-ux
verified: 2026-12-07T18:45:00Z
status: human_needed
score: 4/5 must-haves verified
covered_files:
  - ".planning/phases/QD-135-site-ux/135-01-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-01-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-02-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-02-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-03-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-03-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-04-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-04-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-05-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-05-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-06-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-06-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-07-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-07-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-08-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-08-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-09-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-09-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-10-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-10-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-11-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-11-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-12-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-12-SUMMARY.md"
  - ".planning/phases/QD-135-site-ux/135-13-PLAN.md"
  - ".planning/phases/QD-135-site-ux/135-13-SUMMARY.md"
  - "apps/website/DESIGN.md"
  - "apps/website/PRODUCT.md"
  - "apps/website/astro.config.mjs"
  - "apps/website/e2e/cold-start.spec.ts"
  - "apps/website/e2e/csp.spec.ts"
  - "apps/website/e2e/fixtures.ts"
  - "apps/website/e2e/header.spec.ts"
  - "apps/website/e2e/hero-code.spec.ts"
  - "apps/website/e2e/landing-budget.spec.ts"
  - "apps/website/e2e/landing-motion.spec.ts"
  - "apps/website/e2e/landing.spec.ts"
  - "apps/website/e2e/nav.spec.ts"
  - "apps/website/e2e/rail.spec.ts"
  - "apps/website/e2e/site.spec.ts"
  - "apps/website/e2e/wordmark.spec.ts"
  - "apps/website/package.json"
  - "apps/website/playwright.config.ts"
  - "apps/website/public/favicon.svg"
  - "apps/website/scripts/e2e.mjs"
  - "apps/website/src/components/ArabicWordmark.astro"
  - "apps/website/src/components/Head.astro"
  - "apps/website/src/components/HeadMeta.astro"
  - "apps/website/src/components/Header.astro"
  - "apps/website/src/components/HeaderSearch.astro"
  - "apps/website/src/components/MobileMenuFooter.astro"
  - "apps/website/src/components/SiteNav.astro"
  - "apps/website/src/components/landing/Footer.astro"
  - "apps/website/src/components/landing/Hero.astro"
  - "apps/website/src/content.config.ts"
  - "apps/website/src/content/docs/404.md"
  - "apps/website/src/content/i18n/en.json"
  - "apps/website/src/data/landing-budget.js"
  - "apps/website/src/data/og-card.js"
  - "apps/website/src/data/site-nav.js"
  - "apps/website/src/data/site-pages.js"
  - "apps/website/src/layouts/SitePage.astro"
  - "apps/website/src/pages/apple-touch-icon.png.ts"
  - "apps/website/src/pages/blog/[...slug].astro"
  - "apps/website/src/pages/blog/index.astro"
  - "apps/website/src/pages/compare.astro"
  - "apps/website/src/pages/compliance.astro"
  - "apps/website/src/pages/features.astro"
  - "apps/website/src/pages/index.astro"
  - "apps/website/src/pages/models.astro"
  - "apps/website/src/pages/og/[...route].ts"
  - "apps/website/src/pages/packages.astro"
  - "apps/website/src/pages/playground.astro"
  - "apps/website/src/route-middleware.ts"
  - "apps/website/src/styles/landing.css"
  - "apps/website/src/styles/pages.css"
  - "apps/website/src/styles/site-search.css"
  - "apps/website/src/styles/starlight.css"
  - "apps/website/test/design-record.test.ts"
  - "apps/website/test/font-sources.test.ts"
  - "apps/website/test/landing-budget.test.ts"
  - "apps/website/test/og-card.test.ts"
  - "apps/website/test/playwright-config.test.ts"
  - "apps/website/test/site-nav.test.ts"
  - "scripts/check-website-build.mjs"
  - "scripts/check-website-claims.mjs"
  - "scripts/check-website-links.mjs"
  - "scripts/lib/website-build-warnings.mjs"
  - "scripts/lib/website-head.mjs"
  - "scripts/lib/website-landing.mjs"
  - "scripts/lib/website-links.mjs"
  - "spec/README.md"
  - "spec/process/definitions-of-done.md"
covered_digest: "v4:sha256:b00e56549391e8540f08a67170f34ac4c2ea668238a5e5e4e4e5742cf01106f9"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Open the landing, /docs/, a blog post, /compliance/, /playground/ and an unknown path (the 404) in the shipped Safari on macOS and iOS and in the shipped Firefox. Check the Arabic wordmark, the header at desktop and phone width, Search, and on the landing both animated regions with their Pause/Play controls by mouse, Space and Enter, with the OS reduced-motion setting off and then on."
    expected: "قاضي reads as one joined word, never four separate letters. The header shows the six links, or the menu under 45rem (50rem on docs), with Search and GitHub. Search opens and finds pages (on /playground/ it is a link to /docs/#search, by D-15a). Both landing regions pause and resume from their controls. Under reduced motion both start paused."
    why_human: "Joining is an engine shaping property, and Playwright Firefox 159 and WebKit 27.2 are not the shipped browsers. The automated cross-engine run passed: wordmark 4/4, header 92 run in each of Firefox and WebKit with no failure, landing-motion 13/13, rail 5/5, hero-code 4/4 and landing-budget 2/2, all in each engine. This is 135-UAT.md test 1, and it absorbs 134-UAT test 1."
  - test: "Decide whether the build's one remaining 404 warning meets SC 5's 'the site builds with no Starlight 404 warning': `[WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.`"
    expected: "Either accept it as the documented trade (record an override below), or replace `404.md` with `disable404Route: true` plus a `src/pages/404.astro` rendered through Starlight's `StarlightPage`, so the build prints no warning and `BUILD_WARNING_ALLOW` becomes empty."
    why_human: "The warning SUX-06 was written against, `[WARN] [content] Entry docs → 404 was not found.` (135-RESEARCH Pitfall 5), is gone. The fix put another 404 warning in its place, and the allow-list's own reason says it comes from Starlight listing the 404 entry in its catch-all route. RESEARCH Pitfall 4 predicted the trade and D-20 and plan 12 accepted it, but the roadmap's wording does not say which warning it means. The disable404Route alternative was not considered in the phase and was not built here, because no build may run while mutation runs."
---

# Phase QD-135: Site UX Verification Report

**Phase Goal:** The site looks and behaves as one product at every viewport width, in every engine and in every share preview.
**Verified:** 2026-12-07T18:45:00Z
**Status:** human_needed. Four of the five roadmap success criteria hold in the built `dist/` and in tests that ran in three engines. On the fifth, the favicon and og:image clauses hold. One clause needs an owner decision: the build still prints a 404 route-conflict warning, allow-listed with its reason. Separately, real Safari and Firefox remain the open UAT item. No gap blocks the goal.
**Re-verification:** No, initial verification.

## Goal Achievement

### Observable Truths (roadmap success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | From 360 to 1920 px the scroll-spy label and the section rail never overlap content; every hero code line meets WCAG AA; no hero line wraps mid-token on mobile (SUX-01, SUX-02) | ✓ VERIFIED | The matrix in `e2e/fixtures.ts` `WIDTHS` is 360, 390, 719, 720, 768, 799, 800, 959, 960, 961, 1024, 1279, 1280, 1440 and 1920. `rail.spec.ts` checks the rail box against every content box in `main` at every width ≥ 960 (clipped by overflow ancestors). It checks each of the nine dots' labels, focused, at 118rem and 1920, and has a negative control: a label forced visible at 1440 is reported. The label is the scroll-spy label (`landing.js:502`). `hero-code.spec.ts` checks, at every matrix width, that each `.line` is one row and the page has no sideways scroll, and requires at least one width to overflow (the region then scrolls). Every token clears 4.5:1 in each of the four steps and in the reduced-motion start. All 5 rail and 4 hero tests passed in Chromium, Firefox and WebKit in the `check:pr` log. "No mid-token wrap" holds in the stronger form: no line wraps at all. |
| 2 | At most two auto-animated regions, each with a pause control; honours `prefers-reduced-motion`; page length within Phase 134's budget (SUX-03) | ✓ VERIFIED | `[landing-budget]` re-run on the current `dist/` gives "9 section(s) of 9, 2 region(s) of 2, no loop, no collapse". `landing-motion.spec.ts` passed 13 tests in each of the three engines: exactly the named regions with one control each, nothing runs forever at load or 6 s later, both start paused under reduced motion, a live switch to reduced motion pauses both, and click pause/resume works. `landing-budget.spec.ts` now measures with the self-hosted faces (the own-origin fixture fails any foreign request): desktop/mobile Chromium 7,368/12,944, Firefox 7,430/13,022, WebKit 7,368/13,012, all under 7,650/13,200. Ceilings and `ceilingOf` are unchanged in the phase diff, and the stubbed record is untouched. This closes the real-font question of 134-UAT test 2. |
| 3 | قاضي renders joined in Chromium, Firefox and Safari (IBM Plex Sans Arabic, `lang="ar"`, no letter-spacing), and `DESIGN.md` records it as the one exception (SUX-04) | ✓ VERIFIED (shipped Safari/Firefox: human item 1) | There is one component, `ArabicWordmark.astro`: `<span class="wordmark-ar" lang="ar" dir="rtl">قاضي</span>`, `var(--font-plex-arabic)` 500, `letter-spacing: 0`, no transform, with the dot in the gloss. `wordmark.spec.ts` requires a loaded Plex Sans Arabic `FontFace` and a joined/ZWNJ width ratio under 0.8 (0.736 measured). It also requires `lang="ar"`, letter-spacing 0/normal, the run inside its link with no clipping ancestor, on `/`, `/docs/`, a blog post and `/compliance/`. It passed 4/4 in each engine. `[arabic-wordmark]` reports 51 pages and 8 stylesheets. `DESIGN.md:109,162,180,183` and `PRODUCT.md:42` record the exception (the last clause of FACT-06), and `design-record.test.ts` passes. |
| 4 | The header, with Home and Search, is the same on the landing, docs, blog and compliance pages, and the blog uses the brand fonts (SUX-05) | ✓ VERIFIED | The built headers of `index`, `docs/`, `blog/`, `blog/introducing-qadi/`, `compliance/`, `features/`, `playground/` and `404` all hold the same list: Home `/`, Docs, Playground, Compare, Blog, Compliance, and GitHub, with the brand linking to `/`. Search is the in-place control everywhere except `/playground/`, where it is a link to `/docs/#search` (D-15a: the playground's CSP stays without `'wasm-unsafe-eval'`, and SUX-05's list does not include it). `[site-header]` reports 51 pages. The blog renders through `SitePage`. `header.spec.ts` "a blog post's body, h1, h2 and code are set in loaded brand faces" checks for a loaded Plex Sans, Marcellus and Plex Mono `FontFace` each. The header specs passed 86 in Chromium and 74 in each of Firefox and WebKit, with no failures; the 18 skips per engine are engine-independent rows. |
| 5 | `/favicon.svg` resolves; every page has an og:image with the wordmark and title and no numbers; the site builds with no Starlight 404 warning (SUX-06) | ? UNCERTAIN (one clause; human item 2) | **Favicon:** `dist/favicon.svg` is the star SVG, and every one of the 51 HTML pages links `rel="icon"` or `rel="shortcut icon"` to `/favicon.svg`. `apple-touch-icon.png` is a 180x180 PNG. **og:** all 51 pages carry og:image and twitter:image, absolute on `https://qadi.dev`. There are 50 card PNGs, all 1200x630 (`[head-asset]`: 204 references resolve). The cards I viewed (index, blog post, 404) show the star, the title in Marcellus and "qadi قاضي" joined, with no digit. The one page whose title has a digit, "Upgrading to 0.11", points at the site card (`og-card.js` `cardFor`, D-18). **404:** the named warning `Entry docs → 404 was not found` is gone, but the build prints `[WARN] [build] Could not render /404 from route /[...slug] …` (`check:pr` log line 710). `[build-warning]` allows it as "1 warning line(s), all allowed", with the reason that Starlight lists the 404 entry in its catch-all. Whether this counts as a "Starlight 404 warning" is the owner's call (see Gaps Summary). |

**Score:** 4/5 truths verified (0 present but behavior-unverified; 1 uncertain, routed to human decision)

### Plan must-haves (13 plans)

`verify.artifacts` and `verify.key-links` ran over every plan. All passed except three misses, each a false negative or superseded by a later plan:

| Plan | Tool result | Reading |
|------|-------------|---------|
| 01 | artifacts 3/4: `HeadFonts.astro` not found | Superseded. Commit `0266a6f96` (plan 04, "one head helper for both shells") folded it into `HeadMeta.astro`, which holds the four `<Font cssVariable=… preload>` lines. `Head.astro` (Starlight) and `SitePage.astro` both render `HeadMeta`. |
| 07 | artifacts 1/2: `SitePage.astro` missing "noscript" | The `<noscript>` block moved into `HeadMeta.astro:76-105`, which `SitePage` renders. The no-script 404 and menu tests ("without script") pass. |
| 10 | key links 1/2: `favicon.svg?raw` not found | False negative: the `?` is read as regex. `apple-touch-icon.png.ts:9` is `import mark from "../../public/favicon.svg?raw"`, and the built PNG is 180x180. |

The backstop truths (360 px blog column, 360x640 menu, 360 px header, rail/label disjoint, one-row hero lines, search titles wrapping, og 1200x630 with no digit) each have a named e2e test or gate family that passed in the `check:pr` log.

### Prohibitions (judgment tier, non-authoritative verdicts)

| Plan | Prohibition | Verdict | Enforcement |
|------|-------------|---------|-------------|
| 01, 09 | MUST NOT raise a page-length ceiling, change `ceilingOf`, or edit the stubbed record | Not violated | The phase diff of `landing-budget.js` only adds the `selfHosted` record. The gate prints ceilings 7,650/13,200. |
| 01, 06 | MUST NOT add `'unsafe-eval'`/`'wasm-unsafe-eval'` to the playground CSP, nor render `<Search />` there | Not violated | `dist/playground/index.html` has 0 `unsafe-eval`, and its Search is a link. The `csp.spec.ts` rows pass. |
| 01 | MUST NOT edit a v1.16-owned file, `packages/*`, `.changeset/`, or add a `pnpm check` step | Not violated | The 69-file phase diff touches none of them. `check:pr` still runs 20 of 21 steps. |
| 01, 11 | MUST NOT commit a font binary or a rendered card, or fetch a font from a network | Not violated | The diff has no `.woff2`/`.png` (only `public/favicon.svg`). The og renderer loads `./node_modules/@fontsource/...` (build log). There are no `googleapis`/`gstatic` references in `dist/`, and the own-origin fixture passes. |
| 09 | MUST NOT move landing copy to an index page unless spacing cannot reach the targets | Not violated as read | The heights fit with headroom (≥ 178 px), and `[landing-budget]` reports 9 of 9 sections. |
| 11 | MUST NOT edit `docs/reference/upgrading.md` to avoid its digit | Not violated | Not in the diff. The site-card fallback handles it. |

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `src/components/ArabicWordmark.astro` | ✓ VERIFIED | Rendered by `SiteNav.astro` and `Footer.astro`. In the built header and footer on all 51 pages. |
| `src/components/HeadMeta.astro`, `Head.astro` | ✓ VERIFIED | Fonts, icon, og and twitter tags. Starlight override plus `SitePage`. |
| `src/layouts/SitePage.astro` | ✓ VERIFIED | Used by the landing, blog, compliance, compare, features, models, packages and playground. |
| `src/components/SiteNav.astro`, `Header.astro`, `HeaderSearch.astro`, `MobileMenuFooter.astro`, `src/data/site-nav.js` | ✓ VERIFIED | One list, identical in the built HTML of every page type. |
| `src/data/og-card.js`, `src/pages/og/[...route].ts`, `src/pages/apple-touch-icon.png.ts`, `public/favicon.svg` | ✓ VERIFIED | There are 50 cards and 1 touch icon in `dist/`. The cards render from local `@fontsource` files. |
| `src/content/docs/404.md`, `src/content/i18n/en.json` | ✓ VERIFIED | `dist/404.html` is "Page not found" with three actions and the one header. There is no `dist/404/` and no `/404/` in the sitemap. The dialog's close button reads "Close search". |
| `scripts/lib/website-build-warnings.mjs`, `website-head.mjs`, `website-links.mjs` | ✓ VERIFIED | `[build-warning]` self-check runs 10 cases before any skip. `[arabic-wordmark]` 13, `[site-header]` 18, `[og-meta]` 14 and `[head-asset]` 12 planted cases all pass. |
| e2e `rail`, `hero-code`, `wordmark`, `header`, `landing-motion`, `landing-budget` | ✓ VERIFIED | These run in the `firefox` and `webkit` projects as well as Chromium (the `CROSS_ENGINE` match), and passed in all three. |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `Head.astro`, `SitePage.astro` | `HeadMeta.astro` | import and render | WIRED |
| `HeadMeta.astro` | `astro.config.mjs` fonts | `<Font cssVariable="--font-…">` | WIRED (self-hosted `/_astro/fonts/*.woff2` preloads in built heads) |
| `SiteNav.astro`, `Footer.astro` | `ArabicWordmark.astro` | component | WIRED |
| `HeadMeta.astro`, `og/[...route].ts`, `[og-meta]` | `og-card.js` | `ogImageUrl`, `cardFor`, `ogKey` | WIRED (one function for the tag, the card and the check) |
| `apple-touch-icon.png.ts`, `og/[...route].ts` | `public/favicon.svg` | `?raw` import, rendered by `sharp` | WIRED |
| `check-website-build.mjs` | `website-build-warnings.mjs` | `checkBuildWarnings` on captured output | WIRED ("1 warning line(s), all allowed") |
| `landing-budget.spec.ts` | `landing-budget.js` | `LANDING_BUDGET.ceilings` | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|----------|------|--------|-----------|--------|
| og cards | card title | `cardFor(page title)` over `SITE_PAGES`, the docs and blog collections | yes (50 distinct cards) | ✓ FLOWING |
| Header list | links | `site-nav.js` | yes (`[site-header]` 51 pages) | ✓ FLOWING |
| Fonts | `@font-face` | `@fontsource` packages through the Fonts API | yes (build "Copying fonts (8 files)") | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Claims gate on current `dist/` (built 19:27, after HEAD `3974e77cf` at 19:22, tree clean) | `node scripts/check-website-claims.mjs` | exit 0. `[landing-budget]` 9/9 and 2/2; `[arabic-wordmark]` 51 pages; `[site-header]` 51; `[og-meta]` 51; playground total 182,605 B of 200,000 | ✓ PASS |
| Links gate | `node scripts/check-website-links.mjs` | exit 0. 4,046 links resolve; `[head-asset]` 204 references | ✓ PASS |
| Phase vitest files | `vitest run test/{og-card,font-sources,design-record,landing-budget,site-nav,playwright-config}.test.ts` | 6 files, 52 tests passed | ✓ PASS |
| og cards visually | read `og/index.png`, `og/blog/introducing-qadi.png`, `og/404.png` | star, title, joined "qadi قاضي", no digit | ✓ PASS |
| Full gate | orchestrator `pnpm check:pr` | exit 0, 20 of 21 steps (mutation skipped). `pnpm website` 857 passed and 30 skipped, 0 failed, in Chromium plus Firefox/WebKit; `[build-warning]` 1 line, all allowed | ✓ PASS (orchestrator evidence, log tail read) |
| Mutation run | separate Stryker run | in progress when this report was written | mutation: pending (the orchestrator fills this in) |

### Probe Execution

Step 7c: SKIPPED. The phase declares no `scripts/*/tests/probe-*.sh`. Its checks are gate families with planted self-checks, run above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| SUX-01 | 08 | Rail and scroll-spy label never overlap content, 360 to 1920 | ✓ SATISFIED | Truth 1 |
| SUX-02 | 01, 08 | Hero code AA contrast, no mid-token wrap on mobile | ✓ SATISFIED | Truth 1 |
| SUX-03 | 01, 09 | At most two regions with pause controls, reduced motion, within the length budget | ✓ SATISFIED | Truth 2 |
| SUX-04 | 01, 02, 13 | Joined Arabic wordmark in three engines | ✓ SATISFIED (shipped browsers are human item 1) | Truth 3 |
| SUX-05 | 01, 03-07 | One header with Home and Search; blog in brand fonts | ✓ SATISFIED | Truth 4 |
| SUX-06 | 10, 11, 12 | Favicon, og:image per page, no Starlight 404 warning | ? NEEDS HUMAN (404 clause, human item 2) | Truth 5 |
| FACT-06 (last clause) | 13 | Plex Sans Arabic exception in DESIGN.md and PRODUCT.md | ✓ SATISFIED | Truth 3 |

All six SUX IDs are claimed by plans and map to Phase 135 in REQUIREMENTS.md, so no requirement is orphaned. REQUIREMENTS.md still shows them Pending, which is for the orchestrator to update.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (68 changed files) | - | `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/placeholder/`shortcut:` | none found | - |
| `src/data/og-card.js` | 41 | a title with a digit gets the site card, not its own title | ℹ️ Info | One page ("Upgrading to 0.11") shows the site title on its card. D-18 resolves the conflict between "title" and "no numbers" this way, without editing a v1.16-owned page. |
| `scripts/lib/website-build-warnings.mjs` | 33-40 | one allow-listed 404 route-conflict warning | ⚠️ Warning | See human item 2 |
| `scripts/lib/website-tables.mjs`, `e2e/header.spec.ts:888` | - | lint warnings (useless spread/escape) | ℹ️ Info | The lint step passes. `website-tables.mjs` is Phase 134's file. |
| `e2e/fixtures.ts` | 87-100 | WebKit project hides classic scrollbars to emulate Safari's overlay bars | ℹ️ Info | A deliberate emulation (D-07, D-09). Real Safari is human item 1. |

### Human Verification Required

### 1. Shipped Safari (macOS and iOS) and shipped Firefox

**Test:** Open the landing, /docs/, a blog post, /compliance/, /playground/ and the 404. Check the wordmark, the header at desktop and phone width, and Search. On the landing, use both regions' Pause/Play controls, then turn OS reduced motion on.
**Expected:** A joined قاضي; six links (or the menu) with Search and GitHub; Search finds pages; the regions pause and resume; reduced motion starts both paused.
**Why human:** Playwright Firefox and WebKit passed every cross-engine spec, but they are not the shipped browsers, and iOS was not run. This is 135-UAT.md test 1.

### 2. Owner decision on the remaining 404 build warning

**Test:** Read `[WARN] [build] Could not render /404 from route /[...slug] as it conflicts with higher priority route /404.` against SC 5's "the site builds with no Starlight 404 warning".
**Expected:** Accept it (add the override below), or move to `disable404Route: true` with a `src/pages/404.astro` through `StarlightPage` and an empty allow-list.
**Why human:** The literal warning the requirement was written against is gone, and its replacement is gated exactly, in both directions, with a reason. But it is a 404 warning that Starlight's route causes, and the roadmap does not say which warning it means.

If accepted, add to this file's frontmatter:

```yaml
overrides:
  - must_have: "/favicon.svg resolves, every page has an og:image showing the wordmark and title with no numbers baked in, and the site builds with no Starlight 404 warning"
    reason: "The Starlight warning SUX-06 named (Entry docs → 404 was not found) is gone. The one remaining line is Astro's route conflict between Starlight's catch-all and its 404 route, a trade RESEARCH Pitfall 4 predicted and D-20 accepted, allow-listed verbatim with its reason and checked in both directions by [build-warning]."
    accepted_by: "owner"
    accepted_at: "<ISO timestamp>"
```

### Gaps Summary

There is no failed truth. All six SUX requirements are implemented, wired and exercised. Joining, the header, the rail and label, hero contrast and wrapping, motion and the real-font page length were each checked by e2e tests in Chromium, Firefox and WebKit. The favicon, cards and head tags are checked by gate families with planted cases, and I re-ran them on the current build. Two items stay open, and neither is a code gap:

1. The real-browser check, as planned (UAT).
2. Whether the allow-listed 404 route-conflict line counts against "no Starlight 404 warning". It can be closed by an override or by the `disable404Route` route, which was not tried here because no build may run during the mutation run.

The mutation run was still in progress and is recorded as pending.

---

_Verified: 2026-12-07T18:45:00Z_
_Verifier: Claude (gsd-verifier)_
