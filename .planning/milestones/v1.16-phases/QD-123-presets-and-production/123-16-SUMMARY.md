---
phase: QD-123-presets-and-production
plan: 16
subsystem: example-nextjs
tags: [devtools-server, preset, nextjs, qadi-devtools, process-global]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`devtoolsServer` with `layer`, `routes` and `ingest` (plan 05), `<QadiDevtools url>` reading the provider's feed (plan 10)"
provides:
  - "The Next server is one `devtoolsServer` call pinned once per process (`processGlobal.ts` holds the value; `layer.ts` builds it with `deployment` from `NODE_ENV`; production names `decisions` and `diagnostics`)"
  - "`api.ts` mounts `devtools.routes`; the Edge aggregator route feeds the one log through `devtools.ingest(record, \"Edge\")`"
  - "The page holds `<QadiDevtools url=\"/api\" />` inside the provider; `instrument` follows the build mode; `Dock.tsx` and `DockMount.tsx` are gone"
affects: [123-17, 123-18]

actuals:
  tokens: 6500
  tasks: 2
  commits: 2
plan_head_before: 22f252145c5873bdeab96c5fa717e23f18f2b264
plan_head_after: c9ca42195d7a81dbf701e89156cc7503807f815e

tech-stack:
  added: []
  patterns:
    - "A preset pinned to `globalThis` in one slot (`devtoolsOnce`), so a Route Handler and a Server Component share one log"
    - "`deployment` chosen from `process.env.NODE_ENV` in the host, never in the library"

key-files:
  created:
    - examples/nextjs-newsroom/src/client/HydrationDrops.tsx
    - examples/nextjs-newsroom/test/devtools-routes.test.ts
  modified:
    - examples/nextjs-newsroom/src/server/processGlobal.ts
    - examples/nextjs-newsroom/src/server/layer.ts
    - examples/nextjs-newsroom/src/server/api.ts
    - examples/nextjs-newsroom/src/ui/Shell.tsx
    - examples/nextjs-newsroom/src/client/Newsroom.tsx
    - examples/nextjs-newsroom/test/dock-wiring.test.tsx
  deleted:
    - examples/nextjs-newsroom/src/client/Dock.tsx
    - examples/nextjs-newsroom/src/client/DockMount.tsx

key-decisions:
  - "The behaviour tests live in a new `test/devtools-routes.test.ts` (node environment) instead of a describe in `dock-wiring.test.tsx`: that file runs under happy-dom, whose `Request` drops the `cookie` header the routes read (the same reason `port-routes.test.ts` is node); decided autonomously"
  - "The ingest test builds its record from a real decision through the example's own `forwardingSink`, with its fetch routed into the handler, so the body is a genuine encoded record and not a hand-written one"
  - "`instrument` defaults to `process.env.NODE_ENV !== \"production\"` in `Shell` (the server component), `Providers` keeps its own default of false"

requirements-completed: [DVPRE-04, DVPRE-01, DVPRE-02]

duration: 12 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "The preset's routes answer through the example's router: /__diagnostics is 200 with a decodable Server reading for a subject holding devtools:read and 403 without it, and an ingested record is read back from /__decisions labelled Edge"
    requirement: DVPRE-04
    verification:
      - kind: test
        ref: "examples/nextjs-newsroom/test/devtools-routes.test.ts#DVPRE-04: the preset's routes through the example's router"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Next server holds no makeDecisionLog, collectPortCalls or devtoolsRoutes call; the page is one QadiDevtools element and the old dock files are deleted; the build and typecheck pass"
    requirement: DVPRE-04
    verification:
      - kind: command
        ref: "pnpm --filter @qadi/example-nextjs typecheck && test && build"
        status: pass
    human_judgment: false
  - id: D3
    description: "Production exposure in the Next example is the two named routes, each still guarded; this plan unit-tests the guard (200/403) in development mode and leaves the production build's run to plan 17"
    requirement: DVPRE-02
    verification:
      - kind: test
        ref: "examples/nextjs-newsroom/test/devtools-routes.test.ts"
        status: pass
    human_judgment: true
    rationale: "The production-mode route list is selected from NODE_ENV and is only exercised by plan 17's production e2e"
---

# Phase 123 Plan 16: The Next newsroom is the two-call setup Summary

**The Next newsroom's devtools setup is `devtoolsServer({ ... })` pinned once per process on the server and `<QadiDevtools url="/api" />` in the page, with `instrument` on only in development and production exposing `decisions` and `diagnostics` alone.**

## Performance

- **Duration:** about 12 min (start about 10:52Z estimated, end 11:05Z)
- **Tasks:** 2 (one tracer, one auto)
- **Files modified:** 10 (two created, two deleted)

## Accomplishments

- `processGlobal.ts` pins one `devtools` slot (`devtoolsOnce`) beside `revoked`; the `log` and `portCalls` slots and their helpers are gone. `layer.ts` makes the preset once with `environment: "Server"`, `capacity: 500`, `redact: NO_REDACTION`, `permission: readDevtools`, `policy: canReadDevtools`, and `deployment` from `process.env.NODE_ENV`; `devtools.layer` replaces `log.layer` and `portCalls.layer` in `AppLayer`.
- `api.ts` mounts `devtools.routes` in place of `devtoolsRoutes(...)` and the Edge ingest route calls `devtools.ingest(record.success, "Edge")`. No `makeDecisionLog`, `collectPortCalls` or `devtoolsRoutes(` remains under `src/server`.
- `Shell.tsx` renders `<HydrationDrops />` and `<QadiDevtools url="/api" />` where `DockMount` was; `instrument` defaults to `process.env.NODE_ENV !== "production"`. `Dock.tsx` (the hand-wired source, role graph, subject memo and refused note) and `DockMount.tsx` are deleted. The hydration-drops paragraph keeps its text and test id in the new `HydrationDrops.tsx`. The Newsroom copy now promises only the server's rows.
- `test/devtools-routes.test.ts` (3 tests, titles citing `DVPRE-04`): hakim gets 200 and a body that decodes through `decodeDiagnostics` with environment `Server`; yasmine gets 403; a decision forwarded through the example's own `forwardingSink` to `/aggregator/ingest` is read back from `/__decisions` as hakim labelled `Edge`.
- `pnpm build`, `pnpm --filter @qadi/example-nextjs typecheck`, `test` (48 tests, 8 files) and `build` pass; `node scripts/check-house-style.mjs` is clean (893 files).

## Task Commits

1. **Task 1 (tracer): the Next server is one `devtoolsServer` call pinned per process** - `c9f36ad6b` (feat)
2. **Task 2: the page is one `QadiDevtools` element and `instrument` follows the build mode** - `c9ca42195` (feat)

## Tracer gate

Auto mode: Task 1's `<verify>` (root build, example typecheck and tests) ran to completion and passed before Task 2 started.

## Owner-approved expectation changes (2026-12-07)

- `examples/nextjs-newsroom/test/dock-wiring.test.tsx`, the two cases under `the dock's props` (`the dock is not handed a mismatch count it would never show` and `is mounted through the island, with no spacer holding room for the old fixed dock`): the file they read changed from `src/client/Dock.tsx` to `src/ui/Shell.tsx`; the claims are the same (no `hydrationMismatches=`, the `@qadi/devtools-ui/react` import present, no `45vh`). Reason: the dock's mount moved into `Shell.tsx` and `Dock.tsx` no longer exists.

No other existing expectation changed.

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The behaviour tests are in a new file, not in `dock-wiring.test.tsx`**
- **Found during:** Task 1
- **Issue:** `dock-wiring.test.tsx` runs under happy-dom, whose `Request` drops the `cookie` header, so a per-subject guard cannot be driven there; the example's `port-routes.test.ts` carries `// @vitest-environment node` for that reason, and the environment is per file.
- **Fix:** `test/devtools-routes.test.ts` with the node environment holds the new describe; the titles still cite `DVPRE-04`.
- **Files modified:** `examples/nextjs-newsroom/test/devtools-routes.test.ts` (created)
- **Commit:** `c9f36ad6b`

**Total deviations:** 1 (a file placement). **Impact:** none on the plan's truths.

## Verification

- `pnpm build && pnpm --filter @qadi/example-nextjs typecheck && pnpm --filter @qadi/example-nextjs test`: pass (Task 1). `typecheck && test && build`: pass (Task 2).
- `git grep -n -e makeDecisionLog -e collectPortCalls -e "devtoolsRoutes(" -- examples/nextjs-newsroom/src/server`: nothing. `grep devtools.ingest api.ts`: one line. `git ls-files` of `Dock.tsx` and `DockMount.tsx`: nothing. `grep 'QadiDevtools url="/api"' Shell.tsx`: one line.
- `node scripts/check-house-style.mjs`: 893 files clean.
- Not run: the Next e2e (plan 17 reworks the specs that read the pill at load, and the `server-feed-refused` note and the pill are gone from the page), `pnpm check` in full, the example README (plan 17).

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-123-41 is mitigated in code (production names only `decisions` and `diagnostics`, each guarded by `devtools:read`) and unit-tested for 200 and 403 in development mode; the production-mode selection itself is plan 17's e2e. T-123-SC: no package was installed.

## Issues Encountered

- The Next e2e specs that read the pill or the refused note at load are red against this page until plan 17 reworks them (flagged in the plan; no verify here runs them). The README still describes `Dock.tsx` and `devtoolsRoutes`; it is plan 17's.

## Next Phase Readiness

- Plan 17 can run the Next production e2e (throwaway Playwright config on port 3299, never the committed 3211) against `devtools.routes` in production mode.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
