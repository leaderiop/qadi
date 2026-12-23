---
phase: "137"
slug: "devtools-showcase"
status: pending-held-run
nyquist_compliant: false
wave_0_complete: true
created: "2026-12-23"
---

# Phase 137 — Validation Strategy

> Reconstructed from the eighteen PLAN/SUMMARY pairs and 137-CONTEXT, validate-phase state B. "Step N" is a step of
> `pnpm check` (spec/process/definitions-of-done.md), named by its command. 137-11 is incomplete on purpose: coverage,
> the browser suites and Stryker wait for a quiet machine (`.scratch/v117-kit/137/11-held.sh`). A truth only those runs
> prove is **pending held run**, not green, and `nyquist_compliant` stays false until they pass.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest, tstyche, Playwright, planted self-checks in the website gates |
| **Config files** | per-package `vitest.config.ts`, `apps/website/{vitest,playwright}.config.ts`, `examples/nextjs-newsroom/{vitest,playwright}.config.ts` |
| **Quick run** | `pnpm exec vitest run <file> --maxWorkers=2 < /dev/null` (website and example tests from their own folder) |
| **Gates** | step 36 `node scripts/check-website-claims.mjs`, step 35 `node scripts/check-website-links.mjs`, step 4 `node scripts/check-house-style.mjs` |
| **Full suite** | `pnpm check` |

## Per-Requirement Verification Map

| Req | Behavior | Automated check | Status |
|-----|----------|-----------------|--------|
| DEVX-01 | four stories, with real captures whose words are in their sources | `test/captures.test.ts`; step 36 `[capture-words]`, `[capture-manifest]`, `[showcase-code]`, `[image-budget]` | green |
| DEVX-01 | each story walks as written in the running app | `examples/nextjs-newsroom/e2e/dev/showcase.spec.ts` (step 15) | pending held run |
| DEVX-01 | figures fit, are legible, shift nothing, show without scripts | `apps/website/e2e/docs.spec.ts` (step 30) | pending held run |
| DEVX-02 | the landing links to the showcase; the devtools page opens with a story | `e2e/landing.spec.ts`, `e2e/docs.spec.ts` (step 30) | pending held run |

## Per-plan `must_haves` truths

Truths are numbered in the order of each plan's `must_haves.truths`.

| Plan | Green | Check | Added by this audit | Pending held run | Not automatable or point-in-time |
|------|-------|-------|---------------------|------------------|----------------------------------|
| 01 clock | 1-5 | `AdvancingClock`, `SimulationSession`, `SimulatorClock`, `Words` tests | | | |
| 02 example | 1, 2 | `dock-source.test.tsx`, `devtools-services.test.ts` | | 4 (all earlier tests) | 3 (prose; the review label alone is held by step 36) |
| 03 capture rules | 1-6 | planted cases, run by step 36 | | | |
| 04 why not | 1-3 | `WhyNotSupply` (model and view), `WhyNotBlocked` tests | | | 4 (diff against the base, checked in 137-11) |
| 05 calibration | 1-3 | `WhyNotCalibration` (model and view), `ExplainCalibration` tests | | | |
| 06 spec and built packages | 1 | steps 10 and 13 | | 3 (plain page journey) | 2 (no page describes old behaviour) |
| 07 walk | 3, 4 | `captures.test.ts`, step 36 | | 1, 2, 5 | |
| 08 captures | 1, 3 | `captures.test.ts`, step 36 `[image-budget]` | | 2 (the walk's crop checks) | looking at each image (manual) |
| 09 pages | | | 4, the walkthrough's link: `apps/website/test/showcase-links.test.ts` (its sidebar half is `docs.spec.ts`, pending) | 1, 3, 5, 6, 7 | 2 (every fact is in the prose) |
| 10 landing and gate | 3 | step 36 | | 1, 2 | 4 (step 11 holds the commands, not the prose) |
| 11 final run | | | | 1, 2, 3 | 4 (diff), 5 (order of work; both requirements are still Pending) |
| 12 blockers | 1-7 | `WhyNotBlocked`, `WhyNotReachable`, `ExplainBlocked`, `WhoCanTool` tests; step 4 `[policy-walk]` | | | |
| 13 certain remedy | 1-4 | `WhyNotRemedySound`, `WhyNotCertain`, `ExplainUncertain`, `WhyNotSupply` tests | 5, a custom predicate under `Snapshot`: `WhyNotSupply.test.ts` | | 6 (diff) |
| 14 named difference | 1-4 | `WhyNotCalibration`, `SimulationSession`, `FieldEmptied` tests | 5, a duration on one line: `devtools-ui/test/styles/TraceStyles.test.ts` | | |
| 15 words match | | | | 3 (examples' browser checks) | 1, 2 (spec, pages, changesets) |
| 16 retaken captures | 1, 4, 5 | step 36, `captures.test.ts` | | 2, 3, 6 | looking at each image (manual) |
| 17 showcase prose | 5 | step 36; step 35 last observed by 137-11 | | 4 (arrow at 320px) | 1, 2, 3 (prose) |
| 18 certain answer | 1-3 | `WhyNotRemedySound`, `WhyNotCertain` tests | 4, `beyond` reaches the JSON and MCP answer: `cli/test/ExplainUncertain.test.ts` | | 5 (docs), 6 (diff) |

87 truths: 47 green, 4 filled, 21 pending held run, 15 not automatable or point-in-time.

## Manual-only

| Item | Why |
|------|-----|
| the prose is true of the dock, and carries every fact a capture shows | reading judgment |
| no capture shows anything it should not | the walk checks focus, hover and patterns; a person still looks |
| no expectation from before the phase changed beyond the approved eleven | a diff against `09e9d1213`, done in 137-11 |

## Validation Audit (2026-12-23)

| Metric | Count |
|--------|-------|
| MISSING at discovery | 4 |
| Tests added | 4 |
| Escalated | 0 |

Each added test was seen to fail with its behavior broken and to pass with the real tree:

| Test | Broken by | Failure |
|------|-----------|---------|
| `WhyNotSupply.test.ts`, "is not measured over a snapshot either" | the predicate's needs read only under `Live` | `[[]]` against the three fields; the other why-not files stayed green (61 passed) |
| `ExplainUncertain.test.ts`, "reaches the JSON and MCP answer" | the answer's row drops `beyond` | deep-equal failure |
| `TraceStyles.test.ts` | `white-space: nowrap` removed from the two cells | `undefined` against `nowrap` |
| `showcase-links.test.ts` | the walkthrough's link pointed at `/docs/` | assertion failure |

The first three were broken by an in-memory Vite transform with `fsModuleCache: false`, so no source file changed. One
earlier attempt left the cache on; its one mutated entry in `node_modules/.vitest-cache` was deleted. The fourth was a
temporary edit of `walkthrough.mdx`, restored.

Observed by this audit: 25 package test files (369 passed), the example's `dock-source` and `devtools-services` (4),
`captures.test.ts` (23), step 36 on the existing `apps/website/dist`, step 4, step 11 `node scripts/check-dod-table.mjs`,
and `tsc -p tsconfig.test.json`. Steps 10, 13 and 35 rest on 137-11; this audit did not re-run them.
