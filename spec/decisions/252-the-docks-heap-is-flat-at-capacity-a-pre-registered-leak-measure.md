# ADR-QD-252 — The dock's heap is flat at capacity: a pre-registered leak measure

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-252                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-14                                                         |
> | Status         | Accepted — supersedes ADR-QD-251 in part (F3's question only: whether the dock's memory is bounded); reads ADR-QD-034, ADR-QD-241, ADR-QD-242 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-14): Accepted, with F6 pre-registered in `examples/plain-page/bench/feed.criteria.json` in the same commit and before any F6 run (CCR-QD-609) |

---

## Context

[ADR-QD-251](./251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md)
pre-registered five large-feed criteria. Its F3 asked whether the dock's memory is bounded, and measured it as the heap after a
10-second run at 500 records/s over the heap after a 5,000-record backlog, at most 1.5. Its premise was "every model store is
bounded, so growth past that is a leak".

The measured run showed the premise does not hold for the page it runs on. The plain page's log capacity is 10,000 entries, so a
5,000-record backlog followed by 5,000 live records doubles the held log by design, and a log twice as long holds about twice the
memory without anything leaking. After the one defect the run found was fixed, F3 read 1.55, 1.54 and 1.93, and ADR-QD-251's
Measured section records it as `Known gap: F3 heap_growth_ratio`. A scratch run in the same section (not a judged measure) read the
heap at capacity after 30 s of the same feed and after 60 s: 27.35 MB, then 27.63 MB, with 15,000 more records evicted in between.

The owner's approval 5 of 2026-12-14 keeps F3 as that known gap with its bound untouched, and asks for a new measure, fixed before it
is run: the heap is flat once the log is at capacity. This record is that measure. F3's bound and measure stay as ADR-QD-251 wrote
them; this record supersedes ADR-QD-251 only in the question F3 was meant to answer.

## Decision

**F6: once the log is at capacity and has turned over, the heap after a 60-second window of live traffic is at most 1.05 times the
heap at the start of that window.** The criterion is committed as data in `examples/plain-page/bench/feed.criteria.json` in the same
commit as this record, before the harness measures it, under ADR-QD-251's rules: git order is the proof, bounds are inclusive, a
measure with no value is a miss, and no bound is retuned after a measurement.

### a. What a leak is, and what the measure compares

A store that is bounded holds at most its bound whatever passes through it. A leak is memory that something keeps after the entry it
belongs to has gone: a key in an index the eviction does not reach, a cache keyed by a record, a listener per entry. So a leak grows
with the records that have passed through the log, not with the records the log holds. The measure compares two readings of the same
held state, a full log of the same kind of record, taken before and after many records have passed through and been evicted. Anything
the eviction leaves behind is the difference.

Two things that are not a leak would also move such a comparison, and the scope is built so neither can:

- **A change in what the log holds.** ADR-QD-251 found a backlog record held costs about 1.2 KB and a live record about 2.2 KB (the
  live path builds per-entry state the backlog path does not). A window that starts on a log of backlog records and ends on a log of
  live records would grow by design. So the window starts only after the log has turned over to live records entirely.
- **Warm-up.** Compiled code, inline caches and the first allocations of every per-entry index grow in the first seconds of a live
  phase and then stop. The turnover above is long enough to cover them.

### b. The scope

One production scope, `capacity_rate_500`, on the plain page's production build served on `127.0.0.1:3233`, unthrottled, a fresh page:

1. **Fill to capacity.** The `qadi-bench` feed's backlog is 10,000 decisions. With the page's own 42 records that is past the log's
   10,000-entry capacity, so the log is full before any live record. The dock is opened by the toggle chord and the harness waits
   until the grid shows the full log (10,000 rows). No row is focused, so the grid follows the newest row.
2. **Turn over.** The harness starts the live phase at 500 records/s, the rate of ADR-QD-251's heaviest unthrottled run, for 99
   seconds. It waits 30 s: 15,000 live decisions, one and a half times the log, so at the first reading every held entry is a live
   record and the first turnover's warm-up is past.
3. **The window.** The first heap reading is taken at 30 s after the live phase starts, the second at 90 s, a 60-second window in
   which 30,000 live decisions pass through the log, three times its capacity. Both readings are taken under the same traffic, so
   whatever a frame holds in flight is in both. The live phase runs to 99 s, past the second reading, so it is never read at rest.
4. **The window carried its traffic.** At each reading the harness reads the newest drawn row's decision number (its resource,
   `doc-<i>`). The second minus the first must be at least 27,000, 90% of the window's 30,000. A run where it is less did not measure
   the window, and the scope fails with no value, which the reader prints as a miss. A heap that is flat because nothing passed
   through is not a pass.

Every evaluation id across the window has five digits (decisions 10,000 to 59,499), so the held records' text is the same width at
both readings.

### c. How the heap is read

As ADR-QD-251's harness reads it for F3, with two collections instead of one: Chromium's DevTools protocol `HeapProfiler.collectGarbage`
twice, then `Runtime.getHeapUsage`, whose `usedSize` is the reading. A second collection is taken because the dock holds state in
weak maps and weak references (the sightings rail's stand-ins among them): a first collection can find an entry unreachable only
after it clears the weak map entry that held it, and the second frees what the first exposed. Two readings that each run both
collections compare live sets, not collection timing.

### d. The measures

Three names join the reader's closed measure table (`scripts/bench/criteria.mjs`'s `MEASURES`) and the criteria file's
`measure_names`:

| Measure | Unit | What it is |
| ------- | ---- | ---------- |
| `heap_window_ratio` | ratio | the second reading over the first |
| `heap_window_start_mb` | MB | the first reading, in units of 1,048,576 bytes |
| `heap_window_end_mb` | MB | the second reading, in the same unit |

| Criterion | Measure | Operator | Bound | Unit | Scope | Judged |
| --------- | ------- | -------- | ----- | ---- | ----- | ------ |
| F6 | `heap_window_ratio` | `<=` | 1.05 | ratio | `capacity_rate_500` | judged |
| F6 | `heap_window_start_mb` | none | none | MB | `capacity_rate_500` | recorded, not judged |
| F6 | `heap_window_end_mb` | none | none | MB | `capacity_rate_500` | recorded, not judged |

The two readings are records so the Measured section can state the difference in megabytes beside the ratio. The development build
has no F6 scope: what a viewer's production dock keeps is the question, and React's development checks retain their own diagnostics.

### e. The bound, and why 1.05

The bound is chosen from what it must catch and what it must tolerate, before any F6 run:

- **What it must catch.** The window evicts 30,000 records. A leak of `b` bytes per evicted record grows the heap by `30,000 x b`.
  At a heap near the 27 MB the scratch readings above saw at capacity, a bound of 1.05 allows about 1.35 MB, so it catches any leak of
  about 45 bytes per record or more. That is less than one retained small object: a `Map` entry whose key is a record's id string
  alone costs more. The kinds of leak a per-entry index makes (a key, an entry, a closure per record) are each above it. A leak that
  grows with time and not with records (a timer, a listener per frame) is caught if it keeps 23 KB a second or more.
- **What it must tolerate.** Two readings of the same live set after forced collections are not identical: the allocator's pages,
  code compiled late, and the few records in flight under the stream differ. The one known pair of such readings, ADR-QD-251's
  scratch 27.35 MB and 27.63 MB, differ by 1.0%. A bound at five times that keeps a pass from being a coin toss on a shared host
  whose load ADR-QD-251 saw reach a 1-minute average of 114.
- **Why not tighter.** A bound of 1.01 would sit on the one known pair's difference and would judge the allocator, not the dock.
- **Why not looser.** At 1.10 the smallest caught leak doubles to about 90 bytes per record, past a single small retained entry.

The bound is a ratio and not a fixed number of megabytes so that it scales with what the log holds: a heavier record makes both
readings and the tolerance larger together. It is inclusive: a ratio of exactly 1.05 passes. A ratio below 1 passes.

### f. The harness and the reader

`examples/plain-page/bench/feed.measure.ts` gains the `capacity_rate_500` scope, written into `bench/results/production.json` beside
the F1 to F5 scopes, and `pnpm --filter @qadi/example-plain-page bench` runs and judges it with them. The bench feed's longest live
phase (`MAX_SECONDS` in `fixture/Backlog.ts`) rises from 60 to 99 seconds, the most its cookie grammar's two digits can say, so the
live phase outlasts the second reading. The reader is unchanged but for the three names: `node scripts/bench/criteria.mjs --measures`
judges F6 by the same `<=` rule, and its self-test (gate 34, `node scripts/bench/criteria.mjs --self-test`) gains F6's pass, its
miss, its bound met exactly, its missing value and a run naming an F6 measure outside the table.

### g. A miss

A miss of F6 is a defect: something keeps memory per record the log no longer holds. It is investigated with the sampling heap
profiler (`HeapProfiler.startSampling` and `stopSampling`), not a heap snapshot, which hangs on Chromium 158 after a live phase. A fix
is made with a test that fails before it, and the scope is run again. A miss that cannot be fixed is recorded as a known gap in the
Measured section below. The bound does not move.

## Consequences

- (+) The question F3 was meant to answer is asked as a leak question: growth with records passed, not with records held.
- (+) F3's record stands as written, with its bound, and its known gap is not retold as a pass.
- (+) A flat heap with no traffic cannot pass: the window's traffic is read from the page.
- (−) `pnpm bench` runs about two minutes longer.
- (−) A leak under about 45 bytes per record passes. Finding one that small needs a longer window, which would be a new record.

## What enforces it

The criterion in `examples/plain-page/bench/feed.criteria.json`, committed with this record before any F6 run; the reader's closed
measure table and its self-test, gate 34 (`node scripts/bench/criteria.mjs --self-test`), run by `pnpm check`; and the harness,
run by `pnpm bench`, which stays out of `pnpm check` (ADR-QD-034).

## Measured

Not run yet. The plan that first runs the `capacity_rate_500` scope writes every line the reader prints here, with the host, the
versions, the measured commit, the criteria file's commit and the 1-minute load average of each run.

## Related

[ADR-QD-034](./034-the-switch-exception-is-measured.md),
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md) and
[ADR-QD-251](./251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md).
