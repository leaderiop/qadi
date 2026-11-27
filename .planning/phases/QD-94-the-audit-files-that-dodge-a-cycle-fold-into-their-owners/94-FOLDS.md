# Folds

This file records the three folds of the phase and the evidence each is judged against. `## Base` is the madge verdict at
`phase_base`. `## Pre-verdict` is the three folds applied cumulatively, in the order the phase commits them, to a scratch
clone of `phase_base`, with the verdict and file count of `pnpm circular`, the exit of `pnpm exec tsc -b
packages/audit/tsconfig.json` and the audit project's vitest count after each fold, in the columns of ADR-QD-204's fold verdict
table. `## Folds` holds one block per fold commit, appended by `node <phase directory>/94-check.mjs fold --record "<subject>"`
once that commit exists, with each of the nine steps of its proof. `node <phase directory>/94-check.mjs fold` judges both: the
base line and every pre-verdict cell, then every block against the commit it names and the madge count its fold must read.

## Base

- madge at 22967ce93438ee28a4192bb381691d62452d6be0: none; 246 files

## Pre-verdict

Measured on 2026-11-27 on a scratch clone at 22967ce93438ee28a4192bb381691d62452d6be0, the folds applied cumulatively: each row
is the state after its own fold and the ones before it. The rows fragment is a vitest-free step, as the first measurement of the
order recorded it; the mark and the unwritten row run `vitest run --project audit` with no probe rows added.

| Step | Madge | Audit `tsc -b` | Audit vitest |
| ---- | ----- | -------------- | ------------ |
| Rows fragment | none; 246 files | exit 0 | — |
| Mark | none; 245 files | exit 0 | 734/734 |
| Unwritten row | none; 244 files | exit 0 | 734/734 |

## Folds

### refactor(94-12): state the rows refusal fragment beside the now fragment
- commit: 56f617563843aebb015372a0e82b1af50b5e0384
- circular: ok none; 246 files
- build: ok exit 0: > tsc -b tsconfig.build.json
- typecheck: ok exit 0: > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- house-style: ok exit 0: house-style: 653 file(s) clean (3 declared switch(es), 85 type-test file(s))
- spec-package: ok exit 0: package-install: 9 package(s) pack, resolve and authorize (528 runtime export(s))
- surface: ok surface-diff: equal, 948 exports over 10 entries
- api-surface: ok 943 exports
- vitest: ok 749/749
- tstyche: ok exit 0: Duration:   17.8s

### refactor(94-13): keep the codec-made record and its one guard in the row's module
- commit: 8e03b446982ae135b4ecae745ef199c0c06582b0
- circular: ok none; 245 files
- build: ok exit 0: > tsc -b tsconfig.build.json
- typecheck: ok exit 0: > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- house-style: ok exit 0: house-style: 652 file(s) clean (3 declared switch(es), 85 type-test file(s))
- spec-package: ok exit 0: package-install: 9 package(s) pack, resolve and authorize (528 runtime export(s))
- surface: ok surface-diff: equal, 948 exports over 10 entries
- api-surface: ok 943 exports
- vitest: ok 749/749
- tstyche: ok exit 0: Duration:   16.5s

### refactor(94-15): read the unwritten row over the staging union it answers
- commit: 6fdb87804b54f8e33eb6be37bca0171685f1abb5
- circular: ok none; 244 files
- build: ok exit 0: > tsc -b tsconfig.build.json
- typecheck: ok exit 0: > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- house-style: ok exit 0: house-style: 651 file(s) clean (3 declared switch(es), 85 type-test file(s))
- spec-package: ok exit 0: package-install: 9 package(s) pack, resolve and authorize (528 runtime export(s))
- surface: ok surface-diff: equal, 948 exports over 10 entries
- api-surface: ok 943 exports
- vitest: ok 749/749
- tstyche: ok exit 0: Duration:   5.7s
