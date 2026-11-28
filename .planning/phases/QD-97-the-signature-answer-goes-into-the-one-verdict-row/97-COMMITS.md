# Per-commit proof

One block per code or gate commit of the phase, written by the phase check's `proof --record "<subject>"` right after the commit exists. A
block lists the commit's sha and one `- <step>: exit <code> | <key figure>` line per command: the type check, the build, the house-style
gate, the core and devtools tests, the type tests, the api-surface gate, and the built surface compared with the base. The check's `proof`
passes only when every such commit of the table that exists has exactly one block, in the table's order, with every step at exit 0 (the
surface compare at and after the move commit exits 1 and lists exactly the move's nine differences).

## test(97-09): pin the signature and acted rows against the port and the span
- sha: a0dce5a8bd23f820c89a93289ec0a52c3fcbcd4f
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 657 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  205 passed (205); Tests  5007 passed (5007)
- tstyche: exit 0 | Tests:      481 passed, 2 skipped, 483 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 948 exports over 10 entries

## chore(97-11): make the signature row's leaf-ness a standing rule
- sha: 7ce8df326b15e4092e81fd955248d4c5d6e2ead5
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 657 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  205 passed (205); Tests  5007 passed (5007)
- tstyche: exit 0 | Tests:      481 passed, 2 skipped, 483 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 948 exports over 10 entries

## refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives
- sha: d13fe2fff91e8a94544c4e5bf5f56ec5021d3a3c
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 657 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  205 passed (205); Tests  5007 passed (5007)
- tstyche: exit 0 | Tests:      481 passed, 2 skipped, 483 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 1 | surface-diff: 9 differences: ADDED @qadi/core ActedOutcome (type); ADDED @qadi/core LeafOutcome (type); ADDED @qadi/core SignatureOutcome (type); ADDED @qadi/core actedOutcomeFromEvents (value); ADDED @qadi/core isHeld (value); ADDED @qadi/core signatureOutcomeFromSignatures (value); REMOVED @qadi/core SignatureAnswer (type); REMOVED @qadi/core actedAnswerFromEvents (value); REMOVED @qadi/core signatureAnswerFromSignatures (value)

## test(97-17): kill the open mutants of the row files
- sha: c5ab470e02503ab4c43f637d23910be618853e1c
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 659 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  207 passed (207); Tests  5009 passed (5009)
- tstyche: exit 0 | Tests:      481 passed, 2 skipped, 483 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 1 | surface-diff: 9 differences: ADDED @qadi/core ActedOutcome (type); ADDED @qadi/core LeafOutcome (type); ADDED @qadi/core SignatureOutcome (type); ADDED @qadi/core actedOutcomeFromEvents (value); ADDED @qadi/core isHeld (value); ADDED @qadi/core signatureOutcomeFromSignatures (value); REMOVED @qadi/core SignatureAnswer (type); REMOVED @qadi/core actedAnswerFromEvents (value); REMOVED @qadi/core signatureAnswerFromSignatures (value)
