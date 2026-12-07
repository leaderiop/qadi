---
phase: QD-135-site-ux
reviewed: 2026-12-07T17:18:36Z
depth: standard
iteration: 4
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
  info: 2
  total: 3
status: issues_found
---

# Phase QD-135: Code Review Report

**Reviewed:** 2026-12-07 (iteration 4, final, after the Info pass)
**Depth:** standard
**Files Reviewed:** 68 in scope (diff `ca174c22c..HEAD`, `.planning/` and the lockfile excluded). This iteration re-read
the files the Info pass touched: `HeaderSearch.astro`, `e2e/header.spec.ts`, `e2e/fixtures.ts`,
`scripts/check-website-build.mjs`, `scripts/lib/website-build-warnings.mjs`, `src/data/og-card.js`,
`test/og-card.test.ts`, `scripts/lib/website-head.mjs`, `scripts/lib/website-links.mjs`, `test/font-sources.test.ts`,
`src/data/site-pages.js` and `test/site-nav.test.ts`. The rest is carried forward from iteration 3.
**Status:** issues_found

## Summary

I read the ten Info-pass commits, ff2e4c5cc to 6732685be, and measured the `#search` step in Chromium, Firefox and
WebKit.

**Build used.** `apps/website/dist` is timestamped 17:58:10. The last source commit, 6732685be, is from 17:58:02 and
touches only `e2e/fixtures.ts`, which is not part of the build. So the dist was not rebuilt. Its HeaderSearch chunk
(`HeaderSearch.astro_astro_type_script_index_0_lang.C0xOjItU.js`) contains the code of ff2e4c5cc and 19c15b0b9: the
`readerActed` capture listeners, the `domContentLoadedEventEnd > 0` test, the `DOMContentLoaded` listener, and the
narrowing handler's `.nav-toggle` focus.

**How it was measured.** The dist was served by a throwaway `python3 -m http.server` on port 4417, which I stopped
afterwards. Ports 4321 and 4329 were not touched, and no Playwright suite was run, because its web server binds 4329.
Nothing in the repository changed. Scripts in `/private/tmp/claude-502/s/093317744701/scratchpad/rev/`:

- `iter4.mjs`: the WR-06 and WR-07 cases, a reader acting before the step, the retry reload, the docs shell, 1280 px,
  and IN-09.
- `iter4-gap.mjs`: keys pressed after the guard exists, and a reader acting while HeaderSearch's own chunk is late.
- `iter4-ctrlk.mjs`: Ctrl+K while HeaderSearch's chunk is late.
- `iter4-bar.mjs`: IN-02's classic bar.

Their output is in the matching `.out` files.

To hold DOMContentLoaded back, the scripts append a slow module (1.5 s) to the document, as the new spec does. The
toggle and the trigger are wired by then.

**Result.** WR-07 holds wherever HeaderSearch's module has run before the reader acts, which is every case the spec
covers. There is one gap: Starlight's Search is live before HeaderSearch's guards are installed. If HeaderSearch's
chunk arrives late, a reader who opens and dismisses Search in that window gets it reopened. That is WR-07's harm again
(WR-08). Two smaller findings:

- **IN-10.** The rule that any key counts as acting includes a bare Shift.
- **IN-11.** The new classic-scrollbar spec cannot see a sideways overflow smaller than the bar.

Every other Info-pass change holds. The three vitest files they touch pass (28 tests), and `check-website-links.mjs`
passes against the dist (19 + 12 self-check cases, 51 pages).

Necessity was not assessed: the necessity reference lives under the other checkout, which this review may not read.
So `necessity:` is omitted.

### Prior findings and their resolution

| Id | Title | Resolution | Evidence |
| -- | ----- | ---------- | -------- |
| CR-01 | The 404's mobile menu panel is clipped to a 40 px strip inside the docs header, and the page behind it is not inert | **Resolved** (fe06054d0) | Verified in iteration 2. Not touched since. |
| WR-01 | Narrowing the window with the search dialog open leaves an inert page with no visible dialog | **Resolved** (b83611b60) | 19c15b0b9 reshaped the handler into an early return and kept the close. |
| WR-02 | The search retry reloads a phone-width page into a closed menu with no dialog | **Resolved** (c0db54100) | At 390x844, with the index failing and `SiteNav` delayed 800 ms on the reload, the retry ends `open:true, frameH:842, hash:"", menu:"true"` in all three engines. At 1280 px on `/docs/` it ends `open:true, frameH:238`. |
| WR-03 | `[build-warning]` cannot see a tagless Astro warning | **Resolved** (1123f932a) | e353ac901 changed only how the output is captured. The regex and the allow list are unchanged. |
| WR-04 | The DoD says `[arabic-wordmark]` holds weight 500; the gate does not check a weight | **Resolved** (4d38ccd26) | Not touched since. |
| WR-05 | Without script, the 404 under 45rem shows a dead hamburger and no header links | **Resolved** (6e4d37c37) | Not touched since. |
| WR-06 | `#search` relies on `setTimeout(0)` running after `SiteNav`'s module | **Resolved** (efe23ebcf; still holds after ff2e4c5cc) | All three engines ended with the dialog open, the fragment dropped, and the menu expanded at 390 px. Cases: `SiteNav` delayed 800 ms on `/features/#search`, `/404.html#search` and `/#search`; `Search` delayed 1200 ms; both delayed; `Search` delayed 1500 ms with `SiteNav` on time. Without a delay, all of `/features/`, `/404.html` and `/docs/` open at 390 px and at 1280 px (frame 842 / 238 px). |
| WR-07 | `#search` waits for every font and image, then opens over whatever the reader has done meanwhile | **Resolved** (ff2e4c5cc), except a gap recorded as WR-08 | With every `.woff2` delayed 2.5 s, the dialog is open 9 ms (Chromium), 53 ms (Firefox) and 14 ms (WebKit) after DOMContentLoaded, with `loadEventEnd` still 0. Before the fix it opened at about 2530 ms. With DCL held back 1.5 s, two reader actions are left alone in all three engines, on `/features/` and `/docs/`: opening Search at 1280 and dismissing it with Esc leaves it closed; opening and closing the menu at 390 on `/features/` and `/404.html` leaves it closed with no dialog. In every case the fragment is dropped. The three new specs pin the `/features/` cases. |
| IN-01 | The own-origin fixture is a floor, not a guarantee | **Partly fixed** (6732685be); the rest is **accepted** | `ws:`/`wss:` are gone from the scheme set, and the doc comment names all three blind spots. The `networkidle` teardown was not added. The reason given (the cost on every test, and a possible hang beside the playground's worker) is reasonable for a check the comment now calls a floor. The fix offered here allowed documenting the limit. |
| IN-02 | No project exercises a classic scrollbar | **Resolved** (6f667888f), with a weak check recorded as IN-11 | Reproduced outside the suite: Chromium launched without `--hide-scrollbars`, with `html::-webkit-scrollbar{width:17px}`. `/features/` and `/docs/` lose 17 px at 720, 800, 960 and 1280 (`clientWidth` 703/783/943/1263), the header items share one row, and `scrollWidth == clientWidth`. |
| IN-03 | The build gate mixes two streams and decodes each chunk alone | **Resolved** (e353ac901) | Each stream has its own `StringDecoder`, and the decoder is flushed on `end`. The text is read after `close`, which fires only after both streams have ended, so the flush is never missed. Both comments are corrected. |
| IN-04 | The search probe only checks one file | **Skipped**, which is **accepted** | This review classed it as an acceptable recorded limit. The doc comment at `HeaderSearch.astro:67-72` says the one file is the check. The fix report also says a second probe "would change the retry behaviour that WR-02's spec pins". That reason is weak: requiring both files to answer would not change the retry path. The decision stands without it. |
| IN-05 | The site origin is written in four places | **Resolved** (63554643a) | `ORIGIN` is exported once and both gates import it. `og-card.test.ts` pins it to `astro.config.mjs`'s `site:` and passes. |
| IN-06 | `[head-asset]` checks an icon's type only when its href ends in `.svg` | **Resolved** (83a9c734e) | Every `rel=icon` must now be an `.svg` path with SVG bytes. A new planted case covers a second, PNG icon. The gate passes against the dist with 12 self-check cases. |
| IN-07 | `font-sources.test.ts` cannot see three declaration forms | **Resolved** (b88db6fa0) | All three forms are planted and match. The value now stops at `{`, a deliberate exemption for the OG route's `font: { … }` option object, which is documented in the pattern's comment. `font-size:` and the other `font-*` properties cannot match, because `font` must be followed directly by `:` or `=`. |
| IN-08 | A nested blog id fails the build with a misleading message | **Resolved** (8b9711d15) | `/blog/2026/launch/` gets the post's facts and `/blog/` stays the index. The test passes. |
| IN-09 | The dialog's forced close on narrowing leaves focus on `body` | **Resolved** (19c15b0b9) | After an 844x390 → 390x844 resize on `/404.html` with the dialog open, the dialog is closed and `document.activeElement` is `.nav-toggle` in all three engines. The dialog's own `close` event fires later and calls `button.focus()`, which is a no-op because the trigger has no box, so the toggle keeps focus. |

## Warnings

### WR-08: The `#search` step's reader guard is installed after Starlight's Search is live, so an action in between is not seen

**File:** `apps/website/src/components/HeaderSearch.astro:102-109, 127-128` (the guard); `:52-53` (the wrapper unhidden)

**Issue:** Two capture listeners are installed by HeaderSearch's module, the second only inside the
`whenDefined("site-search")` callback:

- the Ctrl+K stopper (lines 102-108);
- the `readerActed` recorder (lines 127-128).

Starlight's `Search` module comes first in document order. It defines `site-search`, enables the trigger and registers
its own Ctrl+K handler. Modules download in parallel but run in order, so if HeaderSearch's chunk arrives later than
Search's, the reader has a live Search with neither guard installed. Measured with HeaderSearch's chunk delayed
1.5 s, at 1280 px, in Chromium, Firefox and WebKit:

| Page | Reader, before HeaderSearch runs | End state, after DOMContentLoaded |
| ---- | -------------------------------- | --------------------------------- |
| `/docs/#search` | clicks the trigger, then Esc (the dialog is closed at 132–639 ms) | **dialog open again**, focus in the input |
| `/docs/#search` | Ctrl+K, then Esc | **dialog open again** |
| `/features/#search` | Ctrl+K, then Esc | **dialog open again** |

The `/docs/` rows are WR-07's dismissed-dialog case, surviving whenever HeaderSearch's chunk is slower than Search's.
The new spec does not catch this. It uses `/features/`, where the trigger has no box until HeaderSearch's own first
line unhides the wrapper (line 53), so a click cannot reach it first.

On `/features/`, Ctrl+K during that window does something worse first. The wrapper is still `hidden`, so Starlight
opens a modal dialog that is not drawn (`open:true`, no client rects). The page is inert with nothing on screen until
Esc, or until the chunk arrives and unhides the wrapper. That is WR-01's harm, and the stopper exists to prevent it,
but it is not installed yet.

**Fix:** Install both window-level guards at parse time, before `<Search />`, with a classic inline script. The only
page with a CSP, the playground, renders the link branch instead, so no policy has to change. The module then only
reads the flag:

```astro
<div class="qadi-search" data-search-control hidden={standalone}>
  <script is:inline>
    // Before Starlight's Search: its trigger and Ctrl+K are live as soon as its module runs, which may be before ours.
    addEventListener("keydown", (e) => {
      const b = document.querySelector("site-search button[data-open-modal]");
      if ((e.metaKey || e.ctrlKey) && e.key === "k" && b && b.getClientRects().length === 0) e.stopImmediatePropagation();
    }, { capture: true });
    if (location.hash === "#search")
      for (const t of ["pointerdown", "keydown"])
        addEventListener(t, () => (document.documentElement.dataset.searchActed = ""), { capture: true, once: true });
  </script>
  <Search />
</div>
```

In the module, drop the stopper and the two listeners, and test `"searchActed" in document.documentElement.dataset`
instead of `readerActed`. Add a spec beside "#search before the page has finished loading". It should go to
`/docs/#search` with `**/HeaderSearch.astro_astro_type_script*` delayed 1.5 s, click the trigger, press Escape, wait
for `load`, and expect the dialog closed.

## Info

### IN-10: Any key, including a bare modifier, counts as the reader having acted

**File:** `apps/website/src/components/HeaderSearch.astro:126-128`

**Issue:** You asked whether counting any keydown as acting is right for a keyboard user who lands on `#search`. With
DOMContentLoaded held back 1.5 s and the guard installed, each of these cancelled the open in all three engines, leaving
the dialog closed and the fragment dropped:

- a bare Tab, at 1280 and at 390;
- ArrowDown;
- a bare Shift;
- a pointerdown on the page body at 390, which is how a touch scroll starts.

The judgement:

- **Tab, arrows, PageDown and touch scrolls: acceptable, and arguably right.** The reader has started moving through
  the page. A modal that opens then would take their focus or scroll position mid-gesture, which is the harm WR-07
  described. The fragment is a request made on arrival, and the step runs within about 50 ms of DOMContentLoaded
  (measured above), so a keyboard user has almost no time to cancel it by accident. A cancelled open costs one press of
  the trigger or Ctrl+K, which is not a lockout.
- **A bare modifier is not an action.** Shift, Control, Alt or Meta alone, for example a hand resting on Shift, or the
  Control of a Ctrl+K pressed too early to reach anything, drops the request silently.
- **No spec covers the keyboard path.** The three new specs use clicks and Escape only.

**Fix:** Ignore modifier-only keys in the recorder, then pin the behaviour. The pin is one spec that presses Tab before
the step and expects the dialog closed, so that a later change to this rule is made on purpose:

```ts
addEventListener("keydown", (e) => {
  if (!["Shift", "Control", "Alt", "Meta"].includes(e.key)) acted();
}, { capture: true });
```

### IN-11: The classic-scrollbar spec measures sideways overflow against `innerWidth`, which includes the bar

**File:** `apps/website/e2e/header.spec.ts:232`, used by the new spec at `:236-261`

**Issue:** `headerFault` reports "the page scrolls sideways" only when `scrollWidth > window.innerWidth`. Under overlay
scrollbars the two widths are equal, so that test was sound. The new spec forces a 17 px classic bar, and `innerWidth`
then includes the bar while the layout does not. A page that overflows sideways by 1 to 17 px, which is exactly what
the bar's lost width would cause, passes. The header's own `bar.scrollWidth > bar.clientWidth` check still holds, so
only the page-level check is blind. Today nothing overflows: `scrollWidth == clientWidth` at all four widths on
`/features/` and `/docs/`, so the gap is latent.

**Fix:** Compare against the layout width:
`if (document.documentElement.scrollWidth > document.documentElement.clientWidth) return "the page scrolls sideways";`

---

_Reviewed: 2026-12-07T17:18:36Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## REVIEW COMPLETE

Critical 0, Warning 1, Info 2, Total 3.
