---
phase: QD-125-policy-work
plan: 08
subsystem: devtools-ui
tags: [effect, devtools-ui, pins, react, status-strip, stylesheet]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "the pin session (model.pins), pinsText and dockText.pins (plans 04 to 06); the island's pin storage and pinFixtures (plan 07)"
provides:
  - "TabId.pins and the Pins tab: tab order before Guards, label dockText.pins.tab, a count once a pin exists"
  - "packages/devtools-ui/src/state/PinsView.ts: pinsView(snapshot, mode, view), PinsLayout, PinsViewState, noPinsView, refusalAnnouncement, renameAnnouncement"
  - "packages/devtools-ui/src/dock/panels/PinsPanel.tsx: the Pins panel (cards, expectation segment, remove, rename, open in Simulator, refusal card with two-step clear, blocked notice, empty card, storage note)"
  - "the status strip's pins item (StripItemId pins, stripInputOf sources.pins), last in the strip"
  - "pinsText.assertion and pinsText.draftTag: the ok/fail words and the draft tag, stated once for the badge line and the island"
  - "island CSS for the Pins tab and the allow-on-raised contrast row"
affects: [125-09, 125-13, 125-31, 125-32]

actuals:
  tokens: 31000
  tasks: 3
  commits: 4
plan_head_before: 8940c8030a6c04c758bbb50db9bb00bedf8dcca5
plan_head_after: 56e6d1c689db8a330b73fc2d66179cbd57035a73

tech-stack:
  added: []
  patterns:
    - "A tab's view is a pure function of the model snapshot plus a small PinsViewState the panel holds (which card is renamed, whether a clear is confirming); the panel paints and forwards"
    - "A control that cannot act is aria-disabled, described by a visible reason the layout supplies, and does nothing when pressed"
    - "Focus moves only where the pressed control is gone: to the renamed card, the card that took a removed one's place, or the tabpanel"

key-files:
  created:
    - packages/devtools-ui/test/state/PinsView.test.ts
    - packages/devtools-ui/test/dock/PinsPanel.test.ts
  modified:
    - packages/devtools/src/model/DockSession.ts
    - packages/devtools/src/model/PinsText.ts
    - packages/devtools-ui/src/state/Tabs.ts
    - packages/devtools-ui/src/state/StopCard.ts
    - packages/devtools-ui/src/state/PinsView.ts
    - packages/devtools-ui/src/state/StatusStrip.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/panels/PinsPanel.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts

key-decisions:
  - "The strip's pins item exists only while some pin has an expectation ('asserted'); that is what makes the Muted tone (only pending or unresolved pins) reachable, since the model's tally counts every pin"
  - "pinsText gains assertion and draftTag rather than the island spelling ok, fail and draft itself, so the dock keeps one word home"
  - "Hashes and ids inside pinsText lines are not wrapped in code elements: the model hands whole sentences"
  - "A refused pin command (Full, NotJson, TooLong) is spoken in the polite region by refusalAnnouncement, one closed Match over PinCommandResult"

patterns-established:
  - "No word or string literal in dock/ components: every word comes through pinsView, pinsText or dockText.pins"

requirements-completed: []

duration: 80min
completed: 2026-12-09
---

# Phase 125 Plan 08: The Pins tab Summary

**The dock's Pins tab end to end: every pin state in the model's words, remove/rename/expect/open commands with polite-region announcements, a two-step stored-pins clear, and a pins item in the status strip.**

## Performance

- **Duration:** about 80 min
- **Completed:** 2026-12-09
- **Tasks:** 3 (tracer, TDD, styles)
- **Files modified:** 9 source, plus tests, e2e, README and gate-14 probe strings

## Accomplishments

- Tracer: `TabId.pins` flows through `TAB_ORDER`, `TAB_LABELS`, `TAB_COUNTS`, `StopCard`, `Shell`, and a minimal panel; a pinned question appears under the Pins tab with its label and ALLOW tag.
- `pinsView` decides every block (refusal card, blocked notice, sticky header with tally, draft tally and Export pins, empty card, cards, storage note) and each card's parts, lines and controls as values, so the panel is dumb (INV-QD-478).
- Commands: expectation segment (None/Allow/Deny with `aria-pressed`), remove with announcement and focus hand-off, rename with blank-label guard, open in the Simulator, and the inline two-step clear with destructive styling.
- Strip item: `pins`, last, Warn on any current or draft fail, Healthy once an asserted pin holds, Muted otherwise.
- Styles: scrolling panel, sticky raised header, spaced cards, 3px warn fail edge, wrapping badges, destructive button; the `allow` on `raised` contrast pair is pinned in both themes (dark 6.49, light 5.88).

## Task Commits

1. Task 1 (tracer): the Pins tab end to end - `4c811f354`
2. Task 2 RED: failing tests for every state, command and the strip item - `9f8c4227b`
3. Task 2 GREEN: every pin card and panel state, commands, strip item - `efb0022c7`
4. Task 3: styles and the contrast row - `56e6d1c68`

## Owner-approved expectation changes

Group 1 (the tab list gains `Pins`): `DockSession.test.ts`, `DockModel.test.ts`, `Tabs.test.ts`, `StopCard.test.ts`, `Shell.test.ts`, `TimelineNotice.test.ts`, `TimelineNotice.drops.test.ts`, `examples/plain-page/e2e/a11y.spec.ts`, `examples/plain-page/e2e/isolation.spec.ts`, `examples/plain-page/README.md`, and the gate-14 probe strings in `scripts/check-package-install.mjs` (tab count nine, Pins between Simulator and Guards). An acceptance grep for the old tab count in those locations prints nothing.

No other existing expectation changed. No test written earlier in this phase needed updating.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] pinsText lacked the assertion and draft words**
- **Found during:** Task 2
- **Issue:** The badge line and the island both need `✓ ok`, `! fail` and `draft`; spelling them in the island would split the word home.
- **Fix:** Added `pinsText.assertion(Pass|Fail)` and `pinsText.draftTag`; `badgeLine` reuses them. Test added in `PinsText.test.ts`.
- **Files modified:** `packages/devtools/src/model/PinsText.ts`
- **Commit:** `efb0022c7`

**2. [Rule 1 - Interpretation] "asserted" for the strip item**
- **Issue:** The spec says the item is present only while a pin is asserted yet reads Muted for only pending or unresolved pins; the model's tally counts those regardless of expectation.
- **Fix:** "Asserted" means the pin has an expectation. `stripInputOf` passes pins only when some row has one.

## Known Stubs

- `Copy as test` (enabled for resolved pins) and `Export pins` (enabled once a pin has an expectation) render and obey their disabled reasons, but their press handler is a no-op until plan 13 wires the export block. Recorded in `.planning/WINDOWS.md` if the ledger is present.
- Hashes and ids in `pinsText` lines are plain text, not `<code>`.

## Issues Encountered

None beyond the Match return-type annotation (TS2322 in `toneOf`) and a test field name; both fixed in place.

## Notes for later plans

- `pinsView(snapshot, mode, view)` takes the panel-held `PinsViewState`; plan 13's export block should extend that state rather than add panel-local logic.
- `PinsPanel` props: `{ model, idBase, announce, focusPanel }`. `Shell` passes `ids.panel`, its `announce` and `sessions.panelFocus.request`.
- `StripSources` gained `pins?: PinsSnapshot`; `StripInput` gained `pins?: PinsStripInput`.
- The refusal and rename announcements are exported helpers in `PinsView.ts` (`refusalAnnouncement`, `renameAnnouncement`); `PinCommandResult` is read as `ReturnType<PinSession["pin"]>` because the model does not export the type by name.
- No spec or `spec/overview.md` row changed: `pinsText.assertion` and `draftTag` are members of an already listed export; gate 13 passes.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test`: 109 files, 1483 tests pass.
- `pnpm vitest run --project devtools --maxWorkers=6 packages/devtools/test/model`: 114 files, 2505 tests pass.
- `pnpm test:tstyche packages/devtools`: 128 tests pass (both passes); no negative pin added.
- `tsc -b tsconfig.json`, `tsc -p tsconfig.test.json`, `node scripts/check-house-style.mjs`, `node scripts/check-api-surface.mjs`: clean.
- Not run (owner rule): `pnpm check`, `pnpm example`, the e2e specs.

## Self-Check: PASSED

Commits `4c811f354`, `9f8c4227b`, `efb0022c7`, `56e6d1c68` are ancestors of HEAD; `PinsView.ts`, `PinsPanel.tsx`, `PinsView.test.ts` and `PinsPanel.test.ts` exist.
