---
phase: QD-134-landing-value
plan: 01
subsystem: website-landing
tags: [landing, budget, claims-gate, page-length, LAND-03]
requires: []
provides:
  - "LANDING_BUDGET and ceilingOf (apps/website/src/data/landing-budget.js), read by the gate and the height spec, never by the page"
  - "checkLandingBudget, LANDING_BUDGET_SELF_CHECK, runLandingBudgetSelfCheck (scripts/lib/website-landing.mjs)"
affects: [QD-134 plans 02-11]
tech-stack:
  added: []
  patterns: ["frozen budget module beside the content module it reads", "planted-case self-check run before the stated skip"]
key-files:
  created:
    - apps/website/src/data/landing-budget.js
    - apps/website/test/landing-budget.test.ts
    - scripts/lib/website-landing.mjs
  modified:
    - scripts/check-website-claims.mjs
key-decisions:
  - "Ceilings are ceilingOf(measured): 6,500 desktop and 11,000 mobile, from 8,146 and 14,139 measured with fonts stubbed"
  - "The budget module is a sibling of landing-content.js, because landing.js ships landing-content.js to the browser"
  - "No region exemption for infinite: both regions move by timers in landing.js, so the rule bans the word everywhere in the landing's HTML, CSS and JS"
requirements-completed: [LAND-03]
status: complete
duration: 18 min
completed: 2026-12-06
commits: 2
plan_head_before: 3c36d634934b279396c31c0a0b330e93dbbd1be0
plan_head_after: d1fa1148392389e9ab969d24d51d6b24b8ac4378
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
coverage:
  - deliverable: "Landing height measured in the suite's own condition and recorded as the budget module"
    verification:
      - { kind: test, ref: "apps/website/test/landing-budget.test.ts", status: pass }
      - { kind: command, ref: "node --input-type=module -e (LANDING_BUDGET agreement check)", status: pass }
    human_judgment: false
  - deliverable: "[landing-budget] rules with 33 planted cases, self-checked by the claims gate on every run"
    verification:
      - { kind: command, ref: "node scripts/check-website-claims.mjs prints 'website-landing: self-check passed (33 cases)'", status: pass }
    human_judgment: false
---

# Phase QD-134 Plan 01: The landing budget Summary

The landing's two page-height ceilings (6,500 px desktop, 11,000 px mobile), its nine-section ceiling and its two named animated regions are recorded as derived data, and the `[landing-budget]` rules are proven on 33 planted pages by the claims gate, with the guard still off against the real landing.

## Accomplishments

- Measured today's landing with the website's own Playwright harness (`test` from `e2e/fixtures.ts`, Google Fonts stubbed) against `astro preview` of the production build: 8,146 px at 1440x900 and 14,139 px at 390x844, identical in three runs per viewport and identical to the research's figures.
- `landing-budget.js` records both figures with the date and condition; each ceiling is `ceilingOf(measured)` (80 % rounded down to a multiple of 500), never typed. `sectionIds` is read from `pageSections`; `maxSections` 9, `maxRegions` 2, `regions` `hero-walkthrough` and `arch-scenarios`.
- `website-landing.mjs` holds `checkLandingBudget` (sections, regions with hidden pause controls, no infinite animation, no retired toggle, art, canvas, marquee, "+N more" or check glyph) and 33 planted cases; `check-website-claims.mjs` runs the self-check after the `[presets]` block and before the stated skip. The check is not called on `dist/`.
- `dist/index.html` is byte-identical to the baseline (sha256 `dd0ce35c...c6b03`): nothing the landing loads names the module.

## Measurement

Condition: fonts stubbed (`e2e/fixtures.ts`), macOS 26.6.2 arm64, Chromium 158.0.8127.18 (Playwright), `astro preview --port 4329` of the production build, `document.documentElement.scrollHeight` after `load`, `document.fonts.ready` and 1,500 ms, date 2026-12-06.

Spec text (temporary, deleted, never committed; the permanent height spec is plan 09's):

```ts
import { test } from "./fixtures.ts";

const viewports = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

for (const viewport of viewports) {
  test(`landing height at ${viewport.width}x${viewport.height}`, async ({ page, browser }) => {
    await page.setViewportSize(viewport);
    await page.goto("/", { waitUntil: "load" });
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    await page.waitForTimeout(1500);
    const scrollHeight = await page.evaluate(() => document.documentElement.scrollHeight);
    console.log(`MEASURE ${viewport.width}x${viewport.height} scrollHeight=${scrollHeight} chromium=${browser.version()}`);
  });
}
```

Run with `pnpm exec playwright test e2e/measure-landing.spec.ts --project=chromium --reporter=line` from `apps/website`, three times:

| Run | 1440x900 | 390x844 | Chromium |
|-----|----------|---------|----------|
| 1 | 8146 | 14139 | 158.0.8127.18 |
| 2 | 8146 | 14139 | 158.0.8127.18 |
| 3 | 8146 | 14139 | 158.0.8127.18 |

Ceilings: `ceilingOf(8146)` = 6,500 and `ceilingOf(14139)` = 11,000 (these are the research's stubbed figures, so no rescale).

Headroom under the UI-SPEC per-section targets (6,360 desktop and 10,650 mobile): 140 px (2.2 %) desktop and 350 px (3.2 %) mobile. The ceilings equal 6,500 and 11,000, so the targets are not rescaled. The headroom is thin; research A1 stands (ubuntu CI's fallback fonts may measure taller than this local run), so plan 09 records the headroom it leaves and the CI figure is stated after the first CI run.

## Task Commits

1. Task 1 (tracer): `0e50848d2` feat(134-01): the landing's page-length and motion budget, measured and recorded
2. Task 2: `d1fa1148392389e9ab969d24d51d6b24b8ac4378` feat(134-01): the landing budget's rules, proven on planted pages

Tracer gate: the Task 1 verify (vitest, the module agreement check, lint, no leftover spec) was re-run end to end before Task 2 and passed; expansion continued.

## Verification run

- `pnpm --filter @qadi/website exec vitest run test/landing-budget.test.ts`: 7 tests passed.
- `node --input-type=module -e` module agreement check: exit 0.
- `pnpm exec oxlint` on the four files: exit 0.
- `node scripts/check-website-claims.mjs`: exit 0, prints `website-landing: self-check passed (33 cases)`; a per-case audit printed each case's first problem and every refusal named the rule it was planted for.
- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints (exit 0). `pnpm --filter @qadi/website exec tsc --noEmit -p .`: exit 0.
- Acceptance greps: `export const LANDING_BUDGET` 1, `export const ceilingOf` 1, no `landing-budget` in `landing.js`, `landing-content.js` or `index.astro`, `measure-landing.spec.ts` untracked and absent, `export const LANDING_BUDGET_SELF_CHECK` 1, `runLandingBudgetSelfCheck` in the gate 2, `checkLandingBudget` in the gate (comments excluded) 0.

## Deviations from Plan

**1. [Rule 3 - Blocking] The bound project-root pin script was missing from the session scratchpad**
- **Found during:** start, before the first Edit/Write
- **Issue:** `/private/tmp/claude-502/s/093317744701/scratchpad/pin-bound.sh` did not exist (exit 127); the only copy on disk (another session's scratchpad) pins the other checkout, so it was not usable.
- **Fix:** wrote the same guard at the stated path with `PINNED_ROOT='/Users/mohammadalmechkor/Projects/Perso/qadi-website'` (the value the prompt names) and ran it before the first write and before each commit: all exited 0.
- **Files modified:** none in the repo.

**2. [Tests] TDD without a separate RED commit**
- Task 2 is `tdd="true"`, but its tests are the planted-case table inside the library the claims gate runs, so the table and the rules are one file and were committed together; the audit above shows each case failing for the rule it names. No RED-only commit exists.

**3. [Detail] Problem lines carry a rule family** (`sections`, `regions`, `motion`, `markers`) after the page, `[landing-budget] /index.html: <family>: <detail>`, so a planted case's expected prefix names the rule and not only the tag.

**Total deviations:** 3 (one blocking guard fix, two notes). **Impact:** none on scope or outputs.

## Known Stubs

None.

## Threat Flags

None. No network endpoint, auth path or file-access surface was added; the rules read built pages as strings.

## Issues Encountered

None. The owner's dev server on 4321 was untouched; the measurement used the config's own preview on 4329, which Playwright stopped after each run (nothing listening afterwards).

## Next Phase Readiness

Ready for plan 02 (the mechanical split of `index.astro`). The guard stays off until plan 09's final task; LAND-03 is not marked complete here (the orchestrator marks it after the phase gate).

## Self-Check: PASSED

- apps/website/src/data/landing-budget.js, apps/website/test/landing-budget.test.ts, scripts/lib/website-landing.mjs exist.
- Commits `0e50848d2` and `d1fa1148392389e9ab969d24d51d6b24b8ac4378` are ancestors of HEAD.
