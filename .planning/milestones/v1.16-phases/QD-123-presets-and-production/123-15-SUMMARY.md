---
phase: QD-123-presets-and-production
plan: 15
subsystem: example-plain-page
tags: [csp, on-demand, sentinel, playwright, vite-preview, chromium]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "the on-demand mount and its probe (plans 12, 13), the sentinel `qadi-dock-renderer` and gate 14 (plan 14), ADR-QD-245 (plan 01)"
provides:
  - "`scripts/check-bundle-sentinel.mjs <dist>`: reads the Vite manifest, fails when a chunk an entry loads holds the sentinel, fails unless a chunk behind a dynamic import does, and checks its own walk on three planted manifests first"
  - "The plain page's preview stands in for a host's devtools routes: `/api/__diagnostics` (200 with a `DiagnosticsWire` body when the cookie `qadi-probe=allow` is sent, else 403, `no-store`) and `/api/__decisions` (an empty log: the `synced` frame, then held open)"
  - "Per-response policy: `style-src 'self'; script-src 'self'` by default, `?csp=nonce` for a fresh `style-src 'nonce-...'` per response with the nonce stamped on the entry script and stylesheet links and handed to the mount as `shell.styleNonce`"
  - "`e2e/production.spec.ts`: 11 Chromium specs for Dormant at load, the three CSP cases, the lens and focus backstops, the network sentinel and the global diff"
  - "The 122 specs open the dock through the probe; the README states the production page, the cookie, the three policies and case 3 as the documented limit"
affects: [123-16, 123-17, 123-18]

actuals:
  tokens: 10000
  tasks: 3
  commits: 3
plan_head_before: 77a229a747b50453360159c47df5fdd23d877352
plan_head_after: 89c80236e4b50d796334834f760b515c2d253540

tech-stack:
  added: []
  patterns:
    - "A manifest walk checked on planted manifests before it reads the real build"
    - "A preview-server middleware as the host's devtools routes, chosen by a cookie, so a production build exercises on-demand loading"
    - "`showPill` (load through the probe, then collapse) and `openDock` (cookie, chord, wait) as the one way a spec reaches the dock"

key-files:
  created:
    - scripts/check-bundle-sentinel.mjs
    - examples/plain-page/e2e/production.spec.ts
  modified:
    - examples/plain-page/vite.config.ts
    - examples/plain-page/package.json
    - examples/plain-page/src/main.ts
    - examples/plain-page/e2e/dock.ts
    - examples/plain-page/e2e/a11y.spec.ts
    - examples/plain-page/e2e/csp-and-modal.spec.ts
    - examples/plain-page/e2e/isolation.spec.ts
    - examples/plain-page/e2e/keyboard.spec.ts
    - examples/plain-page/README.md

key-decisions:
  - "The nonce policy is a preview middleware serving `dist/index.html` for `/?csp=nonce` with a fresh `crypto.randomUUID()` nonce on the entry `<script>` and on `<link rel=\"stylesheet\">` (a nonce-only `style-src` refuses a same-origin stylesheet link otherwise); decided autonomously, the plan left the mechanism to the executor"
  - "The preview's `/api/__decisions` sends the one `synced` frame an empty log sends: with no first frame the client waits out its sync timeout (about 3 s) showing no record, which would make the keyboard specs timing-dependent"
  - "`watchPolicy` moved from `csp-and-modal.spec.ts` to `dock.ts` so the production spec shares it"

patterns-established:
  - "A negative network claim (nothing requested after a 403) waits 300 ms for a request that was going to follow; the positive claims wait on events"

requirements-completed: [DVPRE-03, DVPRE-04]

duration: 35 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "The build-output sentinel check: no entry-loaded chunk holds the renderer, a dynamically imported one does, and the walk is checked on planted manifests first"
    requirement: DVPRE-03
    verification:
      - kind: command
        ref: "node scripts/check-bundle-sentinel.mjs examples/plain-page/dist"
        status: pass
    human_judgment: false
  - id: D2
    description: "The plain page is Dormant at load and the chord loads the dock through the preview's probe on a 200 only"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#Dormant at load, and after the cookie and the chord the dock region shows"
        status: pass
    human_judgment: false
  - id: D3
    description: "The three measured CSP cases: styled with zero violations under style-src 'self' (and nothing after a 403), the nonce fallback styled with zero violations, and the documented limit of one style-src-elem violation and an unstyled dock"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#case 1, a 200 / case 1, a 403 / case 2, a nonce policy / case 3, the documented limit"
        status: pass
    human_judgment: false
  - id: D4
    description: "The lens overlay from the lazily loaded chunk renders styled with no violation, and focus after a lazy open follows the viewer (Chromium)"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#the lens overlay from the lazily loaded chunk / focus after a lazy open"
        status: pass
    human_judgment: false
  - id: D5
    description: "The network holds no script with the renderer before the 200 and none ever after a 403; the page's global names and symbols are the same after the load"
    requirement: DVPRE-03
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#what the network and the page's globals see"
        status: pass
    human_judgment: false
  - id: D6
    description: "Every 122 plain-page spec still holds on the on-demand default, opening the dock through the probe"
    requirement: DVPRE-04
    verification:
      - kind: command
        ref: "pnpm --filter @qadi/example-plain-page check (32 specs)"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 15: The plain page proves production loading and the strict policy in Chromium Summary

**The plain page's production build is Dormant until the chord's probe answers 200, carries no dock code before it (proved on the manifest and on the network), and renders styled under the three measured style policies, with every 122 claim kept.**

## Performance

- **Duration:** about 35 min (start about 10:25Z estimated, end 11:01Z)
- **Tasks:** 3 (one tracer, two auto)
- **Files modified:** 11 (two created)

## Accomplishments

- `scripts/check-bundle-sentinel.mjs` reads `dist/.vite/manifest.json`: the static closure of every entry holds no `qadi-dock-renderer`, and the chunks behind `dynamicImports` (and their own imports) hold it, so a renamed sentinel fails instead of passing empty. Its walk is run first on three planted manifests (sentinel in a static chunk fails, only behind a dynamic import passes, nowhere fails). It runs in the example's `check` after `vite build`, inside `pnpm example`.
- The preview plugin answers `/api/__diagnostics` and `/api/__decisions` and sets the policy per response; the example calls `mountDevtools(host, { url: "/api", source, gates })` and, under `?csp=nonce`, adds `shell: { styleNonce }` read from the entry script.
- `production.spec.ts` (11 specs, each title citing `DVPRE-03` and `ADR-QD-245`): Dormant at load (no child in the mount point, no pill, no region), case 1 for a 200 and for a 403 (the 403 adds no script request, no violation), the lens backstop, case 2 (fresh nonce per response, `adoptedStyleSheets` removed, fallback `<style>` carries a nonce, zero violations), case 3 (exactly one `style-src-elem` violation, `position: static` where the sheet says `fixed`), the focus backstop in both directions (held probe, focus moved to a host input stays; not moved lands on the selected tab), the network sentinel (zero holders while the probe is held, exactly one after the 200, none after a 403) and the global diff (`getOwnPropertyNames` and `getOwnPropertySymbols` of `window` equal before the chord and after the load).
- `pnpm --filter @qadi/example-plain-page check`: typecheck, build, sentinel script, 32 Chromium specs, all pass; `node scripts/check-house-style.mjs` (893 files) and `node scripts/check-dod-table.mjs` (gate 11) are clean.

## Task Commits

1. **Task 1 (tracer): Dormant at load, chord, probe 200, chunk, dock open; the entry bundle holds no sentinel** - `11eeba350` (feat)
2. **Task 2: the three CSP cases, the backstops, the network sentinel and the global diff** - `3eccfed74` (test)
3. **Task 3: the 122 specs through the probe, the README** - `89c80236e` (test)

## Tracer gate

Auto mode: Task 1's `<verify>` (build, typecheck, example build, sentinel script, `production.spec.ts`) ran to completion and passed before Task 2 started.

## Owner-approved expectation changes (2026-12-07, the on-demand default made them false)

Each 122 assertion that read the pill at load now reads it after `showPill(page)` (load through the probe, then collapse); no title, no other assertion and no `test(` line was removed or retitled (the plan's acceptance diff against `123-01-base.sha` is clean).

- `e2e/a11y.spec.ts` line 115 (`the collapsed pill has no violation`): `expect(pill).toBeVisible()` at load became `showPill`.
- `e2e/csp-and-modal.spec.ts` lines 45 (`the page is served under the policy, and the pill renders styled`), 55 (`the policy bites`) and 99 (`showModal() puts the dock behind the dialog's backdrop`): the same.
- `e2e/isolation.spec.ts` lines 36 (`readDock`, used by the reference comparison) and 85 (`the pill, the open dock and the bottom separator compute what the stylesheet states`): the same. `a host element's computed styles are the same before and after the dock mounts` is unchanged: its `pill` count of 0 before the host button mounts still holds, and `openDock` now loads through the probe.
- `e2e/keyboard.spec.ts` lines 15 (`Alt+Shift+KeyQ opens the dock and collapses it again`), 28 (`the chord is ignored inside a host input`) and 51 (`Tab reaches the pill, Enter opens`): the same.
- `e2e/dock.ts`: `openDock` no longer waits for the pill; it sets the `qadi-probe` cookie, presses the chord and waits for the dock. `pill`'s comment states that a production page draws none until loaded.
- Reason for all: made false by the on-demand default (the pill at load, an immediate mount).

No other existing expectation changed.

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The empty decision stream held the log empty for about 3 seconds**
- **Found during:** Task 3 (the first full `check`: the keyboard Tab spec failed with `Tab stop 16 is in the dock`)
- **Issue:** the plan's `/api/__decisions` was "held open with no event". The stream client then reads the stream as connecting until its sync timeout, and the dock shows no record meanwhile, so a spec that Tabs into the grid straight after the dock opens found no grid and tabbed out of the dock. The 122 specs had records at once.
- **Fix:** the route writes the one `synced` frame (`{"backlog":0}`) an empty real log writes, then stays open; the stream reads as connected at once and the records of the page's own `source` show.
- **Files modified:** `examples/plain-page/vite.config.ts`
- **Verification:** the keyboard spec and the full `check` pass.
- **Commit:** `89c80236e`

**2. [Rule 1 - Bug] The nonce was missing from the stylesheet link**
- **Found during:** Task 2
- **Issue:** a nonce-only `style-src` refuses the page's same-origin `<link rel="stylesheet">`, which broke case 2's zero-violation claim; the plan stamps the nonce on the entry script only. A first regex also failed to match because `\b` does not hold between `"` and a space.
- **Fix:** the nonce goes on the entry script and on `<link rel="stylesheet">` (matched with a lookahead).
- **Files modified:** `examples/plain-page/vite.config.ts`
- **Commit:** `3eccfed74`

**3. [Ordering] The nonce middleware landed in Task 1's commit**
- `vite.config.ts` was written once in Task 1 with the per-response policy in it, so the file's nonce code is in `11eeba350` and its tests, the `main.ts` wiring and the regex fix in `3eccfed74`. Task 1's own verify does not use it.

**4. [Scope] `watchPolicy` moved to `dock.ts`**
- Both `csp-and-modal.spec.ts` and `production.spec.ts` need it; the first now imports it and its local copy is gone (a move, not a change). `dock.ts` is outside Task 2's file list but was touched by Task 1 already.

**Total deviations:** 4 (two bug fixes in the example's server, two form notes). **Impact:** none on the plan's truths.

## Verification

- `pnpm --filter @qadi/example-plain-page check`: 32 passed (11 new). Run twice after the last change; the first run's only failure is Deviation 1.
- `/usr/bin/grep -n -c "test(" examples/plain-page/e2e/production.spec.ts`: 11 (at least 8). `grep -n "unsafe-inline" examples/plain-page/vite.config.ts`: nothing. `url: "/api"` and `check-bundle-sentinel` greps: one line each. `grep -n nonce examples/plain-page/README.md`: lines present.
- The `123-01-base.sha` diff of `examples/plain-page/e2e` has no `-  test(` line.
- `node scripts/check-house-style.mjs`: 893 files clean. `node scripts/check-dod-table.mjs`: 32 steps match.
- Port 3231 free afterwards; no process was killed.
- Not run: `pnpm check` in full, `pnpm typecheck` (root), `pnpm example` (the Next and Effect UI examples are plans 16 and 17).

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-123-39 (the manifest check and the network check each fail on a missing or misplaced sentinel), T-123-11 (the three policies are fixed in the preview plugin, no `unsafe-inline`, case 3 pins the limit) and T-123-40 (the global diff) are mitigated. T-123-SC: no package was installed.

## Issues Encountered

- The UI-SPEC row left unresolved (the tablist below 480 px while a host `showModal()` dialog is open over the dock) stays unresolved, as planned: no spec here asserts it.
- The refused-probe console message ("Failed to load resource: 403") is a browser console error, so the 403 spec asserts violations and requests but not `errors`.

## Next Phase Readiness

- Plans 16 and 17 (the Next and Effect UI examples) can reuse `scripts/check-bundle-sentinel.mjs <dist>` and the network-sentinel pattern; the Next example does not use Vite, so its manifest check is its own concern.
- The `check` step's `playwright install --with-deps chromium` ran as a no-op here (the browser was already installed).

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
