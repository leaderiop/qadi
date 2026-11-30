# Per-commit proof

One block per code commit of the phase, written by the phase check's `proof --record "<subject>"` right after the commit exists. A
block lists the commit's sha and one `- <step>: exit <code> | <key figure>` line per command: the type check, the build, the house-style
gate, the core and http tests and the filter they ran with, the type tests, the api-surface gate, the built surface compared with the
base, and gate 14 for a commit touching its script. The check's `proof` passes only when every code commit of the table that exists
has exactly one block, in the table's order, every step at exit 0, the api-surface at its figure and the surface equal to the base.

## test(98-07): add the custom, acted, attribute-hit and translator bench workloads
- sha: df2e54363b265492d39c82adfc965bf3277a2498
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 659 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  107 passed (107); Tests  3195 passed (3195)
- red-exclusion: exit 0 | -t ^(?!.*without a relation)
- tstyche: exit 0 | Tests:      481 passed, 2 skipped, 483 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## test(98-08): pin each port read's call types
- sha: 8434de02d7ef09e56316fec6fd703fe1f95e1af1
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 659 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  107 passed (107); Tests  3195 passed (3195)
- red-exclusion: exit 0 | -t ^(?!.*without a relation)
- tstyche: exit 0 | Tests:      490 passed, 2 skipped, 492 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## test(98-08): pin what a scoped read and its judgement do with the leaf's name
- sha: f03d6e259b5b1c1f9a4357fce1d223149e414bb4
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 660 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  108 passed (108); Tests  3457 passed | 94 skipped (3551)
- red-exclusion: exit 0 | -t ^(?!.*without a relation)
- tstyche: exit 0 | Tests:      490 passed, 2 skipped, 492 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(98-12): state the missing-resource name once on each scoped port's description
- sha: 09ba95fcb174daa8dfcffa93dbcd0773d001bdc0
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 660 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  108 passed (108); Tests  3457 passed | 94 skipped (3551)
- red-exclusion: exit 0 | -t ^(?!.*without a relation)
- tstyche: exit 0 | Tests:      490 passed, 2 skipped, 492 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## fix(98-12)!: a scoped read and its judgement fail typed whatever the leaf's name holds
- sha: 7889cf8c5f78f19c1a69bc09b39758063e3e347d
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 660 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  108 passed (108); Tests  3552 passed (3552)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      490 passed, 2 skipped, 492 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- package-install: exit 0 | package-install: 9 package(s) pack, resolve and authorize (529 runtime export(s))
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(98-14): read every port leaf through one table keyed by its tag
- sha: ca6c3270b20f8c9569490cbcd454ff6c9169330b
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 660 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  108 passed (108); Tests  3552 passed (3552)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      490 passed, 2 skipped, 492 total
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries
