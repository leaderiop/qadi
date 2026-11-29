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
