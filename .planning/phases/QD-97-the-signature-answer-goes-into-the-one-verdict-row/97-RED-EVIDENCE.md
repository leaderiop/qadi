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

## Plan 06

The phase modes of the check, each seen failing once on a scratch clone of the commit that holds them, with the run rooted at the
clone (`env -u QD97_MAIN_TREE`) and its evidence written to the main tree. `shape` fails on the base by design: the move has not
happened. A mode with several planted violations holds one block for each. The `commit` block is the trailing-space limit of
the shared modes of the previous plan, now read from a real commit: the clone's commit was made with `--cleanup=verbatim`, so its
first message line is the row subject followed by one space, and the mode, which reads the first line of the raw message, no longer
counts it as the row's commit. The clone's edit was applied by hand before each run; the text in a fence is the first three non-blank
lines of the failing run.

### shape: the shape mode refuses the base, where the move has not happened
- edit: none: the tree is the commit of the check itself
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs shape
- exit: 1
```
SignatureMatch.ts does not export SignatureOutcome as one type alias
SignatureMatch.ts does not export signatureOutcomeOf as one arrow function
SignatureMatch.ts still declares signatureAnswerOf
```
- result: seen failing

### net-held: the net-held mode refuses a changed test file outside the nine edited ones
- edit: one leading space added on line 1 of packages/core/test/PortAccess.test.ts, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs net-held
- exit: 1
```
packages/core/test/PortAccess.test.ts differs from phase_base (M)
```
- result: seen failing

### base-pins-held: the base-pins-held mode refuses a changed pinned expectation table
- edit: a stub of the first pin file committed under its table subject, then one word of EXPECTED_SIGNATURE_OUTCOMES changed in a later clone commit
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs base-pins-held
- exit: 1
```
EXPECTED_SIGNATURE_OUTCOMES of packages/core/test/LeafRowAgreement.test.ts differs from its text at its birth commit
packages/core/test/LeafRowAgreement.test.ts differs from its birth commit beyond its imports and its adapters
```
- result: seen failing

### rows: the rows mode refuses a ledger with a base title missing
- edit: the row for a LeafNeeds.test.ts base title deleted from the ledger, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs rows
- exit: 1
```
.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-ROWS.md has 1 rows for the base title of LeafNeeds.test.ts: has one row per leaf tag (a missing row is TS2741, an extra one TS2353) (2 at phase_base)
```
- result: seen failing

### rows: the rows mode refuses a deleted fate that gives no reason
- edit: one LeafNeeds.test.ts row set to deleted with no reason, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs rows
- exit: 1
```
the row of LeafNeeds.test.ts: keeps rows equal in content as separate keyed rows says deleted and gives no reason
```
- result: seen failing

### rows-removed-assertion: the rows mode refuses a kept title that lost an assertion no table-four row names
- edit: every LeafNeeds.test.ts row set to kept and the HasRelationship Unknown assertion deleted from its title, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs rows
- exit: 1
```
the row of LeafNeeds.test.ts: answers a relationship, a custom predicate and a signature lost 1 assertion(s) with no table-four row: 9 at phase_base, 8 now, 0 named in table four
the row of LeafNeeds.test.ts: answers a relationship, a custom predicate and a signature says kept and lost the assertion: assert.strictEqual(LEAF_VERDICTS.HasRelationship("Unknown"), "Unknown")
```
- result: seen failing

### rows-removed-assertion: the rows mode refuses a table-four row for an assertion still in its title
- edit: every LeafNeeds.test.ts row set to kept and a table-four row added for a line the title still holds, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs rows
- exit: 1
```
the table-four row of LeafNeeds.test.ts: answers a relationship, a custom predicate and a signature names an assertion still in the title: 1 copy now, 0 expected after 1 removal(s): assert.strictEqual(LEAF_VERDICTS.HasRelationship("Unknown"), "Unknown")
```
- result: seen failing

### rows-removed-assertion: the rows mode refuses a table-four row naming a title that never held the assertion
- edit: every LeafNeeds.test.ts row set to kept and a table-four row added under the title absenceOf, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs rows
- exit: 1
```
the table-four row of LeafNeeds.test.ts: absenceOf names an assertion the title did not hold at phase_base: assert.strictEqual(LEAF_VERDICTS.HasRelationship("Unknown"), "Unknown")
```
- result: seen failing

### proof: the proof mode refuses the move commit with no block in the proof record
- edit: a comment appended to packages/core/src/Walk.ts, committed in the clone under the move subject, with no proof record
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs proof
- exit: 1
```
.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-COMMITS.md holds 0 blocks for fc36dced refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives, not one
```
- result: seen failing

### proof: the proof mode refuses a block for a commit outside the phase table
- edit: a comment appended to packages/core/src/Walk.ts committed under a subject no table row names, with a proof block for it
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs proof
- exit: 1
```
.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-COMMITS.md has a block for chore(97-06): a source change outside the table, which is no code or gate commit of the phase table
```
- result: seen failing

### stryker: the stryker mode refuses a changed mutation configuration
- edit: a second mutate entry for packages/core/src/Walk.ts added to stryker.config.mjs, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs stryker
- exit: 1
```
stryker.config.mjs differs from phase_base
```
- result: seen failing

### changesets: the changesets mode refuses the base, where no changeset of the move exists
- edit: none: the tree is the commit of the check itself
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs changesets
- exit: 1
```
.changeset/core-signature-answer-is-the-row-outcome.md is not added since phase_base
.changeset/devtools-remedies-reads-held-from-core.md is not added since phase_base
.changeset/core-signature-answer-from-signatures.md is not edited since phase_base
```
- result: seen failing

### changesets: the changesets mode refuses a core changeset that is a patch
- edit: the core changeset added with the bump patch and a short text, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs changesets
- exit: 1
```
.changeset/devtools-remedies-reads-held-from-core.md is not added since phase_base
.changeset/core-signature-answer-from-signatures.md is not edited since phase_base
.changeset/core-signature-answer-is-the-row-outcome.md front matter is not exactly "@qadi/core": minor
```
- result: seen failing

### rule: the rule mode refuses the base, where the house-style rule does not exist
- edit: none: the tree is the commit of the check itself
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs rule
- exit: 1
```
scripts/check-house-style.mjs has 0 RULES entries with the id signature-row-leaf, not one
scripts/check-house-style.mjs has 20 RULES entries, not the base's 20 and the one new entry
scripts/check-house-style.mjs holds 0 [signature-row-leaf-self-test] messages, not the three of the refused lines, the allowed lines and the pin
```
- result: seen failing

### quotes: the quotes mode refuses an old function name added to the invariants outside a dated note
- edit: a sentence naming signatureAnswerOf appended to spec/invariants.md, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs quotes
- exit: 1
```
spec/behaviors/06-services.md:478 names signatureAnswerFromSignatures outside a dated note or change history
spec/behaviors/06-services.md:479 names actedAnswerFromEvents outside a dated note or change history
spec/behaviors/06-services.md:532 names signatureAnswerFromSignatures outside a dated note or change history
```
- result: seen failing

### records: the records mode refuses a behavior id outside the reserved range
- edit: a heading BEH-QD-820 appended to spec/behaviors/06-services.md, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs records
- exit: 1
```
spec/behaviors/06-services.md:915 defines BEH-QD-820, which is not a reserved id
```
- result: seen failing

### records: the records mode refuses a dated note on a decision whose Status and index entry carry no amendment clause
- edit: a dated note naming ADR-QD-210 appended to the ADR-QD-167 file, with no amends entry, committed in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs records
- exit: 1
```
spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md:170 holds a dated note and spec/decisions/167-each-leafs-answer-becomes-a-verdict-in-one-row.md was not revised since phase_base
the ADR-QD-167 entry of spec/decisions/index.yaml does not end with ; amended <date> (ADR-QD-210: …)
the Status of ADR-QD-167 does not end with ; amended <date> (ADR-QD-210: …)
```
- result: seen failing

### commit: the commit mode refuses a subject that differs from the row subject by a trailing space, read from the real commit
- edit: a clone commit made with --cleanup=verbatim whose first message line is the row subject followed by one space; the mode is asked for the row subject without the space and reads the commit subject exactly
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs commit docs(97-06): record the phase check's phase modes seen failing .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-RED-EVIDENCE.md
- exit: 1
```
0 commits since phase_base have the subject: docs(97-06): record the phase check's phase modes seen failing
```
- result: seen failing

### close: the close mode stops at the first judge that fails on the base
- edit: none: the tree is the commit of the check itself
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs close
- exit: 1
```
close: 18 required table commits have no commit since phase_base, the first is docs(97-06): record the phase check's phase modes seen failing
  docs(97-06): record the phase check's phase modes seen failing
  chore(97-07): add the earlier-phase checks
```
- result: seen failing

### records-decider-field: the records mode refuses an invariant whose deciding declaration is named outside its own Source paragraph
- edit: INV-QD-439 added to spec/invariants.md with signatureOutcomeOf named in its text and absent from its Source paragraph, committed in the clone; the failing line is the one naming INV-QD-439
- command: bash -c env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs records --close < /dev/null > /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/p06.out 2>&1; c=$?; /usr/bin/grep 'INV-QD-439' /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/p06.out; exit $c
- exit: 1
```
spec/traceability.md holds no row or heading naming INV-QD-439
INV-QD-439 does not name signatureOutcomeOf, the declaration that decides it, in its **Source**: paragraph
```
- result: seen failing

### barrel: the barrel mode refuses the base, where the built surface still equals the base snapshot
- edit: none: the tree is the commit of the check itself, built in the clone
- command: env -u QD97_MAIN_TREE node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs barrel
- exit: 1
```
the built surface still equals the base snapshot: the move's 9 differences are not there (surface-diff: equal, 948 exports over 10 entries)
gate 13 documents 943, not 946
the built entry packages/core/lib/index.d.ts names SignatureAnswer
```
- result: seen failing

## Plan 08

The earlier-phase ledger (`97-earlier-checks.mjs`) seen failing three ways, each on a scratch clone of the commit that holds the
corrected ledger, with its own local `arch-wave-16` branch and the run rooted at the clone. The planted commits of the rehearsal
that came first, and the lines they moved, are in `97-08-SUMMARY.md`.

### earlier-fixed-row: the ledger refuses a held file of an earlier check edited under another subject
- edit: one character removed from the comment on line 121 of packages/core/test/PortAccess.test.ts, committed in the clone as test(97-99): an unrelated edit of a held comment
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/variants/.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-earlier-checks.mjs
- exit: 1
```
90-pinned-check.mjs: unexpected reason "packages/core/test/PortAccess.test.ts: differs from its base text at line 121"
90-pinned-check.mjs --all-applied: unexpected reason "packages/core/test/PortAccess.test.ts: differs from its base text at line 121"
91-pinned-check.mjs: unexpected reason "packages/core/test/PortAccess.test.ts: differs from its base text at line 121"
```
- result: seen failing

### earlier-computed-unkeyed: the ledger refuses the rule edit under a paraphrased subject: the two computed rows are not keyed and read as moved
- edit: the rehearsal's rule edit (a line in AGENTS.md, a stand-in RULES entry in scripts/check-house-style.mjs) committed in the clone as chore(97-11): keep the signature row's leaf-ness a standing rule, the table's first word reworded
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/variants2/.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-earlier-checks.mjs
- exit: 1
```
96-check.mjs rule: expected exit 0, got exit 1: scripts/check-house-style.mjs has 21 RULES entries, not the base's 19 and the one new entry
96-check.mjs unchanged: expected exit 0, got exit 1: AGENTS.md adds 2 lines against phase_base, not 1
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
```
- result: seen failing

### earlier-subject: the ledger refuses a table whose move subject is paraphrased, before any run
- edit: the move row of the clone's 97-01-PLAN.md subject table reads 'the answer of a fixture judgement' where the ledger keys 'the answer a fixture judgement gives', committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd97/variants3/.planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-earlier-checks.mjs
- exit: 1
```
the subject is not in the table of 97-01-PLAN.md: refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives
```
- result: seen failing

## Plan 09

The base rows are written green on the unchanged source (`packages/core/test/LeafRowAgreement.test.ts`, 7 tests over 36 signature rows and 16
acted rows). No block stands here: they are shown failing in plan 10. Before the commit, two literals of the file were flipped by hand in the working
tree (`matched, equal, Resource, withId` from `Held` to `NoneMatching`; `Unknown, HasNotActed, Any, withId` from `Unknown` to `NotPerformed`)
and the file failed on both rows (`| port | judged "NoneMatching" | read "Held"`, `| port | judged "NotPerformed" | read "Unknown"`); the file was
restored from a copy and read green again. The devtools characterisation was not written: every outcome and skip of the gap list is pinned
already, and table three of `97-ROWS.md` cites each one.

- circular: test(97-09): pin the signature and acted rows against the port and the span a0dce5a8bd23f820c89a93289ec0a52c3fcbcd4f 244 files, no cycle

## Plan 10

The base rows of `packages/core/test/LeafRowAgreement.test.ts` and the cited Remedies rows, each seen failing on a scratch clone of the unchanged
source (the commit that holds the base rows), one token of source edited by hand in the clone before each run. A signature or acted row
loops its table, so a red reader shows in the failing text as the reader named in each mismatch line (`| port |`, `| judgement |`, `| span |`, and `| held … | span matched …` for the span comparison).
The expectation each block states is checked against the run, and where the run differs the block says what it saw.

### sig-span-role: the span's disclose ignores the signer role; only the span's own rows and the span comparison go red
- edit: in SignatureHistory.ts's disclose, signatureMatches is called with undefined in place of the leaf's signer role
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > every signature row reads as its literal outcome through the port, the fixture judgement and the span
AssertionError: matched list, signer role different, scope Resource, site withId | span | judged false | read true
```
- result: seen failing
- observed: the whole run's red rows are 3 `| span |` rows and 3 `| held … | span matched` comparison rows, all of one case (a matched list with a signer role that differs); no `| port |` and no `| judgement |` row is red. As expected.

### sig-port-role: signatureAnswerOf ignores the signer role; the port read, the judgement and the span comparison go red, the span's own rows stay green
- edit: in SignatureMatch.ts's signatureAnswerOf, signatureMatches is called with undefined in place of the signer role
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > every signature row reads as its literal outcome through the port, the fixture judgement and the span
AssertionError: matched list, signer role different, scope Resource, site withId | port | judged "NoneMatching" | read "Held"
```
- result: seen failing
- observed: 3 `| port |`, 3 `| judgement |` and 3 `| held … | span matched` rows red, all of the same case (matched list, signer role different); no `| span |` row is red. As expected.

### sig-judgement-role: the fixture judgement ignores the signer role; only the judgement rows go red
- edit: in SignatureHistory.ts's signatureAnswerFromSignatures, signatureAnswerOf is called with undefined in place of leaf.signerRole
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > every signature row reads as its literal outcome through the port, the fixture judgement and the span
AssertionError: matched list, signer role different, scope Resource, site withId | judgement | judged "NoneMatching" | read "Held"
```
- result: seen failing
- observed: 3 `| judgement |` rows red and nothing else: no `| port |`, no `| span |` and no comparison row, and one of the seven titles failed. As expected.

### sig-onfile-count: onFile is counted as length plus one; only the empty-list rows of the port read and the judgement go red (an empty list reads as none matching)
- edit: in SignatureMatch.ts's signatureAnswerOf, onFile is signatures.length + 1 in place of signatures.length
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > every signature row reads as its literal outcome through the port, the fixture judgement and the span
AssertionError: empty list, signer role absent, scope Resource, site withId | port | judged "NoneOnFile" | read "NoneMatching"
```
- result: seen failing
- observed: 9 `| port |` and 9 `| judgement |` rows red, every one an `empty list` row (read NoneMatching, wanted NoneOnFile), plus the title that pins an empty list as none on file; no `| span |` and no comparison row is red, and no non-empty list is. As expected.

### acted-unknown-arm: the acted row's Unknown arm returns the opposite outcome; the acted Unknown rows of both polarities go red
- edit: in LeafNeeds.ts's actedRow, the Unknown arm returns opposite in place of the literal Unknown
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > an acted leaf's outcome is the same through the port read, the fixture judgement and the span > every acted row reads as its literal outcome through the port and the span, and through the fixture judgement where the fixture can answer it
AssertionError: Unknown, HasActed, scope Resource, site withId | port | judged "Unknown" | read "NotPerformed"
```
- result: seen failing
- observed: 4 `| port |` rows red, the `Unknown` answer at both polarities (HasActed and HasNotActed) and both scopes at a site with an id, plus the title that pins a store that cannot say; no `| judgement |` and no `| span |` row is red (the judgement rows are the closed-world HasActed rows, and the span reads the history answer). As expected.

### acted-polarity: the HasNotActed row wants the wrong answer; the HasNotActed rows of the Acted and NotActed answers go red, the Unknown rows stay green
- edit: in LeafNeeds.ts's LEAF_VERDICTS, HasNotActed wants Acted in place of NotActed
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > an acted leaf's outcome is the same through the port read, the fixture judgement and the span > every acted row reads as its literal outcome through the port and the span, and through the fixture judgement where the fixture can answer it
AssertionError: Acted, HasNotActed, scope Resource, site withId | port | judged "Performed" | read "Held"
```
- result: seen failing
- observed: 4 `| port |` rows red, the `Acted` and `NotActed` answers of HasNotActed at both scopes (read Held where Performed was wanted and the reverse); the HasNotActed `Unknown` rows, every HasActed row, every `| judgement |` and every `| span |` row stay green. As expected.

### remedies-acted-held: Remedies' acted comparison is inverted; the literal remedy rows go red (stays silent about an edge or event the fixtures already list, offers an edge and an event keyed to the resource in the check, and the acted conformance rows)
- edit: in Remedies.ts's Acted arm, answer === "Acted" is answer !== "Acted"
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/Remedies.test.ts packages/devtools/test/model/RemedyActedConformance.test.ts packages/devtools/test/model/RemedySignatureConformance.test.ts packages/devtools/test/model/RemedyTotality.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯ Failed Tests 11 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/Remedies.test.ts > remedyEdits — what the policy asks for > tags every remedy as a strengthening, by kind
AssertionError: expected [ Array(6) ] to deeply equal [ Array(7) ]
```
- result: seen failing
- observed: 11 tests red across three files, among them the literal remedy rows named above (stays silent about an edge or event the fixtures already list, offers an edge and an event keyed to the resource in the check, offers an edge or event when the fixtures list a different one, applies each kind of remedy to the field it names, appends an event to a history that already has one, tags every remedy as a strengthening) 6 in `Remedies.test.ts`, 4 acted conformance rows (`RemedyActedConformance.test.ts`) and the throwing-resource-id row of `RemedyTotality.test.ts`; `RemedySignatureConformance.test.ts` stays green. As expected.

### remedies-signature-held: Remedies' signature matched read is inverted; the literal signature remedy rows go red (stays silent about a signature the fixtures already hold, offers the signature the policy names, offers a signature when the fixtures hold a different one)
- edit: in Remedies.ts's Signature arm, answer.matched is !answer.matched
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/Remedies.test.ts packages/devtools/test/model/RemedyActedConformance.test.ts packages/devtools/test/model/RemedySignatureConformance.test.ts packages/devtools/test/model/RemedyTotality.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 9 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/Remedies.test.ts > remedyEdits — walking the tree > offers the signature the policy names, built from its node
AssertionError: expected [] to deeply equal [ 'with signature approved on doc-1' ]
```
- result: seen failing
- observed: 9 tests red across three files: offers the signature the policy names, applies a signature remedy as the row the port answers from, stays silent about a signature the fixtures already hold, offers a signature when the fixtures hold a different one, 4 in `Remedies.test.ts`, the 4 signature conformance rows (`RemedySignatureConformance.test.ts`) and the throwing-resource-id row of `RemedyTotality.test.ts`; `RemedyActedConformance.test.ts` stays green. As expected.

### remedies-skip-reason: a refusal's skip is turned into a remedy: an Any-scope acted check with no resource id is offered a row keyed on an undefined id; the three acted conformance rows for a site without a usable resource go red, the literal skip-reason row stays green (it asks a Resource-scope leaf, which core's own refusal skips first)
- edit: in Remedies.ts's Acted arm, the guard resourceId === undefined is resourceId === null, so the NO_RESOURCE_ID refusal is never raised and a remedy row is built in its place
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/Remedies.test.ts packages/devtools/test/model/RemedyActedConformance.test.ts packages/devtools/test/model/RemedySignatureConformance.test.ts packages/devtools/test/model/RemedyTotality.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/RemedyActedConformance.test.ts > the remedy table and the fixture history port agree on every case > at a site whose resource has no id
 FAIL  |devtools| test/model/RemedyActedConformance.test.ts > the remedy table and the fixture history port agree on every case > at a site whose resource id is not a string
```
- result: seen failing
- observed: 3 tests red, all in `RemedyActedConformance.test.ts` (a site whose resource has no id, one whose id is not a string, one with no resource), each naming `remedies edits [with event approved on undefined], skipped []` where core denies. NOT as the plan expected: the cited `Remedies.test.ts` row `declines an edge or an event when the check names no resource id` stays green, because its leaf is Resource-scoped and core's own refusal skips it before the guard is reached; the guard is reached only by an `Any`-scope acted leaf, which only the conformance rows ask. The edit is one token (`undefined` to `null`), not the empty remedy the plan named, because no one-token edit returns no remedy without also changing the shape of the arm.

## Plan 11

The `signature-row-leaf` rule of `scripts/check-house-style.mjs`, each refused form seen failing on a scratch clone of the rule's own commit, one edit made by hand in the clone before each run. The base clone stays unedited and each variant is a clone of it, so no variant carries another's edit. The command of each is the house-style gate; the madge-blind block also records `pnpm circular` run in the same clone.

### rule-leneeds-import: a forward import of LeafNeeds.ts makes the leaf a dependent and the house-style gate refuses it
- edit: an import of LEAF_NEEDS from ./LeafNeeds.ts added as the first line of SignatureMatch.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/core/src/SignatureMatch.ts:1  [signature-row-leaf] SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.
    import { LEAF_NEEDS } from "./LeafNeeds.ts";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing
- observed: `pnpm circular` run in a clone carrying the same edit is red as well (`core/src/LeafNeeds.ts > core/src/SignatureHistory.ts > core/src/SignatureMatch.ts`), because `LeafNeeds.ts` already reaches `SignatureMatch.ts` through `SignatureHistory.ts`; NOT as the plan expected for this import. The import that shows madge blind is the `DecisionHistory.ts` one of `rule-madge-blind`.

### rule-port-import: a type import of a port module is refused, because the allow-list names only Policy.ts and Signature.ts
- edit: an import type of SignatureHistoryShape from ./SignatureHistory.ts added as the first line of SignatureMatch.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/core/src/SignatureMatch.ts:1  [signature-row-leaf] SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.
    import type { SignatureHistoryShape } from "./SignatureHistory.ts";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### rule-dynamic-import: a dynamic import of a port module is refused
- edit: const loaded = import("./PortAccess.ts"); added as the first line of SignatureMatch.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/core/src/SignatureMatch.ts:1  [signature-row-leaf] SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.
    const loaded = import("./PortAccess.ts");
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### rule-value-import: a value import from Policy.ts is refused: only import type is allowed
- edit: import { isLeaf } from ./Policy.ts added as the first line of SignatureMatch.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/core/src/SignatureMatch.ts:1  [signature-row-leaf] SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.
    import { isLeaf } from "./Policy.ts";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### rule-multiline-import: a multi-line type import is refused because its closing line is not the one-line allowance
- edit: a two-line import type { Policy, } from ./Policy.ts added as the first lines of SignatureMatch.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/core/src/SignatureMatch.ts:3  [signature-row-leaf] SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.
    } from "./Policy.ts";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### rule-empty-files: an emptied files list gates nothing, and the file-list loop and the self-test pin refuse it
- edit: the signature-row-leaf entry's files list emptied in the clone's check-house-style.mjs
- command: node scripts/check-house-style.mjs
- exit: 1
```
signature-row-leaf  [rule-file-missing] a rule's file list is empty, so it gates nothing; list a file or delete the list.
[signature-row-leaf-self-test] the rule is not raw, or does not list exactly SignatureMatch.ts.
2 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### rule-madge-blind: a forward import of a port module closes no loop, so pnpm circular stays green while the house-style gate refuses it
- edit: an import of DecisionHistory from ./DecisionHistory.ts added as the first line of SignatureMatch.ts; pnpm circular run in the same clone first
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/core/src/SignatureMatch.ts:1  [signature-row-leaf] SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.
    import { DecisionHistory } from "./DecisionHistory.ts";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing
- observed: `pnpm circular` in the same clone, run before the gate: `Processed 244 files`, `No circular dependency found!`, exit 0 (the madge verdict is clean) while the gate above is red with `[signature-row-leaf]` on the planted line, so madge alone would let the leaf become a dependent. The plan named the `./LeafNeeds.ts` import for this block; that import closes a loop on the unchanged tree (see `rule-leneeds-import`), so the block uses `./DecisionHistory.ts`, which reaches no module that imports `SignatureMatch.ts`.

## Plan 12

The move, `refactor(97-12)!`, one commit. Nothing was committed before it, and each stage's read of the working tree was green before the next stage began:

| Stage | Read | Result |
| ----- | ---- | ------ |
| 1. core sources, then `Remedies.ts` | `pnpm exec tsc -b packages/devtools/tsconfig.src.json`, the agreement file (7 tests), `node scripts/check-house-style.mjs`, `pnpm circular` | green (244 files, no cycle) |
| 2. core tests | `pnpm typecheck`, `pnpm exec vitest run --project core` (90 files, 2883 tests), `node scripts/run-tstyche.mjs` (87 files, both passes) | green |
| 3. devtools | `pnpm exec vitest run --project devtools` (115 files, 2124 tests), no devtools test edited | green |
| 4. overview, gate 13, gate 14 | `pnpm build`, `node scripts/check-api-surface.mjs` (946), `node scripts/spec-revise.mjs --check`, `pnpm spec:package` | green |
| 5. ledger, then the whole tree | `97-check.mjs rows`, then typecheck, vitest core and devtools (205 files, 5007 tests), tstyche, house-style, `pnpm spec:examples` (122 blocks compile), `shape`, `net-held`, `base-pins-held`, `scan-ids`, `scan-forbidden` | green |

The surface compare after the move prints exactly the nine delta lines (see the proof block of the move in `97-COMMITS.md`). The one finding of the move that no judge named: a
`LEAF_VERDICTS` initialised with `satisfies LeafVerdicts` infers the acted rows' private interface and declaration emit refuses it (TS4023), so the table is annotated `LeafVerdicts`.

- circular: refactor(97-12)!: the signature and acted rows are the answer a fixture judgement gives d13fe2fff91e8a94544c4e5bf5f56ec5021d3a3c 244 files, no cycle

## Plan 13

The rows after the move, each seen failing on a scratch clone of the committed move (`docs(97-12): record the move's proof` is an ancestor of the commit cloned), one token of source edited by hand in the clone before each run. After the move the walk and the fixture judgement read one row, so a wrong row leaves them agreeing and only a literal table or the span says so. A signature or acted row loops its table, so a red reader shows in the failing text as the reader named in each mismatch line (`| port |`, `| judgement |`, `| span |`, and `| held … | span matched …` for the span comparison). The expectation each block states is checked against the run, and where the run differs the block says what it saw.

### row-ignores-role: the shared row ignores the signer role; the whole agreement file
- edit: in SignatureMatch.ts's signatureOutcomeOf, signatureMatches is called with undefined in place of leaf.signerRole
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > every signature row reads as its literal outcome through the port, the fixture judgement and the span
AssertionError: matched list, signer role different, scope Resource, site withId | port | judged "NoneMatching" | read "Held"
```
- result: seen failing
- observed: two of the seven titles failed: the literal-table title (3 `| port |`, 3 `| judgement |` rows, each a matched list with a signer role that differs, scope Any and Resource, read `Held` where `NoneMatching` is the literal) and the span comparison title (3 `| held true | span matched false` rows); no `| span |` row is red, and the other five titles stay green. The port read and the fixture judgement both read `Held` for those rows, so they agree with each other and with the shared row, and neither agreement check could see it: only the literal table and the span did. As expected.

### row-ignores-role-literals: the shared row ignores the signer role; only the literal-table title of the port read and the fixture judgement
- edit: in SignatureMatch.ts's signatureOutcomeOf, signatureMatches is called with undefined in place of leaf.signerRole (the same edit as row-ignores-role)
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts -t every signature row reads as its literal outcome through the port
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > every signature row reads as its literal outcome through the port, the fixture judgement and the span
AssertionError: matched list, signer role different, scope Resource, site withId | port | judged "NoneMatching" | read "Held"
```
- result: seen failing
- observed: one title selected, one failed (6 skipped); the failing text holds 3 `| port |` and 3 `| judgement |` rows (matched list, signer role different) and no `| span |` row and no span comparison row. The same selection on the unedited move is the green literal-table title of plan 09. As expected: the span's own rows (inside this title, no title selects them alone) read the match with the signer role and stay green, which is "only the span differs" made visible. The two other titles that read the literal tables (an empty list and a site with no id, both with the signer role absent) were run in the same clone with `-t` and passed (2 passed, 5 skipped).

### row-ignores-role-span: the shared row ignores the signer role; only the span comparison title
- edit: in SignatureMatch.ts's signatureOutcomeOf, signatureMatches is called with undefined in place of leaf.signerRole (the same edit as row-ignores-role)
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts -t the span says matched exactly when the signature row holds
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > the span says matched exactly when the signature row holds
AssertionError: matched list, signer role different, scope Resource, site withId | held true | span matched false
```
- result: seen failing
- observed: one title selected, one failed (6 skipped); the failing text holds 3 `| held true | span matched false` rows and no `| port |`, `| judgement |` or `| span |` row. The span still reads the match with the signer role and the row no longer does, so the comparison between the row and the span is red by itself, with the literal table not selected. As expected.

### row-swaps-none: the two denial outcomes of the shared row are swapped: an empty list reads none matching, an unmatched one none on file
- edit: in SignatureMatch.ts's signatureOutcomeOf, the two denial arms swapped: signatures.length === 0 gives NoneMatching and the rest NoneOnFile
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > a signature leaf's outcome is the same through the port read, the fixture judgement and the span > every signature row reads as its literal outcome through the port, the fixture judgement and the span
AssertionError: matched list, signer role different, scope Resource, site withId | port | judged "NoneMatching" | read "NoneOnFile"
```
- result: seen failing
- observed: two of the seven titles failed: the literal-table title (21 `| port |` and 21 `| judgement |` rows: all 9 empty-list rows, all 9 unmatched-list rows and the 3 matched-list rows whose signer role differs, every one a denial read as the other denial) and the title that says an empty list is none on file and an unmatched one none matching; no `| span |` and no span comparison row is red, because a swap of the two denials leaves every held and every not held answer as it was. The held rows stay green. As expected.

### is-held-unknown: isHeld reads an acted Unknown as held
- edit: in LeafNeeds.ts's isHeld, the body is outcome === "Held" || outcome === "Unknown" in place of outcome === "Held"
- command: pnpm exec vitest run --project core packages/core/test/LeafNeeds.test.ts packages/core/test/DecisionHistory.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafNeeds.test.ts > LEAF_VERDICTS > isHeld is true for Held only, and agrees with holds over the five verdicts
AssertionError: Unknown: expected true to equal false
```
- result: seen failing
- observed: the two files named red on exactly one title, `LeafNeeds.test.ts > LEAF_VERDICTS > isHeld is true for Held only, and agrees with holds over the five verdicts` (1 failed, 44 passed); `DecisionHistory.test.ts` stays green, so the plan's expectation that acted rows red in that file does not hold: that file does not call `isHeld`, and the acted rows that deny under `Unknown` are read through the walk. The same clone run over the whole core project (`pnpm exec vitest run --project core`, exit 1) failed 18 tests in 6 files (84 files passed): `Evaluate.test.ts` (decision history: an unwired port seals every wall, both polarities deny under an unwired port, hasNotActed is not not(hasActed); leaf policies: the Unknown relationship answers), `LeafMatrix.test.ts` (evaluate in every cell, toPredicate action absence), `LeafNeeds.test.ts` (the isHeld title), `LeafVerdict.test.ts` (HasActed and HasNotActed at scope Any and Resource, the fold at scope Any, HasRelationship), `PortRemote.test.ts` and `Ports.test.ts` (HasActed and HasNotActed deny via DecisionHistoryUnknown). So an acted `Unknown` read as held is caught by the walk-level tests, not by the agreement file (which compares outcomes and never reads `isHeld`) and not by `DecisionHistory.test.ts`.

### rule-leneeds-after-move: the leaf imports LeafNeeds.ts after the move and the standing house-style rule refuses it
- edit: an import of LEAF_NEEDS from ./LeafNeeds.ts added as the first line of SignatureMatch.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/core/src/SignatureMatch.ts:1  [signature-row-leaf] SignatureMatch.ts is a leaf that imports only types from Policy.ts and Signature.ts, each as a single-line `import type`. A port module or LeafNeeds.ts imported here passes `pnpm circular` and still ends the leaf.
    import { LEAF_NEEDS } from "./LeafNeeds.ts";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing
- observed: one violation, `[signature-row-leaf]` on line 1 of `SignatureMatch.ts`, naming the import. `pnpm circular` in the same clone is red as well (`core/src/LeafNeeds.ts > core/src/SignatureMatch.ts`): since the move `LeafNeeds.ts` imports the leaf directly, so the one import that plan 11 found madge red on through `SignatureHistory.ts` is now a two-module loop. Both gates refuse it, each by its own reading.

### shape-leneeds-after-move: the leaf imports LeafNeeds.ts after the move and the shape judge refuses the import clause
- edit: an import of LEAF_NEEDS from ./LeafNeeds.ts added as the first line of SignatureMatch.ts (the same edit as rule-leneeds-after-move)
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs shape
- exit: 1
```
SignatureMatch.ts has an import that is not type-only: ./LeafNeeds.ts
```
- result: seen failing
- observed: the judge names the module and the clause (`SignatureMatch.ts has an import that is not type-only: ./LeafNeeds.ts`), and nothing else is red in the judge's output. The rule and the judge are separate code (`scripts/check-house-style.mjs` and `97-check.mjs shape`), so one edit shows each refusing it on its own. As expected.

### remedies-held-literal: Remedies compares the signature outcome with the Held literal again instead of reading isHeld
- edit: in the Signature arm of Remedies.ts, isHeld(outcome) replaced by outcome === "Held"
- command: node .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-check.mjs shape
- exit: 1
```
Remedies.ts calls isHeld 2 times, not three
Remedies.ts compares with "Held" by hand
```
- result: seen failing
- observed: the judge reports two lines, `Remedies.ts calls isHeld 2 times, not three` and `Remedies.ts compares with "Held" by hand`. The edit changes no behaviour (`outcome === "Held"` is what `isHeld` says), so the Remedies tests stay green in the same clone (`Remedies.test.ts` and `RemedySignatureConformance.test.ts`: 2 files, 86 tests passed): only the shape judge sees this variant, which is its job. As expected.

### acted-polarity-swap: the acted rows swap polarity: HasActed wants NotActed and HasNotActed wants Acted
- edit: in ACTED_ROWS of DecisionHistory.ts, HasActed is actedRow("NotActed", "Performed") and HasNotActed is actedRow("Acted", "NotPerformed")
- command: pnpm exec vitest run --project core packages/core/test/LeafRowAgreement.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/LeafRowAgreement.test.ts > an acted leaf's outcome is the same through the port read, the fixture judgement and the span > every acted row reads as its literal outcome through the port and the span, and through the fixture judgement where the fixture can answer it
AssertionError: Acted, HasActed, scope Resource, site withId | port | judged "Held" | read "Performed"
```
- result: seen failing
- observed: one of the seven titles failed, the acted literal-table title (`every acted row reads as its literal outcome through the port and the span, and through the fixture judgement where the fixture can answer it`; 6 passed): 8 `| port |` rows (an `Acted` and a `NotActed` answer, both polarities, scope Any and Resource, each read as the other polarity's outcome, `Held` where `Performed` or `NotPerformed` is the literal) and 4 `| judgement |` rows (the `HasActed` ones: the judgement has no `HasNotActed` row); no `| span |` row is red, and no `Unknown` row and no site-without-id row is, because a polarity swap moves only the two answers a store can give. The walk and the fixture judgement still agree with each other. As expected.

### acted-polarity-swap-types: the acted rows swap polarity and the compiler refuses the narrow overload
- edit: in ACTED_ROWS of DecisionHistory.ts, HasActed is actedRow("NotActed", "Performed") and HasNotActed is actedRow("Acted", "NotPerformed") (the same edit as acted-polarity-swap)
- command: pnpm exec tsc -b packages/devtools/tsconfig.src.json
- exit: 2
```
packages/core/src/DecisionHistory.ts(439,3): error TS2375: Type 'Result<"Held" | "Performed", DecisionHistoryUnavailable | MissingResourceId>' is not assignable to type 'Result<"Held" | "NotPerformed", DecisionHistoryUnavailable | MissingResourceId>' with 'exactOptionalPropertyTypes: true'. Consider adding 'undefined' to the types of the target's properties.
  Type 'Failure<"Held" | "Performed", DecisionHistoryUnavailable | MissingResourceId>' is not assignable to type 'Result<"Held" | "NotPerformed", DecisionHistoryUnavailable | MissingResourceId>' with 'exactOptionalPropertyTypes: true'. Consider adding 'undefined' to the types of the target's properties.
    Type 'Failure<"Held" | "Performed", DecisionHistoryUnavailable | MissingResourceId>' is not assignable to type 'Failure<"Held" | "NotPerformed", DecisionHistoryUnavailable | MissingResourceId>' with 'exactOptionalPropertyTypes: true'. Consider adding 'undefined' to the types of the target's properties.
```
- result: seen failing
- observed: the compiler is red on `packages/core/src/DecisionHistory.ts(439,3): error TS2375`, and no other file: the narrow overload now returns `"Held" | "Performed"` for `HasActed`, so `actedOutcomeFromEvents`' declared `Result<"Held" | "NotPerformed", …>` no longer holds (`Type '"Performed"' is not assignable to type '"Held" | "NotPerformed"'`). The row's polarity is stated twice (the row, and the return type of the function that reads it), so a swap fails the build as well as the literal table. As expected.

## Plan 17

The open mutants of the close, each applied to a scratch clone of the commit the close was measured at (with the new test copied in) and seen failing there.

### kill-1: the signature port's service id mutates to the empty string and its pin fails
- edit: in SignatureHistory.ts the service id passed to Context.Service, "qadi/SignatureHistory", is replaced by the empty string (the Stryker StringLiteral mutant of that line)
- command: pnpm exec vitest run --project core packages/core/test/SignatureHistory.id.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/SignatureHistory.id.test.ts > SignatureHistory service id > is qadi/SignatureHistory
AssertionError: expected '' to equal 'qadi/SignatureHistory'
```
- result: seen failing

### kill-2: the acted port's service id mutates to the empty string and its pin fails
- edit: in DecisionHistory.ts the service id passed to Context.Service, "qadi/DecisionHistory", is replaced by the empty string (the Stryker StringLiteral mutant of that line)
- command: pnpm exec vitest run --project core packages/core/test/DecisionHistory.id.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |core| test/DecisionHistory.id.test.ts > DecisionHistory service id > is qadi/DecisionHistory
AssertionError: expected '' to equal 'qadi/DecisionHistory'
```
- result: seen failing

- circular: test(97-17): kill the open mutants of the row files c5ab470e02503ab4c43f637d23910be618853e1c 244 files, no cycle

- circular: fix(97): pin the verdict table's type exactly, not only as assignable 327158403a84e7adcb9be1c25d93fcb7c365bfb0 244 files, no cycle

- circular: fix(97): the leaf-needs and scoped-leaf headers state the import shape as it is 980e23764e23c2bd45c9ec57b0a77db2f2ffccde 244 files, no cycle

- circular: fix(97): reflow the Remedies doc paragraph that left a short line 9aa06187be4e8401cb97fdb92e553b8346c77760 244 files, no cycle
