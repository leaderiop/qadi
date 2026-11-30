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

## RED

The regressions live in one new file, `packages/react/test/QadiProvider.pending.test.tsx`, written on the phase base with
`packages/react/src` unchanged (`git diff d7a18d07 -- packages/react/src` empty before each run). Every wait is a real turn
(`settle()`, or a real `setTimeout` of 50 ms for the hide), not `TestClock`, because the registry's work is a real macrotask
no test clock controls (AX-06's clock clause does not reach it). The suspense rows wait in real milliseconds, bounded by
`BOUND = 3000`.

### every surface reads Rechecking while a subject change is pending (ADR-QD-218) - 14 failing

Command: `pnpm vitest run packages/react/test/QadiProvider.pending.test.tsx < /dev/null`. The assertion text is vitest's, verbatim:
the array is what the child logged in its own `useEffect`, across the changing render and the settled one.

| Test | Failing assertion |
| ---- | ----------------- |
| W1 useCan never reads the previous subject's allow | `expected [ true, false ] to not include true` |
| W2 <Can> never renders its children for the previous subject | `expected [ 'allowed', 'denied' ] to not include 'allowed'` |
| W3 <Cannot> never renders its children for the previous subject's denial | `expected [ 'refused' ] to not include 'refused'` |
| W4 useDecision read through outcomeOf is never Allowed for the previous subject | `expected [ 'Allowed', 'Denied' ] to not include 'Allowed'` |
| W5 useProjected projects nothing for the previous subject | `expected [ 1 ] to deeply equal []` (its control, one key for the first subject, passes) |
| W6 usePolicies is never Allowed for the previous subject | `expected [ 'Allowed', 'Denied' ] to not include 'Allowed'` |
| W7 useQuestions is never Allowed for the previous subject | `expected [ 'Allowed', 'Denied' ] to not include 'Allowed'` |
| W8 the gate registry never records Allowed for the previous subject | `expected [ 'Allowed', 'Denied' ] to not include 'Allowed'` |
| W9 a failure for the previous subject reads Rechecking first, never Failed | `expected 'Failed' to be 'Rechecking'` (its control, the sibling reading `Failed` under the first subject, passes) |
| W10 a same-id subject whose grants changed never reads the old allow | `expected [ true, false ] to not include true` |
| W11 a sign-out never reads the signed-out subject's allow | `expected [ true, false ] to not include true` |
| W12 a seed hydrated for the previous subject is not shown to the next one | `expected [ 'allowed', 'pending' ] to not include 'allowed'` |
| W13 under StrictMode useCan never reads the previous subject's allow | `expected [ true, true, false ] to not include true` |
| W14 a reveal after a change made while hidden never reads the previous subject's allow | `expected [ true, false ] to not include true` |

### useDecisionSuspense never returns the previous subject's decision (ADR-QD-218) - 4 failing

Command: `pnpm vitest run packages/react/test/QadiProvider.pending.test.tsx -t "useDecisionSuspense never returns" < /dev/null`.
Each row first waits (up to `BOUND`) for `decided:Deny` and that wait succeeds on the base; the failure is the log assertion
that follows, so the hook returned the previous subject's `Allow` in the changing render and reached `Deny` afterwards.

| Test | Failing assertion |
| ---- | ----------------- |
| S1 a reader already mounted under a boundary inside the provider, on a plain re-render | `expected [ 'Allow', 'Deny' ] to not include 'Allow'` |
| S2 a reader mounted in the changing render, with its own boundary | `expected [ 'Allow', 'Deny' ] to not include 'Allow'` |
| S3 a reader already mounted inside a revealed boundary, the change made in a transition | `expected [ 'Allow', 'Deny' ] to not include 'Allow'` |
| S4 a reader under a boundary above the provider | `expected [ 'Allow', 'Deny' ] to not include 'Allow'` |

## Kept on the base

Describe `a subject that did not change never reads Rechecking (ADR-QD-218)`, four tests, all passing on the base (they
guard what the fix must not break):

- K1 an equal subject rebuilt on every provider render never reads Rechecking
- K2 the same rebuild re-renders no hoisted gate
- K3 renderToString of a seeded subject renders the allow
- K4 renderToString of a permission check renders its verdict

The red window, `node 104-red-window.mjs --open window,suspense packages/react < /dev/null`, exits 0 on the base. The whole
react package ran: 48 files, 848 tests passed, 18 failed, every failure inside the two opened describes.

    open: window :: 14 failing
    open: suspense :: 4 failing

The existing `hooks.test.tsx` and `edges.test.tsx` (32 tests) pass unchanged on the base, and no existing test file was edited.
