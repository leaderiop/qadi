---
phase: QD-128-verification
plan: 37
subsystem: spec
tags: [spec, definitions-of-done, traceability, changesets, readme, agents, devtools]
requires:
  - phase: QD-128-verification
    provides: "plans 01-36: the journeys, the benchmark, the fix wave, the reconciled records, and the orchestrator's code step before this plan (CCR-QD-624, commits e611feaae to 7de7384bf)"
provides:
  - "DoD rows 16 and 17, the step-16, step-17 and bench paragraphs say what the example steps now prove; command column unchanged; pnpm check and check:pr equal the phase base (definitions-of-done.md Rev 1.38)"
  - "AGENTS.md 13b: the island's keyboard journeys and axe scans are part of DoD steps 16 and 17"
  - "spec/traceability.md Rev 1.561: INV-QD-517, INV-QD-518 and the ADR-QD-251 row name every journey, support and bench file the phase created; PanelText.test.ts and ViewText.test.ts §4 rows"
  - "examples/plain-page/README.md (journeys and judge, fixture cookie, pnpm bench) and examples/effect-ui-newsroom/README.md (cross-host pass)"
  - "three patch/minor changesets: devtools-ui patch, devtools minor, cli patch; no version moved"
affects: [128-38, 128-39, 128-40]
actuals:
  tokens: 26000
  tasks: 3
  commits: 3
plan_head_before: 7de7384bf83cd9b6104c3f6adec334c222d04c9b
plan_head_after: 3d2d4fdf44836928ac8200fdd10042b361db7e92
tech-stack:
  added: []
  patterns:
    - "A gate description names the proofs of the step it describes and keeps the command column unchanged, so the table stays equal to what pnpm check runs"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-37-base.sha
    - .changeset/devtools-ui-verification.md
    - .changeset/devtools-dock-words-are-dock-text.md
    - .changeset/cli-refusals-end-with-their-fix.md
  modified:
    - spec/process/definitions-of-done.md
    - spec/README.md
    - spec/traceability.md
    - AGENTS.md
    - examples/plain-page/README.md
    - examples/effect-ui-newsroom/README.md
key-decisions:
  - "CCR-QD-625 (role ccr-gates) is plan 37's one CCR; it covers the DoD, traceability, AGENTS.md and README edits"
  - "The @qadi/devtools changeset is minor, as the orchestrator's note directs, and states the one removal honestly: dockText.diff.unavailable.full (dead since the Diff segment carries its sentence once) with its replacement dockText.diff.unavailable.visible"
  - "PanelText and ViewText are not exported (surface compare equal to the phase base, 1396 exports), so the changeset names the dockText groups only"
  - "No changeset for any other package: git diff of packages/*/src against the base touches only devtools and devtools-ui, and the CLI's change is the refusal sentences in devtools' CliText plus its README"
requirements-completed: [DVVER-01, DVVER-03, DVVER-05]
coverage:
  - id: D1
    description: "DoD rows 16 and 17 and their paragraphs describe what the example steps prove; the bench paragraph says pnpm bench also runs the plain page's browser harness and stays out of pnpm check; pnpm check and check:pr equal the base's"
    requirement: "DVVER-03"
    verification:
      - kind: other
        ref: "node scripts/check-dod-table.mjs (34 steps match pnpm check, 366 references resolve); node scripts/spec-revise.mjs --check; package.json scripts.check and scripts.check:pr equal at 128-01-base.sha"
        status: pass
    human_judgment: false
  - id: D2
    description: "AGENTS.md 13b names the journeys and axe scans as part of DoD steps 16 and 17; traceability names every test path the phase created for the seven rows"
    requirement: "DVVER-05"
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0); node scripts/check-house-style.mjs (1352 files clean)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The two examples' READMEs state the development build, the fixture cookie, the journeys and judge, pnpm bench, and the cross-host pass"
    requirement: "DVVER-01"
    verification:
      - kind: other
        ref: "node scripts/check-dod-table.mjs reads the READMEs' gate references"
        status: pass
    human_judgment: true
    rationale: "Whether the prose reads as an accurate, sufficient description of the suites is a reading judgment; the gate checks references only"
  - id: D4
    description: "Changesets for @qadi/devtools-ui (patch), @qadi/devtools (minor) and @qadi/cli (patch); no package version moved and nothing released"
    requirement: "DVVER-05"
    verification:
      - kind: other
        ref: "pnpm exec changeset status (exit 0); git diff of packages/*/package.json against 128-01-base.sha holds no version line"
        status: pass
    human_judgment: false
duration: 40min
completed: 2026-12-16
status: complete
---

# Phase 128 Plan 37: The gate records Summary

**The definition of done, AGENTS.md 13b, the traceability matrix and the two examples' READMEs now state what the keyboard journeys, the cross-host pass, axe in every root and the large-feed benchmark prove, three changesets announce the phase's fixes, and the merge gate itself did not grow.**

## Performance

- **Duration:** about 40 min
- **Completed:** 2026-12-16T09:40Z
- **Tasks:** 3
- **Files modified:** 10 (6 modified, 4 created)

## Accomplishments

- Rows 16 and 17 of `spec/process/definitions-of-done.md` (Rev 1.38) and their step paragraphs say what the steps now prove: step 16 (`pnpm --filter @qadi/example-effect-ui check`) the cross-host pass in both builds (nine Log columns in production, ten in development), the sandbox, time-travel and `qadi devtools` pages by keyboard, axe in every root; step 17 (`pnpm --filter @qadi/example-plain-page check`) every tab by keyboard on a 5,000-record backlog in both builds, the judge, axe in every root and state, and `node scripts/check-house-style.mjs`'s `e2e-waits` rule for the waits. The bench paragraph says `pnpm bench` also runs the plain page's browser harness, judged by `node scripts/bench/criteria.mjs --measures`, and stays out of `pnpm check`. The command column is unchanged, `node scripts/check-dod-table.mjs` passes (34 steps, 366 references), and `scripts.check` and `scripts.check:pr` equal those at `128-01-base.sha` (T-128-48). No step was added.
- AGENTS.md 13b gains one bullet: the island's keyboard journeys and axe scans run in the plain page's two projects and the newsroom's two, wait only on named states, and are part of DoD steps 16 and 17, each named by its command.
- `spec/traceability.md` (Rev 1.561): the seven rows already named most tests (earlier plans added them in the same commits). Plan 37 closed the gaps: `backlog.spec.ts`, the plain page's `Fixture.ts` and `Waits.ts`, and the newsroom's crosshost, sandbox-keyboard, time-travel and joins specs now sit in INV-QD-518; INV-QD-517's "cited by the plans that create them" placeholder is gone; the ADR-QD-251 row names the journeys, the judge, scanner, fixture, waits, the `e2e-waits` scan and the benchmark; and `PanelText.test.ts` and `ViewText.test.ts` (created by the orchestrator's code step) have §4 rows under INV-QD-478. `bash spec/scripts/verify-traceability.sh --strict` passes (21 PASS, 0 FAIL). Each of the seven rows names at least one existing test file.
- The plain page's README gains "The journeys and their judge", "The fixture cookie" (the four fields and the `qadi-bench` cookie) and "The benchmark" (port 3233, the criteria file, the reader, the self-test that is step 34); the newsroom's README gains "The cross-host pass" and its Testing paragraph names the development project on 3222.
- Three changesets, no version moved (details below).

## Task Commits

1. **Task 1 (tracer): DoD rows 16 and 17, paragraphs and bench paragraph; CCR-QD-625, README Rev 1.721, DoD Rev 1.38** - `bcea95e87` (docs). Verified end to end before expanding: gate 11 (`node scripts/check-dod-table.mjs`), `node scripts/spec-revise.mjs --check`, `pnpm check` equal to base.
2. **Task 2: AGENTS.md 13b, traceability Rev 1.561, the two READMEs** - `8f9afd5eb` (docs)
3. **Task 3: the changesets** - `3d2d4fdf4` (docs)

**Plan metadata:** the docs(128-37) close-out commit that carries this SUMMARY, STATE.md and ROADMAP.md.

## The changesets

| File | Package | Level | What it names |
| ---- | ------- | ----- | ------------- |
| `.changeset/devtools-ui-verification.md` | `@qadi/devtools-ui` | patch | forced-colours rules for every colour-drawn state, the one description carrier (titles removed; what a pointer user now reads instead), reflow at 320 px and in the 280 px side dock with the tablists' overflow cue, focus on the renderer's first commit, and the smaller journey corrections |
| `.changeset/devtools-dock-words-are-dock-text.md` | `@qadi/devtools` | minor | `dockText.panels` and `dockText.views`; sentence-case labels; the matrix cell name leading with the visible verdict word; thousands grouping and the waiting state; `dockText.diff.unavailable.full` removed (use `.visible`); the three `cliText.refusals` sentences end with their fix; `useDiagnosticsStatus` (not in any barrel) removed |
| `.changeset/cli-refusals-end-with-their-fix.md` | `@qadi/cli` | patch | the redirect, `QADI_HEADERS` line and `--header` refusal sentences; the README's `read -rs` examples |

No other package changed under `packages/*/src` since the base (devtools and devtools-ui only), so no further changeset. `pnpm exec changeset status` exits 0; no `changeset version`, publish, tag or release ran; `git diff` of `packages/*/package.json` against the base holds no version line (T-128-49).

## Carry-note items verified in place (code step before this plan, record `step37b.out.md`)

Each was checked on disk and not redone:

- `dock-panel-words` reads every `.ts` and `.tsx` of `dock/` and `state-words` reads `state/` (AGENTS.md 13b, ADR-QD-248 Rev 1.15 note) - e611feaae, ed397d52e, 7de7384bf. The words moved to `dockText.panels` (`PanelText.ts`) and `dockText.views` (`ViewText.ts`).
- Owner approval 10: the three `cliText` refusals end with their fix, BEH-QD-1047's As-built note is gone, ADR-QD-249 section b and BEH-QD-1044/1045/1047 quote the new text (d38c889c5; "owner-approved expectation change (2026-12-16, item 10)" in its commit).
- `useDiagnosticsStatus` and its test removed (41a37b2fc), no public row moved; DL22's title says "the eleventh step of fifteen", `DockModel.ts` says "fifteen steps", `DockText.ts`'s copy-button comment names no title (5d973c85b).
- `scripts/spec-revise.mjs` reads `N.M (draft)` and `--check` refuses a document it cannot read, with planted cases (ec208df60, 2a888685b); `--check` passes here.
- `packages/cli/README.md` writes `read -rs QADI_TOKEN && export QADI_TOKEN`; the website's `devtools.md` links the CLI page at each `qadi mcp` (24d90031c).
- AGENTS.md section 13's Selection API list names the third call (Inspector's "Select trace id", BEH-QD-1073): confirmed, no edit.
- `examples/effect-ui-newsroom/scripts/e2e.mjs` finds its own Playwright binary (29aacca3a, plan 27's fix wave): confirmed, nothing to do.

Expectation changes: none made in this plan (documentation only). The pre-phase pin changes in the code step are the orchestrator's: owner approval 10's three pins.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A second and third changeset beyond the plan's "other package a review fix touched"**
- **Found during:** Task 3
- **Issue:** the plan names `.changeset/devtools-ui-verification.md` and "one for every other package a fix touched"; the carry notes add `@qadi/devtools` minor and `@qadi/cli` patch, and `git diff` of `packages/*/src` confirms devtools is the one other package touched.
- **Fix:** wrote both, as directed by the carry note.
- **Files modified:** `.changeset/devtools-dock-words-are-dock-text.md`, `.changeset/cli-refusals-end-with-their-fix.md`
- **Committed in:** 3d2d4fdf4

**2. [Rule 1 - Bug] Stale "cited by the plans that create them" text in two traceability rows**
- **Found during:** Task 2
- **Issue:** INV-QD-517, INV-QD-518 and the ADR-QD-251 row ended with a placeholder promise that later plans would cite their files; the plans had cited most, and the placeholder made the rows read as unfinished.
- **Fix:** replaced each with the actual list, and added the files no row named.
- **Committed in:** 8f9afd5eb

**Total deviations:** 2 auto-fixed (1 missing critical, 1 stale text). **Impact on plan:** none; both inside the plan's files.

## Issues Encountered

- `plan_head_before` is the plan's base sha (`128-37-base.sha`, written before the first edit): the per-plan ledger of protocol 0c was not created, so the commit count is `git rev-list --count 7de7384bf..HEAD` = 3 task commits (the close-out commit follows).
- `pnpm typecheck` and `pnpm test:tstyche` were not re-run: this plan changed no TypeScript (markdown, a changeset and README text only), and the code step before it ran both at exit 0.
- The plain page's `check` (wall time) was not run: no plan 37 change touches a spec or build; the code step's last run was 144 e2e in 2m30s at load average 6.4.

## Known Stubs

None.

## Next Phase Readiness

Plans 38 to 40 (the orchestrator's verifier re-runs, then the close): the gate records are final for plan 37's scope. Plan 40 should still run the plain-page suite three times, and any later spec or journey path added needs its row in INV-QD-517/518 in the same commit.

## Threat Flags

None. Documentation and changeset files only.

## Self-Check: PASSED

- Created files exist: `.planning/phases/QD-128-verification/128-37-base.sha`, `.changeset/devtools-ui-verification.md`, `.changeset/devtools-dock-words-are-dock-text.md`, `.changeset/cli-refusals-end-with-their-fix.md`.
- Commits `bcea95e87`, `8f9afd5eb` and `3d2d4fdf4` are ancestors of HEAD.
- `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check`, `bash spec/scripts/verify-traceability.sh --strict` (PASS 21, FAIL 0), `node scripts/check-house-style.mjs` and `pnpm exec changeset status` all exit 0.
