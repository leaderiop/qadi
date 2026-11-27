# Phase 93 red evidence

What each check of this phase was seen to do when it should fail. Every block is written by `93-check.mjs` (`variant`,
`circular --record`) as a run happens, in run order, under the heading of the plan that ran it. No earlier block is rewritten.
A run that passed is written as `result: passed, not evidence` and counts for nothing: such a block is never cited, and the
check that wrote it exits 1.

## Plan 02

The phase check was added in this plan. Its own self-test drives every judge with planted text; the checks it holds are seen
failing on scratch variants in the plans that follow, under their own headings.
