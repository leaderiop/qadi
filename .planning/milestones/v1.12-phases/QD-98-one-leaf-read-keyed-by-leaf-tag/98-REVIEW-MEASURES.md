# Phase 98 — Measures after the review

The plan-18/19 records stay as they were measured: `98-mutation-close.json` at `6b198ae1` and `98-coverage-close.json` at
`5618f2ce`. Both predate the 25 review fixes (`cd2bc80c` to `67e74693`). Those fixes changed the runtime lines of two measured
files: `DecisionHistory.ts` (`b49a354c`, `57f07230`) and `SignatureHistory.ts` (`57f07230`). They also changed `PortAccess.ts`'s
types and comments (`cd2bc80c`, `b1bd7a37`, `19e1daf1`), comments in four more measured files, and tests of this phase.
`98-mutation.mjs landed close` allows exactly one close commit. What follows is the same measures re-taken at `5d218891`, with the
records' own invocations and nothing else running (2026-11-29). They are evidence beside the records, and no judge reads them as
a record.

## Mutation

The runs were `node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-mutation.mjs run close normal`, then `run close
static`, one at a time. Each ran in a scratch clone of `5d218891` under `$TMPDIR/qd98`, with the committed `stryker.config.mjs`
spread and `mutate` set to the nine files. `record` was not run, and no `98-*.json` was touched. Each cell reads detected/valid.
Base is `98-mutation-base.json`, close is `98-mutation-close.json`, and after is this run.

Core, `normal` group (`ignoreStatic: true`):

| File | Base | Close | After | Killed | Survived | No coverage | Timeout | Ignored |
|------|------|-------|-------|--------|----------|-------------|---------|---------|
| `PortAccess.ts` | 51/51 | 44/44 | 44/44 | 44 | 0 | 0 | 0 | 31 |
| `ScopedLeaf.ts` | 11/11 | 12/12 | 12/12 | 12 | 0 | 0 | 0 | 2 |
| `PortDescription.ts` | 16/16 | 16/16 | 16/16 | 16 | 0 | 0 | 0 | 11 |
| `Errors.ts` | 1/1 | 1/1 | 1/1 | 1 | 0 | 0 | 0 | 35 |
| `DecisionHistory.ts` | 74/74 | 74/74 | 86/87 | 86 | 1 | 0 | 0 | 50 |
| `SignatureHistory.ts` | 109/110 | 109/110 | 123/125 | 123 | 2 | 0 | 0 | 39 |
| `RelationshipResolver.ts` | 29/29 | 29/29 | 29/29 | 29 | 0 | 0 | 0 | 40 |
| `Walk.ts` | 260/273 | 263/276 | 263/276 | 263 | 11 | 2 | 0 | 27 |
| `Predicate.ts` | 282/282 | 282/282 | 282/282 | 282 | 0 | 0 | 0 | 22 |

Core, `static` group (`ignoreStatic: false`):

| File | Base | Close | After | Killed | Survived | No coverage | Timeout | RuntimeError |
|------|------|-------|-------|--------|----------|-------------|---------|--------------|
| `PortAccess.ts` | 74/75 | 74/75 | 74/75 | 74 | 1 | 0 | 0 | 0 |
| `ScopedLeaf.ts` | 13/13 | 14/14 | 14/14 | 14 | 0 | 0 | 0 | 0 |
| `PortDescription.ts` | 27/27 | 27/27 | 27/27 | 27 | 0 | 0 | 0 | 0 |
| `Errors.ts` | 36/36 | 36/36 | 36/36 | 36 | 0 | 0 | 0 | 0 |
| `DecisionHistory.ts` | 119/119 | 120/120 | 132/133 | 132 | 1 | 0 | 0 | 4 |
| `SignatureHistory.ts` | 143/144 | 144/145 | 158/160 | 158 | 2 | 0 | 0 | 4 |
| `RelationshipResolver.ts` | 63/64 | 64/65 | 64/65 | 64 | 1 | 0 | 0 | 4 |
| `Walk.ts` | 287/300 | 290/303 | 290/303 | 290 | 11 | 2 | 0 | 0 |
| `Predicate.ts` | 304/304 | 304/304 | 304/304 | 304 | 0 | 0 | 0 | 0 |

All but two of the open mutants are the close record's own, at the lines it holds:
- `Walk.ts`'s 13, in both groups.
- The `EQUIVALENT` `SignatureHistory.ts:414` (`resourceId` ternary → `false`), in both groups.
- The static-only `PortAccess.ts:315` (the need literal → `""`) and `RelationshipResolver.ts:130` (the service id → `""`).

The 12 static `RuntimeError` mutants (4 in each of `DecisionHistory.ts`, `SignatureHistory.ts` and `RelationshipResolver.ts`)
are the close's count.

### The two survivors on a line a review fix added, both equivalent

| File:line | Mutator | Groups | Line |
|-----------|---------|--------|------|
| `DecisionHistory.ts:457` | StringLiteral `"HasActed"` → `""` | normal and static | `const read: LeafOf["HasActed"] = { _tag: "HasActed", ...members };` |
| `SignatureHistory.ts:492` | StringLiteral `"HasSignature"` → `""` | normal and static | `const read: LeafOf["HasSignature"] = { _tag: "HasSignature", ...members };` |

`57f07230` added both lines. Each judgement reads the leaf's members guarded and builds this copy from them, then reads the site
over the copy. **Why nothing reads the `_tag`:** at runtime nothing reads the copy's `_tag`.
- `asks.HasActed` and `asks.HasSignature` read only the members (`scope`, `event` / `meaning`, `signerRole`).
- `leafName` reads the name member.
- `requireResourceId` takes the copy as the leaf whose name it reads.
- No error carries the copy.

Only the type `LeafOf["HasActed"]` / `LeafOf["HasSignature"]` forces the literal, and Stryker does not type-check a mutant.
**Why no test can observe it:** no output of either judgement depends on the `_tag`. That covers the answer, the request, every
refusal and its fields. So a test has nothing to assert, and the mutants are equivalent. They are named here and not in
`98-mutation.mjs`'s `EQUIVALENT`. The judge is not edited after the review (orchestrator decision, 2026-11-29). These two are the
only reason the two files' scores read below their close records. With them taken out:
- `DecisionHistory.ts` reads 86/86 (normal) and 132/132 (static).
- `SignatureHistory.ts` reads 123/124 and 158/159, each above its close record (109/110, 144/145).

The clean fix is to build the guarded copy without restating `_tag`. It cannot land here, because no fix commit is allowed after
the review. **Carried to the next phase's small finds:** build the guarded leaf copy in `actedOutcomeFromEvents` and
`signatureOutcomeFromSignatures` without restating `_tag`, so the redundant literal and its two equivalent mutants go.

No other open mutant sits on a line a review fix added or changed.

## Coverage

Each run used the scorer's `coverage` mode's own arguments, run in the main tree at `5d218891`, with `--coverage.reportsDirectory`
under the scratch directory:

- `pnpm exec vitest run packages/core/test --coverage.enabled --coverage.include=packages/core/src/** --coverage.exclude=packages/core/src/index.ts --coverage.reporter=json-summary` (95 files, 3246 tests passed)
- `pnpm exec vitest run packages/http/test --coverage.enabled --coverage.include=packages/http/src/** --coverage.reporter=json-summary` (16 files, 312 tests passed)

| Scope | Lines | Statements | Functions | Branches | Close record |
|-------|-------|------------|-----------|----------|--------------|
| core total (92 files) | 2910/2913 (99.89) | 3339/3351 (99.64) | 1383/1386 (99.78) | 1238/1258 (98.41) | 99.89 / 99.64 / 99.78 / 98.41 |
| `PortAccess.ts` | 57/57 | 62/62 | 31/31 | 12/12 | same |
| `ScopedLeaf.ts` | 8/8 | 9/9 | 3/3 | 8/8 | same |
| `PortDescription.ts` | 13/13 | 14/14 | 9/9 | 2/2 | same |
| `Errors.ts` | 12/12 | 12/12 | 3/3 | 0/0 | same |
| `DecisionHistory.ts` | 65/65 | 67/67 | 39/39 | 11/12 | 60/60, 62/62, 36/36, 11/12 |
| `SignatureHistory.ts` | 72/72 | 76/76 | 43/43 | 28/28 | 66/66, 70/70, 40/40, 28/28 |
| `RelationshipResolver.ts` | 33/33 | 38/38 | 19/19 | 6/6 | same |
| `Walk.ts` | 167/167 | 182/182 | 46/46 | 104/107 | same |
| `Predicate.ts` | 178/178 | 207/207 | 92/92 | 67/67 | same |
| http total (22 files) | 273/273 (100) | 300/300 (100) | 145/145 (100) | 59/59 (100) | 100 / 100 / 100 / 100 |

No score and no coverage fell after the review. The package totals equal the close record. Each touched file's covered share
equals its record or rises, and the added lines of `DecisionHistory.ts` and `SignatureHistory.ts` are fully covered. Every mutation
row equals its close record or rises once the two equivalent mutants above are taken out, and every other open mutant is the
close record's.
