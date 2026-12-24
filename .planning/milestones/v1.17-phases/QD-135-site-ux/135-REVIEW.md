---
phase: QD-135-site-ux
reviewed: 2026-12-07T17:46:06Z
depth: standard
iteration: 5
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
  warning: 0
  info: 0
  total: 0
status: clean
---

# Phase QD-135: Code Review Report

**Reviewed:** 2026-12-07 (iteration 5, confirmation, after fix iteration 4)
**Depth:** standard
**Files Reviewed:** 68 in scope (diff `ca174c22c..HEAD`, `.planning/` and the lockfile excluded). This iteration re-read
only what the three fix commits touch: `apps/website/src/components/HeaderSearch.astro` and
`apps/website/e2e/header.spec.ts`. The rest is carried forward from iteration 4.
**Status:** clean

## Summary

I read the three fix commits and measured them in Chromium, Firefox and WebKit:

- ea02dc6b6 (WR-08)
- 23708aecf (IN-10)
- 9962a6cb7 (IN-11)

**Build used.** The dist in `apps/website/dist` is current:

- **Inline script.** Every page with the dialog (`/`, `/features/`, `/docs/`, `/404.html`) carries the inline script
  exactly once. It includes 23708aecf's modifier list (`AltGraph` is present), and the recorder is no longer `once`.
- **Module chunk.** `HeaderSearch.astro_astro_type_script_index_0_lang.CWPREDIX.js` no longer has its own Ctrl+K stopper
  or `readerActed` listeners. It reads `"searchActed" in document.documentElement.dataset`.
- **Playground.** `/playground/` has no inline script and no `site-search`.

**How it was measured.** The dist was served by a throwaway `python3 -m http.server` on port 4517, which I stopped
afterwards. Ports 4321 and 4329 were not touched, and no Playwright suite was run. Nothing in the repository changed:
`git status` shows only the two `.planning/` entries that were there at the start.

Scripts and their output are in `/private/tmp/claude-502/s/093317744701/scratchpad/rev/`:

| Script | Output | What it covers |
| ------ | ------ | -------------- |
| `iter4.mjs` | `iter5-main.out` | WR-06, WR-07, WR-02's retry, IN-09, and the reader-acted cases |
| `iter4-gap.mjs` | `iter5-gap.out` | WR-08's click case, keys after the guard exists, slow fonts |
| `iter4-ctrlk.mjs` | `iter5-ctrlk.out` | WR-08's Ctrl+K case |
| `iter4-bar.mjs` | `iter5-bar.out` | IN-11 |
| `iter2.mjs` | `iter5-iter2.out` | CR-01, WR-01, the `#search` shells, no-JS |
| `iter5-iter3.mjs` | `iter5-iter3.out` | iteration 3's step cases |
| `iter5.mjs` | `iter5.out` | new for this iteration (see below) |

`iter5.mjs` covers four things:

- a Ctrl+K swallowed by the stopper;
- bare modifiers followed by a real key;
- pages without the fragment;
- the playground's link branch, with CSP messages collected.

`iter5-iter3.mjs` is `iter3.mjs` without two cases written for iteration 3's load-time step: "menu toggled twice
before load" and "self-opened before load". The step now runs at DOMContentLoaded, before Playwright's
`domcontentloaded` returns, so those cases click a dialog that is already open and time out. `iter4.mjs` covers the
same behaviour, with DOMContentLoaded held back so the reader can act first, and it passes. Its remaining cases all
pass.

`astro check` reports 0 errors, 0 warnings and 0 hints over 119 files.

**Result.** WR-08, IN-10 and IN-11 hold in all three engines, and nothing that was resolved before has regressed.
Reviewing the three diffs turned up no new defect.

- **The inline script under a CSP.** The only page with a policy is the playground: a `<meta>` CSP with
  `script-src 'self'`. It renders the link branch, so the inline script is never sent to it. In all three engines it
  has no inline script and logs no CSP message. `csp.spec.ts` ("the built playground page holds no inline script")
  already pins this. No page that renders the inline script has a CSP; `grep` finds none in `src`, `astro.config.mjs`
  or `dist`. Starlight's `<Search />` already ships an inline script on those pages, so the change adds no new kind
  of asset.
- **The playground's link branch** is unchanged by these commits. It still links to `/docs/#search`, which opens the
  dialog there.
- **A Ctrl+K swallowed by the stopper does not count as the reader acting.** The stopper and the recorder are both
  capture listeners on `window`, and the stopper is registered first, so its `stopImmediatePropagation` keeps the
  recorder from seeing the `k`. The `Control`/`Meta` keydown before it is a modifier and is ignored. Measured on
  `/features/#search`:

  | Case | Mid state | End state |
  | ---- | --------- | --------- |
  | 390 px, DOMContentLoaded held back | no dialog, `searchActed` unset | menu and dialog open, dialog drawn |
  | 1280 px, HeaderSearch's chunk 1.5 s late | no dialog, `searchActed` unset | dialog open and drawn |

  Each case held in all three engines (WebKit pressed `Meta+k`). This is correct: the reader asked for Search, the
  trigger had no box to answer, and the fragment then gives them Search. They are not left with nothing, and they never
  get a modal that is not drawn. Once Escape or any other real key follows, the step only drops the fragment, as
  `header.spec.ts`'s new `/features/` Ctrl+K spec pins.
- **Other edges checked.** None needs a change:
  - A `pointerdown` has no `key`, so it always counts as acting.
  - The step's own synthetic `.nav-toggle.click()` and `button.click()` dispatch no `pointerdown`, so the step cannot
    mark itself as acted.
  - With the fragment absent the recorder is not installed, and `searchActed` stays unset after Tab and Ctrl+K on
    `/`, `/features/`, `/docs/` and `/404.html`. No page error occurs in any engine.
  - The recorder now lives for the whole page on a `#search` load and is never removed. It only sets an attribute,
    which is harmless.

Necessity was not assessed: the necessity reference lives under the other checkout, which this review may not read.
So `necessity:` is omitted.

### Prior findings and their resolution

| Id | Title | Resolution | Evidence |
| -- | ----- | ---------- | -------- |
| CR-01 | The 404's mobile menu panel is clipped to a 40 px strip inside the docs header, and the page behind it is not inert | **Resolved** (fe06054d0) | Re-run (`iter5-iter2.out`): in all three engines the panel spans 68–844, the skip link and main frame are inert, and inert clears on Esc and on widening. |
| WR-01 | Narrowing the window with the search dialog open leaves an inert page with no visible dialog | **Resolved** (b83611b60) | Re-run: `/404.html` closes the dialog, focus is on a `BUTTON`, nothing is inert; widening with the menu and dialog open leaves both closed. All three engines. |
| WR-02 | The search retry reloads a phone-width page into a closed menu with no dialog | **Resolved** (c0db54100) | Re-run (`iter5-main.out`): at 390 px with `SiteNav` 800 ms late on the reload it ends `open:true, frameH:842, menu:"true"`; at 1280 on `/docs/` `open:true, frameH:238`. All three engines. |
| WR-03 | `[build-warning]` cannot see a tagless Astro warning | **Resolved** (1123f932a) | Not touched since iteration 4. |
| WR-04 | The DoD says `[arabic-wordmark]` holds weight 500; the gate does not check a weight | **Resolved** (4d38ccd26) | Not touched since. |
| WR-05 | Without script, the 404 under 45rem shows a dead hamburger and no header links | **Resolved** (6e4d37c37) | Re-run (`iter5-iter2.out`, no-JS): the 404's links sit at 80–176 and the toggle is `display:none`. |
| WR-06 | `#search` relies on `setTimeout(0)` running after `SiteNav`'s module | **Resolved** (efe23ebcf) | Re-run: `SiteNav` 800 ms late on `/features/`, `/404.html` and `/`; `Search` late; both late; `Search` 1500 ms late with `SiteNav` on time. Every case ends with the dialog open and drawn (842 px), the fragment dropped and the menu expanded at 390 px, in all three engines. Without a delay, `/features/`, `/404.html` and `/docs/` open at 390 and 1280. |
| WR-07 | `#search` waits for every font and image, then opens over whatever the reader has done meanwhile | **Resolved** (ff2e4c5cc, with WR-08 closing its gap) | Re-run with `.woff2` delayed 2.5 s: open 8 ms (Chromium), 14 ms (Firefox) and 10 ms (WebKit) after DOMContentLoaded, before `load`. With DOMContentLoaded held back 1.5 s, all of these are left alone in all three engines, with the fragment dropped: Search opened and dismissed at 1280 on `/features/` and `/docs/`; the menu opened and closed at 390 on `/features/` and `/404.html`. |
| WR-08 | The `#search` step's reader guard is installed after Starlight's Search is live, so an action in between is not seen | **Resolved** (ea02dc6b6) | See "WR-08 in detail" below the table. |
| IN-01 | The own-origin fixture is a floor, not a guarantee | **Partly fixed** (6732685be); the rest is **accepted** | Not reopened. |
| IN-02 | No project exercises a classic scrollbar | **Resolved** (6f667888f; its weak check closed by IN-11) | Not touched beyond IN-11. |
| IN-03 | The build gate mixes two streams and decodes each chunk alone | **Resolved** (e353ac901) | Not touched since. |
| IN-04 | The search probe only checks one file | **Skipped**, which is **accepted** | Not reopened. |
| IN-05 | The site origin is written in four places | **Resolved** (63554643a) | Not touched since. |
| IN-06 | `[head-asset]` checks an icon's type only when its href ends in `.svg` | **Resolved** (83a9c734e) | Not touched since. |
| IN-07 | `font-sources.test.ts` cannot see three declaration forms | **Resolved** (b88db6fa0) | Not touched since. |
| IN-08 | A nested blog id fails the build with a misleading message | **Resolved** (8b9711d15) | Not touched since. |
| IN-09 | The dialog's forced close on narrowing leaves focus on `body` | **Resolved** (19c15b0b9) | Re-run: after 844x390 → 390x844 on `/404.html` with the dialog open, it is closed and focus is on `.nav-toggle` in all three engines. |
| IN-10 | Any key, including a bare modifier, counts as the reader having acted | **Resolved** (23708aecf) | See "IN-10 in detail" below the table. |
| IN-11 | The classic-scrollbar spec measures sideways overflow against `innerWidth`, which includes the bar | **Resolved** (9962a6cb7) | See "IN-11 in detail" below the table. |

#### WR-08 in detail

**The fix.** The Ctrl+K stopper and the recorder are now an `is:inline` classic script placed before `<Search />`
(`HeaderSearch.astro:47-73`). A classic script runs at parse time, before any deferred module, so both guards exist
before Starlight's Search module can define `site-search`. The module now only reads the `data-search-acted` flag on
`<html>` (`:146`).

**Measured.** HeaderSearch's chunk was delayed 1.5 s, in all three engines:

| Page | Reader, before HeaderSearch runs | End state |
| ---- | -------------------------------- | --------- |
| `/docs/#search` | clicks the trigger, then Esc | dialog closed, fragment dropped (was open again in iteration 4) |
| `/docs/#search` | Ctrl+K, then Esc | dialog closed, fragment dropped |
| `/features/#search` | Ctrl+K | no dialog opens, nothing inert (`open:false, drawn:false, inert:0`); before the fix this opened a modal that was not drawn |
| `/features/#search` | Ctrl+K, then Esc | dialog closed, fragment dropped |

**The specs.** Three new specs pin these cases: `/docs/` and `/features/` Ctrl+K+Esc, and `/docs/` click+Esc. Their
`searchLive` wait (`site-search` defined) is sound: when the element is defined, the inline script has already run.

#### IN-10 in detail

**The fix.** The recorder ignores keydowns whose `key` is a modifier or a lock key, and it is no longer `once`, so a
real key after a modifier is still seen.

**Measured.** With DOMContentLoaded held back 1.5 s, in all three engines:

| Reader, before the step | End state |
| ----------------------- | --------- |
| bare Shift | dialog opens with focus in the input, fragment dropped |
| Shift, Control, Alt, Meta | `searchActed` stays unset |
| …followed by ArrowDown | `searchActed` set, the step only drops the fragment |
| Tab, PageDown, ArrowDown, or a body `pointerdown` at 390 | the step only drops the fragment |

**The specs.** The bare-Shift and Tab specs pin the keyboard path.

#### IN-11 in detail

**The fix.** `headerFault` now compares `scrollWidth` with `document.documentElement.clientWidth`
(`header.spec.ts:232-233`).

**Measured.** Under a forced 17 px classic bar, `scrollWidth == clientWidth` at 720, 800, 960 and 1280 on `/features/`
and `/docs/` (703/783/943/1263), so the stricter check raises no false fault. The sideways overflow that the bar used
to hide (up to 17 px) is now visible to the check.

**Under overlay bars** the two widths are equal, so the check behaves as before in every other spec that uses
`headerFault`.

---

_Reviewed: 2026-12-07T17:46:06Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## REVIEW COMPLETE

Critical 0, Warning 0, Info 0, Total 0. Status clean. WR-08, IN-10 and IN-11 are resolved. IN-01 (partly fixed) and
IN-04 (skipped) stay accepted. No new findings.
