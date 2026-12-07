---
phase: QD-135-site-ux
fixed_at: 2026-12-07T17:30:00Z
review_path: .planning/phases/QD-135-site-ux/135-REVIEW.md
iteration: 1
findings_in_scope: 6
fixed: 6
skipped: 0
status: all_fixed
---

# Phase QD-135: Code Review Fix Report

**Fixed at:** 2026-12-07
**Source review:** .planning/phases/QD-135-site-ux/135-REVIEW.md
**Iteration:** 1

**Summary:**
- Findings in scope: 6 (CR-01, WR-01 to WR-05; the Info findings are out of scope)
- Fixed: 6
- Skipped: 0

Every test named below was run against the unfixed code first and failed, then passed with the fix, except where a
line says otherwise. Verification ran in the main checkout (`apps/website`, a fresh `astro build`, `astro preview` on
port 4329), not in an isolated worktree, so the figures are reproducible from this tree.

## Fixed Issues

### CR-01: The 404's mobile menu panel is clipped to a 40 px strip inside the docs header, and the page behind it is not inert

**Status:** fixed
**Files modified:** `apps/website/src/components/SiteNav.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** fe06054d0
**Applied fix:** the open-menu rule that drops the backdrop filter and takes an opaque ground now covers
`header.header:has(.nav-links.nav-open)` as well as `.site-nav:has(...)`, so the fixed panel resolves against the
viewport. `open()` now inerts the siblings along the header's ancestor chain up to `body` instead of `body`'s children,
so `div.page`'s content frame is inert on the Starlight shell.
**Test:** `e2e/header.spec.ts`, "an unknown path's 404 has a hamburger that opens the one list in a panel down to the
viewport's bottom, with the page behind it inert", at 390x844 in Chromium, Firefox and WebKit. It asserts the panel's
bottom is 844 (was 108 in all three engines), that `elementFromPoint` at the middle of each row (six links, Search,
GitHub) returns the row, that `.main-frame` is inert and `html` is `overflow: hidden`, and that Esc frees the frame.
Failed on all three engines before the fix. The standalone-shell menu specs still pass.
**Needs human verification:** logic fix; the real-device check is the existing UAT item.

### WR-01: Narrowing the window with the search dialog open leaves an inert page with no visible dialog

**Status:** fixed
**Files modified:** `apps/website/src/components/HeaderSearch.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** b83611b60
**Applied fix:** a `matchMedia("not all and (min-width: 45rem)")` change listener closes the dialog when it is open and
the trigger has no box (`!drawn()`). Checking `drawn()` leaves the docs shell alone, whose trigger stays in the bar.
**Test:** `e2e/header.spec.ts`, "turning a phone to portrait with the search dialog open closes the dialog, so no
undrawn modal holds the page": opens with Control+K at 844x390, resizes to 390x844, expects `open === false` and no
`dialog:modal`. Failed in Chromium, Firefox and WebKit before the fix; passes in all three.
**Needs human verification:** logic fix.

### WR-02: The search retry reloads a phone-width page into a closed menu with no dialog

**Status:** fixed
**Files modified:** `apps/website/src/components/HeaderSearch.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** c0db54100
**Applied fix:** the `#search` branch opens the menu first when the trigger is undrawn, then the dialog, then drops the
fragment. The click runs in a `setTimeout(0)` because `SiteNav`'s script wires the toggle in its own module, which may
run after this one. `probe` reloads only while the dialog is still open when the fetch resolves, so a dialog closed
before the answer no longer reloads the page.
**Test:** `e2e/header.spec.ts`, three specs in Chromium, Firefox and WebKit: "a failed index, then a retry from the open
menu, reloads into the menu with the dialog open" (waits for the reload's `load`, then expects the dialog open, the
menu expanded, no fragment and no error line); "closing the dialog before the failed probe's retry resolves does not
reload the page" (a 400 ms delayed index answer, one `load` event only); and "#search on a standalone page opens the
menu first, so the dialog it opens is drawn" at 360 px. The first two failed in all three engines with the old
`HeaderSearch.astro`. The old 360 px spec that asserted `#search` opens nothing was replaced by the last one; the
shortcut-opens-no-unseen-modal half is kept.
**Needs human verification:** logic fix.

### WR-03: `[build-warning]` cannot see a tagless Astro warning

**Status:** fixed
**Files modified:** `scripts/lib/website-build-warnings.mjs`
**Commit:** 1123f932a
**Applied fix:** the bracketed tag is optional in `WARNING`, and `warningsOf` writes the line without a tag when there is
none. The self-check table gained "a tagless warning" and "a tagless warning in the middle of a line", both expecting
`[build-warning] not allowed: [WARN] <message>`.
**Test:** the planted cases in `BUILD_WARNING_SELF_CHECK` (10 cases now), run by `scripts/check-website-build.mjs` before
anything may skip. Against the previous `website-build-warnings.mjs`, a tagless line produced `{ count: 1, problems: [] }`
for an allow list that did not hold it, which is the miss; the new matcher reports it. The real build output still
judges clean (one printed warning, the allowed 404 one).
**Needs human verification:** logic fix.

### WR-04: The DoD says `[arabic-wordmark]` holds weight 500; the gate does not check a weight

**Status:** fixed (the check was added; the DoD wording is unchanged and now true)
**Files modified:** `scripts/lib/website-head.mjs`
**Commit:** 4d38ccd26
**Applied fix:** `hasWordmarkRule` requires `font-weight:500` beside the family and `letter-spacing:0`, the problem text
names the weight, and the planted cases carry it. Two new planted failures: "a rule without weight 500" and "a rule
with weight 600". The other planted rules gained the weight so each still isolates the one thing it plants.
**Test:** `ARABIC_WORDMARK_SELF_CHECK` in `scripts/lib/website-head.mjs`, run by `scripts/check-website-claims.mjs` before
its skip. With the weight line removed from `hasWordmarkRule`, `runArabicWordmarkSelfCheck()` reports exactly
`a rule without weight 500` and `a rule with weight 600`; with it, `[]`. The real build's 51 pages still pass
(`[arabic-wordmark] 51 page(s) held to the one wordmark, 8 stylesheet(s) read`). No DoD edit, so Rev 1.36 and CCR-QD-556
stand as written.

### WR-05: Without script, the 404 under 45rem shows a dead hamburger and no header links

**Status:** fixed
**Files modified:** `apps/website/src/components/HeadMeta.astro`, `apps/website/src/layouts/SitePage.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** 6e4d37c37
**Applied fix:** the `<noscript><style>` moved from `SitePage` to `HeadMeta`, which both shells render, and is keyed on
the toggle and the list (`:has(> .nav-toggle)`, `.nav-toggle`, `.nav-toggle ~ [data-site-nav]`). Because the docs
header is fixed at one row and its content is padded by it, the block also puts `header.header` in the flow and zeroes
`.main-frame`'s top padding when a toggle is present, so the wrapped row does not cover the 404's heading (a
screenshot of the first version, without this part, showed the heading hidden). The playground's CSP gains nothing: the style was already emitted there as an
inline style.
**Test:** `e2e/header.spec.ts` "without script" now runs for `/features/` and `/no-such-page/`: the toggle is hidden, the
six links are visible, no two overlap, a point at each link's middle reaches the link, no sideways scroll; plus "the
404's wrapped bar does not cover its heading". The 404 case failed in Chromium, Firefox and WebKit before the fix.

## Skipped Issues

None.

## Verification

Run in the main checkout `apps/website` after the last commit, on a fresh `astro build` (51 pages):

- `pnpm exec playwright test` (all four projects: Chromium, Chromium editor, Firefox and WebKit cross-engine set): 780 passed, 8 skipped, 0 failed.
- `pnpm --filter @qadi/website exec vitest run`: 20 files, 345 tests passed.
- `node scripts/check-website-claims.mjs`: exit 0. `node scripts/check-website-links.mjs`: exit 0 (51 pages, 4046 internal links). `node scripts/check-website-build.mjs --explain`: self-check passed (10 cases).
- `astro check`: 0 errors, 0 warnings, 0 hints.

---

_Fixed: 2026-12-07_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_

---

## Iteration 2

**Fixed at:** 2026-12-07
**Source review:** `.planning/phases/QD-135-site-ux/135-REVIEW.md`
**Iteration:** 2

**Summary:** findings in scope 1, fixed 1, skipped 0.

### WR-06: `#search` on a phone-width page relies on `setTimeout(0)` running after `SiteNav`'s module, which a late chunk breaks

**Status:** fixed
**Files modified:** `apps/website/src/components/HeaderSearch.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** efe23ebcf
**Applied fix:** the `#search` step now runs on `load` (immediately when `document.readyState` is already `complete`), which fires after every deferred module script, so `SiteNav` has wired the toggle whatever order the chunks arrive in. The comment says so.
**Test:** `e2e/header.spec.ts` "#search with a late menu script at 390px" delays `**/_astro/SiteNav.astro_astro_type_script*` by 800 ms on `/features/#search` and expects the dialog open, the menu expanded, the fragment dropped and a drawn dialog. It failed in Chromium, Firefox and WebKit against the previous code and passes in all three after the fix.

**Verification** (main checkout `apps/website`, fresh `astro build`): `header.spec.ts` in Chromium, Firefox and WebKit: 174 passed, 6 skipped, 0 failed. The whole Chromium project: 416 passed, 2 skipped, 0 failed.

_Iteration: 2_

---

## Info pass

**Fixed at:** 2026-12-07
**Source review:** `.planning/phases/QD-135-site-ux/135-REVIEW.md` (iteration 3)
**Iteration:** info-pass (fix scope `all`, decided autonomously after the auto loop's three iterations)

**Summary:** findings in scope 10 (WR-07, IN-01 to IN-09), fixed 9, skipped 1 (IN-04). IN-01 is fixed in part: its late-request item is not.

### WR-07: `#search` now waits for every font and image, then opens over whatever the reader has done meanwhile

**Status:** fixed (logic: needs human verification)
**Files modified:** `apps/website/src/components/HeaderSearch.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** ff2e4c5cc
**Applied fix:** the step waits for `DOMContentLoaded`, and runs at once only when the navigation timing says it has passed (`domContentLoadedEventEnd > 0`), not `readyState`, so WR-06 stays fixed. A one-shot capture listener on `pointerdown` and `keydown` records that the reader acted before the step ran; then the step only drops the fragment and neither opens the menu nor clicks Search.
**Tests:** `e2e/header.spec.ts`, "#search before the page has finished loading": (1) a 2.5 s delay on every `.woff2`, `/features/#search` waited on `domcontentloaded`, dialog open within 1 s; (2) a reader opens and dismisses Search before the page finishes, and it stays closed; (3) at 390 px a reader opens and closes the menu before the page finishes, and it stays closed with the dialog closed. Cases 2 and 3 hold DOMContentLoaded 1.5 s with a slow appended module script. All three failed in Chromium, Firefox and WebKit against the `load` version (9 failures) and pass after. The existing "#search with a late menu script at 390px" spec passes.

### IN-01: The own-origin fixture is a floor, not a guarantee

**Status:** fixed in part
**Files modified:** `apps/website/e2e/fixtures.ts`
**Commit:** 6732685be
**Applied fix:** `ws:`/`wss:` are dropped from the recorded schemes and the doc comment says the fixture covers HTTP(S) requests only, names WebSockets and preconnect/dns-prefetch hints as outside the `request` event, and states that a request issued after a test's last action is asserted past.
**Not done:** waiting for `networkidle` in teardown. It would add the idle wait to every test run and can hang on the playground's long-lived worker, which is disproportionate for a floor the comment now states.

### IN-02: No project exercises a classic scrollbar

**Status:** fixed
**Files modified:** `apps/website/e2e/header.spec.ts`
**Commit:** 6f667888f
**Applied fix:** a Chromium-only spec launches its own browser without `--hide-scrollbars`, styles the page's scrollbar to 17 px (a styled bar is never an overlay one), asserts the page really loses 17 px, and runs `headerFault` at 720, 800, 960 and 1280 on `/features/` and `/docs/`. It passes: the slack holds.
**Test:** the spec itself ("the header holds one row with a classic scrollbar at the widths it changes layout at"); Firefox and WebKit skip it.

### IN-03: The build gate mixes two streams and decodes each chunk alone

**Status:** fixed
**Files modified:** `scripts/check-website-build.mjs`, `scripts/lib/website-build-warnings.mjs`
**Commit:** e353ac901
**Applied fix:** each stream has its own `StringDecoder` and its own text, joined after the child exits so the two never interleave inside a warning; both comments now say a timestamp is only the delimiter and is not removed.
**Test:** none added: the capture is a spawn wrapper and the pure `warningsOf` it feeds is covered by its 10-case self-check, which still passes (`--explain`).

### IN-04: The search probe only checks one file

**Status:** skipped: the reviewer classes it "Acceptable as a recorded limit" with an optional extra probe. The probe's doc comment already records that one file is the check, and a second probe would change the retry behaviour that WR-02's spec pins.

### IN-05: The site origin is written in four places

**Status:** fixed
**Files modified:** `apps/website/src/data/og-card.js`, `scripts/lib/website-head.mjs`, `scripts/lib/website-links.mjs`, `apps/website/test/og-card.test.ts`
**Commit:** 63554643a (the `website-links.mjs` import and constant; its `[head-asset]` change is IN-06's commit)
**Applied fix:** `ORIGIN` is exported from `og-card.js`; both gates import it. The spelled-out URLs inside the gates' planted self-check cases stay literal, as they are the expected text.
**Test:** `test/og-card.test.ts` "the site origin is written once" pins `ORIGIN` to the `site:` in `astro.config.mjs` (read as text, so the Astro config is not loaded).

### IN-06: `[head-asset]` checks an icon's type only when its href ends in `.svg`

**Status:** fixed
**Files modified:** `scripts/lib/website-links.mjs`
**Commit:** 83a9c734e
**Applied fix:** every `rel=icon` must be an `.svg` file that looks like an SVG.
**Test:** a planted self-check case, "a second icon link to a file that is not an SVG" (an existing PNG at `/favicon.png`), expects `is not an SVG`; the gate runs it on every invocation (`[head-asset] self-check passed (12 cases)`).

### IN-07: `font-sources.test.ts` cannot see three declaration forms

**Status:** fixed
**Files modified:** `apps/website/test/font-sources.test.ts`
**Commit:** b88db6fa0
**Applied fix:** the pattern now reads `font-family`, `font`, `fontFamily` and `--font-*` followed by `:` or `=`. A value stops at `{`, because the widened pattern otherwise flagged the OG route's `font: { … }` option object, which must name the faces its renderer loads.
**Test:** the three forms are planted in "matches a literal declaration and not the variable form" and all match.

### IN-08: A nested blog id fails the build with a misleading message

**Status:** fixed
**Files modified:** `apps/website/src/data/site-pages.js`, `apps/website/test/site-nav.test.ts`
**Commit:** 8b9711d15
**Applied fix:** `BLOG_POST` is `/^\/blog\/.+\/$/`, so a nested id gets the post's facts; `/blog/` stays the registered index.
**Test:** `site-nav.test.ts` expects `pageFacts("/blog/2026/launch/")` to be indexed with the dialog.

### IN-09: The dialog's forced close on narrowing leaves focus on `body`

**Status:** fixed
**Files modified:** `apps/website/src/components/HeaderSearch.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** 19c15b0b9
**Applied fix:** after `dialog.close()` in the narrowing handler, focus goes to `.nav-toggle`.
**Test:** the existing "turning a phone to portrait with the search dialog open" spec now expects the toggle focused. It failed in Chromium, Firefox and WebKit before the fix and passes after.

**Verification** (main checkout `apps/website`, fresh `astro build` at the end): Playwright chromium 420 passed, 2 skipped; chromium-editor 196 passed, 1 failed (`share.spec.ts` "invalid base64url", a load flake: 18 of 18 pass when the file is re-run alone); firefox and webkit together 176 passed, 8 skipped, 0 failed. Website vitest 346 passed in 20 files. `check-website-claims.mjs` and `check-website-links.mjs` exit 0 (51 pages, 4046 internal links; `[head-asset]` self-check 12 cases); `check-website-build.mjs --explain` self-check passed (10 cases); `astro check` 0 errors, 0 warnings, 0 hints.

_Iteration: info-pass_

## Iteration 4

**Findings in scope:** 3 (WR-08, IN-10, IN-11). **Fixed:** 3. **Skipped:** 0.

### WR-08: The `#search` step's reader guard is installed after Starlight's Search is live, so an action in between is not seen

**Status:** fixed
**Files modified:** `apps/website/src/components/HeaderSearch.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** ea02dc6b6
**Applied fix:** the Ctrl+K stopper and the reader-acted recorder are an `is:inline` script placed before `<Search />` inside the dialog branch, so both are live before Starlight's module can run. The recorder sets `data-search-acted` on the root element; the module's `#search` step reads it (`readerActed()`) and no longer installs either listener. The playground renders the link branch, so no inline script reaches it: `dist/playground/index.html` has no `searchActed` and only `type="module"` scripts, and `csp.spec.ts` passes in all engines.
**Test:** `header.spec.ts`, in "#search before the page has finished loading", with `HeaderSearch.astro_astro_type_script*` delayed 1.5 s: Ctrl+K then Esc on `/docs/` and on `/features/` (no open dialog without a box in between, closed after `load`), and a trigger click then Esc on `/docs/` (closed after `load`). All nine runs failed against the previous build in Chromium, Firefox and WebKit and pass after the rebuild.

### IN-10: Any key, including a bare modifier, counts as the reader having acted

**Status:** fixed
**Files modified:** `apps/website/src/components/HeaderSearch.astro`, `apps/website/e2e/header.spec.ts`
**Commit:** 23708aecf
**Applied fix:** the recorder ignores `Shift`, `Control`, `Alt`, `AltGraph`, `Meta` and the lock keys; it is no longer `once`, so a modifier does not consume it.
**Test:** two specs with DOMContentLoaded held back: a bare Shift before the step leaves the step to open the dialog (failed in all three engines before the change), and a Tab before the step leaves the dialog closed with the fragment dropped.

### IN-11: The classic-scrollbar spec measures sideways overflow against `innerWidth`, which includes the bar

**Status:** fixed
**Files modified:** `apps/website/e2e/header.spec.ts`
**Commit:** 9962a6cb7
**Applied fix:** `headerFault` compares `document.documentElement.scrollWidth` with `clientWidth`.
**Test:** the classic-scrollbar spec still passes on `/features/` and `/docs/` at 720, 800, 960 and 1280. A scratch page with a 17 px classic bar and 10 px of sideways overflow reads `scrollWidth 793`, `innerWidth 800`, `clientWidth 783`: the old comparison says no overflow, the new one says overflow.

**Verification** (main checkout `apps/website`, `astro build` after the last source change): Playwright, all four projects, 808 passed, 10 skipped, 0 failed (including the WR-01, WR-02, WR-06, WR-07 and IN-09 specs). Website vitest 346 passed in 20 files. `check-website-claims.mjs` and `check-website-links.mjs` exit 0 (51 pages, 4046 internal links). `astro check` 0 errors, 0 warnings, 0 hints.

_Iteration: 4_
