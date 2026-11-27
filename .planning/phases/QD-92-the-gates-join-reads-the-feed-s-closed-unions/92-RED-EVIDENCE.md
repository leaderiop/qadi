# Phase 92 red evidence

What each check of this phase was seen to do when it should fail. Every block is written by `92-check.mjs` (`variant`,
`madge-probe`, `circular --record`) as a run happens, in run order, under the heading of the plan that ran it. No earlier block
is rewritten. A run that passed is written as `result: passed, not evidence` and counts for nothing.

## Plan 02

The phase check was added in this plan. Its own self-test drives every judge with planted text; the checks it holds are seen
failing on scratch variants in the plans that follow, under their own headings.

## Plan 03

The three madge probes of the unions' home, run on scratch clones before any move, and every kept mode of the phase check seen failing once. Each block names its edit and quotes the failing text.

## Madge verdicts of the three homes

### probe (a): the three declarations move into Gates.ts and GatesFeed.ts imports them
- scratch: madge-a at f9e84c18d7
- edit: move RegistryRead, AskedRead and GatesSnapshot verbatim from GatesFeed.ts into Gates.ts after GateRegistryLike; GatesFeed.ts imports AskedRead and RegistryRead as values and GatesSnapshot as a type from ./Gates.ts and drops its effect/Data import; DockModel.ts imports its three types from ./Gates.ts
- expected: no cycle
- observed: no cycle
- verdict: as expected
- madge output:

```text

> qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd92/madge-a
> madge --circular --extensions ts,tsx packages/*/src

Processed 246 files (998ms) (68 warnings)



- Finding files
✔ No circular dependency found!
```

### probe (b): Gates.ts imports GatesSnapshot from GatesFeed.ts as a type
- scratch: madge-b at f9e84c18d7
- edit: add import type { GatesSnapshot } from "./GatesFeed.ts"; and one use of it to Gates.ts
- expected: a cycle through Gates.ts and GatesFeed.ts
- observed: 2 cycles: Diagnostics.ts > Gates.ts > GatesFeed.ts; Gates.ts > GatesFeed.ts
- verdict: as expected
- madge output:

```text

> qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd92/madge-b
> madge --circular --extensions ts,tsx packages/*/src

Processed 246 files (978ms) (68 warnings)

1) devtools/src/model/Diagnostics.ts > devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts
2) devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts

 ELIFECYCLE  Command failed with exit code 1.

- Finding files
✖ Found 2 circular dependencies!
```

### probe (c): Gates.ts imports isUnsampled from DiagnosticsFeed.ts
- scratch: madge-c at f9e84c18d7
- edit: add import { isUnsampled } from "./DiagnosticsFeed.ts"; and one use of it to Gates.ts
- expected: a cycle through Gates.ts, DiagnosticsFeed.ts and Diagnostics.ts
- observed: 1 cycles: Diagnostics.ts > Gates.ts > DiagnosticsFeed.ts
- verdict: as expected
- madge output:

```text

> qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd92/madge-c
> madge --circular --extensions ts,tsx packages/*/src

Processed 246 files (971ms) (68 warnings)

1) devtools/src/model/Diagnostics.ts > devtools/src/model/Gates.ts > devtools/src/model/DiagnosticsFeed.ts

 ELIFECYCLE  Command failed with exit code 1.

- Finding files
✖ Found 1 circular dependency!
```

### probe (a) note

Probe (a) imports three names as types from `./Gates.ts` into the feed (`AskedQuestionLike`, `GateRegistryLike`, `GatesSnapshot`) and the two reads as values. `GateInstanceLike` is left out because nothing left in the feed reads it once the three declarations move, and the compiler's unused-binding check would reject it. The verdict above is on the whole `packages/*/src`, the scope `pnpm circular` reads.

## Each mode seen failing

Each variant below is a scratch clone at the head the plan ran on, one edit applied by hand, and the mode run in the clone (a variant block), or the real run at that head (a real-run block). The failing text is quoted from the run.

### scan-ids: a requirement id in a comment of Gates.ts
- scratch: v-ids at 5dcd72e040
- edit: added the comment line // GJOIN-04 reads the feed unions to packages/devtools/src/model/Gates.ts
- diff: e9a24391c35b6483802091333b029126fa06b3801ee3b6c7c67820c7ac8eac12 (1 files, +2 -0)
- run: script scan-ids
- exit: 1
- result: seen failing
- failing text: packages/devtools/src/model/Gates.ts:374 names a requirement id: // GJOIN-04 reads the feed unions

### scan-forbidden: an as cast in Gates.ts
- scratch: v-forbidden at 5dcd72e040
- edit: added the line const x = y as unknown; to packages/devtools/src/model/Gates.ts
- diff: 72f9613eb9ac061310a7efeac1f6a0d62b8212e04d0ba5d5ae027bad670b036f (1 files, +2 -0)
- run: script scan-forbidden
- exit: 1
- result: seen failing
- failing text: packages/devtools/src/model/Gates.ts:374 uses an as cast: const x = y as unknown;

### gatesfeed-body-held: one character changed in GatesFeed.ts below its import block
- scratch: v-body at 5dcd72e040
- edit: changed hands over to hands ovr in the doc line of GatesFeedInputs in packages/devtools/src/model/GatesFeed.ts
- diff: d22e77fdd000b0ed6acae943c2c3160681d9493138b799ead774f5fd6ec2567f (1 files, +1 -1)
- run: script gatesfeed-body-held
- exit: 1
- result: seen failing
- failing text: packages/devtools/src/model/GatesFeed.ts does not hold the inputs doc line: /** What a host hands over: a registry to watch and a thunk to read, both its own. */

### gatesfeed-body-held: one character changed inside makeGatesFeed
- scratch: v-body2 at 5dcd72e040
- edit: changed held to hold in the first line of the body of makeGatesFeed in packages/devtools/src/model/GatesFeed.ts
- diff: fc7f302d8e34e11652ec7e533de3e9451238b994448c9f5741c0230f42fe1cfe (1 files, +1 -1)
- run: script gatesfeed-body-held
- exit: 1
- result: seen failing
- failing text: packages/devtools/src/model/GatesFeed.ts: the text from the inputs doc line differs from the base's, at its line 84: let hold = completeGatesInputs({});
- failing text: packages/devtools/src/model/GatesFeed.ts holds something besides imports before its inputs doc line
- failing text: the ./Gates.ts value imports are none, not AskedRead, RegistryRead

### circular: Gates.ts imports GatesSnapshot from GatesFeed.ts
- scratch: v-circ at 5dcd72e040
- edit: added import type { GatesSnapshot } from ./GatesFeed.ts and export type ProbeSnapshot = GatesSnapshot to packages/devtools/src/model/Gates.ts (probe b)
- diff: ef0af92b24ef8352a941e5626dccf0ffee627d8b82d54bbced10b3620285804f (1 files, +3 -0)
- run: script circular
- exit: 1
- result: seen failing
- failing text: pnpm circular exited 1 and did not print No circular dependency found: > qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd92/v-circ | > madge --circular --extensions ts,tsx packages/*/src | Processed 246 files (1s) (68 warnings)

### trailers: a message carrying two trailer lines
- scratch: v-trailers at 5dcd72e040
- edit: planted-message.txt, a message with the owner trailer line twice
- diff: e1b14fa45a6b2bfb32e16bcd72cbfdfa3d3a3749f41d71ea5d720b89e9a425e5 (1 files, +4 -0)
- run: script trailers --message planted-message.txt
- exit: 1
- result: seen failing
- failing text: the message has 2 Co-Authored-By lines, not one

### commit: a subject of the table that no commit carries yet
- scratch: v-commit at 5dcd72e040
- edit: asked for the plan 06 subject, which no commit of the clone carries
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script commit test(92-06): pin every combination of the join's inputs on the base packages/devtools/test/model/Gates.join.characterisation.test.ts
- exit: 1
- result: seen failing
- failing text: 0 commits since phase_base have the subject: test(92-06): pin every combination of the join's inputs on the base

### unchanged: one character changed in the devtools barrel
- scratch: v-unchanged at 5dcd72e040
- edit: changed model to modle in the first doc line of packages/devtools/src/index.ts
- diff: b90c4a9addccd230dc27f6447aa80e5e2d8d8f101c57e069d6231140539bf7a8 (1 files, +1 -1)
- run: script unchanged packages/devtools/src/index.ts
- exit: 1
- result: seen failing
- failing text: packages/devtools/src/index.ts differs from phase_base

### base: a clone whose planning anchor is not an ancestor
- scratch: v-base at 75a98d848d
- edit: reset the clone (soft, so the working tree keeps the phase records) to the parent of the planning anchor 1f7af93d
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script base
- exit: 1
- result: seen failing
- failing text: 1f7af93d is not an ancestor of HEAD
- failing text: phase_base is not an ancestor of HEAD

### circular: the cycles madge names for the same edit
- scratch: v-circ at 5dcd72e040
- edit: the same edit as above (probe b), run as the circular kind so the cycles are quoted
- diff: ef0af92b24ef8352a941e5626dccf0ffee627d8b82d54bbced10b3620285804f (1 files, +3 -0)
- run: circular
- exit: 1
- result: seen failing
- failing text: 1) devtools/src/model/Diagnostics.ts > devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts
- failing text: 2) devtools/src/model/Gates.ts > devtools/src/model/GatesFeed.ts
### shape: real run at 5dcd72e040
- run: node 92-check.mjs shape
- exit: 1
- result: seen failing
- failing text: packages/devtools/src/model/DockModel.ts:65 still holds JoinInput
- failing text: packages/devtools/src/model/DockModel.ts:265 still holds registryInput
- failing text: packages/devtools/src/model/DockModel.ts:265 still holds JoinInput

### golden-held: real run at 5dcd72e040
- run: node 92-check.mjs golden-held
- exit: 1
- result: seen failing
- failing text: packages/devtools/test/model/Gates.join.characterisation.test.ts does not exist

### barrel: real run at 5dcd72e040
- run: node 92-check.mjs barrel
- exit: 1
- result: seen failing
- failing text: packages/devtools/src/index.ts holds 0 copies of: export { AskedRead, RegistryRead } from "./model/Gates.ts";
- failing text: packages/devtools/src/index.ts holds 0 copies of: export type { AskedQuestionLike, GateInstanceLike, GateRegistryLike, GatesSnapshot } from "./model/Gates.ts";
- failing text: packages/devtools/src/index.ts holds 0 copies of: export { makeGatesFeed } from "./model/GatesFeed.ts";

### pins: real run at 5dcd72e040
- run: node 92-check.mjs pins
- exit: 1
- result: seen failing
- failing text: scripts/check-house-style.mjs does not hold "packages/devtools/test/model/Gates.tst.ts": { callable: 2, constructable: 0 }, directly after the Diagnostics.tst.ts row
- failing text: AGENTS.md does not hold the Gates.tst.ts row directly after the Diagnostics.tst.ts row
- failing text: 0 commits since phase_base have the subject: test(92-11): pin the two input states the join cannot be given

### rows: real run at 5dcd72e040
- run: node 92-check.mjs rows
- exit: 1
- result: seen failing
- failing text: .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-ROWS.md does not exist

### changesets: real run at 5dcd72e040
- run: node 92-check.mjs changesets
- exit: 1
- result: seen failing
- failing text: 0 changesets are added since phase_base, not one
- failing text: .changeset/devtools-gates-join-reads-the-feed.md is not added since phase_base

### records --close: real run at 5dcd72e040
- run: node 92-check.mjs records --close
- exit: 1
- result: seen failing
- failing text: spec/README.md holds no row | CCR-QD-484 |
- failing text: spec/behaviors/28-devtools-screens.md holds 0 headings ## BEH-QD-796:, not one
- failing text: spec/behaviors/28-devtools-screens.md holds 0 headings ## BEH-QD-797:, not one


## Plan 05

The rows the earlier-phase checks predict this phase moves were rehearsed on a clone at the base with every later subject of the table planted in order, and the script then seen failing twice: once on a moved line before its subject exists, once on a run no row names. Each block names its edit and quotes the failing text.

## The earlier-phase checks seen failing

### earlier-moved-early
- scratch: earlier-moved-early at d24f5a1b9c
- edit: in packages/devtools/src/model/DockModel.ts replaced supplied === undefined && isUnsampled(status) with isUnsampled(status), committed in the clone under a subject outside the table, so the join's subject does not exist yet
- diff: 99c515515281f3d4bb0598c8ad745a1a15bf9896fd68e8d19fb04b37ea248235 (1 files, +1 -1)
- run: script 92-earlier-checks.mjs
- exit: 1
- result: seen failing
- failing text: 85-check.mjs three-predicates: expected exit 0, got exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once
- failing text: 85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
- failing text: 85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once

### earlier-unrowed
- scratch: earlier-unrowed at 6c32cf46ab
- edit: added the run mk("p86", "86-check.mjs", "owner-shape", "--again") to RUNS in 92-earlier-checks.mjs with no LEDGER row
- diff: 10bf5e3e8238fb4907f31e45721aa4176721ec42abaf696f7b85f13c29c7f519 (1 files, +1 -0)
- run: script 92-earlier-checks.mjs
- exit: 1
- result: seen failing
- failing text: unexpected run: 86-check.mjs owner-shape --again
- failing text: 85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
- failing text: 85-check.mjs three-predicates: exit 0: three-predicates: the questions guard, the one shared reader and the hydration key stay distinct

## Plan 07

The golden of plan 06 and the quiet row of this plan, each seen failing on a scratch clone at the head the plan ran on. A variant's block quotes the first failure its test stops at; the cells below are the full set, found by running the same scratch clone with the golden's loop collecting every failing cell instead of stopping at the first (the collecting edit is scratch only and is not in the variant's diff).

- golden-precedence fails on 4 cells, one per registry state, all `asked=Failed supplied=absent poll=unsampled`: the thunk's failure is shadowed by the unsampled flag, so the questions view reads `Unsampled` where `Failed: thunk threw` is expected.
- golden-registry-claim fails on 9 cells, all `registry=Failed`: every cell with rows (`supplied=listed` with each of the four asked states and both poll states, and `asked=Listed supplied=absent poll=sampled`), where each row's `asking` is a list where `undefined` is expected.
- golden-shared-empty (a fourth variant, taken so the golden's second title is seen failing too) fails the second test: a registry that is absent or failed no longer hands over one shared empty list.
- quiet-raw-flag fails both the new row and M34: with the fold dropped, a Starting to Live flip with supplied questions changes the snapshot reference. The row's own assertion on the reference fails before its heard count is returned.

### golden-precedence
- scratch: v07 at 479484f249
- edit: in Gates.ts's questionsViewOf, tested input.unsampled before input.questionsFailed (the thunk's failure and the unsampled flag swap precedence)
- diff: 8ec76fc11fbc9030ced3b9c560e345b131539f5690f65f0ac7872313fc62c5ce (1 files, +4 -4)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.characterisation.test.ts :: the join's inputs every combination of the two reads, the supplied questions and the poll's flag decides the same two views and rows
- failing text: AssertionError: registry=Unwatched asked=Failed supplied=absent poll=unsampled: expected { gates: 'Absent', …(4) } to deeply equal { gates: 'Absent', …(4) }

### golden-registry-claim
- scratch: v07b at 479484f249
- edit: in Gates.ts's joinQuestions, computed asking with instancesAsking even when input.failed is set (a failed registry read still claims who asks)
- diff: 1178fb9a03a9a737f9c3afad5d0b4a1a1d2167474cbdf3a08cc4a0ab86c4e5fd (1 files, +1 -2)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.characterisation.test.ts :: the join's inputs every combination of the two reads, the supplied questions and the poll's flag decides the same two views and rows
- failing text: AssertionError: registry=Failed asked=Unhanded supplied=listed poll=unsampled: expected { …(5) } to deeply equal { …(5) }

### quiet-raw-flag
- scratch: v07c at 479484f249
- edit: in DockModel.ts's questions key, set unsampled to isUnsampled(status) with the supplied === undefined fold dropped
- diff: 99c515515281f3d4bb0598c8ad745a1a15bf9896fd68e8d19fb04b37ea248235 (1 files, +1 -1)
- run: vitest --project devtools packages/devtools/test/model/DockModel.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/DockModel.test.ts :: the questions store (M32, M32 b, M34, M36, M47, P2) M34: a supplied question list keeps one snapshot while the poll goes from Starting to Live
- seen failing: packages/devtools/test/model/DockModel.test.ts :: the questions store (M32, M32 b, M34, M36, M47, P2) the questions store moves once per key field
- failing text: AssertionError: expected { gates: { _tag: 'Absent' }, …(2) } to equal { gates: { _tag: 'Absent' }, …(2) }
- failing text: AssertionError: a status flip with supplied questions keeps the snapshot: expected { gates: { _tag: 'Absent' }, …(2) } to equal { gates: { _tag: 'Absent' }, …(2) }

### golden-shared-empty
- scratch: v07d at 479484f249
- edit: in Gates.ts's joinQuestions, replaced the shared NO_INSTANCES with a fresh empty array per call (a registry that is absent or failed no longer hands over one shared list)
- diff: 5235610f5ae025f03621394a21a28b437ae65f1956d840fd9e599a749bf43627 (1 files, +1 -1)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.characterisation.test.ts :: the join's inputs a registry that is absent or could not be read hands over one shared empty list, and a read registry its own array
- failing text: AssertionError: expected [] to equal []

## Plan 08

The move of the gates feed's two reads and its snapshot into the join's module, and the barrel regroup, in commit 5829b7dc. The graph verdict is the first block below; the surface compare is the second.

### circular: refactor(92-08): declare the gates feed's two reads and its snapshot beside the join
- commit: 5829b7dca2d2c350db3b443823648e2bf3c118a6
- head: 5829b7dca2d2c350db3b443823648e2bf3c118a6
- run: pnpm circular
- exit: 0
- madge: Processed 246 files (816ms) (68 warnings)

### surface compare and api-surface: refactor(92-08): declare the gates feed's two reads and its snapshot beside the join
- commit: 5829b7dca2d2c350db3b443823648e2bf3c118a6
- run: node 92-check.mjs barrel (builds, then compares the built declarations with 92-surface-base.json by name and kind)
- exit: 0
- result: barrel: the four lines are in place, the built surface equals the base and gate 13 documents 943

## Plan 09

The join pin pair of the input type, planted on a scratch clone at the head this plan started on, before the join changes. The positive twin fails there because the base input does not accept the new input; the registry pair passes on the base because it pins a refusal the base already makes.

### join-pin-red
- scratch: red-join at 3be79a288e
- edit: the type pins planted before the join's input changes
- diff: 8dd797008d7a986d79fed05c50d1901b14b43e7f70eaf40515a024e25d8f1fa2 (1 files, +23 -0)
- run: tstyche packages/devtools/test/model/Gates.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.tst.ts :: the join's input cannot carry supplied questions and an unsampled flag together
- failing text: Error: Expression is not callable with the given argument.
- failing text: Error: Expression is not callable with the given argument.

## Plan 10

The rewrite commit's graph verdict, the rows ledger, and the five variants of the join's new arms, each run on a scratch clone against the landed code.

### circular: refactor(92-09): the join reads the feed's two reads through two matchers
- commit: a01b9b8d9a35f2f067d0e69f7103d11c260a3292
- head: 0e16ac1de11d72059f384f86159a8046eead65fa
- run: pnpm circular
- exit: 0
- madge: Processed 246 files (809ms) (68 warnings)

### fromasked-failed-withheld
- scratch: v10a at 0e16ac1de1
- edit: in Gates.ts's fromAsked, the Failed arm returns QUESTIONS_UNSAMPLED while the poll is unsampled (a failed thunk read is withheld like the other two)
- diff: b4b184e145141e4c75a2ae8e025a5f85dbe22afea0b030b054ec5524d33b1f4c (1 files, +1 -1)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.characterisation.test.ts :: the join's inputs every combination of the two reads, the supplied questions and the poll's flag decides the same two views and rows
- failing text: AssertionError: registry=Unwatched asked=Failed supplied=absent poll=unsampled: expected { gates: 'Absent', …(4) } to deeply equal { gates: 'Absent', …(4) }

### fromregistry-failed-claims
- scratch: v10b at 0e16ac1de1
- edit: in Gates.ts's fromRegistry, the Failed arm answers askingOf with [] (a registry nobody could read claims nothing is mounted)
- diff: bd68c5b81b908be8ce62c5ed6c1475b68cc4559898ee77af2362c4ecd18fa646 (1 files, +1 -1)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.characterisation.test.ts :: the join's inputs every combination of the two reads, the supplied questions and the poll's flag decides the same two views and rows
- failing text: AssertionError: registry=Failed asked=Unhanded supplied=listed poll=unsampled: expected { …(5) } to deeply equal { …(5) }

### fromregistry-read-copies
- scratch: v10c at 0e16ac1de1
- edit: in Gates.ts's fromRegistry, the Read arm hands [...instances] to the listing instead of the registry's own array
- diff: e5e53a3446a6f4ca3736a890d366c8f16fd3c07391b03e74b89df6c147927eda (1 files, +1 -1)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.characterisation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.characterisation.test.ts :: the join's inputs every combination of the two reads, the supplied questions and the poll's flag decides the same two views and rows
- seen failing: packages/devtools/test/model/Gates.join.characterisation.test.ts :: the join's inputs a registry that is absent or could not be read hands over one shared empty list, and a read registry its own array
- failing text: AssertionError: registry=Empty asked=Unhanded supplied=absent poll=unsampled: expected { gates: 'Empty', …(4) } to deeply equal { gates: 'Empty', …(4) }
- failing text: AssertionError: expected [] to equal []

### fold-flag-kept
- scratch: v10d at 0e16ac1de1
- edit: in Gates.ts's joinSourcesOf, the supplied branch returns unsampled: pollUnsampled instead of false (the fold keeps the flag for supplied questions)
- diff: cd501ff3212066536eb7193f913af2b38fbe964e814cd514965e106b74714835 (1 files, +1 -1)
- run: typecheck
- exit: 2
- result: seen failing
- failing text: packages/devtools/src/model/Gates.ts(372,7): error TS2322: Type '{ feed: GatesSnapshot; supplied: readonly AskedQuestionLike[]; unsampled: boolean; }' is not assignable to type 'JoinSources'.
- tsc: packages/devtools/src/model/Gates.ts TS2322 x1

### key-raw-flag
- scratch: v10e at 0e16ac1de1
- edit: in DockModel.ts's questions key, the literal { feed: gatesFeed.getSnapshot(), supplied: held.reading?.questions, unsampled: isUnsampled(shownReading.getSnapshot().status) } replaces the joinSourcesOf call (the poll's flag is not folded)
- diff: dd56806a58e43463e6ebe662dc623b39eb43e802633388b5e8a3c6a027c45950 (1 files, +5 -5)
- run: vitest --project devtools packages/devtools/test/model/DockModel.test.ts -t the questions store moves once per key field
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/DockModel.test.ts :: the questions store (M32, M32 b, M34, M36, M47, P2) the questions store moves once per key field
- failing text: AssertionError: a status flip with supplied questions keeps the snapshot: expected { gates: { _tag: 'Absent' }, …(2) } to equal { gates: { _tag: 'Absent' }, …(2) }

### key-raw-flag-typecheck
- scratch: v10e at 0e16ac1de1
- edit: the same edit as key-raw-flag, run under the compiler: the literal is assignable to neither member of JoinSources
- diff: dd56806a58e43463e6ebe662dc623b39eb43e802633388b5e8a3c6a027c45950 (1 files, +5 -5)
- run: typecheck
- exit: 2
- result: seen failing
- failing text: packages/devtools/src/model/DockModel.ts(62,3): error TS6133: 'joinSourcesOf' is declared but its value is never read.
- failing text: packages/devtools/src/model/DockModel.ts(349,7): error TS2322: Type '{ feed: GatesSnapshot; supplied: readonly AskedQuestionLike[] | undefined; unsampled: boolean; }' is not assignable to type 'JoinSources'.
- tsc: packages/devtools/src/model/DockModel.ts TS2322 x1
- tsc: packages/devtools/src/model/DockModel.ts TS6133 x1

## Plan 11

The type pins of the join and the budget and surface pins around them, each seen failing on a scratch clone against the landed commit.

### registry-failed-widened
- scratch: v11a at 021658f4b4
- edit: RegistryRead's Failed member in Gates.ts gains readonly instances?: ReadonlyArray<GateInstanceLike> (a registry read that carries guards and a failure together can be written)
- diff: 67002f6c72970d0e0ecce06e510e57c64ddc0f80fa297ad842b4ed52720d7b1a (1 files, +1 -1)
- run: tstyche packages/devtools/test/model/Gates.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.tst.ts :: a registry read cannot carry guards and a failure together
- failing text: Error: Expression is callable with the given argument.
- failing text: Error: Expression is callable with the given argument.

### join-input-flattened
- scratch: v11b at 021658f4b4
- edit: JoinSources in Gates.ts becomes one flat member with supplied: ReadonlyArray<AskedQuestionLike> | undefined and unsampled: boolean (supplied questions with an unsampled flag can be written)
- diff: df9ad0ef01cdae2c22850ac378f2d4e02b5506a46c1549c1737366c6f5cfecc4 (1 files, +5 -11)
- run: tstyche packages/devtools/test/model/Gates.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.tst.ts :: the join's input cannot carry supplied questions and an unsampled flag together
- failing text: Error: Expression is callable with the given argument.
- failing text: Error: Expression is callable with the given argument.

### budget-miscounted
- scratch: v11c at 021658f4b4
- edit: the NOT_CALLABLE_PIN_BUDGET row of Gates.tst.ts counts callable: 3 instead of 2
- diff: 77786e9626e3aa3a28a18d7d8b900ef1872743dcc4f79ea572a529c01bc9367c (1 files, +1 -1)
- run: house-style
- exit: 1
- result: seen failing
- failing text: packages/devtools/test/model/Gates.tst.ts  [not-callable-pin] 2 negative callable and 0 negative constructable pin(s); NOT_CALLABLE_PIN_BUDGET says 3 and 0.
- failing text:     A negative pin on a function that returns an Effect states its refusal through the parameter type, and every negative pin has a positive twin; then update the budget and AGENTS.md section 6's table together.
- failing text: AGENTS.md  [not-callable-pin-table] section 6 lists packages/devtools/test/model/Gates.tst.ts (2, 0), which NOT_CALLABLE_PIN_BUDGET does not match.

### twin-dropped
- scratch: v11d at 021658f4b4
- edit: Gates.tst.ts loses the positive twin of the join pin (the toBeCallableWith line with unsampled: false)
- diff: 690ab7dbe95ea8312f24b5d47f95ecf23b696a510f060cf264689ec529a36bca (1 files, +0 -1)
- run: house-style
- exit: 1
- result: seen failing
- failing text: packages/devtools/test/model/Gates.tst.ts:29  [not-callable-control] a negative pin with no positive twin (toBeCallableWith value joinQuestions); add the same subject with the arguments made valid, so the pin is seen to fail for the reason it names.
- failing text: 1 house-style violation(s). See AGENTS.md.

### fold-exported
- scratch: v11e at 021658f4b4
- edit: the devtools barrel exports joinSourcesOf from ./model/Gates.ts, so surface.tst.ts's directive is unused
- diff: cc30c6970ead7956aa99bb8beecf47b01f12cbab0a6910de0cd12f1e4d6d889d (1 files, +2 -0)
- run: typecheck
- exit: 1
- result: seen failing
- failing text: packages/devtools/test/surface.tst.ts(178,1): error TS2578: Unused '@ts-expect-error' directive.
- tsc: packages/devtools/test/surface.tst.ts TS2578 x1

### input-exported
- scratch: v11f at 021658f4b4
- edit: the devtools barrel exports type JoinSources from ./model/Gates.ts, so surface.tst.ts's directive is unused
- diff: 783104e670f715c0961a9adebdd5e7350b0921ce79160568b7854d5a2ad80f68 (1 files, +2 -0)
- run: typecheck
- exit: 1
- result: seen failing
- failing text: packages/devtools/test/surface.tst.ts(181,1): error TS2578: Unused '@ts-expect-error' directive.
- tsc: packages/devtools/test/surface.tst.ts TS2578 x1

## Plan 15

The test that kills the one new open mutant of the mutation close, seen failing on a scratch clone at the head the plan ran on.

### sources-flag-kept
- scratch: v15a at 25541118d4
- edit: joinSourcesOf hands the join unsampled: true when a list is supplied (the open mutant at Gates.ts line 372, BooleanLiteral false to true)
- diff: e87286fdb069d1b92016605622d9bd640bbb48419b90ec5b90577625fdc8936a (2 files, +25 -1)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.mutation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.mutation.test.ts :: joinSourcesOf: the poll's lack of a sample reaches the join only when nothing is supplied drops the flag when a list is supplied, empty or not
- failing text: AssertionError: expected true to equal false

### sources-flag-passed-through
- scratch: v15b at 154535f932
- edit: joinSourcesOf hands the join unsampled: false when nothing is supplied (the poll's flag dropped)
- diff: 6921987a90dd51ab65b5aae9b0b82b9278ca1e089670d76d244595f727eac337 (1 files, +1 -1)
- run: vitest --project devtools packages/devtools/test/model/Gates.join.mutation.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.join.mutation.test.ts :: joinSourcesOf: the poll's lack of a sample reaches the join only when nothing is supplied carries the flag through when nothing is supplied
- failing text: AssertionError: expected false to equal true

## Review fix 1

The row that holds a forged registry failure through the join, seen failing on a scratch clone at the head the fix landed on.

### failed-registry-forged-reads-guards
- scratch: v92r1 at 9acde650ba
- edit: in Gates.ts's fromRegistry, the Failed arm lists the guards a forged read carries (instances read off the read, and every row asked through listing) instead of the shared empty constant and an asking of undefined
- diff: c69d29980737fe767b102d4dec60669c7b5971428002b1b148b24fe1647dd018 (1 files, +2 -5)
- run: vitest --project devtools packages/devtools/test/model/Gates.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/devtools/test/model/Gates.test.ts :: joinQuestions: the panel's rows, decided once a registry that could not be read is Failed with its reason, lists no guard and makes no claim in any row
- seen failing: packages/devtools/test/model/Gates.test.ts :: joinQuestions: the panel's rows, decided once a failed registry read forged to carry guards still lists none and makes no claim in any row
- failing text: AssertionError: expected [ [] ] to deeply equal [ undefined ]
- failing text: AssertionError: expected [ { kind: 'Can', …(3) } ] to deeply equal []
