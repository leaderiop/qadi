---
phase: "132"
slug: "playground-core"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 132 — Validation Strategy

> Reconstructed from the ten PLAN/SUMMARY pairs, the three code-review iterations and the Info pass after execution
> (validate-phase state B). The website has its own suites now (vitest over `apps/website/test`, Playwright over
> `apps/website/e2e` against `astro preview` of the build), run by the website's `check` script inside root
> `pnpm check` step 26; the claims-gate families self-check planted cases inside step 31.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (website unit), Playwright 1.65.0 Chromium (website e2e), claims-gate planted self-checks (`scripts/lib/website-presets.mjs`, `website-bundle.mjs`) |
| **Config file** | `apps/website/vitest.config.ts`, `apps/website/playwright.config.ts`, `apps/website/package.json` `check` (`typecheck && test && build && e2e`); root `package.json` `check` steps 26 and 31; DoD Rev 1.34 |
| **Quick run command** | `pnpm --filter @qadi/website test` (5 files, 72 tests, ~5 s); `node scripts/check-website-claims.mjs` on an existing `dist/` (~5 s) |
| **Full suite command** | `pnpm --filter @qadi/website check` (70 e2e); root `pnpm check:pr` exit 0 at 132-10 plus the separate mutation run `MUTATION_EXIT=0` |
| **Estimated runtime** | unit ~5 s; website check ~3-4 min; `check:pr` ~7 min; mutation ~46 min |

---

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command
- **After every plan wave:** root `pnpm build` and `pnpm test` (369 files, 9192 tests, green after waves 1-9; one load timeout in wave 2 passed on rerun) plus the wave:post schema-drift and UI-safety gates
- **Before verification:** `pnpm check:pr` green (132-10), then the website check and claims gate after each review fix round
- **Max feedback latency:** ~5 s for the unit suite and the claims gate on a built `dist/`

---

## Per-Task Verification Map

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 132-01-01 | 01 | 1 | PLAY-01, PLAY-02 | T-132-01..03 | core from `lib/`, one `effect`, decode only through core | build + measure | `pnpm --filter @qadi/website build`; C3/C4 commands in 132-01-SUMMARY | ✅ | ✅ green |
| 132-01-02 | 01 | 1 | PLAY-05 | T-132-04 | bundle reader; C1, C5, C6, C8 measured | measurement | `scripts/lib/website-bundle.mjs` figures; planted type error in `astro check` | ✅ | ✅ green |
| 132-02-01 | 02 | 2 | PLAY-01 | T-132-16 | cold first decision ≤ 1,500 ms (median of 5) | e2e | `e2e/cold-start.spec.ts` | ✅ | ✅ green |
| 132-02-02 | 02 | 2 | PLAY-01 | T-132-05..07 | no inline script, zero CSP violations, nav toggle intact | e2e | `e2e/csp.spec.ts` | ✅ | ✅ green |
| 132-03-01 | 03 | 3 | PLAY-01, PLAY-02, PLAY-05 | T-132-29 | verdict over C1-C8 agrees with its rows | doc check | the plan's row/verdict check on 132-03-SUMMARY (`spike: pass`) | ✅ | ✅ green (Tasks 2-3: not run, spike passed) |
| 132-04-01 | 04 | 4 | PLAY-01 | T-132-11 | engine equals core's reference | unit | `test/engine.test.ts` equality cases, `test/reference.ts` | ✅ | ✅ green |
| 132-04-02 | 04 | 4 | PLAY-02 | T-132-02, 08, 09 | refusals, 65,536/65,537 edge, hostile vectors < 1,000 ms, no pollution | unit (TDD) | `test/engine.test.ts`, `test/hostile.test.ts` | ✅ | ✅ green |
| 132-04-03 | 04 | 4 | PLAY-02 | T-132-10 | no code or HTML sink in playground files | unit (AST scan, planted) | `test/sinks.test.ts` | ✅ | ✅ green |
| 132-05-01 | 05 | 5 | PLAY-01, PLAY-03 | T-132-12, 13 | six presets; decided path renders as text | e2e | `e2e/playground.spec.ts` | ✅ | ✅ green |
| 132-05-02 | 05 | 5 | PLAY-03, PLAY-05 | T-132-14, 15 | browser equals Node per preset; landing loads no Effect; notes line from facts | unit + e2e (TDD) | `test/presets.test.ts`, `e2e/playground.spec.ts` | ✅ | ✅ green |
| 132-06-01 | 06 | 6 | PLAY-01 | T-132-31 | Playground entry in five navs, one `aria-current` | build check | scoped nav check on `dist/`; `check-website-links.mjs` | ✅ | ✅ green |
| 132-06-02 | 06 | 6 | PLAY-01 | T-132-31 | nav reaches `/playground/`, fits 320 px | e2e | `e2e/nav.spec.ts` | ✅ | ✅ green |
| 132-07-01 | 07 | 7 | PLAY-02 | T-132-18 | refusal marked on its field, keyboard run | e2e | `e2e/states.spec.ts` | ✅ | ✅ green |
| 132-07-02 | 07 | 7 | PLAY-01, PLAY-02 | T-132-16, 17 | every lifecycle state, caps, contrast | e2e | `e2e/states.spec.ts` (incl. WR-01, WR-02, WR-08, IN-03, IN-13 cases) | ✅ | ✅ green |
| 132-07-03 | 07 | 7 | PLAY-02 | T-132-17 | hostile vectors through the UI; 320 px layout | e2e | `e2e/hostile.spec.ts`, `e2e/layout.spec.ts` | ✅ | ✅ green |
| 132-08-01 | 08 | 8 | PLAY-04 | T-132-20 | share and open a preset by link | e2e | `e2e/share.spec.ts` | ✅ | ✅ green |
| 132-08-02 | 08 | 8 | PLAY-04, PLAY-02 | T-132-19, 20 | `#v1.` codec, caps, every refusal | unit (TDD) | `test/share.test.ts` | ✅ | ✅ green |
| 132-08-03 | 08 | 8 | PLAY-04 | T-132-21, 22 | copy any state, clipboard fallback, notices as text | e2e | `e2e/share.spec.ts` (incl. IN-11 case) | ✅ | ✅ green |
| 132-09-01 | 09 | 9 | PLAY-03 | T-132-23, 24 | each preset's expected decision through the engine | gate self-check (24 planted) | `[presets]` in `node scripts/check-website-claims.mjs` | ✅ | ✅ green |
| 132-09-02 | 09 | 9 | PLAY-05 | T-132-24, 25 | budget ≤ 200,000 B gzip; Effect only in the worker graph; no worker code sinks | gate self-check (23 planted) | `[playground-budget]`, `[effect-isolation]`, `[worker-sinks]` | ✅ | ✅ green |
| 132-10-01 | 10 | 10 | — | T-132-27 | DoD rows 26/31 match `pnpm check`; CCR-QD-543 | gate output | `node scripts/check-dod-table.mjs`, `spec-revise --check` | ✅ | ✅ green |
| 132-10-02 | 10 | 10 | PLAY-05 | T-132-28 | PRODUCT.md/DESIGN.md true of the site | gate output | `check-publish-status.mjs`, `check-website-claims.mjs` | ✅ | ✅ green |
| 132-10-03 | 10 | 10 | PLAY-01..05 | T-132-26 | full gate green before requirements are marked | full run | `pnpm check:pr` (exit 0) + mutation (`MUTATION_EXIT=0`, 92.44–99.27) | ✅ | ✅ green |
| validate PLAY-05 | — | — | PLAY-05 | — | the trace is labelled "Trace · developer view" | e2e | `e2e/playground.spec.ts` "notes line" (b9f99315; fails when the heading text changes) | ✅ | ✅ green |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Requirement coverage (persistent, re-run by `pnpm check`)

| Requirement | Status | Persistent check |
|-------------|--------|------------------|
| PLAY-01 | COVERED | step 26: `engine.test.ts` equality, `playground.spec.ts` browser-equals-Node and pre-render-equals-live, `states.spec.ts`, `cold-start.spec.ts`, `nav.spec.ts` |
| PLAY-02 | COVERED | step 26: `engine.test.ts` refusals and edge, `hostile.test.ts`, `sinks.test.ts`, `hostile.spec.ts`, `states.spec.ts`; step 31 `[worker-sinks]` |
| PLAY-03 | COVERED | step 26 `presets.test.ts`; step 31 `[presets]` (6 presets through the engine, 24 planted cases) |
| PLAY-04 | COVERED | step 26 `share.test.ts` (26 cases), `share.spec.ts` (round trip, caps, hostile fragments, fallback) |
| PLAY-05 | COVERED | step 31 `[playground-budget]` and `[effect-isolation]` (23 planted cases); step 26 `playground.spec.ts` landing isolation, "built from main" and "Trace · developer view" |

---

## Wave 0 Requirements

Existing infrastructure covers all phase requirements (plans 02 and 04 added the website's Playwright and vitest suites inside the phase).

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The `pnpm mutation` leg of the full `pnpm check` on this worktree | PLAY-01..05 (Task 132-10-03) | Not a coverage gap: the step is automated; on this worktree it stops at Stryker's ENOTSUP on the gitignored `.claude` socket, so it runs separately with `--ignorePatterns /.claude` (accepted evidence form). Run 2026-12-05: `MUTATION_EXIT=0 after 2766s`. | `bash /private/tmp/claude-502/s/093317744701/scratchpad/mutation-when-quiet.sh` (log `reports/132-10-mutation.log`) |
| Browsers other than Chromium; a real network for cold start | PLAY-01, PLAY-04 | By decision the suite runs Chromium against localhost; Safari's clipboard path takes the tested fallback | Open `/playground/` in Firefox and Safari, run a preset, copy a link |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none missing)
- [x] No watch-mode flags
- [x] Feedback latency < 60s for the quick command
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-05 (decided autonomously under /gsd-autonomous)
