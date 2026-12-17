---
phase: QD-127-beyond-the-browser
plan: 04
subsystem: devtools-server
tags: [devtools, diagnostics, wire, deployment, mcp, strict-decode]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 03's `whyNot` grant, the surface lists (`Deployment (both)` is in 127-surface-expected.txt) and CCR-QD-574 registered in spec/README.md"
provides:
  - "`DiagnosticsWire.deployment`: an optional `\"development\" | \"production\"` key, written by `devtoolsServer` from its own `deployment` option and absent from a reading no preset built"
  - "`DiagnosticsReadOptions.deployment`, the option `makeDiagnosticsRead` writes the key from"
  - "`Deployment = Development | Production | Undeclared` (a `Data.TaggedEnum`, value and type) in `@qadi/devtools`, carried on `RemoteDiagnostics.Read` as `deployment`; an absent key reads `Undeclared`"
affects: [plan 27 (`decideMode(flag, deployment)` reads `Read.deployment`), plan 36 (the changeset's upgrade note for the wire key), plan 38 (surface compare)]

actuals:
  tokens: 38000
  tasks: 2
  commits: 2
plan_head_before: 467c6a122124235e69fe76aaf4561b10140d2ed7
plan_head_after: 6bdb322f02519645ac243b74fe9643b275e9c0e4

tech-stack:
  added: []
  patterns:
    - "A server-held fact the client must not guess crosses as one optional strict key and is read into a closed `Data.TaggedEnum` whose absent case is the safe one"

key-files:
  created: []
  modified:
    - packages/devtools/src/model/DiagnosticsWire.ts
    - packages/devtools/src/model/RemoteDiagnostics.ts
    - packages/devtools/src/server/DevtoolsServer.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/model/DiagnosticsWire.test.ts
    - packages/devtools/test/model/RemoteDiagnostics.test.ts
    - packages/devtools/test/server/DevtoolsServer.test.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "`Deployment` rides on `RemoteDiagnostics.Read` beside `reading`, not inside `DiagnosticsReading`: `Diagnostics.ts` cannot import a type from `RemoteDiagnostics.ts` without a madge cycle (`RemoteDiagnostics.ts` already imports `DiagnosticsReading`), and the deployment is a fact about the server that the dock's merged reading has no use for"
  - "`deploymentOfWire` (package-private, `Match.value` over the wire key with an `exhaustive` finish) is the one place an absent key becomes `Undeclared`"
  - "No address, port or flag is read anywhere: a production preset reached at `http://127.0.0.1:3211/__diagnostics` reads `Production`"

requirements-completed: [DVMCP-03]

coverage:
  - id: D1
    description: "A server's own deployment crosses the wire as the optional `deployment` key and the client reads it as the closed `Deployment`: a development preset reads `Development`, a production preset `Production`"
    requirement: "DVMCP-03"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/RemoteDiagnostics.test.ts#fetchDiagnostics reads the server's own deployment; packages/devtools/test/server/DevtoolsServer.test.ts#the diagnostics body carries the preset's own deployment"
        status: pass
    human_judgment: false
  - id: D2
    description: "A reading no preset built has no `deployment` key and reads `Undeclared`; a loopback upstream whose preset says production reads `Production`, so development is never inferred from an address"
    requirement: "DVMCP-03"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/RemoteDiagnostics.test.ts#a loopback production upstream still reads Production; #a reading no preset built carries no deployment key and reads Undeclared"
        status: pass
    human_judgment: false
  - id: D3
    description: "The strict decoder refuses a `deployment` value other than development or production and any undeclared key, and `Deployment` is published, pinned and listed"
    requirement: "DVMCP-03"
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/DiagnosticsWire.test.ts (the deployment cases); packages/devtools/test/surface.test.ts"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche packages/devtools; pnpm spec:api; node scripts/surface-diff.mjs compare 127-surface-base.json (ADDED Deployment (both), WhyNotRouteOptions, whyNotRoute only)"
        status: pass
    human_judgment: false

duration: 5min
completed: 2026-12-11
status: complete
---

# Phase QD-127 Plan 04: the diagnostics reading names its deployment Summary

**The diagnostics wire carries an optional `deployment` key that `devtoolsServer` writes from its own option, and the client reads it into a closed `Deployment` (`Development | Production | Undeclared`) that a loopback production upstream cannot turn into development.**

## Performance

- **Duration:** 5 min
- **Started:** 2026-12-11T00:03:39Z
- **Completed:** 2026-12-11T00:08:30Z
- **Tasks:** 2 (a tracer and an auto task)
- **Files modified:** 11

## Accomplishments

- `DiagnosticsWire` gains `deployment: Schema.optionalKey(Schema.Literals(["development", "production"]))`; `makeDiagnosticsRead` writes it from a new `deployment` option and `devtoolsServer` passes `options.deployment` beside `log`. The strict decoder (`unknownKeys: "refuse"`) is unchanged and still refuses an unknown key and any other value.
- `RemoteDiagnostics.ts` declares `Deployment` and `RemoteDiagnostics.Read` carries it; `deploymentOfWire` maps an absent key to `Undeclared`. `Deployment` is in the named barrel (value and type) and in `spec/overview.md` (Rev 1.271).
- The tracer read `devtoolsServer({ deployment: "development" })` through `HttpRouter.toWebHandler` and `fetchDiagnostics` end to end; task 2 added the production, undeclared, loopback-production, unknown-value and unknown-key cases, the wire cases, the surface value list and type pin.
- Gate 13 (`node scripts/check-api-surface.mjs`) passes and the partial surface compare finds only `ADDED @qadi/devtools Deployment (both)`, `ADDED @qadi/http WhyNotRouteOptions (type)` and `ADDED @qadi/http whyNotRoute (value)`, all on the expected list, with no `REMOVED`, `CHANGED`, `KIND` or `ENTRY` line.

## Task Commits

1. **Task 1: One deployment end to end** - `a3a107add` (feat)
2. **Task 2: The cases, goldens, surface rows and spec** - `6bdb322f0` (test)

**Plan metadata:** the docs commit that follows this file (SUMMARY, STATE, ROADMAP).

## Files Created/Modified

- `packages/devtools/src/model/DiagnosticsWire.ts` - the optional `deployment` key, the `DiagnosticsReadOptions.deployment` option and its write
- `packages/devtools/src/model/RemoteDiagnostics.ts` - `Deployment`, `deploymentOfWire`, and `Read.deployment`
- `packages/devtools/src/server/DevtoolsServer.ts` - passes `options.deployment` into the read
- `packages/devtools/src/index.ts` - `Deployment` on the `RemoteDiagnostics.ts` barrel line
- `packages/devtools/test/model/RemoteDiagnostics.test.ts`, `DiagnosticsWire.test.ts`, `server/DevtoolsServer.test.ts`, `surface.test.ts`, `surface.tst.ts` - the cases, the value list and the type pin
- `spec/overview.md` (Rev 1.271), `spec/README.md` (Rev 1.636) - the `Deployment` row, the widened `DiagnosticsWire` row and the amended CCR-QD-574 row

## Decisions Made

- `Deployment` is carried on `RemoteDiagnostics.Read` beside `reading`, not on `DiagnosticsReading`. Putting it on the reading needs `Diagnostics.ts` to import a type from `RemoteDiagnostics.ts`, which already imports `DiagnosticsReading` from it, so `pnpm circular` (madge counts type imports) would fail; and the deployment is a fact about the server that the dock model's merged reading has no use for. The pre-phase pin `Extract<RemoteDiagnostics, { _tag: "Read" }>["reading"]` is `DiagnosticsReading` still holds untouched.
- The absent key is read in one place, `deploymentOfWire`, with `Match.value(...)` and `Match.exhaustive`, so a third wire value is a compile error there.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `Deployment` carried on `Read`, not as a field of `DiagnosticsReading`**
- **Found during:** Task 1
- **Issue:** The plan's action says "give the client reading a `deployment: Deployment` field". `DiagnosticsReading` lives in `Diagnostics.ts`, which `RemoteDiagnostics.ts` imports; declaring `Deployment` in `RemoteDiagnostics.ts` as the plan says and using it in `Diagnostics.ts` closes an import cycle (`pnpm circular`). Widening `Read.reading` to an intersection instead would have changed the pre-phase pin at `surface.tst.ts` (`reading` is `DiagnosticsReading`), which needs the owner.
- **Fix:** `Read: { reading; deployment }`. The must-have truths hold: the key is optional on the wire, the client reads the closed `Deployment` on what `fetchDiagnostics` answers, an absent key is `Undeclared`.
- **Files modified:** `packages/devtools/src/model/RemoteDiagnostics.ts`
- **Verification:** the new cases, `pnpm typecheck` (0 errors), `pnpm test:tstyche packages/devtools`
- **Committed in:** `a3a107add`

**2. [Rule 3 - Blocking] `spec/README.md` edited, which the plan's file list omits**
- **Found during:** Task 2
- **Issue:** `spec/overview.md` changed, so its revision had to be bumped, and CCR-QD-574 (the ccr-server row plan 03 registered) cites `spec/overview.md Rev 1.270` and describes the server additions; leaving it stale makes the change history disagree with the document.
- **Fix:** `node scripts/spec-revise.mjs` bumped both documents (overview 1.271, README 1.636); the CCR-QD-574 row names both overview revisions and records the deployment key.
- **Verification:** `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` (33 steps match, 310 references resolve)
- **Committed in:** `6bdb322f0`

---

**Total deviations:** 2 auto-fixed (both Rule 3)
**Impact on plan:** Neither changes behaviour or a surface name; plan 27 reads `Read.deployment` instead of `Read.reading.deployment`.

## Owner-approved expectation change, standing item (8)

None needed. No test present at the phase base (`640451fc9`) was changed: the wire goldens and the strict-decoder cases are untouched, and every new case adds to them. The additive key is the one resolution 4 names.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-127-45 is mitigated as the plan states (`Development` only from the body's own key, absent reads `Undeclared`, a loopback production case pinned); T-127-46 is accepted (the reading already names `environment`).

## Notes for later plans

- Plan 27: take the mode's input from `RemoteDiagnostics.Read.deployment` (`Deployment`), not from `reading`.
- Plan 36: the upgrade note for the new wire key goes in the changeset (D-45); an older client's strict decode refuses a body carrying `deployment`, so servers and clients upgrade together.
- Plan 10 (gate 14): carry note from plan 03 still stands (`whyNotRoute` in `HTTP_RUNTIME_PROBES`).
- `CCR-QD-574`'s README row now also records the deployment key, so no new CCR was reserved.

## Next Phase Readiness

Ready for plan 05. No blockers.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*

## Self-Check: PASSED

All eleven key files exist, both task commits (`a3a107add`, `6bdb322f0`) are ancestors of HEAD, the plan's acceptance criteria and the partial surface compare pass.
