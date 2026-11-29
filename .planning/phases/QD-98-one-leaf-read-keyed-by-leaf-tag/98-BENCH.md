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

## Run 1: the slice

Run once, as pre-registered, in the scratch clone `<S>/bench1` of the pre-registration commit `8e666210`, with `packages/` clean. Neither
`ab.sh` nor the analyzer was started a second time.

### Invocations

```text
scripts/bench/ab.sh .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/slice.patch <S>/bench-slice 4 base slice packages/core/bench/Evaluate.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-slice base slice .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/workloads.txt
```

`<S>` is the scratch root `qd98` under the temporary directory. Both ran from the clone's root with stdin closed. `ab.sh` exited 0,
started with `quiet: load 3.02 on 12 cpus, top process at 30.8%`, and left `packages/` clean (`packages/ restored to HEAD`). The
analyzer exited 0. Its standard output is `bench/analysis-slice.txt`, byte for byte.

### Meta (`bench/slice.meta.txt`, verbatim)

```text
head: 8e66621027bf22b41b00b05116eb6fe9a62281a9
patch: /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd98/bench1/.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/bench/slice.patch
patch_sha256: 79ad788d212cc338766292c4fadb3b5b8bd1bdf58864cf0f919d9c40e91423fe
head_label: base
patched_label: slice
rounds: 4
order: base-1 slice-1 slice-2 base-2 base-3 slice-3 slice-4 base-4
bench_file: packages/core/bench/Evaluate.bench.ts
pattern: .
host: quiet: load 3.02 on 12 cpus, top process at 30.8%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-29T14:56:03Z
```

### The four new and the two scoped-heavy workloads

The analysis's rows, verbatim (minima in ns, the delta of the medians of per-run minima, the reference arm's spread):

| workload | base min (ns) | slice min (ns) | d_min_pct | base spread (%) | verdict |
| -------- | ------------- | -------------- | --------- | --------------- | ------- |
| `evaluate :: custom-heavy — allOf of 8 HasCustom leaves` | 42520 | 42583 | 0.1 | 2.5 | ok |
| `evaluate :: acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any` | 57625 | 57937 | 0.5 | 2.5 | ok |
| `evaluate :: translate — toPredicate of an attribute miss and 4 Any-scoped acted leaves` | 37438 | 37437 | -0.0 | 2.8 | ok |
| `evaluate :: attribute-hit — allOf of 8 HasAttribute leaves the subject carries` | 14833 | 14312 | -3.5 | 8.4 | ok |
| `evaluate :: scoped-heavy — allOf of 8 resource-scoped port leaves, id present` | 67750 | 67687 | -0.1 | 2.7 | ok |
| `evaluate :: scoped-heavy — allOf of 8 Any-scoped port leaves` | 56083 | 55875 | -0.4 | 2.7 | ok |

The slice moves `readScoped`'s name read onto the description and calls the namer only on the failing branch. The four workloads that
take a scoped read (the two scoped-heavy, acted-heavy and translate) sit within -0.4% to +0.5%, each inside its own reference spread
(2.5% to 2.8%). This record reads them as no measurable cost, not as a gain.

### Analysis summary (`bench/analysis-slice.txt`, the `#` lines verbatim)

```text
# workloads: 41
# slower: 0
# geomean_d_min_pct: -0.05
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 3.4 evaluate :: deep — 10 levels
# gate: pass
```

All 41 workloads read `ok`. The largest delta, +3.4%, is `evaluate :: deep — 10 levels`, which reads no port (its reference spread is
2.0%). The geometric mean of the 41 deltas is -0.05%.

### Every workload's reference spread

The reference arm's per-workload spread (`ref_min_spread_pct`, the range of its four per-run minima over their median), with the delta
beside it, both verbatim from the analysis: minimum 0.8%, median 4.2%, maximum 8.5% over the 41 workloads.

| workload | base min (ns) | slice min (ns) | d_min_pct | base spread (%) | verdict |
| -------- | ------------- | -------------- | --------- | --------------- | ------- |
| `evaluate :: one node` | 6333 | 6354 | 0.3 | 7.9 | ok |
| `evaluate :: wide — allOf of 8` | 8042 | 8084 | 0.5 | 4.7 | ok |
| `evaluate :: deep — 10 levels` | 10375 | 10729 | 3.4 | 2.0 | ok |
| `evaluate :: wrapper-heavy — 10 nested labeled/not/obliged` | 8854 | 9000 | 1.6 | 3.8 | ok |
| `evaluate :: matcher-heavy — 3 refs` | 11458 | 11355 | -0.9 | 6.5 | ok |
| `evaluate :: field-heavy — allOf of 8 under Intersection` | 16771 | 17062 | 1.7 | 7.9 | ok |
| `evaluate :: field-heavy — anyOf of 8 under Union` | 9062 | 8916 | -1.6 | 7.4 | ok |
| `evaluate :: obligation-heavy — allOf of 8 distinct obligations` | 12729 | 12521 | -1.6 | 3.3 | ok |
| `evaluate :: resolver miss — one port call` | 11937 | 12000 | 0.5 | 3.8 | ok |
| `evaluate :: anyOf First — 8, last allows` | 8270 | 8270 | 0.0 | 2.0 | ok |
| `evaluate :: anyOf Union — 8` | 8375 | 8354 | -0.3 | 7.0 | ok |
| `evaluate :: rules FirstApplicable — 8, last applies` | 8208 | 8208 | -0.0 | 5.6 | ok |
| `evaluate :: rules DenyOverrides — 8 permits` | 8000 | 8041 | 0.5 | 4.2 | ok |
| `evaluate :: rules PermitOverrides — 8 denies` | 9229 | 9312 | 0.9 | 5.0 | ok |
| `evaluate :: deep rules — 10 nested` | 10437 | 10458 | 0.2 | 2.4 | ok |
| `evaluate :: leaf-heavy — allOf of 8, matchers reference action and resource` | 9771 | 9833 | 0.6 | 3.0 | ok |
| `evaluate :: leaf-heavy — allOf of 8, matchers reference neither` | 9896 | 9813 | -0.8 | 5.5 | ok |
| `evaluate :: scoped-heavy — allOf of 8 resource-scoped port leaves, id present` | 67750 | 67687 | -0.1 | 2.7 | ok |
| `evaluate :: scoped-heavy — allOf of 8 Any-scoped port leaves` | 56083 | 55875 | -0.4 | 2.7 | ok |
| `evaluate :: custom-heavy — allOf of 8 HasCustom leaves` | 42520 | 42583 | 0.1 | 2.5 | ok |
| `evaluate :: acted-heavy — allOf of 8 acted leaves, both polarities, Resource and Any` | 57625 | 57937 | 0.5 | 2.5 | ok |
| `evaluate :: translate — toPredicate of an attribute miss and 4 Any-scoped acted leaves` | 37438 | 37437 | -0.0 | 2.8 | ok |
| `evaluate :: attribute-hit — allOf of 8 HasAttribute leaves the subject carries` | 14833 | 14312 | -3.5 | 8.4 | ok |
| `filter — 500 items :: hasPermission` | 4371292 | 4337938 | -0.8 | 3.4 | ok |
| `decideSubjects — 500 subjects :: hasPermission` | 5364000 | 5393834 | 0.6 | 4.7 | ok |
| `evaluate — depth scaling :: depth 5` | 11646 | 11708 | 0.5 | 7.9 | ok |
| `evaluate — depth scaling :: depth 10` | 16625 | 16063 | -3.4 | 4.3 | ok |
| `evaluate — depth scaling :: depth 20` | 25667 | 24813 | -3.3 | 6.8 | ok |
| `evaluate — depth scaling :: depth 40` | 41979 | 42000 | 0.1 | 6.2 | ok |
| `evaluate — width scaling :: width 4` | 9125 | 8937 | -2.1 | 6.8 | ok |
| `evaluate — width scaling :: width 8` | 10562 | 10666 | 1.0 | 3.6 | ok |
| `evaluate — width scaling :: width 16` | 14125 | 14125 | 0.0 | 2.7 | ok |
| `evaluate — width scaling :: width 32` | 20958 | 21229 | 1.3 | 3.2 | ok |
| `evaluate — wide, concurrency :: sequential (default)` | 7958 | 8021 | 0.8 | 2.6 | ok |
| `evaluate — wide, concurrency :: concurrency: unbounded` | 8250 | 8396 | 1.8 | 3.0 | ok |
| `evaluate — anyOf Union 8, concurrency :: sequential (default)` | 8291 | 8062 | -2.8 | 5.5 | ok |
| `evaluate — anyOf Union 8, concurrency :: concurrency: unbounded` | 8312 | 8416 | 1.3 | 5.0 | ok |
| `evaluate — rules DenyOverrides 8, concurrency :: sequential (default)` | 7770 | 7771 | 0.0 | 5.4 | ok |
| `evaluate — rules DenyOverrides 8, concurrency :: concurrency: unbounded` | 10000 | 10187 | 1.9 | 0.8 | ok |
| `filter — 500 items, concurrency :: sequential (default)` | 4422771 | 4412271 | -0.2 | 3.0 | ok |
| `filter — 500 items, concurrency :: concurrency: unbounded` | 4453021 | 4452541 | -0.0 | 8.5 | ok |

### Host load (`uptime` 1-minute load average, 12 CPUs, before each run)

| run | load |
| --- | ---- |
| base-1 | 3.02 |
| slice-1 | 3.27 |
| slice-2 | 3.45 |
| base-2 | 3.20 |
| base-3 | 3.39 |
| slice-3 | 3.00 |
| slice-4 | 2.96 |
| base-4 | 2.53 |

### Other processes during the run

No process of another checkout ran during the run. Before the start, and once during round 1, no `vitest`, `stryker`, `tstyche` or
`ab.sh` process ran but this run's own. The top five processes `ab.sh` logged before and after each of the eight arms are the window
server, the browser's helpers, `coreaudiod`, `claude` and once `XprotectService`; none is a bench, test, mutation or build run.

### Raw run files (SHA-256, every file under `<S>/bench-slice`, sorted by name)

`analysis.tsv` is the analyzer's own table; every other file is `ab.sh`'s.

```text
3f63bd3e47c274f2f1fd1e690d72668c14c259295f41adf903c47b57cfed05a3  analysis.tsv
1dd12b443c36c3fb131603ddda3d6f5cf1dd2bb1d6f9e330de8ef0697113855f  base-1.json
ae33e520f392f7b73a36e924d556f768c49d3bc0fffdf16ebddc72babe74a96e  base-1.load-after
912dad23161471bfee6c6a23f0b7bed1fe22304d0520b900024af60a1cd4efa8  base-1.load-before
ed60b3b62283110e5f2c1e5c7d6ed96c5bb081e2bba6bc089cdfedd31173239c  base-1.log
79e7613700d73fa959b371e5cd1be65447786e7a05a41ecbd27f2c869f7b3af0  base-2.json
47461247af43b8c3abab6b9e2317003577534df96b4c4f558df86c1d905f48ad  base-2.load-after
0e54404cc3a7d77f165f7309c228cae7bcbeff73f96c5f904788e376d24a5e8c  base-2.load-before
490b410d268e99a8ba9ac12c4330f6c61fd807d53d1bc2e63937f1ea4fe146c3  base-2.log
19ec61a4c9986079fc1fd8c2389ada548ddc6a3958cdc74aaba05535fab004e5  base-3.json
b566a1374667edfb05b5b8a5847cb07f3b639ddf6789b87ad186f5e2c3592ec1  base-3.load-after
1878d229ab6a335b4af4de91d8cad875e2d92d3a0c5866757b01ad9acfa98dfa  base-3.load-before
a413d355c601d6d1f4fedfe8e844c98f8c93cfe7931fa37c4d5f509d5dea2304  base-3.log
3b1df8a0ac5aca5b42c112d4897a1365db4715441c0b6ca8cb7740372aaa9590  base-4.json
305929577e5f55b3befbc2da5edcfc5f88777757ea6e456e71058236e3b338c7  base-4.load-after
1d381d76037be14d4177c4557fb8383391341d49476aac5caefc90d12ede01d2  base-4.load-before
0c2c04454c06922eca8ec334a9656012a820f9aba461366c6027985d1ed058a6  base-4.log
1daf1057bc25542510ce9c09f2d13c6340faa47f9e6a7c566744f08f116c530e  done.txt
26f2fb7a0b1a9639b2e0b1df435b99479c8ae46f63ae425cd48c6c8b1b46a441  meta.txt
95a7950928df86b5b9fbe7cdc076f36f2f408f5b5ce694582902c622c5a0ba54  slice-1.json
06fc1431572447c20425c6bb75f88cec837df36cc35165b6adf95c2da1d1ffdf  slice-1.load-after
03424aeeb0bb65c531454788514acc20b9770ca1aba0f8d69caa07e5db01b298  slice-1.load-before
33deb1d17e47f57b6e3660c8f70904b51c4ad3a4ab90670946774c95f1bc8f80  slice-1.log
a0b031da1cbcb0c767a33873b0971c7904b6084b4b68a413a3e5755656636893  slice-2.json
c7acf169d62f88718d75a2322b935920a109c84d09370b35291c36e00255c4fb  slice-2.load-after
ebd29d39b5d85ff16f6b1efb23a082737ca8b4784bcd04e36c866d330f4564af  slice-2.load-before
64fa0491a153897cc268c0d758639a632d49235ac178a7ce775d0f761fa07183  slice-2.log
ab5060323ec72e586d780ee10566710c31cb9754cfabc1557f6bb705baf59706  slice-3.json
0d4660602ab26f006e4f06f26fab061363722aabd8dc2a5825b74bd77fcdea3e  slice-3.load-after
b566a1374667edfb05b5b8a5847cb07f3b639ddf6789b87ad186f5e2c3592ec1  slice-3.load-before
2843f7040e66add5f59dfdf1b9573f6bdd4b501fd134d4dce4e914393c960085  slice-3.log
478cef505751d3af841d8afb31f70150269f42286baef706429b7504da6e0e2b  slice-4.json
348519f75a45079270e4aff09188aa7920b92ef6e2d8164663816652ab4e7afc  slice-4.load-after
0d4660602ab26f006e4f06f26fab061363722aabd8dc2a5825b74bd77fcdea3e  slice-4.load-before
2d88eac6914266693841626f916a2e5ba3e32100b4e85e1cd331162ca42d2c97  slice-4.log
```

### Verdict of run 1

# gate: pass

The slice may land (plan 12) as the registered `bench/slice.patch`. Run 2 is made only after it lands, at `docs(98-12): record the slice's
proof`.
