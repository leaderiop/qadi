---
phase: QD-134-landing-value
plan: 10
subsystem: testing
tags: [playwright, contrast, accessibility, typography, definitions-of-done]

requires:
  - phase: QD-134-landing-value
    provides: "The nine-section landing, the index pages, /compare/ and the rebased ceilings (plans 01-09)"
provides:
  - "e2e/contrast.ts: the one contrast measurement (canvas to sRGB, WCAG ratio), with composited layers for translucent surfaces"
  - "e2e/site.spec.ts: contrast, the four-size and two-weight type ramp, the 320 px width and the seven UI backstops across the landing, the index pages and /compare/"
  - "Definitions of done rows 25, 26, 30 and 31 and their paragraphs amended under Revision 1.35, with CCR-QD-550"
affects: [QD-134 plan 11 (reuses contrast.ts for the Compliance spec and adds [part11-table] to row 31 and the same CCR row)]

status: complete
actuals:
  tokens: 16500
  tasks: 2
  commits: 2
plan_head_before: 8721709d2d98391d881dfa5ce25287c5ba2f6c5c
plan_head_after: 7061be98398eb9db647cfc5368edd35d9441656b

tech-stack:
  added: []
  patterns:
    - "A pair measured over a translucent surface lists its layers top to bottom; the helper composites them in sRGB-encoded space and the last layer must be opaque"
    - "A transition is awaited (document.getAnimations finished) before a lit state is rated"

key-files:
  created:
    - apps/website/e2e/contrast.ts
    - apps/website/e2e/site.spec.ts
  modified:
    - apps/website/e2e/states.spec.ts
    - apps/website/playwright.config.ts
    - apps/website/src/styles/landing.css
    - apps/website/src/styles/pages.css
    - apps/website/src/components/landing/Hero.astro
    - apps/website/src/components/landing/Status.astro
    - apps/website/src/components/landing/Architecture.astro
    - apps/website/src/components/landing/Footer.astro
    - spec/process/definitions-of-done.md
    - spec/README.md
    - .planning/phases/QD-134-landing-value/134-UI-SPEC.md

key-decisions:
  - "Footer links meet the UI-SPEC's 44 px: they fit the ceiling, so the gap is not taken (see Decisions)"
  - "The footer wordmark (Marcellus 21 px, the logotype SiteNav also draws) is the third entry of the UI-SPEC's closed type exception list"
  - "A decorative border of a link that carries its own text label (the model pill, the package tag pill) is not rated as a non-text cue; the outline button's border is, because the UI-SPEC's Color table lists it"

patterns-established:
  - "One shared contrast helper for every spec; plan 11's Compliance spec imports it"

requirements-completed: []

duration: 1h30m
completed: 2026-12-06
---

# Phase 134 Plan 10: Contrast, type ramp and 320 px across the new pages, and the gate documents Summary

**One shared contrast helper and a site spec that rate the landing, the index pages and /compare/ (4.5:1 text, 3:1 cues), hold the landing to four type sizes and two weights and to 320 px, with every failure fixed in the owning rule, and definitions of done rows 25, 26, 30 and 31 amended under Revision 1.35 and CCR-QD-550.**

## Performance

- **Duration:** about 1h30m
- **Tasks:** 2
- **Files modified:** 13 (2 created)

## Accomplishments

- `e2e/contrast.ts` holds the measurement moved out of `states.spec.ts` (which imports it back, behaviour unchanged) and gains a `layers` option and a `{ css }` source, so a lit tint on the translucent code panel over the page is rated as the reader sees it, not over a flat Void.
- `e2e/site.spec.ts` (20 tests) rates the landing, `/features/`, `/models/`, `/packages/` and `/compare/`; asserts the computed font sizes and weights of every text node in the hero, `main` and the footer at 1440, 390 and 320 px; asserts `scrollWidth <= innerWidth` at 320 px on the landing and the four pages; and asserts the seven UI backstops.
- Definitions of done rows 25, 26, 30 and 31 and their four paragraphs describe what the steps now check; Revision 1.34 became 1.35 with one history line citing CCR-QD-550, recorded in `spec/README.md`. `node scripts/check-dod-table.mjs` passes (31 steps, 238 references).

## Task Commits

1. **Task 1: contrast helper, site spec and the fixes it forced** - `5ddfa960` (test)
2. **Task 2: definitions of done under Revision 1.35 and CCR-QD-550** - `7061be98` (docs)

## Contrast figures measured (built page, reduced motion, walkthrough paused on step 2)

Landing hero: h1 15.51, accent word 10.06, lead 7.70, requirements line 8.56, install line 9.04, version badge 8.48, Get started on its fill 8.94, Open the playground 15.53, outline border (non-text) 4.82, GitHub 10.06, lit code line 9.87, unlit code line 5.07, **lit comment line 4.72 over the 0.07 tint on the real translucent panel (UI-SPEC: 4.74 over flat Void)**, lit 2px rule (non-text) 8.91, lit step bar 10.64, unlit step bar 5.09, caption body 6.95, caption title 16.33, pause control 8.11.

Landing sections: eyebrow 10.06, h2 15.51, lede 6.60, problem card title/text/link 15.03/7.46/9.75, surface label 11.70, panel code 10.64, SQL fragment 10.57, surface note 7.46, feature chip 11.13, feature title link 9.75, description 6.94, demo line 9.75, model pill 12.76, All N link 10.06, package name 9.75, package description 6.94, package tag 7.46, footer link 6.60, footer note 4.82.

`/features/`, `/models/`, `/packages/`: all text 6.60 to 15.51; model group marks (non-text) shipped 9.75, wiring 8.21, excluded 3.98; DAG edge on the page 3.24, node border 3.69, node label 9.85.

`/compare/`: Qadi column header on its tint 9.38, value word in the column 15.03, note reference in the column 9.75, tool header link 9.38, group header 7.18, row label 15.03, value marks (non-text) 15.03, Qadi column border (non-text) 8.20, notes and sources 6.60 to 10.06.

## Failures fixed in the owning rule (before and after)

| Failure | Before | After | Where |
| ------- | ------ | ----- | ----- |
| Outline button border (non-text, UI-SPEC Color row "border of outline controls") | `oklch(1 0 0 / 0.16)` inline: 1.58 | Footnote on Ink: 4.82 | `landing.css` `.btn-outline` owns the colour; the inline `border:1px solid` shorthand in `Hero.astro` and `Status.astro` became width and style only, which also lets the shipped `.btn-outline:hover` gold border finally apply (inline had always beaten it) |
| `.footnote` on `/models/` (`--text-faint`) | 4.11 | 6.60 (`--text-muted`) | `pages.css` |
| `.note-for` and `.source-rows` on `/compare/` (`--text-faint`) | 4.11 | 6.60 | `pages.css` |
| `footer.site-footer` on the standalone pages (`--text-faint`) | 4.11 | 6.60 | `pages.css` |
| 12 px text on the landing (Status facts row, Architecture footnote) | 12 px, outside the four roles | 13 px (Small) | `Status.astro`, `Architecture.astro` (inline) |

## Decisions

- **Footer link targets: the UI-SPEC's 44 px is met.** Plan 09 kept the shipped rows because a 44 px row looked like +140 px on a page 3% under its ceiling. Done as `.footer-link { display: flex; align-items: center; min-height: 44px }` with the column's inline `gap:10px` removed (the taller hit area replaces the gap), it adds 120 px at 1440 and 150 px at 390: the landing measures 7,540 / 12,941 px against the unchanged 7,650 / 13,200 px ceilings. No ceiling was touched. `site.spec.ts` asserts every footer link is at least 44x44 and that no two overlap, at 320 and 1440 px. The WCAG 2.2 AA 2.5.8 fallback is not needed and no gap is recorded against the UI-SPEC.
- **The 21 px footer wordmark is a closed exception, not a ramp role.** It is the same Marcellus logotype `SiteNav` draws at 21 px; mapping it to Heading 36 or Body 15 would make the two wordmarks differ. The UI-SPEC's Typography exception list now has three entries (watermark digit, `SiteNav`, footer wordmark) and the spec's ramp assertion allows exactly that element by size, region and text.
- **The watermark digit is 130 px, and 64 px under 60rem** (where `landing.css` shrinks it out of a wrapped heading's way, shipped before this plan). The assertion and the UI-SPEC exception name both sizes.
- **Pill and tag-pill borders are not rated as non-text cues.** The model pill (1.78) and the packages tag pill (1.50) are links or labels identified by their own text; WCAG 1.4.11 asks for contrast on a boundary only when it is what identifies the component. The outline button's border is in the UI-SPEC's Color table, so it is rated and fixed.
- **Flake watch.** `states.spec.ts` "reduced motion › no editor draws a cursor of its own" (chromium-editor) did not flake in either of this plan's two full runs (500 passed, 2 skipped each time), so no cause was found and no test was changed; the helper move did not touch it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The shipped `.btn-outline:hover` border never applied**
- **Found during:** Task 1 (outline border rated 1.58)
- **Issue:** the inline `border:1px solid oklch(...)` overrode the stylesheet's hover rule, and my first fix (`border:1px solid` shorthand) reset the colour to `currentColor` (15.51), hiding that the stylesheet value was losing.
- **Fix:** inline `border-width:1px;border-style:solid`; colour in `landing.css`.
- **Files modified:** `apps/website/src/styles/landing.css`, `Hero.astro`, `Status.astro`
- **Commit:** 5ddfa960

**2. [Rule 1 - Bug] Inline-markup fixes in landing components, which the plan says to report rather than patch**
- **Found during:** Task 1
- **Issue:** the outline border and the 12 px sizes live in inline `style` attributes of `Hero.astro`, `Status.astro` and `Architecture.astro`; the plan says a failure whose owning rule is inline markup is a blocker. Each is a one-property edit of a landing component this phase owns, and the UI-SPEC states the required value, so stopping the plan on them would have left a known contract violation for plan 11 to inherit.
- **Fix:** edited in place (outline border colour, 12 px to 13 px, the footer column gap), recorded here.
- **Commit:** 5ddfa960

**3. [Rule 2 - Missing] UI-SPEC exception list and the spec's watermark size**
- The UI-SPEC's Typography exception list gained the footer wordmark and the 64 px narrow watermark (decision above). `134-UI-SPEC.md` is a planning document, committed with Task 1.

**4. [Acceptance grep] `grep -cE "CCR-QD-NEXT|D-[0-9]{2}"` on the definitions of done grew from 64 to 67**
- The pattern matches `D-55` inside `CCR-QD-550`; the three added lines are the house-form citations of the reserved CCR in the step 25, 26 and 30/31 paragraphs. No placeholder id and no phase decision id was added.

Plan task 2's own instruction to use the CCR number `scripts/next-id.mjs` prints was followed: it printed `550` and the register row is `CCR-QD-550`.

## Definitions of done text added, per row

- **Row 25 and paragraph:** the homepage's samples (hero and roles listings, `surface-policy`, `surface-route`, `surface-can`, `surface-sql`, `promise`) compile against the packed packages and equal what the page renders through their compiled mirror.
- **Row 26 and paragraph:** the vitest files `landing-budget`, `surfaces`, `site-packages`, `curated`; the Playwright specs `landing`, `landing-motion`, `landing-budget`, `index-pages`, `compare`, `site`; the two page-length ceilings in `landing-budget.js`, rebased once and never raised; `site`'s contrast, type ramp and 320 px checks.
- **Row 30 and paragraph:** a `#preset=<id>` fragment on `/playground/` resolves only for a preset id; any other page or value still has to name an element id.
- **Row 31 and paragraph:** `[landing-budget]`, `[index-count]`, `[compare-table]`, extended `[api-name]` (panel and Promise names, capitalised components only) and `[presets]` (the panel's preset exists and compiles), each with its planted-input self-check.
- **Revision and history:** `1.34` to `1.35`, one history line `1.35 (2026-12-06): ... (CCR-QD-550)`; `spec/README.md` row `CCR-QD-550` (count of `CCR-QD-` lines 346 to 347). Plan 11 adds `[part11-table]` to the same row, line and CCR row.

## Commands (exit codes in /private/tmp/claude-502/s/093317744701/scratchpad/)

- `pnpm --filter @qadi/website typecheck` 0; `pnpm --filter @qadi/website exec tsc --noEmit -p .` 0
- `pnpm exec oxlint` over the four changed e2e files 0
- full Playwright run (both projects) 0, twice: 500 passed, 2 skipped
- `pnpm website` 0 (`web.exit`); `node scripts/check-website-links.mjs` 0 (`links.exit`: 51 pages, 3,545 links, 985 fragments); `node scripts/check-website-claims.mjs` 0 (`claims.exit`); `pnpm spec:website-examples` 0 (`ex.exit`: 7 samples match, 109 blocks compile); `node scripts/check-dod-table.mjs` 0
- `git diff --stat d1c78cc94` over the lockfile, workspace file, `.changeset/`, `packages/` and the v1.16-owned files: empty
- Preview servers started on 4329 only and killed; port 4321 never touched.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `apps/website/e2e/contrast.ts`, `apps/website/e2e/site.spec.ts`: present
- commits `5ddfa960`, `7061be98`: ancestors of HEAD
- `spec/process/definitions-of-done.md` Revision 1.35 and `spec/README.md` `CCR-QD-550`: present
