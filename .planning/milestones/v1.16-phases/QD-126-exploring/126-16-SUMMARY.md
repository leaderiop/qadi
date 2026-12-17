---
phase: QD-126-exploring
plan: 16
subsystem: devtools-island
status: complete
tags: [access-tab, who-can-view, directory-control, typed-subject-card, observed-resources, withdrawal, dock-panel-words]

requires:
  - phase: QD-126-exploring
    provides: "the who-can session, whoCanText and the grants store (plans 09 to 12), the Access tab's form, run row, result head and matrix grid (plans 13 to 15), SimulationSession.seedFrom (plan 15)"
provides:
  - "the Who can view: Action and Resource selects, the plan sentence before Run who can, the limits panel before the three lists, rows with a disclosure keyed by candidate, Open in Simulator, remedies in a denied row under both grants, muted empty-list sentences, no copy or export"
  - "state/WhoCanView.ts: the pure layout (whoCanLayout), the row toggle, the select readers, whoCanAnnouncement and withdrawalAnnouncement"
  - "absence without the grant: no Who can button, directory control, directory row or who-can word anywhere in the dock, and the directory is never read for a refused viewer"
  - "the directory control: one button that reads and then re-reads the host's directory, the toggle that includes its subjects, the model's sentence for each state, no button where the host gave no directory"
  - "the typed-subject card reusing the Simulator's subject card (roles, permissions and attributes through the Simulator's own chip codec) via MatrixSession.addSubjectChip and removeSubjectChip"
  - "the Observed resources select, fed by a bounded (50), deduplicated, most-recent-first model reading of the logged records (observedResourcesOf, MatrixSession.observed, matrixText.observed)"
  - "RunAnnouncements gains the whoCan kind: a pressed who-can run's end is announced once from the mount, and a withdrawn permission's cleared results are announced once"
affects: [126-19, 126-34, access-tab]

actuals:
  tokens: 30000
  tasks: 3
  commits: 4

commits: 4
plan_head_before: 9e98f570434cae41cd964e30e62334e142f20670
plan_head_after: e3f7e3a18f5edafb21bace3eda660e3fba266243

tech-stack:
  added: []
  patterns:
    - "the Who can view paints a layout built by pure functions of the who-can snapshot; a row's explanation reuses the matrix detail pane's DetailBody and bodyOf, and its remedies reuse the Why not view's remediesIdleBlock, remediesRunningBlock, RunControls and RemedyResultsView, so a decision and a remedy are worded and drawn once"
    - "the Simulator's FieldEditor and SubjectCard are generic over their commands, so the Simulator and the question form draw one subject card with their own sessions"
    - "an unread-by-default reading (observed resources) is a call-time session member re-read by a timeline subscription, not a store, so BEH-QD-700's store table is unchanged"
    - "withdrawal focus is read after the commit (focusNow, moved to AccessFocus.ts): the tabpanel takes focus only when the dock's own focus was lost with the removed control"

key-files:
  created:
    - packages/devtools/src/model/ObservedResources.ts
    - packages/devtools-ui/src/state/WhoCanView.ts
    - packages/devtools-ui/src/dock/panels/WhoCanPanel.tsx
    - packages/devtools-ui/src/dock/panels/AccessFocus.ts
    - packages/devtools-ui/test/state/WhoCanView.test.ts
    - packages/devtools-ui/test/dock/WhoCanPanel.test.ts
    - packages/devtools-ui/test/dock/WhoCanAbsent.test.ts
    - packages/devtools-ui/test/dock/AccessDirectory.test.ts
    - packages/devtools-ui/test/dock/AccessFormCards.test.ts
    - packages/devtools-ui/test/support/whoCanSnapshot.ts
    - packages/devtools-ui/test/support/grants.ts
  modified:
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/model/MatrixSession.ts
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/src/model/SimulationInput.ts
    - packages/devtools/src/model/WhoCanSession.ts
    - packages/devtools/src/model/WhoCanText.ts
    - packages/devtools/test/model/MatrixSession.test.ts
    - packages/devtools/test/model/MatrixText.test.ts
    - packages/devtools/test/model/WhoCanText.test.ts
    - packages/devtools-ui/src/state/AccessView.ts
    - packages/devtools-ui/src/state/MatrixGrid.ts
    - packages/devtools-ui/src/state/RunAnnouncements.ts
    - packages/devtools-ui/src/state/WhyNotView.ts
    - packages/devtools-ui/src/dock/panels/AccessForm.tsx
    - packages/devtools-ui/src/dock/panels/AccessPanel.tsx
    - packages/devtools-ui/src/dock/panels/MatrixGrid.tsx
    - packages/devtools-ui/src/dock/panels/Simulator.tsx
    - packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/dock/AccessFocus.test.ts
    - packages/devtools-ui/test/state/AccessView.test.ts
    - packages/devtools-ui/test/state/RunAnnouncements.test.ts
    - packages/devtools-ui/test/styles/AccessStyles.test.ts
    - packages/devtools-ui/test/support/matrixGrid.ts
    - packages/devtools-ui/test/support/matrixSnapshot.ts
    - scripts/check-house-style.mjs
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md
    - .planning/WINDOWS.md

key-decisions:
  - "Autonomous: the typed-subject card reuses the Simulator's SubjectCard and FieldEditor, generalised from a SimulationSession to add and remove callbacks, and edits go through new MatrixSession.addSubjectChip and removeSubjectChip that use the Simulator's own fieldOps, so a chip is refused exactly as in the Simulator and the island builds no subject"
  - "Autonomous: the observed resources are a call-time MatrixSession.observed() reading re-rendered by a timeline subscription, not a store or a snapshot member; it adds no store, so BEH-QD-700 is unchanged, and it adds no public name (the island reads its types through ReturnType)"
  - "Autonomous: a who-can row's disclosure reuses the matrix detail pane's explanation (explainedBody and bodyOf over the decision the row already holds) and the Why not view's remedy controls, so no second explanation or remedy wording exists"
  - "Autonomous: the view the viewer chose is panel state reset to Matrix while the grant is not held (viewIn), so a later grant does not reopen a view the viewer left, and the layout of a view that is not offered is never drawn"
  - "Autonomous: a select's value names an option only when it is an unsigned integer, so the empty value of the observed-resources select and of a select with no option names none"
  - "Autonomous: the directory sentence is plain text and not a second live region; the polite announcement of a withdrawal is the mount's, said once"

requirements-completed: [DVEXR-02]

metrics:
  duration: "about 35 minutes of clock time after the 126-15 close, over a context that was compacted once"
  completed: 2026-12-10
---

# Phase QD-126 Plan 16: The Who can view, absence without the grant, the directory control and the withdrawal announcement Summary

The Who can view of the Access tab, from the Action and Resource selects to three lists of candidates, with the limits of the answer in a panel before them, no trace of it without the who-can grant, the directory control, the typed-subject card and the `Observed resources` select, and the announcement and focus a withdrawn permission owes.

## What was built

**Task 1 (tracer, `fac51c95e`).** A granted viewer presses `Who can`, picks an action and a resource, reads the plan sentence and presses `Run who can`; the answer is drawn limits first (`limits of this answer`, a panel that is never collapsed and precedes the first list in the document), then `Allowed among N candidates`, `Denied` and `Failed`. An allowed row reads `alice (typed) — via ...`, a denied row its closest branch. The tracer also carried the model additions the two UI-SPEC rows plan 14 cut needed: `observedResourcesOf` (bounded at 50, deduplicated, most recent first, a withheld id names none), `matrixText.observed`, `MatrixSession.observed()`, `addSubjectChip` and `removeSubjectChip` (the Simulator's own codec), `whoCanText.question`, `WhoCanSession.remediesOf` and `simulatedOf` shared by both sessions. `WhoCanPanel.tsx` joined `PANEL_WORDS_FILES`; stylesheet rows with pins in `AccessStyles.test.ts`.

⚡ Tracer verified end-to-end — expanding. (The task's verify, `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test/dock/WhoCanPanel.test.ts`, `pnpm exec tsc -b packages/devtools-ui` and `node scripts/check-house-style.mjs`, was green before any other task started, and the whole devtools and devtools-ui projects were green before the commit.)

**Task 2 (`efaaab5a8`).** Tests for absence (a refused viewer, by 403 and by an unreachable route, finds no `who can` or `directory` text, no Who can button and no directory control, and a spy on `subjects.list` counts zero reads; the granted twin finds them and still reads nothing until the button is pressed), the directory control (one button whose element is the same after a load and then says `Reload directory subjects`; a failing directory shows its sentence in the warn ink and adds no candidate; no directory given is a muted sentence and no button), remedies in a denied row's disclosure only under both grants (and no remedy word at all otherwise), muted empty-list sentences, and no copy, export or download control. The pure layout has its own 19 tests. Writing them found one defect: an empty select value read as the first option (`Number("")` is 0), fixed with an unsigned-integer reader.

**Task 3 (`59e8570b3`).** `RunKind` gained `"whoCan"` with its watch; a watch on the who-can snapshot says `whoCanText.clearedAnnounced` once when a held result goes with the grant. DOM tests: withdrawing while the view is open returns the tab to `Matrix` with the result gone, the polite region says the cleared sentence, a host `<input>` keeps focus (rule F1), and a removed `Who can` button's focus moves to the Access tabpanel (mutation-checked: removing the `focusPanel()` call fails that test).

**Spec and ledger (`e3f7e3a18`).** BEH-QD-1030 states the Who can view, directory control, typed-subject card, observed resources and the withdrawal as built (revision 1.9); the traceability rows of BEH-QD-1021, 1027, 1028 and 1030 replace their not-yet-written clauses with the tests that landed and the new test files have rows (revision 1.495); `.planning/WINDOWS.md` entry 6 is fixed.

## Orchestrator carry-note deviation closed

Plan 14 cut two UI-SPEC rows from the Access form and recorded them as WINDOWS entry 6. Both are built here: the typed-subject card now edits roles, permissions and attributes with the Simulator's own subject card, and the `Observed resources` select is fed by the bounded, deduplicated model reading, with its words in `matrixText.observed` and its bound `OBSERVED_RESOURCE_BOUND` in the model. Tests: `MatrixSession.test.ts` (MS19 to MS23), `MatrixText.test.ts` (MT30) and `AccessFormCards.test.ts`. Entry 6 is marked fixed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] An empty select value named the first option**
- **Found during:** Task 2 (the pure layout test)
- **Issue:** `actionAt` and `resourceAt` read `Number(value)`, so the observed-resources and who-can selects' empty value `""` named option 0.
- **Fix:** an unsigned-integer reader; anything else names no option.
- **Files modified:** `packages/devtools-ui/src/state/WhoCanView.ts`
- **Commit:** `efaaab5a8`

**2. [Rule 2 - Missing critical] A second live region from the directory sentence**
- **Found during:** Task 3
- **Issue:** the directory sentence first carried `role="status"`, which duplicates the mount's polite announcements and changes what `[role=status]` queries find.
- **Fix:** plain text; the mount's region stays the one announcer.
- **Files modified:** `packages/devtools-ui/src/dock/panels/AccessForm.tsx`
- **Commit:** `59e8570b3`

**3. [Rule 3 - Blocking] Shared pieces made reachable**
- **Found during:** Task 1
- **Issue:** the Who can rows needed the matrix detail pane's body, the Why not view's remedy block and the Simulator's subject card, each module-private or bound to a session.
- **Fix:** exported `explainedBody`, `bodyOf`, `RunControls`, `RemedyResultsView`, `remediesIdleBlock` and `remediesRunningBlock`; generalised `FieldEditor` and `SubjectCard` to take commands; moved `focusNow` to `AccessFocus.ts`. Behaviour of the Simulator, the grid and Why not is unchanged (their tests pass untouched).
- **Commit:** `fac51c95e`

TDD order: Task 1 was a tracer, so its tests followed the code it proved; Tasks 2 and 3 added their tests after the tracer's implementation already satisfied them, and a mutation of the withdrawal focus call was run to see that test fail.

## Owner-approved expectation changes (items recorded in 126-CONTEXT.md)

- Standing item 8: `packages/devtools-ui/test/state/RunAnnouncements.test.ts` (present at the phase base, created in `480d0a5c0`) gained a `whoCan` store in its fixture, because `RunAnnouncementsModel` gained the planned `whoCan` member and `RunKind` the planned `"whoCan"`. No existing expectation was weakened or changed; the new who-can cases are additions.

## Plan-directed updates of tests written in this phase

- `packages/devtools-ui/test/state/AccessView.test.ts` (created in `c5c214032`, plan 13): its inline `form` fixtures gained `typedFields: []`, and the typed-subjects expectation became `[{ id: "alice", fields: [] }]`, because `MatrixForm` and the typed subject view gained the planned card fields.
- `packages/devtools-ui/test/support/matrixSnapshot.ts` (created in `6affdf72d`, plan 14): the form fixture gained `typedFields: []`.
- `packages/devtools-ui/test/support/matrixGrid.ts` (created in `70f6a0618`, plan 15): `allowing` and `denying` are now exported, for the who-can fixtures.

## Verification

- `pnpm vitest run --project devtools --project devtools-ui --maxWorkers=6`: 315 files passed, 5034 tests passed, 3 skipped.
- `pnpm exec tsc -b packages/devtools packages/devtools-ui` and `pnpm exec tsc -p tsconfig.test.json --noEmit`: clean.
- `node scripts/check-house-style.mjs` (no pipe): clean, 1127 files, including `dock-panel-words` over `WhoCanPanel.tsx`.
- `pnpm exec oxlint` over both packages: only warnings that were there before this plan.
- `pnpm circular`: no circular dependency.
- Surface: `node scripts/surface-diff.mjs compare` against the phase base, captured with `2>&1`, has no `KIND` or `ENTRY` line, and every difference is in `126-surface-expected.txt`; this plan adds no public name.
- `node scripts/check-api-surface.mjs`: 1341 exports documented.
- `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs`: clean. `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail, 0 skip.
- `node scripts/check-package-install.mjs` (gate 14): 11 packages pack, resolve and authorize.
- Coverage thresholds were not measured (`pnpm check` is not run in this phase); every new module has direct tests.

## Known Stubs

None.

## Threat Flags

None. The surface added is the dock's own rendering of what the model answers; no endpoint, auth path or trust boundary changed. T-126-68 is mitigated by `WhoCanAbsent.test.ts`, T-126-69 by the withdrawal tests, T-126-70 by the no-copy-or-export test.

## Self-Check: PASSED

Created files found on disk: `ObservedResources.ts`, `WhoCanView.ts`, `WhoCanPanel.tsx`, `AccessFocus.ts` and the five new test files and two support files. Commits `fac51c95e`, `efaaab5a8`, `59e8570b3` and `e3f7e3a18` are ancestors of HEAD.
