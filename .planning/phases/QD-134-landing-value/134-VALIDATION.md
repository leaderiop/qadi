---
phase: "134"
slug: "landing-value"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-07"
---

# Phase 134 — Validation Strategy

> Reconstructed from the eleven PLAN/SUMMARY pairs, 134-RESEARCH "Validation Architecture", the code review and its fix
> passes (validate-phase state B). Suites: vitest over `apps/website/test`, Playwright over `apps/website/e2e` (the landing,
> landing-motion, landing-budget, index-pages, compare, compliance and site specs run in the `chromium` project only) against
> `astro preview` of the build, and the claims gate's planted self-checks (`scripts/lib/website-landing.mjs`,
> `website-tables.mjs`, `landing-names.mjs`, `website-presets.mjs`).

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest, Playwright 1.65.0 Chromium, claims-gate planted self-checks (landing 41 cases, compare-table 30, part11-table 122) |
| **Config file** | `apps/website/vitest.config.ts`, `apps/website/playwright.config.ts` |
| **Quick run command** | `pnpm --filter @qadi/website test`; `node scripts/check-website-claims.mjs` on an existing `dist/` |
| **Full suite command** | `pnpm website` then claims, links, `pnpm spec:website-examples`, `node scripts/check-dod-table.mjs` |
| **Single spec** | `pnpm --filter @qadi/website build` then `pnpm --filter @qadi/website exec playwright test e2e/<spec> --reporter=line` |

## Per-Task Verification Map

| Task ID | Plan | Requirement | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|-------------|-----------------|-----------|-------------------|--------|
| 134-01-01 | 01 | LAND-03 | ceilings derived by `ceilingOf`, never typed; budget module not imported by the page | unit | `test/landing-budget.test.ts` | green |
| 134-01-02 | 01 | LAND-03 | `[landing-budget]` rules: sections, regions, markers, no canvas, planted cases | gate self-check | `runLandingBudgetSelfCheck`; `node scripts/check-website-claims.mjs` | green |
| 134-02-01 | 02 | LAND-01, LAND-02 | hero cut into a component, build byte-identical | one-time procedure (cmp of two builds) then whole-suite | superseded by `e2e/landing.spec.ts` | green (historical) |
| 134-02-02 | 02 | LAND-01, LAND-02 | every section cut into components, site unchanged | e2e + gates | `pnpm website`; claims and links gates | green |
| 134-03-01 | 03 | LAND-06 | one preset policy on three surfaces, SQL computed at build, links to the preset | unit + e2e + doc gate | `test/surfaces.test.ts`; `e2e/landing.spec.ts`; `pnpm spec:website-examples` | green |
| 134-03-02 | 03 | LAND-06 | panel held by `[api-name]`, `[presets]` and the tie test | unit + gate self-check | `test/surfaces.test.ts`; `runLandingNamesSelfCheck`; `runPresetsSelfCheck` | green |
| 134-03-03 | 03 | LAND-04 | Promise callout, "No Effect knowledge needed", peer range from facts, region compiles | e2e + doc gate | `e2e/landing.spec.ts` (LAND-04 x2); `pnpm spec:website-examples` | green |
| 134-04-01 | 04 | LAND-03 | one server-only facts join; throws on unknown, duplicate, missing, empty | unit + e2e | `test/site-packages.test.ts`; `e2e/index-pages.spec.ts` | green |
| 134-04-02 | 04 | LAND-03 | `/packages/` card complete, counts derived, 320 px | e2e + gate | `e2e/index-pages.spec.ts`; `[index-count]` | green |
| 134-05-01 | 05 | LAND-03 | `/features/` from the data, principles first, slug anchors | e2e | `e2e/index-pages.spec.ts` | green |
| 134-05-02 | 05 | LAND-03 | `/models/` three groups, glossary, static role DAG | e2e + doc gate | `e2e/index-pages.spec.ts`; `pnpm spec:website-examples` | green |
| 134-05-03 | 05 | LAND-03 | `[index-count]`: no hand-typed feature or model count | gate self-check | `runIndexCountSelfCheck`; claims gate | green |
| 134-06-01 | 06 | LAND-05 | every cell yes/partial/no with source, evidence and date | gate + unit | `[compare-table]`; `runCompareSelfCheck`; `test/compare.test.ts` (Cerbos) | green |
| 134-06-02 | 06 | LAND-05 | `/compare/` rendered from `compare.js`, held by `[compare-table]` | gate self-check + e2e | `runCompareSelfCheck`; `e2e/compare.spec.ts` | green |
| 134-06-03 | 06 | LAND-05 | sources, legend, 320 px table, no value colour but Parchment | e2e | `e2e/compare.spec.ts` | green |
| 134-07-01 | 07 | LAND-01, LAND-02 | architecture region server-rendered with its pause control | e2e | `e2e/landing-motion.spec.ts` | green |
| 134-07-02 | 07 | LAND-01 | hero code server-rendered, no typing, no caret | e2e + doc gate | `e2e/landing-motion.spec.ts`, `e2e/landing.spec.ts`; `[landing-budget]` | green |
| 134-07-03 | 07 | LAND-02 | static stars, proof panel, closing actions in order | e2e | `e2e/landing.spec.ts` | green |
| 134-08-01 | 08 | LAND-03 | `SectionHead` renders each section's chrome from `pageSections` | e2e | `e2e/landing.spec.ts` (landmarks, rail) | green |
| 134-08-02 | 08 | LAND-03 | spacing tightened, height measured | e2e | `e2e/landing-budget.spec.ts` | green |
| 134-09-01 | 09 | LAND-03 | nine sections, curated 6 / 8 / 5, `pickNamed` throws, old sections gone | unit + e2e | `test/curated.test.ts`; `e2e/landing.spec.ts` | green |
| 134-09-02 | 09 | LAND-01, LAND-02 | outcome hero, four problems in order, links resolve, no-script and reduced-motion | e2e | `e2e/landing.spec.ts` | green |
| 134-09-03 | 09 | LAND-03 | guard and height spec on; D-02b rebased ceilings never raised | unit + e2e | `test/landing-budget.test.ts` (D-02b, added); `e2e/landing-budget.spec.ts` | green |
| 134-10-01 | 10 | LAND-01..06 | one contrast helper; landing, index pages, compare rated, typed, fitted at 320 px | e2e | `e2e/site.spec.ts`, `e2e/states.spec.ts` | green |
| 134-10-02 | 10 | LAND-01..06 | definitions of done amended in place | gate | `node scripts/check-dod-table.mjs` | green |
| 134-11-01 | 11 | LAND-07 | Part 11 from eCFR, 17 rows, closed verb set, no glyph, no green | gate self-check + unit | `runPart11SelfCheck` (122 cases); `[part11-table]` | green |
| 134-11-02 | 11 | LAND-07 | stacked rows at 320 px, contrast, count line, boundary at 48rem | e2e | `e2e/compliance.spec.ts` | green |
| 134-11-03 | 11 | LAND-07 | owner reviews the Part 11 table before it ships | human checkpoint | recorded approval | manual-only |
| validate D-02b | 09 | LAND-03 | rebased ceilings stay under the original 8,146 / 14,139 px and at the approved 7,650 / 13,200 px | unit | `test/landing-budget.test.ts` | green (added) |
| validate IN-01 | review | LAND-01 | contrast helper refuses a colour the canvas cannot parse | e2e | `e2e/site.spec.ts` planted case | green |
| validate IN-02 | review | LAND-03 | `withDemos` throws on a length mismatch | unit | `test/curated.test.ts` | green |
| validate IN-03 | review | LAND-03 | package cards reveal in shown order | e2e | `e2e/landing.spec.ts` | green |
| validate IN-04 | review | LAND-03 | `testIgnore` anchored on the left | unit | `test/playwright-config.test.ts` | green (added) |
| validate IN-05 | review | LAND-03 | one shared regex escape | unit | `test/regexp-escape.test.ts` | green (added) |
| validate IN-06 | review | LAND-03 | reduced motion turned on mid-page pauses both regions | e2e | `e2e/landing-motion.spec.ts` | green |
| validate IN-07, IN-08, IN-11 | review | LAND-07 | colour spellings, `/\host` sources, id-less extra rows | gate self-check | `runPart11SelfCheck`, `runLandingBudgetSelfCheck` planted cases | green |
| validate IN-10 | review | LAND-07 | clause-level verb rule | not pinned | skipped finding, recorded `shortcut:` | accepted limit |
| validate CR-02 | review | LAND-05 | Cerbos scored partial on in-process | unit | `test/compare.test.ts` | green (added) |
| validate WR-07, WR-09 | review | LAND-02, LAND-01 | Oso archived qualifier; clipboard payload equals the shown command | e2e | `e2e/landing.spec.ts` | green |
| validate WR-01..06, 08, 10..15, CR-01 | review | LAND-05, LAND-07 | verb closed set, glyph and colour rules, source and docs link shape, row-set, stylesheet scan, scan floors | gate self-check | planted cases in `website-tables.mjs`, `website-landing.mjs` | green |

## Requirement coverage

| Requirement | Status | Persistent check |
|-------------|--------|------------------|
| LAND-01 | COVERED | `landing.spec.ts`, `landing-motion.spec.ts`, `[landing-budget]` |
| LAND-02 | COVERED | `landing.spec.ts` (four problems, proof, status, no-script, reduced motion), links gate |
| LAND-03 | COVERED | `curated.test.ts`, `site-packages.test.ts`, `landing-budget.test.ts`, `index-pages.spec.ts`, `landing-budget.spec.ts`, `[index-count]` |
| LAND-04 | COVERED | `landing.spec.ts` Promise callout, `pnpm spec:website-examples` |
| LAND-05 | COVERED | `compare.spec.ts`, `compare.test.ts`, `[compare-table]` |
| LAND-06 | COVERED | `surfaces.test.ts`, `landing.spec.ts`, `[api-name]`, `[presets]`, doc-examples gate |
| LAND-07 | COVERED (owner review manual-only) | `compliance.spec.ts`, `[part11-table]` |

## Validation Audit (2026-12-07)

| Metric | Count |
|--------|-------|
| Tasks mapped | 28 (plans 01-11) plus review pins |
| COVERED at discovery | 25 plus the review fixes with planted or e2e cases |
| MISSING at discovery | 4 (D-02b ceilings never raised, IN-04, IN-05, CR-02) |
| Tests added | 7 vitest tests in 4 files (commit 1dd4afcc): `compare.test.ts`, `regexp-escape.test.ts`, `playwright-config.test.ts`, `landing-budget.test.ts` |
| Escalated | 0 |
| Manual-only | LAND-07 owner review (approved, recorded); D-05 byte-identical split (one-time build comparison) |

Run: vitest 16 passed over the four files, `typecheck` and `tsc --noEmit -p .` exit 0, oxlint clean. Not shown to fail by
mutation of source (implementation read-only): failure is by reasoning only. The old unanchored regex matches
`website.spec.ts`, Cerbos was `no` before CR-02, and the ceiling pin fails on any raise. Not re-run: Playwright, the claims
gate and `pnpm website` (unchanged; last green in 134-REVIEW-FIX.md). IN-10 is a recorded accepted limit, not a gap.
`134-REVIEW-FIX.iter2.md` and `iter3.md` are absent from the phase folder, so WR/CR items were mapped from commit subjects
and file lists, not from those reports.

## Validation Sign-Off

- [x] Every task has an automated command or is classified manual-only
- [x] No three consecutive tasks without automated verify
- [x] Wave 0 gaps closed
- [x] No watch-mode flags
- [x] `nyquist_compliant: true`
