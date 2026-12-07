---
phase: QD-135-site-ux
reviewed: 2026-12-07T18:00:00Z
depth: standard
iteration: 2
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

**Reviewed:** 2026-12-07 (iteration 2, after fix iteration 1)
**Depth:** standard
**Files Reviewed:** 68 in scope (diff `ca174c22c..HEAD`, `.planning/` and the lockfile excluded). This iteration re-read the
seven files the fixes touched: `SiteNav.astro`, `HeaderSearch.astro`, `HeadMeta.astro`, `SitePage.astro`,
`e2e/header.spec.ts`, `scripts/lib/website-build-warnings.mjs` and `scripts/lib/website-head.mjs`. The Info findings on
the other files are carried forward unchanged.
**Status:** issues_found

## Summary

I read each fix commit (fe06054d0, b83611b60, c0db54100, 1123f932a, 4d38ccd26, 6e4d37c37) and its specs. Then I
measured the behaviour on the current `apps/website/dist`, which was built at 17:22 after the last source fix. It was
served by a throwaway static server on port 4417 and driven by Playwright in Chromium, Firefox and WebKit. The script is
`/private/tmp/claude-502/s/093317744701/scratchpad/rev/iter2.mjs`. The server was stopped afterwards, nothing in the
repository was changed, and ports 4321 and 4329 were not touched.

All six iteration-1 findings hold in all three engines. The `#search` fix (WR-02) holds only while `SiteNav`'s module
has already arrived when `HeaderSearch`'s `setTimeout(0)` fires. If the network delivers `SiteNav`'s chunk later, the
fragment is dropped and nothing opens (WR-06). The forced close from WR-01 also leaves focus on `body` (IN-09).

### Iteration-1 findings and their resolution

| Id | Title | Resolution | Evidence (this iteration) |
| -- | ----- | ---------- | ------------------------- |
| CR-01 | The 404's mobile menu panel is clipped to a 40 px strip inside the docs header, and the page behind it is not inert | **Resolved** (fe06054d0) | At 390x844 the panel's box runs from 68 to 844 in all three engines. The inert set is exactly `a.sl-skip-link` and `div.main-frame`. After Esc, and after widening to 1000 px with the menu open, 0 elements are inert and `html` has lost `nav-menu-open`, so the inert set is restored on both close paths. The standalone shell's ancestor walk still inerts `body`'s other children, as before. |
| WR-01 | Narrowing the window with the search dialog open leaves an inert page with no visible dialog | **Resolved** (b83611b60) | Opened at 844x390 and resized to 390x844: on `/features/` (covered by the spec) and on `/404.html` (not in the spec), `dialog.open` is false and `body[data-search-modal-open]` is cleared, in all three engines. Widening with the menu and the dialog both open closes the menu, keeps the dialog drawn in the bar and restores inert. Focus after the forced close: see IN-09. |
| WR-02 | The search retry reloads a phone-width page into a closed menu with no dialog | **Resolved, with a timing dependency** (c0db54100) | At 390x844, `/features/#search` and `/404.html#search` open the menu and a drawn dialog (frame 842 px) and drop the fragment. `/docs/#search` opens the dialog without a toggle. The probe reloads only while the dialog is open. The `setTimeout(0)` ordering is not guaranteed: WR-06. |
| WR-03 | `[build-warning]` cannot see a tagless Astro warning | **Resolved** (1123f932a) | `runBuildWarningSelfCheck()` returns `[]` with the two new tagless cases. `warningsOf("… [WARN] [vite] x")` still reads the tag. A bare `[WARN]` with no message swallows the next line, but it is still reported as not allowed, so it fails closed. |
| WR-04 | The DoD says `[arabic-wordmark]` holds weight 500; the gate does not check a weight | **Resolved** (4d38ccd26) | `runArabicWordmarkSelfCheck()` returns `[]`. `ArabicWordmark.astro`'s `.wordmark-ar` rule carries `font-weight: 500`. A later overriding rule would still pass, the same limit the family and spacing checks always had. |
| WR-05 | Without script, the 404 under 45rem shows a dead hamburger and no header links | **Resolved** (6e4d37c37) | With JavaScript off at 390x844: on `/404.html` the toggle is hidden, the links span 80 to 176 and the header ends at 189, above the `h1` at 213. `/features/` and `/playground/` keep the wrapped row (header to 180, `h1` at 246). `/docs/` has no toggle and is unaffected. The playground's CSP is `style-src 'self' 'unsafe-inline'`, so the moved `<style>` still applies there. |

Necessity was not assessed: the necessity reference lives under the other checkout, which this review may not read.
So `necessity:` is omitted.

## Warnings

### WR-06: `#search` on a phone-width page relies on `setTimeout(0)` running after `SiteNav`'s module, which a late chunk breaks

**File:** `apps/website/src/components/HeaderSearch.astro:118-125`

**Issue:** The WR-02 fix clicks `.nav-toggle` from a `setTimeout(0)` queued inside `customElements.whenDefined(...).then`.
The comment says it "waits until every module has run". It does not:

- The build emits `HeaderSearch` and `SiteNav` as separate external module scripts, in that order (`dist/404.html`,
  `dist/features/index.html`).
- Deferred module scripts run in order. Between two of them the browser spins the event loop until the next one is
  fetched, so a queued timer can fire first.
- When it does, the toggle has no listener yet. The click opens nothing, `drawn()` stays false, the dialog does not
  open, and `history.replaceState` still drops the fragment.

**Measured:** in all three engines, with `SiteNav`'s chunk delayed by 800 ms through `page.route`, `/features/#search`
at 390x844 ended with `{"open":false,"hash":"","menu":"false"}`. Without the delay, the same load opens the menu and
the dialog.

The retry reload usually hits a warm cache, which is why the specs pass. A cold `#search` link on a slow mobile
connection, or a cache eviction, falls back to the pre-fix behaviour without any sign of it. No spec delays the chunk,
so nothing would notice.

**Fix:** Run the step once every deferred module has run. `DOMContentLoaded` and `load` both fire after that, so wait
for `load`:
```ts
if (location.hash === "#search") {
  const openFromFragment = () => {
    if (!drawn()) document.querySelector<HTMLButtonElement>(".nav-toggle")?.click();
    if (drawn()) button.click();
    history.replaceState(null, "", location.pathname + location.search);
  };
  if (document.readyState === "complete") openFromFragment();
  else window.addEventListener("load", openFromFragment, { once: true });
}
```
Correct the comment to match. Add a spec that delays `**/_astro/SiteNav.astro_astro_type_script*` by about 800 ms on
`/features/#search` at 390 px and expects the dialog open and the menu expanded.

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

**Issue:** Unchanged by the fix, which only added the `dialog.open` condition. Only `pagefind-entry.json` is probed. If
`pagefind.js`, the WASM or a fragment fails, no error line or retry is offered.

**Fix:** Acceptable as a recorded limit. Optionally probe `pagefind.js` as well.

### IN-05: The site origin is written in four places

**File:** `apps/website/src/data/og-card.js:15`; `scripts/lib/website-head.mjs:364`; `scripts/lib/website-links.mjs:199`;
`apps/website/astro.config.mjs:18`

**Issue:** Unchanged. Only the line numbers moved. Four files each spell `https://qadi.dev`.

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

**Issue:** New. WR-01's `matchMedia` listener calls `dialog.close()`. The existing `close` handler then calls
`button.focus()`, but the trigger now sits in the closed menu panel and has no box, so the call does nothing. Measured
after a 844x390 → 390x844 resize on `/404.html`: `document.activeElement` is `BODY` in Chromium, Firefox and WebKit.
A keyboard or switch user loses their place. Their next Tab starts from the top of the document, not from the header.

**Fix:** In the narrowing handler, after `dialog.close()`, move focus to the menu's toggle:
`document.querySelector<HTMLButtonElement>(".nav-toggle")?.focus()`.

---

_Reviewed: 2026-12-07T18:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## REVIEW COMPLETE

Critical 0, Warning 1, Info 9, Total 10.
