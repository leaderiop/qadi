---
phase: QD-134-landing-value
plan: 08
subsystem: ui
tags: [astro, landing, section-chrome, accessibility, playwright]

requires:
  - phase: QD-134-landing-value
    provides: "split landing components (plans 01-03), static divider and server-rendered regions (plan 07)"
provides:
  - "SectionHead.astro: landmark, divider, watermark, eyebrow, h2 and lede from one pageSections entry"
  - "sectionById(id) in landing-content.js, throwing on an unknown id"
  - "Tightened section chrome (padding 32/48, divider 32, lede gap 24, hero 72/48)"
affects: [QD-134 plan 09 (restructure renumbers through pageSections alone), plan 11]

status: complete
actuals:
  tokens: 40000
  tasks: 2
  commits: 2
plan_head_before: bc81cf9123fd102c81f731cc9a521a3dfdc048a8
plan_head_after: a5ffe82d0348f0fca1a816e4f7080451862c9d84

tech-stack:
  added: []
  patterns:
    - "Section chrome is one component plus one CSS block; a section passes its pageSections entry and fills the heading, lede and default slots"

key-files:
  created:
    - apps/website/src/components/landing/SectionHead.astro
  modified:
    - apps/website/src/data/landing-content.js
    - apps/website/src/styles/landing.css
    - apps/website/src/components/SectionDivider.astro
    - apps/website/src/components/landing/Hero.astro
    - apps/website/src/components/landing/Problem.astro
    - apps/website/src/components/landing/Surfaces.astro
    - apps/website/src/components/landing/Features.astro
    - apps/website/src/components/landing/Models.astro
    - apps/website/src/components/landing/Packages.astro
    - apps/website/src/components/landing/Api.astro
    - apps/website/src/components/landing/Roles.astro
    - apps/website/src/components/landing/Architecture.astro
    - apps/website/src/components/landing/Proof.astro
    - apps/website/src/components/landing/Status.astro
    - apps/website/e2e/landing.spec.ts

key-decisions:
  - "SectionHead takes the h2 as a `heading` prop or a `heading` slot (Models and Packages carry markup or an expression) and the lede as a `lede` slot, so no section's text or inline element changed"
  - "A section with no lede gets an h2 bottom margin of 24 px (class no-lede), so the lede-to-content gap is 24 px whether or not a lede exists"

requirements-completed: []

duration: about 40 min
completed: 2026-12-06
---

# Phase QD-134 Plan 08: Section chrome from one component Summary

**All ten numbered sections now render their landmark, number, eyebrow, heading and lede from `pageSections` through `SectionHead`, with the UI-SPEC's tighter spacing; no content, order or numbering moved.**

## Accomplishments

- `SectionHead.astro` renders `<section id class="reveal landing-section" tabindex="-1" aria-labelledby="<id>-title">`, the divider, the aria-hidden watermark digit, the `n · title` eyebrow, the `h2` and the lede. No `<style>` or `<script>`; the rules are one block in `landing.css`.
- `sectionById` throws `[sections] no section "<id>"` for an unknown id (T-134-20).
- Chrome values: section padding 32 px top and 48 px bottom, eyebrow 13 px mono caps 600 at 0.12em, `h2` 36 px (`clamp(1.75rem, 6vw, 2.25rem)` under 40rem), lede gap 24 px, divider margin 32 px, hero padding 72 px and column gap 48 px (48 px top and 32 px bottom under 640 px).
- `landing.spec.ts`: section 01 is a landmark labelled by its h2 with an eyebrow at weight 600; every `pageSections` entry is a `section.landing-section` in order with its `n · title` eyebrow and an `h2` label, and the rail's `data-section` ids equal the list.

## Measured landing height (1440x900 and 390x844)

Method as plan 01: `scrollHeight` after `load`, `document.fonts.ready` and 1,500 ms, fonts stubbed by `e2e/fixtures.ts`, `astro preview` of the production build, three runs each (identical every run).

| Viewport | After this plan | Plan 01 baseline | Ceiling (`LANDING_BUDGET.ceilings`) | Gap to ceiling |
|----------|-----------------|------------------|--------------------------------------|----------------|
| 1440x900 | 8,341 px | 8,146 px | 6,500 px | 1,841 px |
| 390x844 | 14,652 px | 14,139 px | 11,500 px | 3,152 px |

The figures are above plan 01's baseline because plans 02-07 added content (section 02, the Why one Schema panel, the closing actions) after it. I did not re-measure the page immediately before this plan's second commit (no stash or checkout is allowed here), so the chrome saving itself is not isolated; the remaining gap is the restructure plan's to close.

## Task Commits

1. **Task 1 (tracer): SectionHead and section 01** - `c90a4292` (refactor)
2. **Task 2: the nine other sections, spacing, spec** - `a5ffe82d` (refactor)

## Verification (exit codes captured in the scratchpad)

- `pnpm --filter @qadi/website typecheck`: 0; `pnpm --filter @qadi/website exec tsc --noEmit -p .`: 0.
- `pnpm website`: 0 (463 passed, 2 skipped).
- `node scripts/check-website-claims.mjs`: 0; `node scripts/check-website-links.mjs`: 0.
- Acceptance: `<section id="` appears 10 times in `dist/index.html`; `sec-num` appears in `landing/*.astro` only in `SectionHead.astro`; `margin-bottom:52px` count in `SectionDivider.astro` is 0; `measure-landing.spec.ts` deleted.

## Deviations from Plan

- **Packages lede kept as is.** Its line is a 13 px mono facts line, not a 15 px lede, so it stays in the default slot (its bottom margin went from 40 to 24 px to meet the lede gap) instead of the `lede` slot.
- **Surfaces lede colour.** It was Testimony, Bright and now takes the shared lede colour Testimony (the UI-SPEC's role for ledes on Ink).

## Known Stubs

None.

## Threat Flags

None. T-134-20 is mitigated (numbers render only through `SectionHead` from `sectionById`; the e2e compares sections and rail with `pageSections`).

## Self-Check: PASSED

SectionHead.astro found; commits `c90a4292` and `a5ffe82d` found in `HEAD` history.
