# Phase 107: `decodeDecisionStream` buffers with a bound - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-11-29
**Phase:** 107-decodedecisionstream-buffers-with-a-bound
**Mode:** `--auto` (autonomous). Every question took the recommended option. No question went to the owner.
**Areas discussed:** the buffering design, the timeout, the `early` array, the option, its check, what a drop does,
`Source.ts`'s handoff, tests and evidence, mutation, spec and release

[--auto] No todos matched (todo_count 0). No SPEC.md. No discuss:pre or discuss:post hooks are active.
[--auto] Selected all grey areas.

---

## The buffering design

| Option | Description | Selected |
|--------|-------------|----------|
| Pulled prelude, sliding live queue | `Stream.toPull` up to `synced`, then `Stream.toQueue({ capacity, strategy: "sliding" })` over the rest | ✓ |
| Sliding only | one sliding `toQueue` over every frame | |
| `Stream.peel` | a sink up to `synced`, then the rest through the sliding queue | |
| `Stream.buffer` sliding on `live` | the bound applied as the reader pulls | |
| `Stream.callback` buffer | one buffer with a size and strategy | |

**Choice (auto):** the pulled prelude with a sliding live queue.
**Notes:**
- **Sliding only** is ruled out by reading `Queue.js:529-539`: a sliding `offerAll` appends the whole chunk and then
  drops the overflow from the front, so a one-chunk prelude loses its oldest backlog frames and keeps `synced`.
- **`peel`** loses its partial state when the timeout interrupts it.
- **`buffer`** forks its producer only once `live` is pulled, so a reader that never pulls leaves every frame
  upstream.
- **`callback`** is still one strategy for both halves.

## The timeout

| Option | Description | Selected |
|--------|-------------|----------|
| Keep today's semantics | the wait is timed and its frames stay outside the timed effect | ✓ |
| Forked collector | the collection runs in a fiber the timeout never interrupts | fallback |

**Choice (auto):** keep today's semantics, with the forked collector as the fallback. Research confirms that a
`toPull` pull can be pulled again after an interrupted pull.

## The `early` array

| Option | Description | Selected |
|--------|-------------|----------|
| Arrival order, messages capped | backlog frames are never evicted, message frames are held to `capacity` (oldest first), and the live-start frames go through the one sliding queue | ✓ |
| Messages straight into the live queue | backlog frames in an array, message frames in the queue | |
| Unbounded during the wait | bounded only by `syncTimeout` | |

**Choice (auto):** arrival order with the messages capped.
**Notes:** Putting messages straight into the live queue loses the arrival order on the timeout path. Leaving `early`
unbounded during the wait would not bound it "by the same rule" (FEED-03).

## The option

| Option | Description | Selected |
|--------|-------------|----------|
| `capacity`, default `DEFAULT_LOG_CAPACITY`, inline options | the same name as the log and `toQueue` | ✓ |
| `liveCapacity` | the name says the bound is live-only | |
| A new exported `DecodeDecisionStreamOptions` | mirrors `EncodeDecisionStreamOptions` | |

**Choice (auto):** `capacity`, with the live-only meaning stated in its doc comment, and no new export.

## The capacity check

| Option | Description | Selected |
|--------|-------------|----------|
| Throw at the call or at construction | positive integer, zero refused, in `makeDecisionLog`'s form | ✓ |
| A defect inside the effect | `Effect.die` on the first statement | |
| A typed failure | widens the error channel and breaks "never fails" | |

**Choice (auto):** throw at the call or at construction. A devtools panel must never learn this from inside a stream
(the reason `Source.ts:138-141` gives).

## What a drop does

| Option | Description | Selected |
|--------|-------------|----------|
| Silent | parity with the server's `PubSub.sliding` and with the timeline's own eviction | ✓ |
| Counted | a metric or an `onDropped` callback | |

**Choice (auto):** silent.
**Notes:** `Queue` has no drop hook in 4.1.2 (`Queue.js:532-538`). A count means a hand-built offer path instead of
`toQueue`, and nothing would read it.

## `Source.ts`'s handoff queue

| Option | Description | Selected |
|--------|-------------|----------|
| Bounded through core | the decoder drains it in both phases whatever the reader does; it is pinned by a regression and said in the doc comment | ✓ |
| A sliding handoff | a count bound in devtools | |
| A prelude/live split in the listener | devtools restates the protocol | |

**Choice (auto):** bounded through core.
**Notes:**
- **A sliding handoff** truncates the prelude.
- **A split in the listener** restates core's order rules in devtools, which ARCH-60 removed, and on a timeout it
  needs the decoder's signal anyway.
- **`early`** has lived in core since ARCH-60, so FEED-03's `early` is bounded by the `early` decision above.

## Tests and evidence

**Choice (auto):** the following, recorded with their failing text:
- **Core:** the RED for a reader that never drains; the one-chunk prelude pin, green on the base and also run against
  a scratch sliding-only variant; `early`'s cap; the capacity check.
- **Devtools:** the same through a fake `DecisionEventSource`.
- **Time:** where it matters, `TestClock`.
- **Existing tests:** none expected to move. A moved RED expectation stops for the owner.

## Mutation

**Choice (auto):** `DecisionStream.ts` (`stryker.config.mjs`) and `Source.ts` (`stryker.devtools.mjs`), as in Phase
106. The base is taken before any source change, each run alone, and the close is no lower than the base.

## Spec and release

**Choice (auto):**
- **Spec:** one new ADR, ADR-QD-097 amended, BEH-QD-201/203/314/349 restated, one new INV, traceability, the CCR
  row, and the `overview.md` row text.
- **Release:** core and devtools patch changesets, gate 14 probes for both option fields, and one `## 0.13: …`
  upgrade-guide entry added after the existing 0.13 entries.

## Claude's Discretion

- The structure that holds `early`'s message frames to `capacity`.
- The thrown messages' wording.
- How the tests split across describe blocks.
- A recursion or a loop for the prelude.

## Deferred Ideas

- A client-side cap on the prelude's size.
- A counted live drop.
- A gauge of the reader's lag.
