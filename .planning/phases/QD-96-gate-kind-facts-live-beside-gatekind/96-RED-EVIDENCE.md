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
