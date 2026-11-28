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

## RED

Both test commits (`472dfaf2`, `09097eac`) precede every `packages/*/src` edit of the phase; `git diff --stat "$PHASE_BASE" -- packages/react/src`
is empty. Each file was run once on the unchanged source, stdin closed, from the repository root.

### `a seed is spent when its registry's subject is another, or leaves (ADR-QD-217)`

Command: `pnpm vitest run packages/react/test/SeededQuestion.test.ts < /dev/null`. Result: `Tests  6 failed | 11 passed (17)`;
the 11 are the 9 existing tests and the 2 kept rows. Each of the first five fails with the same assertion, `assert.isUndefined(decisionIn(registry, q))`,
and the same text (the seed is served):

    AssertionError: expected SeededAllow{ evaluationId: 'ex', …(5) } to equal undefined
    - Expected: undefined
    + Received: SeededAllow { "_tag": "SeededAllow", "disclosure": { "_tag": "Withheld" }, "durationMillis": 0,
                              "evaluationId": "ex", "obligations": [], "subjectId": "x" }

| Row | Test title | Failing line |
| --- | ---------- | ------------ |
| a | a seed for one subject is not read once the subject becomes another while its check is pending | `SeededQuestion.test.ts:230`, after `registry.set(subject, y)` |
| b | a seed is not read once its subject leaves, and not after a real turn either | `:241`, after `registry.set(subject, undefined)`; the assertion after the 30 ms real turn is not reached on the base |
| c | a seed spent by another subject does not come back when its own subject returns | `:255`, after `registry.set(subject, y)`; the second assertion (after `x` again) is not reached |
| d | a registry whose subject is another from the start never reads the seed | `:264`, right after mount with `[subject, y]` |
| e | a seed is not read once a subject unknown at first arrives as another | `:274`, after `registry.set(subject, y)` |
| f | an answer for another subject is neither reported as a mismatch nor counted as a re-check | `:289`, the metric assertion, which runs first |

Row (f), the metric's expected and received counts (`rechecks()` is `Effect.runSync(Metric.value(hydrationRechecksTotal)).count`, read
before and after the subject write, so the delta is what is asserted):

    AssertionError: expected 5 to equal 4
    - Expected: 4   (the count before the write)
    + Received: 5   (the count after it: one re-check was counted for another subject's answer)

The metric read sees the series the event writes to (the count moved), so a later green on this row is not a read of the wrong series.

### `a seed hydrated for one subject is never shown to another (ADR-QD-217)`

Command: `pnpm vitest run packages/react/test/QadiProvider.seed.test.tsx < /dev/null`. Result: `Tests  2 failed | 5 passed (7)`;
the 5 are SD1 to SD5.

| Row | Test title | Failing line |
| --- | ---------- | ------------ |
| i | a provider whose subject is another renders pending, never the seed's allow | `QadiProvider.seed.test.tsx:204`, the first `queryByText("allowed")` after `settle()` |
| ii | a provider whose subject changes to another and back never shows the seed's allow again | `:227`, after the rerender to `another`; the first assertion (the seed shown for `reader`) passed on the base |

Both fail with:

    AssertionError: expected <div></div> to be null
    - Expected: null
    + Received: <div>
    +   allowed
    + </div>

## Kept on the base

Passed in the same runs, unchanged: the two new kept rows ("a subject unknown at first and then the seed's own keeps the seed while
its check is pending", "a fresh subject object with the seed's id keeps the seed"), and the existing "reads the seed while the
subject is unknown, and drops it once the client answers", "announces a disagreement once per registry, not once per question",
"a seed given after the first read does not re-run the computation", and SD1 to SD5.

## Red window

`103-red-window.mjs --self-test`: `self-test: 5 cases checked`, exit 0. Then
`node 103-red-window.mjs --open spend,provider packages/react < /dev/null`, exit 0 (45 react test files, `Tests  8 failed | 710 passed (718)`,
every failure inside an opened describe):

    open: spend :: 6 failing
    open: provider :: 2 failing
