# Per-commit proof

One block per code commit of the phase, written by the phase check's `proof --record "<subject>"` right after the commit exists. A block
lists the commit's sha and one `- <step>: exit <code> | <key figure>` line per command: the type check, the build, the house-style
gate, the react tests, the type tests, the api-surface gate, and the built surface compared with the base. The check's `proof` passes
only when every code commit of the table has exactly one block, in the table's order, with every step at exit 0.

## test(96-09): pin that a changed kind re-registers across the wrap fact
- sha: 3e3308db129b2d98fec3b0718b0d9aba87a64ed4
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 655 file(s) clean (3 declared switch(es), 86 type-test file(s))
- vitest: exit 0 | Test Files  46 passed (46); Tests  733 passed (733)
- tstyche: exit 0 | Tests:      61 passed, 61 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 948 exports over 10 entries

## chore(96-11): make the write side's React-free claim a standing rule
- sha: 7dde3b088e3ec5f59e35a3581d757de4bc975907
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 655 file(s) clean (3 declared switch(es), 86 type-test file(s))
- vitest: exit 0 | Test Files  46 passed (46); Tests  733 passed (733)
- tstyche: exit 0 | Tests:      61 passed, 61 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 948 exports over 10 entries

## refactor(96-12): state the per-kind gate facts once beside the kind
- sha: 607a13cb2aa2f1d7b9c3bfa2b4546fee26956eb4
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 656 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  47 passed (47); Tests  734 passed (734)
- tstyche: exit 0 | Tests:      65 passed, 65 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 948 exports over 10 entries

## refactor(96-14): derive a gate's wrap fact from its kind
- sha: f0ae52681a860c8808d59c983996b02572b6f17c
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 656 file(s) clean (3 declared switch(es), 87 type-test file(s))
- vitest: exit 0 | Test Files  47 passed (47); Tests  735 passed (735)
- tstyche: exit 0 | Tests:      66 passed, 66 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 948 exports over 10 entries
