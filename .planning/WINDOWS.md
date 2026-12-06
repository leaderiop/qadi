---
schema_version: 1
open_count: 1
waived_count: 0
fixed_count: 1
total_count: 2
last_updated: 2026-12-06T04:16:19.617Z
---

# Broken Windows Ledger

> Cross-phase defect register. With `workflow.windows_enforce` enabled, `/gsd-ship` blocks while `open_count > 0`.
> Waive with `gsd-tools windows waive <id> "<reason>"` (reason required).
> Mark fixed with `gsd-tools windows fixed <id>`.

| id | phase | kind | file | line | description | status | reason | recorded_at | resolved_at |
|----|-------|------|------|------|-------------|--------|--------|-------------|-------------|
| 1 | QD-122 | stub | packages/devtools-ui/src/dock/Shell.tsx |  | the status strip's wiring, port-call, guard and erased inputs are undefined, so it reads sink unknown, port calls unknown and no guard registry | open |  | 2026-12-06T03:15:42.695Z |  |
| 2 | QD-122 | stub | packages/devtools-ui/src/dock/Shell.tsx |  | the tabpanel is an empty frame for every tab; plans 18, 19, 20 and 33 fill the Log, Inspector, Simulator, Guards and the remaining panels | fixed |  | 2026-12-06T03:15:48.409Z | 2026-12-06T04:16:19.617Z |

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
  }
]
````
