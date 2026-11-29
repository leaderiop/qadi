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
