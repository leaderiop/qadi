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
  status: acknowledged

## Plan 15: `pnpm test:tstyche` fails on `packages/devtools/test/model/Source.tst.ts`

`node scripts/run-tstyche.mjs` (`pnpm test:tstyche`) reports one failing file, `packages/devtools/test/model/Source.tst.ts`, line 32:
`sourceFromStream`'s `onMalformed` refusal type is now a five-member union (`NotJson`, `TooDeep`, `Malformed`, `Inconsistent`,
`UnsupportedVersion`) and the pin names `DecodeRefusal`, which is narrower. Plan 15 changes neither `Source.ts`, `Source.tst.ts` nor
`packages/core/src`, so the failure was not caused by plan 15; plan 15 left it, because the pin is a value expectation
of an earlier plan. Fix: widen the pin to the refusal type `sourceFromStream` now takes, with the owner's approval, because it
changes an existing pin. Every other type test passes (112 of 113 files), including `packages/devtools/test/surface.tst.ts` with the
`RemedyRun` pin plan 15 added.

- Resolved 2026-12-11 by the orchestrator: `packages/devtools/test/model/Source.tst.ts` pins `sourceFromStream`'s whole option type, and 127-14 (dd1e060d8) added the optional `onRetry` observer without updating it, so `pnpm test:tstyche` went red. The pin gains the `onRetry` member: an additive key on a pre-phase pin that weakens nothing, prescribed by BEH-QD-916 Rev 1.28 and BEH-QD-1048, so standing approval (8) covers it (decided autonomously). `pnpm test:tstyche`: 113 files pass, both passes.
  status: acknowledged

## Plan 32: gate 14 (`node scripts/check-package-install.mjs`) fails check 3l on `@qadi/cli`'s five `--help` runs

Found by plan 32 while running gate 14 for its own `#joins` check. The script's five failures are all one line each, `@qadi/cli: \`qadi <command> --help\` resolved a redis specifier: qadi-probe: redis resolved: ./Redis.js`, for `qadi`, `tail`, `explain`, `devtools` and `mcp`: the resolve hook of check 3l refuses any specifier that matches `redis`, and a relative `./Redis.js` is resolved while the bin loads. Plan 32 changes no file of `packages/cli`, `@qadi/devtools`, `@qadi/core` or `@qadi/http`, and every other check of the script passes, including its own new joins check ("joins: the default conditions load JoinsOff.js ... --conditions=development loads JoinsLive.js and carries the sentinel"), so the failure was not caused by plan 32. Not fixed here. Fix: find which module of the bin's import chain names `./Redis.js` (an `effect/unstable/*` barrel the CLI reaches, most likely) and either import the narrower submodule or have the hook judge the resolved path inside the last `node_modules` the way its second clause already does for a store directory, with the owner's approval since it changes check 3l's rule. The phase's last plan (38) runs `pnpm check` and owns the closing run.

- Resolved 2026-12-13 by the orchestrator (decided autonomously): the cause was plan 127-28 (ba4984e3c), whose `packages/cli/src/mcp/CallBounds.ts` imports `effect/persistence/RateLimiter`; that module statically imports effect's own `./Redis.js` (a service abstraction, no client package), and check 3l's hook (127-10, 7a93e1db2) refused any specifier or resolved path matching `/redis/i`. Check 3l now judges package names, not file names: it refuses a bare specifier whose package name matches `/redis/i` and a resolved URL whose package (first one or two segments after the last `/node_modules/`) does, and accepts a relative `./Redis.js` inside a package of another name. Its planted self-checks refuse `import "redis"`, an uninstalled `ioredis` and a file inside an installed `node_modules/redis/`, and accept a planted `./Redis.js` inside a non-redis package. Gate 14 is green again.
  status: acknowledged

## For phase 128: the cause cell's description is read twice (UI review, recommendation 7)

`packages/devtools-ui/src/dock/Log.tsx`'s cause cell sets both `title` and `aria-describedby` to the same `dockText.joins.description` sentence, so some screen readers announce it twice. It is phase 124's id-cell pattern, inherited rather than new, so the phase-127 review fix records it and changes neither: phase 128 should choose one carrier for the description (the hidden span the cell's `aria-describedby` names, with `title` dropped or kept only where no hidden span exists) for the id and cause cells together.
