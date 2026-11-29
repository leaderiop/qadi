# Phase 107 RED evidence

phase_base: 329d3a4245e6a60024f23e71485387810485706b

`git diff "$PHASE_BASE" -- packages` is empty: every run below is on the unchanged tree.

## Base suites

| Command | Result |
| ------- | ------ |
| `pnpm vitest run packages/core packages/devtools` | 200 files, 5574 tests passed, 0 failed |
| `pnpm test:tstyche` | exit 0 (both passes; 83 files, 454 tests passed, 2 skipped) |
| `pnpm test:bdd` | exit 0 (34 files, 570 tests passed) |
| `pnpm typecheck` | exit 0 |

| File | Passing tests |
| ---- | ------------- |
| `packages/core/test/DecisionStream.test.ts` | 22 |
| `packages/devtools/test/model/Source.test.ts` | 45 |

`packages/core/test/DecisionStream.tst.ts` and `packages/devtools/test/model/Source.tst.ts` passed under `pnpm test:tstyche`.

Plans 107-02 and 107-04 append the RED text.
