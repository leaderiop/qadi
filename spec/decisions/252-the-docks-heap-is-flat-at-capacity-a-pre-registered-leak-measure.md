# ADR-QD-252 — The dock's heap is flat at capacity: a pre-registered leak measure

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-252                                                       |
> | Revision       | 1.3                                                                |
> | Effective Date | 2026-12-14                                                         |
> | Status         | Accepted — supersedes ADR-QD-251 in part (F3's question only: whether the dock's memory is bounded); reads ADR-QD-034, ADR-QD-241, ADR-QD-242; superseded in part by ADR-QD-253 (the question only; F6 stays recorded here) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.3 (2026-12-15): Measured: a run after the fix wave removed the per-update walks, three repeats, every printed line kept; no bound changed (CCR-QD-615)<br>1.2 (2026-12-14): Superseded in part by ADR-QD-253: the question is asked a last time as F7 there; F6's measure, bound and known gap stand (CCR-QD-610)<br>1.1 (2026-12-14): Measured: F6's first run, three repeats, every printed line; F6 a known gap, no leak found (CCR-QD-609 extended)<br>1.0 (2026-12-14): Accepted, with F6 pre-registered in `examples/plain-page/bench/feed.criteria.json` in the same commit and before any F6 run (CCR-QD-609) |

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

The first measured run (CCR-QD-609): `pnpm --filter @qadi/example-plain-page bench < /dev/null` three times on one commit, every line
the reader (`node scripts/bench/criteria.mjs --measures`) printed kept verbatim. F1 to F5 are ADR-QD-251's and are judged there; their
lines are kept because the reader printed them. No bound, measure or scope was changed after a measurement, and a miss is a miss.

**Host and inputs.** The host of ADR-QD-251's Measured section: macOS 26.6.2 on an Apple M3 Pro, `Darwin arm64`, Node v26.13.0,
Chromium 158.0.8127.18 headless from Playwright 1.65.0, Vite 8.1.5. The measured commit is `bbceb6526296e0fe5081430c035d58ae3efbac9c` (the harness's F6 scope), and
`feed.criteria.json` is the file committed in `f4c827771b838ff9a980e04bcf97697c00f79ed0`, with this record, unchanged since. The host was shared: the harness prints
the load average as each scope starts, and the 1-minute figure at the `capacity_rate_500` scope was 3.63, 26.44 and 6.85 in the three
repeats (3.6 to 52.4 over each whole run).

**The printed lines.** Columns, tab-separated: criterion, measure, value, operator, bound, verdict, scope. A record prints `-` for its
operator and bound and `RECORDED` for its verdict.

```text
# run 1 bbceb6526296e0fe5081430c035d58ae3efbac9c repeat 1 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD bbceb6526296e0fe5081430c035d58ae3efbac9c; feed.criteria.json f4c827771b838ff9a980e04bcf97697c00f79ed0; 1-minute load at capacity_rate_500 3.63
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	31.200000047683716	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	35	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	311.2000000476837	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.5439314511122917	<=	1.5	MISS	rate_500
F4	frame_p95_ms	50	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	70.5	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	1.1308025201885796	<=	1.05	MISS	capacity_rate_500
F5	frame_p95_ms	83.40000000000146	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	113.19999992847443	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	234.5	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	37.89999997615814	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.30000000000109	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	52.89999997615814	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	69	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5106023349720406	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	31.691707611083984	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	35.83706283569336	-	-	RECORDED	capacity_rate_500
# run 1 bbceb6526296e0fe5081430c035d58ae3efbac9c repeat 2 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD bbceb6526296e0fe5081430c035d58ae3efbac9c; feed.criteria.json f4c827771b838ff9a980e04bcf97697c00f79ed0; 1-minute load at capacity_rate_500 26.44
F1	frame_p95_ms	16.700000000000728	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	24.299999952316284	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	41.39999997615814	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	374	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.9549097141826164	<=	1.5	MISS	rate_500
F4	frame_p95_ms	66.79999999999927	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	89.79999995231628	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	0.9826218779502357	<=	1.05	PASS	capacity_rate_500
F5	frame_p95_ms	116.70000000000073	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	22.699999928474426	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	206.80000007152557	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.700000000000728	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	36.39999997615814	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	16.799999999999727	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	39.300000071525574	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	52	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5085594939292377	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	37.00041580200195	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	36.357418060302734	-	-	RECORDED	capacity_rate_500
# run 1 bbceb6526296e0fe5081430c035d58ae3efbac9c repeat 3 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD bbceb6526296e0fe5081430c035d58ae3efbac9c; feed.criteria.json f4c827771b838ff9a980e04bcf97697c00f79ed0; 1-minute load at capacity_rate_500 6.85
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	32.59999990463257	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	35.200000047683716	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	280.60000002384186	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.8650023753697147	<=	1.5	MISS	rate_500
F4	frame_p95_ms	50.100000000000364	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	66.60000002384186	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	1.1380332860269973	<=	1.05	MISS	capacity_rate_500
F5	frame_p95_ms	83.40000000000055	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	115.60000002384186	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	230.39999997615814	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.700000000000728	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	36.300000071525574	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	139	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	59.700000047683716	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	59	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5053991619519298	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	32.161197662353516	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	36.60051345825195	-	-	RECORDED	capacity_rate_500
```

The harness's own line for the window's traffic, one per repeat: the newest drawn row's decision moved from 24,990 to 54,995 (30,005
passed), from 25,026 to 55,005 (29,979) and from 24,985 to 54,983 (29,998), each above the 27,000 the scope requires.

**F6: MISS** in two of three repeats: 1.131, 0.983 and 1.138 against 1.05. The readings were 31.69 to 35.84 MB, 37.00 to 36.36 MB and
32.16 to 36.60 MB. F3, recorded and not judged here, missed again (1.54, 1.95 and 1.87) and stays ADR-QD-251's known gap. Every other
judged measure passed.

**The investigation (section g).** A scratch probe kept outside the repository drove the same production build on `127.0.0.1:3233`
with the same feed (a 10,000-record backlog, then 500 records/s for 99 s), read the heap the way section c does every 10 s, and ran
the sampling heap profiler (`HeapProfiler.startSampling`, then `getSamplingProfile` after the two collections of each reading).

- At capacity, before the live phase, the heap was 16.2 MB. From 20 s on the readings did not trend: 35.21, 35.22, 34.88, 34.53,
  30.96, 35.34, 35.56 and 35.34 MB at 30 to 97 s in one probe, and 34.87, 35.27, 35.53, 30.33, 35.01, 34.90, 35.20 and 35.25 MB in
  another. A single reading falls 4 to 5 MB below the others now and then, and comes back.
- The objects allocated since the live phase began and still alive after the two collections, by the sampling profile, were 17.25,
  16.62, 16.89, 17.31, 17.01, 16.72, 17.31, 16.91 and 16.90 MB at 20 to 97 s: flat within 2% while more than 38,000 decisions passed
  through the log. Sampled from 30 s, the live total was 17.18 MB at 60 s and 17.14 MB at 90 s. Single allocation sites moved by up to
  about 1 MB either way between the two, as which records and derived views were held at that instant changed, and summed to -0.04 MB.
- What moves a reading is memory the sampler does not see. With V8's bytecode flushing off (`--js-flags=--no-flush-bytecode`), the
  readings from 20 s on stayed between 34.01 and 35.72 MB with no dip; with it on, as in a viewer's browser and the harness, a
  reading dips when compiled code is flushed and the next rebuilds it.

Known gap: F6 heap_window_ratio. It misses in two of three repeats, and in both the first reading fell in such a dip (31.69 and
32.16 MB) and the second did not (35.84 and 36.60 MB); the repeat whose readings both sat on the plateau reads 0.98. No leak was
found: the dock's live set is flat at capacity. Section e's tolerance rested on the one known pair of readings, which differed by
1.0%, and that premise was wrong: two readings of one live set under traffic differ by up to about 15% while V8 flushes compiled
code, and by up to about 5% without it. So the measure as pre-registered, one pair of used-heap readings, judges V8's code flushing as
much as the dock. Its bound does not move, and a measure that would not (a median of several readings, or the sampled live total)
needs a record that supersedes this one. This gap goes to the owner before the phase closes (ADR-QD-251 section m).

> **Superseded in part 2026-12-14 ([ADR-QD-253](./253-the-docks-live-set-is-flat-at-capacity-the-last-leak-measure.md)):**
> the question, whether the dock's memory is bounded, is asked there for the last time as F7: the sampling heap profiler's live total
> over the same window, the median of five readings at each end, at most 1.05, pre-registered before any F7 run. F6's measure, bound
> and known gap above stand as written.
**Run 2: after the fix wave removed the per-update walks (2026-12-15, CCR-QD-615).** ADR-QD-251's run 3 (its Measured section
holds every line the reader printed); F6's lines are kept here. With the per-update walks gone, F6 passes in all three repeats:
1.012, 1.012 and 1.015 against 1.05 (run 1: 1.13, 0.98 and 1.14, a miss in two of three). No bound, measure, window or scope was changed; the
known gap above is kept as the record of run 1, and ADR-QD-253's F7 is still the measure this question closed on.

**Host and inputs.** The same host as the runs above: Darwin arm64, Node v26.13.0, Chromium 158.0.8127.18 headless from Playwright 1.65.0. The measured commit is `43f2d30d384e741160ed499fe30bbeb97e08df89`, which holds the four walk removals (`562b3eeb7`, `38fcaa24f`, `af1f5f04f`, `ad248b9b7`) and nothing after them that the benchmark reads, and `feed.criteria.json` is the file committed in `2ad6e9fbb314721e58f11ec6022594d4d2da1671`, unchanged. The host was quiet: the harness prints the load average as each scope starts, and the 1-minute figure over each whole repeat ranged 3.24 to 4.41, 2.49 to 3.56, 2.33 to 4.81.

```text
# run 2 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 1 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 3.67
F6	heap_window_ratio	1.0117089319768193	<=	1.05	PASS	capacity_rate_500
F6	heap_window_start_mb	27.57876968383789	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	27.901687622070312	-	-	RECORDED	capacity_rate_500
# run 2 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 2 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 3.56
F6	heap_window_ratio	1.011662016524406	<=	1.05	PASS	capacity_rate_500
F6	heap_window_start_mb	27.678268432617188	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	28.001052856445312	-	-	RECORDED	capacity_rate_500
# run 2 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 3 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 2.85
F6	heap_window_ratio	1.0149927011682813	<=	1.05	PASS	capacity_rate_500
F6	heap_window_start_mb	27.69495391845703	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	28.11017608642578	-	-	RECORDED	capacity_rate_500
```


## Related

[ADR-QD-034](./034-the-switch-exception-is-measured.md),
[ADR-QD-241](./241-the-dock-model-is-public-incremental-batched-through-an-injected-frame-bounded-and-counts-its-drops-by-stage.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md),
[ADR-QD-251](./251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md) and
[ADR-QD-253](./253-the-docks-live-set-is-flat-at-capacity-the-last-leak-measure.md).
