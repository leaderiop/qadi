# Deferred items

## Plan 14 (found while verifying, outside its files)

- Gate 11 (`node scripts/check-dod-table.mjs`) reports 5 drifts in
  `spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md`
  (lines 233, 279, 282, 290 and one more): the ADR writes "gate 14" and "gate 13" without naming the script. Plan 01 wrote it.
  Fix: name `scripts/check-package-install.mjs` and `scripts/check-api-surface.mjs` beside each number. `pnpm check` fails until then.

- Resolved by the orchestrator in 102f410a2: ADR-QD-245 now names `scripts/check-package-install.mjs` and `scripts/check-api-surface.mjs` beside each gate number (gate 11 is clean), and names the shipped sentinel `qadi-dock-renderer`.
  status: acknowledged
