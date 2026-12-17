---
phase: QD-123-presets-and-production
plan: 18
subsystem: example-effect-ui
tags: [on-demand, sentinel, playwright, effect-ui, production-build, global-diff, devtools-server]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "`devtoolsServer` (plan 05), `devtoolsMount`'s flat args and its own question derivation (plan 11), the on-demand mount (plans 07, 08), `scripts/check-bundle-sentinel.mjs` and the network and global-diff patterns (plans 14, 15, 17)"
provides:
  - "The Effect UI app layer is one `devtoolsServer` call: `deployment` from `NODE_ENV` through `Config`, production names `decisions` and `diagnostics`"
  - "`devtoolsMount({ url: \"/\", gates, subjectKey, catalog })` on the page; the gate registry exists in development only (`import.meta.env.DEV`)"
  - "`check` runs the bundle sentinel on `dist-e2e/client`; `dev` is a development-mode build"
  - "The production e2e (server run with `NODE_ENV=production` on 3221): Dormant at load, on demand by permission, the network sentinel and the global diff"
affects: [123-20, 123-21]

actuals:
  tokens: 9000
  tasks: 3
  commits: 3
plan_head_before: 6b8fe600d0bd9fb899bfd2566d0762d4651b1105
plan_head_after: 8e54208510cfcc407c8fce3c12ad9755ca2f88f6

tech-stack:
  added: []
  patterns:
    - "`deployment` read with `Config.map(Config.withDefault(Config.String(\"NODE_ENV\"), \"development\"), ...)`, so a test's `ConfigProvider` answers it and no code names `process.env`"
    - "A held-args module (`devtoolsArgsOf`) that spreads `gates` only when present, because `exactOptionalPropertyTypes` refuses an `undefined` for an `optionalKey` arg"
    - "A forced click on an `aria-disabled` control, because Playwright waits for it to be enabled otherwise"

key-files:
  created: []
  modified:
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/test/devtools-routes.test.ts
    - examples/effect-ui-newsroom/src/client/devtools.ts
    - examples/effect-ui-newsroom/src/client/main.ts
    - examples/effect-ui-newsroom/src/ui/Devtools.ts
    - examples/effect-ui-newsroom/package.json
    - examples/effect-ui-newsroom/playwright.config.ts
    - examples/effect-ui-newsroom/e2e/devtools.spec.ts
    - examples/effect-ui-newsroom/README.md

key-decisions:
  - "`Config.String`, not the plan's `Config.string`: effect 4.2.0 names the constructor in capitals; decided autonomously"
  - "The held mount args are `{ url, catalog, gates? }` built by `devtoolsArgsOf`, and the component adds `subjectKey` from `h.reads.qadiSubject?.key` in its view (a view reads through `h`, not `$`); decided autonomously"
  - "The Guards case asserts what a production build with no registry measurably shows: the strip reads `no guard registry`, the `Lens` toggle is `aria-disabled`, no instance row, and a forced press changes nothing; decided autonomously"

requirements-completed: [DVPRE-04, DVPRE-01, DVPRE-02, DVPRE-03]

duration: 25 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "The Effect UI app layer's `devtoolsServer` answers `/__diagnostics` 200 with a decodable body to the editor and 403 to a reader"
    requirement: DVPRE-04
    verification:
      - kind: unit
        ref: "examples/effect-ui-newsroom/test/devtools-routes.test.ts#DVPRE-04: the editor reads diagnostics that decode, and a reader without the permission is refused 403"
        status: pass
    human_judgment: false
  - id: D2
    description: "The built entry holds no `qadi-dock-renderer` in its static chunks and a dynamically imported chunk does"
    requirement: DVPRE-03
    verification:
      - kind: command
        ref: "node scripts/check-bundle-sentinel.mjs examples/effect-ui-newsroom/dist-e2e/client"
        status: pass
    human_judgment: false
  - id: D3
    description: "The production page is Dormant at load, and the editor's chord loads the dock and the Log reads the server's decisions"
    requirement: DVPRE-04
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/devtools.spec.ts#Dormant at load, with no pill, no region and no shadow root, and the chord then shows the region for the editor"
        status: pass
    human_judgment: false
  - id: D4
    description: "A reporter's chord gets a 403 and no dock, and no script response ever holds the sentinel; none holds it before the editor's 200"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/devtools.spec.ts#editor: no script holds the dock's renderer before the probe's 200 / reporter: no script ever holds the dock's renderer"
        status: pass
    human_judgment: false
  - id: D5
    description: "The page's global names and symbols are equal before the chord and after the dock loaded (editor) or the probe was refused (reporter)"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/devtools.spec.ts#the page's global names and symbols are the same"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 18: The Effect UI newsroom is the two-call setup and proves on-demand loading Summary

**The Effect UI server is one `devtoolsServer` call with `deployment` read from `NODE_ENV` through `Config`, the page is `devtoolsMount({ url: "/", gates, subjectKey, catalog })` with the gate registry in development only, and the production e2e on port 3221 shows the dock Dormant at load, loaded only for the editor, with no renderer script before the 200 or ever for the reporter and no change to the page's globals; `pnpm --filter @qadi/example-effect-ui check` is green (31 specs).**

## Performance

- **Duration:** about 25 min
- **Tasks:** 3 (one tracer, two auto)
- **Files modified:** 9 (none created)

## Accomplishments

- `src/server/app.ts`: `makeDecisionLog` and `devtoolsRoutes(...)` are gone; one `devtoolsServer({ environment: "Server", capacity: 500, redact: NO_REDACTION, permission: readDevtools, policy: canReadDevtools, ...deployment })` per app build, `devtools.routes` mounted and `devtools.layer` provided. Production names `["decisions", "diagnostics"]`; the default (no `NODE_ENV`, as in every test) is development.
- `test/devtools-routes.test.ts`: one new case (title cites `DVPRE-04`): the editor's `GET /__diagnostics` is 200 and decodes through `decodeDiagnostics`, a reader's is 403. The two existing cases are unchanged and pass.
- `src/client/devtools.ts` shrank to `devtoolsArgsOf(gates)`: `{ url: "/", catalog, gates? }`. `questionsOf` and `sourceFromStream` are gone. `main.ts` makes the registry only when `import.meta.env.DEV`, and passes it to `clientLayer` and the held args. `ui/Devtools.ts` reads `qadiReads` and mounts `devtoolsMount({ ...held, subjectKey })`.
- `package.json`: `check` runs `node ../../scripts/check-bundle-sentinel.mjs dist-e2e/client` after `pnpm build:e2e`; `dev` builds with `--mode development` and starts the server with `NODE_ENV=development`.
- `playwright.config.ts`: `webServer.env = { NODE_ENV: "production" }`, port 3221 kept.
- `e2e/devtools.spec.ts`: 9 specs. The load added no global name or symbol (nothing to report).
- README: the two calls, `deployment` from `NODE_ENV` through `Config`, `allowInProduction`, the registry in development only, production loading on demand, `pnpm dev` as the development build.

## Task Commits

1. **Task 1 (tracer): the app layer's preset answers `/__diagnostics` by permission** - `432710814` (feat)
2. **Task 2: the page hands `devtoolsMount` four values, gates in development only, the sentinel step** - `fad20b262` (feat)
3. **Task 3: the production e2e, the config, the README** - `8e5420851` (test)

## Tracer gate

Auto mode: Task 1's `<verify>` ran its parts and passed (`pnpm build`, the example's 80 unit tests); its `typecheck` part showed one error, in `src/ui/Devtools.ts` (`options` is not an arg of `devtoolsMount` since plan 11), which is Task 2's file and was fixed there. The whole `check` is green after Task 3.

## Owner-approved expectation changes (2026-12-07)

All in `e2e/devtools.spec.ts`, inside the approved ranges (helper 36-40, 43-53, 70-77, 79-103):

- **`openDock` helper:** no pill read first; it presses the chord while no dock shows and waits for the region (same shape as plan 17's), and `pill`'s comment says a production page draws none before the dock loads.
- **`the host element is empty on the server and the dock draws after the browser mounts it`:** the `pill` visible at load and `[data-testid="devtools-host"] > *` count 1 at load became: the host is still empty at load (count 0), then `openDock`, then count 1. The served-markup assertions are unchanged.
- **`a subject without devtools:read reads the Refused explanation, not a blank log`** (retitled `... gets a 403 from the probe and no dock, not a blank log`): the Refused card is development-only. The body now asserts the probe's single 403, and no region, no pill and no shadow host afterwards. The title is changed because the old one described a card that cannot exist on a production page.
- **`the Guards tab lists each Can as not locatable ...`** (retitled `the Guards tab of a production build, which makes no registry, says there is none`): a production build makes no registry, so the body asserts no `qadi-instance` row, `no guard registry` visible, the `Lens` toggle `aria-disabled`, and a forced press leaves `aria-pressed` false and draws no `.qd-lens-host`. Unlike plan 17's Next page (which hands an empty registry), this state matches the owner-approved words, `no guard registry`.
- The editor's Log case is unchanged except that it goes through the new `openDock`.

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in the plan] `Config.string` does not exist in effect 4.2.0**
- **Found during:** Task 1
- **Issue:** the plan names `Config.string("NODE_ENV")`; the installed constructor is `Config.String`.
- **Fix:** `Config.withDefault(Config.String("NODE_ENV"), "development")`, mapped with `Config.map` (a `Config` is not an `Effect`, so `Effect.map` over it does not typecheck).
- **Files modified:** `examples/effect-ui-newsroom/src/server/app.ts`
- **Commit:** `432710814`

**2. [Rule 3 - Blocking] A forced click on the disabled `Lens` toggle**
- **Found during:** Task 3
- **Issue:** the first draft of the Guards case clicked the toggle; Playwright waits for an enabled control, so the click timed out.
- **Fix:** `click({ force: true })`, which is also what the unit test of the same state does.
- **Files modified:** `examples/effect-ui-newsroom/e2e/devtools.spec.ts`
- **Commit:** `8e5420851`

**Total deviations:** 2 auto-fixed (a wrong constructor name, a click). **Impact:** none on the plan's truths.

## Verification

- `pnpm build`: clean. `pnpm --filter @qadi/example-effect-ui check`: typecheck, 14 test files and 80 tests, `build:e2e`, the bundle sentinel (`dist-e2e/client holds the renderer only behind a dynamic import`), then Playwright on 3221 with the server on `NODE_ENV=production`: 31 passed (9 in `devtools.spec.ts`, the hydration, layout and session specs unchanged).
- `node scripts/check-house-style.mjs`: 893 files clean. `node scripts/check-dod-table.mjs`: 32 steps match.
- Acceptance: `makeDecisionLog` and `devtoolsRoutes(` are absent from `examples/effect-ui-newsroom/src`; one `devtoolsServer(` line in `app.ts`; no `questionsOf` or `sourceFromStream` in `client/devtools.ts`; one `import.meta.env.DEV` line in `main.ts`; one `NODE_ENV` and a `3221` line in the Playwright config; `getOwnPropertySymbols` is in the spec.
- Port 3221 was free before each run and is free now; no other port was used and no process I did not start was touched.
- Not run: `pnpm check` and `pnpm example` in full, and `pnpm dev` (the development column of the UI-SPEC was not driven in a browser; it builds with `--mode development`, and `import.meta.env.DEV` being true there was not measured).

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-123-44: production names only `decisions` and `diagnostics`, each re-authorizes `devtools:read` (unit 200/403), and the e2e server runs with `NODE_ENV=production`. T-123-45: the manifest sentinel in `check` and the network spec, which is non-vacuous (scripts loaded before the 200 and at least one holds the sentinel after it). T-123-46: the global diff. T-123-47: `url` is the literal `"/"`. T-123-SC: no package was installed.

## Issues Encountered

- No existing Effect UI e2e spec reads `/__decisions/backlog` or `/__permissions` (they are 404 in production), so plan 17's open owner decision about the two Next backlog specs has no counterpart here.
- `pnpm dev`'s development-mode behaviour (eager mount, a registry, all four routes) is by construction and the README states it; no spec runs against a development build, so the Guards tab's `not locatable` listing is no longer asserted by any e2e (the unit tests in `packages/devtools-ui` still pin it). Plan 20 or an owner call may want a development-build e2e.

## Next Phase Readiness

Plan 20 and onward can rely on the Effect UI example's `check` carrying the sentinel step and the production on-demand e2e on 3221.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
