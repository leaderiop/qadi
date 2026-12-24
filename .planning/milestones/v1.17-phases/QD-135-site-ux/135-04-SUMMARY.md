---
phase: QD-135-site-ux
plan: 04
subsystem: website
status: complete
tags: [blog, shell, fonts, head, expressive-code, contrast, playwright]
requires: ["135-03"]
provides:
  - both blog pages on SitePage over pages.css, in Plex Sans / Marcellus / Plex Mono
  - HeadMeta.astro as the one head helper (part "page" | "docs"), holding the four Font lines
  - Expressive Code's code face set once (codeFontFamily) for the docs and the blog
affects: [135-05, 135-06, 135-10]
tech-stack:
  added: []
  patterns: ["a shell page's footer outside main carries main's side padding itself (.blog-footer)", "the code face is checked on the code element, because the pre keeps the user agent's monospace"]
key-files:
  created: []
  modified:
    - apps/website/src/pages/blog/[...slug].astro
    - apps/website/src/pages/blog/index.astro
    - apps/website/src/styles/pages.css
    - apps/website/src/components/HeadMeta.astro
    - apps/website/src/components/Head.astro
    - apps/website/astro.config.mjs
    - apps/website/e2e/header.spec.ts
  deleted:
    - apps/website/src/components/HeadFonts.astro
decisions:
  - "HeadMeta's Props is a union: { part: 'docs' } or the page props with part defaulting to 'page'"
  - "The blog footer and the Footnote token (--footnote, oklch(0.6 0.01 260)) live in pages.css; the pages keep their own column and row rules"
  - "Tags reuse pages.css .pill (only the padding is narrowed to 0 8px); no row transition at all, which satisfies the reduced-motion rule"
  - "An empty blog collection throws in the index page at build"
metrics:
  tasks: 2
  commits: 2
  plan_head_before: 5d01d75c665463e4e700727224370f503c4d9657
  plan_head_after: 0266a6f96389e2cc4e830c935f4983f0d6d10f93
actuals:
  tokens: 45000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 5d01d75c665463e4e700727224370f503c4d9657
plan_head_after: 0266a6f96389e2cc4e830c935f4983f0d6d10f93
completed: 2026-12-07
---

# Phase 135 Plan 04: The blog on the shell in the brand faces Summary

Both blog pages render through `SitePage` on `pages.css`, a post's body, `h1`, `h2` and code are proven set in loaded brand faces in three engines, and the font lines now live in one head helper that Starlight's `Head` override and the shell both read.

## The blog restyle, per UI-SPEC row

| Element | Shipped |
|---------|---------|
| Column | 720px on both pages (`.qadi-post`, `.qadi-blog-listing`), inside the shell's `main` (D-13) |
| Index eyebrow, `h1`, intro | `.eyebrow` (gold mono caps), the global Display `h1`, 16px Testimony |
| Post row | whole-row link, 140px date column stacking under 40rem, Heading-role title in Parchment turning Verdict Teal Bright on hover (no transition), description 16px Testimony, `.pill` tags (13px mono, 0 8px) |
| Back link | "← All posts", 13px mono, Verdict Teal Bright, `min-height: 44px; inline-flex` |
| Meta | 13px mono Testimony |
| `h1`, `h2`, `h3` | Display and Heading roles from `pages.css`; `h3` 16px Plex Sans 600 Parchment |
| Prose | 16px / 1.6 Plex Sans (the body), Testimony Bright; links Verdict Teal Bright underlined, offset 3px |
| Inline code | 13px mono Parchment on Ink Void, 4px radius, `2px 4px` (`:not(pre) > code`, so Expressive Code's blocks keep their own padding) |
| Code blocks | Expressive Code's docs theme, scrolling inside themselves (`overflow-x: auto`) |
| Footer | `.blog-footer`: 13px mono Footnote, "RSS" 44px tall in Verdict Teal Bright |

## Contrast figures logged (Chromium, Firefox and WebKit agree)

Post: meta 6.6, back link 10.06, prose 7.7, prose link 10.06, `h1` 15.51, `h2` 15.51, inline code 16.39, footer 4.82, RSS 10.06.
Index: date 6.6, title 15.51, description 6.6, tag 7.7, eyebrow 8.48, footer 4.82. All at or above 4.5.

## The head helper

`HeadMeta.astro` now takes `part: "page" | "docs"` (default `"page"`). The page part renders the viewport, title, description, canonical, social tags and icon; both parts render the four `<Font>` lines. `Head.astro` renders Starlight's default head and `<HeadMeta part="docs" />`. `HeadFonts.astro` is deleted and nothing imports it. `astro.config.mjs` sets `starlight({ expressiveCode: { styleOverrides: { codeFontFamily: "var(--font-plex-mono)" } } })`; the built `ec.*.css` reads `--ec-codeFontFml: var(--font-plex-mono)`.

## Verification run

- `astro check` (typecheck): 0 errors, 0 warnings, 0 hints. Build: 51 pages.
- `playwright test e2e/header.spec.ts` in chromium, firefox, webkit: 42 passed (14 per engine).
- `playwright test e2e/wordmark.spec.ts e2e/csp.spec.ts --project=chromium`: 10 passed.
- `playwright test --project=chromium` (whole suite, port 4329): 362 passed, 2 skipped (pre-existing); the landing budget spec passed, so 7,650 / 13,200 px held.
- `check-website-links.mjs` (51 pages, 3,868 links) and `check-website-claims.mjs` exit 0.
- Acceptance: `landing.css|HeadFonts` in the post page 0; `id="main-content"` in the built post and the built blog index 1 each; `HeadFonts` anywhere in `apps/website/src` 0; `codeFontFamily` in the config 1.

## Commits

- `3f59c334` feat(135-04): a blog post on the shell in the brand faces
- `0266a6f9` feat(135-04): the blog index on the shell, and one head helper for both shells

## Deviations from Plan

**1. [Rule 1 - Bug] The Footnote token was missing from `pages.css`.** The first footer used `--text-faint` (0.56), which measured 4.11:1. DESIGN.md's Footnote is `oklch(0.6 0.01 260)` (4.82:1 measured), so `pages.css` gained `--footnote` and the footer reads it. Commit 3f59c334.

**2. [Rule 3 - Blocking] A stale content cache kept the old Expressive Code stylesheet hash in the built docs.** After adding `codeFontFamily`, `check-website-links.mjs` reported `/_astro/ec.w36nc.css` missing from 37 docs pages: Astro's content layer reuses rendered Markdown from `node_modules/.astro/data-store.json` and does not key it on the Expressive Code config. I removed that one generated cache file and rebuilt; every page then references `ec.dt13q.css`. Anyone building over a cache from before this commit must do the same (CI starts clean). The owner's `.astro/` directory was not touched.

**3. [Plan wording] The docs code-face check reads `.expressive-code pre code`, not the `pre`.** The `pre` keeps the user agent's `monospace` and only the `code` element inside carries the face; a first run on `pre` failed for that reason. The blog post test reads the same element.

**4. [Plan wording] `header.spec.ts`'s `PAGES` flag for the blog post is now `shell: true`** (plan 03's deviation 2), so the skip link is proven on the post in three engines too.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-135-07 (first-party Markdown) is unchanged: posts are rendered by Astro's pipeline at build.

## Self-Check: PASSED

Modified files found; `HeadFonts.astro` absent. Commits `3f59c334` and `0266a6f9` are ancestors of HEAD.
