---
phase: QD-123-presets-and-production
plan: 17
subsystem: example-nextjs
tags: [on-demand, sentinel, playwright, nextjs, production-build, global-diff]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "the Next server's `devtools.routes` and the page's `<QadiDevtools url=\"/api\" />` (plan 16), the sentinel `qadi-dock-renderer` (plans 01, 14), the network-sentinel and global-diff patterns (plan 15)"
provides:
  - "`e2e/production.spec.ts`: 6 Chromium specs on a Next production build: Dormant at load, hakim's chord loads the dock, yasmine's chord gets a 403 and no dock, the network sentinel for both, the global diff for both"
  - "`e2e/dock.ts`: `openDock` presses the chord until the dock shows (no pill read first), and `shadowHostCount` counts shadow hosts other than Next's own `next-route-announcer`"
  - "The island, lens, ssr and decision-log specs read the on-demand dock; the README states the two calls, `deployment` from `NODE_ENV`, `allowInProduction`, `instrument` in development only, on-demand loading and the 3299 copy"
affects: [123-18, 123-20, 123-21]

actuals:
  tokens: 4500
  tasks: 3
  commits: 3
plan_head_before: 41a8fa32ca4abcf818e6c5b09c876b6cbe6d1f46
plan_head_after: 0f9278e14d400a42a6ccaab68ebcaa8370da863a

tech-stack:
  added: []
  patterns:
    - "A chord pressed until the dock shows (`expect(...).toPass`), because a press before hydration reaches no listener and a press during a probe is ignored by the mount"
    - "A network collector that numbers every response, so a claim can say which scripts arrived before the probe's 200"
    - "The 3299 run from an untracked copy of the config and of `e2e/` with `3211` replaced, both deleted afterwards"

key-files:
  created:
    - examples/nextjs-newsroom/e2e/production.spec.ts
  modified:
    - examples/nextjs-newsroom/e2e/dock.ts
    - examples/nextjs-newsroom/e2e/island.spec.ts
    - examples/nextjs-newsroom/e2e/lens.spec.ts
    - examples/nextjs-newsroom/e2e/ssr.spec.ts
    - examples/nextjs-newsroom/e2e/decision-log.spec.ts
    - examples/nextjs-newsroom/README.md

key-decisions:
  - "The dock's host is found by shadow roots, not by markup, and Next's `next-route-announcer` (a shadow host from hydration on) is the one the count skips; decided autonomously"
  - "Specs that opened the dock as omar (Editor, no `devtools:read`) open it as hakim, because the production probe refuses omar; decided autonomously"
  - "The lens specs assert the state production really has (`guards 0`, an enabled `Lens` toggle drawing no box), not the plan's predicted `no guard registry` disabled toggle; see Deviation 1"
  - "The two `/__decisions/backlog` specs are left red and reported: the production build names only `decisions` and `diagnostics`, so the route is a 404 there, and the plan's owner-approved list does not cover them"

requirements-completed: [DVPRE-04, DVPRE-03]

duration: 40 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "The Next production build is Dormant at load and the chord loads the dock for a subject holding devtools:read"
    requirement: DVPRE-04
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/production.spec.ts#Dormant at load, and after the chord the dock region shows for a subject holding devtools:read"
        status: pass
    human_judgment: false
  - id: D2
    description: "A subject without devtools:read gets a 403 from the probe and no dock"
    requirement: DVPRE-04
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/production.spec.ts#the chord is refused with a 403 and the region never appears"
        status: pass
    human_judgment: false
  - id: D3
    description: "No script response holds `qadi-dock-renderer` before hakim's 200 (and one does after it), and none ever does for yasmine"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/production.spec.ts#hakim: no script holds the dock's renderer before the probe's 200 / yasmine: no script ever holds the dock's renderer"
        status: pass
    human_judgment: false
  - id: D4
    description: "The page's global names and symbols are the same before the chord and after the load (hakim) or the refusal (yasmine)"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/production.spec.ts#the page's global names and symbols are the same"
        status: pass
    human_judgment: false
  - id: D5
    description: "Every 122 Next spec still holds on the on-demand default except the two `/__decisions/backlog` specs, which the production route list makes 404"
    requirement: DVPRE-04
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom e2e on 3299: 39 passed, 2 failed (decision-log.spec.ts backlog decodes, backlog refuses)"
        status: fail
    human_judgment: true
    rationale: "The two failures need an owner decision (add `backlog` to the production names, or change the two expectations); neither is in the approved list"
---

# Phase 123 Plan 17: The Next production build proves on-demand loading by permission Summary

**The Next production build is Dormant at load, loads the dock only when `/api/__diagnostics` answers 200 for hakim, ships no `qadi-dock-renderer` before that answer or ever to yasmine, and leaves the page's global names and symbols untouched; 39 of 41 Next specs pass on port 3299, and two `/__decisions/backlog` specs are red for a reason that needs the owner.**

## Performance

- **Duration:** about 40 min (start about 10:37Z estimated, end 11:17Z)
- **Tasks:** 3 (one tracer, two auto)
- **Files modified:** 7 (one created)

## Accomplishments

- `e2e/production.spec.ts` (6 specs, each title citing `DVPRE-04`, and `DVPRE-03` where it is the network or the globals): Dormant at load (no shadow host but Next's own, no pill, no region) then the chord shows the region for hakim; yasmine's chord gets exactly one 403 and no region, pill or host; hakim's scripts: some load before the 200, none holds the sentinel, at least one holds it after (so the check cannot pass vacuously); yasmine's scripts: some load and none ever holds it; `Object.getOwnPropertyNames(window)` and the string forms of `Object.getOwnPropertySymbols(window)` are equal before the chord and after hakim's dock or yasmine's 403. The load added no global name or symbol (nothing to report).
- `e2e/dock.ts`: `openDock` presses the chord while no dock shows and waits for the region, so it works before hydration and never closes an open dock.
- The island, lens, ssr and decision-log specs open the dock through the chord; no `test(` line was removed or retitled and the committed `playwright.config.ts` is unchanged (both acceptance diffs against `123-01-base.sha` are clean).
- README: the two calls with the real `devtoolsServer` snippet, `deployment` from `NODE_ENV`, `allowInProduction`, `instrument` in development only, production loading on demand, the routes table and the Testing section updated for `Shell.tsx`/`devtools.routes`, and the 3299 copy while 3211 is held.

## Task Commits

1. **Task 1 (tracer): Dormant at load, hakim's chord, probe 200, dock open** - `ead79b9ea` (test)
2. **Task 2: the refused subject, the network sentinel and the global diff** - `0e97089d6` (test)
3. **Task 3: the 122 specs through the chord, the README** - `0f9278e14` (test)

## Tracer gate

Auto mode: Task 1's `<verify>` (next build, `production.spec.ts` on 3299) ran to completion and passed before Task 2 started.

## Owner-approved expectation changes (2026-12-07)

All on the approved list; titles and every `test(` line are unchanged.

- `e2e/dock.ts` `openDock`: no pill read first; presses the chord until the dock shows. `pill`'s comment states a production page draws none before it loads. `shadowHostCount` is new.
- `e2e/island.spec.ts`:
  - `a viewer the stream refuses reads the Refused explanation, not a blank log` (line 20): the Refused card is development-only, so yasmine's body now asserts the probe's 403 and no dock (same replacement the plan states for `ssr.spec`).
  - `the toggle chord opens and collapses the dock...` (line 34, now 43): subject omar to hakim (omar lacks `devtools:read`, so the probe refuses him); `expect(pill).toBeVisible()` at load became no pill and no dock at load, then `openDock`. The collapse, text-field and control assertions are unchanged.
  - `mounting and opening the dock leaves the page's scroll height alone` (line 70): omar to hakim; the pill wait at load became `waitForLoadState("networkidle")`.
- `e2e/lens.spec.ts` (lines 41-140, see Deviation 1): subject omar to hakim in `beforeEach`; the marker, `Range`, `elementFromPoint` and overlay-box assertions need a marker, which a production build (`instrument` off) never renders, so each of the five bodies now asserts the production state: no marker; the strip reads `guards 0`; the `Lens` toggle is not `aria-disabled` and no marker exists; pressing it sets `aria-pressed`, draws one `.qd-lens-host` and no `[data-qadi-lens]` box; pressing again unsets it. `uninstrumented, there is no marker at all` is unchanged. The header comment says why.
- `e2e/ssr.spec.ts` line 283-300 (`the server feed connects after switching to a subject who may read it`): the `server-feed-refused` reads are gone; yasmine's chord is answered 403 and no dock shows, the switcher reads hakim, then the dock opens and the Server rows count is unchanged.
- `e2e/decision-log.spec.ts` line 31 (`an Edge-ingested record appears in the dock's Log`): the pill wait at load became `openDock` then a collapse (page hydrated, pill present), and the rest is unchanged.

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug in the plan's prediction] The lens specs cannot assert `no guard registry`**
- **Found during:** Task 3
- **Issue:** the plan (and the owner approval) expected a disabled `Lens` toggle with `no guard registry` as its reason. On the Next page the provider hands its (empty) registry even with `instrument` off, so the strip reads `guards 0` and the toggle is enabled; it is disabled with that reason only where no registry is handed (`packages/devtools-ui/test/dock/Popover.test.ts`).
- **Fix:** the five bodies assert what a measured run shows (see the expectation list). Flagging it because the words the owner approved name a different state; if the owner wants the disabled-with-reason state, the page would have to hand no registry when `instrument` is off, which is a library change, not a spec change.
- **Consequence:** no e2e now proves the lens geometry claim (a `Range` over a `display: contents` marker has a box). It needs an instrumented build; the unit stub in `packages/devtools/test/react/Lens.test.ts` is all that remains. Plan 20 or an owner call should decide whether a development-build e2e is wanted.
- **Files modified:** `examples/nextjs-newsroom/e2e/lens.spec.ts`
- **Commit:** `0f9278e14`

**2. [Rule 3 - Blocking] The specs name port 3211 in direct `fetch` calls**
- **Found during:** Task 3
- **Issue:** `ssr.spec.ts` fetches `http://127.0.0.1:3211/...` in 13 places, so the 3299 config copy alone leaves them aimed at the tunnel's port (13 `ssr.spec.ts` specs failed on the first full run for that reason alone).
- **Fix:** the full run used an untracked copy of `e2e/` with `3211` replaced by `3299` and a config copy whose `testDir` named it (the same approach 122-26 used for its specs); both were deleted afterwards. The committed specs and config still say `3211`.

### Not changed, needs the owner

**3. The two `/__decisions/backlog` specs fail with 404 on a production build**
- `decision-log.spec.ts` `/api/__decisions/backlog decodes, element by element` and `/api/__decisions/backlog refuses a reader without devtools:read` expect 200 and 403. Plan 16 gave the production deployment `allowInProduction: ["decisions", "diagnostics"]`, so `backlog` (and `permissions`) answer 404 there; measured with `next start` as hakim: `__decisions` 200, `__diagnostics` 200, `__decisions/backlog` 404, `__permissions` 404.
- These expectations are not on the plan's owner-approved list, so they are unchanged and red. Options for the owner: add `backlog` to the Next example's production names (a change to plan 16's T-123-41 stance that production exposes two routes), or approve changing the two specs (404 in production, or run them against `next dev`). The verify of Task 3 therefore does not exit 0.

**Total deviations:** 2 handled (a prediction that did not hold, a port workaround), 1 left for the owner. **Impact:** the plan's truths hold except the whole-e2e-green one.

## Verification

- `next build` and the Playwright run on a 3299 copy: `production.spec.ts` 6 passed (run four times); whole e2e 39 passed, 2 failed (the backlog specs above).
- `pnpm exec tsc --noEmit -p tsconfig.json` (example): clean. `node scripts/check-house-style.mjs`: 893 files clean. `node scripts/check-dod-table.mjs`: 32 steps match.
- Acceptance: `production.spec.ts` has 6 `test(` lines (at least 4), `getOwnPropertySymbols` is present, `allowInProduction` is in the README, the committed `playwright.config.ts` has no diff against `123-01-base.sha`, no `-  test(` line in `e2e/` against it, and `playwright.3299.config.ts` and the `e2e-3299` copy are gone. Port 3299 and the 3298 server I started to read the route statuses are free; 3211 was never touched.
- Not run: `pnpm check` and `pnpm example` in full (plan 21 runs the Next e2e from the 3299 copy), the committed config on 3211.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-123-42 is mitigated by the network spec (non-vacuous: some script loaded before the 200 and at least one holds the sentinel after it), T-123-43 by the global diff (no name or symbol added), T-123-24 by the throwaway copies. T-123-SC: no package was installed.

## Issues Encountered

- Next's `next-route-announcer` is a shadow host from hydration on, so "no shadow root at load" would have failed on the framework's own element; the helper skips exactly that tag.
- A `bash -c` script containing `rm` was refused by the sandbox, so the 3299 copies were created and removed in separate commands rather than in one.

## Next Phase Readiness

- Plan 18 onward can rely on `openDock` working on a production page. The README no longer describes `Dock.tsx` or `devtoolsRoutes`.
- Open owner decisions: the two backlog specs, and whether a development-build e2e should carry the lens geometry claim.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED

## Follow-up: owner decisions (2026-12-07)

The owner closed plan 17's two open items (D5 above, and Deviation 1's consequence). Code commit `1d491bb19`.

**1. Backlog specs run on the development server.** Production stays at `allowInProduction: ["decisions", "diagnostics"]`; `backlog` was not added. `playwright.config.ts` now has a second project, `development` (`testMatch: dev/**/*.spec.ts`, 90 s timeout for first-compile), and a second `webServer` (`next dev --port 3212`); the `chromium` project ignores `**/dev/**`. The two specs moved from `e2e/decision-log.spec.ts` to `e2e/dev/decision-backlog.spec.ts` with the same describe, titles and assertions:
- `/api/__decisions/backlog decodes, element by element`
- `/api/__decisions/backlog refuses a reader without devtools:read`

**2. Lens: production accepted, geometry proven on development.** The five production lens bodies stay as plan 17 left them (`guards 0`, an enabled `Lens` toggle); their titles now say so (old -> new):
- `instrumentation renders a marker, and it generates no box` -> `a production build renders no marker, so none can generate a box`
- `a Range over its contents has a real box` -> `a production dock reads guards 0, with no marker whose contents a Range could measure`
- `a point inside that box walks up to the marker` -> `a production dock's Lens toggle is enabled, with no marker for a point to walk up to`
- `the toolbar Lens draws a box over a guard, in the overlay's own shadow root` -> `in a production build the toolbar Lens draws no box, only the overlay's own shadow root host`
- `turning the Lens off removes the overlay` -> `in a production build turning the Lens off leaves it unpressed and no box drawn`

`uninstrumented, there is no marker at all` is unchanged. New `e2e/dev/lens-geometry.spec.ts` (one test, development project): with `instrument` on, the first `[data-qadi-gate]` marker is `display: contents`, has a 0x0 own box, and a `Range` over its contents has a non-empty box (assertions from the 123-01-base lens spec). The README names both projects and the 3298 copy.

**Verification** (throwaway copies on 3299 and 3298, deleted after; ports confirmed free): `chromium` 39 passed, `development` 3 passed, 42 of 42 (D5 now passes). Example `tsc` clean; `check-house-style.mjs` and `check-dod-table.mjs` clean. The `test(` diff against `6b8fe600d` touches only the two backlog specs (moved) and the five lens titles.

**Noted, not changed:** `next dev` logs a cross-origin warning for `/_next/hmr` from `127.0.0.1`; harmless to the specs, and `allowedDevOrigins` in `next.config.ts` is outside this change.
