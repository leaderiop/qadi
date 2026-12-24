---
phase: QD-135-site-ux
plan: 05
subsystem: website-header
tags: [header, responsive, a11y, claims-gate, starlight]
requires: [135-03, 135-04]
provides:
  - "one header row at every matrix width in three engines, with whole 44 px targets"
  - "MobileMenuFooter: the six-link list and GitHub in the docs mobile menu"
  - "[site-header] claims-gate family"
affects: [135-07]
key-files:
  created:
    - apps/website/src/components/MobileMenuFooter.astro
  modified:
    - apps/website/src/components/SiteNav.astro
    - apps/website/src/components/Header.astro
    - apps/website/src/styles/starlight.css
    - apps/website/astro.config.mjs
    - apps/website/e2e/header.spec.ts
    - scripts/lib/website-head.mjs
    - scripts/check-website-claims.mjs
  deleted:
    - apps/website/src/components/Sidebar.astro
key-decisions:
  - "Sidebar.astro and its config entry deleted: MobileMenuFooter is the only copy of the link list in the docs drawer"
  - "The standalone panel uses `@media not all and (min-width: 45rem)`, the exact complement of the 45rem tier, so no `max-width` block with a fractional bound is needed"
  - "SiteNav renders one tree through a dynamic `Shell` (`header` or `Fragment`) instead of two copies of the markup"
  - "The docs menu's GitHub row carries `data-menu-github`, not `data-menu-link`, so `data-menu-link` is exactly the six NAV_LINKS rows"
status: complete
commits: 3
plan_head_before: bb6af19e7
plan_head_after: 33d36670
actuals:
  tokens: 60000
  tasks: 3
  commits: 3
---

# Phase 135 Plan 05: The one header at every width Summary

One header row from 360 to 1920 px in Chromium, Firefox and WebKit with 44 px targets, the same six links and GitHub in the docs mobile menu, and a `[site-header]` gate that holds every built page to `NAV_LINKS`.

## Tiers as built (`SiteNav.astro`, mobile-first, lower bounds inclusive)

| Width | Lockup | List | GitHub | Padding |
|-------|--------|------|--------|---------|
| below 45rem | star, "qadi", divider, قاضي | closed panel behind the 44 px hamburger | word in the panel | 20px |
| 45rem | star, "qadi" | inline row, gap 0 | icon only | 24px |
| 60rem | adds divider and قاضي | gap 8px | icon only | 48px, brand gap 32px |
| 80rem | adds "· the judge" | same | icon and "GitHub" | 48px |

Docs (`Header.astro`): on a page with a sidebar the list and GitHub hide below 50rem and the lockup keeps the divider and قاضي there (`has-sidebar` class, rule specificity above SiteNav's); the 404 splash has no sidebar, so it takes the standalone hamburger, panel and tiers. `starlight.css`: `--sl-nav-height: 4.25rem`, `--sl-menu-button-size: 2.75rem`, a 1px Footnote border on the menu button, and `.sl-skip-link` follows the standalone recipe.

No width in `WIDTHS` needed a change after the tiers were written: the matrix passed on `/features/` and `/docs/` in all three engines on the first run that had the correct markup.

## Task commits

| Task | Commit | Result |
|------|--------|--------|
| 1 tracer: header tiers, 44 px targets, matrix spec | f2525d61 | header, wordmark and nav specs: 72/72 in three engines |
| 2 docs parity, MobileMenuFooter, Sidebar removed | 63f2d324 | header spec 72/72 in three engines; full Chromium project 372 passed, 2 skipped |
| 3 `[site-header]` gate | 33d36670 | 11 planted cases; the 51 built pages pass; oxlint clean |

The tracer gate (task 1's proof end to end in three engines) passed before task 2 started.

## Deviations from Plan

**1. [Rule 1 - Bug] Starlight's menu-button restyle never applied.** `starlight.css` targeted `starlight-menu-button button`, an element Starlight 0.42 no longer renders; the button is `button.sl-menu-button`, so the shipped menu button was still Starlight's filled circle (an Angles-Not-Circles violation) and the 2.75rem token had nothing to size. Rewrote the three rules against `.sl-menu-button` (open state `:has(~ :popover-open)`) and added its own focus ring, since it sits outside `header.header`. Commit 63f2d324.

**2. [Plan acceptance] `grep -c` counts lines, and built HTML is one line.** `grep -c 'data-nav-link' dist/features/index.html` prints `1`, and `grep -c 'data-menu-link' dist/docs/index.html` also `1`, not `6`. The counts of occurrences (`grep -o ... | wc -l`) are `6` and `6`, which is what the criteria mean. The other acceptance counts match (`max-width` blocks 0, `translateY(-1px)` 0, `prefers-reduced-motion` 1, `Sidebar:` 0, `sl-nav-height: 4.25rem` 1).

**3. [Plan] Task 1 spec scope.** To keep task 1's commit green, its matrix and 44 px loops covered `/features/` only; task 2 widened both to `/docs/`.

**4. [Process] No plan commit ledger.** `git rev-parse --git-dir` for this worktree resolves under the main repository's `.git/worktrees/`, which the run rules forbid writing to. `commits` is measured from the known base `bb6af19e7` (`git rev-list --count bb6af19e7..HEAD` is 3 before this summary's commit).

The 404 route name in the plan (`/no-such-page/`) works as written: the preview serves `404.html`.

## Notes for plan 07 and the orchestrator

- The standalone header has no Search yet and the docs Search is still Starlight's restyled button; the matrix passes with that. Plan 07 adds Search to the width budget (the UI-SPEC estimate leaves about 65 px of slack at 720).
- Landing heights after the header change: desktop 7514 of 7650, mobile 13160 of 13200 (the owner-decided ceilings, unchanged). The mobile figure has 40 px of headroom.
- Between 45rem and 60rem the empty `.wordmark-pair` stays in the brand link as a zero-width flex item, adding one 8px gap. Harmless; left alone.
- The docs mobile menu drops Starlight's default footer content (social icons, theme and language selects). The docs are dark-only, single-language, and `ThemeSelect` is already empty, so nothing visible is lost; GitHub is a row.
- `.planning/config.json` and `.planning/state.json` were left uncommitted, as instructed.

## Known Stubs

None.

## Threat Flags

None. T-135-08 is mitigated: planted cases run before the stated skip on every invocation, an all-control table reports "no planted case", and a page without `data-site-nav` fails (`0 header lists`).

## Self-Check: PASSED

Files found: MobileMenuFooter.astro, SiteNav.astro, Header.astro, header.spec.ts, website-head.mjs; Sidebar.astro absent. Commits f2525d61, 63f2d324 and 33d36670 are on `website`.
