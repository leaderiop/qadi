---
phase: QD-128-verification
plan: 03
subsystem: testing
tags: [playwright, e2e, waits, examples]

requires:
  - phase: QD-128-verification
    provides: "128-02's records (BEH/INV/ADR) the wait rule is written against"
provides:
  - "examples/plain-page/e2e/support/Waits.ts: backlogLoaded, streamConnected, tabShown, runFinished, lensOn, dockDormant, quietFor"
  - "examples/effect-ui-newsroom/e2e/support/Waits.ts: pageAdopted, quietFor"
  - "examples/nextjs-newsroom/e2e/support/Waits.ts: pageHydrated, quietFor"
  - "the 32 networkidle/waitForTimeout sites migrated; each example's only waitForTimeout is inside quietFor"
affects: [128-04 e2e-waits house rule and E2E_QUIET_BUDGET, the plain-page journeys plans]

actuals:
  tokens: 6700
  tasks: 3
  commits: 3
plan_head_before: ea2cbdc2f5802a00a144f9cfa345e85953580f0c
plan_head_after: 3e0224fa0a2f0bf634638069ce22718f90eb47a9

tech-stack:
  added: []
  patterns:
    - "A spec waits on a named state from e2e/support/Waits.ts or a web-first expect; an absence is quietFor(page, millis, reason), which annotates the test with its reason"

key-files:
  created:
    - .planning/phases/QD-128-verification/128-03-base.sha
    - examples/plain-page/e2e/support/Waits.ts
    - examples/effect-ui-newsroom/e2e/support/Waits.ts
    - examples/nextjs-newsroom/e2e/support/Waits.ts
  modified:
    - examples/plain-page/e2e/production.spec.ts
    - examples/effect-ui-newsroom/e2e/devtools.spec.ts
    - examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts
    - examples/nextjs-newsroom/e2e/production.spec.ts
    - examples/nextjs-newsroom/e2e/island.spec.ts
    - examples/nextjs-newsroom/e2e/ssr.spec.ts

key-decisions:
  - "The newsroom's after-goto state is pageAdopted: hydration.spec.ts's own read (window.newsroomE2e decision fetches, then decideQuiet), moved into Waits.ts rather than a second definition"
  - "The Next newsroom's after-goto state is pageHydrated: next-route-announcer attached, which the App Router mounts from the client only"
  - "The connected-stream sentence is a literal in the plain page's Waits.ts: dockText holds no such sentence (devtools-ui's StatusStrip.ts writes it and does not export it)"

patterns-established:
  - "quietFor(page, millis, reason): the one waitForTimeout per example, its reason pushed onto test.info().annotations"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "The plain page's named wait states and quietFor; production.spec.ts's 403 window migrated"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page exec playwright test e2e/production.spec.ts (15 passed)"
        status: pass
      - kind: e2e
        ref: "throwaway probe spec (deleted) driving dockDormant, tabShown, streamConnected, backlogLoaded(42), lensOn on 3231"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Effect UI newsroom's 18 sites migrated; both projects pass"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "pnpm exec node scripts/e2e.mjs in examples/effect-ui-newsroom (71 passed, chromium and development)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Next newsroom's 13 sites migrated; both projects pass from the 3299/3298 throwaway config"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "playwright test --config playwright.3299.config.ts --project chromium (41 passed) and --project development (8 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "No assertion changed: no expect line removed against 128-03-base.sha in any of the three examples"
    requirement: DVVER-01
    verification:
      - kind: other
        ref: "git diff 128-03-base.sha -- examples/<each>/e2e | grep -cE '^-[^-].*expect' → 0, 0, 0"
        status: pass
    human_judgment: false

duration: 17min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 03: The wait migration Summary

**Each example's e2e now waits on named states from its own `e2e/support/Waits.ts` (plain page: six states; Effect UI newsroom: `pageAdopted`; Next: `pageHydrated`), and every absence is one `quietFor(page, millis, reason)` holding the example's only `waitForTimeout`; no `expect` line changed.**

## Performance

- **Duration:** 17 min
- **Started:** 2026-12-14T02:07:28Z
- **Completed:** 2026-12-14T02:24:29Z
- **Tasks:** 3
- **Files modified:** 11 (plus the base sha)

## Accomplishments

- Three `Waits.ts` modules, each with a doc comment in `decideQuiet.ts`'s manner saying why a spec never waits for `networkidle` and never sleeps.
- All 32 sites migrated; `grep -rn -e networkidle -e waitForTimeout examples/*/e2e` finds only the three `Waits.ts` and `decideQuiet.ts:4` (a comment).
- All three suites pass: plain page `production.spec.ts` (15), Effect UI newsroom both projects (71), Next newsroom both projects (41 + 8) on 3299/3298.

## Sites and the state each now waits on

| Site (base line) | Was | Now |
| --- | --- | --- |
| plain-page `production.spec.ts:223` | `waitForTimeout(300)` | `quietFor(page, 300, "a load that would follow the 403 has had its time to start")` |
| newsroom `devtools.spec.ts:128, 155, 240, 254, 274, 288, 304, 321, 341, 358, 398` | `networkidle` | `pageAdopted(page)` |
| newsroom `devtools.spec.ts:161, 277, 308` | `waitForTimeout(300)` | `quietFor(page, 300, "a load that would follow the 403 has had its time to start")` |
| newsroom `cli-devtools.spec.ts:167` | `reader.waitForLoadState("networkidle")` | removed: the following `expect.poll` on the reader's new records is the wait |
| newsroom `cli-devtools.spec.ts:203` | `networkidle` (after the no-session sentence, asserted at 202) | `quietFor(page, 500, "a request the reloaded document would make to the proxy has had its time to start")` |
| newsroom `cli-devtools.spec.ts:324` | `waitForTimeout(1_000)` | `quietFor(page, 1_000, "a second stream the dock would open for an upstream has had its time to start")` |
| newsroom `dev/page-pause.spec.ts:114` | `waitForTimeout(1_000)` | `quietFor(page, 1_000, "a request the clicks on the painted copy would send has had its time to leave the page")` |
| Next `production.spec.ts:27, 101, 122, 145, 159, 178, 199, 227` | `networkidle` | `pageHydrated(page)` |
| Next `production.spec.ts:107, 148, 182` | `waitForTimeout(300)` | `quietFor(page, 300, "a request that would follow the 403 has had its time to start")` |
| Next `island.spec.ts:82` | `networkidle` | `pageHydrated(page)` |
| Next `ssr.spec.ts:353` | `waitForTimeout(1_500)` | `quietFor(page, 1_500, "the port requests the page's own load started have been answered, so none is counted as the click's")` |

## Task Commits

1. **Task 1: plain page Waits.ts and its one site** - `3937f6134` (test)
2. **Task 2: Effect UI newsroom's 18 sites** - `3394eaf61` (test)
3. **Task 3: Next newsroom's 13 sites** - `3e0224fa0` (test)

## Files Created/Modified

- `examples/plain-page/e2e/support/Waits.ts` - `backlogLoaded`, `streamConnected`, `tabShown`, `runFinished`, `lensOn`, `dockDormant`, `quietFor`
- `examples/effect-ui-newsroom/e2e/support/Waits.ts` - `pageAdopted`, `quietFor`
- `examples/nextjs-newsroom/e2e/support/Waits.ts` - `pageHydrated`, `quietFor`
- the seven spec files in the table above (waits and imports only)
- `.planning/phases/QD-128-verification/128-03-base.sha` - `ea2cbdc2f…`, the base the expect diff is read against

## Decisions Made

See key-decisions. The newsroom and Next modules export only the states their sites need (plus `quietFor`); the plain page's six are the ones the plan names, for the journeys plans to use. The plain page's six states were each driven once by a throwaway spec (not committed) on 3231; `runFinished` was not driven (no run on that page without a journey), it is one locator over the dock's polite region.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The Task 2 verify command's `node scripts/e2e.mjs` exits 1 with no output**
- **Found during:** Task 2
- **Issue:** `scripts/e2e.mjs` runs `execFileSync("playwright", …)`, which needs `node_modules/.bin` on `PATH`; run with bare `node` outside pnpm it fails with ENOENT and exits 1 silently.
- **Fix:** ran the same script as `pnpm exec node scripts/e2e.mjs`; no file changed.
- **Verification:** 71 passed, exit 0.

**2. [Rule 3 - Blocking] `dockText` holds no connected-stream sentence**
- **Found during:** Task 1
- **Issue:** the plan says `streamConnected` reads the sentence "imported from `dockText`"; the words `stream · connected` are written by `@qadi/devtools-ui`'s `state/StatusStrip.ts` and are not exported anywhere.
- **Fix:** a named constant in the plain page's `Waits.ts`, with a comment saying where the words come from, as `cli-devtools.spec.ts:157` already spells them.

---

**Total deviations:** 2 auto-fixed (2 blocking). **Impact on plan:** none on scope; no assertion changed.

## Issues Encountered

None.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 04 (`e2e-waits`, `E2E_QUIET_BUDGET`): each example's one `waitForTimeout` is inside a function declared as `quietFor` in `examples/<example>/e2e/support/Waits.ts` (count 1 per file); `decideQuiet.ts:4` mentions `networkidle` in a doc comment only.
- The Task 2 verify should be written `pnpm exec node scripts/e2e.mjs` (or `pnpm --filter @qadi/example-effect-ui exec node scripts/e2e.mjs`) by any later plan that copies it.
- If the newsroom specs ever need a state for the development project (3222), `pageAdopted` does not serve it: `window.newsroomE2e` exists only in the e2e build.

## Self-Check: PASSED

- FOUND: the three `Waits.ts`, `128-03-base.sha`; commits `3937f6134`, `3394eaf61`, `3e0224fa0` on HEAD.
- `pnpm typecheck` exit 0, `pnpm test:tstyche` exit 0 (1589 passed).
- No `playwright.3299.config.ts` left; nothing listens on 3231, 3221, 3222, 3299 or 3298 after the runs.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
