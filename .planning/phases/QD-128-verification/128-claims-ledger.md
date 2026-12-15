# Phase 128 — Claims ledger (DVVER-05, D-27)

The spec reconciliation's claim-by-claim record. Plan 30 (CCR-QD-617, role `ccr-reconcile-a`) reads
`spec/devtools-spec/` and `spec/behaviors/36-devtools-island.md` and `37-devtools-presets.md`; plans 31 to 36 append.

Each row is one claim that names a behaviour, a count, a name, a tab, a route or an absence, the code or test it was
checked against, and its state: `true`, `corrected <commit>` (the old text kept as a `>` blockquote under the
correction), or `historical` (already a blockquote or change-history entry, read and left as the record).

| id | document | line | claim | checked against | state |
| -- | -------- | ---- | ----- | --------------- | ----- |
| C-001 | spec/devtools-spec/01-shell.md | 112 | The dock's tabs are Log · Inspector · Changes · Policies · Roles · Services · Simulator · Pins · Guards, all nine built | `packages/devtools-ui/src/state/Tabs.ts` `TAB_ORDER` (eleven, with Access and Sandbox) and `TAB_LABELS` | corrected TASK1 |
