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
