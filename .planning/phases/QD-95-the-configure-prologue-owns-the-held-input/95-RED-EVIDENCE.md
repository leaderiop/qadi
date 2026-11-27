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

## Plan 05

Each shared mode of the phase check, seen failing once on a scratch clone or a planted state. A block below is appended by
`variant`, or written by hand for the two modes whose refusal is the run itself.

### base: a phase_base that is not an ancestor of HEAD is refused
- variant: the clone's 95-mutation-base.json phase_base set to arch-wave-16's tip
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs base
```
phase_base does not descend from e3baa5d3
phase_base is not an ancestor of HEAD
.changeset/audit-cycle-dodge-files-folded.md differs between e3baa5d3 and phase_base outside .planning
```
- result: seen failing

### commit: a subject no commit has is refused
- variant: none: the subject names no commit of the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs commit docs(95-05): no such subject .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-ROWS.md
```
docs(95-05): no such subject is not a subject of the phase table
```
- result: seen failing

### unchanged: an edit to a file the phase leaves alone is refused
- variant: a comment line added to packages/devtools/src/model/Gates.ts and committed in the clone
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs unchanged
```
packages/devtools/src/model/Gates.ts differs from phase_base
```
- result: seen failing

### trailers: a commit without the one trailer is refused
- variant: the clone's commit c569d4ee carries no Co-Authored-By line
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs trailers
```
c569d4ee chore(95-05): plant: the message has 0 Co-Authored-By lines, not one
```
- result: seen failing

### stray: a commit with an unknown subject touching the ledger is refused
- variant: a clone commit, subject chore(95-05): an unknown subject, appends a blank line to 95-ROWS.md
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs stray
```
c569d4ee chore(95-05): plant touches packages/devtools/src/model/Gates.ts and has no explanation: its subject is no row of the phase table; it touches packages/devtools/src/model/Gates.ts, outside .planning/, so it is no metadata commit; no row of the disposition table names its sha; no STRAY_EXPLAINED entry names its sha
c65d3b7e chore(95-05): an unknown subject touches .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-ROWS.md and has no explanation: its subject is no row of the phase table; it touches .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-ROWS.md, a judge or ledger, so it is no metadata commit; a review fix may touch no judge or ledger; no STRAY_EXPLAINED entry names its sha
```
- result: seen failing

### scan-ids: an added comment naming a decision number is refused
- variant: a clone commit adds the comment line '// held first, as D-12 says' to ExternalStore.ts
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs scan-ids
```
packages/devtools/src/model/ExternalStore.ts:1 names a decision number: // held first, as D-12 says
```
- result: seen failing

### scan-forbidden: an added as cast in a model file is refused
- variant: a clone commit appends 'const x = y as number;' to packages/devtools/src/model/TimelineFeed.ts
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs scan-forbidden
```
packages/devtools/src/model/TimelineFeed.ts:208 uses an as cast: const x = y as number;
```
- result: seen failing

### circular: a code commit with no madge line is refused
- variant: the clone's comment commit to ExternalStore.ts has no '- circular:' line in the evidence file
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs circular
```
the evidence holds 0 - circular: lines for c569d4ee chore(95-05): plant, not one
the evidence holds 0 - circular: lines for 19aeb621 chore(95-05): plant an id, not one
the evidence holds 0 - circular: lines for f95e811f chore(95-05): plant a cast, not one
```
- result: seen failing

### evidence: a token with no block is refused
- variant: none: the token nosuchtoken has no heading under ## Plan 05
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs evidence --plan 05 nosuchtoken
```
the evidence holds no ### nosuchtoken: block reading seen failing under ## Plan 05
```
- result: seen failing

### scratch-clean: scratch-clean --check while the scratch directory exists is refused
- variant: none: the scratch directory shared still exists
- command: node /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95/shared/repo/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs scratch-clean --check
```
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95 still has coverage-base-devtools
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95 still has phase_base
/private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd95 still has shared
```
- result: seen failing
### variant: a command that exits 0 is refused and nothing is recorded
- variant: none: the command is `node -e ""`, which exits 0 on the clone
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs variant --plan 05 --label variant --what x --clone <S>/shared/repo --edit none -- node -e ""
```
the command passed: a run that passed is not evidence, and nothing is recorded
```
- result: seen failing

### seen-failing: a title that stays green on the clone is refused
- variant: none: `-t CP3` names a title that passes on the clone, so no run of it failed
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs seen-failing --clone <S>/shared/repo -- packages/devtools/test/model/ConfigurePrologue.test.ts -t CP3
```
the run exited 0: nothing failed
no failed test matches "CP3"
```
- result: seen failing

## Plan 06

Each phase mode of the phase check, seen failing once: on the unchanged tree where the property is not yet true, or on a scratch clone where a planted
edit breaks a property that holds. A block below is appended by `variant`.

### shape: the four stages of shape each fail on the unchanged tree
- variant: none: the unchanged tree
- command: bash -c n=0; out=""; for s in pair prologue publish memo; do case $s in pair) p=makePairWriter;; prologue) p=ConfigurePrologue;; publish) p="const publish";; memo) p=makeFailureMemo;; esac; r=$(node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs shape --stage $s < /dev/null 2>&1) && continue; n=$((n+1)); out="$out$s: $(printf "%s\n" "$r" | /usr/bin/grep -m1 -- "$p") || "; done; echo "$out"; [ $n -ne 4 ]
```
pair: packages/devtools/src/model/ExternalStore.ts does not declare makePairWriter exactly once as an exported const || prologue: packages/devtools/src/model/ConfigurePrologue.ts names hold: only configure writes the cell || publish: packages/devtools/src/model/GatesFeed.ts does not declare const publish = makePairWriter(store, "registry", "asked", snapshotOf) exactly once || memo: makeFailureMemo is declared 0 times under packages/devtools/src/model, not once ||
```
- result: seen failing

### comments: comments at the prologue and memo stages each fail on the unchanged tree
- variant: none: the unchanged tree
- command: bash -c n=0; out=""; for s in prologue memo; do case $s in prologue) p="ConfigurePrologue.ts.*rule.held";; memo) p="GatesFeed.ts.*registryKey";; esac; r=$(node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs comments --stage $s < /dev/null 2>&1) && continue; n=$((n+1)); out="$out$s: $(printf "%s\n" "$r" | /usr/bin/grep -m1 -- "$p") || "; done; echo "$out"; [ $n -ne 2 ]
```
prologue: packages/devtools/src/model/ConfigurePrologue.ts:45 names rule.held, which a commit of the phase removes || memo: packages/devtools/src/model/GatesFeed.ts:130 names registryKey, which a commit of the phase removes ||
```
- result: seen failing

### base-pins-held: the base pins are absent before the base-pins commit
- variant: none: the unchanged tree
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs base-pins-held
```
packages/devtools/test/model/ConfigureHeld.characterisation.test.ts is absent: no commit since phase_base adds it
packages/devtools/test/model/GatesFeed.failures.test.ts is absent: no commit since phase_base adds it
```
- result: seen failing

### net-held: an edited net test file is refused
- variant: one character of packages/devtools/test/model/ConfigureRule.test.ts edited and committed in the clone
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs net-held
```
packages/devtools/test/model/ConfigureRule.test.ts differs from phase_base (M)
```
- result: seen failing

### rows: a base title edited with no ledger change is refused as open in a changed file
- variant: the CP3 title of ConfigurePrologue.test.ts edited and committed in the clone with no change to the rows ledger
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs rows
```
the row of ConfigurePrologue.test.ts: the configure prologue is open and ConfigurePrologue.test.ts differs from phase_base
the row of ConfigurePrologue.test.ts: CP1 a configure after close calls nothing past the closed guard, even for input the normaliser would refuse is open and ConfigurePrologue.test.ts differs from phase_base
the row of ConfigurePrologue.test.ts: CP2 a refused input throws from the normaliser before the held value is read, compared, held or stepped is open and ConfigurePrologue.test.ts differs from phase_base
```
- result: seen failing

### proof: a code commit with no proof block is refused
- variant: a clone commit appending a comment line to packages/devtools/src/model/ExternalStore.ts, with no 95-COMMITS.md block
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs proof
```
.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-COMMITS.md holds 0 blocks for b108959e probe: edit a net test file, not one
.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-COMMITS.md holds 0 blocks for 62a73a08 probe: edit a CP3 title, not one
.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-COMMITS.md holds 0 blocks for ed055be9 probe: touch the store, not one
```
- result: seen failing

### barrel: a barrel that is not the base's fails on the byte comparison before any build
- variant: a comment line added to packages/devtools/src/index.ts and committed in the clone
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs barrel
```
packages/devtools/src/index.ts differs from phase_base
```
- result: seen failing

### stryker: a stryker configuration that is not the base's is refused
- variant: one character of stryker.devtools.mjs changed (timeoutMS 20000 to 20001) and committed in the clone
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs stryker
```
stryker.devtools.mjs differs from phase_base
```
- result: seen failing

### changesets: a second changeset and a minor one are refused
- variant: two changesets added and committed in the clone, the named one reading minor
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs changesets
```
2 changesets are added since phase_base, not one
.changeset/probe-second.md is not .changeset/devtools-configure-prologue-owns-held-input.md
.changeset/devtools-configure-prologue-owns-held-input.md front matter is not exactly "@qadi/devtools": patch
```
- result: seen failing

### records: a note dated before its document's revision and an edited kept invariant are refused
- variant: a first-shape note dated 2026-11-26 added to spec/decisions/200-one-scoped-run-that-states-its-stop.md after one spec-revise bump dated 2026-11-27, and one line of INV-QD-419's section changed, committed in the clone
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs records
```
spec/decisions/200-one-scoped-run-that-states-its-stop.md:183: the note is dated 2026-11-26, the revision 1.1 is dated 2026-11-27
the INV-QD-419 section of spec/invariants.md differs from phase_base: it is re-read and left unchanged
```
- result: seen failing

### close: close refuses while a required table commit is missing and names the first
- variant: none: the unchanged tree
- command: node .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-check.mjs close
```
close: 21 required table commits have no commit since phase_base, the first is docs(95-06): record the phase check's phase modes seen failing
  docs(95-06): record the phase check's phase modes seen failing
  chore(95-07): add the earlier-phase checks
```
- result: seen failing

## Plan 08

### ledger: a fixed row whose run moved with no subject is refused
- variant: the clone reset to the planted pair-writer commit, then a one-line edit to packages/devtools/src/model/GatesFeed.ts committed under a subject the table does not name
- command: node /Users/mohammadalmechkor/Projects/Perso/qadi/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-earlier-checks.mjs
```
92-check.mjs gatesfeed-body-held: expected exit 0, got exit 1: packages/devtools/src/model/GatesFeed.ts: the text from the inputs doc line differs from the base's, at its line 77: * (an edit no subject names)  * as unwatched and unhanded until it is handed something.
85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once
```
- result: seen failing

### computed: a computed row whose subject landed without its move is refused
- variant: a fresh clone branch at the planted base pins, then the prologue subject planted as an empty commit, so its subject exists and ConfigurePrologue.ts is untouched
- command: node /Users/mohammadalmechkor/Projects/Perso/qadi/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-earlier-checks.mjs
```
87-check.mjs prologue-shape: expected exit 1, got exit 0: prologue-shape: ConfigurePrologue.ts is the one configure prologue
88-pinned-check.mjs: missing reason "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>"
90-pinned-check.mjs: missing reason "packages/devtools/test/model/ConfigurePrologue.test.ts: differs from its base text at line <n>"
```
- result: seen failing

### rehearsal: a planted subject paraphrased by one word is refused
- variant: the pair-writer change planted on the base pins with its subject's word 'once' changed to 'twice', so no table subject matches it
- command: node /Users/mohammadalmechkor/Projects/Perso/qadi/.planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-earlier-checks.mjs
```
87-pinned-check.mjs: unexpected reason "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line 21"
88-pinned-check.mjs: unexpected reason "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line 21"
90-pinned-check.mjs: unexpected reason "packages/devtools/test/model/ExternalStore.tst.ts: differs from its base text at line 21"
```
- result: seen failing

## Plan 09

- circular: test(95-09): pin what each feed holds after a nested or a closed configure, and each gates source's kept failure | 97d00cbb53ea09ee43f24fb579088935a2e98b7c | 244 files, no cycle
