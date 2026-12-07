---
phase: QD-135-site-ux
plan: 08
subsystem: website
status: complete
tags: [rail, hero-code, e2e, three-engines, contrast]
requires: ["135-07"]
provides:
  - the section rail as one mobile-first rule (hidden by default, shown from 60rem, hidden under 561px of height)
  - the rail label at 13px Plex Mono, rendered only from 118rem
  - rail.spec.ts with contentBoxes and labelBox, run in three engines with a planted overlap
  - hero-code.spec.ts: one row per line, an inside-itself scroll, the tab order and per-token AA in every step, in three engines
affects: [135-09, 135-12]
tech-stack:
  added: []
  patterns: ["a horizontal-extent overlap check for a fixed element that travels the whole page", "a planted case that must fail, so an overlap check cannot pass vacuously"]
key-files:
  created:
    - apps/website/e2e/rail.spec.ts
    - apps/website/e2e/hero-code.spec.ts
  modified:
    - apps/website/src/styles/landing.css
    - apps/website/e2e/landing.spec.ts
    - apps/website/playwright.config.ts
    - apps/website/test/playwright-config.test.ts
decisions:
  - "The overlap check compares horizontal extent only and tolerates 0.05 px: the rail and the label are fixed and meet content at every scroll position, and Firefox's 1/60 px layout rounding put a 'touching' edge 0.00003 px over"
  - "WebKit's hero-region scroll is proven by the wheel, not ArrowRight: Playwright's WebKit scrolls no focused scroller on ArrowRight (a bare tabindex overflow div included); the keyboard reaching the region is proven by the tab-order test in all three engines"
  - "The rail and hero-code joined CROSS_ENGINE and the chromium-editor ignore list in the task that created each spec"
metrics:
  tasks: 2
  commits: 2
  plan_head_before: 104630c084782a1294babc61720c097accad0af3
  plan_head_after: 819c40d581ec9be632d507440c0e7b94e78abe89
actuals:
  tokens: 11000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: 104630c084782a1294babc61720c097accad0af3
plan_head_after: 819c40d581ec9be632d507440c0e7b94e78abe89
completed: 2026-12-07
---

# Phase 135 Plan 08: The rail and the hero code across engines Summary

The rail now follows one rule in Chromium, Firefox and WebKit (hidden by default, `@media (min-width: 60rem)` shows it, `max-height: 560px` hides it again), its label is 13px and exists only from 118rem, and neither ever overlaps content; the hero code panel is proven one row per line, scrolling inside itself and at AA in every step, in three engines.

## What was built

- **Rail (D-09).** `.section-rail` is `display: none` in its base rule; `@media (min-width: 60rem)` sets `display: flex`; the `width < 60rem` block is gone (count 0, baseline 1). The existing `max-height: 560px` block follows and still wins.
- **Label (D-08).** `::after` is 13px `var(--font-plex-mono)`, padding `4px 8px`, `display: none`, and `@media (min-width: 118rem)` sets `display: block`; the hover and focus-visible opacity and visibility rules are unchanged. `font-size: 11px` count 0 (baseline 1).
- **Measured label width `L`** (the widest, "02 · one policy, three surfaces": 241.8 px of text + 16 px padding + 2 px border, read from `getComputedStyle(dot, "::after")` with the label forced on at 1920 on a scratch preview on port 4330, killed after):

| Engine | L (px) |
|--------|--------|
| Chromium | 259.812 |
| Firefox | 259.800 |
| WebKit | 259.8125 |

  Breakpoint `ceil((1368 + 2 x 259.8125) / 16)` = ceil(117.98) = **118rem** (1888 px), the UI-SPEC figure, so the UI-SPEC is not amended.
- **`rail.spec.ts`** (`SUX-01:`, three engines, 5 tests): hidden at 959 and 1280x560, shown at 960 and 961 (height 900); at every `WIDTHS` entry from 960 the rail's box is disjoint from every `contentBoxes` box (more than 40 content boxes found per width, so the set is not empty); at 118rem and 1920 each of the nine dots focused in turn shows a label that is disjoint from content; at 1440 and at 1887 the label is `display: none` focused and hovered, at 1888 it is `block`, hidden at rest on the current section, visible on focus and hover; the planted always-on current label at 1440 is reported over content in all three engines.
- **`contentBoxes(page)`** implements the UI-SPEC definition (direct non-whitespace text, `pre`, `code`, `[role="region"]`, `table`, `figure`, `img`, `svg`, `button`, `a`, a class ending in `card`; not `aria-hidden`, not a landmark container, not the rail) and clips each box by every overflow-clipping ancestor, so a long line inside a scrolling region is not counted as under the rail. `labelBox(dot)` builds the label's box from the dot's rect and the pseudo-element's computed width, padding, border, `right` and `top`.
- **`landing.spec.ts`:** the two rail tests and `railTips` moved out; the 44 px hit-area test and the 390 px "rail is gone" test stay.
- **`hero-code.spec.ts`** (`SUX-02:`, three engines, 4 tests): at all 15 widths no `.hero-code .line` is taller than 1.5 x its line height and `scrollWidth` equals `innerWidth`, and where the region overflows it scrolls (ArrowRight x3 in Chromium and Firefox, a wheel in WebKit); the tab order Get started, Open the playground, GitHub, copy, Pause, the code region, the four step buttons; a 47-token sweep per step (click, await animations, one pair per token over `[line tint, panel, body]` for lit lines and `[panel, body]` for unlit) and the same sweep in the reduced-motion start.
- **Config.** `rail` and `hero-code` are in `CROSS_ENGINE` and the `chromium-editor` ignore list; `playwright-config.test.ts` pins both.

## Contrast figures (D-11): lowest ratio per step and engine

The sweep logged 705 `contrast hero step` rows (47 tokens x 5 states x 3 engines). The lowest ratio in each state is the lit comment line over its tint; the highest is 11.54.

| State | Chromium | Firefox | WebKit |
|-------|----------|---------|--------|
| Step 1 | 4.75 | 4.72 | 4.75 |
| Step 2 | 4.75 | 4.72 | 4.75 |
| Step 3 | 4.75 | 4.72 | 4.75 |
| Step 4 | 4.75 | 4.72 | 4.75 |
| Reduced-motion start | 4.75 | 4.72 | 4.75 |

No token is under 4.5, so D-11's fix path was not needed: the palette, the Color table and the UI-SPEC are unchanged.

## Verification run

Server for the suite: the config's `astro preview` on 4329 after `pnpm build` (exit 0); the owner's dev server on 4321 (pid 80493) was untouched.

- `vitest run test/playwright-config.test.ts`: 7 passed (after each task).
- `playwright test e2e/rail.spec.ts e2e/landing.spec.ts` in chromium, firefox, webkit: 48 passed.
- `playwright test e2e/hero-code.spec.ts e2e/site.spec.ts e2e/rail.spec.ts` in the four projects: 48 passed (the editor project ignores all three).
- `landing-budget.spec.ts` and `csp.spec.ts` (Chromium): 8 passed; landing height 7514 desktop and 13160 mobile, under 7650 / 13200 (no landing height was added; mobile headroom still 40 px).
- `pnpm typecheck` (astro check): 0 errors, 0 warnings, 0 hints.
- Acceptance: `width < 60rem` 0 (baseline 1); `min-width: 60rem` 4; `font-size: 11px` 0 (baseline 1); `hero-code` in `playwright.config.ts` 3.

## Deviations from Plan

**1. [Rule 3 - Blocking] A 0.05 px tolerance in the overlap check.** Firefox put a span's right edge at 976.00003 px against a rail edge at 976 (960, 961, 1024, 1279 and 1280 wide), a layout rounding that is not an overlap. `covered` ignores an overlap under 0.05 px; the planted label overlaps by about 220 px, so the check still fails when it should.

**2. [Rule 3 - Blocking] WebKit's region scroll is proven by the wheel.** In Playwright's WebKit ArrowRight scrolls no focused scroller; a bare `<div tabindex="0" style="overflow-x:auto">` on a blank page does not move either (scratch check), so it is the harness and not the hero's CSS. For WebKit the matrix test scrolls the region with a wheel and asserts `scrollLeft > 0`; the keyboard reaching the region (focusable, in the tab order) is asserted in all three engines. The plan's "ArrowRight moves `scrollLeft`" therefore holds in Chromium and Firefox only; a real Safari was not run.

**3. Additions beyond the plan.** The label test also runs at exactly 118rem (1888 px) and checks `display` at 1887 and 1888, and the matrix test requires at least one width to overflow so it cannot pass with nothing to scroll.

The planned UI-SPEC amendment was not needed (118rem confirmed), so `135-UI-SPEC.md` is untouched.

## Known Stubs

None.

## Threat Flags

None. T-135-12 is mitigated: the planted always-on label is reported as overlapping in all three engines.

## Commits

- `7af673b91` feat(135-08): the rail is one rule in three engines and its label never covers content
- `819c40d58` test(135-08): the hero code holds one row per line and AA in every step in three engines

## Self-Check: PASSED

- `apps/website/e2e/rail.spec.ts` and `apps/website/e2e/hero-code.spec.ts` exist; commits `7af673b91` and `819c40d58` are ancestors of HEAD.
