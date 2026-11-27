# Phase check evidence

This file records every new test, pin, phase-check mode and record check seen failing once, on a scratch clone, and the madge
verdict of every code commit. `94-check.mjs variant` appends a block for each run; `94-check.mjs circular --record` appends a
madge line for each code commit; a later plan's evidence commit inserts its `## Plan NN` heading above what its runs appended.

A block's heading is `### <label>: <what>`, where the label is the mode or rule the block shows failing (a name in
`EVIDENCE_LABELS`). Its `- result:` line reads `seen failing` or `passed, not evidence`. A block reading `passed, not evidence`
is a run that did not fail, so it is not evidence: it is removed and the variant is run again. `94-check.mjs evidence` reads
only the `### <label>:` headings and their `- result:` lines, so a block that reads `seen failing` is the proof and no other
line is.

A line `- circular: <subject> <sha> <none|cycles>; <n> files` is a madge record of one code commit. It is never a block and it
is no evidence token: `94-check.mjs circular` judges the madge lines, and `evidence` reads none of them.

## Plan 03
