branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 20
subsystem: devtools-ui
tags: [island, react, lens, popover, guards, simulator, what-if, aria-pressed, aria-disabled]

requires:
  - phase: QD-122-dock-island
    provides: "the verdict (react, plan 16), the shell and the lens driver (plans 11 and 14), the Inspector's shared panels and the stop card (plan 19), the gate link model (plan 07), popoverPosition and locatability (plan 13)"
provides:
  - "src/state/GuardsView.ts: the state words, the decision link and its reasons, and the popover's view, as strings the renderer paints"
  - "src/dock/Popover.tsx: the pick popover, rendered by its own createRoot into the lens overlay's container (no portal, no react-dom import)"
  - "the toolbar Lens toggle in Shell.tsx, with aria-pressed and aria-disabled in the DOM"
  - "src/dock/panels/QuestionsPanel.tsx: the Guards tab, with Show decision and the not-locatable listing"
  - "src/dock/panels/Simulator.tsx and WhatIfTable.tsx: the Simulator tab"
  - "src/dock/panels/DiagnosticsNotice.tsx: the starting note and stop card the Services and Guards tabs share"
affects: [QD-122 plan 21 (ports the lens and panel tests), plan 28 (Chromium focus and axe over the popover), plan 34 (deletes the old React panels)]

key-files:
  created:
    - packages/devtools-ui/src/state/GuardsView.ts
    - packages/devtools-ui/src/dock/Popover.tsx
    - packages/devtools-ui/src/dock/panels/QuestionsPanel.tsx
    - packages/devtools-ui/src/dock/panels/Simulator.tsx
    - packages/devtools-ui/src/dock/panels/WhatIfTable.tsx
    - packages/devtools-ui/src/dock/panels/DiagnosticsNotice.tsx
    - packages/devtools-ui/test/dock/Popover.test.ts
    - packages/devtools-ui/test/dock/Guards.test.ts
    - packages/devtools-ui/test/dock/Simulator.test.ts
    - packages/devtools-ui/test/state/GuardsView.test.ts
    - .planning/phases/QD-122-dock-island/122-20-base.sha
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/panels/ServicesPanel.tsx
    - packages/devtools-ui/src/lens/Driver.ts
    - packages/devtools-ui/src/lens/Overlay.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/dock/Shell.test.ts
    - packages/devtools-ui/test/lens/Driver.test.ts
    - .planning/WINDOWS.md

key-decisions:
  - "The popover container the lens driver owns is itself the dialog (role, aria-label and tabindex set and removed by the host), so the .qd-lens-popover rule applies once and an empty container is hidden by :empty"
  - "Panel focus after Open in inspector or Show decision is a request counter in IslandSessions (panelFocus) served by a layout effect after the tab is drawn, so no timer is needed"
  - "A click on another guard while a popover is open re-anchors it inside the driver (start picking and choose in one step); a click on no guard is the page's own"
  - "Run, what if, highlight and an unavailable source are aria-disabled, not disabled, so the reason stays reachable by keyboard and an inert press does nothing"
  - "An Effect UI gate and a gate in a closed shadow root are listed with the lens's own reason and never outlined; the no-id reasons are the model's (re-checking, failed, this gate reported no decision id)"

requirements-completed: [DVISL-07, DVISL-05]

metrics:
  duration: "about two sessions"
  completed: 2026-12-06

actuals:
  tokens: 31400
  tasks: 3
  commits: 5

status: complete
commits: 5
plan_head_before: 6479cd534b5d411d6282bcf2859ff8ca0f2509a2
plan_head_after: f6d3d8746c35c23e3249de607d13529b398acf8d
---

# Phase QD-122 Plan 20: The Lens toggle, the pick popover, and the Guards and Simulator panels Summary

**The island now has the toolbar Lens toggle, a non-modal pick popover drawn into the lens overlay by its own React root, and the Guards and Simulator tabs; every tab renders a panel from public model names.**

## What was written

- **Branch:** `react`; the effect-ui branch is struck. `Guards.ts` and `Simulator.ts` do not exist; `QuestionsPanel.tsx`, `Simulator.tsx` and `WhatIfTable.tsx` do.
- **State:** `src/state/GuardsView.ts` (state words, `decisionLinkOf`, `popoverViewOf`, `resourceText`). The lens chip text is `stateWordOf`.
- **Popover:** `src/dock/Popover.tsx`, mounted by `mountPopover` in `Renderer.tsx` before the React root. It follows the driver's two stores (`overlay`, `popover`), creates a `createRoot` on the container while both are present and unmounts it when either goes; the Escape listener and the dialog attributes go with it. The popover is positioned with `popoverPosition` through `style.setProperty` (CSSOM only). Escape closes the popover first and keeps the pick (`closePopover`), then returns focus to the Lens toggle, or to the pill when the dock is collapsed.
- **Toolbar:** a `Lens` toggle button with `aria-pressed`, and `aria-disabled` plus `aria-describedby` to a reason in the status strip when no gate registry was handed.
- **Guards tab:** questions, the guards asking each, groups the join cannot stand behind (not keyable, hash collision), the hydration block and `invalidate all`. `Show decision` selects the decision in the Log and gives the panel focus; a guard without a linkable decision states the model's reason as plain text.
- **Simulator tab:** form, source and clock choices with pressed state, run and sweep, result, stale marker, baseline, unseeded card and the what-if table with its filter.
- **Shared:** `DiagnosticsNotice.tsx` (the starting note and the stop card) now serves Services and Guards; Services was refactored onto it with no behavior change.

## Verification (exit codes)

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (441 files, 10398 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` (887 files clean) | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |

Also run: `pnpm vitest run --project devtools-ui` (38 files, 572 tests), `pnpm exec tsc -b packages/devtools-ui`, `pnpm lint` (no warning in devtools-ui) and `pnpm circular` (none). `pnpm-lock.yaml` is unchanged against `122-20-base.sha`. No `from "react-dom"` in the island (the one import is `react-dom/client`), no `innerHTML`, no path into `devtools/src`.

## Task commits

1. Task 1 (tracer), `1baf9b2ae`: the Lens toggle and the pick popover, one pick end to end. Tracer verified end to end before expanding.
2. Task 2, `3678951de` (RED: the re-anchor case failed) then `0b252ece5` (GREEN: the driver re-anchors) and `6fd488284` (the Lens toggle title named by an id that outlives the phase).
3. Task 3, `f6d3d8746`: the Guards and Simulator panels. The tests passed on the first run, so there is no separate RED commit.

## Deviations from Plan

**1. [Rule 1 - Bug] `Shell.test.ts` id-count pin.** The `ids` literal gained `guards` and the expected id count moved from `TAB_ORDER.length + 1` to `TAB_ORDER.length + 2`, because the plan's `aria-describedby` target is a new status-strip id. No expectation was weakened; the pin counts what the strip now renders. (Commit `1baf9b2ae`.)

**2. [Rule 3 - Blocking] The driver re-anchor.** The plan requires that clicking a second guard re-anchors the popover; the existing driver ignored clicks while idle. `Driver.ts` now starts picking and chooses in one step when a popover is open and the click resolves to a guard. Driver tests cover the three cases (another guard, no guard, no popover and no picking). (Commit `0b252ece5`.)

**3. Owner amendment over plan wording.** The plan's "seeded from the server" link wording is replaced by the model's reasons, so a hydrated seed reads `NotInLog` until the log holds its record.

**4. Second Escape.** The plan 13 semantics are kept: the first Escape closes the popover and keeps the pick, a second does nothing further. The UI spec's wording for a second Escape differs and is recorded here, not changed.

**5. aria-disabled for disabled controls.** The run, what-if, highlight and unavailable-source buttons use `aria-disabled` and ignore the press, per the owner note on asserting `[aria-disabled]` in the DOM. The old panels used `disabled`.

**6. Commit trailer.** The five commits up to `6fd488284` end with `Co-Authored-By: Claude Opus 5.5` as the dispatch named. The commits from `f6d3d8746` on end with `Co-Authored-By: Claude Sonnet 5.5`, the attribution line the harness supplied mid-run for this agent's actual model. The orchestrator should reconcile the two if it checks trailers by exact text.

## Auth gates

None.

## Known Stubs

None added. `.planning/WINDOWS.md` entry 2 (the empty tabpanel frame) is closed as `fixed`; entry 1 (the status strip's wiring, port-call, guard and erased inputs) stays open and is not this plan's.

## Threat Flags

None. The popover and panels draw strings as text nodes (no `innerHTML`), and a gate's resource shows only its string id or its field names.

## Not covered

- The `not keyable` and `hash collision` group markers in `QuestionsPanel` are rendered but not pinned by a test: building a keyless guard needs `hasCustom`, which is budgeted outside core and testing.
- The new stylesheet classes for the Guards and Simulator tabs (`.qd-guards`, `.qd-sim`, `.qd-chip`, `.qd-table` and friends) are not value-pinned; the popover and flash rules are.
- No real browser run: happy-dom has no layout, so `popoverPosition` is covered by its own unit tests and the popover's placement is not asserted in pixels here (plan 28 owns the Chromium pass).

## Self-Check: PASSED

- Created files exist: `GuardsView.ts`, `Popover.tsx`, `QuestionsPanel.tsx`, `Simulator.tsx`, `WhatIfTable.tsx`, `DiagnosticsNotice.tsx`, and the four test files.
- Commits `1baf9b2ae`, `3678951de`, `0b252ece5`, `6fd488284` and `f6d3d8746` are ancestors of HEAD.
