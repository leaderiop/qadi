# Phase 127 deferred items

## Gate 11 (`node scripts/check-dod-table.mjs`) is red on plan 01's two ADRs (found by plan 02)

`node scripts/check-dod-table.mjs` reports 13 references in ADR-QD-249 and 4 in ADR-QD-250 that name a gate without a command the
check can find (`[unnamed]`) or whose paragraph names another step's command (`[stale]`: the paragraph holds a `pnpm test` or
`pnpm mutation` token that belongs to a different row than the gate number beside it). They were written by plan 01 and are not caused by
plan 02, so plan 02 left them. Plan 02 fixed the four it caused in its own document, and the one row of `spec/traceability.md` for ADR-QD-250.

Fix: in each flagged paragraph, name the gate by its script (`node scripts/check-package-install.mjs` for gate 14,
`node scripts/check-api-surface.mjs` for gate 13, `node scripts/check-devtools-claims.mjs` for gate 12) and keep one step's command per
paragraph. The phase's docs plan (the one that rewrites the ADR's claims as built) is the natural owner, and `pnpm check` is red on
gate 11 until then.

- Resolved 2026-12-11 by the orchestrator in 5d307b95f: the 17 gate-11 references in ADR-QD-249 and ADR-QD-250 now name their scripts; `node scripts/check-dod-table.mjs` exits 0.
