# Phase 107 RED evidence

phase_base: 329d3a4245e6a60024f23e71485387810485706b

`git diff "$PHASE_BASE" -- packages` is empty: every run below is on the unchanged tree.

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/core packages/devtools` | 200 files, 5574 tests passed, 0 failed |
| `pnpm test:tstyche` | exit 0 (both passes; 83 files, 454 tests passed, 2 skipped) |
| `pnpm test:bdd` | exit 0 (34 files, 570 tests passed) |
| `pnpm typecheck` | exit 0 |

| File | Passing tests |
| ---- | ------------- |
| `packages/core/test/DecisionStream.test.ts` | 22 |
| `packages/devtools/test/model/Source.test.ts` | 45 |

`packages/core/test/DecisionStream.tst.ts` and `packages/devtools/test/model/Source.tst.ts` passed under `pnpm test:tstyche`.

Plans 107-02 and 107-04 append the RED text.


## RED (core)

Commit `f4e20b0b` (`test(107-02): a decision stream reader keeps every live frame it has not pulled`) on the unchanged source. The twelve tests sit in `describe("the live half is bounded by capacity, the prelude never")`, inside `decodeDecisionStream — the prelude (ADR-QD-097)`, in `packages/core/test/DecisionStream.test.ts`.

| # | Title | On the base |
| - | ----- | ----------- |
| 1 | a reader that has not pulled live keeps only the newest capacity live frames | red |
| 2 | frames arriving one at a time to a reader that never pulls live are drained, and it keeps only the newest capacity | red |
| 3 | more than capacity messages before synced: the live half keeps the newest capacity and no backlog frame is evicted | red |
| 4 | more than capacity frames before syncTimeout: the backlog is absent and the live half keeps the newest capacity | red |
| 5a-e | capacity 0, -1, 1.5, NaN, Infinity is refused at the call, before anything runs | red (five tests) |
| 6 | a prelude larger than capacity, in one chunk, arrives whole, and the live half after it is intact | green |
| 7 | a prelude larger than capacity, in one chunk with more than capacity live frames after synced, keeps synced and the whole backlog | green |
| 8 | capacity 1 and an absent capacity are accepted at the call | green |

Command: `pnpm vitest run packages/core --reporter=json --outputFile=reports/107-red-core.json < /dev/null` (exit 1).

Reader output: `red 9 by-assertion 9 outside 0 unloaded 0 pins 3 passed 3468` (3477 tests, 9 failed). Every red test is in the nested describe, each by its assertion message, none by timeout; no failed test outside it and no file failing to load.

First line of each failure, as vitest printed it:

- a reader that has not pulled live ...: `AssertionError: the reader kept more than capacity live frames: expected [ 'm1', 'm2', 'm3', 'm4', 'm5' ] to deeply equal [ 'm3', 'm4', 'm5' ]`
- frames arriving one at a time ...: `AssertionError: the reader kept more than capacity live frames: expected [ 'm0', 'm1', 'm2', 'm3', 'm4', …(45) ] to deeply equal [ 'm47', 'm48', 'm49' ]`
- more than capacity messages before synced ...: `AssertionError: the reader kept more than capacity live frames: expected [ 'm1', 'm2', 'm3', 'm4', 'm5' ] to deeply equal [ 'm3', 'm4', 'm5' ]`
- more than capacity frames before syncTimeout ...: `AssertionError: the reader kept more than capacity live frames: expected [ 'partial', 'm1', 'm2' ] to deeply equal [ 'm3', 'm4', 'm5' ]`
- capacity 0, -1, 1.5, NaN, Infinity (five tests, same text): `AssertionError: a bad capacity was not refused at the call: expected [Function] to throw an error`

These nine turn green in plan 107-05, and every other core test stays green until then.

## The prelude pins against a sliding-only reader

Scratch edit, never committed: in `packages/core/src/DecisionStream.ts`, `Stream.toQueue(frames, { capacity: "unbounded" })` became `Stream.toQueue(frames, { capacity: 3, strategy: "sliding" })`.

Command: `pnpm vitest run packages/core/test/DecisionStream.test.ts -t "a prelude larger than capacity" --reporter=json --outputFile=reports/107-sliding-only.json < /dev/null` (exit 1). Reader output: `failed 2 truncated 1 evicted 1`.

- a prelude larger than capacity, in one chunk, arrives whole, and the live half after it is intact: `AssertionError: the backlog was truncated: expected [] to deeply equal [ 'b1', 'b2', 'b3', 'b4', 'b5' ]`
- a prelude larger than capacity, in one chunk with more than capacity live frames after synced, keeps synced and the whole backlog: `AssertionError: synced was evicted: the backlog is absent: expected false to be true`

Restore: `git checkout -- packages/core/src/DecisionStream.ts`; `git status --porcelain -- packages` printed nothing afterwards.

Each pin is thereby shown able to fail: the first by a short backlog (present, and here empty, because the one-chunk offer drops the oldest `k + 1` frames), the second by `synced` evicted so the backlog is absent.


## RED (devtools)

Commit `46805eac` (`test(107-04): a devtools source hands every live record to a reader that has not pulled them`) on the unchanged source. The nine tests sit in `describe("a reader's live lag is bounded by capacity, its prelude never")`, inside `describe("sourceFromEventSource")`, in `packages/devtools/test/model/Source.test.ts`. The fake gained `emit(event, data)`; no existing line changed.

| # | Title | On the base |
| - | ----- | ----------- |
| 1 | a reader that has not pulled live reads only the newest capacity records | red |
| 2 | records arriving after the read, one at a time, to a reader that has not pulled live: it reads only the newest capacity | red |
| 3a-e | capacity 0, -1, 1.5, NaN, Infinity is refused at construction, before anything is opened | red (five tests) |
| 4 | a prelude larger than capacity arrives whole, and the live records after it are intact | green |
| 5 | capacity 1 and an absent capacity are accepted at construction | green |

Command: `pnpm vitest run packages/devtools/test/model/Source.test.ts -t "a reader's live lag is bounded by capacity, its prelude never" < /dev/null` (exit 1; 7 failed, 2 passed, 45 skipped). `pnpm typecheck` exits 0 on the commit.

First line of each failure, as vitest printed it:

- a reader that has not pulled live ...: `AssertionError: the reader kept more than capacity live frames: expected [ 'm1', 'm2', 'm3' ] to deeply equal [ 'm3', 'm4', 'm5' ]`
- records arriving after the read ...: `AssertionError: the reader kept more than capacity live frames: expected [ 'm0', 'm1', 'm2' ] to deeply equal [ 'm47', 'm48', 'm49' ]`
- capacity 0, -1, 1.5, NaN, Infinity (five tests, same text): `AssertionError: a bad capacity was not refused at construction: expected [Function] to throw an error`

## RED (both packages)

Command: `pnpm vitest run packages/core packages/devtools --reporter=json --outputFile=reports/107-red.json < /dev/null` (exit 1).

Reader output: `red 16 by-assertion 16 outside 0 unloaded 0 pins 3 accepted 2` (5595 tests, 5579 passed, 16 failed). Nine red under core's `the live half is bounded by capacity, the prelude never`, seven under devtools' `a reader's live lag is bounded by capacity, its prelude never`; every red test fails by `the reader kept more than capacity live frames` or `a bad capacity was not refused`, none by timeout; no failed test outside the two describes and no file failing to load.

These sixteen turn green in plan 107-05, the five prelude and acceptance tests stay green, and every other test in both packages stays green.

## Moved assertions

Inventory after the fix, from the four commands below. Each failed test or pin was searched by title in `.planning/phases/*/*-RED-EVIDENCE.md` and `.planning/milestones/*/*/*-RED-EVIDENCE.md` (this phase's file excluded): no title is in another phase's evidence.

| Test or pin | File:line | Class | Why |
| ----------- | --------- | ----- | --- |
| `sourceFromEventSource's options and result: onMalformed receives core's DecodeRefusal` | `packages/devtools/test/model/Source.tst.ts:28` | a | The exact `toBe` pin of the options type lists every field; the option is now `readonly capacity?: number;`. Design-forced; moved in the next task. |

Commands (stdin closed, from the repository root):

- `pnpm vitest run packages/core packages/devtools --reporter=json --outputFile=reports/107-green.json`: 5595 tests, 0 failed; the 21 under the two capacity describes all passed (the sixteen regressions, the three prelude pins and two acceptance tests).
- `pnpm test:tstyche`: exit 1, in both passes; 1 failed file (`Source.tst.ts`), 82 passed, 1 assertion failed, 990 passed.
- `pnpm test:bdd`: exit 0, 34 files, 570 tests passed.
- `pnpm typecheck`: exit 0.

No owner decision needed: the only moved assertion is the design-forced options pin

## GREEN

Fix commit: `1ac6d09a` (`fix(107-05): a decision stream reader bounds its live half by capacity, never its prelude`).

- The sixteen regressions pass: 21 tests under the two capacity describes (nine core, seven devtools, plus the three prelude pins and two acceptance tests), 21 passed, 0 not passed (`pnpm vitest run packages/core packages/devtools --reporter=json`, 5595 tests, 0 failed).
- The three prelude pins and the two acceptance tests, red against the sliding-only reader in the earlier plan, stay green.
- Moved rows resolved: the one design-forced row, `packages/devtools/test/model/Source.tst.ts:28` (class a), now lists `readonly capacity?: number;` after `syncTimeout`. No class b or c row existed, so no owner answer was needed.

| Command | Result |
| ------- | ------ |
| `pnpm test:tstyche` | exit 0, both passes: 83 files passed, 993 assertions passed |
| `pnpm typecheck` | exit 0 |
| `pnpm lint` | exit 0, `house-style: 656 file(s) clean` |
| `pnpm circular` | exit 0, no circular dependency |
| `pnpm vitest run packages/core packages/devtools` | 5595 tests passed, 0 failed |

## Review regressions

The code review (`107-REVIEW.md`, CR-01) found that the masked pull loop let `syncTimeout` interrupt the caller's upstream pull. Two regressions were written first, in `describe("syncTimeout never interrupts the frames' upstream")` inside `decodeDecisionStream — the prelude (ADR-QD-097)`, `packages/core/test/DecisionStream.test.ts`. Both are driven by `TestClock` (`syncTimeout: "10 millis"`, one upstream effect of 50 ms).

RED commit: `12d6d095` (`test(107): a decision stream reader's timeout never interrupts the frames' upstream`), on the unchanged source of `bc9b3d7b`.

Command: `pnpm vitest run packages/core/test/DecisionStream.test.ts -t "syncTimeout never interrupts" < /dev/null` (exit 1; 2 failed, 51 skipped). Both fail by their assertion message, neither by timeout:

| # | Title | On `bc9b3d7b` |
| - | ----- | ------------- |
| a | a Stream.unwrap source still opening when syncTimeout elapses is opened once | `AssertionError: the timeout opened the source again: expected 2 to equal 1` |
| b | a concurrent stage with a slow element across syncTimeout delivers every record live | `AssertionError: the live half ended interrupted: expected false to be true` |

GREEN commit: `45e5e479` (`fix(107): one forked collector reads a decision stream's frames, and the timeout never interrupts it`). The same command passes both; `pnpm vitest run packages/core packages/devtools` passes 5614 of 5614 on that commit. No existing expectation moved; the one existing test retitled there ("a timeout interrupts no read of the frames: nothing taken is lost, and the next frame is live", formerly "a timeout interrupts only a waiting pull: …") keeps its assertions unchanged.

### The early hold (WR-01, IN-02)

Commit `951784be` replaces `holdEarly` with the package-private `makeHeld(capacity) => { hold, frames }`. The six unit tests take the new helper shape with their expected outputs unchanged, and a seventh holds 100,000 backlog frames then capacity + 1000 messages (capacity 500) and counts reads of `frame.event`: at most two per frame.

Scratch runs, never committed. `packages/core/src/DecisionStream.ts` was copied to the scratchpad first, and after each run restored from it; `cmp` matched both times.

1. `makeHeld` as the review's one-guard variant (an array, `filter(isMessage)` on each message push, `splice` on eviction): `pnpm vitest run packages/core/test/DecisionStream.test.ts -t "makeHeld"` exit 1; `AssertionError: holding frames took more than linear steps: expected 250728750 to be at most 203000` (5.2 s). The six behaviour rows passed.
2. The eviction removed (every message kept): the full file exit 1, four failed: "one message over capacity drops the oldest message and keeps every backlog frame" (`expected [ 'b1', 'm1', 'b2', 'm2', 'm3' ] to deeply equal [ 'b1', 'b2', 'm2', 'm3' ]`), "the oldest message goes wherever it sits among backlog frames", "capacity 1 holds only the newest message" and the linear-steps row (`expected 101500 to equal 100500`). The integration tests stay green under this mutant, as the review said: the sliding queue trims to the same frames, so the hold's memory bound is pinned by the unit rows.

### Gate 14's probe (IN-03)

Commit `5dc47471` makes the `decodeDecisionStream` probe compare the kept evaluation ids with the newest two. Scratch run, never committed: the live queue in `packages/core/src/DecisionStream.ts` became `Queue.dropping` (keeps the oldest two). `pnpm spec:package` exit 1: `Error: consumer: decodeDecisionStream keeps the newest capacity live frames was ea034b91-…,0c21490a-…, wanted 54bc6a44-…,fe8a2b1c-…`. The source was restored from the scratchpad copy (`cmp` equal), the script was compared with its scratchpad copy taken before the run (`cmp` equal), `pnpm build` rebuilt `lib/`, and `pnpm spec:package` then exited 0.
