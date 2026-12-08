---
phase: QD-124-explaining
plan: 27
subsystem: merge-gate
tags: [surface-diff, regression, merge-gate, mutation]
requires:
  - phase: QD-124-explaining
    provides: plans 01 to 26 and 28 (the pre-stated surface, every new name, the page pause)
provides:
  - the after-phase public surface snapshot, equal to the 42 pre-stated lines
  - CCR-QD-558's register row closed with the surface compare
affects: [phase-124-close-out]
tech-stack:
  added: []
  patterns: [stepwise merge gate while the owner's tunnel holds 3211]
key-files:
  created:
    - .planning/phases/QD-124-explaining/124-surface-after.json
  modified:
    - spec/README.md
key-decisions:
  - "The compare was run with `;` and not `&&`: `surface-diff.mjs compare` exits 1 whenever it names a difference, so the plan's verify chain cannot reach its `diff` step. The sorted ADDED/REMOVED/CHANGED lines were diffed on their own."
  - "The Next example's e2e ran from untracked copies of both its config and its e2e directory with 3211 and 3212 replaced by 3299 and 3298, because `e2e/ssr.spec.ts` hard-codes `http://127.0.0.1:3211` and its first run through the config copy alone reached the owner's tunnel (401). Both copies are deleted."
requirements-completed: [DVEXP-01, DVEXP-02, DVEXP-03, DVEXP-04, DVEXP-05, DVEXP-06, DVEXP-07]
status: complete
actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: a5f8378c687c0d0d8786e765eec61224a6dfdd18
plan_head_after: f9a609bf19837faf65f3c86d2c98992a05a7fabf
duration: 90 min
completed: 2026-12-08
---

# Phase 124 Plan 27: The closing gate Summary

**Status: COMPLETE. All three tasks are done. The four plain-page e2e expectations the first pass stopped at were decided by the owner (seventh round, I, J, K) and applied by the orchestrator in commit `3f4798b09`; `pnpm --filter @qadi/example-plain-page check` then exits 0 with 32 e2e passing, so all 20 gate steps pass and all nine mutation runs pass.**

The public surface moved by exactly the 42 names ADR-QD-246 pre-stated, nothing earlier regressed in any phase 120 to 123 file this phase touched, and the merge gate passes in every step except the plain-page example's Playwright run.

## Task 1: the surface diff (done)

- `pnpm build` exit 0; `node scripts/surface-diff.mjs snapshot` wrote `124-surface-after.json` (1215 exports over 15 entries).
- Expected file used: `124-surface-expected.txt` (42 lines). `124-21-DEFERRAL.md` does not exist (plan 21's canary passed and the page pause shipped in plan 28), so the 36-line deferred list was not the comparison. The plan text says 39 lines; the file has 42 because plans 11 and 13 and the three time-travel names landed (ADR-QD-246 Surface rev 1.3, carry-notes).
- The compare names 42 `ADDED` lines, no `REMOVED` line and no changed kind; the diff of its sorted lines against the expected file's is empty.
- Commit `145f732db`.

## Task 2: earlier phases and traceability (done)

- `git diff --name-only a3fc681ab` (the phase base) intersected with the key files the phase 120 to 123 SUMMARYs name gave 95 files (below). The whole `pnpm vitest run --maxWorkers=6` exit 0: 484 files, 11068 tests, 0 failed, 0 skipped. Examples' own tests and e2e run in Task 3.
- Every one of the 38 test files this phase added is already in `spec/traceability.md` (checked by path); `bash spec/scripts/verify-traceability.sh --strict` PASS 21, FAIL 0, SKIP 0, so `spec/traceability.md` needed no edit.
- Carry-note: CCR-QD-558's open row was extended, not duplicated: `spec/README.md` rev 1.600 states the compare (42 ADDED, none removed or changed). Commit `f9a609bf1`.
- Carry-note on Stryker scope: `stryker.devtools.mjs` mutates `packages/devtools/src/model/**/*.ts` (covers `TimelineDiff*`, `WhyNot*`, `RawRecord.ts`), and the devtools-ui island glob covers `state/**`; no scope edit was needed.

| File | Tests run | Exit | Covering plan(s) |
| --- | --- | --- | --- |
| `examples/effect-ui-newsroom/e2e/devtools.spec.ts` | Playwright e2e (the example check step) | 0 (Task 3) | 124-23, 124-28 |
| `examples/effect-ui-newsroom/README.md` | documentation; spec:examples and spec:website-examples in Task 3 | 0 (Task 3) | 124-23, 124-28 |
| `examples/effect-ui-newsroom/src/client/main.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-28 |
| `examples/effect-ui-newsroom/src/domain/devtools.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-23 |
| `examples/effect-ui-newsroom/src/domain/users.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-23 |
| `examples/effect-ui-newsroom/src/server/app.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-23 |
| `examples/effect-ui-newsroom/src/ui/Devtools.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-28 |
| `examples/effect-ui-newsroom/test/devtools-routes.test.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-23 |
| `examples/nextjs-newsroom/README.md` | documentation; spec:examples and spec:website-examples in Task 3 | 0 (Task 3) | 124-23 |
| `examples/nextjs-newsroom/src/server/layer.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-23 |
| `examples/nextjs-newsroom/test/devtools-routes.test.ts` | the example's own check, Task 3 (its vitest and e2e) | 0 (Task 3) | 124-23 |
| `examples/plain-page/e2e/a11y.spec.ts` | Playwright e2e (the example check step) | 0 (Task 3: after owner-approved `3f4798b09`) | 124-20, 124-25 |
| `examples/plain-page/e2e/isolation.spec.ts` | Playwright e2e (the example check step) | 0 (Task 3: after owner-approved `3f4798b09`) | 124-20, 124-25 |
| `examples/plain-page/README.md` | documentation; spec:examples and spec:website-examples in Task 3 | 0 (Task 3) | 124-25 |
| `packages/devtools-ui/package.json` | no sibling test; covered by the whole run and the gate steps (spec:examples, spec:package) | 0 (whole run) | 124-21 |
| `packages/devtools-ui/README.md` | no sibling test; covered by the whole run and the gate steps (spec:examples, spec:package) | 0 (whole run) | 124-26, 124-28 |
| `packages/devtools-ui/src/dock/Log.tsx` | test/dock/Log.test.ts (23 tests, passed) | 0 | 124-19, 124-20 |
| `packages/devtools-ui/src/dock/panels/Inspector.tsx` | test/ported/Inspector.test.ts (11 tests, passed) | 0 | 124-15, 124-16, 124-17, 124-22 |
| `packages/devtools-ui/src/dock/panels/PolicyTree.tsx` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-20 |
| `packages/devtools-ui/src/dock/Popover.tsx` | test/dock/Popover.test.ts (22 tests, passed) | 0 | 124-18 |
| `packages/devtools-ui/src/dock/Renderer.tsx` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-19, 124-20 |
| `packages/devtools-ui/src/dock/Shell.tsx` | test/dock/Shell.test.ts (34 tests, passed); test/state/Shell.property.test.ts (5 tests, passed); test/state/Shell.test.ts (33 tests, passed) | 0 | 124-15, 124-16, 124-19, 124-20, 124-22 |
| `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts` | test/effect-ui/DevtoolsMount.test.ts (7 tests, passed) | 0 | 124-22 |
| `packages/devtools-ui/src/effect-ui/index.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-21 |
| `packages/devtools-ui/src/Mount.ts` | test/Mount.test.ts (39 tests, passed) | 0 | 124-13, 124-22 |
| `packages/devtools-ui/src/mount/Eager.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-22 |
| `packages/devtools-ui/src/mount/OnDemand.ts` | test/OnDemand.test.ts (14 tests, passed) | 0 | 124-22 |
| `packages/devtools-ui/src/MountDevtools.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-22 |
| `packages/devtools-ui/src/MountRecord.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-22 |
| `packages/devtools-ui/src/state/Announcer.ts` | test/state/Announcer.test.ts (31 tests, passed) | 0 | 124-15 |
| `packages/devtools-ui/src/state/Grid.ts` | test/state/Grid.property.test.ts (5 tests, passed); test/state/Grid.test.ts (45 tests, passed) | 0 | 124-19 |
| `packages/devtools-ui/src/state/GridSession.ts` | test/state/GridSession.test.ts (24 tests, passed) | 0 | 124-19 |
| `packages/devtools-ui/src/state/GuardsView.ts` | test/state/GuardsView.test.ts (17 tests, passed) | 0 | 124-18 |
| `packages/devtools-ui/src/state/LogRow.ts` | test/state/LogRow.test.ts (19 tests, passed) | 0 | 124-19 |
| `packages/devtools-ui/src/state/Shell.ts` | test/dock/Shell.test.ts (34 tests, passed); test/state/Shell.property.test.ts (5 tests, passed); test/state/Shell.test.ts (33 tests, passed) | 0 | 124-22 |
| `packages/devtools-ui/src/state/StatusStrip.ts` | test/state/StatusStrip.test.ts (24 tests, passed) | 0 | 124-22 |
| `packages/devtools-ui/src/state/StopCard.ts` | test/dock/StopCard.test.ts (8 tests, passed); test/state/StopCard.test.ts (6 tests, passed) | 0 | 124-20 |
| `packages/devtools-ui/src/state/Tabs.ts` | test/state/Tabs.test.ts (13 tests, passed) | 0 | 124-20 |
| `packages/devtools-ui/src/styles/Stylesheet.ts` | test/styles/Stylesheet.test.ts (18 tests, passed) | 0 | 124-15, 124-16, 124-17, 124-19, 124-20 |
| `packages/devtools-ui/test/dock/Log.test.ts` | test/dock/Log.test.ts (23 tests, passed) | 0 | 124-15, 124-19 |
| `packages/devtools-ui/test/dock/Panels.test.ts` | test/dock/Panels.test.ts (24 tests, passed) | 0 | 124-15, 124-16, 124-19 |
| `packages/devtools-ui/test/dock/Popover.test.ts` | test/dock/Popover.test.ts (22 tests, passed) | 0 | 124-15, 124-18 |
| `packages/devtools-ui/test/dock/Shell.test.ts` | test/dock/Shell.test.ts (34 tests, passed) | 0 | 124-15, 124-19, 124-20 |
| `packages/devtools-ui/test/effect-ui/support.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-22 |
| `packages/devtools-ui/test/host-kinds/HostKinds.test.tsx` | test/host-kinds/HostKinds.test.tsx (6 tests, passed) | 0 | 124-22 |
| `packages/devtools-ui/test/ported/DecisionLog.test.ts` | test/ported/DecisionLog.test.ts (9 tests, passed) | 0 | 124-19 |
| `packages/devtools-ui/test/ported/Dock.test.ts` | test/ported/Dock.test.ts (45 tests, passed) | 0 | 124-16, 124-19 |
| `packages/devtools-ui/test/ported/Inspector.test.ts` | test/ported/Inspector.test.ts (11 tests, passed) | 0 | 124-15, 124-16 |
| `packages/devtools-ui/test/Preset.test.ts` | test/Preset.test.ts (8 tests, passed) | 0 | 124-13 |
| `packages/devtools-ui/test/state/Announcer.test.ts` | test/state/Announcer.test.ts (31 tests, passed) | 0 | 124-15 |
| `packages/devtools-ui/test/state/Grid.property.test.ts` | test/state/Grid.property.test.ts (5 tests, passed) | 0 | 124-19 |
| `packages/devtools-ui/test/state/Grid.test.ts` | test/state/Grid.test.ts (45 tests, passed) | 0 | 124-19 |
| `packages/devtools-ui/test/state/GuardsView.test.ts` | test/state/GuardsView.test.ts (17 tests, passed) | 0 | 124-18 |
| `packages/devtools-ui/test/state/LogRow.test.ts` | test/state/LogRow.test.ts (19 tests, passed) | 0 | 124-19 |
| `packages/devtools-ui/test/state/Shell.test.ts` | test/state/Shell.test.ts (33 tests, passed) | 0 | 124-22 |
| `packages/devtools-ui/test/state/StatusStrip.test.ts` | test/state/StatusStrip.test.ts (24 tests, passed) | 0 | 124-22 |
| `packages/devtools-ui/test/state/Tabs.test.ts` | test/state/Tabs.test.ts (13 tests, passed) | 0 | 124-20 |
| `packages/devtools-ui/test/support/fixtures.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-19 |
| `packages/devtools-ui/test/surface.test.ts` | test/surface.test.ts (3 tests, passed) | 0 | 124-21 |
| `packages/devtools-ui/test/surface.tst.ts` | tstyche type test (pnpm test:tstyche step of the gate) | 0 (whole run) | 124-21 |
| `packages/devtools-ui/vitest.config.ts` | no sibling test; covered by the whole run and the gate steps (spec:examples, spec:package) | 0 (whole run) | 124-21 |
| `packages/devtools/README.md` | no sibling test; covered by the whole run and the gate steps (spec:examples, spec:package) | 0 (whole run) | 124-26 |
| `packages/devtools/src/index.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-11, 124-13, 124-14 |
| `packages/devtools/src/model/DiagnosticsWire.ts` | test/model/DiagnosticsWire.test.ts (31 tests, passed) | 0 | 124-03 |
| `packages/devtools/src/model/DockModel.ts` | test/model/DockModel.test.ts (70 tests, passed) | 0 | 124-13, 124-14 |
| `packages/devtools/src/model/DockSession.ts` | test/model/DockSession.test.ts (21 tests, passed) | 0 | 124-20 |
| `packages/devtools/src/model/ModelBounds.ts` | test/model/ModelBounds.test.ts (20 tests, passed) | 0 | 124-13, 124-14 |
| `packages/devtools/src/model/PortCalls.ts` | test/model/PortCalls.test.ts (50 tests, passed) | 0 | 124-03 |
| `packages/devtools/src/model/RemoteDiagnostics.ts` | test/model/RemoteDiagnostics.test.ts (24 tests, passed) | 0 | 124-03, 124-13 |
| `packages/devtools/src/server/DevtoolsServer.ts` | test/server/DevtoolsServer.test.ts (18 tests, passed) | 0 | 124-12 |
| `packages/devtools/test/agreement/Agreement.test.ts` | test/agreement/Agreement.test.ts (16 tests, passed) | 0 | 124-10 |
| `packages/devtools/test/agreement/AgreementFeature.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-10 |
| `packages/devtools/test/agreement/corpus.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-10 |
| `packages/devtools/test/agreement/runners.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-10 |
| `packages/devtools/test/model/ConfigureInputs.tst.ts` | tstyche type test (pnpm test:tstyche step of the gate) | 0 (whole run) | 124-13 |
| `packages/devtools/test/model/DiagnosticsWire.test.ts` | test/model/DiagnosticsWire.test.ts (31 tests, passed) | 0 | 124-03 |
| `packages/devtools/test/model/DockModel.listeners.test.ts` | test/model/DockModel.listeners.test.ts (26 tests, passed) | 0 | 124-13, 124-14 |
| `packages/devtools/test/model/DockModel.test.ts` | test/model/DockModel.test.ts (70 tests, passed) | 0 | 124-13, 124-14 |
| `packages/devtools/test/model/DockSession.test.ts` | test/model/DockSession.test.ts (21 tests, passed) | 0 | 124-20 |
| `packages/devtools/test/model/ModelBounds.test.ts` | test/model/ModelBounds.test.ts (20 tests, passed) | 0 | 124-13, 124-14 |
| `packages/devtools/test/model/PortCalls.test.ts` | test/model/PortCalls.test.ts (50 tests, passed) | 0 | 124-03 |
| `packages/devtools/test/model/PortCalls.tst.ts` | tstyche type test (pnpm test:tstyche step of the gate) | 0 (whole run) | 124-03 |
| `packages/devtools/test/model/RemoteDiagnostics.test.ts` | test/model/RemoteDiagnostics.test.ts (24 tests, passed) | 0 | 124-03 |
| `packages/devtools/test/server/DevtoolsServer.test.ts` | test/server/DevtoolsServer.test.ts (18 tests, passed) | 0 | 124-12 |
| `packages/devtools/test/surface.test.ts` | test/surface.test.ts (3 tests, passed) | 0 | 124-11, 124-13, 124-14 |
| `packages/devtools/test/surface.tst.ts` | tstyche type test (pnpm test:tstyche step of the gate) | 0 (whole run) | 124-11, 124-12, 124-13, 124-14 |
| `packages/http/README.md` | no sibling test; covered by the whole run and the gate steps (spec:examples, spec:package) | 0 (whole run) | 124-26 |
| `packages/http/src/DevtoolsCors.ts` | test/DevtoolsCors.test.ts (22 tests, passed) | 0 | 124-12 |
| `packages/http/src/DevtoolsRouteAddress.ts` | test/DevtoolsRouteAddress.test.ts (7 tests, passed) | 0 | 124-12 |
| `packages/http/src/DevtoolsRoutes.ts` | test/DevtoolsRoutes.test.ts (9 tests, passed) | 0 | 124-12 |
| `packages/http/src/index.ts` | no sibling test file; covered by the whole-project run | 0 (whole run) | 124-12 |
| `packages/http/test/DevtoolsCors.test.ts` | test/DevtoolsCors.test.ts (22 tests, passed) | 0 | 124-12 |
| `packages/http/test/DevtoolsRouteAddress.tst.ts` | tstyche type test (pnpm test:tstyche step of the gate) | 0 (whole run) | 124-12 |
| `scripts/check-house-style.mjs` | no sibling test; covered by the whole run and the gate steps (spec:examples, spec:package) | 0 (whole run) | 124-04, 124-09, 124-11, 124-21 |
| `scripts/check-package-install.mjs` | no sibling test; covered by the whole run and the gate steps (spec:examples, spec:package) | 0 (whole run) | 124-03, 124-20, 124-21, 124-24 |

## Task 3: the merge gate (done)

**Path taken: stepwise.** `lsof -nP -iTCP:3211 -sTCP:LISTEN` shows the owner's `ssh` (pid 67596, also on 3212). Nothing on it was touched. A scratch runner outside the repository read `check` from `package.json`, split on `&&`, and ran each step in order with `bash -c`, except `pnpm example` and `pnpm mutation`.

| # | Step | Exit |
| - | ---- | ---- |
| 1 | `pnpm typecheck` | 0 |
| 2 | `pnpm lint` | 0 |
| 3 | `pnpm circular` | 0 |
| 4 | `pnpm test:tstyche` | 0 |
| 5 | `pnpm coverage` | 0 |
| 6 | `pnpm test:bdd` | 0 |
| 7 | `pnpm spec:examples` | 0 |
| 8 | `pnpm spec:verify:strict` | 0 |
| 9 | `pnpm spec:gates` | 0 |
| 10 | `pnpm spec:claims` | 0 |
| 11 | `pnpm spec:api` | 0 |
| 12 | `pnpm spec:package` | 0 |
| 13 | `pnpm spec:website-examples` | 0 |
| 14 | `pnpm website` | 0 |
| 15 | `pnpm spec:publish` | 0 |
| 16 | `pnpm bench:self-test` | 0 |
| 17 | `pnpm surface:self-test` | 0 |
| 18 | `pnpm bench:criteria:self-test` | 0 |

The three examples (`pnpm example`'s parts):

| Check | Exit |
| ----- | ---- |
| `pnpm --filter @qadi/example-effect-ui check` (typecheck, vitest, both builds, bundle sentinel, `scripts/e2e.mjs`: 37 e2e passed, port 3221 free) | 0 |
| Next example `typecheck`, `test`, `build` | 0, 0, 0 |
| Next example e2e, `chromium` project from the untracked 3299 copy (39 passed) and `development` project on 3298 (5 passed) | 0, 0 |
| `pnpm --filter @qadi/example-plain-page check` | first pass **1** (4 of 32 e2e failed, below); after the owner-approved expectation changes in `3f4798b09`, **0** (32 e2e passed) |

**`pnpm mutation`, every one of its nine runs, exit 0** (Stryker `break` threshold 80): root 96.10, devtools 94.98, predicate-sql 95.45, predicate-prisma 92.44, audit 98.97, http 92.57, react 98.74, effect-ui 94.69, devtools-ui 93.01 (`Mount.ts` 82.61, `PageSession.ts` 88.70, both above the bar).

`examples/nextjs-newsroom/playwright.3299.config.ts` and `e2e-3299/` do not exist; no process of mine listens on 3298, 3299, 3221 or 3231; no Stryker process remains.

## Resolved finding: four plain-page e2e expectations (owner decided, seventh round)

`pnpm --filter @qadi/example-plain-page check` fails in `playwright test` with 4 failed, 28 passed, deterministically (re-run alone, same four). All four are tests present at the phase base `a3fc681ab` whose expectations this phase's approved dock changes made stale; none is in the owner's approved list, so I changed none (owner rule).

| Test | Failure | Cause in this phase |
| ---- | ------- | ------------------- |
| `e2e/a11y.spec.ts:119` light and dark scheme, "the open dock has no violation on any of its eight tabs" | `getByRole('region', { name: 'Qadi devtools' }).getByRole('tab')` expected 8, received 12 | The Inspector now holds a four-member sub-view tablist (plans 15 to 17: Explanation, Why not, Trace, raw JSON); the dock's `region` locator also matches those four `role="tab"` buttons |
| `e2e/isolation.spec.ts:112` "on each of the eight tabs, with a 300-character resource id in the log" | strict-mode violation: two tabs `aria-selected="true"` (`Inspector` and the sub-view `Explanation`) | same sub-view tablist |
| `e2e/keyboard.spec.ts:49` "Tab reaches the pill, Enter opens, the tablist and the grid answer their keys, Enter inspects" | after `Home` (row 39), five `ArrowDown` land on row 43, expected 44 | The dock grid's rows 39 to 43 are all that `ArrowDown` can reach (it stops at 43 on every further press); plans 19 and 20 changed the log's columns and toolbar, and the cause of the shorter reach was not isolated (it may be the page's seed count or the grid's window), so the fix needs a look at the grid before the number is changed |

**Owner-approved expectation changes (seventh round in 124-CONTEXT.md, applied in `3f4798b09`):**
- **I:** the a11y, isolation and keyboard specs read tabs inside the "Qadi devtools sections" tablist.
- **J:** `keyboard.spec.ts` presses Ctrl+Home before its five ArrowDowns. Plain Home goes to the first row in view; the Log toolbar now wraps onto two lines (72px), leaving the grid about 4 rows. The wrap goes to the close-out UI fixes.
- **K:** `a11y.spec.ts` `INCOMPLETE_ACCEPTED` gains a color-contrast row for `.qd-ink--deny` ("partially obscured"): the Why not line is cut by the dock body's scroll edge.

Nothing else in the gate failed. The first-pass diagnosis (the sub-view tablist adds four tabs; the keyboard reach) is kept in the table above; J's cause supersedes my unisolated guess for the keyboard test.

## Owner-approved deviations of plans 13, 14, 16, 19, 20, 23 and 21, as recorded in their SUMMARYs

Plan 13: `Preset.test.ts` expects three routes (round three D); `ModelBounds` store-name pins gain `remediesGrant` (A, B). Plan 14: `whyNot` store rows in `ModelBounds` snapshots (round four F); BEH-QD-700/926 restated. Plan 16: the Inspector's Why not default sub-view for a denial (D-24 inspector default, seven pin changes). Plan 19: the Log's grid columns (D-21) and the erased mark's title (round five G). Plan 20: the Changes tab (D-17) and the eight-tab tablist. Plan 23: the newsroom `hana` auditor persona (C). Plan 21 (time travel shipped): `effect/ui/html` in the `effect-ui/` import row (D-20) and `HostKinds.test.tsx` admitting `TimeTravelService.ts` (round six H, commit `93726ea49`). The D-18 unit took the **shipped** path: no `124-21-DEFERRAL.md`, plan 28 ran.

## Deviations from Plan

**1. [Rule 3 - Blocking] The compare cannot sit in an `&&` chain.** Task 1's verify runs `compare > $T && diff ...`; `compare` exits 1 whenever it names a difference (42 here by design). Ran with `;` and diffed the sorted lines separately; the result is the same check. Commit `145f732db`.

**2. [Rule 3 - Blocking] The 3299 copy needed its e2e directory copied too.** `examples/nextjs-newsroom/e2e/ssr.spec.ts` fetches `http://127.0.0.1:3211` directly, so a config copy alone sent 14 requests to the owner's tunnel (read-only GETs, 401). Re-ran from untracked copies of config and `e2e/` with the ports replaced: 39 passed. Both copies deleted. Phase 123 never needed this path.

**3. [Owner-approved expectation changes] Four plain-page e2e expectations** (I, J, K above), reported first and changed only after the owner's decision, in `3f4798b09` (made by the orchestrator, not by this plan).

**Total deviations:** 2 auto-fixed (both Rule 3, process only), 1 owner-approved expectation change.

## Known Stubs

None.

## Threat Flags

None. No package was installed (T-124-SC); the surface compare equals the pre-stated list (T-124-19).

## For the close-out

- Still open from the carry notes: Chromium visual checks of plan 28's list (dashed in-flight bar, 280px closest line, focus rings, Changes view at 560px), the Log toolbar wrap onto two lines (72px, from J), the `QadiDevtools` unmount-while-rendering defect, the Next `development` project's 127.0.0.1 host, the `page-pause.spec.ts` order dependency, and the missing Co-Authored-By trailer on `aa5961b87`.
- `.planning/REQUIREMENTS.md` was not touched: no DVEXP requirement was marked.

## Self-Check: PASSED

- `124-surface-after.json` exists; `3f4798b09` is an ancestor of HEAD; commits `145f732db` and `f9a609bf1` are ancestors of HEAD; `spec/README.md` rev 1.600 present; `playwright.3299.config.ts` absent.
