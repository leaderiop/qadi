# Phase 128 re-verification, part one (plan 38)

Recorded at base `f516e98a902b4fb610fdbd603ffeff1d7ec8df5e` (`128-38-base.sha`); moved files are the intersection of each report's `covered_files` with `git diff --name-only` from `128-01-base.sha`. Each `- status:` line equals a live `verification.status` query. No earlier-phase file was edited.

## QD-120-data-plane

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 72
- moved by this phase: none

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"packages/core/src/DecisionLog.ts\", \"packages/core/src/PolicyCatalog.ts\", \"packages/core/src/index.ts\", \"packages/devtools/src/index.ts\", \"packages/devtools/src/model/Diagnostics.ts\" and 13 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "packages/core/src/DecisionLog.ts",
    "packages/core/src/PolicyCatalog.ts",
    "packages/core/src/index.ts",
    "packages/devtools/src/index.ts",
    "packages/devtools/src/model/Diagnostics.ts",
    "packages/devtools/src/model/DiagnosticsWire.ts",
    "packages/devtools/src/model/Inspect.ts",
    "packages/devtools/src/model/PortCalls.ts",
    "packages/devtools/src/model/Replay.ts",
    "packages/devtools/src/model/StreamSource.ts",
    "packages/devtools/src/model/Verdict.ts",
    "packages/devtools/src/react/DecisionLog.tsx",
    "packages/devtools/src/react/Inspector.tsx",
    "packages/devtools/src/react/Simulator.tsx",
    "packages/http/src/DevtoolsCors.ts",
    "packages/http/src/DevtoolsRouteAddress.ts",
    "packages/http/src/DevtoolsRoutes.ts",
    "packages/http/src/index.ts"
  ]
}
```

## QD-121-model

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 54
- moved by this phase: `packages/devtools/src/model/DockModel.ts`, `packages/devtools/src/model/PairIndex.ts`, `packages/devtools/src/model/TimelineStore.ts`

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"packages/core/src/GateRegistry.ts\", \"packages/devtools/src/index.ts\", \"packages/devtools/src/model/DockModel.ts\", \"packages/devtools/src/model/ModelBounds.ts\", \"packages/devtools/src/model/PairIndex.ts\" and 3 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "packages/core/src/GateRegistry.ts",
    "packages/devtools/src/index.ts",
    "packages/devtools/src/model/DockModel.ts",
    "packages/devtools/src/model/ModelBounds.ts",
    "packages/devtools/src/model/PairIndex.ts",
    "packages/devtools/src/model/TimelineStore.ts",
    "packages/devtools/test/agreement/Agreement.test.ts",
    "packages/effect-ui/src/GateRegistration.ts"
  ]
}
```

## QD-122-dock-island

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 123
- moved by this phase: `packages/devtools-ui/src/Mount.ts`, `packages/devtools-ui/src/Options.ts`, `packages/devtools-ui/src/dock/Focus.ts`, `packages/devtools-ui/src/dock/Log.tsx`, `packages/devtools-ui/src/dock/Popover.tsx`, `packages/devtools-ui/src/dock/Renderer.tsx`, `packages/devtools-ui/src/dock/Shell.tsx`, `packages/devtools-ui/src/dock/panels/DecisionPanels.tsx`, `packages/devtools-ui/src/dock/panels/DiagnosticsNotice.tsx`, `packages/devtools-ui/src/dock/panels/Inspector.tsx`, `packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx`, `packages/devtools-ui/src/dock/panels/PolicyTree.tsx`, `packages/devtools-ui/src/dock/panels/QuestionsPanel.tsx`, `packages/devtools-ui/src/dock/panels/RoleViewer.tsx`, `packages/devtools-ui/src/dock/panels/ServicesPanel.tsx`, `packages/devtools-ui/src/dock/panels/Simulator.tsx`, `packages/devtools-ui/src/dock/panels/WhatIfTable.tsx`, `packages/devtools-ui/src/lens/Driver.ts`, `packages/devtools-ui/src/lens/Overlay.ts`, `packages/devtools-ui/src/state/Announcer.ts`, `packages/devtools-ui/src/state/Grid.ts`, `packages/devtools-ui/src/state/GuardsView.ts`, `packages/devtools-ui/src/state/LogRow.ts`, `packages/devtools-ui/src/state/Pill.ts`, `packages/devtools-ui/src/state/Shell.ts`, `packages/devtools-ui/src/state/StatusStrip.ts`, `packages/devtools-ui/src/state/StopCard.ts`, `packages/devtools-ui/src/state/Tabs.ts`, `packages/devtools-ui/src/state/WhatIfView.ts`, `packages/devtools-ui/src/state/Words.ts`, `packages/devtools-ui/src/styles/Stylesheet.ts`, `spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md`

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"packages/devtools-ui/package.json\", \"packages/devtools-ui/src/Mount.ts\", \"packages/devtools-ui/src/MountDevtools.ts\", \"packages/devtools-ui/src/Options.ts\", \"packages/devtools-ui/src/Preferences.ts\" and 38 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "packages/devtools-ui/package.json",
    "packages/devtools-ui/src/Mount.ts",
    "packages/devtools-ui/src/MountDevtools.ts",
    "packages/devtools-ui/src/Options.ts",
    "packages/devtools-ui/src/Preferences.ts",
    "packages/devtools-ui/src/dock/Focus.ts",
    "packages/devtools-ui/src/dock/Log.tsx",
    "packages/devtools-ui/src/dock/Popover.tsx",
    "packages/devtools-ui/src/dock/Renderer.tsx",
    "packages/devtools-ui/src/dock/Shell.tsx",
    "packages/devtools-ui/src/dock/panels/DecisionPanels.tsx",
    "packages/devtools-ui/src/dock/panels/DiagnosticsNotice.tsx",
    "packages/devtools-ui/src/dock/panels/Inspector.tsx",
    "packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx",
    "packages/devtools-ui/src/dock/panels/PolicyTree.tsx",
    "packages/devtools-ui/src/dock/panels/QuestionsPanel.tsx",
    "packages/devtools-ui/src/dock/panels/RoleViewer.tsx",
    "packages/devtools-ui/src/dock/panels/ServicesPanel.tsx",
    "packages/devtools-ui/src/dock/panels/Simulator.tsx",
    "packages/devtools-ui/src/dock/panels/WhatIfTable.tsx",
    "packages/devtools-ui/src/effect-ui/DevtoolsMount.ts",
    "packages/devtools-ui/src/effect-ui/index.ts",
    "packages/devtools-ui/src/index.ts",
    "packages/devtools-ui/src/lens/Driver.ts",
    "packages/devtools-ui/src/lens/Geometry.ts",
    "packages/devtools-ui/src/lens/Overlay.ts",
    "packages/devtools-ui/src/react/QadiDevtools.tsx",
    "packages/devtools-ui/src/state/Announcer.ts",
    "packages/devtools-ui/src/state/Grid.ts",
    "packages/devtools-ui/src/state/GridSession.ts",
    "packages/devtools-ui/src/state/GuardsView.ts",
    "packages/devtools-ui/src/state/LogRow.ts",
    "packages/devtools-ui/src/state/Pill.ts",
    "packages/devtools-ui/src/state/Shell.ts",
    "packages/devtools-ui/src/state/StatusStrip.ts",
    "packages/devtools-ui/src/state/StopCard.ts",
    "packages/devtools-ui/src/state/Tabs.ts",
    "packages/devtools-ui/src/state/VerdictTreatment.ts",
    "packages/devtools-ui/src/state/WhatIfView.ts",
    "packages/devtools-ui/src/state/Words.ts",
    "packages/devtools-ui/src/styles/Stylesheet.ts",
    "packages/devtools/src/model/Explanation.ts",
    "spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md"
  ]
}
```

## QD-123-presets-and-production

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 69
- moved by this phase: `examples/plain-page/src/main.ts`, `packages/devtools-ui/src/Mount.ts`, `packages/devtools-ui/src/Options.ts`, `packages/devtools-ui/src/mount/Eager.ts`, `scripts/check-bundle-sentinel.mjs`, `scripts/check-house-style.mjs`, `spec/behaviors/37-devtools-presets.md`, `spec/invariants.md`, `spec/traceability.md`

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"examples/effect-ui-newsroom/src/client/main.ts\", \"examples/effect-ui-newsroom/src/server/app.ts\", \"examples/nextjs-newsroom/src/server/layer.ts\", \"examples/nextjs-newsroom/src/ui/Shell.tsx\", \"examples/plain-page/src/main.ts\" and 19 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "examples/effect-ui-newsroom/src/client/main.ts",
    "examples/effect-ui-newsroom/src/server/app.ts",
    "examples/nextjs-newsroom/src/server/layer.ts",
    "examples/nextjs-newsroom/src/ui/Shell.tsx",
    "examples/plain-page/src/main.ts",
    "packages/devtools-ui/package.json",
    "packages/devtools-ui/src/Mount.ts",
    "packages/devtools-ui/src/MountDevtools.ts",
    "packages/devtools-ui/src/Options.ts",
    "packages/devtools-ui/src/effect-ui/DevtoolsMount.ts",
    "packages/devtools-ui/src/mount/Eager.ts",
    "packages/devtools-ui/src/mount/OnDemand.ts",
    "packages/devtools-ui/src/react/QadiDevtools.tsx",
    "packages/devtools/package.json",
    "packages/devtools/src/model/RemoteDiagnostics.ts",
    "packages/devtools/src/server/DevtoolsServer.ts",
    "packages/devtools/src/server/index.ts",
    "packages/react/src/DevtoolsFeed.ts",
    "scripts/check-bundle-sentinel.mjs",
    "scripts/check-house-style.mjs",
    "scripts/check-package-install.mjs",
    "spec/behaviors/37-devtools-presets.md",
    "spec/invariants.md",
    "spec/traceability.md"
  ]
}
```

## QD-124-explaining

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 128
- moved by this phase: `packages/devtools-ui/src/Mount.ts`, `packages/devtools-ui/src/dock/Focus.ts`, `packages/devtools-ui/src/dock/Log.tsx`, `packages/devtools-ui/src/dock/Popover.tsx`, `packages/devtools-ui/src/dock/Renderer.tsx`, `packages/devtools-ui/src/dock/Shell.tsx`, `packages/devtools-ui/src/dock/panels/Inspector.tsx`, `packages/devtools-ui/src/dock/panels/PolicyTree.tsx`, `packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx`, `packages/devtools-ui/src/mount/Eager.ts`, `packages/devtools-ui/src/state/Announcer.ts`, `packages/devtools-ui/src/state/ChangesSession.ts`, `packages/devtools-ui/src/state/Grid.ts`, `packages/devtools-ui/src/state/GuardsView.ts`, `packages/devtools-ui/src/state/InspectorView.ts`, `packages/devtools-ui/src/state/LogRow.ts`, `packages/devtools-ui/src/state/Shell.ts`, `packages/devtools-ui/src/state/StatusStrip.ts`, `packages/devtools-ui/src/state/StopCard.ts`, `packages/devtools-ui/src/state/Tabs.ts`, `packages/devtools-ui/src/state/TraceLayout.ts`, `packages/devtools-ui/src/state/WhyNotView.ts`, `packages/devtools-ui/src/styles/Stylesheet.ts`, `packages/devtools/src/model/DockModel.ts`, `packages/devtools/src/model/DockSession.ts`, `packages/devtools/src/model/DockText.ts`, `packages/devtools/src/model/TimelineStore.ts`

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"packages/devtools-ui/src/IslandOptions.ts\", \"packages/devtools-ui/src/Mount.ts\", \"packages/devtools-ui/src/MountDevtools.ts\", \"packages/devtools-ui/src/dock/Focus.ts\", \"packages/devtools-ui/src/dock/Log.tsx\" and 48 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "packages/devtools-ui/src/IslandOptions.ts",
    "packages/devtools-ui/src/Mount.ts",
    "packages/devtools-ui/src/MountDevtools.ts",
    "packages/devtools-ui/src/dock/Focus.ts",
    "packages/devtools-ui/src/dock/Log.tsx",
    "packages/devtools-ui/src/dock/Popover.tsx",
    "packages/devtools-ui/src/dock/Renderer.tsx",
    "packages/devtools-ui/src/dock/Shell.tsx",
    "packages/devtools-ui/src/dock/panels/Inspector.tsx",
    "packages/devtools-ui/src/dock/panels/PolicyTree.tsx",
    "packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx",
    "packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx",
    "packages/devtools-ui/src/effect-ui/DevtoolsMount.ts",
    "packages/devtools-ui/src/effect-ui/TimeTravelLive.ts",
    "packages/devtools-ui/src/effect-ui/TimeTravelService.ts",
    "packages/devtools-ui/src/mount/Eager.ts",
    "packages/devtools-ui/src/state/Announcer.ts",
    "packages/devtools-ui/src/state/ChangesSession.ts",
    "packages/devtools-ui/src/state/Grid.ts",
    "packages/devtools-ui/src/state/GuardsView.ts",
    "packages/devtools-ui/src/state/InspectorView.ts",
    "packages/devtools-ui/src/state/LogRow.ts",
    "packages/devtools-ui/src/state/Shell.ts",
    "packages/devtools-ui/src/state/StatusStrip.ts",
    "packages/devtools-ui/src/state/StopCard.ts",
    "packages/devtools-ui/src/state/Tabs.ts",
    "packages/devtools-ui/src/state/TraceLayout.ts",
    "packages/devtools-ui/src/state/WhyNotView.ts",
    "packages/devtools-ui/src/styles/Stylesheet.ts",
    "packages/devtools/src/index.ts",
    "packages/devtools/src/model/DiagnosticsWire.ts",
    "packages/devtools/src/model/DockModel.ts",
    "packages/devtools/src/model/DockSession.ts",
    "packages/devtools/src/model/DockText.ts",
    "packages/devtools/src/model/ModelBounds.ts",
    "packages/devtools/src/model/RawRecord.ts",
    "packages/devtools/src/model/RemediesGrant.ts",
    "packages/devtools/src/model/RemoteDiagnostics.ts",
    "packages/devtools/src/model/SimulationSession.ts",
    "packages/devtools/src/model/TimelineDiff.ts",
    "packages/devtools/src/model/TimelineDiffText.ts",
    "packages/devtools/src/model/TimelineFeed.ts",
    "packages/devtools/src/model/TimelineStore.ts",
    "packages/devtools/src/model/WhatIf.ts",
    "packages/devtools/src/model/WhyNot.ts",
    "packages/devtools/src/model/WhyNotRun.ts",
    "packages/devtools/src/model/WhyNotSession.ts",
    "packages/devtools/src/model/WhyNotText.ts",
    "packages/devtools/src/server/DevtoolsServer.ts",
    "packages/http/src/DevtoolsCors.ts",
    "packages/http/src/DevtoolsRouteAddress.ts",
    "packages/http/src/DevtoolsRoutes.ts",
    "packages/http/src/index.ts"
  ]
}
```

## QD-125-policy-work

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 85
- moved by this phase: `packages/devtools-ui/src/dock/panels/PolicyTree.tsx`, `packages/devtools-ui/src/dock/panels/RoleViewer.tsx`, `packages/devtools-ui/src/state/ReplayView.ts`, `packages/devtools/src/model/DockModel.ts`

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"packages/devtools-ui/src/dock/panels/PolicyTree.tsx\", \"packages/devtools-ui/src/dock/panels/RoleViewer.tsx\", \"packages/devtools-ui/src/state/ReplayView.ts\", \"packages/devtools/src/model/Coverage.ts\", \"packages/devtools/src/model/DockModel.ts\" and 2 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "packages/devtools-ui/src/dock/panels/PolicyTree.tsx",
    "packages/devtools-ui/src/dock/panels/RoleViewer.tsx",
    "packages/devtools-ui/src/state/ReplayView.ts",
    "packages/devtools/src/model/Coverage.ts",
    "packages/devtools/src/model/DockModel.ts",
    "packages/devtools/src/model/PinSession.ts",
    "packages/devtools/src/model/PolicyDiff.ts"
  ]
}
```

## QD-126-exploring

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 111
- moved by this phase: `packages/devtools-ui/src/dock/Shell.tsx`, `packages/devtools-ui/src/dock/panels/SandboxPanel.tsx`, `packages/devtools-ui/src/dock/panels/Simulator.tsx`

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"packages/devtools-ui/package.json\", \"packages/devtools-ui/src/dock/Shell.tsx\", \"packages/devtools-ui/src/dock/panels/SandboxPanel.tsx\", \"packages/devtools-ui/src/dock/panels/Simulator.tsx\", \"packages/devtools/src/model/WhoCan.ts\" and 2 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "packages/devtools-ui/package.json",
    "packages/devtools-ui/src/dock/Shell.tsx",
    "packages/devtools-ui/src/dock/panels/SandboxPanel.tsx",
    "packages/devtools-ui/src/dock/panels/Simulator.tsx",
    "packages/devtools/src/model/WhoCan.ts",
    "packages/devtools/src/server/DevtoolsServer.ts",
    "scripts/check-package-install.mjs"
  ]
}
```

## QD-127-beyond-the-browser

- status: stale
- route: execute-phase
- next_command: /gsd-execute-phase
- covered files: 332
- moved by this phase: `examples/effect-ui-newsroom/README.md`, `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts`, `examples/effect-ui-newsroom/e2e/dev/joins.spec.ts`, `examples/effect-ui-newsroom/e2e/devtools.spec.ts`, `examples/effect-ui-newsroom/e2e/support/QadiProcess.ts`, `examples/effect-ui-newsroom/package.json`, `examples/plain-page/e2e/production.spec.ts`, `packages/cli/README.md`, `packages/cli/test/Credentials.test.ts`, `packages/cli/test/Upstream.test.ts`, `packages/devtools-ui/src/Mount.ts`, `packages/devtools-ui/src/Options.ts`, `packages/devtools-ui/src/dock/Log.tsx`, `packages/devtools-ui/src/dock/Shell.tsx`, `packages/devtools-ui/src/dock/panels/Inspector.tsx`, `packages/devtools-ui/src/state/InspectorView.ts`, `packages/devtools-ui/src/state/LogRow.ts`, `packages/devtools-ui/src/state/StatusStrip.ts`, `packages/devtools-ui/src/state/WhyNotView.ts`, `packages/devtools-ui/src/state/Words.ts`, `packages/devtools-ui/src/styles/Stylesheet.ts`, `packages/devtools-ui/test/dock/CauseColumn.test.ts`, `packages/devtools-ui/test/dock/TraceChip.test.tsx`, `packages/devtools-ui/test/effect-ui/CommandJoin.test.ts`, `packages/devtools-ui/test/state/LogRow.test.ts`, `packages/devtools/src/model/CliText.ts`, `packages/devtools/src/model/DockModel.ts`, `packages/devtools/src/model/DockText.ts`, `packages/devtools/test/model/CliText.test.ts`, `packages/devtools/test/model/DockModel.listeners.test.ts`, `packages/devtools/test/model/DockText.test.ts`, `scripts/check-bundle-sentinel.mjs`, `scripts/check-house-style.mjs`

```json
{
  "status": "stale",
  "next_action": "Verification is stale — covered source files changed after the verifier last ran: \"examples/effect-ui-newsroom/README.md\", \"examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts\", \"examples/effect-ui-newsroom/e2e/dev/joins.spec.ts\", \"examples/effect-ui-newsroom/e2e/devtools.spec.ts\", \"examples/effect-ui-newsroom/e2e/support/QadiProcess.ts\" and 28 more. Re-run execute-phase for this phase: it resumes at the verification gates and re-runs the verifier, regenerating VERIFICATION.md and its digest. verify-work alone cannot refresh a stale report.",
  "next_command": "/gsd-execute-phase",
  "route": "execute-phase",
  "moved_files": [
    "examples/effect-ui-newsroom/README.md",
    "examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts",
    "examples/effect-ui-newsroom/e2e/dev/joins.spec.ts",
    "examples/effect-ui-newsroom/e2e/devtools.spec.ts",
    "examples/effect-ui-newsroom/e2e/support/QadiProcess.ts",
    "examples/effect-ui-newsroom/package.json",
    "examples/plain-page/e2e/production.spec.ts",
    "packages/cli/README.md",
    "packages/cli/test/Credentials.test.ts",
    "packages/cli/test/Upstream.test.ts",
    "packages/devtools-ui/src/Mount.ts",
    "packages/devtools-ui/src/Options.ts",
    "packages/devtools-ui/src/dock/Log.tsx",
    "packages/devtools-ui/src/dock/Shell.tsx",
    "packages/devtools-ui/src/dock/panels/Inspector.tsx",
    "packages/devtools-ui/src/state/InspectorView.ts",
    "packages/devtools-ui/src/state/LogRow.ts",
    "packages/devtools-ui/src/state/StatusStrip.ts",
    "packages/devtools-ui/src/state/WhyNotView.ts",
    "packages/devtools-ui/src/state/Words.ts",
    "packages/devtools-ui/src/styles/Stylesheet.ts",
    "packages/devtools-ui/test/dock/CauseColumn.test.ts",
    "packages/devtools-ui/test/dock/TraceChip.test.tsx",
    "packages/devtools-ui/test/effect-ui/CommandJoin.test.ts",
    "packages/devtools-ui/test/state/LogRow.test.ts",
    "packages/devtools/src/model/CliText.ts",
    "packages/devtools/src/model/DockModel.ts",
    "packages/devtools/src/model/DockText.ts",
    "packages/devtools/test/model/CliText.test.ts",
    "packages/devtools/test/model/DockModel.listeners.test.ts",
    "packages/devtools/test/model/DockText.test.ts",
    "scripts/check-bundle-sentinel.mjs",
    "scripts/check-house-style.mjs"
  ]
}
```

## Orchestrator handoff

- QD-120-data-plane: route execute-phase, command /gsd-execute-phase
- QD-121-model: route execute-phase, command /gsd-execute-phase
- QD-122-dock-island: route execute-phase, command /gsd-execute-phase
- QD-123-presets-and-production: route execute-phase, command /gsd-execute-phase
- QD-124-explaining: route execute-phase, command /gsd-execute-phase
- QD-125-policy-work: route execute-phase, command /gsd-execute-phase
- QD-126-exploring: route execute-phase, command /gsd-execute-phase
- QD-127-beyond-the-browser: route execute-phase, command /gsd-execute-phase

The orchestrator dispatches one `gsd-verifier` per phase listed above before wave 39, following the route each line names (`execute-phase`, which resumes at its verify-phase-goal step), and each verifier edits only that phase's `*-VERIFICATION.md`. This executor dispatched nothing and edited no earlier-phase file; plan 39 re-queries every listed phase and gates on `passed`.

## After

Re-queried after the orchestrator's verifier runs (commit `413f37554`). Each `- status:` line equals a live `verification.status` query.

### QD-120-data-plane

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

### QD-121-model

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

### QD-122-dock-island

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

### QD-123-presets-and-production

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

### QD-124-explaining

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

### QD-125-policy-work

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

### QD-126-exploring

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

### QD-127-beyond-the-browser

- status: passed

```json
{
  "status": "passed",
  "next_action": "Verification passed — continue.",
  "next_command": "",
  "route": ""
}
```

## Closing result (plan 39)

- Files changed under the eight phase directories since `128-38-base.sha`: exactly the eight `*-VERIFICATION.md` reports, and nothing else (tracked files; the untracked `.planning/phases/QD-124-explaining/.ui-review/` directory predates plan 38 and is not this phase's).
- Every report states `status: passed`, and every `re_verification` block lists `regressions: []` and `gaps_remaining: []`.
- No earlier truth is broken, so no phase-128 plan is named as having broken one.
- What each verifier said moved: 120 dropped three deleted React dock files (phase 122) and added `QadiHttpError.ts`; 121 eight covered files (`GateRegistry.ts`, `DockModel.ts`, `PairIndex.ts`, `TimelineStore.ts` and others); 122 forty-three covered files; 123 and 125 covered files moved by phases 124 to 128; 124 `RemediesGrant.ts` replaced by `Grants.ts` plus 53 moved files; 126 and 127 files moved by phases 127 and 128 (127: owner-approved items 1, 9 and 10).
