---
phase: QD-126-exploring
plan: 27
subsystem: devtools-ui
tags: [sandbox, lens, popover, holds, log, sandbox-lane, inspector, raw-json]
status: complete

requires:
  - phase: QD-126-exploring
    provides: plan 26's banner and popover inset; plan 25's Sandbox tab; plan 24's controller (hold/release, state) and the stub seam; plan 20's SandboxText and the model's sandboxLane store
provides:
  - "state/LaneView.ts: the Log source segment (sourceSegmentOf), the lane's rows, timeline and key lookup (laneRowsOf, laneTimelineOf, laneEntryOf), the caption (laneCaptionOf), makeLaneSession (source store plus a grid session over the lane), and the popover's sandbox view (popoverSandboxOf, HoldControl)"
  - "the lens popover while the sandbox is on: SANDBOX tag, 'Decided by the devtools sandbox.', Hold Pending / Hold Rechecking, or one Release hold plus 'Held Pending.'/'Held Rechecking.'; absent (not inert) while the sandbox is off; its decision link is looked up in the lane, and a guard linked into the lane has no Pin question"
  - "the Log's Log source segment (Page / Sandbox lane with count), present only while the lane holds an entry; the lane draws in the page grid's own component under its caption, with the page's filter, counts, pause, points and stop card absent while it is shown"
  - "the Inspector opens a lane entry read-only (SANDBOX tag, then 'devtools sandbox · as {candidate} · {faults} · operator: {operator}'), views Explanation/Trace/Raw JSON only"
  - "rawRecordJson(TimelineEntry | SandboxLaneEntry): a lane entry copies one object with exactly the keys sandbox and record"
  - "dockText.lane (Log source, Page, Sandbox lane) and dockText.sandbox.tag/holdPending/holdRechecking/releaseHold"
affects: [QD-126 plan 28 (the Sandbox tab's 'Show sandbox lane' should also set the lane source), plan 34 (spec/overview.md rawRecordJson row, AGENTS.md notes)]

requirements-completed: [DVEXR-03, DVEXR-04]

actuals:
  tokens: 78000
  tasks: 4
  commits: 3

plan_head_before: a216460aecd8bf16e499950ed0b993f034c2bc61
plan_head_after: 3e1bf116b63aea0eb9cf881bff2af95dd2f15656
commits: 3

tech-stack:
  added: []
  patterns:
    - "a sandbox lane entry is selected through the dock's one selection (model.dock.select with its entry key); the timeline does not hold it, so the selection reads Evicted and the Inspector resolves the key through the lane"
    - "the lane reuses the page's grid session over a derived store {entries, capacity} with no filters, so the lane and the page share one grid component and no second keyboard model"
    - "the lane form of rawRecordJson embeds the record's canonical text as is, so no JSON.parse joins UNTRUSTED_DECODE_BUDGET"

key-files:
  created:
    - packages/devtools-ui/src/state/LaneView.ts
    - packages/devtools-ui/test/state/LaneView.test.ts
    - packages/devtools-ui/test/dock/LaneLog.test.ts
    - packages/devtools-ui/test/react/SandboxHold.test.tsx
    - packages/devtools-ui/test/styles/LaneStyles.test.ts
    - packages/devtools-ui/test/support/laneEntries.ts
  modified:
    - packages/devtools/src/model/DockText.ts
    - packages/devtools/src/model/RawRecord.ts
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/src/dock/Popover.tsx
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/dock/panels/RawJsonPanel.tsx
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts

key-decisions:
  - "A lane entry is selected by model.dock.select(laneKey); the Inspector resolves an Evicted selection through model.sandboxLane. No second selection store, so any page selection replaces it."
  - "The lane keeps the page grid's order (oldest first, following the bottom), not 'newest first': the plan's wording conflicts with 'the same grid'; the grid is the page's and a second order would need a second keyboard model."
  - "A guard linked into the lane has no Pin question, and a lane entry has no replay, pin, page pause, Why not or Test: the lane stays out of evidence consumers (CONTEXT D-19)."
  - "While the lane is shown the page's toolbar controls (filter, environment/verdict segments, pause, clear view, mark/compare, counts, stop card) are absent, not inert."
  - "A lane key never becomes the row Mark/Compare acts on (laneEntryOf check on the selected key)."
  - "The two commits are by file, not by task: Popover, Log, Inspector, Renderer and Shell share the one LaneSession prop, so Tasks 1 and 2 (and the RawJsonPanel half of Task 3) land in one commit; the devtools half of Task 3 is its own commit."

patterns-established:
  - "Lane tests build entries through test/support/laneEntries.ts (laneEntry, originOf)"

requirements: [DVEXR-03, DVEXR-04]
---

# Phase QD-126 Plan 27: Lens holds and the Log's sandbox lane Summary

The lens popover sets and releases sandbox holds from a guard (buttons absent while the sandbox is off), and the Log, Inspector and Raw JSON view read the sandbox lane under its own source, caption and origin tag, never mixed into the page's rows.

## Performance

- **Duration:** about 1 h 30 min over the plan's session (context-compacted once)
- **Tasks:** 4 (Task 0 owner-approved carry note, Tasks 1 to 3)
- **Commits:** 3 (b6c256311, b22988cee, 3e1bf116b)

## What was built

- **Task 0 (carry note 55, owner item 10).** The side dock's banner offset `top: var(--qd-banner-block, 0px)` lives in the base `.qd-dock--right` rule; the `.qd-dock.qd-dock--right` override is gone. `ShellStyles.test.ts` pin updated (owner-approved), `BannerStyles.test.ts` selector updated. Commit b6c256311.
- **Task 1 (tracer).** `Popover.tsx` reads the controller's `state`; `popoverSandboxOf` gives the tag, note and hold control. Hold buttons call `sessions.sandbox.hold(key, hold)` / `release(key)` with the guard's `gateKeyOf` key. Tested over a sandboxed React host (`SandboxHold.test.tsx`: pick, Hold Pending reads pending, Release hold and `Held Pending.`, release settles to allowed, reset removes the buttons) and over the stub seam (`Popover.test.ts`, including the off case asserting no hold label and no note).
- **Task 2.** `Log.tsx`, `Inspector.tsx`, `Shell.tsx`, `Renderer.tsx` and `LaneView.ts`, as in "provides" above. `Open in inspector` on a sandboxed guard opens the lane entry matched by the guard's `decisionId` and shows the lane source.
- **Task 3.** `rawRecordJson` widened (commit b22988cee); `RawJsonPanel` accepts the lane entry and the Inspector hands it `{entry, origin}`.

## Checks run

- `pnpm exec tsc -b packages/devtools packages/devtools-ui`: clean.
- `pnpm vitest run --project devtools-ui --project devtools --maxWorkers=6`: 346 files passed, 3 skipped; 5365 tests passed.
- `pnpm test:tstyche packages/devtools` and `packages/devtools-ui`: pass.
- `node scripts/check-house-style.mjs` (unpiped, chained before each commit): 1200 files clean.
- Plain-page e2e (production build, port 3231, `playwright test`, all 35 specs including a11y and isolation): 35 passed.
- Not run: mutation (`stryker.devtools-ui.mjs`; its `state/**` glob already includes `LaneView.ts`), gate 14 and `verify-traceability` (no manifest, export-map or spec change), surface compare (no barrel line changed; `rawRecordJson` keeps its name and kind).

## Deviations from Plan

### Auto-fixed Issues

None beyond the following plan-directed items.

### Owner-approved expectation changes

- **Item 10 (side-dock banner offset):** `packages/devtools-ui/test/dock/ShellStyles.test.ts` pin `declares(".qd-dock--right", { top: ... })` changed from `"0"` to `"var(--qd-banner-block, 0px)"`; test present at the phase base (created in 122-17, ffba4980b). Recorded in 126-CONTEXT.md `<specifics>` (fifth round). Commit b6c256311.
- **Item 8 (standing):** none used.

### Plan-directed update of a test written in this phase

- `packages/devtools-ui/test/styles/BannerStyles.test.ts` (created in 6ac71cdfa, plan 26): the selector `.qd-dock.qd-dock--right` became `.qd-dock--right` because the rule it read was folded away. Commit b6c256311.

### Discrepancies a later plan must know

- **"Newest first" (Task 2).** The plan says lane rows list newest first "like the page's"; the page grid is oldest first with the grid following the bottom. The lane keeps the page grid's order, because the plan also requires the same grid. A reversal would be a change to the lane's row list only.
- **Plan 28:** the Sandbox tab's `Show sandbox lane` still only switches to the Log tab; it does not set the lane source, so the viewer sees the page's rows with the `Log source` segment. Plan 28 owns that (carry note 53).
- **Close button name:** the popover's Close button keeps its existing accessible name `Close guard details`; the plan's `Close` label text was not touched.
- **spec/overview.md:** the `rawRecordJson` row (now `TimelineEntry | SandboxLaneEntry`) is plan 34's, per the plan; gate 13 counts names only and passes.
- **INV-QD-505** is cited in comments and test titles the way `SandboxLane.ts` already cites it; the invariant text itself lands with plan 34.

## Known Stubs

None.

## Threat Flags

None. Mitigations for the plan's threat model: T-126-102 (lane row read as page traffic): own `Log source`, caption, and no lane row in the page Log (`LaneLog.test.ts` asserts the page rows, timeline, counts and Log tab count are unchanged), copied JSON tagged with `sandbox`; T-126-103 (hold set outside the sandbox): hold buttons are absent while the sandbox is off (`Popover.test.ts`, `SandboxHold.test.tsx`).

## Self-Check: PASSED

- Files created exist (LaneView.ts, LaneView.test.ts, LaneLog.test.ts, SandboxHold.test.tsx, LaneStyles.test.ts, laneEntries.ts).
- Commits b6c256311, b22988cee and 3e1bf116b are ancestors of HEAD.
