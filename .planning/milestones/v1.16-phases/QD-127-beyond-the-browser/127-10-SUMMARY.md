---
phase: QD-127-beyond-the-browser
plan: 10
subsystem: infra
tags: [gates, bin-only, surface-diff, check-api-surface, check-package-install, changesets, cli]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 08's private bin-only @qadi/cli workspace package and plan 09's cli-imports house rules"
provides:
  - "isBinOnly (scripts/lib/bin-only.mjs): a manifest with `bin` and an `exports` map with no `\".\"` key, read by the snapshot, gate 13 and gate 14"
  - "the snapshot skips a bin-only package by rule; gate 13 reads its command tree against the Commands table in both directions"
  - "gate 14 check 3l: the packed bin runs through a 755 link, every Commands-table command answers --help offline with no redis resolved, one package.json and no workspace:/catalog: in the tarball"
  - "@qadi/cli public (no `private`) and in the changesets fixed group at 0.12.0"
  - "whyNotRoute and five new @qadi/devtools values probed through the packed artifact"
affects: [127-11, 127-12, 127-17, 127-18, 127-36]

actuals:
  tokens: 87000
  tasks: 3
  commits: 5
plan_head_before: 2478250bacf1535d90049588fd8bb743d182673b
plan_head_after: 7a93e1db298d6c3b67a9c3f622d41d183c434a7b

tech-stack:
  added: []
  patterns:
    - "A bin-only package is recognised by its manifest's shape, never its name, through one shared reading (scripts/lib/bin-only.mjs)"
    - "A gate reading plants its own violations on every run (commands-self-check, bin-self-check)"
    - "The bin reads its version from its manifest at run time, so tsc emits no manifest copy into lib/"

key-files:
  created:
    - scripts/lib/bin-only.mjs
  modified:
    - scripts/surface-diff.mjs
    - scripts/check-api-surface.mjs
    - scripts/check-package-install.mjs
    - packages/cli/package.json
    - packages/cli/bin/qadi.ts
    - packages/cli/tsconfig.bin.json
    - .changeset/config.json
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "A single isBinOnly in scripts/lib/bin-only.mjs instead of one copy per script: the plan asked for a helper in each script, and three copies of one shape rule would drift"
  - "Replace the bin's JSON manifest import with a run-time FileSystem read, rather than prove the emitted lib/package.json harmless: the copy changes Node's nearest-manifest reading under lib/ and carried workspace: and catalog: strings into the tarball"
  - "A bin-only package's entry points are its bins: one `@qadi/cli bin qadi` row in Entry points, checked both ways, and its `./package.json` export is metadata, not an entry point"

patterns-established:
  - "The Commands table of `### \\`@qadi/cli\\`` in spec/overview.md is the document side of the command tree; each later plan adds its command's row"
  - "A resolve-hook probe must judge a specifier before next() (a missing module throws inside it) and a resolved URL only past its last /node_modules/ (a pnpm store directory names its peers)"

requirements-completed: [DVCLI-04]

duration: 75min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 10: The gates read a bin-only package Summary

**`@qadi/cli` is public in the fixed group, and the snapshot, gate 13 and gate 14 read it by its manifest's shape: its commands are held to the overview's Commands table and its packed bin is run offline with no `redis` resolved.**

## Performance

- **Duration:** about 75 min
- **Completed:** 2026-12-11
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments

- `node scripts/surface-diff.mjs` records no entry for a bin-only package and still refuses a typeless package that is not bin-only; `--self-test` plants a bin-only scratch package and a package with a `bin` and a typeless `"."` export (27 checks pass).
- Gate 13 (`node scripts/check-api-surface.mjs`) adds no `src/index.ts` for a bin-only package, walks the built `qadiCommand` through `subcommands`, and fails with `[commands]` unless the Commands table names exactly those commands with exactly their descriptions, and with `[commands-build]` when `lib/src/Program.js` is missing. Four planted cases run every time (`[commands-self-check]`), and a planted `qadi planted` row in `spec/overview.md` was refused by hand.
- A bin-only package's entry points are its bins: gate 13 requires a row `@qadi/cli bin qadi` in "Entry points" and refuses a row with no bin (both directions were tried by hand).
- Gate 14 (`node scripts/check-package-install.mjs`) check 3l: shebang, a mode-755 symlink that runs, every Commands-table command's `--help` through `node <installed>/lib/bin/qadi.js` under a proxy-free environment with exit 0 and its description, a `registerHooks({ resolve })` recorder that fails on any `redis` resolve, exactly one `package.json` in the tarball and no `workspace:` or `catalog:` string in it. Runs skip with a printed reason below the manifest's Node floor and on win32. The hook, the protocol reading and a control case are planted every run (`[bin-self-check]`). Checks 3 and 3b leave a bin-only package's root and `./package.json` out.
- `.changeset/config.json` fixed group takes `@qadi/cli`; `pnpm spec:publish` passes (12 packages at 0.12.0).
- The two carry-note probe lists: `whyNotRoute` is in `HTTP_RUNTIME_PROBES` with a round trip, and `DEVTOOLS_RUNTIME_PROBES` gains `Deployment`, `logLine`, `cliText`, `decodeCatalogue` and `CATALOGUE_TEXT_BOUND`, each exercised once through the packed artifact.

## Carry-note actions

1. **whyNotRoute probe (127-03):** added to `HTTP_RUNTIME_PROBES`; the consumer fixture mounts `whyNotRoute(read, ...)` and requires exact 204, `cache-control: private, no-store`, `vary: Cookie`, an empty body, a 403 behind another permission and for an anonymous request, and, through `devtoolsRoutes({ whyNot: { permission: write } })`, a 204 for a viewer holding both permissions and a 403 for a viewer holding read alone.
2. **New @qadi/devtools value probes (127-07):** added to `DEVTOOLS_RUNTIME_PROBES` (`Deployment`, `cliText`, `decodeCatalogue`, `logLine`, `CATALOGUE_TEXT_BOUND`). `CATALOGUE_TEXT_BOUND` is a number, so it joined `VALUE_PROBES` (whose comment now says "a string or a number") and is held by a compiled use beyond its import. `CatalogueWireRead` is read as a type only.
3. **lib/package.json (orchestrator note after 127-08): replaced, not proven harmless.** The emitted copy is Node's nearest manifest for every file under `lib/` (`type` and package self-reference), and it held the raw `workspace:^` and `catalog:` strings that `pnpm pack` resolves only in the root manifest, so it contradicted this plan's fourth truth. `packages/cli/bin/qadi.ts` no longer imports `../package.json`: it reads the version with `FileSystem` and `Path.fromFileUrl` over `new URL("../../package.json", import.meta.url)` and decodes it with `Schema.fromJsonString`. `tsconfig.bin.json` no longer includes `package.json`, so `lib/` holds `bin/` and `src/` only. Check 3l holds this by requiring exactly one `package.json` in the tarball. `qadi --version` prints `qadi v0.12.0` from the built bin.
4. **127-08's private flag:** removed from `packages/cli/package.json` (task 1), the Packages table row no longer says "private until...", and no gate exempts the package by name.

## Task Commits

1. **Task 1 (tracer): the package goes public, the snapshot and gate 13 skip its index** - `cdd8377f6` (feat)
2. **Task 2: gate 13 reads the command tree against the Commands table** - `0458e14f5` (feat); `cd7ff1a41` (fix: a comment named gate 13 without its script, caught by `node scripts/check-dod-table.mjs`)
3. **Task 3: gate 14 check 3l, the fixed group, the probes, the ccr-server row** - `7a93e1db2` (feat); the bin's version reading it depends on is `ccd3fef0c` (fix)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `scripts/lib/bin-only.mjs` - `isBinOnly`, `binNamesOf` and `commandsTableOf`, the one reading three scripts share
- `scripts/surface-diff.mjs` - skips a bin-only package; self-test plants both shapes
- `scripts/check-api-surface.mjs` - bin-only entries, bin rows, the COMMANDS check and its self-planted cases
- `scripts/check-package-install.mjs` - check 3l, checks 3 and 3b adjusted, the new probes and fixture blocks
- `packages/cli/package.json`, `packages/cli/bin/qadi.ts`, `packages/cli/tsconfig.bin.json` - public, run-time version, no manifest copy
- `.changeset/config.json` - fixed group
- `spec/overview.md` (Rev 1.276) - the `@qadi/cli` section, its Entry points row and Commands table
- `spec/README.md` (Rev 1.641) - the CCR-QD-574 row names this plan's scripts and records the reading

## Decisions Made

See key-decisions. No ADR or CCR was opened: the work is gate mechanics under ADR-QD-250 and CCR-QD-574's existing row.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Commands table breaks gate 13's stale check**
- **Found during:** Task 2
- **Issue:** the stale check reads the first column of every table in the API window as an export name, and the root row `qadi` is an identifier.
- **Fix:** the stale loop skips a table whose header cell is `Command`.
- **Files modified:** `scripts/check-api-surface.mjs`
- **Committed in:** `0458e14f5`

**2. [Rule 3 - Blocking] A bin-only package fails checks 3 and 3b and gate 13's entry check as written**
- **Found during:** Tasks 1 and 3 (a first gate 14 run failed on `import "@qadi/cli"` and on `@qadi/cli/package.json`)
- **Issue:** both read a root and every non-root `exports` key as an importable entry point.
- **Fix:** gate 13 skips a bin-only package's `./package.json` and adds a bin row per bin; gate 14 leaves the root and `./package.json` out of checks 3 and 3b.
- **Committed in:** `cdd8377f6`, `0458e14f5`, `7a93e1db2`

**3. [Rule 1 - Bug] The redis recorder first caught its own false positives**
- **Found during:** Task 3
- **Issue:** judging the resolved URL whole matched pnpm's store directory `..._redis@6.2.1/node_modules/@effect/platform-node`, and judging a specifier after `next()` threw `ERR_MODULE_NOT_FOUND` for a planted `redis` import before the check ran.
- **Fix:** the specifier is judged before `next()`, the URL only past its last `/node_modules/`; planted cases (an import of `redis`, a module under a `redis/` directory, a control that imports nothing) run every time.
- **Committed in:** `7a93e1db2`

**4. [Rule 3 - Blocking] `isBinOnly` is one shared module, not a copy per script**
- **Found during:** Task 3 (a third copy was due)
- **Fix:** `scripts/lib/bin-only.mjs`; the acceptance grep for `isBinOnly` still prints a use in each script.
- **Committed in:** `7a93e1db2`

---

**Total deviations:** 4 auto-fixed (1 bug, 3 blocking). **Impact on plan:** all necessary for the gates to pass; no scope change.

## Issues Encountered

- `pnpm exec vitest run` inside `packages/cli` fails with `describe` undefined; the package's tests run through the root project (`pnpm exec vitest run --project cli --maxWorkers=6`), 2 passed.
- The Packages-table text and the `bin` allowance: `CLI_ROWS` and AGENTS.md section 13c still allow `bin/` to import `../package.json`, which no file does now. It is a dead permission, left for a later plan that edits `scripts/check-house-style.mjs` and section 13c together (plans 17 and 18 already do).

## Known Stubs

None.

## Threat Flags

None: check 3l runs only the packed bin and a hook file in the sandbox, and nothing is published.

## Notes for later plans

- The Commands table is the contract: each command plan adds `| \`qadi tail\` | <description> |` (path in the first cell, description verbatim from `Command.withDescription`) or gate 13 and check 3l both fail. Check 3l compares descriptions with whitespace squashed.
- A command that adds a literal dynamic `import()` must extend check 3l with a start-up probe (the plan's flagged assumption).
- Plan 36's changeset for `@qadi/cli` belongs in the fixed group, which is already in place.

## Self-Check: PASSED

- Gates run green at the end: `node scripts/surface-diff.mjs --self-test` (27 passed), `pnpm spec:api`, `pnpm spec:package` (12 packages pack, resolve and authorize, 781 runtime exports), `pnpm spec:publish`, `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check`, `node scripts/check-house-style.mjs` (1226 files clean), `bash spec/scripts/verify-traceability.sh --strict` (21 pass), and the surface compare against `127-surface-base.json` shows only ADDED lines (no `KIND` or `ENTRY`).
- Acceptance greps pass (`isBinOnly` in both scripts, `Check 3l`, one `@qadi/cli` line in `.changeset/config.json`, the `qadi` root row, `private` absent).
- Commits `cdd8377f6`, `0458e14f5`, `cd7ff1a41`, `ccd3fef0c`, `7a93e1db2` are on the branch; `git rev-list --count` from the recorded base measures 5.
