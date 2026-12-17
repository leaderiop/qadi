---
phase: QD-128-verification
plan: 24
subsystem: testing
tags: [benchmark, playwright, chromium, cdp, devtools-ui, plain-page]

requires:
  - phase: QD-128-verification
    provides: "feed.criteria.json committed before the harness (128-01); the criteria reader's --measures form (128-23)"
provides:
  - "The qadi-bench cookie on the plain page's decisions route: backlog, synced, then live message frames at a rate, started by POST /api/__bench-live"
  - "playwright.bench.config.ts and bench/feed.measure.ts: every feed.criteria.json scope measured in Chromium, production and development"
  - "pnpm bench (root) and the example's bench script, judged by scripts/bench/criteria.mjs --measures"
affects: [128-35 ADR reconciliation, 128-27 fix wave, 128-40 phase verification]

actuals:
  tokens: 9500
  tasks: 3
  commits: 3
plan_head_before: d941d9b5f83e3456312e8e299bd12ddaeae4f244
plan_head_after: 4a0ca17ddda4d63512bf153971647e8c5e641ff3

tech-stack:
  added: []
  patterns:
    - "A browser harness writes { <scope>: { <measure>: value } } run files the pre-registered reader judges"
    - "The live phase of a served feed waits for the harness's go, so a throttled page is measured under the traffic"

key-files:
  created:
    - examples/plain-page/bench/feed.measure.ts
    - examples/plain-page/playwright.bench.config.ts
    - .planning/phases/QD-128-verification/128-24-base.sha
  modified:
    - examples/plain-page/fixture/Backlog.ts
    - examples/plain-page/vite.config.ts
    - examples/plain-page/package.json
    - examples/plain-page/.gitignore
    - examples/plain-page/tsconfig.json
    - package.json

key-decisions:
  - "The bench feed's live phase starts on POST /api/__bench-live (sent once the backlog is drawn and a row focused), because a live phase clocked from the request ran out while a 4x-throttled page was still drawing its backlog (8,782 of 10,042 rows already in at the first focus), so the presses were measured with no traffic"
  - "A focused row is named by its record (env and evaluation id), not by aria-rowindex, because the log's 10,000 capacity evicts 42 rows during a 500 records/s run and shifts every index; the presses start 200 rows down from the oldest so the evicted rows never include the focused one"
  - "The run window ends at the last press or the last paint; the wait for a press that never paints is not sampled, so idle frames cannot pull the p95 down"
  - "Measured misses are findings, never retuned bounds: F3 heap_growth_ratio about 3.9 against 1.5 and F4 frame_p95_ms 100 against 66.8, both reproduced in three production runs at load 30 to 150"

patterns-established:
  - "Bench harness: one Playwright test per scope, a fresh page each, results merged into one run file per build in afterAll"

requirements-completed: [DVVER-03]

coverage:
  - id: D1
    description: "The qadi-bench cookie streams a deterministic backlog, synced, then live message frames at the rate for the seconds; the no-cookie answer is byte-identical"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "curl of /api/__decisions twice with qadi-bench=backlog:100|rate:50|seconds:2|seed:7: 102 backlog frames, synced, 102 live frames (ids 1.103 to 1.204), the two bodies identical"
        status: pass
      - kind: other
        ref: "node script comparing the base commit's backlogFrames(backlogRecords(f)) with this plan's for backlogs 5,000, 0 and 123: identical strings; parseBench refuses each out-of-range field"
        status: pass
    human_judgment: false
  - id: D2
    description: "The harness measures every production and development scope of feed.criteria.json in Chromium and the reader decides (exit 0 or 1, never 2)"
    requirement: DVVER-03
    verification:
      - kind: automated_ui
        ref: "QADI_BENCH_BUILD=production|development pnpm exec playwright test -c playwright.bench.config.ts, then node ../../scripts/bench/criteria.mjs --measures bench/feed.criteria.json bench/results/production.json bench/results/development.json (exit 1: two judged misses)"
        status: pass
    human_judgment: false
  - id: D3
    description: "pnpm bench runs vitest bench --run --maxWorkers=6 then the example's bench; pnpm check keeps its 20 steps and no bench; bench/results/ is ignored"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "Task 3 verify: example typecheck, root bench string, check step count 20, git check-ignore bench/results/production.json"
        status: pass
      - kind: automated_ui
        ref: "pnpm --filter @qadi/example-plain-page bench (2 min 8 s, exit 1 from the two misses)"
        status: pass
    human_judgment: false

duration: 29min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 24: The large-feed benchmark harness Summary

**A Playwright harness on 3233 that streams the plain page a real 5,000-record backlog plus a live 50 or 500 records/s feed through the wire encoding, measures ADR-QD-242's frame, keypress-to-paint, long-task, row-count, focus, open-to-interactive and heap measures in both builds, and hands them to the pre-registered reader under `pnpm bench`.**

## Performance

- **Duration:** 29 min
- **Started:** 2026-12-14T10:10:44Z
- **Completed:** 2026-12-14T10:39:29Z
- **Tasks:** 3
- **Files modified:** 9

## Accomplishments

- `fixture/Backlog.ts`: `parseBench` reads `qadi-bench=backlog:<n>|rate:<r>|seconds:<s>|seed:<k>` (a closed grammar: backlog 0 to 10,000, rate 1 to 1,000, seconds 1 to 60, an integer seed); `streamBench` writes the backlog and `synced`, then, once started, decision `backlog + k` at `k / rate` seconds as `message` frames with continuing cursors. The route clears the timer when the response closes (T-128-33).
- `playwright.bench.config.ts`: one worker, Chromium headless, `retries: 0` at the top level only, `vite preview --outDir <dist|dist-dev> --port 3233 --strictPort` on 127.0.0.1, a 300 s timeout per scope. It refuses an unset or unknown `QADI_BENCH_BUILD`.
- `bench/feed.measure.ts`: an init-script sampler (one rAF loop: frame delta, `[role="row"]` in every open root, the focused row; a `longtask` observer; keypress-to-paint to the end of the frame by `MessageChannel`), 60 scroll steps of 2,000 px and 60 ArrowDowns 80 ms apart, open-to-interactive from the chord's keydown, and the heap through CDP after a forced collection. It also checks that the inputs of all five criteria in `feed.criteria.json` match its own.
- `pnpm bench` = `vitest bench --run --maxWorkers=6 && pnpm --filter @qadi/example-plain-page bench`; `pnpm check` and `check:pr` are unchanged.

## The measurement (production, judged; three runs, the last shown)

Host load average (1 min) during the final run: 150 to 95 for production, 75 to 64 for development. The earlier runs were at 45 to 30 and 34 to 19.

| Criterion | Measure | Value | Bound | Verdict | Scope |
| --------- | ------- | ----- | ----- | ------- | ----- |
| F1 | frame_p95_ms | 16.8 | <= 33.4 | PASS | rate_50 |
| F1 | keypress_to_paint_p95_ms | 39.9 | <= 100 | PASS | rate_50 |
| F1 | longest_task_ms | 138 | <= 200 | PASS | rate_50 |
| F1 | max_row_elements | 24 | <= 100 | PASS | rate_50 |
| F1 | focus_kept | true | == true | PASS | rate_50 |
| F1 | frame_p95_ms | 33.3 | <= 33.4 | PASS | rate_500 |
| F1 | keypress_to_paint_p95_ms | 53.8 | <= 100 | PASS | rate_500 |
| F1 | longest_task_ms | 71 | <= 200 | PASS | rate_500 |
| F1 | max_row_elements | 24 | <= 100 | PASS | rate_500 |
| F1 | focus_kept | true | == true | PASS | rate_500 |
| F2 | open_to_interactive_ms | 386.6 | <= 1000 | PASS | backlog_5000 |
| F3 | heap_growth_ratio | 3.90 | <= 1.5 | **MISS** | rate_500 |
| F4 | frame_p95_ms | 100 | <= 66.8 | **MISS** | cpu_4x_rate_50 |
| F4 | keypress_to_paint_p95_ms | 116 | <= 200 | PASS | cpu_4x_rate_50 |
| F4 | focus_kept | true | == true | PASS | cpu_4x_rate_50 |
| F5 | presses_painted | 60 | == 60 | PASS | cpu_4x_rate_500 |
| F5 | focus_kept | true | == true | PASS | cpu_4x_rate_500 |

The reader exits 1. Both misses showed up in every run after the live-phase fix: F3 at 3.87, 3.89 and 3.90, and F4's frame p95 at 100 ms each time. In absolute terms the heap went from 13.0 MB after the backlog to 51.5 MB after the live phase, and a second forced collection did not change that. So about 38 MB is retained for the ~4,958 live records the log kept, about 7.7 KB per live record, while the 5,042 backlog records live in the first 13 MB. That points at something the live path keeps per record. These are findings for the dock, not bounds to retune (D-18). The rate_500 frame p95 sits on its bound (33.3 to 33.4), as ADR-QD-242 recorded for the spike. Recorded, not judged: cpu_4x_rate_500 frame p95 150 ms and keypress p95 23 ms. In development: dev_backlog_5000 open 232 ms; dev_rate_50 frame 33.3, keypress 42.3, longest task 101, rows 24, focus kept; dev_rate_500 frame 33.4, keypress 60.2, longest task 69, rows 24, focus kept, heap ratio 3.65.

## Task Commits

1. **Task 1: tracer, the bench cookie and rate_50 end to end on 3233** - `a27bd7375` (feat)
2. **Task 2: every scope, both builds** - `0c80d471b` (feat)
3. **Task 3: `pnpm bench`, run files ignored, harness type-checked** - `4a0ca17dd` (chore)

## Files Created/Modified

- `examples/plain-page/bench/feed.measure.ts` - the browser harness
- `examples/plain-page/playwright.bench.config.ts` - its Playwright config on 3233
- `examples/plain-page/fixture/Backlog.ts` - `parseBench`, `benchValue`, `streamBench`; records grouped per decision; one frame writer shared by backlog and live frames
- `examples/plain-page/vite.config.ts` - the bench branch on `/api/__decisions` and the `POST /api/__bench-live` go
- `examples/plain-page/package.json` - `bench`
- `examples/plain-page/.gitignore` - `bench/results/`
- `examples/plain-page/tsconfig.json` - `bench` in `include`
- `package.json` - root `bench`
- `.planning/phases/QD-128-verification/128-24-base.sha` - the plan's base commit

## Decisions Made

See `key-decisions`. In short: live traffic starts on the harness's go, a row is identified by its record rather than its index, and the run window stops at the last press or paint.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The live phase ran out before a throttled run began**
- **Found during:** Task 2
- **Issue:** The live phase was clocked from the stream request. Under the 4x throttle the page was still drawing its backlog when most of the 10 s had gone (8,782 rows in at the first focus). So cpu_4x_rate_500's presses ran with no traffic, and the oldest row, focused by Control+Home, was evicted at the log's capacity. Every press read as lost.
- **Fix:** `streamBench` now returns `{ start, stop }`. The route keeps each open feed's `start` in a set, and `POST /api/__bench-live` (answered only under the bench cookie) starts them. The harness posts it after the backlog is drawn, the heap baseline is taken and a row is focused.
- **Files modified:** `fixture/Backlog.ts`, `vite.config.ts`, `bench/feed.measure.ts` (Task 2's `<files>` named only the harness and config)
- **Verification:** cpu_4x_rate_500 now runs under traffic: 60 of 60 presses painted, focus kept, frame p95 133 to 150 ms
- **Committed in:** `0c80d471b`

**2. [Rule 1 - Bug] Eviction read as a press painting, and focus started on a row the capacity evicts**
- **Found during:** Task 2
- **Issue:** At 500 records/s the 10,000-record log drops 42 rows, which shifts every `aria-rowindex` (the focused row went from 262 to 220). An index-keyed sampler would count that shift as a paint. The plan's oldest row is also one of the rows that gets evicted.
- **Fix:** A row is named by its env and id cells. The presses start at the first row at or past 200, reached by PageDown from Control+Home.
- **Files modified:** `bench/feed.measure.ts`
- **Committed in:** `0c80d471b`

**3. [Rule 1 - Bug] Idle frames diluted the run's p95**
- **Found during:** Task 2
- **Issue:** Up to 30 s of waiting on presses that never painted was sampled as part of the run, so the frame p95 fell to 16.8 ms.
- **Fix:** The run ends at the later of the last press and the last paint. Frames, the row maximum, focus and long tasks are read inside that window.
- **Committed in:** `0c80d471b`

---

**Total deviations:** 3 auto-fixed (3 Rule 1). **Impact on plan:** each one stops the harness from measuring something other than what F1 to F5 define. No bound, criterion or scope changed, and `feed.criteria.json` has no diff since the base (`git diff 128-24-base.sha -- feed.criteria.json` is empty).

## Issues Encountered

- Debug runs filtered with `-g` overwrite `bench/results/<build>.json` with only the scopes they ran, because `afterAll` writes what was measured. A filtered run is a partial run, and the reader reports its missing scopes as misses.
- In the plain-page suite run for the wall-time report, J-LOG's development test hit its 60 s timeout once at load 90 to 99 and passed alone right after (22 s and 24 s, both projects). This is the known load flake that plan 27 splits (carry note 128-20). The suite was otherwise 133 passed. Wall time for the check minus browser install: 301 s at load 44 rising to 99, over the 240 s budget on a host at twice its usual load. Plans 20 and 27 own the time budget.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: endpoint | examples/plain-page/vite.config.ts | `POST /api/__bench-live` on the example preview (127.0.0.1 only, never packed). It answers 204 only under a valid `qadi-bench` cookie and only starts feeds already streaming to that server. |

## Next Phase Readiness

- Plan 35 (ADR reconciliation): ADR-QD-251 §l still gives the root `bench` as `vitest bench --run && …`. The script now carries `--maxWorkers=6`, and the harness has the `/api/__bench-live` go. The ADR text should say both.
- The verifier and the dock's owners: F3 (heap growth about 3.9x, about 7.7 KB retained per live record) and F4 (throttled frame p95 100 ms) are open misses that belong to the dock.
- Plan 40: `pnpm --filter @qadi/example-plain-page bench` takes about 2 min. It needs ports 3233 and the root `pnpm build` first.

## Self-Check: PASSED

- FOUND: examples/plain-page/bench/feed.measure.ts, examples/plain-page/playwright.bench.config.ts, .planning/phases/QD-128-verification/128-24-base.sha
- FOUND commits: a27bd7375, 0c80d471b, 4a0ca17dd
- Acceptance: the feed.criteria.json commit is an ancestor of a27bd7375; `git diff <base> -- feed.criteria.json` prints nothing; both run files hold every scope of their build
- Plan verification: both harness runs complete, the reader exits 1 (never 2), `pnpm bench` is wired, `pnpm check` still has 20 steps and no bench; `pnpm typecheck` 0, `pnpm test:tstyche` 0 (648 passed), `pnpm lint` 0

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
