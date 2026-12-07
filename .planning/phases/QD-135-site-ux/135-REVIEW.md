---
phase: QD-135-site-ux
reviewed: 2026-12-07T00:00:00Z
depth: standard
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
  critical: 1
  warning: 5
  info: 8
  total: 14
status: issues_found
---

# Phase QD-135: Code Review Report

**Reviewed:** 2026-12-07
**Depth:** standard
**Files Reviewed:** 68 (diff `ca174c22c..HEAD`, `.planning/` and the lockfile excluded)
**Status:** issues_found

## Summary

Read every file in scope against its diff, then checked the risky behaviours in a real browser. The checks ran a
throwaway Playwright script against the existing `apps/website/dist`, served on a temporary port (4399, not the
owner's 4321). The scripts are in the scratchpad and nothing in the repository was changed.

**Verified sound (no finding):**

- **Playground CSP:** the shipped policy has no `'unsafe-eval'` or `'wasm-unsafe-eval'`. Built
  `dist/playground/index.html` holds no inline script and no `on*=` attribute. The CSP `<meta>` comes right after the
  charset and before every `<link>`, `<style>` and `<script>`. The page renders no `<site-search>`, only the link.
- **og route:** `getSlug` is explicit, and the digit fallback sends a page to `/og/index.png` with the site title in its
  alt. Every URL is absolute on `https://qadi.dev/`, and duplicate keys throw. The rendered card (`dist/og/compare.png`)
  shows Marcellus and the joined Arabic, so the `IBM Plex Sans Arabic Medium` family name resolves.
- **Planted self-checks:** for `[site-header]`, `[og-meta]`, `[arabic-wordmark]`, `[head-asset]` and the links
  `#search` rows, each planted case is on the right side of its rule. Each table holds controls, and each runs before
  the stated skip. The one gap is in `[build-warning]` (WR-03).
- **The rail's 0.05 px tolerance:** it is safe. The planted label overlaps by about 220 px. A NaN box (a
  pseudo-element width read as `auto`) would pass silently, but the per-engine planted test would catch it.
- **The `#search` reload:** it cannot loop. A reload happens only when a user opens the dialog while our error line is
  shown, and the reloaded page starts with no line.
- **Fonts:** no hard-coded brand family remains in `src/` outside the content collection. Every face goes through its
  `--font-*` variable. The fallbacks inside `var(--sl-font-mono, 'IBM Plex Mono', …)` in the docs' inline SVGs are
  unreachable, because Starlight always defines the variable.
- **WebKit Option+Tab:** the Option+Tab and wheel substitutes are recorded deviations, with real Safari left as the
  UAT item.

**Key concerns:**

1. **The 404's mobile menu is broken (CR-01).** It opens as a 40 px strip with the links clipped, the page behind it
   stays interactive, and the page cannot scroll. The spec meant to cover it passes anyway.
2. **The search dialog can be left open but not drawn (WR-01).** Narrowing the window, for example turning a phone
   from landscape to portrait, leaves the page inert with nothing on screen.
3. **Search recovery on a phone (WR-02).** Retrying after a failed index reload does not reopen the dialog.
4. **The build-warning gate misses Astro's tagless warnings (WR-03).**

Necessity was not assessed: the necessity reference lives under the other checkout, which this review may not read.
So `necessity:` is omitted.

## Critical Issues

### CR-01: The 404's mobile menu panel is clipped to a 40 px strip inside the docs header, and the page behind it is not inert

**File:** `apps/website/src/components/SiteNav.astro:271-289, 369`; `apps/website/src/styles/starlight.css:157-160`;
`apps/website/src/components/Header.astro:29`; `apps/website/e2e/header.spec.ts:320-328`

**Issue:** The 404 is a Starlight splash with no sidebar, so `Header.astro` renders the standalone hamburger and panel
there (`mobileToggle={!hasSidebar}`).

1. **The panel is clipped.** Plan 07's deviation 1 fixed the backdrop-filter containing-block trap only for
   `.site-nav:has(.nav-links.nav-open)`. On the 404 the panel's ancestor is Starlight's `header.header`, which carries
   `backdrop-filter: blur(16px) saturate(1.3)` (`starlight.css:159`), so the fixed panel's `inset: 68px 0 0 0`
   resolves inside the 69 px header. Measured at 390x844, the panel's box is top 68 to bottom 108 in Chromium,
   Firefox and WebKit. A hit test at the "Playground" row returns `DIV.sl-flex` (page content), not the link. The
   screenshot shows "Home" peeking out and the 404's own content behind it.
2. **The page behind it stays interactive.** `open()` inerts `document.body.children` that do not contain the toggle.
   On the Starlight shell those are only `a.sl-skip-link` and `div.page`, and `div.page` holds both the header and
   `main-frame`. So nothing is inerted, and Tab runs from GitHub into the three 404 actions.
3. **The page cannot scroll.** `html.nav-menu-open { overflow: hidden }` still applies, so the page is locked while
   the links are unreachable.
4. **The spec passes anyway.** "an unknown path's 404 has a hamburger that opens the list" uses `toBeVisible()`, which
   treats an overflow-clipped element as visible. DESIGN.md's "Every link is reachable at every width" and D-16's
   "the 404 takes the standalone hamburger and panel" both fail at under 45rem.

**Fix:**
```css
/* SiteNav.astro, next to the existing rule */
:global(header.header:has(.nav-links.nav-open)) {
  backdrop-filter: none;
  background: oklch(0.17 0.014 260);
}
```
```ts
// SiteNav.astro open(): inert the siblings along the header's ancestor chain, not body's children
const host = toggle.closest("header") ?? toggle;
inerted = [];
for (let node: Element = host; node.parentElement !== null && node !== document.body; node = node.parentElement) {
  for (const sibling of node.parentElement.children) {
    if (sibling !== node && sibling instanceof HTMLElement && !sibling.inert) inerted.push(sibling);
  }
}
for (const el of inerted) el.inert = true;
```
In the 404 spec, assert that the panel's bottom equals the viewport height and that
`elementFromPoint` at the Playground row returns the link. Also assert `.main-frame` is inert, as the `/features/`
test does for `main`.

## Warnings

### WR-01: Narrowing the window with the search dialog open leaves an inert page with no visible dialog

**File:** `apps/website/src/components/HeaderSearch.astro:98-117`; `apps/website/src/components/SiteNav.astro:390-392`

**Issue:** The plan 06 guard only stops the dialog *opening* while the trigger has no box. If the dialog is already open
when the viewport crosses below 45rem, the trigger's ancestor `.nav-links` becomes `display: none`. Measured at
844x390, then resized to 390x844 (a phone turned to portrait): `dialog.open === true`, its box and its frame are 0x0,
and every point hit-tests to the inert page. In Chromium and WebKit the page shows with nothing on top of it and nothing
responds. The capturing guard then also swallows Control+K, because `drawn()` is false. A touch user with no Esc key is
stuck until they reload. This is the same undrawn modal that plan 06's deviation 1 set out to prevent.

**Fix:** In `HeaderSearch`, close the dialog when the trigger loses its box:
```ts
const narrow = window.matchMedia("not all and (min-width: 45rem)");
narrow.addEventListener("change", () => {
  if (dialog?.open && !drawn()) dialog.close();
});
```
Alternatively, open the menu panel so the trigger is drawn again. Add a spec: open at 844x390, resize to 390x844, and
expect the dialog closed (or drawn) and the page not inert.

### WR-02: The search retry reloads a phone-width page into a closed menu with no dialog

**File:** `apps/website/src/components/HeaderSearch.astro:82-85, 113-116`

**Issue:** The recovery path sets `#search` and reloads. On a standalone page under 45rem the trigger lives in the
menu panel, which a reload closes, so `drawn()` is false and the fragment is dropped without opening anything. Measured
at 390x844 on `/features/` with `/pagefind/**` aborted, then restored:

1. The error line shows.
2. Esc closes the dialog.
3. Search is tapped again.
4. The page reloads to `hash: ""`, `dialogOpen: false`, `menuOpen: "false"`.

To the reader, tapping Search just reloads the page. The reload also fires when the user closed the dialog before the
probe's fetch resolved, so a page can reload "by itself" a moment after the dialog closes.

**Fix:** In the `#search` branch, open the menu first when the trigger is undrawn:
```ts
if (location.hash === "#search") {
  if (!drawn()) document.querySelector<HTMLButtonElement>(".nav-toggle")?.click();
  if (drawn()) button.click();
  history.replaceState(null, "", location.pathname + location.search);
}
```
In `probe`, reload only while `dialog.open` is still true when the fetch resolves.

### WR-03: `[build-warning]` cannot see a tagless Astro warning

**File:** `scripts/lib/website-build-warnings.mjs:20, 70-79`

**Issue:** `WARNING` requires a bracketed tag after `[WARN]`
(`/\[WARN\]\s+(\[[^\]\n]+\])\s+(.*?)…/`). Astro 7.3.5's logger omits the tag when the label is `null`
(`core/logger/core.js` `getEventPrefix`: `if (label) prefix.push(...)`). Astro itself does this in
`route-cache.js:63` ("Internal Warning: route cache overwritten") and `create-manifest.js:70`. Every integration's
runtime logger does it too (`astroToRuntimeLogger.warn` → `logger.warn(null, msg)`, `core.js:195`). Such a line,
`12:39:24 [WARN] Internal Warning: …`, matches nothing, so the gate reports it neither as "not allowed" nor at all.
That contradicts the family's claim that "a warning the build prints that is not listed fails". The self-check plants
no tagless line, so it cannot notice.

**Fix:** Make the tag optional and plant a tagless case:
```js
const WARNING = /\[WARN\]\s+(?:(\[[^\]\n]+\])\s+)?(.*?)(?=\d{2}:\d{2}:\d{2}\s+\[WARN\]|$)/gm;
// map: `[WARN] ${tag ? `${tag} ` : ""}${message.trim()}`
{ label: "a tagless warning", text: ALLOWED_TEXT + "12:39:24 [WARN] Internal Warning: x.\n", expect: "[build-warning] not allowed: [WARN] Internal Warning: x." },
```

### WR-04: The DoD says `[arabic-wordmark]` holds weight 500; the gate does not check a weight

**File:** `spec/process/definitions-of-done.md:458-460`; `scripts/lib/website-head.mjs:95-100`

**Issue:** The 1.36 paragraph says the family holds the wordmark's rule to "naming IBM Plex Sans Arabic, weight 500
and zero letter-spacing". `hasWordmarkRule` checks only `font-family:var(--font-plex-arabic)` and
`letter-spacing:0`. A `.wordmark-ar` rule that dropped `font-weight: 500` or set 600 would pass the gate. DESIGN.md
names 500 as the one exception weight, and `site.spec.ts`'s weight ramp only runs on the landing, in Chromium. This is
the documented-but-unenforced drift §11 and §15 of AGENTS.md exist to prevent.

**Fix:** Add `/(^|;)font-weight:500(;|$)/.test(declarations)` to `hasWordmarkRule`, with a planted "a rule without
weight 500" case. Or remove "weight 500" from the DoD paragraph.

### WR-05: Without script, the 404 under 45rem shows a dead hamburger and no header links

**File:** `apps/website/src/layouts/SitePage.astro:52-72`; `apps/website/src/components/HeadMeta.astro`;
`apps/website/src/components/Head.astro`

**Issue:** The `<noscript>` fallback that shows the six links as a wrapped row lives only in `SitePage`, and its
selectors are `.site-nav …`. The 404 renders through Starlight's `Head`, which gets `HeadMeta part="docs"` and no
noscript block, and its header is `header.header`, not `.site-nav`. Measured with JavaScript disabled at 390x844:
`/404.html` has `.nav-toggle` at `display: flex` and `#nav-links` at `display: none`; `/features/` has them the other
way round. On the 404 a no-JS reader gets a hamburger that does nothing and none of the header's links.

**Fix:** Move the noscript `<style>` into `HeadMeta` so both parts emit it. Key it on the toggle and the list, not the
shell: `.nav-toggle { display: none !important }` and `.nav-toggle ~ [data-site-nav] { display: flex !important; … }`.
Add the 404 to the "without script" spec.

## Info

### IN-01: The own-origin fixture is a floor, not a guarantee

**File:** `apps/website/e2e/fixtures.ts:27-43, 101-108`

**Issue:** The fixture misses three kinds of foreign request:

- **Late requests.** It asserts immediately after `use()`. A foreign request a page issues after the test's last
  action (idle-time imports, below-the-fold lazy images, timers) is never observed.
- **WebSockets.** `ws:`/`wss:` are in `NETWORK_SCHEMES`, but Playwright's `request` event never reports WebSocket
  connections (they surface on `page.on("websocket")`), so those entries are dead.
- **Hints.** `<link rel="preconnect">` and `dns-prefetch` emit no request event.

Today `font-sources.test.ts` bans the Google hosts in source, so nothing slips through, but the fixture's doc says
"every spec failing on a request to a host other than the preview server".

**Fix:** In teardown, `await page.waitForLoadState("networkidle").catch(() => {})` before asserting. Record
`context.on("page", p => p.on("websocket", …))` too, or drop `ws:`/`wss:` and say the fixture covers HTTP only.

### IN-02: No project exercises a classic scrollbar

**File:** `apps/website/e2e/fixtures.ts:79-96`

**Issue:** `overlayScrollbars` hides every scrollbar in WebKit, including the hero region's own, and the Chromium and
Firefox headless runs have overlay bars. So no spec sees the 15–17 px a classic scrollbar takes: Windows Chrome,
Firefox and Edge, or macOS Safari with a mouse attached. That is the class of bug 134 found at 960 px. Measured in
Chromium today, the header has 36 px between the brand and the links at 720 px on `/` and `/compliance/` (20 px beyond
its 16 px gap), so a classic bar still fits. Nothing pins that margin, though.

**Fix:** One Chromium test that forces a classic bar (`html { overflow-y: scroll }` plus a
`::-webkit-scrollbar { width: 17px }` style) and re-runs `headerFault` at 720, 800, 960 and 1280.

### IN-03: The build gate mixes two streams and decodes each chunk alone

**File:** `scripts/check-website-build.mjs:156-166`; `scripts/lib/website-build-warnings.mjs:10, 22`

**Issue:** Two problems in how the output is captured:

- **Split characters.** `chunk.toString("utf8")` per chunk turns a multi-byte character split across a chunk boundary
  into U+FFFD. The allowed line is ASCII, so it cannot become a false pass, but a reported line can be garbled.
- **Interleaving.** stdout and stderr are appended to one string in arrival order, so a stderr write can land inside a
  stdout warning.

The module's doc says "Colour codes and timestamps are removed first", but timestamps are not removed. They are used
only as a lookahead delimiter.

**Fix:** Give each stream its own `StringDecoder` and buffer, run `warningsOf` over each, and correct the two comments.

### IN-04: The search probe only checks one file

**File:** `apps/website/src/components/HeaderSearch.astro:73-87`

**Issue:** The probe fetches `pagefind-entry.json` only. If `pagefind.js`, the WASM or a fragment fails while the entry
answers, Pagefind's UI keeps its failed state, and no error line or retry is offered.

**Fix:** Acceptable as a recorded limit. Optionally probe `pagefind.js` as well.

### IN-05: The site origin is written in four places

**File:** `apps/website/src/data/og-card.js:15`; `scripts/lib/website-head.mjs:358`; `scripts/lib/website-links.mjs:199`;
`apps/website/astro.config.mjs:76`

**Issue:** `HeadMeta` builds URLs from `Astro.site`, but the card URL, both gates and the config each spell
`https://qadi.dev` themselves. A domain change that misses one breaks the share preview, and only a gate notices.

**Fix:** Export `ORIGIN` from `og-card.js`, import it in both gates, and pin `ORIGIN === config.site` in
`og-card.test.ts`.

### IN-06: `[head-asset]` checks an icon's type only when its href ends in `.svg`

**File:** `scripts/lib/website-links.mjs:282-283`

**Issue:** A second `rel=icon` that names an existing non-SVG file, for example a stale `/favicon.ico`, passes with only
an existence check, as long as one SVG icon link exists.

**Fix:** Require every `rel=icon` to be an SVG, or check its type by its extension.

### IN-07: `font-sources.test.ts` cannot see three declaration forms

**File:** `apps/website/test/font-sources.test.ts:9`

**Issue:** `LITERAL_FAMILY` misses the `font:` shorthand (`font: 13px "IBM Plex Mono"`), an SVG attribute
(`font-family="IBM Plex Sans"`, which has `=`, not `:`) and a JS `fontFamily:` value. None exists in `src/` today
(checked).

**Fix:** Widen the pattern to `(?:font-family|font|fontFamily|--font-[a-z-]+)\s*[:=]` and plant the three forms.

### IN-08: A nested blog id fails the build with a misleading message

**File:** `apps/website/src/data/site-pages.js:36, 46-51`

**Issue:** `BLOG_POST` accepts one path segment. A post id with a slash (the glob loader allows `2026/foo`) throws "no
facts are registered", which fails the build safely but names the wrong cause.

**Fix:** Accept `/^\/blog\/.+\/$/`, or throw a message that names the nested id.

---

_Reviewed: 2026-12-07T00:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## REVIEW COMPLETE

Critical 1, Warning 5, Info 8, Total 14.
