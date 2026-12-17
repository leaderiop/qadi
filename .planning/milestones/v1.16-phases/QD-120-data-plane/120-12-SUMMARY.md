---
phase: QD-120-data-plane
plan: 12
subsystem: http
tags: [cors, devtools-routes, origin-allowlist, preflight, middleware]

requires:
  - phase: QD-120-data-plane
    provides: "devtoolsRoutes, devtoolsPath and the guarded routes (plan 10), the id ledger (plan 02)"
provides:
  - "devtoolsCors(options) and DevtoolsCorsOptions: an exact-origin CORS layer acting only on the devtools paths"
  - "DevtoolsRoutesOptions.cors: { origins, credentials? } merges the layer for the routes devtoolsRoutes mounts"
  - "DevtoolsCors.test.ts: allowlist, refusal, scope, preflight and host-composition pins"
affects: [QD-120 plan 13+, 17-docs, standalone dock]

actuals:
  tokens: 5400
  tasks: 3
  commits: 4

plan_head_before: 9f8c382e0a74163a5d115e3271b87d3465688a4f
plan_head_after: 19ccb1cc436bfcd2c8d32a0466d15f60b2848037

tech-stack:
  added: []
  patterns:
    - "A devtools-scoped cross-cutting layer is a global router middleware keyed on the exact devtoolsPath set, never the prefix"
    - "Vary is added through HttpEffect.appendPreResponseHandler so it also reaches responses rendered from errors"

key-files:
  created:
    - packages/http/src/DevtoolsCors.ts
    - packages/http/test/DevtoolsCors.test.ts
  modified:
    - packages/http/src/DevtoolsRoutes.ts
    - packages/http/src/index.ts

key-decisions:
  - "An origin off the list, or none, gets Vary: Origin and no access-control header; its OPTIONS is answered 204 by the layer itself (a bare 404 from the router could carry no Vary)"
  - "effect's HttpMiddleware.cors is called with a predicate and only for an allowlisted origin; HttpRouter.cors and the array form are never used"
  - "Two global CORS layers on one path: the first added is outermost and answers the preflight; both orders are pinned and the module doc tells the host to skip devtoolsPath paths"

patterns-established:
  - "Construction refusals are sync throws prefixed with the constructor name (devtoolsCors: ...), as decisionStreamRoute does"

requirements-completed: [DVDATA-09]

coverage:
  - id: D1
    description: "An allowlisted origin preflights ahead of the guard (204, extractor not called) and reads the backlog with its own origin answered; credentials only when set"
    requirement: "DVDATA-09"
    verification:
      - kind: unit
        ref: "packages/http/test/DevtoolsCors.test.ts#BEH-QD-913: an allowlisted origin preflights the stream path ahead of the guard"
        status: pass
    human_judgment: false
  - id: D2
    description: "Construction refuses empty, *, null, path, query, fragment, other scheme and duplicate; any other origin or none gets Vary and no access-control header; a host route beside the prefix is untouched"
    requirement: "DVDATA-09"
    verification:
      - kind: unit
        ref: "packages/http/test/DevtoolsCors.test.ts#INV-QD-472"
        status: pass
    human_judgment: false
  - id: D3
    description: "No OPTIONS route in the registry; a denied bearer preflights 204 and its GET is 403 with CORS headers; both orders against a host's own CORS pinned"
    requirement: "DVDATA-09"
    verification:
      - kind: unit
        ref: "packages/http/test/DevtoolsCors.test.ts#with a host's own global CORS middleware"
        status: pass
    human_judgment: false

duration: 8min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 12: CORS for the devtools routes Summary

**`devtoolsCors` answers CORS for the devtools routes from an exact-origin allowlist through a global router middleware scoped to the exact devtools paths, calls `HttpMiddleware.cors` with a predicate only for allowlisted origins, and answers preflights before the guard.**

## Performance

- **Duration:** about 8 min
- **Completed:** 2026-12-05T02:24:09Z
- **Tasks:** 3
- **Files modified:** 4 (2 created, 2 modified)

## Accomplishments

- `devtoolsCors({ origins, credentials?, prefix?, routes? })` returns a layer needing `HttpRouter`. It validates origins at construction (empty list, `*`, `null`, path including a trailing slash, query, fragment, other scheme, duplicate; each message starts `devtoolsCors:` and names the value; an origin must equal `new URL(origin).origin`).
- For an allowlisted origin on a devtools path it runs `HttpMiddleware.cors` with a predicate: `access-control-allow-origin` is that origin, `Vary: Origin`, method `GET`, headers `authorization,last-event-id`, `access-control-allow-credentials: true` only with `credentials`. Any other origin or none gets only `Vary: Origin` (added through `HttpEffect.appendPreResponseHandler`, merged with an existing `Vary`) and its `OPTIONS` is answered 204 by the layer. Off-path requests, including a host route under the same prefix, run untouched.
- `devtoolsRoutes(..., { cors })` merges the layer for exactly the routes it mounts (diagnostics only when given), with its prefix.
- The preflight never reaches the guard or the extractor and no `OPTIONS` route exists (the registry lists none). A denied bearer's preflight is 204 and its next GET is 403 with the CORS headers.
- Host composition observed and pinned in both orders: the first-added global CORS layer is outermost and answers every preflight on a devtools path, so a host CORS added first refuses the dock's preflight, and one added last has the devtools layer answer it. The module doc says so and tells the host to skip `devtoolsPath(...)` paths.

## Task Commits

1. **Task 1: an allowlisted origin preflights and reads the stream path (tracer)** - `eb489d9c` (feat)
2. **Task 2: refusals, other origins, off-path, credentials only when set** - RED `c2ddb63b` (test), GREEN `6909ffc1` (feat)
3. **Task 3: preflight ahead of the guard, no OPTIONS route, host composition, module doc** - `19ccb1cc` (test)

**Plan metadata:** committed with the final docs commit.

## TDD notes

- Task 2 RED: 11 of 16 tests failed on the planned assertions (no throw for each refused value and the empty list; `vary` empty for an off-list origin's GET and `OPTIONS` and for a no-`Origin` GET). The other five (happy path, accepted origins, host route untouched, no credentials header) already held from Task 1 and stay as pins. GREEN made all 16 pass.
- Task 3 is characterization: the layer already behaved this way after Task 2, so its tests passed on first run (no RED to record); the composition test first printed the observed headers, which were then pinned as written.

## Files Created/Modified

- `packages/http/src/DevtoolsCors.ts` - the layer, validation and the module doc
- `packages/http/src/DevtoolsRoutes.ts` - `cors` option, merged for the mounted routes
- `packages/http/src/index.ts` - barrel line
- `packages/http/test/DevtoolsCors.test.ts` - 20 tests

## Decisions Made

See key-decisions. `@qadi/http` has no `surface.test.ts` and `spec/overview.md` rows are plan 17's, so no further export lines were added.

## Deviations from Plan

None - plan executed exactly as written.

No expectation changed: no existing assertion or type pin was edited, and no negative tstyche pin was added, so `NOT_CALLABLE_PIN_BUDGET` is untouched.

## Issues Encountered

None. `pnpm lint` prints pre-existing oxlint warnings for untracked `.codex/` and `.agents/` files and one in `packages/core/test/ResourceWire.test.ts`; `house-style` is clean.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

The routes are readable cross-origin once a host passes `cors`. Plan 17 adds the `spec/overview.md` rows for `devtoolsCors` and `DevtoolsCorsOptions` and the traceability test paths.

## Threat Flags

None. T-120-14, T-120-15 and T-120-25 are mitigated and tested; no new network surface beyond the planned middleware.

## Known Stubs

None.

## Self-Check: PASSED

`DevtoolsCors.ts` and `DevtoolsCors.test.ts` exist; commits `eb489d9c`, `c2ddb63b`, `6909ffc1` and `19ccb1cc` are on the branch; `pnpm vitest run`, `pnpm test:tstyche`, `pnpm test:bdd`, `pnpm typecheck` and `pnpm lint` exit 0; acceptance greps (`global: true` count 1, `HttpRouter.cors` outside comments 0) pass.

---
*Phase: QD-120-data-plane*
*Completed: 2026-12-05*
