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
