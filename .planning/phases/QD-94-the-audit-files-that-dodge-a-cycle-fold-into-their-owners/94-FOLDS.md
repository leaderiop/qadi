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

