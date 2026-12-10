---
phase: QD-126-exploring
plan: 15
subsystem: devtools-island
status: complete
tags: [access-tab, matrix-grid, roving-focus, detail-pane, open-in-simulator, dock-panel-words]

requires:
  - phase: QD-126-exploring
    provides: "the matrix session, matrixText and the candidate model (plans 08 to 10), the Access tab's form, run row and result head (plan 14)"
provides:
  - "the matrix grid: a role=grid table in its own scroll box, one tab stop with a roving cell, a selection keyed by candidate, column and resource, and a detail pane that explains the held decision with the Simulator's own components"
  - "state/MatrixGrid.ts: the pure grid state (matrixGridKey, the selection's key, the axes, matrixGridView, detailOf, seedOf)"
  - "SimulationSession.seedFrom: the Simulator takes one cell's policy, candidate, action, resource and source and holds no result"
  - "matrixText.noFields and matrixText.allFields: the two sentences of a Fields grid with no column"
affects: [126-16, 126-19, 126-34, access-tab]

actuals:
  tokens: 22500
  tasks: 3
  commits: 4

commits: 4
plan_head_before: 6cd46c411b341340b56676cceee560471b142264
plan_head_after: 91261f457a64058f9a05d3730b6844e375c8a695

tech-stack:
  added: []
  patterns:
    - "the grid paints a view built by pure functions of the held result and the viewer's axes; every key goes through one pure function (matrixGridKey) and the component forwards its command"
    - "one scrollIntoView call from a ref, made only by a layout effect that a key's move armed, so a press or a Tab that lands on a cell never scrolls"
    - "the detail pane reads the held decision through readOutcome and the Simulator's resultBody and resultGrant (exported unchanged), so there is one explanation component"
    - "a seed parameter type is written inline on the session's member so no public name is added"

key-files:
  created:
    - packages/devtools-ui/src/state/MatrixGrid.ts
    - packages/devtools-ui/src/dock/panels/MatrixGrid.tsx
    - packages/devtools-ui/test/state/MatrixGrid.test.ts
    - packages/devtools-ui/test/state/MatrixGrid.property.test.ts
    - packages/devtools-ui/test/dock/MatrixGrid.test.ts
    - packages/devtools-ui/test/support/matrixGrid.ts
  modified:
    - packages/devtools/src/model/MatrixText.ts
    - packages/devtools/src/model/SimulationSession.ts
    - packages/devtools/test/model/MatrixText.test.ts
    - packages/devtools/test/model/SimulationSession.test.ts
    - packages/devtools-ui/src/dock/panels/AccessPanel.tsx
    - packages/devtools-ui/src/dock/panels/Simulator.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/styles/AccessStyles.test.ts
    - scripts/check-house-style.mjs
    - spec/behaviors/40-devtools-exploring.md
    - spec/traceability.md

key-decisions:
  - "Autonomous: seedFrom takes { policy, candidate, action, resource, source } and not the plan's subject: it adds the policy (a Simulator seeded without the cell's policy would answer another question) and takes the candidate itself, resolved by the model's own subjectOf, so a role candidate fills the form with the subject its role flattens to and the island never builds a subject"
  - "Autonomous: the cell's explanation reuses the Simulator's resultBody and resultGrant, exported with no other change, plus VerdictTag; not ResultCard, whose Ran state and duration line would claim a run that did not happen"
  - "Autonomous: the selection and the axes live in AccessPanel, so a selection survives Held to Running to Held and is cleared on Idle and RunFailed (selectionAfter), and is keyed by the candidate phrase, the column, the action and the resource key"
  - "Autonomous: the grid is named by the held result's own policy label, not the draft's, so a result read after the form changed still says what it measured"
  - "Autonomous: a Fields grid with no column says noFields when no candidate is allowed and allFields when some candidate is allowed and the policy narrows no field, because an allow that names no field shows every field (INV-QD-004) and no column must not read as no access"
  - "Autonomous: a key acts at the roving stop, which focus keeps equal to the focused cell, so a keydown on a node that does not hold focus acts at the stop"

requirements-completed: [DVEXR-01]
---

# Phase 126 Plan 15: The matrix grid Summary

**The Matrix view's grid: roving cells with one tab stop and one scroll into view, a detail pane that explains the held decision through the Simulator's own components, and `Open in Simulator` through `SimulationSession.seedFrom`.**

## Performance

- Tasks: 3 of 3, three task commits plus the spec and traceability commit
- Files: 11 modified and 6 created in the plan's own files, plus the two spec files

## Accomplishments

- A held matrix is a `<table role="grid">` in `.qd-matrix-scroll`: a corner header, one column header per action (or field), one row header per candidate with its seen-in-the-log tag, and one cell per column, never virtualised. Each cell carries its tag in words and the model's sentence (`matrixText.cellName`) as its accessible name; a failure and a miss take the warn treatment and never the deny one, and a test pins each state (T-126-67).
- Selecting a cell (a click, Enter or Space) shows the held decision in the pane through `readOutcome`, `resultBody` and `resultGrant`, with the measured-under line and `Open in Simulator`. A test counts evaluations at `decideEach` and `evaluate` under `vi.mock("@qadi/core")` and finds none on a select or on opening in the Simulator, and the matrix session's subscribers are not called (T-126-66).
- The grid is one tab stop. `matrixGridKey` (pure) maps arrows, Home, End, Ctrl+Home and Ctrl+End to a move and Enter and Space to a select on a body cell only; a key that moves the stop moves focus with the ring and calls `scrollIntoView({ block: "nearest", inline: "nearest" })` once, from a ref, in a layout effect that only a key arms. `grep -c scrollIntoView` on the panel prints 1.
- The stylesheet rows of UI-SPEC's grid: the one scroller, the sticky header row, row-header column and corner, `scroll-padding-top: 28px` and `scroll-padding-left` at the row header's width (240px, 144px below a 400px container), the pane beside the grid from 720px and under it below, and no verdict fill on a cell. `AccessStyles.test.ts` pins each.
- `SimulationSession.seedFrom` fills policy, subject, action, resource and source in one update and drops any run held or in flight; the Simulator holds no result until its own `Run`.
- `MatrixGrid.tsx` is on `PANEL_WORDS_FILES`: it writes no English word.

## Task Commits

1. Task 1 (tracer): a held matrix painted as a grid, a cell selected, its explanation from the held decision: `70f6a0618`
2. Task 2: roving cells, one scroll into view, the property sweep and the stylesheet pins: `8a56d826c`
3. Task 3: `Open in Simulator` and `seedFrom`: `ebdcbb313`
4. Spec and traceability (BEH-QD-1025 states the grid as built, the traceability rows name the tests): `91261f457`

The tracer feedback gate ran the task's verify end to end before Task 2 began and passed: "Tracer verified end-to-end — expanding".

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] `seedFrom` carries the policy and the candidate**
- **Found during:** Task 3
- **Issue:** the plan seeded "candidate subject, action, resource and source". A Simulator opened without the cell's policy would answer a different question than the cell holds, and a role candidate has no subject of its own to pass (the model's `subjectOf` makes it, and is not public).
- **Fix:** `seedFrom({ policy, candidate, action, resource, source })`, the candidate resolved inside the session by `subjectOf`; the parameter type is written inline so no public name is added.
- **Files modified:** `packages/devtools/src/model/SimulationSession.ts`
- **Commit:** `ebdcbb313`

**2. [Rule 2 - Missing critical functionality] The Fields grid with no column had one sentence, and it was wrong half the time**
- **Found during:** Task 1
- **Issue:** UI-SPEC's single line ("no candidate is allowed ... so there are no fields to show") was missing from `matrixText`, and used alone it reads a policy that narrows no field, where an allow shows every field, as no access.
- **Fix:** `matrixText.noFields` (no candidate is allowed) and `matrixText.allFields` (an allow narrows no field), chosen in `matrixGridView`; rows MT16a in `MatrixText.test.ts`, and the enumeration of every output in that file gained both.
- **Files modified:** `packages/devtools/src/model/MatrixText.ts`, `packages/devtools/test/model/MatrixText.test.ts`, `packages/devtools-ui/src/state/MatrixGrid.ts`
- **Commit:** `70f6a0618`

**3. [Interpretation] The explanation reuses `resultBody` and `resultGrant`, exported, and not `ResultCard`**
- The plan said to export the explanation component without changing it and flagged moving versus exporting as an assumption. `Simulator.tsx` exports `resultBody` and `resultGrant` unchanged. `ResultCard` takes a `Ran` state and prints a duration, which the pane has no run to claim.

**4. [Interpretation] The state module was written whole in Task 1**
- `state/MatrixGrid.ts` is one coherent module, so it landed in Task 1's commit with the grid that needs it; Task 2's commit holds its tests and the keyboard wiring. The plan's type is `execute`, not `tdd`, so no RED gate applies, and the Task 2 and Task 3 tests were written after the code; no RED evidence is claimed.

## Existing expectations

None changed. `AccessStyles.test.ts` (written in this phase, plan 14) and `MatrixText.test.ts` gained rows and enumeration entries for new members only; no existing assertion was edited, so nothing falls under the owner-approval rule, and there is no item (8) pin change.

## Verification

- `pnpm vitest run --project devtools --project devtools-ui --maxWorkers=6`: 310 files passed, 3 skipped, 4974 tests passed
- `pnpm exec tsc -b packages/devtools packages/devtools-ui` and `pnpm exec tsc -p tsconfig.test.json`: clean
- `pnpm exec oxlint` over the changed packages: clean (one pre-existing warning in `test/state/WhatIfView.test.ts`, not this plan's)
- `node scripts/check-house-style.mjs`: clean, with `MatrixGrid.tsx` on `PANEL_WORDS_FILES`
- `madge --circular` over `packages/devtools/src` and `packages/devtools-ui/src`: no cycle (`SimulationSession.ts` now imports `Candidates.ts`)
- `node scripts/spec-revise.mjs --check` and `node scripts/check-dod-table.mjs`: green; `node scripts/check-api-surface.mjs`: green
- Surface: `node scripts/surface-diff.mjs compare` against the phase base, captured with `2>&1`, has no `KIND` or `ENTRY` line and every difference is in `126-surface-expected.txt`; this plan adds no public name
- `bash spec/scripts/verify-traceability.sh --strict`: 21 pass, 0 fail, 0 skip
- `node scripts/check-package-install.mjs` (gate 14): 11 packages pack, resolve and authorize

## Known Stubs

None.

## Threat Flags

None: the plan adds no endpoint, no storage and no trust boundary. The one new write path, `seedFrom`, takes values the dock already holds and only fills the form.

## Notes for later plans

- Plan 16 (Who can) can reuse `seedFrom`: its rows hold a candidate, an action and a resource, and the seed's source is the result's.
- `state/MatrixGrid.ts` keys a candidate by `matrixText.candidate` because `candidateKeyOf` of the model is not public; a who-can selection can do the same.
- The AGENTS.md section 13 list of `scrollIntoView` callers gains `dock/panels/MatrixGrid.tsx` in plan 34 (the call is `block: "nearest"`, `inline: "nearest"`, from a ref).
- `matrixText` gained `noFields` and `allFields`; no `126-surface-expected.txt` row is needed because they are members of an existing name.

## Self-Check: PASSED
