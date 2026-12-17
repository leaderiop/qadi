---
phase: QD-128-verification
plan: 06
subsystem: testing
tags: [playwright, sse, plain-page, fixture, e2e]

requires:
  - phase: 128-05
    provides: the plain page's development build on 3232 and its Playwright project
provides:
  - "examples/plain-page/fixture/Backlog.ts: parseFixture, backlogRecords, backlogFrames, evaluationIdOf, fixtureValue"
  - "the preview's /api/__decisions serves a cookie-chosen deterministic backlog through the real wire encoding"
  - "examples/plain-page/e2e/support/Fixture.ts: test (backlog, seed options; automatic ns), expect, rowsFor, evaluationIdOf"
  - "the plain page mounts with capacity 10_000"
affects: [128-07, 128-08, journeys, bench, plain-page]

actuals:
  tokens: 5300
  tasks: 3
  commits: 3
plan_head_before: fa498076d6768b03cfb59587d0a3525758253b98
plan_head_after: 6117162da5210ef214ac0cd5bb7e7a209cc6eb3e

tech-stack:
  added: []
  patterns:
    - "A journey imports test and expect from e2e/support/Fixture.ts; test.use({ backlog }) chooses its backlog"
    - "A held-open stream is read from the page with fetch and a reader until synced, never with page.request"

key-files:
  created:
    - examples/plain-page/fixture/Backlog.ts
    - examples/plain-page/e2e/support/Fixture.ts
    - examples/plain-page/e2e/journeys/backlog.spec.ts
    - .planning/phases/QD-128-verification/128-06-base.sha
  modified:
    - examples/plain-page/vite.config.ts
    - examples/plain-page/src/main.ts
    - examples/plain-page/tsconfig.json
    - examples/plain-page/e2e/journeys/build.spec.ts

key-decisions:
  - "The fixture's synced frame counts the backlog frames sent (decisions plus obligation records), as encodeDecisionStream counts them, not the decision count n"
  - "Backlog times are 50*i+45, so no backlog record shares a time with the page's 42 and the log's order never depends on which source arrived first"
  - "A copy record (i % 10 === 1) repeats the previous evaluation's subject and verdict and draws nothing, so record i is the same whatever the backlog size"

patterns-established:
  - "Cookie grammar ns:<[a-z0-9-]{1,32}>|backlog:<0..10000>|seed:<int>; anything else is the route's base answer"

requirements-completed: [DVVER-01]

coverage:
  - id: D1
    description: "A 5,000-record backlog over the real stream loads as exactly 5,043 in aria-rowcount in both builds"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/backlog.spec.ts#5,000 records load as 5,042 rows, the ends are the generator's records 0 and 4,999, and a second load shows the same"
        status: pass
    human_judgment: false
  - id: D2
    description: "The backlog is deterministic and namespaced per test: the ends are records 0 and 4,999 of the test's namespace, the same on a second load"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/backlog.spec.ts#5,000 records load as 5,042 rows, the ends are the generator's records 0 and 4,999, and a second load shows the same"
        status: pass
    human_judgment: false
  - id: D3
    description: "Without the cookie and with a malformed value the route answers the base text and headers byte for byte; every existing spec passes in both projects"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/backlog.spec.ts#the route's raw answer"
        status: pass
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page exec playwright test (60 passed)"
        status: pass
    human_judgment: false

duration: 5min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 06: The namespaced 5,000-record backlog over the real stream Summary

**The plain page's preview serves a cookie-chosen, seeded 5,000-record backlog through `encodeStoredRecordString` and `effect/encoding/Sse`, and a namespaced Playwright fixture gives every journey its own rows: 5,043 in `aria-rowcount` in both builds.**

## Performance

- **Duration:** about 5 min of execution (after reading)
- **Started:** 2026-12-14T02:43:30Z
- **Completed:** 2026-12-14T02:48:27Z
- **Tasks:** 3
- **Files modified:** 8 (4 created, 4 modified)

## Accomplishments

- `fixture/Backlog.ts`: a closed cookie grammar (`ns:<ns>|backlog:<n>|seed:<s>`, namespace `[a-z0-9-]{1,32}`, backlog at most 10,000, a safe-integer seed), a mulberry32 generator in the backlog benchmark's shape built from `@qadi/core`'s public constructors, and the frames written as `sseText` writes them (`backlog` event, `<epoch>.<seq>` ids, then `synced`).
- The decisions route serves the cookie's backlog and otherwise the base answer, unchanged; `src/main.ts` mounts with `capacity: 10_000`.
- `e2e/support/Fixture.ts`: `test.extend` with `backlog` (5,000) and `seed` (7) options and an automatic `ns` (`t-` plus eight hex digits of the SHA-256 of `testInfo.testId`) that sets the cookie before the page loads.
- `journeys/backlog.spec.ts`: 5,042 rows in both builds, the oldest and newest rows are the generator's records 0 and 4,999 of the test's namespace, a second page shows the same ids, an empty backlog gives 43, and the raw answer with no cookie, `ns:BAD` and `backlog:abc` is the base text and headers byte for byte (with a positive control).

## Task Commits

1. **Task 1: One backlog end to end** - `902371684` (feat)
2. **Task 2: The namespaced fixture and determinism in a browser** - `c748f7ca8` (test)
3. **Task 3: The no-cookie and malformed answers unchanged, every spec green** - `6117162da` (test)

## Files Created/Modified

- `examples/plain-page/fixture/Backlog.ts` - parse, generate and frame the backlog
- `examples/plain-page/vite.config.ts` - the decisions route's cookie branch
- `examples/plain-page/src/main.ts` - `capacity: 10_000`
- `examples/plain-page/tsconfig.json` - `fixture` in `include`
- `examples/plain-page/e2e/support/Fixture.ts` - the namespaced `test`
- `examples/plain-page/e2e/journeys/backlog.spec.ts` - the backlog journey and the raw-answer cases
- `examples/plain-page/e2e/journeys/build.spec.ts` - takes the fixture's `test` with `backlog: 0`
- `.planning/phases/QD-128-verification/128-06-base.sha` - the plan's base commit

## Decisions Made

- The `synced` frame counts the frames sent, decisions and obligation records together (a 3-decision backlog sends `{"backlog":4}`), because `encodeDecisionStream` counts "the backlog frames actually sent" and the reader does not read the count (ARCH-28). See the deviation below.
- Backlog `at` is `50 * i + 45`: no backlog time equals any of the page's 42 (1,000 to 1,039, 2,000, 2,001), so `sinkRecordOrder` never ties across the two sources and the oldest and newest rows are always records 0 and the last.
- A copy record repeats the previous evaluation's subject and verdict and draws nothing from the generator, so draws are sequential and record `i` does not depend on the backlog's size.
- `evaluationIdOf` lives once, in `fixture/Backlog.ts`, and `Fixture.ts` re-exports it.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The `synced` count is the frames sent, not the decision count `n`**
- **Found during:** Task 1
- **Issue:** The plan's first truth gives `synced` the data `{"backlog":n}` while the backlog also carries one obligation record per fifty decisions. The real route's `encodeDecisionStream` writes the count of backlog frames actually sent, so `{"backlog":n}` would be a wire the real route never produces.
- **Fix:** `backlogFrames` writes `{"backlog": <frames sent>}` (5,100 for a 5,000 backlog; 4 for 3). The count is not read by the dock (ARCH-28), so no row count changes. The no-cookie and `backlog:0` answers are still exactly `event: synced\ndata: {"backlog":0}\n\n`.
- **Files modified:** examples/plain-page/fixture/Backlog.ts
- **Verification:** the raw-answer control in `backlog.spec.ts` pins `{"backlog":4}` for a 3-decision backlog
- **Committed in:** 902371684

**2. [Rule 2 - Plan truth] `build.spec.ts` imports `test` from the fixture**
- **Found during:** Task 2
- **Issue:** The truth "every journey imports `test` from it" covers the existing `journeys/build.spec.ts`.
- **Fix:** It imports `test` and `expect` from `support/Fixture.ts` with `test.use({ backlog: 0 })`, whose answer is byte-identical to the base. Plan-directed update of a test written in this phase (created in `cbf8995ca`, plan 128-05): imports only, no expectation changed.
- **Files modified:** examples/plain-page/e2e/journeys/build.spec.ts
- **Committed in:** c748f7ca8

**3. [Rule 3 - Blocking] The raw answer is read with `fetch` in the page, not `page.request`**
- **Found during:** Task 3
- **Issue:** The route holds its stream open, so `page.request` (which reads the whole body) never returns.
- **Fix:** `rawAnswer` reads the body through a stream reader in the page until the `synced` frame, under a two-second abort, then lets it go. The cookies are the context's, as the plan intends.
- **Committed in:** 6117162da

---

**Total deviations:** 3 auto-fixed (1 bug, 1 plan truth, 1 blocking)
**Impact on plan:** The wire is the real route's; no scope added.

## Issues Encountered

None. The 5,000 backlog loads in under a second per project on this host.

## Verification

- `pnpm --filter @qadi/example-plain-page typecheck`, `build`, `build:dev`: pass
- `pnpm --filter @qadi/example-plain-page exec playwright test`: 60 passed (production and development)
- `node scripts/check-bundle-sentinel.mjs examples/plain-page/dist` and `--development examples/plain-page/dist-dev`: pass
- `node scripts/check-house-style.mjs`: clean
- `pnpm typecheck` and `pnpm test:tstyche` (whole repo): exit 0
- No spec outside `journeys/` and `support/` changed since `128-06-base.sha` (the plan's diff check prints nothing)

## Notes for later plans

- Journeys import `test`, `expect`, `rowsFor`, `evaluationIdOf` from `e2e/support/Fixture.ts`. The default backlog is 5,000, so a journey that does not need it should say `test.use({ backlog: 0 })`.
- A backlog's `synced` count is frames sent: `backlog + ceil(backlog / 50)`.
- The grid's oldest row is reached with focus on the roving row and `Control+Home`; the newest with `Control+End` (see `endIds` in `backlog.spec.ts`).
- The fixture serves only a backlog; the bench's live `message` phase (PATTERNS item 5) is not built here.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

Ready for 128-07.

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*

## Self-Check: PASSED
