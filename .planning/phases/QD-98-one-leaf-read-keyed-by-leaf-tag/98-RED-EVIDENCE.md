# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone or a planted state,
the madge verdict of every code commit, and the measurements the phase states beside its decision. `98-check.mjs variant` and
`98-check.mjs seen-failing --plan NN` append a block under the `## Plan NN` heading for each run that failed; `98-check.mjs
circular --record` appends a madge line at the end of the file for each code commit; a plan's evidence commit inserts its own
`## Plan NN` heading above what its runs appended.

A block's heading is `### <token>: <what>`, where the token names the mode, rule or pin the block shows failing (letters, digits
and hyphens). A `variant` block's body holds an `- edit:` line (the edit applied to the clone, by hand, before the run), a
`- command:` line, an `- exit:` line (the command's non-zero exit code), the first three non-blank lines of the failing text in a
code fence, and a `- result: seen failing` line. A `seen-failing` block holds a `- selected:` line (the tests the run selected and
how many failed) in place of the edit line, and the same command, exit, failing text and result lines. `98-check.mjs evidence
--plan NN <token>...` reads only the `### <token>:` headings under `## Plan NN` and the first `- result:` line after each. A
result line inside a code fence, above the first `## Plan` heading or inside a `## Measurement:` block counts for nothing, so a
recorded run cannot satisfy a token by quoting one, and a measurement satisfies no token. A block that satisfies no passing run
is never a pass: `variant` and `seen-failing` write their result line only after the run failed as asked, and a run that exits 0,
selects no test, selects a passing test or selects another count than `--count` is refused and written nowhere.

A line `- circular: <subject> <sha> <n> files, no cycle` is the madge record of one code commit. It is never a block and it is no
evidence token: `98-check.mjs circular` judges the madge lines and `evidence` reads none of them.

## Measurement: the counts at the phase base

Measured in plan 02 on the unchanged tree and copied here from its summary. Each is the figure read at the phase base, and a
later plan that finds a different one says so beside it.

| Count | Command | Figure at the phase base |
| ----- | ------- | ------------------------ |
| api-surface | `node scripts/check-api-surface.mjs` | 946 exports documented across 9 packages |
| built surface snapshot | `node scripts/surface-diff.mjs` (the record of `98-surface-base.json`) | 951 names over 10 entry points |
| madge | `pnpm circular` | 244 files (68 warnings), no cycle |
| core vitest | `pnpm exec vitest run --project core` | 92 files, 2885 tests passed |
| http vitest | `pnpm exec vitest run --project http` | 15 files, 310 tests passed |
| house-style | `node scripts/check-house-style.mjs` | 659 files clean, 3 declared switches, 87 type-test files |
| tstyche, pass 1 (`tsconfig.tstyche.json`) | `node scripts/run-tstyche.mjs` | 87 files, 483 tests (482 passed, 1 skipped), 1068 assertions (1062 passed, 3 fixme, 3 skipped) |
| tstyche, pass 2 (`tsconfig.test.json`) | `node scripts/run-tstyche.mjs` | 87 files, 483 tests (481 passed, 2 skipped), 1068 assertions (1062 passed, 6 skipped) |
| bench workloads | `grep -c "bench(" packages/core/bench/Evaluate.bench.ts` | 37 |
| the RED phrase | `grep -rn "without a relation" packages features` | absent (grep exits 1) |

The api-surface figure (946) and the snapshot total (951) are two measures of one surface: gate 13 counts per package, and five
names that sit in both `@qadi/devtools` and `@qadi/devtools/react` are counted twice by the snapshot and once per package by the
gate. The two are kept apart, and neither stands in for the other.

## Plan 03

The modes born in this plan (`base`, `commit`, `unchanged`, `trailers`, `stray`, `scratch`, `scratch-clean`, `variant`,
`seen-failing`, `evidence`, `circular`, `scan-ids`, `scan-forbidden`, `net-held`) are seen failing under `## Plan 05`.

Three probe counts at the phase base, read over code with comments and the text of strings blanked, which plan 04 turns into the
`names` mode. Each matches the count expected:

- `readScoped` is called three times in `packages/core/src`, all in `PortAccess.ts`, and the leaf member each call passes as its
  last argument is `leaf.event` (line 502), `leaf.relation` (line 556) and `leaf.meaning` (line 599).
- `requireResourceId` is called three times in `packages/core/src`, and its third argument is `relation` inside `readScoped`
  (`PortAccess.ts`, line 375), `leaf.event` in `DecisionHistory.ts` (line 448) and `leaf.meaning` in `SignatureHistory.ts`
  (line 478).
- The site refusal reads `isEvent(leaf.event)` once, in `DecisionHistory.ts` (line 444).
