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
