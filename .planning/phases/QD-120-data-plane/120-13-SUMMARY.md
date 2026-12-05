---
phase: QD-120-data-plane
plan: 13
subsystem: devtools
tags: [devtools-source, sse, http-client, bdd, test-port, breaking-removal]

requires:
  - phase: QD-120-data-plane
    provides: "sourceFromStream, SourceState, shared checkedReadBounds and recordDecoder (plan 11); the stream route with reauth on by default (plans 09, 10); devtoolsCors (plan 12)"
provides:
  - "The decision-log BDD scenarios run end to end over the real @qadi/http stream route through sourceFromStream"
  - "Every sourceFromEventSource test ported to StreamSource.test.ts under 'ported from the EventSource source'"
  - "sourceFromEventSource, DecisionEventSource and the EventSource opener deleted from @qadi/devtools (barrel, surface.test.ts, surface.tst.ts); one HTTP source"
affects: [QD-120 plan 14 (the newsroom example dock, gate 14's packed consumer, READMEs and website still name the removed source), plan 17 (spec/overview.md rows, BEH-QD-916 text)]

requirements-completed: [DVDATA-08]

actuals:
  tokens: 36000
  tasks: 3
  commits: 4

plan_head_before: e34a5c50eb3b302e89c3e34fee2396d16376bb90
plan_head_after: 4f6c09ddd09ef56d549020968649af216dad8f8d

tech-stack:
  added: []
  patterns:
    - "A route-backed HttpClient in a BDD step: HttpClient.make whose execute calls HttpRouter.toWebHandler's handler with the request's url and headers and returns HttpClientResponse.fromWeb"
    - "A mid-prelude drop in a step is a Response whose body is re-rendered with Sse.encoder up to the Nth backlog event and then closed"
    - "Test doubles for the stream source: scriptedClient (a Reply per request), countingClient (urls requested, bodies cancelled), WireFrame (a frame as a test writes it, id optional)"

key-files:
  created: []
  modified:
    - features/features/decision-log/decision-log.steps.test.ts
    - packages/devtools/test/model/StreamSource.test.ts
    - packages/devtools/test/model/sseText.ts
    - packages/devtools/test/model/Source.test.ts
    - packages/devtools/test/model/Source.tst.ts
    - packages/devtools/test/react/TimelineLifetime.test.tsx
    - packages/devtools/test/react/useTimeline.test.tsx
    - packages/devtools/src/model/Source.ts
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - packages/core/src/DecisionStream.ts
    - AGENTS.md
    - scripts/check-house-style.mjs

key-decisions:
  - "The ported tests keep their inputs and expected values; where the old test observed the transport (a listener, an onDisconnect call), the new one observes the same fact through the source's own surface (a request, a SourceState)"
  - "The span-key literal budget row for the two `qadi.*` log-annotation keys moved from Source.test.ts to StreamSource.test.ts, in AGENTS.md and SPAN_KEY_LITERAL_BUDGET together (the keys travelled with the tests that hold them)"
  - "The tracer's reconnect step pins Random to zero so the source's backoff is immediate; the scenario text and the route's default reauthorization are untouched"

patterns-established:
  - "Port before delete: the ported tests landed and passed while the old source and its tests were still present; the old tests and the source were removed in later commits"

coverage:
  - id: D1
    description: "The seven decision-log scenarios (including 'A reconnect during the backlog loses nothing' and 'A reader follows the host's prefix') pass end to end over the real route through sourceFromStream with reauth left at its default; the reconnect carries Last-Event-ID"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "features/features/decision-log/decision-log.steps.test.ts (pnpm test:bdd)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Each behaviour the EventSource source's tests pinned is pinned on sourceFromStream: prelude, capacity and syncTimeout bounds, environment off the wire, refusal tags, wire versions, default log and a throwing onMalformed, connection errors, dropped counts, scope close"
    requirement: "DVDATA-08"
    verification:
      - kind: test
        ref: "packages/devtools/test/model/StreamSource.test.ts#ported from the EventSource source"
        status: pass
    human_judgment: false
  - id: D3
    description: "@qadi/devtools ships one HTTP source: sourceFromEventSource, DecisionEventSource and the EventSource opener are gone from code, barrel and surface pins"
    requirement: "DVDATA-08"
    verification:
      - kind: command
        ref: "pnpm vitest run && pnpm test:tstyche && pnpm test:bdd && pnpm typecheck && pnpm lint && pnpm circular"
        status: pass
    human_judgment: false

duration: 20min
completed: 2026-12-05
status: complete
---

# Phase QD-120 Plan 13: The EventSource source is replaced end to end Summary

**The decision-log BDD scenarios now run over the real `@qadi/http` stream route through `sourceFromStream` (an `HttpClient` whose `execute` calls the route's handler, reauth on by default, the reconnect resuming with `Last-Event-ID`), every `sourceFromEventSource` test lives on as a `sourceFromStream` test, and `sourceFromEventSource`, `DecisionEventSource` and the EventSource opener are deleted from `@qadi/devtools`.**

## Performance

- **Duration:** about 20 min
- **Completed:** 2026-12-05
- **Tasks:** 3
- **Files:** 14 modified, none created

## Accomplishments

- Task 1 (tracer): `decision-log.steps.test.ts` builds each reader with `sourceFromStream({ url, httpClient, headers })` over a `routeClient` layer; no `reauth` option appears. The "drops after N backlog frames" step cuts the first response after N `backlog` events (the events are re-rendered with `Sse.encoder`, the rest never delivered) and the source reconnects with `Random` pinned to zero. A temporary request log confirmed the second request carried `last-event-id: 0.1` and the bearer header, then was removed. Scenario text is unchanged; all 7 scenarios and the 605 BDD tests pass.
- Task 2: 52 tests were added to `StreamSource.test.ts` under "ported from the EventSource source" and passed while the old source and tests still existed; then the old tests left `Source.test.ts`, which keeps `sourceFromRecords`, the log-as-source and `mergeSources` tests. The two React lifetime tests build the source with `sourceFromStream` over a new `countingClient` (opened = requests, closed = bodies cancelled). `Source.tst.ts`'s pin now pins `sourceFromStream`'s options (positive pin).
- Task 3: `sourceFromEventSource`, `DecisionEventSource`, `openEventSource`, the now-unused imports and the module doc's "SSE source" wording are gone from `Source.ts`; the barrel, `surface.test.ts` and `surface.tst.ts` lose the names; core's `DecisionStream.ts` doc names `sourceFromStream`. `checkedReadBounds` and `recordDecoder` stay (the HTTP source uses them).

## Task Commits

1. **Task 1 (tracer): scenarios over the real route** - `20bf9085` (test)
2. **Task 2: port the tests** - `5176941d` (test); **delete the old tests** - `66862652` (test)
3. **Task 3: delete the source** - `4f6c09dd` (feat, breaking)

The tracer was re-verified end to end (`pnpm test:bdd`, `pnpm typecheck`, `pnpm lint`) before expansion.

## Expectation changes

All three rows of the plan's table, as listed:

| File | Test | Old | New |
|------|------|-----|-----|
| Source.test.ts, ported to StreamSource.test.ts | the capacity and syncTimeout construction-refusal tests | prefix `sourceFromEventSource:` | prefix `sourceFromStream:` (same sentences); their titles say "before anything is requested" for "opened" |
| Source.test.ts | "names the fix when the runtime has no EventSource" | asserted a throw without a global `EventSource` | removed, no counterpart |
| Source.tst.ts | "sourceFromEventSource's options and result: onMalformed receives core's DecodeRefusal" | pinned `sourceFromEventSource`'s type | "sourceFromStream's options and result: ..." pins `sourceFromStream`'s options type with the same `onMalformed` parameter |

Two further tests were not ported and are not in the plan's table; they assert the `EventSource` API itself, which the new source does not have (reported as deviation 1).

## Ported tests (old title, all in `Source.test.ts` before, now in `packages/devtools/test/model/StreamSource.test.ts` under "ported from the EventSource source")

- the prelude: "opens the connection at once and hands syncTimeout to the decoder: a silent server's backlog is absent" (now "requests at once ..."); "a backlog frame that does not decode is reported and left out of the backlog"
- capacity: "a reader that has not pulled live reads only the newest capacity records"; "records arriving after the read, one at a time, ..."; `capacity <n> is refused at construction` (x5); `syncTimeout <v> is refused at construction` (x6); "a zero syncTimeout is accepted at construction"; "a refused capacity says why zero is refused"; "a prelude larger than capacity arrives whole, ..."; "capacity 1 and an absent capacity are accepted at construction"
- environment: "the environment is the frame's, not the reader's"; "a bare frame - what a server older than 0.10 sends - is Malformed, never given a label"
- frames: "a well-formed frame becomes a stored record"; "a frame that is not JSON drops that row, ..."; "JSON that fails to decode drops that row, ..."; "a policy nested past MAX_DECODE_DEPTH is dropped, ..."; "a Decision frame with no outcome is dropped as Malformed, ..."; "a decision that contradicts its own trace is dropped as Inconsistent"
- wire versions (6): v4, retained v3, retained v2, unknown envelope key, pre-0.10 record, version-5
- reporting: "without onMalformed the drop is logged, ..."; "the default warning says which refusal, ..."; "a throwing onMalformed is logged by name ..."; "an onMalformed that throws a non-Error ..."; three hostile throws (revoked proxy, name getter throws, name not a string)
- connection: "a connection error is reported and the stream keeps running"; "a connection error with no handler is not a crash" (now "... that nothing watches"); "the connection is closed when the stream's scope ends"; "opens the url, forwards frames, and closes with the scope" (now "requests the url, forwards frames labelled by the wire, and closes with the scope")
- dropped (BEH-QD-911, INV-QD-470): "a gap between ids on one connection is the server's queue"; "a gap across a connection error is the disconnect gap"; "an event without a last event id counts nothing"
- "what onMalformed receives, one frame per drop" (5): NotJson, TooDeep, bare record Malformed, UnsupportedVersion, Inconsistent
- React: `TimelineLifetime.test.tsx` L1 and L2 and `useTimeline.test.tsx` "closes the connection when the panel unmounts" now build the source with `sourceFromStream` and `countingClient`; their assertions are unchanged.

Removed with no counterpart: "names the fix when the runtime has no EventSource" (listed above); "registers the three decision events and error, and defaults withCredentials to false"; "a supplied `open` needs no global at all".

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Two EventSource-API tests dropped that the plan's table does not list**
- **Found during:** Task 2
- **Issue:** "registers the three decision events and error, and defaults withCredentials to false" asserts `EventSource` listener registration and the `withCredentials` option; "a supplied `open` needs no global at all" asserts the injected `open`. The new source has neither: credentials are the host's `FetchHttpClient.RequestInit`, and the source names no global and takes no `open`. Neither asserts a record, order, bound or refusal. Their behavioural intent (url requested, frames forwarded labelled by the wire, closed with the scope, a connection error seen once) is ported in "requests the url, ..." and "a connection error is reported ...".
- **Fix:** removed with the source; recorded here and in the list above.
- **Commit:** `66862652`

**2. [Rule 3 - Blocking] The span-key literal budget moved with the tests**
- **Found during:** Task 2 (`[span-key-literal]` failed on `StreamSource.test.ts`)
- **Issue:** the two `qadi.*` log-annotation keys the default-warning tests assert (`qadi.reason`, and the key beside it) were budgeted on `Source.test.ts`.
- **Fix:** `StreamSource.test.ts: 2` was added in `5176941d` (while both files held the keys) and the `Source.test.ts` row removed in `66862652`, in `AGENTS.md` and `SPAN_KEY_LITERAL_BUDGET` together. No other budget table changed (`NOT_CALLABLE_PIN_BUDGET`'s pins are positive; no src token budget moved).
- **Files modified:** `AGENTS.md`, `scripts/check-house-style.mjs`

**3. [Plan wording] `onDisconnect` is observed as a state.** The old "a connection error is reported" counted an `onDisconnect` call; the option no longer exists, so the ported test reads `Disconnected Transport` once from the connection's `SourceState` history (with `syncTimeout: 0`, so the read returns before the reconnect). Same fact, the source's own surface.

**4. [Plan wording] The "one at a time" capacity test** enqueues 50 separate body chunks on one open response instead of 50 `emit` calls with a yield between; each is its own frame offered to the sliding queue, and the assertion (newest 3) is unchanged.

**Total deviations:** 4 (2 blocking fixes, 2 wording notes). **Impact:** none on behaviour or scope.

## Issues Encountered

None.

## Handoff to later plans

`examples/nextjs-newsroom/src/client/Dock.tsx` and `DockMount.tsx`, `scripts/check-package-install.mjs` (gate 14's packed consumer), `packages/devtools/README.md`, `packages/http/README.md` and the website pages still name `sourceFromEventSource` and will not compile or pass against the new `@qadi/devtools` until plan 14 (they are outside `pnpm typecheck`'s graph, which is why it passes). Plan 17 owns `spec/overview.md` and the spec rows.

## Threat Flags

None. T-120-37 is mitigated by the scenarios running against the route with its default reauthorization (no `reauth` in the steps); T-120-38 by the ported malformed-frame tests (NotJson, TooDeep, Malformed, UnsupportedVersion, Inconsistent, the default log and a throwing `onMalformed`); T-120-SC: nothing installed.

## Known Stubs

None.

## Self-Check: PASSED

- Commits `20bf9085`, `5176941d`, `66862652`, `4f6c09dd` are on HEAD; `commits: 4` is `git rev-list --count e34a5c50..HEAD`.
- `grep -c "sourceFromEventSource\|DecisionEventSource"` on the steps file, `Source.test.ts`, both React tests and `Source.tst.ts` prints 0; no file under `packages/*/src`, `packages/*/test` or `features/` names either (only CHANGELOGs and READMEs, plan 14's).
- Green at the tip: `pnpm vitest run` (377 files, 9402 tests), `pnpm test:tstyche`, `pnpm test:bdd` (605), `pnpm typecheck`, `pnpm lint` (`house-style: 756 file(s) clean`), `pnpm circular`.
