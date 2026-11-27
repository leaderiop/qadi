# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone, the madge verdict of
every code commit, and the one measurement the phase states in its decision. `95-check.mjs variant` appends a block under its
`## Plan NN` heading for each run that failed; `95-check.mjs circular --record` appends a madge line at the end of the file for each
code commit; a plan's evidence commit inserts its own `## Plan NN` heading above what its runs appended.

A block's heading is `### <token>: <what>`, where the token names the mode, rule or pin the block shows failing. Its body holds a
`- variant:` line (the edit applied to the clone, by hand, before the run), a `- command:` line, the first three non-blank lines of
the failing text in a code fence, and a `- result: seen failing` line. `95-check.mjs evidence --plan NN <token>...` reads only the
`### <token>:` headings under `## Plan NN` and the first `- result:` line after each. A result line inside a code fence, above the
first `## Plan` heading or inside a `## Measurement:` block counts for nothing, so a recorded run cannot satisfy a token by quoting
one, and a measurement satisfies no token.

A line `- circular: <subject> | <sha> | <n> files, no cycle` is the madge record of one code commit. It is never a block and it is no
evidence token: `95-check.mjs circular` judges the madge lines and `evidence` reads none of them.

## Measurement: the cost of the unchanged-pair rule at the phase base

Measured in plan 02, on a scratch clone of the phase base (node v26.13.0): the two forms of "is this snapshot the one already held",
the parts compared by identity and `sameFields` over a freshly built two-field literal. `sameFields` was imported from the clone's
`ExternalStore.ts`, 2·10^5 warm-up calls then 2·10^6 timed calls per form, read with `process.hrtime.bigint()`, run alone. The
figures are the measured ones, not the expected ones: the context expected 2-5 ns and about 180-190 ns.

| run | parts ns/call | sameFields ns/call | node |
| --- | ------------- | ------------------ | ---- |
| 1 | 1.28 | 165.60 | v26.13.0 |
| 2 | 1.00 | 163.64 | v26.13.0 |
| 3 | 4.03 | 160.58 | v26.13.0 |

Allocation: comparing the two parts of a held snapshot by identity allocates nothing; `sameFields` over a freshly built two-field
literal allocates the literal, two `Object.entries` arrays with their tuples and a `Map`. The parts compare ran 1.0-1.3 ns in two
runs and 4.0 ns in the third, `sameFields` 160.6-165.6 ns; the ratio is about 40-160 times. Each form runs on the poll cadence of a
feed, far below a millionth of an interval, so the decision rests on building the snapshot only on a change and on the closed key
typing, and not on speed.

## Plan 03

The modes born in this plan (`base`, `commit`, `unchanged`, `trailers`, `stray`, `scratch`, `scratch-clean`, `variant`, `seen-failing`,
`evidence`, `circular`, `scan-ids`, `scan-forbidden`) are seen failing under `## Plan 05`.
