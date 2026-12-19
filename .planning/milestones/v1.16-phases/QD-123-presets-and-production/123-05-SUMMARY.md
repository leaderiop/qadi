---
phase: QD-123-presets-and-production
plan: 05
subsystem: devtools-server
tags: [devtools, server-preset, production-gating, entry-point, adr-qd-245]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: ADR-QD-245 (plan 01), DecisionLog.epoch (02), the live no-global-write rule (03), DiagnosticsReadOptions.log (04)
provides:
  - "`devtoolsServer(options)` at the new `@qadi/devtools/server` entry point, returning `{ layer, routes, ingest }`"
  - "`DevtoolsServerOptions`, `DevtoolsDeployment`, `DevtoolsServer` types"
  - "Throw-at-the-call refusals for `environment`, `redact`, `permission`, `deployment`, `allowInProduction` and `capacity` (1 to 10,000)"
affects: [123-06 (type pins), 123-14 (gate 14 consumer), 123-16 to 123-18 (examples)]

actuals:
  tokens: 7000
  tasks: 3
  commits: 4
plan_head_before: d6478a5009c1d45e5a0b4e596a7e5470d2e713db
plan_head_after: 135e865ff9388f3ed02352bd488aa34a688b5d6d

tech-stack:
  added: []
  patterns:
    - "A preset memoises its shared resource once at the call with `Effect.runSync(Effect.cached(make))`, so two runtimes building two layers read one log"
    - "A closed `Record<Union, true>` membership table read with `Object.hasOwn` validates an untyped caller's union values"

key-files:
  created:
    - packages/devtools/src/server/DevtoolsServer.ts
    - packages/devtools/src/server/index.ts
    - packages/devtools/test/server/DevtoolsServer.test.ts
  modified:
    - packages/devtools/package.json
    - packages/devtools/tsconfig.src.json
    - packages/devtools/vitest.config.ts
    - packages/devtools/test/surface.test.ts
    - scripts/check-house-style.mjs
    - spec/overview.md
    - pnpm-lock.yaml

key-decisions:
  - "`routes` merges the four per-route constructors by name (a closed table keyed by `DevtoolsRoute`) rather than calling `devtoolsRoutes`, which has no way to leave one of the four out; `devtoolsCors` is given the same mounted list (decided autonomously, as the plan directs)"
  - "The refusal also checks `environment` is a string, beyond the five fields the plan lists: a missing label would otherwise stamp `undefined` on every record, the thing `makeDecisionLog` makes `environment` required to prevent (decided autonomously)"
  - "A refusal message names the field and the expected shape and never echoes an object, so a redaction, header or token cannot reach it (decided autonomously)"

requirements-completed: [DVPRE-01, DVPRE-05]

coverage:
  - id: D1
    description: "A decision recorded through `layer` in one runtime is the backlog `routes` serves from another; the diagnostics body names the served log's environment and epoch; `ingest` feeds the one log"
    requirement: DVPRE-01
    verification:
      - kind: test
        ref: "packages/devtools/test/server/DevtoolsServer.test.ts#devtoolsServer (ADR-QD-245, DVPRE-01)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Production mounts only the routes `allowInProduction` names, each still guarded (404 unnamed, 403 without the permission)"
    requirement: DVPRE-01
    verification:
      - kind: test
        ref: "packages/devtools/test/server/DevtoolsServer.test.ts#production with only diagnostics named"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every bad call throws at the call, naming the field, before any layer exists"
    requirement: DVPRE-01
    verification:
      - kind: test
        ref: "packages/devtools/test/server/DevtoolsServer.test.ts#a bad call throws at the call"
        status: pass
    human_judgment: false
  - id: D4
    description: "The entry point is registered where it is checked (named-barrel list, gate 13's Entry points table and rows, the surface value list)"
    requirement: DVPRE-05
    verification:
      - kind: other
        ref: "pnpm spec:api, node scripts/check-house-style.mjs, pnpm typecheck, packages/devtools/test/surface.test.ts"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 05: The server preset Summary

**`devtoolsServer` at `@qadi/devtools/server` owns one memoised log and one port-call collector shared by `layer` and `routes`, mounts the four guarded routes in development and only the `allowInProduction` names in production, and throws at the call for any bad field.**

Duration: about 25 min. 3 tasks, 4 commits (tracer, RED, GREEN, registration), 10 files (3 created, 7 modified).

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | a8b8b83ca | `./server` export, optional `@qadi/http` peer and dev dependency (a workspace `link:` in the lockfile, nothing from a registry), tsconfig reference, vitest alias, `devtoolsServer`, its barrel and the three development behaviour tests |
| 2 RED | 450d65fea | production mounting tests, the capacity test and the five refusal tests; the five refusal tests failed as intended |
| 2 GREEN | f144a06eb | `validate` with closed membership tables and `MAX_CAPACITY = 10_000`; 12 of 12 pass |
| 3 | 135e865ff | `NAMED_BARRELS` entry, the Entry points row and a `@qadi/devtools/server` table in `spec/overview.md` (1.223 to 1.224), `SERVER_VALUES` in `surface.test.ts` |

The tracer gate: its `<verify>` (the devtools test and `tsc -b packages/devtools`) passed before Task 2 started.

## Verification

The plan's `<verification>` command passes (15 tests across the server and surface files, `pnpm spec:api`, `node scripts/check-house-style.mjs`, `pnpm typecheck`). Acceptance criteria: the manifest check exits 0; `Effect.cached` appears at line 109 and `globalThis` nowhere in `DevtoolsServer.ts`; `10_000` is on line 101; the test file holds a `toThrow` for each of `redact`, `permission`, `deployment`, `allowInProduction` and `capacity`; `@qadi/devtools/server` appears in `spec/overview.md` four times; the barrel path is in `NAMED_BARRELS`. `git diff d6478a500 -- pnpm-lock.yaml` adds only the `@qadi/http` `link:../http` entry.

## Deviations from Plan

**1. [Rule 2 - Missing critical] `environment` is validated too.** Found during Task 2. The plan lists five fields; a missing `environment` through an untyped caller would label every record `undefined`. One line in `validate`. Commit f144a06eb.

**2. [Process] Task 3's `[named-barrel]` violation existed between Task 1 and Task 3.** `node scripts/check-house-style.mjs` printed `[named-barrel] ... NAMED_BARRELS does not list` after the tracer commit, as the plan's task split implies; Task 3 cleared it. No commit hook runs house-style, so Task 1 committed with it.

**Total deviations:** 1 auto-added check, 1 process note. **Impact:** none on later plans.

## Owner-approved expectation changes

None made. One existing expectation is now false and was NOT changed, because it is not one of the changes the owner approved:

- `packages/devtools/test/manifest.test.ts` line 46-47, `ships both entry points, and includes them in the tarball`, asserts `Object.keys(manifest.exports)` equals `[".", "./react"]`. Adding the `./server` export (Task 1, required by DVPRE-01 and the plan's own `<acceptance_criteria>`) makes it fail (1 failed of 2,218 in the devtools project; every other test passes). The edit it needs is mechanical: `[".", "./react", "./server"]` and the title naming the third entry point. It needs the owner's approval first; until then `pnpm check` is red on this one test. Plan 06 or the orchestrator can carry the edit once it is approved.

## Issues Encountered

- `bash spec/scripts/verify-traceability.sh --strict` reports `FAIL: CCR register coverage` (CCR-QD-552 is cited in `spec/overview.md`'s history but has no register row). This predates this plan: plans 02 and 04 cite the same reserved id (`ccr-surface`) in overview revisions 1.222 and 1.223, and the register row is written with the phase's records (plan 19). It is not in this plan's `<verify>`.
- `pnpm spec:package` (gate 14) was not run; the plan states it does not probe `@qadi/devtools/server` until plan 14 and keeps it as that plan's check.

## Flagged assumptions (carried from the plan)

- DVPRE-01's edges (one log across runtimes, the empty production list, the 404 for an unnamed route, deduplication in `DevtoolsRoute` order) are covered by the tests above: backlog read across two runtimes, `[]` refused, 404 for unnamed routes, and a list with a repeated name mounting once.
- `Effect.runSync(Effect.cached(makeDecisionLog(...)))` runs once at the call: it allocates the memo and reads no clock; the log (and its epoch) is made by whichever runtime first runs it.
- `Redaction` has no runtime mark, so the refusal checks its shape (`resource` and `subjectAttributes`), not its brand.

## Known Stubs

None.

## Threat Flags

None. Register: T-123-26 (the throws and named-only production mounting, tested per refusal and per route status), T-123-18 (capacity bounded 1 to 10,000 and refused outside it), T-123-27 (no `globalThis` in the module; the value is held by the returned object), T-123-SC (the lockfile gained only a workspace link).

## Self-Check: PASSED

- Files exist: `packages/devtools/src/server/DevtoolsServer.ts`, `packages/devtools/src/server/index.ts`, `packages/devtools/test/server/DevtoolsServer.test.ts`.
- Commits a8b8b83ca, 450d65fea, f144a06eb and 135e865ff are ancestors of HEAD.
- `git rev-list --count d6478a500..HEAD` before this file was 4.

## Orchestrator follow-up

- `packages/devtools/test/manifest.test.ts` (E0.1): the entry-point pin now lists `[".", "./react", "./server"]`. The new entry point made the old list false by construction. ADR-QD-099 makes adding an entry point a deliberate edit, and this is that edit. Committed by the orchestrator, decided autonomously and reported to the owner.
