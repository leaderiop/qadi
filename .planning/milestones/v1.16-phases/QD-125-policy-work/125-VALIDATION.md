---
phase: "125"
slug: policy-work
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-09"
---

# Phase 125 — Validation Strategy

> Reconstructed from the 34 plans and summaries, `125-CONTEXT.md` (owner approval rounds 1 to 4 and the autonomous fix decisions),
> `125-UI-SPEC.md`, `125-THREAT-MODEL.md` and `125-25-STOP-overridden.md`. Every DVPOL requirement and every ROADMAP success criterion was
> cross-referenced to the tests that pin it, and each cited file was confirmed to exist (every test path named in a plan's
> `files_modified` or `<verify>` resolves on disk). The replay-source spike's verdict is `stops` (`spike/verdict.json`, computed from the
> committed `criteria.json` and `results.json`); the owner's fourth round shipped the source as measured, so `125-25-STOP.md` is
> `125-25-STOP-overridden.md`, plans 26 to 29 executed (their `<verify>` guard no longer short-circuits), and DVPOL-04 is judged as built: a
> record that does not reproduce reads `Unreplayable { reason }` (every denied HasRelationship and HasActed record and every HasNotActed
> record), and an allowed HasRelationship or HasActed record is answered. The 81-line `125-surface-expected.txt`, not the 52-line stopped
> list, is the surface compare.
> Targeted runs this audit, all green: the `devtools` and `devtools-ui` vitest projects (289 files, 4564 tests: 4562 passed, 2 skipped by
> design, the two exported goldens `erased-resource-field` and `unseeded-grants` whose one case cannot reproduce and is written `it.effect.skip`);
> `pnpm test:tstyche packages/devtools packages/devtools-ui` (18 files, 137 tests, 377 assertions, both passes); `node scripts/check-house-style.mjs`
> (1069 files clean); `spike/verdict.mjs --self-test` (all cases passed, verdict `stops` as committed); `verify-traceability.sh --strict`
> (21 pass, 0 fail).
> Not re-run here (shared ports, no servers): the Playwright specs, `pnpm spec:package` (gate 14), `pnpm mutation` and `pnpm check`. They
> rest on plan 34's recorded stepwise gate at `c87513f65`: every `pnpm check` step exit 0 (coverage statements 98.85, branches 96.41,
> functions 98.69, lines 99.36), the whole vitest run (554 files, 11,787 tests, 0 failed), the Effect UI newsroom unit 85 and e2e 44
> (33 `chromium` + 11 `development`, `e2e/dev/policy-work.spec.ts` included), the plain page e2e 35, the Next newsroom typecheck, vitest 59,
> build and e2e 39 `chromium` + 5 `development` from the 3299/3298 copy, the nine mutation runs (core 96.08, devtools 92.07, predicate-sql 95.45,
> predicate-prisma 92.44, audit 98.97, http 92.59, react 98.74, effect-ui 94.69, devtools-ui 90.44), and the surface compare (81 ADDED,
> 0 REMOVED, 0 CHANGED).
> **No gap.** Every stated behaviour has an automated test.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`, `TestClock`, fast-check properties, happy-dom), tstyche (two passes), the agreement corpus (`packages/devtools/test/agreement`, members `pins` 18, `exportTest` 17, `policyDiff` 34, `impactReplay` 22 comparisons), the exported goldens (`packages/devtools/test/exported`, run as tests of the devtools project), `typescript`'s own parser for the export's shape (`test/exportedParse.ts`), gate scripts (`scripts/check-*.mjs`, `surface-diff.mjs`, `check-package-install.mjs`), Stryker, Playwright e2e per example |
| **Config file** | `vitest.config.ts`, `packages/devtools/vitest.config.ts`; `tsconfig.tstyche.json`; `stryker.devtools.mjs`, `stryker.devtools-ui.mjs`; each example's `playwright.config.ts` |
| **Quick run command** | `pnpm exec vitest run --maxWorkers=6 --project <p> <paths> < /dev/null` |
| **Full suite command** | `pnpm check:pr` (and `pnpm check` with mutation for a release) |
| **Estimated runtime** | ~46 s targeted vitest (two projects, load ~100), ~15 s targeted tstyche (both passes), ~10 min `check:pr` |

## Sampling Rate

- **After every task commit:** the quick command on the touched test files
- **After every plan wave:** devtools + devtools-ui vitest, `pnpm test:tstyche packages/devtools packages/devtools-ui`, `node scripts/check-house-style.mjs`
- **Before verify-work:** `pnpm spec:verify:strict && pnpm check:pr` green
- **Max feedback latency:** 60 s

## Per-Task Verification Map

Commands are the plans' `<verify>` blocks, shortened (`vt` = `pnpm vitest run --project <p> --maxWorkers=6`, `tsc` = `pnpm exec tsc -b`,
`hs` = `node scripts/check-house-style.mjs`, `rev` = `node scripts/spec-revise.mjs --check`, `trace` = `bash spec/scripts/verify-traceability.sh --strict`,
`pw` = `pnpm exec playwright test`, `sd` = `surface-diff.mjs snapshot/compare` against the base). Paths under `packages/<p>/test/` are given
relative to it. Plans 26 to 29's commands carry a `125-25-STOP.md` guard; that file is renamed, so each ran in full.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 125-01-01 | 01 | 1 | DVPOL-01..05 | T-125-11, 22 | base sha, surface base, CCR ledger, ADR-QD-247, index, traceability | spec | `test -s base.sha surface-base.json && rev && trace` | ✅ | ✅ green (trace re-run here) |
| 125-01-02 | 01 | 1 | DVPOL-04 | T-125-17, 23 | spike criteria S1..S5 pre-registered, every measure named with op, bound, scope | spec | `node -e <criteria.json shape> && rev` | ✅ | ✅ green |
| 125-01-03 | 01 | 1 | DVPOL-01..05 | — | no package, example or script changed in the planning wave | gate | `git diff --name-only <base> -- packages examples scripts` empty `&& rev` | ✅ | ✅ green |
| 125-02-01 | 02 | 2 | DVPOL-01..05 | T-125-24 | BEH-QD-994 traced end to end; four ADR amendments | spec | `rev && trace && pnpm spec:examples` | ✅ | ✅ green |
| 125-02-02 | 02 | 2 | DVPOL-01..05 | — | BEH-QD-994..1017, INV-QD-490..496, four-digit id check | spec | `rev && trace && grep BEH-QD-994..1017` | ✅ | ✅ green |
| 125-02-03 | 02 | 2 | DVPOL-01..05 | — | pre-stated surface diff, full (64, later 81) and stopped (52) | gate | `awk` line counts `&& diff` of the two lists | ✅ | ✅ green |
| 125-03-01 | 03 | 3 | DVPOL-01 | T-125-01, 02 | a Simulator pin encoded, decoded through `untrustedDecoder`, equal | unit | `vt devtools model/Pins.test.ts && tsc packages/devtools` | ✅ | ✅ green |
| 125-03-02 | 03 | 3 | DVPOL-01 | T-125-07, 25 | three origins, live/snapshot, inline policy, the bound, a non-JSON value | unit | `vt devtools model/Pins.test.ts` | ✅ | ✅ green |
| 125-03-03 | 03 | 3 | DVPOL-01 | T-125-01, 02, 26 | hostile stored text: NotJson, TooDeep, OtherVersion, Malformed, TooLong, TooMany, `__proto__` | unit/gate | `vt devtools model/Pins.storage.test.ts model/Pins.test.ts && hs` | ✅ | ✅ green |
| 125-04-01 | 04 | 4 | DVPOL-01 | T-125-09, 10 | a pin run through `simulate` under fixtures, badge `Allowed`, written once | unit | `vt devtools model/PinSession.test.ts && tsc` | ✅ | ✅ green |
| 125-04-02 | 04 | 4 | DVPOL-01 | T-125-27, 28 | re-run rule counted (only a touching revision or draft), expectation and tally, draft badge, storage rules | unit | `vt devtools model/PinSession.test.ts model/PinSession.runs.test.ts` | ✅ | ✅ green |
| 125-04-03 | 04 | 4 | DVPOL-01 | T-125-11, 29 | the seal: no port call, no sink or cache write | unit/gate | `vt devtools model/PinSession.sealed.test.ts && hs` | ✅ | ✅ green |
| 125-05-01 | 05 | 5 | DVPOL-01 | T-125-30 | the tally line through `pinsText`, published | unit/gate | `vt devtools model/PinsText.test.ts surface.test.ts && tsc && hs` | ✅ | ✅ green |
| 125-05-02 | 05 | 5 | DVPOL-01 | T-125-08 | every pins sentence, `DockText.pins` | unit | `vt devtools model/PinsText.test.ts model/DockText.test.ts && tsc` | ✅ | ✅ green |
| 125-05-03 | 05 | 5 | DVPOL-01 | — | pins names public, overview rows, type pins, partial surface compare | unit/type/gate | `vt devtools surface.test.ts && test:tstyche && spec:api && build && sd` | ✅ | ✅ green (tstyche re-run here) |
| 125-06-01 | 06 | 6 | DVPOL-01 | T-125-03, 31 | `model.pins.pinSimulator()` runs, writes, `bounds` counts it | unit/type | `vt devtools model/DockModel.pins model/ModelBounds model/DockModel model/DockModel.listeners && test:tstyche && tsc` | ✅ | ✅ green |
| 125-06-02 | 06 | 6 | DVPOL-01 | T-125-32 | Decision and Lens origins, Simulator round trip, text bound on write | unit | `vt devtools model/PinSession model/PinsText model/DockModel.pins && tsc` | ✅ | ✅ green |
| 125-06-03 | 06 | 6 | DVPOL-01 | T-125-11 | the `pins` agreement member (18 comparisons) | unit/gate | `vt devtools agreement && hs` | ✅ | ✅ green |
| 125-07-01 | 07 | 7 | DVPOL-01 | T-125-01, 04 | a pin stored under the pins key in `localStorage` is read back by the next mount | unit | `vt devtools-ui Mount.test.ts PinStorage.test.ts && tsc packages/devtools-ui` | ✅ | ✅ green |
| 125-07-02 | 07 | 7 | DVPOL-01 | T-125-02, 33, 34 | hostile, newer, full and blocked stores; on-demand `sessionStorage`; subject rebuild | unit | `vt devtools-ui PinStorage OnDemand SubjectRebuild` | ✅ | ✅ green |
| 125-07-03 | 07 | 7 | DVPOL-01 | T-125-35 | two-key wording; `PinStorage.ts` in the Stryker scope | unit/gate | `vt devtools-ui Preferences Mount && hs && ! git grep "the one key"` | ✅ | ✅ green |
| 125-08-01 | 08 | 8 | DVPOL-01 | T-125-01, 36 | `TabId.pins`, its tablist row, a pin's label and badge | unit/type | `vt devtools-ui state/Tabs dock/PinsPanel dock/Shell ported && vt devtools model/DockSession model/DockModel && test:tstyche && tsc` | ✅ | ✅ green |
| 125-08-02 | 08 | 8 | DVPOL-01 | T-125-08, 37 | every card and panel state, commands, strip item | unit/gate | `vt devtools-ui state/PinsView dock/PinsPanel state/StatusStrip && tsc && hs` | ✅ | ✅ green |
| 125-08-03 | 08 | 8 | DVPOL-01 | — | styles through the stylesheet, contrast row | unit/gate | `vt devtools-ui styles && hs` | ✅ | ✅ green |
| 125-09-01 | 09 | 9 | DVPOL-01 | T-125-38 | Pin from the Simulator; `Open in Simulator` and `Update pin` round trip | unit | `vt devtools-ui dock/Simulator state/PinsView && tsc` | ✅ | ✅ green |
| 125-09-02 | 09 | 9 | DVPOL-01 | T-125-07 | Pin from the Inspector and a linked guard's popover (owner round 3) | unit/gate | `vt devtools-ui dock/InspectorViews dock/Popover && tsc && hs` | ✅ | ✅ green |
| 125-10-01 | 10 | 10 | DVPOL-02 | T-125-05, 39 | `exportTest(Decision)` text committed as a golden, the golden runs green, regenerated byte for byte | unit/gate | `vt devtools model/ExportTest.golden.test.ts exported && tsc && hs` | ✅ | ✅ green |
| 125-10-02 | 10 | 10 | DVPOL-02 | T-125-06, 40 | refusals (Withheld, ObligationOnly, FailedWithoutTrace, PolicyUnresolved); deny and failure cases | unit | `vt devtools model/ExportTest.test.ts && tsc` | ✅ | ✅ green |
| 125-10-03 | 10 | 10 | DVPOL-02 | — | catalog form, a second golden | unit/gate | `vt devtools model/ExportTest model/ExportTest.golden exported && tsc && hs` | ✅ | ✅ green |
| 125-11-01 | 11 | 11 | DVPOL-02 | T-125-07, 41 | an erased field is `stand_in_1` with its doc comment, and the non-reproducing case is skipped | unit | `vt devtools model/ExportTest.test.ts && tsc` | ✅ | ✅ green |
| 125-11-02 | 11 | 11 | DVPOL-02 | T-125-05, 08, 42 | pin sources; INV-QD-492 parse property (no cast, every call the template's); INV-QD-493 no-leak property | unit/prop | `vt devtools model/ExportTest model/ExportTest.parse.property model/ExportTest.noleak.property && tsc` | ✅ | ✅ green |
| 125-11-03 | 11 | 11 | DVPOL-02 | T-125-43 | negative type pins with twins, `NOT_CALLABLE_PIN_BUDGET` row | type/gate | `test:tstyche packages/devtools && hs && one-line budget diff` | ✅ | ✅ green (re-run here) |
| 125-12-01 | 12 | 12 | DVPOL-02 | T-125-11, 44 | the golden table: every row generated, regenerated byte for byte, run green (failing port via `scriptedPort`) | unit/gate | `vt devtools model/ExportTest.golden exported && tsc && hs` | ✅ | ✅ green |
| 125-12-02 | 12 | 12 | DVPOL-02 | T-125-12 | `exportTestText` sentences and labels | unit | `vt devtools model/ExportTestText model/DockText && tsc` | ✅ | ✅ green |
| 125-12-03 | 12 | 12 | DVPOL-02 | T-125-45 | the `exportTest` agreement member (17); export names public; partial compare | unit/type/gate | `vt devtools agreement surface.test.ts && test:tstyche && spec:api && build && sd` | ✅ | ✅ green |
| 125-13-01 | 13 | 13 | DVPOL-02 | T-125-05, 46 | the Inspector `Test` sub-view: preparing, the block equals the export, `Copy as test` | unit/gate | `vt devtools-ui state/TestExportSession state/InspectorView dock/TestExportPanel dock/InspectorViews && tsc && hs` | ✅ | ✅ green |
| 125-13-02 | 13 | 13 | DVPOL-02 | T-125-06, 47 | Pins tab `Copy as test` and `Export pins` | unit | `vt devtools-ui dock/PinsPanel state/PinsView && tsc` | ✅ | ✅ green |
| 125-13-03 | 13 | 13 | DVPOL-02 | T-125-21, 48 | the sixteenth mount option `testExport` through both wrappers | type/unit/gate | `test:tstyche packages/devtools-ui && vt devtools-ui Options dock/TestExportPanel host-kinds && tsc && hs` | ✅ | ✅ green |
| 125-14-01 | 14 | 14 | DVPOL-03 | T-125-11, 49 | a draft granting `contractor`: one widening naming the subject that holds it | unit/gate | `vt devtools model/PolicyDiff.test.ts && tsc && hs` | ✅ | ✅ green |
| 125-14-02 | 14 | 14 | DVPOL-03 | T-125-14, 50 | `runChunked`: one frame per chunk, progress, interruption stops all later steps | unit | `vt devtools model/ChunkedRun.test.ts` | ✅ | ✅ green |
| 125-14-03 | 14 | 14 | DVPOL-03 | — | the plan (no I/O), the 500 bound and `Omitted`, `Identical`, the empty set | unit | `vt devtools model/PolicyDiff.test.ts && tsc` | ✅ | ✅ green |
| 125-15-01 | 15 | 15 | DVPOL-03 | T-125-51 | `changesOf` shared with `TimelineDiff`; a field widening reported | unit | `vt devtools model/OutcomeChange model/PolicyDiff.classes model/TimelineDiff model/TimelineDiffText && tsc` | ✅ | ✅ green |
| 125-15-02 | 15 | 15 | DVPOL-03 | T-125-08, 52 | every class, failures (not denials), incomparable fields in both lists, grouping | unit | `vt devtools model/PolicyDiff.classes model/OutcomeChange && tsc` | ✅ | ✅ green |
| 125-15-03 | 15 | 15 | DVPOL-03 | T-125-11 | structural changes carry no verdict; the custom-leaf limit | unit/gate | `vt devtools model/PolicyDiff.structural.test.ts && tsc && hs` | ✅ | ✅ green |
| 125-16-01 | 16 | 16 | DVPOL-03 | T-125-09, 53 | a pin's question and its `singleEdits` weakenings feed the diff; the widening names the base subject | unit | `vt devtools model/DiffQuestions.test.ts && tsc` | ✅ | ✅ green |
| 125-16-02 | 16 | 16 | DVPOL-03 | T-125-13, 54 | strengthenings only behind the remedies grant (`StrengtheningWithheld` otherwise), order, limits | unit | `vt devtools model/DiffQuestions model/PolicyDiff && tsc` | ✅ | ✅ green |
| 125-16-03 | 16 | 16 | DVPOL-03 | T-125-10 | the diff's seal: no port, no record, empty cache | unit/gate | `vt devtools model/PolicyDiff.sealed.test.ts && hs` | ✅ | ✅ green |
| 125-17-01 | 17 | 17 | DVPOL-03 | T-125-15, 55 | arbitraries: codec round trip, evaluate without a defect, each weakening kind applies | unit | `vt devtools agreement/arbitraries.test.ts && tsc` | ✅ | ✅ green |
| 125-17-02 | 17 | 17 | DVPOL-03 | T-125-56 | P1 every widening of the sweep reported and none invented; P2 every single-step weakening found, confirmed by `evaluate` or named in limits | prop | `vt devtools model/PolicyDiff.property.test.ts` | ✅ | ✅ green |
| 125-17-03 | 17 | 17 | DVPOL-03 | T-125-11 | the `policyDiff` agreement member (34) | unit/gate | `vt devtools agreement && hs` | ✅ | ✅ green |
| 125-18-01 | 18 | 18 | DVPOL-03 | T-125-15, 57 | the diff session: Planned, Done with the widening, Planned again on a draft edit | unit | `vt devtools model/PolicyDiffSession.test.ts && tsc` | ✅ | ✅ green |
| 125-18-02 | 18 | 18 | DVPOL-03 | T-125-58 | revisions, identical, unavailable, running per chunk, cancel (partial), RunFailed, grant change | unit | `vt devtools model/PolicyDiffSession.test.ts` | ✅ | ✅ green |
| 125-18-03 | 18 | 18 | DVPOL-03 | — | diff sentences; `no new access` in no word of the dock | unit/gate | `vt devtools model/PolicyDiffText model/DockText && tsc && hs` | ✅ | ✅ green |
| 125-19-01 | 19 | 19 | DVPOL-03 | T-125-13 | the explorer's `Diff` view in the model, dropped with the draft | unit/type | `vt devtools model/ExplorerSession model/DockModel.diff && test:tstyche && tsc` | ✅ | ✅ green |
| 125-19-02 | 19 | 19 | DVPOL-03 | T-125-14, 59 | bounds row, approved store-name pins | unit/type | `vt devtools model/ModelBounds model/DockModel model/DockModel.listeners model/DockModel.diff && test:tstyche` | ✅ | ✅ green |
| 125-19-03 | 19 | 19 | DVPOL-03 | T-125-60 | diff names public, partial compare | unit/type/gate | `vt devtools surface.test.ts && test:tstyche && spec:api && build && sd` | ✅ | ✅ green |
| 125-20-01 | 20 | 20 | DVPOL-03 | T-125-13, 61 | Diff view: segment (owner round 2), `Run the diff`, summary focused, a widening opens both explanations | unit/gate | `vt devtools-ui dock/DiffPanel ported && tsc && hs` | ✅ | ✅ green |
| 125-20-02 | 20 | 20 | DVPOL-03 | T-125-15, 62 | every view state, the limits, the grant shown and withheld | unit | `vt devtools-ui state/DiffView dock/DiffPanel dock/DiffGrant && tsc` | ✅ | ✅ green |
| 125-20-03 | 20 | 20 | DVPOL-03 | — | toolbar groups and Diff styles | unit/gate | `vt devtools-ui styles && hs` | ✅ | ✅ green |
| 125-21-01 | 21 | 21 | DVPOL-05 | T-125-14, 63 | one record accepted, counted, read from `model.coverage` with its reached node | unit/type/gate | `vt devtools model/DockModel.coverage && test:tstyche && tsc && hs` | ✅ | ✅ green |
| 125-21-02 | 21 | 21 | DVPOL-05 | T-125-16, 64 | eviction keeps counts, revisions, reset, the pins source, sandbox runs never count, bounds | unit | `vt devtools model/Coverage model/PinSession && tsc` | ✅ | ✅ green |
| 125-21-03 | 21 | 21 | DVPOL-05 | — | bounds rows, store-name pins, model suite | unit/type/gate | `vt devtools model && test:tstyche && hs` | ✅ | ✅ green |
| 125-22-01 | 22 | 22 | DVPOL-05 | T-125-65 | `neverAsked`: the role and permissions nothing asked are listed | unit | `vt devtools model/NeverAsked.test.ts && tsc` | ✅ | ✅ green |
| 125-22-02 | 22 | 22 | DVPOL-05 | T-125-11, 66 | other cases; every coverage sentence; no `unused` in the words | unit/gate | `vt devtools model/NeverAsked model/CoverageText model/DockText && tsc && ! git grep -wi unused` | ✅ | ✅ green |
| 125-22-03 | 22 | 22 | DVPOL-05 | — | coverage names public, partial compare | unit/type/gate | `vt devtools surface.test.ts && test:tstyche && spec:api && build && sd` | ✅ | ✅ green |
| 125-23-01 | 23 | 23 | DVPOL-05 | T-125-16, 67 | toggle on: reached nodes shaded with words, unreached hatched with words | unit/gate | `vt devtools-ui state/CoverageView dock/Coverage && tsc && hs` | ✅ | ✅ green |
| 125-23-02 | 23 | 23 | DVPOL-05 | T-125-20, 68 | coverage row, pins source, reset with confirm, Roles tab's never-asked section | unit | `vt devtools-ui state/CoverageView dock/Coverage dock/NeverAsked styles && tsc` | ✅ | ✅ green |
| 125-23-03 | 23 | 23 | DVPOL-03, 05 | — | the plain page's explorer-toolbar height pin | e2e | `cd examples/plain-page && typecheck && build && pw e2e/policies-toolbar.spec.ts e2e/toolbar.spec.ts` | ✅ | ✅ green (plan 34: plain page 35) |
| 125-24-01 | 24 | 24 | DVPOL-04 | T-125-17, 69 | one record evaluated, seeded from its recorded leaves, calibrated, run, compared | spike | `vt devtools model/RemediesPath model/Remedies && spike:replay && results.json` | ✅ | ✅ green (at plan 24; `spike:replay` deleted by design in plan 25, results kept) |
| 125-24-02 | 24 | 24 | DVPOL-04 | T-125-70 | S1, S2, S3 measured over the corpus and 2,000 generated records | spike | `spike:replay && node -e <measures present>` | ✅ | ✅ green (at plan 24) |
| 125-24-03 | 24 | 24 | DVPOL-04 | T-125-17 | S4, S5 measured; every pre-registered measure present | spike | `spike:replay && node -e <criteria vs results>` | ✅ | ✅ green (at plan 24) |
| 125-25-01 | 25 | 25 | DVPOL-04 | T-125-71 | `verdict.mjs` self-test; verdict computed from the committed files only | gate | `node verdict.mjs --self-test && node verdict.mjs criteria.json results.json` | ✅ | ✅ green (self-test re-run here; `stops`) |
| 125-25-02 | 25 | 25 | DVPOL-04 | T-125-72 | ADR `Measured` addendum; spike deleted; candidate kept as `Source.ts.txt` | spec/gate | `test ! -e packages/devtools/spike && test -s Source.ts.txt && rev` | ✅ | ✅ green |
| 125-25-03 | 25 | 25 | DVPOL-04 | T-125-17 | the stop recorded; then overridden by the owner (round 4) | spec | `rev && trace` (STOP branch) | ✅ | ✅ green (overridden) |
| 125-26-01 | 26 | 26 | DVPOL-04 | T-125-73 | one record seeded, calibrated, the draft run, `Changed` in the report | unit/gate | `vt devtools model/ImpactReplay.test.ts && tsc && pnpm circular && hs` | ✅ | ✅ green |
| 125-26-02 | 26 | 26 | DVPOL-04 | T-125-07, 74 | refusals before any run, every `ReplayResult`, five `UnreplayableReason`s, Y | unit | `vt devtools model/ReplaySeed model/ImpactReplay && tsc` | ✅ | ✅ green |
| 125-26-03 | 26 | 26 | DVPOL-04 | T-125-09, 75 | calibration pass before any draft run, chunked, interrupted runs no draft; sealed | unit/gate | `vt devtools model/ImpactReplay model/ImpactReplay.sealed && tsc && hs` | ✅ | ✅ green |
| 125-27-01 | 27 | 27 | DVPOL-04 | T-125-15, 76 | `model.impactReplay.run()`: Calibrating, Replaying, Done with one flip; edit returns to Planned | unit/type | `vt devtools model/ImpactReplaySession model/DockModel.replay && test:tstyche && tsc` | ✅ | ✅ green |
| 125-27-02 | 27 | 27 | DVPOL-04 | T-125-17, 77 | Empty, Cancelled per pass (partial), RunFailed; every replay sentence | unit/gate | `vt devtools model/ImpactReplaySession model/ImpactReplayText model/DockText && tsc && hs` | ✅ | ✅ green |
| 125-27-03 | 27 | 27 | DVPOL-04 | — | bounds row, the `impactReplay` agreement member (22, INV-QD-495), approved pins | unit/type/gate | `vt devtools model agreement && test:tstyche && hs` | ✅ | ✅ green |
| 125-28-01 | 28 | 28 | DVPOL-01, 02, 04 | T-125-07, 78 | a Log-row pin upgraded to the seeded input; its export reproduces with no Unseeded placeholder; erased values stay stand-ins | unit | `vt devtools model/ReplaySeedUpgrade model/PinSession model/ExportTest model/ExportTest.golden && tsc` | ✅ | ✅ green |
| 125-28-02 | 28 | 28 | DVPOL-03, 04 | T-125-79 | the diff's recorded questions seeded | unit/prop | `vt devtools model/PolicyDiff model/PolicyDiff.property model/ReplaySeedUpgrade agreement && tsc` | ✅ | ✅ green |
| 125-28-03 | 28 | 28 | DVPOL-04 | T-125-21 | replay names public, gate 14 probes, whole-surface compare | unit/type/gate | `vt devtools surface.test.ts && test:tstyche && spec:api && build && spec:package && sd` | ✅ | ✅ green (gate 14 via plan 34) |
| 125-29-01 | 29 | 29 | DVPOL-04 | T-125-15, 80 | `Replay decisions`, calibration line, focused summary, one flip opening both explanations, scope block | unit/gate | `vt devtools-ui dock/ReplaySection && tsc && hs` | ✅ | ✅ green |
| 125-29-02 | 29 | 29 | DVPOL-04 | T-125-20, 81 | every replay state, scope lines (X of Y, window, drops, retention), reason disclosures | unit | `vt devtools-ui state/ReplayView dock/ReplaySection && tsc` | ✅ | ✅ green |
| 125-29-03 | 29 | 29 | DVPOL-04 | — | `.qd-replay` styles | unit/gate | `vt devtools-ui styles && hs` | ✅ | ✅ green |
| 125-30-01 | 30 | 30 | DVPOL-01..05 | T-125-02, 82 | every published value probed from the tarball | gate | `pnpm build && pnpm spec:package` | ✅ | ✅ green (plan 34) |
| 125-30-02 | 30 | 30 | DVPOL-02 | T-125-21 | `testExport` compiled from the packed island | gate | `pnpm build && pnpm spec:package` | ✅ | ✅ green (plan 34) |
| 125-30-03 | 30 | 30 | DVPOL-01..05 | T-125-83 | both devtools mutation runs over break 80 | mutation | `stryker run stryker.devtools.mjs && stryker.devtools-ui.mjs` | ✅ | ✅ green (plan 34: 92.07, 90.44) |
| 125-31-01 | 31 | 31 | DVPOL-01, 02 | T-125-22, 84 | newsroom dock exports with its catalog; a pin survives a reload | e2e | `typecheck && build:dev && pw --project development e2e/dev/policy-work.spec.ts` | ✅ | ✅ green (plan 34: newsroom 44) |
| 125-31-02 | 31 | 31 | DVPOL-01..05 | T-125-13, 85 | draft badge, export text equals golden, widening naming the reader, coverage, the withheld limit, replay | e2e | `pw --project development e2e/dev/policy-work.spec.ts` | ✅ | ✅ green (plan 34) |
| 125-31-03 | 31 | 31 | DVPOL-01..05 | — | newsroom suite; Next newsroom from the 3299/3298 copy | e2e | `--filter @qadi/example-effect-ui check && nextjs typecheck, vitest, build, pw (3299 copy)` | ✅ | ✅ green (plan 34: 39 + 5) |
| 125-32-01 | 32 | 32 | DVPOL-01 | T-125-86 | pins sections as built, INV-QD-490, traceability | spec | `rev && spec:verify:strict && spec:examples` | ✅ | ✅ green |
| 125-32-02 | 32 | 32 | DVPOL-01..05 | — | behaviour 39 and invariants as built, every moved count | spec | `rev && spec:verify:strict && spec:examples && ! git grep options-are-fifteen` | ✅ | ✅ green |
| 125-32-03 | 32 | 32 | DVPOL-01..05 | — | screens and claims, AGENTS.md 13 and 13b | gate | `spec:claims && hs && spec:gates` | ✅ | ✅ green |
| 125-33-01 | 33 | 33 | DVPOL-01..05 | T-125-87 | `@qadi/devtools` README `Policy work`, pins example compiled | docs gate | `build && spec:examples` | ✅ | ✅ green |
| 125-33-02 | 33 | 33 | DVPOL-01..05 | — | `@qadi/devtools-ui` README | docs gate | `spec:examples && ! git grep "fifteen options"` | ✅ | ✅ green |
| 125-33-03 | 33 | 33 | DVPOL-01..05 | — | two changesets with inline upgrade notes | docs gate | `head/grep the two changesets && changeset status` | ✅ | ✅ green |
| 125-34-01 | 34 | 34 | DVPOL-01..05 | T-125-21, 88 | surface compare equals the 81 pre-stated lines for the overridden path | gate | `build && sd && diff` against `125-surface-expected.txt` | ✅ | ✅ green (plan 34) |
| 125-34-02 | 34 | 34 | DVPOL-01..05 | — | phase 120 to 124 files re-verified; traceability | unit/spec | `pnpm vitest run --maxWorkers=6 && trace` | ✅ | ✅ green (554 files, 11,787 tests; trace re-run here) |
| 125-34-03 | 34 | 34 | DVPOL-01..05 | T-125-22, 89 | merge gate | full | every `check` step stepwise (3211 held) `&&` examples `&& pnpm mutation` | ✅ | ✅ green (every step, 9 runs) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

### Requirement and success-criterion coverage

| Item | Pinned by | Status |
|------|-----------|--------|
| DVPOL-01 / criterion 1: a pinned check survives reload per origin | `packages/devtools/test/model/Pins.test.ts` (each origin reads back from its own stored text equal); `model/Pins.storage.test.ts` (every refusal by value, `__proto__` left alone); `devtools-ui/test/PinStorage.test.ts` (`localStorage` per origin, `sessionStorage` on demand, a newer, forged, full or blocked store kept as it was); `devtools-ui/test/Mount.test.ts` ("a pin made in a mounted dock ... is there after the dock is mounted again"); `OnDemand.test.ts`, `SubjectRebuild.test.ts`; e2e `examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts` ("a pin made in the Simulator survives a page reload") | COVERED |
| DVPOL-01 / criterion 1: updates its badge on a policy edit | `model/PinSession.test.ts` ("a held draft gives each pin it touches a second badge and a draftTally"); `model/PinSession.runs.test.ts` (a new revision re-runs its pins); `model/PinsText.test.ts` (badge line, draft tag); `devtools-ui/test/state/PinsView.test.ts`, `dock/PinsPanel.test.ts`; e2e `policy-work.spec.ts` ("a pin's draft badge changes when the draft of its policy changes its verdict") | COVERED |
| DVPOL-01 / criterion 1: re-runs only when an edit touches it | `model/PinSession.runs.test.ts` ("a new revision of one policy runs only its pins, and the other's keep their badge objects"; same hash runs nothing; "a draft runs only the pins it touches, once"); `model/PinSession.sealed.test.ts` (a run reaches no port, writes no record or cache) | COVERED |
| DVPOL-01 / criterion 1: with an expectation it becomes an assertion counted in a pass/fail tally | `model/PinSession.test.ts` ("an expectation makes the pin an assertion, and a Failed badge is Fail for either expectation"; deny expected Deny passes); `model/PinsText.test.ts` (tally heading `ok · fail`, the strip item, draft tally); `devtools-ui/test/state/StatusStrip.test.ts`; `agreement/Agreement.test.ts` (`pins` member, 18 comparisons) | COVERED |
| DVPOL-02 / criterion 2: a decision or the pins export as an `@effect/vitest` test that compiles in the devtools suite | `model/ExportTest.test.ts` (decisions, pins, catalog form, refusals); `model/ExportTest.golden.test.ts` (each golden regenerated byte for byte, every file named by a row); the 17 goldens under `packages/devtools/test/exported/` run as tests of the devtools project and compile under `pnpm typecheck` (`tsconfig.test.json` includes `packages/*/test/**`); `agreement` `exportTest` member (17); `devtools-ui/test/dock/TestExportPanel.test.ts`, `state/TestExportSession.test.ts`, `dock/PinsPanel.test.ts` (`Copy as test`, `Export pins`); `model/ExportTest.tst.ts` (a `Question` and a `SimulationQuestion` are not sources); e2e `policy-work.spec.ts` ("Copy as test shows the export block the golden holds", golden `e2e/dev/golden/pin-export.txt`) | COVERED |
| DVPOL-02 / criterion 2: with `scriptedPort` fixtures | `model/ExportTest.test.ts` ("a failure a port raised is written as that port scripted to fail, and reproduces"; "a pin's fixtures are the port's own fixture builder over the pin's data"); golden `exported/failing-port.test.ts` (`scriptedPort(attributeResolverPort, () => PortReply.fail(...)).layer`, run green) | COVERED (as built: see note) |
| DVPOL-02 / criterion 2: contains no cast | `model/ExportTest.parse.property.test.ts` (INV-QD-492: every generated text parsed by `typescript`'s own parser holds no `AsExpression`, `NonNullExpression`, `TypeAssertionExpression`, `any`, `satisfies`, template or `await`, `test/exportedParse.ts` `FORBIDDEN_KINDS`); `model/ExportTest.test.ts` (`FORBIDDEN` tokens: `as`, `!`, `any`, `@ts-`, `async`/`await`, `hasCustom(`); the 17 goldens compile under `pnpm typecheck` (`no-explicit-any` lint over them) | COVERED |
| DVPOL-02 / criterion 2: writes an erased value as a typed placeholder | `model/ExportTest.test.ts` "exportTest placeholders" (an erased resource field is a named stand-in typed by its form, the non-reproducing case skipped; unseeded fields follow, named once in order); `model/ExportTest.noleak.property.test.ts` (INV-QD-493: no erased sentinel in any text, with a control); `model/ReplaySeedUpgrade.test.ts` ("still writes a stand-in for a value the redaction erased"); goldens `exported/erased-resource-field.test.ts`, `exported/unseeded-grants.test.ts` (compile, case skipped by design) | COVERED |
| DVPOL-03 / criterion 3: widenings and narrowings listed separately | `model/PolicyDiff.test.ts` (widening; the mirror as a narrowing grouped under the loaded branch; alike questions in no list); `model/PolicyDiff.classes.test.ts` (verdict, `visibleFields`, obligations classes; incomparable fields in both lists; failures apart, not denials; grouping and order); `model/OutcomeChange.test.ts`; `model/PolicyDiff.structural.test.ts`; `model/PolicyDiffText.test.ts`; `devtools-ui/test/state/DiffView.test.ts`, `dock/DiffPanel.test.ts` | COVERED |
| DVPOL-03 / criterion 3: names the subjects each widening affects | `model/PolicyDiff.test.ts` ("one widening naming them", two subjects one row, a weakening's base, a synthesised question's grants); `model/DiffQuestions.test.ts` (pin and Simulator subjects, weakenings carry their base's origin); `model/PolicyDiffText.test.ts` "who a row reaches"; `model/ReplaySeedUpgrade.test.ts` (seeded recorded questions name no wrong witness); `model/DockModel.diff.test.ts`; e2e `policy-work.spec.ts` ("a draft that lets the reader publish is listed as a widening that names the reader") | COVERED |
| DVPOL-03 / criterion 3: a property test proves every single-step weakening is reported | `model/PolicyDiff.property.test.ts` P1 (every sweep widening reported, none invented) and P2 (every single-step weakening of a corpus policy found, confirmed by `evaluate` or its limit named; INV-QD-494); `agreement/arbitraries.test.ts` (each weakening kind applies; none beneath a `Not`) | COVERED |
| DVPOL-03 / criterion 3: the limits are stated | `model/PolicyDiff.test.ts` (`Omitted` past 500, `QuestionsOnly`, `ClockFixed`, `NoBase`); `model/PolicyDiff.structural.test.ts` (`CustomAnsweredByDefault`); `model/DiffQuestions.test.ts` (`StrengtheningWithheld` without the grant); `model/PolicyDiffText.test.ts` ("every limit has its line"); `model/PolicyDiffSession.test.ts` (a cancelled run keeps its partial limits); `devtools-ui/test/dock/DiffGrant.test.ts`, `state/DiffView.test.ts`; e2e `policy-work.spec.ts` ("the auditor's diff states that its strengthenings were withheld") | COVERED |
| DVPOL-03 / criterion 3: only evaluation claims new access | `model/PolicyDiff.property.test.ts` (P1 invents none; P2 confirmed by `evaluate`); `model/PolicyDiff.structural.test.ts` ("gives a structural change no verdict"; one that alters no answer is in neither list); `model/PolicyDiffText.test.ts` ("the phrase `no new access` appears in no word of the dock"); `model/PolicyDiff.sealed.test.ts`; `agreement` `policyDiff` member (34) | COVERED |
| DVPOL-04 / criterion 4: lists only the flips, with the share changed | `model/ImpactReplay.test.ts` ("the report's flips": at most `REPLAY_FLIP_BOUND`, the rest counted omitted); `model/ImpactReplayText.test.ts` ("the summary shows both numbers, always", share to one decimal); `devtools-ui/test/state/ReplayView.test.ts` (nothing changed lists no flip; past the bound 200 cards and the rest counted); `dock/ReplaySection.test.ts`; `model/DockModel.replay.test.ts` (one flip); e2e `policy-work.spec.ts` ("Replay decisions ... a draft that flips one") | COVERED |
| DVPOL-04 / criterion 4: each result is `Same`, `Changed`, `Unreplayable` or `Failed` (as measured) | `model/ImpactReplay.test.ts` (Same for an equal draft; Changed end to end; Failed "never Same and never a denial"; every reason with evaluation ids in a fixed order); `model/ReplaySeed.test.ts` (refusals before any run; "reads a denied relationship or acted record and any not-acted record as Unreplayable"; "calibrates an allowed relationship or acted record"); `agreement` `impactReplay` member (22, INV-QD-495: both kinds of answer); `ImpactReplayText.test.ts` (five reasons' disclosures, a failure is not a denial); `ReplayView.test.ts`, `ReplaySection.test.ts` | COVERED |
| DVPOL-04 / criterion 4: "replayed X of Y" with the window and drop count always shown | `model/ImpactReplay.test.ts` (Y from the base revision, other revisions apart; a window per environment; no window when nothing reproduced); `model/ImpactReplaySession.test.ts` ("what a replay covers is stated with every state that has a plan"); `model/ImpactReplayText.test.ts` "what this covers" (replayed line, drops short form never a false zero, retention line); `devtools-ui/test/state/ReplayView.test.ts` (scope in Empty, Cancelled, RunFailed and Done; exact and unknown drops) | COVERED |
| DVPOL-04 / criterion 4: a calibration replay runs first | `model/ImpactReplay.test.ts` "the two passes" ("calibrates every record before the draft runs on any"; pass two over the calibrated only); `model/ImpactReplaySession.test.ts` (Calibrating before Replaying); `model/ReplaySeed.test.ts` (calibrates against the recorded trace); `ImpactReplayText.test.ts` (the calibration line) | COVERED |
| DVPOL-04 / criterion 4: chunked and cancellable | `model/ChunkedRun.test.ts` (frame per chunk, interruption stops later steps); `model/ImpactReplay.test.ts` (measured chunk size 25; "runs no draft once pass one is interrupted after its first chunk"); `model/ImpactReplaySession.test.ts` (stop in pass one or two is Cancelled, partial; draft edit interrupts); `model/ImpactReplay.sealed.test.ts` (no port, record or cache write); `dock/ReplaySection.test.ts` (Stop replay) | COVERED |
| DVPOL-05 / criterion 5: shades the reached nodes, hatches the unreached | `model/Coverage.test.ts` (reached counts survive eviction; an unexamined node is not reached; sandbox runs never count; bounds); `model/DockModel.coverage.test.ts`; `devtools-ui/test/state/CoverageView.test.ts` (`coverageOverlay` marks reached with count and words, unreached with words); `dock/Coverage.test.ts` (shaded and hatched with words, off leaves nothing, classes and custom property only, no inline style); `styles/theme.contrast.test.ts`; e2e `policy-work.spec.ts` (`.qd-cov--unreached` "not reached this session") | COVERED |
| DVPOL-05 / criterion 5: lists unused roles and permissions | `model/NeverAsked.test.ts` (permissions and roles nothing asked, sorted; hasRole-named and inherited cases; NoDeclaredRoles, NoDecision); `devtools-ui/test/state/CoverageView.test.ts` `neverAskedView`; `dock/NeverAsked.test.ts` (the Roles tab's section) | COVERED |
| DVPOL-05 / criterion 5: says "this session" | `model/CoverageText.test.ts` ("Never asked this session" lead, every reading; "no member's output contains `unused`"); `CoverageView.test.ts` ("leads with `this session`"); `dock/Coverage.test.ts` (drops line says `this session`); e2e `policy-work.spec.ts` | COVERED |
| Phase-wide: surface moved by exactly the pre-stated names | `125-surface-expected.txt` vs `125-surface-after.json` (plan 34: 81 `ADDED`, none removed or changed); `pnpm spec:api`; `surface.test.ts`/`surface.tst.ts` in devtools and devtools-ui; gate 14 probes of every published value (plan 30) | COVERED |

## Gaps

None. Every DVPOL requirement and every success criterion has an automated test that targets the behaviour and ran green (unit and type
tests here; e2e, gate 14 and mutation in plan 34's recorded runs).

Observations, not coverage gaps (each behaviour is pinned; these are notes carried from the summaries):

- **`scriptedPort` as built.** Criterion 2 and ADR-QD-247 D-10 say fixtures as `scriptedPort(port, replyTable(...))` rows. As built (plan 10,
  key decision 1; BEH-QD-1001 rewritten in plan 32), an answering port is written through core's own fixture builder over the question's
  data (`attributeResolverFromRecord` and its siblings), because a row table needs every request the policy will ask, which only a policy walk
  or a recorded run can list; a port failure is `scriptedPort(<port>Port, () => PortReply.fail(...)).layer` (golden `failing-port.test.ts`).
  Both forms are pinned. ADR-QD-247's D-10 paragraph now states the as-built form (revision 1.11, review fix C), with the fixture builders
  and `scriptedPort` only for a recorded port failure.
- **Two goldens skip their case by design.** `exported/erased-resource-field.test.ts` and `exported/unseeded-grants.test.ts` compile and run
  with their one case written skipped, because a stand-in does not reproduce the record (pinned by `ExportTest.test.ts` "the case that cannot
  reproduce is skipped" and `ExportTestText.test.ts`). The two skipped files in the vitest count are these.
- **Per-module mutation, re-measured after the review fixes.** Measured on each module on its own (`stryker run` with `--mutate`):
  `PolicyDiffSession.ts` 80.89, `DiffView.ts` 95.02 and `CoverageView.ts` 92.39, each at or above the break threshold of 80. Plan 30's
  76.92 (`PolicyDiffSession.ts`) and 77.82 (`DiffView.ts`) were measured before the review fixes' tests; the configuration scores
  (devtools 92.07, devtools-ui 90.44) were the plan's and are not re-measured here. The survivors left in `DiffView.ts` and
  `CoverageView.ts` are recorded as equivalent or defensive in the review-fix report (part A).
- **Plan 24's commands cannot be re-run.** `spike:replay` and `packages/devtools/spike` were deleted in plan 25 by design; the measured
  `results.json`, `criteria.json` and the kept candidate `Source.ts.txt` remain, and `verdict.mjs --self-test` re-ran green here.
- **The spike verdict stays `stops`.** DVPOL-04 is judged against the owner's override (round 4), not the verdict: S3's `calibrated_share`
  is 0 for HasRelationship, HasActed and HasNotActed, and the built replay reports those records `Unreplayable` instead of answering them.

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. The new test helpers (`test/pinSessionFixtures.ts`, `test/replayFixtures.ts`,
`test/coverageFixtures.ts`, `test/exportedParse.ts`, `test/agreement/arbitraries.ts`, and devtools-ui's `test/support/*Fixtures.ts`) were each
built in the plan that first used them.

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| The coverage shade (6%), the 1px hatch and the swatch read at a glance, in both themes and under forced colours | DVPOL-05 | visual; contrast ratios and class names are asserted, the look is Phase 128's check (125-23 summary, UI-SPEC "This is verified in Phase 128") | turn Coverage on in a dev build after one recorded decision; inspect light, dark and `forced-colors: active` |
| The Inspector's `Test` sub-tab and the two scrolling tablists at 320 px and the 280 px side dock | DVPOL-02 | visual; UI-SPEC's unresolved overflow row, left to Phase 128's journeys (125-13 summary) | open a decision's Inspector at 320 px and at a 280 px side dock, tab to `Test` |
| The Policies toolbar groups keep each reason beside its button at every width | DVPOL-03, 05 | visual; the plain page's height pin covers 1280x320, the 280 px stacked reason is a real-browser look (125-20 summary) | plain-page dev build, Policies tab with a draft held, at 280 px and 1280x320 |
| Keyboard journeys through Pins, Diff, Replay and Coverage | DVPOL-01, 03, 04, 05 | UI-SPEC: "keyboard journeys are Phase 128's"; focus hand-offs are unit-tested, the whole journey is not | keyboard-only: pin from the Simulator, run the diff, replay, stop, reset coverage |
| The 3211 tunnel copy of the Next e2e | DVPOL-01..05 | port 3211 is the owner's tunnel; plan 34 ran untracked 3299/3298 copies of the config | run `pnpm example` only when `lsof -nP -iTCP:3211 -sTCP:LISTEN` prints nothing |

## Validation Sign-Off

- [x] All tasks have automated verify
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references (none found)
- [x] No watch-mode flags
- [x] Feedback latency < 60 s for the targeted runs
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-09. No gap was found. The e2e, gate 14 and mutation rows rest on plan 34's stepwise `pnpm check` and the
nine mutation runs, and were not re-run in this audit. The visual and keyboard items above remain open for Phase 128.

## Validation Audit 2026-12-09

| Metric | Count |
|---|---|
| Gaps found | 0 |
| Resolved | 0 |
| Escalated | 0 |
