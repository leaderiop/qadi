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

## Plan 05

The shared modes of the phase check, each seen failing once on a scratch clone of the commit that holds the ledger of base titles,
with the run rooted at the clone and its evidence written to the main tree. A block whose token is `variant`, `seen-failing`,
`evidence` or `scratch-clean` shows the check refusing something planted, so its failing text is the refusal and not a test. A mode
with two planted violations holds two blocks under its token. The clone's edit was applied by hand before each run; the text in a
fence is the first three non-blank lines of the failing run.

### base: the base mode refuses a clone whose branch is not the phase branch
- edit: the clone is on a branch named other-branch, not arch-wave-17
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs base
- exit: 1
```
the branch is other-branch, not arch-wave-17
```
- result: seen failing

### base: the base mode refuses a clone whose local earlier-wave branch is gone
- edit: the clone local arch-wave-16 ref is deleted, and the run reads the clone own refs
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs base
- exit: 1
```
the local arch-wave-16 branch is gone
```
- result: seen failing

### commit: the commit mode refuses a commit with the table subject and one path beyond the row
- edit: a clone commit with the subject of the evidence row holding the evidence file and one more file under the phase directory
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs commit docs(97-05): record the phase check's shared modes seen failing .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md
- exit: 1
```
the commit holds .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md, .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-extra.md, not .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md
the commit holds .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-extra.md, which the phase table does not give for the subject
```
- result: seen failing

### unchanged: the unchanged mode refuses an untouched source file that differs from phase_base
- edit: one blank line appended to stryker.config.mjs, committed in the clone
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs unchanged
- exit: 1
```
stryker.config.mjs differs from phase_base
```
- result: seen failing

### commit: the commit mode refuses a subject that differs from the row subject by a trailing space
- edit: a clone commit whose message line one is the row subject followed by one space; the mode is asked for the subject with that space, because git log --format=%s hides trailing whitespace from the mode
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs commit docs(97-05): record the phase check's shared modes seen failing  .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md
- exit: 1
```
docs(97-05): record the phase check's shared modes seen failing  is not a subject of the phase table
```
- result: seen failing

### trailers: the trailers mode refuses a commit whose message has no trailer
- edit: a clone commit whose message ends with no Co-Authored-By line
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs trailers
- exit: 1
```
7a8991f9 docs(97-05): a commit with no trailer: the message has 0 Co-Authored-By lines, not one
```
- result: seen failing

### trailers: the trailers mode refuses a commit whose message has the trailer twice
- edit: a clone commit whose message ends with the owner trailer twice
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs trailers
- exit: 1
```
0e71d965 docs(97-05): a commit with two trailers: the message has 2 Co-Authored-By lines, not one
```
- result: seen failing

### stray: the stray mode refuses a commit whose subject no table row names and that edits the phase check
- edit: a clone commit with an unlisted subject appending one line to 97-check.mjs
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs stray
- exit: 1
```
830c56b3 docs(97-05): an unlisted change touches .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs and has no explanation: its subject is no row of the phase table; it touches .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs, a judge or ledger, so it is no metadata commit; a review fix may touch no judge or ledger; no STRAY_EXPLAINED entry names its sha
```
- result: seen failing

### scan-ids: the scan-ids mode refuses a decision number and a requirement id in an added source comment
- edit: a comment naming D-12 and SROW-01 added to packages/core/src/SignatureMatch.ts, committed in the clone
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs scan-ids
- exit: 1
```
packages/core/src/SignatureMatch.ts:47 names a decision number: // D-12 names a decision, and SROW-01 a requirement
packages/core/src/SignatureMatch.ts:47 names a requirement id: // D-12 names a decision, and SROW-01 a requirement
```
- result: seen failing

### scan-forbidden: the scan-forbidden mode refuses an as cast and a non-null assertion in added source lines
- edit: a cast to number and a non-null assertion added to packages/core/src/SignatureMatch.ts, committed in the clone
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs scan-forbidden
- exit: 1
```
packages/core/src/SignatureMatch.ts:47 uses an as cast: export const plantedCast = (y: unknown) => y as number;
packages/core/src/SignatureMatch.ts:48 uses a non-null assertion: export const plantedBang = (y: number | undefined) => y!;
```
- result: seen failing

### circular: the circular mode refuses a commit that touches packages with no madge line
- edit: a comment added to packages/core/src/SignatureMatch.ts, committed in the clone, with no madge line in the clone evidence file
- command: env QD97_MAIN_TREE=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/m1 node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs circular
- exit: 1
```
the evidence holds 0 - circular: lines for 23de798d refactor(97-05): touch a source comment, not one
```
- result: seen failing

### circular: the circular mode refuses a commit whose tree has an import cycle between two core modules
- edit: SignatureMatch.ts and LeafNeeds.ts each import a value from the other, committed in the clone; the run reads a clone of that commit and writes its madge line to the clone evidence file; madge, run on that clone of the commit, reports: core/src/LeafNeeds.ts > core/src/SignatureHistory.ts > core/src/SignatureMatch.ts
- command: env QD97_MAIN_TREE=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/m2 node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs circular --record refactor(97-05): plant an import cycle --clone
- exit: 1
```
pnpm circular exited 1 and did not print No circular dependency found
```
- result: seen failing

### variant: the variant mode refuses a command that exits 0 and writes nothing
- edit: none: the inner command is node -e with an empty program, which exits 0
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs variant --plan 05 --label x --what x --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/p05 --edit none -- node -e 
- exit: 1
```
the command passed: a run that passed is not evidence, and nothing is recorded
```
- result: seen failing

### seen-failing: the seen-failing mode refuses a named title that passes on the clone
- edit: none: the title exports exactly these runtime values of packages/core/test/surface.test.ts is green on the unchanged clone
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs seen-failing --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/p05 -t exports exactly these runtime values -- packages/core/test/surface.test.ts
- exit: 1
```
the run exited 0: nothing failed
no failed test matches "exports exactly these runtime values"
```
- result: seen failing

### evidence: the evidence mode refuses a token that has no block under the plan heading
- edit: none: the evidence file holds no block named not-a-token
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs evidence --plan 05 not-a-token
- exit: 1
```
the evidence holds no ### not-a-token: block reading seen failing under ## Plan 05
```
- result: seen failing

### evidence: the evidence mode refuses a block whose only result line is inside a code fence
- edit: a block headed ### fenced under ## Plan 05 of the clone evidence file whose only - result: seen failing line sits inside a code fence; the run reads the clone evidence file
- command: env QD97_MAIN_TREE=/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/e1 node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs evidence --plan 05 fenced
- exit: 1
```
the evidence holds no ### fenced: block reading seen failing under ## Plan 05
```
- result: seen failing

### scratch-clean: the scratch-clean check refuses while a scratch directory exists
- edit: none: the scratch directory still holds the clones of this plan
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs scratch-clean --check
- exit: 1
```
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97 still exists
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97 still has b1
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97 still has b2
```
- result: seen failing
