---
phase: QD-127-beyond-the-browser
plan: 28
subsystem: cli-mcp
tags: [mcp, call-bounds, rate-limiter, semaphore, timeout, call-log, bounds, effect-persistence]
status: complete

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 27: the DevWrites toolkit layer and DraftOverlay; plans 21-26: the seven read handlers, ToolRefusal, mcpStderr and the McpSession harness"
provides:
  - "boundedCall(bounds)(tool, params, handler): every handler of both toolkits runs under a rate token (60 a minute, fixed window), a permit (4 at once) and a 10 second deadline, and writes one stderr line (tool, durationMillis, outcome tag, argumentLengths)"
  - "TimedOut { afterMillis } and RateLimited { perMinute } as members of ToolRefusal, so a client decodes them as it decodes every other tool refusal"
  - "CALL_DEADLINE_MILLIS, CALL_RATE_PER_MINUTE, CALL_CONCURRENCY and BACKLOG_DEFAULT in Bounds.ts; Bounds.test.ts pins every exported constant by name and value, asserts no other is exported and that each has a doc comment"
  - "mcp/CallBounds.ts held at the mutation floor (100 on a scoped run)"
affects: [127-29, 127-35, 127-36]

requirements-completed: [DVMCP-01, DVMCP-02]

actuals:
  tokens: 6600
  tasks: 3
  commits: 3
plan_head_before: 7685b09a0881c71f27a1943f63daabf800c07914
plan_head_after: a935bf0c4998b5ada5bb778aa21f1f1811a5e9f3
commits: 3

tech-stack:
  added: []
  patterns:
    - "one CallBounds per toolkit layer (RateLimiter over layerStoreMemory, a Semaphore), built inside the toLayer effect and shared by all handlers of that layer, so the rate and the cap are the server's and not a tool's"
    - "a rate token is consumed before a permit is taken, so a flood is refused before it queues, and only the handler runs under the deadline"
    - "a bypass is proved by exhausting the one rate through one tool and finding every other tool of the toolkit answer RateLimited"

key-files:
  created:
    - packages/cli/src/mcp/CallBounds.ts
    - packages/cli/test/mcp/CallBounds.test.ts
  modified:
    - packages/cli/src/Bounds.ts
    - packages/cli/src/Tail.ts
    - packages/cli/src/mcp/Answers.ts
    - packages/cli/src/mcp/Drafts.ts
    - packages/cli/src/mcp/Toolkits.ts
    - packages/cli/test/Bounds.test.ts
    - stryker.cli.mjs
    - scripts/check-mutation-files.mjs

key-decisions:
  - "The deadline, rate and cap are CLI constants in Bounds.ts, not a ModelBounds row (the flagged assumption, as for the draft bounds of plan 27)"
  - "boundedCall is curried over the bounds, boundedCall(bounds)(tool, params, handler), because a Toolkit handler's requirements must be empty, so the bounds are closed over where the toolkit layer is built rather than read from the environment per call"
  - "The rate token is consumed first, the permit second, the deadline covers the handler alone: a flood is refused before it queues, and a call waiting for a permit is not timed out for being queued"
  - "A fixed window, not a token bucket: sixty calls a minute means a minute's count, and a bucket would refill one a second, which the 61st-call case could not tell apart; a half-minute-later case pins it"
  - "A limiter that cannot count answers RateLimited (a bound that fails open is no bound); the memory store cannot fail, so the branch is one mapError with no second arm"
  - "The log line names the outcome by the failure's _tag, Defect for a die, and each argument by its length (a string's length, any other value's JSON length); a call with no arguments says none"

patterns-established:
  - "A tool plan registers its handler through the shared bounded wrapper in readHandlers or draftHandlers, with its name from the closed ToolName"
---

# Phase 127 Plan 28: MCP call bounds Summary

**Every MCP tool call, read and draft, now runs through `boundedCall`: a fixed-window rate of 60 a minute over `effect/persistence/RateLimiter`'s memory store, a `Semaphore` of 4, a 10 second deadline answering `TimedOut`, and one stderr line carrying only the tool, duration, outcome tag and argument lengths.**

## Performance

- **Duration:** about 15 min
- **Started:** 2026-12-13T03:40:00Z (approx.)
- **Completed:** 2026-12-13T03:51:00Z (approx.)
- **Tasks:** 3
- **Files modified:** 10 (2 created)

## Accomplishments

- `boundedCall` wraps all ten handlers (the seven read tools and the three draft tools) where the two toolkit layers are built. Both layers build one `CallBounds` each, so under `--dev-writes` the read and the draft tools share one rate and one cap.
- A call over the rate is answered `RateLimited { perMinute }` and never run; a handler over the deadline is interrupted and answered `TimedOut { afterMillis }`. Both are members of `ToolRefusal`, so they reach the client as the same `isError` result with a JSON text every other refusal has.
- The call log writes through `mcpStderr` (Warning level, since that logger's minimum is `Warn`): `tool`, `durationMillis` from `Effect.timed`, `outcome` and `argumentLengths`. A `list_decisions` call with a `text` argument is proved through the real command line (`mcpSession`) to log its name, a duration and `Success`, and none of the argument's text or of the record's content, with stdout carrying only JSON-RPC.
- `Bounds.test.ts` pins all 23 exported constants by name and value, fails on a 24th, and fails on a constant with no doc comment. `qadi tail`'s inline `--backlog` default became `BACKLOG_DEFAULT`.
- `mcp/CallBounds.ts` joins `stryker.cli.mjs` (`mutate`, `perFileFloor`) and `EXPECTED_FLOOR`; a scoped Stryker run scored it 100 (34 detected, 0 undetected) after a first run at 84.44 led to a fixed-window assertion, an `object`-typed parameter and no optional chain.

## Task Commits

1. **Task 1 (tracer): one bounded call end to end** - `ba4984e3c` (feat). The tracer's `<verify>` (the `CallBounds` test and `tsc -b packages/cli`) was re-run after the commit and passed before Task 2 began.
2. **Task 2: the deadline, the rate and the concurrency cap under `TestClock`** - `9234e5a50` (test)
3. **Task 3: every CLI bound pinned, and the mutation scope** - `a935bf0c4` (feat)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified

- `packages/cli/src/mcp/CallBounds.ts` - `CallBounds`, `CallBoundsLive`, curried `boundedCall`, the log line
- `packages/cli/src/mcp/Answers.ts` - `TimedOut`, `RateLimited` joined to `ToolRefusal`
- `packages/cli/src/mcp/Toolkits.ts`, `Drafts.ts` - every handler wrapped; both layers build and provide `CallBoundsLive`
- `packages/cli/src/Bounds.ts`, `Tail.ts` - the three call bounds and `BACKLOG_DEFAULT`
- `packages/cli/test/mcp/CallBounds.test.ts`, `packages/cli/test/Bounds.test.ts` - the cases above
- `stryker.cli.mjs`, `scripts/check-mutation-files.mjs` - mutation scope and floor

## Decisions Made

See `key-decisions`. In short: constants in `Bounds.ts`; a curried `boundedCall`; rate before permit; fixed window; fail closed when the limiter cannot count.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `boundedCall` takes the bounds as a first, curried argument**
- **Found during:** Task 1
- **Issue:** the plan names `boundedCall(tool, args, handler)`, reading `CallBounds` from the environment. A `Toolkit` handler's requirements must be empty (`Tool.HandlerServices`), so a handler needing `CallBounds` does not type.
- **Fix:** `boundedCall(bounds)(tool, params, handler)`, with the bounds taken from the `CallBounds` service inside each layer's `toLayer` effect. Every use is still one `boundedCall` call per handler, and the plan's acceptance grep finds a use in `Toolkits.ts` and in `Drafts.ts`.
- **Files modified:** `packages/cli/src/mcp/CallBounds.ts`, `Toolkits.ts`, `Drafts.ts`
- **Commit:** `ba4984e3c`

**2. [Rule 1 - Consistency] The plan's `LIST_DEFAULT`, `LIST_BOUND` and `BACKLOG_DEFAULT` names**
- **Found during:** Task 3
- **Issue:** the list bounds already live in `Bounds.ts` as `LIST_DECISIONS_DEFAULT_LIMIT` (50) and `LIST_DECISIONS_MAX_LIMIT` (200), read by `ListDecisions.ts`; renaming them would touch every reader for no gain. Only `--backlog`'s default of 20 was still inline.
- **Fix:** kept the existing names and pinned them; added `BACKLOG_DEFAULT`. `ListDecisions.ts` needed no edit.
- **Commit:** `a935bf0c4`

**3. [Plan reading] Order of permit and rate token**
- The plan lists "takes a permit, consumes one rate token, runs the handler under the deadline". Built as rate token, then permit, then deadline over the handler alone, so a flood of calls is refused before it queues on the semaphore and a queued call is not timed out for waiting. The three bounds each hold under their own `TestClock` case.

### Not moved, on purpose

- `Untrusted.ts`'s id formats (`{0,127}` for an evaluation id, `{0,199}` for a policy ref, the W3C 32 and 16 hex digits) and `devtools/Serve.ts`'s TCP port range 0 to 65535 are formats of an id and of a protocol, not caps this CLI chose; left as written. A later plan that wants them in `Bounds.ts` would build the patterns from constants.

**Total deviations:** 1 auto-fixed (Rule 3), 1 naming consistency, 1 ordering reading. **Impact:** none on the contract; the acceptance criteria all hold.

## Owner-approved expectation changes

None. No existing test expectation was changed. `Bounds.test.ts` kept its existing `MAX_UPSTREAMS` case unchanged and gained the pin cases beside it (the file was created in plan 17's phase, not a phase-base test being weakened).

## Carry notes acted on

- "Any plan running cli tests": ran `pnpm exec vitest run --project cli --maxWorkers=6 < /dev/null` from the root (39 files, 772 tests).
- "Any plan adding a pure cli module": `mcp/CallBounds.ts` added to `stryker.cli.mjs` `mutate` and `perFileFloor` and to `EXPECTED_FLOOR`, together.
- "Any plan that changes a published signature": `pnpm test:tstyche` (both passes) exits 0; no published signature changed (`ToolRefusal` is CLI-internal and not exported from the package).
- "MCP tool plans (22-28)": this plan adds no tool, so no `toolGrant`, `toolArguments`, `showsPolicyText` or Tools-table row was needed; the new `ADMITTED` table in `CallBounds.test.ts` is keyed by `ToolName`, so a later tool is a compile error there until it names arguments its schema admits.
- "Close-out: check-mutation-files.mjs exits 1 until a full stryker.cli.mjs run includes Mode.ts and Drafts.ts": unchanged and still true; it now also needs `CallBounds.ts` in that full run. Only a scoped run of `CallBounds.ts` (reporters limited to `clear-text` so the committed JSON report was not touched) was made here.

## For plans 35 and 36 (documentation)

- Document `TimedOut` and `RateLimited` beside `ToolRefusal`'s other members, the three bounds (10 s, 60 a minute, 4 at once) and that the rate and the cap are the server's.
- Document the call log: one `mcp call` line per call on stderr with `tool`, `durationMillis`, `outcome` and `argumentLengths`, lengths only, never an argument's text or a record's content (T-127-105); it is a `Warning` because `mcpStderr`'s minimum level is `Warn`.
- A restart forgets the minute (the limiter's store is process memory).

## Known Stubs

None.

## Threat Flags

None. The two threats the plan assigns are mitigated: T-127-104 by the `TestClock` cases for the deadline, the rate and the cap, and by the all-tools-share-one-rate case; T-127-105 by the no-text case through the real command line and by the outcome and defect cases.

## Issues Encountered

None blocking. `packages/cli/test/Explain.test.ts:367` carries an existing `no-control-regex` lint warning, untouched. `stryker.cli.mjs`'s `mutate` list repeats `PolicyRef.ts` and `CheckTools.ts` (a mis-indented pair), left as found.

## Verification

- `pnpm exec vitest run --project cli --maxWorkers=6`: 39 files, 772 tests pass.
- `pnpm typecheck`: exit 0. `pnpm test:tstyche`: exit 0 (114 files). `pnpm lint`: exit 0. `pnpm circular`: clean.
- `node scripts/check-house-style.mjs`: clean. `pnpm spec:gates` (`node scripts/check-dod-table.mjs`, gate 11): 34 steps, 324 references resolve.
- Scoped Stryker run on `mcp/CallBounds.ts`: 100.
- Spot check that the cases discriminate: with the rate limit, the permit count and the deadline each loosened by one, five of ten cases failed.

## Self-Check: PASSED

- `packages/cli/src/mcp/CallBounds.ts`, `packages/cli/test/mcp/CallBounds.test.ts`, `packages/cli/test/Bounds.test.ts`: present.
- Commits `ba4984e3c`, `9234e5a50`, `a935bf0c4`: ancestors of HEAD.
- `grep -c boundedCall` finds 2 in `Toolkits.ts` and 2 in `Drafts.ts`; `Bounds.test.ts` compares the module's export keys with the pinned list; the deadline, rate and cap tests advance `TestClock` and never sleep.
