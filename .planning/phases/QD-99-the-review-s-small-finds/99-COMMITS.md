# Per-commit proof

One block per code commit of the phase, written by the phase check's `proof --record "<subject>"` right after the commit exists. A
block lists the commit's sha and one `- <step>: exit <code> | <key figure>` line per command: the type check, the build, the house-style
gate, oxlint, the core, http, react and devtools tests and the filter they ran with, the type tests and the file they left out, the
api-surface gate, the built surface compared with the base, and gate 14 for a commit touching its script. The check's `proof` passes
only when every code commit of the table that exists
has exactly one block, in the table's order, every step at exit 0, the api-surface at its figure and the surface equal to the base.

## test(99-07): pin when each entry point resolves its reporter
- sha: a2fe6078c05abf18cacac8bedfb28d30275bd4aa
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 664 file(s) clean (3 declared switch(es), 88 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-secret-read-guard.js:989:40: warning unicorn(no-useless-spread): Using a spread operator here creates a new array unnecessarily. help: `text.slice` returns a new array. Spreading it into an array expression to create a new array is redundant.
- vitest: exit 0 | Test Files  273 passed (273); Tests  6421 passed (6421)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      495 passed, 2 skipped, 497 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(99-07): delete the developer-signal table's unread resolution column
- sha: 1a099dcbd263bcad3c732452ee20d6f85c45c48e
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 664 file(s) clean (3 declared switch(es), 88 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-secret-read-guard.js:989:40: warning unicorn(no-useless-spread): Using a spread operator here creates a new array unnecessarily. help: `text.slice` returns a new array. Spreading it into an array expression to create a new array is redundant.
- vitest: exit 0 | Test Files  273 passed (273); Tests  6421 passed (6421)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      495 passed, 2 skipped, 497 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## test(99-08): pin the hydration vocabulary's shapes at the package root
- sha: a572f58d01f099b1a4e4a37758ea9afa85da66af
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 664 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-check-update-worker.js:184:14: warning eslint(no-unused-vars): Catch parameter 'e2' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  273 passed (273); Tests  6421 passed (6421)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(99-08): declare the hydration drop and mismatch types in HydrationEvent.ts
- sha: 8b52d1ee4486e1b9135ae3f57124c26920b1b8af
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 664 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-check-update-worker.js:184:14: warning eslint(no-unused-vars): Catch parameter 'e2' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  273 passed (273); Tests  6421 passed (6421)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(99-08): declare the seed lookup beside the seed slot
- sha: b2bc48d2a2e6f7057d67bb07f0b0fce168d6444f
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 664 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-statusline.js:1471:12: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  273 passed (273); Tests  6421 passed (6421)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## test(99-09): pin each pre-build snapshot against the built feed's own
- sha: 203c370c5c608be8620b662cf9754fb116ea45e7
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 665 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-statusline.js:1471:12: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  274 passed (274); Tests  6424 passed | 4 skipped (6428)
- red-exclusion: exit 0 | -t ^(?!.*the very snapshot)
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(99-09): build every pre-build store with one idle store
- sha: 3ddce86e73f4c6cd430b8dbc8e1f2e0baa05eb35
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 665 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-config-reload.js:133:12: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  274 passed (274); Tests  6425 passed | 4 skipped (6429)
- red-exclusion: exit 0 | -t ^(?!.*the very snapshot)
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## fix(99-09): a pre-build snapshot is the built feed's own value
- sha: 8ee4d44cd8a7e844a88c43fcf9cdf97dd551ef2b
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 665 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-config-reload.js:133:12: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  274 passed (274); Tests  6429 passed (6429)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## test(99-10): pin every string, test id, focus target and role of both stop notices
- sha: 4c2192518882d00d023caf7c061c7ef1a002eb83
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 666 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-secret-read-guard.js:989:40: warning unicorn(no-useless-spread): Using a spread operator here creates a new array unnecessarily. help: `text.slice` returns a new array. Spreading it into an array expression to create a new array is redundant.
- vitest: exit 0 | Test Files  275 passed (275); Tests  6443 passed (6443)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(99-10): state each stopped feed's copy in its row of the box's table
- sha: fe2938b06454e9c235b5ab454cf51b75b18679e7
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 666 file(s) clean (3 declared switch(es), 89 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-secret-read-guard.js:989:40: warning unicorn(no-useless-spread): Using a spread operator here creates a new array unnecessarily. help: `text.slice` returns a new array. Spreading it into an array expression to create a new array is redundant.
- vitest: exit 0 | Test Files  275 passed (275); Tests  6443 passed (6443)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## test(99-11): pin the members each fixture judgement asks with
- sha: 7af982391e770aad8fa9601913700236ba09f73f
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 666 file(s) clean (3 declared switch(es), 90 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-check-update-worker.js:184:14: warning eslint(no-unused-vars): Catch parameter 'e2' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  275 passed (275); Tests  6443 passed (6443)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      500 passed, 2 skipped, 502 total
- tstyche-exclusion: exit 0 | every type test but packages/core/test/FixtureJudgementMembers.tst.ts
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries

## refactor(99-11): ask each port with the leaf members the judgement read
- sha: fa4f4053b1d6236ca46e94bd2f95310cd10b165e
- typecheck: exit 0 | > tsc -b tsconfig.json && tsc -p tsconfig.test.json
- build: exit 0 | > tsc -b tsconfig.build.json
- house-style: exit 0 | house-style: 666 file(s) clean (3 declared switch(es), 90 type-test file(s))
- oxlint: exit 0 | .codex/hooks/gsd-statusline.js:1471:12: warning eslint(no-unused-vars): Catch parameter 'e' is caught but never used. help: Consider handling this error.
- vitest: exit 0 | Test Files  275 passed (275); Tests  6443 passed (6443)
- red-exclusion: exit 0 | none
- tstyche: exit 0 | Tests:      506 passed, 2 skipped, 508 total
- tstyche-exclusion: exit 0 | none
- api-surface: exit 0 | api-surface: 946 export(s) documented across 9 package(s)
- package-install: exit 0 | package-install: 9 package(s) pack, resolve and authorize (529 runtime export(s))
- surface: exit 0 | surface-diff: equal, 951 exports over 10 entries
