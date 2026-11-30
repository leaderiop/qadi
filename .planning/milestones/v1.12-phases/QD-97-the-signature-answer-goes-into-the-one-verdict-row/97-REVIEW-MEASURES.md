# Phase 97 — Measures after the review

The plan-17/18 records (`97-mutation-close.json` at `588adcf5`, `97-coverage-close.json` at `8e81bee0`) are kept as measured: they
predate the review fixes `980e2376` (comments in `LeafNeeds.ts` and `ScopedLeaf.ts`), `9aa06187` (a doc-comment reflow in
`Remedies.ts`), `32715840` (two added type pins in `LeafNeeds.tst.ts`) and the house-style fixes that landed after them, and
`97-mutation.mjs landed close` allows exactly one close commit. These are the same measures re-taken at `06852de3` with the
records' own invocations, nothing else running (2026-11-28). They are evidence beside the records, not a record a judge reads.

## Mutation

`node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-mutation.mjs run close <package> <group>`, once for
each of `core normal`, `core static`, `devtools normal`, `devtools static`, one at a time (a scratch clone of `06852de3` under
`$TMPDIR/qd97`, the committed `stryker.config.mjs` / `stryker.devtools.mjs` spread, `mutate` the phase's files). `record` was not run
and no `97-*.json` was touched.

Core, `normal` group (`ignoreStatic: true`):

| File | Killed | Survived | No coverage | Timeout | Ignored | Close record (plan 17) |
|------|--------|----------|-------------|---------|---------|------------------------|
| `SignatureMatch.ts` | 19 | 0 | 0 | 0 | 2 | 19/19 |
| `LeafNeeds.ts` | 58 | 0 | 0 | 0 | 16 | 58/58 |
| `SignatureHistory.ts` | 109 | 1 | 0 | 0 | 37 | 109/110 |
| `DecisionHistory.ts` | 74 | 0 | 0 | 0 | 48 | 74/74 |
| `PortAccess.ts` | 51 | 0 | 0 | 0 | 24 | 51/51 |

Core, `static` group (`ignoreStatic: false`):

| File | Killed | Survived | No coverage | Timeout | Ignored | Close record (plan 17) |
|------|--------|----------|-------------|---------|---------|------------------------|
| `SignatureMatch.ts` | 21 | 0 | 0 | 0 | 0 | 21/21 |
| `LeafNeeds.ts` | 74 | 0 | 0 | 0 | 0 | 74/74 |
| `SignatureHistory.ts` | 143 | 1 | 0 | 0 | 0 | 143/144 |
| `DecisionHistory.ts` | 119 | 0 | 0 | 0 | 0 | 119/119 |
| `PortAccess.ts` | 74 | 1 | 0 | 0 | 0 | 74/75 |
| pooled | 431 | 2 | 0 | 0 | 0 | 431 killed, the same 2 open |

Devtools:

| File | Group | Killed | Survived | No coverage | Timeout | Ignored | Close record (plan 17) |
|------|-------|--------|----------|-------------|---------|---------|------------------------|
| `Remedies.ts` | normal | 284 | 0 | 0 | 0 | 65 | 284/284 |
| `Remedies.ts` | static | 349 | 0 | 0 | 0 | 0 | 349/349 |

The three core open mutants are the two `EQUIVALENT` names, at the lines the close record holds: `SignatureHistory.ts:409`
(`resourceId` ternary → `false`, in both groups) and `PortAccess.ts:315` (the need literal → `""`, static only; the normal group
ignores it as module-scope). The static group also reports 6 `RuntimeError` mutants (3 in `DecisionHistory.ts`, 3 in
`SignatureHistory.ts`), which Stryker counts as neither detected nor valid, as at the close. Core normal has no open mutant outside
`SignatureHistory.ts:409`.

## Coverage

Each run is the scorer's `coverage` mode's own arguments, with `--coverage.reportsDirectory` under the scratch directory and
`--coverage.reporter=json-summary`, in the main tree:

- `pnpm exec vitest run packages/core/test --coverage.enabled --coverage.include=packages/core/src/** --coverage.exclude=packages/core/src/index.ts --coverage.reporter=json-summary` (92 files, 2885 tests passed)
- `pnpm exec vitest run packages/devtools/test --coverage.enabled --coverage.include=packages/devtools/src/** --coverage.reporter=json-summary` (115 files, 2124 tests passed)

| Scope | Lines | Statements | Functions | Branches | Close record (plan 18) |
|-------|-------|------------|-----------|----------|------------------------|
| core total (92 files) | 2893/2896 (99.89) | 3322/3334 (99.64) | 1372/1375 (99.78) | 1236/1256 (98.4) | 99.89 / 99.64 / 99.78 / 98.4 |
| `SignatureMatch.ts` | 5/5 | 5/5 | 3/3 | 7/7 | same |
| `LeafNeeds.ts` | 31/31 | 37/37 | 17/17 | 24/24 | same |
| `SignatureHistory.ts` | 65/65 | 69/69 | 39/39 | 28/28 | same |
| `DecisionHistory.ts` | 58/58 | 60/60 | 35/35 | 11/12 | same |
| `PortAccess.ts` | 59/59 | 64/64 | 29/29 | 12/12 | same |
| `Walk.ts` | 167/167 | 182/182 | 46/46 | 104/107 | same |
| `ScopedLeaf.ts` | 4/4 | 5/5 | 3/3 | 6/6 | same |
| `Predicate.ts` | 178/178 | 207/207 | 92/92 | 67/67 | same |
| devtools total (72 files) | 2449/2453 (99.83) | 2780/2788 (99.71) | 1050/1055 (99.52) | 1458/1476 (98.78) | 99.83 / 99.71 / 99.52 / 98.78 |
| `Remedies.ts` | 166/166 | 192/192 | 115/115 | 67/67 | same |

Every figure equals the close record: each of the twelve mutation rows, the pooled core static count, the two open mutants the
`EQUIVALENT` table names, the eight package totals and the touched files' covered and total counts, so no touched file's score or
coverage moved after the review.
