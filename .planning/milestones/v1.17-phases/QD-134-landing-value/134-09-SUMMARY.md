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
  - "[landing-budget] judging the built landing and the height spec at both viewports, switched on in the plan's last task"
  - "Page-length ceilings rebased by the owner (D-02b): 7,650 px desktop and 13,200 px mobile, derived by a rule in landing-budget.js"
affects: [QD-134 plan 10, plan 11, Phase 135 (fonts)]

status: complete
actuals:
  tokens: 190000
  tasks: 3
  commits: 4
plan_head_before: 308f6df8903211dff8cbf30d3067ada4c2acda49
plan_head_after: f2bb8c62ec0210c72890a7fe659c8cc7c1fd057e

tech-stack:
  added: []
  patterns:
    - "A landing set is named in landing-content.js and picked with pickNamed, which throws on a missing, repeated or empty name"
    - "Section 05 renders from compare.js (groups, whenNotToUse.slice(0, 3), countWord); nothing is retyped from /compare/"
    - "A ceiling is ceilingOf(measured): the figure plus 3 %, rounded up to 50 px, never typed"

key-files:
  created:
    - apps/website/src/components/landing/Ships.astro
    - apps/website/src/components/landing/Sits.astro
    - apps/website/test/curated.test.ts
    - apps/website/e2e/landing-budget.spec.ts
  modified:
    - apps/website/src/data/landing-content.js
    - apps/website/src/data/landing-budget.js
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
    - apps/website/e2e/landing-motion.spec.ts
    - apps/website/test/landing-budget.test.ts
    - apps/website/playwright.config.ts
    - scripts/check-website-claims.mjs
  deleted:
    - apps/website/src/components/landing/Features.astro
    - apps/website/src/components/landing/Models.astro
    - apps/website/src/components/landing/Roles.astro

key-decisions:
  - "D-02b (owner, 2026-12-06): after the restructure the page measured 7,691 / 13,636 px, shorter than the original 8,146 / 14,139 px but over D-02's 80 % ceilings (6,500 / 11,000). Safe CSS tightening was applied and the ceilings were rebased once to the trimmed figure plus about 3 %, by a rule in landing-budget.js. The 80 % target was NOT met. The rebased ceilings are never raised"
  - "Task 3 was first stopped (the guard stayed off) because the page did not fit; D-02b let it finish, so the guard, the height spec and the motion additions are in the plan's last commit, as D-09a requires"

requirements-completed: []

duration: about 3 h
completed: 2026-12-06
---

# Phase QD-134 Plan 09: The restructure Summary

**The landing is nine sections with an outcome hero, the reader's problem, curated "what ships" and packages, a "where it sits" summary rendered from the compare data and no loop beyond the two marked regions; `[landing-budget]` and the height spec are on, at ceilings rebased by the owner to 7,650 px (desktop) and 13,200 px (mobile).**

## Final measured heights and headroom

Method as plan 01: fonts stubbed (`e2e/fixtures.ts`), `astro preview` of the production build, `load`, `document.fonts.ready`, 1,500 ms, three runs each, identical every run.

| Viewport | Original (plan 01) | After restructure | Trimmed (recorded) | Ceiling | Headroom |
|----------|--------------------|-------------------|--------------------|---------|----------|
| 1440x900 | 8,146 | 7,691 | 7,420 px | 7,650 px | 230 px (3.1 %) |
| 390x844 | 14,139 | 13,636 | 12,791 px | 13,200 px | 409 px (3.2 %) |

**The 80 % target was not met.** The first rule (80 % of the plan 01 figure, 6,500 / 11,000 px) is superseded by D-02b. Both headrooms are under 5 %: flagged as a CI-font risk for Phase 135, which owns the fonts (ubuntu CI's fallback fonts may measure taller, research A1). The page is 8.9 % (desktop) and 9.5 % (mobile) shorter than before this phase's restructure, and the rebased ceilings are never raised.

Per section after tightening (desktop / mobile px): hero 772 / 1,468, problem 597 / 1,016, surfaces 870 / 1,361, ships 869 / 1,968, packages 773 / 1,393, sits 618 / 883, api 702 / 941, architecture 782 / 1,440, proof 506 / 820, status 538 / 968, footer 329 / 466.

## Tightening applied (Task 3, CSS only, content unchanged)

- Feature descriptions clamp to 3 lines, package descriptions to 2 (the full text is on `/features/` and `/packages/`).
- The 8 model pills fit one row at 1440 (10 px side padding, 6 px gap, still 32 px high).
- Code regions: line-height 1.5, 12 px vertical padding. Hero code: line-height 1.5, 1 px line padding (the lit step's rule and tint unchanged).
- Architecture trace line-height 1.6; api rows 8 px block padding; the api table is 760 px wide on mobile (it scrolls inside its focusable region).
- Four sizes, two weights and every 44 px target are unchanged; the full website suite (contrast, 320 px) passes.

## Accomplishments

- `pageSections` is the nine sections in D-01's order with `n` derived from the position; the rail, watermarks, eyebrows and the footer's anchors follow it. `marqueeItems` is gone.
- `pickNamed` throws `[curated] "<name>" is not in <list>`, `"<name>" is named twice` and `no names for <list>`; `curatedFeatures` (6), `curatedModels` (8) and `curatedPackages` (5). `curated.test.ts` has 12 tests.
- Section 03 (`Ships.astro`): six feature cards with the demo always visible and no focus stop, eight model pills linking `/models/#slug`, "All 14 features" and "All 34 models". Section 04: five packages (`@qadi/effect-ui` shows "not yet on npm" from the facts), the Promise callout, "All 10 packages". Section 05 (`Sits.astro`): three categories, the first three `whenNotToUse` lines, "Compare all seven tools".
- Hero: the h1 states the outcome, has no `.hero-in` and opacity 1; the lead gives `effect@<peer>` and, while the version starts with `0.`, "it is pre-1.0, so the API may still move"; Get started, Open the playground, GitHub in order; a 44 px copy button; a clipboard that refuses shows `copy failed` and the command stays selectable.
- Section 01 is four static statements in LAND-02's order with one link each, identical with scripts off and under reduced motion. Section 06 shows both chips at rest, no pause control.
- Deleted with their code: marquee, compare recap, feature and API cycles, model count-up, drift demo, role DAG section (it lives on `/models/`), every collapse, glossary tooltips, hero canvas, the inline `.js` script, `--marquee-label`.
- `DESIGN.md` and `PRODUCT.md` describe the new landing (`grep -ci marquee DESIGN.md` is 0): four sizes, two weights, the watermark and wordmark outside the ramp, no toggles or replay control.
- Task 3: `[landing-budget]` judges `dist/index.html`, its linked stylesheets and the scripts reachable from it: `[landing-budget] 9 section(s) of 9, 2 region(s) of 2, no loop, no collapse (ceilings desktop 7650 px, mobile 13200 px, recorded 2026-12-06)`. `landing-budget.spec.ts` asserts `scrollHeight` at 1440x900 and 390x844 against `LANDING_BUDGET.ceilings` and attaches the figure; `landing-motion.spec.ts` asserts exactly the two named regions with one control each, no endless animation at load or after 6 s, and Play on both controls under reduced motion; `landing-budget` is in `chromium-editor`'s `testIgnore`; `landing-budget.test.ts` pins the new rule (figure plus 3 %, up to 50 px, never under the figure).

## Task Commits

1. **Task 1 (tracer): nine sections, curated sets, where it sits, the old sections gone** - `c27010eaf`
2. **Task 2: the outcome hero and the reader's problem** - `60e3fc31a`
3. **(between) docs: plan recorded as partial while the page was over its ceilings** - `8155f0dae`
4. **Task 3: the restructured landing within its budget, with the guard on** - `f2bb8c62e`

## Verification (exit codes captured in the scratchpad, `g9-*.exit`)

All exit 0: `pnpm --filter @qadi/website typecheck`, `pnpm --filter @qadi/website exec tsc --noEmit -p .`, `pnpm website` (480 passed, 2 skipped, both projects, including the height spec and the motion additions), `node scripts/check-website-claims.mjs`, `node scripts/check-website-links.mjs`, `pnpm spec:website-examples` and `oxlint` on the changed files.

One flake to know about: `states.spec.ts` "reduced motion › no editor draws a cursor of its own" (a playground test in the `chromium-editor` project, unrelated to the landing) failed in two full `pnpm website` runs with two `.cm-editor.cm-focused` elements, then passed in a third full run and in every isolated run (the file alone, the whole editor project alone). It is a timing flake of the editor focus hand-off; this plan touches nothing the playground loads.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Architecture lede referred to a removed section** - reworded ("the role DAG you just saw" no longer exists on the landing). `c27010eaf`.

**2. [Rule 3 - Blocking] `--marquee-label` had to leave `landing.css`** - the guard forbids the word in a stylesheet; the scrollbar hover uses `--footnote-gold`. `c27010eaf`, `60e3fc31a`.

### Plan items changed

- The ceilings are rebased (D-02b) and the plan's "never raise" clause is superseded for this one rebase; the rule in `landing-budget.js` changed from 80 % rounded down to 500 px to the figure plus 3 % rounded up to 50 px.
- The footer links stay at their shipped row height rather than 44 px (a 44 px row adds about 140 px to a page that is at its ceiling). The footer wordmark (21 px) is outside the four-size ramp and left for plan 10's ramp assertion.
- A docs commit (`8155f0dae`) sits between Tasks 2 and 3 because the plan was reported partial before D-02b; this summary supersedes it.

## Known Stubs

None.

## Threat Flags

None. T-134-21 is mitigated by the gate (`[landing-budget]`) and the motion spec; T-134-24 is addressed by D-02b's one recorded rebase, after which `landing-budget.js` derives the ceilings and a test pins the rule.

## Self-Check: PASSED

Ships.astro, Sits.astro, curated.test.ts and landing-budget.spec.ts found; Features.astro, Models.astro and Roles.astro absent; the commits above are in `HEAD` history.
