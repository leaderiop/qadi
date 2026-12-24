---
phase: QD-132-playground-core
plan: 03
subsystem: website-playground
tags: [spike-verdict, criteria, playground]

requires:
  - phase: QD-132-01
    provides: "criteria C1, C3, C4, C5, C6, C8, measured in Node"
  - phase: QD-132-02
    provides: "criteria C2 and C7, measured in Chromium under Playwright"
provides:
  - "the spike's one verdict over all eight D-02 criteria: pass, so plans 04 to 10 may start"
affects: [QD-132 plans 04 to 10, QD-133]

actuals:
  tokens: 2600
  tasks: 3
  commits: 1
plan_head_before: a981c6dd9e701511e0d9ceb11bae76f028b08e3c
# The plan's one code-tree commit is the one that adds this file, so its own hash cannot be written here;
# plan_head_after is the HEAD the verdict was written against.
plan_head_after: a981c6dd9e701511e0d9ceb11bae76f028b08e3c

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .planning/phases/QD-132-playground-core/132-03-SUMMARY.md
  modified: []

key-decisions:
  - "The verdict is a pass: all eight rows read pass against D-02's thresholds, re-read from the two SUMMARYs and not taken from their labels; so the fallback (D-03) is not taken and Tasks 2 and 3 do not run"

requirements-completed: []

coverage:
  - id: D1
    description: "One recorded verdict over the eight D-02 criteria, in agreement with the table"
    requirement: PLAY-01
    verification:
      - kind: other
        ref: "node -e check in the plan's Task 1 verify: 0 failed row(s), verdict pass"
        status: pass
    human_judgment: false

duration: 6min
completed: 2026-12-05
status: complete
---

# Phase 132 Plan 03: The spike verdict Summary

**All eight D-02 criteria read pass (route JS 65,170 B of 200,000 B gzip, cold first decision a 121 ms median of 1,500 ms, zero CSP violations), so the spike passes, the fallback is not taken, and plans 04 to 10 go ahead on the live playground.**

## Performance

- **Duration:** 6 min
- **Started:** 2026-12-05T18:46:00Z (approximate; the start time was not captured at the first read)
- **Completed:** 2026-12-05T18:52:00Z
- **Tasks:** 3 (Task 1 recorded the verdict; Tasks 2 and 3 are the fail branch and did not run)
- **Files modified:** 1 (this file)

## Spike criteria (D-02), eight rows

Rows copied unchanged from `132-01-SUMMARY.md` (C1, C3, C4, C5, C6, C8, measured 2026-12-05, `effect` 4.2.0, Node v26.13.0) and `132-02-SUMMARY.md` (C2, C7, measured 2026-12-05, Chromium via Playwright 1.65.0). The command in each row is keyed to the "Commands" sections of those two files, where the exact invocations are written out.

| ID | Criterion | Measured value | Command | Verdict |
|----|-----------|----------------|---------|---------|
| C1 | Route total JS at most 200,000 B gzip (D-27); engine-and-worker share recorded | initial 2,055 B, total 65,170 B, worker 63,115 B; headroom for Phase 133 = 200,000 - 65,170 = 134,830 B | Command C1 | pass |
| C2 | Median of 5 cold first decisions (fresh context, worker spawn, module load, evaluate) at most 1,500 ms from Run to `data-state="allow"` | Run A (`playwright test e2e/cold-start.spec.ts`): unthrottled 121.0, 130.4, 118.8, 119.5, 122.1 ms, median 121.0 ms; 4x CPU throttle 107.3, 118.5, 123.8, 122.2, 133.5 ms, median 122.2 ms. Run B (`pnpm --filter @qadi/website e2e`): unthrottled 116.1, 125.9, 129.6, 127.4, 128.4 ms, median 127.4 ms; 4x CPU throttle 112.9, 132.3, 135.1, 126.1, 127.5 ms, median 127.5 ms | Command C2 | pass |
| C3 | The editor and anonymous scenarios decide with a non-empty trace and explanation | Decided Allow (trace 3 lines, explanation "requires role `editor` and requires permission `doc:read`, exposing only `id`, `title`", fields id,title); Decided Deny reason "subject lacks role 'editor'" | Command C3 | pass |
| C4 | `@qadi/core` resolves to `lib/`; no `.map`, no core source path in `dist/`; one Effect copy | resolves to `file:///Users/mohammadalmechkor/Projects/Perso/qadi-website/packages/core/lib/index.js`; 0 `.map` files; 0 files in `dist/` naming `packages/core/src`; `pnpm why effect` one version 4.2.0; `~effect/Layer/MemoMap` 1 in the worker chunk and 1 in `effect/dist` (Layer.js) | Command C4 | pass |
| C5 | Hostile vectors refuse within 1,000 ms through the guarded decode | excess-key policy 2.0 ms (Refused, Malformed, "Expected no excess property at [\"extra\"]"); 50,000 nested arrays 9.6 ms (Refused, TooLarge, 100,000 chars); 50,000 nested AllOf 0.1 ms (Refused, TooLarge, 1,500,029 chars); 5 MB string 0.1 ms (Refused, TooLarge, 5,242,880 chars); core alone: fromJson on 30,000 nested arrays 1.4 ms (PolicyDecodeTooDeep), on a 60,000-char role 0.3 ms (decodes); the 60,000-char role through the engine 4.4 ms (Decided) | Command C5 | pass |
| C6 | The worker is an ES module and the page script creates it with `{type:"module"}` | worker chunk `worker-1IMriI2F.js` (196,630 B raw): 0 `importScripts`, 0 static import or export statements (one self-contained module); the page script (inline in `dist/playground/index.html`) holds `new Worker(new URL(\`/_astro/worker-1IMriI2F.js\`,...),{type:\`module\`})` | Command C6 | pass |
| C7 | Zero `securitypolicyviolation` events and zero CSP console messages loading `/playground/` under its CSP and running the default scenario; built page has no inline `<script>` | 0 violation events, 0 CSP console messages, font stylesheet `media` became `all`, 0 inline of 3 script tags in `dist/playground/index.html` (before the exit: 2 inline of 3) | Command C7 | pass |
| C8 | `astro check` reports a planted type error in the `// @ts-check` engine | RED exit 1: `src/playground/engine.js:81:29 - error ts(2322): Type 'string' is not assignable to type 'number'.` (and ts(6133) unused); GREEN after removal exit 0, "0 errors"; caught by `astro check` itself, no config change | Command C8 | pass |

### Re-read against D-02's thresholds

Each figure was read again from its source SUMMARY and set against the threshold D-02 states, instead of trusting the row's own label. Rows here start with "Re-check", so they are not counted among the eight.

| Check | D-02 threshold | Figure read | Holds |
|-------|----------------|-------------|-------|
| Re-check C1 | total JS at most 200,000 B gzip | total 65,170 B (initial 2,055, worker 63,115) | yes, 134,830 B headroom |
| Re-check C2 | median of 5 cold first decisions at most 1,500 ms, unthrottled | 121.0 ms (Run A), 127.4 ms (Run B); 4x throttle 122.2 and 127.5 ms, information only | yes |
| Re-check C3 | a renderable trace and explanation for the editor (Allow) and anonymous (Deny) scenarios | Allow with 3 trace lines and an explanation; Deny with reason "subject lacks role 'editor'" | yes |
| Re-check C4 | core resolves to `packages/core/lib`; no `packages/core/src` path or sourcemap in the bundle; one `effect` copy | `lib/index.js`; 0 `.map`; 0 files naming `packages/core/src`; fingerprint 1 in the worker and 1 in `effect/dist` | yes |
| Re-check C5 | each hostile vector refused within 1,000 ms in Node | max 9.6 ms (re-run 15.4 ms) | yes, see the note below |
| Re-check C6 | an ES module worker made with `{type:"module"}` | 0 `importScripts`, 0 static imports in the worker chunk; page script holds `new Worker(new URL(...),{type:"module"})` | yes |
| Re-check C7 | zero CSP violations loading the page under its CSP | 0 violation events, 0 CSP console messages, 0 inline scripts of 3 script tags | yes |
| Re-check C8 | `astro check` reports a planted type error in the engine | RED exit 1 with ts(2322), GREEN exit 0 | yes |

One nuance on C5, stated so it is not read past. D-14's two nesting vectors (50,000 levels, as arrays and as `allOf`) are 100,000 and 1,500,029 characters long, over the engine's 65,536 code-unit bound (D-12), so they are refused as `TooLarge` before the decode and never reach core's depth guard. That is the designed refusal, within 1,000 ms by orders of magnitude. Core's own guard was timed separately on 30,000 nested arrays (60,000 characters, under the bound) and refused it as `PolicyDecodeTooDeep` in 1.4 ms. Neither path nears the threshold, so the nuance changes no verdict. The `__proto__` and not-JSON vectors of D-14 belong to plan 04's vitest suite and are not part of D-02's C5.

### Re-runs for this verdict (2026-12-05, current `dist/`, rebuilt by plan 02)

| Criterion | Earlier figure | Re-run figure | Command |
|-----------|----------------|---------------|---------|
| Re-run C1 | initial 2,055 B, total 65,170 B, worker 63,115 B | initial 2,055 B, total 65,170 B, worker 63,115 B, 0 inline scripts, no missing chunk, fingerprint `~effect/Layer/MemoMap` | the C1 reader command of `132-01-SUMMARY.md`, from the repo root |
| Re-run C5 | max 9.6 ms | max 15.4 ms (excess key 4.2, nested arrays 15.4, nested `allOf` 0.1, 5 MB 0.1, core on 30,000 nested arrays 1.5, 60,000-character role 10.1 through the engine) | `node /private/tmp/claude-502/s/093317744701/scratchpad/c5.mjs < /dev/null` |
| Re-run C7 (static part) | 0 inline of 3 script tags | CSP meta count 1; `<script` tags in `dist/playground/index.html` 2 by this plan's loose regex, which also counts the external ones, as in plan 02's note | `grep -c` on `apps/website/dist/playground/index.html` |

C2, C3, C4, C6 and C8 were not re-run: C2 and C7's browser run is plan 02's suite and was not repeated for a verdict that reads recorded figures; C3, C4, C6 and C8 depend on a build that plan 02 changed only in an `assetsInlineLimit` option, and the C1 re-run shows the chunk set and sizes unchanged.

## Verdict

spike: pass

## Viewer

not run (spike: pass)

## Fallback drift ledger

not run (spike: pass)

## Accomplishments

- One table of the eight D-02 criteria with a verdict each, and one verdict line that agrees with it.
- The two figures that can be re-measured cheaply, C1 and C5, were measured again on the current build and match.

## Task Commits

1. **Task 1: the spike's verdict, recorded once over all eight criteria** - the `docs(132-03): record the spike verdict` commit that adds this file
2. **Task 2: the build-time viewer** - not run (spike: pass), no commit
3. **Task 3: the fallback re-scope and drift ledger** - not run (spike: pass), no commit

**Plan metadata:** the `docs(132-03)` commit that follows, for STATE.md and ROADMAP.md.

## Files Created/Modified

- `.planning/phases/QD-132-playground-core/132-03-SUMMARY.md` - the table, the verdict and the two not-run sections

## Decisions Made

- Every plan 04 to 10 task asserts the verdict line with `grep -cx 'spike: pass'` on this file, which prints 1.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

- Not measured by this spike, carried over from its two plans: Firefox and WebKit (Chromium only, by decision); the Node 22.12.0 CI leg (measured on Node v26.13.0); a real network for C2 (the preview server is on localhost); Phase 133's worker bundle once CodeMirror joins it (134,830 B of headroom remain).
- C2's 4x CPU throttle does not slow the worker, so that figure is information only, as D-02 and plan 02 state.

## Known Stubs

None added by this plan. Plan 01's stubs (inline default scenario, empty build-time verdict) stand until plans 05 and 06.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Plan 04 can start: the verdict line reads `spike: pass`, the engine is written whole, and the harness runs by `pnpm --filter @qadi/website e2e`.
- No requirement is marked complete here; PLAY-01 to PLAY-05 stay open until the phase's verification.

---
*Phase: QD-132-playground-core*
*Completed: 2026-12-05*
