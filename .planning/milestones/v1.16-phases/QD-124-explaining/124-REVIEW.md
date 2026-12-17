---
phase: QD-124-explaining
reviewed: 2026-12-08T05:37:31Z
depth: standard
files_reviewed: 210
files_reviewed_list:
  - .changeset/core-port-reply-after.md
  - .changeset/devtools-explaining.md
  - .changeset/devtools-ui-explaining.md
  - .changeset/devtools-ui-time-travel.md
  - .changeset/http-remedies-route.md
  - AGENTS.md
  - apps/website/src/content/docs/docs/packages/devtools-ui.md
  - apps/website/src/content/docs/docs/packages/devtools.md
  - apps/website/src/content/docs/docs/packages/http.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - examples/effect-ui-newsroom/README.md
  - examples/effect-ui-newsroom/e2e/dev/explaining.spec.ts
  - examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts
  - examples/effect-ui-newsroom/e2e/devtools.spec.ts
  - examples/effect-ui-newsroom/e2e/remedyStrings.ts
  - examples/effect-ui-newsroom/src/client/main.ts
  - examples/effect-ui-newsroom/src/domain/devtools.ts
  - examples/effect-ui-newsroom/src/domain/users.ts
  - examples/effect-ui-newsroom/src/server/app.ts
  - examples/effect-ui-newsroom/src/ui/Devtools.ts
  - examples/effect-ui-newsroom/test/Session.test.ts
  - examples/effect-ui-newsroom/test/Switch.play.test.ts
  - examples/effect-ui-newsroom/test/devtools-routes.test.ts
  - examples/nextjs-newsroom/README.md
  - examples/nextjs-newsroom/e2e/dev/remedies.spec.ts
  - examples/nextjs-newsroom/src/domain/permissions.ts
  - examples/nextjs-newsroom/src/domain/policies.ts
  - examples/nextjs-newsroom/src/domain/roles.ts
  - examples/nextjs-newsroom/src/server/layer.ts
  - examples/nextjs-newsroom/test/devtools-routes.test.ts
  - examples/plain-page/README.md
  - examples/plain-page/e2e/a11y.spec.ts
  - examples/plain-page/e2e/isolation.spec.ts
  - examples/plain-page/e2e/keyboard.spec.ts
  - packages/core/README.md
  - packages/core/src/PortDescription.ts
  - packages/core/src/PortDoubles.ts
  - packages/core/test/PortDescription.test.ts
  - packages/core/test/PortReplyAfter.test.ts
  - packages/devtools-ui/README.md
  - packages/devtools-ui/package.json
  - packages/devtools-ui/src/Clipboard.ts
  - packages/devtools-ui/src/IslandOptions.ts
  - packages/devtools-ui/src/Mount.ts
  - packages/devtools-ui/src/MountDevtools.ts
  - packages/devtools-ui/src/MountRecord.ts
  - packages/devtools-ui/src/PagePause.ts
  - packages/devtools-ui/src/dock/Log.tsx
  - packages/devtools-ui/src/dock/Popover.tsx
  - packages/devtools-ui/src/dock/Renderer.tsx
  - packages/devtools-ui/src/dock/Shell.tsx
  - packages/devtools-ui/src/dock/panels/ChangesPanel.tsx
  - packages/devtools-ui/src/dock/panels/Inspector.tsx
  - packages/devtools-ui/src/dock/panels/PolicyTree.tsx
  - packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx
  - packages/devtools-ui/src/dock/panels/TracePanel.tsx
  - packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx
  - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
  - packages/devtools-ui/src/effect-ui/Recorded.ts
  - packages/devtools-ui/src/effect-ui/TimeTravel.ts
  - packages/devtools-ui/src/effect-ui/TimeTravelLive.ts
  - packages/devtools-ui/src/effect-ui/TimeTravelOff.ts
  - packages/devtools-ui/src/effect-ui/TimeTravelService.ts
  - packages/devtools-ui/src/effect-ui/index.ts
  - packages/devtools-ui/src/mount/Eager.ts
  - packages/devtools-ui/src/mount/OnDemand.ts
  - packages/devtools-ui/src/state/Announcer.ts
  - packages/devtools-ui/src/state/ChangesSession.ts
  - packages/devtools-ui/src/state/Grid.ts
  - packages/devtools-ui/src/state/GridSession.ts
  - packages/devtools-ui/src/state/GuardsView.ts
  - packages/devtools-ui/src/state/InspectorView.ts
  - packages/devtools-ui/src/state/LogRow.ts
  - packages/devtools-ui/src/state/PageSession.ts
  - packages/devtools-ui/src/state/PointsSession.ts
  - packages/devtools-ui/src/state/Shell.ts
  - packages/devtools-ui/src/state/StatusStrip.ts
  - packages/devtools-ui/src/state/StopCard.ts
  - packages/devtools-ui/src/state/Tabs.ts
  - packages/devtools-ui/src/state/TraceLayout.ts
  - packages/devtools-ui/src/state/WhyNotView.ts
  - packages/devtools-ui/src/styles/Stylesheet.ts
  - packages/devtools-ui/test/Clipboard.test.ts
  - packages/devtools-ui/test/Preset.remedies.test.ts
  - packages/devtools-ui/test/Preset.test.ts
  - packages/devtools-ui/test/dock/ChangesPanel.test.ts
  - packages/devtools-ui/test/dock/InspectorViews.test.ts
  - packages/devtools-ui/test/dock/Log.test.ts
  - packages/devtools-ui/test/dock/LogColumns.test.ts
  - packages/devtools-ui/test/dock/PagePause.test.ts
  - packages/devtools-ui/test/dock/Panels.test.ts
  - packages/devtools-ui/test/dock/Popover.test.ts
  - packages/devtools-ui/test/dock/RemediesAbsent.test.ts
  - packages/devtools-ui/test/dock/Shell.test.ts
  - packages/devtools-ui/test/dock/TracePanel.test.ts
  - packages/devtools-ui/test/dock/WhyNotPanel.test.ts
  - packages/devtools-ui/test/effect-ui/PagePause.test.ts
  - packages/devtools-ui/test/effect-ui/Recorded.test.ts
  - packages/devtools-ui/test/effect-ui/TimeTravel.canary.test.ts
  - packages/devtools-ui/test/effect-ui/TimeTravel.test.ts
  - packages/devtools-ui/test/effect-ui/counter.ts
  - packages/devtools-ui/test/effect-ui/support.ts
  - packages/devtools-ui/test/host-kinds/HostKinds.test.tsx
  - packages/devtools-ui/test/ported/DecisionLog.test.ts
  - packages/devtools-ui/test/ported/Dock.test.ts
  - packages/devtools-ui/test/ported/Inspector.test.ts
  - packages/devtools-ui/test/state/Announcer.test.ts
  - packages/devtools-ui/test/state/ChangesSession.test.ts
  - packages/devtools-ui/test/state/Grid.property.test.ts
  - packages/devtools-ui/test/state/Grid.test.ts
  - packages/devtools-ui/test/state/GuardsView.test.ts
  - packages/devtools-ui/test/state/InspectorView.test.ts
  - packages/devtools-ui/test/state/LogRow.test.ts
  - packages/devtools-ui/test/state/PageSession.test.ts
  - packages/devtools-ui/test/state/PointsSession.test.ts
  - packages/devtools-ui/test/state/Shell.test.ts
  - packages/devtools-ui/test/state/StatusStrip.test.ts
  - packages/devtools-ui/test/state/Tabs.test.ts
  - packages/devtools-ui/test/state/TraceLayout.test.ts
  - packages/devtools-ui/test/state/WhyNotView.test.ts
  - packages/devtools-ui/test/support/denials.ts
  - packages/devtools-ui/test/support/fixtures.ts
  - packages/devtools-ui/test/support/records.ts
  - packages/devtools-ui/test/surface.test.ts
  - packages/devtools-ui/test/surface.tst.ts
  - packages/devtools-ui/vitest.config.ts
  - packages/devtools/README.md
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/DiagnosticsWire.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/DockSession.ts
  - packages/devtools/src/model/ModelBounds.ts
  - packages/devtools/src/model/PortCalls.ts
  - packages/devtools/src/model/RawRecord.ts
  - packages/devtools/src/model/RemediesGrant.ts
  - packages/devtools/src/model/RemoteDiagnostics.ts
  - packages/devtools/src/model/SimulationSession.ts
  - packages/devtools/src/model/TimelineDiff.ts
  - packages/devtools/src/model/TimelineDiffText.ts
  - packages/devtools/src/model/TraceText.ts
  - packages/devtools/src/model/TraceView.ts
  - packages/devtools/src/model/WhatIf.ts
  - packages/devtools/src/model/WhyNot.ts
  - packages/devtools/src/model/WhyNotRun.ts
  - packages/devtools/src/model/WhyNotSession.ts
  - packages/devtools/src/model/WhyNotText.ts
  - packages/devtools/src/server/DevtoolsServer.ts
  - packages/devtools/test/agreement/Agreement.test.ts
  - packages/devtools/test/agreement/AgreementFeature.ts
  - packages/devtools/test/agreement/corpus.ts
  - packages/devtools/test/agreement/runners.ts
  - packages/devtools/test/model/ConfigureInputs.tst.ts
  - packages/devtools/test/model/ConfigureRule.test.ts
  - packages/devtools/test/model/DiagnosticsWire.test.ts
  - packages/devtools/test/model/DockModel.listeners.test.ts
  - packages/devtools/test/model/DockModel.remedies.test.ts
  - packages/devtools/test/model/DockModel.test.ts
  - packages/devtools/test/model/DockSession.test.ts
  - packages/devtools/test/model/ModelBounds.test.ts
  - packages/devtools/test/model/PortCalls.test.ts
  - packages/devtools/test/model/PortCalls.tst.ts
  - packages/devtools/test/model/RawRecord.bytes.test.ts
  - packages/devtools/test/model/RawRecord.test.ts
  - packages/devtools/test/model/RemediesGrant.test.ts
  - packages/devtools/test/model/RemoteDiagnostics.test.ts
  - packages/devtools/test/model/TimelineDiff.test.ts
  - packages/devtools/test/model/TimelineDiffText.test.ts
  - packages/devtools/test/model/TraceText.test.ts
  - packages/devtools/test/model/TraceView.test.ts
  - packages/devtools/test/model/WhyNot.test.ts
  - packages/devtools/test/model/WhyNotRemedies.test.ts
  - packages/devtools/test/model/WhyNotRun.sealed.test.ts
  - packages/devtools/test/model/WhyNotRun.test.ts
  - packages/devtools/test/model/WhyNotSession.test.ts
  - packages/devtools/test/model/WhyNotText.test.ts
  - packages/devtools/test/server/DevtoolsServer.test.ts
  - packages/devtools/test/surface.test.ts
  - packages/devtools/test/surface.tst.ts
  - packages/http/README.md
  - packages/http/src/DevtoolsCors.ts
  - packages/http/src/DevtoolsRouteAddress.ts
  - packages/http/src/DevtoolsRoutes.ts
  - packages/http/src/RemediesRoute.ts
  - packages/http/src/index.ts
  - packages/http/test/DevtoolsCors.test.ts
  - packages/http/test/DevtoolsRouteAddress.test.ts
  - packages/http/test/DevtoolsRouteAddress.tst.ts
  - packages/http/test/DevtoolsRoutes.test.ts
  - packages/http/test/RemediesRoute.test.ts
  - scripts/check-house-style.mjs
  - scripts/check-package-install.mjs
  - scripts/lib/policy-walk-scan.mjs
  - spec/README.md
  - spec/behaviors/06-services.md
  - spec/behaviors/28-devtools-screens.md
  - spec/behaviors/36-devtools-island.md
  - spec/behaviors/37-devtools-presets.md
  - spec/behaviors/38-devtools-explaining.md
  - spec/behaviors/index.yaml
  - spec/decisions/094-a-port-is-described-once.md
  - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
  - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
  - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
  - spec/decisions/index.yaml
  - spec/devtools-spec/02-screens.md
  - spec/devtools-spec/README.md
  - spec/invariants.md
  - spec/overview.md
  - spec/traceability.md
  - stryker.devtools-ui.mjs
findings:
  critical: 1
  warning: 23
  info: 22
  total: 46
  necessity: 1
status: issues_found
---

# Phase 124: Code Review Report

Three `gsd-code-reviewer` passes (Opus) at standard depth over `a3fc681ab..HEAD`, merged and renumbered here; each finding keeps its pass letter in brackets. Carried close-out items were handed to the pass that owns their files, and each has a verdict in its part's summary.

## Part A: model, http, core and scripts (69 files)

## Phase 124 (part A): Code Review Report

**Reviewed:** 2026-12-08
**Depth:** standard
**Files Reviewed:** 69 (`a3fc681ab..HEAD`, branch `devtools`)
**Status:** issues_found

### Summary

Reviewed part A of phase 124: the why-not, remedies, trace, timeline-diff and raw-record models in `@qadi/devtools`; the
remedies route and its wiring in `@qadi/http` and `devtoolsServer`; core's `PortReply.after`; and the gate scripts
(policy-walk budget, package install check 3g, stryker scope). I read every changed source file in full and checked
each claim below against the current source. For the test-gap findings I also read
`reports/mutation-devtools/mutation.json`, which is newer than the last change to the modules it covers (25cc83c22,
2026-12-07 23:55).

The core design holds. Every verdict goes through `simulate`. Runs are sequential and sealed. Calibration comes before
any branch or remedy result. The grant fails closed (only an exact 204 grants). `RemediesRoute` is guarded and cannot be
cached. I found no critical issue.

The remedies grant has two holes:
- Its server default does not require the read permission (carried N5, confirmed).
- The Simulator keeps remedy rows after the grant is withdrawn, which the why-not session does not do.

The why-not session keeps its results after the input or source they were measured under has changed.

Three new modules have real test gaps: the source passed to calibration, the blocker reading, and the session's grant
sync. Mutants survive on each of these code paths.

Carried items:
1. **N5**: confirmed. **WARNING**, see WR-01.
2. **BEH-QD-973 cited for 976** in the `WhyNotRemedies.test.ts` header: confirmed. **INFO**, see IN-01. Two sibling
   headers have the same kind of drift.
3. **Mutation scores**:
   - `ModelBounds.ts` 75 and `Verdict.ts` 70: **not owned by this phase, and not a defect of it.** The two rows this
     phase added to `ModelBounds` (`remediesGrant`, `whyNot`) have every mutant killed. The six survivors are on the
     older `pendingBatch` and `portCalls` guards (`ModelBounds.ts:135`, `:144`). `Verdict.ts` is unchanged in this
     range. Its no-coverage mutants are `withheldSentence` (`:43`) and the `Withheld` arm (`:102-104`), which
     `simulate` outcomes never reach.
   - Among the new modules near the bar, the real gaps are in `WhyNotRun` (WR-04), `WhyNot` (WR-05) and
     `WhyNotSession` (WR-06). `TimelineDiff` and `TraceView` have smaller gaps (IN-07).
   - The other survivors are equivalent mutants: guards that exist only for type narrowing, such as
     `TimelineDiff.ts:365`, `:367`, `:402` and `WhyNotRun.ts:135`, `:306`, `:337`.

### Warnings

### WR-01: [A] The remedies route's default policy does not require the read permission (N5)

**File:** `packages/devtools/src/server/DevtoolsServer.ts:230`, `packages/http/src/DevtoolsRoutes.ts:81` (doc at `:38-43`)
**Issue:** Both constructors default `remedies.policy` to `hasPermission(remedies.permission)` alone.
`DevtoolsRoutes.ts:42` says "It is guarded by this permission alone". The documentation says the opposite:
`packages/devtools/README.md:71-74` says "guard the route with a policy that requires **both**", and so does
`packages/http/README.md:156-158`. Both examples also pass `allOf([read, remedies])`. So the documented recommendation
is not the default, and every host has to override the default to get it.

Failure scenario: a host grants the remedies permission to a support role that does not hold read, and passes no
`policy`. `/__remedies` then answers 204 to a viewer who may not read the decisions. That is exactly what the README
says must never happen ("a viewer who may not read the decisions is never told they may see how to change them"). The
dock still computes nothing without records, so no recipe leaks. But the grant itself is disclosed, and the policy that
is in force is not the documented one.

The owner prefers the complete option and accepts breaking changes. ADR-QD-246 line 128 records the current default
("as the read side does"), so the fix needs an ADR amendment and the BEH-QD-977 text.

**Fix:** Compose the read guard into the default in both places, and drop the "alone" sentence:
```ts
// DevtoolsServer.ts, inside devtoolsServer (policy is the read policy computed above)
remediesRoute(
  remedies.permission,
  remedies.policy ?? allOf([policy, hasPermission(remedies.permission)]),
  routeOptions,
)
// DevtoolsRoutes.ts
remediesRoute(remedies.permission, remedies.policy ?? allOf([policy, hasPermission(remedies.permission)]), options)
```
Add one server test and one routes test: a holder of remedies alone gets 403, a holder of both gets 204.

### WR-02: [A] A Simulator sweep keeps its remedy rows after the grant is withdrawn

**File:** `packages/devtools/src/model/SimulationSession.ts:214-220` and `:582-586`; `packages/devtools/src/model/DockModel.ts:622`
**Issue:** `setRemedies(false)` changes only the stated plan. Its doc says "a result shown stays, like the choice of a
source", and the body only calls `commit()`, so `run` keeps the old `WhatIfReport`. The island's `WhatIfTable.tsx:125`
paints `report.rows` without reading the grant. A sweep run while the grant read `Granted` therefore keeps its remedy
rows (the `Strengthen` edits `remedyEdits` built) and its `skipped` remedy footnotes on screen after the grant becomes
`NotGranted`.

INV-QD-485 says "Without an exact remedies grant no remedy text, section or control is in the dock, in Why not **or in
the Simulator**". `WhyNotSession` handles the same event correctly: a withdrawn grant drops the report and interrupts
the run (G3). The Simulator does not.

Failure scenario: the host reconfigures the mount with another `url` or other `headers`. `Mount.ts` `startPoll` resets
the grant, `configure` sets `NotGranted`, and `setRemedies(false)` runs, but the earlier sweep's remedy rows stay painted
for a server that has not granted them.

**Fix:** When `granted` goes from true to false and the held run is a `Sweep`, clear the run, or strip the remedy rows
and `skipped` from its report, as `WhyNotSession.sync` does:
```ts
setRemedies: (granted) => {
  if (granted === remedies) return;
  remedies = granted;
  if (!granted && run._tag !== "Idle" && run.kind === "Sweep") { runs.stop(); run = { _tag: "Idle" }; }
  commit();
},
```
(Adapt to the real `RunState` shape.) Add a `DockModel.remedies` test: Granted, sweep, configure NotGranted, and the
snapshot holds no remedy row.

### WR-03: [A] Why-not results outlive the input and source they were measured under

**File:** `packages/devtools/src/model/WhyNotSession.ts:174-195` and `:206-223`
**Issue:** `flow.evaluated` and `flow.report` are reset only on a selection-key change or a grant withdrawal. `stateOf`
recomputes both plans from the current `inputOf(entry)` and `prepared()` on every Simulator keystroke or source change,
but it returns the old results with them. A result carries neither the input nor the source it ran with, so the panel
cannot even say that it is stale.

INV-QD-488 ties a shown branch result or remedy to "the same input and source" that reproduced the decision.

Failure scenario: a reviewer runs Verify remedies under `Fixtures`, sees "✓ verified: this would allow", then switches
the Simulator to `Live` or edits a fixture field. The verified line stays beside a plan that now says "against your live
resolvers", so it reads as verified against data it was never run on.

**Fix:** Record what a result was measured under, and drop it, or mark it stale, when that changes:
```ts
interface Flow { /* … */ readonly measuredUnder: { readonly input: SimulationInput; readonly source: SourceChoice } | undefined }
// in stateOf: if held.measuredUnder differs (Equal.equals) from the current input/source, evaluated/report are undefined
// (or carry a `stale: true` the view words).
```
Add a session test: evaluate all, then edit the form, and `evaluated` is gone or marked stale.

### WR-04: [A] Nothing tests that calibration and combined fixes run on the session's source

**File:** `packages/devtools/src/model/WhyNotRun.ts:92` and `:352`
**Issue:** The mutants that replace `{ source }` with `{}` in `calibrate`, and `{ source: source.source }` with `{}` in
the combined-fix run, both **survive** (`reports/mutation-devtools/mutation.json`). In both cases the run falls back to
`simulate`'s default source, and no test notices. The `skipped` dedupe (`:381-384`) also survives.

Failure scenario: a refactor drops the source argument. Calibration then replays under the default source while the
leaves or remedies run under `Live`, which is exactly the "measured against other answers" case INV-QD-488 and
T-124-06/T-124-27 exist to stop. Every test stays green.

**Fix:** Add a run whose calibration agrees with the record only under the chosen source:
- A `Live` attribute port answers what the record saw, and the fixture default answers otherwise. Expect `Evaluated`
  under `Live`. Without the source it would be `NotCalibrated`.
- A combined fix whose `VerifiedAllow` holds only with the live answer.
- Two branches that skip the same requirement, expecting one `skipped` entry.

### WR-05: [A] The blocker reading's "only through denied nodes, never into a Deny row" rule has no test

**File:** `packages/devtools/src/model/WhyNot.ts:150-180`
**Issue:** 17 mutants survive in `blockers`:
- The `node.status === "Denied"` guards of `All`, `Any`, `Named` and `Owing` (`:161-164`) can be forced to `true`.
- The `Table` emit filter (`:168`) can be removed.
- `descend` can be made to enter `Deny` rows (`:177`).

The doc (`:147-148`) states the rule these mutants break, and no test pins it. The agreement `whyNot` member checks only
that each blocker's own part agrees with `evaluate`, not that a blocker comes from a part that mattered.

Failure scenario: a regression descends into an allowed `anyOf` under a denied `allOf`. For example
`allOf([anyOf([not(x), y]), z])`, where `y` holds and `x` holds. The `anyOf` is allowed through `y`, but its `not(x)`
child is denied, so the reading lists "A negated requirement held: not x" as a blocker of a decision it did not block.
Tests stay green.

**Fix:** Add `WhyNot.test.ts` cases built from real denials:
- The `allOf([anyOf([not(x), y]), z])` example: no `NegatedHeld`.
- A table whose `Deny` row is denied and holds a denied negation: no blocker from inside the row.
- A denied table with an allowed permit row that holds a denied `not`: no blocker.

### WR-06: [A] Nothing tests that the session keeps a granted report when its selection store republishes

**File:** `packages/devtools/src/model/WhyNotSession.ts:213-222` and `:199-203`
**Issue:** The mutant `Granted || !holdsRemedies` → `Granted && !holdsRemedies` at `:215` survives, as do the
`stopped` rewrites at `:214`, `:220` and `:221`. `sync` runs on every publish of the selection store, which is the
dock session's whole snapshot (tab, filters, selection). Under that mutant, a granted viewer's remedy report, or a
verification in flight, would be dropped on any tab change, and no test catches it. The no-coverage mutants at
`:199-203` show that the stop callback for a run that ends on a defect never runs in a test.

Failure scenario: a refactor that inverts or narrows the early return passes CI, and the next tab switch after
"Verify remedies" erases the report or interrupts the run.

**Fix:** Add session tests:
- Granted, verify, change the dock tab, change it back: the report and `stopped` are unchanged and no run was
  interrupted.
- Withdraw the grant with `stopped: "evaluateAll"` held: `stopped` is kept.
- An engine that dies: the state returns to `Ready` with `stopped` set to that run.

### Info

### IN-01: [A] Test headers cite the wrong BEH ids

**File:** `packages/devtools/test/model/WhyNotRemedies.test.ts:2`, `packages/devtools/test/model/WhyNotRun.test.ts:2`, `packages/devtools/test/model/WhyNotSession.test.ts:2`
**Issue:**
- `WhyNotRemedies.test.ts` cites BEH-QD-973 (the branch bound) for verified remedies, which is BEH-QD-976 (carried
  item 2, confirmed).
- `WhyNotRun.test.ts` cites BEH-QD-972 for evaluate-all, which is BEH-QD-974, plus 975 for calibration.
- `WhyNotSession.test.ts` cites 972 and 973 for a session that pins 974 to 978.

A reader who follows the id lands on the wrong requirement.
**Fix:** Use 976 (and 975) in `WhyNotRemedies.test.ts`, 974 and 975 in `WhyNotRun.test.ts`, and 974 to 978 in
`WhyNotSession.test.ts`.

### IN-02: [A] The unkeyable sentence gives only one of the five reasons a record cannot be keyed

**File:** `packages/devtools/src/model/TimelineDiffText.ts:84-86`, against `packages/devtools/src/model/TimelineDiff.ts:184-206`
**Issue:** `questionKeyOf` refuses a record in five cases:
- total erasure
- an erased resource id
- erased fields or text on a resource with no id
- an inline policy with no content hash
- a resource with no canonical text (for example a `Date` field from an in-process sink, or `NaN`)

The scope line always says "because its resource id was erased", which is false in four of the five cases.
**Fix:** Word the line by what is true in every case ("could not be keyed: its resource or policy could not be
identified"), or count each reason separately in `TimelineDiff` and word each one.

### IN-03: [A] Necessity, already defended elsewhere: `pointOrder` repeats the timeline's own order

**File:** `packages/devtools/src/model/TimelineDiff.ts:338-341`, `:367-371`
**Category:** necessity
**Issue:** `ingest` keeps `Timeline.entries` in `sinkRecordOrder`, with ties in arrival order (`Timeline.ts`
`place`/`firstAfter`, and its header "may assume they are ordered"). So `pointOrder` always agrees with index order. The
surviving `<= 0` → `< 0` mutant at `:367` confirms that a tie can never happen. If an unordered `Timeline` were a
supported input, the code would be wrong in a different way: the scan at `:377-389` reads array order while
`earlier`/`later` come from `pointOrder`, so the two can disagree. This is Info because a hand-built `Timeline` can
still be passed to the public `timelineDiff`.
**Fix:** Compare `indexA < indexB` and delete `pointOrder` and `recordOf`. Otherwise, make the scan follow `pointOrder`
too.

### IN-04: [A] A call with a duration but no outcome is drawn as finished in one view and in flight in the other

**File:** `packages/devtools/src/model/TraceView.ts:232`, `:250`; `packages/devtools/src/model/TraceText.ts:106-111`
**Issue:** On the wire, `durationMillis` and `outcome` are independently optional (`DiagnosticsWire.ts` `PortCallWire`).
`sequenceOf` treats a call that lacks either one as `InFlight`. `traceText.callRow` prints its duration. So a row from
an older or malformed server body is shown finished in the waterfall and in flight in the sequence, which breaks the
module's own claim (`TraceView.ts:6`) that the two can never disagree about a number.
**Fix:** Make one predicate decide "finished" and use it in both views. For example, `callOf` drops a duration that
comes without an outcome, or the wire schema refuses one without the other.

### IN-05: [A] The plan read builds a live recorder on every recompute

**File:** `packages/devtools/src/model/WhyNotSession.ts:182`, using `packages/devtools/src/model/SimulationSession.ts:653`
**Issue:** `stateOf` calls `deps.simulation.prepared()`, which calls `prepareSource`. For `Live` that builds a
`capturing(ports)` recorder (`SimulationSource.ts:250-253`), and it happens on every keystroke in the Simulator form,
only to state a plan. `SimulationSource.ts:306` names `describeSource` as the read for "enough for `causesIO`" without
running anything.
**Fix:** Plan from `describeSource(...)` (its `refusal` and `source`), and call `prepared()` only in `start`.

### IN-06: [A] The trace summary counts interrupted calls as failed

**File:** `packages/devtools/src/model/TraceText.ts:92-98` and `:56-60`
**Issue:** `summary` counts every `Failed` outcome as "N failed", including `kind: "Interrupted"`, while the row for
the same call reads "interrupted". The summary then reports a failure that the row does not.
**Fix:** Count `kind !== "Interrupted"` for "failed" and, if needed, add an "N interrupted" part.

### IN-07: [A] Smaller test gaps in the new diff and trace modules

**File:** `packages/devtools/src/model/TimelineDiff.ts:270`, `:311`, `:379`; `packages/devtools/src/model/TraceView.ts:127`, `:138-140`
**Issue:** These mutants survive:
- `TimelineDiff.ts`: no diff over a timeline that holds a `TimelineOrphan` (`:379`, mutated to `true`, would crash on
  `entry.decision`), an unhashable policy (`:311`), or an obligation with no canonical text (`:270`).
- `TraceView.ts`: no test reads a non-`Decided` record's duration from the collector's evaluation row (`:138-140`).
  That row is the reason the evaluation rows were added. The mapping of a `Withheld` record's `kept` (`:127`) is
  also untested.

**Fix:** One test for each: an orphan placed between the points, a failed record whose `durationMillis` comes from
`log.evaluations`, and a withheld `kept: "Deny"` read as `Decided`.

### IN-08: [A] The policy-walk budget does not see a walk that avoids the six names

**File:** `scripts/lib/policy-walk-scan.mjs:20-44`; `scripts/check-house-style.mjs:5236-5250`
**Issue:** The scan counts only identifiers. A walk written as `policy._tag === "AllOf"` with `policy.policies`, or as
`Core["childrenOf"]` through a namespace import, names none of the six walk names, and the scan counts nothing.
AGENTS.md section 6 documents only the `Match.tags*` blind spot. Separately, `fetchRemediesGrant` and `getOnce`
(`RemediesGrant.ts:28`, `RemoteDiagnostics.ts:204`) are effectful functions with no `Effect.fn` span, while
`fetchDiagnostics` has one (AGENTS.md section 5).
**Fix:** Also count a string literal equal to one of the policy tags (`POLICY_TAGS`) when it is compared with `_tag`,
and an element access whose key is one of the six names. Otherwise, list those forms in AGENTS.md's "Not read"
sentence. Wrap `fetchRemediesGrant` in `Effect.fn("qadi.devtools.fetchRemediesGrant")`.

---

_Reviewed: 2026-12-08_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## Part B: the devtools-ui island (86 files)

## Phase 124 (part B, `@qadi/devtools-ui`): Code Review Report

**Reviewed:** 2026-12-08T06:45:00Z
**Depth:** standard
**Files Reviewed:** 86
**Status:** issues_found

### Summary

Part B is the island's side of phase 124: the Inspector's four sub-views, the Log's `id` and `policy` columns and A/B
marks, the Changes tab, the trace waterfall and sequence, Raw JSON with the clipboard, the remedies grant probe, the lens
popover's closest line, and the Effect UI page pause (`effect-ui/TimeTravel*`, `state/PageSession.ts`). I read every
source file in scope against `a3fc681ab..HEAD`, checked the called `@qadi/devtools` stores where the island's behaviour
depends on them (`WhyNotSession`, `StatedRun`, `TimelineStore`, `DockSession`, `RemediesGrant`) and the installed
`effect/ui` runtime (`MessageLog`, `BrowserHost`, `internal/recorder.js`, `internal/runtime.js`).

The views are careful. Absent-not-disabled remedies, the CSSOM-only geometry, per-mount ids and the closed sub-view
union all hold. The defects are mostly in the page pause and in the state the dock keeps between records:

- **The page pause compares log positions across sessions (CR-01).** Each Effect UI root runtime numbers its own
  entries from 1, and a hot remount starts a new session. So under HMR, or on a page with two recorded roots, pausing at
  a row can silently paint the live state.
- A failed move of the pause can leave the page painted with no Resume control (WR-12).
- Stamps are taken from the *shown* timeline, so rows that arrive while the Log is paused get the wrong page position
  and the wrong drop count (WR-13).
- Changing the poll target within one subject keeps the old server's remedies grant until the new server answers
  (WR-11).

Carried items: (1) confirmed, WR-07. (2) confirmed, WR-08. (3) confirmed, IN-09. (4) confirmed and measured in
headless Chromium, with a fix that was measured too, WR-09. (5) confirmed, WR-10. (6) the real gaps are listed in
IN-10.

No necessity findings. I read `necessity-review.md`; the one candidate, `OnDemand.ts`'s `page` carry, is not provably
dead, because a host can provide the public `DevtoolsTimeTravel` service itself.

Verification notes: I ran `test/react/QadiDevtools.test.tsx` and `test/host-kinds/HostKinds.test.tsx` (17 passed). They
print no "synchronously unmount" error under happy-dom, so the current suite does not pin carried item 1. I measured the
toolbar with a throwaway script in the scratchpad. It adopts the real `ISLAND_CSS` into a shadow root through
`page.setContent`, with no server.

### Critical Issues

### CR-01: [B] The page pause compares one session's log position with another session's entries

**File:** `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts:60-61, 76`; `packages/devtools-ui/src/state/PageSession.ts:156-162`
**Issue:**

- **How stamping works.** `latest()` answers `log.entries().at(-1)?.seq`: the seq of whichever session wrote last.
  `PageSession.sync` stamps every newly held row with that one number. `pauseAt(seq)` then runs
  `recordedAt(own, seq)` for every registered root over that root's own session's entries.
- **Why the numbers do not compare.** In the installed runtime, seq is per recorder, and so per session:
  `internal/recorder.js:17` (`let seq = 0`, then `++seq`). `internal/runtime.js:270` builds one session per root
  `start`, so each mounted root and each hot remount gets a new session (`BrowserHost.js:452-478` registers each
  remounted root again).
- **Failure with HMR (the environment this layer exists for).** Rows logged before an edit are stamped with, say, seq
  812 of the old session. After the edit the root remounts as a new session whose entries run from 1 to 40.
  "Pause page here" on an old row folds every new-session entry with seq ≤ 812, so it paints the *current* state. The
  strip still says `page paused at 12:00:01.234`. That is a silent wrong past.
- **Failure on a page with two recorded roots.** Each root is painted at the other root's number, which can be earlier
  or later than the moment the row arrived.

A dev-only tool showing the wrong state is still incorrect behaviour of the feature's one promise (DVEXP-06, D-19).
**Fix:** Stamp each row with the position of every session, and pause each root at its own session's position. A
root that has no position in the stamp gets nothing to paint, which is the honest outcome.

```ts
// PagePause.ts
export interface PagePause {
  /** The newest seq of each session the page has recorded; empty before anything was recorded. */
  readonly latest: () => ReadonlyMap<string, number>;
  readonly pauseAt: (at: ReadonlyMap<string, number>) => Effect.Effect<PauseReport, PauseFailed>;
  readonly resume: Effect.Effect<void>;
}
// TimeTravelLive.ts
latest: () => {
  const last = new Map<string, number>();
  for (const entry of log.entries()) last.set(entry.session, entry.seq);
  return last;
},
// in pauseAt, per root:
const seq = at.get(root.session);
const state = seq === undefined ? () => undefined : recordedAt(own, seq); // a session born after the stamp falls back
// PageSession.ts: Stamp = { at: number; positions: ReadonlyMap<string, number> }; "not recorded" when positions is empty.
```

Pin it with a `TimeTravel.test.ts` case. Mount a root, record, stamp, unmount it, mount the same component again (a new
session), then pause at the old stamp. The new root must come back `fellBack` and must not be painted at its newest
state.

### Warnings

### WR-07: [B] Carried item 1, confirmed. The island unmounts its React root inside the host's React commit

**File:** `packages/devtools-ui/src/dock/Renderer.tsx:75`; reached from `packages/devtools-ui/src/Mount.ts:465` (`unmount`) and `packages/devtools-ui/src/Mount.ts:352` (`rebuild`)
**Issue:** The unmount runs synchronously from start to finish:

- `QadiDevtools`'s layout-effect cleanup calls `mounted.unmount()`.
- `unmount` calls `Effect.runFork(Fiber.interrupt(fiber))`. In effect 4.x, `interruptUnsafe` on a fiber parked in
  `Effect.never` calls `this.evaluate(...)` at once (`internal/effect.js:383-400`).
- The program's scope therefore closes synchronously, and the renderer's finalizer `react.unmount()` runs while the
  host's React is in its commit phase.

React 19.3.1 checks `(executionContext & (RenderContext | CommitContext)) !== NoContext` and logs "Attempted to
synchronously unmount a root while React was already rendering" (`react-dom-client.development.js:31050`).

The same thing happens on a subject change: `QadiDevtools`'s `useEffect` calls `configure`, which calls `rebuild`.
`rebuild` runs synchronously in a passive-effect flush, which React also runs under `CommitContext`, and reaches
`Scope.close(previous.scope)` and then `react.unmount()`.

Production only defers the work. Development logs an error, and with `next dev` and HMR connected the error overlay
drove the endless reload plan 23 saw. The existing happy-dom suite does not surface it (I ran it: no stderr).
**Fix:** Defer only React's own unmount. The finalizers keep their order, and the container and host are still removed
synchronously, so StrictMode's immediate remount still finds `MOUNTED` cleared and a fresh host.

```tsx
(react) =>
  Effect.sync(() => {
    // A host's React may be mid-commit (a layout cleanup, or a passive effect that configured a new subject); React
    // refuses a synchronous unmount there, so the root goes once the current commit is done.
    queueMicrotask(() => react.unmount());
  }),
```

Pin both paths in `test/react/QadiDevtools.test.tsx`:

- **Unmount path.** `vi.spyOn(console, "error")`, render `<StrictMode><QadiDevtools subjectKey="a"/></StrictMode>`,
  then `unmount()`. Assert that no call matches `/synchronously unmount/`.
- **Subject-change path.** Rerender with `subjectKey="b"` and assert the same.
- **The root really goes.** After `await Promise.resolve()`, the old island root has no children.

Watch it fail first. If happy-dom keeps it silent, run the same assertion in the plain-page Chromium e2e with a
`page.on("console")` listener.

### WR-08: [B] Carried item 2, confirmed. "clear view" keeps points A and B, and the Changes tab then blames the log's bound

**File:** `packages/devtools-ui/src/dock/Log.tsx:175`; `packages/devtools-ui/src/state/ChangesSession.ts:259-271`
**Issue:** `clear view` calls `model.timeline.clear()` and nothing else, and `PointsSession` still holds A (and B). On
the next refresh, `viewOf` finds A missing and answers `timelineDiffText.pointEvicted("A")`. With both points set,
`timelineDiff` answers `PointEvicted`. The card reads "Point A has scrolled out of the log. The log is bounded and
dropped that row to make room", but the user cleared the view and nothing was dropped. The `c` key then keeps refusing
or comparing against a key that no longer exists.

The Inspector has the same wrong cause after a clear ("That decision has scrolled out of the log — the buffer is
bounded"). That predates this phase but is the same root cause.
**Fix:** A clear of the view clears the comparison, through one command in state so the renderer only forwards it.
For example, add `clearView: () => { points.clear(); }` to `ChangesSession` and have the button call
`model.timeline.clear(); changes.clearView();`. Pin it in `ChangesSession.test.ts`: mark A, compare B, clear the
timeline through the button, and the view is `NO_COMPARISON`, not a `PointEvicted` card.

### WR-09: [B] Carried item 4, confirmed and measured. The Log toolbar needs 1,279 to 1,700 px in a 1,248 px row

**File:** `packages/devtools-ui/src/dock/Log.tsx:136-196`; `packages/devtools-ui/src/styles/Stylesheet.ts:152-155`
**Issue:** I measured in headless Chromium, with the real `ISLAND_CSS`, a 1280×800 viewport and a bottom dock, so the
toolbar row is 1,248 px. Each item's width in px:

| Item | Width |
| ---- | ----- |
| filter | 211 |
| Environment segment, two environments | 178 |
| Verdict segment | 279 |
| `live` | 47 |
| `clear view` | 90 |
| counts line | 246 |
| `Mark as point A` | 126 |
| "Select a row to mark." | 152 |
| `Compare with A` | 119 |
| "Select a row to compare." | 173 |

Gaps are 8 px each.

- **What overflows.** Before this phase the toolbar used about 1,091 px and fit. The four flex items plan 19 added
  take about 600 px more.
- **Every case wraps.** The result is 72 px, the reported two lines, in all four cases I measured: one or two
  environments, with or without a selected row.
- **Even the smallest case wraps.** With one environment and a row selected, so no reason is shown, the toolbar still
  needs 1,279 px. Hiding the reasons alone cannot fix it.

**Fix (measured):** Each step below keeps to `Stylesheet.test.ts`, which refuses only literal padding/margin/gap
steps. Measured with these four steps, the toolbar is one 32 px line in every case I tried, three environments
included.

1. **Move the counts line out of the toolbar** into the status strip, as a strip item. It is a status, not a control,
   and the strip is already its own row.
2. **Show one shared reason for the pair.** `PointsSession` would answer `pointsReason(points, selected)`, and both
   buttons' `aria-describedby` would name the one span. Shorter words: "Select a row first.", "Mark point A first.",
   "Select another row.". The words change the UI-SPEC copy, so they need the owner's sign-off.
3. **Make that reason the line's flexible item.** Add `.qd-log-toolbar > .qd-points-reason { flex: 1 1 0; min-width: 0;
   overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`. Repeat the reason in `title`. Its full text
   stays the buttons' description, so a fourth environment truncates the reason instead of wrapping the row.
4. **Bound the filter input** with `.qd-log-toolbar .qd-input { width: 144px; }`.

Then pin it in the plain-page e2e: at 1280 px the `.qd-log-toolbar` height equals one control row (32 px), both with no
selection and with a row selected.

### WR-10: [B] Carried item 5, confirmed. The time-travel wiring makes a vanishing dock the natural result, and nothing guards it

**File:** `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts:5-6, 22-24, 109-111`; `packages/devtools-ui/src/effect-ui/TimeTravel.ts:1-18`; `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts:53-74`
**Issue:**

- **The documented form is the broken one.** `devtoolsMount`'s doc comment gives the usage as
  `h.div.onMount(devtoolsMount({ url: "/api", gates, subjectKey }))` inside the app. It also says the body picks up the
  pause "when `devtoolsTimeTravel()` was provided". Providing the layer to the client mount and using the wrapper as
  documented puts the dock inside a root that `Controllables` registers.
- **What the first pause does.** `pauseAt` pauses every registered root. `BrowserHost` hides the paused root's
  container (`BrowserHost.d.ts`, `Controllable` docs), so the first "Pause page here" hides the dock together with its
  own Resume control.
- **There is no visible way out.** The only escape is the toggle chord (collapse, which calls `resume`), and nothing on
  screen says so.
- **The correct arrangement takes internals.** It needs a second root that overrides `BrowserHost.Controllables` with
  a hand-written no-op and `MessageLog` with `noop` (`examples/effect-ui-newsroom/src/client/main.ts:97-105`). Only the
  README states it (`packages/devtools-ui/README.md:328-330`); neither public doc comment does.
- **A second trap.** `devtoolsTimeTravel()` builds a new recorder on every call. A host that calls it once for the app
  root and once for the dock root gets two unrelated logs, and every row reads "not recorded".

**Fix:**

1. **A guard in the wrapper.** In `DevtoolsMount.ts`, wrap the pause handed to the island. After `pauseAt` succeeds,
   if the dock's own node is no longer rendered, resume at once and fail with the reason. The wrapper already holds the
   node, and `effect-ui/` may touch it.

   ```ts
   const guarded = (node: Element, page: PagePause): PagePause => ({
     ...page,
     pauseAt: (at) =>
       page.pauseAt(at).pipe(
         Effect.flatMap((report) =>
           node.isConnected && node.checkVisibility()
             ? Effect.succeed(report)
             : page.resume.pipe(
                 Effect.andThen(new PauseFailed({ reason: "the dock is inside the page it pauses; mount it in a root of its own" })),
               ),
         ),
       ),
   });
   ```

2. **Doc comments.** State the own-root rule, and that one `devtoolsTimeTravel()` value must be shared, in the doc
   comments of `devtoolsMount` and `devtoolsTimeTravel`, not only in the README.
3. **Optional helper.** Export a small `devtoolsApart` layer (no-op `Controllables` plus `MessageLog.noop`) so a host
   does not hand-write effect/ui internals.
4. **Test.** Pin the guard in `test/effect-ui/PagePause.test.ts` with a dock mounted inside the registered root: the
   pause fails with that reason and the page is live.

### WR-11: [B] A poll restart within one subject keeps the previous server's remedies grant

**File:** `packages/devtools-ui/src/Mount.ts:439-443` (with `startPoll` at `:288-293`)
**Issue:** `configure` with the same `subjectKey` but a different poll target (a new `url`, `credentials`, interval, or
a `headers` Effect of new identity, since `samePollTarget` compares headers with `Object.is`) does two things in this
order:

1. It calls `self.model.configure(inputsFor(self, next, …))` while `self.grant` still holds the old server's
   `Granted`.
2. Only after that does `startPoll` set `self.grant = undefined`.

So the model shows remedies for the new server until that server's first reading lands, even though the comment at
`:290` says "the one answered for the replaced poll is not carried over". That defeats T-124-31's rule that only the
probe's own answer grants a mount with a `url`.

A React host that writes `headers={Effect.succeed({...})}` inline restarts the poll on every render, so the grant
cycles through three states: stale `Granted`, then `NotGranted` at the next reading, then `Granted` after the probe.
The remedies section appears and disappears from the DOM each time. No test covers an in-run poll restart; the only
grant test changes `subjectKey`, which is a rebuild.
**Fix:** Clear the grant before the model hears the new target, and keep the refused-configure guarantee by
restoring it if the model refuses:

```ts
if (next.subjectKey === self.options.subjectKey) {
  const target = pollTargetOf(next);
  const restarts = !samePollTarget(self.poll?.target, target);
  const held = self.grant;
  if (restarts) self.grant = undefined; // another server is another grant, from the first configure on
  try {
    self.model.configure(inputsFor(self, next, restarts ? undefined : self.polled));
  } catch (refused) {
    self.grant = held;
    throw refused;
  }
  self.options = next;
  if (restarts) startPoll(self, target);
}
```

Pin it in `Preset.remedies.test.ts`: granted on `/api`, then `configure({ ...options, url: "/other" })`, and the
store reads `NotGranted` immediately.

### WR-12: [B] A pause that fails while moving leaves the page painted, with no Resume control anywhere

**File:** `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts:62-65`; `packages/devtools-ui/src/state/PageSession.ts:195-199, 207, 173-176`
**Issue:** When the page is already paused at row X and the reader pauses at row Y, `pauseAt` repaints the roots in
order. If one root's `pause` dies (its type is `Effect<Painted>`, so the failure is a defect):

1. `pauseAt` resumes only the roots it repainted in this call (`done`) and sets `paused = []`.
2. Roots that were paused at X but not yet reached in this pass stay painted. With one root, "pause removes its copy
   and leaves the page as it was" leaves it paused at X.
3. They are no longer in `paused`, so nothing will ever resume them.
4. `PageSession` sets the state to `Failed` and forgets the prior `Paused`.
5. `resume()` returns early, because it acts only on `Paused` or `pausing`.
6. The scope finalizer resumes only on `Paused` or `pausing`.

**Failure:** after one failed move the page stays painted. Every row offers `Pause page here`, the strip says nothing,
collapse and unmount resume nothing, and only a reload brings the page back.
**Fix:**

- In `TimeTravelLive`, on failure resume `done` and every previously paused root:
  `const held = paused; … yield* Effect.forEach([...new Set([...done, ...held])], (p) => p.resume, { discard: true })`.
- In `PageSession`, make the failure branch say the truth. Either the page is live (because the adapter resumed
  everything), or `resume()` also acts on `Failed`.
- Test the move-then-fail case with a fake page whose second `pauseAt` dies. The page must end live and the state
  `Failed`.

### WR-13: [B] Stamps are taken from the shown timeline, so rows that arrive while the Log is paused get the wrong page position and the wrong drop count

**File:** `packages/devtools-ui/src/state/PageSession.ts:155-171`; `packages/devtools-ui/src/state/ChangesSession.ts:235-247, 276-279`
**Issue:**

- **Where stamps come from.** Both sessions stamp an entry when it first appears in `model.timeline.getSnapshot()`.
  While the Log's `live`/`paused` toggle is on, that snapshot is the frozen view (`TimelineStore.ts`: `setPaused`
  keeps `frozen`), and records that arrive in the meantime are not in it.
- **When they get stamped.** Those records first appear when the reader un-pauses the Log, and are stamped then.
- **Page pause.** The rows get `latest()` at un-pause time. "Pause page here" on one of them paints the page as it was
  when the Log was resumed, not when the record arrived. That is the opposite of D-19 ("the page's log position when
  the dock first held that entry").
- **Changes tab.** The rows get the ledger total at un-pause time, so the "{d} records were dropped between the two
  points" line is exact (`DropTotal.Exact`) and wrong. Drops that happened between such a row's arrival and the
  un-pause are counted on the wrong side of it.

Pausing the Log to read it, then comparing or pausing at a row that came in meanwhile, is an ordinary workflow.
**Fix:** Stamp at arrival, not at display. Either give `TimelineStore` a live read (`live: () => Timeline`, plus a
listener that hears accepts while frozen) and have both sessions stamp from it, or move the stamp into `@qadi/devtools`
where `acceptMany` runs. Pin both: pause the Log, accept a record, advance the page log or the ledger, un-pause. The
row's stamp is the arrival-time value.

### WR-14: [B] Why-not lists key their items by the sentence, so a repeated label duplicates a React key

**File:** `packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx:85, 157, 205, 266`
**Issue:** Leaves use `key={leaf.text}`, blockers `key={blocker.text}`, notes `key={note.text}` and skipped lines
`key={skipped}`. `whyNotText.denied`, `neverAsked` and `blocker` word a leaf by its label only
(`packages/devtools/src/model/WhyNotText.ts:141-145`). A branch whose policy repeats a requirement therefore gives two
siblings one key. Examples: the same named policy referenced twice, or two leaves with the same label under different
`All`s; the second case is also possible for two deny rows. React then logs "Encountered two children with the same
key" in development, the same kind of console error as WR-07's, and can drop or duplicate a line when the list
updates after "Evaluate all branches".
**Fix:** Carry the path in the view and key by it. `cardOf` already has `leaf.path`, so add `key: leaf.path` to each
leaf `Line`, and a stable key for blockers (row path) and skipped remedies (their requirement path). A list that is
static per render can also use its index.

### WR-15: [B] New renderer files write their own words, contrary to §13b and to the phase's own pattern

**File:** `packages/devtools-ui/src/dock/panels/ChangesPanel.tsx:55, 103, 106, 109, 113, 116-117, 142, 146`; `packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx:74, 77`; `packages/devtools-ui/src/dock/panels/TracePanel.tsx:32`
**Issue:** AGENTS.md §13b: "A component in `src/dock/` paints what a function of `src/state/` or a public name of
`@qadi/devtools` answered … no counting, ranking, **wording** or key mapping of its own (INV-QD-478)."

This phase moved its other labels into state: `BUTTON_LABELS` and `SECTION_HEADINGS` in `WhyNotView.ts`,
`PAUSE_LABEL`/`RESUME_LABEL` in `PageSession.ts`, `TRACE_MODE_LABELS` in `TraceLayout.ts`. These new panels instead
hard-code their copy:

- `ChangesPanel.tsx`:
  - the disclosure text, chosen by a ternary in the renderer: `open ? "Hide both explanations" : "Show both explanations"`
  - "Open A in inspector", "Open B in inspector"
  - "Clear points"
  - "what this covers"
  - "Both explanations"
  - "At A" / "At B" (also typed as a prop union)
- `RawJsonPanel.tsx`: "Copy raw JSON", "Select JSON".
- `TracePanel.tsx`: the table headers.

No house-style rule scans for this, so only a review holds it.
**Fix:** Move these strings into `state/ChangesSession.ts`, `state/InspectorView.ts` and `state/TraceLayout.ts` as
named constants (for the disclosure, `disclosureLabel(open)`), and have the panels paint them. The dock tests already
read these strings, so only their imports change.

### Info

### IN-09: [B] Carried item 3, confirmed. The `compareButton` doc comment describes a rule the code no longer has

**File:** `packages/devtools-ui/src/state/PointsSession.ts:49-53`
**Issue:** The comment says "The key differs on purpose: `c` on point A sets point B to it, and the Changes tab says
the two are the same row." Since plan 20, `PointsSession.compare` refuses `key === a` with `otherThanA` (`:97`), and
`ChangesSession.compare` says the key and the button share one rule (`:216-217`). Because the session never sets
B = A, the `SamePoint` card (`ChangesSession.ts:101`) is now unreachable from the island.
**Fix:** Replace the sentence with: "The `c` key and this button share one rule (`PointsSession.compare`): a row, then
point A, then a row other than point A."

### IN-10: [B] Carried item 6. The real test and mutation gaps

**File:** `packages/devtools-ui/src/Mount.ts:439-443`; `packages/devtools-ui/src/mount/OnDemand.ts:113`; `packages/devtools-ui/src/state/PageSession.ts:174, 197`; `stryker.devtools-ui.mjs:49-58`
**Issue:** Only these are worth chasing; the rest of `PageSession` is covered rule by rule (`test/state/PageSession.test.ts`, 18 cases).

- **`Mount.ts`.** No test changes the poll target within one subject, so the grant handling in WR-11 is unpinned,
  and those lines are likely part of the 82.61 score's survivors.
- **`OnDemand.ts:113`.** `{ ...options, page }` survives the mutant `options`. Every test loads before any
  `configure`, so `options` still carries `page`.
- **`PageSession.ts:197`.** The defect branch (`Cause.pretty(cause)` for a failure that is not a `PauseFailed`) is
  untested.
- **`PageSession.ts:174`.** The finalizer's `pausing ||` arm, where the scope closes mid-pause, is untested.
- **Mutation scope.** `TimeTravelLive.ts` holds the rollback logic WR-12 found broken, yet it is not in the Stryker
  `mutate` list. Only `effect-ui/Recorded.ts` is.

**Fix:** Add one test for each of the four code gaps, and add `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts`
to `mutate`.

### IN-11: [B] `Recorded.ts` says its matcher is built once, but builds it per entry

**File:** `packages/devtools-ui/src/effect-ui/Recorded.ts:24-46`
**Issue:** The comment reads "Built once: it reads the slots it is handed, not a closure", but `apply` calls
`Match.value(entry).pipe(...)` on every call, so it rebuilds the matcher for each of up to 1,000 entries per root on
every pause. AGENTS.md §5a prefers the hoisted `Match.type<Entry>()` form for exactly this per-element path.
**Fix:** Hoist the matcher to module scope:
`const apply = (slots) => Match.type<MessageLog.Entry>().pipe(Match.tag("Mounted", …), …, Match.orElse(() => undefined))`,
with each handler taking `slots` through a closure built once per `recordedAt` call. Or fix the comment.

### IN-12: [B] A repeated action announcement can overwrite a newer one

**File:** `packages/devtools-ui/src/state/Announcer.ts:168-173, 195-197`
**Issue:** `announce(text)` with the region's current text forks `say(text)`. That empties the region, sleeps
`REANNOUNCE_GAP`, then sets `text`. Any `announce(other)` during the gap is overwritten when the sleep ends. For
example: Copy twice ("Raw JSON copied." again), then press `m` at once. "Point A marked." is replaced by the stale copy
result.
**Fix:** Keep a generation counter. `say` writes only if no newer announcement happened since it started, or
interrupt the pending `say` fiber on each `announce`.

### IN-13: [B] During a remedies run the Why-not lists revert to the decision's own ranking

**File:** `packages/devtools-ui/src/state/WhyNotView.ts:182-183, 195-204`
**Issue:** `paintedOf` uses the evaluated reading only in `Ready`, and `evaluateAllBlock` returns `undefined` while
`Running` remedies. After "Evaluate all branches", pressing "Verify remedies" makes three things change for the length
of the run, then come back:

- the measured list loses its `evaluated on request` branches,
- they go back under "not fully measured",
- the evaluate-all block disappears.

That is a reshuffle of the content above the reader's focus.
**Fix:** Carry the last `evaluated` outcome on the `Running` state in `WhyNotSession` and paint from it, or record the
behaviour in UI-SPEC as accepted.

### IN-14: [B] Dock words live in `src/state/`, not beside the models in `@qadi/devtools` as D-25 and UI-SPEC rule 1 require

**File:** `packages/devtools-ui/src/state/ChangesSession.ts:72-95`; `packages/devtools-ui/src/state/PointsSession.ts:24-64`; `packages/devtools-ui/src/state/InspectorView.ts:66-88`; `packages/devtools-ui/src/state/PageSession.ts:58-96`
**Issue:** UI-SPEC rule 1 says that every sentence, "the dock's own strings included (Changes empty cards, copy
results, mark and compare reasons)", is a function in `@qadi/devtools`, and that `devtools-ui/src/state/` "writes no
sentence of its own (D-25)", so 127's CLI and MCP print the same words.

Plans 18 and 19 put them in `src/state/` instead (`PLAN.md` acceptance greps: "the words live in state"). This is
allowed by AGENTS.md §13b, but it departs from the phase contract, and no SUMMARY records it as a deviation.
**Fix:** Record the deviation, or move the Changes card and diff-scope sentences into `@qadi/devtools`
(`timelineDiffText`) before 127 needs them.

### IN-15: [B] Several new remedies tests assert absence after a fixed wall-clock wait

**File:** `packages/devtools-ui/test/Preset.remedies.test.ts:72, 86`; `packages/devtools-ui/test/dock/RemediesAbsent.test.ts:69, 84`
**Issue:**

- **"Probed once" passes trivially.** "Probed once" and "stays NotGranted" are checked after `setTimeout(…, 120)` or
  `60` real milliseconds with a 20 ms poll. On a loaded runner fewer polls happen, so "probed once" passes trivially.
- **Six ticks may not be enough.** `sweepWhatIf` waits six `setTimeout(0)` ticks before reading rows, which can be
  short under load.

These tests do not flake red, but they can pass without exercising the repeat they claim to rule out.
**Fix:** Before asserting the single probe, wait on a positive condition: `until(() => polls >= 4)` on the stubbed
diagnostics count. Wait for the sweep's result rows with `vi.waitFor` instead of counting ticks.

---

_Reviewed: 2026-12-08T06:45:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_

## Part C: examples, docs and spec (55 files)

## Phase 124 (part C): Code Review Report

**Reviewed:** 2026-12-08
**Depth:** standard
**Files Reviewed:** 55 (plus `examples/nextjs-newsroom/e2e/ssr.spec.ts` and `examples/nextjs-newsroom/playwright.config.ts`, read for carried items 1 and 2 only)
**Status:** issues_found

### Summary

Part C covers the examples, changesets, AGENTS.md, the website pages, `spec/` and the package READMEs. I read each file's
diff from `a3fc681ab` and checked the claims against the shipped code: exports in `packages/devtools/src/index.ts`, the
`remedies` option and its default in `DevtoolsServer.ts` and `DevtoolsRoutes.ts`, `remediesRoute`, `PortReply.After`, the
`#timeTravel` import map, `TimeTravelLive.ts` and `TimeTravelOff.ts`, the Log's `COLUMNS` and container widths, `TAB_ORDER`,
the `m` and `c` keys, `WHY_NOT_BRANCH_BOUND`, and the `PortCallLog.evaluations` rename.

Most of the docs match the code. The changesets, the upgrade guide, the READMEs' compiled examples, the Log column and width
claims, the tab order, the `PortReply.After` type rule and the `remedies` route headers all check out. I found no critical
issue. The defects fall into three groups:

- **Test reliability.** One spec hard-codes the owner's tunnel port. The Next dev project sits on a host where its pages never
  hydrate. The page-pause spec depends on running after other specs and can skip the click it claims to make.
- **Security docs.** The point that the remedies permission does not hide policy text is still recorded only in the ADR (N1).
  A spec row says something about `rawRecordJson` that its type does not enforce.
- **Stale text.** Some counts the phase changed were not updated: four devtools routes, seven tabs, and one test title cited
  under its old name. There is also a typo in the title of a spec file.

The `ssr.spec.ts` and `playwright.config.ts` files were judged only for carried items 1 and 2. They are not in the scope list.

### Carried items: verdicts

1. **`ssr.spec.ts` hard-codes `http://127.0.0.1:3211`.** Confirmed. WARNING, see WR-16.
2. **The Next `development` project (`127.0.0.1:3212`) never hydrates.** Confirmed as a latent defect. WARNING, see WR-19.
   The five dev tests that pass today pass honestly: `lens-geometry` reads markers the server rendered, `decision-backlog`
   uses the request API, and `remedies.spec.ts` rewrites its own origin to `localhost`. The project as committed still cannot
   observe any hydrated-page behaviour, including the dev-mode unmount error that `124-23-SUMMARY.md` records.
3. **`page-pause.spec.ts` must run after `explaining.spec.ts` and `guards.spec.ts`.** Confirmed. WARNING, see WR-17.
4. **N1: no README or website page says the remedies permission does not hide the policy text.** Confirmed. WARNING, see WR-18.
5. **N5, docs side: do the docs state the `remedies.policy` default truthfully?** Not a defect in truthfulness. Wherever a
   doc states the default, it is right: `packages/http/README.md:154-155`, the website `http.md`,
   `.changeset/http-remedies-route.md`, `examples/effect-ui-newsroom/README.md`, BEH-QD-978 at `38:469`, and ADR-QD-246
   `:128` all say `hasPermission(permission)`. But `packages/devtools/README.md` and `packages/devtools-ui/README.md` never
   state it, and these are the documents for the `devtoolsServer` preset. INFO, see IN-17.
6. **BEH-QD-991 type and the intro sentence of file 38.** Not a defect. The fix landed:
   - `spec/behaviors/38-devtools-explaining.md:1281-1282` and `:1294` state `Layer.Layer<never>`. This matches
     `TimeTravelLive.ts`, `TimeTravelOff.ts:13` and `TimeTravel.ts`.
   - The intro at `:20-33` no longer names BEH-QD-991, BEH-QD-992 or INV-QD-489 as unbuilt exceptions.
   - Revision 1.3 records the change. The traceability rows `:280`, `:281` and `:634` and INV-QD-489 (`invariants.md:6313`)
     are filled in.
   - One sentence of the type's rationale reads backwards. See IN-22.

### Warnings

### WR-16: [C] `ssr.spec.ts` sends its requests to hard-coded `127.0.0.1:3211`, the owner's tunnel, whatever `baseURL` the run uses

**File:** `examples/nextjs-newsroom/e2e/ssr.spec.ts:21,94,99,109,125,128,140,147,156` (and `examples/nextjs-newsroom/playwright.config.ts:35,54-55`)
**Issue:** `served()` and eight other raw `fetch` calls build absolute URLs on `http://127.0.0.1:3211` instead of reading the
project's `baseURL`. Line 156 is a `POST /api/ports/AttributeResolver` carrying a cookie and a JSON body.

Failure scenario: plan 27 ran the suite from a config copy on another port, because 3211 is the owner's ssh tunnel. These 14
requests still went to the tunnel. The tests then asserted against whatever server answered there, and each got a 401
(`124-27-SUMMARY.md`). The committed config cannot run while the tunnel is up: `reuseExistingServer: false` combined with
`url: http://127.0.0.1:3211` makes Playwright refuse a port that is in use. So the only way to run the suite is through a
copy, and the copy leaks.

This file predates the phase, but the phase's own gate hit the leak. Phase 123 registered this class of threat (T-123-24 and
T-123-50); phase 124 did not.
**Fix:** Take the origin from Playwright. Use the `request` fixture, which resolves relative paths against `baseURL`, or the
`baseURL` fixture:
```ts
const served = async (request: APIRequestContext, path: string, user: string) => {
  const response = await request.get(path, { headers: { cookie: `qadi-newsroom-user=${user}` } });
  expect(response.status()).toBe(200);
  return response.text();
};
test("refuse an anonymous reader", async ({ request }) => {
  expect((await request.get("/api/__decisions")).status()).toBe(403);
});
// the port question:
await request.post("/api/ports/AttributeResolver", { headers: {...}, data: { subjectId: "hakim", attribute: "clearance" } });
```
For the streaming test, which needs `AbortController`, build the URL with `new URL("/api/__decisions", baseURL)`. Also move
the server port into one constant or environment variable that both `use.baseURL` and `webServer` read, so a copy changes one
value. Add a check that fails when any `e2e/**/*.ts` file contains an absolute `http://` origin.

### WR-17: [C] `page-pause.spec.ts` changes shared server state and depends on running last

**File:** `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:9-10,70`
**Issue:** The spec publishes `karimPoliticsDraft` on the development server (line 70). `guards.spec.ts:13-14` expects that
article's `publish-button` to be visible. `explaining.spec.ts:28` reads a refused publish of the same draft. The doc comment
says the spec stays correct only because Playwright runs a project's files in name order with one worker.

Any of these breaks the other specs:
- `--workers=2` or `fullyParallel`;
- `--repeat-each`;
- running `page-pause.spec.ts` together with only `guards.spec.ts`, when a retry runs or a shard puts `page-pause` first;
- renaming `page-pause.spec.ts` to sort before `guards`;
- a second run against a reused server.

In each case `guards.spec.ts` fails on a missing publish button, and `page-pause.spec.ts` fails its own `draft` precondition
(line 38) on a second pass. The spec is also not idempotent within one server's lifetime.
**Fix:** Make the spec self-contained:
- **Option A:** give it a draft of its own. Add a fixture article to `src/domain/articles.ts` (for example
  `pausePoliticsDraft`, same desk and author) that only this spec publishes.
- **Option B:** have the dev server expose a development-only reset (for example `POST /__e2e/reset`, mounted only when
  `NODE_ENV !== "production"`) and call it in `test.beforeEach` of every dev spec that reads or writes the draft.

In both cases, remove the ordering comment at lines 9-10.

### WR-18: [C] (N1) no README or website page says the remedies permission does not hide the policy text

**File:** `packages/devtools/README.md:71-73`, `packages/devtools-ui/README.md:262-268`, `packages/http/README.md:147-156`,
`apps/website/src/content/docs/docs/packages/devtools.md:82`, `apps/website/src/content/docs/docs/packages/devtools-ui.md`,
`apps/website/src/content/docs/docs/packages/http.md:284-293`, `apps/website/src/content/docs/docs/reference/upgrading.md:2394-2396`
**Issue:** ADR-QD-246 states the limit twice: `:145-149` ("The remedies permission governs the computed recipe and its
verification runs, not the policy text") and `:349-350` ("What the permission does not do"). The accepted risk AR-01 rests on
it, and the phase threat model said "the ADR and the README state it".

Every host-facing document instead presents remedies as the sensitive part ("a recipe for gaining access") and stops there.
Failure scenario: a host reads "the dock shows remedies only to a viewer the server says may see them" and treats the
remedies permission as its confidentiality boundary. It grants `devtools:read` to a wide audience, believing the policy logic
stays hidden. In fact, every record a read viewer receives carries the full `policy` (`SinkRecordFields.ts`). Why not ranks
branches from that same policy. The Simulator's policy menu lists the server's policies. That is why the newsroom had to
relabel `canReadRemedies`.
**Fix:** Add one sentence after the "requires both" paragraph in each of the three READMEs and the matching website pages,
and one in the upgrade section:
> The remedies permission does not hide the policy: every record a read viewer receives carries its policy, and Why not's
> branches and the Simulator read it. To keep a policy's structure from a viewer, redact it at the sink or do not grant the
> read permission.

### WR-19: [C] the Next newsroom's committed `development` project browses `127.0.0.1`, where `next dev` never hydrates

**File:** `examples/nextjs-newsroom/playwright.config.ts:49,61`; `examples/nextjs-newsroom/e2e/dev/remedies.spec.ts:10-24`;
`examples/nextjs-newsroom/e2e/dev/lens-geometry.spec.ts:15-20`
**Issue:** The project's `baseURL` is `http://127.0.0.1:3212`. `next dev` refuses its client resources to that origin, so a
page there never hydrates and no dock mounts (`124-23-SUMMARY.md` deviation 4). `remedies.spec.ts` works around this with
`originOf`, which rewrites the host to `localhost`. Every other dev spec silently runs against an unhydrated page.

Failure scenario: a future dev spec asserts something that appears only after hydration, such as a guard's live state or the
dock's eager pill. It will either fail for an unrelated reason, or pass vacuously when the assertion is negative. A
hydration-time defect stays invisible to the committed project, for example the "synchronously unmount a root while React was
already rendering" error that `124-23-SUMMARY.md` records under `localhost`. The workaround is also duplicated per spec
instead of living in one place.
**Fix:**
- In `playwright.config.ts`, set the development project to `use: { baseURL: "http://localhost:3212" }` and its webServer to
  `url: "http://localhost:3212"`.
- Delete `originOf` from `remedies.spec.ts` and use relative paths.
- Change the dev specs' cookies from `domain: "127.0.0.1"` to `url: baseURL` (for example `lens-geometry.spec.ts:15-20`), so
  the cookie follows the project's host.
- If hydration then shows the unmount error, track it as the defect it is rather than hiding it behind the host choice.

### WR-20: [C] the page-pause spec can pass without ever clicking the painted publish control

**File:** `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:97-104`
**Issue:** The loop clicks each target only when it has a box, skips it otherwise (`if (box === null) continue;`), and then
asserts `clicked > 0`. Clicking the visible `article` alone is enough to satisfy that.

T-124-48 (a paused page acts on past state, high) is held by this spec, and the dangerous click is the painted copy's publish
control. Failure scenario: the painted copy renders the publish control hidden, under another selector, or outside the
`:visible` match, for example after a markup change to the article view. The loop then skips it, clicks only the article, and
`requests` stays `[]`. The spec reports "nothing acts" without exercising the one control that would send a `POST`.
**Fix:** Require the publish control explicitly:
```ts
const paintedPublish = page.locator('[data-testid="publish-button"]:visible');
await expect(paintedPublish).toHaveCount(1);
const box = await paintedPublish.boundingBox();
expect(box, "the painted publish control has a box").not.toBeNull();
await page.mouse.click(box!.x + box!.width / 2, box!.y + box!.height / 2);
```
Then click the article as a second, separate step. The repo rules forbid `!`, so narrow `box` with an `if` that fails the
test instead.

### WR-21: [C] `spec/overview.md` claims `rawRecordJson` refuses "a value no sink projected" by type, which its type does not do

**File:** `spec/overview.md:1053`
**Issue:** The row says `rawRecordJson` "takes a `TimelineEntry` and nothing else, so a value no sink projected is refused by
type (INV-QD-487)".

The type refuses a `Question` and a simulation outcome; `packages/devtools/test/surface.tst.ts` pins that. It does not refuse
an unprojected record. `TimelineEntry` comes from the public `ingestAll(emptyTimeline(), [storedRecord])`, and anyone can
construct a `StoredRecord` around a hand-built `DecisionRecord`. The devtools README's own `whyNot` example does exactly that
(`packages/devtools/README.md`, "Why not: `whyNot`" fence), and nothing redacts it on the way.

INV-QD-487 (`invariants.md:6287,6291`) is worded correctly: the guarantee comes from the timeline being fed by a sink
delivery, not from the type. The overview overstates it. Failure scenario: a host builds an export path on
`ingestAll` + `rawRecordJson` from records it read straight off its store before the sink's projection. Trusting the overview
row, it believes the type stops it, and the copied JSON then carries what the sink's audience may not see. That is the
AGENTS.md §6 export rule (ADR-QD-235).
**Fix:** Reword the row to match the invariant:
> it takes a `TimelineEntry` and nothing else, so a `Question` or a simulation outcome is refused by type; it applies no
> second redaction, so the text is only as projected as the records the timeline was fed (INV-QD-487).

### WR-22: [C] both newsroom READMEs say development mounts "all four" devtools routes; with `remedies` it mounts five

**File:** `examples/nextjs-newsroom/README.md:50`, `examples/effect-ui-newsroom/README.md:18,124`
**Issue:** Both newsrooms now pass `remedies` to `devtoolsServer` (`examples/nextjs-newsroom/src/server/layer.ts:57` and
`examples/effect-ui-newsroom/src/server/app.ts:108`). In development the preset therefore mounts `decisions`, `backlog`,
`permissions`, `diagnostics` and `remedies` (`DevtoolsServer.ts:172-177`).

Both READMEs were edited this phase, yet still say "all four routes". `examples/effect-ui-newsroom/README.md:124-125` adds
"Each mounted route still re-authorizes `devtools:read`", which is incomplete: `/__remedies` re-authorizes `canReadRemedies`.
Failure scenario: a reader counting the routes in the dev server (or in `/__permissions`) finds five, and the README's
production/development contrast misstates what development exposes.
**Fix:** Change to "all five routes (the fifth, `remedies`, because the newsroom passes that option)". Change the
re-authorization sentence to "each re-authorizes its own policy: `devtools:read` for the first four, read and remedies for
`/__remedies`".

### WR-23: [C] behaviour 36 still says "seven tabs" twice, and cites a test title that no longer exists

**File:** `spec/behaviors/36-devtools-island.md:364,391`
**Issue:** Plan 25 changed BEH-QD-941's requirement to eight tabs and renamed the two Playwright titles. The same file still
says axe runs "open on each of its seven tabs" (`:364`). At `:391` it cites `isolation.spec.ts` by the title "on each of the
seven tabs", but that title is now "on each of the eight tabs" (`examples/plain-page/e2e/isolation.spec.ts:112`).

`124-25-SUMMARY.md` says the count "moved together everywhere it is stated". It did not, and no gate reads quoted test
titles. Failure scenario: a reader or a script that follows the quoted title to its test finds nothing, and the spec
contradicts its own requirement (eight) in the same section group.
**Fix:** Change `:364` to "open on each of its eight tabs" and `:391` to `("on each of the eight tabs")`. Also note that the
a11y scan now covers the eight section tabs only, not the Inspector's four sub-views. That limit was owner-approved (I) and
the sub-view scan is deferred to phase 128.

### Info

### IN-16: [C] typo in the title of behaviour 36

**File:** `spec/behaviors/36-devtools-island.md:1`
**Issue:** `# 36 — The Devtpols Island`. Commit `6b1ccca95` (plan 25) introduced it. Every link to the file (`37:16`,
`28-devtools-screens.md`, `index.yaml`) still reads "The Devtools Island".
**Fix:** Change it to `# 36 — The Devtools Island`.

### IN-17: [C] (N5) the preset's own READMEs never state that `remedies.policy` defaults to the remedies permission alone

**File:** `packages/devtools/README.md:64-91`, `packages/devtools-ui/README.md:262-293`
**Issue:** The code defaults `remedies.policy` to `hasPermission(remedies.permission)`, which does not require read
(`DevtoolsServer.ts:230`, `DevtoolsRoutes.ts:81`). The `http` README, the website `http.md`, the http changeset, the Effect UI
newsroom README, BEH-QD-978 and ADR-QD-246 all state this truthfully. The two READMEs for `devtoolsServer` say only "guard the
route with a policy that requires both" and show `policy` passed. A host that leaves out `policy` gets the weaker default
without being told.

The consequence is limited. A remedies-only viewer reads no records, so the dock has nothing to compute from, which matches
N5's reasoning. That is why this is Info.
**Fix:** Add "(the policy defaults to `hasPermission(permission)`, which does not require the read permission, so pass one
that does)" to both READMEs. Alternatively, change the code's default to `allOf([readPolicy, hasPermission(remedies.permission)])`.
That is a code change outside part C.

### IN-18: [C] AGENTS.md §13b says `TimeTravelLive.ts` is the one `src/effect-ui/` module that reads `effect/ui/html`

**File:** `AGENTS.md:1129-1130`
**Issue:** `packages/devtools-ui/src/effect-ui/Recorded.ts:13` also imports it, as `import type * as UiHtml from
"effect/ui/html"`. The house rule (`devtools-ui-imports`) admits the import in either file, so nothing fails. But the sentence
reads as an exact claim, and a reviewer comparing it with the code finds two modules.
**Fix:** "The layer (`TimeTravelLive.ts`) is the one module of `src/effect-ui/` that imports a value from `effect/ui/html`;
`Recorded.ts` takes only its types."

### IN-19: [C] the AGENTS.md §13 DOM bullet now ends in a sentence with no full stop, followed by a stray parenthetical

**File:** `AGENTS.md:1067-1071`
**Issue:** The added Selection API and clipboard sentence ends "…(BEH-QD-990, ADR-QD-246)" with no full stop. The original
clause "(§13b states what the island's other directories may reach)." now stands alone on the next line and no longer
attaches to any sentence.
**Fix:** End line 1070 with a full stop, and move the §13b parenthetical back after "a test of the tab's call pins it".

### IN-20: [C] the production remedies route test asserts "not 204" rather than "not mounted"

**File:** `examples/effect-ui-newsroom/test/devtools-routes.test.ts:133-135`
**Issue:** The title says "in production the route is not served". The assertion is `notStrictEqual(answer.status, 204)`, so
a 403 (route mounted and guarded) or a 500 also passes. If `allowInProduction` started to name `remedies` by mistake, the
editor would get a 204 and the test would catch it. But a regression that mounts the route and breaks the editor's grant would
still pass.
**Fix:** `assert.strictEqual(answer.status, 404, "production mounts no remedies route")`, matching how
`DevtoolsServer.test.ts` pins unnamed production routes.

### IN-21: [C] the negative e2e checks wait a fixed time, and the page-pause filter drops every `/__*` request

**File:** `examples/effect-ui-newsroom/e2e/dev/explaining.spec.ts:85,95`; `examples/nextjs-newsroom/e2e/dev/remedies.spec.ts:75`;
`examples/effect-ui-newsroom/e2e/devtools.spec.ts:197`; `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:84,105`
**Issue:**
- "No remedy" is asserted after `waitForTimeout(500)`. On a slow CI the probe can answer after the wait, so the check passes
  without observing the grant. The per-persona route tests cover the 403 itself, so the e2e checks are a weak extra layer.
- `page-pause.spec.ts:84` ignores any path starting with `/__` except `/__decide`. A request the painted copy sent to some
  other `/__*` path would go unseen.
**Fix:**
- Wait for the probe's response before asserting absence, for example
  `await page.waitForResponse((r) => r.url().endsWith("/__remedies"))`.
- In the page-pause filter, exclude only the dock's routes by name (`devtoolsPath("decisions" | "backlog" | "permissions" |
  "diagnostics" | "remedies")`) instead of the whole `/__` prefix.

### IN-22: [C] BEH-QD-991's variance sentence reads backwards

**File:** `spec/behaviors/38-devtools-explaining.md:1305-1306`
**Issue:** The sentence is: "a layer's output is contravariant, so the empty resolution can be typed as the real one with no
cast". `Layer<in ROut>` is contravariant in its output (`node_modules/effect/dist/Layer.d.ts:46`). So `Layer.empty`
(`Layer<never>`) is not assignable to `Layer<DevtoolsTimeTravel>`. The real layer, which provides three services, is
assignable to `Layer<never>`. The code is right (both files are annotated `Layer.Layer<never>`); only the explanation is
inverted.
**Fix:** "a layer's output is contravariant, so the real layer, which provides more, is assignable to `Layer.Layer<never>`,
the empty one's type, and both resolutions share that type with no cast".

---

_Reviewed: 2026-12-08_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
