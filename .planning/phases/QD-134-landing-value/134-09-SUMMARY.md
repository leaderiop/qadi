---
phase: QD-134-landing-value
plan: 09
subsystem: ui
tags: [astro, landing, restructure, budget, playwright]

requires:
  - phase: QD-134-landing-value
    provides: "SectionHead, sectionById, PauseControl, the two server-rendered regions, the index pages and the budget module (plans 01-08)"
provides:
  - "The nine-section landing: pageSections with n from the position, pickNamed and the curated sets, Ships, Sits, the outcome hero, the reader's problem, static API chips, the rebuilt footer"
  - "The marquee, canvas, cycles, collapses, role DAG section, compare recap and inline js class script deleted with their script and style code"
  - "The structural [landing-budget] guard wiring, prepared and proven against the built page but NOT switched on (patch in the scratchpad)"
affects: [QD-134 plan 10, plan 11, the owner's decision on the page-length ceilings]

status: partial
actuals:
  tokens: 150000
  tasks: 2
  commits: 2
plan_head_before: 308f6df8903211dff8cbf30d3067ada4c2acda49
plan_head_after: 60e3fc31ac4d87594727b9214ccb2b0d582b75d3

tech-stack:
  added: []
  patterns:
    - "A landing set is named in landing-content.js and picked with pickNamed, which throws on a missing, repeated or empty name"
    - "Section 05 renders from compare.js (groups, whenNotToUse.slice(0, 3), countWord); nothing is retyped from /compare/"

key-files:
  created:
    - apps/website/src/components/landing/Ships.astro
    - apps/website/src/components/landing/Sits.astro
    - apps/website/test/curated.test.ts
  modified:
    - apps/website/src/data/landing-content.js
    - apps/website/src/pages/index.astro
    - apps/website/src/components/landing/Hero.astro
    - apps/website/src/components/landing/Problem.astro
    - apps/website/src/components/landing/Packages.astro
    - apps/website/src/components/landing/Api.astro
    - apps/website/src/components/landing/Architecture.astro
    - apps/website/src/components/landing/Footer.astro
    - apps/website/src/scripts/landing.js
    - apps/website/src/styles/landing.css
    - apps/website/DESIGN.md
    - apps/website/PRODUCT.md
    - apps/website/e2e/landing.spec.ts
  deleted:
    - apps/website/src/components/landing/Features.astro
    - apps/website/src/components/landing/Models.astro
    - apps/website/src/components/landing/Roles.astro

key-decisions:
  - "Task 3 (the guard and the height spec) is NOT committed: the page is 7,691 px desktop and 13,636 px mobile against ceilings of 6,500 and 11,000, and every low-risk lever measured leaves it over. Per the orchestrator's note the guard stays off and the gap is reported instead of a ceiling raised or the guard weakened"
  - "STATE.md was not advanced (state.advance-plan not called) because the plan is not complete; the continuation that finishes Task 3 calls it once"

requirements-completed: []

duration: about 2 h
completed: 2026-12-06
---

# Phase QD-134 Plan 09: The restructure Summary

**The landing is now nine sections with an outcome hero, the reader's problem, curated "what ships" and packages, a "where it sits" summary rendered from the compare data and no loop beyond the two marked regions, but it is 1,191 px (desktop) and 2,636 px (mobile) over its ceilings, so Task 3 (the guard and the height spec on) was not committed.**

## Status: partial, Tasks 1 and 2 done, Task 3 blocked on page length

The orchestrator's instruction for this case was to stop before switching the guard on and report the measured figures and the gap per section. Nothing was raised or weakened.

### Final measured heights (HEAD `60e3fc31a`, same method as plan 01: fonts stubbed, `load`, `document.fonts.ready`, 1,500 ms)

| Viewport | Measured | Ceiling (`LANDING_BUDGET.ceilings`) | Over by | Headroom |
|----------|----------|--------------------------------------|---------|----------|
| 1440x900 | 7,691 px | 6,500 px | 1,191 px (18.3 %) | negative |
| 390x844 | 13,636 px | 11,000 px | 2,636 px (24.0 %) | negative |

The orchestrator's brief said plan 08 left the page at 8,341 / 14,652 px; this plan removed 650 px (desktop) and 1,016 px (mobile) of the 1,841 / 3,652 px needed.

### Per section, against the UI-SPEC targets (px)

| Block | Desktop now | Target | Mobile now | Target |
|-------|-------------|--------|------------|--------|
| hero | 861 | 640 | 1,574 | 1,000 |
| 01 problem | 597 | 540 | 1,016 | 900 |
| 02 surfaces | 919 | 660 | 1,471 | 1,080 |
| 03 ships | 932 | 780 | 2,019 | 1,600 |
| 04 packages | 794 | 660 | 1,472 | 1,310 |
| 05 sits | 618 | 460 | 883 | 950 |
| 06 api | 750 | 620 | 1,394 | 700 |
| 07 architecture | 782 | 700 | 1,487 | 1,100 |
| 08 proof | 506 | 540 | 820 | 860 |
| 09 status | 538 | 460 | 968 | 700 |
| footer | 329 | 300 | 466 | 450 |

The overrun is in sections plans 02-07 built (hero code panel, surfaces, architecture, api, status) as much as in this plan's own. This plan's new sections are within 90-160 px of target on desktop; section 05 on mobile is under target.

### Levers measured, by injecting CSS into the built page (not committed)

| Set | Desktop | Mobile |
|-----|---------|--------|
| as committed | 7,691 | 13,636 |
| A: feature description clamp 3 lines, package description clamp 2 lines, model pills 10 px padding and 6 px gap (all eight fit one row at 1440) | 7,607 | 13,522 |
| B: A plus code-region line-height 1.5 and 12 px padding, hero code line-height 1.5 and 1 px line padding, trace line-height 1.6, api rows 8 px block padding | 7,420 | 13,196 |
| C: B plus the api table at 760 px minimum width on mobile | 7,420 | 12,791 |

Even C leaves 920 px (desktop) and 1,791 px (mobile) over. Closing it needs content decisions that are outside this plan's authority (D-02: never raise a ceiling; the requirements need the content): for example dropping or collapsing the "Why one Schema" panel (about 250 px), the Promise callout (about 330 px), the surfaces SQL notes, the architecture note, or the hero code panel's line count, or re-opening the ceilings with the owner.

### What is prepared for the continuation

- `/private/tmp/claude-502/s/093317744701/scratchpad/p9-t3-guard.patch` wires `[landing-budget]` into `scripts/check-website-claims.mjs` (HTML, linked stylesheets, scripts reachable from `pageRoots`/`closure`). Applied to the committed tree it passes: `[landing-budget] 9 section(s) of 9, 2 region(s) of 2, no loop, no collapse (ceilings desktop 6500 px, mobile 11000 px, recorded 2026-12-06)`. So the structure and motion budget already holds; only the height does not.
- `/private/tmp/claude-502/s/093317744701/scratchpad/p9-t3-landing-budget.spec.ts` is the height spec (both viewports, `LANDING_BUDGET.ceilings`, the measured figure attached as an annotation). It fails today by the figures above and so was not added. The `landing-motion.spec.ts` additions (two `[data-animated-region]`, no `Infinity` animation at load and after 6 s) and the `landing-budget` entry in `chromium-editor`'s `testIgnore` were also left for the final commit.

## Accomplishments

- `pageSections` is the nine sections in D-01's order with `n` derived from the position; the rail, watermarks, eyebrows and the footer's anchors follow it. `marqueeItems` is gone.
- `pickNamed(list, names, key, listName)` throws `[curated] "<name>" is not in <list>`, `"<name>" is named twice` and `no names for <list>`; `curatedFeatures` (6), `curatedModels` (8) and `curatedPackages` (5) are picked by name. `curated.test.ts` (12 tests) pins the throws, the order, the counts and that each curated model and feature has an anchor on its index page.
- Section 03 (`Ships.astro`): six feature cards with the demo line always visible and no focus stop, the eight-pill models strip linking `/models/#slug`, and "All 14 features" / "All 34 models". Section 04: five packages through `pickNamed` over the joined rows (`@qadi/effect-ui` shows "not yet on npm" from the facts), the Promise callout and "All 10 packages". Section 05 (`Sits.astro`): three categories, the first three `whenNotToUse` lines and "Compare all seven tools", all from `compare.js`.
- Hero: the h1 states the outcome ("Write an access rule once. Your API, UI and queries follow it."), carries no `.hero-in` and measures opacity 1 at load; the lead states `effect@<peer>` and, while the version starts with `0.`, "it is pre-1.0, so the API may still move"; Get started, Open the playground, GitHub in order; the install button is 44 px high. The canvas mount and its pause button are gone.
- Section 01 is four static statements in LAND-02's order, each with one link, rendered identically with scripts off and under reduced motion (e2e). Section 06 shows both chips at rest with no pause control.
- Deleted with their code: the marquee, compare recap, feature highlight cycle, API chip cycle, model count-up, drift demo (`floaty`, `driftOut`, `driftAlarm`, `dashFlow`), role DAG section (it lives on `/models/`), every collapse, glossary tooltips, hero canvas and the inline `.js` class script. `--marquee-label` is removed from `landing.css` (the guard forbids the word in a stylesheet).
- `DESIGN.md` and `PRODUCT.md`: no marquee, drift warning, `+N more` toggles or replay control remain (`grep -ci marquee DESIGN.md` is 0); the landing ramp is stated as four sizes and two weights with the watermark and wordmark outside it; the button padding, section padding and card padding match the page; PRODUCT.md describes the outcome headline and "Get started".

## Task Commits

1. **Task 1 (tracer): nine sections, curated sets, where it sits, the old sections gone** - `c27010eaf`
2. **Task 2: the outcome hero and the reader's problem** - `60e3fc31a`
3. **Task 3: the guard and the height spec** - not committed (see Status)

## Verification (exit codes in the scratchpad `f9-*.exit` and `p9-t2-website.exit`)

- `pnpm website`: 0 on the Task 1 tree (469 passed) and on the Task 2 tree (475 passed, 2 skipped), both projects.
- `pnpm --filter @qadi/website typecheck`: 0. `pnpm --filter @qadi/website exec tsc --noEmit -p .`: 0.
- `node scripts/check-website-claims.mjs`: 0. `node scripts/check-website-links.mjs`: 0. `pnpm spec:website-examples`: 0.
- `oxlint` on landing.js, landing-content.js, curated.test.ts and landing.spec.ts: no output.
- Acceptance: card-toggle/pill-toggle/card-extra/pill-extra/data-more/compare-recap/marquee count in `dist/index.html` 0; `<section id="` 9; `infinite` in the landing HTML 0 and in its linked CSS and script 0 (it appears only in the editor and worker chunks, which the landing never loads); `font-weight: 500` in `src/components/landing/` and `landing.css` 0.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Architecture lede referred to a removed section**
- **Found during:** Task 1 (copy scan after deleting the role DAG section)
- **Issue:** "including the role DAG you just saw resolve u1's permissions" pointed at a section that no longer exists on the landing.
- **Fix:** reworded to "the same policy as the hero's walkthrough ... (the role DAG resolves u1's permissions)".
- **Files modified:** `apps/website/src/components/landing/Architecture.astro`
- **Commit:** `c27010eaf`

**2. [Rule 3 - Blocking] `--marquee-label` token had to leave `landing.css`**
- **Found during:** Task 1 (the planted `[landing-budget]` marker list forbids the word `marquee` in a stylesheet)
- **Fix:** removed the token and the scrollbar hover now uses `--footnote-gold`; `marquee-label` also left DESIGN.md's front matter.
- **Commit:** `c27010eaf`, `60e3fc31a`

### Plan items not delivered

- Task 3 (guard on, height spec, motion-spec extension, `chromium-editor` ignore) and its single commit, for the reason above. `state.advance-plan` was not called and no LAND requirement or ROADMAP row was marked, because the plan is not complete.
- The plan asked for the footer links at 44 px high; they were left at the shipped 13 px rows (a 44 px row would add about 140 px to a page that is already over budget).
- The footer wordmark (21 px) and the footer headings' size were not brought into the four roles beyond 13 px text; plan 10's ramp assertion owns any remainder.

## Known Stubs

None.

## Threat Flags

None. T-134-21 (a loop or third region) is mitigated in the browser: both tests pass and the structural guard passes on the built page; it is not yet enforced by the gate. T-134-24 (a quietly raised ceiling) is untouched: `landing-budget.js` is unchanged.

## Self-Check: PASSED

Files found: Ships.astro, Sits.astro, curated.test.ts; Features.astro, Models.astro and Roles.astro absent. Commits `c27010eaf` and `60e3fc31a` are in `HEAD` history. The summary reports `status: partial` because Task 3 is open.
