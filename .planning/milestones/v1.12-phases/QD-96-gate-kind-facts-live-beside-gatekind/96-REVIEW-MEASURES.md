# Phase 96 — Measures after the review

The plan-18 records (`96-mutation-close.json`, `96-coverage-close.json`) are kept as measured: they predate the review's
`f1e9f853`, which reflowed doc comments in `GateWriter.ts` and `useGate.ts` and removed two assertions from
`GateKindFacts.tst.ts`, and `96-mutation.mjs landed close` allows exactly one close commit. These are the same two measures
re-taken at `d50799b9` with the records' own invocations, on a clean tree, nothing else running (2026-11-28). They are
evidence beside the records, not a record a judge reads.

## Mutation

`node .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-mutation.mjs run close normal`, then `… run close static`
(a scratch clone of `d50799b9`; `stryker.react.mjs` spread, `mutate` the two gate files).

| File | Group | Killed | Survived | No coverage | Timeout | Ignored | Close record (plan 18) |
|------|-------|--------|----------|-------------|---------|---------|------------------------|
| `GateWriter.ts` | normal | 81 | 0 | 0 | 0 | 28 | 81/81 |
| `GateWriter.ts` | static | 109 | 0 | 0 | 0 | 0 | 109/109 |
| `useGate.ts` | normal | 44 | 1 | 0 | 0 | 0 | 44/45 |
| `useGate.ts` | static | 44 | 1 | 0 | 0 | 0 | 44/45 |

The one survivor in both groups is the mutant `EQUIVALENT` names, `useGate.ts:75` `writer === undefined` → `false`, as at the
close. Nothing moved.

## Coverage

`pnpm exec vitest run packages/react/test --coverage.enabled --coverage.include=packages/react/src/** --coverage.exclude=packages/react/src/index.ts --coverage.reporter=json-summary`
(47 files, 735 tests passed)

| Scope | Lines | Statements | Functions | Branches |
|-------|-------|------------|-----------|----------|
| react total | 603/606 (99.5) | 656/659 (99.54) | 226/229 (98.68) | 207/209 (99.04) |
| `GateWriter.ts` | 59/59 | 62/62 | 14/14 | 25/25 |
| `useGate.ts` | 39/39 | 46/46 | 14/14 | 13/14 |

Every figure equals the close record, which equals the base, so no touched file's score or coverage falls (WX-05).
