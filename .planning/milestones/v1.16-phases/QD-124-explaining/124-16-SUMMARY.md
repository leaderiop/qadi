---
phase: QD-124-explaining
plan: 16
subsystem: devtools-ui
tags: [devtools, dock, inspector, why-not, remedies, a11y, focus, announcer]

requires:
  - phase: QD-124-explaining
    provides: "plan 14's WhyNotSession (model.whyNot, WhyNotState) and plan 15's Inspector sub-view frame and Announcer.announce"
provides:
  - "Why not sub-view: summary, blockers, measured and not-fully-measured branch lists, evaluate-all with its plan, running, stopped, failed, refused and calibration-refusal states, the omitted line"
  - "Remedies section for a granted viewer only: plan, Verify remedies, Verifying i of n, results in the model's order, none found, skipped footnote"
  - "SubView is whyNot | explanation | rawJson; Why not is absent (not disabled) for a non-denial and is the default for a recorded denial"
  - "state/WhyNotView.ts: whyNotLayout, focusAfter, announcementAfter, whyNotIds"
  - "RemediesAbsent.test.ts: the seven remedy strings and any remedies element are absent from a NotGranted dock, in Why not and in the Simulator"
affects: [124-17, 124-18, 124-25, 124-27, 124-28]

actuals:
  tokens: 19000
  tasks: 3
  commits: 3

plan_head_before: 5f650ef640a67cd9c3847ac221d50ccb6cf9dff9
plan_head_after: 80cf160f2b352f4f49399bcd7bdff99247da44bb

tech-stack:
  added: []
  patterns:
    - "a pure layout in state/ states every section, sentence and ink of the panel; the component maps a closed Tone record to a class and paints it"
    - "an absent remedies section is an undefined layout value derived from the model's absent plan, not a hidden element"
    - "a run that ends moves focus and speaks once, from a layout effect comparing the previous and the next WhyNotState"
    - "a panel test hands the renderer a scripted session through mountDock's adapt seam to hold states a real run passes too fast to read"

key-files:
  created:
    - packages/devtools-ui/src/state/WhyNotView.ts
    - packages/devtools-ui/src/dock/panels/WhyNotPanel.tsx
    - packages/devtools-ui/test/state/WhyNotView.test.ts
    - packages/devtools-ui/test/dock/WhyNotPanel.test.ts
    - packages/devtools-ui/test/dock/RemediesAbsent.test.ts
    - packages/devtools-ui/test/support/denials.ts
  modified:
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/state/InspectorView.test.ts
    - packages/devtools-ui/test/ported/Inspector.test.ts
    - packages/devtools-ui/test/ported/Dock.test.ts
    - packages/devtools-ui/test/dock/Panels.test.ts

key-decisions:
  - "Why not is present for every recorded denial, including an Undisclosed trace (which reads as its own sentence and no list), and absent for allow, failure, withheld and orphan"
  - "While a run is in flight only that run's block is drawn: the model's Running state holds no plan and no earlier result, so the other block is omitted rather than invented"
  - "After a finished evaluate-all the plan sentence and button go (said before a run, never after); after a Verified report the remedies plan and button go with it"
  - "Open in Simulator calls the Inspector's existing replay and asks the shell's panelFocus for the tabpanel, through a new focusPanel prop on Inspector"
  - "WhatIfTable.tsx is unchanged: it already draws the skipped footnote only when report.skipped is non-empty, and plan 13 makes the model's sweep build no remedy (so no skipped entry) without the grant"

patterns-established:
  - "FocusTarget is a closed name the layout returns and the panel resolves through a ref map; focus never searches the DOM"
  - "announcementAfter counts branches evaluated on request from the new reading (evaluatedOnRequest), not from a state field"

requirements-completed: []

coverage:
  - id: D1
    description: "A denied decision opens on Why not with its branches closest first, and Evaluate all branches re-ranks them in place"
    requirement: DVEXP-01
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/WhyNotPanel.test.ts#selects the Why not tab, paints the summary and two ranked branches, and Evaluate all branches re-ranks them"
        status: pass
  - id: D2
    description: "Every Why not and remedies state renders as the UI-SPEC says (only blockers, truncated trace, over the bound, source refused, calibration refused, failed, stopped, verifying, results, none found, could not verify)"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/WhyNotView.test.ts"
        status: pass
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/WhyNotPanel.test.ts"
        status: pass
  - id: D3
    description: "A viewer without the remedies grant finds no remedy element or string in Why not or the Simulator's what-if"
    requirement: DVEXP-02
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/RemediesAbsent.test.ts"
        status: pass
  - id: D4
    description: "Long labels wrap at a 320px dock with no horizontal overflow"
    requirement: DVEXP-01
    verification:
      - kind: other
        ref: "stylesheet rules pinned in WhyNotPanel.test.ts; real layout is plan 28's Chromium check"
        status: unknown
---

# Phase 124 Plan 16: Why not view Summary

**A denied decision opens on its alternatives (Why not), evaluate-all measures the rest in place, and remedies exist in the DOM only for a granted viewer.**

## Accomplishments

- `state/WhyNotView.ts` turns the model's `WhyNotState` into the panel's sections (`whyNotLayout`), names the focus a finished run earns (`focusAfter`) and the sentence it announces (`announcementAfter`). Every sentence comes from `whyNotText`; blockers, leaves and remedy results carry a `Tone` that a closed record maps to the stylesheet's ink classes.
- `dock/panels/WhyNotPanel.tsx` paints that layout and forwards `evaluateAll`, `verifyRemedies` and `stop`. It counts, ranks, words and filters nothing (the plan's acceptance grep is empty).
- The remedies section is a layout value the model leaves `undefined` without the grant (`Ready.remedies` absent), so a refused viewer has nothing to hide. `RemediesAbsent.test.ts` mounts a dock over a real denial with a `url` whose remedies route answers 403, scans the dock's markup for the seven strings and for any remedies element in Why not and again after a Simulator what-if sweep, and proves the sweep ran and that the granted dock does draw strengthening rows and a `✓ verified: this would allow` row.
- `InspectorView.ts`: `SubView` is `whyNot | explanation | rawJson`; `subViewsOf` adds `whyNot` first for any recorded denial (the model's `whyNot(entry)` is not `NotADenial`), so it is also the default.
- Open in Simulator replays the entry (`model.dock.replay`), selects the Simulator tab and asks the shell to focus its tabpanel through the existing `panelFocus` request (a new `focusPanel` prop on `Inspector`).

## Task Commits

1. Task 1 (tracer): `8b974cde9` feat(124-16): open a denial on Why not, with its ranked branches and Evaluate all branches
2. Task 2: `e5bdc2f39` test(124-16): a viewer without the remedies grant finds no remedy in Why not or the Simulator
3. Task 3: `80cf160f2` test(124-16): every Why not and remedies state, and the panel's rules

The tracer gate ran: the end-to-end test (select, Why not tab selected, evaluate all, re-ranked branch tagged `evaluated on request`, focus on the list's heading) passed before the expansion tasks.

## Deviations from Plan

### Owner-approved expectation changes (D-24 inspector default, first round, 124-CONTEXT.md)

The six island tests that select a denied row and read the explanation tree first now open the Explanation sub-view first, and one state test's closed-union pin gained the new member. They were made in Task 1's commit (not Task 3's) because the default change in that task is what turns them red, and a commit that leaves the suite red was worse than moving the edit one task earlier.

- `packages/devtools-ui/test/dock/Panels.test.ts` "Enter on a log row opens the Inspector tabpanel…": clicks the Explanation tab before reading the tree.
- `packages/devtools-ui/test/ported/Dock.test.ts` "renders the explanation tree, marked node by node", "a short-circuited node says 'never resolved' rather than showing a cross", "a short-circuited tree is not reported as undisclosed": each opens Explanation first.
- `packages/devtools-ui/test/ported/Inspector.test.ts` `inspectFirst` helper (serves "a denied record shows the tree and no field or duty list" and "a report on a denied record is still shown, beside the tree"): opens Explanation when it is not selected.
- `packages/devtools-ui/test/state/InspectorView.test.ts` "each has a label, and tabs derive distinct ids…": `SUB_VIEW_LABELS` and the id set gained `whyNot`; the sub-view list test is split into the non-denial case (unchanged expectation) and a new denial case.

No other existing expectation changed. No characterisation test file changed (`git diff --name-only <base> -- '*.characterisation.test.ts'` prints nothing). No D-09 change was needed: no existing what-if test read remedy rows from a `url` mount.

### Auto-fixed issues

**1. [Rule 1 - Bug] A recorded denial's evaluation id differed from its decision's**
- **Found during:** Task 2
- **Issue:** the new `deniedRecord` fixture kept a caller-chosen evaluation id while the real decision carried its own, so a record served over the wire was refused as `Inconsistent` and never reached the timeline.
- **Fix:** the fixture uses the decision's own id, as a sink writes it; the parameter was dropped.
- **Files modified:** `packages/devtools-ui/test/support/denials.ts` and its three callers
- **Commit:** `e5bdc2f39`

### Plan items not needing a change

- `WhatIfTable.tsx` already draws the skipped footnote only for a non-empty `report.skipped`, which is the plan's condition, so it is untouched. `Simulator.test.ts` and `ported/WhatIfTable.test.ts` pass unchanged.

## Known Stubs

None.

## Threat Flags

None. T-124-36 mitigated (the remedies block renders only from a defined layout value; `RemediesAbsent.test.ts` scans seven strings and the remedies elements in both places). T-124-37 mitigated (only `RemedyResult` values from the session are painted; a failure reads `could not verify`, never `does not suffice`, pinned in `WhyNotView.test.ts`). No package was installed.

## Issues Encountered

None blocking.

## Notes for later plans

- 124-17 (Trace): add `trace` to `SubView`, `POSITION` and `SUB_VIEW_LABELS` in `InspectorView.ts`; `subViewsOf` filters `whyNot` out through `WITHOUT_WHY_NOT`, so a new member joins `ORDER` automatically. `Detail` memoizes `subViewsOf(entry)`. `Inspector` now takes a required `focusPanel` prop (the shell passes `sessions.panelFocus.request`).
- 124-18: the finished-run announcement is sent by the mounted Why not panel, so a run that finishes while another sub-view or dock tab is showing is not announced; its results are on screen when the reader returns.
- 124-25: cite for the panel: Running holds no plan, so only the running kind's block is drawn; after a finished evaluate-all (and a Verified report) the plan sentence and button are gone; `Evaluated n branches` counts branches with `evaluatedOnRequest`; a refused source disables the button and describes it by `A run would be refused: …`.
- 124-27: no public name was added; `WhyNotView.ts` is in `state/`, which the mutation run covers (not run here).
- 124-28 (Chromium check): the 320px wrap and the 16px section gaps are pinned as stylesheet rules only (happy-dom has no layout); the sub-view tablist look, Why not scroll, the calibration card's look and the focus ring on the `tabindex="-1"` headings need a real browser.
- Test support: `test/support/denials.ts` records a real two-branch denial (one measured branch, one with a never-asked leaf) for any later island test.

## Next Phase Readiness

Ready for 124-17 (Trace) and 124-18. DVEXP-01 and DVEXP-02 are not marked complete here, per the owner's rule: the orchestrator marks them at phase close.

## Self-Check: PASSED

- Created files exist: `WhyNotView.ts`, `WhyNotPanel.tsx`, `WhyNotView.test.ts`, `WhyNotPanel.test.ts`, `RemediesAbsent.test.ts`, `denials.ts`.
- Commits `8b974cde9`, `e5bdc2f39`, `80cf160f2` are ancestors of HEAD.
- Verification: `pnpm vitest run --project devtools-ui --maxWorkers=6` 91 files and 1218 tests pass; `pnpm exec tsc -b packages/devtools-ui` and `node scripts/check-house-style.mjs` are clean; `oxlint` reports only a pre-existing warning in `test/state/WhatIfView.test.ts`. Acceptance greps: no `.sort(`, `.filter(` or `.length` comparison in `WhyNotPanel.tsx`; `whyNotLayout` is used there; the absence test lists all seven strings.
