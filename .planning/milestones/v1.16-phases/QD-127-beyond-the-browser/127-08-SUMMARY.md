---
phase: QD-127-beyond-the-browser
plan: 08
subsystem: cli
tags: [cli, bin, effect-cli, platform-node, workspace-wiring, vitest]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "127-07 closed the devtools-side codecs the CLI's commands will read through"
provides:
  - "`@qadi/cli` 0.12.0: a private, bin-only workspace package that builds, tests and runs"
  - "`qadiCommand`, the root `effect/cli` command every later subcommand joins"
  - "`lib/bin/qadi.js` with a shebang, answering `--help` and `--version` offline"
  - "the `cli` vitest project, its 90 percent coverage row and the `NodeFloor.ts` skip helper"
affects: [127-09, 127-10, qadi tail, qadi explain, qadi devtools, qadi mcp]

actuals:
  tokens: 36000
  tasks: 3
  commits: 4
plan_head_before: d266d239a401ad13acf94de8a65573932953442b
plan_head_after: 557c9fffb55dbb3e99db2a4792077a210d8cf9f5

tech-stack:
  added: ["@qadi/cli (workspace package)", "@effect/platform-node 4.2.0 (already in the lockfile, now a dependency of the cli importer)"]
  patterns:
    - "src emits to lib/src and the bin to lib/bin from two composite projects, so the bin's relative `../src/Program.ts` import resolves inside lib/ after the extension rewrite"
    - "The bin reads its version from the manifest through a JSON import attribute; tsc emits lib/package.json beside lib/bin"

key-files:
  created:
    - packages/cli/package.json
    - packages/cli/README.md
    - packages/cli/tsconfig.json
    - packages/cli/tsconfig.src.json
    - packages/cli/tsconfig.bin.json
    - packages/cli/vitest.config.ts
    - packages/cli/src/Program.ts
    - packages/cli/bin/qadi.ts
    - packages/cli/test/NodeFloor.ts
    - packages/cli/test/Program.test.ts
  modified:
    - tsconfig.build.json
    - tsconfig.json
    - vitest.config.ts
    - pnpm-lock.yaml
    - spec/overview.md
    - .planning/REQUIREMENTS.md

key-decisions:
  - "The bin's version comes from `import manifest from \"../package.json\" with { type: \"json\" }`, not a literal: Node 26 prints no warning and `qadi --version` answers `qadi v0.12.0`, so the version cannot drift from the manifest"
  - "`tsconfig.bin.json` writes its build info to `.bin.tsbuildinfo` because `.gitignore`'s `*.tsbuildinfo` does not match `.tsbuildinfo.bin`"
  - "`@effect/vitest` is the literal `4.2.0` in the cli manifest, not `catalog:`, so the lockfile reuses the entry every other package resolves"

requirements-completed: []

coverage:
  - id: D1
    description: "`@qadi/cli` builds through `tsconfig.build.json` and `node lib/bin/qadi.js --help` prints the root description offline with exit 0"
    requirement: DVCLI-04
    verification:
      - kind: unit
        ref: "packages/cli/test/Program.test.ts#the built bin answers --help offline with exit 0"
        status: pass
      - kind: other
        ref: "bash -c 'pnpm build && head -1 packages/cli/lib/bin/qadi.js | grep -qx \"#!/usr/bin/env node\" && node packages/cli/lib/bin/qadi.js --help | grep -q \"never from flags\"'"
        status: pass
    human_judgment: false
  - id: D2
    description: "The cli vitest project, its coverage row and the Node-floor helper"
    requirement: DVCLI-04
    verification:
      - kind: unit
        ref: "packages/cli/test/Program.test.ts#--help prints the root description"
        status: pass
    human_judgment: false
  - id: D3
    description: "The README, DVCLI-04's amended wording and the workspace gates"
    requirement: DVCLI-04
    verification:
      - kind: other
        ref: "pnpm typecheck && pnpm lint && pnpm circular && node scripts/check-house-style.mjs && grep -q CLI_BIN_BUDGET .planning/REQUIREMENTS.md"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 08: The cli package skeleton Summary

**`@qadi/cli`: a bin-only workspace package whose `qadi --help` answers offline from a type-checked `lib/bin/qadi.js`, wired into the build, the typecheck graph, vitest and the coverage floor.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-11T00:41:00Z
- **Completed:** 2026-12-11T00:54:00Z
- **Tasks:** 3 (plus one gate-driven fix)
- **Files modified:** 16 (10 new, 6 edited)

## Accomplishments

- The package manifest states D-01 to D-04 exactly: `bin`, a closed `exports` of `./package.json` alone, `engines.node >=22.19.0`, `effect ~4.2.0` and `@effect/platform-node 4.2.0` as literal ranges, the three Qadi packages as `workspace:^`, and `private: true` as the sequencing guard plan 10 lifts.
- Two composite projects (`tsconfig.src.json` to `lib/src`, `tsconfig.bin.json` to `lib`) are joined by `packages/cli/tsconfig.json`, listed in `tsconfig.build.json` and `tsconfig.json`; `pnpm build` and `pnpm typecheck` both pass.
- `bin/qadi.ts` imports only `@effect/platform-node/NodeRuntime` and `@effect/platform-node/NodeServices` and runs `Command.run(qadiCommand, { version })` under `NodeServices.layer`; `src/Program.ts` imports no Node built-in.
- `node packages/cli/lib/bin/qadi.js --help` prints the UI-SPEC root description, exit 0, no network; `--version` prints `qadi v0.12.0`.
- The `cli` vitest project aliases core, http and devtools to source; `packages/cli/src/**` has its own 90 percent threshold row; `NodeFloor.ts` exports `belowNodeFloor` and `NODE_FLOOR_REASON` and the spawned test skips below Node 22.19.
- DVCLI-04 now reads that the bin imports `@effect/platform-node` subpaths plus exactly one `node:http` `createServer`, held by the `CLI_BIN_BUDGET` row (resolution 1).

## Task Commits

1. **Task 1: the bin end to end (tracer)** - `590bdb4c7` (feat)
2. **Task 2: the vitest project, coverage row, Node-floor helper and first test** - `1568f263f` (test)
3. **Task 3: README and DVCLI-04's wording** - `cb12c6a0b` (docs)
4. **Gate fix: the Packages table lists `@qadi/cli`** - `557c9fffb` (docs, see Deviations)

The tracer gate passed: `pnpm build`, the emitted shebang, `--help` to a file and the grep for "never from flags" all held before Task 2 began.

## Files Created/Modified

- `packages/cli/package.json` - the manifest above
- `packages/cli/tsconfig.json`, `tsconfig.src.json`, `tsconfig.bin.json` - the two-project build
- `packages/cli/src/Program.ts` - `qadiCommand` with the root description
- `packages/cli/bin/qadi.ts` - the one runtime file
- `packages/cli/vitest.config.ts`, `test/NodeFloor.ts`, `test/Program.test.ts` - the tested project
- `packages/cli/README.md` - what it is, the Node floor, the `redis` peer, the credential sources, the Commands list
- `tsconfig.build.json`, `tsconfig.json`, `vitest.config.ts` - workspace wiring and the coverage row
- `pnpm-lock.yaml` - the new `packages/cli` importer only (25 added lines), produced by `pnpm install`
- `spec/overview.md` - Packages table row, Rev 1.275
- `.planning/REQUIREMENTS.md` - DVCLI-04's wording only; not marked complete

## Decisions Made

- JSON import attribute for the version, since it emitted no warning and cannot drift. tsc therefore emits `lib/package.json` beside `lib/bin`; it ships in the tarball and is harmless.
- The tarball's executable mode comes from the `bin` field: npm and pnpm chmod a linked bin on install, so no `postbuild` step marks `lib/bin/qadi.js` executable. Plan 10's gate 14 check (`node scripts/check-package-install.mjs`) links it and asserts the mode.
- No stub subcommand was added: `qadiCommand` has no subcommands, and each later plan joins its own.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `@effect/vitest` pinned to the literal `4.2.0` instead of `catalog:`**
- **Found during:** Task 1 (`pnpm install`)
- **Issue:** `catalog: latest` resolved `@effect/vitest` to a new `4.2.1` for the new importer (its peer wants `effect ^4.2.1`, the workspace has 4.2.0), adding an unmet peer warning and a second version to the lockfile, though the lockfile's own `catalogs` block records 4.2.0.
- **Fix:** wrote `"@effect/vitest": "4.2.0"` in `packages/cli/package.json`; the re-install dropped the 4.2.1 entries, so the lockfile diff is the cli importer alone.
- **Files modified:** `packages/cli/package.json`, `pnpm-lock.yaml`
- **Verification:** `git diff --stat pnpm-lock.yaml` shows 25 added lines, no `@effect/vitest@4.2.1`; the `cli` project passes.
- **Committed in:** `590bdb4c7`

**2. [Rule 3 - Blocking] The Packages table in `spec/overview.md` lists `@qadi/cli`**
- **Found during:** final gates, after Task 3
- **Issue:** `node scripts/check-api-surface.mjs` (gate 13) requires every workspace package, private or not, to appear in the Packages table; the plan's "every gate passes at the end" held only with the row, which the plan did not list.
- **Fix:** one table row (marked private until plan 10), revision bumped with `node scripts/spec-revise.mjs` to 1.275. No CCR was opened for it: the row records a package's existence and states no behaviour. Plan 10 owns the fuller `@qadi/cli` section.
- **Files modified:** `spec/overview.md`
- **Verification:** `node scripts/check-api-surface.mjs` (1378 exports, 11 packages), `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` pass.
- **Committed in:** `557c9fffb`

**3. [Rule 1 - Bug] `tsconfig.bin.json` build info moved to `.bin.tsbuildinfo`**
- **Found during:** Task 1
- **Issue:** the first name, `.tsbuildinfo.bin`, is not matched by `.gitignore`'s `*.tsbuildinfo` and would have shown as untracked.
- **Fix:** renamed before the first commit.
- **Committed in:** `590bdb4c7`

---

**Total deviations:** 3 auto-fixed (2 blocking, 1 bug)
**Impact on plan:** none on scope; no dependency beyond the plan's list was added.

## Issues Encountered

- `pnpm install` still prints the pre-existing `madge` peer warning for `typescript`; nothing new once `@effect/vitest` is pinned.
- Gate 14 (`node scripts/check-package-install.mjs`) ran in full: 11 packages pack, resolve and authorize, exit 0 (it skips the private cli).

## Authentication Gates

None.

## User Setup Required

None - no external service configuration required.

## Known Stubs

None. `qadiCommand` has no handler by design: it is the root the later plans extend, and `--help` is its whole behaviour here.

## Threat Flags

None. The plan's register (T-127-51, T-127-52, T-127-SC) holds: literal ranges for `effect` and platform-node, `workspace:^` for Qadi packages, subpath imports only, and no package outside the plan's list installed.

## Notes for later plans

- Plan 09: `packages/cli/bin/qadi.ts` has no `node:http` yet; `CLI_BIN_BUDGET` starts at zero and the `cli-imports` rule's bin set is currently two subpaths. `bin/qadi.ts` is outside `tsconfig.test.json`, so only `tsc -b` (through `packages/cli/tsconfig.json`) type-checks it.
- Plan 10: the manifest's `private: true` is the one thing to drop. `lib/package.json` is an emitted copy of the manifest next to `lib/bin`; gate 14's tarball checks should expect it. Gate 13 already lists the package in its table; it still needs to learn a bin-only package's tables.
- The workspace `@effect/vitest` lockfile entry is 4.2.0; `catalog: latest` for a new importer resolves 4.2.1, so any later package that adds the catalog form will re-introduce it.

## Next Phase Readiness

Ready for 127-09. The skeleton builds, tests, types and runs as a bin.

## Self-Check: PASSED

- Created files exist: `packages/cli/package.json`, `README.md`, the three tsconfigs, `vitest.config.ts`, `src/Program.ts`, `bin/qadi.ts`, `test/NodeFloor.ts`, `test/Program.test.ts` all found; `lib/bin/qadi.js` starts with the shebang.
- Commits `590bdb4c7`, `1568f263f`, `cb12c6a0b`, `557c9fffb` are ancestors of HEAD.
- Acceptance criteria: no `from "@effect/platform-node"` root import in `packages/cli`, no `"node:` in `packages/cli/src`, the lockfile diff came from `pnpm install`, the vitest threshold row and `belowNodeFloor` use are present, `QADI_TOKEN` is in the README.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
