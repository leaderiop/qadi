# ADR-QD-253 — The dock's live set is flat at capacity: the last leak measure

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-253                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-14                                                         |
> | Status         | Accepted — supersedes ADR-QD-252 in part (the question only: whether the dock's memory is bounded; F6 stays recorded there); reads ADR-QD-251 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-14): Accepted, with F7 pre-registered in `examples/plain-page/bench/feed.criteria.json` in the same commit and before any F7 run (CCR-QD-610) |

---

## Context

The question is whether the dock's memory is bounded: whether anything keeps memory per record after the log has evicted the record.
It has been asked twice.

- [ADR-QD-251](./251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md)'s
  F3 compared the heap after a live run with the heap after a backlog. On a page whose log capacity is 10,000 the run fills the log,
  so F3 measured the log's growth by design. It is a known gap there, its bound untouched.
- [ADR-QD-252](./252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md)'s F6 compared two used-heap readings, at 30 s
  and at 90 s of a 500 records/s live phase past a full, turned-over log, at most 1.05. It read 1.131, 0.983 and 1.138. Its
  investigation found no leak: the objects allocated during the live phase and still alive after two forced collections stayed at
  16.6 to 17.3 MB from 20 s to 97 s, by the sampling heap profiler. What moved F6 was a single used-heap reading dipping 4 to 5 MB
  when V8 flushes compiled code (the dips vanish under `--no-flush-bytecode`), and both misses began on such a dip. F6 is a known gap
  there, its bound untouched.

The owner's approval 6 of 2026-12-14 keeps F6 as that known gap and asks for one final measure, fixed before it is run: the sampling
heap profiler's live total, read as the median of five readings at each end of the window. This record is that measure.

**This is the last measure for this question.** If F7 misses, the miss is recorded in the Measured section below with its evidence
and the phase moves on. No later record re-asks the question with another measure or another bound.

## Decision

**F7: over the same 60-second window as F6, the median of five readings of the sampling heap profiler's live total at the window's
end is at most 1.05 times the median of five at its start.** The criterion is committed as data in
`examples/plain-page/bench/feed.criteria.json` in the same commit as this record, before the harness measures it, under ADR-QD-251's
rules: git order is the proof, bounds are inclusive, a measure with no value is a miss, and no bound is retuned after a measurement.

### a. Why the live total

A leak is memory something keeps for a record the log no longer holds. Every such retention is an object allocated while records pass
through: an entry, a key, a closure, or the larger backing store a growing map or array reallocates. The sampling heap profiler
records a sample of the objects allocated after it starts and drops a sample when its object is collected, so after forced
collections its samples are the allocations of the live phase that are still alive. Once the log has turned over, those are every
held record and everything derived from it, plus anything leaked; compiled code and bytecode, which moved F6, are not in them.

### b. The scope

F6's conditions on a page of its own, scope `capacity_sampled_rate_500`: the plain page's production build on `127.0.0.1:3233`,
unthrottled, a fresh page, a `qadi-bench` feed of a 10,000-decision backlog (the log at its 10,000-entry capacity), the dock opened
by the toggle chord with no row focused (the grid follows the newest row), then live records at 500 records/s for 99 s. The window is
F6's: centred on 30 s and 90 s after the live phase starts, 60 s apart, about 30,000 decisions evicted between, three times the log.

It is a separate page from F6's `capacity_rate_500`, not the same one: the profiler and F7's extra collections would change F6's two
readings, and F6 keeps the page it was pre-registered on.

The window carried its traffic, as F6 requires: the newest drawn row's decision number (`doc-<i>`), read at the third start reading and
the third end reading, must move on by at least 27,000. Otherwise the ratio is written `null`, a miss.

### c. How the live total is read

The exact calls, over Chromium's DevTools protocol on the page's session:

1. Once, after the grid shows the full log and immediately before the live phase is started: `HeapProfiler.enable`, then
   `HeapProfiler.startSampling` with `samplingInterval: 8192` (the investigation's interval) and no other parameter, so samples of
   objects a collection frees are dropped.
2. Each reading: `HeapProfiler.collectGarbage` twice, then `HeapProfiler.getSamplingProfile`. The live total is the sum of the
   `size` of every entry of the returned profile's `samples`, in bytes. The sampling is never stopped between readings.
3. Five readings at each end, 2 s apart start to start: at 26, 28, 30, 32 and 34 s after the live phase starts, and at 86, 88, 90,
   92 and 94 s. Each end's value is the median of its five. The first start reading is 6 s past the log's turnover (20 s at 500
   records/s), and the last end reading 5 s before the live phase ends at 99 s, so every reading is of a full log of live records
   under the same traffic.

### d. The measures

Three names join the reader's closed measure table (`scripts/bench/criteria.mjs`'s `MEASURES`) and the criteria file's
`measure_names`:

| Measure | Unit | What it is |
| ------- | ---- | ---------- |
| `live_total_ratio` | ratio | the end median over the start median |
| `live_total_start_mb` | MB | the start median, in units of 1,048,576 bytes |
| `live_total_end_mb` | MB | the end median, in the same unit |

| Criterion | Measure | Operator | Bound | Unit | Scope | Judged |
| --------- | ------- | -------- | ----- | ---- | ----- | ------ |
| F7 | `live_total_ratio` | `<=` | 1.05 | ratio | `capacity_sampled_rate_500` | judged |
| F7 | `live_total_start_mb` | none | none | MB | `capacity_sampled_rate_500` | recorded, not judged |
| F7 | `live_total_end_mb` | none | none | MB | `capacity_sampled_rate_500` | recorded, not judged |

### e. The bound, and why 1.05

Chosen before any F7 run, from what it must tolerate and what it must catch:

- **What it must tolerate: the known spread.** ADR-QD-252's investigation read this live total nine times on one page, from 20 s to
  97 s, at 16.62 to 17.31 MB. That spread has two sources. The sampler is statistical: at an 8 KB interval about 2,100 samples stand
  for 17 MB, so a fresh set of held records (the log turns over every 20 s) is counted with an error near 2%. And which derived views
  a frame holds at the instant of a collection differs from one reading to the next. The worst ratio two single readings inside that
  spread can make is 17.31 / 16.62 = 1.042. A median of five sits inside the spread, so two medians at opposite ends of it still make
  at most 1.042. A bound of 1.05 holds even then, with room for a spread somewhat wider on a busier host.
- **What it must catch.** The live total is about 17 MB, so 1.05 allows about 0.85 MB of growth across a window that evicts 30,000
  records: it catches a leak of about 30 bytes per evicted record or more, less than one retained small object, and growth with time
  of about 15 KB a second or more.
- **Why not tighter.** A bound under 1.042 could be missed by two medians that both lie inside the spread already measured on a flat
  live set, which would judge the sampler, not the dock.
- **Why not looser.** At 1.10 the smallest caught leak doubles to about 60 bytes per record.

The bound is inclusive: a ratio of exactly 1.05 passes. A ratio below 1 passes.

### f. The harness and the reader

`examples/plain-page/bench/feed.measure.ts` gains the `capacity_sampled_rate_500` scope, written into `bench/results/production.json`,
and `pnpm --filter @qadi/example-plain-page bench` runs and judges it with the others. The reader is unchanged but for the three names:
`node scripts/bench/criteria.mjs --measures` judges F7 by the same `<=` rule, and its self-test (gate 34,
`node scripts/bench/criteria.mjs --self-test`) gains F7's pass, its miss, its bound met exactly, its missing value and a run naming an
F7 measure outside the table.

### g. A miss

A miss of F7 is recorded in the Measured section below with its evidence: the ten readings, the profile's largest growing allocation
sites, and anything a fix would need. It is not re-measured under another measure or bound, and no later record supersedes this one
for this question. The bound does not move.

## Consequences

- (+) The leak question is judged on the objects the dock keeps alive, not on V8's compiled code.
- (+) F3 and F6 stay recorded as they were measured, with their bounds.
- (+) The question is closed after this measure, whatever it reads.
- (−) `pnpm bench` runs about two minutes longer again.
- (−) The sampler counts by sample: a leak under about 30 bytes per record passes.

## What enforces it

The criterion in `examples/plain-page/bench/feed.criteria.json`, committed with this record before any F7 run; the reader's closed
measure table and its self-test, gate 34 (`node scripts/bench/criteria.mjs --self-test`), run by `pnpm check`; and the harness, run by
`pnpm bench`, which stays out of `pnpm check` (ADR-QD-034).

## Measured

Not run yet. The plan that first runs the `capacity_sampled_rate_500` scope writes every line the reader prints here, with the host,
the versions, the measured commit, the criteria file's commit and the 1-minute load average of each run.

## Related

[ADR-QD-034](./034-the-switch-exception-is-measured.md),
[ADR-QD-251](./251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md) and
[ADR-QD-252](./252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md).
