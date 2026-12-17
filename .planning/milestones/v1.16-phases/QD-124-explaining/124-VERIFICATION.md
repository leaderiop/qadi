---
phase: QD-124-explaining
verified: 2026-12-17T01:47:30Z
status: passed
score: 7/7 must-haves verified
covered_files: [".planning/phases/QD-124-explaining/124-01-PLAN.md",".planning/phases/QD-124-explaining/124-01-SUMMARY.md",".planning/phases/QD-124-explaining/124-02-PLAN.md",".planning/phases/QD-124-explaining/124-02-SUMMARY.md",".planning/phases/QD-124-explaining/124-03-PLAN.md",".planning/phases/QD-124-explaining/124-03-SUMMARY.md",".planning/phases/QD-124-explaining/124-04-PLAN.md",".planning/phases/QD-124-explaining/124-04-SUMMARY.md",".planning/phases/QD-124-explaining/124-05-PLAN.md",".planning/phases/QD-124-explaining/124-05-SUMMARY.md",".planning/phases/QD-124-explaining/124-06-PLAN.md",".planning/phases/QD-124-explaining/124-06-SUMMARY.md",".planning/phases/QD-124-explaining/124-07-PLAN.md",".planning/phases/QD-124-explaining/124-07-SUMMARY.md",".planning/phases/QD-124-explaining/124-08-PLAN.md",".planning/phases/QD-124-explaining/124-08-SUMMARY.md",".planning/phases/QD-124-explaining/124-09-PLAN.md",".planning/phases/QD-124-explaining/124-09-SUMMARY.md",".planning/phases/QD-124-explaining/124-10-PLAN.md",".planning/phases/QD-124-explaining/124-10-SUMMARY.md",".planning/phases/QD-124-explaining/124-11-PLAN.md",".planning/phases/QD-124-explaining/124-11-SUMMARY.md",".planning/phases/QD-124-explaining/124-12-PLAN.md",".planning/phases/QD-124-explaining/124-12-SUMMARY.md",".planning/phases/QD-124-explaining/124-13-PLAN.md",".planning/phases/QD-124-explaining/124-13-SUMMARY.md",".planning/phases/QD-124-explaining/124-14-PLAN.md",".planning/phases/QD-124-explaining/124-14-SUMMARY.md",".planning/phases/QD-124-explaining/124-15-PLAN.md",".planning/phases/QD-124-explaining/124-15-SUMMARY.md",".planning/phases/QD-124-explaining/124-16-PLAN.md",".planning/phases/QD-124-explaining/124-16-SUMMARY.md",".planning/phases/QD-124-explaining/124-17-PLAN.md",".planning/phases/QD-124-explaining/124-17-SUMMARY.md",".planning/phases/QD-124-explaining/124-18-PLAN.md",".planning/phases/QD-124-explaining/124-18-SUMMARY.md",".planning/phases/QD-124-explaining/124-19-PLAN.md",".planning/phases/QD-124-explaining/124-19-SUMMARY.md",".planning/phases/QD-124-explaining/124-20-PLAN.md",".planning/phases/QD-124-explaining/124-20-SUMMARY.md",".planning/phases/QD-124-explaining/124-21-PLAN.md",".planning/phases/QD-124-explaining/124-21-SUMMARY.md",".planning/phases/QD-124-explaining/124-22-PLAN.md",".planning/phases/QD-124-explaining/124-22-SUMMARY.md",".planning/phases/QD-124-explaining/124-23-PLAN.md",".planning/phases/QD-124-explaining/124-23-SUMMARY.md",".planning/phases/QD-124-explaining/124-24-PLAN.md",".planning/phases/QD-124-explaining/124-24-SUMMARY.md",".planning/phases/QD-124-explaining/124-25-PLAN.md",".planning/phases/QD-124-explaining/124-25-SUMMARY.md",".planning/phases/QD-124-explaining/124-26-PLAN.md",".planning/phases/QD-124-explaining/124-26-SUMMARY.md",".planning/phases/QD-124-explaining/124-27-PLAN.md",".planning/phases/QD-124-explaining/124-27-SUMMARY.md",".planning/phases/QD-124-explaining/124-28-PLAN.md",".planning/phases/QD-124-explaining/124-28-SUMMARY.md","packages/core/src/PortDescription.ts","packages/core/src/PortDoubles.ts","packages/devtools-ui/src/Clipboard.ts","packages/devtools-ui/src/Focus.ts","packages/devtools-ui/src/IslandOptions.ts","packages/devtools-ui/src/Mount.ts","packages/devtools-ui/src/MountDevtools.ts","packages/devtools-ui/src/MountRecord.ts","packages/devtools-ui/src/PagePause.ts","packages/devtools-ui/src/dock/Log.tsx","packages/devtools-ui/src/dock/Popover.tsx","packages/devtools-ui/src/dock/Renderer.tsx","packages/devtools-ui/src/dock/Shell.tsx","packages/devtools-ui/src/dock/panels/ChangesPanel.tsx","packages/devtools-ui/src/dock/panels/Inspector.tsx","packages/devtools-ui/src/dock/panels/PolicyTree.tsx","packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx","packages/devtools-ui/src/dock/panels/TracePanel.tsx","packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx","packages/devtools-ui/src/effect-ui/DevtoolsMount.ts","packages/devtools-ui/src/effect-ui/Recorded.ts","packages/devtools-ui/src/effect-ui/TimeTravel.ts","packages/devtools-ui/src/effect-ui/TimeTravelLive.ts","packages/devtools-ui/src/effect-ui/TimeTravelOff.ts","packages/devtools-ui/src/effect-ui/TimeTravelService.ts","packages/devtools-ui/src/effect-ui/index.ts","packages/devtools-ui/src/mount/Eager.ts","packages/devtools-ui/src/mount/OnDemand.ts","packages/devtools-ui/src/state/Announcer.ts","packages/devtools-ui/src/state/ChangesSession.ts","packages/devtools-ui/src/state/Grid.ts","packages/devtools-ui/src/state/GridSession.ts","packages/devtools-ui/src/state/GuardsView.ts","packages/devtools-ui/src/state/InspectorView.ts","packages/devtools-ui/src/state/LogRow.ts","packages/devtools-ui/src/state/PageSession.ts","packages/devtools-ui/src/state/PointsSession.ts","packages/devtools-ui/src/state/Shell.ts","packages/devtools-ui/src/state/StatusStrip.ts","packages/devtools-ui/src/state/StopCard.ts","packages/devtools-ui/src/state/Tabs.ts","packages/devtools-ui/src/state/TraceLayout.ts","packages/devtools-ui/src/state/WhyNotView.ts","packages/devtools-ui/src/styles/Stylesheet.ts","packages/devtools/src/index.ts","packages/devtools/src/model/DiagnosticsWire.ts","packages/devtools/src/model/DockModel.ts","packages/devtools/src/model/DockSession.ts","packages/devtools/src/model/DockText.ts","packages/devtools/src/model/Grants.ts","packages/devtools/src/model/ModelBounds.ts","packages/devtools/src/model/PortCalls.ts","packages/devtools/src/model/RawRecord.ts","packages/devtools/src/model/RemoteDiagnostics.ts","packages/devtools/src/model/SimulationSession.ts","packages/devtools/src/model/TimelineDiff.ts","packages/devtools/src/model/TimelineDiffText.ts","packages/devtools/src/model/TimelineFeed.ts","packages/devtools/src/model/TimelineStore.ts","packages/devtools/src/model/TraceText.ts","packages/devtools/src/model/TraceView.ts","packages/devtools/src/model/WhatIf.ts","packages/devtools/src/model/WhyNot.ts","packages/devtools/src/model/WhyNotRun.ts","packages/devtools/src/model/WhyNotSession.ts","packages/devtools/src/model/WhyNotText.ts","packages/devtools/src/server/DevtoolsServer.ts","packages/http/src/DevtoolsCors.ts","packages/http/src/DevtoolsRouteAddress.ts","packages/http/src/DevtoolsRoutes.ts","packages/http/src/RemediesRoute.ts","packages/http/src/index.ts"]
covered_digest: "v4:sha256:2a7d7c0ecaab57b66c5f117c73ade413a167c2094097bc588d8875334235daad"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  trigger: "Phase 128 (QD-128-verification) and earlier phases changed covered files; the report read stale (128-reverify.md, plan 38)"
  date: 2026-12-16
  previous_status: passed
  previous_score: 7/7
  previous_verified: 2026-12-08T13:32:21Z
  gaps_closed: []
  gaps_remaining: []
  regressions: []
  covered_file_changes:
    - "packages/devtools/src/model/RemediesGrant.ts removed by 444e6e454 (refactor(126-06)): its exact-204 probe moved into packages/devtools/src/model/Grants.ts (fetchGrant, one Grants store over remedies/whoCan/whyNot); Grants.ts replaces it in covered_files"
    - "53 covered source files moved by phases 125 to 128 (dock words into dockText, sentence-case labels, one description carrier, first-commit focus, Log column tracks, the panel scroller, forced colours); every truth re-checked against HEAD fe8db0945"
  later_rounds:
    - trigger: "Phase 128 close-out fixes (128-REVIEW-FIX.md, owner approvals 11 and 13) moved covered files after 413f37554; the report read stale again"
      date: 2026-12-16
      head: 7b5adc9ff
      previous_status: passed
      previous_score: 7/7
      previous_verified: 2026-12-16T09:42:53Z
      commits: [e20662520, d3309aa15, 15743406b, 302ac2ee0, 12f396628, 0e8401d6d, ed5041e68]
      gaps_closed: []
      gaps_remaining: []
      regressions: []
      covered_file_changes:
        - "packages/devtools-ui/src/dock/Focus.ts moved unchanged to packages/devtools-ui/src/Focus.ts by 302ac2ee0 (P-WR-04); the new path replaces it in covered_files, and Mount.ts, Log.tsx, Popover.tsx, Shell.tsx, Inspector.tsx, RawJsonPanel.tsx and WhyNotPanel.tsx changed only that import"
        - "Stylesheet.ts: one policy-track floor on every Log row, minmax(calc(var(--qd-font-size-label) * 4.1), 0.6fr), header-only floor removed (e20662520, P-WR-02, owner-approved expectation change, item 11); the policy column is still drawn on every row (truth 7)"
        - "Log.tsx: the erased mark's description id and its span share one condition (d3309aa15, P-WR-01); the mark is still drawn whenever a record erased something (truth 7). The waiting line is now state's logWaiting (15743406b, P-WR-03). The pause toggle is named Pause with aria-pressed (ed5041e68, P-IN-04, owner-approved expectation change, item 13)"
        - "state/LogRow.ts gains logWaiting; state/ChangesSession.ts gains viewCleared, and clearView still clears the points then the timeline (15743406b; truth 5 unchanged)"
        - "mount/Eager.ts: the render wrapper is an Effect.fn with the same body (12f396628, P-IN-03)"
        - "devtools DockText.ts: dockText.log.live/paused replaced by pause (ed5041e68, item 13); dockText.diff.unavailable.remedy added (0e8401d6d, P-IN-05, the policy Diff, not a phase-124 view)"
    - trigger: "Milestone v1.16 audit fixes moved a covered file after 8a0f27852; the report read stale again"
      date: 2026-12-17
      head: d9b1c5339
      previous_status: passed
      previous_score: 7/7
      previous_verified: 2026-12-16T22:05:25Z
      commits: [8e3111cf8, 6f306d462, cab8f6672, 0a092c72f, d9b1c5339]
      gaps_closed: []
      gaps_remaining: []
      regressions: []
      covered_file_changes:
        - "Only packages/devtools-ui/src/styles/Stylesheet.ts moved (git diff --stat 8a0f27852 HEAD over all 72 covered source files: 1 file, +2 -1): the Log toolbar filter input is 128px instead of 144px (d9b1c5339, owner approval 13) so the toolbar fits one line beside the sandbox banner with the one-name Pause toggle. An intended value change that keeps the behaviour human-verification item 5 describes (the toolbar on one line); it backs no truth's behaviour. 8e3111cf8, 6f306d462, cab8f6672 and 0a092c72f touch no covered file"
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
**Verified:** 2026-12-16T09:42:53Z (HEAD fe8db0945, re-verification after phase 128)
**Status:** passed
**Re-verification:** Yes. The report read `stale` because phase 128 (and phases 125 to 127) changed covered files. Every truth and requirement was re-checked against the code as it stands now; none regressed.

**Second re-verification (2026-12-16T22:05:25Z, HEAD 7b5adc9ff, after phase 128's close-out fixes):** the report read `stale` again because seven close-out commits (`e20662520`, `d3309aa15`, `15743406b`, `302ac2ee0`, `12f396628`, `0e8401d6d`, `ed5041e68`) moved 13 covered files. Each move was read against the truths it backs:

- Truth 7 (DVEXP-07): the Log still draws the policy ref in its own cell (`Log.tsx:316`) and the erased mark whenever `view.erased` is set; only the hidden description now shares the mark's condition (P-WR-01). The policy track's floor became one floor on every row, an owner-approved expectation change (item 11) that keeps the behaviour. `LogRow.test.ts`, `LogColumns.test.ts`, `Log.test.ts`, `DescriptionCarrier.test.ts`, `RawRecord.test.ts`: green.
- Truth 5 (DVEXP-05): `clearView` still clears the points before the timeline; `viewCleared` only selects the waiting line's words. `ChangesSession.test.ts`, `ChangesPanel.test.ts`, `TimelineDiff.test.ts`: green.
- Truth 1 (DVEXP-01) and the calibration focus ring: `focusWithRing` moved file unchanged (100% similarity) from `dock/Focus.ts` to `src/Focus.ts`; `WhyNotPanel.tsx` changed only its import. `Focus.test.ts`, `WhyNotPanel.test.ts`, `WhyNotView.test.ts`, `InspectorView.test.ts`, `InspectorViews.test.ts`, `Popover.test.ts`, `WhyNot.test.ts`: green.
- The Log's pause toggle (named `Pause`, state by `aria-pressed`, owner-approved expectation change, item 13) backs no phase-124 truth; `Log.test.ts`, `ported/Dock.test.ts`, `ported/Lifetimes.test.ts`, `DockText.test.ts`: green.
- Truths 2, 3, 4 and 6 back no file that moved (`TracePanel.test.ts` re-run green regardless).

Spot-run now: `vitest --project devtools-ui`, 15 files, 292 passed; `vitest --project devtools` (DockText, RawRecord, WhyNot, TimelineDiff), 107 passed. No truth regressed; status stays passed, 7/7.

**Third re-verification (2026-12-17T01:47:30Z, HEAD d9b1c5339, after the milestone audit fixes):** the report read `stale` again. Of the five audit-fix commits (`8e3111cf8`, `6f306d462`, `cab8f6672`, `0a092c72f`, `d9b1c5339`) only `d9b1c5339` touches a covered file: in `Stylesheet.ts` the `.qd-log-toolbar .qd-input` width goes from 144px to 128px (owner approval 13), so the Log toolbar stays on one line beside the sandbox banner with the one-name `Pause` toggle. This is an intended value change that keeps the behaviour of human-verification item 5 (whose "144 px filter" wording is kept verbatim as history); no truth's behaviour depends on the width. Spot-run now: `vitest --project devtools-ui` Stylesheet, Log, LogColumns: 3 files, 73 passed (`Stylesheet.test.ts:375` pins 128px). The full regression at d9b1c5339 (every `pnpm check` step exit 0, plain page e2e 146 passed x3, which include `toolbar.spec.ts` and the `W-1280` one-row journey) is cited as evidence. No truth regressed; status stays passed, 7/7.

**Earlier human validation (kept verbatim from the 2026-12-08 report):** the orchestrator drove the plain page in Chromium (screenshots in the session scratchpad): the Log toolbar fits one line at 1280 px (also pinned by `examples/plain-page/e2e/toolbar.spec.ts`), Why not opens a denial and the root path reads "at the root", and the Changes view draws its scope card, its verdict change and a held focus ring. Items 1 to 3 (a Sequence view with real port calls, the lens popover at a 280 px dock, the calibration-refusal title) were not reachable on the plain page and were not checked by eye; the owner accepted the automated coverage for them. Status then: passed (owner validation, 2026-12-08: "All good — continue").

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence (re-checked 2026-12-16) |
|---|-------|--------|----------|
| 1 | SC1 / DVEXP-01: for a Deny the inspector opens on why-not: every branch that could have allowed, closest first; a short-circuited branch says so and offers to evaluate all branches, through `evaluate` | VERIFIED | `state/InspectorView.ts` `POSITION` puts `whyNot` at 0 and drops it for `NotADenial` (`:22`, `:35`, `:45`). `model/WhyNot.ts` ranks from `inspect`; `WhyNotRun.ts` runs parts through sealed `simulate` after calibration. `POLICY_WALK_BUDGET` (`scripts/check-house-style.mjs:6029`) still allows only `Remedies.ts` (4) and `WhyNot.ts` (2). `DockModel.ts:582` builds `makeWhyNotSession`. Tests run now: WhyNot, WhyNotRun, WhyNotRun.sealed, WhyNotSession, WhyNotText, InspectorView, WhyNotView, WhyNotPanel, Popover, InspectorViews, Agreement: green. Phase 128 added `J-INSPECTOR` (`examples/plain-page/e2e/journeys/inspector.spec.ts:120`, "Evaluate all branches" by keyboard); the button names became sentence case under owner approval item 9, and the behaviour holds |
| 2 | SC2 / DVEXP-02: why-not shows remedies, each verified by re-evaluation, and only to a viewer holding their own permission | VERIFIED | Verification by re-evaluation is unchanged (`verifyRemedies`, `whatIf`, closed `VerifiedAllow / DoesNotSuffice / CouldNotVerify`). Permission: `http/src/RemediesRoute.ts` and `DevtoolsRoutes.ts` (a grant's policy defaults to the read policy and `hasPermission(permission)` together). The probe moved: `RemediesGrant.ts` was removed by `444e6e454` (phase 126), and `model/Grants.ts` `fetchGrant` now probes each capability's route and grants on an exact 204 only. `Mount.ts:334-379` grants in-process mounts as the read side does and otherwise probes once per poll target, dropping grants on a new server. `WhyNotSession.ts:265` and `SimulationSession` read `grants.remedies`. Same behaviour, renamed carrier. Tests run now: RemediesRoute (7), DockModel.remedies, WhyNotRemedies, WhyNotRemedyRun, RemediesAbsent, Preset.remedies, DevtoolsServer: green |
| 3 | SC3 / DVEXP-03: the trace shows the evaluate span then its port calls with duration, cache hit or miss and failure, exact under `TestClock` | VERIFIED | `PortReply.After` in `core/src/PortDescription.ts`; `TraceView.test.ts:87-122` scripts `after(20ms)` and `after(5ms, fail)` with `TestClock.adjust` and asserts exact offsets and durations. Tests run now: TraceView, TraceText, PortCalls, TraceLayout, PortReplyAfter (3): green |
| 4 | SC3 / DVEXP-04: the trace toggles to a sequence view drawn from the same data | VERIFIED | `sequenceOf` (`TraceView.ts:228`) projects the one `traceView` value; the property test and `TracePanel.test.ts` are green. Phase 128's `J-INSPECTOR` walks the Trace's sequence region by keys (`inspector.spec.ts:230`), and the 128 UI review's second pass saw the sequence drawn with outcomes in light, dark and forced colours (`prod-*-1280-inspector-trace0-outcomes-sequence-drawn.png`) |
| 5 | SC4 / DVEXP-05: selecting two log points lists every question whose decision changed, with both explanations | VERIFIED | `model/TimelineDiff.ts` (`Diff/SamePoint/PointEvicted`), `TimelineDiffText.ts` (cross-environment line `:89-93`), `state/PointsSession.ts`, `ChangesSession.ts`, `ChangesPanel.tsx`. Tests run now: TimelineDiff, TimelineDiffText, ChangesSession, ChangesPanel: green. Phase 128 added `J-CHANGES` (`examples/plain-page/e2e/journeys/changes.spec.ts:44`) |
| 6 | SC4 / DVEXP-06: in an Effect UI host the timeline can pause the page at a past log point | VERIFIED | `#timeTravel` is still development-only (`TimeTravelLive` under `development`, `TimeTravelOff` otherwise and for types). `examples/effect-ui-newsroom/src/client/main.ts:89` wires `devtoolsTimeTravel()` into `MessageLog.fanout`. Tests run now: effect-ui PagePause, TimeTravel, TimeTravel.canary, Mount.canary, Recorded, dock PagePause: green. e2e `page-pause.spec.ts:43` exists (not re-run here; phase 128's final gate runs it) |
| 7 | SC5 / DVEXP-07: log rows show the ids, the policy ref and what was erased; "Copy raw JSON" equals the record the sink received | VERIFIED | `state/LogRow.ts` carries the ids (the `id` cell's description reads `trace … · span …`, the one description carrier of owner approval item 1), the policy ref and the erased mark. `RawRecord.ts:67` is `encodeSinkRecordString` of the held record; `RawJsonPanel.tsx` shows and copies that one string through `Clipboard.ts`. Tests run now: RawRecord, RawRecord.bytes (byte-for-byte against a capturing sink), LogRow, LogColumns (column tracks updated under owner approval item 7), Clipboard: green |

**Score:** 7/7 truths verified (0 present, behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `packages/devtools/src/model/WhyNot.ts`, `WhyNotRun.ts`, `WhyNotSession.ts`, `WhyNotText.ts` | why-not model, sealed runs, session, sentences | VERIFIED | Wired at `DockModel.ts:582` and in the barrel |
| `packages/devtools/src/model/TraceView.ts`, `TraceText.ts` | trace and sequence model | VERIFIED | Used by `state/TraceLayout.ts` and `TracePanel.tsx` |
| `packages/devtools/src/model/TimelineDiff.ts`, `TimelineDiffText.ts` | diff model | VERIFIED | Used by `state/ChangesSession.ts` and `ChangesPanel.tsx` |
| `packages/devtools/src/model/RawRecord.ts` | raw JSON | VERIFIED | Used by `RawJsonPanel.tsx` |
| `packages/devtools/src/model/Grants.ts` (replaces `RemediesGrant.ts`, 444e6e454) | grant probe | VERIFIED | Used by `Mount.ts` (`fetchGrant`, `grantsOf`) and the model's `grants` store |
| `packages/http/src/RemediesRoute.ts` + `DevtoolsRoutes.ts` + `DevtoolsServer.ts` option | guarded 204 route | VERIFIED | Mounted only when `remedies` is given |
| `packages/core/src/PortDescription.ts` `PortReply.After` | delayed scripted reply | VERIFIED | Consumed by TraceView tests |
| `packages/devtools-ui/src/dock/panels/{WhyNotPanel,TracePanel,ChangesPanel,RawJsonPanel,Inspector}.tsx` | views | VERIFIED | Paint state-layer layouts only |
| `packages/devtools-ui/src/effect-ui/TimeTravel*.ts`, `Recorded.ts`, `PagePause.ts` | page pause | VERIFIED | `#timeTravel` condition; wired in the newsroom client |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `Mount.ts` | `/__remedies` (and the other capability routes) | `fetchGrant` per capability into the `grants` input of the model | WIRED |
| `DockModel` `grants` store | `WhyNotSession` / `SimulationSession` | `grants.remedies`; withdrawal clears remedies | WIRED |
| `WhyNotRun` | core `evaluate` | `simulate` (sealed sink and cache) | WIRED |
| `RawJsonPanel` | `encodeSinkRecordString` | `rawRecordJson` | WIRED |
| newsroom client | time travel | `devtoolsTimeTravel()` in `MessageLog.fanout` | WIRED |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|----------|------|--------|-----------|--------|
| WhyNotPanel | branches and remedies | `model.whyNot` over a selected `TimelineEntry` (`inspect` of the recorded trace; `simulate` runs) | yes | FLOWING |
| TracePanel | calls and evaluate bar | `collectPortCalls` spans / diagnostics wire, then `traceView` | yes | FLOWING |
| ChangesPanel | changed questions | timeline entries, then `timelineDiff` | yes | FLOWING |
| RawJsonPanel | text | `encodeSinkRecordString` of the held record | yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| devtools models (why-not, runs, sealed, remedies, text, trace, diff, raw bytes, model gating) | `vitest run --project devtools` (13 files) | 220 passed | PASS |
| devtools models (TraceText, PortCalls, TimelineStore, DockSession) | `vitest run --project devtools` (4 files) | 128 passed | PASS |
| agreement corpus and devtools server | `vitest run --project devtools` (Agreement, DevtoolsServer) | 60 passed | PASS |
| island views, state and time travel (20 files: WhyNotPanel, RemediesAbsent, TracePanel, ChangesPanel, LogColumns, InspectorViews, Popover, both PagePause, effect-ui canaries/TimeTravel/Recorded, InspectorView, WhyNotView, ChangesSession, TraceLayout, LogRow, Preset.remedies, Clipboard) | `vitest run --project devtools-ui` | 263 passed | PASS |
| `PortReply.After` | `vitest run --project core PortReplyAfter.test.ts` | 3 passed | PASS |
| remedies route | `vitest run --project http RemediesRoute.test.ts` | 7 passed | PASS |
| e2e (explaining, remedies, page-pause, J-INSPECTOR, J-CHANGES, W-1280 toolbar) | not run (brief: Playwright belongs to phase 128's final gate) | specs present | SKIP |

### Probe Execution

Not applicable. No `scripts/*/tests/probe-*.sh` is declared for this phase.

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

No orphaned requirements: REQUIREMENTS.md maps exactly DVEXP-01..07 to Phase 124, all now checked Complete.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (phase src files) | - | TBD/FIXME/XXX | none found | - |

The UI-review fixes this report confirmed on 2026-12-08 are still in code: `.qd-jump` uses tokens (`Stylesheet.ts:265`), `.qd-point` has no fill and a strong border (`:256`), the toolbar's shared reason (`:234`), "at the root" (`WhyNotText.ts:159`), the cross-environment line (`TimelineDiffText.ts:93`).

### Human Verification Required

The five visual checks of 2026-12-08 are kept verbatim in the frontmatter `human_verification` list; the owner accepted them on 2026-12-08. Read against phase 128's results:

1. Sequence view with port calls: the 128 UI review's second pass viewed `prod-*-1280-inspector-trace0-outcomes-sequence-drawn.png` and the side-280 trace captures in light, dark and forced colours, and saw the dashed in-flight bar (L-44 fixed). No finding against it. The 320 and 720 px widths were not viewed.
2. Lens popover at a 280 px dock: the second pass viewed the popover at 1280 only (`lens-popover-linked`, `lens-popover-widget`); NEW-17 (the lens hint covering a guard) is a phase-128 finding, not this popover's line. Still eyes-only at 280.
3. Calibration refusal focus ring: not captured by phase 128; still accepted on automated coverage.
4. Changes A/B: `prod-*-1280-changes-compared.png` viewed; no finding. `J-CHANGES` journey added.
5. Log toolbar at the 320 px bottom dock on 1280x800: now pinned by phase 128's `W-1280` journey (`examples/plain-page/e2e/journeys/narrow.spec.ts:279`, "one control row, and the grid shows at least four whole rows") besides `toolbar.spec.ts`.

None of these blocks the status: the owner validated the phase on 2026-12-08, and phase 128 added coverage without contradicting any of them.

### Gaps Summary

No gaps. Every success criterion and DVEXP requirement still holds at HEAD fe8db0945. The one structural change is phase 126's replacement of `RemediesGrant.ts` with `Grants.ts`, which keeps the exact-204 grant rule and the remedies gating. Phase 128's changes to covered files (sentence-case labels, one description carrier, Log column tracks, focus on first commit) were owner-approved expectation changes (items 1, 2, 7 and 9) and leave every truth's behaviour intact.

---

_Verified: 2026-12-16T09:42:53Z_
_Verifier: Claude (gsd-verifier)_
_Re-verified: 2026-12-16T22:05:25Z (after phase 128 close-out)_
_Re-verified: 2026-12-17T01:47:30Z (after the milestone audit fixes, HEAD d9b1c5339)_
