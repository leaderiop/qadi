# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone or a planted state,
the madge verdict of every code commit, and the measurements the phase states beside its decision. `96-check.mjs variant` appends
a block under its `## Plan NN` heading for each run that failed; `96-check.mjs circular --record` appends a madge line at the end
of the file for each code commit; a plan's evidence commit inserts its own `## Plan NN` heading above what its runs appended.

A block's heading is `### <token>: <what>`, where the token names the mode, rule or pin the block shows failing (letters, digits
and hyphens). Its body holds an `- edit:` line (the edit applied to the clone, by hand, before the run), a `- command:` line, an
`- exit:` line (the command's non-zero exit code), the first three non-blank lines of the failing text in a code fence, and a
`- result: seen failing` line. `96-check.mjs evidence --plan NN <token>...` reads only the `### <token>:` headings under
`## Plan NN` and the first `- result:` line after each. A result line inside a code fence, above the first `## Plan` heading or
inside a `## Measurement:` block counts for nothing, so a recorded run cannot satisfy a token by quoting one, and a measurement
satisfies no token. A block that satisfies no passing run is never a pass: `variant` writes its result line only after the
command exited non-zero, and a command that exits 0 is refused and written nowhere.

A line `- circular: <subject> <sha> <n> files, no cycle` is the madge record of one code commit. It is never a block and it is no
evidence token: `96-check.mjs circular` judges the madge lines and `evidence` reads none of them.

## Measurement: the counts at the phase base

Measured in plan 02 on the unchanged tree and copied here from its summary. The prototype's figures are compared with these, not
assumed: each is the figure read at the phase base, and a later plan that finds a different one says so beside it.

| Count | Command | Figure at the phase base |
| ----- | ------- | ------------------------ |
| api-surface | `node scripts/check-api-surface.mjs` | 943 exports documented across 9 packages |
| madge | `pnpm circular` | 244 files, no cycle |
| react vitest | `pnpm exec vitest run --project react` | 46 files, 731 tests passed |
| house-style | `node scripts/check-house-style.mjs` | 655 files clean, 3 declared switches, 86 type-test files |
| tstyche, pass 1 (`tsconfig.tstyche.json`) | `pnpm test:tstyche packages/react` | 9 files, 61 tests, 164 assertions, 15 suppressed |
| tstyche, pass 2 (`tsconfig.test.json`) | `pnpm test:tstyche packages/react` | 9 files, 61 tests, 164 assertions, 15 suppressed |

The tstyche figure is 61 tests in 9 react type-test files where the prototype's 65 tests in 10 files already include the phase's
own new type-test file: ten files minus that one is the nine read here, and the four-test difference is that file's pins.

## Plan 03

The modes born in this plan (`base`, `commit`, `unchanged`, `trailers`, `stray`, `scratch`, `scratch-clean`, `variant`,
`seen-failing`, `evidence`, `circular`, `scan-ids`, `scan-forbidden`) are seen failing under `## Plan 05`.

The wrapping-kinds sentence count at the phase base is 3: the comment prose of `GateWriter.ts` and `useGate.ts` names `Can` and
`Cannot` as the kinds that wrap in three sentences (the doc of `GateInstance.element`, the doc of the kind table's `wraps` field
and the doc of `useGates`). The probe that read it becomes the `shape` mode in plan 04, which requires exactly one at the facts
stage.
