---
phase: QD-128-verification
plan: 25
subsystem: testing
tags: [benchmark, playwright, chromium, cdp, heap-profile, cpu-profile, devtools, adr]
requires:
  - phase: QD-128-verification
    provides: "The large-feed harness and pnpm bench (128-24); the criteria reader's --measures form (128-23); feed.criteria.json pre-registered with ADR-QD-251 (128-01)"
provides:
  - "ADR-QD-251's Measured section: two runs of three repeats each, every printed line verbatim, a verdict per criterion, the run 1 cause, `Recorded: F4 frame_p95_ms` and `Known gap: F3 heap_growth_ratio`"
  - "128-bench-run.txt: every reader line of both runs, with the load per scope"
  - "The sightings rail (policiesSeen) matches each held policy once: F1 rate_500 and F4 frame misses fixed"
  - "ADR-QD-242's carried known gap closed against ADR-QD-251's measured lines (revision 1.11)"
affects: [128-27 fix wave, 128-35 ADR reconciliation, 128-40 phase verification]
actuals:
  tokens: 58000
  tasks: 3
  commits: 5
plan_head_before: a836e424f067bba5c748b87c6a15085f23a45ea4
plan_head_after: 4cd399afbc33b522458a058c868aebb807cca875
tech-stack:
  added: []
  patterns:
    - "A per-frame derived walk keeps one stand-in object per structural shape (a module-scope const WeakMap), so Effect's equality cache meets stable pairs and the walk compares a held value once"
    - "A heap criterion is diagnosed with the sampling heap profiler (HeapProfiler.startSampling / getSamplingProfile); a full heap snapshot hung after the live phase on Chromium 158"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-25-base.sha
    - .planning/phases/QD-128-verification/128-bench-run.txt
  modified:
    - packages/devtools/src/model/Catalogue.ts
    - packages/devtools/test/model/Catalogue.test.ts
    - spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md
    - spec/decisions/242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md
    - spec/decisions/index.yaml
    - spec/README.md
key-decisions:
  - "Run 1 missed F1 (rate_500 frame p95 33.4 plus a float remainder), F3 (3.7x) and F4 (frame p95 116.7 ms). One cause behind the frame misses and 27.7 of F3's 38 MB was the sightings rail: policiesSeen keyed each per-frame walk by its newest record's policy, so every frame deep-compared every held policy and Effect's equality cache kept each pair. Fixed in Catalogue.ts with a weakly keyed stand-in per matched policy; one source file."
  - "F3 after the fix (1.54, 1.54, 1.93) is the held log, not a leak: the page's 10,000 capacity lets the live phase double the held log, and the heap is flat at capacity (27.35 MB at 30 s, 27.63 MB at 60 s while 15,000 more records pass). Written as `Known gap: F3 heap_growth_ratio` with the retained breakdown; the criterion as pre-registered measured the log's growth, not a leak. No bound, measure or scope changed."
  - "The run 1 F4 miss is written as `Recorded: F4 frame_p95_ms` with its cause (the island's model, fixed) and the profile's remaining per-frame walks; run 2 passes F4 at 50.1 to 66.7 ms, one frame-timer step under the bound in two repeats."
  - "Run 1 and run 2 were each three repeats (owner instruction for a loaded host), recorded as `# run <n> <sha> repeat k of 3` headers with the harness's per-scope load lines."
patterns-established:
  - "A measured run file keeps every reader line under a `# run <n> <sha> repeat k of 3` header, with `# load:` lines per scope"
requirements-completed: []
coverage:
  - id: D1
    description: "The plain page's bench run on the reference host, three repeats, every reader line in 128-bench-run.txt and verbatim in ADR-QD-251's Measured section with the host, versions, run commit and criteria commit"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "Task 1 verify (run file has `# run 1` and F1..F5 lines; ADR has frame_p95_ms; spec-revise --check) and a per-line grep -F of every judged line into the ADR"
        status: pass
    human_judgment: false
  - id: D2
    description: "The sightings rail compares a held policy once: the F1 and F4 frame misses fixed, with a test that fails before the fix and a re-run that passes them"
    requirement: DVVER-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/Catalogue.test.ts#a recompute after one new record compares none of the policies it already matched (202 reads before the fix, under 10 after)"
        status: pass
      - kind: other
        ref: "pnpm --filter @qadi/example-plain-page bench, run 2 three repeats: F1 rate_500 frame p95 16.7/16.7/16.8, F4 50.1/66.7/66.7"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every run 2 miss is explained in ADR-QD-251 (Known gap: F3 heap_growth_ratio), run 1's F4 miss recorded, feed.criteria.json and the F rows unchanged"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "Task 2 verify (criteria file and F rows unchanged since 128-25-base.sha, no unexplained MISS in the last run, devtools and devtools-ui projects 5843 passed, spec-revise --check)"
        status: pass
    human_judgment: false
  - id: D4
    description: "ADR-QD-242's revision points its carried gap at ADR-QD-251's measured lines, the old sentence a blockquote under the correction"
    requirement: DVVER-03
    verification:
      - kind: other
        ref: "Task 3 verify: spec-revise --check, bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0), ADR-QD-242 cites ADR-QD-251"
        status: pass
    human_judgment: false
  - id: D5
    description: "Whether F3's known gap is accepted as the held log by design is the owner's call before the phase closes (ADR-QD-251 section m)"
    verification: []
    human_judgment: true
    rationale: "A known gap of a pre-registered criterion goes to the owner; only a superseding ADR could change the F3 measure"
duration: 69min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 25: The large-feed benchmark's measured run Summary

**Measured the plain page's large-feed bench in three repeats per run. Run 1 missed F1, F3 and F4. The main cause, the sightings rail deep-comparing every held policy on every frame (27.7 MB of equality cache), is fixed, and run 2 passes F1, F2, F4 and F5. F3 is written into ADR-QD-251 as a known gap: what is left is the held log doubling within the page's 10,000 capacity, and the heap is flat at capacity, so it is not a leak.**

## Performance

- **Duration:** 69 min
- **Started:** 2026-12-14T10:42:21Z
- **Completed:** 2026-12-14T11:50:57Z
- **Tasks:** 3
- **Files modified:** 8

## Each criterion

| Criterion | Run 1 (base a836e424f, 3 repeats, load 10 to 31) | Run 2 (fix a3e448c69, 3 repeats, load 42 to 114) | Outcome |
| --------- | ------------------------------------------------ | ------------------------------------------------ | ------- |
| F1 | MISS: rate_500 frame_p95_ms 33.40000000000009 / 33.400000000000546 / 33.40000000000009 (<= 33.4); everything else PASS | PASS: rate_500 frame p95 16.7 / 16.7 / 16.8, rate_50 16.7 / 16.8 / 16.7 | Fixed. Cause: the sightings rail's per-frame structural comparison. Fix commit `a3e448c69`, its test `Catalogue.test.ts` "a recompute after one new record compares none of the policies it already matched", passing re-run line `F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500` |
| F2 | PASS 482 / 300 / 393 ms | PASS 324 / 335 / 344 ms | PASS |
| F3 | MISS 3.73 / 3.72 / 3.78 (<= 1.5) | MISS 1.546 / 1.542 / 1.928 | Fix of the 27.7 MB equality cache; the rest is `Known gap: F3 heap_growth_ratio` in ADR-QD-251 (the held log doubles 5,042 to 10,000 within the page's capacity; flat at capacity: 27.35 MB at 30 s, 27.63 MB at 60 s) |
| F4 | MISS frame_p95_ms 116.6 / 116.7 / 116.7 (<= 66.8); keypress and focus PASS | PASS frame p95 50.1 / 66.7 / 66.7, keypress 70 / 91 / 82 ms | Fixed. `Recorded: F4 frame_p95_ms` in ADR-QD-251 with the run 1 cause and the profile's remaining per-frame walks |
| F5 | PASS 60 / 60, focus kept | PASS 60 / 60, focus kept | PASS |

The development records (never judged): run 2 `dev_rate_500` frame p95 33.4 ms in each repeat, heap ratio 1.53 / 1.52 / 1.50.

## Accomplishments

- The verdict is on record. `128-bench-run.txt` and ADR-QD-251's Measured section hold every reader line of both runs verbatim, with the host (Apple M3 Pro, macOS 26.6.2, Darwin arm64), Node v26.13.0, Chromium 158.0.8127.18, Playwright 1.65.0, the run commits, the criteria file's commit `f606771c7` and the per-scope load average.
- One defect was found by profiling (a sampling heap profile and a CPU profile, both scratch scripts outside the repo) and fixed in one source file. `policiesSeen` keyed each per-frame walk by its newest record's policy, so it deep-compared every held policy on every frame, and Effect's equality cache kept each pair. In the CPU profile it took 2.2 s of the 7.1 s of store updates. In the heap profile it held 27.7 of the 38 MB the live phase left.
- F3 was diagnosed as the held log, not a leak. Baseline page 5.7 MB; the 5,000 backlog adds 6.0 MB (about 1.2 KB per record); after the live phase the heap is 21.4 to 23.5 MB with 10,000 held. It is flat at capacity, with about 2.2 KB per held live record. Breakdown of what the live phase left: decoded records about 31%, the Changes tab's entry-key strings about 23%, record pairing about 15%, the index maps and sets about 20%.
- ADR-QD-242's carried gap is closed. Its revision 1.11 points at ADR-QD-251's lines and states that the rate_500 frame p95, which sat on its bound in the spike, missed in run 1 and passes at one frame in run 2.

## Task Commits

1. **Task 1: the measured run and ADR-QD-251's Measured section** - `8b5d04c8a` (docs)
2. **Task 2: each miss fixed or written as a known gap** - `a3e448c69` (fix, the rail and its test), `ae2881b51` (docs, run 2 and the known gap), `7b7698d28` (fix, the test's type error found by `pnpm typecheck`)
3. **Task 3: ADR-QD-242's revision** - `4cd399afb` (docs)

## Files Created/Modified

- `packages/devtools/src/model/Catalogue.ts` - `standIns` (module-scope const WeakMap) and a two-pass `policiesSeen`: resolve keys oldest first, then group by identity newest first
- `packages/devtools/test/model/Catalogue.test.ts` - the read-counting test (fails at 202 reads before the fix)
- `spec/decisions/251-…benchmark.md` - Measured section (runs 1 and 2, the cause, Recorded F4, Known gap F3); Amendments item marked done; Rev 1.2 to 1.4
- `spec/decisions/242-…package.md` - the carried gap judged in ADR-QD-251 (blockquote kept); Status cell; Rev 1.11
- `spec/decisions/index.yaml` - ADR-QD-242's status matches its Status cell
- `spec/README.md` - CCR-QD-608 (role `ccr-measured`), opened and extended twice; Rev 1.691 to 1.693
- `.planning/phases/QD-128-verification/128-25-base.sha`, `128-bench-run.txt`

## Decisions Made

See `key-decisions`. The F3 known gap needs the owner's decision before the phase closes (ADR-QD-251 section m). The measure as pre-registered conflates the held log's doubling with a leak. Only a superseding record could change it, and this plan changed no bound, measure or scope.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The sightings rail deep-compared every held policy on every frame**
- **Found during:** Task 2 (F1, F3, F4 misses)
- **Issue:** `policiesSeen` grouped by `MutableHashMap`, whose first key was the newest record's policy, which is new every frame. Every held policy was compared again on every frame, and Effect's equality cache kept every pair: quadratic work and memory over the held log.
- **Fix:** a weakly keyed stand-in per matched policy. New records are resolved oldest first against earlier keys, then grouped by identity newest first. Ordering and grouping are unchanged.
- **Files modified:** `packages/devtools/src/model/Catalogue.ts`, `packages/devtools/test/model/Catalogue.test.ts`
- **Verification:** the new test fails before the fix (202 reads) and passes after. The devtools and devtools-ui projects pass (5843 tests). The run 2 bench passes F1 and F4. `node scripts/surface-diff.mjs compare` against `128-surface-base.json` prints "equal".
- **Committed in:** `a3e448c69`

**2. [Rule 1 - Bug] The new test read `.permission` off a value typed `Policy`**
- **Found during:** the final `pnpm typecheck`
- **Fix:** the getter returns the field's value, read through its property descriptor. RED re-confirmed against the base `Catalogue.ts` (202 reads), then restored.
- **Committed in:** `7b7698d28`

**3. [Owner instruction] Three repeats per run instead of one**
- The plan said one run. The orchestrator's brief required at least three repeats per judged run on the loaded host. Each repeat is kept under its own `# run <n> <sha> repeat k of 3` header, and the Task 2 check reads the last one.

**Total deviations:** 2 auto-fixed (Rule 1), 1 owner-directed.
**Impact on plan:** The fix is in one source file, with no design change and no public signature change (surface equal).

## Issues Encountered

- A full heap snapshot (`HeapProfiler.takeHeapSnapshot`) hung with no chunk every time it was taken after the live phase on Chromium 158 headless. Before the live phase it worked. The sampling heap profiler (`HeapProfiler.startSampling` / `getSamplingProfile`) gave the retained-by-allocation-site breakdown instead.
- The harness's F3 reads 1.54 in two repeats and 1.93 in one. The scratch runs read a steady 11.7 MB backlog heap and a 21.4 to 23.5 MB post-run heap (1.8 to 2.0). The two lower harness readings are not explained, and the ADR says so. Every reading is above the bound.

## For later plans

- **Owner, before the phase closes:** `Known gap: F3 heap_growth_ratio` (ADR-QD-251 Measured). Accepting it, or a superseding ADR for a leak measure at capacity, is the owner's decision.
- **Fix wave / 128-27 (optional):** these per-frame walks over every held entry remain under the 4x throttle: `state/ChangesSession.ts` `stampAll` (about 13% of the main thread, an entry-key string per held entry, run twice per update), the selection's `setTimeline` with the log filter's per-entry haystack (about 11%), record pairing (about 7%) and the grid's focus fallback set (about 3%). F4 now sits at 66.7 against 66.8 in two of three repeats, one timer step under its bound.
- **Plan 35 (ADR reconciliation):** ADR-QD-242 is Rev 1.11 and ADR-QD-251 is Rev 1.4. CCR-QD-608 is the `ccr-measured` row.
- Plain page check time was not run by this plan (no e2e change).

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for 128-26. DVVER-03's benchmark has a recorded verdict: F1, F2, F4 and F5 pass on the fix, and F3 is a known gap that goes to the owner.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-128-verification/128-25-base.sha`, `128-bench-run.txt`
- FOUND commits: `8b5d04c8a`, `a3e448c69`, `ae2881b51`, `7b7698d28`, `4cd399afb` (all ancestors of HEAD)
- `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0 (114 files); `node scripts/check-house-style.mjs` clean; `node scripts/check-dod-table.mjs` 34 steps match; `bash spec/scripts/verify-traceability.sh --strict` PASS 21 FAIL 0; `node scripts/spec-revise.mjs --check` passes; `git diff 128-25-base.sha -- examples/plain-page/bench/feed.criteria.json` empty

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
