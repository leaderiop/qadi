---
phase: QD-124-explaining
verified: 2026-12-08T13:32:21Z
status: passed
score: 7/7 must-haves verified
covered_files: [".planning/phases/QD-124-explaining/124-01-PLAN.md",".planning/phases/QD-124-explaining/124-01-SUMMARY.md",".planning/phases/QD-124-explaining/124-02-PLAN.md",".planning/phases/QD-124-explaining/124-02-SUMMARY.md",".planning/phases/QD-124-explaining/124-03-PLAN.md",".planning/phases/QD-124-explaining/124-03-SUMMARY.md",".planning/phases/QD-124-explaining/124-04-PLAN.md",".planning/phases/QD-124-explaining/124-04-SUMMARY.md",".planning/phases/QD-124-explaining/124-05-PLAN.md",".planning/phases/QD-124-explaining/124-05-SUMMARY.md",".planning/phases/QD-124-explaining/124-06-PLAN.md",".planning/phases/QD-124-explaining/124-06-SUMMARY.md",".planning/phases/QD-124-explaining/124-07-PLAN.md",".planning/phases/QD-124-explaining/124-07-SUMMARY.md",".planning/phases/QD-124-explaining/124-08-PLAN.md",".planning/phases/QD-124-explaining/124-08-SUMMARY.md",".planning/phases/QD-124-explaining/124-09-PLAN.md",".planning/phases/QD-124-explaining/124-09-SUMMARY.md",".planning/phases/QD-124-explaining/124-10-PLAN.md",".planning/phases/QD-124-explaining/124-10-SUMMARY.md",".planning/phases/QD-124-explaining/124-11-PLAN.md",".planning/phases/QD-124-explaining/124-11-SUMMARY.md",".planning/phases/QD-124-explaining/124-12-PLAN.md",".planning/phases/QD-124-explaining/124-12-SUMMARY.md",".planning/phases/QD-124-explaining/124-13-PLAN.md",".planning/phases/QD-124-explaining/124-13-SUMMARY.md",".planning/phases/QD-124-explaining/124-14-PLAN.md",".planning/phases/QD-124-explaining/124-14-SUMMARY.md",".planning/phases/QD-124-explaining/124-15-PLAN.md",".planning/phases/QD-124-explaining/124-15-SUMMARY.md",".planning/phases/QD-124-explaining/124-16-PLAN.md",".planning/phases/QD-124-explaining/124-16-SUMMARY.md",".planning/phases/QD-124-explaining/124-17-PLAN.md",".planning/phases/QD-124-explaining/124-17-SUMMARY.md",".planning/phases/QD-124-explaining/124-18-PLAN.md",".planning/phases/QD-124-explaining/124-18-SUMMARY.md",".planning/phases/QD-124-explaining/124-19-PLAN.md",".planning/phases/QD-124-explaining/124-19-SUMMARY.md",".planning/phases/QD-124-explaining/124-20-PLAN.md",".planning/phases/QD-124-explaining/124-20-SUMMARY.md",".planning/phases/QD-124-explaining/124-21-PLAN.md",".planning/phases/QD-124-explaining/124-21-SUMMARY.md",".planning/phases/QD-124-explaining/124-22-PLAN.md",".planning/phases/QD-124-explaining/124-22-SUMMARY.md",".planning/phases/QD-124-explaining/124-23-PLAN.md",".planning/phases/QD-124-explaining/124-23-SUMMARY.md",".planning/phases/QD-124-explaining/124-24-PLAN.md",".planning/phases/QD-124-explaining/124-24-SUMMARY.md",".planning/phases/QD-124-explaining/124-25-PLAN.md",".planning/phases/QD-124-explaining/124-25-SUMMARY.md",".planning/phases/QD-124-explaining/124-26-PLAN.md",".planning/phases/QD-124-explaining/124-26-SUMMARY.md",".planning/phases/QD-124-explaining/124-27-PLAN.md",".planning/phases/QD-124-explaining/124-27-SUMMARY.md",".planning/phases/QD-124-explaining/124-28-PLAN.md",".planning/phases/QD-124-explaining/124-28-SUMMARY.md","packages/core/src/PortDescription.ts","packages/core/src/PortDoubles.ts","packages/devtools-ui/src/Clipboard.ts","packages/devtools-ui/src/IslandOptions.ts","packages/devtools-ui/src/Mount.ts","packages/devtools-ui/src/MountDevtools.ts","packages/devtools-ui/src/MountRecord.ts","packages/devtools-ui/src/PagePause.ts","packages/devtools-ui/src/dock/Focus.ts","packages/devtools-ui/src/dock/Log.tsx","packages/devtools-ui/src/dock/Popover.tsx","packages/devtools-ui/src/dock/Renderer.tsx","packages/devtools-ui/src/dock/Shell.tsx","packages/devtools-ui/src/dock/panels/ChangesPanel.tsx","packages/devtools-ui/src/dock/panels/Inspector.tsx","packages/devtools-ui/src/dock/panels/PolicyTree.tsx","packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx","packages/devtools-ui/src/dock/panels/TracePanel.tsx","packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx","packages/devtools-ui/src/effect-ui/DevtoolsMount.ts","packages/devtools-ui/src/effect-ui/Recorded.ts","packages/devtools-ui/src/effect-ui/TimeTravel.ts","packages/devtools-ui/src/effect-ui/TimeTravelLive.ts","packages/devtools-ui/src/effect-ui/TimeTravelOff.ts","packages/devtools-ui/src/effect-ui/TimeTravelService.ts","packages/devtools-ui/src/effect-ui/index.ts","packages/devtools-ui/src/mount/Eager.ts","packages/devtools-ui/src/mount/OnDemand.ts","packages/devtools-ui/src/state/Announcer.ts","packages/devtools-ui/src/state/ChangesSession.ts","packages/devtools-ui/src/state/Grid.ts","packages/devtools-ui/src/state/GridSession.ts","packages/devtools-ui/src/state/GuardsView.ts","packages/devtools-ui/src/state/InspectorView.ts","packages/devtools-ui/src/state/LogRow.ts","packages/devtools-ui/src/state/PageSession.ts","packages/devtools-ui/src/state/PointsSession.ts","packages/devtools-ui/src/state/Shell.ts","packages/devtools-ui/src/state/StatusStrip.ts","packages/devtools-ui/src/state/StopCard.ts","packages/devtools-ui/src/state/Tabs.ts","packages/devtools-ui/src/state/TraceLayout.ts","packages/devtools-ui/src/state/WhyNotView.ts","packages/devtools-ui/src/styles/Stylesheet.ts","packages/devtools/src/index.ts","packages/devtools/src/model/DiagnosticsWire.ts","packages/devtools/src/model/DockModel.ts","packages/devtools/src/model/DockSession.ts","packages/devtools/src/model/DockText.ts","packages/devtools/src/model/ModelBounds.ts","packages/devtools/src/model/PortCalls.ts","packages/devtools/src/model/RawRecord.ts","packages/devtools/src/model/RemediesGrant.ts","packages/devtools/src/model/RemoteDiagnostics.ts","packages/devtools/src/model/SimulationSession.ts","packages/devtools/src/model/TimelineDiff.ts","packages/devtools/src/model/TimelineDiffText.ts","packages/devtools/src/model/TimelineFeed.ts","packages/devtools/src/model/TimelineStore.ts","packages/devtools/src/model/TraceText.ts","packages/devtools/src/model/TraceView.ts","packages/devtools/src/model/WhatIf.ts","packages/devtools/src/model/WhyNot.ts","packages/devtools/src/model/WhyNotRun.ts","packages/devtools/src/model/WhyNotSession.ts","packages/devtools/src/model/WhyNotText.ts","packages/devtools/src/server/DevtoolsServer.ts","packages/http/src/DevtoolsCors.ts","packages/http/src/DevtoolsRouteAddress.ts","packages/http/src/DevtoolsRoutes.ts","packages/http/src/RemediesRoute.ts","packages/http/src/index.ts"]
covered_digest: "v4:sha256:664bb920fc8ded4cf96f583fbb65a129f142f5ad868aca84eb514625c5a86b8a"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "In a development build (plain page or Next on a throwaway port, never 3211/3212), select a record served by a delayed port, open Inspector > Trace, toggle Sequence; look at 280, 320 and 720 px"
    expected: "Lanes, arrow heads and the dashed in-flight bar draw legibly; the 96 px-lane scroller scrolls; numbers match the waterfall"
    why_human: "Visual. The DOM test pins the same numbers in both projections, but no Chromium look ever drew a sequence with a port call (plan 28's look had none)"
  - test: "Plain-page example: pick a denied gate with a long branch label with the lens at a 280 px dock"
    expected: "The popover's closest-branch line wraps or truncates cleanly, with no remedy text, and Open in inspector lands on Why not"
    why_human: "Visual layout; the newsroom gates are headless so no e2e picks one"
  - test: "Keyboard-drive Evaluate all branches to a calibration refusal, and press it with the pointer too"
    expected: "The focused heading and the calibration card show the focus ring until blur (owner round M); the refusal title reads at heading size"
    why_human: ":focus-visible is not matched by a script .focus(); the ring is drawn by data-programmatic-focus and was changed after the UI review"
  - test: "Mark A on a denial and B on a later allow of the same question; open both explanations at 560 px; also mark the plain page's Server/Client doc-pair rows"
    expected: "Two-column At A / At B region readable with adequate tint contrast; the cross-environment pair shows the new 'different environments' scope line"
    why_human: "Visual; plan 28's look compared a pair with zero changes, and the cross-environment line was added after the UI review"
  - test: "Open the Log at the 320 px bottom dock on a 1280x800 viewport"
    expected: "The toolbar fits one line (WR-09 fix: one shared reason, 144 px filter, counts under the log), leaving the grid more than about four rows"
    why_human: "The UI review's BLOCKER was measured visually (72 px toolbar); the fix (67407ae01) was not re-captured in a browser"
---

# Phase 124: Explaining Verification Report

**Phase Goal:** Someone looking at a decision can see why it came out that way, what would change it, and what changed between two points in time.
**Verified:** 2026-12-08T13:32:21Z (HEAD d6d991181, after all review and UI fixes)
**Status:** passed (owner validation, 2026-12-08: "All good — continue")

**Human validation:** the orchestrator drove the plain page in Chromium (screenshots in the session scratchpad): the Log toolbar fits one line at 1280 px (also pinned by `examples/plain-page/e2e/toolbar.spec.ts`), Why not opens a denial and the root path reads "at the root", and the Changes view draws its scope card, its verdict change and a held focus ring. Items 1 to 3 (a Sequence view with real port calls, the lens popover at a 280 px dock, the calibration-refusal title) were not reachable on the plain page and were not checked by eye; the owner accepted the automated coverage for them.
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | SC1 / DVEXP-01: for a Deny the inspector opens on why-not: every branch that could have allowed, closest first; a short-circuited branch says so and offers to evaluate all branches, through `evaluate` | VERIFIED | `state/InspectorView.ts` `subViewsOf`/`defaultSubView` puts `whyNot` first for a denial and drops it otherwise. `model/WhyNot.ts` ranks branches from `inspect`. `model/WhyNotRun.ts` `evaluateAllBranches` runs each never-asked part through `simulate` (sealed), sequentially (`Effect.forEach`), after `calibrate` (`matchesBaseline(baselineDiff(...))`). `POLICY_WALK_BUDGET` (`scripts/check-house-style.mjs:5251`) allows only `Remedies.ts` (4) and `WhyNot.ts` (2, `childrenOf` for `subPolicyAt`). The `whyNot` agreement member is in `AgreementFeature.ts`. Tests run here: WhyNot, WhyNotRun, WhyNotRun.sealed, WhyNotSession, InspectorView, WhyNotPanel, Popover (all green). e2e green in the regression log: newsroom `explaining.spec.ts:57`, Next `remedies.spec.ts:44` |
| 2 | SC2 / DVEXP-02: why-not shows remedies, each verified by re-evaluation, and only to a viewer holding their own permission | VERIFIED | Verification: `verifyRemedies` runs `simulate` on the whole policy per composed branch fix, plus `whatIf` single remedies, with closed `VerifiedAllow / DoesNotSuffice / CouldNotVerify`. Permission: `http/src/RemediesRoute.ts` (guarded `addGuardedRoute`, exact 204, `private, no-store`, `vary: Cookie`). `DevtoolsRoutes.ts` defaults its policy to `allOf([readPolicy, hasPermission(remedies.permission)])` (WR-01 fix). `RemediesGrant.ts` grants only on an exact 204. `Mount.ts:266-285` probes `devtoolsPath("remedies")` with the host's headers. Without `url` it grants as the read side does (D-08). `WhyNotSession` gates the runner, `SimulationSession.setRemedies` gates what-if, and `WhyNotView` leaves the remedies block `undefined`. Tests run here: RemediesRoute (7), RemediesGrant, DockModel.remedies, WhyNotRemedies, RemediesAbsent (scans the painted DOM for every remedy string, in Why not and in the Simulator), Preset.remedies. e2e: `explaining.spec.ts:73` and `remedies.spec.ts:56` (refused viewer, no remedy) |
| 3 | SC3 / DVEXP-03: the trace shows the evaluate span then its port calls with duration, cache hit or miss and failure, exact under `TestClock` | VERIFIED | `core/src/PortDescription.ts` `PortReply.After`. `model/PortCalls.ts` carries outcomes and evaluate rows. `DiagnosticsWire.ts` and `RemoteDiagnostics.ts` carry them remotely. `model/TraceView.ts` `traceView`. `TraceView.test.ts:132-155` uses `PortReply.after(20ms)` and `after(5ms, fail)` with `TestClock.adjust`, and asserts `strictEqual` on offsets 0/20, durations 20/5 and evaluate 25. Cache `hit/coalesced/miss/none` and the Failed kinds are pinned. `PortReplyAfter.test.ts` is green |
| 4 | SC3 / DVEXP-04: the trace toggles to a sequence view drawn from the same data | VERIFIED | `sequenceOf` in `TraceView.ts` projects the one `Timed` value. A property test asserts the sequence carries exactly the waterfall's numbers. `TracePanel.test.ts` (toggle with `aria-pressed`, same numbers, mode not stored) is green |
| 5 | SC4 / DVEXP-05: selecting two log points lists every question whose decision changed, with both explanations | VERIFIED | `model/TimelineDiff.ts` (456 lines, question key, `Diff/SamePoint/PointEvicted`). `TimelineDiffText.ts` (now with the cross-environment scope line). `state/PointsSession.ts` and `ChangesSession.ts`. `dock/panels/ChangesPanel.tsx`. Tests run here: TimelineDiff and ChangesPanel ("both explanations side by side"), green |
| 6 | SC4 / DVEXP-06: in an Effect UI host the timeline can pause the page at a past log point | VERIFIED | Not deferred (no `124-21-DEFERRAL.md`). `effect-ui/TimeTravelLive.ts`, `TimeTravelOff.ts`, `Recorded.ts`, `TimeTravelService.ts`, `PagePause.ts`, `state/PageSession.ts`. `package.json` `imports["#timeTravel"]` is the development-only binding. The example wires `devtoolsTimeTravel()` via `MessageLog.fanout` (`examples/effect-ui-newsroom/src/client/main.ts:89`). Tests run here: test/effect-ui (canary, TimeTravel, Recorded, PagePause) and dock/PagePause, green. e2e `page-pause.spec.ts:42` is green in the regression log; it records page requests between pause and resume and asserts none |
| 7 | SC5 / DVEXP-07: log rows show the ids, the policy ref and what was erased; "Copy raw JSON" equals the record the sink received | VERIFIED | `state/LogRow.ts` has `evaluationId`, `traceId`, `spanId`, `policyRef` and `erasedDetail` via `erasedText`. `RawRecord.ts` `rawRecordJson` is `encodeSinkRecordString` of the entry's record, with no second redaction. `RawJsonPanel.tsx` shows and copies that one string via `Clipboard.ts`. `RawRecord.bytes.test.ts` compares the copy byte for byte with a capturing sink under an erasing redaction, through the stream route and in process, and is green. LogColumns, InspectorViews and Clipboard tests are green |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/devtools/src/model/WhyNot.ts`, `WhyNotRun.ts`, `WhyNotSession.ts`, `WhyNotText.ts` | why-not model, sealed runs, session, sentences | VERIFIED | Substantive; wired into `DockModel.ts:461` and the barrel |
| `packages/devtools/src/model/TraceView.ts`, `TraceText.ts` | trace and sequence model | VERIFIED | Used by `state/TraceLayout.ts` and `TracePanel.tsx` |
| `packages/devtools/src/model/TimelineDiff.ts`, `TimelineDiffText.ts` | diff model | VERIFIED | Used by `state/ChangesSession.ts` and `ChangesPanel.tsx` |
| `packages/devtools/src/model/RawRecord.ts`, `RemediesGrant.ts` | raw JSON; grant probe | VERIFIED | Used by `RawJsonPanel.tsx` and `Mount.ts` |
| `packages/http/src/RemediesRoute.ts` + `DevtoolsRoutes.ts` + `DevtoolsServer.ts` option | guarded 204 route | VERIFIED | Mounted only when `remedies` is given; production only when `allowInProduction` names it |
| `packages/core/src/PortDescription.ts` `PortReply.After` | delayed scripted reply | VERIFIED | Consumed by TraceView tests |
| `packages/devtools-ui/src/dock/panels/{WhyNotPanel,TracePanel,ChangesPanel,RawJsonPanel,Inspector}.tsx` | views | VERIFIED | Paint state-layer layouts only |
| `packages/devtools-ui/src/effect-ui/TimeTravel*.ts`, `Recorded.ts`, `PagePause.ts` | page pause | VERIFIED | `#timeTravel` condition; wired in the newsroom client |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `Mount.ts` | `/__remedies` | `fetchRemediesGrant` into the `remediesGrant` input of `model.configure` | WIRED |
| `DockModel.remediesGrant` | `WhyNotSession` / `SimulationSession` | `grant` dependency; `setRemedies` | WIRED |
| `WhyNotRun` | core `evaluate` | `simulate` (sealed sink and cache) | WIRED |
| `RawJsonPanel` | `encodeSinkRecordString` | `rawRecordJson` | WIRED |
| newsroom client | time travel | `devtoolsTimeTravel()` in `MessageLog.fanout` | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|----------|------|--------|-----------|--------|
| WhyNotPanel | branches and remedies | `model.whyNot` store over a selected `TimelineEntry` (`inspect` of the recorded trace; `simulate` runs) | yes | FLOWING |
| TracePanel | calls and evaluate bar | `collectPortCalls` spans / diagnostics wire, then `traceView` | yes | FLOWING |
| ChangesPanel | changed questions | timeline entries, then `timelineDiff` | yes | FLOWING |
| RawJsonPanel | text | `encodeSinkRecordString(entry.decision)` | yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| devtools models (why-not, runs, sealed, remedies, session, trace, diff, raw bytes, grant, model gating) | `vitest run --project devtools` (10 files) | 169 passed | PASS |
| island views and time travel (WhyNotPanel, RemediesAbsent, TracePanel, ChangesPanel, LogColumns, InspectorViews, PagePause x2, Popover, effect-ui/*, InspectorView, Preset.remedies, Clipboard) | `vitest run --project devtools-ui` (17 files) | 161 passed | PASS |
| `PortReply.After` | `vitest run --project core PortReplyAfter.test.ts` | 3 passed | PASS |
| remedies route | `vitest run --project http RemediesRoute.test.ts` | 7 passed | PASS |
| full merge gate | orchestrator's run, 20 `pnpm check` steps (`rg-results.txt`) | all exit 0; e2e explaining, remedies and page-pause specs show as passed in `rg-step-example.log` | PASS (evidence reviewed, not re-run) |

### Probe Execution

Not applicable. No `scripts/*/tests/probe-*.sh` is declared; the gate-14 package probes ran inside `spec:package` (exit 0).

### Requirements Coverage

| Requirement | Description | Status | Evidence |
|-------------|-------------|--------|----------|
| DVEXP-01 | why-not, closest first, evaluate all through `evaluate` | SATISFIED | Truth 1 |
| DVEXP-02 | remedies verified, behind their own permission | SATISFIED | Truth 2 |
| DVEXP-03 | trace with duration, cache and failure, exact under TestClock | SATISFIED | Truth 3 |
| DVEXP-04 | sequence view from the same data | SATISFIED | Truth 4 |
| DVEXP-05 | two points, changed questions, both explanations | SATISFIED | Truth 5 |
| DVEXP-06 | Effect UI page pause | SATISFIED | Truth 6 |
| DVEXP-07 | ids, policy ref, erased; raw JSON equals the sink's record | SATISFIED | Truth 7 |

No orphaned requirements: REQUIREMENTS.md maps exactly DVEXP-01..07 to Phase 124. Their checkboxes still read Pending; updating them is the orchestrator's job.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (phase src files) | - | TBD/FIXME/XXX | none found | - |

UI-review fixes confirmed in code: `.qd-jump` uses tokens (`Stylesheet.ts:183`); `.qd-point` has no fill and a strong border (`:174`); the toolbar fix is in WR-09 (67407ae01); the root path reads "at the root" (`WhyNotText.ts:140`); the cross-environment line is in `TimelineDiffText.ts:88`. Review IN-03 was skipped by necessity and is not goal-relevant.

### Human Verification Required

The five visual checks are in the frontmatter `human_verification` list:

1. Sequence view drawing at 280/320/720 px.
2. The lens popover's closest-branch line at 280 px.
3. The programmatic focus ring and calibration card.
4. The Changes two-column region at 560 px, and the cross-environment line.
5. The Log toolbar on one line after WR-09.

All five are visual. Each behaviour is pinned by DOM tests, but none of the post-UI-review fixes were re-captured in a browser.

### Gaps Summary

No gaps. Every success criterion and DVEXP requirement is implemented, wired, and exercised by tests that passed in this run. The e2e coverage for SC1, SC2 and SC4 comes from the orchestrator's regression log. The status is `human_needed` only because of the visual checks listed above.

---

_Verified: 2026-12-08T13:32:21Z_
_Verifier: Claude (gsd-verifier)_
