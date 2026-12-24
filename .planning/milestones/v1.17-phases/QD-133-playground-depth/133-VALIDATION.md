---
phase: "133"
slug: "playground-depth"
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-06"
---

# Phase 133 — Validation Strategy

> Reconstructed from the ten PLAN/SUMMARY pairs, 133-RESEARCH "Validation Architecture", the code review and its Info
> fix pass (validate-phase state B). The website suites are vitest over `apps/website/test` and Playwright over
> `apps/website/e2e` (projects `chromium` plain textareas and `chromium-editor` CodeMirror) against `astro preview` of the
> build; claims-gate planted self-checks live in `scripts/lib/website-presets.mjs` and `website-bundle.mjs`.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (website unit), Playwright 1.65.0 Chromium (two projects), claims-gate planted self-checks |
| **Config file** | `apps/website/vitest.config.ts`, `apps/website/playwright.config.ts`, `apps/website/package.json` `check` |
| **Quick run command** | `pnpm --filter @qadi/website test`; `node scripts/check-website-claims.mjs` on an existing `dist/` |
| **Full suite command** | `pnpm website` (typecheck, test, build, e2e) then `node scripts/check-website-claims.mjs`; phase gate `pnpm check:pr` |
| **Single spec** | `pnpm --filter @qadi/website build` then `pnpm --filter @qadi/website exec playwright test e2e/<spec> --reporter=line` |

## Sampling Rate

- **After every task commit:** the task's own `<automated>` command
- **After every plan wave:** `pnpm website` plus `node scripts/check-website-claims.mjs`
- **Before verification:** `pnpm website`, `pnpm --filter @qadi/website exec tsc --noEmit -p .`, claims gate green
- **Max feedback latency:** ~5 s unit and claims gate; ~4 min for the e2e suite

## Per-Task Verification Map

| Task ID | Plan | Requirement | Secure Behavior | Test Type | Automated Command | Status |
|---------|------|-------------|-----------------|-----------|-------------------|--------|
| 133-01-01 | 01 | PLAY-10 | lazy editor chunk on first focus; mirror to textarea; Ctrl/Meta+Enter once; toggle prevents the request; pinned dependency set, no install scripts | e2e + lockfile scripts | `playwright test e2e/editor.spec.ts`; the plan's lock/install-script node checks | green |
| 133-01-02 | 01 | PLAY-10 | `editor` figure, `[editor-isolation]`, budget boundary 200,000/200,001 | gate self-check | `runBundleSelfCheck` (`BUNDLE_SELF_CHECK`); `node scripts/check-website-claims.mjs` | green |
| 133-02-01 | 02 | PLAY-10 | Esc then Tab / Shift+Tab leave each editor; hint under each | e2e | `e2e/editor.spec.ts` | green |
| 133-02-02 | 02 | PLAY-10 | loading, failure, toggle, label, refusal states; zero CSP violations; editor box height = textarea | e2e | `e2e/editor.spec.ts`, `e2e/csp.spec.ts`, `e2e/layout.spec.ts` | green |
| 133-03-01 | 03 | PLAY-10 | presets and source-of-truth invariant in both modes | e2e (both projects) | `e2e/playground.spec.ts`, `e2e/source-of-truth.spec.ts` | green |
| 133-03-02 | 03 | PLAY-10 | states, share, layout, hostile specs edit through helpers, both modes | e2e + grep | `pnpm --filter @qadi/website e2e` (the plan's `! grep` over the four specs) | green |
| 133-04-01 | 04 | PLAY-09 | real worker answers a sql request as Node does | unit + e2e | `test/sql.test.ts`; `e2e/worker.spec.ts` | green |
| 133-04-02 | 04 | PLAY-06, PLAY-08 | rows and subject lists decided by core, each on its own; `TooMany` at 21 / 101 | unit | `test/assertions.test.ts`, `test/who.test.ts` | green |
| 133-04-03 | 04 | PLAY-07 | one diff session in the worker; hostile vectors timed | unit + e2e | `test/diff.test.ts`, `test/hostile.test.ts`, `e2e/worker.spec.ts` | green |
| 133-05-01 | 05 | PLAY-09 | SQL tab text and parameters per preset and dialect equal Node's | e2e | `e2e/sql.spec.ts` | green |
| 133-05-02 | 05 | PLAY-09, PLAY-10 | tab strip keyboard, compute rules, lifecycle per tab | unit + e2e | `test/workbench-view.test.ts`, `e2e/tabs.spec.ts`, `e2e/states.spec.ts` | green |
| 133-05-03 | 05 | PLAY-09 | SQL states and copy; presets gate holds both SQL answers | gate self-check + e2e | `runPresetsSelfCheck`; `[presets]`; `e2e/sql.spec.ts` | green |
| 133-06-01 | 06 | PLAY-06 | add a row, run, mark against core's decision | e2e + unit | `e2e/assertions.spec.ts`, `pnpm --filter @qadi/website test` | green |
| 133-06-02 | 06 | PLAY-06 | every preset carries rows, gate checks each stored mark | gate self-check + unit | `[presets]` planted "row" cases; `test/presets.test.ts` | green |
| 133-06-03 | 06 | PLAY-06 | row states, counts, cap, focus moves | unit + e2e | `test/workbench-view.test.ts`, `e2e/assertions.spec.ts` | green |
| 133-07-01 | 07 | PLAY-08 | Who can answered by `decideSubjects` in the worker | e2e + unit | `e2e/who.spec.ts --project=chromium`, `test/who.test.ts` | green |
| 133-07-02 | 07 | PLAY-08 | every preset seeds a subject list the gate answers in Node | gate self-check | `[presets]` planted "subjects" cases; `test/presets.test.ts` | green |
| 133-07-03 | 07 | PLAY-08, PLAY-10 | fourth editor, Esc hint, Who can states | unit + e2e | `test/workbench-view.test.ts`, `e2e/who.spec.ts`, `e2e/editor.spec.ts` | green |
| 133-08-01 | 08 | PLAY-07 | pin, change, run: rows equal `diffTraces`; flip callout | e2e | `e2e/diff.spec.ts` | green |
| 133-08-02 | 08 | PLAY-07 | every difference kind and baseline sentence | unit | `test/workbench-view.test.ts`, `test/diff.test.ts` | green |
| 133-08-03 | 08 | PLAY-07 | baseline states, lost baseline, focus | e2e | `e2e/diff.spec.ts` | green |
| 133-09-01 | 09 | PLAY-06..09 | per preset, every tab in the browser equals Node | e2e | `e2e/workbench.spec.ts` | green |
| 133-09-02 | 09 | PLAY-06..09 | hostile vectors through every new input at 320 px | e2e | `e2e/hostile.spec.ts` | green |
| 133-09-03 | 09 | PLAY-06..10 | nine backstops, contrast pairs, reduced motion | e2e | `e2e/layout.spec.ts`, `e2e/states.spec.ts` | green |
| 133-10-01 | 10 | PLAY-10 | finished route's figure flows build to gate to DESIGN.md | gate self-check | `runDesignFigureSelfCheck`, `runBundleSelfCheck`; `[playground-budget]` | green |
| 133-10-02 | 10 | PLAY-10 | sink scan reaches every module; full website check | unit + gate | `test/sinks.test.ts`; `pnpm --filter @qadi/website check`; claims and links gates | green |
| validate IN-01 | review | PLAY-01 | a `defect` reply for a superseded request still stops the worker and shows Crashed | e2e (both projects) | `e2e/review-fixes.spec.ts` "superseded request" | green |
| validate IN-03 | review | PLAY-07 | a stale Evaluator sentence in `#baseline-line` is replaced by the next run | e2e (both projects) | `e2e/review-fixes.spec.ts` "replaced by the next run" | green |
| validate IN-09 | review | PLAY-01 | the worker keeps answering after a handler throws, even when the defect report throws too | e2e (both projects) | `e2e/review-fixes.spec.ts` "keeps answering after a handler throws" | green |

## Requirement coverage

| Requirement | Status | Persistent check |
|-------------|--------|------------------|
| PLAY-06 | COVERED | `assertions.test.ts`, `assertions.spec.ts`, `[presets]` rows, `workbench.spec.ts`, `hostile.spec.ts` |
| PLAY-07 | COVERED | `diff.test.ts`, `diff.spec.ts`, `worker.spec.ts`, review-fixes IN-03 |
| PLAY-08 | COVERED | `who.test.ts`, `who.spec.ts`, `[presets]` subjects, `workbench.spec.ts` |
| PLAY-09 | COVERED | `sql.test.ts`, `sql.spec.ts`, `[presets]` compiles/does-not-compile planted cases |
| PLAY-10 | COVERED | `editor.spec.ts`, `csp.spec.ts`, `layout.spec.ts`, both Playwright projects; `[playground-budget]`, `[editor-isolation]`, `[effect-isolation]`, `[worker-sinks]` |

## Validation Audit (2026-12-06)

| Metric | Count |
|--------|-------|
| Tasks mapped | 26 (plans 01-10) plus 3 review-fix pins |
| COVERED at discovery | 26 |
| MISSING at discovery | 3 (IN-01, IN-03, IN-09) |
| Tests added | 3 behaviours x 2 projects = 6 Playwright tests in `apps/website/e2e/review-fixes.spec.ts` |
| Escalated | 0 |

Each new test was shown to fail when its behaviour is removed, by patching the built `dist/` output only (never
source), then restoring it: IN-09 with the worker's `.catch(postDefect).catch(...)` tail removed (fails), IN-03 with
`Evaluator` removed from `runChanged`'s follow set (fails), IN-01 with the defect branch gated on the newest request id
(fails). Prohibition "no value import from `engine.js` into page code" is held by `[effect-isolation]` (Effect would
reach the initial chunk) rather than a dedicated test. Not pinned by a test of its own: IN-05 and IN-08 (skipped
findings, recorded in 133-REVIEW-FIX.md).

## Validation Sign-Off

- [x] Every task has an automated command
- [x] No three consecutive tasks without automated verify
- [x] Wave 0 gaps closed
- [x] No watch-mode flags
- [x] `nyquist_compliant: true`
