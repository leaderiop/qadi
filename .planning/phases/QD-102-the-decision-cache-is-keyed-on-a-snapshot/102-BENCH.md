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
