# Deferred items

## From plan 126-09

- `bash spec/scripts/verify-traceability.sh --strict` fails `§4 test files -> disk`: `spec/traceability.md` still names `packages/devtools/test/model/RemediesGrant.test.ts` (the BEH-QD-978 and INV-QD-485 rows and the test index), which plan 06 deleted when its cases moved into `packages/devtools/test/model/Grants.test.ts`. Out of scope for plan 09; the next plan that edits those rows should point them at `Grants.test.ts`. Every other strict check passed.
