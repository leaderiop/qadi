---
phase: QD-124-explaining
plan: 17
subsystem: devtools-ui
tags: [devtools, dock, inspector, trace, waterfall, sequence, a11y, cssom]

requires:
  - phase: QD-124-explaining
    provides: "plan 08's traceView, sequenceOf and traceText, and plan 15/16's Inspector sub-view frame"
provides:
  - "Trace sub-view: summary line, clock note and a waterfall table (step, starts, takes, outcome, aria-hidden bar column) from one TraceView value"
  - "Sequence projection of the same value: a focusable region 'Sequence of port calls', a lane header and one list item per message whose text is traceText.message"
  - "Waterfall/Sequence toggle (aria-pressed) held for the mount in a WeakMap-keyed store, never in preferences"
  - "NotRetained (four reasons) and NoEvaluation as one sentence each: no table, no toggle"
  - "SubView is whyNot | explanation | trace | rawJson"
  - "state/TraceLayout.ts: TraceMode, traceModeFor, traceFor, barsOf, lanesOf, arrowOf, traceLayout"
affects: [124-18, 124-25, 124-27, 124-28]

actuals:
  tokens: 9400
  tasks: 3
  commits: 4

plan_head_before: 479e0b94bf4bca5c5a29249d3a0d35192237a4c3
plan_head_after: d1b2c3585fa9c69bda52cb5255325c04a92c72a3

tech-stack:
  added: []
  patterns:
    - "geometry lives in state/: the panel writes each bar's and arrow's percentages and grid lines through style.setProperty in a ref callback and computes none"
    - "the held view mode is a module-scope const WeakMap keyed by the DockModel, holding an ExternalStore, so it lasts the mount and survives the Inspector tab unmounting"
    - "arrow heads are CSS ::before/::after, so a list item's textContent is exactly the sentence"

key-files:
  created:
    - packages/devtools-ui/src/state/TraceLayout.ts
    - packages/devtools-ui/src/dock/panels/TracePanel.tsx
    - packages/devtools-ui/test/state/TraceLayout.test.ts
    - packages/devtools-ui/test/dock/TracePanel.test.ts
  modified:
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/state/InspectorView.test.ts
    - packages/devtools-ui/test/dock/InspectorViews.test.ts

key-decisions:
  - "The trace mode is held per DockModel in a WeakMap-keyed ExternalStore, not in React state, because the Inspector tab unmounts on a tab switch and the spec says the mode is held for the mount"
  - "A dock with no port-call collector reads against an empty log, which traceView answers as NotRetained NotCollected (the accurate sentence), decided in state/TraceLayout.ts's traceFor"
  - "An unmeasured evaluate row gets a 0% bar (the 2px minimum mark) rather than a guessed width; an in-flight call's bar runs to the end of the track"
  - "The sequence and waterfall are compared as sets of numbers, not multisets: a return carries its end time (offset plus duration) and the evaluate row carries 0 and its own duration, so the multisets legitimately differ while every number is one value's"
  - "Arrow spans use the lane's 1-based grid line: a call runs evaluate to port, a return port to evaluate (CSS swaps a reversed span), an in-flight message stays in its port's lane"

patterns-established:
  - "FocusTarget-style closed kinds (BarKind, ArrowKind) are named in state/ and mapped to a class by the panel"

requirements-completed: []

coverage:
  - id: D1
    description: "A record served by two delayed ports shows offsets 0 and 20, durations 20 and 5, outcomes answered and failed: error, with bars at 0%/80% and 80%/20% of the 25 ms evaluation"
    requirement: DVEXP-03
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/TracePanel.test.ts#a record served by two delayed ports reads its exact numbers"
        status: pass
    human_judgment: false
  - id: D2
    description: "The Sequence view lists one message per call and return, each arrow spans its lanes, and its numbers are the waterfall's"
    requirement: DVEXP-04
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/TracePanel.test.ts#the Sequence view"
        status: pass
    human_judgment: false
  - id: D3
    description: "Cache-hit, not-collected and orphan traces are one sentence with no table and no toggle; the mode survives another record and writes no storage"
    requirement: DVEXP-03
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/TracePanel.test.ts#the traces that are one sentence"
        status: pass
    human_judgment: false
  - id: D4
    description: "How the bars, arrows, 400px bar-column hiding and the sequence scroller look in a real browser"
    requirement: DVEXP-04
    human_judgment: true
    rationale: "happy-dom applies no stylesheet; plan 28's Chromium check or the close-out ui-review must look at 28px rows, the 8px bars, the dashed in-flight bar, the arrow heads and the 96px lanes"
---

# Phase 124 Plan 17: Trace view Summary

**The Inspector's Trace sub-view: a waterfall and a sequence of one record's evaluation and port calls, both read from one `traceView` value, with bars and arrows placed by percentages and grid lines computed in `state/` and written through the CSSOM.**

## Performance

- **Tasks:** 3 (Task 1 tracer, Task 2 TDD, Task 3 styles and suite)
- **Commits:** 4 (one stage-1 tracer, RED, GREEN, styles)
- **Files:** 4 created, 5 modified

## Accomplishments

- `SubView` is `whyNot | explanation | trace | rawJson`; Trace exists for every entry (allow, failure, withheld, denial, orphan).
- `TraceLayout.ts` places each bar over the larger of the evaluate duration and the last call's end, and gives each message's arrow its from/to lane. `TracePanel.tsx` paints it and computes no number (the plan's grep for `durationMillis +`, `offsetMillis +`, `/ total`, `* 100` prints nothing).
- Tracer: a Failed record served by an attribute call (offset 0, 20 ms, answered) and a relationship call (offset 20, 5 ms, `failed: error`) reads `+0 ms / 20 ms` and `+20 ms / 5 ms` in the table, evaluate `25 ms`, bars `0%/100%`, `0%/80%`, `80%/20%`.
- Sequence: four list items in time order, each exactly `traceText.message`; arrows span lanes 1-2, 2-1, 1-3, 3-1; `--qd-lanes` is 3.
- Not retained (cache hit, not collected) and no evaluation (orphan) are one sentence with no table and no toggle.
- The mode survives another record within the mount, and `localStorage` is unchanged.
- Styles: 28px rows, an 8px centred bar with `left: var(--qd-bar-start)` and `width: max(2px, var(--qd-bar-width))`, five bar treatments, the bar column hidden below a 400px container, the sequence grid `repeat(var(--qd-lanes), minmax(96px, 1fr))` with `grid-column: var(--qd-from) / var(--qd-to)`, an inset focus ring on the scroller.

## Task Commits

1. Task 1 (tracer): `5745b2a95` feat(124-17): Trace sub-view reads a record's port calls as exact numbers on a waterfall
2. Task 2 RED: `39e844914` test(124-17): failing tests for the sequence projection, the trace toggle and its held mode
3. Task 2 GREEN: `1355d67db` feat(124-17): the Trace view's sequence projection, its toggle and the mode held for the mount
4. Task 3: `d1b2c3585` feat(124-17): style the Trace view through the stylesheet

## TDD record (Task 2)

- RED: `TraceLayout.test.ts` and the Sequence cases of `TracePanel.test.ts`. Eight tests failed on the planned assertions: `lanesOf`, `arrowOf` and `traceModeFor` were not functions, and no `Sequence` button existed (`expected one button named Sequence, found 0`). Not a load, syntax or fixture failure.
- Semantic assessment: the target tests executed and failed for the intended reason. The `barsOf` edge cases and the three one-sentence DOM tests passed at RED because Task 1 (the tracer) already implemented `barsOf` and the sentence states; this is stated, not an unexpected green of a new behaviour.
- `gsd_run check tdd-red-evidence` was not run: the plan is `type: execute` with `tdd="true"` on one task, not a `type: tdd` plan.
- GREEN: `1355d67db`. One test assertion of mine (the lane header) read an `aria-hidden` container instead of its lanes; fixed in the same commit.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Margin-offset bar centring broke an existing stylesheet rule**
- **Found during:** Task 3
- **Issue:** `margin-top: -4px` on the bar tripped `test/styles/Stylesheet.test.ts` "no padding, margin or gap is a literal step"
- **Fix:** centred with `top: 50%; transform: translateY(-50%)`; the existing test is unchanged
- **Commit:** d1b2c3585

### Plan-directed updates of tests written in this phase (orchestrator decision, not owner-approved)

Adding Trace between Explanation and Raw JSON changes tablist pins that plan 15 wrote earlier in this phase. The orchestrator decided (autonomously) that these are updates of tests the phase itself wrote, directed by UI-SPEC line 204's final order, not changes to expectations that existed before the phase:

- `packages/devtools-ui/test/state/InspectorView.test.ts`: the `subViewsOf` expectations become Explanation, Trace, Raw JSON (and Why not first for a denial); the labels table gains `trace`; the id-uniqueness count is 5; the key tests keep an explicit two-view list.
- `packages/devtools-ui/test/dock/InspectorViews.test.ts`: test 1 reads the second tab as `Trace` and the third as `Raw JSON` with tabIndex `-1` on both; test 2's ArrowRight goes Explanation, Trace, Raw JSON, then wraps to Explanation (Home and End unchanged).

Both were stopped and reported once before being applied. No test that existed before the phase base (a3fc681ab) was changed.

### Owner-approved expectation changes

None.

**Total deviations:** 1 auto-fixed, 2 plan-directed test updates. **Impact:** none on scope.

## Known Stubs

None.

## Threat Flags

None. T-124-38 is mitigated: the panel paints `traceText` over the closed outcome and the row's redacted question fields only; no error text is read.

## Notes for later plans

- 124-25: the sequence and the waterfall carry the same set of numbers, not the same multiset (a return adds its end time; the evaluate row adds 0 and its own duration). Cite "a set of numbers" in the trace behaviour row. `TracePanel.test.ts` is the DOM backstop.
- 124-27: no public name was added, so no surface-list, ADR-QD-246 Surface or overview edit was needed. `TraceLayout.ts` is under `state/`, which the mutation run already covers.
- 124-28 or the close-out ui-review: a Chromium check of the Trace view (row height, bar look per outcome, dashed in-flight bar, arrow heads, 400px bar-column hiding, 96px lanes in a focusable horizontal scroller). happy-dom cannot assert these.
- A dock with no port-call collector (or a poll that has not sampled) reads Trace as "Calls not retained: no port-call collector saw this evaluation."
- The trace mode is held per `DockModel`; a rebuilt model starts on Waterfall.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 93 files, 1238 tests, all pass.
- `pnpm exec tsc -b packages/devtools-ui`, `pnpm exec tsc -p tsconfig.test.json`, `node scripts/check-house-style.mjs` (938 files clean), `pnpm lint`: clean (pre-existing oxlint warnings in `.codex/` and scripts only).
- Acceptance greps: `setProperty("--qd-bar-start"` prints one line in `TracePanel.tsx`; no arithmetic pattern prints there; `max(2px, var(--qd-bar-width))` prints one line in `Stylesheet.ts`.
- `DOM test compares the sorted numbers of both views`: with `toStrictEqual` over the sorted distinct numbers (the plan said `deepStrictEqual`; vitest's equivalent).

## Self-Check: PASSED

Created files exist (`TraceLayout.ts`, `TracePanel.tsx`, both test files); commits `5745b2a95`, `39e844914`, `1355d67db`, `d1b2c3585` are ancestors of HEAD.
