---
phase: QD-135-site-ux
plan: 01
subsystem: website
status: complete
tags: [fonts, astro-fonts-api, csp, e2e, landing, hero-code]
requires: []
provides:
  - brand faces served from the site's own origin (Fonts API, local provider, @fontsource 5.3.0)
  - Starlight Head override carrying the same faces
  - playground CSP with font-src 'self' and no third-party hosts
  - own-origin e2e fixture (recordForeignRequests) and a font-source guard test
  - hero code as a labelled, focusable, non-wrapping scroll region
affects: [135-02, 135-03, 135-04, 135-08, 135-09]
tech-stack:
  added: ["@fontsource/marcellus 5.3.0", "@fontsource/ibm-plex-sans 5.3.0", "@fontsource/ibm-plex-mono 5.3.0", "@fontsource/ibm-plex-sans-arabic 5.3.0"]
  patterns: ["CSS reads brand faces through Fonts API variables, never by name"]
key-files:
  created:
    - apps/website/src/components/Head.astro
    - apps/website/test/font-sources.test.ts
  modified:
    - apps/website/package.json
    - pnpm-lock.yaml
    - apps/website/astro.config.mjs
    - apps/website/src/components/HeadFonts.astro
    - apps/website/src/components/SiteNav.astro
    - apps/website/src/components/landing/Hero.astro
    - apps/website/src/styles/starlight.css
    - apps/website/src/styles/pages.css
    - apps/website/src/styles/landing.css
    - apps/website/src/pages/index.astro
    - apps/website/src/pages/compliance.astro
    - apps/website/src/pages/playground.astro
    - apps/website/src/pages/blog/[...slug].astro
    - apps/website/e2e/csp.spec.ts
    - apps/website/e2e/fixtures.ts
    - apps/website/e2e/cold-start.spec.ts
    - apps/website/e2e/landing-budget.spec.ts
decisions:
  - "Own-origin fixture records with context.on('request') and never intercepts, so the cold-start timing stays honest"
  - "HeadFonts.astro keeps its name here; plan 04 moves its lines into the shared head helper"
  - "Lockfile kept to the four font packages only (see Deviations)"
metrics:
  tasks: 3
  commits: 3
  plan_head_before: ca174c22ccc6d8fa39599ea10c8f9cc60a6f67e0
  plan_head_after: ceeaee6fe37cb21f70db538413a8bb40f02b7f01
actuals:
  tokens: 40000
  tasks: 3
  commits: 3
commits: 3
plan_head_before: ca174c22ccc6d8fa39599ea10c8f9cc60a6f67e0
plan_head_after: ceeaee6fe37cb21f70db538413a8bb40f02b7f01
completed: 2026-12-07
---

# Phase 135 Plan 01: Self-hosted faces, real-font heights, scrolling hero code Summary

Every brand face now comes from the site's own origin through Astro's Fonts API (local provider, exact-pinned `@fontsource` 5.3.0), the playground's CSP lost its third-party hosts and handler hash and gained only `font-src 'self'`, the suite fails any spec that requests another host, and the hero code scrolls inside a labelled region instead of wrapping.

## Packages

| Package | Pin | Published | Install script |
|---------|-----|-----------|----------------|
| `@fontsource/marcellus` | 5.3.0 | 2026-07-19T03:41:44Z | none (`npm view @5.3.0 scripts` printed nothing) |
| `@fontsource/ibm-plex-sans` | 5.3.0 | 2026-07-19T03:39:58Z | none |
| `@fontsource/ibm-plex-mono` | 5.3.0 | 2026-07-19T03:39:57Z | none |
| `@fontsource/ibm-plex-sans-arabic` | 5.3.0 | 2026-07-19T03:39:58Z | none |

All four are older than 2026-11-23 (D-01a). Lockfile: `pnpm-lock.yaml` +32 lines, exactly four importer entries, four `packages:` entries and four empty `snapshots:` entries; no transitive packages (they have no dependencies). `pnpm install --frozen-lockfile --offline` passes on it.

## Landing height (scrollHeight, px, built page, `fonts.ready` + 1,500 ms; WebKit with `::-webkit-scrollbar{display:none}`)

| Engine | 1440x900 before | 1440x900 after | 390x844 before | 390x844 after |
|--------|-----------------|----------------|----------------|----------------|
| Chromium 158.0.8127.18 | 7,509 | 7,511 | 13,255 | **13,160** |
| Firefox 159.0 | 7,572 | 7,574 | 13,334 | 13,238 |
| WebKit 27.2 | 7,509 | 7,511 | 13,404 | 13,228 |

"Before" is the self-hosted faces with the wrapping hero code; "after" is the scrolling hero code. Ceilings 7,650 / 13,200 unchanged. Chromium at 390 is 40 px under; Firefox (+38) and WebKit (+28) at 390 are over 13,200 and are outside this plan's Chromium-only spec; plan 09 owns the spacing trim and the three-engine page-length record. The desktop figure rose 2 px (region padding 24 px against the old 22 px). Self-hosted figures match the research's measurements within 1 px for Chromium and Firefox (WebKit before: 13,404 here against 13,323 recorded with the same emulation; the engine is not run-to-run stable to that margin).

## Verification run

- `playwright test --project=chromium` (whole suite, port 4329): 342 passed, 2 skipped (pre-existing skips).
- `vitest run` (apps/website): 18 files, 314 tests passed, including `font-sources.test.ts` (4).
- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints.
- `node scripts/check-website-claims.mjs`: exit 0, all self-checks pass (the planted Google stylesheet controls still judge correctly).
- Acceptance greps: 8 woff2 files in `dist/_astro/fonts/`; 0 files in `dist` name `fonts.googleapis.com` or `fonts.gstatic`; 0 `script-src-attr` in the built playground; `Head:` override present; `aria-label="Code walkthrough: document.ts"` once in `dist/index.html`; `pre-wrap` and `backdrop-filter` gone from `Hero.astro`; `font-family`/`--font-*` literals naming a brand face in `src` (outside content): 0 (baseline 26 per plan).
- Cold-start median 134.8 ms (budget 1,500); the fixture reported no foreign request in any spec.

## Commits

- `ed83bf4b` feat(135-01): self-hosted brand faces through the Fonts API
- `ed69125a` feat(135-01): every brand family reads its variable, and the suite refuses a foreign request
- `ceeaee6f` feat(135-01): the hero code scrolls inside its panel and never wraps

## Deviations from Plan

**1. [Rule 3 - Blocking] Fonts API per-variant `unicodeRange` is an array.** Found during Task 1: `astro build` failed with `font.unicodeRange.join is not a function` on the string form (RESEARCH assumption A1). Fix: `LATIN` is the same range split on commas, and the Arabic variant lists its five code points as an array. Files: `astro.config.mjs`. Commit ed83bf4b.

**2. [Rule 3 - Scope] Lockfile trimmed to the four font packages.** `pnpm add` also re-resolved the `latest` catalog and moved `effect` 4.2.0 to 4.2.1 across the workspace (plus `@types/node` 25.9.5 to 22.20.2 in several snapshots), which is outside D-01a's exact pins and not this plan's change. I restored `pnpm-lock.yaml` from HEAD and re-applied only the font hunks; the frozen-lockfile install passes. The workspace's `effect` catalog bump is left for its owner.

**3. [Plan wording] Playground comment reworded.** The acceptance greps count comment text, so the rewritten CSP comment avoids the literal `font-src 'self'` and eval/wasm source names, keeping those counts at 1 and 0.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. The playground CSP got tighter (third-party style and font hosts and the handler hash removed, `font-src 'self'` added); `csp.spec.ts` pins the exact literal and asserts no `'unsafe-eval'` or `'wasm-unsafe-eval'`.

## Self-Check: PASSED

Created files (`Head.astro`, `font-sources.test.ts`, this summary) exist; commits ed83bf4b, ed69125a and ceeaee6f are on `website`.
