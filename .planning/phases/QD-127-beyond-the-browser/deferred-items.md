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

## Plan 15: `pnpm test:tstyche` fails on `packages/devtools/test/model/Source.tst.ts`

`node scripts/run-tstyche.mjs` (`pnpm test:tstyche`) reports one failing file, `packages/devtools/test/model/Source.tst.ts`, line 32:
`sourceFromStream`'s `onMalformed` refusal type is now a five-member union (`NotJson`, `TooDeep`, `Malformed`, `Inconsistent`,
`UnsupportedVersion`) and the pin names `DecodeRefusal`, which is narrower. Plan 15 changes neither `Source.ts`, `Source.tst.ts` nor
`packages/core/src`, so the failure was not caused by plan 15; plan 15 left it, because the pin is a value expectation
of an earlier plan. Fix: widen the pin to the refusal type `sourceFromStream` now takes, with the owner's approval, because it
changes an existing pin. Every other type test passes (112 of 113 files), including `packages/devtools/test/surface.tst.ts` with the
`RemedyRun` pin plan 15 added.

- Resolved 2026-12-11 by the orchestrator: `packages/devtools/test/model/Source.tst.ts` pins `sourceFromStream`'s whole option type, and 127-14 (dd1e060d8) added the optional `onRetry` observer without updating it, so `pnpm test:tstyche` went red. The pin gains the `onRetry` member: an additive key on a pre-phase pin that weakens nothing, prescribed by BEH-QD-916 Rev 1.28 and BEH-QD-1048, so standing approval (8) covers it (decided autonomously). `pnpm test:tstyche`: 113 files pass, both passes.
