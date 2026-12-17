---
phase: QD-120-data-plane
plan: 11
subsystem: devtools
tags: [devtools-source, sse, http-client, backoff, source-state, dropped-records]

requires:
  - phase: QD-120-data-plane
    provides: "ADR-QD-237, BEH-QD-916 and INV-QD-471 ids (plan 02 ledger); decodeDecisionStream's frame ids, connection labels, dropped and cursor (plan 09)"
provides:
  - "sourceFromStream(options): Source in @qadi/devtools, fetching the stream through the host's HttpClient layer"
  - "SourceState (Connecting | Connected | Refused | Disconnected), DisconnectCause (Status | Transport | Ended), SourceConnection, SourceRead.connections"
  - "mergeSources concatenates its parts' connections"
affects: [QD-120 plan 13 (replaces sourceFromEventSource with this source), plan 14 (docs and host wiring), plan 17 (overview rows, BEH-QD-916 text), Phase 122 (status strip as a total match over SourceState)]

requirements-completed: [DVDATA-08]

actuals:
  tokens: 11000
  tasks: 3
  commits: 6

plan_head_before: 1ad2ee6da0a6ad930e82c4be5cbc5ad244586f25
plan_head_after: 634317076d654bc4c9a27c685d37bcc64a19f940

tech-stack:
  added: []
  patterns:
    - "One connection loop feeds every attempt's frames, labelled with the attempt number, into the one queue read by one decodeDecisionStream; devtools carries core's dropped count and never infers it"
    - "A source's connection state is a SubscriptionRef over a closed Data.taggedEnum, exposed as { current, changes }"
    - "Constructor bounds (capacity, syncTimeout) and the frame-to-record decoder are shared helpers in Source.ts (checkedReadBounds, recordDecoder), used by both HTTP sources"

key-files:
  created:
    - packages/devtools/src/model/StreamSource.ts
    - packages/devtools/test/model/StreamSource.test.ts
    - packages/devtools/test/model/sseText.ts
  modified:
    - packages/devtools/src/model/Source.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts

key-decisions:
  - "The connection loop tracks the last record frame's id itself and sends it as Last-Event-ID; the decoder's cursor effect cannot be read first, because decodeDecisionStream waits for the prelude and the prelude needs the loop already running. The value is the same one the decoder keeps (the id of the last non-synced frame with an id)"
  - "Each attempt runs in its own Scope with HttpClient.withScope, so ending the attempt aborts the request and releases the body, not only interrupting the fiber"
  - "Refused and Retried are one closed Match over the status; 3xx and any other non-2xx outside 408, 429 and 5xx is Refused"
  - "A failed body stream of any kind (a transport error, an SSE parse failure, an SSE retry directive surfaced as a failure) is Disconnected Transport; the server's retry: directive is not honoured, as BEH-QD-916 defers Retry-After"

patterns-established:
  - "Scripted-client tests: HttpClient.make over a Response whose ReadableStream the test can end, with a Latch to hold an answer; TestClock drives backoff and Random is pinned with Effect.provideService(Random.Random, ...)"

coverage:
  - id: D1
    description: "One fetched connection yields a backlog and live records decoded by core; the request is a GET of exactly options.url with accept and the resolved headers and no trace context"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "packages/devtools/test/model/StreamSource.test.ts#sourceFromStream — one connection (beh-source)"
        status: pass
    human_judgment: false
  - id: D2
    description: "States, status classes, full-jitter backoff capped at 30 s and reset after Connected, Last-Event-ID resume, headers per attempt, no request after Refused, scope close interrupts request and sleep"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "packages/devtools/test/model/StreamSource.test.ts#sourceFromStream — states, retry and resume (beh-source, inv-refused-terminal)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The read's dropped is the decoder's across reconnects (Exact and Unknown), and mergeSources concatenates connections and combines dropped with addDropped"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "packages/devtools/test/model/StreamSource.test.ts#sourceFromStream — dropped records across connections (beh-dropped, beh-source)"
        status: pass
      - kind: command
        ref: "pnpm vitest run && pnpm test:tstyche && pnpm test:bdd && pnpm typecheck && pnpm lint && pnpm circular"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 11: The fetch-based devtools source Summary

**`sourceFromStream` fetches the decision stream through the host's `HttpClient` with headers resolved per attempt, reads it with `effect/encoding/Sse` into core's `decodeDecisionStream`, states its connection as a closed `SourceState`, and retries with capped full-jitter backoff and `Last-Event-ID` resume, ending for good on a refusal.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files:** 3 created, 4 modified

## Accomplishments

- `Source.ts` declares `SourceState`, `DisconnectCause` (closed `Data.taggedEnum`s carrying no error or response text), `SourceConnection` (`current`, `changes`) and `SourceRead.connections`, absent for an in-process source. `mergeSources` concatenates its parts' connections and leaves the field absent when none has one. The capacity and `syncTimeout` construction checks and the frame-to-record decoder moved into shared `checkedReadBounds` and `recordDecoder`, so both HTTP sources use one copy and the error messages are unchanged.
- `StreamSource.ts`: `sourceFromStream(options)` builds the host's client layer in each read's scope, runs one connection loop in that scope, and returns core's read plus the one connection. A request is a GET of exactly `options.url` with `accept: text/event-stream`, the headers effect's result (run again every attempt) and, after the first connection, `Last-Event-ID`; tracer propagation is off for it. The body goes `decodeText`, `Sse.decode()`, then each event of the stream's vocabulary to the one frames queue labelled with its attempt number. No `decodeDataSchema`, no `JSON.parse`, no new decode site.
- Statuses are one closed `Match`: 2xx connected; 408, 429 and 5xx retried; anything else `Refused`, which ends the loop and the queue (the live half ends, no further request). A transport failure, a body that ends and a body that fails are `Disconnected`. The wait is `Random.nextBetween(0, min(30 s, 500 ms * 2^failures))` (`BACKOFF_BASE_MILLIS`, `BACKOFF_CAP_MILLIS`), reset when a connection reaches `Connected`. Closing the read's scope interrupts the request (its attempt scope aborts it) and the sleep.
- Tests (26 in `StreamSource.test.ts`, then 32) serve frames a real `DecisionLog` encoded, rendered with the server's own SSE encoder, from a scripted `HttpClient`.

## Task Commits

1. **Task 1 (tracer): one connection end to end** - `b405a4df` (feat); the surface pins for the new exports followed in `4ada3879` (test)
2. **Task 2 RED: states, retry, backoff, resume, scope close** - `08a4df1a` (test)
3. **Task 2 GREEN: the reconnect loop** - `2a939d65` (feat)
4. **Task 3 RED: dropped counts and merged connections** - `cdfe288c` (test)
5. **Task 3 GREEN: mergeSources concatenates connections** - `63431707` (feat)

**Plan metadata:** committed with the final docs commit. The tracer was re-verified end to end (focused tests, `pnpm typecheck`, `pnpm lint`) before expansion.

## Expectation changes

None. No existing runtime assertion, type pin or version pin changed; `NOT_CALLABLE_PIN_BUDGET` is unchanged (positive type pins only).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Surface pins landed with Task 1, not Task 3**
- **Found during:** Task 1 (the barrel gained `sourceFromStream`, `SourceState`, `DisconnectCause` in that task, and `surface.test.ts` compares the exact export list)
- **Issue:** committing the barrel without its `surface.test.ts` line left the tip red between Task 1 and Task 3.
- **Fix:** added the value lines and the four positive type pins in a follow-up commit right after Task 1. Task 3 then had no surface edit left.
- **Files modified:** `packages/devtools/test/surface.test.ts`, `packages/devtools/test/surface.tst.ts`
- **Commit:** `4ada3879`

### Plan wording

**2. The last cursor is tracked by the loop, not read from the decoder's `cursor`.** The plan says to track it "from each connection's decoder (`cursor`)". `decodeDecisionStream` returns only after the prelude arrives or `syncTimeout` passes, and the prelude needs the loop already running, so the decoder's `cursor` does not exist yet when the first reconnect is decided. The loop records the id of the last non-`synced` frame that has one as the frames pass, which is exactly what the decoder's `cursor` holds.

**3. `headers` is `Effect<Headers.Input>`.** The plan names `Readonly<Record<string, string>>`; BEH-QD-916's signature block says `Headers.Input`, a superset (a record with optional or array values, or an iterable of pairs). Used the spec's type. BEH-QD-916's fence also types `onMalformed` as `(refusal) => void`; this source keeps the old source's `(frame, refusal)` that the plan carries over, so plan 17's spec edit should state `(frame, refusal)`.

**4. [TDD] Some RED tests already passed.** Task 2's RED run failed the 12 retry, backoff, resume and header tests; the refusal and scope-close tests passed against the Task 1 single connection, because it already ended on a refusal and held no timers. Task 3's dropped-count tests passed at RED, because Task 2's labels already fed core's counter; only the two `mergeSources` connection tests failed. The tests still pin those behaviours against regression.

**5. `SSE retry:` directives are not honoured.** `Sse.decode` surfaces a `retry:` line as a failure; it ends the attempt as `Disconnected Transport` and the capped jittered backoff applies. BEH-QD-916 defers `Retry-After` for the same reason.

**Total deviations:** 5 (1 blocking fix, 4 wording or test-order notes). **Impact:** none on behaviour or scope.

## Issues Encountered

None.

## Threat Flags

None. The plan's register (T-120-34, T-120-16, T-120-35, T-120-19, T-120-36, T-120-SC) is mitigated by: the "no request after Refused" test, the URL-equals-`options.url` and per-attempt-header tests, decoding only through core's `decodeDecisionStream`, the backoff-ceiling and 4xx-terminal tests, the cross-connection `Exact(2)` and foreign-epoch `Unknown` tests, and no installs.

## Known Stubs

None.

## Next Phase Readiness

Ready for plan 12. Plan 13 replaces `sourceFromEventSource` with this source and ports its tests; `checkedReadBounds` and `recordDecoder` stay in `Source.ts` for it. Plan 17 owns the `spec/overview.md` rows and BEH-QD-916's wording (items 3 and 5 above).

## Self-Check: PASSED
