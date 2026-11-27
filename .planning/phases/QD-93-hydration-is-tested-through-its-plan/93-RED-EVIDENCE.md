# Phase 93 red evidence

What each check of this phase was seen to do when it should fail. Every block is written by `93-check.mjs` (`variant`,
`circular --record`) as a run happens, in run order, under the heading of the plan that ran it. No earlier block is rewritten.
A run that passed is written as `result: passed, not evidence` and counts for nothing: such a block is never cited, and the
check that wrote it exits 1.

## Plan 02

The phase check was added in this plan. Its own self-test drives every judge with planted text; the checks it holds are seen
failing on scratch variants in the plans that follow, under their own headings.

## Plan 03

The rows ledger was cross-checked against vitest's own title report at `phase_base`, and every kept mode of the phase check was seen
failing once on a scratch clone at the head the plan ran on. Each block names its edit and quotes the failing text. A block's label
starts with the name of its mode, as the close reads it. The modes `shape`, `seam`, `stryker`, `changesets`, `records`, `rows` and
`close` fail on the base by construction; their blocks show the reasons the mode exists for.

### Each mode seen failing

### base: a clone on the branch arch-wave-17-x
- scratch: v-base at 0250c48137
- edit: renamed the clone's branch from arch-wave-17 to arch-wave-17-x
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script base
- exit: 1
- result: seen failing
- failing text: the branch is arch-wave-17-x, not arch-wave-17

### commit: the ledger commit that also adds a stray file
- scratch: v-commit at 399c4aebc7
- edit: planted the ledger commit again with packages/react/stray.txt added beside 93-ROWS.md
- diff: 32db4328eb8c748642a5f765d7680fe9fdbd5a3a4aa2ee9381754d03d87829f7 (1 files, +1 -0)
- run: script commit docs(93-03): record the base titles of the touched test files .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-ROWS.md
- exit: 1
- result: seen failing
- failing text: the commit holds .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-ROWS.md, packages/react/stray.txt, not .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-ROWS.md
- failing text: the commit holds packages/react/stray.txt, which the phase table does not give for the subject

### unchanged: a blank line added to the react barrel
- scratch: v-unchanged at 0250c48137
- edit: appended a blank line to packages/react/src/index.ts
- diff: c3a18515100cc4c3e301aefca248d8395d62774f0356b012f2ee2f241e0676f6 (1 files, +1 -0)
- run: script unchanged packages/react/src/index.ts
- exit: 1
- result: seen failing
- failing text: packages/react/src/index.ts differs from phase_base

### trailers: a planted commit with no trailer
- scratch: v-trailers at 6982d19571
- edit: planted an empty commit chore(93-03) whose message carries no Co-Authored-By line
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script trailers
- exit: 1
- result: seen failing
- failing text: 6982d195 chore(93-03): plant a commit that carries no trailer: the message has 0 Co-Authored-By lines, not one

### scan-ids: a decision id in a comment of the engine
- scratch: v-ids at 0250c48137
- edit: appended the comment line // D-17 reads the plan to packages/react/src/HydrationEngine.ts
- diff: ac7e809a68d2d696360180ce6fdc2bbdf0c582c4aa9210fd9098c0b7cdd28679 (1 files, +1 -0)
- run: script scan-ids
- exit: 1
- result: seen failing
- failing text: packages/react/src/HydrationEngine.ts:777 names a decision number: // D-17 reads the plan

### scan-forbidden: an as never cast in the event module
- scratch: v-forbidden at 0250c48137
- edit: changed project(event)(hooks) to project(event as never)(hooks) in emitHydration of packages/react/src/HydrationEvent.ts
- diff: 904df9322b0b7cf485b2d7ff1325aa98dba336ca72439bdd4a14b2f524f871be (1 files, +1 -1)
- run: script scan-forbidden
- exit: 1
- result: seen failing
- failing text: packages/react/src/HydrationEvent.ts:225 uses an as cast: export const emitHydration = (event: HydrationEvent, hooks: HydrationHooks): void => project(event as never)(hooks);

### export-only: the export commit that also edits a line of planDehydration
- scratch: v-export at 62aadd238a
- edit: planted refactor(93-06) that adds the export lines and the DehydrationPlan interface and also appends a comment to the written declaration inside planDehydration
- diff: 0bdd3eda866d5899701f87358fe78e68cfe961e3b34a84889427b2c14f1c606d (1 files, +11 -5)
- run: script export-only
- exit: 1
- result: seen failing
- failing text: packages/react/src/HydrationEngine.ts after the export commit is not the export lines applied to its parent: at token 2965, expected for (const entry of entries) {, found // changed for (const entry of

### plan-golden-held: one character of an expected row changed after the golden's birth
- scratch: v-golden at d1d1966c4c
- edit: planted test(93-07) that adds a stub HydrationPlan.test.ts with the two adapter markers and one expected row, then a second commit changing planned: 1 to planned: 2 in that row
- diff: cafaaba3284eabb996067e5e0b65bed21b31b58acf55aaa8ca70dcad6ae9aac3 (1 files, +13 -0)
- run: script plan-golden-held
- exit: 1
- result: seen failing
- failing text: packages/react/test/HydrationPlan.test.ts differs from its birth commit outside its import block and its adapter, at line 6 of the cut text: const expectedRow = { planned: 2 };

### shape: the clone as it stands at the ledger commit
- scratch: v-asis at 0250c48137
- edit: none: the base state fails the shape mode by construction (the phase has not landed it yet)
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script shape
- exit: 1
- result: seen failing
- failing text: packages/react/src/HydrationEngine.ts:72 still holds emitHydration
- failing text: packages/react/src/HydrationEngine.ts:419 still holds emitAll
- failing text: packages/react/src/HydrationEngine.ts:71 still holds HydrationHooks

### seam: the clone as it stands at the ledger commit
- scratch: v-asis at 0250c48137
- edit: none: the base state fails the seam mode by construction (the phase has not landed it yet)
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script seam
- exit: 1
- result: seen failing
- failing text: scripts/check-house-style.mjs declares no HYDRATION_SEAM_BUDGET
- failing text: scripts/check-house-style.mjs declares no HYDRATION_SEAM_BUDGET_NAMES
- failing text: scripts/check-house-style.mjs declares no HYDRATION_SEAM_LINES

### stryker: the clone as it stands at the ledger commit
- scratch: v-asis at 0250c48137
- edit: none: the base state fails the stryker mode by construction (the phase has not landed it yet)
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script stryker
- exit: 1
- result: seen failing
- failing text: the mutate list of stryker.react.mjs does not name packages/react/src/HydrationEngine.ts
- failing text: the header comment of stryker.react.mjs does not name HydrationEngine.ts
- failing text: the header comment of stryker.react.mjs does not name HydrationPlan.test.ts

### changesets: the clone as it stands at the ledger commit
- scratch: v-asis at 0250c48137
- edit: none: the base state fails the changesets mode by construction (the phase has not landed it yet)
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script changesets
- exit: 1
- result: seen failing
- failing text: 0 changesets are added since phase_base, not one
- failing text: .changeset/react-hydration-tested-through-its-plan.md is not added since phase_base

### records: --close on the clone as it stands
- scratch: v-asis at 0250c48137
- edit: none: no ADR, CCR, behavior or invariant of the phase is written yet
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script records --close
- exit: 1
- result: seen failing
- failing text: spec/README.md holds no row | CCR-QD-485 |
- failing text: spec/behaviors/19-hydration.md holds 0 headings ## BEH-QD-801:, not one
- failing text: the CCR-QD-485 row does not name BEH-QD-801, which the phase uses

### rows: --close on the clone as it stands
- scratch: v-asis at 0250c48137
- edit: none: every fate of the ledger is still open
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script rows --close
- exit: 1
- result: seen failing
- failing text: the row of HydrationEvent.test.ts: HydrationEvent is still open
- failing text: the row of HydrationEvent.test.ts: HydrationEvent › Dehydrated is still open
- failing text: the row of HydrationEvent.test.ts: HydrationEvent › Dehydrated › moves the dehydrated counter by its count and nothing else, and announces nothing is still open

### circular: the event module imports the seeded question, which imports the event module
- scratch: v-circ at 0250c48137
- edit: added import { DECISIONS_KEY } from ./SeededQuestion.ts and export const cycleProbe = DECISIONS_KEY to packages/react/src/HydrationEvent.ts
- diff: 74e648804e20fb93de0713a021808341469b2d8227fdf77fc2822a1bcd9865d2 (1 files, +3 -0)
- run: script circular
- exit: 1
- result: seen failing
- failing text: pnpm circular exited 1 and did not print No circular dependency found: > qadi-monorepo@0.4.0 circular /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd93/v-circ | > madge --circular --extensions ts,tsx packages/*/src | Processed 246 files (875ms) (68 warnings)

### barrel: the react barrel exports one more existing name
- scratch: v-barrel at 0250c48137
- edit: added dehydrateWith, an existing export of HydrationEngine.ts, to the export line of dehydrateDecisions in packages/react/src/index.ts
- diff: 06782091b1d869c3b73c7ebeb1149032f6983f47b1bad94c2fcff47bd1270524 (1 files, +1 -1)
- run: script barrel
- exit: 1
- result: seen failing
- failing text: packages/react/src/index.ts differs from phase_base

### seen-failing: a title that has no evidence line
- scratch: v-asis at 0250c48137
- edit: none: asked whether the title no such title of HydrationEvent.test.ts has a seen failing line in the evidence
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script seen-failing packages/react/test/HydrationEvent.test.ts no such title
- exit: 1
- result: seen failing
- failing text: no seen failing line naming packages/react/test/HydrationEvent.test.ts in the evidence for: no such title

### scratch-clean: --check while the scratch root exists
- scratch: v-asis at 0250c48137
- edit: none: the scratch root of the plan's own clones still exists
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script scratch-clean --check
- exit: 1
- result: seen failing
- failing text: /private/var/folders/vn/44p0pxgs4z98v7cl11l4_r4c0000gp/T/qd93 still exists

### close: every phase check on the clone as it stands
- scratch: v-asis at 0250c48137
- edit: none: the base state fails the close by construction; the earlier checks and the planner export, the golden, the seam and the records are not landed
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script close
- exit: 1
- result: seen failing
- failing text: 93-check.mjs commit docs(93-03): record the phase check seen failing exited 1
- failing text: 93-check.mjs commit chore(93-04): add the earlier-phase checks exited 1
- failing text: 93-check.mjs commit docs(93-05): record the earlier-phase checks seen failing exited 1

### circular: the cycles madge names for the same edit
- scratch: v-circ at 0250c48137
- edit: the same edit as the circular block above, run as the circular kind so the cycles are quoted
- diff: 74e648804e20fb93de0713a021808341469b2d8227fdf77fc2822a1bcd9865d2 (1 files, +3 -0)
- run: circular
- exit: 1
- result: seen failing
- failing text: 1) react/src/HydrationEvent.ts > react/src/SeededQuestion.ts

## Plan 05

The earlier-phase checks were rehearsed on a planted clone, one commit per subject of `93-earlier-checks.mjs` in the order of the
subject table, each carrying the subject byte for byte and the one trailer, with the script run from the clone's root before the
first and after every one. Sixteen runs, every one matching its ledger row as the subjects that then existed require: with no
subject, and after `export`, `seam`, `golden`, `conformance`, `narrow`, `pins`, `retarget`, `retire`, `fold`, `stryker`,
`decision`, `amendments`, `behaviours`, `changeset` and `kill`. The planted edits are the ones each phase commit makes to the
files a kept run reads, with the real file text where one exists (the engine's planners exported, the seeded question's import and
call renamed, the stryker list and header, the drop-event test deleted by `git rm`, the three spec documents restated).

Two states were run on the other side of a boundary, and both fail as a computed row requires. With the deletion of
`HydrationDropEvents.test.ts` made but not yet committed under its subject, the three pinned rows print `was deleted` before the
subject exists and the script names each as an unexpected reason; after the commit that carries the subject the same run passes.
And when the deleted file's rows live on in an added test that is mostly a copy of it, git's similarity pairing reads the deletion as
a move: each pinned row then prints `packages/react/test/HydrationDropEvents.test.ts moved to <added file>` in place of `was
deleted`, which the row does not expect, and the script fails on it (the last block below). The rows the phase writes are
re-expressed as plan rows and conformance tables rather than copied, so the pairing is not expected; if it happens it is a reviewed
edit of the ledger when the phase closes, never a widened row.

### The earlier-phase checks seen failing

### earlier-held-file: a react test the pinned checks hold and that matches its base gains a line
- scratch: earlier-held-file at 195fcdbe07
- edit: appended the line // planted line to packages/react/test/QuestionBook.test.ts, which matches its text at phase_base
- diff: 747c157e4698b04b7745977468c19653a4902d5ab73ed274019a8545237e8660 (1 files, +2 -0)
- run: script 93-earlier-checks.mjs
- exit: 1
- result: seen failing
- failing text: 86-pinned-check.mjs: unexpected reason "packages/react/test/QuestionBook.test.ts is reported as M against its base, not unchanged"
- failing text: 91-pinned-check.mjs: unexpected reason "packages/react/test/QuestionBook.test.ts: differs from its base text at line 364"
- failing text: 91-pinned-check.mjs --all-applied: unexpected reason "packages/react/test/QuestionBook.test.ts: differs from its base text at line 364"

### earlier-ledger-row: one fixed row of the ledger names a line that is not the one the run prints
- scratch: earlier-ledger-row at 195fcdbe07
- edit: changed the word React to Vue in the line of the 85-check.mjs no-react-in-model row of the clone's copy of 93-earlier-checks.mjs
- diff: b1dbd736f81b76652ed9022d9d214ed5c720819e172c3ac82a8b496a9e4c737e (1 files, +1 -1)
- run: script 93-earlier-checks.mjs
- exit: 1
- result: seen failing
- failing text: 85-check.mjs no-react-in-model: expected the line "no-react-in-model: the hydration view is pure, and no model file imports Vue", got "no-react-in-model: the hydration view is pure, and no model file imports React"
- failing text: 85-check.mjs no-react-in-model: exit 0: no-react-in-model: the hydration view is pure, and no model file imports React
- failing text: 85-check.mjs three-predicates: exit 1: packages/devtools/src/model/DockModel.ts: the questions guard "supplied === undefined && isUnsampled(" appears 0 times, not once

### earlier-twice: two commits carry the export subject
- scratch: earlier-twice at 1641cdb197
- edit: planted two empty commits that each carry the subject refactor(93-06): export the two hydration planners and name their plans
- diff: e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855 (0 files, +0 -0)
- run: script 93-earlier-checks.mjs
- exit: 1
- result: seen failing
- failing text: 2 commits carry the subject: refactor(93-06): export the two hydration planners and name their plans

### earlier-pair: the deleted drop-event test is paired by git with an added near copy of it
- scratch: earlier-pair at 32076fa752
- edit: planted the phase's commits up to the retire subject with HydrationConformance.test.ts born as a copy of HydrationDropEvents.test.ts plus one line, so git reads the deletion as a move
- diff: ae7ea75a5f16e45e3e8531a0b9439a031d5255893fc6aebe2f1df7a13c0f1d38 (12 files, +34 -5)
- run: script 93-earlier-checks.mjs
- exit: 1
- result: seen failing
- failing text: 86-pinned-check.mjs: missing reason "packages/react/test/HydrationDropEvents.test.ts was deleted"
- failing text: 86-pinned-check.mjs: unexpected reason "packages/react/test/HydrationDropEvents.test.ts moved to packages/react/test/HydrationConformance.test.ts"
- failing text: 91-pinned-check.mjs: missing reason "packages/react/test/HydrationDropEvents.test.ts was deleted"

## Plan 06

The export commit and the seam rule's commit each record their `pnpm circular` verdict (the two `- circular:` lines below), and the
rule is seen failing on three planted clones, one per check it adds: `[hydration-seam]`, `[hydration-seam-table]` and
`[hydration-seam-names]`. Each clone is made with `93-check.mjs scratch` at the commit that carries the rule.

control: in a fourth clone a test file (`packages/react/test/DecisionOutcome.test.ts`) gains `import { planHydration } from "../src/HydrationEngine.ts";` and `void planHydration;`; `node scripts/check-house-style.mjs < /dev/null` exits 0 there. That is the test-scope exemption holding, a control and not evidence.

- circular: refactor(93-06): export the two hydration planners and name their plans 8b0d4259ce078717600a7b299bef6ba5e1b3721d Processed 246 files (767ms) (68 warnings)

- circular: chore(93-06): count the hydration seam's callers in library source 5c69623562fc1abe0f776a74c9892c36f61d46c6 Processed 246 files (782ms) (68 warnings)

### hydration-seam: a second planHydration call in QadiAtoms.ts
- scratch: seam-second-caller at 5c69623562
- edit: QadiAtoms.ts imports planHydration from ./HydrationEngine.ts and calls it once beside its hydrateWith call
- diff: 68eff4497338748845ba695858f69d1055becbaa52b0cdd2dfb8d9c674bcf2ce (1 files, +2 -0)
- run: house-style
- exit: 1
- result: seen failing
- failing text: packages/react/src/QadiAtoms.ts:28, 336  [hydration-seam] A hydration planner or the event emitter outside the hydration engine, the event module and the seeded question.
- failing text:     Call the planner only from its entry point; update HYDRATION_SEAM_BUDGET and AGENTS.md section 13's table together.
- failing text: 1 house-style violation(s). See AGENTS.md.

### hydration-seam: an AGENTS.md row whose count disagrees (table)
- scratch: seam-table-count at 5c69623562
- edit: the clone's AGENTS.md row for HydrationEvent.ts says 2, the budget 1
- diff: e9a302e7d2b83d28aa47e85423222c868adc3ab2fbb9195313a153be42298ca5 (1 files, +1 -1)
- run: house-style
- exit: 1
- result: seen failing
- failing text: AGENTS.md  [hydration-seam-table] section 13 lists packages/react/src/HydrationEvent.ts (2), which HYDRATION_SEAM_BUDGET does not match.
- failing text: 1 house-style violation(s). See AGENTS.md.

### hydration-seam: emitAll renamed to emitEach without the names following (names)
- scratch: seam-renamed at 5c69623562
- edit: the clone renames emitAll to emitEach in the engine (declaration and both calls) without updating HYDRATION_SEAM_BUDGET_NAMES
- diff: 0a3ced4b5069c853d96bc46c5684aa2486935be69e7691b1d4f3c71734aee690 (1 files, +3 -3)
- run: house-style
- exit: 1
- result: seen failing
- failing text: packages/react/src/HydrationEngine.ts  [hydration-seam-names] HYDRATION_SEAM_BUDGET_NAMES names `emitAll`, but no such declaration appears in this file: it was renamed without the budget's names following.
- failing text: 1 house-style violation(s). See AGENTS.md.
