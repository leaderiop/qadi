---
phase: QD-135-site-ux
plan: 11
subsystem: website-share-cards
tags: [og-image, astro-og-canvas, canvaskit-wasm, og-meta, claims-gate, share-preview]
requires: [135-10]
provides:
  - "a 1200x630 PNG share card per page at `https://qadi.dev/og/<key>.png`, rendered at build from local `@fontsource` faces (49 cards)"
  - "`src/data/og-card.js`: `cardTitle`, `cardFor`, `ogKey`, `ogImageUrl`, `ogImageAlt`, `SITE_CARD_TITLE` as pure functions"
  - "the full preview meta on every page: standalone pages through `HeadMeta`, docs and the 404 through the route middleware"
  - "the `[og-meta]` family in the claims gate, fourteen planted cases run before the stated skip"
affects: [head, claims-gate, ui-spec]
key-files:
  created:
    - apps/website/src/data/og-card.js
    - apps/website/test/og-card.test.ts
    - apps/website/src/pages/og/[...route].ts
  modified:
    - apps/website/package.json
    - pnpm-lock.yaml
    - apps/website/src/components/HeadMeta.astro
    - apps/website/src/route-middleware.ts
    - scripts/lib/website-head.mjs
    - scripts/check-website-claims.mjs
    - .planning/phases/QD-135-site-ux/135-UI-SPEC.md
decisions:
  - "The lockfile was hand-applied (only the two packages and four transitives), because `pnpm add` re-resolved effect 4.2.0 to 4.2.1 workspace-wide again; the add's result was saved, the original restored, and the 13 relevant pure-addition hunks applied by script"
  - "`getSlug` is passed explicitly (`${key}.png`) so a key containing a dot is never truncated by the renderer's default extension strip"
  - "`[og-meta]` decodes character references in `content` (Starlight writes `Subject Sets &amp; Review Queries`), and also holds the alt text and the 1200 and 630 size tags"
  - "The route middleware pushes the image tags for every Starlight route, so the 404 is covered the day plan 12 gives it a title with no digit"
metrics:
  duration: about 45 minutes
  completed: 2026-12-07
status: complete
actuals:
  tokens: 6500
  tasks: 2
  commits: 2
plan_head_before: 1c36234a2c96bd5b66a0a83c80842f0c731924e3
plan_head_after: 6776f1dc851a8f0ba094a118a169443e02c633ce
---

# Phase 135 Plan 11: Share cards and `[og-meta]` Summary

Every page now shares as a 1200x630 card with the star mark, its own title and the "qadi قاضي" line on Ink, rendered by `astro-og-canvas` 0.13.3 on `canvaskit-wasm` 0.42.0 from local woff2 faces, and the claims gate holds the tags and the card text.

## Installs (D-01a, T-135-SC)

| Package | Version | Published | Install script |
|---------|---------|-----------|----------------|
| `astro-og-canvas` | 0.13.3 (exact) | 2026-11-02 | none |
| `canvaskit-wasm` | 0.42.0 (exact) | 2026-08-18 | none |
| `@webgpu/types` | 0.1.21 | transitive | none |
| `deterministic-object-hash` | 2.0.2 | transitive | none |
| `base-64` | 1.0.0 | transitive | none |
| `entities` | 9.0.0 | transitive | none |

Precondition held: 135-10-SUMMARY.md records the owner's approval of `canvaskit-wasm@0.42.0` on 2026-12-07. Dates from `npm view <pkg> time --json`; install scripts read from each installed `package.json`.

`pnpm add` re-resolved the catalog and moved effect 4.2.0 to 4.2.1 across the workspace (the third occurrence). The lockfile was saved first, the add's lockfile saved to the scratchpad, the original restored, and only the pure-addition hunks naming the two packages and their four transitives were applied (script in the scratchpad). The committed lockfile diff is 49 added lines and no removal. `pnpm install --frozen-lockfile --offline` then succeeded, and `node -p "require('effect/package.json').version"` from the repo root prints `4.2.0`.

## Cards

- 49 cards in `dist/og`: the landing (`index`), eight standalone pages, the docs index and the docs entries, the blog post. None for the upgrading page (its title has a digit; its tags point at `/og/index.png`), none for the 404 (Starlight's fallback title is "404", also a digit, so it takes the site card until plan 12 gives it "Page not found", whose card the route then renders with no edit).
- Longest card title among the cards: "Subject Sets & Review Queries" (29 characters), one line. The site card's title (42 characters) takes two lines, inside the 960 px measure. Both were rendered and viewed.
- The renderer loaded two families, "Marcellus" and "IBM Plex Sans Arabic Medium", as the stack expects; the Arabic word joins.
- The star is rendered by `sharp` to `node_modules/.astro-og-canvas/star.png` at module load; no PNG is committed (`git ls-files -- 'apps/website/*.png'` prints nothing) and the endpoint holds no `http` URL.

## `[og-meta]` planted table (14 cases, run first on every invocation)

Controls (must pass): a clean standalone page; a docs page whose title has an ampersand; a clean 404 on the site card; a versioned title on the site card.

Planted (each must fail with its prefix): a relative `og:image`; a versioned title with its own card; another page's card; `twitter:card` `summary`; a missing `og:image`; a repeated `og:title`; a `twitter:image` that differs from `og:image`; a wrong `og:image:width`; an `og:title` that is only the suffix; empty input.

Built result: 51 pages carry their own share card with the preview tags; the links gate's `[head-asset]` now holds 204 icon and preview references to real files of the right type and size.

## Verification

| Command | Result |
|---------|--------|
| `pnpm --filter @qadi/website exec vitest run test/og-card.test.ts` | 12 passed |
| `pnpm --filter @qadi/website exec vitest run` | 20 files, 345 passed |
| `pnpm --filter @qadi/website build` | exit 0 |
| `node scripts/check-website-claims.mjs` | passed, `[og-meta]` self-check 14 cases and 51 pages |
| `node scripts/check-website-links.mjs` | passed, `[head-asset]` 204 references |
| `pnpm exec oxlint scripts/lib/website-head.mjs scripts/check-website-claims.mjs` | exit 0, no output |
| `pnpm --filter @qadi/website typecheck` (`astro check`) | 0 errors, 0 warnings, 0 hints |
| `dist/og/index.png` | IHDR 1200 by 630 |

Acceptance: three docs/blog cards exist; 49 PNGs; `summary_large_image` once in `dist/index.html`; no `http` in the endpoint; the upgrading page's `og:image` is `https://qadi.dev/og/index.png`; `upgrading.md` is untouched.

## Deviations from Plan

**1. [Rule 3 - Blocking] `OGImageRoute` takes no `param` option.** The installed 0.13.3 derives the parameter name from the route pattern, so `param: "route"` is not passed. No behavior change.

**2. [Rule 2 - Missing critical] `getSlug` passed explicitly.** The default slug strips anything after the last dot of a key, which would truncate a key containing a dot; the explicit `${key}.png` removes the hazard.

**3. [Rule 2 - Missing critical] Gate decodes character references.** Starlight writes `&amp;` into `og:title`; without decoding, "Subject Sets &amp; Review Queries" would derive a wrong expected card title. The gate also holds the alt text (`og:image:alt` equals `ogImageAlt(og:title)`, `twitter:image:alt` equals it) and the 1200 and 630 size tags, which the plan's must-have list names but its family description did not spell out.

**4. [Plan-wording] UI-SPEC amended further than the figures asked for.** Besides the 80 px logo gap and the 960 px measure, the 24 px title-to-wordmark gap became the renderer's own empty line, and the two references to `[...slug].png.ts` now read `[...route].ts`, matching the endpoint.

**5. [Environment] Plan-head ledger kept in the scratchpad.** The git directory of this worktree sits under the forbidden `qadi` checkout path, so the plan-start HEAD was recorded at `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-135-11` instead.

No auth gates. No stubs. No threat flags beyond the plan's register (T-135-15: no remote font URL; T-135-16: planted table runs first; T-135-SC: pins, no install scripts, lockfile additions recorded above).

## Commits

| Task | Hash | Message |
|------|------|---------|
| 1 | 17514ada9 | feat(135-11): a share card per page, rendered at build from the page title |
| 2 | 6776f1dc8 | feat(135-11): docs share cards and [og-meta] over every page |

## Self-Check: PASSED

Files found: og-card.js, og-card.test.ts, `pages/og/[...route].ts`, this summary. Both commits are ancestors of HEAD (`git rev-list --count` from the plan's starting HEAD is 2).
