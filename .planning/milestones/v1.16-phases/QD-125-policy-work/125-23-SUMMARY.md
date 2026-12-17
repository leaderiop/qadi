---
phase: QD-125-policy-work
plan: 23
subsystem: devtools-ui
tags: [coverage, never-asked, policy-tree, forced-colors, plain-page-e2e]

requires:
  - phase: QD-125-policy-work
    provides: "125-21 the session coverage store, 125-22 neverAsked and coverageText"
provides:
  - "coverageOverlay / coverageRow / neverAskedView (state/CoverageView.ts)"
  - "the Coverage toggle, the coverage row and the shaded and hatched tree on the Policies tab"
  - "the Roles tab's Never asked this session section"
  - "--qd-reached, the hatch and the forced-colors swatch in ISLAND_CSS"
  - "examples/plain-page/e2e/policies-toolbar.spec.ts, the explorer toolbar's height pin"
affects: [125-24, 125-31, 125-32, 125-34]

actuals:
  tokens: 16960
  tasks: 3
  commits: 4

plan_head_before: 6e2f835a15f3d015dd70f1eca4cc0b556653eb70
plan_head_after: 91c86e71727fd02da22cfb195b1fe5daefa88c5f

tech-stack:
  added: []
  patterns:
    - "coverage reaches the tree as an optional path-to-mark map; showStatus stays false beside it"
    - "a node the bound left untracked carries no mark rather than a false one"
    - "a lens on the tree (the Coverage toggle) is panel state, and the model's source choice is put back to Recorded when it ends"

key-files:
  created:
    - packages/devtools-ui/src/state/CoverageView.ts
    - packages/devtools-ui/test/state/CoverageView.test.ts
    - packages/devtools-ui/test/dock/Coverage.test.ts
    - packages/devtools-ui/test/dock/NeverAsked.test.ts
    - packages/devtools-ui/test/support/coverageFixtures.ts
    - examples/plain-page/e2e/policies-toolbar.spec.ts
  modified:
    - packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx
    - packages/devtools-ui/src/dock/panels/PolicyTree.tsx
    - packages/devtools-ui/src/dock/panels/RoleViewer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/styles/theme.contrast.test.ts
    - packages/devtools-ui/test/styles/Stylesheet.test.ts
    - packages/devtools/src/model/CoverageText.ts
    - packages/devtools/test/model/CoverageText.test.ts
    - examples/plain-page/e2e/isolation.spec.ts
    - examples/plain-page/README.md

key-decisions:
  - "coverageOverlay(coverage, policy) and coverageRow(coverage, policy, drops, confirming) read the source from the reading itself, so the plan's separate source parameter is gone"
  - "A node past the 2,000-node bound has no mark (neither reached nor unreached is true of it); the bound line says so"
  - "Reset coverage is offered only while the recorded window has counted something, so a window with nothing in it has no reset to confirm"
  - "The Pins source is put back to Recorded when the toggle goes off and when the explorer unmounts, because the Roles tab reads the model's current source and its section is about the recorded window"
  - "coverageText.revisionsBounded says what the 50-revision bound shed, because a leaf asked in a shed revision reads as never asked"
  - "A held draft is made in the plain page through the JSON view, because its one policy has nothing for simplify to rewrite"

requirements-completed: [DVPOL-05]

coverage:
  - id: D1
    description: "Coverage toggle on the Tree view shades reached nodes and hatches unreached ones, each with visually hidden words and a count, with nothing of coverage rendered when off; showStatus stays false"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/Coverage.test.ts#Coverage on: the nodes a recorded decision reached are shaded with their words, the branch it never reached is hatched with its words"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/dock/Coverage.test.ts#Coverage off: no coverage class, swatch or description remains, and the toggle's pressed state says so"
        status: pass
    human_judgment: false
  - id: D2
    description: "The coverage row: source segment, reset with inline two-step confirm and its focus moves and announcement, the summary, the bounded and drops lines, and the pins source"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/Coverage.test.ts#the coverage row (ADR-QD-247, DVPOL-05)"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/state/CoverageView.test.ts#coverageRow"
        status: pass
    human_judgment: false
  - id: D3
    description: "The Roles tab's Never asked this session section: lead, permission and role lists with keys in code, and the none, no-declared-roles and no-decision sentences"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/NeverAsked.test.ts"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/state/CoverageView.test.ts#neverAskedView"
        status: pass
    human_judgment: false
  - id: D4
    description: "--qd-reached on the root with its two contrast rows in both themes, the hatch, and the forced-colors solid and dashed CanvasText swatches"
    requirement: DVPOL-05
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/styles/theme.contrast.test.ts#the coverage shade's colour pairs"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/styles/Stylesheet.test.ts#styles coverage"
        status: pass
    human_judgment: false
  - id: D5
    description: "The explorer toolbar is 32 px in a real browser with no draft, a draft held and coverage on, the Diff reason on its segment's line, and under it in a 280 px side dock; the whole plain-page e2e suite passes"
    requirement: DVPOL-05
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/policies-toolbar.spec.ts; pnpm exec playwright test (35 passed, port 3231)"
        status: pass
    human_judgment: false
  - id: D6
    description: "How the shade, the hatch and the swatch look to a person in both themes and under forced colours"
    verification: []
    human_judgment: true
    rationale: "Contrast ratios and class names are asserted; whether the 6% shade and the 1px hatch read at a glance is Phase 128's visual check"

duration: 28min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 23: Coverage in the dock Summary

**The Policies tab's Coverage toggle shades the nodes recorded decisions reached and hatches the rest, each row with its words, under a coverage row with source, guarded reset, summary and bound and drops lines; the Roles tab lists what was never asked this session; and a real browser holds the explorer toolbar to one 32 px line.**

## Performance

- **Duration:** 28 min
- **Started:** 2026-12-09T04:12:00Z
- **Completed:** 2026-12-09T04:41:00Z
- **Tasks:** 3
- **Files modified:** 17 (6 created)

## Accomplishments

- `state/CoverageView.ts`: `coverageOverlay` maps every node path of the drawn tree to a mark (`reached`, the `×n` count, its words), with no mark for a node the bound left untracked; `coverageRow` lays out the source segment, the reset (button or inline confirmation), the summary and the bound and drops lines; `neverAskedView` lays out the Roles section. It imports neither React nor Effect UI and walks no policy beyond `inspect` and `flattenTree`.
- `PolicyTree` takes an optional `coverage` prop and stays `showStatus={false}`: a marked row gets `.qd-cov--reached` or `.qd-cov--unreached`, an `aria-hidden` swatch, the muted `×n` and a visually hidden description. With the toggle off nothing renders.
- `PolicyExplorer`: the `Coverage` toggle in its own toolbar group between the view and simplify groups (Tree view only), and the coverage row under the toolbar. Reset asks inline, focus on `Keep coverage counts`; keeping returns to `Reset coverage`; confirming announces `Coverage reset.` and focuses the tabpanel.
- `RoleViewer` takes the coverage store and draws `Never asked this session` after the permissions block, including in the no-roles state, with the bound lines.
- `ISLAND_CSS`: `--qd-reached` declared once on the root, the hatch, the swatch and the forced-colors rule; no `Tokens.ts` entry, no inline style.
- `policies-toolbar.spec.ts` on port 3231, and the whole plain-page e2e suite (35 specs) passes.

## Task Commits

1. **Task 1 (tracer): coverage on the tree end to end** - `1f5ae879d` (feat). The tracer's own verify (tests, `tsc -b`, house style) ran green and the end-to-end read of the shaded and hatched rows is in `Coverage.test.ts`; log line: tracer verified end to end, expanding.
2. **Task 2 (tdd): the row, the pins source, reset and the Roles section**
   - RED `a2788abee` (test): `NeverAsked.test.ts` ran and failed on `expected the Never asked section`, five of five, because the Roles tab drew no section. The row tests and the contrast and stylesheet rows already held, because Task 1's tracer had built the row.
   - GREEN `ed8696603` (feat): the section and the store hand-off.
3. **Task 3: the plain page's explorer-toolbar height pin** - `91c86e717` (test)

**Plan metadata:** the commit that carries this file.

## Files Created/Modified

See `key-files`. `packages/devtools/src/model/CoverageText.ts` gained one member (`revisionsBounded`); everything else is the island.

## Decisions Made

See `key-decisions`. Two more: the toggle is panel state and never persisted (as the plan flagged), and the coverage row's reset button is a plain `.qd-button` while the confirmation's `Reset coverage` is `.qd-button--destructive`, the Pins tab's `Clear stored pins` pattern.

## Owner-approved expectation changes

- `examples/plain-page/e2e/isolation.spec.ts` (present at the phase base): the 320 px "nothing but the tablist scrolls sideways" read now also allows `.qd-subtabs`, the Inspector's sub-view tablist, which holds five sub-views and scrolls in its own box. This is the second round's change (5) (2026-12-08), recorded in `125-CONTEXT.md` `<specifics>`; the describe title and the README row say "tablists". Nothing else of an existing expectation changed.
- Plan-directed update of a test written in this phase: none.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] A sentence for the revision bound**
- **Found during:** Task 1 (writing the bound lines), from 125-22's note that the Roles section must say when the bound hides asked leaves.
- **Issue:** `coverageText.bounded(omitted, bound)` words only the per-revision node bound; the 50-revision bound had no sentence, so a leaf asked in a shed revision would read as never asked with nothing said (T-125-67).
- **Fix:** `coverageText.revisionsBounded(omitted, kept)` ("{n} older revision(s) is/are not tracked: coverage keeps the latest {k} revisions."), tested and added to the "no member says unused" scan. Shown in the coverage row and the Roles section when `omittedRevisions > 0`. No public name changed (`CoverageText` is a type, a member was added).
- **Files modified:** `packages/devtools/src/model/CoverageText.ts`, `packages/devtools/test/model/CoverageText.test.ts`
- **Committed in:** `1f5ae879d`

### Plan text that did not hold

**2. Signatures.** The plan names `coverageOverlay(coverage, policy, source)` and `coverageRow(coverage, source, confirming)`. The reading already carries its source, so `coverageOverlay(coverage, policy)` and `coverageRow(coverage, policy, drops, confirming)` (the row needs the shown policy to find its revision, and the drop total for its line).

**3. Contrast value.** UI-SPEC and the plan record `text` on `reached` in the light theme as 15.10. A browser's `color-mix` keeps fractional channels, and read that way the ratio is 15.106, which is 15.11 to two decimals (the dark `text` 12.89 and both `muted` rows 5.12 and 6.55 agree). `theme.contrast.test.ts` pins 15.11 and says why; the threshold of 4.5 is unaffected. UI-SPEC's table was not edited.

**4. Reset with nothing to reset.** `Reset coverage` is absent while the recorded window has counted nothing (there is nothing to discard and no start for the confirmation's sentence), as well as under the Pins source.

### Auth gates

None.

---

**Total deviations:** 1 auto-fixed (Rule 2), 3 plan-text notes. **Impact:** none on the contract; the added sentence closes a silent-understatement path.

## Issues Encountered

- The first full plain-page e2e run failed `isolation.spec.ts` (320 px, Inspector): `div.qd-subtabs 298 > 280`. That is the sub-view tablist scrolling as UI-SPEC and approved change (5) say; the spec's allowance was updated (see above) and the rerun passed 35 of 35.
- Carry note 35 (plan 08 changed the tab-count specs to nine without running them): both pass as nine tabs, axe clean on all nine in both schemes, including the new Roles section.

## Known Stubs

None. No WINDOWS.md entry added.

## Threat Flags

None. T-125-67: the summary says `this session` and `since {start}`, the bound lines and the drops line show when they apply, and the new revisions sentence closes the one gap found. T-125-68: classes and the root custom property only; `PolicyTree` has no `cssText` or style-attribute write (grep prints nothing), and a test asserts no coverage property in a row's `style`. No package was installed.

## Next Phase Readiness

For 125-24 onward and for plan 32 (spec rewrite):

- `RoleViewer` now requires a `coverage: ReadableStore<Coverage>` prop (the Shell passes `model.coverage`).
- Coverage-on is `PolicyExplorer` state (off on every return to the tab). The model's coverage source is put back to `Recorded` when the toggle goes off and when the explorer unmounts, because the Roles section reads whatever source the model holds.
- `test/support/coverageFixtures.ts`: `editorOrAdmin` (anyOf: an allOf editor branch and an admin leaf), `editorAllowed()`, `allThreeAllowed()`, `wideAllowed()` (a 2,002-node policy that trips the node bound), `editorRole`, `auditorRole`, `policiesOver(records, options, rows)`, `rowsByPath`. A real evaluation is not needed: the fixtures write the traces by hand.
- Test ids: `qadi-coverage-toggle`, `qadi-coverage`, `qadi-coverage-summary`, `qadi-coverage-confirm`, `qadi-coverage-bounded|revisions|drops`, `qadi-never-asked` with `-lead`, `-sentence`, `-permissions`, `-roles` (each with `-heading`) and `-bounded|-revisions`.
- BEH-QD-1016 and BEH-QD-1017 and INV-QD-496 for plan 32, as built: a node past the bound has no mark; the revision of the shown tree is matched by hash, or by value when it has none, so a draft or a preview reads "no decision of this revision"; the Pins source and the Recorded source switch through `model.coverage.setSource`.
- Plan 31 (newsroom e2e) holds the coverage hatch on the Next example; this plan's real-browser check is the plain page's toolbar height only. `examples/plain-page/README.md` has no row for 124's `toolbar.spec.ts` (not added here).
- The plain-page e2e passes whole on 3231 (35 specs); the server was stopped.

## Self-Check: PASSED

- Created files exist: `CoverageView.ts`, `CoverageView.test.ts`, `Coverage.test.ts`, `NeverAsked.test.ts`, `coverageFixtures.ts`, `policies-toolbar.spec.ts`.
- Commits `1f5ae879d`, `a2788abee`, `ed8696603`, `91c86e717` are ancestors of HEAD; `git rev-list --count` from the plan's recorded base reads 4.
- `pnpm vitest run --project devtools-ui` 1,614 passed; `--project devtools` 2,810 passed (2 skipped as before); `tsc -b packages/devtools-ui` and `tsc -p tsconfig.test.json --noEmit` clean; `check-house-style` clean; `spec:api` and `spec:gates` pass; plain-page `typecheck`, `build` and the whole `playwright test` (35 passed).
- Acceptance greps: `color-mix(in srgb, var(--qd-text) 6%, var(--qd-surface))` prints one line; `cssText|setAttribute("style"` in `PolicyTree.tsx` prints nothing; the spec contains `ONE_LINE = 32`, `.qd-explorer-toolbar` and `Needs a draft or a second revision.`

---
*Phase: QD-125-policy-work*
*Completed: 2026-12-09*
