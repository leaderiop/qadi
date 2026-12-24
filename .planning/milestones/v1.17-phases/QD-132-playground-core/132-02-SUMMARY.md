---
phase: QD-132-playground-core
plan: 02
subsystem: website-playground
tags: [playwright, astro-preview, csp, cold-start, inline-script]

requires:
  - phase: QD-132-01
    provides: "the /playground/ page, its CSP meta, the module worker and the Node-side spike rows"
provides:
  - "apps/website Playwright harness: playwright.config.ts over astro preview of dist/ on port 4329, scripts/e2e.mjs, the e2e script"
  - "cold-start.spec.ts (C2) and csp.spec.ts (C7, fonts handler, no inline script, /compliance/ toggle)"
  - "every script chunk external: vite.build.assetsInlineLimit function, so dist/playground/index.html holds no inline script"
  - "measured criteria C2 and C7 of the spike (this file)"
affects: [QD-132 plans 03 to 10]

actuals:
  tokens: 7500
  tasks: 2
  commits: 2
plan_head_before: df76a4a3045d28ecda3499ce4e36bc46a509f9b1
plan_head_after: e86d4fa19b067c6f4115b9ed610f5f83d75abb47

tech-stack:
  added: []
  patterns:
    - "Playwright against `astro preview --ignore-lock` of the production build, one worker, no retries"
    - "script chunks never inlined: assetsInlineLimit function keyed on the file name"

key-files:
  created:
    - apps/website/playwright.config.ts
    - apps/website/scripts/e2e.mjs
    - apps/website/e2e/cold-start.spec.ts
    - apps/website/e2e/csp.spec.ts
  modified:
    - apps/website/package.json
    - apps/website/astro.config.mjs
    - apps/website/.gitignore

key-decisions:
  - "CSP exit 1 (assetsInlineLimit function) removed every inline script; exit 2 (SiteNav externalToggle) was not needed and SiteNav.astro, site-nav.js and playground.astro are untouched"
  - "the preview server runs with --ignore-lock: Astro 7 detaches `astro preview` when it detects an agent environment, which makes Playwright see its server exit"

patterns-established:
  - "browser criteria are measured only through `pnpm --filter @qadi/website e2e` against dist/"

requirements-completed: [PLAY-01, PLAY-02, PLAY-05]

duration: 7min
completed: 2026-12-05
status: complete

coverage:
  - id: D1
    description: "A cold first decision on the built playground reaches the allow verdict in about 120 ms, far inside the 1,500 ms budget"
    requirement: PLAY-01
    verification:
      - kind: e2e
        ref: "apps/website/e2e/cold-start.spec.ts#the median cold first decision is within budget"
        status: pass
    human_judgment: false
  - id: D2
    description: "The playground runs its default scenario under its CSP with zero violations and the hashed font handler swaps the stylesheet"
    requirement: PLAY-01
    verification:
      - kind: e2e
        ref: "apps/website/e2e/csp.spec.ts#the default scenario runs under the page CSP with no violation, and the fonts swap"
        status: pass
    human_judgment: false
  - id: D3
    description: "dist/playground/index.html ships no inline script and the shared SiteNav toggle still flips aria-expanded on /compliance/"
    requirement: PLAY-05
    verification:
      - kind: e2e
        ref: "apps/website/e2e/csp.spec.ts#the built playground page holds no inline script, #the shared nav toggle still opens and closes on /compliance/"
        status: pass
    human_judgment: false
---

# Phase 132 Plan 02: Playwright harness, cold start and CSP Summary

**A Playwright suite over `astro preview` of the built site measures the playground's cold first decision at a 121 ms median (budget 1,500 ms) and proves the page runs under its CSP with zero violations once one `assetsInlineLimit` line keeps every script chunk external.**

## Performance

- **Duration:** 7 min
- **Completed:** 2026-12-05
- **Tasks:** 2 (Task 1 is a tracer)
- **Files modified:** 7 (4 created, 3 modified)

## Spike criteria (D-02), measured 2026-12-05, Chromium via Playwright 1.65.0, Node v26.13.0, Astro 7.3.5

| ID | Criterion | Measured value | Command | Verdict |
|----|-----------|----------------|---------|---------|
| C2 | Median of 5 cold first decisions (fresh context, worker spawn, module load, evaluate) at most 1,500 ms from Run to `data-state="allow"` | Run A (`playwright test e2e/cold-start.spec.ts`): unthrottled 121.0, 130.4, 118.8, 119.5, 122.1 ms, median 121.0 ms; 4x CPU throttle 107.3, 118.5, 123.8, 122.2, 133.5 ms, median 122.2 ms. Run B (`pnpm --filter @qadi/website e2e`): unthrottled 116.1, 125.9, 129.6, 127.4, 128.4 ms, median 127.4 ms; 4x CPU throttle 112.9, 132.3, 135.1, 126.1, 127.5 ms, median 127.5 ms | Command C2 | pass |
| C7 | Zero `securitypolicyviolation` events and zero CSP console messages loading `/playground/` under its CSP and running the default scenario; built page has no inline `<script>` | 0 violation events, 0 CSP console messages, font stylesheet `media` became `all`, 0 inline of 3 script tags in `dist/playground/index.html` (before the exit: 2 inline of 3) | Command C7 | pass |

C2's statistic is the median of the five unthrottled runs, taken per invocation; the figures above are every figure recorded, none discarded. The machine was not otherwise idle. The 4x throttle figure is information only (D-02): it sits at the unthrottled level, so Chromium's CDP throttle evidently does not slow the worker where nearly all of the work happens, which is the assumption the plan flagged. Plan 03 joins these two rows with plan 01's six and records the verdict.

### Commands

- **C2:** `cd apps/website && pnpm exec playwright test e2e/cold-start.spec.ts --reporter=list < /dev/null` (Run A), and `pnpm --filter @qadi/website e2e < /dev/null` (Run B, which also runs `playwright install --with-deps chromium`, a no-op here because Chromium 1254 was already present). Both against `pnpm --filter @qadi/website build` output served by `astro preview`. The spec opens a new `browser.newContext()` per run, loads `/playground/` to `load`, then times `performance.now()` around the `#run` click and the web-first `data-state="allow"` assertion.
- **C7:** `cd apps/website && pnpm exec playwright test e2e/csp.spec.ts --reporter=line < /dev/null` (3 passed), and again inside Run B (4 passed in total). Inline-script count: `node /private/tmp/claude-502/s/093317744701/scratchpad/count.mjs apps/website/dist/playground/index.html apps/website/dist/compliance/index.html` (same regex as the plan's verify: `<script` tags without `src=`).

## CSP exit taken

**Exit 1, the `assetsInlineLimit` function form**, in `astro.config.mjs` under `vite.build`: `(file) => (file.endsWith(".js") ? false : undefined)`. It was enough on its own, so exit 2 (`externalToggle` prop and `site-nav.js`) was not taken and `SiteNav.astro`, `src/scripts/site-nav.js` and `playground.astro` are unchanged. The CSP itself is not weakened: `script-src 'self'`, no `unsafe-eval`, no hash or nonce for a script; the one hash is HeadFonts' `script-src-attr`.

| Page | Inline `<script>` before | Inline `<script>` after | Total script tags after |
|------|--------------------------|-------------------------|-------------------------|
| `dist/playground/index.html` | 2 (page script, SiteNav toggle) | 0 | 3 (Astro prefetch client, page script, toggle) |
| `dist/compliance/index.html` | 1 (SiteNav toggle) | 0 | 2 |

RED first: before the config change, `csp.spec.ts` failed on the built page (verdict stayed `loading` because the inline page script is blocked, and the inline-script test listed two `<script type="module">` tags); after it, all three tests pass. The SiteNav toggle is now an external module on every page that uses it, because Astro shares one chunk for it; the shipped behaviour is unchanged and proven in the browser on `/compliance/` at 375 x 800 (`aria-expanded` flips `true` then `false`). `dist/compliance/index.html` therefore differs byte-wise from before (its inline toggle became a `<script src>`), which the plan anticipated for the function form.

## Accomplishments

- A Playwright harness for the website: Desktop Chromium, one worker, no retries, `astro preview` of `dist/` on port 4329, never a dev server; `pnpm --filter @qadi/website e2e` runs it. The website `check` is unchanged (`pnpm typecheck && pnpm build`).
- C2 measured: a cold first decision takes about 120 ms.
- C7 measured: zero CSP violations, the hashed `onload` swaps the font stylesheet to `media="all"` (fonts answered locally through `page.route`), and the built playground page ships only external scripts.

## Task Commits

1. **Task 1: Playwright harness and C2 (tracer)** - `4c203ac1` (test)
2. **Task 2: no inline script, CSP spec (C7)** - `e86d4fa1` (fix)

Tracer gate: Task 1's `<verify>` could only pass end to end with Task 2's one-line exit in the tree (see Deviations 2), so it was re-run after both were written: build, then both specs, 4 passed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `astro preview` detaches in an agent environment**
- **Found during:** Task 2 (first Playwright run: "Process from config.webServer exited early")
- **Issue:** Astro 7's `astro preview` backgrounds itself when it detects an agent (`supportsAgentAutoBackgrounding`), so Playwright's `webServer` process exits at once and the server is left running on the port.
- **Fix:** the config command is `pnpm exec astro preview --port 4329 --host localhost --ignore-lock`; `--ignore-lock` keeps it in the foreground and skips the lock file. Two stray background previews from the failed runs were stopped with `astro preview stop`; `lsof -i :4329` printed nothing after the final run.
- **Files modified:** `apps/website/playwright.config.ts`
- **Commit:** `4c203ac1`

**2. [Rule 3 - Blocking] Task 1's C2 depends on Task 2's inline-script exit**
- **Found during:** Task 1 ordering
- **Issue:** plan 01 left the page script inline, and the page's CSP (`script-src 'self'`) blocks it, so no decision can run in a browser until the page script is external. Task 1's cold-start verify cannot pass on its own commit.
- **Fix:** both tasks were developed and measured together in the working tree and committed in plan order (harness first, then the exit and CSP spec). C2 was measured with the exit applied. The first Task 1 commit alone would not pass C2; the HEAD of the plan does.
- **Files modified:** none beyond the plan's
- **Commit:** `e86d4fa1`

**3. [Rule 3 - Blocking] `test-results/` untracked after the first run**
- **Fix:** `apps/website/.gitignore` gains `playwright-report/` and `test-results/` (same as the newsroom's), so Playwright output is never left untracked. File outside the plan's `files_modified`, one hunk.
- **Commit:** `4c203ac1`

**4. [Plan note] `grep -c "script-src 'self';" playground.astro` prints 0, not 1**
- The page builds its CSP from an array joined with `"; "`, so the source has `"script-src 'self'",` and the `;` exists only in the built meta. The built page holds `script-src 'self'; script-src-attr 'unsafe-hashes' 'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='` (`grep -c "script-src 'self'; script-src-attr" dist/playground/index.html` prints 1). The criterion's intent holds; `playground.astro` is unchanged from plan 01.

---

**Total deviations:** 3 auto-fixed (all Rule 3) plus 1 plan note
**Impact on plan:** none on scope; both criteria measured and both pass.

## Issues Encountered

- The 4x throttle does not move the figure: the page target is throttled but the dedicated worker evidently is not, so the number is information only, as the plan decided.
- Not checked: Firefox or WebKit (Chromium only, by decision); the 1,500 ms budget against a real network (the preview server is on localhost, so transfer time is near zero); a second preview-lifecycle variant on CI, where Astro runs the server in the foreground without `--ignore-lock` (the flag is harmless there).

## Known Stubs

None added by this plan. Plan 01's stubs (inline default scenario, empty build-time verdict) are unchanged.

## Self-Check: PASSED

Created files exist (`playwright.config.ts`, `scripts/e2e.mjs`, `e2e/cold-start.spec.ts`, `e2e/csp.spec.ts`); commits `4c203ac1` and `e86d4fa1` are ancestors of HEAD; `grep -cE '^\| C2 \|.*\| (pass|fail) \|$'` and the C7 equivalent print 1 each; acceptance greps printed their expected values except the plan note in Deviation 4; `pnpm --filter @qadi/website typecheck` 0 errors; `pnpm exec oxlint` on the new files exits 0.

---
*Phase: QD-132-playground-core*
*Completed: 2026-12-05*
