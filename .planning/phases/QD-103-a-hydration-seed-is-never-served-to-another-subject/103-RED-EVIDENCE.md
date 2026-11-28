# Phase 103 RED evidence (the base suites, then the regressions on the unchanged source)

phase_base: b84c3febbbf3abfb6b2c86b7caaf085faab9185e

`git diff "$PHASE_BASE" -- packages` is empty (checked before the run and again after it), so every result below is the
base, not a change half-applied.

## Base suites

Command (stdin closed, from the repository root, nothing else running):

    pnpm vitest run packages/react/test/QadiProvider.test.tsx packages/react/test/QadiProvider.lifetime.test.tsx packages/react/test/QadiProvider.seed.test.tsx packages/react/test/Hydration.test.ts packages/react/test/HydrationRender.test.tsx packages/react/test/RegistryOwner.test.ts packages/react/test/SeededQuestion.test.ts < /dev/null

Result: 7 test files passed, **119 tests passed, 0 failed**.

| File | Passing tests |
| ---- | ------------- |
| `packages/react/test/QadiProvider.test.tsx` | 19 |
| `packages/react/test/QadiProvider.lifetime.test.tsx` | 18 |
| `packages/react/test/QadiProvider.seed.test.tsx` | 5 |
| `packages/react/test/Hydration.test.ts` | 50 |
| `packages/react/test/HydrationRender.test.tsx` | 2 |
| `packages/react/test/RegistryOwner.test.ts` | 16 |
| `packages/react/test/SeededQuestion.test.ts` | 9 |
| total | 119 |

The mutation base of `SeededQuestion.ts` (91.94) was taken on this same tree before this run, and no Stryker process was
running during it.

Plan 103-02 appends the RED regressions' failing text below.
