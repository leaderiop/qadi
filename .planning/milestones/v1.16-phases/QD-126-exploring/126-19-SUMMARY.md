---
phase: QD-126-exploring
plan: 19
subsystem: devtools-ui
tags: [react, port-faults, status-strip, focus, announcements, dock-text]

requires:
  - phase: QD-126-exploring
    provides: plan 18's FaultsSession (model.faults), faultsText, MeasuredUnder.faults and the stale reason "faults"
provides:
  - "FaultList: one list over the model's faults store, five rows in PORT_NAMES order, segments None/Fail/Kill/Timeout/Slow, a duration select for Timeout (after) and Slow (by), a description and the Slow-under-Live line"
  - "FaultsToggle: the faults group (summary plus Show/Hide port faults) on the Simulator's source row and the Access toolbar, both opening the same list over the same store"
  - "the strip's leading Warn faults item with a Reset faults button; one press resets, says the model's sentence once from the mount's announcer, and moves focus to the tabpanel only when the dock held it (rule F1)"
  - "Under faults header line on the Simulator result, the matrix head and the who-can head"
  - "dockText.faults labels (reset, group, none, fail, kill, timeout, slow, after, by)"
affects: [QD-126 plan 20 (sandbox reuses FaultList and resetFaults), QD-126 plan 26 (a banner reset calls resetFaults)]

requirements-completed: [DVEXR-04]

actuals:
  tokens: 52000
  tasks: 3
  commits: 4

plan_head_before: 066ae52a129ebed71c5147a618822e6903ce957d
plan_head_after: 7e3fce4762f607203141f6d64e9507b869f9aec9

tech-stack:
  added: []
  patterns:
    - "a list that keeps no state: every segment button and duration option carries the exact fault it arms, and the store is re-read on each render"
    - "StripAction: a generic strip button whose unmount layout effect moves focus to the tabpanel only if the dock's own root held it"

key-files:
  created:
    - packages/devtools-ui/src/state/FaultsView.ts
    - packages/devtools-ui/src/dock/panels/FaultList.tsx
    - packages/devtools-ui/test/state/FaultsView.test.ts
    - packages/devtools-ui/test/dock/FaultList.test.ts
    - packages/devtools-ui/test/styles/FaultStyles.test.ts
  modified:
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/test/model/DockText.test.ts
    - packages/devtools-ui/src/state/StatusStrip.ts
    - packages/devtools-ui/src/state/AccessView.ts
    - packages/devtools-ui/src/state/WhoCanView.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/panels/Simulator.tsx
    - packages/devtools-ui/src/dock/panels/AccessPanel.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/state/StatusStrip.test.ts
    - scripts/check-house-style.mjs
    - spec/traceability.md

key-decisions:
  - "dockText.faults is a new top-level group (reset, group, segment labels, after/by); the Access toolbar's summary and toggle stay in the existing dockText.access.faults"
  - "the reset is announced from the strip button's handler through the mount's announcer, so it is said once whichever tab is open, and Renderer.tsx needed no change"
  - "a duration outside the model's closed list selects no option rather than naming another one (a documented shortcut)"

patterns-established:
  - "focus follows rule F1 for any strip button that removes itself: move to the tabpanel only if root.activeElement was the button"

duration: 40min
completed: 2026-12-10
status: complete
---

# Phase 126 Plan 19: The fault UI Summary

**One fault list over the model's store, armed from the Simulator or the Access toolbar, with a leading Warn strip item, a one-press Reset faults that announces once and returns focus only when the dock held it, and an Under faults line on every result header.**

## Accomplishments

- Task 1 (tracer): the list writes the store, the strip shows `1 port fault: AttributeResolver fails` with `Reset faults`, and the Simulator header reads `Under faults: AttributeResolver fails.` end to end through the mounted dock.
- Task 2: every row state (None, Fail, Kill, Timeout after 5 s, Slow by 2 s, a chosen duration, an armed row in the error panel tone), the Access toolbar faults group, Under faults on the matrix and who-can heads, `Slow` pressable under `Live` with the model's refusal in the run row and the muted line under the row, and the layout pins.
- Task 3: Reset faults empties the store in one press with no confirmation, a held matrix is marked stale naming port faults, the polite region gets the model's sentence exactly once, and focus is handled per rule F1.

## Task Commits

1. Task 1 (tracer): `20370b310` the list, the strip item, Reset faults, the Under faults header, dockText.faults, FaultList in PANEL_WORDS_FILES
2. Task 2: `779b5d57a` the Access toolbar group, head lines, FaultsView/FaultList/FaultStyles tests
3. Task 3: `bf9090f86` reset, stale, announcement and focus tests
4. Spec: `7e3fce476` traceability names the new tests (revision 1.498)

## Verification

- devtools and devtools-ui suites: 323 files passed, 5163 tests passed (3 skipped, pre-existing).
- `tsc -b` for both packages and `tsc -p tsconfig.test.json`: clean.
- `pnpm test:tstyche` for `packages/devtools` and `packages/devtools-ui`: both passes green.
- `check-house-style`, `check-api-surface`, `spec-revise --check`, `check-dod-table`, `verify-traceability --strict` (21 pass, 0 fail): green.
- Mutation probes: removing the announce call fails the one-announcement test; dropping the `activeElement` guard fails the two focus-keeps tests. Both reverted.
- Gate 14 and a surface compare were not run: no barrel or export changed (only a new field on the already public `dockText` value).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The dockText.faults labels did not exist (carry note)**
- **Found during:** Task 1
- **Fix:** added the group to `DockText.ts` with a test pinning the labels; `access.faults.summary/toggle` untouched.
- **Commit:** 20370b310

**2. [Rule 1 - Bug] A `D-15` planning id in a StatusStrip comment failed `no-planning-id`**
- **Fix:** cited `T-126-10, DVEXR-04` instead.
- **Commit:** 20370b310

### Process deviation

- Tasks 2 and 3 are `tdd="true"` inside a `type: execute` plan. The implementation for all three tasks landed with the Task 1 slice because the same files are shared, so no RED commits exist; the later commits add the tests and the Access toolbar. Mutation probes (above) show the tests can fail.
- `Renderer.tsx`, listed in the plan, was not changed: the strip's `announce` prop already is the mount's announcer.

### Owner-approved or plan-directed test changes

None. No existing expectation was changed; `StatusStrip.test.ts` only gained a `describe` block.

## Notes for later plans

- Plan 20 (sandbox) can render `FaultList` as is and call `resetFaults(model.faults, announce)`.
- Plan 26's banner reset should call `resetFaults`, so the announcement and the empty-set no-op stay in one place.
- `StripAction` in `Shell.tsx` is generic (used by Resume and Reset faults); it carries rule F1.

## Known Stubs

None.

## Threat Flags

None. No network, auth or storage surface was added; faults still persist nothing.

## Self-Check: PASSED

All created files exist and commits 20370b310, 779b5d57a, bf9090f86 and 7e3fce476 are ancestors of HEAD.
