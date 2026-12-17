---
phase: QD-127-beyond-the-browser
plan: 03
subsystem: devtools-server
tags: [http, devtools, grants, why-not, mcp, capability]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 02's spec (BEH-QD-1043 to 1072, INV-QD-506 to 516), the surface lists, ccr-server CCR-QD-574 reserved by plan 01, and the base sha 640451fc9"
provides:
  - "`whyNotRoute` and `WhyNotRouteOptions` in `@qadi/http`: a guarded `GET /__why-not` answering an exact 204 with no body, `cache-control: private, no-store` and `vary: Cookie`"
  - "`DevtoolsRoute` gains `whyNot` (segment `__why-not`), `DevtoolsRoutesOptions.whyNot`, the CORS allowlist and `DevtoolsPermissionShared`'s `grant` follow"
  - "`DevtoolsCapability` is `remedies | whoCan | whyNot`; `Grants`, `grantsOf` and `DEVTOOLS_CAPABILITIES` carry the member"
  - "`devtoolsServer({ whyNot: { permission, policy? } })`, default policy `allOf([read, hasPermission(whyNot.permission)])`, production-gated by `allowInProduction`, a named-but-absent option throwing at the call"
affects: [127 plans that read the why-not grant (the MCP server), the gate-14 plans 10, 16, 17 and 32, plan 38's surface compare]

actuals:
  tokens: 93000
  tasks: 3
  commits: 4
plan_head_before: 759d3f8c6a50d776837e32fd5fe338a57b9ea5ca
plan_head_after: 6912c8a25daf93747bedc0a5c2542908325b6083

tech-stack:
  added: []
  patterns:
    - "A new grant is one route constructor in @qadi/http, one member of each closed union, and the preset's tables fail to compile until each names it"
    - "The island needs no edit for a new capability: it probes DEVTOOLS_CAPABILITIES, and the dock reads only the grants it uses"

key-files:
  created:
    - packages/http/src/WhyNotRoute.ts
    - packages/http/test/WhyNotRoute.test.ts
  modified:
    - packages/http/src/DevtoolsRouteAddress.ts
    - packages/http/src/DevtoolsRoutes.ts
    - packages/http/src/DevtoolsCors.ts
    - packages/http/src/index.ts
    - packages/devtools/src/model/Grants.ts
    - packages/devtools/src/server/DevtoolsServer.ts
    - spec/overview.md
    - spec/README.md

key-decisions:
  - "devtoolsRoutes (not only the preset) also takes a `whyNot` option and refuses a permission equal to the read permission with DevtoolsPermissionShared, so the three grants stay one rule and `grant` is `remedies | whoCan | whyNot`"
  - "The route-list case reads each route's answer by kind (stream, JSON reading, empty 204) and refuses a body holding subjects or explanation keys, in addition to the closed path list"
  - "No negative type pin was added, so NOT_CALLABLE_PIN_BUDGET and AGENTS.md section 6 are unchanged"
  - "CCR-QD-574 (ccr-server) is registered in spec/README.md by this plan; spec/overview.md is Rev 1.270 and spec/README.md Rev 1.635"

patterns-established:
  - "A grant probe's route test names both the permission alone and the read permission alone as 403 cases"

requirements-completed: [DVMCP-02]

coverage:
  - id: D1
    description: "GET /__why-not answers an exact 204 (no body, private no-store, vary Cookie) to a subject holding the read and the why-not permission, and 403 to either alone, a stranger and an anonymous request"
    requirement: "DVMCP-02"
    verification:
      - kind: unit
        ref: "packages/http/test/WhyNotRoute.test.ts; packages/devtools/test/server/DevtoolsServer.test.ts#whyNot given"
        status: pass
    human_judgment: false
  - id: D2
    description: "DevtoolsRoute, DevtoolsCapability, Grants, grantsOf, the CORS allowlist, DevtoolsPermissionShared and the preset's route tables carry whyNot by type; fetchGrant(whyNot) answers Granted against the preset with the option and NotGranted without it"
    requirement: "DVMCP-02"
    verification:
      - kind: unit
        ref: "packages/devtools/test/server/DevtoolsServer.test.ts#fetchGrant(whyNot); packages/devtools/test/model/Grants.test.ts; pnpm typecheck; pnpm test:tstyche packages/http packages/devtools"
        status: pass
    human_judgment: false
  - id: D3
    description: "In production the route mounts only when allowInProduction names it, and naming it without the option throws at the call; the route list finds no route answering subjects or explanations"
    requirement: "DVMCP-02"
    verification:
      - kind: unit
        ref: "packages/devtools/test/server/DevtoolsServer.test.ts#production naming whyNot; packages/devtools/test/server/DevtoolsRouteList.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "The island probes /__why-not once with the other capabilities, and a dock under the read permission alone still shows a denial's why-not view; no island source file changed"
    requirement: "DVMCP-02"
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/Mount.test.ts#one mount probes the why-not route once; #with the why-not route answering 403"
        status: pass
    human_judgment: false
  - id: D5
    description: "The public surface gained exactly whyNotRoute (value) and WhyNotRouteOptions (type), as 127-surface-expected.txt states, with gate 13 listing both and gate 14 passing"
    requirement: "DVMCP-02"
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 127-surface-base.json <now> (2 ADDED, no KIND or ENTRY); pnpm spec:api; node scripts/check-package-install.mjs exit 0"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-12-11
status: complete
---

# Phase 127 Plan 03: The why-not grant Summary

**A guarded `GET /__why-not` grant route in `@qadi/http` and a `whyNot` capability and preset option in `@qadi/devtools`, so the MCP can check server-side that a viewer may ask for a why-not explanation while the dock keeps reading why-not as it did.**

## Performance

- **Duration:** 20 min
- **Started:** 2026-12-10T23:37:00Z (approximate; not captured at start)
- **Completed:** 2026-12-10T23:58:00Z
- **Tasks:** 3 (the first a tracer)
- **Files modified:** 29 (8 source and 2 spec files, 19 test files)

## Accomplishments

- `whyNotRoute` copies `whoCanRoute`'s shape: guarded through `addGuardedRoute`, exact 204, no body, `cache-control: private, no-store`, `vary: Cookie`, listed in `PermissionRegistry`, no unguarded variant.
- Every full-union site gained `whyNot` and the compiler found each one: `DevtoolsRoute`, `SEGMENT`, `DevtoolsRoutesOptions`, the CORS `ALL_ROUTES`, `DevtoolsPermissionShared.grant`, `DevtoolsCapability`, `CAPABILITY_ORDER`, `grantsOf`, the preset's `ROUTE_ORDER`, `ROUTE_NAMES`, `byName` and `mountedOf`.
- Tracer verified end to end: the preset with the option answers `fetchGrant("whyNot")` `Granted` for a holder of both permissions through a real web handler, and `NotGranted` without the option and to a reader.
- The island needed no source edit: `Mount.ts` probes through `DEVTOOLS_CAPABILITIES`, and `git diff --name-only 640451fc9 -- packages/devtools-ui/src` lists nothing.

## Task Commits

1. **Task 1 (tracer): the why-not grant end to end** - `b656c96e2` (feat)
2. **Task 2: production gating, the registry, the computes-nothing check and every pin** - `186a1f17e` (test; includes the spec rows)
3. **Task 3: the island probes `whyNot` and the dock keeps phase 124's rule** - `6912c8a25` (test)

**Plan metadata:** the docs commit that adds this SUMMARY, STATE.md and ROADMAP.md.

Note: `commits: 4` is measured from `plan_head_before..plan_head_after`; one of the four, `683ecd5fc` (`docs(126): DVEXR-01..04 complete`), is not this plan's and landed between my commits. This plan made three.

Task 1's commit holds the whole `DevtoolsServer.test.ts` diff, including the production and preset-time-throw cases that Task 2 describes, because they are edits to one file written in one pass; Task 2's commit holds the rest of the pins, the route-list case and the spec.

## Files Created/Modified

- `packages/http/src/WhyNotRoute.ts` - `whyNotRoute` and `WhyNotRouteOptions`
- `packages/http/src/DevtoolsRouteAddress.ts`, `DevtoolsRoutes.ts`, `DevtoolsCors.ts`, `index.ts` - the route, the option, the allowlist and the barrel line
- `packages/devtools/src/model/Grants.ts` - the capability, its order row and its `grantsOf` row
- `packages/devtools/src/server/DevtoolsServer.ts` - the `whyNot` option, validation, tables and `byName`
- `packages/http/test/WhyNotRoute.test.ts` - the route's 204 and 403 cases, headers, empty body, log line, GET only, prefix
- `spec/overview.md` (Rev 1.270), `spec/README.md` (Rev 1.635, CCR-QD-574) - the two new rows and the widened rows

## Owner-approved expectation changes, standing item (8)

Every change below adds the planned `whyNot` member to a closed union, key set or list a pre-phase test pinned, and weakens nothing. Removed lines, each with its additive successor:

- `packages/http/test/DevtoolsRouteAddress.tst.ts`: title "exactly the six devtools routes" and the `DevtoolsRoute` union pin, now seven and with `"whyNot"`.
- `packages/devtools/test/surface.tst.ts`: the `DevtoolsCapability` pin gains `"whyNot"`; the `DevtoolsServerOptions` key list gains `"whyNot"`; a new `DevtoolsServerOptions["whyNot"]` pin.
- `packages/devtools/test/model/Grants.test.ts`: the capability list `["remedies", "whoCan"]` becomes `["remedies", "whoCan", "whyNot"]`, and the `grantsOf` row and asked-order expectations gain `whyNot`.
- `packages/devtools/test/server/DevtoolsRouteList.test.ts`: the closed route list, the subject's permissions and both builders' options gain `whyNot`; the header comment says seven and names the new grant.
- `packages/devtools/test/server/DevtoolsServer.test.ts`: `lookupSubject`'s nested ternary gained two branches (the `alice-token` branch is kept, only re-indented).
- `packages/devtools/test/agreement/runners.ts`, `model/{Matrix,Matrix.sealed,PortFaults,PortFaults.sealed,WhoCan,WhoCan.sealed}.test.ts`, `model/DockModel.remedies.test.ts`: fixture `Grants` literals gain `whyNot: Grant.NotGranted()` because `Grants` is now a three-row type (found by `pnpm typecheck`). The `DockModel.remedies` expectations keep the same meaning: `grantsOf(...)` already yields `NotGranted` for the new row.
- `packages/devtools-ui/test/Mount.test.ts`: four `grantTags` expectations gain `whyNot` (`NotGranted` where the stub refuses or the target is new, `Granted` where it answers 204 or there is no url).
- `packages/devtools-ui/test/Preset.test.ts`: the closed set of requested paths gains `/api/__why-not`, and the title reads "five routes". This file is outside the plan's file list; it is the same kind of additive pin and `git log --diff-filter=A` puts it at `fc1ee70f2`, before the phase base.

No test written in this phase was changed. No pin was changed non-additively.

## Decisions Made

- `devtoolsRoutes` takes a `whyNot` option too, not only the preset: the plan's truths name `DevtoolsRoutesOptions`, the CORS list and `DevtoolsPermissionShared` among the sites, and the three grants then follow one rule everywhere, including the equal-to-read-permission refusal (IN-A-06).
- A `DevtoolsServer.test.ts` case calls `fetchGrant` through an `HttpClient` whose transport is the preset's web handler, so the tracer exercises the real client and the real routes.
- No negative type pin was written, so the budget and the AGENTS.md section 6 row are untouched; the README row for CCR-QD-574 says so.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Fixture `Grants` literals and the Preset closed set broke when the union widened**
- **Found during:** Task 2 (`pnpm typecheck`, then the full devtools-ui suite)
- **Issue:** Nine test files built `Grants` by hand with two rows, and `Preset.test.ts` pinned the exact set of requested paths; neither was in the plan's file list.
- **Fix:** added the `whyNot` row to each literal and the new path to the set, as the additive pins listed above.
- **Files modified:** see "Owner-approved expectation changes, standing item (8)"
- **Verification:** `pnpm typecheck` shows no `error TS`; `pnpm vitest run --project devtools-ui` passes after the `Preset.test.ts` edit
- **Committed in:** `186a1f17e` and `6912c8a25`

**2. [Rule 2 - Missing critical] CORS allowlist and shared-permission refusal for the new route**
- **Found during:** Task 1
- **Issue:** `DevtoolsCors.ts` keeps its own `ALL_ROUTES` list outside the plan's file list, and without `whyNot` there a cross-origin dock could not preflight the route; `DevtoolsPermissionShared`'s `grant` union also named two grants.
- **Fix:** added `whyNot` to both, with a CORS preflight case and a shared-permission case.
- **Files modified:** `packages/http/src/DevtoolsCors.ts`, `packages/http/src/DevtoolsRoutes.ts`, `packages/http/test/DevtoolsCors.test.ts`, `packages/http/test/DevtoolsRoutes.test.ts`
- **Committed in:** `b656c96e2`, `186a1f17e`

**3. [Rule 1 - Rule violation] My first doc comments cited a phase decision id**
- **Found during:** Task 1
- **Issue:** `D-26` in a source comment is refused by `[no-planning-id]`.
- **Fix:** cited DVMCP-02 instead, before the first commit.

---

**Total deviations:** 3 auto-fixed (1 blocking, 1 missing critical, 1 rule violation)
**Impact on plan:** all three were forced by the union widening or the house rules; no scope change.

## Issues Encountered

- `pnpm vitest run --project devtools` (194 files) and `--project devtools-ui` (160 files) ran during the background Stryker run with `--maxWorkers=6`; no file timed out, so no timeout re-run was needed.
- `pnpm check` and the Next example's e2e were not run (the Next package's configured ports are the owner's tunnel).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- The MCP plan can ask `/__why-not` through `fetchGrant("whyNot", ...)` and trust a 204 as "this viewer holds read and why-not".
- `check-package-install.mjs` passed unchanged (775 runtime exports); `whyNotRoute` is not in its `HTTP_RUNTIME_PROBES`, so gate 14's consumer does not exercise the route over a round trip. Plans 10, 16, 17 and 32 own that script; adding `whyNotRoute` beside `whoCanRoute` there is a one-line extension if they want the packed round trip.
- Plan 38's surface compare: `whyNotRoute` and `WhyNotRouteOptions` are in the tree and the compare against `127-surface-base.json` shows exactly those two ADDED lines.

## Self-Check: PASSED

- Created files present: `packages/http/src/WhyNotRoute.ts`, `packages/http/test/WhyNotRoute.test.ts`.
- Commits present: `b656c96e2`, `186a1f17e`, `6912c8a25`.
- `pnpm typecheck` clean; `pnpm vitest run --project http` (427), `--project devtools` (3372), `--project devtools-ui` (all, with `Preset.test.ts` and `Mount.test.ts` re-run alone) pass; `pnpm test:tstyche packages/http packages/devtools` passes (31 files); `node scripts/check-house-style.mjs`, `pnpm spec:api`, `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs` pass; `node scripts/check-package-install.mjs` exits 0.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-11*
