# Phase 102 bench note (the base bench, the key-cost spike, the bound and the storage shape)

This record is made by plan 102-01, before any `packages/*/src` edit. It holds what the design is chosen from: the ten
workloads run once on the phase base, a spike of what a snapshot key costs per lookup, the bound on the key's length, and the
storage shape. The A/B of record (the phase's source against this base, gated at no workload above +5% and a geometric mean
at most +2%) follows in plan 102-06 and is appended below this note; nothing here is that gate.

The phase base is `2a13f6b00c58a7a3fa5304130cc64dc171240b37` (`102-mutation-base.json`'s `phase_base`). The ten workloads are the
keys of `bench/workloads.txt`, committed with the five new bench blocks in `test(102-01)` before this note.

## Base bench (informational, not the gate)

One run of `pnpm exec vitest bench --run packages/core/bench/DecisionCache.bench.ts`, no `-t` filter, on the unchanged
`packages/core/src` (10 of 10 passed, every new block's setup assertions held). That command's default reporter prints no
figures, so the figures below are from a second run of the same file with `--reporter=json --outputFile=<scratch>`, which is how
`ab.sh` reads a run. The bench timer's resolution is about 41.7 ns (the minima are multiples of it), and the host was not quiet
(see the end of this section).

| # | Workload | Bench name | min (µs) | p50 (µs) |
| - | -------- | ---------- | -------- | -------- |
| 1 | hit | repeated lookup, same subject/policy/resource | 7.625 | 8.291 |
| 2 | hit, realistic tree | repeated lookup, same subject/tree/resource | 9.250 | 10.083 |
| 3 | hit, fresh-but-equal subject per lookup | distinct-but-equal subject object per call | 14.333 | 15.666 |
| 4 | miss | distinct policy per call, cache grows across the run | 14.709 | 17.500 |
| 5 | miss, capacity-bound | distinct policy per call, each insert evicts the oldest | 14.625 | 16.958 |
| 6 | hit, an eight-attribute subject | repeated lookup, subject with nested object and array attributes | 8.041 | 9.167 |
| 7 | hit, an eight-field resource | repeated lookup, same eight-field resource | 8.583 | 9.541 |
| 8 | hit, a 64-row rules policy | repeated lookup, one 64-row policy reference | 8.583 | 9.500 |
| 9 | hit, fresh-but-equal policy per lookup | distinct-but-equal policy object per call | 19.000 | 21.542 |
| 10 | hit among 1,024 colliding resource ids | repeated lookup among colliding resource ids | 455.416 | 544.625 |

Workload 10 is the hash-flooding defect measured: a hit among 1,024 colliding ids costs 455 µs, about 60 times a hit with no
collision, because a `HashMap` collision node is scanned with `Equal.equals`. A speed-up there is allowed by the gate.

The host load average read 10.7 at the start of the run (from 28 a few minutes before; `rustc` builds of other sessions), so
these are a base to read the spike against, not a quiet-host measurement. The spike below used the minimum over runs for the
same reason.

## Key-cost spike

**Host:** Apple M3 Pro, 12 cores, `darwin 25.6.0`, Node v26.13.0, V8 14.6.202.34-node.40. The load average was 24.8 at the first
spike run and 9.8 at the last; a `rustc` build of another session was running throughout.

**Method:** a scratch script (never committed), run with `node spike.ts` (Node 26 strips the types), importing this checkout's
`packages/core/src` and `effect`. Each figure is the minimum, over 50 batches of 2,000 calls (100,000 iterations), of one batch's
mean time per call, after three warm-up batches. The whole script ran 6 times and each figure below is the minimum over the 6
runs (this host's load made single runs 5% to 20% apart). A figure that is the result of an expression is kept alive by a sink so
it is not removed. The question of each workload is built as the bench builds it, in the order policy, subject, resource, action,
maxDepth. `Ccomp(L)` is `Map.get` on a map of 1,024 composed keys with a fresh `prefix + "," + suffix` string per call, the prefix
a flat string of the stated total length with a 24-code-unit suffix that changes per call. `Ctwo` is `outer.get(prefix)` with one
fixed prefix string object (its hash cached on the string) followed by `inner.get(suffix)` with the same fresh suffix, an inner map
of 1,024 entries. `B` is `Hash.hash` of a fresh `questionOf(...)` plus `Equal.equals` against the stored equal question, which is
the base's key path, less nothing: the question's own construction, which both a base and a snapshot lookup pay, is in the
`make` column.

### `canonicalKey` and the base key path, per workload (ns per call, minimum of 6 runs)

| # | Workload | key length (UTF-16 units) | the four non-policy parts: length | `canonicalKey` of the 5-tuple | `canonicalKey` of the four non-policy parts | base `Hash.hash` + `Equal.equals` (B) | question built (make) |
| - | -------- | ------------------------- | --------------------------------- | ----------------------------- | ------------------------------------------- | ------------------------------------- | --------------------- |
| 1 | hit | 178 | 97 | 3,223 | 2,183 | 1,619 | 10 |
| 2 | hit, realistic tree | 684 | 97 | 10,006 | 2,163 | 1,026 | 10 |
| 3 | hit, fresh-but-equal subject per lookup | 684 | 97 | 10,054 | 2,140 | 3,056 | 129 |
| 4 | miss | 180 | 97 | 3,181 | 2,157 | 2,321 | 14 |
| 5 | miss, capacity-bound | 180 | 97 | 3,201 | 2,165 | 2,288 | 14 |
| 6 | hit, an eight-attribute subject | 424 | 343 | 6,152 | 5,025 | 1,663 | 13 |
| 7 | hit, an eight-field resource | 420 | 339 | 5,799 | 4,722 | 1,657 | 13 |
| 8 | hit, a 64-row rules policy | 4,689 | 97 | 68,853 | 2,199 | 1,042 | 10 |
| 9 | hit, fresh-but-equal policy per lookup | 678 | 97 | 10,163 | 2,165 | 10,710 | 58 |
| 10 | hit among 1,024 colliding resource ids | 207 | 126 | 3,493 | 2,501 | 1,700 | 14 |

What the table says, for the plans that build and gate the change:

- **A policy walked per lookup is not affordable.** `canonicalKey` of the whole 5-tuple on the 64-row policy is 68.9 µs against a
  whole base lookup of 8.6 µs. The policy's key must be taken once per policy object and remembered, as the design says
  (the memo), and workload 9 is the case the memo does not help: a fresh policy per lookup pays the policy's walk every time
  (about 8 µs of the 10.2 µs there), which the base's `Equal` path pays too (10.7 µs).
- **The remainder has a floor.** `canonicalKey` of the four non-policy parts costs about 2.2 µs even for the smallest subject,
  against 1.0 to 1.7 µs for the base's hash and compare on the same workload. That is the part of a lookup that is not memoised.
  It is 0.5 to 1.1 µs above the base's key path on the one-node and tree workloads, whose whole lookup is 7.6 to 9.3 µs (7% to
  12%), and 3.1 to 3.4 µs above it on the eight-attribute subject and the eight-field resource (5.0 and 4.7 µs against 1.7),
  where the whole lookup is 8.0 and 8.6 µs (about 40%), before the composed key's own hashing is added. The A/B gate in
  plan 102-06 is therefore likely to need the first remedy (a specialised encoder for the two fixed outer shapes, pinned equal
  to `canonicalKey`), and the encoder has to be cheap on a subject's attributes and a resource's fields, not only on the
  fixed fields; this is a prediction from a spike, not a result.
- Workloads 3 and 9 are where the base is slowest of the hits (3.1 and 10.7 µs for the key path alone): it hashes and compares a
  fresh object structurally. The snapshot key pays one `canonicalKey` walk there (2.1 µs for a fresh subject, 10.2 µs for a fresh
  eight-leaf policy), so those two are expected to hold or improve.

### Composing a fresh key and probing a map of 1,024 keys (ns per call, minimum of 6 runs)

| Total key length | Composed key length | `Ccomp` (single-level) | `Ctwo` (two-level) | `Ccomp - Ctwo` |
| ---------------- | ------------------- | ---------------------- | ------------------ | -------------- |
| about 0.5 KiB | 507 | 141.3 | 93.6 | 47.7 |
| about 2 KiB | 2,043 | 303.0 | 95.3 | 207.7 |
| about 8 KiB | 8,187 | 790.7 | 93.8 | 696.9 |
| workload 8's length, `L3` | 4,684 | 516.9 | 80.0 | 436.9 |

Composing and probing grows linearly with the key's length (about 0.1 ns per code unit: V8 flattens the concatenation, hashes
every unit, and on a hit compares every unit), and the two-level probe does not grow, because the long part is one string object
whose hash V8 has already cached. The six runs' `Ccomp` for 8 KiB read 961, 796, 791, 844, 879, 849: the minimum is the figure,
and the spread is the load.

## The bound

`QUESTION_KEY_BOUND` bounds the whole key, in UTF-16 code units (the bound is a refusal, so a question over it runs uncached).

- Largest question key in the bench: **4,689** (workload 8, the 64-row `rules` policy; the next is 684).
- Largest question key in every cached test question: **348**. Measured by a scratch patch to `DecisionCache.ts` (and to the built
  `lib/DecisionCache.js`, which the other packages and the BDD suite load) that appended the `canonicalKey` length of each question
  `getOrCompute` received to a scratch file, over `pnpm exec vitest run` (310 files, 7,461 tests, all passed) and
  `pnpm --filter @qadi/features test` (34 files, 570 tests, all passed): 1,289 lookups, 1,289 keyed, **0 refused**, so no cached
  test question holds a class instance and no existing test is expected to move. (The command the plan names,
  `pnpm vitest run packages`, treats `packages` as a file filter and finds no test; `pnpm exec vitest run` is the whole suite.)
  Both patches were reversed and checked equal to the originals, and `git status --porcelain -- packages` is empty.
- Rule: the smallest power of two at least ten times the larger of the two maxima, and at most 65,536. Ten times
  `max(348, 4,689)` is 46,890; the smallest power of two at least that is 65,536 (2^16), which is the ceiling and does not exceed it.
  The bound is 14 times the largest bench question and 188 times the largest test question.

QUESTION_KEY_BOUND: 65536

## Storage shape

The rule (fixed before the figures): with `T3` the base per-op minimum of workload 8, the 64-row policy held by one reference,
choose two-level keying when `Ccomp(L3) - Ctwo > 0.05 * T3` (the composed key's hashing alone would breach the 5% per-workload
bound on workload 8); otherwise the single-level native `Map`.

| Figure | Value |
| ------ | ----- |
| `T3` (workload 8, base min of the run above) | 8,583 ns |
| `0.05 * T3` | 429.2 ns |
| `L3` (workload 8's key length) | 4,689 UTF-16 units (a 4,684-unit composed key in the spike) |
| `Ccomp(L3)` | 516.9 ns |
| `Ctwo` (at `L3`) | 80.0 ns |
| `Ccomp(L3) - Ctwo` | 436.9 ns |
| `B` (workload 8's base `Hash.hash` + `Equal.equals`) | 1,042 ns |

`436.9 > 429.2`, so the rule chooses two-level keying. **The margin is 7.7 ns, which is less than the 41.7 ns resolution of the
bench figure `T3` comes from**, so the rule is decided here on its stated inputs and not on a margin: `T3` would have to read
8,738 ns or more for the single-level shape to win. Two things point the same way and are why the shape is not contested here:
the composed key's hashing grows with every code unit while the two-level probe does not (the 8 KiB row: 697 ns), and a quiet
host would lower `T3` and `Ccomp` together; the difference exceeded the 429.2 ns line in all six spike runs (`Ccomp(L3) - Ctwo`
read 456.9, 435.2, 436.7, 448.6, 448.0 and 440.7 ns). The cost of the shape is the one D-16 names: an outer map keyed by the memoised policy token, an
inner map keyed by the remainder, FIFO kept by an insertion-ordered set of entry handles, and the in-flight table keyed by the
composed string, touched only after a miss. The A/B of record is what judges it.

Storage shape: two-level

The shape was decided autonomously on 2026-11-28, by the rule above, under the owner's standing rule for autonomous mode (the most complete
and clean design wins; compatibility is never the tiebreaker). It is not an owner question: it changes no test expectation and
no public signature.

## Caveats

- V8's string hash is seeded on the installed Node: `node --v8-options` reads `--hash-seed=0` (random) and `--rehash-snapshot` on.
  The flooding defect is Effect's own unseeded string hash, which the snapshot key avoids by not using it, and a key's text never
  starts with a digit (its first token is `[`), so V8's array-index hash path never applies. Other engines (JavaScriptCore,
  SpiderMonkey) were not checked; the figures here are V8's.
- Every figure was measured on a shared host with a load average between 9.8 and 24.8. They are minima over runs for that
  reason; they are not quiet-host numbers, and the gate's own run in plan 102-06 states its own host.
- The spike's `Ccomp` and `Ctwo` use a 1,024-entry map and a 24-code-unit suffix. A real remainder is 97 to 343 code units, so
  the inner probe of the two-level shape hashes more than the spike's, and the composed key's cost is unchanged; the difference
  the rule reads is the long part's hashing, which is what the spike isolates.


# Run 1 (of record)

One run, made once, of the phase's `packages/core/src` (the head arm, the snapshot-keyed cache) against the same package at the
phase base `2a13f6b00c58a7a3fa5304130cc64dc171240b37` (the patched arm, labelled `base`: the patch reverses the phase's
`packages/core/src` changes), over the ten workloads of `bench/workloads.txt`, on `scripts/bench/ab.sh`, 4 rounds with the arm order
alternating by round. The base arm is the reference of the analysis, so a positive delta is the phase slower. The run was not
repeated.

## The patch of Run 1

- Patch: `bench/snapshot-key-1.patch`, `git diff HEAD 2a13f6b0 -- packages/core/src` (five files: `AuthSubject.ts`,
  `DecisionCache.ts`, `PortKey.ts`, `Question.ts`, `SharedComputation.ts`).
- SHA-256: `52ef398a8f11eb6db77b17d30d6f20b150fcf1e19e08fdf3ccd774a1b7f98560` (equal to `bench/snapshot-key-1.patch.sha256`
  and to the `patch_sha256:` of the run's `meta.txt`).
- Fixing commit: `06bf79a7` (`06bf79a7a767940571db4604c11a4d7f9cad89eb`), `test(102-06): fix the snapshot-key patch of run 1`, which
  holds exactly the patch and its `.sha256` and precedes the run. The run's `meta.txt` says `head:` that commit. No source
  file was edited between that commit and the run.

## The gate, fixed before the run

- No workload more than 5% slower (`max_slowdown_pct: 5.0`, strictly greater fails), judged on the median of the per-run minima.
- A geometric mean of the deltas no worse than +2% (`max_geomean_pct: 2.0`).
- The verdict is the analysis's last `# gate:` line and nothing else.

## Invocations

`ab.sh --print-order 4 head base` printed, one per line: `head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4`.

```text
node scripts/bench/analyze.mjs --self-test        # self-test: 25 passed, before the run
scripts/bench/ab.sh <D>bench/snapshot-key-1.patch <S>/bench-102-1 4 head base packages/core/bench/DecisionCache.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-102-1 base head <D>bench/workloads.txt
```

`<D>` is this phase's directory and `<S>` the session scratch directory. `ab.sh` exited 0 and left `packages/` clean
(`packages/ restored to HEAD`). The analyzer exited 1, which is how it reports `# gate: fail`; its analysis names all ten workloads
(a check of `bench/workloads.txt` against `analysis-1.txt` found none missing).

## Meta (`bench/meta-1.txt`, verbatim)

```text
head: 06bf79a7a767940571db4604c11a4d7f9cad89eb
patch: /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes/.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-1.patch
patch_sha256: 52ef398a8f11eb6db77b17d30d6f20b150fcf1e19e08fdf3ccd774a1b7f98560
head_label: head
patched_label: base
rounds: 4
order: head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4
bench_file: packages/core/bench/DecisionCache.bench.ts
pattern: .
host: quiet: load 10.63 on 12 cpus, top process at 22.2%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-28T01:00:23Z
```

## The host was not quiet at the first starts

`ab.sh` refused 12 starts (exit 6, busy: a 1-minute load from other sessions above the 12 cpus) and was retried every 20
seconds; the 13th start ran. The refused starts ran no bench and are not runs. The refusals read: load 36.66 (top process 75%),
34.88 (64.1%), 36.33 (94.7%), 33.48 (240.5%), 47.21 (348.2%), 51.31 (646.7%), 47.85 (935.4%), 39.05 (50.7%), 29.14 (13.5%), 21.59
(20.4%), 16.26 (13.6%), 12.97 (11.6%). The 1-minute load at the start of each run, in run order: head-1 10.26, base-1 9.07,
base-2 8.50, head-2 7.65, head-3 6.60, base-3 6.38, base-4 6.17 (a `rustc` build at 959.5% at that start), head-4 5.84. The
reference spread of each workload (2.3 to 11.3%) is recorded beside every delta.

## Per-workload table (`bench/analysis-1.txt`: median of per-run minima, in ns)

| workload | base min | head min | delta of minima | base spread | verdict |
| -------- | -------- | -------- | --------------- | ----------- | ------- |
| hit | 7584 | 9542 | +25.8% | 2.8% | SLOWER |
| hit, realistic tree | 9105 | 10896 | +19.7% | 2.3% | SLOWER |
| hit, fresh-but-equal subject per lookup | 14000 | 13958 | -0.3% | 3.6% | ok |
| miss | 13709 | 16374 | +19.4% | 4.6% | SLOWER |
| miss, capacity-bound | 14167 | 16354 | +15.4% | 3.5% | SLOWER |
| hit, an eight-attribute subject | 8125 | 12980 | +59.7% | 4.1% | SLOWER |
| hit, an eight-field resource | 8229 | 12792 | +55.4% | 5.6% | SLOWER |
| hit, a 64-row rules policy | 8208 | 9854 | +20.0% | 6.1% | SLOWER |
| hit, fresh-but-equal policy per lookup | 19437 | 19646 | +1.1% | 8.4% | ok |
| hit among 1,024 colliding resource ids | 474583 | 10312 | -97.8% | 11.3% | ok |

The seven breaches are +15.4% to +59.7%, none within a reference spread of 2.3 to 6.1%, so they are not noise. They read as the
spike predicted: the four non-policy parts' walk is a fixed cost of about 2 µs per lookup (more on a subject with attributes and a
resource with fields), against a base lookup of 7.6 to 9.3 µs, and it is paid on every lookup, hit or miss; the eight-attribute
subject (+59.7%) and the eight-field resource (+55.4%) are the two the spike singled out. The one speed-up is workload 10, the
hash-flooded hit (-97.8%), where the snapshot key does not use Effect's collidable string hash; the two fresh-but-equal workloads
(3 and 9) hold, as predicted.

## Analysis summary (`bench/analysis-1.txt`, the `#` lines verbatim)

```text
# workloads: 10
# slower: 7
# geomean_d_min_pct: -18.11
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 59.7 DecisionCache.getOrCompute — hit, an eight-attribute subject :: repeated lookup, subject with nested object and array attributes
# gate: fail
```

## Verdict of Run 1

# gate: fail

Remedy 1 (a specialised encoder for the five-part tuple and the `AuthSubject`'s four fields, ADR-QD-216) follows, then Run 2.


# Run 2 (of record, remedy 1)

One run, made once, after remedy 1 was built (`feat(102-06): write the question's outer shapes without walking them`, `b5c1cf12`).
It measures the same two arms as Run 1, the same ten workloads and the same gate, on its own patch: the head arm is the phase's
`packages/core/src` with the encoder, the `base` arm the phase base `2a13f6b00c58a7a3fa5304130cc64dc171240b37`. The run was not
repeated, and the gate's thresholds, rounds and workload list are Run 1's.

## Remedy 1

`questionKey`'s four non-policy parts are written by a package-private encoder in `Question.ts` where their shape is one it
owns: a primitive, a `Set` of primitives (a `Set` of its own prototype with no own key), and a plain object down to two levels
(the subject, then its `attributes`; the resource, then one level under it). A value of any other shape inside those (an array, a
`Map`, a `Date`, a deeper object, a class instance, a subclassed `Set`) is handed to `walkKey` under the remaining budget, and any
refusal, any shape the encoder does not own and any read that throws sends the whole rest back to the plain walk, so the text is
the one `canonicalKey` writes and no refusal changes. The subject and the resource are not remembered by identity or otherwise. The
D-01 agreement property, the memo rows and the bound rows ran unchanged and passed against it (`pnpm vitest run
packages/core/test`: 91 files, 3,381 tests), with two rows added and no existing row edited.

A scratch timing of `questionKey` alone on this checkout (the old and the new `Question.ts`, 60 batches of 2,000 calls, the
minimum; the host load average was about 35, so the figures are for comparison only): a subject with no attributes and no
resource, 1,746 ns to 949 ns; the eight-attribute subject, 4,840 ns to 4,022 ns; the eight-field resource, 4,481 ns to 3,422 ns.
The nested object and the array in those two still go to the plain walk, which is where their cost stays.

## The patch of Run 2

- Patch: `bench/snapshot-key-2.patch`, `git diff HEAD 2a13f6b0 -- packages/core/src` (the same five files as Run 1).
- SHA-256: `e5c74a89d3606b63320a90a1eb44e7e5cebada3c8a2cb0379552698f84687daf` (equal to `bench/snapshot-key-2.patch.sha256` and to the
  `patch_sha256:` of the run's `meta.txt`).
- Fixing commit: `37779566` (`37779566e60dad86f76e252a99124c6bbb8ac684`), `test(102-06): fix the snapshot-key patch of run 2`, which
  holds exactly the patch and its `.sha256` and precedes the run. The run's `meta.txt` says `head:` that commit. No source file was
  edited between that commit and the run.

## Invocations

```text
scripts/bench/ab.sh <D>bench/snapshot-key-2.patch <S>/bench-102-2 4 head base packages/core/bench/DecisionCache.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-102-2 base head <D>bench/workloads.txt
```

The arm order is Run 1's (`ab.sh --print-order 4 head base`). `ab.sh` exited 0 and left `packages/` clean. The analyzer exited 1,
which is how it reports `# gate: fail`; the analyzer's `--self-test` was run before Run 1 (25 passed) and the script did not change.

## Meta (`bench/meta-2.txt`, verbatim)

```text
head: 37779566e60dad86f76e252a99124c6bbb8ac684
patch: /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes/.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-2.patch
patch_sha256: e5c74a89d3606b63320a90a1eb44e7e5cebada3c8a2cb0379552698f84687daf
head_label: head
patched_label: base
rounds: 4
order: head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4
bench_file: packages/core/bench/DecisionCache.bench.ts
pattern: .
host: quiet: load 10.13 on 12 cpus, top process at 2.7%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-28T01:09:03Z
```

## The host was not quiet after the first start

`ab.sh` refused 5 starts (exit 6, busy: load 22.29, 18.53, 20.72, 15.41 and 13.17 on the 12 cpus) and was retried every 20 seconds; the
6th start ran, and the refused starts ran no bench and are not runs. The 1-minute load at the start of each run, in run order:
head-1 10.13, base-1 14.74, base-2 17.84, head-2 22.33, head-3 21.20, base-3 30.97, base-4 39.69, head-4 36.00. Other sessions' builds
began during the run (top processes of 509.7%, 415.6% and 100%, at base-2, head-4 and head-3), so the host was busier than at Run 1
after the first two runs; the arms alternate so each arm ran on both sides of that rise, and the statistic is the median of per-run
minima. The reference spread of each workload (2.6 to 13.2%) is recorded beside every delta. The run was not repeated.

## Per-workload table (`bench/analysis-2.txt`: median of per-run minima, in ns)

| workload | base min | head min | delta of minima | base spread | verdict | Run 1 delta |
| -------- | -------- | -------- | --------------- | ----------- | ------- | ----------- |
| hit | 8083 | 8104 | +0.3% | 2.6% | ok | +25.8% |
| hit, realistic tree | 9750 | 9542 | -2.1% | 3.4% | ok | +19.7% |
| hit, fresh-but-equal subject per lookup | 15167 | 12270 | -19.1% | 8.2% | ok | -0.3% |
| miss | 14604 | 15104 | +3.4% | 6.3% | ok | +19.4% |
| miss, capacity-bound | 14834 | 15604 | +5.2% | 8.7% | SLOWER | +15.4% |
| hit, an eight-attribute subject | 8479 | 12250 | +44.5% | 7.9% | SLOWER | +59.7% |
| hit, an eight-field resource | 8646 | 11687 | +35.2% | 7.7% | SLOWER | +55.4% |
| hit, a 64-row rules policy | 8583 | 8875 | +3.4% | 7.8% | ok | +20.0% |
| hit, fresh-but-equal policy per lookup | 20125 | 19250 | -4.4% | 5.6% | ok | +1.1% |
| hit among 1,024 colliding resource ids | 489395 | 9187 | -98.1% | 13.2% | ok | -97.8% |

Against Run 1, five of the seven breaches closed: the one-node hit (+25.8% to +0.3%), the tree (+19.7% to -2.1%), the miss
(+19.4% to +3.4%) and the 64-row policy (+20.0% to +3.4%) are inside the gate, and the fresh-but-equal subject improved (-19.1%).
Three breaches remain. The eight-attribute subject (+44.5%) and the eight-field resource (+35.2%) are the two whose nested object
and array the encoder hands to the plain walk, and their cost is that walk's. The capacity-bound miss is +5.2%, 0.2 points over the
line, beside a reference spread of 8.7%; the gate reads the median of minima and does not discount spread, so it fails.

## Analysis summary (`bench/analysis-2.txt`, the `#` lines verbatim)

```text
# workloads: 10
# slower: 3
# geomean_d_min_pct: -29.27
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 44.5 DecisionCache.getOrCompute — hit, an eight-attribute subject :: repeated lookup, subject with nested object and array attributes
# gate: fail
```

## Verdict of Run 2

# gate: fail

Plan 102-07 continues from here; remedy 2 is not tried in this plan. CKEY-04 stays pending.


# Remedy 2

remedy 2: not needed (two-level built since plan 102-05 and measured in runs 1 and 2)

`Storage shape: two-level` stands in the base note above; the phase's storage was two-level before Run 1, so D-17's second remedy was
already spent and was in both runs of record. Plan 102-07's own work is the owner's answer, below.


# Run 3 (of record, widened encoder)

One run, made once, after the owner's answer to the question asked on 2026-11-28 when the gate had failed twice. It measures the same
two arms as Runs 1 and 2, the same ten workloads and the same gate, on its own patch: the head arm is the phase's `packages/core/src`
with the widened encoder, the `base` arm the phase base `2a13f6b00c58a7a3fa5304130cc64dc171240b37`. The run was not repeated, and the
gate's thresholds, rounds and workload list are Run 1's.

## The widened encoder

The encoder behind `restKeyOf` (`Question.ts`) now writes a dense array and a plain object at any depth, with primitive leaves, a
`Set` of primitives and the same refusals as before: it recurses to 32 containers and hands anything deeper to the plain walk, whose
text is the same, so the cap bounds the encoder's own recursion and nothing else. An array is written only when it is an `Array` of its
own prototype whose own keys are its indices and `length`, each present; a hole, an extra own key (where an `Equal` implementation could
sit), a subclass, a cycle, a symbol key, a throwing read and a text over the bound all return `undefined` and the whole rest goes to the
plain walk, so no refusal, path or bound changed. The budget is kept by the same arithmetic as the plain walk's lower bound, and a value
nested 100,000 deep is refused as `TooLarge` after the plain walk, as before. Nothing is remembered by the identity of a subject or a
resource. The agreement property, the memo rows and the bound rows ran unchanged and passed
(`102-red-window.mjs packages/core` with no `--open`: 91 files, 3,389 tests; the other packages 219 files, 4,140 tests; the features suite
570; the Next.js example), with eight rows added to `Question.test.ts` and none edited (`git diff` of the file: zero removed lines): a
property over generated nested values (arrays, objects, `Set`s, and shapes the encoder hands back: a `Date`, a `Map`, a class instance, an
`Array` subclass, an array with an extra key, a null-prototype object) and rows for depth, a sparse array, a cycle, a throwing read, a
value over the bound, and what the walk refuses inside an array.

## The patch of Run 3

- Patch: `bench/snapshot-key-3.patch`, `git diff HEAD 2a13f6b0 -- packages/core/src` (the same five files as Runs 1 and 2).
- SHA-256: `fdfa89fdb852c9f62d807e66ddc774bcf6cc938daf86638ac8539daf81ba2959` (equal to `bench/snapshot-key-3.patch.sha256` and to the
  `patch_sha256:` of the run's `meta.txt`).
- Fixing commit: `e99bb023` (`e99bb0236cba326d8dd6c961c5628a8221f314b9`), `test(102-07): fix the snapshot-key patch of run 3`, which holds
  exactly the patch and its `.sha256` and precedes the run. The run's `meta.txt` says `head:` that commit. No source file was edited
  between that commit and the run.

## Invocations

```text
node scripts/bench/analyze.mjs --self-test        # self-test: 25 passed, before the run
scripts/bench/ab.sh <D>bench/snapshot-key-3.patch <S>/bench-102-3 4 head base packages/core/bench/DecisionCache.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-102-3 base head <D>bench/workloads.txt
```

The arm order is Run 1's (`head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4`). `ab.sh` exited 0 and left `packages/` clean.
The analyzer exited 1, which is how it reports `# gate: fail`; the analyzer script did not change.

## Meta (`bench/meta-3.txt`, verbatim)

```text
head: e99bb0236cba326d8dd6c961c5628a8221f314b9
patch: /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes/.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-3.patch
patch_sha256: fdfa89fdb852c9f62d807e66ddc774bcf6cc938daf86638ac8539daf81ba2959
head_label: head
patched_label: base
rounds: 4
order: head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4
bench_file: packages/core/bench/DecisionCache.bench.ts
pattern: .
host: quiet: load 10.41 on 12 cpus, top process at 19.4%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-28T01:35:15Z
```

## The host was not quiet before the first start, nor during the run

`ab.sh` refused 34 starts (exit 6, busy: a 1-minute load from other sessions above the 12 cpus) and was retried every 20 seconds; the
35th start ran, and the refused starts ran no bench and are not runs. The refusals read: load 24.86 (top process 182.3%), 20.51
(378.9%), 19.60 (75%), 15.10 (31.7%), 26.73 (78.6%), 27.29 (77.2%), 34.48 (138.4%), 37.91 (119.7%), 43.14 (91.6%), 37.86 (177%), 59.62
(324.6%), 54.81 (487.8%), 45.62 (348.9%), 42.90 (653.8%), 37.93 (77.9%), 40.55 (133.6%), 35.88 (45.4%), 35.16 (383.2%), 29.15 (99%),
21.82 (16.2%), 19.37 (94.2%), 21.39 (41.8%), 16.62 (100%), 21.23 (128.4%), 20.66 (398.4%), 19.39 (67.1%), 22.31 (68.1%), 21.47 (99%),
16.22 (85.2%), 12.77 (51.7%), 14.03 (256.7%), 16.21 (278.2%), 16.96 (117.6%), 13.55 (885.7%). The 1-minute load at the start of each
run, in run order: head-1 10.41, base-1 9.62, base-2 8.95, head-2 16.56 (a `rustc` at 67.1%), head-3 18.18, base-3 19.78, base-4 16.17,
head-4 15.81 (a `rustc` at 547.6%). Other sessions' builds ran throughout, so the host was busier than at Run 1 from the fourth run on;
the arms alternate, so each arm ran on both sides of that rise, and the statistic is the median of per-run minima. The reference spread
of each workload (4.1 to 12.3%) is recorded beside every delta. The run was not repeated.

## Per-workload table (`bench/analysis-3.txt`: median of per-run minima, in ns)

| workload | base min | head min | delta of minima | base spread | verdict | Run 1 delta | Run 2 delta |
| -------- | -------- | -------- | --------------- | ----------- | ------- | ----------- | ----------- |
| hit | 7542 | 8291 | +9.9% | 7.2% | SLOWER | +25.8% | +0.3% |
| hit, realistic tree | 9229 | 9875 | +7.0% | 4.1% | SLOWER | +19.7% | -2.1% |
| hit, fresh-but-equal subject per lookup | 14313 | 12792 | -10.6% | 5.5% | ok | -0.3% | -19.1% |
| miss | 13708 | 16125 | +17.6% | 7.6% | SLOWER | +19.4% | +3.4% |
| miss, capacity-bound | 14584 | 16083 | +10.3% | 8.0% | SLOWER | +15.4% | +5.2% |
| hit, an eight-attribute subject | 8354 | 11166 | +33.7% | 6.5% | SLOWER | +59.7% | +44.5% |
| hit, an eight-field resource | 8250 | 10854 | +31.6% | 9.6% | SLOWER | +55.4% | +35.2% |
| hit, a 64-row rules policy | 8354 | 8458 | +1.3% | 9.0% | ok | +20.0% | +3.4% |
| hit, fresh-but-equal policy per lookup | 19583 | 18770 | -4.2% | 10.2% | ok | +1.1% | -4.4% |
| hit among 1,024 colliding resource ids | 499500 | 8875 | -98.2% | 12.3% | ok | -97.8% | -98.1% |

The two workloads the widening was for moved the right way and not far enough: the eight-attribute subject +44.5% to +33.7% and the
eight-field resource +35.2% to +31.6%. Four others read worse than in Run 2 (the one-node hit +0.3% to +9.9%, the tree -2.1% to
+7.0%, the miss +3.4% to +17.6%, the capacity-bound miss +5.2% to +10.3%). The widening does not touch the path of those four (none holds
an array or a nested object; they pay one extra `Array.isArray` on an object value), their reference spreads are 4.1 to 8.0% against a
run whose host load rose from 9 to 20 partway, and their head arm's minima rose while the base arm's stayed near its Run 1 and Run 2
figures; the figures are read as host noise on top of a fixed cost and not as a regression of the widening, but the run was not
repeated, so that reading is not proved.

## Analysis summary (`bench/analysis-3.txt`, the `#` lines verbatim)

```text
# workloads: 10
# slower: 6
# geomean_d_min_pct: -27.28
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 33.7 DecisionCache.getOrCompute — hit, an eight-attribute subject :: repeated lookup, subject with nested object and array attributes
# gate: fail
```

## Verdict of Run 3

# gate: fail

## Owner checkpoint

owner checkpoint: answered — widen encoder, then accept the measured cost

The owner was asked once on 2026-11-28, after Runs 1 and 2 had both failed with remedy 1 and the two-level storage in place, and
answered "Widen encoder, then decide (Recommended)": extend the fast encoder to arrays and nested objects, measure once more, and if it
still fails accept the remaining measured cost and close the phase. Run 3 is that measurement and it failed, so the cost is accepted.

The measured cost, from Run 3 (median of per-run minima, base arm the phase base): the eight-attribute subject **+33.7%**, the eight-field
resource **+31.6%**, the miss **+17.6%**, the capacity-bound miss **+10.3%**, the one-node hit **+9.9%**, the realistic-tree hit **+7.0%**;
geometric mean **-27.28%** (the hash-flooded hit, -98.2%, carries it). Why: the key reads the whole subject and the whole resource at every
lookup, because remembering them by identity is the defect this phase fixes (a hit served for an object changed in place); the cost is the
walk of what the question holds, and it is paid on each lookup, hit or miss. CKEY-04's thresholds are not met as written; CKEY-04 is
closed on the owner's acceptance of that cost, recorded in ADR-QD-216 and, in plan 102-10, in the CCR-QD-495 row.


# Run 4 (re-measure on the source as closed)

One run, made once on 2026-11-28 at the owner's request ("Re-measure", asked once during Phase 103), because Run 3 measured the
widened encoder before plan 102-10 restructured it for the mutation close (`e63ee197`: each container hands its child exactly the room
left for it, so the in-loop guards are gone) and before the review fixes (`d561c028`, `0e9f3a8b`, `4ecc7b25`, `f91ca918`). It measures
the same two arms, the same ten workloads and the same gate as Runs 1 to 3: the head arm is `packages/core/src` as the phase closed it,
the `base` arm the phase base `2a13f6b00c58a7a3fa5304130cc64dc171240b37`. The gate's thresholds, rounds and workload list are Run 1's.

## The patch of Run 4

- Patch: `bench/snapshot-key-4.patch`, `git diff HEAD 2a13f6b0 -- packages/core/src` (the same five files as Runs 1 to 3).
- SHA-256: `730b7cbc46881b5c8bd8851f9d2efcaf022d474916663d8dbd4b47f7aa027984` (equal to `bench/snapshot-key-4.patch.sha256`, to the
  `patch_sha256:` of the run's `meta.txt`, and to the same diff taken again at the run's head after the run).
- Fixing commit: `3e79759a`, `test(102): the snapshot-key patch of run 4, the re-measure at the milestone head`, which holds exactly the
  patch and its `.sha256`. The run's `meta.txt` says `head:` `74e2c5e6`, a later commit; `git diff 3e79759a 74e2c5e6 -- packages/core/src`
  is empty, so no file the patch covers changed between the fixing commit and the run.

## Invocations

```text
scripts/bench/ab.sh <D>bench/snapshot-key-4.patch <S>/bench-102-4 4 head base packages/core/bench/DecisionCache.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-102-4 base head <D>bench/workloads.txt
node scripts/bench/analyze.mjs --self-test        # self-test: 25 passed, after the run
```

The arm order is Run 1's (`head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4`). `ab.sh` exited 0 and left `packages/` clean
(`packages/ restored to HEAD`, and `git status packages/` empty). The analyzer exited 1, which is how it reports `# gate: fail`; neither
bench script changed since Run 1.

## Meta (`bench/meta-4.txt`, verbatim)

```text
head: 74e2c5e6851757cf93299d21a6f9222f5641db56
patch: /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes/.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/bench/snapshot-key-4.patch
patch_sha256: 730b7cbc46881b5c8bd8851f9d2efcaf022d474916663d8dbd4b47f7aa027984
head_label: head
patched_label: base
rounds: 4
order: head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4
bench_file: packages/core/bench/DecisionCache.bench.ts
pattern: .
host: quiet: load 11.08 on 12 cpus, top process at 47.7%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-28T09:52:53Z
```

## The host was not quiet before the first start, nor during the run

`ab.sh` refused 7 starts, retried every 60 seconds: 5 because another session's vitest bench or Stryker run was running (exit 2), then
2 busy (exit 6: load 38.56 with a top process at 379.1%, then 17.15 at 25.4%); the refused starts ran no bench and are not runs. The
1-minute load at the start of each run, in run order: head-1 11.08, base-1 10.73 (`rustc` at 263.4%), base-2 21.93 (`ld` at 179.1%),
head-2 26.31, head-3 22.71 (`rustc` at 381.0%), base-3 19.02 (`rustc` at 428.0%), base-4 17.38, head-4 22.25. Other sessions' builds ran
throughout; the arms alternate, so each arm ran on both sides of them, and the statistic is the median of per-run minima. The reference
spread of each workload (2.9 to 16.6%) is recorded beside every delta. The run was not repeated.

## Per-workload table (`bench/analysis-4.txt`: median of per-run minima, in ns)

| workload | base min | head min | delta of minima | base spread | verdict | Run 3 delta |
| -------- | -------- | -------- | --------------- | ----------- | ------- | ----------- |
| hit | 8041 | 7999 | -0.5% | 4.7% | ok | +9.9% |
| hit, realistic tree | 9771 | 9375 | -4.0% | 4.7% | ok | +7.0% |
| hit, fresh-but-equal subject per lookup | 15417 | 12208 | -20.8% | 14.6% | ok | -10.6% |
| miss | 15146 | 15291 | +1.0% | 13.2% | ok | +17.6% |
| miss, capacity-bound | 15208 | 15666 | +3.0% | 12.3% | ok | +10.3% |
| hit, an eight-attribute subject | 8395 | 11000 | +31.0% | 6.5% | SLOWER | +33.7% |
| hit, an eight-field resource | 8604 | 10938 | +27.1% | 7.3% | SLOWER | +31.6% |
| hit, a 64-row rules policy | 8521 | 8771 | +2.9% | 2.9% | ok | +1.3% |
| hit, fresh-but-equal policy per lookup | 19937 | 19354 | -2.9% | 5.9% | ok | -4.2% |
| hit among 1,024 colliding resource ids | 499646 | 9270 | -98.1% | 16.6% | ok | -98.2% |

The four workloads Run 3 put just over the line (the one-node hit, the tree, the miss and the capacity-bound miss) read inside the band:
-0.5%, -4.0%, +1.0% and +3.0%. This run does not say whether the restructure or the host moved them, because the restructure is in this
run's head arm and not in Run 3's, and neither run was repeated. The two large ones remain and are outside every spread recorded: the
eight-attribute subject +31.0% and the eight-field resource +27.1%. No workload reads worse than in Run 3 by more than its own spread
(three rose: the 64-row policy +1.3% to +2.9% against a 2.9% spread, the fresh-but-equal policy -4.2% to -2.9% against 5.9%, the
colliding ids -98.2% to -98.1%), so the re-measure finds no regression against the accepted cost.

## Analysis summary (`bench/analysis-4.txt`, the `#` lines verbatim)

```text
# workloads: 10
# slower: 2
# geomean_d_min_pct: -31.05
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 31.0 DecisionCache.getOrCompute — hit, an eight-attribute subject :: repeated lookup, subject with nested object and array attributes
# gate: fail
```

## Verdict of Run 4

# gate: fail

The gate still fails as written, on two workloads instead of six. The owner's acceptance stands and nothing in the key changed because
of this run; the accepted cost, as measured on the source as closed, is now the eight-attribute subject **+31.0%** and the eight-field
resource **+27.1%**, geometric mean **-31.05%** (the hash-flooded hit carries it). Recorded in ADR-QD-216 Rev 1.3 and the CCR-QD-495 row.
