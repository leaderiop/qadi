# Phase 104 RED evidence (the base suites, then the regressions on the unchanged source)

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec

`git diff "$PHASE_BASE" -- packages` is empty (checked before the run and again after it), so every result below is the
base, not a change half-applied.

## Base suites

Command (stdin closed, from the repository root, nothing else running):

    pnpm vitest run packages/react/test/QadiProvider.test.tsx packages/react/test/QadiProvider.subject.test.tsx packages/react/test/QadiProvider.lifetime.test.tsx packages/react/test/QadiProvider.seed.test.tsx packages/react/test/hooks.test.tsx packages/react/test/hooks.rerender.test.tsx packages/react/test/GateWriter.useGates.test.tsx packages/react/test/GateRegistry.test.tsx packages/react/test/DecisionOutcome.test.ts packages/react/test/ServerRender.test.tsx packages/react/test/edges.test.tsx < /dev/null

Result: 11 test files passed, **144 tests passed, 0 failed**.

| File | Passing tests |
| ---- | ------------- |
| `packages/react/test/QadiProvider.test.tsx` | 19 |
| `packages/react/test/QadiProvider.subject.test.tsx` | 3 |
| `packages/react/test/QadiProvider.lifetime.test.tsx` | 18 |
| `packages/react/test/QadiProvider.seed.test.tsx` | 13 |
| `packages/react/test/hooks.test.tsx` | 19 |
| `packages/react/test/hooks.rerender.test.tsx` | 2 |
| `packages/react/test/GateWriter.useGates.test.tsx` | 6 |
| `packages/react/test/GateRegistry.test.tsx` | 37 |
| `packages/react/test/DecisionOutcome.test.ts` | 7 |
| `packages/react/test/ServerRender.test.tsx` | 7 |
| `packages/react/test/edges.test.tsx` | 13 |
| total | 144 |

The mutation base of `DecisionOutcome.ts` (100, 8 killed, 0 open) was taken on this same tree before this run, and no Stryker
process was running during this one.

Plan 104-02 appends the RED regressions' failing text below.
