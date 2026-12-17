---
phase: QD-126-exploring
plan: 05
subsystem: http
tags: [devtools, who-can, guarded-route, devtoolsServer, permission, cors]

requires:
  - phase: QD-126-exploring
    provides: "plan 04: the sealed member and the goldens; ADR-QD-248 and BEH-QD-1027 written before the code"
provides:
  - "whoCanRoute and WhoCanRouteOptions in @qadi/http: GET /__who-can answering an exact empty 204"
  - "DevtoolsRoute gains whoCan; devtoolsRoutes and devtoolsServer take whoCan"
  - "DevtoolsRouteList.test.ts: no route answers subjects and none exists for view-as or the sandbox"
affects: [126-06 (the client probes the grant), devtools-ui mount, the newsroom e2e]

actuals:
  tokens: 64000
  tasks: 3
  commits: 3

plan_head_before: 3e2dc2ec3b1dbf3720660c341b9d47e5fff2963f
plan_head_after: 88e385f96bca2a6be0d5c8524ee650f682ca1c8c

tech-stack:
  added: []
  patterns:
    - "A capability grant is a guarded GET answering an empty 204 whose default policy is allOf([read, hasPermission(capability)])"
    - "A route-list test reads the mounted routes from PermissionRegistry, so a route added outside the closed list fails"

key-files:
  created:
    - packages/http/src/WhoCanRoute.ts
    - packages/http/test/WhoCanRoute.test.ts
    - packages/devtools/test/server/DevtoolsRouteList.test.ts
    - .changeset/http-who-can-route.md
    - .changeset/devtools-exploring.md
  modified:
    - packages/http/src/{DevtoolsRouteAddress,DevtoolsRoutes,DevtoolsCors,index}.ts
    - packages/devtools/src/server/DevtoolsServer.ts
    - scripts/check-package-install.mjs
    - spec/{overview,README,traceability}.md
    - spec/behaviors/40-devtools-exploring.md
    - spec/decisions/245-devtools-in-two-calls-a-server-preset-a-client-preset-and-on-demand-production-loading.md
    - spec/decisions/index.yaml
    - packages/http/README.md
    - apps/website/src/content/docs/docs/{packages/http,reference/upgrading}.md

key-decisions:
  - "whoCan is mounted by the same shape as remedies: the option, ROUTE_ORDER, the membership table, the preset-time throw, the mount predicate and the mount, so the two capabilities cannot drift"
  - "The route list is read from PermissionRegistry through /__permissions rather than from a router internal, so a guarded route added without a place in the closed list fails the test"
  - "devtoolsCors with no routes option answers /__who-can too (ALL_ROUTES), since D-09 puts the route inside the CORS allowlist"

patterns-established:
  - "Each negative or closed-list assertion in the route-list test has a positive twin (the view-as and path-parameter predicates are shown to refuse what they describe)"

requirements-completed: []

coverage:
  - id: D1
    description: "whoCanRoute is a guarded GET at /__who-can answering an exact empty 204 with private, no-store and vary: Cookie, 403 otherwise, whatever query it is sent"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/http/test/WhoCanRoute.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "DevtoolsRoute is the six-member union; devtoolsRoutes mounts who-can only when given, with the default policy allOf([read, who-can]); 403 for read alone, 403 for who-can alone, 204 for both"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/http/test/DevtoolsRoutes.test.ts#whoCan given"
        status: pass
      - kind: unit
        ref: "packages/http/test/DevtoolsRouteAddress.tst.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "devtoolsServer({ whoCan }) mounts it in development, in production only when allowInProduction names it, and throws when it is named without the option"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/server/DevtoolsServer.test.ts#whoCan"
        status: pass
    human_judgment: false
  - id: D4
    description: "Every route devtoolsRoutes and devtoolsServer mount with every option is a GET at the closed list, with no path parameter, an empty who-can body for a hostile query, and no view-as or sandbox path"
    requirement: DVEXR-02
    verification:
      - kind: unit
        ref: "packages/devtools/test/server/DevtoolsRouteList.test.ts"
        status: pass
    human_judgment: false
  - id: D5
    description: "The packed tarballs compile and serve whoCanRoute, devtoolsRoutes and devtoolsServer with whoCan; surface compare adds only expected names"
    verification:
      - kind: integration
        ref: "pnpm spec:package; node scripts/surface-diff.mjs compare 126-surface-base.json (ADDED @qadi/http whoCanRoute (value), nothing outside 126-surface-expected.txt, no KIND or ENTRY line)"
        status: pass
    human_judgment: false

duration: 32min
completed: 2026-12-09
status: complete
---

# Phase 126 Plan 05: The who-can grant route Summary

**`whoCanRoute` (`GET /__who-can`, an exact empty 204 behind the read and who-can permissions together) with `devtoolsRoutes` and `devtoolsServer` options, and a route-list test proving no route answers subjects or exists for view-as or the sandbox.**

## Performance

- **Duration:** 32 min
- **Started:** 2026-12-09T21:19:00Z
- **Completed:** 2026-12-09T21:52:00Z
- **Tasks:** 3
- **Files modified:** 26

## Accomplishments

- `@qadi/http` gains `whoCanRoute(permission, policy, options?)` and `WhoCanRouteOptions`, the remedies route's shape: a 204 with no body and the two cache headers to a permitted viewer, the guard's 403 to anyone else, and the same empty answer whatever query it is sent. `DevtoolsRoute` is the six-member union, with segment `__who-can`.
- `devtoolsRoutes` and `devtoolsServer` take `whoCan?: { permission, policy? }`. The policy defaults to `allOf([readPolicy, hasPermission(whoCan.permission)])`; development mounts it when given, production only when `allowInProduction` names `"whoCan"`, and naming it without the option throws when the preset is built. The CORS allowlist covers the path.
- `DevtoolsRouteList.test.ts` reads every mounted route from the permission registry for both builders (no prefix and `/api`) and finds each a `GET` at the closed list, with no path parameter, an empty who-can body for `?subject=alice&policy=x&resource=doc-1`, a 404 for `/__who-can/alice`, `/__view-as`, `/__sandbox` and `/__as/alice`, and positive twins for both predicates.
- Gate 14's packed consumer calls `whoCanRoute`, `devtoolsRoutes` (with and without `whoCan`) and `devtoolsServer` with `whoCan` from the tarballs; the surface compare adds only `ADDED @qadi/http whoCanRoute (value)` and `WhoCanRouteOptions (type)`, both already in `126-surface-expected.txt`.
- Overview rows, the CCR-QD-568 README row, ADR-QD-245 Rev 1.4 amendment note, the BEH-QD-1027 signature and traceability row, the http changeset (`@qadi/http` minor, `**Breaking.**`, `Upgrade:`), the devtools changeset, the package readme, the website page and `## 0.13: who-can has its own grant route`.

## Task Commits

1. **Task 1: The who-can route end to end** - `d1cee97f3` (feat)
2. **Task 2: The options in `devtoolsRoutes` and `devtoolsServer`, the permission matrix, production, and the route list** - `be82020a5` (feat)
3. **Task 3: The packed consumer, the overview rows, the changesets and the upgrade note** - `88e385f96` (docs)

**Plan metadata:** the commit that adds this SUMMARY, STATE.md and ROADMAP.md.

## Files Created/Modified

See the frontmatter `key-files`. New: `WhoCanRoute.ts`, its test, `DevtoolsRouteList.test.ts` and the two changesets.

## Decisions Made

- The preset and `devtoolsRoutes` copy each `remedies` line for `whoCan`, so a later capability is the same edit again.
- The route list is read through `/__permissions`, the one place every guarded route registers, not from a router internal.
- No new `NOT_CALLABLE_PIN_BUDGET` pin was added, so AGENTS.md section 6's table and the budget are untouched.

## Owner-approved expectation changes

None of the six approved items applied to this plan.

## Existing pins widened for the plan's own union (flagged for the owner)

The plan prescribes the full `DevtoolsRoute` union and a new `DevtoolsServerOptions` field, and two existing type pins state those shapes exactly. Each was widened by one member and nothing was weakened; no value pin, RED or characterization expectation changed. They are not among the owner's six approved items, so they are reported here:

- `packages/http/test/DevtoolsRouteAddress.tst.ts` (present at the phase base): the union pin gains `"whoCan"`, and its title reads "six" where it read "five".
- `packages/devtools/test/surface.tst.ts` (present at the phase base): the `DevtoolsServerOptions` key list gains `"whoCan"` and a twin pin of its type.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `devtoolsCors`' default route list**
- **Found during:** Task 2
- **Issue:** `DevtoolsCors.ts` carries its own `ALL_ROUTES`, typed as a plain array, so the new union member compiled but `devtoolsCors` with no `routes` option would not have answered `/__who-can` (D-09 puts it in the allowlist).
- **Fix:** Added `"whoCan"` there and a preflight test in `DevtoolsCors.test.ts` (a new test; no existing one changed).
- **Files modified:** `packages/http/src/DevtoolsCors.ts`, `packages/http/test/DevtoolsCors.test.ts`
- **Verification:** `DevtoolsCors.test.ts` passes.
- **Committed in:** `be82020a5`

**2. [Rule 1 - Bug] A compiled website fence keyed by `DevtoolsRoute`**
- **Found during:** Task 3
- **Issue:** `upgrading.md`'s `Record<DevtoolsRoute, string>` example would stop compiling with the sixth member.
- **Fix:** Added the `whoCan` key to that example.
- **Files modified:** `apps/website/src/content/docs/docs/reference/upgrading.md`
- **Verification:** `pnpm spec:website-examples` compiles 136 blocks.
- **Committed in:** `88e385f96`

**3. [Rule 2 - Missing critical] Spec and docs the change touches**
- ADR-QD-245's dated amendment note (carry note, Rev 1.4) and the `decisions/index.yaml` status, BEH-QD-1027's fence (it stated `whoCanRoute(options)`, the built signature is `(permission, policy, options?)`), its traceability row (test paths named; the client probe, absence and e2e tests stay "not yet written"), the package readme and website http page, and a CCR-QD-568 README row. No name was added to `126-surface-expected.txt`: both new names were already in it.
- **Committed in:** `88e385f96`

---

**Total deviations:** 3 auto-fixed (1 blocking, 1 bug, 1 missing critical). **Impact:** all necessary for the union member to be answered everywhere it is read; no scope creep.

## Issues Encountered

- `pnpm spec:gates` (`scripts/check-dod-table.mjs`) reports 5 drifts that predate this plan: bare "gate 14" in `spec/behaviors/40-devtools-exploring.md:1031`, `spec/decisions/248-...md` lines 298, 371 and 499, and `spec/invariants.md:6490`. They are in text written by plans 01 and 02 and were not touched here; each needs the command named beside "gate 14" (`node scripts/check-package-install.mjs`). Not fixed here (out of scope).

## Known Stubs

None.

## Threat Flags

None. The only new surface is the guarded `/__who-can` route the threat model already lists (T-126-40 to T-126-42).

## Verification

- `pnpm vitest run --project http` (22 files, 417 tests) and the devtools server tests pass.
- `pnpm test:tstyche packages/http` and `packages/devtools` pass in both passes; `tsc -b` of both; `node scripts/check-house-style.mjs` clean (no budget moved).
- `pnpm build`, `pnpm spec:package` (gate 14, 11 packages), `pnpm spec:api`, `pnpm spec:examples`, `pnpm spec:website-examples`, `pnpm spec:claims`, `node scripts/spec-revise.mjs --check`, `changeset status` and `bash spec/scripts/verify-traceability.sh --strict` (21 pass, 0 fail) pass.
- Surface compare (stdout and stderr captured): no `KIND` or `ENTRY` line and nothing outside `126-surface-expected.txt`.

## Next Phase Readiness

Plan 06 and the client can probe `devtoolsPath("whoCan", prefix)` for an exact 204 as they do for remedies. The route list is closed at six; a later plan that adds a route must add it to `DevtoolsRouteList.test.ts`'s list.

## Self-Check: PASSED

Created files exist, and commits `d1cee97f3`, `be82020a5` and `88e385f96` are ancestors of HEAD.

---
*Phase: QD-126-exploring*
*Completed: 2026-12-09*
