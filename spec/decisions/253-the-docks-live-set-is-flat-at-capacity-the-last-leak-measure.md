# ADR-QD-253 — The dock's live set is flat at capacity: the last leak measure

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-253                                                       |
> | Revision       | 1.2                                                                |
> | Effective Date | 2026-12-14                                                         |
> | Status         | Accepted — supersedes ADR-QD-252 in part (the question only: whether the dock's memory is bounded; F6 stays recorded there); reads ADR-QD-251 |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.2 (2026-12-15): Measured: a run after the fix wave removed the per-update walks, three repeats, every printed line kept; no bound changed (CCR-QD-615)<br>1.1 (2026-12-14): Measured: F7's run, three repeats, every printed line; F7 passes in all three, the question closed (CCR-QD-610 extended)<br>1.0 (2026-12-14): Accepted, with F7 pre-registered in `examples/plain-page/bench/feed.criteria.json` in the same commit and before any F7 run (CCR-QD-610) |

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

The first and only measured run (CCR-QD-610): `pnpm --filter @qadi/example-plain-page bench < /dev/null` three times on one commit,
every line the reader (`node scripts/bench/criteria.mjs --measures`) printed kept verbatim. F1 to F6 are judged in ADR-QD-251 and
ADR-QD-252; their lines are kept because the reader printed them. No bound, measure or scope was changed after a measurement.

**Host and inputs.** The host of ADR-QD-251's Measured section: macOS 26.6.2 on an Apple M3 Pro, `Darwin arm64`, Node v26.13.0,
Chromium 158.0.8127.18 headless from Playwright 1.65.0, Vite 8.1.5. The measured commit is `bc86dc536a63e60fdb11a78a4d5c2df3176bb116` (the harness's F7 scope), and
`feed.criteria.json` is the file committed in `2ad6e9fbb314721e58f11ec6022594d4d2da1671`, with this record, unchanged since. The host was heavily shared: the
1-minute load average at the `capacity_sampled_rate_500` scope was 91.94, 13.06 and 155.05 in the three repeats, and over the
production scopes of each repeat it ranged 4.28 to 91.94, 13.06 to 84.41 and 129.83 to 162.18.

**The printed lines.** Columns, tab-separated: criterion, measure, value, operator, bound, verdict, scope. A record prints `-` for its
operator and bound and `RECORDED` for its verdict.

```text
# run 1 bc86dc536a63e60fdb11a78a4d5c2df3176bb116 repeat 1 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD bc86dc536a63e60fdb11a78a4d5c2df3176bb116; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 91.94
F1	frame_p95_ms	16.800000000000182	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	30.09999990463257	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.799999999999727	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	35.59999990463257	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	301.7000000476837	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.9450606851956815	<=	1.5	MISS	rate_500
F4	frame_p95_ms	50	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	70.39999997615814	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	1.123397474168836	<=	1.05	MISS	capacity_rate_500
F7	live_total_ratio	1.0151075918449017	<=	1.05	PASS	capacity_sampled_rate_500
F5	frame_p95_ms	83.40000000000146	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	20.5	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	209.60000002384186	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	39	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	59.89999997615814	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	74	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.581539335448634	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	31.787342071533203	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	35.70981979370117	-	-	RECORDED	capacity_rate_500
F7	live_total_start_mb	17.234272003173828	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	17.494640350341797	-	-	RECORDED	capacity_sampled_rate_500
# run 1 bc86dc536a63e60fdb11a78a4d5c2df3176bb116 repeat 2 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD bc86dc536a63e60fdb11a78a4d5c2df3176bb116; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 13.06
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	34.299999952316284	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	35.800000071525574	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	332.7999999523163	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.5439098731134129	<=	1.5	MISS	rate_500
F4	frame_p95_ms	66.60000000000036	<=	66.8	PASS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	92.79999995231628	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	1.1488357629947121	<=	1.05	MISS	capacity_rate_500
F7	live_total_ratio	1.0109919075665148	<=	1.05	PASS	capacity_sampled_rate_500
F5	frame_p95_ms	100	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	20.100000023841858	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	231.5	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999727	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	36.699999928474426	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	195	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	55	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	71	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5320213071683715	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	31.883590698242188	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	36.62900924682617	-	-	RECORDED	capacity_rate_500
F7	live_total_start_mb	17.279766082763672	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	17.469703674316406	-	-	RECORDED	capacity_sampled_rate_500
# run 1 bc86dc536a63e60fdb11a78a4d5c2df3176bb116 repeat 3 of 3; 2026-12-14; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD bc86dc536a63e60fdb11a78a4d5c2df3176bb116; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 155.05
F1	frame_p95_ms	16.799999999999272	<=	33.4	PASS	rate_50
F1	keypress_to_paint_p95_ms	34.700000047683716	<=	100	PASS	rate_50
F1	longest_task_ms	0	<=	200	PASS	rate_50
F1	max_row_elements	24	<=	100	PASS	rate_50
F1	focus_kept	true	==	true	PASS	rate_50
F1	frame_p95_ms	16.800000000000182	<=	33.4	PASS	rate_500
F1	keypress_to_paint_p95_ms	49.5	<=	100	PASS	rate_500
F1	longest_task_ms	0	<=	200	PASS	rate_500
F1	max_row_elements	24	<=	100	PASS	rate_500
F1	focus_kept	true	==	true	PASS	rate_500
F2	open_to_interactive_ms	358.2999999523163	<=	1000	PASS	backlog_5000
F3	heap_growth_ratio	1.5424754708667407	<=	1.5	MISS	rate_500
F4	frame_p95_ms	83.39999999999964	<=	66.8	MISS	cpu_4x_rate_50
F4	keypress_to_paint_p95_ms	101.60000002384186	<=	200	PASS	cpu_4x_rate_50
F4	focus_kept	true	==	true	PASS	cpu_4x_rate_50
F5	presses_painted	60	==	60	PASS	cpu_4x_rate_500
F5	focus_kept	true	==	true	PASS	cpu_4x_rate_500
F6	heap_window_ratio	0.8734273413800683	<=	1.05	PASS	capacity_rate_500
F7	live_total_ratio	0.9968616137024207	<=	1.05	PASS	capacity_sampled_rate_500
F5	frame_p95_ms	133.29999999999927	-	-	RECORDED	cpu_4x_rate_500
F5	keypress_to_paint_p95_ms	24.399999976158142	-	-	RECORDED	cpu_4x_rate_500
F2	open_to_interactive_ms	229.89999997615814	-	-	RECORDED	dev_backlog_5000
F1	frame_p95_ms	16.799999999999272	-	-	RECORDED	dev_rate_50
F1	keypress_to_paint_p95_ms	36.39999997615814	-	-	RECORDED	dev_rate_50
F1	longest_task_ms	0	-	-	RECORDED	dev_rate_50
F1	max_row_elements	24	-	-	RECORDED	dev_rate_50
F1	focus_kept	true	-	-	RECORDED	dev_rate_50
F1	frame_p95_ms	33.399999999999636	-	-	RECORDED	dev_rate_500
F1	keypress_to_paint_p95_ms	72.20000004768372	-	-	RECORDED	dev_rate_500
F1	longest_task_ms	73	-	-	RECORDED	dev_rate_500
F1	max_row_elements	24	-	-	RECORDED	dev_rate_500
F1	focus_kept	true	-	-	RECORDED	dev_rate_500
F3	heap_growth_ratio	1.5377278835485528	-	-	RECORDED	dev_rate_500
F6	heap_window_start_mb	36.5673713684082	-	-	RECORDED	capacity_rate_500
F6	heap_window_end_mb	31.938941955566406	-	-	RECORDED	capacity_rate_500
F7	live_total_start_mb	17.78392791748047	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	17.72811508178711	-	-	RECORDED	capacity_sampled_rate_500
```

The harness's own lines for F7, one pair per repeat: the ten live totals in MB, and the window's traffic.

```text
production capacity_sampled_rate_500: live totals MB start 17.15 17.23 17.75 17.58 17.18, end 17.72 17.49 17.78 16.99 16.67
production capacity_sampled_rate_500: newest decision 24987 -> 54978, 29991 passed
production capacity_sampled_rate_500: live totals MB start 17.63 17.24 17.60 17.28 17.06, end 17.49 17.56 16.98 17.10 17.47
production capacity_sampled_rate_500: newest decision 25030 -> 54983, 29953 passed
production capacity_sampled_rate_500: live totals MB start 17.88 17.78 17.63 17.54 17.91, end 17.88 17.73 17.88 17.71 17.42
production capacity_sampled_rate_500: newest decision 25055 -> 54976, 29921 passed
```

**F7: PASS** in all three repeats: 1.015, 1.011 and 0.997 against 1.05. The medians were 17.23 to 17.49 MB, 17.28 to 17.47 MB and
17.78 to 17.73 MB, and each window carried about 30,000 decisions, above the 27,000 required. The thirty single readings lie between
16.67 and 17.91 MB, a spread like the one ADR-QD-252's investigation measured, and no repeat's end readings sit above its start
readings as a set. The dock's live set is flat at capacity: no leak.

Recorded, not judged here: F6 read 1.123, 1.149 and 0.873 (ADR-QD-252's known gap; the third repeat's first reading was the high one
this time), F3 read 1.95, 1.54 and 1.54 (ADR-QD-251's known gap), and in the third repeat, at a 1-minute load of 129.83 to 162.18,
ADR-QD-251's F4 frame p95 read 83.4 ms against 66.8. That F4 line is ADR-QD-251's to judge; it passed in that record's run 2 and in
the first two repeats here, at lower loads.

This closes the question of whether the dock's memory is bounded, as section g and the owner's approval 6 decided: F3 and F6 stay
recorded as known gaps of their measures, and F7 passes.
**Run 2: after the fix wave removed the per-update walks (2026-12-15, CCR-QD-615).** ADR-QD-251's run 3 (its Measured section
holds every line the reader printed); F7's lines are kept here. F7 passes in all three repeats: 1.024, 1.027 and 0.976 against 1.05.
No bound, measure or scope was changed.

**Host and inputs.** The same host as the runs above: Darwin arm64, Node v26.13.0, Chromium 158.0.8127.18 headless from Playwright 1.65.0. The measured commit is `43f2d30d384e741160ed499fe30bbeb97e08df89`, which holds the four walk removals (`562b3eeb7`, `38fcaa24f`, `af1f5f04f`, `ad248b9b7`) and nothing after them that the benchmark reads, and `feed.criteria.json` is the file committed in `2ad6e9fbb314721e58f11ec6022594d4d2da1671`, unchanged. The host was quiet: the harness prints the load average as each scope starts, and the 1-minute figure over each whole repeat ranged 3.24 to 4.41, 2.49 to 3.56, 2.33 to 4.81.

```text
# run 2 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 1 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 3.67
F7	live_total_ratio	1.0240753348582152	<=	1.05	PASS	capacity_sampled_rate_500
F7	live_total_start_mb	13.772331237792969	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	14.103904724121094	-	-	RECORDED	capacity_sampled_rate_500
# run 2 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 2 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 3.56
F7	live_total_ratio	1.0274373159494798	<=	1.05	PASS	capacity_sampled_rate_500
F7	live_total_start_mb	13.608150482177734	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	13.981521606445312	-	-	RECORDED	capacity_sampled_rate_500
# run 2 43f2d30d384e741160ed499fe30bbeb97e08df89 repeat 3 of 3; 2026-12-15; Darwin arm64; node v26.13.0; Chromium 158.0.8127.18; Playwright 1.65.0; HEAD 43f2d30d384e741160ed499fe30bbeb97e08df89; feed.criteria.json 2ad6e9fbb314721e58f11ec6022594d4d2da1671; 1-minute load at capacity_sampled_rate_500 2.85
F7	live_total_ratio	0.9756714155918762	<=	1.05	PASS	capacity_sampled_rate_500
F7	live_total_start_mb	14.203792572021484	-	-	RECORDED	capacity_sampled_rate_500
F7	live_total_end_mb	13.858234405517578	-	-	RECORDED	capacity_sampled_rate_500
```


## Related

[ADR-QD-034](./034-the-switch-exception-is-measured.md),
[ADR-QD-251](./251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md) and
[ADR-QD-252](./252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md).
