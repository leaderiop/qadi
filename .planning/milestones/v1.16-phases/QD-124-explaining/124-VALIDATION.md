---
phase: "124"
slug: explaining
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-08"
---

# Phase 124 — Validation Strategy

> Reconstructed from the 28 plans and summaries, `124-CONTEXT.md`, `124-UI-SPEC.md` and `124-THREAT-MODEL.md`. Every DVEXP
> requirement and every ROADMAP success criterion was cross-referenced to the tests that pin it, and each cited file was confirmed to exist
> (every test path named in a plan's `files_modified` or `<verify>` resolves on disk). `124-21-DEFERRAL.md` does not exist: plan 21's canary
> passed, so the page pause (DVEXP-06) shipped and the 42-line `124-surface-expected.txt`, not the deferred list, is the surface compare.
> Targeted runs this audit, all green: the `devtools`, `devtools-ui`, `http` and `react` vitest projects (295 files, 5218 tests); core
> `PortReplyAfter.test.ts` and `PortDescription.test.ts` (2 files, 37 tests); `pnpm test:tstyche packages/devtools packages/devtools-ui packages/http`
> (27 files, 178 tests, 425 assertions, both passes); `node scripts/check-house-style.mjs` (960 files clean, `policy-walk` plants included);
> the Effect UI example's vitest (15 files, 85 tests) and the Next example's vitest (8 files, 49 tests).
> Not re-run here (shared ports, no servers): the Playwright specs, `pnpm spec:package` (gate 14) and `pnpm mutation`. They rest on plan 27's
> recorded stepwise gate: all 20 `pnpm check` steps exit 0 (Effect UI e2e 37, Next e2e 39 `chromium` from the 3299 copy + 5 `development`,
> plain page 32 after the owner-approved `3f4798b09`), the nine mutation runs (root 96.10, devtools 94.98, predicate-sql 95.45,
> predicate-prisma 92.44, audit 98.97, http 92.57, react 98.74, effect-ui 94.69, devtools-ui 93.01), the whole vitest run (484 files,
> 11068 tests, 0 failed), and plan 28's newsroom e2e (37 tests, `e2e/dev/page-pause.spec.ts` included).
> **No gap.** Every stated behaviour has an automated test.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, `TestClock`, fast-check properties, happy-dom), tstyche (two passes), cucumber BDD, the agreement corpus (`packages/devtools/test/agreement`), gate scripts (`scripts/check-*.mjs`, `surface-diff.mjs`, `check-package-install.mjs`), Stryker, Playwright e2e per example |
| **Config file** | `vitest.config.ts`; `tsconfig.tstyche.json`; `stryker.devtools.mjs`, `stryker.devtools-ui.mjs`; each example's `playwright.config.ts` |
| **Quick run command** | `pnpm exec vitest run --maxWorkers=6 --project <p> <paths> < /dev/null` |
| **Full suite command** | `pnpm check:pr` (and `pnpm check` with mutation for a release) |
| **Estimated runtime** | ~30 s targeted vitest (four projects), ~15 s targeted tstyche, ~10 min `check:pr` |

## Sampling Rate

- **After every task commit:** the quick command on the touched test files
- **After every plan wave:** devtools + devtools-ui (+ http where a route moved) vitest, `pnpm test:tstyche`, `node scripts/check-house-style.mjs`
- **Before verify-work:** `pnpm spec:verify:strict && pnpm check:pr` green
- **Max feedback latency:** 60 s

## Per-Task Verification Map

Commands are the plans' `<verify>` blocks, shortened (`vt` = `pnpm vitest run --project <p> --maxWorkers=6`, `tsc` = `pnpm exec tsc -b`,
`hs` = `node scripts/check-house-style.mjs`, `rev` = `node scripts/spec-revise.mjs --check`, `trace` = `bash spec/scripts/verify-traceability.sh --strict`,
`pw` = `pnpm exec playwright test`). Paths under `packages/<p>/test/` are given relative to it.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 124-01-01 | 01 | 1 | DVEXP-01..07 | T-124-03, 05 | ids reserved, ADR-QD-246, index, traceability, CCR rows | spec | `rev && trace` | ✅ | ✅ green (plan 27 `spec:verify:strict`) |
| 124-01-02 | 01 | 1 | DVEXP-01..07 | — | three ADR amendments, behaviour 38, five invariants | spec | `rev && trace && pnpm spec:examples` | ✅ | ✅ green |
| 124-01-03 | 01 | 1 | DVEXP-01..07 | — | surface base and pre-stated diff (full and deferred) | gate | `test -s 124-surface-base.json`, `ADDED` line counts, `rev` | ✅ | ✅ green |
| 124-02-01 | 02 | 2 | DVEXP-03, 04 | T-124-16 | `PortReply.after`: not read before its duration, exactly at it; a delayed failure is a failed decision, not a denial | unit | `vt core PortReplyAfter.test.ts PortDescription.test.ts && tsc packages/core` | ✅ | ✅ green (37 tests here) |
| 124-02-02 | 02 | 2 | DVEXP-03, 04 | — | refusals pinned, barrel decision, spec rows | unit/gate | `vt core PortDescription.test.ts && typecheck && spec:api && rev && spec:examples` | ✅ | ✅ green |
| 124-03-01 | 03 | 2 | DVEXP-03 | T-124-10 | a failed call collected with its outcome, kept, encoded, decoded remotely; `callsOf` answers `Calls` | unit | `vt devtools model/RemoteDiagnostics.test.ts model/PortCalls.test.ts && tsc` | ✅ | ✅ green |
| 124-03-02 | 03 | 2 | DVEXP-03 | T-124-10 | outcomes: answered, error, defect, interrupted, in flight; the bound | unit/type | `vt devtools model/PortCalls.test.ts && test:tstyche packages/devtools` | ✅ | ✅ green |
| 124-03-03 | 03 | 2 | DVEXP-03 | T-124-10 | wire goldens; generative no-leak over the new rows; decode budget held | unit/gate | `vt devtools model/DiagnosticsWire.test.ts model/RemoteDiagnostics.test.ts && hs` | ✅ | ✅ green |
| 124-04-01 | 04 | 2 | DVEXP-01, 02 | T-124-05, 20 | `POLICY_WALK_BUDGET`: a walk outside `Remedies.ts`/`WhyNot.ts` fails (no second evaluator) | gate | `hs` | ✅ | ✅ green (re-run here) |
| 124-04-02 | 04 | 2 | DVEXP-01, 02 | T-124-05 | a planted violation per token and form on every run | gate | `hs` | ✅ | ✅ green |
| 124-05-01 | 05 | 2 | DVEXP-01 | T-124-03, 05 | `whyNot` on a real denial: two ranked branches, measured first | unit | `vt devtools model/WhyNot.test.ts && tsc` | ✅ | ✅ green |
| 124-05-02 | 05 | 2 | DVEXP-01 | T-124-21, 22 | blockers, never-asked not denied, non-denials, undisclosed trace, bound; property | unit/prop | `vt devtools model/WhyNot.test.ts` | ✅ | ✅ green |
| 124-05-03 | 05 | 2 | DVEXP-01 | — | `whyNotText` matches the UI-SPEC, plurals | unit | `vt devtools model/WhyNotText.test.ts && tsc` | ✅ | ✅ green |
| 124-06-01 | 06 | 2 | DVEXP-05 | T-124-15 | `timelineDiff`: a redeploy is one question under two refs | unit | `vt devtools model/TimelineDiff.test.ts && tsc` | ✅ | ✅ green |
| 124-06-02 | 06 | 2 | DVEXP-05 | T-124-15 | fields, obligations, failures, first asks, unkeyable, environments, eviction, same/reversed points, bound; property | unit/prop | `vt devtools model/TimelineDiff.test.ts` | ✅ | ✅ green |
| 124-06-03 | 06 | 2 | DVEXP-05 | — | `timelineDiffText` matches the UI-SPEC | unit | `vt devtools model/TimelineDiffText.test.ts && tsc` | ✅ | ✅ green |
| 124-07-01 | 07 | 2 | DVEXP-07 | T-124-08 | copy equals a capturing sink's record byte for byte through the stream route, under an erasing redaction | unit | `vt devtools model/RawRecord.bytes.test.ts && tsc` | ✅ | ✅ green |
| 124-07-02 | 07 | 2 | DVEXP-07 | T-124-08 | in-process path, orphan, refusal (`Question` refused), erased sentence | unit | `vt devtools model/RawRecord.test.ts model/RawRecord.bytes.test.ts && tsc` | ✅ | ✅ green |
| 124-08-01 | 08 | 3 | DVEXP-03 | T-124-10, 23 | two delayed ports under `TestClock`: offsets 0 and 20, durations 20 and 5, exact | unit | `vt devtools model/TraceView.test.ts && tsc` | ✅ | ✅ green |
| 124-08-02 | 08 | 3 | DVEXP-03, 04 | T-124-10 | CacheHit, Coalesced, NotCollected, no cache, in flight; `sequenceOf` carries the waterfall's numbers (property) | unit/prop | `vt devtools model/TraceView.test.ts` | ✅ | ✅ green |
| 124-08-03 | 08 | 3 | DVEXP-03, 04 | — | `traceText` (cache hit/miss, failed count) matches the UI-SPEC | unit | `vt devtools model/TraceText.test.ts && tsc` | ✅ | ✅ green |
| 124-09-01 | 09 | 3 | DVEXP-01 | T-124-04, 05 | evaluate-all: calibrate, run a never-asked leaf through `simulate`, re-rank | unit/gate | `vt devtools model/WhyNotRun.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-09-02 | 09 | 3 | DVEXP-01 | T-124-06, 07, 24 | calibration refuses; failures change nothing; no sink or cache write | unit | `vt devtools model/WhyNotRun.test.ts model/WhyNotRun.sealed.test.ts` | ✅ | ✅ green |
| 124-09-03 | 09 | 3 | DVEXP-01 | — | run sentences in `whyNotText` | unit | `vt devtools model/WhyNotText.test.ts && tsc` | ✅ | ✅ green |
| 124-10-01 | 10 | 4 | DVEXP-02 | T-124-04, 05 | a branch's combined fix run on the whole policy reads `VerifiedAllow` | unit/gate | `vt devtools model/WhyNotRemedies.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-10-02 | 10 | 4 | DVEXP-02 | T-124-06, 25..28 | every result kind, order, calibration, sealing; a failure never reads does-not-suffice; a blocker never satisfied | unit | `vt devtools model/WhyNotRemedies.test.ts model/WhyNotRun.sealed.test.ts model/WhyNotText.test.ts` | ✅ | ✅ green |
| 124-10-03 | 10 | 4 | DVEXP-01 | T-124-05 | the `whyNot` member of the agreement corpus (15 comparisons, every blocker kind) | unit | `vt devtools agreement && tsc` | ✅ | ✅ green |
| 124-11-01 | 11 | 5 | DVEXP-01, 03, 04, 05, 07 | T-124-29 | barrel groups, overview rows | gate | `hs && spec:api && rev && tsc` | ✅ | ✅ green |
| 124-11-02 | 11 | 5 | DVEXP-01, 03, 04, 05, 07 | — | surface value list, type pins, partial surface compare | unit/type/gate | `vt devtools surface.test.ts && test:tstyche && build && surface-diff.mjs compare` | ✅ | ✅ green |
| 124-12-01 | 12 | 6 | DVEXP-02 | T-124-01, 02 | `devtoolsServer({ remedies })`: 204 to the holder, 403 to a reader | unit | `vt devtools server/DevtoolsServer.test.ts && tsc packages/http packages/devtools` | ✅ | ✅ green |
| 124-12-02 | 12 | 6 | DVEXP-02 | T-124-01, 14 | production named only, refusals at the call, `devtoolsRoutes`, CORS, the route's own tests | unit | `vt devtools server && vt http RemediesRoute DevtoolsRoutes DevtoolsCors DevtoolsRouteAddress` | ✅ | ✅ green |
| 124-12-03 | 12 | 6 | DVEXP-02 | — | approved type pins, overview rows | type/gate | `test:tstyche packages/http packages/devtools && spec:api && rev && hs` | ✅ | ✅ green (tstyche re-run here) |
| 124-13-01 | 13 | 7 | DVEXP-02 | T-124-01, 02, 30 | an exact 204 through the mount's probe into `remediesGrant`; one probe per run | unit | `vt devtools model/RemediesGrant.test.ts && vt devtools-ui Preset.remedies.test.ts && tsc` | ✅ | ✅ green |
| 124-13-02 | 13 | 7 | DVEXP-02 | T-124-31 | every refusal, subject change drops the grant, in-process grant, Simulator what-if gated | unit | `vt devtools model && vt devtools-ui Preset.remedies.test.ts SubjectRebuild.test.ts` | ✅ | ✅ green |
| 124-13-03 | 13 | 7 | DVEXP-02 | — | public names, store pins | unit/type/gate | `vt devtools && test:tstyche && spec:api && hs && rev` | ✅ | ✅ green |
| 124-14-01 | 14 | 8 | DVEXP-01 | T-124-04, 07 | the why-not store: Ready, then `evaluateAll()` Running i of n, then Ready | unit | `vt devtools model/WhyNotSession.test.ts && tsc` | ✅ | ✅ green |
| 124-14-02 | 14 | 8 | DVEXP-01, 02 | T-124-01, 32..34 | stop, supersession, input choice, refusals; the remedy runner reached only while Granted | unit | `vt devtools model/WhyNotSession.test.ts` | ✅ | ✅ green |
| 124-14-03 | 14 | 8 | DVEXP-01, 02 | — | public names, store pins, full model suite | unit/type/gate | `vt devtools && test:tstyche && spec:api && hs && rev` | ✅ | ✅ green |
| 124-15-01 | 15 | 6 | DVEXP-07 | T-124-08, 09 | Raw JSON shows the sink's exact text; a stubbed clipboard receives those bytes | unit | `vt devtools-ui dock/InspectorViews.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-15-02 | 15 | 6 | DVEXP-07 | T-124-35 | sub-view logic, header lines (ids, policy ref, erased), Unavailable/Refused copy, one polite region | unit | `vt devtools-ui state/InspectorView Clipboard dock/InspectorViews state/Announcer` | ✅ | ✅ green |
| 124-15-03 | 15 | 6 | DVEXP-07 | — | styles through the stylesheet; existing inspector tests on the new frame | unit/gate | `vt devtools-ui && tsc && hs` | ✅ | ✅ green |
| 124-16-01 | 16 | 9 | DVEXP-01 | — | a denial opens on Why not, two ranked branches, Evaluate all re-ranks | unit | `vt devtools-ui dock/WhyNotPanel.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-16-02 | 16 | 9 | DVEXP-02 | T-124-01, 06, 36 | remedies for a granted viewer; no remedy string in a refused viewer's DOM (Why not and Simulator) | unit | `vt devtools-ui dock/RemediesAbsent ported/WhatIfTable dock/Simulator` | ✅ | ✅ green |
| 124-16-03 | 16 | 9 | DVEXP-01, 02 | T-124-37 | every panel state, styles, approved default change | unit/gate | `vt devtools-ui && tsc && hs` | ✅ | ✅ green |
| 124-17-01 | 17 | 10 | DVEXP-03 | T-124-38 | Trace table reads offsets 0 and 20, durations 20 and 5, the second call failing | unit | `vt devtools-ui dock/TracePanel.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-17-02 | 17 | 10 | DVEXP-03, 04 | T-124-10 | sequence toggle (`aria-pressed`), same numbers as the table, mode never stored; cache-hit, not-collected, orphan sentences | unit | `vt devtools-ui state/TraceLayout dock/TracePanel Preferences` | ✅ | ✅ green |
| 124-17-03 | 17 | 10 | DVEXP-03, 04 | — | trace styles, island suite | unit/gate | `vt devtools-ui && hs` | ✅ | ✅ green |
| 124-18-01 | 18 | 10 | DVEXP-01 | T-124-03, 39 | lens popover `Closest: n requirements away`; Open in inspector lands on Why not | unit | `vt devtools-ui dock/Popover.test.ts && tsc` | ✅ | ✅ green |
| 124-18-02 | 18 | 10 | DVEXP-01, 02 | T-124-01, 40 | other popover states; no remedy text in the popover even when granted | unit/gate | `vt devtools-ui && hs` | ✅ | ✅ green |
| 124-19-01 | 19 | 11 | DVEXP-07, 05 | T-124-03, 41 | a row shows ids, policy ref, erased; `m` marks point A with tag and announcement | unit | `vt devtools-ui dock/LogColumns.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-19-02 | 19 | 11 | DVEXP-05 | T-124-04, 42 | points rules, key bindings (plain key only), the buttons' reasons, no timeline write | unit | `vt devtools-ui state` | ✅ | ✅ green |
| 124-19-03 | 19 | 11 | DVEXP-07 | — | nine-column template, container-query breakpoints, header pins | unit/gate | `vt devtools-ui && hs` | ✅ | ✅ green |
| 124-20-01 | 20 | 12 | DVEXP-05 | T-124-43 | mark A, compare B: Changes lists the one changed question | unit | `vt devtools-ui dock/ChangesPanel.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-20-02 | 20 | 12 | DVEXP-05 | T-124-44 | both explanations side by side, flipped node marked in both trees, every state, no timeline write | unit | `vt devtools-ui state/ChangesSession dock/ChangesPanel` | ✅ | ✅ green |
| 124-20-03 | 20 | 12 | DVEXP-05 | — | styles, tab pins, eight-tab tablist | unit/gate | `vt devtools-ui && vt devtools && hs` | ✅ | ✅ green |
| 124-21-01 | 21 | 15 | DVEXP-06 | T-124-11, 12 | canary on `effect/ui` shapes; one root recorded and paused at an earlier `seq` | unit | `vt devtools-ui effect-ui/TimeTravel.canary effect-ui/TimeTravel && tsc` | ✅ | ✅ green (no deferral) |
| 124-21-02 | 21 | 15 | DVEXP-06 | T-124-13 | `recordedAt` exactly; `#timeTravel` condition; off layer installs nothing | unit/gate | `vt devtools-ui effect-ui && tsc && pnpm circular` | ✅ | ✅ green |
| 124-21-03 | 21 | 15 | DVEXP-06 | T-124-11 | import rule, AGENTS §13b, public names, gate 14 check 3g | unit/type/gate | `hs && vt devtools-ui surface.test.ts && test:tstyche && spec:api && spec:package` | ✅ | ✅ green (gate 14 via plan 27) |
| 124-22-01 | 22 | 16 | DVEXP-06 | T-124-11 | Inspector Pause page here paints the past; Resume restores | unit | `vt devtools-ui effect-ui/PagePause.test.ts && tsc && hs` | ✅ | ✅ green |
| 124-22-02 | 22 | 16 | DVEXP-06 | T-124-17, 45 | stamps, one pause at a time, every resume path (collapse, subject change, unmount), failures, strip order | unit | `vt devtools-ui state/PageSession state/StatusStrip` | ✅ | ✅ green |
| 124-22-03 | 22 | 16 | DVEXP-06 | T-124-17 | strip control, lens gate, collapse, dock DOM; no control on a host without a pause | unit/gate | `vt devtools-ui && tsc && hs` | ✅ | ✅ green |
| 124-23-01 | 23 | 13 | DVEXP-01, 02 | T-124-01 | Effect UI newsroom dev build: editor opens a denial on Why not and verifies a remedy | e2e | `typecheck && test && build:dev && pw --project development e2e/dev/explaining.spec.ts` | ✅ | ✅ green (plan 27: 37) |
| 124-23-02 | 23 | 13 | DVEXP-02 | T-124-01, 46 | reader-only auditor sees no remedy; production dock holds none | e2e | `pw e2e/dev/explaining.spec.ts e2e/devtools.spec.ts` | ✅ | ✅ green (plan 27) |
| 124-23-03 | 23 | 13 | DVEXP-02 | T-124-01 | Next newsroom grants the chief editor remedies; legal reviewer refused | e2e | `pw --config playwright.3299.config.ts e2e/dev/remedies.spec.ts` | ✅ | ✅ green (plan 27: `development` 5) |
| 124-24-01 | 24 | 13 | DVEXP-01..05, 07 | — | every new name probed from the packed packages | gate | `pnpm build && pnpm spec:package` | ✅ | ✅ green (plan 27) |
| 124-24-02 | 24 | 13 | DVEXP-01..05, 07 | — | island mutation scope; both mutation runs over the break threshold | mutation | `stryker run stryker.devtools-ui.mjs && stryker.devtools.mjs` | ✅ | ✅ green (plan 27: 93.01, 94.98) |
| 124-25-01 | 25 | 14 | DVEXP-01..05, 07 | T-124-18 | behaviour 38 as built, compiled fences, traced to tests | spec | `build && spec:examples && trace && rev` | ✅ | ✅ green |
| 124-25-02 | 25 | 14 | DVEXP-01..05, 07 | — | screens doc, claims gate, house rules | gate | `spec:claims && hs && check-dod-table.mjs` | ✅ | ✅ green |
| 124-26-01 | 26 | 14 | DVEXP-01..05, 07 | T-124-47 | README examples compiled (`whyNot` on a recorded denial) | docs gate | `build && spec:examples && spec:api` | ✅ | ✅ green |
| 124-26-02 | 26 | 14 | DVEXP-01..05, 07 | — | changesets, website pages, upgrade section | docs gate | `spec:website-examples && website && changeset status` | ✅ | ✅ green |
| 124-28-01 | 28 | 17 | DVEXP-06 | T-124-48, 49 | newsroom dev build: pause at a row before a publish, zero page requests while paused, Resume restores; production has no pause control | e2e | `typecheck && test && build:e2e && build:dev && pw e2e/dev/page-pause.spec.ts e2e/devtools.spec.ts` | ✅ | ✅ green (plan 28: 37) |
| 124-28-02 | 28 | 17 | DVEXP-06 | T-124-11, 12 | BEH-QD-991/992, INV-QD-489, screens line, as built | spec | `build && spec:examples && trace && rev && spec:claims` | ✅ | ✅ green |
| 124-28-03 | 28 | 17 | DVEXP-06 | — | README, website, upgrade paragraph, changeset | docs gate | `build && spec:examples && spec:website-examples && website && changeset status` | ✅ | ✅ green |
| 124-27-01 | 27 | 18 | DVEXP-01..07 | T-124-19 | surface compare equals the 42 pre-stated lines | gate | `surface-diff.mjs snapshot/compare` + `diff` | ✅ | ✅ green (plan 27) |
| 124-27-02 | 27 | 18 | DVEXP-01..07 | — | 95 phase 120 to 123 files re-verified; traceability | unit/spec | `pnpm vitest run --maxWorkers=6 && trace` | ✅ | ✅ green (484 files, 11068 tests) |
| 124-27-03 | 27 | 18 | DVEXP-01..07 | — | merge gate | full | `pnpm check:pr` (stepwise, 3211 held) `&& pnpm mutation` | ✅ | ✅ green (20 steps, 9 runs) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Requirement and success-criterion coverage

| Item | Pinned by | Status |
|------|-----------|--------|
| DVEXP-01 / criterion 1: for a Deny the inspector opens on why-not | `packages/devtools-ui/test/state/InspectorView.test.ts` (Why not is the default sub-view for a recorded denial, absent otherwise); `dock/WhyNotPanel.test.ts` ("a selected denial opens on Why not"); `dock/Popover.test.ts` (Open in inspector lands on Why not); e2e `examples/effect-ui-newsroom/e2e/dev/explaining.spec.ts`, `examples/nextjs-newsroom/e2e/dev/remedies.spec.ts` | COVERED |
| DVEXP-01 / criterion 1: every branch that could have allowed, closest first | `packages/devtools/test/model/WhyNot.test.ts` (ranking, blockers apart from branches, never-asked is not denied, nested alternatives flattened, bound, generated-policy property); `model/WhyNotText.test.ts`; `devtools-ui/test/state/WhyNotView.test.ts`, `dock/WhyNotPanel.test.ts` | COVERED |
| DVEXP-01 / criterion 1: a short-circuited branch says so and offers to evaluate all, through `evaluate` | `model/WhyNot.test.ts` ("the one the trace stopped short of"); `model/WhyNotRun.test.ts` (never-asked leaf run through `simulate`, calibration first, failure leaves the reading); `model/WhyNotRun.sealed.test.ts` (no sink or cache write); `model/WhyNotSession.test.ts`; `agreement/Agreement.test.ts` (`whyNot` member, 15 comparisons); `POLICY_WALK_BUDGET` in `scripts/check-house-style.mjs` with its plants (no second evaluator) | COVERED |
| DVEXP-02 / criterion 2: remedies, each verified by re-evaluation | `model/WhyNotRemedies.test.ts` (combined fix on the whole policy reads `VerifiedAllow`, does-not-suffice, a failing port is could-not-verify, calibration, blockers never satisfied); `model/WhyNotRun.sealed.test.ts` (verification writes no record or cache entry); `dock/WhyNotPanel.test.ts` (Verifying i of n, finished counts) | COVERED |
| DVEXP-02 / criterion 2: only to a viewer holding their own permission | server: `packages/http/test/RemediesRoute.test.ts` (204 holder, 403 denied/anonymous, GET only), `devtools/test/server/DevtoolsServer.test.ts`, `http/test/{DevtoolsRoutes,DevtoolsCors,DevtoolsRouteAddress}.test.ts`; client: `model/RemediesGrant.test.ts` (exact 204 only), `model/DockModel.remedies.test.ts`, `model/WhyNotSession.test.ts` G1-G3, `devtools-ui/test/Preset.remedies.test.ts`, `dock/RemediesAbsent.test.ts` (no remedy string in a refused DOM, Why not and Simulator), `dock/Popover.test.ts` (no remedy in the popover); e2e: both newsrooms' refused viewer | COVERED |
| DVEXP-03 / criterion 3: evaluate span then port calls with duration, cache hit or miss, failure, exact under `TestClock` | `packages/core/test/PortReplyAfter.test.ts`; `model/TraceView.test.ts` (offsets 0 and 20, durations 20 and 5 under `TestClock`; CacheHit, Coalesced, cache `miss`, no cache, NotCollected, Failed kinds, in flight); `model/PortCalls.test.ts` (outcomes Error, Defect, Interrupted); `model/TraceText.test.ts`; `model/{DiagnosticsWire,RemoteDiagnostics}.test.ts` (rows on the wire); `devtools-ui/test/dock/TracePanel.test.ts` | COVERED |
| DVEXP-04 / criterion 3: toggles to a sequence view drawn from the same data | `model/TraceView.test.ts` "the sequence projection" (property: the sequence carries exactly the waterfall's numbers; never runs backwards; in flight last); `devtools-ui/test/state/TraceLayout.test.ts`; `dock/TracePanel.test.ts` (toggle with `aria-pressed`, same numbers as the table, mode never stored) | COVERED |
| DVEXP-05 / criterion 4: two log points list every question whose decision changed | `model/TimelineDiff.test.ts` (what changed, what is one question, eviction, same and reversed points, bound, property); `model/TimelineDiffText.test.ts`; `devtools-ui/test/state/PointsSession.test.ts`, `dock/LogColumns.test.ts` (marking A and B), `state/ChangesSession.test.ts`, `dock/ChangesPanel.test.ts` | COVERED |
| DVEXP-05 / criterion 4: with both explanations | `dock/ChangesPanel.test.ts` "both explanations side by side" (At A and At B trees, flipped node marked in both, policy-changed case, open A or B in the Inspector) | COVERED |
| DVEXP-06 / criterion 4: in an Effect UI host the timeline can pause the page at a past log point | `devtools-ui/test/effect-ui/{TimeTravel.canary,TimeTravel,Recorded,PagePause}.test.ts`; `state/PageSession.test.ts`; `dock/PagePause.test.ts` (pause, Resume from strip and Inspector, every way out resumes, no control on a host without a pause); gate 14 check 3g (`#timeTravel` under each condition); e2e `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts` (zero page requests while paused) and the production absence in `e2e/devtools.spec.ts` | COVERED |
| DVEXP-07 / criterion 5: log rows show the ids, the policy ref and what was erased | `devtools-ui/test/dock/LogColumns.test.ts` (ids, policy ref, erased description, nine-column template); `state/InspectorView.test.ts` `headerLines`; `dock/InspectorViews.test.ts` (Inspector header); `state/LogRow.test.ts` | COVERED |
| DVEXP-07 / criterion 5: "Copy raw JSON" equals the record the sink received | `model/RawRecord.bytes.test.ts` (byte for byte against a capturing sink, through the stream route and in process, under an erasing redaction); `model/RawRecord.test.ts`; `devtools/test/surface.tst.ts` (`rawRecordJson` refuses a `Question`, INV-QD-487); `dock/InspectorViews.test.ts` (a stubbed clipboard receives the shown bytes; Unavailable, Refused); `devtools-ui/test/Clipboard.test.ts` | COVERED |
| Phase-wide: surface moved by exactly the pre-stated names | `124-surface-expected.txt` vs `124-surface-after.json` (plan 27: 42 `ADDED`, none removed or changed); `pnpm spec:api`; `surface.test.ts`/`surface.tst.ts` in devtools and devtools-ui; gate 14 probes (plan 24) | COVERED |

## Gaps

None. Every DVEXP requirement and every success criterion has an automated test that targets the behaviour and ran green (unit here, e2e,
gate 14 and mutation in plan 27's and plan 28's recorded runs).

Observations, not coverage gaps (each behaviour is pinned; these are robustness notes carried from the summaries):

- `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts` publishes the politics draft and depends on running after `explaining.spec.ts` and
  `guards.spec.ts` (name order, one worker), per the plan-28 summary. Green in the recorded runs; would fail if run alone or reordered.
- The plain page's three e2e expectations (`a11y.spec.ts`, `isolation.spec.ts`, `keyboard.spec.ts`) were changed by the owner in `3f4798b09`;
  the cause of `keyboard.spec.ts`'s shorter `ArrowDown` reach was isolated first: plain Home moves to the first row in view
  (unchanged behaviour), and the Log toolbar now wraps onto two lines (72px), leaving the grid about four rows, so the spec presses
  Ctrl+Home (the oldest row) and the toolbar wrap is queued for the close-out UI fixes (124-CONTEXT.md, seventh round, J).

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. The one new test helper (`PortReply.after`, plan 02) is shipped core API, built in wave 2 before its first consumer.

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| Sequence view's dashed in-flight bar, arrow heads and the 96 px-lane scroller | DVEXP-04 | visual; plan 28's Chromium look had no recorded denial with a port call, so nothing was drawn | in the plain-page or Next dev build, select a record served by a delayed port, toggle Sequence, inspect at 280, 320 and 720 px |
| The lens popover's closest line at 280 px with a long label | DVEXP-01 | visual; the newsroom's gates are headless, the lens cannot pick one | plain-page example, pick a denied gate with a long branch label at a 280 px dock |
| Why not's focus ring on programmatic headings, and the calibration card | DVEXP-01 | `:focus-visible` is not matched by a script `.focus()`; the dock's `data-programmatic-focus` hand-off draws it | keyboard-drive Evaluate all branches to a calibration refusal and look |
| The Changes view's two-column region at 560 px and its tint contrast | DVEXP-05 | visual; the A/B pair marked in plan 28's look compared to zero changes | mark A on a denial, B on a later allow of the same question, open both explanations at 560 px |
| The Log toolbar wrapping onto two lines (72 px) | DVEXP-05, 07 | visual, from the owner's round J | open the Log at a narrow dock |
| The 3211 tunnel copy of the Next e2e | DVEXP-01, 02 | port 3211 is the owner's tunnel; plan 27 ran untracked 3299/3298 copies of the config and `e2e/` | run `pnpm example` only when `lsof -nP -iTCP:3211 -sTCP:LISTEN` prints nothing |

## Validation Sign-Off

- [x] All tasks have automated verify
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none found)
- [x] No watch-mode flags
- [x] Feedback latency < 60 s for the targeted runs
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-08. No gap was found. The e2e, gate 14 and mutation rows rest on plan 27's stepwise `pnpm check` (20 steps) and
`pnpm mutation` (9 runs) and plan 28's newsroom e2e, and were not re-run in this audit. The Chromium visual items above remain open for the
UI review.

## Validation Audit 2026-12-08

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
