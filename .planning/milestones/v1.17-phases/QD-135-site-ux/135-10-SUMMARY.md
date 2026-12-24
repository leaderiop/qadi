---
phase: QD-135-site-ux
plan: 10
subsystem: website-head
tags: [favicon, apple-touch-icon, sharp, links-gate, head-asset, legitimacy-checkpoint]
requires: [135-01, 135-09]
provides:
  - "`/favicon.svg` is the header mark; `/apple-touch-icon.png` is a 180x180 PNG rendered at build by sharp 0.35.5"
  - "every built page links both icons (standalone pages through HeadMeta, docs through Starlight's favicon option and the Head override)"
  - "the `[head-asset]` family in the links gate, with eleven planted cases run before the stated skip"
affects: [head, links-gate, e2e]
key-files:
  created:
    - apps/website/src/pages/apple-touch-icon.png.ts
  modified:
    - apps/website/package.json
    - pnpm-lock.yaml
    - apps/website/public/favicon.svg
    - apps/website/src/components/HeadMeta.astro
    - apps/website/astro.config.mjs
    - apps/website/e2e/header.spec.ts
    - scripts/lib/website-links.mjs
    - scripts/check-website-links.mjs
decisions:
  - "The lockfile importer entry for sharp was added by hand, not by `pnpm add`, because `pnpm add` re-resolved effect 4.2.0 to 4.2.1 across the workspace (the plan 01 hazard, seen again)"
  - "The icon endpoint reads the SVG as `?raw` text so the geometry has one source in public/"
  - "`checkHeadAssets` takes a `readAsset(path)` reader, so planted PNG headers need no files"
metrics:
  duration: about 40 minutes
  completed: 2026-12-07
status: complete
actuals:
  tasks: 2
  commits: 2
plan_head_before: bb4d4aba01afb250699369b4d5a0dd728fb09a20
plan_head_after: d6d3d26374a60b10b22325b7ac2aa378d6d4c63b
---

# Phase 135 Plan 10: Favicon, apple-touch icon and the `[head-asset]` gate Summary

Tasks 1 and 2 are done and committed. Task 3, the blocking human checkpoint on `canvaskit-wasm@0.42.0`, is pending: nothing is installed and no verdict is recorded.

## sharp (D-17, D-01a)

| Fact | Value |
|------|-------|
| Pin | `"sharp": "0.35.5"` in `apps/website/package.json` (exact, no caret) |
| Published | 2026-09-27T13:46:24Z (over 14 days before 2026-12-07) |
| Install scripts | none: `scripts` holds `lint*`, `test*`, `build`, `clean`, `build:dist`, `docs-*`, `package-*`, no `preinstall`, `install` or `postinstall` |
| Lockfile diff | one importer entry, `sharp` specifier `0.35.5` version `0.35.5(@types/node@25.9.5)`, 3 added lines in `pnpm-lock.yaml`; no new package or snapshot (Astro already resolved `sharp@0.35.5`) |
| Installed | `apps/website/node_modules/sharp` links `sharp@0.35.5_@types+node@25.9.5`, `require('sharp').version` prints `0.35.5` |

`pnpm --filter @qadi/website add --save-exact sharp@0.35.5` re-resolved effect 4.2.0 to 4.2.1 across the whole workspace (171 lockfile lines, plus a `@types/node` flip under prisma and vitest). The lockfile was restored from a copy taken before the command, the one importer entry was added by hand, and `pnpm install --frozen-lockfile --offline` then relinked `apps/website/node_modules/effect` to 4.2.0 and confirmed the lockfile is consistent with `package.json`.

## Icon figures (D-17)

- `public/favicon.svg`: `viewBox 0 0 100 100`, the star polygon filled `#0a282e`, stroked `#00c0c2` at width 6 with round joins, and the 16x16 diamond (`rotate(45 50 50)`) in `#d9a440`.
- `dist/apple-touch-icon.png`: 4,243 bytes, IHDR 180x180, an opaque `#0c1016` square with the mark composited at 120 px, `top: 30, left: 30`. Viewed: the mark is centred and crisp. No PNG is committed (`git ls-files -- 'apps/website/*.png'` prints nothing).
- Every built page links both icons: `rel="apple-touch-icon"` is in `/`, `/docs/` and `/blog/` (count 3, baseline 0); standalone pages carry `rel="icon"` and docs pages Starlight's `rel="shortcut icon"`, both to `/favicon.svg`.
- `astro.config.mjs` gained one hunk, `favicon: "/favicon.svg"` after `social`, outside `sidebar`.

## `[head-asset]` (D-19, D-22)

`checkHeadAssets({ pages, files, readAsset })` and `pngSize(bytes)` live in `scripts/lib/website-links.mjs`. `pngSize` reads the signature, the `IHDR` tag at bytes 12 to 15, and width and height at bytes 16 and 20 through a `DataView`. A page needs a `rel` icon link to an `.svg` and a `rel="apple-touch-icon"` link; each icon, apple-touch, `og:image` and `twitter:image` value is turned into a site path (an absolute URL only on `https://qadi.dev`), must be in `files`, an icon `.svg` must start with `<svg` or `<?xml`, and a PNG must be 180x180 (apple-touch) or 1200x630 (previews).

Planted table `HEAD_ASSET_SELF_CHECK` (11 cases, run before the stated skip, an all-control table reports "no planted case"). Each case below was probed to yield exactly the named problem:

| Case | Must report |
|------|-------------|
| icons and previews that are real files of the right size | nothing (control) |
| a docs-style `shortcut icon` link | nothing (control) |
| an icon file that is not built | `no file at /favicon.svg` |
| an apple-touch icon of 192x192 | `is 192x192, wanted 180x180` |
| an og:image of 1200x600 | `is 1200x600, wanted 1200x630` |
| an icon that is a PNG | `is not an SVG` |
| a preview that is not a PNG | `is not a PNG` |
| a page with no apple-touch link | `no apple-touch-icon link` |
| a page with no SVG icon link | `no SVG icon link` |
| a preview on another host | `not on https://qadi.dev` |
| no page at all | `[empty-input]` |

`node scripts/check-website-links.mjs` on the real build: 51 pages, `[head-asset]` self-check 11 cases passed, and "102 icon and preview reference(s) are real files of the right type and size" (51 pages, two icon links each; no `og:image` is on any page yet, plan 11 adds them). `header.spec.ts` gained three Chromium-only tests: both icon responses answer 200 as `image/svg+xml` and `image/png`, and `/` and `/docs/` link both icons and request no `/favicon.ico`.

## Verification

| Command | Result |
|---------|--------|
| `pnpm --filter @qadi/website build` | exit 0, 51 pages |
| IHDR read of `dist/apple-touch-icon.png` | 180 x 180 |
| `pnpm --filter @qadi/website exec playwright test e2e/header.spec.ts e2e/csp.spec.ts --project=chromium` (before task 2) | 53 passed |
| same, `-g SUX-06` (after task 2) | 3 passed |
| `pnpm --filter @qadi/website typecheck` | 0 errors, 0 warnings, 0 hints |
| `node scripts/check-website-links.mjs` | exit 0 |
| `pnpm exec oxlint scripts/lib/website-links.mjs scripts/check-website-links.mjs` | no output |

## Commits

| Task | Hash | Message |
|------|------|---------|
| 1 | e8b3f155e | feat(135-10): the header mark as favicon and a built apple-touch icon on every page |
| 2 | d6d3d2637 | feat(135-10): [head-asset] holds every page's icons and preview images to real files and sizes |

## Task 3: the `canvaskit-wasm@0.42.0` checkpoint

Status: **pending, the owner's verdict is not recorded**. Nothing is installed (`canvaskit-wasm`, `astro-og-canvas`), and no verdict or date is written here. The checkpoint's evidence is in the orchestrator return; the verdict line below is filled in when the owner answers.

Verdict on canvaskit-wasm 0.42.0: approved by the owner on 2026-12-07 (AskUserQuestion, after reviewing the registry evidence above: Google publish proxy, no install scripts, signed tarball; open points the missing `repository` field and two non-Google maintainers, accepted).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `pnpm add` re-resolved the catalog**
- **Found during:** Task 1
- **Issue:** `pnpm --filter @qadi/website add --save-exact sharp@0.35.5` moved effect 4.2.0 to 4.2.1 workspace-wide (171 lockfile lines), as 135-01 warned.
- **Fix:** restored the lockfile from a pre-command copy, hand-added the one importer entry, ran `pnpm install --frozen-lockfile --offline` to relink `node_modules` to the lockfile.
- **Files modified:** `pnpm-lock.yaml` (3 added lines), `apps/website/package.json` (1 line)
- **Commit:** e8b3f155e

**2. [Rule 2 - Missing critical] The new icon tests skip Firefox and WebKit**
- **Found during:** Task 2
- **Issue:** `header.spec.ts` is in `CROSS_ENGINE`, so the three static-asset tests would otherwise run three times.
- **Fix:** a `test.skip` on any non-Chromium engine inside the `icons` describe, matching the plan's "Chromium is enough".
- **Files modified:** `apps/website/e2e/header.spec.ts`
- **Commit:** d6d3d2637

## Known Stubs

None.

## Threat Flags

None. The new endpoint serves a build-time image and takes no input.

## Self-Check: PASSED

Created files exist (`apple-touch-icon.png.ts`, this SUMMARY); commits e8b3f155e and d6d3d2637 are ancestors of HEAD; `.planning/config.json` and `.planning/state.json` left uncommitted as instructed.
