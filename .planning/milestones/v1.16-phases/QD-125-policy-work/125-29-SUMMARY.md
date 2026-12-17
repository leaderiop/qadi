---
phase: QD-125-policy-work
plan: 29
status: complete
subsystem: devtools-ui
tags: [replay, diff-view, impact-replay, scope, disclosure, react-island]

requires:
  - phase: QD-125-policy-work
    provides: "125-27 the impactReplay session (ImpactReplayState, ReplayScope) and impactReplayText; 125-28 the public replay names; 125-20 the Diff view and its panel shape; the owner's override of the replay spike (ship as measured)"
provides:
  - "replayView(state, view, context): the pure layout of the replay section for every ImpactReplayState, with the scope block in every state that has a result"
  - "ReplaySection: the Diff view's last section, painting that layout, forwarding run and stop, focusing the summary when a run completes and Replay decisions when one is stopped"
  - ".qd-replay styles sharing the Diff view's rhythm"
  - "impactReplayText.runFailed, the sentence for a replay that ended on a defect"
affects: [125-30, 125-31, 125-32, 125-34]

actuals:
  tokens: 13900
  tasks: 3
  commits: 4

plan_head_before: e032e35bb6470dfeaada22524c10ba26bcc09761
plan_head_after: 0ac38bebba5877ef772341903e8237396c88d236

tech-stack:
  added: []
  patterns:
    - "a section with no state to show returns undefined and renders null: no placeholder"
    - "a pure layout function with a third context parameter for what the view reads beyond the session state (the held draft)"
    - "a panel test hands the renderer a canned session through the mountDock model adapter"

key-files:
  created:
    - packages/devtools-ui/src/state/ReplayView.ts
    - packages/devtools-ui/src/dock/panels/ReplaySection.tsx
    - packages/devtools-ui/test/state/ReplayView.test.ts
    - packages/devtools-ui/test/dock/ReplaySection.test.ts
    - packages/devtools-ui/test/support/replayFixtures.ts
  modified:
    - packages/devtools-ui/src/dock/panels/DiffPanel.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/styles/Stylesheet.test.ts
    - packages/devtools/src/model/ImpactReplayText.ts
    - packages/devtools/test/model/ImpactReplayText.test.ts

key-decisions:
  - "The replay section is rendered at the end of .qd-diff whenever the replay session is not Unavailable, independent of the diff's own state (the plan said after the limits panel, which exists only with a diff result)"
  - "The failed line is itself the disclosure button (warn-toned, its text the model's failed sentence), so the section needs no label the spec does not word"
  - "Scope lines are shown for Empty, Cancelled, RunFailed and Done, not for Planned or a run in flight (the plan sentence states the cost before a run; a result states what it covered)"
  - "Empty offers no run button; the session's run() does nothing there"

requirements-completed: [DVPOL-04]

duration: 11 min
completed: 2026-12-09
---

# Phase 125 Plan 29: Replay in the dock Summary

**The Diff view now ends with a replay section: `Replay decisions` over the recorded decisions of the base, the calibration line, a focused summary, the scope block in every result state, and one card per flip that opens to the Recorded and Draft explanations.**

## Performance

- **Duration:** 11 min
- **Started:** 2026-12-09T05:58:00Z (approximate)
- **Completed:** 2026-12-09T06:10:00Z
- **Tasks:** 3 (plus one words commit the section needed)
- **Files modified:** 10

## Accomplishments

- `replayView` lays out all eight states of the replay session: nothing for `Unavailable`, the plan sentence and run for `Planned`, the nothing-to-replay sentence for `Empty`, `Calibrating {i} of {y}.` and `{x} of {y} reproduce. Replaying {i} of {x}.` beside `Stop replay`, the cancelled sentence naming its pass, and for `Done` the calibration line, the summary, the scope block and the flips.
- The scope block (`what this covers`) is built for `Empty`, `Cancelled`, `RunFailed` and `Done`, including a zero-changed result: one replayed line per environment with its own `HH:MM:SS` window, the drops line (warn-toned unless exactly zero, `at least {d}` when unknown), the other revisions (absent at zero), the retention line, the `{u} could not be replayed:` lead with one disclosure per reason, and the warn-toned failed line with its own disclosure.
- A flip card lists only `Changed` rows: question line, the `Allow`/`Deny` tags and the kind words, the muted evaluation line, and `Show both explanations` opening `.qd-compare-cols` headed `Recorded` and `Draft`, each a `PolicyTree` over its own trace. 250 changed decisions list 200 cards and `50 more changed decisions not listed.`
- `ReplaySection` focuses the summary when a run it started completes, returns focus to `Replay decisions` when `Stop replay` is pressed, and announces the end of a run in the dock's polite region.
- `.qd-replay` styles: sections `--qd-space-lg` apart, reused `.qd-changes-scope-line` and `.qd-compare-cols` (which already stack below 560px), wrapping reason buttons and id lists.

## Task Commits

0. **Words for a failed run** (needed by Task 1) - `7d88c10a7` (feat)
1. **Task 1: the replay section end to end (tracer)** - `21918db4c` (feat)
2. **Task 2: every replay state, the scope lines and the reasons' disclosures** - `6699891a8` (test)
3. **Task 3: the replay section's styles** - `0ac38bebb` (feat)

**Plan metadata:** the docs commit that follows this file (`docs(125-29)`).

## Files Created/Modified

- `packages/devtools-ui/src/state/ReplayView.ts` - `replayView`, `ReplayViewState`, `noReplayViewState`, `ReplayContext` and the layout types
- `packages/devtools-ui/src/dock/panels/ReplaySection.tsx` - the section: run/stop, status, calibration, focused summary, scope, flips
- `packages/devtools-ui/src/dock/panels/DiffPanel.tsx` - renders the section as the Diff view's last child
- `packages/devtools-ui/src/styles/Stylesheet.ts` - `.qd-replay` rules
- `packages/devtools-ui/test/state/ReplayView.test.ts` - 20 pure-layout tests (scope in every result state, reasons, drops, bound)
- `packages/devtools-ui/test/dock/ReplaySection.test.ts` - the tracer and four DOM tests (empty, stop and focus, a record that does not reproduce, the failed line)
- `packages/devtools-ui/test/support/replayFixtures.ts` - real-evaluation records, `replayDock`, `replayingAs`, `holdFrames`
- `packages/devtools-ui/test/styles/Stylesheet.test.ts` - pins every new rule
- `packages/devtools/src/model/ImpactReplayText.ts`, its test - `runFailed`

## Decisions Made

See `key-decisions`. In short: the section stands on its own state rather than on the diff result; the failed line doubles as its disclosure button so no unspecified label is invented; scope shows for every state that ends in or is a result.

## Deviations from Plan

**1. [Rule 2 - Missing critical functionality] `impactReplayText.runFailed`**
- **Found during:** Task 1
- **Issue:** the replay session has a `RunFailed` state, and neither UI-SPEC nor plan 27's words say what it reads. The plan requires every word to come from `impactReplayText` or `dockText.replay`; reusing the diff's `runFailed` would have said "The diff could not finish".
- **Fix:** added `runFailed(error)`: `The replay could not finish: {error}. No result is shown.` to `impactReplayText`, with a test.
- **Files modified:** `packages/devtools/src/model/ImpactReplayText.ts`, `packages/devtools/test/model/ImpactReplayText.test.ts`
- **Commit:** `7d88c10a7`

**2. [Interpretation] Placement and a third parameter**
- The plan says `replayView(state, view)` and render "after the limits panel". A flip's draft column needs the held draft, so `replayView` takes a third `context` parameter (`{ draft }`, defaulting to none), and the section is rendered as the last child of `.qd-diff` whether or not a diff result exists (the limits panel exists only with a result, and replay does not depend on the diff's run).
- **Commit:** `21918db4c`

**3. [TDD] No RED for Task 2**
- Task 1's tracer built `replayView` for every state, so Task 2's tests passed on first run. To show they could fail, a mutation hiding the scope in `Empty` and `Cancelled` was applied and failed five of them, then reverted. Recorded in the Task 2 commit message.

**Total deviations:** 1 auto-added (Rule 2), 2 plan interpretations. **Impact:** none on the plan's goal; the words addition is additive.

Owner-approved expectation changes: none. Existing tests changed: none (a title rename in `Stylesheet.test.ts` was made and reverted before commit). Plan-directed updates of tests written in this phase: none.

## Issues Encountered

None. `pnpm exec tsc -p tsconfig.test.json --noEmit` caught one test type error (an `Element | null | undefined` parameter) before the first commit, fixed in place.

## Known Stubs

None.

## Threat Flags

None. The section adds no network endpoint, storage or HTML sink; every id and label reaches the DOM as a text node (`devtools-ui-renderer` clean). T-125-80 is mitigated by the scope block in every result state, pinned by three pure tests and two DOM tests; T-125-81 by text nodes only.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test`: 119 files, 1640 tests passed
- `pnpm exec tsc -b packages/devtools-ui` and `pnpm exec tsc -p tsconfig.test.json --noEmit`: clean
- `node scripts/check-house-style.mjs`: 1068 files clean
- The plain-page e2e was not run (not required by this plan); no server was started by this plan.

## Notes for later plans

- 125-30: the replay section's test ids are `qadi-replay`, `-plan`, `-nothing`, `-run`, `-stop`, `-status`, `-calibration`, `-summary`, `-scope`, `-reason` (one per unreplayable reason, `data-reason` holds the tag), `-failed`, `-flips`, `-flip`, `-column`, `-omitted`. Helpers: `packages/devtools-ui/test/support/replayFixtures.ts` (`replayRecord`, `threeAllows`, `replayDock`, `replayingAs`, `holdFrames`, `replayBase`, `withoutOwner`).
- 125-31 (newsroom e2e): the section appears under the Diff view whenever a draft is held over a base; with no recorded decision it shows the nothing-to-replay sentence and the scope, and no run button. Times in the replayed line are `HH:MM:SS` in the page's zone, so an e2e must not pin a literal time.
- 125-32: `impactReplayText` gained `runFailed(error)`; BEH-QD-1013's member list should include it. The section reads the draft from `model.explorer` (a `Showing` snapshot whose `shown` is a `Draft`).
- A record the replay cannot calibrate reads as a reason disclosure (`the recorded decision failed (n)`, and so on) that opens to evaluation ids; the failed-under-the-draft line is the disclosure button itself.
- `ReplayViewState` is `{ reasons, explanations }`; it is the section's own React state and resets when the Diff view is left.

## Next Phase Readiness

Ready for 125-30. No blockers.

## Self-Check: PASSED

- Created files exist: `ReplayView.ts`, `ReplaySection.tsx`, `ReplayView.test.ts`, `ReplaySection.test.ts`, `replayFixtures.ts`
- Commits exist on `devtools`: `7d88c10a7`, `21918db4c`, `6699891a8`, `0ac38bebb`; `git rev-list --count e032e35bb..HEAD` read 4 before this file

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
