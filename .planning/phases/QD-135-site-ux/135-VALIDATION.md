---
phase: "135"
slug: "site-ux"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-07"
---

# Phase 135 — Validation Strategy

> Reconstructed from the thirteen PLAN/SUMMARY pairs, 135-CONTEXT, 135-UI-SPEC, 135-RESEARCH "Validation Architecture", the
> code review and its four fix iterations (135-REVIEW-FIX.md), validate-phase state B. Suites: vitest over `apps/website/test`,
> Playwright over `apps/website/e2e` against `astro preview` of the build (Chromium and a Chromium editor project run
> everything; Firefox and WebKit run the cross-engine set `CROSS_ENGINE`: wordmark, header, rail, hero-code, landing-motion,
> landing-budget), and the claims, links and build gates' planted self-checks.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest, Playwright 1.65.0 (Chromium, Firefox 159, WebKit 27.2), planted self-checks in `scripts/lib/website-head.mjs`, `website-links.mjs`, `website-build-warnings.mjs` |
| **Config files** | `apps/website/vitest.config.ts`, `apps/website/playwright.config.ts` (port 4329) |
| **Quick run** | `pnpm --filter @qadi/website exec vitest run`; `node scripts/check-website-claims.mjs`; `node scripts/check-website-links.mjs`; `node scripts/check-website-build.mjs --explain` (self-check only) |
| **Single spec** | `pnpm exec playwright test e2e/<spec>.spec.ts --project=<chromium\|firefox\|webkit>` from `apps/website`, against an existing `dist/` |
| **Full suite** | `pnpm website` (typecheck, vitest, build with `[build-warning]`, all Playwright projects), then the two gates; phase gate `pnpm check:pr` |

## Per-Requirement Verification Map

| Req / Decision | Behavior | Test Type | Automated Command | Status |
|----------------|----------|-----------|-------------------|--------|
| SUX-01, D-08, D-08a | one exported width list (15 widths plus 1280x560) every width spec iterates | e2e | `e2e/fixtures.ts` `WIDTHS`; used by rail, hero-code, header | green |
| SUX-01, D-09 | rail disjoint from every `main` content box at each matrix width where it shows; label disjoint with each dot focused; boundary 959 / 960 / 961; label only from 118rem; a planted always-on label is reported | e2e x3 | `e2e/rail.spec.ts` (5 tests) | green |
| SUX-02, D-10 | every hero line one row, region scrolls inside itself, `scrollWidth == innerWidth` over the matrix; tab order reaches the code region | e2e x3 | `e2e/hero-code.spec.ts` | green |
| SUX-02, D-11 | every token of every line clears 4.5:1 in each walkthrough step and the reduced-motion start | e2e x3 | `e2e/hero-code.spec.ts` (2 contrast tests) | green |
| SUX-03, D-12 | two regions pause and resume (mouse, Space, Enter), start paused under reduced motion, reduced motion turned on mid-page pauses both, no infinite animation | e2e x3 | `e2e/landing-motion.spec.ts`; `[landing-budget]` | green |
| SUX-03, D-06 | height under 7,650 / 13,200 px with the self-hosted faces in three engines; ceilings never raised; second dated record with margin | e2e x3 + unit | `e2e/landing-budget.spec.ts`; `test/landing-budget.test.ts` ("the self-hosted record") | green |
| SUX-04, D-02, D-03 | face loaded, `lang="ar"`, spacing 0 or normal, joined width against the ZWNJ control (0.736) on landing, docs, blog, compliance, compare, 404; ink box inside the brand link (E6) | e2e x3 | `e2e/wordmark.spec.ts` (12 passed in the plan run) | green |
| SUX-04, D-03 gate | `[arabic-wordmark]`: every قاضي in `lang="ar"`, no inline spacing, rule holds family, weight 500 and zero spacing; planted bare, mono-tagged, spaced, weight 500 and 600 | gate self-check | `node scripts/check-website-claims.mjs` (51 pages, 8 stylesheets) | green |
| SUX-04, FACT-06 last clause, D-04 | DESIGN.md and PRODUCT.md record the Plex Sans Arabic exception, self-hosted faces, and drop the Google Fonts and "header not reworked" lines | unit | `test/design-record.test.ts` (added, 3 tests) | green (added) |
| SUX-04/05, D-01 | no brand face named in a declaration, no Google Fonts host in source | unit | `test/font-sources.test.ts` | green |
| D-01 | no request leaves the preview origin in any spec | e2e fixture | `ownOrigin` in `e2e/fixtures.ts`, every run | green (HTTP(S) only, stated in its comment) |
| D-15a | playground CSP admits `'self'` fonts, no `wasm-unsafe-eval`, no `unsafe-eval`, no inline script, CSP meta first in head | e2e + unit | `e2e/csp.spec.ts` | green |
| SUX-05, D-13, D-14 | one link list in order, active link by path, frozen, title and facts registries | unit | `test/site-nav.test.ts` | green |
| SUX-05, D-14, D-16 | same labels, hrefs, order, brand to `/`, skip link into `main` on landing, docs, blog, compliance, compare, playground; one row with no overlap at every matrix width; 44 px targets at 360 and 1440; no JS fallback; classic scrollbar | e2e x3 | `e2e/header.spec.ts` | green |
| SUX-05, D-16 | the blog's body, h1, h2, code resolve to loaded brand faces; post, index and 360 px fit | e2e x3 | `e2e/header.spec.ts` (blog tests) | green |
| SUX-05, D-16 | docs menu and 404 menu end with the one list and GitHub; 404 menu panel to the viewport bottom with the page inert (CR-01) | e2e x3 | `e2e/header.spec.ts` | green |
| SUX-05, D-15 | Search opens by click, Control+K and `#search`, finds a page, Esc returns focus; error line and retry; long title wraps at 360 and 1440; same dialog look on landing, standalone and docs (WR-01, WR-02, WR-06, WR-07, WR-08, IN-09, IN-10) | e2e x3 | `e2e/header.spec.ts` | green |
| SUX-05, D-15 | `data-pagefind-body` on `main` exactly where the registry indexes the page; landing, playground, blog index and 404 stay out | e2e (Chromium) | `e2e/header.spec.ts` "the search index's scope" (added, 10 tests) | green (added) |
| SUX-05, D-15a | on `/playground/` Search is a link to `/docs/#search`, with no dialog | e2e + unit | `e2e/header.spec.ts`; `test/site-nav.test.ts` | green |
| SUX-05, D-16 gate | `[site-header]`: list equals the exported list, brand `/`, a search control; planted missing, reordered, docs-only brand | gate self-check | `node scripts/check-website-claims.mjs` | green |
| D-15 gate | `/docs/#search` accepted only where a search control exists | gate self-check | `node scripts/check-website-links.mjs` | green |
| SUX-06, D-17 | `/favicon.svg` and `/apple-touch-icon.png` answer 200, linked on landing and docs, no `/favicon.ico` request | e2e | `e2e/header.spec.ts` "icons" | green |
| SUX-06, D-17, D-19 | `[head-asset]`: og, twitter, icon, apple-touch paths resolve in `dist/`; PNG 1200x630 and 180x180; every icon an SVG; planted missing, wrong size, relative URL, non-SVG icon | gate self-check | `node scripts/check-website-links.mjs` (12 planted cases) | green |
| SUX-06, D-18, D-19 | `[og-meta]`: og:title, url, image, `summary_large_image`, absolute `https://qadi.dev` URLs, card title with no digit; the origin written once | gate + unit | `node scripts/check-website-claims.mjs`; `test/og-card.test.ts` | green |
| SUX-06, D-20 | 404 entry says Page not found with three actions, carries the one header; 360 px wrap and 44 px targets (E13); the sidebar-reach rule exempts the built 404 (planted) | e2e + gate self-check | `e2e/header.spec.ts` "the 404"; `node scripts/check-website-links.mjs` | green |
| SUX-06, D-20 | no `[WARN]` outside the allow-list, tagless and mid-line warnings seen; build output captured per stream | gate self-check | `node scripts/check-website-build.mjs --explain` (10 planted cases); full run inside `pnpm website` | green |
| D-07 | firefox and webkit `testMatch` equals the named set, anchored; editor project ignores the new specs | unit | `test/playwright-config.test.ts` | green |
| D-22 | DoD rows 26, 30, 31 amended, Rev 1.36, CCR-QD-556 | gate | `node scripts/check-dod-table.mjs` | green |
| D-05 | real Safari (macOS, iOS) and real Firefox: joined wordmark, header, Search, motion | UAT | `135-UAT.md` test 1 (absorbs 134-UAT test 1) | manual-only, blocks nothing |
| D-01a | new dependencies exact-pinned at least 14 days old, lockfile diff, install scripts | process record | plan SUMMARY (135-01, 135-10) | manual-only (point-in-time install review) |
| D-21 | plan order | process | plan sequence | not testable |

## UI-SPEC backstop rows

| Row | Statement | Proof |
|-----|-----------|-------|
| E1 overflow | header one row, no overlap, no sideways scroll at every matrix width in three engines | `e2e/header.spec.ts` "holds one row with no overlap at every matrix width" and the classic-scrollbar spec (Chromium) |
| E2 overflow | at 360x640 the open menu scrolls inside itself, page behind does not, every row reachable | `e2e/header.spec.ts` (360x640 and 360x320) |
| E4 long-text | a long result title wraps inside the dialog at 360 and 1440 | `e2e/header.spec.ts` (2 tests) |
| E6 overflow | the Arabic run's ink box is inside the brand link on each page type | `e2e/wordmark.spec.ts` |
| E7 overflow | rail and label disjoint from `main` content in three engines | `e2e/rail.spec.ts` |
| E8 overflow | every hero line one row, `scrollWidth == innerWidth` | `e2e/hero-code.spec.ts` |
| E10 long-text | a blog post fits the column at 360 px | `e2e/header.spec.ts` "a blog post at 360px" |
| E11 error | og and twitter images resolve to a 1200x630 PNG, card text has no digit | `[head-asset]`, `[og-meta]`, `test/og-card.test.ts` |
| E13 overflow | the 404's three actions wrap at 360 with 44 px targets | `e2e/header.spec.ts` "the 404 at 360px" |

## Requirement coverage

| Requirement | Status | Persistent check |
|-------------|--------|------------------|
| SUX-01 | COVERED | `rail.spec.ts` (3 engines) |
| SUX-02 | COVERED | `hero-code.spec.ts` (3 engines) |
| SUX-03 | COVERED | `landing-motion.spec.ts`, `landing-budget.spec.ts`, `landing-budget.test.ts`, `[landing-budget]` |
| SUX-04 | COVERED (real Safari and Firefox manual-only) | `wordmark.spec.ts`, `[arabic-wordmark]`, `design-record.test.ts` |
| SUX-05 | COVERED | `header.spec.ts`, `site-nav.test.ts`, `[site-header]`, `csp.spec.ts` |
| SUX-06 | COVERED | `[head-asset]`, `[og-meta]`, `[build-warning]`, `og-card.test.ts`, `header.spec.ts` |
| FACT-06 last clause | COVERED | `design-record.test.ts` |

## Validation Audit (2026-12-07)

| Metric | Count |
|--------|-------|
| Requirements and decisions mapped | 6 SUX, FACT-06 clause, D-01 to D-22 (testable ones), 9 backstop rows |
| MISSING at discovery | 2 |
| Tests added | 2 files, commit cdd5fa29b: `test/design-record.test.ts` (3 tests), `e2e/header.spec.ts` "the search index's scope" (10 tests) |
| Escalated | 0 |
| Manual-only | D-05 real-browser UAT; D-01a install-time dependency review |

The two gaps: D-15's rendered `data-pagefind-body` (only the registry that feeds it was tested) and D-04 / FACT-06's prose
record in DESIGN.md and PRODUCT.md (no check read it).

Last observed results. This audit ran: `vitest run test/design-record.test.ts` 3 passed; Playwright Chromium
`header.spec.ts -g "search index"` 10 passed against the existing `dist/`; `tsc --noEmit -p .` exit 0. Not shown to fail by
mutation (implementation read-only): the search-index test fails on any page where the attribute and the registry disagree,
and the design test fails on removing the exception or restoring a Google Fonts line, by reasoning only. Not re-run by this
audit, last result from 135-REVIEW-FIX.md (iteration 4, fresh build): Playwright all four projects 808 passed, 10 skipped,
0 failed; website vitest 346 passed in 20 files; claims and links gates exit 0 (51 pages, 4046 internal links); `astro check`
0 errors. `chromium-editor share.spec.ts` "invalid base64url" is a known load flake (passes alone). The pre-existing
skips are Chromium-only specs in the other engines.

Caveats: the own-origin fixture sees HTTP(S) requests only (WebSockets and preconnect hints are outside it, stated in its
comment); IN-04 (search probe checks one file) is a recorded accepted limit.

## Validation Sign-Off

- [x] Every requirement and testable decision has an automated command or is classified manual-only
- [x] No three consecutive tasks without automated verify
- [x] Wave 0 gaps closed
- [x] No watch-mode flags
- [x] `nyquist_compliant: true`
