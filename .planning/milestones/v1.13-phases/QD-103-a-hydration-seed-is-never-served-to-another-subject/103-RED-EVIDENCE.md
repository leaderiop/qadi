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

## Gap

The verification found that another subject and back, made while no gate reads the question, brings the first subject's seed
back. The owner decided on 2026-11-28 to make the rule literal ("Make it literal"). Both test commits (`6ea3665f`, `0fb7ae01`)
precede every `packages/*/src` edit of the gap; `git diff --stat 9f8c6ad03f39ac4e620a2c48812a73b37946d45f HEAD -- 'packages/*/src/*'`
is empty (`gap_base` of `103-mutation-gap-base.json`).

### Base suites

Command (stdin closed, from the repository root, nothing else running): `pnpm vitest run packages/react < /dev/null`.
Result on the untouched tree: `Test Files  46 passed (46)`, `Tests  757 passed (757)`.

### RED

Command: `node 103-red-window.mjs --open unseen,unseenProvider packages/react < /dev/null`, the whole package, unfiltered:
`Tests  9 failed | 758 passed (767)`, every failure in an opened describe.

#### `a seed is spent by every subject its registry has held, whether or not its question was read at the time (ADR-QD-217)`

The flipped row is the owner-approved one: its last assertion went from `assert.strictEqual(decisionIn(registry, q), seedForX);`
to `assert.isUndefined(decisionIn(registry, q));` ("Make it literal", 2026-11-28); its setup and first assertion are unchanged.
Five rows fail with the same assertion and text (the seed is served):

    AssertionError: expected SeededAllow{ evaluationId: 'ex', …(5) } to equal undefined
    - Expected: undefined
    + Received: SeededAllow { "_tag": "SeededAllow", "disclosure": { "_tag": "Withheld" }, "durationMillis": 0,
                              "evaluationId": "ex", "obligations": [], "subjectId": "x" }

| Row | Test title | Failing line |
| --- | ---------- | ------------ |
| a | a subject change made and undone while nothing reads the question spends the seed (the flipped row) | `SeededQuestion.test.ts:381`, the flipped `assert.isUndefined`, after `x`, `y`, `x` with nothing reading |
| b | a sign-out and a return made while nothing reads the question spend the seed | `:412`, after `undefined` then `x` |
| c | a change made while nothing reads the question still spends the seed after a recycle | `:431`, after `y`, `reset`, the grant again and `x` |
| d | a subject read as another before a recycle spends the seed given again after it | `:458`, after a host read of `y`, `reset`, the grant again and `x` |
| e | a change made while nothing reads the question in one registry leaves another registry's seed in place | `:475`, the first registry's `assert.isUndefined`; the second registry's seed assertion is not reached on the base |

Row (f), `a host refresh of the subject keeps the subject, and the seed still covers it`, fails earlier, at the subject itself
(`:442`, `assert.strictEqual(registry.get(subject), x)` right after `registry.refresh(subject)`):

    AssertionError: expected undefined to equal { id: 'x', roles: Set{}, …(2) }

On the base a refresh recomputes the subject atom from its own initial value (`undefined`), dropping the subject a host or a
provider had written; the literal rule needs the subject kept, so the seed's own subject still covers it.

#### `a seed is never shown again once its provider's subject has changed, whether or not a gate was reading it (ADR-QD-217)`

All three fail at the same line, `QadiProvider.seed.test.tsx:351`, the final `expect(screen.queryByText("allowed")).toBeNull()`
after the gate is mounted again on the first subject; the first expectation (the seed shown while the gate is mounted) passed:

    AssertionError: expected <div></div> to be null
    - Expected: null
    + Received: <div>
    +   allowed
    + </div>

| Row | Test title |
| --- | ---------- |
| i | a provider whose subject changes to another and back while no gate is mounted never shows the seed's allow again |
| ii | a provider whose subject signs out and returns while no gate is mounted never shows the seed again |
| iii | under StrictMode, a provider whose subject changes to another and back while no gate is mounted never shows the seed again |

### Kept on the base

Passed in the same run, unchanged or new: the second row of the retitled describe ("a subject change seen only by the next read
spends the seed for good"), the two new kept rows in "a seed still covers its own subject's first frames (ADR-QD-217)" ("a fresh
subject object with the seed's id, written while nothing reads the question, keeps the seed", "a subject unknown at first and then
the seed's own, written while nothing reads the question, keeps the seed"), the liveness array row, and every other test of the
package (`SeededQuestion.test.ts`: `Tests  6 failed | 22 passed (28)`).

### Red window

`node 103-red-window.mjs --self-test`: `self-test: 5 cases checked`, exit 0. Then
`node 103-red-window.mjs --open unseen,unseenProvider packages/react < /dev/null`, exit 0, no `OUTSIDE ::` line:

    open: unseen :: 6 failing
    open: unseenProvider :: 3 failing

Both keys are closed by plan `103-12`.

## Re-verification: the record is the registry's (2026-11-28)

Owner decision: "Key on the registry" (asked once). Red rows committed in `236d73f8` before the source change in `3a330716`:

```
     × RO23 a seed hydrated through an atom set never carried is spent by a change another set held
     × two atom sets on one registry share one record
     × an atom set that never wrote reads the record its registry's other set kept
      Tests  3 failed | 41 passed (44)
```

RO24 (the control) passed red and green. After `3a330716`: `packages/react` 843 passed. The first `RegistryOwner.ts` mutation run left one survivor (`:85`, the seed set carried from the build, `[seed.atoms]` → `[]`); RO25 (`8434d43a`) kills it, checked by hand with the mutant applied (RO25 fails, 24 pass), then Stryker: 30 killed, 0 survived. Floor: `SeedStanding.ts` 61 killed, `SubjectAtom.ts` 13 killed, 0 survived (`103-mutation-floor-gap.json`, close head `3a330716`).
