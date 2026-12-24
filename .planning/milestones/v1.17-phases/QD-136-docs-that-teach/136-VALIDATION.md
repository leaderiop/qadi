---
phase: "136"
slug: "docs-that-teach"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-23"
---

# Phase 136 — Validation Strategy

> Reconstructed from the fifteen PLAN/SUMMARY pairs, 136-CONTEXT, 136-VERIFICATION and the three review rounds,
> validate-phase state B. "Step N" is a step of `pnpm check` (spec/process/definitions-of-done.md), named by its command.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest, Playwright (docs specs: Chromium only), planted self-checks in the website gates |
| **Config files** | `apps/website/vitest.config.ts`, `apps/website/playwright.config.ts`, `packages/http/vitest.config.ts` |
| **Quick run** | `pnpm exec vitest run --root apps/website --maxWorkers=2 < /dev/null` |
| **Gates** | `node scripts/check-website-doc-examples.mjs` (step 29), `node scripts/check-website-build.mjs` (step 30), `node scripts/check-website-links.mjs` (step 35), `node scripts/check-website-claims.mjs` (step 36) |
| **Full suite** | `pnpm website`, then steps 29, 35, 36; phase gate `pnpm check` |

## Per-Requirement Verification Map

| Req | Plan | Behavior | Automated check | Status |
|-----|------|----------|-----------------|--------|
| LEARN-01 | 05 | both quickstart tabs run on the packed tarball and print an allow and a deny | step 29 `[quickstart-run]`, `[quickstart-hero]`; `e2e/docs.spec.ts` "the quickstart" | green |
| LEARN-02 | 06 | walkthrough excerpts real files; regions parse; no unused region; one GitHub link per excerpt | `test/code-regions.test.ts`; step 29 `[excerpt-region]`; `e2e/docs.spec.ts` "the example app" | green |
| LEARN-02 | 06 | `examples/http-advanced` is linked as the next step | `test/learn-requirements.test.ts` | green (added) |
| LEARN-02 | 06 | `examples/http-advanced` typechecks | `tsc -p tsconfig.test.json` | green |
| LEARN-02 | review WR-13 | an unrecognised bearer token is `anonymous` and is in no denial body, decision record or stream | `packages/http/test/HttpAdvancedExample.test.ts` (step 7, `pnpm coverage`) | green (added) |
| LEARN-02 | review CR-05, CR-06, WR-12 | the newsroom decision logs hold no withheld content; an article changed after the first decision is refused | `examples/nextjs-newsroom/test/article-route.test.ts`; `examples/effect-ui-newsroom/test/Canary.test.ts` | green |
| LEARN-03 | 07 | sidebar groups and Concepts in teaching order; next link follows it; every docs page reachable | `e2e/docs.spec.ts` "the reading path"; step 35 `[orphan-page]` | green |
| LEARN-04 | 07, 08 | guides exist and are in the sidebar; playground preset links resolve; compare links the migrations; taught policies answer what the prose says | `e2e/docs.spec.ts`; step 35 `[playground-preset-link]`; `test/docs-policies.test.ts` | green |
| LEARN-05 | 01, 03, 04 | install line with peer ranges; no install command for an unreleased package; each package page opens with a minimal example | `test/install-block.test.ts`, `test/site-packages.test.ts`; step 29 `[package-page-opening]`, `[unpublished-install]` | green |
| LEARN-05 | 09, 10 | import-bearing `ts` blocks compile | step 29 `[uncompiled-program]` and the compiled fences | green |
| LEARN-05 | 01, 03 | facts in prose (Node floor, gate count, packages); tabs, copy buttons, contrast, 44px targets | step 36; `e2e/docs.spec.ts` | green |
| LEARN-06 | 11, 12 | no spec id or predecessor history in prose; records resolve; first-use glossary links and entries | step 36 `[spec-id-in-prose]`, `[predecessor-in-prose]`; step 35 `[glossary-first-use]`, `[glossary-table]`; `test/design-records.test.ts` | green |
| LEARN-07 | 09 | Upgrading unversioned, split per version, unreleased marked | step 36; `e2e/docs.spec.ts` "Upgrading" | green |
| LEARN-08 | 02 | step 14 uses the shared pack-sandbox library | step 14 `node scripts/check-package-install.mjs`; `runPackSandboxSelfCheck` | green |
| LEARN-08 | 02 | only one pack routine under `scripts/` | `test/learn-requirements.test.ts` | green (added) |
| LEARN-09 | 13 | `llms*.txt` generated at build, one entry per page, no chrome, no unreleased install | `test/llms-details.test.ts`; step 35 `[llms-txt]`; step 36 `[llms-chrome]`, `[unpublished-install]` | green |
| D (share cards) | 14 | each page's card carries its own title | `test/og-card.test.ts`; step 36 `[og-meta]`; step 35 `[head-asset]` | green |

## Plan acceptance criteria

| Plan | Held by a persistent check | Point-in-time only (recorded in the SUMMARY) |
|------|----------------------------|----------------------------------------------|
| 01 | facts self-check, step 36, step 11 `node scripts/check-dod-table.mjs` | the baseline run table, port holders |
| 02 | step 14, step 29, pack-sandbox self-check, `learn-requirements.test.ts` | before/after output diff on two Node versions |
| 03 | `install-block.test.ts`, `docs.spec.ts`, `playwright-config.test.ts`, step 36 | copy-button size before the change |
| 04 | `[unpublished-install]`, `[package-page-opening]`, step 35 | the rules' first runs |
| 05 | `[quickstart-run]`, `[quickstart-hero]`, `docs.spec.ts` | the run against the published 0.12.0 |
| 06 | `code-regions.test.ts`, `[excerpt-region]`, `tsc` | planting proofs |
| 07 | `docs.spec.ts`, step 29, step 35 | performance page holds no speed number (grep) |
| 08 | `[playground-preset-link]`, `docs.spec.ts` | CASL and OPA pages read, with dates |
| 09 | `docs.spec.ts`, step 36 | heading counts |
| 10 | `[uncompiled-program]` | the catch list |
| 11 | `design-records.test.ts`, `[spec-id-in-prose]`, `docs.spec.ts` | planting proof |
| 12 | `[predecessor-in-prose]`, `[glossary-first-use]`, `[glossary-table]` | term table, first findings |
| 13 | `llms-details.test.ts`, `[llms-txt]`, `[llms-chrome]` | frozen-lockfile install |
| 14 | `og-card.test.ts`, `[og-meta]` | planted build |
| 15 | step 11, `verify-traceability.sh --strict` | the run of all steps |

## Manual-only

| Item | Why |
|------|-----|
| the five judgment-tier prohibitions of 136-VERIFICATION.md (plans 02, 05, 07, 14, 15) | judgment calls; human review recommended |
| the walkthrough's GitHub line links | they point at `main`, so they are right only after `website` merges |
| Firefox and WebKit rendering of the docs pages | `docs.spec.ts` runs in Chromium only |

## Validation Audit (2026-12-23)

| Metric | Count |
|--------|-------|
| MISSING at discovery | 3 |
| Tests added | `packages/http/test/HttpAdvancedExample.test.ts` (1), `apps/website/test/learn-requirements.test.ts` (2); one alias in `packages/http/vitest.config.ts` |
| Escalated | 0 |

Last observed by this audit: the http test passed 6 of 6 runs; a scratch copy of the example with the old
`unknown:${token}` id failed it on the denial body. Its first run, at the default 5 s timeout and beside a coverage
run, timed out; the cause was not established, and the timeout is now 30 s. `learn-requirements.test.ts` 2 passed.
`tsc -p tsconfig.test.json` no errors, house-style clean, step 11 green. Other rows rest on 136-VERIFICATION.md; this
audit did not re-run them.

The example has no client-disconnect hook on its `node:http` bridge, so the test leaves its one stream open. That
predates phase 136 and was not changed.
