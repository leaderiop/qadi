---
phase: QD-126-exploring
plan: 33
subsystem: testing
tags: [playwright, nextjs, react, sandbox, view-as, holds, seed, lens, production-build, chromium]
status: complete

requires:
  - phase: QD-126-exploring
    provides: the React sandbox seam (provider to island), the Sandbox tab and controller, the lens popover holds, the banner, the #sandbox import condition, and plan 32's key-only Effect UI proofs
provides:
  - "examples/nextjs-newsroom: Shell hands QadiDevtools the roles and policies as its catalogue, so the Sandbox tab offers any subject holding role {name}"
  - "e2e/dev/sandbox.spec.ts: view-as Editor on a reader's page (the draft's body shown, the banner naming the subject, reset hides it), a Pending hold set from the lens popover and released, and the seed rule in a browser"
  - "e2e/production.spec.ts: a production Sandbox tab is one sentence and no control, and no script holds qadi-sandbox-live"
  - "test/SandboxBundle.test.ts: every .next/static script is scanned for qadi-sandbox-live, and the scan fails when the build output is absent or holds no script"
affects: [QD-126 plan 34 (traceability rows, the React-host notes), QD-126 plan 36 (final gate)]

requirements-completed: [DVEXR-03, DVEXR-04]

actuals:
  tokens: 9500
  tasks: 3
  commits: 4

plan_head_before: 2a16284acfed456906d313be4c6f1bed8a36a295
plan_head_after: 730dcb0fadc954fff98d80b7fa6a6cc5e13366e3
commits: 4

tech-stack:
  added: []
  patterns:
    - "a seeded guard is held on its seed by holding the page's own re-check (page.route on the port routes), then one lens pick whose popover stays open reads the decision id before, during and after the sandbox"
    - "a build-output scan throws a message naming the build command when its input is absent, and carries a control that finds the dock's own renderer in the same files"

key-files:
  created:
    - examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts
    - examples/nextjs-newsroom/test/SandboxBundle.test.ts
  modified:
    - examples/nextjs-newsroom/src/ui/Shell.tsx
    - examples/nextjs-newsroom/e2e/production.spec.ts
    - examples/nextjs-newsroom/README.md

key-decisions:
  - "The editor-only control on /newsroom is the draft's body (body-night-shift), not the source line: readSourceContact carries a binding audit obligation, so Can renders its fallback for every subject, Editor included, in a plain page and in the sandbox alike"
  - "The seed is kept by holding /api/ports/** with page.route until released, because /edge/divergent's standing attribute is the one read that goes to the server; the decision id is read from one popover that stays open, because the lens ignores a click on the guard it already holds as the pick"
  - "The catalogue goes through Shell directly (roles and policies are plain data and cross the Server Component boundary, shown by the dev e2e); a client wrapper was built first and removed because dock-wiring.test.tsx, a pre-phase test, pins Shell.tsx as the file that mounts QadiDevtools"
  - "What the plan calls the decisions route is counted as the page's asks of the server in this host: /api/__decide (never mounted here) plus /api/ports/**, the routes its re-check reads; the dock's /api/__decisions stream is the server's log and is not one"

patterns-established:
  - "the throwaway 3299/3298 config is run from one script that copies, runs and deletes it in the same command"

coverage:
  - id: D1
    description: "In next dev, viewing a reader's page as any subject holding role Editor shows the draft's body and the banner names the subject; reset hides the body and removes the banner"
    requirement: DVEXR-03
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts#a reader's page shows the editor's control only while the sandbox views it as an editor, and the banner names the subject"
        status: pass
    human_judgment: false
  - id: D2
    description: "A Pending hold set from the lens popover on a guard shows it pending until Release hold, and the popover then offers the hold again"
    requirement: DVEXR-03
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts#a hold set from the lens keeps the picked guard pending until the hold is released"
        status: pass
    human_judgment: false
  - id: D3
    description: "A server-rendered guard seeded Allowed, sandboxed as yourself, reads a sandbox decision id (prefix sandbox, never the seed's) and Denied, with no request to the decisions or port routes from the start to the reset; leaving restores the seed's id and Allowed until the held re-check lands as Denied"
    requirement: DVEXR-04
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts#the seed the server rendered never answers for the sandbox subject, and leaving restores it with no request to the decisions route"
        status: pass
    human_judgment: false
  - id: D4
    description: "A production build's Sandbox tab holds only the production sentence and no control, no script response holds qadi-sandbox-live, and no file under .next/static holds it (the scan cannot pass on a missing or empty build)"
    requirement: DVEXR-03
    verification:
      - kind: e2e
        ref: "examples/nextjs-newsroom/e2e/production.spec.ts#a production build holds no sandbox"
        status: pass
      - kind: test
        ref: "examples/nextjs-newsroom/test/SandboxBundle.test.ts"
        status: pass
    human_judgment: false
---

# Phase QD-126 Plan 33: The Next newsroom, exploring end to end Summary

**In `next dev`, a React host's dock views a reader's page as an editor, holds a guard Pending from the lens, and never lets the server-rendered seed answer for the sandbox subject; the production build ships none of the sandbox, scanned in its static output.**

## Performance

- **Duration:** about 20 minutes
- **Tasks:** 3 of 3
- **Files:** 2 created, 3 modified (all under `examples/nextjs-newsroom/`)

## Accomplishments

- **View-as in a server-rendered host.** `Shell` hands `QadiDevtools` the roles and policies as `catalogue`, so the Sandbox tab's `Another subject` offers `any subject holding role Editor`. As the reader the draft's body is absent; sandboxed as that Editor it is present and the banner reads `as any subject holding role Editor`; `Reset sandbox` hides the body and removes the banner. The React seam needed nothing more than the provider the page already has.
- **A hold from the lens.** With the lens on and a real mouse click on the middle of the guard's `Range` box, the popover's `Hold Pending` turns the draft's body into `deciding…` and the popover shows `Held Pending.`; `Release hold` brings the body back and offers the hold again.
- **The seed rule, in a browser.** On `/edge/divergent` the page's re-check (`/api/ports/**`) is held with `page.route`, so the seeded `Allowed` is what the guard reads. One lens pick keeps its popover open: its decision id is the server's (not `sandbox`-prefixed); started as yourself it becomes a `sandbox…` id different from the seed's and the guard reads `Denied`; no request reaches the decisions or port routes from the start to the reset; leaving restores the seed's exact id and `Allowed`; releasing the held re-check lands the server's `Denied`.
- **Production.** `production.spec.ts` shows hakim's Sandbox tab is the one sentence (`data-qd-sandbox-build="off"`) with no button, textbox, combobox, checkbox, heading or group, no banner host, and no script holds `qadi-sandbox-live` (the dock's own renderer chunk is among those read). `test/SandboxBundle.test.ts` scans `.next/static` and throws a message naming `pnpm build` when the directory is absent or holds no `.js` file; its control finds the dock's renderer in the same files, and a negative run with the renderer's string as the sentinel fails as it should.

## Task Commits

1. **Task 1: view-as in the Next development host** - `d298756fb` (the catalogue and the first case), then `41a547b24` (the catalogue goes through `Shell` directly, deviation 1)
2. **Task 2: a hold from the lens, and the seed rule** - `860ff0cf0`
3. **Task 3: production carries no sandbox, README** - `730dcb0fa`

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] A client wrapper for the catalogue was built and removed**
- **Found during:** Task 3 (the example's vitest run)
- **Issue:** I assumed roles and policies are not serialisable props and put `QadiDevtools` behind a client `Dock.tsx`. `test/dock-wiring.test.tsx` (present at the phase base) pins `Shell.tsx` as the file that names `@qadi/devtools-ui/react`, so it failed; changing it would have needed the owner.
- **Fix:** `Shell` passes `catalogue={{ policies: catalogue, roles: allRoles }}` directly. The development e2e and the production build both pass, which shows the catalogue crosses the Server Component boundary. `Dock.tsx` is deleted; no existing expectation changed.
- **Files modified:** `src/ui/Shell.tsx`
- **Commits:** `d298756fb`, `41a547b24`

**2. [Rule 1 - Bug] The plan's Playwright commands pass the spec file to a variadic `--project`**
- **Found during:** Task 1
- **Issue:** `--project development e2e/dev/sandbox.spec.ts` reads the file as a second project name and fails with `Project(s) "e2e/dev/sandbox.spec.ts" not found`.
- **Fix:** `--project=development`, run through one script that copies the config with 3211 to 3299 and 3212 to 3298, runs, and deletes the copy in the same command. The throwaway file was never staged or left on disk.

**3. [Rule 3 - Blocking] The editor-only control is the draft's body, not the source line**
- **Found during:** Task 1
- **Issue:** the source line's policy carries a binding audit obligation, so `Can` renders its fallback for every subject (omar, an Editor, included), in a plain page too: it cannot show a view-as.
- **Fix:** the control is `body-night-shift`, a draft readable by an Editor and not by a Reader. The plan's `src/server/api.ts` is unchanged (no edit was needed).

**4. [Rule 3 - Blocking] The plan's decisions route is not mounted in this host**
- **Issue:** `/__decide` does not exist here; this host asks its server through the port routes.
- **Fix:** the case counts `/api/__decide` and `/api/ports/**` from the start to the reset, which is the host's own way of asking. The dock's `/api/__decisions` stream is the server's log and is not counted.

**Total deviations:** 4 (1 bug, 3 blocking). **Impact:** none of the plan's claims is weakened; the control and the counted routes are this host's equivalents.

## Owner-approved expectation changes

None. No test present at the phase base was changed in expectation.

## Auth Gates

None.

## Known Stubs

None.

## Threat Flags

None: no route, auth path or schema was added; the example mounts the library's own surfaces.

## Verification

- `pnpm typecheck`, `pnpm build`, `vitest run --maxWorkers=6` (10 files, 62 tests) and both Playwright projects from the throwaway config, one at a time: chromium 40 passed, development 8 passed. The throwaway file is deleted and nothing listened on 3299 or 3298 afterwards.
- `node scripts/check-house-style.mjs`: clean. `tsc -b tsconfig.build.json` up to date; `pnpm exec tsc -p tsconfig.test.json` rc 0.
- Plain-page `a11y` and `isolation` specs (production build, 3231): 11 passed.
- Ports: only 3299 and 3298 (Next) and 3231 (plain page) were used; nothing on 3211, 3212 or 3221.
- Not run: `spec-revise`, `check-dod-table` (no spec text changed), gate 14 and traceability (no package source changed).

## For later plans

- **Plan 34 (traceability and spec notes).** Rows for the sandbox behaviours and INV-QD-501/502 can list `examples/nextjs-newsroom/e2e/dev/sandbox.spec.ts`, `e2e/production.spec.ts` and `test/SandboxBundle.test.ts`. A React host differs from the Effect UI host: `Yourself` works (the page holds the subject), gates register elements so a hold is pressed from the lens popover, and the catalogue is a prop of `QadiDevtools`.
- **A library observation, for the owner.** With the lens on, picking a guard, closing its popover with `Close guard details`, and clicking the same guard again opens nothing: `Driver.ts`'s `onClick` calls `lens.choose(id)` for the guard that is already the pick, which changes nothing, so no popover opens (`popover.set` runs only on a lens change). The spec keeps one popover open through its run instead. It predates this phase and is not changed here.
- The plan's verify commands need `--project=development`; the spec and `package.json`'s own `check`/`test:e2e` still use the committed 3211/3212.

## Self-Check: PASSED
