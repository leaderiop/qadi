---
phase: QD-135-site-ux
plan: 03
subsystem: website
status: complete
tags: [shell, header, nav, csp, skip-link, playwright]
requires: ["135-02"]
provides:
  - SitePage.astro, the one standalone shell (html, head, skip link, header, main) with head, before-main and footer slots
  - HeadMeta.astro, the shared head lines (viewport, title, description, canonical, og, twitter, icon, faces)
  - site-nav.js (NAV_LINKS, GITHUB_URL, activeHref) and site-pages.js (SITE_PAGES, pageTitle), the one list and the one title registry
  - header.spec.ts, the one-header spec in Chromium, Firefox and WebKit
affects: [135-04, 135-05, 135-06, 135-11]
tech-stack:
  added: []
  patterns: ["a shell with slots, the page's scoped rules on the shell's main written as :global(main)", "a frame class wraps main and the footer, never the header"]
key-files:
  created:
    - apps/website/src/layouts/SitePage.astro
    - apps/website/src/components/HeadMeta.astro
    - apps/website/src/data/site-nav.js
    - apps/website/src/data/site-pages.js
    - apps/website/test/site-nav.test.ts
    - apps/website/e2e/header.spec.ts
  modified:
    - apps/website/src/components/SiteNav.astro
    - apps/website/src/components/Header.astro
    - apps/website/src/pages/index.astro
    - apps/website/src/pages/features.astro
    - apps/website/src/pages/compare.astro
    - apps/website/src/pages/models.astro
    - apps/website/src/pages/packages.astro
    - apps/website/src/pages/compliance.astro
    - apps/website/src/pages/playground.astro
    - apps/website/src/pages/blog/index.astro
    - apps/website/src/pages/blog/[...slug].astro
    - apps/website/src/styles/landing.css
    - apps/website/e2e/nav.spec.ts
    - apps/website/e2e/csp.spec.ts
    - apps/website/playwright.config.ts
    - apps/website/test/playwright-config.test.ts
decisions:
  - "The skip link and main focus rule live in SitePage's scoped style; landing.css lost its old .skip-link rules"
  - "SiteNav takes only a required `path`; links and homeHref are gone and the brand is `/`"
  - "The playground's CSP meta rides `<meta slot=\"head\">`, rendered right after the charset"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: 903d0cd46e64edc14b26cabe1dc961aaf964e7d8
  plan_head_after: 839104021d1c3ef19ae734414ffc4f69bbe66cd0
actuals:
  tokens: 60000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: 903d0cd46e64edc14b26cabe1dc961aaf964e7d8
plan_head_after: 839104021d1c3ef19ae734414ffc4f69bbe66cd0
completed: 2026-12-07
---

# Phase 135 Plan 03: One standalone shell and one header link list Summary

Every standalone page except the blog now renders through `SitePage`, every header (standalone, docs, blog) reads `NAV_LINKS` by path with the brand to `/`, and the order, the active link, the skip link and the playground CSP's position are pinned in three engines.

## The shell

`SitePage.astro` props: `title`, `description`, `path`, `mainClass?`, `frameClass?`, `scrollProgress?`, `ogType?`. Slots: `head` (after the charset, before `HeadMeta`), `before-main` (between the header and main), the default slot (main's content) and `footer` (after main, inside the frame when there is one). It renders the skip link ("Skip to content", 44px, Verdict Teal, no transition), `SiteNav path={path}` and `<main id="main-content" tabindex="-1">`. `frameClass` wraps main and the footer in a div and leaves the header outside it.

`HeadMeta.astro` renders viewport, title, description, canonical (from `Astro.site`), `og:*`, `twitter:card summary`, the SVG icon and `HeadFonts`; no charset.

## Page migration notes

- `/features/`, `/compare/` (`mainClass="wide"`), `/models/`, `/packages/`: head, `HeadFonts`, `SiteNav` and `<main>` removed; footer to `slot="footer"`; title from `pageTitle`.
- `/` : `frameClass="landing-frame"`, `scrollProgress`; JSON-LD `<script slot="head" is:inline>`, the section rail `<nav slot="before-main">`, `<Footer slot="footer" />`, `landing.js` stays. The wrapper's inline style became `.landing-frame` (+ `.landing-frame > main`) in `landing.css`; the old `.skip-link` rules there are deleted. The data-URI icon is replaced by `/favicon.svg`.
- `/compliance/` and `/playground/`: the scoped `<style>` blocks moved out of the head to the page top level. `:global(main)` rewrites: compliance `main` (1), playground `main` (1) and the reduced-motion `main *`, `main *::before`, `main *::after` (3). Both `:global(main)` rules gained `box-sizing: border-box`, because the page's scoped `*` rule no longer reaches the shell's element. The playground's CSP meta is `<meta slot="head">`; its `<template id="marks">` goes in the footer slot; its module script moved after `</SitePage>`.
- Docs header: `<SiteNav path={Astro.url.pathname} mobileToggle={false} chrome={false}>`. The docs now show Home, Docs (current), Playground, Compare, Blog, Compliance, and the brand links to `/`.
- Blog pages: `<SiteNav path=...>` only; their heads and styling stay until plan 04.
- `nav.spec.ts`: `LABELS` is the six labels, the mobile-menu test reads "six nav links", Compare joins the active-entry list.

## Verification run

- `vitest run` (whole): 19 files, 326 passed. `astro check`: 0 errors, 0 warnings, 0 hints.
- `playwright test e2e/header.spec.ts` in chromium, firefox, webkit: 27 passed (9 tests per engine).
- `playwright test e2e/csp.spec.ts --project=chromium`: 6 passed, including the new CSP-order test.
- `playwright test --project=chromium` (whole suite, port 4329): 348 passed, 2 skipped (pre-existing); the landing budget spec passed, so 7,650 / 13,200 px held.
- `check-website-links.mjs` (51 pages, 3,864 links) and `check-website-claims.mjs` (all families) exit 0.
- Acceptance: `id="main-content"` in `dist/features/index.html` 1; `HeadFonts` in the six pages 0 each; `main:where(.astro-…)` in built CSS 1 (Starlight's); `homeHref|links={` in Header 0; CSP meta in the playground 1.

## Commits

- `90f3cf72` feat(135-03): one link list and the standalone shell
- `9764bfeb` feat(135-03): every standalone page and the docs header share one link list
- `83910402` test(135-03): one header on six pages in three engines, and the shell keeps page rules and the CSP order

## Deviations from Plan

**1. [Rule 1 - Bug] `main` lost `box-sizing: border-box` on `/compliance/` and `/playground/`.** `:global(main)` alone left the shell's `main` outside the pages' scoped `*` rule, so compliance's main measured 876px (content-box 780 + padding), caught by the existing `compliance.spec.ts` width test. Both `:global(main)` rules now set `box-sizing: border-box`; `header.spec.ts` pins the computed value and the width. Commit 9764bfeb.

**2. [Plan wording] The skip-link walk covers four shell pages plus `/features/`, not five plus the blog.** The blog is not on the shell until plan 04 and has no skip link, so `header.spec.ts` proves the skip link on `/`, `/compliance/`, `/playground/`, `/compare/` and `/features/`; the blog post and docs are held to the list, brand and active link only. `PAGES` carries a `shell` flag; plan 04 flips the blog to true.

**3. [Plan wording] The acceptance count `grep -c "^test\|^  test" header.spec.ts` prints 4, not 9.** The six pages and two main rules are generated by `for` loops; each engine runs 9 tests (27 in all, as reported above).

**4. [Environment] WebKit on macOS skips links on a plain Tab.** `expectSkipLink` presses Option+Tab in `webkit` on `darwin` and Tab everywhere else; the first link in document order is the skip link either way.

**5. [Process] The plan-head ledger lives in the scratchpad**, as in plan 02; `plan_head_before` was read from `git rev-parse HEAD` before the first commit and `commits` measured with `git rev-list --count`.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-135-05 is mitigated: the CSP meta is the second element of the built playground head (after the charset) and `csp.spec.ts` asserts it precedes the first link, style and script; the no-inline-script test still passes. T-135-06: the Chromium project passed in full after the move.

## Self-Check: PASSED

Created files found: `SitePage.astro`, `HeadMeta.astro`, `site-nav.js`, `site-pages.js`, `site-nav.test.ts`, `header.spec.ts`. Commits `90f3cf72`, `9764bfeb` and `83910402` are ancestors of HEAD.
