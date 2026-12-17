---
phase: QD-125-policy-work
plan: 09
subsystem: devtools-ui
tags: [effect, devtools-ui, pins, react, simulator, inspector, lens-popover]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "model.pins (pinSimulator, pinEntry, pinGate, open, updateFromSimulator, editing), pinsText and dockText.pins (plans 04 to 06); the Pins tab and PinsView.ts (plan 08)"
provides:
  - "Simulator: Pin question after what if (aria-disabled while a run is in flight), Update pin and the muted Editing pin line while the form was opened from a pin"
  - "Inspector: Pin question after replay in simulator on a decision row, absent on an orphan"
  - "Lens popover: Pin question between Open in inspector and Close for a linked gate only"
  - "PinsView.ts: simulatorPinControls, pinAnnouncement, updateAnnouncement"
affects: [125-13, 125-31, 125-32]

requirements-completed: []

actuals:
  tokens: 8000
  tasks: 2
  commits: 4
plan_head_before: 623036df77939cd744ddc12957226c0802ec7e06
plan_head_after: 8582ea95f8b724121e9d4c6dcb601eac8438044b

tech-stack:
  added: []
  patterns:
    - "A pin command's result is spoken through one pure function of PinsView.ts (pinAnnouncement, updateAnnouncement), so the three entry points say the same sentence"
    - "A control that cannot act stays in the tab order as aria-disabled and does nothing when pressed, so focus stays on it"

key-files:
  created: []
  modified:
    - packages/devtools-ui/src/dock/panels/Simulator.tsx
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/dock/Popover.tsx
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/state/PinsView.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/dock/Simulator.test.ts
    - packages/devtools-ui/test/dock/InspectorViews.test.ts
    - packages/devtools-ui/test/dock/Popover.test.ts
    - packages/devtools-ui/test/state/PinsView.test.ts

key-decisions:
  - "Pin question in the Inspector shows on every decision row, exactly as replay in simulator does; a row model.pins cannot replay answers nothing when pressed (the plan's presence rule, kept)"
  - "After Update pin the button is gone, so focus moves to Pin question"
  - "The popover reaches the dock's polite region through an announce field on PopoverInput, handed by the renderer from the announcer"

duration: 40min
completed: 2026-12-09
---

# Phase 125 Plan 09: Pin question from the Simulator, the Inspector and a guard's popover Summary

**A question is pinned from the three places a viewer meets one, and a pin round trips through the Simulator (Open in Simulator, Editing pin, Update pin), each result spoken once in the polite region.**

## Accomplishments

- Simulator: `Pin question` follows `what if`, `aria-disabled` while a run is in flight with focus kept on it, calls `model.pins.pinSimulator()`. A Live or Snapshot run announces that the fixtures are pinned, not the captured answers; a full list announces `Not pinned: the pin list is full at 200 pins. Remove one first.`
- Round trip: opened from a pin, `Editing pin: {label}` sits above the controls and `Update pin` precedes `Pin question`; `Update pin` calls `updateFromSimulator()`, announces `Pin updated: {label}.`, and the line goes.
- Inspector: `Pin question` follows `replay in simulator` in one wrapping row, calls `pinEntry(entry)`, keeps focus; absent on an orphan.
- Popover: for a linked gate the buttons read `Open in inspector`, `Pin question`, `Close`; `Pin question` pins with `pinGate(entry, decisionId)` (origin `Lens`), the popover stays open and focus stays on it; an unlinked gate shows none.
- Every new word is `dockText.pins` or `pinsText`; no string literal was added under `src/dock/`.

## Task Commits

1. Task 1 (tracer): Simulator pin, update, editing line - `9e44ab89e`
2. Task 2 part: Inspector `Pin question` - `056b6e91e`
3. Task 2 part: popover `Pin question`, after the owner's third-round approval - `8582ea95f`

`commits: 4` is the measured count from the ledger; the fourth, `5995d7d28`, is the orchestrator's `docs(125)` commit recording the approval.

## Owner-approved expectation changes

Third round (2026-12-09, 125-CONTEXT.md `<specifics>`, commit `5995d7d28`): `packages/devtools-ui/test/dock/Popover.test.ts`'s order test ("focuses the dialog on opening, never traps Tab, and orders its buttons link, primary, Close") now expects `["Decision e1", "Open in inspector", "Pin question", "Close"]`. No other existing expectation changed. No test written earlier in this phase needed updating.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Props reach the Simulator and the popover**
- **Issue:** `Simulator` took only the simulation session, and `PopoverInput` had no way to speak. Both need the pin session and the announcer.
- **Fix:** `Simulator` takes `pins` and `announce` (passed by `Shell.tsx`, which the plan did not list); `PopoverInput` gains `announce` (passed by `Renderer.tsx`, also not listed).
- **Commits:** `9e44ab89e`, `8582ea95f`

**2. [Rule 3 - Layout] Inspector actions share one flex row**
- **Issue:** two inline buttons would touch, and `.qd-insp-replay`'s margin would double inside a flex row.
- **Fix:** wrapped both in `.qd-sim-row` and removed the now-unused `.qd-insp-replay` rule from `Stylesheet.ts` (not in the plan's list). No test referenced it.
- **Commit:** `056b6e91e`

**Total deviations:** 2 auto-fixed (blocking).

## Known Stubs

None added. (`Copy as test` and `Export pins` stubs from plan 08 stand until plan 13.)

## Notes for later plans

- `pinAnnouncement(result)`, `updateAnnouncement(result)` and `simulatorPinControls(pinsSnapshot, running)` are exported from `PinsView.ts`. Test ids: `qadi-simulator-pin`, `qadi-simulator-update-pin`, `qadi-simulator-editing`, `qadi-pin-entry`, `qadi-popover-pin`.
- Pin question on a decision row that is not replayable (for example a withheld record) is shown and does nothing, as `replay in simulator` already is; plan 13 or a review may want to hide both.
- The full-list test pins 200 times through the model and runs in about 100 ms.
- A Live-source pin test uses `simulation.chooseSource("Live")`.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test/dock packages/devtools-ui/test/state`: 43 files, 675 tests pass; the whole devtools-ui suite passed (109 files, 1497 tests) before the popover patch was split out and again for the dock and state directories after it was applied.
- `pnpm exec tsc -b packages/devtools-ui`, `tsc -p tsconfig.test.json --noEmit`, `node scripts/check-house-style.mjs`, `node scripts/check-api-surface.mjs`: clean.
- Not run (owner rule): `pnpm check`, `pnpm example`, the e2e specs.

## Self-Check: PASSED

Commits `9e44ab89e`, `056b6e91e`, `8582ea95f` are ancestors of HEAD; the eleven modified files exist.
