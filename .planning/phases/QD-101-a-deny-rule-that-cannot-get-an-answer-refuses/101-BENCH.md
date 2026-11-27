# Phase 101 bench of record (DENY-04, AX-05; the determined path against the phase base)

One run, made once. It measures the phase's `packages/core/src` (the head arm) against the same package at the phase base
`9a3743ce7eab4e9b6b64ef365e7661d1c97a546a` (the patched arm: the patch reverses the phase's `packages/core/src` changes),
over the 37 workloads of `bench/workloads.txt` (QD-90's gate set; every key is a bench in
`packages/core/bench/Evaluate.bench.ts` today, and that file is not edited in this phase), on `scripts/bench/ab.sh`,
4 rounds with the arm order alternating by round. The base arm is the reference of the analysis. The run was not repeated,
whatever the gate said.

## The patch of record

- Patch: `bench/determined-path.patch`, `git diff HEAD 9a3743ce -- packages/core/src` (nine files: `Decision.ts`,
  `Explanation.ts`, `LeafNeeds.ts`, `Predicate.ts`, `SinkCodec.ts`, `SinkWire.ts`, `TraceDiff.ts`, `Walk.ts`, `index.ts`).
- SHA-256: `5cf014b4bd2eb549fb466722c1c1bb5bcee749b515bb46ca8a56f1b4f33a2a20` (equal to `bench/determined-path.patch.sha256`
  and to the `patch_sha256:` of the run's `meta.txt`).
- Fixing commit: `3669f831`, `test(101-15): fix the bench workloads and the determined-path patch`, which holds exactly the
  workloads file, the patch and its `.sha256`, and precedes the run. The run's `meta.txt` says `head:` that commit. No source
  file was edited between that commit and the run, and none after it.

## The gate, fixed before the run

- No workload more than 5% slower (`max_slowdown_pct: 5.0`), judged on the median of the per-run minima.
- A geometric mean of the deltas no worse than +2% (`max_geomean_pct: 2.0`).
- The verdict is the analysis's last `# gate:` line and nothing else.

## Invocations

```text
scripts/bench/ab.sh <D>bench/determined-path.patch <S>/bench-101 4 head base packages/core/bench/Evaluate.bench.ts .
node scripts/bench/analyze.mjs <S>/bench-101 base head <D>bench/workloads.txt
```

`<D>` is this phase's directory and `<S>` the session scratch directory. `ab.sh` exited 0 and left `packages/` clean
(`packages/ restored to HEAD`). The analyzer's `--self-test` passed (25 cases) before the analysis was read.

## Meta (`bench/determined-path.meta.txt`, verbatim)

```text
head: 3669f8315637dcfd0b91b5c6d96be93a8b145869
patch: /Users/mohammadalmechkor/Projects/Perso/qadi-audit-fixes/.planning/phases/QD-101-a-deny-rule-that-cannot-get-an-answer-refuses/bench/determined-path.patch
patch_sha256: 5cf014b4bd2eb549fb466722c1c1bb5bcee749b515bb46ca8a56f1b4f33a2a20
head_label: head
patched_label: base
rounds: 4
order: head-1 base-1 base-2 head-2 head-3 base-3 base-4 head-4
bench_file: packages/core/bench/Evaluate.bench.ts
pattern: .
host: quiet: load 10.68 on 12 cpus, top process at 26.4%
node: v26.13.0
cpu: Apple M3 Pro
start: 2026-11-27T14:43:29Z
```

## The host was not quiet throughout

A first start was refused by `ab.sh` (exit 6, busy: load 105 on 12 cpus, a `rustc` build from another session), and the run
was retried every 20 seconds until `ab.sh` judged the host quiet (a 1-minute load of 10.68 on 12 cpus). The per-run
`load-before` lines then read, in run order: head-1 10.68, base-1 5.93, base-2 5.34, head-2 31.18, head-3 15.26, base-3 8.53,
base-4 84.37, head-4 89.85. The gate's statistic is the median of per-run minima, so the two loaded runs (`base-4`, `head-4`,
one per arm) move it little, and the reference spread of each workload (5 to 14%) is recorded beside every delta. The run
was not repeated.

## Per-workload table (`bench/analysis.txt`: median of per-run minima, in ns)

| workload | base min | head min | delta of minima | base spread | verdict |
| -------- | -------- | -------- | --------------- | ----------- | ------- |
| `evaluate :: one node` | 6812 | 6604 | -3.1% | 7.3% | ok |
| `evaluate :: rules DenyOverrides — 8 permits` | 9208 | 8979 | -2.5% | 6.3% | ok |
| `evaluate :: anyOf Union — 8` | 9208 | 9104 | -1.1% | 6.3% | ok |
| `evaluate :: rules FirstApplicable — 8, last applies` | 9208 | 9292 | +0.9% | 5.9% | ok |
| `evaluate :: anyOf First — 8, last allows` | 9187 | 9083 | -1.1% | 6.8% | ok |
| `evaluate :: wide — allOf of 8` | 8938 | 8958 | +0.2% | 6.1% | ok |
| `evaluate :: wrapper-heavy — 10 nested labeled/not/obliged` | 9937 | 9312 | -6.3% | 6.3% | ok |
| `evaluate :: field-heavy — anyOf of 8 under Union` | 10041 | 9708 | -3.3% | 5.8% | ok |
| `evaluate :: rules PermitOverrides — 8 denies` | 10562 | 10333 | -2.2% | 5.5% | ok |
| `evaluate :: leaf-heavy — allOf of 8, matchers reference action and resource` | 11000 | 10625 | -3.4% | 5.3% | ok |
| `evaluate :: leaf-heavy — allOf of 8, matchers reference neither` | 10813 | 10687 | -1.2% | 5.4% | ok |
| `evaluate :: deep rules — 10 nested` | 11833 | 11480 | -3.0% | 4.9% | ok |
| `evaluate :: deep — 10 levels` | 11729 | 11354 | -3.2% | 7.8% | ok |
| `evaluate :: matcher-heavy — 3 refs` | 13104 | 12292 | -6.2% | 10.5% | ok |
| `evaluate :: resolver miss — one port call` | 13417 | 12708 | -5.3% | 10.9% | ok |
| `evaluate :: obligation-heavy — allOf of 8 distinct obligations` | 14145 | 13584 | -4.0% | 6.5% | ok |
| `evaluate :: field-heavy — allOf of 8 under Intersection` | 18625 | 18229 | -2.1% | 9.8% | ok |
| `evaluate :: scoped-heavy — allOf of 8 resource-scoped port leaves, id present` | 76688 | 69833 | -8.9% | 9.6% | ok |
| `evaluate :: scoped-heavy — allOf of 8 Any-scoped port leaves` | 61416 | 58333 | -5.0% | 14.1% | ok |
| `filter — 500 items :: hasPermission` | 4692666 | 4534354 | -3.4% | 7.5% | ok |
| `decideSubjects — 500 subjects :: hasPermission` | 6076750 | 5826604 | -4.1% | 8.4% | ok |
| `evaluate — depth scaling :: depth 5` | 12979 | 12646 | -2.6% | 7.4% | ok |
| `evaluate — depth scaling :: depth 10` | 17667 | 17271 | -2.2% | 7.8% | ok |
| `evaluate — depth scaling :: depth 20` | 27208 | 26583 | -2.3% | 7.4% | ok |
| `evaluate — depth scaling :: depth 40` | 45708 | 44645 | -2.3% | 5.5% | ok |
| `evaluate — width scaling :: width 4` | 9959 | 9750 | -2.1% | 8.0% | ok |
| `evaluate — width scaling :: width 8` | 11895 | 11666 | -1.9% | 7.4% | ok |
| `evaluate — width scaling :: width 16` | 15791 | 15396 | -2.5% | 6.1% | ok |
| `evaluate — width scaling :: width 32` | 23333 | 22646 | -2.9% | 7.7% | ok |
| `evaluate — wide, concurrency :: sequential (default)` | 8833 | 8459 | -4.2% | 8.5% | ok |
| `evaluate — wide, concurrency :: concurrency: unbounded` | 9208 | 8917 | -3.2% | 5.9% | ok |
| `evaluate — anyOf Union 8, concurrency :: sequential (default)` | 8916 | 8625 | -3.3% | 7.5% | ok |
| `evaluate — anyOf Union 8, concurrency :: concurrency: unbounded` | 9292 | 8958 | -3.6% | 7.6% | ok |
| `evaluate — rules DenyOverrides 8, concurrency :: sequential (default)` | 8875 | 8541 | -3.8% | 9.4% | ok |
| `evaluate — rules DenyOverrides 8, concurrency :: concurrency: unbounded` | 11375 | 11083 | -2.6% | 7.3% | ok |
| `filter — 500 items, concurrency :: sequential (default)` | 4772021 | 4471084 | -6.3% | 7.4% | ok |
| `filter — 500 items, concurrency :: concurrency: unbounded` | 4820021 | 4536333 | -5.9% | 6.8% | ok |

A negative delta is the head arm (this phase) faster than the base arm. Every delta but two is negative; the deltas
are small beside the recorded spreads and the host was loaded in later rounds, so this is read as "no slower", not as a
claim that the phase made evaluation faster. The determined path is not slower on any workload.

## Analysis summary (`bench/analysis.txt`, the `#` lines verbatim)

```text
# workloads: 37
# slower: 0
# geomean_d_min_pct: -3.26
# max_slowdown_pct: 5.0
# max_geomean_pct: 2.0
# worst_d_min: 0.9 evaluate :: rules FirstApplicable — 8, last applies
# gate: pass
```

## Close

The scans of the closing plan, on the final tree after every other plan's commits (the SUMMARY lists them under `scans:`):
`switch (` in `Walk.ts` 2 and in `Matcher.ts` 2, equal to the base's; `Effect.fnUntraced` 7 and `as const` 31 in
`packages/core/src`, equal to the base's; no `as` assertion, `any`, non-null assertion, module-scope `let`,
`Record<string, unknown>` or `Stryker disable` among the added `packages/*/src` lines (three prose comments mention
"as Deny" and "any applying", and are read by hand); `PortAccess.ts`, `PortReading.ts` and `AGENTS.md` have an empty diff
against the phase base; nothing under `.planning/milestones` is in a phase commit; every one of the phase's commits ends with
exactly one `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` line; the sealed-row describe of `Predicate.test.ts`
(108 lines at the base) is byte-identical, and `PredicateWhenSteps.ts` and `predicates.feature` have an empty diff; the
SUMMARYs of 101-04, 101-09 and 101-10 exist, so no RED key is open, and no `.skip`, `.only` or `.todo` was added to any test.
`pnpm check:pr` (18 of the 19 steps of `pnpm check`, the mutation step being run by hand above) and `pnpm spec:package` exit 0.

gate: pass
