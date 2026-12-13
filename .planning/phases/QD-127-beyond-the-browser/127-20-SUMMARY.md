---
phase: QD-127-beyond-the-browser
plan: 20
subsystem: cli
tags: [qadi-devtools, upstreams, catalogue, exit-codes, effect-filesystem]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 19's proxy, the 16-upstream bound and the typed listen refusals; plan 11-12's Upstream/probeRead/refusalOf flow"
provides:
  - "startUpstreams: every upstream parsed, then probed in order, admitted only on its exact 200"
  - "DuplicateEnvironment (exit 2) and UpstreamAt (a refusal led by its upstream's place, keeping its own exit code)"
  - "--catalogue / readCatalogue / CatalogueRefused (exit 2): a file read once through FileSystem, decoded by decodeCatalogue alone"
  - "the served config carrying the catalogue's wire form beside the upstream labels"
affects: [127-22 mcp command (reuses catalogueFlag and readCatalogue), 127-35 records, 127-36 changesets]

actuals:
  tokens: 13700
  tasks: 3
  commits: 4

plan_head_before: 9ee2afa46e4b6ce00f9fd56717fd1a3013b5a31b
plan_head_after: fd46d2d758857754bb2ef409713b8470fa346f4e

tech-stack:
  added: []
  patterns:
    - "an upstream refusal is wrapped (UpstreamAt) and delegates exitCodeOf to the wrapped refusal"
    - "a command reads a local file through the FileSystem service and a public strict codec, never import or evaluate"
    - "several fixtures behind one fetch, told apart by prefix (fixtureFetch)"

key-files:
  created:
    - packages/cli/src/devtools/Upstreams.ts
    - packages/cli/src/Files.ts
    - packages/cli/test/devtools/Upstreams.test.ts
    - packages/cli/test/Files.test.ts
  modified:
    - packages/cli/src/devtools/Serve.ts
    - packages/cli/src/ExitCode.ts
    - packages/cli/README.md
    - packages/devtools/src/model/CliText.ts
    - packages/devtools/test/model/CliText.test.ts
    - packages/cli/test/ExitCode.test.ts
    - packages/cli/test/devtools/Serve.test.ts
    - packages/cli/test/support/FixtureUpstream.ts
    - packages/cli/test/support/RunningDevtools.ts
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs

key-decisions:
  - "An upstream that reports no environment (a server with no log) is shown as a blank cell and collides with none: it holds no record to attribute"
  - "Upstream stderr lines print only after every upstream is admitted, so a refused run prints its refusal and no misleading 'read: granted' line"
  - "A refusal of an upstream is wrapped as UpstreamAt rather than adding an index field to five refusal classes that tail and explain share"
  - "cliText.startup.catalogue takes the full closed stage union TooLong | NotJson | TooDeep | Malformed | Unreadable"
  - "The catalogue is read before any upstream is asked, so a bad file ends the run before any network request"

patterns-established:
  - "DuplicateEnvironment compares raw environments and prints them through terminalSafe at the TERMINAL_CELL_BOUND cap"

requirements-completed: [DVCLI-03]

duration: 6 min
completed: 2026-12-13
status: complete
---

# Phase 127 Plan 20: qadi devtools over several upstreams and a catalogue Summary

**`qadi devtools` probes every upstream in order, refuses two that report one environment, names a refused upstream by its place, and reads `--catalogue` once through `FileSystem` and `decodeCatalogue` into the page's config.**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-13T00:20:27Z
- **Completed:** 2026-12-13T00:26:23Z
- **Tasks:** 3 (tracer, TDD, auto)
- **Files modified:** 15

## Accomplishments

- `startUpstreams(texts, headers)` parses every URL, then probes each upstream's diagnostics in order and answers the admitted list (label, environment, upstream), or the first refusal. `devtoolsCommand` prints one dim stderr line per upstream and hands every label to `/qadi-cli/config`; the last stdout line is `cliText.servingLine(n, url)`.
- `DuplicateEnvironment { i, j, environment }` (exit 2, `cliText.duplicateEnvironment`, the environment escaped and cut) names the first colliding pair; `UpstreamAt { index, refusal }` leads any other refusal with `cliText.refusals.prefixed(index, …)` and keeps the wrapped refusal's exit code (3, 4 or 5). No listener is asked for in either case, and no later upstream is probed.
- `--catalogue <path>`: `catalogueFlag` and `readCatalogue` (`Files.ts`) read through `FileSystem.readFileString`, decode with `decodeCatalogue` only and answer the wire form `{ version: 1, policies, roles }`, which the config route already encoded. `CatalogueRefused { path, stage }` (exit 2) carries the path and stage only; a missing file is `Unreadable`.
- No record is stamped: a test reads upstream 2's backlog through the proxy and finds it byte-equal to what that server sent, each row carrying its own `environment`.
- README documents `qadi devtools`; `Files.ts` and `devtools/Upstreams.ts` join the cli mutation scope and per-file floor and `EXPECTED_FLOOR`.

## Task Commits

1. **Task 1 (tracer): two upstreams end to end** - `dfae51bee` (feat). Tracer verify re-run: the Upstreams test and `tsc -b packages/cli` pass.
2. **Task 2 (TDD): DuplicateEnvironment, per-place refusals, no stamping**
   - RED `a8ddf3037` (test). Target: "refuses two upstreams that report one environment with exit 2, and starts no listener". `gsd_run check tdd-red-evidence` answered `RED_EVIDENCE_OK` (`target_test_failed`); 10 of 13 tests failed on assertions. Semantic assessment: the target ran, started the dock over two upstreams of one environment and failed on `expected 'served' to be 2`; the per-place cases failed on a missing `UpstreamAt` and the unprefixed sentence; no setup, import or zero-test fault.
   - GREEN `99e4ac92c` (feat).
   - No REFACTOR commit.
3. **Task 3: `--catalogue`, README, mutation scope** - `fd46d2d75` (feat).

**Plan metadata:** the docs commit following this file.

## Files Created/Modified

- `packages/cli/src/devtools/Upstreams.ts` - `startUpstreams`, `upstreamLineOf`, `DuplicateEnvironment`, `UpstreamAt`.
- `packages/cli/src/Files.ts` - `catalogueFlag`, `readCatalogue`, `CatalogueRefused`, `CatalogueStage`.
- `packages/cli/src/devtools/Serve.ts` - uses both; reads the catalogue before any probe.
- `packages/cli/src/ExitCode.ts` - three refusals join `CliRefusal`, `exitCodeOf` and `REFUSAL_TAGS`.
- `packages/devtools/src/model/CliText.ts` - `startup.catalogue` accepts `TooLong` and `Unreadable`.
- Tests and support: `Upstreams.test.ts`, `Files.test.ts`, `ExitCode.test.ts`, `FixtureUpstream.ts` (`fetch`, `fixtureFetch`), `RunningDevtools.ts` (`fetchLayer` and `files` parameters, `fileOver`).

## Decisions Made

See `key-decisions`. `ConfigRoute.ts` needed no change: `IslandConfig` already carries an optional `catalogue` and the route already encodes it, so only the command's wiring changed. The plan's acceptance grep `grep -n "startUpstreams" packages/cli/src/devtools/Serve.ts` prints two lines (the import and the one call), not one.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A refusal wrapper instead of unprefixed refusals**
- **Found during:** Task 2
- **Issue:** the plan wants an upstream's refusal reported by index, but `UpstreamRefused` and the others carry no index and are shared with `tail` and `explain`.
- **Fix:** `UpstreamAt { index, refusal }`, joined to `CliRefusal`, `exitCodeOf` (delegating) and `REFUSAL_TAGS`.
- **Files modified:** `packages/cli/src/devtools/Upstreams.ts`, `packages/cli/src/ExitCode.ts`
- **Committed in:** `99e4ac92c`

**2. [Rule 2 - Missing critical] `Unreadable` and `TooLong` stages in `cliText.startup.catalogue`**
- **Found during:** Task 3
- **Issue:** the sentence took only the codec's three stages; the plan requires `Unreadable`, and `decodeCatalogue` also answers `TooLong`.
- **Fix:** the parameter is the full five-stage closed union, with two pin cases added to `CliText.test.ts` (an addition to a test written earlier in this phase, weakening nothing).
- **Files modified:** `packages/devtools/src/model/CliText.ts`, `packages/devtools/test/model/CliText.test.ts`
- **Committed in:** `fd46d2d75`

**3. Plan-directed update of a test written in this phase**
- `packages/cli/test/devtools/Serve.test.ts`, "serves as many upstreams as the dock reads": it reused one fixture sixteen times (one environment), which `DuplicateEnvironment` now refuses. It now builds sixteen fixtures with distinct environments and prefixes. Created by `3174b5ca0` (plan 19); not a phase-base test, no owner approval needed.

**Total deviations:** 2 auto-fixed (both Rule 2), 1 plan-directed test update. **Impact:** none on scope.

## Issues Encountered

- `exitCodeOf(UpstreamAt)` is recursive through the annotated `Match.type` constant, which is the form AGENTS.md section 5a prescribes; no problem arose.
- `Effect.die` in `startUpstreams` is an unreachable arm (a read that is no grant always has a refusal) kept to narrow `probed` without a cast; a mutant there survives by construction, and so do the two `?? ` defaults in `readCatalogue` (`decodeCatalogue` always answers both fields). The per-file mutation floor (80) was not run here: a Stryker run is the owner's.

## Known Stubs

None.

## Threat Flags

None. T-127-83 (`DuplicateEnvironment`, no stamping), T-127-84 (grants stay upstream 0's: nothing here unions them) and T-127-85 (`CatalogueRefused` holds path and stage; a test searches every output for a marker planted in each refused file) are mitigated as the plan states. Known limit, recorded as a `shortcut:` comment in `Files.ts`: the whole file is read before the length bound is checked.

## Verification

- `pnpm exec vitest run --project cli --maxWorkers=6`: 22 files, 506 tests pass.
- `pnpm typecheck` exits 0; `pnpm test:tstyche` (both passes, whole repo) exits 0, 113 files.
- `node scripts/check-house-style.mjs` clean; `pnpm spec:gates` (gate 11, `node scripts/check-dod-table.mjs`) passes; `node scripts/check-api-surface.mjs` (gate 13) passes.
- Gate 14 (`node scripts/check-package-install.mjs`) was not run: no export, bin or Commands-table row changed.

## Notes for later plans

- Plan 22 (mcp): reuse `catalogueFlag` and `readCatalogue` from `packages/cli/src/Files.ts`; `startDevtools` in `test/support/RunningDevtools.ts` now takes `fetchLayer` and `files` (`fileOver(path, text)`) after `listener`.
- Plan 35 (records): `qadi devtools` behaviour text needs `--catalogue`, `DuplicateEnvironment`, `UpstreamAt`, the `Unreadable`/`TooLong` stages, and that an upstream with no log reports a blank environment and never collides; stderr upstream lines print only after every upstream is admitted.
- Plans 35/36: the `@qadi/devtools` changeset names `cliText.startup.catalogue` now taking `TooLong` and `Unreadable`.

## Next Phase Readiness

Ready for plan 21.

## Self-Check: PASSED

Files exist: `packages/cli/src/devtools/Upstreams.ts`, `packages/cli/src/Files.ts`, `packages/cli/test/devtools/Upstreams.test.ts`, `packages/cli/test/Files.test.ts`. Commits `dfae51bee`, `a8ddf3037`, `99e4ac92c`, `fd46d2d75` are ancestors of HEAD.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-13*
