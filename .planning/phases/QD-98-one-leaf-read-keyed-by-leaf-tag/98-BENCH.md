# Phase 98 bench of record

Two runs, each made once, on a quiet host. Run 1 measures the name slice against the base source, and run 2 measures the keyed read
against the landed slice. Both run over the 41 workloads of `bench/workloads.txt` in `packages/core/bench/Evaluate.bench.ts`, on
`scripts/bench/ab.sh`, with 4 + 4 rounds and the arm order alternating by round. The patches, the commands and the gate are fixed
below, in the commit `docs(98-10): pre-register the slice and keyed-read bench`, before either run exists.

## Pre-registration

### The patches of record

| Patch | What it is | SHA-256 |
| ----- | ---------- | ------- |
| `bench/slice.patch` | the slice, `packages/core/src` from the base to the fix commit of the slice clone | `79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423fe` |
| `bench/keyed-read.patch` | the keyed read, `packages/core/src` from the slice's fix commit to the keyed commit | `d1eecbef5cbc73f75a8e039a3e4c598ad0bcd6c0c0f43827326aa2c48223ab58` |
| `bench/keyed-read-tests.patch` | the rest of the keyed landing outside `.planning/` and `packages/core/src`; not measured | `203e6f0ca2e8e0cfd5bd2212533c4e3a4b9df39574ec0cc4c722fde35e760eeb` |

- Each hash equals its `.sha256` sidecar, which is the `shasum -a 256` line for the patch.
- `98-SPIKE.md` records the same hashes, and `spike/typing.txt` is the typing gate those patches passed.
- A patch is never edited after this commit. A run measures the registered bytes, and its `meta.txt` repeats their `patch_sha256:`.

### Run 1: the slice

- Base: this commit, `docs(98-10): pre-register the slice and keyed-read bench`. Its `meta.txt` says `head:` this commit.
- Run in a scratch clone of that base with `packages/` clean:

```text
scripts/bench/ab.sh <D>bench/slice.patch <S>/bench-slice 4 base slice packages/core/bench/Evaluate.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-slice base slice <D>bench/workloads.txt
```

### Run 2: the keyed read

- Base: the commit `docs(98-12): record the slice's proof`, the landed slice. Its `meta.txt` says `head:` that commit.
- Run in a scratch clone of that base with `packages/` clean:

```text
scripts/bench/ab.sh <D>bench/keyed-read.patch <S>/bench-keyed 4 slice keyed packages/core/bench/Evaluate.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-keyed slice keyed <D>bench/workloads.txt
```

`<D>` is this phase directory, `.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/`. `<S>` is the scratch root `qd98` under the
temporary directory.

### The gate, fixed before either run

- Each workload is judged on the median of its per-run minima.
- No workload may be more than +5% slower (`max_slowdown_pct: 5.0`). A workload at exactly +5.00% passes.
- The geometric mean of the deltas must be no worse than +2% (`max_geomean_pct: 2.0`).
- The verdict is the analysis's last `# gate:` line and nothing else.
- A workload missing from either arm makes the analysis incomplete: `scripts/bench/analyze.mjs` exits 2, and the run fails.
- A failure on a workload the patch does not touch is still a failure. No workload is excused after the fact.

### What happens after a run

- **Once made, no run is repeated.** A run that produced a number stands, whatever its gate says. A start that `ab.sh` refuses before its
  first round (exit 2 or 6) produced no number. It may be started again once its cause is gone.
- **Run 1 failing** stops the phase at a checkpoint: the slice is the fix, and its cost is a question for the owner.
- **Run 2 failing** is a recorded rejection. The keyed read does not land, and the verdict says `rejected (bench)`.

### Deviations from Phase 90

- **Two runs, not one.** Phase 90 measured one patch, the routing. Here the slice and the keyed read are measured separately, each
  against its own base. A cost then belongs to the change that made it.
- **There is no fallback variant.** Phase 90 pre-registered a hoisted-predicate fallback for a failing gate. Here a failing run 2 is
  a rejection, and there is no second form to measure.
- **`workloads.txt` is committed here**, with the patches it measures. Phase 90 committed it with its workloads. The four workloads
  `test(98-07): add the custom, acted, attribute-hit and translator bench workloads` added are keyed `evaluate :: …` in it.

### Machine notes

- `node --version`: `v26.13.0`.
- CPU: `Apple M3 Pro` (`sysctl -n machdep.cpu.brand_string`).
- `ab.sh` checks the host is quiet before its first round. It writes its quiet-host line, `host: quiet: load … on … cpus, top process
  at …%`, into each run's `meta.txt`. A busy host is a refusal before any round, not a run.
- No `*.meta.txt` or `analysis-*.txt` exists at or before this commit. No timing number has been taken in this phase.
