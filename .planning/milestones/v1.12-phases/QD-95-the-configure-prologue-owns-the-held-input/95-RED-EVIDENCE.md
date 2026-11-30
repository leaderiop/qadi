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

## Plan 10

### write-after: the prologue holds the wanted inputs after the steps ran, so a configure nested in a step reads the older held inputs; CH1, CH2 and CH3 fail
- variant: in the clone's ConfigurePrologue.ts the last two lines of makeConfigure's returned function swapped: steps(wanted, before); rule.hold(wanted);
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigureHeld.characterisation.test.ts -t CH[123] 
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ConfigureHeld.characterisation.test.ts > what a feed holds after a nested or a closed configure > CH1 a configure nested in the diagnostics feed's Starting notification leaves the feed holding the inner options
AssertionError: expected 3 to equal +0
```
- result: seen failing
- reach: the whole devtools project on the clone ran 2106 tests and failed 204, the context's 197 plus the 3 CH rows and the 4 GF rows that this plan's pins add. Failed per file: DevtoolsDock.test.tsx 43, TimelineFeed.test.ts 32, GatesFeed.test.ts 20, DockModel.listeners.test.ts 19, DockModel.test.ts 17, QuestionsPanel.feed.characterisation.test.tsx 13, DockFrame.announce.characterisation.test.tsx 10, TimelineNotice.test.tsx 8, ConfigurePrologue.test.ts 5 (CP3, CP4, CP5, CP7, CP8), StatedRun.characterisation.test.ts 4, QuestionsPanel.thunk.test.tsx 4, GatesFeed.failures.test.ts 4 (GF5 to GF8, each failing with `expected Failed, read Unhanded`), ConfigureHeld.characterisation.test.ts 3 (CH1, CH2, CH3), ConfigureRule.test.ts 3 (CR4, CR20, CR22), DockFrame.stops.characterisation.test.tsx 3, TimelineLifetime.test.tsx 3, TimelineFeed.listeners.test.ts 3, useTimeline.inputs.characterisation.test.tsx 3, useTimeline.test.tsx 3, TimelineFeed.stop.test.ts 2, ConfigureFirstRender.characterisation.test.tsx 1, DiagnosticsScreens.test.tsx 1.
- reach: CH4, CH5 and CH6 stay green under this variant: the closed guard is untouched, so a configure after close still returns first.

### closed-after-normaliser: the closed guard runs after the normaliser, so a refused capacity throws after the scope closed; CH4 fails
- variant: in the clone's ConfigurePrologue.ts the line 'if (rule.closed()) return;' moved after 'const wanted = rule.complete(raw);'
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigureHeld.characterisation.test.ts -t CH[456] 
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ConfigureHeld.characterisation.test.ts > what a feed holds after a nested or a closed configure > CH4 a configure after the timeline feed's scope closed does not throw, reads nothing and publishes nothing, a refused capacity included
AssertionError: expected true to be false
```
- result: seen failing
- reach: CH4 is the one CH row red (the timeline's refused capacity throws once the scope closed). CH5 and CH6 stay green under this variant by the measured fact that neither normaliser reads host code: the diagnostics feed's `completeDiagnosticsOptions` and the gates feed's `completeGatesInputs` complete their input and cannot throw, so moving the guard past them changes nothing a closed configure does; the rows' reads and publishes sit behind the guard, which still runs before them. They are red under closed-guard-dropped below.
- reach: the whole devtools project on the clone ran 2106 tests and failed 6: CH4, CP1, CP2, CP3, CP8 and StatedRun.characterisation.test.ts SC12.

### closed-guard-dropped: the closed guard is deleted, so a configure after the scope closed reads, holds and publishes; CH4, CH5 and CH6 fail
- variant: in the clone's ConfigurePrologue.ts the line 'if (rule.closed()) return;' deleted
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigureHeld.characterisation.test.ts -t CH[456] 
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ConfigureHeld.characterisation.test.ts > what a feed holds after a nested or a closed configure > CH4 a configure after the timeline feed's scope closed does not throw, reads nothing and publishes nothing, a refused capacity included
AssertionError: expected true to be false
```
- result: seen failing
- reach: CH4 (the refused capacity throws), CH5 (the `undefined` configure publishes `Off`; the options configure before it leaves no trace, since the stated run starts nothing once closed) and CH6 (the publish reads the new registry, whose `instances()` throws) are all red; the failing text of CH5 and CH6 is `expected 1 to equal +0`.
- reach: the whole devtools project on the clone ran 2106 tests and failed 12: CH4, CH5, CH6, CP1, CP2, CP3, CP8, DiagnosticsFeed.test.ts F25, DockModel.test.ts M36, GatesFeed.test.ts G36, StatedRun.characterisation.test.ts SC12 and TimelineFeed.test.ts TF24.

### memo-reason: both reads store and compare the throw's reason instead of its key, so two throws of one failure from two call sites build a new Failed; GF1 and GF5 fail
- variant: in the clone's GatesFeed.ts readRegistry and readAsked, 'registryKey = failure.key' and 'askedKey = failure.key' and each 'previousKey === failure.key' read failure.reason
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[15] 
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF1 a registry that throws one failure from two call sites keeps its first Failed and notifies nothing
AssertionError: expected { …(2) } to equal { …(2) }
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF1 and GF5 only; GF2, GF3, GF4, GF6, GF7 and GF8 stay green (a different message gives a different reason too, and a repeat after a read builds a new Failed anyway).

### memo-always-keep: both reads keep the previous Failed whenever the previous read is Failed, whatever the key, so a different failure keeps the old text; GF2 and GF6 fail
- variant: in the clone's GatesFeed.ts readRegistry and readAsked, the '&& previousKey === failure.key' term deleted from each keep test
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[26] 
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF2 a registry that throws a different message builds a new Failed and notifies once
AssertionError: expected { …(2) } to not equal { …(2) }
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF2 and GF6 only; GF1, GF3, GF4, GF5, GF7 and GF8 stay green (an unchanged key keeps the Failed as before, and a Read between two failures leaves a previous that is no Failed).

### memo-remembers: both reads keep a closure-held last Failed across reads and return it when the key repeats, so a failure that is read, answered and read again the same way keeps the old Failed; GF3 and GF7 fail
- variant: in the clone's GatesFeed.ts readRegistry and readAsked, the per-read key variables (registryKey, askedKey) and the previous-read compare replaced by two closure-held {key, read} cells never cleared, each returned when the key repeats
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[37] 
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF3 a registry that fails, answers, then fails the same way again builds a new Failed and notifies
AssertionError: expected { …(2) } to not equal { …(2) }
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF3 and GF7 only; GF1, GF2, GF4, GF5, GF6 and GF8 stay green. The context's measured fact holds on this clone too: deleting only the two per-read clears (`registryKey = undefined;`, `askedKey = undefined;`) leaves all eight GF rows green (exit 0), because the snapshot's previous read is then a `Read` and a new Failed is built anyway; the clear protects against a memo that outlives its read, which this variant writes.

### memo-key-throws: the key's read throws out of stated, so a thrown error whose name cannot be read escapes the read; GF4 and GF8 fail
- variant: in the clone's GatesFeed.ts stated, the try and the catch that returns UNREADABLE_KEY removed, so the key is computed in the open
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[48] 
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF4 a registry whose thrown error cannot say its name does not throw and keeps its first Failed
Error: name threw
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF4 and GF8 only (`Error: name threw` out of the read); GF1, GF2, GF3, GF5, GF6 and GF7 stay green, their throws all being `Error`s whose name reads.

## Plan 11

- circular: refactor(95-11): state the unchanged-pair rule once as a writer over the parts | 950e33568729e30c1e1addd5e5ad8b5e458cdce9 | 244 files, no cycle

### pair-always-builds: the writer builds and sets on every call, so an unchanged pair builds a snapshot; PW1 fails
- variant: in the clone's ExternalStore.ts the line 'if (current[first] === a && current[second] === b) return;' deleted
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ExternalStore.pairWriter.test.ts
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ExternalStore.pairWriter.test.ts > makePairWriter > PW1 an unchanged pair notifies no listener, keeps the snapshot and builds nothing
AssertionError: expected { Object (status, reading) } to equal { Object (status, reading) }
```
- result: seen failing
- reach: PW1 is the one pair-writer row red (the unchanged pair builds once, replaces the snapshot and notifies once); PW2 to PW7 stay green, since each of them moves a part. The whole devtools project on the clone ran 2113 tests and failed 12: PW1, DiagnosticsFeed.test.ts F8, F9, F19, F27 and F33, DiagnosticsFeed.characterisation.test.ts FC3, FC4 and FC9, DiagnosticsFeed.superseded.test.ts SR1, DockModel.test.ts M21 and StatedRun.characterisation.test.ts SC5, the diagnostics feed rows that count a publish.

### pair-first-only: only the first part is compared, so a moved second part sets nothing; PW3 and PW5 fail
- variant: in the clone's ExternalStore.ts the guard 'current[first] === a && current[second] === b' reduced to 'current[first] === a'
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ExternalStore.pairWriter.test.ts
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ExternalStore.pairWriter.test.ts > makePairWriter > PW3 a moved second part sets once and builds once with the two parts
AssertionError: expected { Object (status, reading) } to deeply equal { Object (status, reading) }
```
- result: seen failing
- reach: PW3 and PW5 are the pair-writer rows red (a moved second part, and a fresh second part equal by value, set nothing); PW1, PW2, PW4, PW6 and PW7 stay green, since each of them keeps the second part or moves the first. The whole devtools project on the clone ran 2113 tests and failed 6: PW3, PW5, DiagnosticsFeed.test.ts F21, DiagnosticsFeed.characterisation.test.ts FC4, DockModel.test.ts (the diagnostics store moves once per key field) and DockModel.characterisation.test.ts (a collector answer that moves under a supplied activity), the diagnostics rows where only the reading moves.

### pair-publish: the writer publishes in place of setting, so a build that returns the held snapshot notifies; PW7 fails
- variant: in the clone's ExternalStore.ts makePairWriter's 'store.set(build(a, b))' replaced by 'store.publish(build(a, b))'
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ExternalStore.pairWriter.test.ts
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ExternalStore.pairWriter.test.ts > makePairWriter > PW7 a build that returns the held snapshot notifies no listener, since the write goes through set
AssertionError: expected 1 to equal +0
```
- result: seen failing
- reach: PW7 is the one row red in the whole devtools project (2113 tests, 1 failed): a build that returns the held snapshot is dropped by `set` and notified by `publish`. PW1 stays green under this variant, because the early return on an unchanged pair runs before the write, so the property the plan expected the reference row to pin is pinned by PW7, a row this plan added for it.

### pair-key-unconstrained: the second key is any key of the snapshot, so a third field and a repeated key compile and the two refusals fail
- variant: in the clone's ExternalStore.ts makePairWriter's 'Second extends Exclude<keyof S, First>' replaced by 'Second extends keyof S' and the second parameter's conditional type by 'Second'
- command: pnpm test:tstyche packages/devtools/test/model/ExternalStore.tst.ts
```
Error: Unused '@ts-expect-error' directive. ts(2578)
  120 |     threeParts,
  121 |     "status",
```
- result: seen failing
- reach: the file ran 7 tests and failed 2: the refusal of a snapshot with a third field (its `@ts-expect-error` is unused, TS2578) and the refusal of one key named twice (the repeated key is no longer refused, and its writer is typed from the wider key); the accepted twin and the four base tests stay green. The vitest rows are untouched by a type-only change.

## Plan 12

- circular: refactor(95-12): move each feed's held inputs and closed guard into the configure prologue | a615307ac7d66c9edb7d1ab3a260573d8e6c716f | 244 files, no cycle

## Plan 13

The prologue variants of plan 10 re-applied to the moved prologue, each written against `makeConfigure`'s body in a clone of HEAD, then the two variants of the prologue's own pins.

### prologue-write-after: the prologue holds the wanted inputs after the steps ran, so a configure nested in a step reads the older held inputs; CH1, CH2 and CH3 fail
- variant: in the clone's ConfigurePrologue.ts the two lines 'held = wanted;' and 'steps(wanted, before);' of makeConfigure's configure swapped: steps(wanted, before); held = wanted;
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigureHeld.characterisation.test.ts -t CH[123]
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 3 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ConfigureHeld.characterisation.test.ts > what a feed holds after a nested or a closed configure > CH1 a configure nested in the diagnostics feed's Starting notification leaves the feed holding the inner options
AssertionError: expected 3 to equal +0
```
- result: seen failing
- reach: the whole devtools project on the clone ran 2113 tests and failed 203 (plan 10's base run: 2106 tests, 204 failed; the 7 more tests are the pair writer's PW1 to PW7, all green here). Failed per file: DevtoolsDock.test.tsx 43, TimelineFeed.test.ts 32, GatesFeed.test.ts 20, DockModel.listeners.test.ts 19, DockModel.test.ts 17, QuestionsPanel.feed.characterisation.test.tsx 13, DockFrame.announce.characterisation.test.tsx 10, TimelineNotice.test.tsx 8, ConfigurePrologue.test.ts 4 (CP4, CP5, CP7, CP8), StatedRun.characterisation.test.ts 4, QuestionsPanel.thunk.test.tsx 4, GatesFeed.failures.test.ts 4 (GF5 to GF8, each failing with `expected Failed, read Unhanded`, as plan 10 found), ConfigureHeld.characterisation.test.ts 3 (CH1, CH2, CH3), ConfigureRule.test.ts 3 (CR4, CR20, CR22), DockFrame.stops.characterisation.test.tsx 3, TimelineLifetime.test.tsx 3, TimelineFeed.listeners.test.ts 3, useTimeline.inputs.characterisation.test.tsx 3, useTimeline.test.tsx 3, TimelineFeed.stop.test.ts 2, ConfigureFirstRender.characterisation.test.tsx 1, DiagnosticsScreens.test.tsx 1.
- reach: every file count equals plan 10's but one: ConfigurePrologue.test.ts failed 4 here and 5 on the base, CP3 being green now. The base CP3's positive control logged `steps(5,4) held=5`, the value the rule's `held` read inside the steps, which the swap breaks; the retargeted CP3 reads only how many times the steps ran and what `held()` returns after the configures settle, and the swap changes neither (it moves the write within one configure, and the write has happened when the configure returns), so CP3 stays green. The order of the write against the steps is read inside the steps by CP4 and CP5, and the throw by CP7. CP4, CP5 and CP7 are red as the plan names, with CP8. CH4, CH5 and CH6 stay green under this variant: the closed guard is untouched, so a configure after close still returns first.

### prologue-closed-after-normaliser: the closed guard runs after the normaliser, so a refused capacity throws after the scope closed; CH4, CP1 and SC12 fail
- variant: in the clone's ConfigurePrologue.ts makeConfigure's line 'if (owner.closed()) return;' moved after 'const wanted = rule.complete(raw);'
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigureHeld.characterisation.test.ts packages/devtools/test/model/ConfigurePrologue.test.ts -t CH[456]|CP1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ConfigureHeld.characterisation.test.ts > what a feed holds after a nested or a closed configure > CH4 a configure after the timeline feed's scope closed does not throw, reads nothing and publishes nothing, a refused capacity included
AssertionError: expected true to be false
```
- result: seen failing
- reach: the whole devtools project on the clone ran 2113 tests and failed 3: CH4 (the timeline's refused capacity throws once the scope closed), CP1 (the normaliser is called for a closed configure) and StatedRun.characterisation.test.ts SC12, the after-close rows the base run turned red. CH5 and CH6 stay green as on the base, by the same measured fact: `completeDiagnosticsOptions` and `completeGatesInputs` read no host code and cannot throw, so a guard after them still precedes every read and publish.
- reach: plan 10's base run of this variant failed 6 (CH4, CP1, CP2, CP3, CP8, SC12); CP2, CP3 and CP8 are green here. The base rows recorded each call of a hand-built rule in one log that began with the owner's `closed` read, so a guard that moved changed the log; the retargeted rows count the rule's own calls and no longer read the owner, so they do not see where the guard sits. The guard's position against the normaliser is read by CP1 (`completed()` is 0 for a closed configure) and, through a real feed, by CH4 and SC12, which are red.

### prologue-closed-guard-dropped: the closed guard is deleted, so a configure after the scope closed reads, holds and publishes; CH4, CH5, CH6 and CP1 fail
- variant: in the clone's ConfigurePrologue.ts makeConfigure's line 'if (owner.closed()) return;' deleted
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigureHeld.characterisation.test.ts packages/devtools/test/model/ConfigurePrologue.test.ts -t CH[456]|CP1
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 4 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ConfigureHeld.characterisation.test.ts > what a feed holds after a nested or a closed configure > CH4 a configure after the timeline feed's scope closed does not throw, reads nothing and publishes nothing, a refused capacity included
AssertionError: expected true to be false
```
- result: seen failing
- reach: CH4 (the refused capacity throws), CH5 (the `undefined` configure publishes `Off`) and CH6 (the publish reads the new registry, whose `instances()` throws) are all red, and CP1 with them. The whole devtools project on the clone ran 2113 tests and failed 9: CH4, CH5, CH6, CP1, DiagnosticsFeed.test.ts F25, DockModel.test.ts M36, GatesFeed.test.ts G36, StatedRun.characterisation.test.ts SC12 and TimelineFeed.test.ts TF24.
- reach: plan 10's base run of this variant failed 12; the three that are green here are CP2, CP3 and CP8, for the reason the previous block gives: the retargeted prologue rows no longer read the owner's `closed`, and CP1 is the row that reads the guard.

### prologue-hold-back: the rule names a writer of the held inputs again, so the rule's golden and the refusal of a hold literal fail
- variant: in the clone's ConfigurePrologue.ts ConfigureRule gains 'readonly hold?: (wanted: Held) => void;'
- command: pnpm test:tstyche packages/devtools/test/model/ConfigurePrologue.tst.ts
```
Error: Type 'ConfigureRule<string, number>' is not the same as type '{ readonly initial: number; readonly complete: (raw: string) => number; readonly same: (held: number, wanted: number) => boolean; }'.
  20 |
  21 | test("a rule holds the initial inputs, the normaliser and the sameness, and nothing else", () => {
```
- result: seen failing
- reach: the file ran 7 tests and failed 2 under `pnpm test:tstyche`: "a rule holds the initial inputs, the normaliser and the sameness, and nothing else" (the golden of the rule, `ConfigureRule<string, number>` is no longer the three-key literal) and "a rule naming a writer of the held inputs is refused" (the `@ts-expect-error` over the `hold` literal is unused, TS2578). The other five stay green by the measured fact that each states a shape the added key does not change: the configured pair, the owner, the parameters of `makeConfigure` (the rule is named there by its own type, which equals itself) and the refusals of a `held` and of a `closed` key. The rule's golden is the one golden of the rule among the file's pins.

### prologue-reader: held() answers the rule's initial inputs whatever was held, so the reader reads nothing the prologue wrote; CP8 fails
- variant: in the clone's ConfigurePrologue.ts makeConfigure's returned reader 'held: () => held' replaced by 'held: () => rule.initial'
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/ConfigurePrologue.test.ts -t CP8
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 1 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/ConfigurePrologue.test.ts > the configure prologue > CP8 held() reads the initial value before any configure, the last held value after, and the same inside and outside a step
AssertionError: expected [ 7, 7 ] to deeply equal [ 8, 9 ]
```
- result: seen failing
- reach: the whole devtools project on the clone ran 2113 tests and failed 210. In ConfigurePrologue.test.ts five rows fail: CP3, CP4, CP5, CP7 and CP8 (CP8 reads the initial value inside the steps, `[7, 7]` where `[8, 9]` was held). Beside them: ConfigureHeld.characterisation.test.ts CH2 and CH3, GatesFeed.failures.test.ts GF5 to GF8, ConfigureRule.test.ts CR4, CR14, CR20 and CR22, StatedRun.characterisation.test.ts SC1, SC2, SC3, SC7 and SC8, DiagnosticsFeed.test.ts F7, F16 and F19, DiagnosticsFeed.characterisation.test.ts FC7, DockModel.test.ts 18, DiagnosticsScreens.test.tsx D4 and D6, and the dock, timeline and questions files the write-after block lists. CH1, CH4, CH5 and CH6 stay green in the whole run (measured; no cause is claimed).

## Plan 14

- circular: refactor(95-14): publish the gates snapshot through the pair writer | ebcb4ef1bf3ebe62f64860a31486efb95bdbd7e1 | 244 files, no cycle

## Plan 15

- circular: refactor(95-15): keep each gates source's previous failure in one memo | 602bd22ddde2a7d94542b19c78f4810d0a39282c | 244 files, no cycle

### memo-reason-after: the memo stores and compares the throw's reason instead of its key, so two throws of one failure from two call sites build a new Failed; GF1 and GF5 fail
- variant: in the clone's GatesFeed.ts makeFailureMemo, 'key = outcome.failure.key' reads outcome.failure.reason, so the compared key is the reason
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[15]
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF1 a registry that throws one failure from two call sites keeps its first Failed and notifies nothing
AssertionError: expected { …(2) } to equal { …(2) }
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF1 and GF5 only; GF2, GF3, GF4, GF6, GF7 and GF8 stay green, the same two rows as the plan 10 block. The whole devtools project ran 2113 tests and failed 5: GF1, GF5 and, in GatesFeed.test.ts, T2, G38 and G43.

### memo-always-keep-after: the memo returns the previous read whenever it is Failed, whatever the key, so a different failure keeps the old text; GF2 and GF6 fail
- variant: in the clone's GatesFeed.ts makeFailureMemo, the '&& previousKey === key' term deleted from the keep test
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[26]
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF2 a registry that throws a different message builds a new Failed and notifies once
AssertionError: expected { …(2) } to not equal { …(2) }
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF2 and GF6 only; GF1, GF3, GF4, GF5, GF7 and GF8 stay green, the same two rows as the plan 10 block. The whole devtools project ran 2113 tests and failed 5: GF2, GF6 and, in GatesFeed.test.ts, T2, G38 and G45.

### memo-remembers-after: the memo keeps a closure-held last Failed with its key, never forgotten, and returns it when the key repeats, so a failure that is read, answered and read again the same way keeps the old Failed; GF3 and GF7 fail
- variant: in the clone's GatesFeed.ts makeFailureMemo, the per-read key and the previous-read compare replaced by one closure-held {key, read} cell that no read clears, returned when the key repeats
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[37]
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF3 a registry that fails, answers, then fails the same way again builds a new Failed and notifies
AssertionError: expected { …(2) } to not equal { …(2) }
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF3 and GF7 only; GF1, GF2, GF4, GF5, GF6 and GF8 stay green, the same two rows as the plan 10 block. The whole devtools project ran 2113 tests and failed 2, those two. Deleting only the memo's per-read forget (`key = undefined;`) leaves the whole project green (2113 of 2113), as the base's two key clears did: the snapshot's previous read is then a `Read` and a new `Failed` is built anyway; the forget protects against a memo that outlives its read, which this variant writes.

### memo-key-throws-after: the key's read throws out of stated, so a thrown error whose name cannot be read escapes the read; GF4 and GF8 fail
- variant: in the clone's GatesFeed.ts stated, the try and the catch that returns UNREADABLE_KEY removed, so the key is computed in the open
- command: pnpm exec vitest run --project devtools packages/devtools/test/model/GatesFeed.failures.test.ts -t GF[48]
```
⎯⎯⎯⎯⎯⎯⎯ Failed Tests 2 ⎯⎯⎯⎯⎯⎯⎯
 FAIL  |devtools| test/model/GatesFeed.failures.test.ts > the gates feed's kept failure > GF4 a registry whose thrown error cannot say its name does not throw and keeps its first Failed
Error: name threw
```
- result: seen failing
- reach: the whole of GatesFeed.failures.test.ts on the clone failed GF4 and GF8 only (`Error: name threw` out of the read); GF1, GF2, GF3, GF5, GF6 and GF7 stay green, the same two rows as the plan 10 block. The whole devtools project ran 2113 tests and failed 6: GF4, GF8, GatesFeed.test.ts T3 and G46, QuestionsPanel.feed.characterisation.test.tsx 18 and QuestionsPanel.thunk.test.tsx Q2 (each hands a thrown value whose name or rendering throws).

- circular: fix(95): WR-02 pin that an input the gate calls the same never reaches the held cell | 8a4dab90a0dc0f42acb375695e11426ec0948c61 | 244 files, no cycle

- circular: fix(95): WR-01 the failure memo takes and clears its key before the host call runs | 51bbc54d12246b9aff8836a23fd3fd19f359d4a8 | 244 files, no cycle

- circular: fix(95): WR-01 the failure memo no longer clears its key, so a nested read under the held failure's key publishes nothing | 6c5f9a061f23913d105968ac714dcba54faaa9b6 | 244 files, no cycle

- circular: fix(95): WR-01 a read the host code overtakes with a configure publishes nothing, and each failure keeps the key that decided it | 752840e959a0acf9f5afa59e43c21b60193a0101 | 244 files, no cycle

- circular: fix(95): WR-01 each configure's token is an object compared by identity, so the overtaken-read rule leaves no equivalent mutant | 11172d4f50bded60472adb017aa6d086a40f40fc | 244 files, no cycle
