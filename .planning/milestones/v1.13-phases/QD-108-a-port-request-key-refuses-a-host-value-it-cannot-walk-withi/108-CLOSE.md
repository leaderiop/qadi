# Phase 108 close record

phase_base: f630e3a0aa935c66c837cbab521f73607286ea28 (read from `108-mutation-base.json`, non-empty)
head at scan: 831f9e92 (`docs(108-12): the port key bound's close, in its decision`); 48 commits in `"$PHASE_BASE"..HEAD`, every one
with a `(108…)` scope (`(108-NN)` for the twelve plans, and the code review's `(108)` commits, `15830306..66c7fb81`)

The code review (`108-REVIEW.md`) changed the walk after plans 01 to 10 (decision 9 of the ADR: linear closes, escapes counted, one
own-key listing, a `Date` whose time is not a number refused, an array length taken as `ToLength` of one coercion, a `Map` entry read
by index), and plan 108-11 closed the mutation score on that code. Every scan below ran over `"$PHASE_BASE"..HEAD`, so it measures
the code at HEAD, after the last source or test change of the phase (the last is plan 108-11's `475bfa16`); the commits after it are
documents. The mutation scores in `108-mutation-close.json` were first taken on that same code (`close_head` `475bfa16`).

**2026-11-29: the close was re-taken after review iteration 2.** The second review's fixes (`f56268c4..a837a058`: a key spends its own
length before its name is written, a bigint array length is `Unreadable`, a `Date` keys only when its own `getTime` and
`toISOString` agree with its intrinsic time, a changing own-key listing named a residual, the name comparator tested directly)
changed `PortKey.ts` and its tests after `475bfa16`, so the scores above were stale. Both Stryker invocations of
`108-mutation.mjs`'s header ran again, unchanged, each alone after two quiet checks 3 s apart, on `close_head`
`d51d0c1568b8c9878e82a1e7ff9f654d72a4af10`: `PortKey.ts` 100 (314 killed, 5 timeout, 0 survived, 0 no coverage; 2 runtime errors,
the cycle check's removal crashing the runner, as at the first close), `PortDerivation.ts` 100 (47), `CustomPredicate.ts` 100 (35),
`PortDescription.ts` 100 (17), `Question.ts` 100 (217) and `Capture.ts` 100 (52). `record close`, then `compare` (exit 0, every file
100 against a base of 100) and `fresh` (exit 0; `PortKey.ts` 171 mutants on 248 added lines, none open). No mutant survived, so no
row was added; nothing was re-baselined and no `Stryker disable` exists. Scans 1 to 7 below were taken at `831f9e92` and were not
re-run in full; the second review's added source lines (`git diff -U0 8d355819 HEAD -- 'packages/*/src/*'`, `PortKey.ts` only) hold
none of scan 1's constructs, no Node built-in and no id.

**2026-11-29: the close was re-taken after review iteration 3.** The third review's fixes (`9b91a240..17ea905c`: the question key's
array fast path reads a length with `+array.length` as the walk does, so a bigint is `Unreadable`; its `Set` path reads `size` once and
hands a size that is not a number, or is over the limit, to the plain walk; the walk's documentation says it may refuse a container whose
claim is over the limit) changed `Question.ts` and its tests after `d51d0c15`, so the scores above were stale. Both Stryker invocations of
`108-mutation.mjs`'s header ran again, unchanged, each alone after two quiet checks 3 s apart (the second waited on another session's
Stryker run, which was not touched), on `close_head` `b5af9b98ace0c54eae80b0eef18d728e37e14c5e`: `PortKey.ts` 100 (314 killed, 5 timeout,
0 survived, 0 no coverage; 2 runtime errors as before), `PortDerivation.ts` 100 (47), `CustomPredicate.ts` 100 (35), `PortDescription.ts`
100 (17), `Question.ts` 100 (228 killed, up from 217: the 11 mutants the two fixes added are all killed) and `Capture.ts` 100 (52).
`record close` (exit 0), then `compare` (exit 0, every file 100 against a base of 100) and `fresh` (exit 0; `PortKey.ts` 171 mutants on 257
added lines, `Question.ts` 20 on 23, `CustomPredicate.ts` 3 on 7, `PortDescription.ts` 2 on 8, none open). No mutant survived, so no row
was added; nothing was re-baselined and no `Stryker disable` exists. The `-array.length` mutant of `arrayToken` (`UnaryOperator`, line 391)
is killed by the existing seam row "writes an array itself" (a dense array written by the encoder, never handed to the stand-in), so no new
row was needed for it. The third review's added source lines (`git diff -U0 d51d0c15 HEAD -- 'packages/*/src/*'`) hold none of scan 1's
constructs, no Node built-in and no id. Scans 1 to 7 were not re-run in full.

**2026-11-29: the close was re-taken after the security fix.** The audit's UF-1 fix (`d2391f92`: the walk refuses a `Set` or `Map` whose
copied count differs from the `size` it read, `Unkeyable`, after the copy and its `TooLarge`; the question key's `Set` path hands such a
`Set` to the plain walk) changed `PortKey.ts` and `Question.ts` and their tests after `b5af9b98`, so the scores above were stale. Both
Stryker invocations of `108-mutation.mjs`'s header ran again, unchanged, each alone after two quiet checks 3 s apart, on `close_head`
`51c56ce149da571cc02373a3bea890a92b75a34f` (the source last changed at `d2391f92`): `PortKey.ts` 100 (322 killed, 5 timeout, 0 survived,
0 no coverage; 2 runtime errors as before), `PortDerivation.ts` 100 (47), `CustomPredicate.ts` 100 (35), `PortDescription.ts` 100 (17),
`Question.ts` 100 (231 killed, up from 228) and `Capture.ts` 100 (52). `record close` (exit 0), then `compare` (exit 0, every file 100
against a base of 100) and `fresh` (exit 0; `PortKey.ts` 179 mutants on 264 added lines, `Question.ts` 23 on 25, `CustomPredicate.ts`
3 on 7, `PortDescription.ts` 2 on 8, none open). No mutant survived, so no row was added for the close; nothing was re-baselined and no
`Stryker disable` exists. The rows the fix added carry it, among them the row that begins to read a `Set`'s members at the limit its size
and two make and not one below, which is what a `>` to `>=` mutant on the encoder's size check needs now that an honest `Set` is never
written at that limit.

**2026-11-29: the close was re-taken after the verification's fix.** The verification's bigint gap was fixed (`251b0177`, then `cc784b2e`: the walk
and the question key's encoder ask `decimalLongerThan` before a bigint's text is written, so a bigint of 2^30 bits is refused in 0.18 s, not
114 s; the bound shifts the signed value and tests for 0 or -1). That changed `PortKey.ts` and `Question.ts` and their tests after `51c56ce1`, so the
scores above were stale. Both Stryker invocations of `108-mutation.mjs`'s header ran again, unchanged, each alone after two quiet checks 3 s apart
(a script that waits for both checks and never stops another process), on `close_head` `cc784b2ee52b1fa027f20235dbc311362694cc52` (the source
last changed there): `PortKey.ts` 100 (344 killed, 10 timeout, 0 survived, 0 no coverage; 2 runtime errors as before), `PortDerivation.ts` 100 (47),
`CustomPredicate.ts` 100 (35), `PortDescription.ts` 100 (17), `Question.ts` 100 (231 killed) and `Capture.ts` 100 (52). `record close` (exit 0), then
`compare` (exit 0, every file 100 against a base of 100) and `fresh` (exit 0; `PortKey.ts` 211 mutants on 295 added lines, `Question.ts` 24 on 30,
`CustomPredicate.ts` 3 on 7, `PortDescription.ts` 2 on 8, none open). The five new timeouts of `PortKey.ts` are the mutants that write a bigint's
text before asking its size (a result no row can tell, so the rows holding a bigint of 2^28 bits kill them by the runner's timeout). One mutant
survived in a first run (`n < 0n` to `n <= 0n`, 99.72): no input tells it apart, since `-0n` is `0n`; it was removed by changing the code, not argued
equivalent, and the run above is the second. Nothing was re-baselined and no `Stryker disable` exists.

Scratch files (the diffs and their added lines) live in the session scratchpad, not in the repo. Every scan ran under `LC_ALL=C`, in a
shell that first read `PHASE_BASE` and refused an empty value. Each git command's output was captured into a file before it was
piped, and its exit status printed, so a failed `git diff` cannot read as a clean scan.

## Scans

### 1. AX-04 constructs in added code lines under `packages/*/src`

```
$ git diff --name-status "$PHASE_BASE"..HEAD -- 'packages/*/src/*'          (exit 0)
M	packages/core/src/CustomPredicate.ts
M	packages/core/src/PortDerivation.ts
M	packages/core/src/PortDescription.ts
M	packages/core/src/PortKey.ts
M	packages/core/src/Question.ts
M	packages/devtools/src/model/Capture.ts
$ git log --format='%h %s' "$PHASE_BASE"..HEAD -- 'packages/*/src/*'
475bfa16 refactor(108-11): the walk lists an object's keys in one loop and takes a length without a branch
28d58ec3 docs(108): IN-04 IN-06 IN-07 PortKey.ts states the walk's costs and residuals as measured
72278f79 fix(108): IN-05 a Map's entries are read by index
701b5908 fix(108): IN-01 IN-02 an array length is ToLength of one coercion, and no array passes 2^32 - 1
e8a6a014 fix(108): WR-03 a Date whose time is not a number is refused as unkeyable
228c3eaf fix(108): WR-02 an object's own keys are listed once
c8186b38 fix(108): WR-01 an object closes without sorting its children's texts, and a key counts its escapes
a003d0e2 docs(108-07): a port request key refuses a value too large to key, the release notes
32ea822f fix(108-05): a port request key walks under a budget and reads each size once
```

Six modified paths, none added or removed, in exactly the nine commits above. `git diff -U0` over the `/*` pathspec (the bare
`'packages/*/src'` selects nothing) gives **256 added lines**; with the blank lines and the comment lines (`^\s*(//|\*|/\*)`)
removed, **116 added code lines**. Both counts are non-empty, so the scan cannot pass vacuously. One `grep -cE` per construct over
the 116 code lines, every hit read; a construct counts only on an added line (`-U0` shows no context), and the one `let` is read from
its source position:

| Construct | Pattern | Hits |
| --------- | ------- | ---- |
| `switch (` | `switch \(` | 0 |
| `Effect.fnUntraced` | `Effect\.fnUntraced` | 0 |
| an `as` cast (or `as const`) | `\bas [A-Za-z{(]` | 1, not a cast: `import * as Iterable from "effect/Iterable"` |
| a non-null `!` | `[A-Za-z0-9_)]!([.;,) ]\|$)` and `\]!` | 0 |
| an angle-bracket cast | `<[A-Z][A-Za-z]*>\(` | 2, not casts: the explicit type argument of `walkKey<KeyRefusal>(…)` at `PortKey.ts:106` and `:110` |
| `any` | `\bany\b` | 0 |
| `async` / `await` | `\basync\b\|\bawait\b` | 0 |
| `console.` | `console[.]` | 0 |
| the process environment object | `process[.]env` | 0 |
| ambient time | `Date\.now\|new Date\(\|performance\.now` | 0 |
| `Record<string, unknown>` | `Record<string, unknown>` | 0 |
| `Stryker disable` | `Stryker disable` | 0 |
| `Math.max(0` | `Math\.max\(0` | 1, read: `toLength`'s clamp, `Math.max(0, Math.min(Math.floor(claimed) \|\| 0, Number.MAX_SAFE_INTEGER))` (`PortKey.ts:232`), the form plan 108-11 chose so that no mutant of it survives; the `\|\| 0` is what keeps a NaN length from poisoning the slot tally |
| a module-scope `let` or `var` | `^(export )?(let\|var) ` | 0 |
| any `let` or `var` | `^\s*(export )?(let\|var) ` | 1, not module-scope: `let held = 0` (`PortKey.ts:276`), two spaces in, inside `walkKey` (declared at `:260`), the walk's slot tally; no `let` or `var` sits at column 0 in any of the six files |

`Object.hasOwn`, `orDie`, `catchTags`, `Effect.either`, `Promise` and `.then(` over the whole diff: none added. No finding.

### 2. Budgets move only with their table

```
$ git diff --stat "$PHASE_BASE"..HEAD -- scripts/check-house-style.mjs AGENTS.md          (exit 0)
(empty)
```

Empty, so `UNTRACED_BUDGET`, `SWITCH_BUDGET`, `ANY_BUDGET`, `HAS_CUSTOM_BUDGET`, `PORT_DOUBLE_BUDGET`, `METRIC_ID_LITERAL_BUDGET`,
`SPAN_KEY_LITERAL_BUDGET`, `NOT_CALLABLE_PIN_BUDGET`, `MODULE_STATE_BUDGET`, `UNTRUSTED_DECODE_BUDGET` and the rest did not move, and
no AGENTS.md table changed. The phase's source adds no token any budget counts (scan 1).

### 3. Unchanged files

```
$ git diff --stat "$PHASE_BASE"..HEAD -- pnpm-lock.yaml packages/core/src/index.ts packages/devtools/src/index.ts \
    packages/core/test/surface.test.ts packages/devtools/test/surface.test.ts packages/devtools/test/surface.tst.ts \
    stryker.config.mjs stryker.devtools.mjs tsconfig.build.json 'packages/*/package.json' package.json          (exit 0)
(empty)
```

Empty. `pnpm-lock.yaml` and every `package.json` unchanged: no package was installed or upgraded and no dependency or script moved.
Neither barrel moved and the three surface pins did not: `requestKey` and `PORT_KEY_BOUND` stay package-private, so no export was added
or removed. `KeyRefusal` gained a member (a type's own union, not a new name), which is why `spec/overview.md` keeps 485 table lines at
the base and at HEAD and changes four of them in place. Neither Stryker config nor `tsconfig.build.json` changed: the close used the
base's configs and invocations.

### 4. AX-08: ids in added lines

```
$ git diff -U0 "$PHASE_BASE"..HEAD -- packages features apps/website .changeset spec scripts > scratch   (exit 0, 2531 lines)
$ node scratchpad/s4-ids.mjs scratch
files in diff: 29
spec/README.md: added 1, removed 1
no file adds more ids than it removes
exit=0
```

The script counts, per file (`+++ b/` headers), the lines matching `(^|[^A-Z])D-[0-9]{2}([^0-9]|$)|PKEY-0|AX-0|108-[0-9]|Phase 108`
among added (`+`, not `+++`) and removed (`-`, not `---`) lines, and fails a file whose added count exceeds its removed count. One
file of the 29 carries a match, `spec/README.md`, with one added and one removed line: `spec-revise.mjs` re-renders a whole Change
History cell, and the cell's old entries (`ARCH-20 D-20-b superseded`, `D-01 approved`, earlier phases') show once as the removed
line and once as the added one. None of the shipped source, test, BDD, changeset, website or script files and none of the added
lines of the new or edited ADRs carries a match: the changeset `.changeset/core-port-request-key-walks-under-a-budget.md`, the
upgrade entry in `apps/website/src/content/docs/docs/reference/upgrading.md`, every test title and `scripts/check-package-install.mjs`
carry no D-number, plan id, requirement id or phase number.

### 5. No Node built-in import under `packages/*/src`

```
$ grep -cE 'from "node:|require\("node:|from "(fs|path|os|crypto|util|events|stream|buffer|child_process)"' scratch-added-lines
0
```

Over the 256 added lines of scan 1. `no-node-builtin-import` is in the house-style gate that `pnpm check:pr` runs. The abort rows' child
process harness (`PortKeyAbort.test.ts`, `portKeyChild.ts`, `hostileKeys.ts`) is test scope and outside this rule.

### 6. Hygiene

- `git diff --name-only "$PHASE_BASE"..HEAD` lists 48 paths; none starts with `.planning/milestones`, `.planning/config.json` or
  `.planning/state.json` (count 0), and no commit in the range touches `.planning/milestones` (count 0).
- Every one of the 48 commit subjects has a `(108…)` scope (count of subjects without one: 0).
- Each of the 48 commits carries `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` exactly once (count of commits with a
  different number: 0).
- `git branch -a --contains HEAD` lists only `audit-fixes`: no push, release, publish or merge.
- The range adds one changeset, `.changeset/core-port-request-key-walks-under-a-budget.md` (`@qadi/core` then `@qadi/devtools`),
  consumes none, and changes no `CHANGELOG.md` (count 0). The one file the phase added and removed, `108-mutation-equivalent.json`,
  is not in the net diff.

### 7. The promoted design

```
$ grep -rlE 'import[^;]*canonicalKey|canonicalKey\(' packages/*/src | grep -v packages/core/src/PortKey.ts     (printed nothing, grep exit 1)
$ grep -cE 'requestKey|PORT_KEY_BOUND' packages/core/src/index.ts                                               0
$ grep -c 'Iterable.take' packages/core/src/PortKey.ts                                                           4
$ grep -c 'Iterable\.take(' packages/core/src/PortKey.ts                                                         2
```

No source file other than `PortKey.ts` calls `canonicalKey` (`Question.ts` names it in comments only), and the barrel exports neither
`requestKey` nor `PORT_KEY_BOUND`. The plan's literal `Iterable.take` count is 4, not 2: two are the calls (`PortKey.ts:349` for a
`Set`, `:355` for a `Map`) and two are comment lines (`:77` and `:301`) added by the review fixes' documentation. The call-site count,
`Iterable\.take\(`, is 2 as the plan intends.

## Requirements

| Requirement | Evidence |
| ----------- | -------- |
| PKEY-01 | RED on the base: twenty-four regressions red by their own assertion, none by timeout (`108-RED-EVIDENCE.md` `## RED (in process)`: thirteen rows, commit `203a03ab`; `## RED (child process)`: eleven abort-class rows that abort the base with a 64 MB heap, `c88b3b9c`; `## RED (whole suite)`: `red 24 by-assertion 24 outside 0 unloaded 0 kept 3`). GREEN in plan 108-05 (`32ea822f`, `a5b2eeec`): all twenty-four pass, `failed 0 total 5650`, and the moved-assertion inventory has two literal swaps and nothing the design forced. The review's rows (WR-01 to WR-04, IN-01, IN-02, IN-05) were each red before their fix (`## Review fixes`). |
| PKEY-02 | The tracer, `32ea822f`: `requestKey` and `KeyRefusal.TooLarge` serve every port key and the question key. The edge rows of plan 108-06 (`2235a9e3`, eighteen rows: the bound, the arithmetic, the read counts, the sentence); the registry row that every registered port refuses an over-bound value in every argument position and the consumer rows (doubles, both history fixtures, capture and replay) of plan 108-08 (`4db4dd4d`, eleven rows, each seen red against callers pointed back at `canonicalKey`); gate 14's packed consumer matches the four-member `KeyRefusal` and sees the packed port refuse a 300000-unit request (plan 108-10, `ca3203df`). |
| PKEY-03 | The decision ADR-QD-221, written before any source (`d26a912e`), revised at 1.1 and 1.2 for the review and closed at 1.3 (`831f9e92`); BEH-QD-847, INV-QD-450, the restated BEH and INV rows and the traceability rows (`7cc9ec8c`, `d2e26a91`); the changeset and the upgrade entry (`a003d0e2`); CCR-QD-501 opened, extended and completed (`spec/README.md` 1.456 to 1.459). |
| AX-01 | `## Gate`: `pnpm check:pr < /dev/null` as the plan's last command; its result is in `108-12-SUMMARY.md`. |
| AX-02 | The four ids were reserved once with `scripts/next-id.mjs` in plan 108-01 and recorded in `108-01-SUMMARY.md` (ADR-QD-221, BEH-QD-847, INV-QD-450, CCR-QD-501); the spec rows are those of PKEY-03. `pnpm spec:verify:strict` (21 pass, 0 fail) and `spec-revise.mjs --check` exit 0 at `831f9e92`. |
| AX-03 | ADR-QD-221's Effect modules table names `effect/Iterable` `take`, `effect/Equal` and `effect/Hash` `structure` with the `file:line` read in the installed `effect` (4.1.2), each with its verdict; the walk uses `Iterable.take` at two call sites (scan 7). |
| AX-04 | Scans 1, 2 and 7: no `switch`, `fnUntraced`, cast, non-null, `any`, `async`, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `Stryker disable` or module-scope `let` added, the one `Math.max(0` and the one function-scope `let` read, no budget or AGENTS.md table moved, and no source caller of `canonicalKey` outside `PortKey.ts`. |
| AX-05 | Coverage: the `coverage` step of the `pnpm check:pr` run in `108-12-SUMMARY.md`, with the in-process rows of plans 108-02, 108-06 and 108-08 carrying core's threshold (assumption A2). Mutation: all six touched files at 100 against a base of 100 (`108-mutation-close.json`, `compare` exit 0); no mutant on an added line is open (`108-mutation-fresh.json`, `fresh` exit 0; `PortKey.ts` 179 mutants on 264 added lines at the close re-taken after the security fix); nothing re-baselined; no `Stryker disable`. |
| AX-06 | `108-RED-EVIDENCE.md`: the base suites green first, then the twenty-four RED rows with their failing text recorded on the unchanged tree, then the review's rows in `## Review fixes`; the abort-class rows run in a child process with a heap cap, so the vitest worker never holds a hostile value. |
| AX-07 | Gate 13: `spec/overview.md` keeps 485 table lines at the base and HEAD, four changed in place for `KeyRefusal` and `describeKeyRefusal`; scan 3 shows no barrel changed. Gate 14: the packed consumer in `scripts/check-package-install.mjs` matches `Circular`, `Unkeyable`, `Unreadable` and `TooLarge` and probes the refusal (plan 108-10). One changeset for `@qadi/core` and `@qadi/devtools` (a breaking minor for core), plus the upgrade-guide entry. |
| AX-08 | Scans 4 and 6: no D-number, plan id, requirement id or phase number is added to shipped source, test titles, BDD, the changeset or the website text; nothing was pushed, released, published or merged; nothing under `.planning/milestones`, `.planning/config.json` or `.planning/state.json` was staged. |

## Edge tally

Thirty items, read from the `[edge …]` truths, the backstop and the `assumptions:` of plans 108-01 to 108-12.

| Edge | Status | Plan and where it is held |
| ---- | ------ | ------------------------- |
| PKEY-01 empty | covered | 108-02: an empty array, `Set`, `Map` and object, and a proxied array claiming 0 elements, key as `canonicalKey` keys them |
| PKEY-02 empty | covered | 108-02: a `null` subject is `Unreadable` at `[]`, never a throw |
| AX-06 empty | covered | 108-02: the reader requires exactly thirteen red, the two pins passed and no file failing to load |
| AX-06 encoding | covered | 108-02: exact `ancestorTitles` equality and `includes` on assertion messages |
| PKEY-03 concurrency | covered | 108-03: every count the walk keeps is local to one call; `pnpm lint`'s module-state budget unchanged |
| AX-03 empty | covered | 108-03: what `Iterable.take` does with a count at or below zero or NaN, and why the copy never reaches it |
| AX-03 encoding | covered | 108-03: the modules table records module paths, names, file and line |
| AX-03 concurrency | covered | 108-03: `Iterable.take` holds no state, two concurrent keys of one `Set` each take their own iterator |
| PKEY-01 concurrency | covered | 108-04: each abort case runs in its own child process, one at a time |
| PKEY-01 adjacency | covered | 108-06: `PORT_KEY_BOUND - 3` keyed, `- 2` refused at `[]`; the tally refuses one slot past its threshold |
| PKEY-01 encoding | covered | 108-06: the bound counts UTF-16 code units; astral characters; arrays nested 100,000 deep |
| PKEY-01 ordering | covered | 108-06: `Set`s and `Map`s with the same members in another order share a key; a lying `size` is keyed in full |
| PKEY-02 adjacency | covered | 108-06: `PORT_KEY_BOUND >= 2 * QUESTION_KEY_BOUND` and the constructed worst case beside it |
| PKEY-02 encoding | covered | 108-06: the `TooLarge` sentence's exact text at the root and at a nested path |
| PKEY-02 ordering | covered | 108-06: the size check before the copy and the copy before the tally; a proxy claiming 2^32 - 1 keys is `Unreadable` |
| AX-07 adjacency | covered | 108-07: the entry sits directly after the last 0.13 entry |
| AX-07 empty | covered | 108-07: a consumer that never matches `KeyRefusal` changes nothing, and the entry says so |
| AX-07 encoding | covered | 108-07: 262,144 in prose, `262144` in the sentence quoted |
| AX-07 ordering | covered | 108-07: `@qadi/core` listed before `@qadi/devtools` |
| PKEY-02 concurrency | covered | 108-08: capture calls the live port exactly once per request it cannot key |
| AX-05 boundary | covered | 108-11: `compare` passes a close equal to its base and fails one mutant below; all six files equal their base, exit 0 |
| AX-05 concurrency | covered | 108-11: each Stryker run started with `ps` clear on two checks 3 s apart, and no vitest ran beside it |
| AX-04 adjacency | covered | 108-12: a construct counts only on an added line, and the one `let` was read from its source position (scan 1) |
| AX-04 empty | covered | 108-12: 256 added lines and 116 added code lines, both non-empty (scan 1) |
| AX-04 encoding | covered | 108-12: the pathspec is quoted `'packages/*/src/*'` (scan 1) |
| AX-04 ordering | covered | 108-12: the scans ran at `831f9e92`, after plan 108-11's last source change `475bfa16`, and the head is recorded above |
| AX-05 precision (backstop) | backstop | 108-11: the score is compared at the formula's full precision as `108-mutation.mjs` computes it, never a rounded display value |
| A1 | flagged, unresolved | 108-01: `next-id.mjs` reads every worktree's `spec/` and the shared reservation file, so the four ids are unused anywhere; all four are cited (ADR-QD-221, BEH-QD-847, INV-QD-450, CCR-QD-501), so no reserved id is left as a gap |
| A2 | flagged, unresolved | 108-12: `pnpm check:pr`'s coverage runs `PortKeyAbort.test.ts`, whose child processes report no coverage, so core's threshold rests on the in-process rows; a shortfall adds an in-process row, never a threshold change |
| A3 | flagged, unresolved | 108-12: the id scan counts per file on added against removed lines, so a re-rendered Change History cell is not a new id (scan 4) |

Tally: **30 = 26 explicit + 1 backstop + 3 flagged**, 0 residual. The flagged three are A1 in plan 108-01 and A2 and A3 here.

## Equivalent mutants

None. Plan 108-11 first argued three mutants of `PortKey.ts` equivalent (`toLength`'s `claimed >= 0`, and the `filter` and its
predicate over an object's own keys) and then changed the code so they no longer exist (one loop over the single own-key listing, a
length taken without a branch); `108-mutation-equivalent.json` was removed with `git rm`, and `compare` and `fresh` both exit 0
without it.

## Gate

`pnpm check:pr < /dev/null`, run from the repository root with stdin closed as this plan's last command, after the commit of this
file. Its exit status, duration and output tail are recorded in `108-12-SUMMARY.md`, which this section points to.
