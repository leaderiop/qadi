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

## Plan 05

The shared modes of the phase check, each seen failing once on a scratch clone of the commit that holds the base rows, with the run
rooted at the clone and its evidence written to the main tree. The two blocks `variant` and `seen-failing` show a refusal of the
check itself, so the failing text is the refusal and not a test.

### base: the base mode refuses a phase_base that is not an ancestor of HEAD
- edit: the clone's 96-mutation-base.json phase_base points at the tip of arch-wave-16, which is not an ancestor of HEAD
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs base
- exit: 1
```
phase_base does not descend from 62ac160b
phase_base is not an ancestor of HEAD
.changeset/audit-cycle-dodge-files-folded.md differs between 62ac160b and phase_base outside .planning
```
- result: seen failing

### commit: the commit mode refuses a subject that no commit since phase_base has
- edit: none: the clone holds no commit with the subject
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs commit docs(96-05): no such subject .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-ROWS.md
- exit: 1
```
docs(96-05): no such subject is not a subject of the phase table
```
- result: seen failing

### unchanged: the unchanged mode refuses an untouched source file that differs from phase_base
- edit: one character of a comment on line 3 of packages/react/src/QadiAtoms.ts, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs unchanged
- exit: 1
```
packages/react/src/QadiAtoms.ts differs from phase_base
```
- result: seen failing

### trailers: the trailers mode refuses a commit whose message has no trailer
- edit: a commit in the clone whose message ends with no Co-Authored-By line
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs trailers
- exit: 1
```
fbd184c6 docs(96-05): a commit with no trailer: the message has 0 Co-Authored-By lines, not one
```
- result: seen failing

### stray: the stray mode refuses a commit whose subject no table row names
- edit: a commit in the clone with an unknown subject that touches the rows ledger
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs stray
- exit: 1
```
73ca3560 docs(96-05): an unlisted change touches .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-ROWS.md and has no explanation: its subject is no row of the phase table; it touches .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-ROWS.md, a judge or ledger, so it is no metadata commit; a review fix may touch no judge or ledger; no STRAY_EXPLAINED entry names its sha
```
- result: seen failing

### scan-ids: the scan-ids mode refuses a decision number in an added source comment
- edit: a source comment naming a decision number added to packages/react/src/QadiAtoms.ts, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs scan-ids
- exit: 1
```
packages/react/src/QadiAtoms.ts:345 names a decision number: // D-12 names a decision
```
- result: seen failing

### scan-forbidden: the scan-forbidden mode refuses an as cast in an added source line
- edit: a line with a cast to number added to packages/react/src/QadiAtoms.ts, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs scan-forbidden
- exit: 1
```
packages/react/src/QadiAtoms.ts:345 uses an as cast: export const planted = (y: unknown) => y as number;
```
- result: seen failing

### circular: the circular mode refuses a commit that touches packages with no madge line
- edit: a comment added to packages/react/src/QadiAtoms.ts, committed in the clone, with no madge line in the evidence file
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs circular
- exit: 1
```
the evidence holds 0 - circular: lines for 2359625a refactor(96-05): touch a source comment, not one
```
- result: seen failing

### evidence: the evidence mode refuses a token that has no block under the plan heading
- edit: none: the evidence file holds no block named nosuchtoken
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs evidence --plan 05 nosuchtoken
- exit: 1
```
the evidence holds no ### nosuchtoken: block reading seen failing under ## Plan 05
```
- result: seen failing

### scratch-clean: the scratch-clean check refuses while a scratch directory exists
- edit: none: the shared scratch directory still holds the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs scratch-clean --check
- exit: 1
```
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96 still exists
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96 still has shared
```
- result: seen failing

### variant: the variant mode refuses a command that exits 0 and writes nothing (a refusal of the check, recorded by hand)
- edit: none: the command is `node -e ""`, which passes
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind96-check.mjs variant --plan 05 --label variant --what "x" --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo --edit "none" -- node -e ""
- exit: 1
```
the command passed: a run that passed is not evidence, and nothing is recorded
```
- result: seen failing

### seen-failing: the seen-failing mode refuses a named title that passes on the clone (a refusal of the check, recorded by hand)
- edit: none: the title `registers on mount` of `packages/react/test/GateWriter.test.tsx` is green on the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind96-check.mjs seen-failing --clone /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/repo -t "registers on mount" -- packages/react/test/GateWriter.test.tsx
- exit: 1
```
the run exited 0: nothing failed
no failed test matches "registers on mount"
```
- result: seen failing

## Plan 06

The phase modes of the phase check, each seen failing once on a scratch clone of the commit that adds the late modes, with the run
rooted at the clone and its evidence written to the main tree. The `shape` blocks and the modes that wait for the phase's own commits
(`barrel`, `stryker`, `changesets`, `rule`, `records`, `close`) are read on a clone of the unchanged tree where the phase has not
yet happened; the others are read on a clone that plants one violation by a commit of its own. A mode that has two planted
violations holds two blocks under its token.

### shape: the shape mode at the facts stage refuses the unchanged tree, where the record is not in GateWriter.ts
- edit: none: the clone holds the unchanged gate files, so the per-kind record is still in useGate.ts
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage facts
- exit: 1
```
packages/react/src/GateWriter.ts declares no interface KindFacts
packages/react/src/GateWriter.ts declares no KIND_FACTS
KIND_FACTS is declared in packages/react/src/useGate.ts in packages/react/src, not once in packages/react/src/GateWriter.ts
```
- result: seen failing

### shape-derived: the shape mode at the derived stage refuses the unchanged tree, where the record is not in GateWriter.ts and GateIdentity still has wraps
- edit: none: the clone holds the unchanged gate files, so the identity still carries wraps
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage derived
- exit: 1
```
packages/react/src/GateWriter.ts declares no interface KindFacts
packages/react/src/GateWriter.ts declares no KIND_FACTS
KIND_FACTS is declared in packages/react/src/useGate.ts in packages/react/src, not once in packages/react/src/GateWriter.ts
```
- result: seen failing

### shape-derived: the shape mode at the derived stage names the identity that still carries wraps (the lines of its failing text that name wraps)
- edit: none: the clone holds the unchanged gate files; the failing text is filtered to the lines naming wraps, and the exit code is the mode's
- command: bash -c set -o pipefail; node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage derived 2>&1 | /usr/bin/grep -E 'wraps'
- exit: 1
```
sameIdentity compares kind, atom, wraps, marker, not kind, atom and marker
GateIdentity holds kind, atom, wraps, policy, resource, marker, not kind, atom, policy, resource, marker
packages/react/src/GateWriter.ts:323 reads a wraps property of something that is not the record
```
- result: seen failing

### net-held: the net-held mode refuses a net test file that differs from phase_base by one character
- edit: a trailing space added to the first line of packages/react/test/GateRegistry.test.tsx, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs net-held
- exit: 1
```
packages/react/test/GateRegistry.test.tsx differs from phase_base (M)
```
- result: seen failing

### base-pins-held: the base-pins-held mode refuses a base pin edited by a later commit
- edit: the two kind-change pins added by a commit with the base rows' subject, then one character of the second changed by a second commit, in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs base-pins-held
- exit: 1
```
the pin "re-registers when the kind changes from Can to useCan, updating its sibling" differs from its text at its birth commit
```
- result: seen failing

### base-pins-held: the base-pins-held mode refuses a base pin that names wraps
- edit: the two kind-change pins added by a commit with the base rows' subject, the first naming wraps, in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs base-pins-held
- exit: 1
```
the pin "re-registers when the kind changes from useCan to Can, updating its sibling" names wraps
```
- result: seen failing

### literals: the literals mode refuses a test that never names the record and now does
- edit: a comment line naming KIND_FACTS appended to packages/react/test/GateWriter.test.tsx, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs literals
- exit: 1
```
packages/react/test/GateWriter.test.tsx:160 names KIND_FACTS
```
- result: seen failing

### comments: the comments mode at the derived stage refuses a comment line saying wrapping identity
- edit: a comment line reading wrapping identity appended to packages/react/src/GateWriter.ts, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs comments --stage derived
- exit: 1
```
packages/react/src/GateWriter.ts:388 says identity.wraps, which a commit of the phase removes
packages/react/src/GateWriter.ts:428 says wrapping identity, which a commit of the phase removes
packages/react/test/GateWriter.reconcile.test.ts:132 says wrapping identity, which a commit of the phase removes
```
- result: seen failing

### rows: the rows mode refuses a ledger that lost the row of a base title
- edit: the row of GateWriter.test.tsx registers on mount deleted from the clone's 96-ROWS.md, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs rows
- exit: 1
```
.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-ROWS.md has 0 rows for the base title of GateWriter.test.tsx: registers on mount
```
- result: seen failing

### rows: the rows mode refuses a deleted fate that gives no reason
- edit: the fate of GateWriter.test.tsx registers on mount set to deleted with an empty reason in the clone's 96-ROWS.md, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs rows
- exit: 1
```
the row of GateWriter.test.tsx: registers on mount says deleted and gives no reason
```
- result: seen failing

### proof: the proof mode refuses a code commit of the table that has no block in the proof record
- edit: an empty commit with the subject of the rule row, a code row, added in the clone; the proof record holds no block for it
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs proof
- exit: 1
```
.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-COMMITS.md holds 0 blocks for d0616c70 chore(96-11): make the write side's React-free claim a standing rule, not one
```
- result: seen failing

### proof: the proof mode refuses a block for a commit outside the table that touches packages
- edit: a commit outside the table touching packages/react/src/QadiAtoms.ts, given a block of seven steps in a proof record committed in the clone, which has its own arch-wave-16 branch and no main-tree override
- command: env -u QD96_MAIN_TREE node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs proof
- exit: 1
```
.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-COMMITS.md has a block for fix(96-99): a planted review fix touching packages, which is no code commit of the phase table
```
- result: seen failing

### barrel: the barrel mode refuses a root index that is no longer the base's
- edit: KIND_FACTS added to the GateWriter.ts value group of the clone's packages/react/src/index.ts, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs barrel
- exit: 1
```
packages/react/src/index.ts differs from phase_base
```
- result: seen failing

### stryker: the stryker mode refuses a mutate list that names the write side's file
- edit: packages/react/src/GateWriter.ts added to the mutate list of the clone's stryker.react.mjs, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs stryker
- exit: 1
```
stryker.react.mjs differs from phase_base
the mutate list of stryker.react.mjs selects packages/react/src/GateWriter.ts: the committed gate does not measure the gate files
```
- result: seen failing

### changesets: the changesets mode refuses a tree with no phase changeset
- edit: none; the unchanged tree holds no changeset for the phase
- command: node .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs changesets
- exit: 1
```
0 changesets are added since phase_base, not one
```
- result: seen failing

### changesets: the changesets mode refuses a changeset that is minor
- edit: the phase changeset added to the clone with the bump minor, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs changesets
- exit: 1
```
.changeset/react-gate-kind-facts-beside-gate-kind.md front matter is not exactly "@qadi/react": patch
```
- result: seen failing

### rule: the rule mode refuses a house-style script with no standing rule
- edit: none; the unchanged tree has no react-free-write-side entry, no file-missing check and no sentence
- command: node .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs rule
- exit: 1
```
scripts/check-house-style.mjs has 0 RULES entries with the id react-free-write-side, not one
scripts/check-house-style.mjs has 19 RULES entries, not the base's 19 and the one new entry
scripts/check-house-style.mjs holds no [rule-file-missing] check: a loop over every RULES[].files entry that fails when a listed file is absent
```
- result: seen failing

### records: the records mode refuses a behavior heading whose id the phase did not reserve
- edit: a BEH-QD-815 heading appended to the clone's spec/behaviors/09-react.md, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs records
- exit: 1
```
spec/behaviors/09-react.md:1381 defines BEH-QD-815, which is not a reserved id
```
- result: seen failing

### records: the records mode refuses an ADR-QD-209 note on ADR-QD-186 that ADR-QD-209 does not list as amended
- edit: a dated ADR-QD-209 note appended to the clone's ADR-QD-186, with no amends entry in the clone's ADR-QD-209, committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/shared/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs records
- exit: 1
```
spec/decisions/186-gate-registration-is-one-keyed-reconcile.md:167 holds a dated note and spec/decisions/186-gate-registration-is-one-keyed-reconcile.md was not revised since phase_base
the ADR-QD-186 entry of spec/decisions/index.yaml does not end with ; amended <date> (ADR-QD-209: …)
```
- result: seen failing

### close: the close mode refuses a tree that lacks the table's commits
- edit: none; the unchanged tree has no commit of the later plans' table rows
- command: node .planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs close
- exit: 1
```
close: 20 required table commits have no commit since phase_base, the first is docs(96-06): record the phase check's phase modes seen failing
  docs(96-06): record the phase check's phase modes seen failing
  chore(96-07): add the earlier-phase checks
```
- result: seen failing

## Plan 08

The earlier-phase ledger (`96-earlier-checks.mjs`) seen failing three ways, each on a scratch clone of the commit that holds the
corrected ledger, with its own local `arch-wave-16` branch and the run rooted at the clone. The planted commits of the rehearsal
that came first, and the lines they moved, are in `96-08-SUMMARY.md`.

### earlier-fixed-row: the ledger refuses a held file of an earlier check edited under another subject
- edit: one character removed from the comment on line 54 of packages/react/test/GateRegistry.test.tsx, committed in the clone as test(96-99): an unrelated edit of a held comment
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/variant/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-earlier-checks.mjs
- exit: 1
```
91-pinned-check.mjs: unexpected reason "packages/react/test/GateRegistry.test.tsx: changed by d333c347e9 "test(96-99): an unrelated edit of a held comment", and phase 86's pinned check holds it (only "refactor(91-11): fold the gate registry constructor into the gate writer" may)"
91-pinned-check.mjs --all-applied: unexpected reason "packages/react/test/GateRegistry.test.tsx: changed by d333c347e9 "test(96-99): an unrelated edit of a held comment", and phase 86's pinned check holds it (only "refactor(91-11): fold the gate registry constructor into the gate writer" may)"
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
```
- result: seen failing

### earlier-computed-unkeyed: the ledger refuses the derivation edit under a paraphrased subject: the three computed rows are not keyed
- edit: the derivation's edit of the three test files (the wraps lines removed) committed in the clone as refactor(96-14): derive the wrap fact of a gate from its kind, the table's subject reworded
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/variant/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-earlier-checks.mjs
- exit: 1
```
86-pinned-check.mjs: unexpected reason "packages/react/test/GateWriter.reconcile.tst.ts is reported as M against its base, not unchanged"
91-pinned-check.mjs: unexpected reason "packages/react/test/GateWriter.reconcile.tst.ts: differs from its base text at line 63"
91-pinned-check.mjs: unexpected reason "packages/react/test/GateWriter.reconcile.test.ts: changed by 06d5cc7569 "refactor(96-14): derive the wrap fact of a gate from its kind", and phase 86's pinned check holds it (only "refactor(91-11): fold the gate registry constructor into the gate writer" may)"
```
- result: seen failing

### earlier-subject: the ledger refuses a table whose derivation subject is paraphrased, before any run
- edit: the derivation row of the clone's 96-01-PLAN.md subject table reads 'from the kind' where the ledger keys 'from its kind', committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/variant/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-earlier-checks.mjs
- exit: 1
```
the subject is not in the table of 96-01-PLAN.md: refactor(96-14): derive a gate's wrap fact from its kind
```
- result: seen failing

## Plan 09

- circular: test(96-09): pin that a changed kind re-registers across the wrap fact 3e3308db129b2d98fec3b0718b0d9aba87a64ed4 244 files, no cycle

## Plan 10

The two base rows of plan 09 and the existing kind entry, each seen failing under the variants that edit `sameIdentity` in a scratch clone of the base-rows commit, with the run rooted at the clone and the evidence written to the main tree.

### V1: the kind term of sameIdentity dropped: both kind-change rows and the existing kind entry turn red
- edit: sameIdentity compares atom, wraps and marker only
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: unregistering > re-registers when only atom, kind, wraps or marker changed, updating its sibling
AssertionError: kind: expected [ [ 'update', 'a', 'Pending' ], …(1) ] to deeply equal [ [ 'unregister', 'a' ], …(2) ]
```
- result: seen failing
- red (3 of the 19 titles of the file, from the `seen-failing` run of the same clone, so the three lines above are only the first lines of the run):
  - reconcile: unregistering > re-registers when the kind changes from useCan to Can, updating its sibling
  - reconcile: unregistering > re-registers when the kind changes from Can to useCan, updating its sibling
  - reconcile: unregistering > re-registers when only atom, kind, wraps or marker changed, updating its sibling
- green (the other 16 titles): every row of the registering, the element and the keeping and updating groups, and in the unregistering group `on a real registry a changed identity keeps its id and reports no collision`, `calls each live update or unregister in order, then each registration`, `unregisters a dropped id and registers nothing` and `unregisters everything for an empty wanted map`.
- reach: the existing kind entry sits inside the one table `it` with the `atom`, `wraps` and `marker` entries, so that `it` turns red for `kind` alone and the other three entries are not credited with it; both new rows are red because the default identity's wrap field is false on both sides, so the wrap term cannot make up for the dropped kind term.

### V2: the kind term replaced by the wrap fact: both kind-change rows and the existing kind entry turn red
- edit: the kind term replaced by the wrap fact; on the base the wrap term already exists, so this is the same text as V1
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: unregistering > re-registers when only atom, kind, wraps or marker changed, updating its sibling
AssertionError: kind: expected [ [ 'update', 'a', 'Pending' ], …(1) ] to deeply equal [ [ 'unregister', 'a' ], …(2) ]
```
- result: seen failing
- red (3 of the 19 titles of the file, from the `seen-failing` run of the same clone, so the three lines above are only the first lines of the run):
  - reconcile: unregistering > re-registers when the kind changes from useCan to Can, updating its sibling
  - reconcile: unregistering > re-registers when the kind changes from Can to useCan, updating its sibling
  - reconcile: unregistering > re-registers when only atom, kind, wraps or marker changed, updating its sibling
- green (the other 16 titles): every row of the registering, the element and the keeping and updating groups, and in the unregistering group `on a real registry a changed identity keeps its id and reports no collision`, `calls each live update or unregister in order, then each registration`, `unregisters a dropped id and registers nothing` and `unregisters everything for an empty wanted map`.
- reach: the existing kind entry sits inside the one table `it` with the `atom`, `wraps` and `marker` entries, so that `it` turns red for `kind` alone and the other three entries are not credited with it; both new rows are red because the default identity's wrap field is false on both sides, so the wrap term cannot make up for the dropped kind term.
- coincides with V1: on the base the wrap term already exists in `sameIdentity`, so replacing the kind term by the wrap fact is the same edit text as dropping it; after the move the two differ and the later plan records them apart.

## Plan 11

- circular: chore(96-11): make the write side's React-free claim a standing rule 7dde3b088e3ec5f59e35a3581d757de4bc975907 244 files, no cycle

### import-type: the standing rule refuses a type-only import from react in the write side
- edit: a line `import type { RefObject } from "react";` added after the DeveloperSignals import of GateWriter.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/react/src/GateWriter.ts:30  [react-free-write-side] The gate write side is the React-free leaf below the atom set (ADR-QD-140): GateWriter.ts imports nothing from react, react-dom or @effect/atom-react. React-aware code belongs in useGate.ts or a component module.
    import type { RefObject } from "react";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### multi-line: the standing rule refuses a multi-line import from react in the write side
- edit: three lines added after the DeveloperSignals import of GateWriter.ts: `import {`, `  useRef,`, `} from "react";`
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/react/src/GateWriter.ts:32  [react-free-write-side] The gate write side is the React-free leaf below the atom set (ADR-QD-140): GateWriter.ts imports nothing from react, react-dom or @effect/atom-react. React-aware code belongs in useGate.ts or a component module.
    } from "react";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### side-effect: the standing rule refuses a side-effect import of react-dom in the write side
- edit: a line `import "react-dom/client";` added after the DeveloperSignals import of GateWriter.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/react/src/GateWriter.ts:30  [react-free-write-side] The gate write side is the React-free leaf below the atom set (ADR-QD-140): GateWriter.ts imports nothing from react, react-dom or @effect/atom-react. React-aware code belongs in useGate.ts or a component module.
    import "react-dom/client";
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### dynamic: the standing rule refuses a dynamic import of atom-react in the write side
- edit: a line `const lazy = import("@effect/atom-react/Hooks");` added after the DeveloperSignals import of GateWriter.ts
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/react/src/GateWriter.ts:30  [react-free-write-side] The gate write side is the React-free leaf below the atom set (ADR-QD-140): GateWriter.ts imports nothing from react, react-dom or @effect/atom-react. React-aware code belongs in useGate.ts or a component module.
    const lazy = import("@effect/atom-react/Hooks");
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

### renamed-file: the missing-file check refuses a rename of the write side's file
- edit: GateWriter.ts renamed to GateWriterRenamed.ts in the clone, so the rule lists a file that is absent
- command: node scripts/check-house-style.mjs
- exit: 1
```
packages/react/src/GateWriter.ts  [rule-file-missing] a rule's file list names no file; fix the path or delete the entry.
1 house-style violation(s). See AGENTS.md.
```
- result: seen failing

## Plan 12

- circular: refactor(96-12): state the per-kind gate facts once beside the kind 607a13cb2aa2f1d7b9c3bfa2b4546fee26956eb4 244 files, no cycle

## Plan 13

The facts record's pins, its golden, the ninth-kind compile errors, the shape check and the element table, each seen failing on a scratch clone of the facts commit `607a13cb` (a clone of its own, `git clone --shared`, with the root `node_modules` and the built `lib/` directories linked), run rooted at the clone with the evidence written to the main tree. No edit is made in the repository.

### P1: annotation Record<string, KindFacts>: the keys are no longer the gate kinds
- edit: KIND_FACTS: Readonly<Record<string, KindFacts>>
- command: pnpm test:tstyche packages/react/test/GateKindFacts.tst.ts
- exit: 1
```
Error: Type 'string' is not the same as type 'GateKind'.
  14 |
  15 | test("the record's keys are exactly the gate kinds", () => {
```
- result: seen failing
- failed (2 of the 4 tests of `GateKindFacts.tst.ts`, from a second run of the same clone, the block above holding only the first lines): `the record's keys are exactly the gate kinds`, `its rows are exactly the facts type and the whole is a readonly record over the kinds`; green: `the facts type has exactly the wraps and grouped members`, `a record missing a kind is refused beside the same record with all eight`. Measured: 2 of 4 failing tests (3 of 8 assertions), against the prototype's 3.

### P2: annotation Partial<Record<GateKind, KindFacts>>: a kind may have no row
- edit: KIND_FACTS: Readonly<Partial<Record<GateKind, KindFacts>>>
- command: pnpm test:tstyche packages/react/test/GateKindFacts.tst.ts
- exit: 1
```
Error: Type 'KindFacts | undefined' is not the same as type 'KindFacts'.
  20 |
  21 | test("its rows are exactly the facts type and the whole is a readonly record over the kinds", () => {
```
- result: seen failing
- failed (1 of the 4 tests, from a second run of the same clone): `its rows are exactly the facts type and the whole is a readonly record over the kinds`; green: the other three, the keys of a `Partial` record still being the gate kinds. Measured: 1 of 4 failing tests (2 of 8 assertions), against the prototype's 2; a difference recorded as measured and not expected.

### P3: no annotation, satisfies Partial<Record<GateKind, KindFacts>> with the useQuestions row dropped: the record is inferred and a kind has no row
- edit: KIND_FACTS has no annotation, ends with satisfies Partial<Record<GateKind, KindFacts>> and holds seven rows (useQuestions dropped)
- command: pnpm test:tstyche packages/react/test/GateKindFacts.tst.ts
- exit: 1
```
Error: Type '"Can" | "Cannot" | "useCan" | "useDecision" | "useDecisionSuspense" | "usePolicies" | "useProjected"' is not the same as type 'GateKind'.
  14 |
  15 | test("the record's keys are exactly the gate kinds", () => {
```
- result: seen failing
- failed (2 of the 4 tests, from a second run of the same clone): `the record's keys are exactly the gate kinds`, `its rows are exactly the facts type and the whole is a readonly record over the kinds`; green: `the facts type has exactly the wraps and grouped members`, `a record missing a kind is refused beside the same record with all eight` (its own literals carry the full annotation, so the clone's record is not what it reads). Measured: 2 of 4 failing tests (4 of 8 assertions), against the prototype's 3.

### P4: KindFacts gains a readonly extra: boolean member, every row carrying it: the facts type has more than wraps and grouped
- edit: KindFacts gains readonly extra: boolean and each of the eight rows gains extra: false
- command: pnpm test:tstyche packages/react/test/GateKindFacts.tst.ts
- exit: 1
```
Error: Type 'keyof KindFacts' is not the same as type '"wraps" | "grouped"'.
  25 |
  26 | test("the facts type has exactly the wraps and grouped members", () => {
```
- result: seen failing
- failed (2 of the 4 tests, from a second run of the same clone): `the facts type has exactly the wraps and grouped members` (the member union gains `extra`), `a record missing a kind is refused beside the same record with all eight` (its own literal rows, typed `KindFacts`, lack `extra`); green: the keys test and the rows test, which compare against `KindFacts` itself. Measured: 2 of 4 failing tests (1 of 6 assertions, the second test failing to compile), against the prototype's 1.

### G1: the useCan row's wraps flipped to true: a non-wrapping kind claims a node
- edit: useCan: { wraps: true, grouped: false }
- command: pnpm exec vitest run --project react packages/react/test/GateKindFacts.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateKindFacts.test.ts > KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds
AssertionError: expected { Can: { wraps: true, …(1) }, …(7) } to strictly equal { Can: { wraps: true, …(1) }, …(7) }
```
- result: seen failing
- failed (1 of 1 test of `GateKindFacts.test.ts`, from a second run of the same clone): `KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds`; the record's other seven rows equal the golden, so the one flipped boolean is the whole difference.

### G2: the useDecision row replaced by {}: a row with no facts, a runtime-only change that vitest does not typecheck (the shape of the Stryker mutant)
- edit: useDecision: {} (the clone no longer typechecks; vitest does not typecheck, so only toStrictEqual sees it, as an {} row would fail an equality over a boolean pair that read each field as falsy)
- command: pnpm exec vitest run --project react packages/react/test/GateKindFacts.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateKindFacts.test.ts > KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds
AssertionError: expected { Can: { wraps: true, …(1) }, …(7) } to strictly equal { Can: { wraps: true, …(1) }, …(7) }
```
- result: seen failing
- failed (1 of 1 test, from a second run of the same clone): `KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds`. The `{}` row reads as `undefined` for both facts, which a truthiness check of the two booleans cannot tell from `false` and `toStrictEqual` can; it is the run that fails here by the object's own shape.

### G3: the usePolicies row's grouped flipped to false: a grouped kind mints one id for all its entries
- edit: usePolicies: { wraps: false, grouped: false }
- command: pnpm exec vitest run --project react packages/react/test/GateKindFacts.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateKindFacts.test.ts > KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds
AssertionError: expected { Can: { wraps: true, …(1) }, …(7) } to strictly equal { Can: { wraps: true, …(1) }, …(7) }
```
- result: seen failing
- failed (1 of 1 test, from a second run of the same clone): `KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds`.

### N1: a ninth kind, useNinth, added to GateKind with no row: the record no longer covers the kinds
- edit: GateKind gains the member "useNinth"; KIND_FACTS gains no row
- command: pnpm exec tsc -p packages/react/tsconfig.src.json --noEmit
- exit: 1
```
packages/react/src/GateWriter.ts(73,14): error TS2741: Property 'useNinth' is missing in type '{ Can: { wraps: true; grouped: false; }; Cannot: { wraps: true; grouped: false; }; useCan: { wraps: false; grouped: false; }; useDecision: { wraps: false; grouped: false; }; useDecisionSuspense: { wraps: false; grouped: false; }; usePolicies: { wraps: false; grouped: true; }; useProjected: { wraps: false; grouped: false; }; useQuestions: { wraps: false; grouped: true; }; }' but required in type 'Readonly<Record<GateKind, KindFacts>>'.
```
- result: seen failing
- diagnostics of a second run of the same clone (the only one printed): `packages/react/src/GateWriter.ts(73,14): error TS2741: Property 'useNinth' is missing in type '{ Can: …; useQuestions: …; }' but required in type 'Readonly<Record<GateKind, KindFacts>>'.`, at the declaration of `KIND_FACTS` and nowhere else: the reader in `useGate.ts` compiles, because the record's own declaration is where the closure is enforced.

### N2: an extra row for a kind that does not exist: an excess property in the record
- edit: KIND_FACTS gains useNinth: { wraps: false, grouped: false }; GateKind is unchanged
- command: pnpm exec tsc -p packages/react/tsconfig.src.json --noEmit
- exit: 1
```
packages/react/src/GateWriter.ts(81,3): error TS2353: Object literal may only specify known properties, and 'useNinth' does not exist in type 'Readonly<Record<GateKind, KindFacts>>'.
```
- result: seen failing
- diagnostics of a second run of the same clone (the only one printed): `packages/react/src/GateWriter.ts(81,3): error TS2353: Object literal may only specify known properties, and 'useNinth' does not exist in type 'Readonly<Record<GateKind, KindFacts>>'.`, at the extra row, in the declaration.

### N3: a Partial annotation on the record: a reader that destructures a kind's row can no longer count on one
- edit: KIND_FACTS: Readonly<Partial<Record<GateKind, KindFacts>>>; the eight rows stay
- command: pnpm exec tsc -p packages/react/tsconfig.src.json --noEmit
- exit: 1
```
packages/react/src/useGate.ts(187,11): error TS2339: Property 'wraps' does not exist on type 'KindFacts | undefined'.
packages/react/src/useGate.ts(187,18): error TS2339: Property 'grouped' does not exist on type 'KindFacts | undefined'.
```
- result: seen failing
- diagnostics of a second run of the same clone (the only two printed): `packages/react/src/useGate.ts(187,11): error TS2339: Property 'wraps' does not exist on type 'KindFacts | undefined'.` and `packages/react/src/useGate.ts(187,18): error TS2339: Property 'grouped' does not exist on type 'KindFacts | undefined'.`, both at the reader in `useGates`, and none in `GateWriter.ts`. The reader in `reconcile` is recorded by the plan that adds it.

### shape-partial: the facts shape check refuses the record annotated Partial
- edit: the annotation of KIND_FACTS in the clone's GateWriter.ts read Readonly<Partial<Record<GateKind, KindFacts>>>
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p13/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage facts
- exit: 1
```
KIND_FACTS is annotated Readonly<Partial<Record<GateKind,KindFacts>>>, not Readonly<Record<GateKind,KindFacts>>
the declaration of KIND_FACTS names Partial
```
- result: seen failing

### shape-second-declaration: the facts shape check refuses a second declaration of the record in useGate.ts
- edit: a second const KIND_FACTS appended to the clone's useGate.ts
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p13/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage facts
- exit: 1
```
KIND_FACTS is declared in packages/react/src/GateWriter.ts, packages/react/src/useGate.ts in packages/react/src, not once in packages/react/src/GateWriter.ts
packages/react/src/useGate.ts still declares KIND_FACTS
```
- result: seen failing

### shape-row-order: the facts shape check refuses the Can and Cannot rows swapped
- edit: the Can and Cannot rows of KIND_FACTS in the clone's GateWriter.ts swapped
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p13/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage facts
- exit: 1
```
the rows of KIND_FACTS are Cannot, Can, useCan, useDecision, useDecisionSuspense, usePolicies, useProjected, useQuestions, not the eight kinds of the union in its order: Can, Cannot, useCan, useDecision, useDecisionSuspense, usePolicies, useProjected, useQuestions
```
- result: seen failing

### element-table-red: the element table on the unmoved identity: Can and Cannot red, six kinds green
- edit: a describe("reconcile: the element by kind") with one it added to the clone's GateWriter.reconcile.test.ts, after the element group, over the test's own list of the eight kinds, with GateKind added to the file's type import; the default identity's wrap field is false
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts -t registers the marker's element for exactly the kinds that wrap
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: the element by kind > registers the marker's element for exactly the kinds that wrap
AssertionError: expected [ …(8) ] to deeply equal [ …(8) ]
```
- result: seen failing
- red (1 of the 20 titles of the file, the one run with `-t`; the diff of the run lists exactly two kinds, in the `Expected` and `Received` columns): the one new `it`, `reconcile: the element by kind > registers the marker's element for exactly the kinds that wrap`, red for `Can` and `Cannot` only: each registers `undefined` where the table expects the marker's `<span />`, because the default identity's wrap field is `false` until the derivation reads the kind's own. The other six kinds (`useCan`, `useDecision`, `useDecisionSuspense`, `usePolicies`, `useProjected`, `useQuestions`) show no differing hunk: they register `undefined` on both sides.
- the file compiles in the clone under `tsc -p tsconfig.test.json --noEmit` (the only diagnostics are the prisma-generated ones of an unbuilt clone, in `packages/predicate-prisma`).
- for plan 14: the block below is the text to copy byte for byte, placed after the `describe("reconcile: the element", …)` group and before `describe("reconcile: keeping and updating", …)`; the file's type import from `../src/GateWriter.ts` gains `GateKind` between `GateIdentity` and `GateRenderState`; the table names `KIND_FACTS` nowhere; the identity it builds is the helper's default, which carries `wraps: false` until the derivation removes the field, and that is why it is red here. Once the identity has no `wraps` field and `reconcile` reads the kind's own, the table is expected green for all eight kinds (plan 14 shows it). Nothing of it is committed by this plan.

```ts
describe("reconcile: the element by kind", () => {
  it("registers the marker's element for exactly the kinds that wrap", () => {
    const kinds: ReadonlyArray<readonly [GateKind, boolean]> = [
      ["Can", true],
      ["Cannot", true],
      ["useCan", false],
      ["useDecision", false],
      ["useDecisionSuspense", false],
      ["usePolicies", false],
      ["useProjected", false],
      ["useQuestions", false],
    ];
    const rows = kinds.map(([kind, wraps]) => {
      const { writer, log } = fakeWriter();
      const element = document.createElement("span");
      const marker = markerOf(element);
      reconcile(writer, nothing, new Map([["a", want(identity({ kind, marker }))]]));
      return { kind, log, expected: [["register", "a", "Pending", wraps ? element : undefined]] };
    });
    expect(rows.map(({ kind, log }) => ({ kind, log }))).toEqual(
      rows.map(({ kind, expected }) => ({ kind, log: expected })),
    );
  });
});
```

## Plan 14

- circular: refactor(96-14): derive a gate's wrap fact from its kind f0ae52681a860c8808d59c983996b02572b6f17c 244 files, no cycle

## Plan 15

The derived rows, the reader, the identity's pins, the shape and comments checks and the flipped-row table and golden, each seen failing on a scratch clone of the derivation commit `f0ae5268` (a clone of its own, `git clone --shared`, with the root `node_modules` and the built `lib/` directories linked), run rooted at the clone with the evidence written to the main tree. No edit is made in the repository.

### V1: the kind term of sameIdentity dropped: both kind-change rows and the table's kind entry turn red
- edit: sameIdentity reduced to a.atom === b.atom && a.marker === b.marker
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: unregistering > re-registers when only atom, kind or marker changed, updating its sibling
AssertionError: kind: expected [ [ 'update', 'a', 'Pending' ], …(1) ] to deeply equal [ [ 'unregister', 'a' ], …(2) ]
```
- result: seen failing
- red (3 of the 20 titles of the file, from the `seen-failing` run of the same clone, so the lines above are only the first lines of the run):
  - reconcile: unregistering > re-registers when the kind changes from useCan to Can, updating its sibling
  - reconcile: unregistering > re-registers when the kind changes from Can to useCan, updating its sibling
  - reconcile: unregistering > re-registers when only atom, kind or marker changed, updating its sibling
- green (the other 17 titles): every row of the registering, the element, the element by kind and the keeping and updating groups, and in the unregistering group the four rows that never change a kind.
- reach: with the wrap fact no longer stored per identity, nothing is left that compares the kind, so the three kind-change rows each go red on their own and the existing kind entry, which sits inside the one table `it` with the `atom` and `marker` entries, turns that `it` red for `kind` alone; the other two entries are not credited with it. The element table stays green because it only registers, it never compares two identities.

### V2: the kind term replaced by the wrap fact: the useCan to Can rows stay green, the table's useCan to useDecision entry turns red
- edit: the kind term of sameIdentity replaced by KIND_FACTS[a.kind].wraps === KIND_FACTS[b.kind].wraps
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: unregistering > re-registers when only atom, kind or marker changed, updating its sibling
AssertionError: kind: expected [ [ 'update', 'a', 'Pending' ], …(1) ] to deeply equal [ [ 'unregister', 'a' ], …(2) ]
```
- result: seen failing
- red (1 of the 20 titles of the file, from the `seen-failing` run of the same clone, so the lines above are only the first lines of the run, and the same one title when run alone with `-t`): `reconcile: unregistering > re-registers when only atom, kind or marker changed, updating its sibling`, at its `kind` entry (the assertion message begins `kind:`), the entry that changes `useCan` to `useDecision`, two kinds with the same wrap fact (both `false`), so the wrap term cannot tell them apart.
- green (the other 19 titles), among them the two rows that name the useCan to Can direction: `reconcile: unregistering > re-registers when the kind changes from useCan to Can, updating its sibling` and `reconcile: unregistering > re-registers when the kind changes from Can to useCan, updating its sibling`. They stay green here because the two kinds' wrap facts differ (`useCan` is `false`, `Can` is `true`), so replacing the kind term by the wrap fact still re-registers across that change.
- reach: the pair of rows, not either alone, bites this variant, and each is credited only with what it showed. The two `useCan` to `Can` rows hold the case where the wrap fact changes and bite V1 (the kind term dropped) but not V2; the table's `kind` entry holds the case where the kind changes and the wrap fact does not and bites both V1 and V2. Without the table's entry the replacement of the kind term by the wrap fact passes every row of the file; the two rows add to V1, which they turn red beside the table's `it`, and nothing to V2.
- differs from the base's V2 (plan 10): on the base the wrap term already existed in `sameIdentity`, so V1 and V2 were the same edit text and each turned the same three titles red; after the move they are two edits and turn three titles and one title red.

### R1: the reader ignores the kind: reconcile registers the marker's element for every kind
- edit: reconcile's element read as identity.marker.current ?? undefined for every kind
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: the element > registers undefined for a non-wrapping kind even when its marker holds an element
AssertionError: expected [ Array(1) ] to deeply equal [ Array(1) ]
```
- result: seen failing
- red (2 of the 20 titles of the file, from the `seen-failing` run of the same clone, so the lines above are only the first lines of the run): `reconcile: the element by kind > registers the marker's element for exactly the kinds that wrap` (red for the six non-wrapping kinds, each registering the marker's span where the table expects `undefined`) and the non-wrapping control row, `reconcile: the element > registers undefined for a non-wrapping kind even when its marker holds an element`.
- green (the other 18 titles): the two wrapping rows of the element group (a wrapping kind with a marker that has an element, and one whose marker is empty), which a reader that ignores the kind still answers correctly, and every other group.
- reach: the element table and the non-wrapping control row each fail this variant alone, and neither is credited with the wrapping rows, which stay green under it.

### R2: the reader registers no element for any kind
- edit: reconcile's element read as undefined for every kind
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: the element > registers the marker's element for a wrapping kind that has one
AssertionError: expected [ Array(1) ] to deeply equal [ Array(1) ]
```
- result: seen failing
- red (2 of the 20 titles of the file, from the `seen-failing` run of the same clone, so the lines above are only the first lines of the run): `reconcile: the element by kind > registers the marker's element for exactly the kinds that wrap` (its diff lists exactly `Can` and `Cannot`, each registering `undefined` where the table expects the marker's span) and `reconcile: the element > registers the marker's element for a wrapping kind that has one`.
- green (the other 18 titles), among them `reconcile: the element > registers undefined for a wrapping kind whose marker is empty` and the non-wrapping control row, which expect `undefined` and so cannot tell a reader that never reads from one that reads nothing.
- measured, not expected: the plan names the table and the two wrapping-kind rows; the run shows one wrapping-kind row red, not two, because the wrapping row with an empty marker expects `undefined`, which a reader that always registers `undefined` answers correctly. The row is not credited with this variant.

### R3: the reader reads the grouped fact in place of the wrap fact
- edit: KIND_FACTS[identity.kind].grouped read in place of .wraps in reconcile
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateWriter.reconcile.test.ts > reconcile: the element > registers the marker's element for a wrapping kind that has one
AssertionError: expected [ Array(1) ] to deeply equal [ Array(1) ]
```
- result: seen failing
- red (2 of the 20 titles of the file, from the `seen-failing` run of the same clone, so the lines above are only the first lines of the run): `reconcile: the element by kind > registers the marker's element for exactly the kinds that wrap`, whose diff lists four kinds: `Can` and `Cannot` register `undefined` where the table expects the marker's span, and `usePolicies` and `useQuestions` register the span where the table expects `undefined`; and `reconcile: the element > registers the marker's element for a wrapping kind that has one`, because `Can` is not grouped. The other four kinds (`useCan`, `useDecision`, `useDecisionSuspense`, `useProjected`) are not grouped and not wrapping and show no differing hunk.
- green (the other 18 titles), among them the non-wrapping control row, which uses `useCan`, a kind for which the two facts agree.
- reach: only the table holds the two grouped kinds; a control row for a kind the two facts agree on cannot tell this variant, so the table's two grouped rows are what catch a reader that takes the wrong fact.

### N3-reconcile: a Partial annotation on the record is refused at the reader in reconcile as well as in useGates
- edit: KIND_FACTS: Readonly<Partial<Record<GateKind, KindFacts>>>; the eight rows stay
- command: pnpm exec tsc -p packages/react/tsconfig.src.json --noEmit
- exit: 1
```
packages/react/src/GateWriter.ts(431,16): error TS2532: Object is possibly 'undefined'.
packages/react/src/useGate.ts(187,11): error TS2339: Property 'wraps' does not exist on type 'KindFacts | undefined'.
packages/react/src/useGate.ts(187,18): error TS2339: Property 'grouped' does not exist on type 'KindFacts | undefined'.
```
- result: seen failing
- diagnostics of a second run of the same clone (the only three printed): `packages/react/src/GateWriter.ts(431,16): error TS2532: Object is possibly 'undefined'.` at the reader in `reconcile`, and `packages/react/src/useGate.ts(187,11): error TS2339` (`wraps`) and `packages/react/src/useGate.ts(187,18): error TS2339` (`grouped`) at the reader in `useGates`, each on `KindFacts | undefined`. Both readers refuse the annotation, so a `Partial` record is refused at the one place `reconcile` reads it and at the two reads of `useGates`; the context measured the same three codes and lines.

### Y1: wraps added back to GateIdentity: the five-key pin and the wraps refusal turn red
- edit: readonly wraps: boolean; added to GateIdentity after kind
- command: pnpm test:tstyche packages/react/test/GateWriter.reconcile.tst.ts
- exit: 1
```
Error: Property 'wraps' is missing in type '{ kind: "Can"; atom: {}; policy: Policy; resource: undefined; marker: { readonly current: HTMLSpanElement | null; }; }' but required in type 'GateIdentity'. ts(2741)
  59 |
  60 | test("a GateIdentity literal without an id is accepted", () => {
```
- result: seen failing
- failed (3 of the 6 tests of `GateWriter.reconcile.tst.ts`, from a second run of the same clone, the block above holding only the first lines; both passes of the script print the same three): `a GateIdentity literal without an id is accepted` (TS2741, the literal lacks the `wraps` member the identity again requires), `a GateIdentity literal with a wraps is refused` (`Unused '@ts-expect-error' directive`, ts(2578), because `wraps` now exists) and `GateIdentity, GateWanted and Registered hold exactly their fields` (`Type 'keyof GateIdentity' is not the same as type '"kind" | "atom" | "policy" | "resource" | "marker"'`, the five-key pin). Green: the three tests that never name the identity's members.
- measured, not expected: the plan names two red tests, the five-key pin and the `wraps` refusal; the run shows a third, the accepted-literal test, red, because its literal is one member short of the restored identity.

### Y1-typecheck: wraps added back to GateIdentity: the unused directive is refused by the whole typecheck
- edit: readonly wraps: boolean; added to GateIdentity after kind
- command: pnpm typecheck
- exit: 2
```
> qadi-monorepo@0.4.0 typecheck /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p15/repo
> tsc -b tsconfig.json && tsc -p tsconfig.test.json
packages/react/src/useGate.ts(225,11): error TS2741: Property 'wraps' is missing in type '{ kind: GateKind; atom: Record<K, Atom.Atom<DecisionResult>>[NoInfer<K>]; policy: Policy; resource: Readonly<Record<string, unknown>> | undefined; marker: RefObject<HTMLSpanElement | null>; }' but required in type 'GateIdentity'.
```
- result: seen failing
- diagnostics of a second run of the same clone (a clone with its own copied `lib/` and generated client, so `tsc -b` writes nothing in the main tree; the same tree typechecks clean, exit 0, before the edit): `pnpm typecheck` prints the one diagnostic of its first half, `packages/react/src/useGate.ts(225,11): error TS2741: Property 'wraps' is missing in type '{ kind: GateKind; atom: …; policy: Policy; resource: …; marker: … }' but required in type 'GateIdentity'.`, and exits 2 there, so the script's second half does not run.
- measured, not expected: the plan expects the unused directive as the typecheck's diagnostic; `pnpm typecheck` stops at the source graph's `useGate.ts` first (the identity literal the hook builds lacks the restored member), so TS2578 is not in its output. The second half run by itself, `tsc -p tsconfig.test.json`, prints five diagnostics: `useGate.ts(225,11)` TS2741, `GateWriter.reconcile.test.ts(53,72)` TS2322, `GateWriter.reconcile.tst.ts(61,9)` TS2741, `GateWriter.reconcile.tst.ts(91,5): error TS2578: Unused '@ts-expect-error' directive.` and `GateWriter.test.tsx(24,89)` TS2322. The unused directive is that TS2578, at the `wraps` refusal's directive.

### Y2: marker removed from GateIdentity: the five-key pin turns red
- edit: readonly marker removed from GateIdentity
- command: pnpm test:tstyche packages/react/test/GateWriter.reconcile.tst.ts
- exit: 1
```
Error: Object literal may only specify known properties, and 'marker' does not exist in type 'GateIdentity'. ts(2353)
  64 |     policy,
  65 |     resource: undefined,
```
- result: seen failing
- failed (4 of the 6 tests of `GateWriter.reconcile.tst.ts`, from a second run of the same clone, the block above holding only the first lines): `a GateIdentity literal without an id is accepted`, `a GateIdentity literal with an id is refused`, `a GateIdentity literal with a wraps is refused` (each literal names `marker`, an excess property once the member is gone, ts(2353)) and `GateIdentity, GateWanted and Registered hold exactly their fields` (the five-key pin, whose union names `marker`). Green: the two tests that never name the identity's members.
- measured, not expected: the plan names the pin; the run shows it red together with the three literal tests, which each name `marker`. The pin is the one that states the member list, so it is the test this variant is credited to.

### shape-second-sentence: a second sentence naming both wrapping kinds restored: the shape check counts two
- edit: GateInstance.element's doc says Present only for the kinds that wrap, Can and Cannot
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p15/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage derived
- exit: 1
```
2 sentences of packages/react/src/GateWriter.ts and packages/react/src/useGate.ts name Can and Cannot as the wrapping kinds, not 1
```
- result: seen failing

### shape-sameidentity-terms: a fourth term in sameIdentity: the shape check counts four
- edit: a fourth term && a.policy === b.policy added to sameIdentity
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p15/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage derived
- exit: 1
```
sameIdentity has 4 terms, not three
sameIdentity compares kind, atom, marker, policy, not kind, atom and marker
```
- result: seen failing

### shape-third-reader: a third read of the record in a function of useGate.ts outside useGates: the shape check names the reader
- edit: const groupedOf = (kind: GateKind): boolean => KIND_FACTS[kind].grouped; appended to useGate.ts
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p15/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs shape --stage derived
- exit: 1
```
the record is read in packages/react/src/GateWriter.ts:431 (reconcile, reconcile), packages/react/src/useGate.ts:187 (useGates, destructure), packages/react/src/useGate.ts:257 (groupedOf, other), not exactly in reconcile of packages/react/src/GateWriter.ts (reconcile) and useGates of packages/react/src/useGate.ts (destructure)
```
- result: seen failing

### comments-derived: a comment line saying wrapping identity: the comments check refuses it at the derived stage
- edit: a comment line // wrapping identity added before sameIdentity
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd96/p15/repo/.planning/phases/QD-96-gate-kind-facts-live-beside-gatekind/96-check.mjs comments --stage derived
- exit: 1
```
packages/react/src/GateWriter.ts:365 says wrapping identity, which a commit of the phase removes
sameIdentity has no doc comment
```
- result: seen failing
- the first line is what this variant is recorded for; the second is a side effect of the edit, which put the comment between `sameIdentity`'s doc and its declaration, so the doc no longer sits on it. The comment is credited with the first line only.

### T1: the Can row's wraps set to false: the element table and the golden turn red
- edit: Can: { wraps: false, grouped: false } in KIND_FACTS
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts packages/react/test/GateKindFacts.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateKindFacts.test.ts > KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds
AssertionError: expected { Can: { wraps: false, …(1) }, …(7) } to strictly equal { Can: { wraps: true, …(1) }, …(7) }
```
- result: seen failing
- red (3 of the 21 titles of the two files, from the `seen-failing` run of the same clone, so the lines above are only the first lines of the run): `reconcile: the element by kind > registers the marker's element for exactly the kinds that wrap`, whose diff holds exactly one hunk, `Can` registering `undefined` where the table expects the marker's span, and no hunk for any other kind; `KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds`, the golden; and `reconcile: the element > registers the marker's element for a wrapping kind that has one`, which uses `Can`. Both the table and the golden fail it alone, each by its own comparison.
- green (the other 18 titles), among them the two other element rows (the empty marker, which expects `undefined`, and the non-wrapping control, which uses `useCan`).

### T2: the useCan row's wraps set to true: the element table and the golden turn red
- edit: useCan: { wraps: true, grouped: false } in KIND_FACTS
- command: pnpm exec vitest run --project react packages/react/test/GateWriter.reconcile.test.ts packages/react/test/GateKindFacts.test.ts
- exit: 1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |react| test/GateKindFacts.test.ts > KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds
AssertionError: expected { Can: { wraps: true, …(1) }, …(7) } to strictly equal { Can: { wraps: true, …(1) }, …(7) }
```
- result: seen failing
- red (3 of the 21 titles of the two files, from the `seen-failing` run of the same clone, so the lines above are only the first lines of the run): `reconcile: the element by kind > registers the marker's element for exactly the kinds that wrap`, whose diff holds exactly one hunk, `useCan` registering the marker's span where the table expects `undefined`, and no hunk for any other kind; `KIND_FACTS > holds exactly the wrap and grouped facts of the eight kinds`, the golden; and `reconcile: the element > registers undefined for a non-wrapping kind even when its marker holds an element`, which uses `useCan`.
- green (the other 18 titles), among them the two wrapping rows of the element group.
- reach: this is the non-wrapping mutant the base's static Stryker run left alive (one of the `wraps` booleans of the record in `useGate.ts` that the base's static pass left among its survivors, as recorded in `96-mutation-base.json`); it is killed here by three titles at once, the table, the golden and the control row, and the table and the golden would each kill it without the control row.

- circular: fix(96): reflow two doc comments and drop two implied type assertions f1e9f8535db86a31784087ff91dbba01d680c1d1 244 files, no cycle
