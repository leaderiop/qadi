---
phase: QD-135-site-ux
plan: 09
subsystem: website-landing
tags: [playwright, cross-engine, page-length, spacing, landing-budget]
requires: [135-01, 135-08]
provides:
  - landing-motion and landing-budget run in Chromium, Firefox and WebKit
  - the landing at most 7,370 / 13,022 px in every engine, 100 px or more under the unchanged ceilings
  - a second dated record (`selfHosted`) in landing-budget.js, its margin pinned
affects: [landing, e2e]
key-files:
  modified:
    - apps/website/playwright.config.ts
    - apps/website/test/playwright-config.test.ts
    - apps/website/e2e/landing-motion.spec.ts
    - apps/website/src/styles/landing.css
    - apps/website/src/data/landing-budget.js
    - apps/website/test/landing-budget.test.ts
decisions:
  - "Two of the three planned spacing levers were enough; the hero padding lever was not applied"
metrics:
  duration: about 35 minutes
  completed: 2026-12-07
status: complete
actuals:
  tasks: 3
  commits: 3
plan_head_before: b18c65baa8dca1cbe65e7dc7fa2f9b0197b5ce44
plan_head_after: b0b0d8be410bb2582cc24ccb80440dbb3a5dcc22
---

# Phase 135 Plan 09: Cross-engine landing motion and page length Summary

The landing's motion and page-length specs now run in Chromium, Firefox and WebKit, and two spacing levers bring the real-font page under both unchanged ceilings with 178 px or more to spare in every engine (answers 134-UAT test 2, the real-font 13,231 px at 390).

## Engines and versions

macOS 26.6.2 arm64, Playwright 1.65.0, Chromium 158.0.8127.18, Firefox 159.0, WebKit 27.2, `astro preview` of the production build, 1440x900 and 390x844, `load` plus `document.fonts.ready` plus 1,500 ms.

## Heights before the trim (largest of three runs; all three runs were identical per engine)

| Engine | 1440x900 | ceiling 7,650 | 390x844 | ceiling 13,200 |
|--------|---------:|--------------:|--------:|---------------:|
| Chromium | 7,514 | under by 136 | 13,160 | under by 40 |
| Firefox | 7,576 | under by 74 | 13,238 | OVER by 38 |
| WebKit | 7,514 | under by 136 | 13,228 | OVER by 28 |

Before the trim the spec failed the mobile ceiling in Firefox and WebKit (the new cross-engine reach exposed it, as the plan anticipated).

## Levers and effect (px saved, 1440 / 390, per engine)

| Lever | Chromium | Firefox | WebKit |
|-------|----------|---------|--------|
| 1. below 640 px, `.landing-section` padding-top 32 to 24, padding-bottom 48 to 32 (24 px for each of 9 sections) | 0 / 216 | 0 / 216 | 0 / 216 |
| 2. at every width, `.landing-section` bottom padding 48 to 32 | 144 / 0 (mobile already 32 after lever 1) | 144 / 0 | 144 / 0 |
| 3. below 640 px, `.hero-grid` padding `48px 20px 32px` to `32px 20px 24px` | not applied, not needed | | |

After lever 1 alone: desktop unchanged (Firefox 7,576, over the 7,550 target), mobile Chromium 12,944, Firefox 13,022, WebKit 13,012. Lever 2 brought desktop under target. Stopped there per the plan.

## Heights after the trim (largest of three runs; all three identical per engine)

| Engine | 1440x900 | margin to 7,650 | 390x844 | margin to 13,200 |
|--------|---------:|----------------:|--------:|-----------------:|
| Chromium | 7,370 | 280 | 12,944 | 256 |
| Firefox | 7,432 | 218 | 13,022 | 178 |
| WebKit | 7,370 | 280 | 13,012 | 188 |

Targets (7,550 / 13,100) met in all three engines. Both values changed (`48px` to `32px`, `32px` to `24px`) are on the 4/8/16/24/32/48/64 scale; no copy moved; no ceiling, `ceilingOf` or the stubbed record's figures changed.

## Task commits

| Task | Commit | Message |
|------|--------|---------|
| 1 | 2be798051 | test(135-09): motion and page length run in three engines |
| 2 | de99d55f6 | fix(135-09): the landing fits its ceilings with 100 px to spare in three engines |
| 3 | b0b0d8be4 | docs(135-09): the landing budget records the self-hosted measurement |

## What was built

- `CROSS_ENGINE` gains `landing-motion` and `landing-budget`; `playwright-config.test.ts` pins both for Firefox and WebKit.
- Motion: the 12 `landing-motion` tests pass in all three engines with no page-script change (Space and Enter, reduced-motion start, live reduced-motion switch all hold). The spec had no mouse-click check on the pause controls, so one was added (click pauses, second click resumes, each region); it passes in all three.
- `landing.css`: the two levers above, with a one-line comment.
- `landing-budget.js`: `selfHosted` record (2026-12-07, per-engine figures, engine versions, OS); the stubbed record's figures are byte-identical, its `condition` gains the closing sentence naming which record sets the ceilings and which the spec measures under; typedef and module comment extended.
- `landing-budget.test.ts`: `the self-hosted record (SUX-03)` pins date format, `self-hosted` in the condition, engine names and viewports, every figure at least 100 px under its ceiling, and that the stubbed condition still says `stubbed`.

## Verification

- `landing-motion`, `landing-budget`, `landing`, `site` specs: 99 passed in chromium, firefox and webkit (the latter two run the cross-engine set only).
- `landing-budget.test.ts` 14 passed; `playwright-config.test.ts` 7 passed; `astro check` 0 errors; `scripts/check-website-claims.mjs` exit 0 (`[landing-budget]` 9 of 9 sections, 2 of 2 regions, ceilings 7650 / 13200 unchanged).
- Visual check on a scratch preview (port 4331, killed): at 390 and 1440 the section 02 eyebrow sits clear of the previous section's end.

## Deviations from Plan

None - plan executed as written, with one small addition: the mouse-click pause/resume test (the plan's truth names "by mouse"; the existing spec only drove keys). No page-script fix was needed.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

All three commits exist on `website`; the six modified files are committed; `git diff` of `landing-budget.js` in Task 2's commit was empty.
