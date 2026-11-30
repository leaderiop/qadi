# Per-commit proof

One block per code commit of the phase, written by `95-check.mjs proof --record "<subject>"` right after the commit exists. A block lists
the commit's sha and subject and one `- <step>: exit <code> | <last line>` line per step: the type check, the build, the house-style
gate, the devtools tests, the type tests, the api-surface gate, the built surface snapshot and its comparison with the base, and the
madge verdict taken from a clone of the commit's own sha. `95-check.mjs proof` passes only when every code commit has exactly one
block with every step at exit 0.

## 97d00cbb53ea09ee43f24fb579088935a2e98b7c test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 653 file(s) clean (3 declared switch(es), 85 type-test file(s))
- vitest: exit 0 | Tests  2106 passed (2106)
- tstyche: exit 0 | Tests:      65 passed, 65 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface-snapshot: exit 0 | surface-diff: 948 exports over 10 entries, written to /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/surface-97d00cbb.json
- surface-compare: exit 0 | surface-diff: equal, 948 exports over 10 entries
- circular: exit 0 | circular: test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure: no circular dependency found in 244 files (a clone of its own sha), recorded in .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

## 950e33568729e30c1e1addd5e5ad8b5e458cdce9 refactor(95-11): state the unchanged-pair rule once as a writer over the parts
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 654 file(s) clean (3 declared switch(es), 85 type-test file(s))
- vitest: exit 0 | Tests  2113 passed (2113)
- tstyche: exit 0 | Tests:      68 passed, 68 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface-snapshot: exit 0 | surface-diff: 948 exports over 10 entries, written to /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/surface-950e3356.json
- surface-compare: exit 0 | surface-diff: equal, 948 exports over 10 entries
- circular: exit 0 | circular: refactor(95-11): state the unchanged-pair rule once as a writer over the parts: no circular dependency found in 244 files (a clone of its own sha), recorded in .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

## a615307ac7d66c9edb7d1ab3a260573d8e6c716f refactor(95-12): move each feed's held inputs and closed guard into the configure prologue
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 654 file(s) clean (3 declared switch(es), 86 type-test file(s))
- vitest: exit 0 | Tests  2113 passed (2113)
- tstyche: exit 0 | Tests:      75 passed, 75 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface-snapshot: exit 0 | surface-diff: 948 exports over 10 entries, written to /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/surface-a615307a.json
- surface-compare: exit 0 | surface-diff: equal, 948 exports over 10 entries
- circular: exit 0 | circular: refactor(95-12): move each feed's held inputs and closed guard into the configure prologue: no circular dependency found in 244 files (a clone of its own sha), recorded in .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

## ebcb4ef1bf3ebe62f64860a31486efb95bdbd7e1 refactor(95-14): publish the gates snapshot through the pair writer
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 654 file(s) clean (3 declared switch(es), 86 type-test file(s))
- vitest: exit 0 | Tests  2113 passed (2113)
- tstyche: exit 0 | Tests:      75 passed, 75 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface-snapshot: exit 0 | surface-diff: 948 exports over 10 entries, written to /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/surface-ebcb4ef1.json
- surface-compare: exit 0 | surface-diff: equal, 948 exports over 10 entries
- circular: exit 0 | circular: refactor(95-14): publish the gates snapshot through the pair writer: no circular dependency found in 244 files (a clone of its own sha), recorded in .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

## 602bd22ddde2a7d94542b19c78f4810d0a39282c refactor(95-15): keep each gates source's previous failure in one memo
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 654 file(s) clean (3 declared switch(es), 86 type-test file(s))
- vitest: exit 0 | Tests  2113 passed (2113)
- tstyche: exit 0 | Tests:      75 passed, 75 total
- api-surface: exit 0 | api-surface: 943 export(s) documented across 9 package(s)
- surface-snapshot: exit 0 | surface-diff: 948 exports over 10 entries, written to /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/surface-602bd22d.json
- surface-compare: exit 0 | surface-diff: equal, 948 exports over 10 entries
- circular: exit 0 | circular: refactor(95-15): keep each gates source's previous failure in one memo: no circular dependency found in 244 files (a clone of its own sha), recorded in .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md
