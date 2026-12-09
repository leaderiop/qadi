---
phase: QD-125-policy-work
plan: 13
subsystem: devtools-ui
tags: [devtools-ui, export-as-a-test, inspector, pins, mount-option, clipboard]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "exportTest, ExportSource, ExportedTest, exportTestText and dockText.exportTest (plans 10 to 12); the Pins tab and its stub handlers (plan 08)"
provides:
  - "state/TestExportSession.ts: makeTestExportSession (Preparing | Ready | Failed for the last source, the host's catalogue read when an export starts), blockView, policyLines, leftOutLine, entryVerdictWord, pinVerdictWord, exportCopyView"
  - "dock/panels/TestExportPanel.tsx: the export block shared by the Inspector's Test sub-view and the Pins tab (lead, policy-form line, placeholder list, reproduce or skip line, Copy as test, Select test, the copy result, Hide test, the pre whose one text node is ExportedTest.text)"
  - "The Inspector's fifth sub-view, Test: present for every decision row and an orphan, never the default, the focused sub-tab scrolled into view"
  - "The Pins tab's Copy as test (one block open at a time, under its card) and Export pins (the suite's block under the header, the left-out line beside the button); Hide test returns focus to the opener"
  - "MountDevtoolsOptions.testExport (the sixteenth option), through mountIsland, the on-demand mount and devtoolsMount"
affects: [125-23, 125-32]

requirements-completed: [DVPOL-02]

actuals:
  tokens: 17600
  tasks: 3
  commits: 3
plan_head_before: 4cafe3d7f871cc73eea212a090a9b93c834a3b7b
plan_head_after: edc133e4e74076f74936e8b2b5e09bdc9bb534ac

tech-stack:
  added: []
  patterns:
    - "A shared session holds the source it last answered for by identity; a panel whose memoised source is not the held one reads Preparing, so it never paints another source's text"
    - "The host's option reaches the session through a mount-level external store read when the export starts (the onInvalidate pattern), and the held answer carries the catalogue it was made under"
    - "A panel-held open block is marked by the layout (PinCardView.exporting, HeaderView.exporting), which also closes it when its pin is gone or no pin is asserted"

key-files:
  created:
    - packages/devtools-ui/src/state/TestExportSession.ts
    - packages/devtools-ui/src/dock/panels/TestExportPanel.tsx
    - packages/devtools-ui/test/state/TestExportSession.test.ts
    - packages/devtools-ui/test/dock/TestExportPanel.test.ts
  modified:
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/state/PinsView.ts
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/dock/panels/PinsPanel.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/src/effect-ui/DevtoolsMount.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/README.md
    - packages/devtools-ui/test/state/InspectorView.test.ts
    - packages/devtools-ui/test/state/PinsView.test.ts
    - packages/devtools-ui/test/dock/InspectorViews.test.ts
    - packages/devtools-ui/test/dock/PinsPanel.test.ts
    - packages/devtools-ui/test/dock/Shell.test.ts
    - packages/devtools-ui/test/Options.test.ts
    - packages/devtools-ui/test/surface.tst.ts

key-decisions:
  - "The export session is the run's (built in dockRenderer.render, in the run's scope) and the host's option is the mount's (an external store on IslandSessions), so a subject rebuild drops the held export with its run and a configure with another catalogue is used by the next export, while an export already shown keeps the text it was made under."
  - "The session holds the source it last answered for by identity, and a panel compares its own memoised source with it; a held answer for another source reads as Preparing. There is no key string."
  - "The policy-form line is chosen in state/TestExportSession.ts by restating exportTest's own rule (a name and an eight-hex hash in a record's policyRef with a catalogue given; a named pin with one), because ExportedTest.Exported does not carry the form. A test compares the line with the text exportTest writes for four cases, so the two cannot drift silently."
  - "A suite shows no reproduces or skipped line: its cases carry their own note and it.effect.skip in the text, and the one UI-SPEC sentence names one recorded verdict. An expectation-less pin takes its verdict word from its own run (Allowed, Denied, Failed), and one with no verdict shows no line."
  - "The left-out line sits in the sticky header beside Export pins (UI-SPEC), read from the session for the held suite only, and the block under the header does not repeat it."
  - "A failure of the export itself (a defect) is held as Failed and worded by one literal in state/: The test could not be prepared: {reason}. UI-SPEC words no such state; decided autonomously."
  - "The disabled reason of an unresolved pin's Copy as test is UI-SPEC's and dockText.pins.reasons.notExportable's This pin cannot be exported: its policy is not resolved., not the plan's behavior line with the words 'as a test'."

patterns-established:
  - "A test that needs the clipboard defines navigator.clipboard with Object.defineProperty and deletes it in afterEach, as InspectorViews.test.ts does"
  - "A shared block gets its Hide button from its caller (onHide), so the Inspector, where the sub-view's tab is the way out, shows none"

coverage:
  - id: D1
    description: "A viewer copies a decision as a test from the Inspector: the Test sub-view shows Preparing the test., then a pre whose one text node is exactly exportTest's text, and Copy as test writes that text and announces Test copied."
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/TestExportPanel.test.ts#shows the block whose one text node is exactly the export's text"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/state/TestExportSession.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "An orphan and a withheld row show their NotExportable sentence only, with no block and no buttons; a copy the page cannot make says Unavailable or Refused beside the button and in the polite region, and Select test selects and focuses the block"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/TestExportPanel.test.ts"
        status: pass
    human_judgment: false
  - id: D3
    description: "Pins export as a test one at a time or as a suite: one block open at a time, the disabled reason, the left-out line, Hide test and its focus return"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/PinsPanel.test.ts#Copy as test and Export pins (DVPOL-02)"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/state/PinsView.test.ts#the open export block (DVPOL-02)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A host names its catalogue once through testExport, the sixteenth option, and exported tests import the live policy; the option is validated and never read from the page"
    requirement: DVPOL-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/Options.test.ts"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche packages/devtools-ui (surface.tst.ts, 13 tests, 54 assertions)"
        status: pass
    human_judgment: false
  - id: D5
    description: "The Test sub-tab and the wrapped two-tablist layout read well at 320px and in the 280px side dock"
    requirement: DVPOL-02
    verification: []
    human_judgment: true
    rationale: "UI-SPEC's unresolved row (two scrolling tablists at narrow widths) stays unresolved as in plan 08; the focused sub-tab is scrolled into view and the visual check is Phase 128's."

duration: 35min
completed: 2026-12-09
---

# Phase 125 Plan 13: Export as a test in the dock Summary

**The Inspector's fifth sub-view `Test`, the Pins tab's `Copy as test` and `Export pins`, one shared export block whose `<pre>` text node is exactly `exportTest`'s text and whose copy runs only through `Clipboard.ts` from the click, and the sixteenth mount option `testExport` so exported tests import the host's live catalogue.**

## Performance

- **Duration:** about 35 min
- **Completed:** 2026-12-09
- **Tasks:** 3 (task 1 is the tracer)
- **Files:** 22 (4 created, 18 modified), 1,270 insertions and 66 deletions in the three code commits

## Accomplishments

- **The session.** `makeTestExportSession` runs in the run's scope: `request(source)` interrupts the export in flight, reads the host's catalogue, publishes `Preparing`, then `Ready { exported }` or `Failed { reason }` (a defect). The held state carries the source (by identity) and the catalogue the export used. `blockView` turns it into `Preparing`, `Failed`, `NotExportable` or a `Block` of lead, policy-form lines, placeholders (split after the identifier so the panel can draw it as code), the reproduce or skip line and the text; every sentence is `exportTestText`'s.
- **The block.** `TestExportPanel.tsx` asks for its source in an effect and paints `blockView`. `Copy as test` runs `copyText(text)` inside the click and announces `Test copied.`, the unavailable or the refused sentence; `Select test` runs `selectAllChildren` on the `<pre>` and focuses it. The text reaches the DOM as one text node (T-125-46) and a `NotExportable` source shows only its sentence.
- **The Inspector.** `SubView` gains `test` (last, label `dockText.exportTest.tab`), present for every entry, never the default; a focused sub-tab is scrolled into view with `scrollIntoView({ block: "nearest", inline: "nearest" })`.
- **The Pins tab.** `PinsViewState.open` is `Pin { id } | Suite | undefined`; the layout marks the open card or header (and closes a suite with no asserted pin, a block of a removed pin). `Copy as test` opens the pin's block under its card (bounded to `4 * --qd-space-3xl`), `Export pins` the suite's under the header with the left-out line beside the button, and `Hide test` returns focus to the button that opened it. WINDOWS.md row 3 (the stub handlers) is closed.
- **The option.** `MountDevtoolsOptions.testExport` is validated (a record with a catalog of a non-empty `module` and `exportName`), held by the mount in an external store the session reads when an export starts, stripped from the model's inputs, and an arg of `devtoolsMount`. The README names it.

## Task Commits

1. **Task 1 (tracer): the Inspector's `Test` sub-view end to end** - `7ed03f708` (feat). The tracer's verify (tests, `tsc -b packages/devtools-ui`, `tsc -p tsconfig.test.json`, `check-house-style.mjs`) passed before expansion; the full devtools-ui suite was green (1,529 tests).
2. **Task 2: the Pins tab's `Copy as test` and `Export pins`** - `b09115c58` (feat)
3. **Task 3: the sixteenth mount option** - `edc133e4e` (feat)

**Plan metadata:** the docs commit that follows this file.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The option's plumbing landed in Task 1, not Task 3**
- **Found during:** Task 1
- **Issue:** the session reads the host's catalogue, `Mount.ts` must hold it, and `devtoolsMount`'s args are a mapped type over `MountDevtoolsOptions`' keys (a new key without an arg is a compile error), so the option's type, store, validation and arg could not wait for Task 3 without a red `tsc` at the tracer.
- **Fix:** Task 1's commit carries `Options.ts`, `Mount.ts`, `Renderer.tsx` and `DevtoolsMount.ts`; Task 3's commit carries the surface pins, `Options.test.ts` and the README.
- **Files modified:** as above
- **Commits:** `7ed03f708`, `edc133e4e`

**2. [Rule 1 - Bug] The plan's disabled-reason words disagree with UI-SPEC**
- **Found during:** Task 2
- **Issue:** the plan's behavior line quotes `This pin cannot be exported as a test: its policy is not resolved.`; UI-SPEC's Pins table (line 269), `dockText.pins.reasons.notExportable` and plan 05's test say `This pin cannot be exported: its policy is not resolved.` (the `as a test` form is the `NotExportable` sentence inside a block).
- **Fix:** none; the existing wording stands and the existing test pins it.

### Plan-directed departures (decided, not auto-fixed)

- **A suite shows no reproduces line**, and an expectation-less single pin takes its verdict word from its own run (see key-decisions).
- **The left-out line is in the sticky header**, not repeated in the block.
- **`PinsView.test.ts` was extended** (an additive describe) though it is not in the plan's file list; the plan's verify already runs it.
- **`Shell.test.ts` constructs `Dock` directly** and now passes the new `exporter` prop; no expectation changed.
- **`IslandOptions.ts` is untouched:** it extends `MountDevtoolsOptions`, so the new option is inherited.

### Owner-approved expectation changes

- Second-round approval (5), the Inspector's fifth sub-view `Test`: `test/state/InspectorView.test.ts` (the three sub-view lists, now ending in `test`; `SUB_VIEW_LABELS` gains `test: "Test"`; the distinct-ids set is six) and `test/dock/InspectorViews.test.ts` (the tablist test reads four tabs and their selection and tab index; the ArrowRight/End wrap test goes Explanation, Trace, Raw JSON, Test, then back to Explanation, and End lands on Test). Four lines in each file's existing tests changed; no test was weakened.
- First-round approval (3), sixteen mount options: `test/surface.tst.ts` (the two option-list pins now list `testExport` and say sixteen, their titles say sixteen, and a type pin `MountDevtoolsOptions["testExport"]` and one for the devtoolsMount arg were added) and `packages/devtools-ui/README.md`'s `fifteen options` line. `git grep -n "fifteen options" -- packages/devtools-ui` prints nothing.

### Plan-directed update of a test written in this phase

- `test/dock/PinsPanel.test.ts` and `test/state/PinsView.test.ts` (plan 08, `git log --diff-filter=A`) gained new describes only; the plan-08 test `disables Copy as test, described by why, for a pin whose policy is not resolved` is unchanged.

---

**Total deviations:** 1 auto-fixed (Rule 3), 1 plan-wording discrepancy resolved for UI-SPEC, 5 plan-directed departures.
**Impact on plan:** none changes the goal. No new public name, no new dependency, no house-style budget row.

## Issues Encountered

None blocking. `pnpm exec oxlint` reports one pre-existing warning in `test/state/WhatIfView.test.ts` (out of scope).

## Known Stubs

None. WINDOWS.md row 3 (the Pins tab's no-op handlers) is marked fixed.

## Threat Flags

None. T-125-46 (exported text as markup): the text is one text node in a `<pre>`, asserted by `childNodes.length === 1`, and `devtools-ui-renderer` is clean. T-125-47 (a copy outside a gesture): `copyText` is called only inside the button's click handler, and a test asserts nothing is written before the click. T-125-48 (the catalogue read from the page): `testExport` is a typed host option with no URL or storage source, validated by `validateMountOptions`, and the model's own identifier check (plan 10) refuses a bad `exportName`.

## Next Phase Readiness

For plan 32 and later plans:

- **AGENTS.md 13 lists the island's DOM calls; plan 32 adds two:** `dock/panels/Inspector.tsx`'s `scrollIntoView({ block: "nearest", inline: "nearest" })` on a sub-tab's focus, and `dock/panels/TestExportPanel.tsx`'s `globalThis.getSelection()?.selectAllChildren(pre)` (beside `RawJsonPanel.tsx`'s). The copy is `Clipboard.ts`' `copyText` from `TestExportPanel.tsx`'s click.
- **Spec still says fifteen options:** `spec/behaviors/36-devtools-island.md` line 104 and `spec/behaviors/37-devtools-presets.md` (BEH-QD-963's requirement and BEH-QD-966-area `devtoolsMount` line, lines about 299 and 442) say fifteen; they become sixteen, citing ADR-QD-247 and the `testExport` option.
- **Where things are:** `IslandSessions.testExport` is the host's option as a `ReadableStore`; `Dock` takes an `exporter: TestExportSession` prop (built in `dockRenderer.render`); `Inspector` and `PinsPanel` take `exporter`. Test ids: `qadi-test-export` (container), `-lead`, `-policy`, `-placeholders`, `-reproduces`, `-copy`, `-select`, `-hide`, `-result`, `-text`, `-preparing`, `-failed`, `-refused`; `qadi-pin-copy` (a card's opener), `qadi-pins-export`, `qadi-pins-left-out`.
- **Behavior a spec section should state as built:** one session per run holds one answer (by source identity); `request` interrupts the one in flight; a held answer for another source is `Preparing`; a suite shows no reproduces line; a defect is `Failed` and worded by `failedSentence`.
- **Carry note 36 is not acted on:** the Inspector's `Pin question` (and `replay in simulator`) still show on a decision that `model.pins` cannot replay (a withheld record); that is for the phase review.
- **e2e:** no e2e or example file names the sub-view tablist or `Raw JSON`; the plain-page e2e a11y checks need no change for the fifth sub-tab, but run the whole plain-page suite on 3231 as carry note 35 says.

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*

## Self-Check: PASSED

- `packages/devtools-ui/src/state/TestExportSession.ts`, `packages/devtools-ui/src/dock/panels/TestExportPanel.tsx`, `packages/devtools-ui/test/state/TestExportSession.test.ts` and `packages/devtools-ui/test/dock/TestExportPanel.test.ts` exist.
- Commits `7ed03f708`, `b09115c58` and `edc133e4e` are ancestors of HEAD; `git rev-list --count 4cafe3d7f..HEAD` is 3 before this file.
- `/usr/bin/grep -c "testExport" packages/devtools-ui/test/surface.tst.ts` prints 4 and `git grep -n "fifteen options" -- packages/devtools-ui` prints nothing.
- Plan verification: `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test` (111 files, 1,540 tests passed), `pnpm test:tstyche packages/devtools-ui`, `pnpm exec tsc -b packages/devtools-ui`, `pnpm exec tsc -p tsconfig.test.json`, `node scripts/check-house-style.mjs` and `pnpm spec:api` all exit 0.
