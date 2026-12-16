---
phase: "128"
slug: verification
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-16"
---

# Phase 128 — Validation Strategy

> Reconstructed (state B) from the 40 SUMMARYs and plans. DVVER-01..05 are each held by at least one automated command.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.0 (units), tstyche (types), Playwright (journeys, axe), `node scripts/*` gates |
| **Config** | `vitest.config.ts` (projects `packages/*`), `examples/*/playwright*.config.ts`, `scripts/run-tstyche.mjs` |
| **Quick run** | `pnpm exec vitest run --maxWorkers=6 --project <devtools\|devtools-ui\|cli> <paths> < /dev/null` |
| **Full suite** | the steps of `pnpm check`, run one by one (plan 40); never `pnpm check` itself in a close-out |
| **Runtime** | units ~15 s; tstyche ~20 s; plain page journeys ~147 s (144 tests, production and development projects) |

## Per-Requirement Verification Map

| Req | Behaviour | Holder (file) | Command | Status |
|-----|-----------|---------------|---------|--------|
| DVVER-01 | Every tab by keyboard on a 5,000-record backlog, focus visible and never lost, in the production build (plain page) | `examples/plain-page/e2e/journeys/{shell,log,inspector,changes,policies,roles-services,simulator,pins,access,sandbox,guards,lens,narrow,states,judges,backlog}.spec.ts`, `support/Journey.ts`, `Fixture.ts` (plans 06-12) | `pnpm --filter @qadi/example-plain-page check` | green: plan 40, 3 runs x 144 passed |
| DVVER-01 | The same in a development build; each build proven by its sentinel | `journeys/build.spec.ts`, `scripts/check-bundle-sentinel.mjs` (plan 05) | same | green (plan 40) |
| DVVER-01 | Other hosts: Effect UI newsroom (cross-host pass, sandbox keyboard, time travel, CLI-served dock) and Next newsroom | `examples/effect-ui-newsroom/e2e/{crosshost,cli-devtools}.spec.ts`, `e2e/dev/{crosshost,sandbox-keyboard,time-travel}.spec.ts` (plans 21-22); `examples/nextjs-newsroom/e2e/*` | `pnpm --filter @qadi/example-effect-ui check`; `pnpm --filter @qadi/example-nextjs check` | green: plan 40, 79 passed x4; Next 41 + 9 |
| DVVER-01 | A wait is a named state, an absence is one counted `quietFor` (flake guard) | `scripts/lib/e2e-waits-scan.mjs`, rule `e2e-waits` (plans 03-04) | `pnpm lint` | green: 1353 files clean |
| DVVER-01 | Runs in `pnpm check`, DoD table updated | `package.json` `example` step; DoD rows 16, 17, 34 | `node scripts/check-dod-table.mjs` (gate 11) | green: 34 steps match |
| DVVER-02 | axe finds no violation in the dock's open shadow root, every root and journey state | `examples/*/e2e/support/Axe.ts`, `plain-page/e2e/a11y.spec.ts`, `journeys/states.spec.ts` (plans 13-14, 21, 22) | the example `check` commands above | green (plan 40) |
| DVVER-02 | Fixes the scans demanded: forced colours, one description carrier, 320 px reflow, focus on first commit | `packages/devtools-ui/test/styles/{ForcedColours,Reflow,UiReviewFixes,Stylesheet}.test.ts`, `test/dock/{DescriptionCarrier,ChipInView,PolicyRail}.test.ts`, `test/FocusOnCommit.test.ts`; `packages/devtools/test/model/{PanelText,ViewText}.test.ts` (plans 15-20) | `pnpm exec vitest run --maxWorkers=6 --project devtools-ui packages/devtools-ui/test/FocusOnCommit.test.ts packages/devtools-ui/test/dock packages/devtools-ui/test/styles < /dev/null` | green: 59 files, 763 tests |
| DVVER-03 | The large-feed benchmark and its pre-registered criteria F1-F5 | `examples/plain-page/bench/feed.{measure.ts,criteria.json}`, `playwright.bench.config.ts`, `scripts/bench/criteria.mjs --measures` (plans 23-25), ADR-QD-251/252/253 | `pnpm bench` (benchmark run); `node scripts/bench/criteria.mjs --self-test` | self-test green: 30 passed; measured run recorded in `128-bench-run.txt` (plan 25) |
| DVVER-04 | Review done; every ledger finding fixed or recorded; none open | `128-UI-REVIEW.md`, `128-ui-ledger.md`; fixes pinned by the DVVER-02 unit files (plans 26-27) | the ledger's closure is a phase record, not a product behaviour: checked once at close by `grep -E '^\| L-[0-9]+ ' 128-ui-ledger.md` (139 rows: 105 fixed, 32 recorded, 2 resolved, 0 open) and by the phase verifier; each fix is held by its own unit or journey test | green (close-out count) |
| DVVER-05 | Website pages name presets, island, CLI and MCP server, and their examples compile | `apps/website/src/content/docs/docs/packages/{devtools,devtools-ui,cli}.md` (plans 28-29) | `pnpm spec:website-examples`; `pnpm website` (the pages' content is checked by the phase verifier) | green (plan 40: 171 blocks, 48 pages) |
| DVVER-05 | Spec, BEH-QD 28/38-41 and ADR-QD-239..253 match what shipped; claims registered | `spec/**` (plans 30-37) | `pnpm spec:verify:strict`; `pnpm spec:examples`; `node scripts/check-api-surface.mjs` (gate 13); `pnpm spec:claims` | green (plan 40: PASS 21, 182 blocks, 1391 exports, 7 claims) |
| All | Public surface unchanged by the phase; packed packages install | `scripts/surface-diff.mjs`; gate 14 | `node scripts/surface-diff.mjs compare 128-surface-base.json 128-surface-after.json`; `node scripts/check-package-install.mjs` (gate 14) | green: 1396 exports equal; 12 packages |
| All | Types and house style | tstyche, house-style rules | `pnpm test:tstyche`; `pnpm typecheck`; `pnpm lint` | re-run in this audit: 648 passed / 2 skipped; typecheck 0; house-style clean |
| All | Mutation floors for changed scopes | `stryker.{devtools,devtools-ui,http,cli}.mjs` | `pnpm mutation` | green (plan 40): 92.41, 91.51, 95.63, 97.71, break 80 |

## Per-plan must-haves

Plans 01-02: records (ADR-QD-251, ledgers) held by `spec:gates`, `spec:verify:strict`. 03-04: the wait rule (above). 05: build.spec. 06: backlog.spec. 07-12: journey specs, one per tab group. 13-14, 21-22: axe. 15-20: unit files in the DVVER-02 row. 23-25: criteria reader self-test and bench run. 26-27: ledger test and fix-wave unit files. 28-29: website gates. 30-36: spec gates. 37-40: `128-reverify.md`, plan 40's full gate. The journeys are cited from plan 40's recorded result; none is new since.

## Wave 0 Requirements

Existing infrastructure covers all phase requirements. The audit's one added test (`packages/devtools/test/model/Phase128Records.test.ts`, b8ff4b460) was removed at close (decided autonomously): it read `.planning/phases/QD-128-verification/`, which the milestone's completion archives, so it would fail the day the phase is archived, and a package's unit suite must not depend on planning records or website prose. The ledger's closure and the pages' wording are phase records, checked once at close.

## Manual-Only Verifications

| Behaviour | Requirement | Why manual | Instructions |
|-----------|-------------|------------|--------------|
| VoiceOver pass over the dock (reading order, names, live-region speech) | DVVER-02, DVVER-04 | No automated screen-reader; axe checks rules, not speech | Open the plain page, `Ctrl+Shift+D`, move through each tab with VoiceOver on Safari; confirm each tab, row and verdict is spoken once with its description |

## Validation Sign-Off

- [x] Every requirement has an automated command
- [x] No watch-mode flags
- [x] `nyquist_compliant: true`

**Approval:** approved 2026-12-16. Caveat: the Playwright journeys and the benchmark run were cited from plan 40 and plan 25, not re-run here.
