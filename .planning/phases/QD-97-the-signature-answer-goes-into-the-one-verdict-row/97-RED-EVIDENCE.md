# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone or a planted state,
the madge verdict of every code commit, and the measurements the phase states beside its decision. `97-check.mjs variant` appends
a block under its `## Plan NN` heading for each run that failed; `97-check.mjs circular --record` appends a madge line at the end
of the file for each code commit; a plan's evidence commit inserts its own `## Plan NN` heading above what its runs appended.

A block's heading is `### <token>: <what>`, where the token names the mode, rule or pin the block shows failing (letters, digits
and hyphens). Its body holds an `- edit:` line (the edit applied to the clone, by hand, before the run), a `- command:` line, an
`- exit:` line (the command's non-zero exit code), the first three non-blank lines of the failing text in a code fence, and a
`- result: seen failing` line. `97-check.mjs evidence --plan NN <token>...` reads only the `### <token>:` headings under
`## Plan NN` and the first `- result:` line after each. A result line inside a code fence, above the first `## Plan` heading or
inside a `## Measurement:` block counts for nothing, so a recorded run cannot satisfy a token by quoting one, and a measurement
satisfies no token. A block that satisfies no passing run is never a pass: `variant` writes its result line only after the
command exited non-zero, and a command that exits 0 is refused and written nowhere.

A line `- circular: <subject> <sha> <n> files, no cycle` is the madge record of one code commit. It is never a block and it is no
evidence token: `97-check.mjs circular` judges the madge lines and `evidence` reads none of them.

## Measurement: the counts at the phase base

Measured in plan 02 on the unchanged tree and copied here from its summary. The prototype's figures (api-surface 946, 37 failing
core tests in six files, a clean madge) are compared with these, not assumed: each is the figure read at the phase base, and a
later plan that finds a different one says so beside it.

| Count | Command | Figure at the phase base |
| ----- | ------- | ------------------------ |
| api-surface | `node scripts/check-api-surface.mjs` | 943 exports documented across 9 packages |
| built surface snapshot | `node scripts/surface-diff.mjs` (the record of `97-surface-base.json`) | 948 names over 10 entry points |
| madge | `pnpm circular` | 244 files, no cycle |
| core vitest | `pnpm exec vitest run --project core` | 89 files, 2876 tests passed |
| devtools vitest | `pnpm exec vitest run --project devtools` | 115 files, 2124 tests passed |
| house-style | `node scripts/check-house-style.mjs` | 656 files clean, 3 declared switches, 87 type-test files |
| tstyche, pass 1 (`tsconfig.tstyche.json`) | `node scripts/run-tstyche.mjs` | 87 files, 483 tests (482 passed, 1 skipped), 1066 assertions (1060 passed, 3 fixme, 3 skipped) |
| tstyche, pass 2 (`tsconfig.test.json`) | `node scripts/run-tstyche.mjs` | 87 files, 483 tests (481 passed, 2 skipped), 1066 assertions (1060 passed, 6 skipped) |

The api-surface figure (943) and the snapshot total (948) are two measures of one surface: gate 13 counts per package, and five
names that sit in both `@qadi/devtools` and `@qadi/devtools/react` are counted twice by the snapshot and once per package by the
gate. The count Stryker's initial run selects for core (2441 tests) is a third measure, over the tests that cover the five row
files only.

## Plan 03

The modes born in this plan (`base`, `commit`, `unchanged`, `trailers`, `stray`, `scratch`, `scratch-clean`, `variant`,
`seen-failing`, `evidence`, `circular`, `scan-ids`, `scan-forbidden`) are seen failing under `## Plan 05`.

Two probe counts at the phase base, read over code with comments and the text of strings blanked, which plan 04 turns into the
`shape` mode:

- `signatureMatches` is read in two files of `packages/core/src` outside its declaration: `SignatureHistory.ts` (one call in the
  served-read branch and the import of the name) and `SignatureMatch.ts` (one call, in `signatureAnswerOf`). That is three reads
  of the name in two files, two of them calls. `PortAccess.ts` names it in a comment only, which the blanking drops.
- `packages/devtools/src/model/Remedies.ts` decides held by hand in two comparisons of an outcome with a string literal,
  `!== "Held"` on the matcher's verdict and `=== "Acted"` on the acted answer, and reads `.matched` once, on the signature answer.
  The `"Acted"` that tags a remedy (`_tag: "Acted"`) is a tag, not a comparison, and is not counted.
