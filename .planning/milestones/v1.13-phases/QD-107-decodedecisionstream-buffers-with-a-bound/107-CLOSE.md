# Phase 107 close record

phase_base: 329d3a4245e6a60024f23e71485387810485706b (read from `107-mutation-base.json`, non-empty)
head at scan: 6245efa3 (`docs(107-11): the decision stream reader's close, in its decision`); 38 commits in `"$PHASE_BASE"..HEAD`,
every one with a `(107…)` scope (`(107-NN)` for the eleven plans, and the code review's `(107)` commits, `bc9b3d7b..23de3d18`)

The code review (`107-REVIEW.md`, iteration 1 and 2) replaced the reader's design after plans 01 to 09: one forked collector fiber
for the masked pull loop, and `makeHeld` (with `release`) for `holdEarly`. Every scan below ran over `"$PHASE_BASE"..HEAD`, so it
measures the code at HEAD, and the mutation scores in `107-mutation-close.json` were taken on that same code with the base's own
invocations.

Scratch files (the diffs and their added lines) live in the session scratchpad, not in the repo. Every scan ran under `LC_ALL=C`,
with `grep -E` on literal ASCII tokens, in a shell that first read `PHASE_BASE` and refused an empty value. Each git command's
output was captured into a file before it was piped, and its exit status printed, so a failed `git diff` cannot read as a clean
scan.

## Scans

### 1. AX-04 constructs in added code lines under `packages/*/src`

```
$ git diff --name-status "$PHASE_BASE"..HEAD -- 'packages/*/src/*'          (exit 0)
M	packages/core/src/DecisionStream.ts
M	packages/devtools/src/model/Source.ts
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
23de3d18 fix(107): a decision stream reader lets its held prelude go once it is read
951784be perf(107): the frames a decision stream reader holds while it waits are held in linear steps
45e5e479 fix(107): one forked collector reads a decision stream's frames, and the timeout never interrupts it
1ac6d09a fix(107-05): a decision stream reader bounds its live half by capacity, never its prelude
```

Two modified paths, none added or removed, in exactly the four commits above. `git diff -U0` over the `/*` pathspec (the bare
`'packages/*/src'` selects nothing) gives **206 added lines**, the same 183 + 23 the mutation record `107-mutation-fresh.json`
found on the two files; with the blank lines and the comment lines (`^\+\s*(//|\*|/\*)`) removed, **140 added code lines**. Both
counts are non-empty, so the scan cannot pass vacuously. One `grep -cE` per construct over the 140 code lines, every hit read:

| Construct | Pattern | Hits |
| --------- | ------- | ---- |
| `switch (` | `switch \(` | 0 |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | 0 |
| an `as` cast (or `as const`) | `\bas [A-Za-z{(]` | 3, none a cast: the three `import … * as X` lines (`Cause`, `Deferred`, `Exit`) |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` and `\]!` | 0 |
| an angle-bracket cast | `<[A-Z][A-Za-z]*>\(` | 0 |
| `any` | `\bany\b` | 0 |
| `async` / `await` | `\basync\b\|\bawait\b` | 1, not the keyword: `Deferred.await(waited)` |
| `console.` | `console[.]` | 0 |
| the process environment object | `process[.]env` | 0 |
| ambient time | `Date\.now\|new Date\(\|performance\.now` | 0 |
| `Record<string, unknown>` | `Record<string, unknown>` | 0 |
| `Stryker disable` | `Stryker disable` | 0 |
| a module-scope `let` or `var` | `^\+(export )?(let\|var) ` | 0 |
| any `let` or `var` | `^\+\s*(export )?(let\|var) ` | 3, none module-scope: `let arrived`, `let oldest` (inside `makeHeld`, `DecisionStream.ts:316,318`) and `let next` (inside the held ring's `frames`, `:333`), all two spaces in or deeper in a function body |
| a Node built-in or global | `node:\|require\(\|\bBuffer\b\|__dirname\|\bprocess\.` | 0 |
| `orDie` | `orDie` | 0 |
| `catchTags` | `catchTags` | 0 |
| `Effect.either` / `effect/Either` | `Effect\.either\|effect/Either` | 0 |
| a Promise or `.then` | `Promise\|\.then\(` | 0 |
| `Object.hasOwn` (a new table dispatch) | `Object\.hasOwn` | 0 |
| the old wait or an unbounded frame queue, in `DecisionStream.ts` itself | `capacity: "unbounded"\|Queue\.take\(` | 0 |

The `as`, `await` and `let` hits are recorded as what they are. The last row is over the whole file, not the added lines: the
`Queue.take` wait and the unbounded frame queue the phase set out to remove are gone. No finding.

### 2. Budgets move only with their table

```
$ git diff --stat "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs AGENTS.md          (exit 0)
(empty)
```

Empty, so `UNTRACED_BUDGET`, `SWITCH_BUDGET`, `ANY_BUDGET`, `HAS_CUSTOM_BUDGET`, `PORT_DOUBLE_BUDGET`,
`METRIC_ID_LITERAL_BUDGET`, `SPAN_KEY_LITERAL_BUDGET`, `NOT_CALLABLE_PIN_BUDGET`, `MODULE_STATE_BUDGET`,
`UNTRUSTED_DECODE_BUDGET` and the rest did not move, and no AGENTS.md table changed. The two touched source files add no token any
budget counts (scan 1).

### 3. Unchanged files

```
$ git diff --stat "$PHASE_BASE"..HEAD -- pnpm-lock.yaml packages/core/src/index.ts packages/devtools/src/index.ts \
    stryker.config.mjs stryker.devtools.mjs packages/core/test/surface.test.ts \
    packages/devtools/test/surface.test.ts packages/devtools/test/surface.tst.ts          (exit 0)
(empty)
```

Empty. `pnpm-lock.yaml` unchanged: no package was installed or upgraded. Neither barrel moved: `makeHeld` (which replaced
`holdEarly`) is exported from its module for core's tests and stays out of `index.ts`, so no export was added or removed and the
three surface pins did not move. Neither Stryker config changed: the close used the base's configs and invocations.

### 4. AX-08: ids in added lines

```
$ git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec scripts > scratch   (exit 0, 1489 lines)
$ node scratchpad/s4-ids.mjs scratch
files in diff: 20
spec/README.md: added 1, removed 1
spec/decisions/097-a-decision-log-is-a-sink-and-its-own-history.md: added 1, removed 1
no file adds more ids than it removes
exit=0
```

The script counts, per file (`+++ b/` headers), the lines matching `(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|FEED-0|AX-0|107-[0-9]|Phase 107`
among added (`+`, not `+++`) and removed (`-`, not `---`) lines, and fails a file whose added count exceeds its removed count.
Two files carry a match, and each adds as many as it removes: `spec-revise.mjs` re-renders a whole Change History cell, and the
cell's old text shows as one removed and one added line: the README's old `ARCH-20 D-20-b superseded` entry (an earlier
phase's) and ADR-QD-097's old `D-11-f` entry. Of the 20 files in the diff, none of the shipped source, test, BDD, changeset, website or script files and none of the
new or edited ADR's added lines carries a match; the unchanged `(ARCH-28 D-28-e)` line of `DecisionStream.ts` is not in the
added lines. The changeset and the new ADR carry no id of this kind.

### 5. No Node built-in import under `packages/*/src`

```
$ grep -cE 'from "node:|require\("node:|from "(fs|path|os|crypto|util|events|stream|buffer|child_process)"' scratch-added-lines
0
```

Over the 206 added lines of scan 1. `no-node-builtin-import` is in the house-style gate that `pnpm check:pr` runs. The close's
release test uses `v8` and `vm` in a test file (plan 107-10), which is test scope and outside this rule.

### 6. Hygiene

- `git diff --name-only "$PHASE_BASE"..HEAD` lists 39 paths; none starts with `.planning/milestones`,
  `.planning/config.json` or `.planning/state.json` (count 0).
- Every one of the 38 commit subjects has a `(107…)` scope (count of subjects without one: 0).
- Each of the 38 commits carries `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` exactly once (count of commits with
  a different number: 0).
- `git branch -a --contains HEAD` lists only `audit-fixes`: no push, release, publish or merge.
- The range adds one changeset, `.changeset/decision-stream-reader-bounds-its-live-half.md` (`@qadi/core` and `@qadi/devtools`,
  patch), consumes none, deletes no path (`--diff-filter=D` is empty) and changes no `CHANGELOG.md`.

## Requirements

| Requirement | Evidence |
| ----------- | -------- |
| FEED-01 | RED on the base: sixteen tests red by assertion (nine core, seven devtools), none by timeout, none outside the nested describes (`107-RED-EVIDENCE.md` `## RED (core)`, `## RED (devtools)`, `## RED (both packages)`; commits `f4e20b0b`, `46805eac`). The unbounded growth is the first regression: `a reader that has not pulled live keeps only the newest capacity live frames`. The prelude pins (`a prelude larger than capacity, in one chunk, arrives whole, and the live half after it is intact` and the `…keeps synced and the whole backlog` twin) were green on the base and were each seen red against a scratch sliding-only reader (`## The prelude pins against a sliding-only reader`). |
| FEED-02 | `1ac6d09a` (the bound: the prelude drained whole, the live half through a `{ capacity, strategy: "sliding" }` queue, capacity validated as a positive integer at the call), re-shaped by the review into one forked collector (`45e5e479`). The capacity refusals (0, -1, 1.5, NaN, Infinity) and the bound's edge rows (exactly capacity, capacity plus one, capacity 1, an absent capacity, a reconnect's `synced`) are plan 107-06's; the review's `a Stream.unwrap source still opening when syncTimeout elapses is opened once` and `a concurrent stage with a slow element across syncTimeout delivers every record live` pin the timeout never interrupting the upstream. Assumption A1 (below) is the one flagged unclassified edge. |
| FEED-03 | `1ac6d09a` and `2c873a4a` in `Source.ts`: `capacity?: number` checked at construction and passed to core, the handoff queue left unbounded on purpose because core's collector drains it (core's twin asserts `Queue.sizeUnsafe(source) === 0`); the seven devtools regressions under `a reader's live lag is bounded by capacity, its prelude never`. The `early` array is core's held frames: `holdEarly` first, then `makeHeld` (`951784be`, linear, backlog plus `capacity`) and its `release` (`23de3d18`), pinned by the `makeHeld` unit rows, `100,000 backlog frames and capacity + 1000 messages are held in linear steps` and `a release lets every held frame go, and what is held after it starts afresh`. |
| AX-01 | `## Gate`: `pnpm check:pr < /dev/null` as the plan's last command; its result is in `107-11-SUMMARY.md`. |
| AX-02 | The ids were reserved once with `scripts/next-id.mjs` in plan 107-01 and recorded in `107-01-SUMMARY.md` (ADR-QD-220, INV-QD-449, CCR-QD-500). The spec rows: ADR-QD-220 (new, 1.2) and ADR-QD-097 (amended 1.6), `spec/decisions/index.yaml`, BEH-QD-201, 203, 314 and 349 restated, INV-QD-449, the traceability rows, the overview rows, and the CCR-QD-500 row (opened 1.452, extended 1.453 and 1.454, completed 1.455). `pnpm spec:verify:strict` and `spec-revise.mjs --check` exit 0. |
| AX-03 | ADR-QD-220's Effect-modules table names each module with its `file:line` (15 lines, each confirmed by grep against `node_modules/effect/src` in plan 107-03, and re-checked by the review for the revision). |
| AX-04 | Scans 1 and 2: no `switch`, `fnUntraced`, cast, non-null, `any`, `async`, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `Stryker disable` or module-scope `let` added, and no budget or AGENTS.md table moved. |
| AX-05 | Coverage: `pnpm coverage` exit 0 after plan 107-06 (statements 99.7%, branches 98.84%) and again after the review fix (7925 passed), and in the `pnpm check:pr` run of `## Gate`. Mutation: `DecisionStream.ts` 97.22 to 98.10 and `Source.ts` 100 to 100 (`107-mutation-close.json`, `compare` exit 0); no mutant on an added line is open except three argued equivalents (`107-mutation-fresh.json`, `fresh` exit 0); nothing re-baselined. Seven of ten first-pass survivors were killed with four tests (`1da601f5`). |
| AX-06 | `107-RED-EVIDENCE.md`: the base suites green first, then the sixteen RED tests with the failing text recorded, run on the unchanged tree (`git diff "$PHASE_BASE" -- packages` empty); the review's regressions are in `## Review regressions` the same way. `DecisionStream.test.ts` drives the timeout with `TestClock`. |
| AX-07 | Gate 13: `spec/overview.md` still lists 451 export rows and names `capacity` on `decodeDecisionStream` and `sourceFromEventSource` (plan 107-09); scan 3 shows no barrel changed. Gate 14: the packed consumer calls `decodeDecisionStream` and `sourceFromEventSource` with `capacity` and the script fails if either probe is removed (plan 107-08, scratch-restored runs recorded; the probe was tightened to the kept ids by `5dc47471`). One patch changeset for `@qadi/core` and `@qadi/devtools`, plus the upgrade-guide entry. |
| AX-08 | Scans 4 and 6: no D-number, plan id, requirement id or phase number is added to shipped source, test titles, BDD, the changeset or the website text; nothing was pushed, released, published or merged; nothing under `.planning/milestones` was staged. |

## Edge tally

Thirteen edges, read from the `[edge …]` lines of plans 107-02, 107-04, 107-06 and 107-10 (none in the other plans).

| Edge | Status | Plan and where it is held |
| ---- | ------ | ------------------------- |
| FEED-01 boundary | covered | 107-02, extended by 107-06: capacity 3 with five live frames keeps the newest three; the pins hold a prelude two frames larger than capacity whole; 107-06 adds exactly capacity and capacity plus one. |
| FEED-01 precision | covered | 107-02: `Number.isInteger(capacity) && capacity > 0`; 1.5, NaN and Infinity each by its own test naming the value; the refusal's reason is pinned by `a refused capacity says why zero is refused` (107-10, both packages). |
| AX-06 adjacency | covered | 107-02: the one-chunk shape red on the base when live frames exceed capacity and green when only the prelude does; the pins seen red against the sliding-only scratch reader. |
| AX-06 empty | covered | 107-02: the report reader requires exactly nine red, three named pins passed and no file failing to load; an empty selection is not evidence. |
| AX-06 encoding | covered | 107-02: exact `ancestorTitles` equality and `includes` on assertion messages, so a rename or a timeout cannot count as red by assertion. |
| AX-06 ordering | covered | 107-02: `deepStrictEqual` on every expected list, ascending distinct `at` on backlog frames. |
| FEED-03 empty | covered | 107-04: a reader that never pulls `live` gets only the newest `capacity` records, the drain pinned in core by `Queue.sizeUnsafe(source) === 0`. |
| FEED-03 ordering | covered | 107-04: the newest `capacity` records in arrival order, the backlog in `storedRecordOrder`. |
| FEED-03 adjacency | covered | 107-06: `synced last in its chunk: the live half is the held messages, then what follows`. |
| AX-05 boundary | covered | 107-10: `compare` tests `close < base` per file; both files closed at or above their base, `compare` exit 0. |
| AX-05 concurrency | covered | 107-10: no vitest or Stryker process shared the machine for either run, checked with `ps` before each; the two runs were sequential. |
| AX-05 precision (backstop) | backstop | 107-10: scores kept to two decimals; one mutant moves a file's score by 100/N points, over 0.01 for any N under 10,000, so rounding cannot hide a survivor. |
| FEED-02 unclassified (A1) | flagged, unresolved | 107-06. Planned as: an external caller whose `frames` has an effect in flight at `syncTimeout` can lose one element, documented not tested. The review's CR-01 fix removed the condition (the collector is never interrupted by the timeout) and pinned it with the `unwrap` and concurrent-stage tests, but the tally keeps the plan's own disposition. |

Tally: **13 = 11 explicit + 1 backstop + 1 flagged (A1)**, 0 residual. The `holdEarly` rows named in the 107-06 edge lines now run
against `makeHeld` (same expectations, only the helper's body in the test changed, per the review's iteration 2).

## Equivalent mutants

Three, in `107-mutation-equivalent.json`, each checked by `fresh` (an entry matching no open mutant or with an empty argument
fails the script):

- `DecisionStream.ts:324` ConditionalExpression `false` (`else if (messages.length < capacity) messages.push(entry)`): the ring
  write alone appends while the ring is under capacity, so `frames()` and `release` read the same for every `hold` sequence.
- `DecisionStream.ts:335` EqualityOperator `entry.at <= at`: `at` is a per-hold counter, so a message and a backlog entry never
  share one and infinity equals none.
- `DecisionStream.ts:370` ObjectLiteral `{}` (the collector's `state` initialiser): the fields are only tested for truthiness or
  `!== undefined`, and `undefined` tests as `false` and `undefined` do.

## Review findings

`107-REVIEW.md`: iteration 1 (1 critical, 2 warnings, 4 info) and iteration 2 (0 critical, 1 warning, 4 info).

| Finding | Disposition | Where it is held |
| ------- | ----------- | ---------------- |
| CR-01 (the timeout interrupts the caller's upstream) | fixed | `12d6d095` (RED), `45e5e479` (the forked collector), `214eeab2` (ADR-QD-220 1.1), `89ac649b` |
| WR-01 (`holdEarly` quadratic) | fixed | `951784be` (`makeHeld`, linear) |
| WR-02 (the docs overstate the backlog) | fixed | `7c9d0cfc`, `214eeab2` |
| IN-01 (devtools twin does not pin the drain) | accepted as left | core's twin pins it; a test seam in shipped `Source.ts` was not added |
| IN-02 (integration tests cannot see the eviction) | covered | the `makeHeld` unit rows |
| IN-03 (gate 14 probe checks only the count) | fixed | `5dc47471` |
| IN-04 (the refusal text is written twice) | left, by decision | a shared check needs a new public `@qadi/core` export (ADR-QD-099) |
| WR-03 (the held prelude stays reachable) | fixed | `23de3d18` (`release`), killed by a collection test in `1da601f5` |
| IN-05 (a stale word in a comment) | fixed | with `23de3d18` |
| IN-06, IN-07 | accepted | recorded in `107-REVIEW.md`'s iteration 2 disposition |
| IN-08 (the pre-`synced` defect is not pinned) | fixed | `frames that die before synced end the wait: …` |

## Gate

`pnpm check:pr < /dev/null`, run from the repository root with stdin closed as this plan's last command, after the commit of this
file. Its exit status, duration and output tail are recorded in `107-11-SUMMARY.md`, which this section points to.
