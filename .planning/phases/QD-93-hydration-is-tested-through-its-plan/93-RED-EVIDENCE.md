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

## Plan 07

The plan golden `packages/react/test/HydrationPlan.test.ts` is green on the planner bodies it was written against, and its commit records its
`pnpm circular` verdict (the `- circular:` line below). Each title is then seen failing on a fresh clone at the golden's commit, the clone
edited in one planner body. The variant runner's vitest kind names the devtools project first, so each run also names `--project react` and the `run:` lines
show both flags; only the react project holds the golden. The three payload rows for another subject, with entries, with none, and
entries with no subject, are each failed by a variant of their own (`plan-mismatch-skipped`, `plan-mismatch-needs-entries`,
`plan-no-subject-entries`) beside the one that reports the subject check under another reason (`plan-mismatch-reason`).

- circular: test(93-07): pin every planner exit as a value d6f67ccf5e7ffd3bab785225557df4284b0f5dd7 Processed 246 files (800ms) (68 warnings)

### plan-golden: plan-subject-filter-second
- scratch: plan-subject-filter-second at d6f67ccf5e
- edit: planDehydration encodes each entry before the subject filter, so an entry both foreign and unencodable is UnencodablePolicy
- diff: 0bb1648ed4898f5ea3541b747b25905de5b6bedfe54970253355a3915f3d0076 (1 files, +5 -5)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry both foreign and unencodable is ForeignSubject only
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-subject-skips-unencodable
- scratch: plan-subject-skips-unencodable at d6f67ccf5e
- edit: planDehydration names the payload's subject from the first entry whose policy encodes
- diff: 542e80c667da8693288828aac95a4ce75d0f2dec348b251ba668b9f0aaba5423 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an unencodable first entry still names the subject
- failing text: AssertionError: expected { version: 2, subjectId: 'u2', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-empty-subject
- scratch: plan-empty-subject at d6f67ccf5e
- edit: planDehydration names the empty input's subject as the empty string
- diff: 8ca5e976b864357155566bfa0836c2911eb1ca7db146830d52373044f85a2ee4 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order no entries is an empty payload naming no subject and one Dehydrated event of zero
- failing text: AssertionError: expected { version: 2, subjectId: '', …(2) } to deeply equal { version: 2, …(3) }

### plan-golden: plan-subject-fixed
- scratch: plan-subject-fixed at d6f67ccf5e
- edit: planDehydration names the subject u1 whatever the first entry says
- diff: 985cc22b9414c6d2938fbd7a36733fd974bd8995521c75eeec2e9c48339c2801 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a single foreign-looking entry names its own subject and is written
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u2', …(2) }

### plan-golden: plan-trace-ignored
- scratch: plan-trace-ignored at d6f67ccf5e
- edit: planDehydration ignores includeTrace and always withholds the trace
- diff: e1fc1382ed6eacce49a4305593bb7954873453e6e11c40ba9779e63d0e8f1ff8 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order includeTrace discloses the trace of every written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry whose trace disagrees with its policy alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed and a disagreeing entry share one MalformedEntry event in input order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a disagreeing entry before a malformed one keeps input order in their shared event
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { Object (seeded, events) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [ { from: 1, …(3) } ], …(1) } to deeply equal { seeded: [], …(1) }

### plan-golden: plan-trace-always
- scratch: plan-trace-always at d6f67ccf5e
- edit: planDehydration ignores includeTrace and always discloses the trace
- diff: 27aa70351a95bb3497fd1f3861e1c40ede6078373c091ae8a43fa96b1d0b4669 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order entries of one subject that all encode are all written under one Dehydrated event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry for another subject is one ForeignSubject event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a non-finite lower bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a not-a-number bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a fractional relationship depth is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry whose policy does not encode is one UnencodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes last
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry both foreign and unencodable is ForeignSubject only
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an unencodable first entry still names the subject
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a single foreign-looking entry names its own subject and is written
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order without includeTrace every written entry withholds its trace
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second dehydration plan names only what it left out
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-left-out-order
- scratch: plan-left-out-order at d6f67ccf5e
- edit: the dehydration buckets are read in reverse: UnencodablePolicy before ForeignSubject
- diff: 137a79058a2178785193d75c0f6514f7b97b8036effc0cf03eed3848d3c42800 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes last
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an unencodable first entry still names the subject
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-foreign-silent
- scratch: plan-foreign-silent at d6f67ccf5e
- edit: a foreign entry is dropped without being collected
- diff: f22f35ce6bc586fc3109e6120ffc6e531929feeef3f7286eb02a4ed447b8029b (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry for another subject is one ForeignSubject event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes last
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry both foreign and unencodable is ForeignSubject only
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an unencodable first entry still names the subject
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-unencodable-silent
- scratch: plan-unencodable-silent at d6f67ccf5e
- edit: an unencodable entry is dropped without being collected
- diff: 4e5ae38577c029223f0148cf30860ff1423e7d2bc700d9c3315b5da776b29467 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a non-finite lower bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a not-a-number bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a fractional relationship depth is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry whose policy does not encode is one UnencodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes last
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an unencodable first entry still names the subject
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second dehydration plan names only what it left out
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-written-order
- scratch: plan-written-order at d6f67ccf5e
- edit: the written entries are listed in reverse
- diff: ee7918c0cb7ee26ae4495363bda23d487579fbea1e693bfcdbe88b5eed797f51 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order entries of one subject that all encode are all written under one Dehydrated event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order includeTrace discloses the trace of every written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order without includeTrace every written entry withholds its trace
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-written-count
- scratch: plan-written-count at d6f67ccf5e
- edit: Dehydrated counts the entries given, not the entries written
- diff: cc4b2daa5587afd73656c4f228107fe87adcdc602a6cdb98a47fb8b8950c68c7 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry for another subject is one ForeignSubject event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a non-finite lower bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a not-a-number bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a fractional relationship depth is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry whose policy does not encode is one UnencodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes last
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry both foreign and unencodable is ForeignSubject only
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an unencodable first entry still names the subject
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second dehydration plan names only what it left out
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }
- failing text: AssertionError: expected { version: 2, subjectId: 'u1', …(2) } to deeply equal { version: 2, subjectId: 'u1', …(2) }

### plan-golden: plan-bucket-shared-dehydrate
- scratch: plan-bucket-shared-dehydrate at d6f67ccf5e
- edit: the dehydration buckets are built once at module scope, so a second call sees the first's
- diff: 8953e3e12e60a51a1dcddd779a68758e088bf5261d75940d3c2bb656626cba7b (1 files, +2 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a non-finite lower bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a not-a-number bound is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a fractional relationship depth is one UnencodablePolicy event beside a written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry whose policy does not encode is one UnencodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes last
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order ForeignSubject is listed before UnencodablePolicy when the foreign entry comes first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an entry both foreign and unencodable is ForeignSubject only
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order an unencodable first entry still names the subject
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order a single foreign-looking entry names its own subject and is written
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order includeTrace discloses the trace of every written entry
- seen failing: packages/react/test/HydrationPlan.test.ts :: planDehydration returns the payload and each left-out entry once, in declared order without includeTrace every written entry withholds its trace
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second dehydration plan names only what it left out
- failing text: AssertionError: an event lists an object that is not one of the input's: expected false to be true
- failing text: AssertionError: an event lists an object that is not one of the input's: expected false to be true
- failing text: AssertionError: an event lists an object that is not one of the input's: expected false to be true

### plan-golden: plan-refusal-reason
- scratch: plan-refusal-reason at d6f67ccf5e
- edit: the TooDeep and Malformed rows of PAYLOAD_REASONS are swapped
- diff: a2557fee1ca98a5dc0a349e3a45beaba891b1346036198ba9a201587fa3845fb (1 files, +2 -2)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds a value that is not an envelope is one MalformedPayload event with no entries
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds an envelope whose entries is not an array is one MalformedPayload event with no entries
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds an envelope with an excess key is MalformedPayload with the entries it showed
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds a subjectId nested past the bound is PayloadTooDeep
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }

### plan-golden: plan-refusal-entries
- scratch: plan-refusal-entries at d6f67ccf5e
- edit: a refusal from the envelope decode hands back no entries
- diff: 7acbfa6adf415996407709937d0c9cf8816612ea6032e209881c5d210c686ed4 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds an envelope with an excess key is MalformedPayload with the entries it showed
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds version 3 is UnsupportedPayloadVersion with every entry it carried
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds a payload with no version is UnsupportedPayloadVersion
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds a subjectId nested past the bound is PayloadTooDeep
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }

### plan-golden: plan-visible-any
- scratch: plan-visible-any at d6f67ccf5e
- edit: the entries a refusal carries are read without checking they form an array
- diff: b223090062d154bd80c32c954bcc96d1551478139a8030ca441bcd4c57187a2f (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds an envelope whose entries is not an array is one MalformedPayload event with no entries
- failing text: AssertionError: an event lists an object that is not one of the input's: expected false to be true

### plan-golden: plan-version-skipped
- scratch: plan-version-skipped at d6f67ccf5e
- edit: the version check passes every payload
- diff: fb726eb5268b3f4c3b13dbbf5b51dabf044a29ce5bba8af984c19fe1c98541d4 (1 files, +2 -0)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds version 3 is UnsupportedPayloadVersion with every entry it carried
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds a payload with no version is UnsupportedPayloadVersion
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }

### plan-golden: plan-mismatch-skipped
- scratch: plan-mismatch-skipped at d6f67ccf5e
- edit: a payload naming another subject is not refused
- diff: 5fb45249ca9113dd65f68fc07de66b5ce0ea6b3b6fc8066f003c49ce587b39eb (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds another subject is PayloadSubjectMismatch with every entry, malformed ones included
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds another subject with no entries is one PayloadSubjectMismatch event with no entries
- failing text: AssertionError: expected { Object (seeded, events) } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(2) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }

### plan-golden: plan-mismatch-reason
- scratch: plan-mismatch-reason at d6f67ccf5e
- edit: the subject check is reported as MalformedPayload
- diff: f0f4ce2df116ffa23785372c1a81cde040647f22b3cd18833a2b45bf8954c4d8 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds another subject is PayloadSubjectMismatch with every entry, malformed ones included
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds another subject with no entries is one PayloadSubjectMismatch event with no entries
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds entries with no subject are PayloadSubjectMismatch
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }

### plan-golden: plan-no-subject-entries
- scratch: plan-no-subject-entries at d6f67ccf5e
- edit: entries with no subject are an empty plan
- diff: 5e74fdad8aa03b4b4691f71f84e4bb3675bf3f3d39d6cb1d99d847ed02ec3a46 (1 files, +1 -3)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds entries with no subject are PayloadSubjectMismatch
- failing text: AssertionError: expected { seeded: [], events: [] } to deeply equal { seeded: [], events: [ { …(3) } ] }

### plan-golden: plan-mismatch-needs-entries
- scratch: plan-mismatch-needs-entries at d6f67ccf5e
- edit: another subject is refused only when it carries entries
- diff: 5df3ef4940819c983d2a8aff9cd8cb1ed97f69ed0f53ea2a37b2597fbbfacd00 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds another subject with no entries is one PayloadSubjectMismatch event with no entries
- failing text: AssertionError: expected { seeded: [], events: [ { …(2) } ] } to deeply equal { seeded: [], events: [ { …(3) } ] }

### plan-golden: plan-empty-payload-event
- scratch: plan-empty-payload-event at d6f67ccf5e
- edit: the empty payload with no subject returns a Seeded event of zero
- diff: 92e35b52e65cf8a04ee10d0e552235facf2f50e4d66b69ef0adcbeb0de82a81e (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds an empty payload with no subject has no event at all
- failing text: AssertionError: expected { seeded: [], events: [ { …(2) } ] } to deeply equal { seeded: [], events: [] }

### plan-golden: plan-empty-seeded-skipped
- scratch: plan-empty-seeded-skipped at d6f67ccf5e
- edit: a Seeded event of zero is left out
- diff: 28301468a62406529b094b5a8d20f410af6a559b8f4f90a79f16c29d90baf8c7 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry nested past the bound alone is one EntryTooDeep event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed entry alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an undecodable policy alone is one UndecodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry whose trace disagrees with its policy alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed and a disagreeing entry share one MalformedEntry event in input order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a disagreeing entry before a malformed one keeps input order in their shared event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds an empty payload for this subject is one Seeded event of zero
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second hydration plan names only its own entries
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], events: [ { …(3) } ] } to deeply equal { seeded: [], …(1) }

### plan-golden: plan-entry-order
- scratch: plan-entry-order at d6f67ccf5e
- edit: the entry buckets are read in reverse
- diff: ce4c8b6bf545f3fc6a7bb6d619c2324d446489c8bef13da4c38f5c1461624663 (1 files, +2 -2)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds all three entry reasons beside a good entry are three events in the declared order
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }

### plan-golden: plan-bucket-input-order
- scratch: plan-bucket-input-order at d6f67ccf5e
- edit: each entry bucket lists its entries newest first
- diff: efe52f551a9223f8d362e539db5cf4dde8e741fd2bcd67c1c8e1404f6e9bfdba (1 files, +3 -3)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed and a disagreeing entry share one MalformedEntry event in input order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a disagreeing entry before a malformed one keeps input order in their shared event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds two entries nested past the bound share one EntryTooDeep event
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [ { from: 1, …(3) } ], …(1) } to deeply equal { seeded: [ { from: 1, …(3) } ], …(1) }

### plan-golden: plan-agreement-skipped
- scratch: plan-agreement-skipped at d6f67ccf5e
- edit: entryAgrees is not consulted
- diff: 1ead6c222be5c6e643059e7fcc1ae6159ab9f90c83bff564a45112c5e458142a (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry whose trace disagrees with its policy alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed and a disagreeing entry share one MalformedEntry event in input order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a disagreeing entry before a malformed one keeps input order in their shared event
- failing text: AssertionError: expected { Object (seeded, events) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [ { from: 1, …(3) } ], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { Object (seeded, events) } to deeply equal { seeded: [], …(1) }

### plan-golden: plan-entry-reason-swapped
- scratch: plan-entry-reason-swapped at d6f67ccf5e
- edit: the entry read and the policy read report each other's malformed reason
- diff: 9e56de79fc7a41b0459915b191c6984d9d6df28c07e46098c98adedc54ef86e9 (1 files, +2 -2)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed entry alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an undecodable policy alone is one UndecodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds all three entry reasons beside a good entry are three events in the declared order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed and a disagreeing entry share one MalformedEntry event in input order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a disagreeing entry before a malformed one keeps input order in their shared event
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second hydration plan names only its own entries
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }

### plan-golden: plan-too-deep-reason
- scratch: plan-too-deep-reason at d6f67ccf5e
- edit: an entry nested past the bound is reported as MalformedEntry
- diff: 0e8d194ffd1854655aa032e7099d2ffb6986ec4cac99e91807b1929d4ac64e13 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry nested past the bound alone is one EntryTooDeep event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds all three entry reasons beside a good entry are three events in the declared order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds two entries nested past the bound share one EntryTooDeep event
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }

### plan-golden: plan-seeded-count
- scratch: plan-seeded-count at d6f67ccf5e
- edit: Seeded counts the entries the payload carried, not the seeds
- diff: 933d01a699ff1c07267d31f6aedd251ab4ed42c83eb3a7c97521a2d07533f2e4 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry nested past the bound alone is one EntryTooDeep event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed entry alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an undecodable policy alone is one UndecodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry whose trace disagrees with its policy alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds all three entry reasons beside a good entry are three events in the declared order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed and a disagreeing entry share one MalformedEntry event in input order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a disagreeing entry before a malformed one keeps input order in their shared event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds two entries nested past the bound share one EntryTooDeep event
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second hydration plan names only its own entries
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }
- failing text: AssertionError: expected { seeded: [], …(1) } to deeply equal { seeded: [], …(1) }

### plan-golden: plan-seed-order
- scratch: plan-seed-order at d6f67ccf5e
- edit: the seeds are handed back in reverse
- diff: 07d38ee41b8c4de531fd9bee16455f4cbd0f20e890e4eb9bd93f64b429db0592 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a payload with nothing to drop seeds every entry under one Seeded event
- failing text: AssertionError: expected { Object (_tag, evaluationId, ...) } to equal { Object (_tag, evaluationId, ...) }

### plan-golden: plan-resource-dropped
- scratch: plan-resource-dropped at d6f67ccf5e
- edit: the seed lookup is asked without the entry's resource
- diff: bacc26685121df9701899da0adb113dd1d59394bc961afe08430c770c617db1a (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry's resource is handed to the seed lookup with its policy
- failing text: AssertionError: expected { Object (seeded, events) } to deeply equal { Object (seeded, events) }

### plan-golden: plan-bucket-shared
- scratch: plan-bucket-shared at d6f67ccf5e
- edit: the entry buckets are built once at module scope, so a second call sees the first's
- diff: 04e302447831c87a5af00eb49bd67cf9605df3089bc43b4d48df5542011f55a9 (1 files, +2 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationPlan.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed entry alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an undecodable policy alone is one UndecodablePolicy event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds an entry whose trace disagrees with its policy alone is one MalformedEntry event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes UndecodablePolicy when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists UndecodablePolicy first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds MalformedEntry precedes UndecodablePolicy when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists MalformedEntry first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds EntryTooDeep precedes MalformedEntry when the input lists EntryTooDeep first
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds all three entry reasons beside a good entry are three events in the declared order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a malformed and a disagreeing entry share one MalformedEntry event in input order
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds a disagreeing entry before a malformed one keeps input order in their shared event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration returns each entry drop once, in declared order, and the seeds two entries nested past the bound share one EntryTooDeep event
- seen failing: packages/react/test/HydrationPlan.test.ts :: planHydration refuses a payload whole with exactly one event and no seeds an empty payload for this subject is one Seeded event of zero
- seen failing: packages/react/test/HydrationPlan.test.ts :: each plan collects into its own buckets a second hydration plan names only its own entries
- failing text: AssertionError: an event lists an object that is not one of the input's: expected false to be true
- failing text: AssertionError: an event lists an object that is not one of the input's: expected false to be true
- failing text: AssertionError: an event lists an object that is not one of the input's: expected false to be true

## Plan 08

The conformance tables `packages/react/test/HydrationConformance.test.ts` are green on the export commit's code, and their commit records its
`pnpm circular` verdict (the `- circular:` line below). Each title is then seen failing on a fresh clone at that commit, the clone edited in one arm of
`HydrationEvent.ts`, in `emitAll` of `HydrationEngine.ts` or in `reporterFor` of `DeveloperSignals.ts`. The variant runner's vitest kind names the
devtools project first, so each run also names `--project react`, and the `run:` lines show both flags; only the react project holds the tables.

- circular: test(93-08): pin each hydration side's counts, reports and order through its entry point c6ac946690d9c444a95b0a6d181b1f45f1b815d6 Processed 246 files (807ms) (68 warnings)

### conformance: conf-seeded-uncounted
- scratch: conf-seeded-uncounted at c6ac946690
- edit: the Seeded arm of HydrationEvent.ts no longer updates the seeded counter
- diff: 5e7afd0ea7bf40fe5c950727d5d8d7a7c4dadf9d663ad18a950cf8ee2676d566 (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports EntriesDropped malformed entries are counted per entry, announced once, and the good entry is still seeded
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports EntriesDropped entries with an undecodable policy are counted per entry, announced once, and the good entry is still seeded
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports Seeded the entries seeded are counted as seeded and nothing is announced
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the seeded entries are not yet
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports a throwing reporter changes neither the seeds nor a count, and is named under onDropped once
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: 1, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: 1, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: 2, …(3) }

### conformance: conf-mismatch-uncounted
- scratch: conf-mismatch-uncounted at c6ac946690
- edit: the Rechecked arm no longer updates the mismatch counter
- diff: dc579e9d168fb4cdb3a52263dcb16600e94e1aa36a7796e816d3f2d3e794193d (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report Rechecked a disagreeing re-check moves both counters and tells the hook once with both decisions
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report inside the report both re-check counters have already moved
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }
- failing text: AssertionError: expected [ Array(1) ] to deeply equal [ Array(1) ]
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }

### conformance: conf-refusal-max
- scratch: conf-refusal-max at c6ac946690
- edit: the PayloadRefused arm counts entries.length instead of Math.max(1, entries.length)
- diff: 826c2d4ebcae5fc38ef04dff243b7169c03d0cd325517eede23c9d4530a93cb6 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports PayloadRefused a payload that is not an envelope still counts one drop, with no entries
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports PayloadRefused a payload of another subject with no entries still counts one drop
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }

### conformance: conf-announce-first-dehydrate
- scratch: conf-announce-first-dehydrate at c6ac946690
- edit: the LeftOut arm calls its reporter before it counts
- diff: dda5eae6563f3da0cee30de62752fe697dc0e4014c298d30fe0c1297a8277629 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the written entries are not yet
- failing text: AssertionError: expected [ { dehydrated: +0, …(4) }, …(1) ] to deeply equal [ { dehydrated: +0, …(4) }, …(1) ]

### conformance: conf-announce-first-hydrate
- scratch: conf-announce-first-hydrate at c6ac946690
- edit: the EntriesDropped arm calls its reporter before it counts
- diff: ceaaf7b86691c0a27d3d27e22c2bffa0deedca38f4f348d904028fbfeb74fffa (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the seeded entries are not yet
- failing text: AssertionError: expected [ { dehydrated: +0, …(4) }, …(1) ] to deeply equal [ { dehydrated: +0, …(4) }, …(1) ]

### conformance: conf-announce-first-recheck
- scratch: conf-announce-first-recheck at c6ac946690
- edit: the Rechecked arm announces the mismatch before it counts it
- diff: 3e675092c6c9214bab9e7f88e16bdfd88604750ef5629e5414419b60baac2cc7 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report inside the report both re-check counters have already moved
- failing text: AssertionError: expected [ Array(1) ] to deeply equal [ Array(1) ]

### conformance: conf-silent-left-out
- scratch: conf-silent-left-out at c6ac946690
- edit: the LeftOut arm calls no reporter
- diff: 3676ece174cca13b3a76c53352adb500a68772fa96a440eadc9bd3f3f0230bd1 (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports LeftOut entries of another subject are counted per entry and announced once with those entries
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports LeftOut entries whose policy does not encode are counted per entry and announced once with those entries
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the written entries are not yet
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports a throwing reporter changes neither the payload nor a count, and is named under onDropped once
- failing text: AssertionError: expected [] to deeply equal [ { reason: 'ForeignSubject', …(2) } ]
- failing text: AssertionError: expected [] to deeply equal [ { …(3) } ]
- failing text: AssertionError: expected [] to deeply equal [ { dehydrated: +0, …(4) }, …(1) ]

### conformance: conf-silent-refused
- scratch: conf-silent-refused at c6ac946690
- edit: the PayloadRefused arm calls no reporter
- diff: 3ad4cd5405c7d7355f1e722eda2b7f56981936d71fb83ed80d7e49de35cee96c (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports PayloadRefused a payload that is not an envelope still counts one drop, with no entries
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports PayloadRefused a payload of another subject with no entries still counts one drop
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports PayloadRefused a payload of another subject with one entry counts one drop and hands the entry back
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports PayloadRefused a payload of another subject with many entries counts one drop per entry and hands them all back
- failing text: AssertionError: expected [] to deeply equal [ Array(1) ]
- failing text: AssertionError: expected [] to deeply equal [ { …(3) } ]
- failing text: AssertionError: expected [] to deeply equal [ { …(3) } ]

### conformance: conf-silent-dropped
- scratch: conf-silent-dropped at c6ac946690
- edit: the EntriesDropped arm calls no reporter
- diff: ff12163550f7c648ad977d988a648f693e902e22c43eb8848e46d265bc73efab (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports EntriesDropped malformed entries are counted per entry, announced once, and the good entry is still seeded
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports EntriesDropped entries with an undecodable policy are counted per entry, announced once, and the good entry is still seeded
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports EntriesDropped entries nested past the bound are counted per entry and announced once, with nothing seeded
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the seeded entries are not yet
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports a throwing reporter changes neither the seeds nor a count, and is named under onDropped once
- failing text: AssertionError: expected [] to deeply equal [ { reason: 'MalformedEntry', …(2) } ]
- failing text: AssertionError: expected [] to deeply equal [ { …(3) } ]
- failing text: AssertionError: expected [] to deeply equal [ { reason: 'EntryTooDeep', …(2) } ]

### conformance: conf-silent-mismatch
- scratch: conf-silent-mismatch at c6ac946690
- edit: the Rechecked arm calls no mismatch reporter
- diff: e952fd72d969ce8df811c77e4d0ed8348795487bb100bb1abcad6a066d8a10fe (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report Rechecked a disagreeing re-check moves both counters and tells the hook once with both decisions
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report inside the report both re-check counters have already moved
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once
- failing text: AssertionError: expected [] to deeply equal [ { policy: { …(2) }, …(5) } ]
- failing text: AssertionError: expected [] to deeply equal [ Array(1) ]
- failing text: AssertionError: expected [] to deeply equal [ Array(1) ]

### conformance: conf-loop-reversed
- scratch: conf-loop-reversed at c6ac946690
- edit: emitAll iterates the plan's events backwards
- diff: 05f316f6596cbfcf5577519b6f5ca020bf6c9d7e40d054e8298752b0d232e5b2 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the written entries are not yet
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the seeded entries are not yet
- failing text: AssertionError: expected [ { dehydrated: 1, …(4) }, …(1) ] to deeply equal [ { dehydrated: +0, …(4) }, …(1) ]
- failing text: AssertionError: expected [ { dehydrated: +0, …(4) }, …(1) ] to deeply equal [ { dehydrated: +0, …(4) }, …(1) ]

### conformance: conf-uncontained
- scratch: conf-uncontained at c6ac946690
- edit: reporterFor returns the supplied reporter unwrapped
- diff: 149d99aa3b37bb082f64989161f38c0b8b0a2fe8e7529402a12448df1de0450b (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports a throwing reporter changes neither the payload nor a count, and is named under onDropped once
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports a throwing reporter changes neither the seeds nor a count, and is named under onDropped once
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once
- failing text: Error: host boom
- failing text: Error: host boom
- failing text: Error: host boom

### conformance: conf-dehydrated-uncounted
- scratch: conf-dehydrated-uncounted at c6ac946690
- edit: the Dehydrated arm no longer updates the dehydrated counter
- diff: e5066a50352b25cb552796c6b400b0ee0746ddff2ff72a99e2d3fd22fed36fe3 (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports Dehydrated the entries written are counted as dehydrated and nothing is announced
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports LeftOut entries of another subject are counted per entry and announced once with those entries
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports LeftOut entries whose policy does not encode are counted per entry and announced once with those entries
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports inside each report its reason and every earlier one are counted and the written entries are not yet
- seen failing: packages/react/test/HydrationConformance.test.ts :: dehydrateDecisions: a plan becomes counts and reports a throwing reporter changes neither the payload nor a count, and is named under onDropped once
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: 2, seeded: +0, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: 1, seeded: +0, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: 1, seeded: +0, …(3) }

### conformance: conf-recheck-uncounted
- scratch: conf-recheck-uncounted at c6ac946690
- edit: the Rechecked arm no longer updates the re-check counter
- diff: 6c52cdbd197212c3aad6c455162e503386ad674a0f350623b6370b3d2054c59a (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report Rechecked an agreeing re-check moves the re-check counter, not the mismatch counter, and tells nothing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report Rechecked a disagreeing re-check moves both counters and tells the hook once with both decisions
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report Rechecked a failed re-check moves the re-check counter, not the mismatch counter, and tells nothing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report inside the report both re-check counters have already moved
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report a throwing reporter changes neither the client's answer nor a count, and is named under onHydrationMismatch once
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }

### conformance: conf-mismatch-on-agreement
- scratch: conf-mismatch-on-agreement at c6ac946690
- edit: the Rechecked arm counts and announces a mismatch even when there is none
- diff: 92649439aacb92dbb41c774d6b4a1e71253100029a1db6f45e53d0bbc0be5358 (1 files, +0 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report Rechecked an agreeing re-check moves the re-check counter, not the mismatch counter, and tells nothing
- seen failing: packages/react/test/HydrationConformance.test.ts :: a seeded question read by the client: a re-check becomes counts and a report Rechecked a failed re-check moves the re-check counter, not the mismatch counter, and tells nothing
- failing text: TypeError: Cannot read properties of undefined (reading 'policy')
- failing text: TypeError: Cannot read properties of undefined (reading 'policy')

## Plan 10

The per-side type pins were added in this plan. The narrowing commit of plan 09 and this plan's pin commit each have their madge verdict recorded below, then every pin title of `packages/react/test/HydrationEvent.tst.ts` is seen failing on a scratch variant that leaves the library source compiling.

- circular: refactor(93-09): split the hydration events into one closed union per side e0cd27b39309117d1341bcde4bfe356d0d90b577 Processed 246 files (813ms) (68 warnings)

- circular: test(93-10): pin that an event of another side does not compile 4e69d28005fa024c5dab4a9262b72ad4c95cf3b5 Processed 246 files (764ms) (68 warnings)

### pins-hydrate-takes-left-out: HydrateEvent gains LeftOut
- scratch: pins-hydrate-takes-left-out at 4e69d28005
- edit: HydrateEvent gains the dehydrate side's LeftOut tag, with an arm in projectHydrate so the library source still compiles
- diff: d59151c4620ee55ccc2611b7deafe337f8dc42fef1548b0841d525f40e8cebe4 (1 files, +2 -0)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: each side's tags are written out
- seen failing: packages/react/test/HydrationEvent.tst.ts :: no dehydrate event is a hydrate or re-check event
- failing text: Error: Type '"LeftOut" | "PayloadRefused" | "EntriesDropped" | "Seeded"' is not the same as type '"PayloadRefused" | "EntriesDropped" | "Seeded"'.
- failing text: Error: Type '{ readonly _tag: "LeftOut"; readonly reason: DehydrationDropReason; readonly entries: readonly DecisionEntry[]; }' is assignable to type '{ readonly _tag: "LeftOut"; readonly reason: DehydrationDropReason; readonly entries: readonly DecisionEntry[]; } | { readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; }'.
- failing text: Error: Type '"LeftOut" | "PayloadRefused" | "EntriesDropped" | "Seeded"' is not the same as type '"PayloadRefused" | "EntriesDropped" | "Seeded"'.

### pins-dehydrate-takes-seeded: DehydrateEvent gains Seeded
- scratch: pins-dehydrate-takes-seeded at 4e69d28005
- edit: DehydrateEvent gains the hydrate side's Seeded tag, with an arm in projectDehydrate so the library source still compiles
- diff: b5e9fd397d9cd61d7f89b9267c9e8ff21afa40e8a758c1f236641f4056587602 (1 files, +2 -0)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: each side's tags are written out
- seen failing: packages/react/test/HydrationEvent.tst.ts :: no hydrate event is a dehydrate or re-check event
- failing text: Error: Type '"Dehydrated" | "Seeded" | "LeftOut"' is not the same as type '"Dehydrated" | "LeftOut"'.
- failing text: Error: Type '{ readonly _tag: "Seeded"; readonly count: number; }' is assignable to type '{ readonly _tag: "Dehydrated"; readonly count: number; } | { readonly _tag: "Seeded"; readonly count: number; } | { readonly _tag: "LeftOut"; readonly reason: DehydrationDropReason; readonly entries: readonly DecisionEntry[]; }'.
- failing text: Error: Type '"Dehydrated" | "Seeded" | "LeftOut"' is not the same as type '"Dehydrated" | "LeftOut"'.

### pins-hydrate-takes-recheck: HydrateEvent gains Rechecked
- scratch: pins-hydrate-takes-recheck at 4e69d28005
- edit: HydrateEvent gains the re-check side's Rechecked tag, with an arm in projectHydrate so the library source still compiles
- diff: 588fd7ef12e1e4eb060142a3a6feff905418fdcbf3eca1c0f1bd608eeb3b7fa5 (1 files, +2 -0)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: each side's tags are written out
- seen failing: packages/react/test/HydrationEvent.tst.ts :: a re-check is neither a dehydrate nor a hydrate event
- seen failing: packages/react/test/HydrationEvent.tst.ts :: a re-check array is not a plan-side emitter's events
- failing text: Error: Type '"PayloadRefused" | "EntriesDropped" | "Rechecked" | "Seeded"' is not the same as type '"PayloadRefused" | "EntriesDropped" | "Seeded"'.
- failing text: Error: Type '{ readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }' is assignable to type '{ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; } | { readonly _tag: "Seeded"; readonly count: number; }'.
- failing text: Error: Type 'readonly { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }[]' is assignable to type 'readonly ({ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; } | { readonly _tag: "Seeded"; readonly count: number; })[]'.

### pins-recheck-takes-dropped: RecheckEvent gains EntriesDropped
- scratch: pins-recheck-takes-dropped at 4e69d28005
- edit: RecheckEvent gains the hydrate side's EntriesDropped tag, with an arm in projectRecheck so the library source still compiles
- diff: 3d8adb0dfd61bebeab865d6307ffb3035440ad173980f4f78cc4cacf0a7e3b28 (1 files, +2 -0)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: each side's tags are written out
- seen failing: packages/react/test/HydrationEvent.tst.ts :: no hydrate event is a dehydrate or re-check event
- failing text: Error: Type '"EntriesDropped" | "Rechecked"' is not the same as type '"Rechecked"'.
- failing text: Error: Type '{ readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; }' is assignable to type '{ readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }'.
- failing text: Error: Type '"EntriesDropped" | "Rechecked"' is not the same as type '"Rechecked"'.

### pins-full-union-short: HydrationEvent drops RecheckEvent
- scratch: pins-full-union-short at 4e69d28005
- edit: HydrationEvent is only DehydrateEvent | HydrateEvent; nothing in library source names the sum
- diff: fd6df1e0cd05886a9fd521f68712dbea14fe9c8150f357c53d91eae035a2647a (1 files, +1 -1)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: the full union is the three sides and nothing else
- failing text: Error: Type 'HydrationEvent' is not the same as type '{ readonly _tag: "Dehydrated"; readonly count: number; } | { readonly _tag: "LeftOut"; readonly reason: DehydrationDropReason; readonly entries: readonly DecisionEntry[]; } | { readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; } | { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }'.
- failing text: Error: Type '"Dehydrated" | "LeftOut" | "PayloadRefused" | "EntriesDropped" | "Seeded"' is not the same as type '"Dehydrated" | "LeftOut" | "PayloadRefused" | "EntriesDropped" | "Seeded" | "Rechecked"'.
- failing text: Error: Type 'HydrationEvent' is not the same as type '{ readonly _tag: "Dehydrated"; readonly count: number; } | { readonly _tag: "LeftOut"; readonly reason: DehydrationDropReason; readonly entries: readonly DecisionEntry[]; } | { readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; } | { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }'.

### pins-slot-optional: DehydrateHooks.leftOut optional
- scratch: pins-slot-optional at 4e69d28005
- edit: DehydrateHooks.leftOut is declared optional (leftOut?:)
- diff: a4b0c0887444e5636d69e4f35ff91aa7c2e8d58ace5085a8edfcf1d33ca6363d (1 files, +1 -1)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: a type with no reporter slot is not a side's hooks, and a slot set to undefined is
- failing text: Error: Type 'Record<never, never>' is assignable to type 'DehydrateHooks'.
- failing text: Error: Type 'Record<never, never>' is assignable to type 'DehydrateHooks'.

### pins-plan-full-union: HydrationPlan.events over the full union
- scratch: pins-plan-full-union at 4e69d28005
- edit: HydrationPlan.events is typed over HydrationEvent, and hydrateWith narrows the array by tag before emitHydrate so the library source still compiles
- diff: 43cb839b022c8f318ed1d899ed3c6ae4ed6d0a2e71f154e8d03418ff0f347092 (1 files, +3 -3)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: each planner's events are its own side's
- failing text: Error: Type 'readonly HydrationEvent[]' is not the same as type 'readonly ({ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; })[]'.
- failing text: Error: Type 'readonly HydrationEvent[]' is not the same as type 'readonly ({ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; })[]'.

### pins-emitter-full-union: emitHydrate takes the full union
- scratch: pins-emitter-full-union at 4e69d28005
- edit: emitHydrate's first parameter is typed over HydrationEvent and the loop keeps the three hydrate tags, so the library source still compiles
- diff: 806c6fa23a76c34388d5de5247f2188e323f7d69f1f7f7dc45460cb7e1592cf1 (1 files, +2 -2)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: a re-check array is not a plan-side emitter's events
- seen failing: packages/react/test/HydrationEvent.tst.ts :: a plan-side emitter does not take the other plan side's events
- failing text: Error: Type 'readonly { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }[]' is assignable to type 'readonly HydrationEvent[]'.
- failing text: Error: Type 'readonly ({ readonly _tag: "Dehydrated"; readonly count: number; } | { readonly _tag: "LeftOut"; readonly reason: DehydrationDropReason; readonly entries: readonly DecisionEntry[]; })[]' is assignable to type 'readonly HydrationEvent[]'.
- failing text: Error: Type 'readonly { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }[]' is assignable to type 'readonly HydrationEvent[]'.

### pins-extra-slot: HydrateHooks gains a second required slot
- scratch: pins-extra-slot at 4e69d28005
- edit: HydrateHooks gains a second required slot (extra) and hydrateWith supplies it, so the library source still compiles
- diff: b015aafd19f83eef355915513c376158b3fcbaa12b0297676cf7a57297230607 (2 files, +2 -0)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: each side's hooks name exactly one slot
- seen failing: packages/react/test/HydrationEvent.tst.ts :: a type with no reporter slot is not a side's hooks, and a slot set to undefined is
- failing text: Error: Type 'keyof HydrateHooks' is not the same as type '"dropped"'.
- failing text: Error: Type '{ readonly dropped: undefined; }' is not assignable to type 'HydrateHooks'.
- failing text: Error: Type 'keyof HydrateHooks' is not the same as type '"dropped"'.

### pins-emitter-recheck-full-union: emitRecheck takes a hydrate event too
- scratch: pins-emitter-recheck-full-union at 4e69d28005
- edit: emitRecheck's first parameter is typed RecheckEvent | HydrateEvent and it emits only a Rechecked event, so the library source still compiles
- diff: 5a1a459b0c588e0ddebb90724c245f938e7e1990c1437f5234297fa2eceae8e3 (1 files, +3 -1)
- run: tstyche packages/react/test/HydrationEvent.tst.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationEvent.tst.ts :: the re-check emitter takes one re-check event and no other side's
- failing text: Error: Type '{ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; }' is assignable to type '{ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; } | { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }'.
- failing text: Error: Type '{ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; }' is assignable to type '{ readonly _tag: "PayloadRefused"; readonly reason: PayloadRefusalReason; readonly entries: readonly unknown[]; } | { readonly _tag: "EntriesDropped"; readonly reason: EntryDropReason; readonly entries: readonly unknown[]; } | { readonly _tag: "Seeded"; readonly count: number; } | { readonly _tag: "Rechecked"; readonly mismatch: HydrationMismatch | undefined; }'.

Each of the nine variants above, and the tenth (`pins-emitter-recheck-full-union`), was type-checked before its run with `pnpm exec tsc -p packages/react/tsconfig.src.json --noEmit` in its clone (the built `packages/core/lib` copied in) and exited 0, so each turned a pin red with the library source still compiling.

## Plan 12

The two plan 11 test commits and the fold each have their madge verdict recorded below, then the surface compare after the fold.

- circular: test(93-11): drive the engine tests through the public dehydrate entry point bc413ce6cf2862715666dd0157504a3da54cc550 Processed 246 files (746ms) (68 warnings)

- circular: test(93-11): retire the drop-event file now that each row has one seam c377ec2585d0184b3103e010276f1ac8fae6717f Processed 246 files (761ms) (68 warnings)

- circular: refactor(93-12): fold the internal dehydrate name into dehydrateDecisions cdfd82460c1cb066c4d4fd6bec9ed4d00ae8ba29 Processed 246 files (768ms) (68 warnings)

### Surface compare after the fold

barrel: the react barrel is the base's, the built surface equals the base snapshot and gate 13 documents 943

## Review fix 1

The two rows that count a whole-payload refusal for a payload nested past the bound, and the house-style check that reads each entry point's own body, each seen failing on a scratch clone at the head its fix landed on.

### conformance: conf-too-deep-payload-uncounted
- scratch: v93r1 at 8152c98488
- edit: projectHydrate's PayloadRefused arm skips the count when the reason is PayloadTooDeep (the arm is no longer reason-agnostic)
- diff: 0650240403b8706226a36710f835dbf0bcdd4b69e3d5acebb02796698965ed95 (1 files, +1 -1)
- run: vitest --project devtools --project react packages/react/test/HydrationEvent.test.ts packages/react/test/HydrationConformance.test.ts
- exit: 1
- result: seen failing
- seen failing: packages/react/test/HydrationConformance.test.ts :: hydrateWith: a plan becomes counts and reports PayloadRefused a payload whose subject is nested past the bound counts one drop and hands the entry back
- seen failing: packages/react/test/HydrationEvent.test.ts :: HydrationEvent PayloadRefused counts a payload nested past the bound against its own key
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }
- failing text: AssertionError: expected { dehydrated: +0, seeded: +0, …(3) } to deeply equal { dehydrated: +0, seeded: +0, …(3) }

### hydration-seam: conf-emit-moved-out-of-hydrateWith (calls)
- scratch: v93r2 at 0f8854345c
- edit: hydrateWith's emitHydrate call moves into a helper declared after it, so the file's token count stays 8 and the library source still compiles
- diff: 4e74ba1d6fb6e3ff95c8baac29139bcd544c5da3ce8faab118297f34dfbad5b3 (1 files, +5 -1)
- run: house-style
- exit: 1
- result: seen failing
- failing text: packages/react/src/HydrationEngine.ts  [hydration-seam-calls] `hydrateWith` does not call `emitHydrate`.
- failing text:     An entry point calls its planner and then its emitter itself; a call moved elsewhere in the file keeps the count and loses the report.
- failing text: 1 house-style violation(s). See AGENTS.md.

The variant of the entry-point check was type-checked before its run with `pnpm exec tsc -p packages/react/tsconfig.src.json --noEmit` in its clone (the built `packages/core/lib` copied in) and exited 0, so the check turned red with the library source still compiling and the file's token count unchanged (the run reports the one violation).

- circular: test(93): count a too-deep payload through the arm and the conformance table 8152c9848810b587c760cbbbd6e7a76bcc17b51b Processed 246 files (766ms) (68 warnings)

- circular: test(93): make the conformance drop-reason list total by type f71c9d79b85eefaa3624f3771d27ab65ddfbe706 Processed 246 files (753ms) (68 warnings)

- circular: docs(93): state what a plan does and does not write, and the one exit with no event 28a4f46e3b32e402b5ec0a7fc35b491457e2eb70 Processed 246 files (766ms) (68 warnings)

- circular: chore(93): read each hydration entry point's body for its planner and emitter calls 0f8854345ce1ae7cebd69468ebd4696d2db88ffc Processed 246 files (757ms) (68 warnings)

- circular: test(93): write the self-disagreeing entry as a literal instead of building it with the planner f05be964118d92757df684584f5f93787a3e38da Processed 246 files (757ms) (68 warnings)

- circular: test(93): share the allow builder, the recording lookup and the console spy across the hydration tests 1d95c0c15a6c91856cd5f6c2b8d0be5e8c8bc937 Processed 246 files (799ms) (68 warnings)

- circular: test(93): give the value-returning console spy its own support file 67179b61d56acb6a96a3b0ad6168aa1f9a19ed6f Processed 246 files (758ms) (68 warnings)
