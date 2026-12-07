---
phase: QD-135-site-ux
reviewed: 2026-12-07T16:48:28Z
depth: standard
iteration: 3
files_reviewed: 68
files_reviewed_list:
  - apps/website/DESIGN.md
  - apps/website/PRODUCT.md
  - apps/website/astro.config.mjs
  - apps/website/e2e/cold-start.spec.ts
  - apps/website/e2e/csp.spec.ts
  - apps/website/e2e/fixtures.ts
  - apps/website/e2e/header.spec.ts
  - apps/website/e2e/hero-code.spec.ts
  - apps/website/e2e/landing-budget.spec.ts
  - apps/website/e2e/landing-motion.spec.ts
  - apps/website/e2e/landing.spec.ts
  - apps/website/e2e/nav.spec.ts
  - apps/website/e2e/rail.spec.ts
  - apps/website/e2e/site.spec.ts
  - apps/website/e2e/wordmark.spec.ts
  - apps/website/package.json
  - apps/website/playwright.config.ts
  - apps/website/public/favicon.svg
  - apps/website/scripts/e2e.mjs
  - apps/website/src/components/ArabicWordmark.astro
  - apps/website/src/components/Head.astro
  - apps/website/src/components/HeadFonts.astro
  - apps/website/src/components/HeadMeta.astro
  - apps/website/src/components/Header.astro
  - apps/website/src/components/HeaderSearch.astro
  - apps/website/src/components/MobileMenuFooter.astro
  - apps/website/src/components/Sidebar.astro
  - apps/website/src/components/SiteNav.astro
  - apps/website/src/components/landing/Footer.astro
  - apps/website/src/components/landing/Hero.astro
  - apps/website/src/content.config.ts
  - apps/website/src/content/docs/404.md
  - apps/website/src/content/i18n/en.json
  - apps/website/src/data/landing-budget.js
  - apps/website/src/data/og-card.js
  - apps/website/src/data/site-nav.js
  - apps/website/src/data/site-pages.js
  - apps/website/src/layouts/SitePage.astro
  - apps/website/src/pages/apple-touch-icon.png.ts
  - apps/website/src/pages/blog/[...slug].astro
  - apps/website/src/pages/blog/index.astro
  - apps/website/src/pages/compare.astro
  - apps/website/src/pages/compliance.astro
  - apps/website/src/pages/features.astro
  - apps/website/src/pages/index.astro
  - apps/website/src/pages/models.astro
  - apps/website/src/pages/og/[...route].ts
  - apps/website/src/pages/packages.astro
  - apps/website/src/pages/playground.astro
  - apps/website/src/route-middleware.ts
  - apps/website/src/styles/landing.css
  - apps/website/src/styles/pages.css
  - apps/website/src/styles/site-search.css
  - apps/website/src/styles/starlight.css
  - apps/website/test/font-sources.test.ts
  - apps/website/test/landing-budget.test.ts
  - apps/website/test/og-card.test.ts
  - apps/website/test/playwright-config.test.ts
  - apps/website/test/site-nav.test.ts
  - scripts/check-website-build.mjs
  - scripts/check-website-claims.mjs
  - scripts/check-website-links.mjs
  - scripts/lib/website-build-warnings.mjs
  - scripts/lib/website-head.mjs
  - scripts/lib/website-landing.mjs
  - scripts/lib/website-links.mjs
  - spec/README.md
  - spec/process/definitions-of-done.md
findings:
  critical: 0
  warning: 1
  info: 9
  total: 10
status: issues_found
---

# Phase QD-135: Code Review Report

**Reviewed:** 2026-12-07 (iteration 3, after fix iteration 2)
**Depth:** standard
**Files Reviewed:** 68 in scope (diff `ca174c22c..HEAD`, `.planning/` and the lockfile excluded). This iteration re-read the
two files fix commit efe23ebcf touched: `apps/website/src/components/HeaderSearch.astro` and
`apps/website/e2e/header.spec.ts`. The Info findings on the other files are carried forward unchanged.
**Status:** issues_found

## Summary

I read fix commit efe23ebcf and its spec, "#search with a late menu script at 390px". Then I measured it in Chromium,
Firefox and WebKit.

**Build used.** `apps/website/dist` is timestamped 17:38, five minutes before the fix commit at 17:43. It was not
rebuilt, because it already contains the committed code. The built `HeaderSearch` chunk
(`_astro/HeaderSearch.astro_astro_type_script_index_0_lang.DYQoEPfO.js`) carries the new
`document.readyState===complete ? t() : addEventListener("load", t, {once})` step, which matches the source line for
line. The only later commit, b6b0fe088, touches `.planning/` only.

**How it was measured.** The dist was served by a throwaway static server on port 4417 (`python3 -m http.server`), which
was stopped afterwards. Ports 4321 and 4329 were not touched, and nothing in the repository was changed. The scripts are:

- `/private/tmp/claude-502/s/093317744701/scratchpad/rev/iter3.mjs`: iteration 2's late-chunk case, plus the new cases
  below.
- `/private/tmp/claude-502/s/093317744701/scratchpad/rev/iter3-dcl.mjs`: tries the fix proposed for WR-07 by swapping
  the chunk inside the browser only.

**Result.** WR-06 holds in all three engines, in every ordering I tried. The fix opens the dialog only when `load` fires,
which brings a new problem: `load` waits for every font and image. On a slow link the dialog therefore opens seconds
late, over whatever the reader is doing by then. It reopens even after the reader has opened and dismissed it themselves
(WR-07). The Info findings are unchanged. IN-09 still holds: the fix did not touch the narrowing handler.

**Not a finding.** Setting `location.hash = "#search"` on a page that has already loaded opens nothing, and the fragment
stays in the URL (all three engines). That was true before the fix too. The site has two `#search` links, on `/404.html`
and `/playground/`, and both point to `/docs/#search`, a different document. So no link in the site leads to this case.

Necessity was not assessed: the necessity reference lives under the other checkout, which this review may not read.
So `necessity:` is omitted.

### Prior findings and their resolution

| Id | Title | Resolution | Evidence |
| -- | ----- | ---------- | -------- |
| CR-01 | The 404's mobile menu panel is clipped to a 40 px strip inside the docs header, and the page behind it is not inert | **Resolved** (fe06054d0) | Verified in iteration 2, in all three engines. Not touched by efe23ebcf. |
| WR-01 | Narrowing the window with the search dialog open leaves an inert page with no visible dialog | **Resolved** (b83611b60) | Verified in iteration 2. The `matchMedia` handler is unchanged. Focus after the forced close: IN-09. |
| WR-02 | The search retry reloads a phone-width page into a closed menu with no dialog | **Resolved** (c0db54100, ordering made robust by efe23ebcf) | At 390x844, with the index failing and `SiteNav`'s chunk delayed by 800 ms on the reload, the retry reloads into `{"open":true,"frameH":842,"hash":"","menu":"true"}` in all three engines. |
| WR-03 | `[build-warning]` cannot see a tagless Astro warning | **Resolved** (1123f932a) | Verified in iteration 2. Not touched. |
| WR-04 | The DoD says `[arabic-wordmark]` holds weight 500; the gate does not check a weight | **Resolved** (4d38ccd26) | Verified in iteration 2. Not touched. |
| WR-05 | Without script, the 404 under 45rem shows a dead hamburger and no header links | **Resolved** (6e4d37c37) | Verified in iteration 2. Not touched. |
| WR-06 | `#search` on a phone-width page relies on `setTimeout(0)` running after `SiteNav`'s module, which a late chunk breaks | **Resolved** (efe23ebcf), but the fix brings WR-07 | At 390x844, all three engines ended with the dialog open, a frame of 842 px (844 on `/`), no fragment and the menu expanded, in five orderings: `SiteNav` delayed 800 ms on `/features/#search`, `/404.html#search` and `/#search`; `Search`'s chunk delayed 800 ms; and both delayed (`SiteNav` 800 ms, `Search` 1200 ms). Without a delay, `/features/#search`, `/404.html#search` and `/docs/#search` open at 390 px and at 1280 px (frame 238 px, menu left closed). The new spec waits on `load`, and `toHaveJSProperty` retries, so it is not timing-sensitive. iteration 2 showed the old code fails under the same delay. |

## Warnings

### WR-07: `#search` now waits for every font and image, then opens over whatever the reader has done meanwhile

**File:** `apps/website/src/components/HeaderSearch.astro:118-128`

**Issue:** The step needs only one thing to have happened: `SiteNav`'s module has run and wired the toggle. `load` fires
much later than that, after every subresource has loaded, fonts and images included. Measured with each `.woff2`
response delayed by 2.5 s:

| Page | DOMContentLoaded | Dialog opens |
| ---- | ---------------- | ------------ |
| `/features/#search` | 10–28 ms | 2532–2546 ms |
| `/docs/#search` | 14–45 ms | 2538–2547 ms |

Ranges are across Chromium, Firefox and WebKit. The open is tied to the slowest font or image. If one of them never
finishes, the dialog never opens.

The window between DOMContentLoaded and `load` is also when a reader acts, and the step ignores what they did. In all
three engines, under the same 2.5 s font delay:

- **Dismissed dialog.** A reader at 1280 px who opened Search, then dismissed it with Esc before `load`, ends with the
  dialog open again.
- **Closed menu.** A reader at 390 px who opened and closed the menu before `load` ends with the menu expanded and the
  dialog open.

Before efe23ebcf this window was a single task long. Now it is as long as the page's slowest subresource.

The comment says "waiting for `load` is what makes the toggle's click open the menu". That is not true:
DOMContentLoaded is enough, because every deferred module script runs before it fires. The catch is the existing
`readyState` fallback: it cannot simply become `readyState !== "loading"`, because `readyState` is already
`"interactive"` while deferred modules are still running. That version would reintroduce WR-06.

**Fix:** Wait for DOMContentLoaded, and run the step at once only when the navigation timing says it has already fired:
```ts
if (location.hash === "#search") {
  // Every deferred module, `SiteNav`'s included, runs before DOMContentLoaded; `load` would also wait for fonts and
  // images. `readyState` is already "interactive" while deferred modules run, so it cannot say DCL has passed.
  const openFromFragment = () => {
    if (!drawn()) document.querySelector<HTMLButtonElement>(".nav-toggle")?.click();
    if (drawn()) button.click();
    history.replaceState(null, "", location.pathname + location.search);
  };
  const navigation = performance.getEntriesByType("navigation")[0];
  if (navigation instanceof PerformanceNavigationTiming && navigation.domContentLoadedEventEnd > 0) openFromFragment();
  else document.addEventListener("DOMContentLoaded", openFromFragment, { once: true });
}
```
I tried this variant by swapping the built chunk in the browser (`iter3-dcl.mjs`). In all three engines it passes the
same cases as the current fix:

- `SiteNav` delayed 800 ms, on `/features/#search` and `/404.html#search`;
- `Search` delayed 1200 ms and `SiteNav` 800 ms;
- `/docs/#search` at 390 px;
- `/features/#search` at 1280 px.

Under the 2.5 s font delay, the open moves from about 2530 ms to 28–45 ms, as stamped in Firefox and WebKit. Chromium's
stamp was not recorded, but its dialog was open with `load` at 2551 ms.

If you would rather keep `load`, the second-best fix is to drop the step once the reader has touched the dialog or the
menu. That keeps the delay.

Add a spec beside "#search with a late menu script at 390px". It should delay `**/*.woff2` by about 2.5 s, go to
`/features/#search` with `waitUntil: "domcontentloaded"`, and expect the dialog open within 1 s, so before the fonts
arrive.

## Info

### IN-01: The own-origin fixture is a floor, not a guarantee

**File:** `apps/website/e2e/fixtures.ts:27-43, 101-108`

**Issue:** Unchanged from iteration 1. The fixture misses three kinds of foreign request:

- **Late requests.** It asserts immediately after `use()`, so a request the page issues after the test's last action is
  never observed.
- **WebSockets.** `ws:`/`wss:` are listed but never reported by the `request` event.
- **Hints.** Preconnect and dns-prefetch hints emit no request event.

**Fix:** In teardown, wait for `networkidle` before asserting. Record `page.on("websocket")` too, or drop `ws:`/`wss:`
and say the fixture covers HTTP only.

### IN-02: No project exercises a classic scrollbar

**File:** `apps/website/e2e/fixtures.ts:79-96`

**Issue:** Unchanged. `overlayScrollbars` and the headless engines' overlay bars mean no spec sees the 15–17 px a
classic scrollbar takes. The header's 36 px of slack at 720 px is not pinned.

**Fix:** One Chromium test that forces a 17 px classic bar and re-runs `headerFault` at 720, 800, 960 and 1280.

### IN-03: The build gate mixes two streams and decodes each chunk alone

**File:** `scripts/check-website-build.mjs:156-166`; `scripts/lib/website-build-warnings.mjs:10, 24`

**Issue:** Unchanged. Two problems in how the output is captured:

- **Split characters.** Each chunk is decoded alone with `chunk.toString("utf8")`, so a multi-byte character split
  across two chunks becomes U+FFFD.
- **Interleaving.** stdout and stderr are appended to one string in arrival order.

Both comments still say timestamps are removed. They are only used as a lookahead delimiter.

**Fix:** Give each stream its own `StringDecoder` and buffer, run `warningsOf` over each, and correct the two comments.

### IN-04: The search probe only checks one file

**File:** `apps/website/src/components/HeaderSearch.astro:73-87`

**Issue:** Unchanged. Only `pagefind-entry.json` is probed. If `pagefind.js`, the WASM or a fragment fails, no error
line or retry is offered.

**Fix:** Acceptable as a recorded limit. Optionally probe `pagefind.js` as well.

### IN-05: The site origin is written in four places

**File:** `apps/website/src/data/og-card.js:15`; `scripts/lib/website-head.mjs:364`; `scripts/lib/website-links.mjs:199`;
`apps/website/astro.config.mjs:18`

**Issue:** Unchanged. Four files each spell `https://qadi.dev`.

**Fix:** Export `ORIGIN` from `og-card.js`, import it in both gates, and pin `ORIGIN === config.site` in
`og-card.test.ts`.

### IN-06: `[head-asset]` checks an icon's type only when its href ends in `.svg`

**File:** `scripts/lib/website-links.mjs:265, 280-281`

**Issue:** Unchanged. A second `rel=icon` that names an existing non-SVG file passes with only an existence check.

**Fix:** Require every `rel=icon` to be an SVG, or check its type by its extension.

### IN-07: `font-sources.test.ts` cannot see three declaration forms

**File:** `apps/website/test/font-sources.test.ts:9`

**Issue:** Unchanged. `LITERAL_FAMILY` misses the `font:` shorthand, an SVG `font-family=` attribute and a JS
`fontFamily:` value. None exists in `src/` today.

**Fix:** Widen the pattern to `(?:font-family|font|fontFamily|--font-[a-z-]+)\s*[:=]` and plant the three forms.

### IN-08: A nested blog id fails the build with a misleading message

**File:** `apps/website/src/data/site-pages.js:36, 46-51`

**Issue:** Unchanged. A post id with a slash throws "no facts are registered", which names the wrong cause.

**Fix:** Accept `/^\/blog\/.+\/$/`, or throw a message that names the nested id.

### IN-09: The dialog's forced close on narrowing leaves focus on `body`

**File:** `apps/website/src/components/HeaderSearch.astro:112, 115-117`

**Issue:** Unchanged; efe23ebcf did not touch these lines. WR-01's `matchMedia` listener calls `dialog.close()`. The
`close` handler then calls `button.focus()`, but the trigger now sits in the closed menu panel and has no box, so the
call does nothing. In iteration 2, after a 844x390 → 390x844 resize on `/404.html`, `document.activeElement` was `BODY`
in Chromium, Firefox and WebKit. A keyboard or switch user loses their place: their next Tab starts from the top of the
document, not from the header.

**Fix:** In the narrowing handler, after `dialog.close()`, move focus to the menu's toggle:
`document.querySelector<HTMLButtonElement>(".nav-toggle")?.focus()`.

---

_Reviewed: 2026-12-07T16:48:28Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## REVIEW COMPLETE

Critical 0, Warning 1, Info 9, Total 10.
