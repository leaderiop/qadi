---
phase: QD-128-verification
plan: 05
subsystem: testing
tags: [playwright, vite, bundle-sentinel, development-build, dod]

requires:
  - phase: QD-128-verification
    provides: "plan 03's named wait states (dockDormant) and plan 04's e2e-waits rule over the Playwright configs"
provides:
  - "the plain page's development build (`pnpm build:dev`, dist-dev) under the development condition"
  - "the `production` (3231, every spec) and `development` (3232, journeys/**) Playwright projects"
  - "`node scripts/check-bundle-sentinel.mjs --development <dist>`, planted both ways on every run"
  - "e2e/journeys/build.spec.ts, the browser proof of which build each project serves"
  - "DoD row 17 and the example's check naming both builds and both sentinels"
affects: [128 journey plans, 128-24 bench, 128-27 fix wave, 128-37]

actuals:
  tokens: 99557
  tasks: 3
  commits: 3
plan_head_before: 1db471593c147d635cb9bd28d90143e212ddcd09
plan_head_after: 34264d321e86ee9b8c2c0f7d6c7d4cde1e75e5d7

tech-stack:
  added: []
  patterns:
    - "A Vite config as a function of mode: only `--mode development` names the development condition; every other mode keeps Vite's default"
    - "One Playwright config, two projects, two webServers on 127.0.0.1; a spec branches on test.info().project.name"

key-files:
  created:
    - examples/plain-page/e2e/journeys/build.spec.ts
    - .planning/phases/QD-128-verification/128-05-base.sha
  modified:
    - examples/plain-page/vite.config.ts
    - examples/plain-page/package.json
    - examples/plain-page/playwright.config.ts
    - examples/plain-page/.gitignore
    - examples/plain-page/README.md
    - scripts/check-bundle-sentinel.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md
    - spec/traceability.md

key-decisions:
  - "The development sentinel requires qadi-sandbox-live in any chunk and applies neither the lazy-renderer rule nor the absent list: the eager mount loads the renderer statically"
  - "CCR-QD-582 (role ccr-dod) was reserved in task 1, not task 3, so build.spec.ts's traceability rows land in the commit that creates it (carry note from 128-02); task 3 extends the same row"

patterns-established:
  - "A journey spec under e2e/journeys/ runs in both projects; any other spec runs in production only"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "The development build is served on 3232 and the production one on 3231, and a browser tells them apart"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/build.spec.ts (production and development projects, 2 passed)"
        status: pass
  - id: D2
    description: "The sentinel's development mode refuses a bundle without the live marker"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "node scripts/check-bundle-sentinel.mjs --development examples/plain-page/dist (exit 1) and dist-dev (exit 0)"
        status: pass
  - id: D3
    description: "The example's check runs both builds and both sentinels; DoD row 17 says so; pnpm check keeps 20 steps"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "pnpm --filter @qadi/example-plain-page check (exit 0, 48 passed, 42 s); node scripts/check-dod-table.mjs"
        status: pass

duration: 5min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 05: The plain page's development build and project Summary

**The plain page now has a second build, `dist-dev`, made under the `development` condition with `NODE_ENV=development` and served on 127.0.0.1:3232 under the same policy. A `development` Playwright project runs the journeys there. A `--development` sentinel mode requires `qadi-sandbox-live`, and DoD row 17 states all of this. `pnpm check` gains no step.**

## Performance

- **Duration:** about 5 min of wall time for the edits and runs (the whole-repo `pnpm build` was the long part)
- **Completed:** 2026-12-14
- **Tasks:** 3
- **Files modified:** 11 (2 created, 9 modified)

## The example's check against the baseline

`pnpm --filter @qadi/example-plain-page check` at `34264d321`: **42 seconds** of wall time (`date +%s` start 1797215785, end
1797215827), exit 0, 48 tests passed (Playwright reported 37.0 s). Plan 01's baseline is 29 s, so the check is **13 s slower**.
That covers the second build (about 0.3 s), the second preview server, and two more tests (46 became 48: `build.spec.ts` in
each project). The host was shared with another worktree. The four-minute budget has 198 s of room left.

## Seen failing (sentinel's development mode)

- On the production `dist`:
  ```
  $ node scripts/check-bundle-sentinel.mjs --development examples/plain-page/dist
  check-bundle-sentinel: --development examples/plain-page/dist
    no chunk holds "qadi-sandbox-live", so this is not a development build
  exit 1
  ```
- On a throwaway build: `vite build --mode development` with `NODE_ENV` unset, through a temporary config that removes the
  example's `resolve.conditions`, written to a temporary directory and deleted afterwards. Its chunks (`index-*.js`,
  `ToggleKey-*.js`, `Eager-*.js`) each hold the marker 0 times:
  ```
  $ node ../../scripts/check-bundle-sentinel.mjs --development /tmp/claude-502-p05-throw.uR4D
  check-bundle-sentinel: --development /tmp/claude-502-p05-throw.uR4D
    no chunk holds "qadi-sandbox-live", so this is not a development build
  THROW 1
  ```
- On the real `dist-dev`: exit 0, `holds "qadi-sandbox-live", so it is a development build`.
- Side finding: a `--mode development` build that keeps the example's conditions (still without `NODE_ENV`) does carry the
  marker. So the conditions alone switch the `#` imports, and `NODE_ENV=development` is there for React's development checks,
  as ADR-QD-251 records.

## Task Commits

1. **Task 1: The development build end to end** - `cbf8995ca` (feat)
2. **Task 2: The sentinel's development mode** - `e9507ec4c` (feat)
3. **Task 3: The example's check and DoD row 17** - `34264d321` (docs)

## The CCR ledger

| Role | Id | Reserved with | Used in |
|------|----|---------------|---------|
| `ccr-dod` | CCR-QD-582 | `node scripts/next-id.mjs CCR` | `spec/README.md` row (Revs 1.670, 1.671), `spec/traceability.md` Rev 1.522, `spec/process/definitions-of-done.md` Rev 1.36 |

## Accomplishments

- `vite.config.ts` is now `defineConfig(({ mode }) => …)`. Under `development` it sets `resolve.conditions` to `["module", "browser", "development"]`; other modes keep Vite's defaults. The outDir, plugin and preview are unchanged.
- `build:dev` added and `dist-dev/` ignored (`git check-ignore examples/plain-page/dist-dev/index.html` prints the path).
- `playwright.config.ts`: `chromium` is renamed `production` and still runs every spec. The new `development` project uses
  `http://127.0.0.1:3232` and `testMatch: "journeys/**/*.spec.ts"`. There are two webServers, and `retries` is still the literal `0`. `--list` shows `build.spec.ts` under both projects (48 tests in 10 files).
- `e2e/journeys/build.spec.ts`: in development the pill is visible with no probe and a loaded script holds `qadi-sandbox-live`. In production `dockDormant` holds and no loaded script holds it.
- `check-bundle-sentinel.mjs --development`, with three planted cases: no marker (refused), the marker in a lazy chunk (passes), the marker in an entry chunk (passes). Without the flag it behaves as before. The callers are unchanged: the newsroom, the CLI's `build:island` and the plain page.
- The example's `check` now holds the eight-command chain the plan specifies. DoD row 17 and the step-17 paragraph name
  `node scripts/check-bundle-sentinel.mjs --development`. Gate 11 (`node scripts/check-dod-table.mjs`) reports 34 steps
  that match `pnpm check`. `pnpm check` holds 20 `&&` segments, as at the base.

## Verification

- Task 1 verify (`pnpm build`, the example's typecheck, build and build:dev, then `playwright test e2e/journeys/build.spec.ts`): 2 passed.
- Task 2 verify: production sentinel 0, development sentinel on dist-dev 0, development sentinel on dist 1 (negated: 0).
- Task 3 verify: `node scripts/check-dod-table.mjs` passes, `node scripts/spec-revise.mjs --check` passes, `pnpm check` has 20 steps, and the example's `check` exits 0.
- `node scripts/check-house-style.mjs`: 1342 files clean, after each task. e2e-waits reads the new config.
- `pnpm typecheck` 0; `pnpm test:tstyche` 0 (648 passed, 2 skipped); `bash spec/scripts/verify-traceability.sh --strict`: every row PASS.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] build.spec.ts traced in the commit that creates it**
- **Found during:** Task 1
- **Issue:** A carry note from 128-02 requires that a new spec under `examples/plain-page/e2e/journeys/` add its path to its BEH/INV traceability row in the same commit. The plan's task 1 did not list `spec/traceability.md`.
- **Fix:** CCR-QD-582 was reserved in task 1 rather than task 3. `build.spec.ts` was added to the INV-QD-501 row and the ADR-QD-251 row (the latter's "Spec before code" cell now names it). Both `spec/traceability.md` (1.522) and `spec/README.md` (1.670) were bumped through `scripts/spec-revise.mjs`, and task 3 extended the same CCR row.
- **Files modified:** spec/traceability.md, spec/README.md
- **Commit:** cbf8995ca

**2. [Rule 2 - Missing critical] The example's README kept in step**
- **Found during:** Task 1 and Task 3
- **Issue:** `examples/plain-page/README.md` still said the e2e runs only against the production build on 3231, and that `check` runs only the production sentinel.
- **Fix:** It now describes the development build on 3232, the two projects, `build.spec.ts` and the development sentinel.
- **Files modified:** examples/plain-page/README.md
- **Commit:** cbf8995ca, 34264d321

**Total deviations:** 2 auto-fixed (both Rule 2, both documentation that kept a claim true). **Impact:** none on behaviour.

No existing test expectation changed. The `chromium` → `production` project rename touches no assertion, and no script or plan in the repo runs the plain page with `--project chromium`.

## Issues Encountered

None.

## Notes for later plans

- Journey specs go under `examples/plain-page/e2e/journeys/` and run in both projects. In the `development` project the eager
  mount draws the pill at load with no probe, so a journey that opens the dock through the probe (`openDock`) must branch on
  `test.info().project.name`, as `build.spec.ts` does.
- `dist-dev` is a single 1.26 MB entry chunk with no lazy chunk. The development sentinel deliberately does not apply the
  lazy-renderer rule to it.
- The plain page now starts two preview servers (3231, 3232) on every Playwright run, a filtered one included. Anything
  else that wants 3232 conflicts.

## Self-Check: PASSED

- FOUND: examples/plain-page/e2e/journeys/build.spec.ts, .planning/phases/QD-128-verification/128-05-base.sha, scripts/check-bundle-sentinel.mjs
- FOUND commits: cbf8995ca, e9507ec4c, 34264d321
