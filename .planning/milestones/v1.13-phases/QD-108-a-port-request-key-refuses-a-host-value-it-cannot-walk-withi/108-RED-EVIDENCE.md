# Phase 108 RED evidence

phase_base: f630e3a0aa935c66c837cbab521f73607286ea28

`git diff "$PHASE_BASE" -- packages` is empty: every run below is on the unchanged tree.

`node --version`: v26.13.0

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/core packages/devtools` | 200 files, 5623 tests passed, 0 failed |
| `pnpm test:tstyche` | exit 0 (83 files, 454 tests passed, 2 skipped) |
| `pnpm test:bdd` | exit 0 (34 files, 570 tests passed) |
| `pnpm typecheck` | exit 0 |

| File | Passing tests |
| ---- | ------------- |
| `packages/core/test/PortKey.test.ts` | 63 |
| `packages/core/test/PortConformance.test.ts` | 111 |
| `packages/core/test/Question.test.ts` | 117 |
| `packages/core/test/PortDescription.test.ts` | 32 |
| `packages/core/test/DecisionHistory.test.ts` | 22 |
| `packages/core/test/SignatureHistory.test.ts` | 33 |
| `packages/devtools/test/model/Capture.test.ts` | 55 |

Plans 108-02 and 108-04 append the RED text and plan 108-05 the inventory.

## RED (in process)

Test commit: `203a03ab` (`test(108-02): a port request key walks a host value with no budget, and the custom key throws`), on the unchanged source (`git status --porcelain -- packages` empty).

Command: `pnpm vitest run packages/core --reporter=json --outputFile=reports/108-red-inprocess.json < /dev/null` (exit 1).

Reader's counts: `red 13 by-assertion 13 outside 0 unloaded 0 pins 2 passed 3506`. `pnpm typecheck` and `pnpm lint` exit 0 on the test commit.

The fifteen titles on the base:

| Describe | Title | Base |
| -------- | ----- | ---- |
| a port request key walks under a budget | a request holding a million-element array is refused after reading at most the bound of its elements | red |
| a port request key walks under a budget | a request holding a Set of 100,000 members is refused after reading at most the bound of its members | red |
| a port request key walks under a budget | a request holding a Map of 100,000 entries is refused after reading at most the bound of its entries | red |
| a port request key walks under a budget | a request holding a Set of 300,000 members is refused without iterating one | red |
| a port request key walks under a budget | a request holding a Map of 150,000 entries is refused without iterating one | red |
| a port request key walks under a budget | a request holding objects nested 100,000 deep is refused | red |
| a port request key walks under a budget | a request holding arrays nested 300,000 deep is refused | red |
| a port request key walks under a budget | a request reads each array length once | red |
| a port request key walks under a budget | a request holding a chain of objects that each claim 30,000 keys is refused after entering at most the bound of levels | red |
| a port request key walks under a budget | a request holding a chain of Sets that each yield 30,000 members is refused after entering at most the bound of levels | red |
| a custom request key that cannot read its subject refuses | a subject whose id getter throws is Unreadable at the request root, never a throw | red |
| a custom request key that cannot read its subject refuses | a null subject from an untyped caller is Unreadable at the request root, never a throw | red |
| the question key reads an array length once | a subject attribute whose array length coerces anew on every read is coerced once | red |
| a port request key keeps the text canonicalKey gives within the bound | a custom request keys as canonicalKey keys its tuple, for every value the law draws | green |
| a port request key keeps the text canonicalKey gives within the bound | an empty array, Set, Map and object key as canonicalKey keys them | green |

First line of each failure message, as vitest printed it:

- million-element array, Set of 100,000, Map of 100,000, Set of 300,000, Map of 150,000, objects 100,000 deep, arrays 300,000 deep: `AssertionError: the request was keyed in full: no budget refused it: expected 'keyed' to equal 'TooLarge'` (seven rows, each the same text)
- a request reads each array length once: `AssertionError: a size was read more than once: expected 2 to equal 1` (2 `length` reads on the base)
- chain of objects claiming 30,000 keys: `AssertionError: the refusal read more than its bound: expected 40 to be at most 20` (40 levels entered)
- chain of Sets yielding 30,000 members: `AssertionError: the refusal read more than its bound: expected 40 to be at most 20` (40 levels entered)
- subject whose id getter throws: `AssertionError: the custom request key threw instead of refusing: expected Error: id getter boom to equal undefined`
- null subject: `AssertionError: the custom request key threw instead of refusing: expected TypeError: Cannot read properties of null… to equal undefined`
- question key coercion: `AssertionError: an array length was coerced more than once: expected 6 to equal 1` (6 coercions of the `length` object on the base)

These thirteen turn green in plan 108-05, and every other core test stays green until then.

## RED (child process)

Test commit: `c88b3b9c` (`test(108-04): a host value aborts the process through a port request key`), on the unchanged source (`git status --porcelain -- packages` empty; `git diff --stat "$PHASE_BASE"..HEAD -- packages/core/src packages/devtools` empty).

Each row spawns `process.execPath --experimental-strip-types --max-old-space-size=64 packages/core/test/portKeyChild.ts <case>` with a 20 s timeout. Run by hand on the base, each child exited 134 within one second (the shell's reading of SIGABRT); through `spawnSync` every red row read `signal SIGABRT, status null`. No row ran into the timeout.

Command: `pnpm vitest run packages/core/test/PortKeyAbort.test.ts --reporter=json --outputFile=reports/108-red-child.json < /dev/null`: `failed 11 by-abort 11 control 1`. `pnpm typecheck` and `pnpm lint` exit 0.

| Title | Case | Base | Child |
| ----- | ---- | ---- | ----- |
| the child process keys a plain request | `plain` | green | keyed, exit 0 |
| a custom request holding an array that claims 2^32 - 1 elements in a subject attribute is refused | `subject-claimed-length` | red | SIGABRT, status null |
| … in a resource attribute is refused | `resource-claimed-length` | red | SIGABRT, status null |
| … in its params is refused | `params-claimed-length` | red | SIGABRT, status null |
| a derived request holding an array that claims 2^32 - 1 elements is refused | `derived-claimed-length` | red | SIGABRT, status null |
| a custom request holding a length that grows after it is read is keyed by the length it read | `port-length-trap` | red | SIGABRT, status null |
| a question holding a length that grows after it is read is keyed by the length it read | `question-length-trap` | red | SIGABRT, status null |
| a custom request holding a length whose value grows on each coercion is keyed by its first | `port-length-valueof` | red | SIGABRT, status null |
| a custom request holding a Set that reports no members and never ends is refused | `port-endless-set` | red | SIGABRT, status null |
| a custom request holding a Map that reports no entries and never ends is refused | `port-endless-map` | red | SIGABRT, status null |
| a question holding a Set that reports no members and never ends is refused | `question-endless-set` | red | SIGABRT, status null |
| a custom request holding a chain of arrays that each claim 30,000 elements is refused | `port-array-claim-chain` | red | SIGABRT, status null |

Every red row's first failure line is `AssertionError: the key aborted the process (signal SIGABRT, status null): expected 'SIGABRT' to equal null`.

CI floor: `~/.nvm/versions/node/v22.12.0/bin/node --experimental-strip-types packages/core/test/portKeyChild.ts plain` prints a `keyed` line and exits 0 (its ExperimentalWarning on stderr is expected, so no row asserts an empty stderr).

Devtools has no child row. A child that imports `@qadi/core` from source (`packages/core/src/index.ts`, loaded through `node --experimental-strip-types`) fails with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX: TypeScript parameter property is not supported in strip-only mode` (`packages/core/src/Admission.ts`), and devtools' `Capture.ts` imports the barrel. Capture's first call is the same `customPredicatePort.key` these rows run, so its base behaviour is these rows' abort; plan 108-08 runs the 2^32 - 1 proxy through capture in process after the fix.

## RED (whole suite)

Command: `pnpm vitest run packages/core packages/devtools --reporter=json --outputFile=reports/108-red.json < /dev/null` (exit 1), on the same tree (`git status --porcelain -- packages` empty).

Reader's counts: `red 24 by-assertion 24 outside 0 unloaded 0 kept 3` (5650 tests, 5626 passed). The twenty-four are the thirteen in-process rows of plan 108-02 and the eleven child-process rows above, each failing on its assertion message. The `kept 3` are the child control and the two preservation pins, all passed.

## Owner checkpoint

checkpoint: not reached (inventory: 0 failing tests after the fix, so no class (b) or (c) entry; the one class (a) entry is the literal swap below)

## Moved-assertion inventory

Method: `reports/108-fix.json` (the five source files, test files untouched) read against `reports/108-base.json` (passed on the base) and `reports/108-red.json` (the twenty-four red). Result: `failed 0 total 5650 base-lost 0 red-not-green 0 red 24`. No test that passed on the base failed after the fix, so no assertion moved because of the design.

| File | Test | Class | Before | After | Why |
| ---- | ---- | ----- | ------ | ----- | --- |
| `packages/core/test/PortKey.test.ts` (describe "a port request key walks under a budget", was line 639) | the ten rows of that describe that name the bound | (a) | `const PORT_BOUND = 262_144;` | `PORT_KEY_BOUND` imported from `../src/PortKey.ts` | the phase's own literal replaced by the declaration it duplicated; the value is the same |
| `packages/core/test/PortKeyAbort.test.ts` (lines 9-10) | the eight rows that pass a bound to `refused(...)` | (a) | `const PORT_BOUND = 262_144;` and `const QUESTION_BOUND = 65_536;` | `PORT_KEY_BOUND` and `QUESTION_KEY_BOUND`, imported | same values, read from their declarations |

Slot tally threshold: the limit (`held > budget.limit`). The fallback to twice the limit was not needed: no earlier budget row moved its refusal path or count.

## GREEN

- Fix commit `32ea822f` (`fix(108-05): a port request key walks under a budget and reads each size once`); test commit `a5b2eeec` (`test(108-05): the regressions read the bounds from their declarations`).
- `pnpm typecheck`, `pnpm lint` (house-style: 659 files clean), `pnpm circular` (no cycle), `pnpm test:tstyche` (83 files, 454 passed, 2 skipped, as on the base): exit 0.
- `pnpm vitest run packages/core packages/devtools --reporter=json --outputFile=reports/108-green.json` exit 0, reader's counts `failed 0 total 5650 passed 5650 base-lost 0 red-not-green 0 red 24`.
- `git diff --stat "$PHASE_BASE"..HEAD -- packages/devtools` and `-- packages/core/src/index.ts packages/core/test/surface.test.ts` are empty.
- The twenty-four titles of RED (in process) and RED (child process) above all pass: the two `PortConformance.test.ts` custom-key rows, the ten `PortKey.test.ts` budget rows, the one `Question.test.ts` length row, and the eleven `PortKeyAbort.test.ts` rows (the child control stays green as before).

## Review fixes

Source review: `108-REVIEW.md` (committed at `15830306`). Each RED row below was added to its test file and run before
its finding's source change, on a tree whose code for that path was still HEAD's (`git diff 15830306 -- packages/core/src`
touched only the earlier findings' lines). Each failed by assertion, then passed after the fix, and the whole of
`pnpm vitest run packages/core packages/devtools` stayed green after every finding.

| Finding | File | Title | First failure line before the fix |
| ------- | ---- | ----- | --------------------------------- |
| WR-01 | `PortKey.test.ts` | a key name is counted as it is written, so one that escapes past the bound is refused at that key | `AssertionError: expected [] to deeply equal [ Array(1) ]` (refused at the root's final check, not at the key) |
| WR-02 | `PortKey.test.ts` | an object's own keys are listed once, so its symbol check and its key read one answer | `AssertionError: expected 2 to equal 1` (two `ownKeys` trap calls; the second proxy keyed as `{}` at HEAD, probed) |
| WR-03 | `PortKey.test.ts` | a Date whose time is not a number is refused, so it cannot forge the tokens after it | `AssertionError: expected { Object (success) } to deeply equal { Object (failure) }` (`[D1;,d2;]`, the text of `[new Date(1), 2]`) |
| IN-01 | `PortKey.test.ts` | a length is taken as an array's own would be: a fraction is cut, and one at or under zero is empty | `AssertionError: expected { Object (success) } to deeply equal { Object (success) }` (`[s"a",s"b",s"c"]` for a length of 2.5) |
| IN-02 | `PortKeyAbort.test.ts` | an array that claims an infinite length is unreadable, not walked | `AssertionError: the key aborted the process (signal SIGABRT, status null): expected 'SIGABRT' to equal null` |
| IN-02 | `PortKeyAbort.test.ts` | an array that claims 2^33 elements is unreadable, not walked | `AssertionError: the key aborted the process (signal SIGABRT, status null): expected 'SIGABRT' to equal null` |
| IN-05 | `PortKey.test.ts` | a Map's entries are read by index, so no entry's own iterator runs | `AssertionError: expected 1 to equal +0` (one call of the entry's own iterator) |

The IN-02 rows aborted (64 MB heap) rather than hung: the lazy walk filled the heap with `u` tokens in under a second.

**WR-04, the two new rows**, "a request holding a Set that claims 100,000 members and yields ten times the bound is refused
after reading at most the bound of its members" and the `Map` twin. On a scratch copy of `PortKey.ts` with `copyCap`
returning `Infinity`, both failed: `AssertionError: the refusal read more than its bound: expected 2621440 to be at most
262144`, each. The file was restored from the kept copy: `cmp` printed nothing and `git diff -- packages/core/src/PortKey.ts`
was empty. The two earlier rows are unchanged.

**WR-01, the accounting chosen.** Spending the whole JSON name (`JSON.stringify(key).length + 1`), as first planned, moved
one existing assertion, so it was not kept: `PortKey.test.ts` "names where the walk was when it counted the last entry in,
and where a key was counted", `budgeted({ abcde: 1 }, 12, [7])`, expected `over([7])`, received `over([7, "abcde"])`
(`PortKey.test.ts:595`). A key now spends its JSON name less the two quotes, plus 1: what it spent before for a name with no
escape, and its escapes on top. The RED row passes and no existing assertion moved.

**Text and refusal kept.** A fast-check comparison of HEAD's `walkKey` (from `git archive 15830306`) and the fixed one, over
values of every container kind with unescaped key names and limits of none or 0 to 200: 200,000 runs after WR-01 and 50,000
to 100,000 after each later finding, 0 differences in text, refusal tag or path. With arbitrary binary key names, 8 of
100,000 runs differed, each only in the path of an `Over` refusal, which the escape accounting moves earlier.

**Timing** (`requestKey`, Node 26.13.0, best of three, one machine; evidence only, no test asserts a time):

| Value | Before (HEAD) | After | Answer after |
| ----- | ------------- | ----- | ------------ |
| `{a: child, b: 1}` nested 10,000 deep | 102 ms | 13 ms | keyed, 140,003 |
| `{a: child, b: 1}` nested 20,000 deep | 568 ms | 15 ms | `TooLarge` at the root |
| `{a: child, b: 1}` nested 28,000 deep | 1,144 ms | 24 ms | `TooLarge` at the root |
| `{"\u0000": child, "\u0001": 1}` nested 10,000 deep | 236 ms | 8 ms | keyed, 240,003 |
| `{"\u0000": child, "\u0001": 1}` nested 28,000 deep | 1,921 ms | 7 ms | `TooLarge` inside the nest (path length 26,986; before at the root) |
| `{"\u0000": child}` nested 40,000 deep | 19 ms | 7 ms | `TooLarge` inside the nest (path length 29,127; before at the root) |
| `[child, 1]` nested 43,690 deep (the deepest that keys) | 708 ms | 19 ms | keyed, 262,143 |
| `[child, 1]` nested 43,691 deep | 690 ms | 20 ms | `TooLarge` at the root |
| `Set{child, 1}` nested 40,000 deep | 795 ms | 35 ms | `TooLarge` at the root |
| `Map{child=1}` nested 40,000 deep | 47 ms | 45 ms | `TooLarge` at the root |

The residual, a `Set` or `Map` whose members' texts share a first code unit, so V8 flattens both to compare them:

| Value | Before (HEAD) | After | Answer after |
| ----- | ------------- | ----- | ------------ |
| `Set{child, Set{}}` nested 20,000 deep | 271 ms | 216 ms | keyed, 140,003 |
| `Set{child, Set{}}` nested 37,449 deep | 1,199 ms | 820 ms | `TooLarge` at the root |
| `Set{child, Set{}}` nested 40,000 deep | 1,417 ms | 959 ms | `TooLarge` at the root |
| `Set{child, Set{}}` nested 60,000 deep | 3,133 ms | 2,106 ms | `TooLarge` at the root |
| `Set{child, Set{}}` nested 65,000 deep | 3,715 ms | 2,412 ms | `TooLarge` at the root |
| `Map{child=1, Map{}=1}` nested 20,000 deep | 704 ms | 459 ms | `TooLarge` at the root |
| `Map{child=1, Map{}=1}` nested 40,000 deep | 1,088 ms | 692 ms | `TooLarge` inside the nest |

`Set{child, 1}` is fast after the fix because its members differ in their first code unit and V8 compares without
flattening; `Set{child, Set{}}` is the worst case measured, O(limit × the nesting depth), about 2.4 s at 65,000 deep.

**Gates after the review fixes**, run in the main checkout at `4cff6c98`, each from the repo root with `< /dev/null`
after two quiet checks for vitest and Stryker: `pnpm vitest run packages/core packages/devtools` 0 (201 files, 5,689 tests),
`pnpm test:tstyche` 0 (83 files, 454 passed, 2 skipped), `pnpm test:bdd` 0 (570 tests), `pnpm typecheck` 0, `pnpm lint` 0,
`pnpm circular` 0, `pnpm coverage` 0 (314 files, 7,998 tests, thresholds held), `pnpm spec:verify:strict` 0,
`node scripts/spec-revise.mjs --check` 0, `pnpm spec:examples` 0, `pnpm spec:website-examples` 0, `pnpm spec:api` 0,
`pnpm spec:package` 0. Stryker was not run.

## Review fixes, iteration 2

Source review: `108-REVIEW.md` `## Iteration 2` (committed at `8d355819`). Each RED row was added to `PortKey.test.ts` and run
alone (`pnpm vitest run packages/core/test/PortKey.test.ts -t "<title>"`) against `8d355819`'s `PortKey.ts` before its
finding's source change. Each failed by assertion, then passed after the fix with the rest of the file.

| Finding | Title | First failure line before the fix |
| ------- | ----- | --------------------------------- |
| WR-05 | a key is spent at its own length before its name is written, so one too long to write is refused at that key | `AssertionError: expected 'Unreadable' to equal 'TooLarge'` (444 ms: the name was written first and passed V8's longest string) |
| WR-06 | a length that is a bigint is unreadable, as ToLength refuses it, rather than keyed as a number | `AssertionError: expected 'keyed' to equal 'Unreadable'` (`[u,u,u,u,u]` for a `5n` length) |
| WR-07 | a Date keys only when its own getTime and toISOString agree with its time, as Equal reads both | `AssertionError: expected { Object (success) } to deeply equal { Object (failure) }` (`D5;` for `new Date(0)` with an own `getTime` of 5; the own-`toISOString` case keyed `D0;` at HEAD, probed) |

**WR-05's length.** The planned 300,000 `U+0000`s is not RED by tag and path: at `8d355819` its written name, 1,800,002 code
units, is spent at the key and refused `TooLarge` at `[key]` (2 ms), as after the fix. The row uses the reviewer's probe length,
90,000,000, where `JSON.stringify` passes V8's longest string (2^29 - 24) and HEAD returned `Unreadable` at `[]`. The row
compares the path by identity, so a failure does not print a 90,000,000 code unit diff.

**IN-14** replaced the prototype-spy row (added by plan 108-11, not a RED regression) with direct assertions on the exported
`byCodeUnit` (-1, 1, 0, and an upper-case name before a lower-case one) and "an object whose keys are in reverse order keys them
sorted". `packages/core/src/index.ts` is unchanged.

**Text and refusal kept.** A fast-check comparison of `8d355819`'s `walkKey` (from `git archive`) and the fixed one, over real
values of every container kind (arrays, plain and null-prototype objects with binary key names, `Set`, `Map`, valid and invalid
`Date`s, `RegExp`, symbols, functions, bigints, strings) and limits of none or 0 to 400: 100,000 runs after each of WR-05, WR-06
and WR-07, 0 differences in text, refusal tag or path. The harness was checked against iteration 1's tree, where it found the
known path difference at once. A `Date` subclass, an invalid one, `new Date(8.64e15)`, `new Date(-1)` and
`Object.create(Date.prototype)` (`Unreadable`, "this is not a Date object.") give HEAD's answer.

No existing assertion moved.

## Review fixes, iteration 3

Source review: `108-REVIEW.md` `## Iteration 3` (committed at `1c6f0c82`). The rows were added to `Question.test.ts`, in the describe
"the question key reads an array's length and a Set's size as the walk does", and run alone (`pnpm vitest run
packages/core/test/Question.test.ts`) against `1c6f0c82`'s `Question.ts` (the file as committed, the source change set aside with
`git checkout --`). The file ran 130 rows: 10 failed by assertion and 120 passed, the 120 including the control row that a `Set` whose
size is a number the bound holds keys as a real `Set` does. After the two source changes all 130 pass.

| Finding | Title (the describe's rows) | First failure line before the fix |
| ------- | --------------------------- | --------------------------------- |
| WR-08 | an array whose length is a bigint is refused, as the walk refuses it, and is not keyed as the real array is | `AssertionError: expected false to be true` (`Result.isFailure(questionKey(…))`: HEAD keyed the proxy over `[1, 2, 3, 4, 5]` whose `length` answers `5n` as `[d1;,d2;,d3;,d4;,d5;]`, the real array's text, where `canonicalKey` of the tuple is `Unreadable`) |
| WR-08 | an array whose length coerces to a bigint is refused in a subject attribute too | `AssertionError: expected false to be true` (a `Symbol.toPrimitive` answering `3n` over `[1, 2, 3]`, keyed) |
| WR-08 | an array whose length is a bigint makes the encoder throw, which sends the question to the plain walk | `AssertionError: expected [Function] to throw an error` (`standIn.value(proxy, 1000)` wrote `[d1;,…]` with no throw) |
| WR-09 | a Set whose size is a bigint, a symbol, a getter that throws, each is refused, as the walk refuses it (three rows) | `AssertionError: expected false to be true` (each keyed as `S{d1;,d2;}`) |
| WR-09 | a Set whose size claims more than the bound holds is refused as too large, whichever path writes it | `AssertionError: expected false to be true` (`size` 1e9 at a shallow position was keyed `S{d1;,d2;}`; the position below the encoder's depth, which the walk writes, was already `TooLarge`) |
| WR-09 | a Set is handed to the plain walk when its size is not a number, and is not read twice | `AssertionError: expected 'S{d1;,d2;}' to equal '<walk>'` (a bigint size was written by the encoder) |
| WR-09 | a Set reads its size before its members | `AssertionError: expected [ 'members' ] to deeply equal [ 'size', 'members' ]` (the size was never read) |
| WR-09 | a Set is written by the encoder at the limit its size and two make, and handed over one below | `AssertionError: expected 'S{n}' to equal '<walk>'` (a claimed size of 4 at limit 5 was written) |

The two array rows' titles were reworded after this run ("coerces to a bigint is refused in a subject attribute too", and "makes the
encoder throw, which sends the question to the plain walk"); no assertion changed.

**WR-09's handoff.** A `size` that is not a number, or is a number for which 2 plus the size is over the limit, is handed to the
plain walk (`return plain(set, limit)`), where the iteration-3 fix text said `undefined` for the second. A real `Set` whose members do
not fit was handed to the plain walk before (its first member past the limit made `leafToken` answer `undefined`, which handed the
whole `Set` over), so handing it over at the size check keeps the writer the question key reaches for every real value; the
plain walk then refuses at its own size check, with the walk's own `TooLarge` and path. `undefined` and the handoff give the same key.

**Text, refusal and writer kept.** A fast-check comparison of `1c6f0c82`'s `Question.ts` (from `git archive`) and the fixed one, over
real values (arrays, a sparse array with a key beyond its indices, plain objects with binary key names, `Set`s of primitives and of
anything, `Map`s, valid and invalid `Date`s, `RegExp`s, symbols, functions, bigints, strings) and limits 0 to 300: 100,000 runs, 28,523
of them with a `Set` at the top, 0 differences in `encoder.value`'s text, in whether it threw, or in the sequence of values it handed
to the plain walk and the limits it gave them, and 0 differences in `questionKey` for the same value in a subject attribute and a
resource. The harness was checked against a proxied `Set` whose `size` is `2n`, where it failed at once.

**Accepted, not fixed.** An own `getTime` that answers `-0` on `new Date(0)` is refused `Unkeyable` (`instance`) though `Equal`
treats the two as equal: an over-refusal, which is safe.

No existing assertion moved.

## Security fix

Source: `108-SECURITY.md` UF-1, decided by the orchestrator in the autonomous run: a `Set` or `Map` whose numeric `size` differs from
the number of members its iterator yields is refused `Unkeyable` (`instance`), after the copy and its `TooLarge`. The rows were added to
`PortKey.test.ts` and `Question.test.ts` and run (`pnpm vitest run packages/core/test/PortKey.test.ts packages/core/test/Question.test.ts`)
against `d2a3dbc8`'s `PortKey.ts` and `Question.ts`. The first run held 9 failures by assertion, 241 passes, the three control rows among
the passes.

| Row (file) | First failure line at `d2a3dbc8` |
| ---------- | -------------------------------- |
| a Set whose size disagrees with the members its iterator yields is refused, as Equal compares size first (`PortKey.test.ts`; the 108-06 row, moved) | `AssertionError: expected { Object (success) } to deeply equal { Object (failure) }` (`lyingSet(0, 3)` and `lyingSet(5, 3)` keyed as the honest `Set`) |
| a Map whose size disagrees with the entries its iterator yields is refused, as Equal compares size first (`PortKey.test.ts`) | `AssertionError: expected { Object (success) } to deeply equal { Object (failure) }` (`lyingMap(0, 3)` and `lyingMap(5, 3)` keyed as the honest `Map`) |
| a Set or Map whose size disagrees with its members is refused at its place, through every entry (`PortKey.test.ts`) | `AssertionError: expected { Object (success) } to deeply equal { Object (failure) }` (`{ held: [set] }` and `[map]` keyed) |
| a Set whose size is 2 / 5 and which yields 3 members is refused, as the walk refuses it (two rows, `Question.test.ts`: a proxied `Set` and a `lyingSet`, in a resource and in a subject attribute) | `AssertionError: expected false to be true` (`Result.isFailure(questionKey(…))`: HEAD keyed it) |
| a Set whose size is 2 / 5 and which yields 3 members is handed to the plain walk, once read (two rows) | `AssertionError: expected 'S{d1;,d2;,d3;}' to equal '<walk>'` (the encoder wrote the members of a proxy whose `size` answered 2 or 5) |
| a Map whose size is 0 / 5 and which yields 3 entries is refused, as the walk refuses it (two rows) | `AssertionError: expected false to be true` (keyed in a resource and in a subject attribute) |

Controls, green at `d2a3dbc8` and after: "a Set or Map whose size is the number of its members keys as a real one does" (`PortKey.test.ts`),
"is keyed as before when its size is the number of its members" (a `Set`, then a `Map`, `Question.test.ts`).

**The rule's order.** `classify` reads `size` once, runs the size check, the copy and the check against what was copied, and the slot
count, and then compares the copied count with the size it read. Every `TooLarge` row, the endless ones (`lyingSet(0, Infinity)`) and
the "claims 100,000, yields ten times the bound" ones included, kept its tag, path and read counts; `PortKeyAbort.test.ts` passed.

**Moved rows.** Approved by the project owner (AskUserQuestion), 2026-11-29, on the choice "Refuse it, amend 3 rows"; the 108-06 row
by the orchestrator's instruction. After the source change `packages/core`, `packages/devtools` and `packages/react` ran 6,604 passes and three rows besides the 108-06
row failed; each of the four was amended as below. Each of the three keeps its asserted outcome; only its fixture was dishonest about size.

| Row | Before | After |
| --- | ------ | ----- |
| `PortKey.test.ts` "a Set whose size lies is keyed by the members its iterator yields" (plan 108-06, an edge row, not a RED regression; authorized by the orchestrator) | title as given; `requestKey(lyingSet(0, 3).set)` and `requestKey(lyingSet(5, 3).set)` each deep-equal the honest `Set`'s key | title "a Set whose size disagrees with the members its iterator yields is refused, as Equal compares size first"; both cases deep-equal `Result.fail(KeyRefusal.Unkeyable({ path: [], kind: "instance", brand: "Set" }))`; the honest `Set` keeps its success assertion |
| `PortKey.test.ts` "a request holding a chain of Sets that each yield 30,000 members is refused after entering at most the bound of levels" | `setClaimChain` built `Set`s whose `size` answered 0 and which yielded 30,000 members; `outcome(got)` is `"TooLarge"`. Output after the source change: `AssertionError: the request was keyed in full: no budget refused it: expected 'Unkeyable' to equal 'TooLarge'` (the first level was refused as a size mismatch) | `setClaimChain`'s `size` answers `members`, so each `Set` is honest about its size; the row is unchanged and asserts `"TooLarge"` with the same `entered.count` bound. The helper is used by this row alone (`grep`: `portKeyChild.ts` and every other row use `lyingSet`, `lyingMap`, `arrayClaimChain` and `objectClaimChain`) |
| `PortKey.test.ts` "a Map's entries are read by index, so no entry's own iterator runs" | a `Map` with an own iterator over one entry and its real `size` of 0; `requestKey(map)` is `Result.succeed("M{d1;=d2;}")`. Output after the source change: `Failure { _tag: "Unkeyable", brand: "Map", kind: "instance", path: [] }` in place of the success | the `Map` gets `Object.defineProperty(map, "size", { value: 1 })`; `M{d1;=d2;}` and `calls.count === 0` are unchanged |
| `Question.test.ts` "is written by the encoder at the limit its size and two make, and handed over one below" (iteration 3's `Set` row) | `new Set([null])` behind a proxy whose `size` answered 3: `standIn.value(…, 5)` is `"S{n}"`; size 4 at limit 5 and size 1e9 at limit 1000 are handed over. Output after the source change: `AssertionError: expected '<walk>' to equal 'S{n}'` | title "is written by the encoder at the least limit its members fit, and handed over one below"; `new Set([null, true, false])` behind a proxy whose `size` answers 3: written as `"S{f,n,t}"` at limit 8 and handed over at limit 7; the size-4 assertion at limit 5 and the size-1e9 assertion at limit 1000 are unchanged |

**What the third row could not keep.** The coordinator asked that the limit be moved so the row still pins the boundary `2 + size = limit`
by being written at it. A `Set` honest about its size cannot be written there: each member's token is at least one code unit and its comma
one more, so a `Set` of `size` members needs at least `2 + 2 * size` code units and is never written at `2 + size`. Only the lie made the
old row do it. The title therefore names the boundary a honest `Set` has, its least writable limit (8 for three one-code-unit members),
and the boundary of the size check is pinned by a new row, "begins to read its members at the limit its size and two make, and not one
below": the iterator is read at limit 5 for a size of 3 and not at limit 4. That row passes at `d2a3dbc8` too (it is a boundary pin, not a
regression), and it is what kills a `>` to `>=` mutant on the size check, which no outcome of an honest `Set` can show.

**Text and refusal kept.** The suite of `packages/core`, `packages/devtools` and `packages/react` ran 6,604 passes with these three rows
(and the 108-06 row, amended first) the only failures before they were amended, so no other existing assertion moved.

## Verification fix

Source: `108-VERIFICATION.md`, the bigint half of its gap, decided by the orchestrator in the autonomous run: a bigint is measured
before its text is written. The other half, a fabricated `ownKeys` list, is accepted by the orchestrator and gets no row.

**Commits.** `328dee0c` the rows (RED on `4a209252`'s source), `251b0177` the fix, `981cc2bc` the spec.

**RED, child process.** The rows are in `PortKeyAbort.test.ts`, the describe "a port request key refuses a bigint by its size, before
its text is written", and run `portKeyChild.ts`'s `port-huge-bigint` and `question-huge-bigint`: a bigint of 2^30 bits, `1n << 1073741823n`
(128 MB, V8's largest), as a custom request's subject attribute and as a question's. **They use the default heap**, not the 64 MB one: the
value alone is 128 MB, so a 64 MB heap would abort building it, which is not what the rows pin. The deadline is 45 s (the child's `spawnSync`
timeout); the fixed code answers in 0.18 s whole, 250 times under it, and the base takes 114.05 s of user time here, so the rows would pass at
the base only on a machine more than 2.5 times faster than this one. A hang is red here, as the `Infinity` length row was: `run` now asserts `child.error` is
undefined first, so a timeout reads as one and not as an abort. Run on `4a209252`'s source with the new tests
(`pnpm vitest run packages/core/test/PortKeyAbort.test.ts packages/core/test/PortKey.test.ts`: 2 failed, 131 passed):

| Row | First failure line at `4a209252` |
| --- | -------------------------------- |
| a custom request holding a bigint of 2^30 bits is refused (45,022 ms) | `AssertionError: the key did not finish within 45000 ms (Error: spawnSync /opt/homebrew/Cellar/node/26.13.0_2/bin/node ETIMEDOUT): expected Error: spawnSync /opt/homebrew/Cellar/nod… { …(5) } to equal undefined` |
| a question holding a bigint of 2^30 bits is refused (45,020 ms) | the same line, for `question-huge-bigint` |

The base's cost, timed alone: `time node --experimental-strip-types packages/core/test/portKeyChild.ts port-huge-bigint` on the base took
114.05 s user, 1:54.53 total, then printed `{"outcome":"TooLarge","limit":262144,"path":[4,"attributes","n"]}`. After the fix the same command takes
0.176 s total and prints the same line, and `question-huge-bigint` takes 0.183 s and prints `{"outcome":"TooLarge","limit":65536,"path":[1,"attributes","n"]}`.

**A defect in the first commit of the rows, found by the next run and fixed by redoing that local commit (nothing had left the machine).** `portKeyChild.ts` first built the bigint at module level,
which aborted every other child row on the 64 MB heap (14 `SIGABRT`s). It is built when a row asks, `hugeBigint()`, and `328dee0c` holds that
version; the 14 existing rows pass at the base with it (131 passed above).

**In-process rows, boundary, no clock.** In `PortKey.test.ts`, the describe "a bigint is refused with the refusal its decimal text gives":
"gives at every limit, for every bigint near a power of ten or two, what its written text would give" (477 bigints, limits 0 to 50, at the
root and in an array, against an oracle that writes the text first), and "at the bound a request has" (the bigint whose token is exactly
262,144 code units keyed as `canonicalKey` keys it, the next one refused `TooLarge`, negative with its sign, and one in an array at index 0).
They go through `requestKey` and `walkKey`, so they **pass at the base** and after the fix: they are the pins the fix must keep, the
smallest bigint the bound refuses and the largest it lets through each giving the base's result. The bound itself is asserted in
`decimalLongerThan`'s own describe, added with the fix (it does not exist at the base).

**Mutation.** A fix that only decides sooner changes no result, so a mutant that restores writing the text first is killed by time. Rows
with a bigint of 2^28 bits (24 s to write, as ADR-QD-221 measures it) in `PortKey.test.ts` and `Question.test.ts` are the in-process kill: nothing in them
is timed, and the mutation runner's own timeout fails a mutant that writes first. They answer the same at the base after about 24 s each, so they are not red by assertion there.

**Equivalence with the base.** `walkKey`, `canonicalKey`, `requestKey`, `questionKey` and the question encoder at `4a209252` (copied to
`PortKeyHead.ts` and `QuestionHead.ts`, with the one import changed, beside the sources and removed after) against the fixed ones, over
bigints just below, at and just above 10^limit and 2^bits (`bits` as `decimalLongerThan` computes it), positive and negative, at 31 limits
(-3, 0 to 13, 16, 17, 20, 33, 50, 64, 100, 128, 500, 1,000, 4,096, 5,000, 20,000, 65,536, 100,000 and 262,144), in nine positions (the root,
`[n]`, `["ab", n]`, `[[n]]`, `[n, n]`, `{ k: n }`, a `Set`, a `Map`'s value and its key) and three root paths (`[]`, `["x"]`, `[4, "attributes",
"n"]`), the whole `Result` compared as JSON: **81,373 comparisons, 0 differences**
(`node --experimental-strip-types packages/core/test/_equivalence.ts`, 300 s). The run can tell: the same script with the bound's
`+ 1` changed to `- 10` (a bound that is too tight) found 9 differences on five limits, for example
`b99999999999999999999999999999999999999999999999999999999999999999999999999999999999999999999999999;` keyed at the base and `undefined` from the
encoder; with `- 3`, which is loose by a factor of eight and still safe, it found none, as it should. The script:

```ts
// Temporary: compares the walk and the question key at 4a209252 (PortKeyHead.ts, QuestionHead.ts) with the fixed ones.
import * as Result from "effect/Result";
import { makeSubject } from "../src/AuthSubject.ts";
import { hasRole } from "../src/Policy.ts";
import * as Fixed from "../src/PortKey.ts";
import * as Head from "../src/PortKeyHead.ts";
import * as FixedQ from "../src/Question.ts";
import * as HeadQ from "../src/QuestionHead.ts";

const show = (r: Result.Result<unknown, unknown>): string =>
  JSON.stringify(Result.isSuccess(r) ? { ok: r.success } : { fail: r.failure }, (_k, v) => (typeof v === "bigint" ? `${v}n` : v));

const overflow = (path: ReadonlyArray<string | number>) => ({ over: [...path] });
let compared = 0;
let differences = 0;
const same = (label: string, a: string, b: string) => {
  compared++;
  if (a !== b) {
    differences++;
    console.log(`DIFFERENCE ${label}\n  head ${a.slice(0, 200)}\n  new  ${b.slice(0, 200)}`);
  }
};

const bitsOf = (limit: number) => Math.ceil(limit * Math.log2(10)) + 1;
const bigintsAround = (limit: number): bigint[] => {
  const out = new Set<bigint>([0n, 1n, 9n, 10n]);
  for (let k = Math.max(0, limit - 5); k <= limit + 3; k++) for (const d of [-1n, 0n, 1n]) out.add(10n ** BigInt(k) + d);
  for (let b = Math.max(1, bitsOf(limit) - 3); b <= bitsOf(limit) + 2; b++) for (const d of [-1n, 0n, 1n]) out.add(2n ** BigInt(b) + d);
  return [...out].flatMap((n) => [n, -n]);
};
const positions: ReadonlyArray<readonly [string, (n: bigint) => unknown]> = [
  ["root", (n) => n],
  ["array", (n) => [n]],
  ["array after a string", (n) => ["ab", n]],
  ["nested array", (n) => [[n]]],
  ["two bigints", (n) => [n, n]],
  ["object", (n) => ({ k: n })],
  ["Set", (n) => new Set([n])],
  ["Map", (n) => new Map([["k", n]])],
  ["Map key", (n) => new Map([[n, 1]])],
];
const limits = [-3, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 16, 17, 20, 33, 50, 64, 100, 128, 500, 1000, 4096, 5000, 20_000, 65_536, 100_000, 262_144];
const roots: ReadonlyArray<ReadonlyArray<string | number>> = [[], ["x"], [4, "attributes", "n"]];

for (const limit of limits) {
  for (const n of bigintsAround(Math.max(limit, 1))) {
    for (const [name, wrap] of positions) {
      for (const root of roots) {
        same(`walk limit ${limit} ${name} root ${JSON.stringify(root)} n=${String(n).slice(0, 20)}..(${String(n).length})`,
          show(Head.walkKey(wrap(n), root, { limit, overflow })),
          show(Fixed.walkKey(wrap(n), root, { limit, overflow })));
      }
    }
  }
}
// The unbudgeted walk is the same code with no bound.
for (const n of [0n, 5n, -7n, 10n ** 400n, -(2n ** 3000n)]) same(`canonical ${n}`, show(Head.canonicalKey(n)), show(Fixed.canonicalKey(n)));
// The request key at its own bound, positive and negative, in a few positions.
for (const n of bigintsAround(Fixed.PORT_KEY_BOUND)) for (const [name, wrap] of positions) {
  same(`requestKey ${name} n=${String(n).slice(0, 20)}..(${String(n).length})`, show(Head.requestKey(wrap(n))), show(Fixed.requestKey(wrap(n))));
}

// The question key: a subject attribute and a resource attribute, around the room the question's bound leaves, and the encoder alone.
const policy = hasRole("admin");
const ask = (n: bigint, where: "subject" | "resource" | "set") =>
  where === "subject"
    ? { subject: makeSubject({ id: "alice", roles: [], permissions: [], attributes: { n } }), resource: undefined }
    : where === "resource"
      ? { subject: makeSubject({ id: "alice" }), resource: { id: "r", n } }
      : { subject: makeSubject({ id: "alice", attributes: { s: new Set([n]) } }), resource: undefined };
for (const n of bigintsAround(FixedQ.QUESTION_KEY_BOUND)) {
  for (const where of ["subject", "resource", "set"] as const) {
    const { subject, resource } = ask(n, where);
    same(`questionKey ${where} n=${String(n).slice(0, 20)}..(${String(n).length})`,
      show(HeadQ.questionKey(HeadQ.questionOf(subject, policy, { resource }))),
      show(FixedQ.questionKey(FixedQ.questionOf(subject, policy, { resource }))));
  }
}
const plain = (v: unknown, limit: number) => {
  const k = Head.walkKey(v, [], { limit, overflow });
  return Result.isSuccess(k) ? k.success : undefined;
};
for (const limit of limits) for (const n of bigintsAround(Math.max(limit, 1))) {
  same(`encoder limit ${limit} n=${String(n).slice(0, 20)}..(${String(n).length})`,
    String(HeadQ.questionEncoder(plain).value(n, limit)), String(FixedQ.questionEncoder(plain).value(n, limit)));
}
console.log(JSON.stringify({ compared, differences }));
process.exit(differences === 0 ? 0 : 1);
```

**Moved rows.** None. The 14 existing child rows and every other row of `PortKey.test.ts`, `Question.test.ts` and `PortKeyAbort.test.ts`
pass unchanged; `run`'s signature gained an optional second argument and one assertion before the existing two, which a passing row never trips.
