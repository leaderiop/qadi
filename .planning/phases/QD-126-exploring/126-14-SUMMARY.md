---
phase: QD-126-exploring
plan: 14
subsystem: devtools-island
status: complete
tags: [access-tab, matrix-view, run-announcements, focus-rule, dock-panel-words, question-form]

requires:
  - phase: QD-126-exploring
    provides: "the matrix session, matrixText and the candidate model (plans 08 to 10), the Access tab frame, accessLayout and dock-panel-words (plan 13)"
provides:
  - "the Matrix view of the Access tab up to the grid: toolbar (view group, Source group, question line with Edit question), the shared question form, the plan-first run row and the result head"
  - "the matrix run's end announced from the mount (RunAnnouncements gains the matrix run kind) and rule F1 in the panel's layout effect"
  - "matrixText.question, dockText.access.form's subject labels, and the matrix snapshot's form and about members"
  - "the Access stylesheet rows, pinned by AccessStyles.test.ts, and AccessForm.tsx on the dock-panel-words list"
affects: [126-15, 126-16, 126-19, access-tab]

actuals:
  tokens: 44500
  tasks: 3
  commits: 5

commits: 5
plan_head_before: f0bf975eb315732aa2bfdd1b2c538bb169cb7672
plan_head_after: a6300f7449cb8d51e7c40b3c834822ffbc98052c

tech-stack:
  added: []
  patterns:
    - "a panel's layout is one pure function of the session snapshot plus the viewer's disclosure choice (accessLayout); the panel paints it and forwards the commands pure draft helpers build"
    - "types the island needs from the model are inferred (ReturnType, Parameters) so no public name is added to the barrel"
    - "a run's end is owed by a press (runs.owe) and paid by the mount's watch over the session, so it is said once, whichever tab is open"
    - "rule F1 reads where focus is at the run's end (the dock's own button, a removed stop button, or elsewhere) in one pure function, focusAfterRun"

key-files:
  created:
    - packages/devtools-ui/src/dock/panels/AccessForm.tsx
    - packages/devtools-ui/test/dock/AccessFocus.test.ts
    - packages/devtools-ui/test/styles/AccessStyles.test.ts
    - packages/devtools-ui/test/support/accessFixtures.ts
    - packages/devtools-ui/test/support/matrixSnapshot.ts
  modified:
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/src/model/MatrixSession.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools-ui/src/dock/panels/AccessPanel.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/state/AccessView.ts
    - packages/devtools-ui/src/state/RunAnnouncements.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - scripts/check-house-style.mjs
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md

key-decisions:
  - "Autonomous: the question line's sentence is matrixText.question (carry note 27), and the matrix snapshot gains form (what the form lists) and about (what the plan sentence says besides counts), so the island derives no key format, no inline-policy rule and no plan source of its own and adds no public name"
  - "Autonomous: the view group holds Matrix only; the Who can button and the directory control belong to plan 16, and the faults group to plan 19"
  - "Autonomous: the form is open while no result is held, closes when a run starts, and the viewer's Edit question choice holds only for the run phase it was made in"
  - "Autonomous: the focus the dock owes is read at render time (React fires no blur on removal) and computed by the pure focusAfterRun; the host page's focus is never taken"
  - "Autonomous: AccessForm.tsx is a second file on PANEL_WORDS_FILES, so the form's words are held by the same rule as the panel's"

requirements-completed: [DVEXR-01]

duration: 75 min
completed: 2026-12-10
---

# Phase 126 Plan 14: The Matrix view up to the grid Summary

**The Access tab runs a matrix end to end from the panel: it states the plan's cost before `Run matrix`, shows the progress and `Stop matrix`, the `partial` and `stale` tags and the result head, announces the run's end from the mount, and never moves the host page's focus.**

## Accomplishments

- **Tracer (task 1).** With a catalogue of two roles and a policy, the test fills the question, reads the plan sentence (it precedes `Run matrix` in DOM order), presses the button and reads `2 cells: 1 allowed, 1 denied.` with the measured-under line. No `setAttribute("style"` or `cssText` in the panel.
- **Every state (task 2).** Not ready, too large, live plan with port calls, `Live` aria-disabled without ports (with the model's reason as its title), running with `Evaluated {i} of {c}.` and `Stop matrix`, stopped with the `partial` tag, stale with its tag and line, the incomplete line exactly when a cell is unanswered, the not-captured fix only when one is not captured, the form's open rule and `Edit question`. `aria-describedby` on `Run matrix` names an id in the dock's own root. The stylesheet rows are pinned (inline-flex, nowrap groups; the question line the one flexible item; spacing by tokens).
- **Announcement and focus (task 3).** `RunKind` gains `"matrix"` (a full-union edit) and one `watch` over the matrix session; the panel records the debt on a press only. Rule F1: a host input keeps focus through a run's end, a stale mark and the directory answering; focus lands on the summary heading when `Run matrix` held it (or the removed `Stop matrix`), and `Stop matrix` returns focus to the run button.
- **Model additions.** `matrixText.question`, `dockText.access.form.{subjectHeading, subjectId, removeItem}`, and the snapshot's `form` and `about`.

## Task Commits

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | `6affdf72d` | the Matrix view from question to summary, the announcement, rule F1, the model additions |
| 2 | `13ee74e13` | every run-row and head state, and the stylesheet rows pinned |
| 2 (fix) | `407066ec4` | the panel tests press a null-checked element, no type assertion (house-style) |
| 3 | `ecba54470` | the focus tests (host input, summary heading, stop to run) |
| docs | `a6300f744` | BEH-QD-1030's run-row, form and focus requirements; traceability rows |

The tracer commit also holds the announcement and F1 code of task 3; its tests landed in the task 3 commit. `13ee74e13` was committed with six `no-type-assertion` house-style violations in test code (the gate ran, but its failure did not stop the chained commit); `407066ec4` removes them.

## Plan-directed update of a test written in this phase

- `packages/devtools-ui/test/state/AccessView.test.ts` and `test/dock/AccessPanel.test.ts` (created in `c5c214032`, plan 13) pinned `accessLayout({ policy })` and the empty card alone. `accessLayout` now takes the whole matrix snapshot and the disclosure choice, as plan 14 directs; the empty-card cases are kept (same expectations, new argument) and the layout cases are added.
- `packages/devtools-ui/test/state/RunAnnouncements.test.ts` (a plan-125 test, present at the phase base): its fixture gains a `matrix` store because `RunAnnouncementsModel` gains the `matrix` member, and no existing expectation changed. Recorded under standing item (8): a pre-phase fixture that only adds a planned new member to a closed union, weakening nothing.

## Deviations from Plan

### Scope cuts, decided autonomously

**1. [Scope] No `Who can` button, no directory control or its sentences.** They belong to plan 16 (confirmed in its PLAN), so the view group holds `Matrix` only and `AccessViewId` is `"matrix"`; plan 16 widens it and each place that lists it fails to compile until it does.

**2. [Scope] The typed-subject card edits the id only.** It has a heading, an `id` input, `Remove subject`, `Add subject` (a generated `subject-{n}`) and `Add the Simulator's subject`. No roles, permissions or attributes chips are built, and the `Observed resources` select is not built because the model has no reading of logged resources (only subject ids are seen). A resource chip takes plain id text and becomes `{ id }`. Both are recorded in `.planning/WINDOWS.md` as a deviation for a later plan or the verifier.

**3. [Rule 3 - Blocking] The model gained two snapshot members** (`form`, `about`) and two exported interfaces (`CandidateChoice`, `MatrixForm`) that are not in the barrel, so the surface compare shows only the names earlier plans expected and no `KIND` or `ENTRY` line.

### Auto-fixed Issues

**4. [Rule 1 - Bug] `13ee74e13` carried house-style violations** (see Task Commits); fixed in `407066ec4` and the gate is clean at HEAD.

## Owner-approved expectation changes

None needed. No RED, characterization or value-pin expectation present at the phase base changed (the `RunAnnouncements` fixture extension is item (8) above).

## Known Stubs

None. The two scope cuts above are missing controls, not stubbed data; no empty value flows to the UI.

## Carry notes for later plans

- Plan 15 (grid): the result head is in place and focus after a run lands on its heading (`tabindex="-1"`); the grid goes under `.qd-matrix-result`.
- Plan 16: widen `AccessViewId`, add the `Who can` button to the view group (absent without the grant), the directory control and its sentences, and the `whoCan` run kind; `whoCanText` has no question-line sentence yet.
- Plan 19: the faults group is absent from the toolbar.
- After a run the model clears the `Live` choice, so a result measured live is marked stale (source) once the run ends; that is the model's behavior (MS14), and the panel shows it as the stale tag and line.
- No store was added, so BEH-QD-700 (23 stores, 30 bounds rows) is unchanged.

## Verification

- `pnpm vitest run --project devtools-ui`: 124 files, 1779 tests passed. `--project devtools`: 183 files passed, 3 skipped, 3147 tests passed.
- `pnpm exec tsc -b .` and `tsc -p tsconfig.test.json`: clean. `node scripts/check-house-style.mjs`: clean. `node scripts/check-api-surface.mjs`, `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs`: pass. `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail.
- Surface compare against the phase base: only the expected `ADDED` names and the owner-approved `RemediesGrant` and `fetchRemediesGrant` removals; no `KIND` or `ENTRY` line.

## Self-Check: PASSED

- FOUND: packages/devtools-ui/src/dock/panels/AccessForm.tsx, packages/devtools-ui/test/dock/AccessFocus.test.ts, packages/devtools-ui/test/styles/AccessStyles.test.ts, packages/devtools-ui/test/support/accessFixtures.ts, packages/devtools-ui/test/support/matrixSnapshot.ts
- FOUND commits: 6affdf72d, 13ee74e13, 407066ec4, ecba54470, a6300f744
