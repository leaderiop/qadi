# Phase 95 — Measures after the review

The plan-19 and plan-20 records (`95-mutation-close.json`, `95-coverage-close.json`) are kept as measured: they predate the
review's four commits to `GatesFeed.ts`, and `95-mutation.mjs landed close` allows exactly one close commit. These are the same
two measures re-taken at `06500e6c`, with the records' own invocations, on a clean tree, nothing else running (2026-11-28). They
are evidence beside the records, not a record a judge reads.

## Mutation

`pnpm exec stryker run stryker.devtools.mjs --mutate packages/devtools/src/model/ConfigurePrologue.ts,packages/devtools/src/model/ExternalStore.ts,packages/devtools/src/model/TimelineFeed.ts,packages/devtools/src/model/DiagnosticsFeed.ts,packages/devtools/src/model/GatesFeed.ts`

| File | Score | Killed | Timeout | Survived | No coverage | Base (plan 01) |
|------|-------|--------|---------|----------|-------------|----------------|
| `ConfigurePrologue.ts` | 100.00 | 9 | 0 | 0 | 0 | 100 |
| `DiagnosticsFeed.ts` | 100.00 | 44 | 0 | 0 | 0 | 100 |
| `ExternalStore.ts` | 100.00 | 94 | 0 | 0 | 0 | 100 |
| `GatesFeed.ts` | 100.00 | 126 | 0 | 0 | 0 | 100 (121/121) |
| `TimelineFeed.ts` | 100.00 | 24 | 0 | 0 | 0 | 100 |
| All five | 100.00 | 297 | 0 | 0 | 0 | |

The run before `11172d4f` (the same invocation, after iteration 3) had one survivor, `++generation` → `--generation` in
`GatesFeed.ts`, an equivalent mutant; `11172d4f` replaced the counter with an identity token, and no equivalent mutant remains.

## Coverage

`pnpm exec vitest run packages/devtools/test --coverage.enabled --coverage.include=packages/devtools/src/** --coverage.exclude=packages/devtools/src/index.ts --coverage.exclude=packages/devtools/src/react/index.ts --coverage.reporter=json-summary`
(2124 tests passed)

| Scope | Lines | Statements | Functions | Branches |
|-------|-------|------------|-----------|----------|
| devtools total | 2449/2453 (99.83) | 2780/2788 (99.71) | 1050/1055 (99.52) | 1458/1476 (98.78) |
| `ConfigurePrologue.ts` | 10/10 | 13/13 | 3/3 | 4/4 |
| `ExternalStore.ts` | 54/54 | 63/63 | 20/20 | 25/25 |
| `TimelineFeed.ts` | 27/27 | 31/31 | 21/21 | 4/4 |
| `DiagnosticsFeed.ts` | 41/41 | 45/45 | 20/20 | 10/10 |
| `GatesFeed.ts` | 98/98 | 113/113 | 24/25 | 50/50 |

Every touched file is at 100% on lines, statements and branches; `GatesFeed.ts` leaves one function uncovered, as the base
does (19/20 there). The devtools branch total equals the base's 98.78%, so no touched file's score or coverage falls (WX-05).
