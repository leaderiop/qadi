---
schema_version: 1
open_count: 2
waived_count: 0
fixed_count: 7
total_count: 9
last_updated: 2026-12-14T09:26:03.047Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | QD-122 | stub | packages/devtools-ui/src/dock/Shell.tsx |  | the status strip's wiring, port-call, guard and erased inputs are undefined, so it reads sink unknown, port calls unknown and no guard registry | open |  | 2026-12-06T03:15:42.695Z |  |
| 2 | QD-122 | stub | packages/devtools-ui/src/dock/Shell.tsx |  | the tabpanel is an empty frame for every tab; plans 18, 19, 20 and 33 fill the Log, Inspector, Simulator, Guards and the remaining panels | fixed |  | 2026-12-06T03:15:48.409Z | 2026-12-06T04:16:19.617Z |
| 3 | 125 | stub | packages/devtools-ui/src/dock/panels/PinsPanel.tsx |  | Copy as test and Export pins press handlers are no-ops until plan 13 wires the export block | fixed |  | 2026-12-09T01:20:31.903Z | 2026-12-09T02:43:10.075Z |
| 4 | 125 | stub | packages/devtools/src/model/ExportTest.ts |  | ExportedTest.Exported.placeholders is always empty until plan 125-11 writes the typed stand-ins | fixed |  | 2026-12-09T01:54:23.666Z | 2026-12-09T02:10:51.198Z |
| 5 | 125 | stub | packages/devtools/src/model/PolicyDiff.ts |  | policyDiff's structural list is always empty until plan 125-15 reads the two explanations aligned by path | fixed |  | 2026-12-09T02:50:42.312Z | 2026-12-09T02:58:53.085Z |
| 6 | 126 | deviation | packages/devtools-ui/src/dock/panels/AccessForm.tsx |  | Typed-subject card edits the id only: no roles, permissions or attributes chips, and no Observed resources select (no model reading of logged resources exists) | fixed |  | 2026-12-10T01:22:52.187Z | 2026-12-10T02:25:29.564Z |
| 7 | 126 | stub | packages/devtools-ui/src/sandbox/SandboxLive.ts | 14 | the live sandbox controller's commands answer Done and do nothing until plan 24 wires the controller to a binding's seam | open |  | 2026-12-10T04:28:52.318Z |  |
| 8 | 128 | unmet-truth | examples/plain-page/e2e/journeys/access.spec.ts |  | Access matrix states (finished, scrolled, cell selected) not scanned: matrix gridcell names omit the visible DENY/ERROR word (axe label-content-name-mismatch, WCAG 2.5.3); changing matrixText.cellName needs owner approval of MT14's pinned names; row 1's rowheader also reads 'partially overlaps other elements' in view | fixed |  | 2026-12-14T05:48:21.088Z | 2026-12-14T06:16:52.097Z |
| 9 | 128 | unmet-truth | examples/plain-page/e2e/journeys/sandbox.spec.ts |  | BANNER_ROOT never scanned on the plain page: no sandbox can start there (L-112), so the banner is not drawn; the started-sandbox banner scan belongs to the Effect UI newsroom's development project (plan 21) | fixed |  | 2026-12-14T05:48:21.259Z | 2026-12-14T09:26:03.047Z |

````json
[
  {
    "id": 1,
    "kind": "stub",
    "phase": "QD-122",
    "file": "packages/devtools-ui/src/dock/Shell.tsx",
    "line": null,
    "description": "the status strip's wiring, port-call, guard and erased inputs are undefined, so it reads sink unknown, port calls unknown and no guard registry",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-06T03:15:42.695Z",
    "resolved_at": null,
    "milestone": "v1.16"
  },
  {
    "id": 2,
    "kind": "stub",
    "phase": "QD-122",
    "file": "packages/devtools-ui/src/dock/Shell.tsx",
    "line": null,
    "description": "the tabpanel is an empty frame for every tab; plans 18, 19, 20 and 33 fill the Log, Inspector, Simulator, Guards and the remaining panels",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-06T03:15:48.409Z",
    "resolved_at": "2026-12-06T04:16:19.617Z",
    "milestone": "v1.16"
  },
  {
    "id": 3,
    "kind": "stub",
    "phase": "125",
    "file": "packages/devtools-ui/src/dock/panels/PinsPanel.tsx",
    "line": null,
    "description": "Copy as test and Export pins press handlers are no-ops until plan 13 wires the export block",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-09T01:20:31.903Z",
    "resolved_at": "2026-12-09T02:43:10.075Z",
    "milestone": "v1.16"
  },
  {
    "id": 4,
    "kind": "stub",
    "phase": "125",
    "file": "packages/devtools/src/model/ExportTest.ts",
    "line": null,
    "description": "ExportedTest.Exported.placeholders is always empty until plan 125-11 writes the typed stand-ins",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-09T01:54:23.666Z",
    "resolved_at": "2026-12-09T02:10:51.198Z",
    "milestone": "v1.16"
  },
  {
    "id": 5,
    "kind": "stub",
    "phase": "125",
    "file": "packages/devtools/src/model/PolicyDiff.ts",
    "line": null,
    "description": "policyDiff's structural list is always empty until plan 125-15 reads the two explanations aligned by path",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-09T02:50:42.312Z",
    "resolved_at": "2026-12-09T02:58:53.085Z",
    "milestone": "v1.16"
  },
  {
    "id": 6,
    "kind": "deviation",
    "phase": "126",
    "file": "packages/devtools-ui/src/dock/panels/AccessForm.tsx",
    "line": null,
    "description": "Typed-subject card edits the id only: no roles, permissions or attributes chips, and no Observed resources select (no model reading of logged resources exists)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-10T01:22:52.187Z",
    "resolved_at": "2026-12-10T02:25:29.564Z",
    "milestone": "v1.16"
  },
  {
    "id": 7,
    "kind": "stub",
    "phase": "126",
    "file": "packages/devtools-ui/src/sandbox/SandboxLive.ts",
    "line": 14,
    "description": "the live sandbox controller's commands answer Done and do nothing until plan 24 wires the controller to a binding's seam",
    "status": "open",
    "reason": "",
    "recorded_at": "2026-12-10T04:28:52.318Z",
    "resolved_at": null,
    "milestone": "v1.16"
  },
  {
    "id": 8,
    "kind": "unmet-truth",
    "phase": "128",
    "file": "examples/plain-page/e2e/journeys/access.spec.ts",
    "line": null,
    "description": "Access matrix states (finished, scrolled, cell selected) not scanned: matrix gridcell names omit the visible DENY/ERROR word (axe label-content-name-mismatch, WCAG 2.5.3); changing matrixText.cellName needs owner approval of MT14's pinned names; row 1's rowheader also reads 'partially overlaps other elements' in view",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-14T05:48:21.088Z",
    "resolved_at": "2026-12-14T06:16:52.097Z",
    "milestone": "v1.16"
  },
  {
    "id": 9,
    "kind": "unmet-truth",
    "phase": "128",
    "file": "examples/plain-page/e2e/journeys/sandbox.spec.ts",
    "line": null,
    "description": "BANNER_ROOT never scanned on the plain page: no sandbox can start there (L-112), so the banner is not drawn; the started-sandbox banner scan belongs to the Effect UI newsroom's development project (plan 21)",
    "status": "fixed",
    "reason": "",
    "recorded_at": "2026-12-14T05:48:21.259Z",
    "resolved_at": "2026-12-14T09:26:03.047Z",
    "milestone": "v1.16"
  }
]
````
