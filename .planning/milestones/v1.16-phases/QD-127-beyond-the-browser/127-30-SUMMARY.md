---
phase: QD-127-beyond-the-browser
plan: 30
subsystem: testing
tags: [playwright, e2e, qadi-cli, devtools, proxy, newsroom]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "the qadi devtools proxy, the served island page and the installed bin (plans 17 to 20, 29)"
provides:
  - "the newsroom's cli-devtools.spec.ts: a real browser reads a real production server through the installed qadi bin"
  - "e2e/support/QadiProcess.ts and e2e/support/EdgeUpstream.ts: the bin as a process and a second environment on 127.0.0.1 port 0"
  - "the served page now loads the on-demand dock at load (island/main.ts), which no earlier test had driven in a browser"
affects: [127-31, 127-35, 127-36, 127-38]

actuals:
  tokens: 7400
  tasks: 3
  commits: 4

plan_head_before: e10494ed95077a714763c259e4d59718b4d2f111
plan_head_after: 843c95a94

tech-stack:
  added: ["@qadi/cli as a workspace:* development dependency of the newsroom (a link, no registry package)"]
  patterns:
    - "a browser case spawns the installed bin with PATH and QADI_HEADERS only, and stops it by its own pid before the upstream it streams from"
    - "the served dock's log is virtualised and follows the newest record, so a case filters it to a subject and compares evaluation ids before and after"

key-files:
  created:
    - examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts
    - examples/effect-ui-newsroom/e2e/support/QadiProcess.ts
    - examples/effect-ui-newsroom/e2e/support/EdgeUpstream.ts
  modified:
    - examples/effect-ui-newsroom/package.json
    - pnpm-lock.yaml
    - examples/effect-ui-newsroom/README.md
    - packages/cli/island/main.ts

key-decisions:
  - "The served page calls handle.open() once after mounting: the on-demand mount is dormant until the chord or open(), and a served page has no chord to wait for"
  - "The second environment is a devtoolsServer from @qadi/devtools/server (the plan wrote @qadi/http, which exports no devtoolsServer), served through NodeHttpServer on 127.0.0.1 port 0 and guarded by the newsroom's own cookie extractor and devtools:read policy"
  - "A decision made after the page opened is shown by the reader's own page: the dock is filtered to her subject, her evaluation ids are read before her page opens and again after, and a new id must appear"

requirements-completed: [DVCLI-02, DVCLI-03]

duration: 25min
completed: 2026-12-13
status: complete
---

# Phase 127 Plan 30: The browser proof of qadi devtools Summary

**A real browser opens the link the installed `qadi` bin printed and reads the newsroom's production server through it: a live decision in the dock, the secret gone from the address, the production dock, another origin refused, and two environments in one dock or one environment twice refused with exit 2. Writing it found that the served page never loaded the dock, which is fixed.**

## Performance

- **Duration:** 25 min
- **Started:** 2026-12-13T04:03:00Z
- **Completed:** 2026-12-13T04:28:00Z
- **Tasks:** 3 (plus one fix commit the first task found)
- **Files modified:** 7

## Accomplishments

- The tracer: `@qadi/cli` is a `workspace:*` development dependency of the newsroom, so `node_modules/.bin/qadi` is the bin an application would run. `QadiProcess.ts` spawns it with `PATH` and `QADI_HEADERS` (the editor's `qadi_session` cookie, taken from a fresh request context's storage state) and nothing else, reads the serving line, and stops it by its pid. The browser opens the link, a second page signs in as the reader and opens an article on 3221, and the dock's log, filtered to her, gains rows whose evaluation ids were not there before, tagged `Server`.
- The fragment, the production dock and the other origin: after load the address holds no `#s=` and not the secret; a reload paints `cliText.page.noSession`, draws no dock and requests nothing under `/u/` or `/qadi-cli/`; a proxied route without the header answers 403 with an empty body, with it 200. The Sandbox tab is exactly `sandboxText.tab.production`, no loaded script holds `qadi-sandbox-live` (and the control shows the dock's own chunk was read), the Inspector offers no `dockText.page.pause` or resume, no tab draws a port-fault control, and `localStorage`, `sessionStorage` and `document.cookie` are empty after load and hold no secret after tab and row actions. A `fetch` of the proxy's config route from a page on `http://localhost:3221` rejects with and without the session header, and the proxy answers that origin 403 with no body and no `access-control-*` header.
- Two environments in one dock: `EdgeUpstream.ts` serves a `devtoolsServer` reporting `Edge` on `127.0.0.1` port 0; `qadi devtools http://localhost:3221 <edge>` shows `cliText.upstreamsStrip(2)` and `cliText.upstreamsDescription` with both labels in the strip, `cliText.pageTitle(2)` as the title, and exactly one event stream per upstream (`/u/0/__decisions`, `/u/1/__decisions`). The production and development servers both report `Server`, so naming both exits with the number 2, `cliText.duplicateEnvironment(1, 2, "Server")` on standard error and nothing on standard output.
- Carry notes naming plan 30 (127-17): one stream request per upstream is asserted in three cases (once on `/u/0` for one upstream, once each for two); the Sandbox tab's one sentence is asserted from `sandboxText`; nothing is written to storage at load is asserted by value (empty), and no later value holds the secret.

## Task Commits

1. **Fix found by Task 1: the served page loads the dock** - `3d94c4f67` (fix)
2. **Task 1: the served dock end to end (tracer)** - `c98d42737` (test)
3. **Task 2: the fragment, the production dock, the other-origin refusal** - `b0caa4291` (test)
4. **Task 3: two environments in one dock, one environment twice refused** - `843c95a94` (test)

**Plan metadata:** the docs commit that carries this file, STATE.md and ROADMAP.md.

## Files Created/Modified

- `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts` - six Chromium cases, one per claim group
- `examples/effect-ui-newsroom/e2e/support/QadiProcess.ts` - spawn the installed bin, read its serving line, run it to its exit
- `examples/effect-ui-newsroom/e2e/support/EdgeUpstream.ts` - a second upstream reporting `Edge`
- `examples/effect-ui-newsroom/package.json`, `pnpm-lock.yaml` - the `@qadi/cli` link
- `examples/effect-ui-newsroom/README.md` - a paragraph on running the dock through `qadi devtools`
- `packages/cli/island/main.ts` - one `handle.open()` after the mount

## Decisions Made

See key-decisions. The cases read every sentence from `@qadi/devtools` (`cliText`, `sandboxText`, `dockText`), never from the page they judge.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The served page drew no dock until a chord was pressed**
- **Found during:** Task 1 (the first browser run: the page fetched `/qadi-cli/config` and then nothing)
- **Issue:** `island/main.ts` mounts `mountDevtools` from `@qadi/devtools-ui`, which under the production condition is the on-demand mount. That mount is dormant until the chord or `handle.open()`; the page only called `handle.open()` inside `onLoad`, which fires after a load nothing had started. A link opened in a browser showed an empty page. No vitest case drives the entry, which is why it was not seen earlier.
- **Fix:** `handle.open()` once after the mount, with a one-line comment saying why; `onLoad` is unchanged.
- **Files modified:** `packages/cli/island/main.ts`
- **Verification:** the six cases of `cli-devtools.spec.ts`; `pnpm --filter @qadi/cli build:island` and its bundle sentinel; the cli island vitest files (12 tests) pass.
- **Committed in:** `3d94c4f67`

**2. [Rule 3 - Blocking] The committed Playwright config binds its two servers to every interface**
- **Found during:** Task 1 (planning the run, against the instruction that every server started binds 127.0.0.1 only)
- **Issue:** `src/server/main.ts` gives `NodeHttpServer` a port and no host, so the servers `playwright.config.ts` starts on 3221 and 3222 listen on a wildcard.
- **Fix:** every run used an uncommitted copy of the config (`playwright.local.config.ts`, deleted at the end) whose two `webServer` entries set `NODE_OPTIONS=--import <scratch>/loopback.mjs`, a preload that gives each `listen` without a host `127.0.0.1`. `lsof` showed `127.0.0.1:3221` and `127.0.0.1:3222` as the only listeners. The committed config and `main.ts` are untouched; the committed suite still binds a wildcard when run unmodified, as it did before this plan.
- **Files modified:** none committed.
- **Verification:** `lsof -nP -iTCP:3221 -iTCP:3222 -sTCP:LISTEN` during a run; empty after every run.

### Plan text that did not hold literally

- Task 1's acceptance line `git grep -n -e "3211" -e "3212" -- examples/effect-ui-newsroom` prints two pre-existing prose mentions, `README.md:17` and `src/server/main.ts:9`, both "the Next.js newsroom uses 3211". Neither is a use of the port and neither is in a file this plan wrote; `git grep` over `examples/effect-ui-newsroom/e2e` prints nothing, and no file this plan added mentions either port.
- The plan names `devtoolsServer` "from `@qadi/http`"; it is `@qadi/devtools/server`'s (the newsroom's `app.ts` imports it there).
- The plan's `--project chromium e2e/cli-devtools.spec.ts` is parsed by Playwright as two project names; the runs used `--project=chromium`.
- The plan's `verify` command was run in its parts with the throwaway config above (`pnpm build`, `build:e2e`, `build:dev`, the spec, the example's typecheck), not as the one `bash -c` line, because the line starts the committed config's wildcard servers.

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking), 4 plan-text differences.
**Impact on plan:** the bug fix was necessary for the plan's goal; the spec is the only test of that line. No scope creep.

## Issues Encountered

- The dock's log is a virtualised grid that follows the newest record, so counting rows or reading the first row proves nothing. The cases filter to one subject through the dock's own filter box and compare evaluation ids; `aria-rowcount` was not used because the dock's own diagnostics polls add rows for the editor.
- The bin must stop before the edge upstream it streams from, or the upstream's close waits on the open event stream (a 26 s teardown on the first run); `afterEach` stops in that order.
- A reload's in-flight probes from the old document were recorded; the no-session case counts only requests after the reload's own document request.

## Next Phase Readiness

- The island entry (`packages/cli/island/main.ts`) has no vitest case, so the browser spec is its only proof. Plans 35 and 36 should say in the served page's behaviour text that the dock loads when the link is opened, with no chord.
- The committed `playwright.config.ts` and `src/server/main.ts` still bind a wildcard when the newsroom's e2e is run as `pnpm check` does. A later plan that must start those servers on this host should do what this plan did (a loopback preload in an uncommitted config copy) or give `main.ts` a host.
- Gate 14 (`node scripts/check-package-install.mjs`) was not run: this plan changed one line of the island entry, whose built output the packed `@qadi/cli` ships, and no packed-install probe reads that line. The orchestrator's close-out run of that script covers it.

## Known Stubs

None.

## Threat Flags

None: the plan adds no network endpoint, auth path or schema; the edge upstream it starts is test code on 127.0.0.1 port 0.

## Self-Check: PASSED

- Files: `e2e/cli-devtools.spec.ts`, `e2e/support/QadiProcess.ts`, `e2e/support/EdgeUpstream.ts` exist; commits `3d94c4f67`, `c98d42737`, `b0caa4291`, `843c95a94` are ancestors of HEAD.
- Verification: the 6 cases pass; the whole `chromium` project (42 tests) passes; the example's typecheck, `pnpm typecheck` and `pnpm test:tstyche` (both passes) exit 0; `node scripts/check-house-style.mjs` is clean.
- Processes: after every run `lsof` found nothing on 3221 or 3222 and no `qadi.js` process remained; the throwaway config was deleted.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-13*
