---
phase: QD-135-site-ux
plan: 02
subsystem: website
status: complete
tags: [arabic, wordmark, playwright, firefox, webkit, claims-gate, trials]
requires: ["135-01"]
provides:
  - ArabicWordmark.astro, the one source of the Arabic wordmark in the header (both SiteNav branches) and the landing footer
  - firefox and webkit Playwright projects (CROSS_ENGINE set), the three-browser installer, the WebKit overlay-scrollbar fixture
  - WIDTHS, HEIGHT and SHORT in e2e/fixtures.ts (the width matrix of D-08a)
  - wordmark.spec.ts, the cross-engine joining proof
  - "[arabic-wordmark] gate family (scripts/lib/website-head.mjs) with 11 planted cases"
  - Trial outcomes for Search on a standalone page, the docs 404 entry and the i18n collection (read by plans 06 and 12)
affects: [135-03, 135-05, 135-06, 135-08, 135-09, 135-12]
tech-stack:
  added: []
  patterns: ["a scoped component style, read by the gate from inline <style> and linked sheets", "CROSS_ENGINE testMatch names the specs Firefox and WebKit run"]
key-files:
  created:
    - apps/website/src/components/ArabicWordmark.astro
    - apps/website/e2e/wordmark.spec.ts
    - scripts/lib/website-head.mjs
  modified:
    - apps/website/src/components/SiteNav.astro
    - apps/website/src/components/landing/Footer.astro
    - apps/website/playwright.config.ts
    - apps/website/test/playwright-config.test.ts
    - apps/website/scripts/e2e.mjs
    - apps/website/e2e/fixtures.ts
    - apps/website/e2e/site.spec.ts
    - scripts/lib/website-landing.mjs
    - scripts/check-website-claims.mjs
decisions:
  - "The component's root class is wordmark-pair; SiteNav keeps .wordmark for the qadi logotype"
  - "SiteNav hides the pair under 50rem with .brand-link :global(.wordmark-pair), because the pair's own scoped style cannot be reached from the parent"
  - "The stylesheet read fails a page naming a sheet the gate did not read, so a moved sheet cannot pass silently"
metrics:
  tasks: 3
  commits: 2
  plan_head_before: f0509a29244f09c32f2ba3ce3959fc58927901fd
  plan_head_after: 8867fa63df9cfd1294ca110bc78ee4566490e449
actuals:
  tokens: 30000
  tasks: 3
  commits: 2
commits: 2
plan_head_before: f0509a29244f09c32f2ba3ce3959fc58927901fd
plan_head_after: 8867fa63df9cfd1294ca110bc78ee4566490e449
completed: 2026-12-07
---

# Phase 135 Plan 02: The Arabic wordmark, three engines, the gate family and the trials Summary

One `ArabicWordmark` component (a `lang="ar" dir="rtl"` run in IBM Plex Sans Arabic 500, 15px, no letter-spacing, plus a separate "· the judge" gloss) replaces three hand-written spans; its joining is proven in Chromium, Firefox and WebKit, the `[arabic-wordmark]` claims family holds all 51 built pages to it, and three trials answered what Search, the docs 404 and the i18n collection do in a build.

## What was built

- **Component and callers.** `ArabicWordmark.astro` (no props, its own scoped `<style>`). Both `SiteNav` branches render it after the divider; `.nav-tagline` is gone (0 matches, baseline 4) and `.brand-link` lost `overflow: clip`. `Footer.astro` renders it too, so the footer has no `letter-spacing` left (0 matches, baseline 1). The pair is hidden under 50rem as the old tagline was.
- **Engines.** `playwright.config.ts` has `firefox` (`Desktop Firefox`) and `webkit` (`Desktop Safari`) projects with `testMatch: CROSS_ENGINE` (`wordmark.spec.ts` today; plans 03, 08 and 09 add names), and `wordmark` joined the `chromium-editor` ignore list. `playwright-config.test.ts` pins both (7 tests). `scripts/e2e.mjs` installs chromium, firefox and webkit (`--with-deps` on CI only).
- **Fixtures.** `overlayScrollbars` (auto, `webkit` project only) injects `::-webkit-scrollbar{display:none}` through `context.addInitScript`; `WIDTHS` (15 widths), `HEIGHT = 900` and `SHORT` (1280x560) are exported and frozen.
- **Spec.** `wordmark.spec.ts`, one test per page for `/`, `/docs/`, `/blog/introducing-qadi/`, `/compliance/` at 1440x900 (header and footer give two runs on `/`): a loaded `FontFace` "IBM Plex Sans Arabic", `lang="ar"`, letter-spacing `0px` or `normal`, joined width under 0.8 of the ZWNJ control, the run's box inside its `a` or `footer`, and no clipping ancestor up to the header.
- **Typography amendment.** `site.spec.ts` rows carry `ar`; `weightsOf` accepts 500 only on an Arabic row and still rejects it anywhere else.
- **Gate.** `scripts/lib/website-head.mjs`: `checkArabicWordmark({ pages, sheets })`, `ARABIC_WORDMARK_SELF_CHECK` (11 cases: two clean controls, a page without the word, a bare string, a mono-tagged string, the word with its gloss in one element, a spaced ancestor, a rule without the family, a rule without zero spacing, an unread linked sheet, empty input) and `runArabicWordmarkSelfCheck`. `stripComments` and `tagsOf` are exported from `website-landing.mjs`. `check-website-claims.mjs` runs the self-check before the stated skip and the check after `readBuiltPages`: "website-claims: [arabic-wordmark] 51 page(s) held to the one wordmark, 8 stylesheet(s) read".

## Joining figures (1440x900, the built landing, 15px)

| Engine | Joined | ZWNJ control | Ratio |
|--------|--------|--------------|-------|
| Chromium | 32.95 | 44.77 | 0.736 |
| Firefox | 32.95 | 44.77 | 0.736 |
| WebKit (overlay scrollbars) | 32.95 | 44.77 | 0.736 |

These equal RESEARCH's probe figures, and sit well under the 0.8 threshold (the system fallback measures 0.86 to 0.88).

## Trial outcomes

Every trial built with `astro build --outDir <scratch>` into the scratchpad. The baseline build (nothing changed) prints two lines:

```
[WARN] [content] The collection "i18n" does not exist or is empty. Please check your content config file for errors.
[WARN] [content] Entry docs → 404 was not found.   (listed under "├─ /404.html")
```

| Row | What was built | Exit | `[WARN]` lines (verbatim) | Observed | Verdict |
|-----|----------------|------|---------------------------|----------|---------|
| A | `/features/` with `import Search from "@astrojs/starlight/components/Search.astro"` and `<Search slot="extra" />` inside `SiteNav` | 0 | Only the two baseline lines; none new | `features/index.html` holds one `<site-search class=" astro-megemy4f" data-translations="{&quot;placeholder&quot;:&quot;Search&quot;}">`, `<button data-open-modal disabled aria-label="Search" aria-keyshortcuts="Control+K">`, a `<dialog aria-label="Search">`, one bare inline `<script>` (the shortcut label). Adds `/_astro/Search.astro_astro_type_script_index_0_lang.*.js` and `/_astro/Search.*.css` to the page | Starlight's `<Search />` renders on a standalone page with no Starlight route. The button ships `disabled` until Pagefind loads. The inline script would be refused by the playground's `script-src 'self'`, so the playground gets a link (D-15a). The dialog's classes (`sl-flex`, `md:sl-hidden`) need Starlight's utility CSS, which a standalone page does not load: plan 06 must restyle them. |
| B | `src/content/docs/404.md` (`template: splash`, `pagefind: false`, `editUrl: false`, the UI-SPEC tagline, three actions) | 0 | `[WARN] [content] The collection "i18n" does not exist or is empty. Please check your content config file for errors.` and `[WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.` | `404.html` exists and holds "Page not found \| Qadi" and the tagline; `404/index.html` does not exist; no `PrerenderRouteConflict` text appears (the conflict is the `[build]` warning above); the sitemap does not list `/404/` | The entry removes "Entry docs → 404 was not found" and adds the `/[...slug]` vs `/404` conflict warning. The page renders and is not indexed. Plan 06 owns suppressing or allow-listing that warning; the `[build-warning]` allow-list must name it. |
| C1 | B plus `i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() })` in `content.config.ts`, no `src/content/i18n/` | 0 | `[WARN] [starlight-i18n-loader] The base directory "<repo>/apps/website/src/content/i18n/" does not exist.`; `[WARN] [content] The collection "i18n" does not exist or is empty. Please check your content config file for errors.`; `[WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.` | Three warnings | The collection alone makes it worse (a third warning). Never add the collection without a file. |
| C2 | C1 plus `src/content/i18n/en.json` holding `{ "search.cancelLabel": "Close search" }` | 0 | `[WARN] [build] Could not render `/404` from route `/[...slug]` as it conflicts with higher priority route `/404`.` (only) | The built docs dialog's close button reads `Close search` (`<button data-close-modal class="sl-flex md:sl-hidden astro-megemy4f">Close search`); without the file it reads `Cancel` | A real `en.json` override silences both i18n warnings and is the UI-SPEC's dialog copy. Plan 12 adopts C2. The one remaining warning is the 404 conflict from row B. |

All trial files were reverted: `404.md` and `src/content/i18n/` deleted, `features.astro` and `content.config.ts` restored with `git checkout --` on the file; `git status --porcelain apps/website/src` printed nothing, and a rebuild reprinted exactly the two baseline warnings.

## Verification run

- `playwright test e2e/wordmark.spec.ts --project=chromium --project=firefox --project=webkit` (port 4329): 12 passed.
- `playwright test --project=chromium` (whole suite): 346 passed, 2 skipped (pre-existing).
- `vitest run test/playwright-config.test.ts`: 7 passed. `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints.
- `node scripts/check-website-claims.mjs`: exit 0 with the self-check line "website-head: [arabic-wordmark] self-check passed (11 cases)" and the summary line; `oxlint` over the three scripts prints nothing.
- Acceptance greps: `wordmark-ar` in `dist/index.html` 2, `nav-tagline` in `SiteNav.astro` 0, `letter-spacing` in `Footer.astro` 0, `"firefox", "webkit"` in `e2e.mjs` 1, `export const tagsOf|stripComments` 2.

## Commits

- `c1568f0e` feat(135-02): one Arabic wordmark, joined in three engines
- `8867fa63` feat(135-02): [arabic-wordmark] holds every built page to the one wordmark

Task 3 commits nothing, by design.

## Deviations from Plan

**1. [Rule 3 - Blocking] The pair's hide rule uses `:global`.** SiteNav's scoped `.wordmark-pair` selector cannot reach the child component's root, so the under-50rem hide became `.brand-link :global(.wordmark-pair)`. File: `SiteNav.astro`. Commit c1568f0e.

**2. [Rule 1 - Lint] One unrelated escape in `website-landing.mjs`.** The plan's `oxlint` verify rejects any warning, and `READ_HREF` carried a `no-useless-escape` warning (`[\/\\]`). Changed to `[/\\]`, identical meaning. Commit 8867fa63.

**3. [Process] The plan-head ledger lives in the scratchpad.** The protocol's ledger file would sit under the main checkout's `.git/worktrees/`, which this run may not write; `plan_head_before` was recorded from `git rev-parse HEAD` before the first commit and the count measured with `git rev-list --count`.

**4. Plan wording.** The `/compliance/`, docs and blog pages each show one run; `/` shows two. The ZWNJ in the spec is written as the `\u200C` escape, not the invisible character.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. No network endpoint, auth path or schema changed; the gate reads only `dist/`.

## Self-Check: PASSED

Created files found: `ArabicWordmark.astro`, `wordmark.spec.ts`, `website-head.mjs`. Commits `c1568f0e` and `8867fa63` are ancestors of HEAD. No trial file remains.
