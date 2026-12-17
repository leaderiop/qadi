---
phase: QD-125-policy-work
plan: 20
subsystem: devtools-ui
tags: [devtools-ui, policy-diff, explorer, diff-view, remedies-grant, styles]
status: complete

requires:
  - phase: QD-125-policy-work
    provides: "model.policyDiff, PolicyDiffState, DiffBase, policyDiffText, the Diff explorer view and diffAvailable (plans 14 to 19)"
provides:
  - "The Policies tab's Policy view segment Tree | JSON | Diff, Diff aria-disabled with its reason beside it"
  - "diffView (state/DiffView.ts): the diff session's state as one layout, a pure function"
  - "DiffPanel.tsx: Run the diff, Stop the diff, the focused summary, three lists, both explanations, changed nodes and the always-present limits"
  - "PolicyDiffSession.policies() and policyDiffText.cancelledAnnouncement"
  - ".qd-explorer-group toolbar groups and the .qd-diff styles"
affects: [125-21, 125-23, 125-29, 125-31, 125-32]

requirements-completed: []

actuals:
  tokens: 54800
  tasks: 3
  commits: 3
plan_head_before: 0a36f42653477f074b5cd88e063d1e09d5405e0c
plan_head_after: 27508528ee3639fe59bd560f12f11e204eeb9423

tech-stack:
  added: []
  patterns:
    - "A view that needs a side's own policy reads it from the session (policies()) with the state it describes, so a held result is always drawn against the pair it was measured on"
    - "A run this panel started owns its end: the focus and the announcement are armed by the press and disarmed by the state that ends the run"

key-files:
  created:
    - packages/devtools-ui/src/state/DiffView.ts
    - packages/devtools-ui/src/dock/panels/DiffPanel.tsx
    - packages/devtools-ui/test/state/DiffView.test.ts
    - packages/devtools-ui/test/dock/DiffPanel.test.ts
    - packages/devtools-ui/test/dock/DiffGrant.test.ts
    - packages/devtools-ui/test/support/diffFixtures.ts
  modified:
    - packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/styles/Stylesheet.test.ts
    - packages/devtools-ui/test/ported/PolicyExplorer.test.ts
    - packages/devtools-ui/test/ported/DockScreens.test.ts
    - packages/devtools/src/model/PolicyDiffSession.ts
    - packages/devtools/src/model/PolicyDiffText.ts
    - packages/devtools/test/model/PolicyDiffSession.test.ts
    - packages/devtools/test/model/PolicyDiffText.test.ts
    - spec/overview.md

key-decisions:
  - "The Diff view reads each side's explanation against its own policy, which the session did not expose: PolicyDiffSession gains policies() (loaded and draft of the current target) rather than a field on every state value"
  - "A viewer without the remedies grant is protected twice: diffQuestions never synthesises without it (plan 16), and diffView filters a synthesised subject and the synthesised clause itself, so a result can never show them"
  - "A run this panel started announces its end and moves focus (summary on Done, Run button after Stop); a result the model holds from elsewhere is neither announced nor focused"
  - "The coverage group is left to plan 23: no empty group element is rendered, so the toolbar holds two groups today"

patterns-established:
  - "A narrow-container rule that is not the rail's starts with a non-explorer selector, because PanelStyles.test.ts pins the one line starting `@container (width < 560px) { .qd-explorer`"

coverage:
  - id: D1
    description: "A viewer runs the diff from the Policies tab's segment and reads a widening with the summary focused and both explanations opened as Loaded and Draft columns"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/DiffPanel.test.ts#a draft that lets a pinned subject in: Diff, Run the diff, one widening with the summary focused, and both explanations"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every state renders: Identical, Unavailable (the segment's Diff disabled with its reason), Running and Stop, Cancelled with partial tags, RunFailed, empty lists, eight subjects and more, the revision choice, changed nodes, and a dropped draft returning to Tree with focus on the tabpanel"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/DiffView.test.ts (20 tests) and packages/devtools-ui/test/dock/DiffPanel.test.ts (10 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The limits are always shown with any result, and the remedies grant decides whether a synthesised subject or the synthesised clause may appear (T-125-61, T-125-62)"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/DiffGrant.test.ts (one test per grant state) and DiffView.test.ts#a viewer without the remedies grant is shown no synthesised subject and no synthesised clause"
        status: pass
    human_judgment: false
  - id: D4
    description: "The toolbar groups keep each reason beside its button at every width"
    requirement: DVPOL-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/styles/Stylesheet.test.ts#the Policies toolbar's groups and the Diff view"
        status: pass
    human_judgment: true
    rationale: "Rule text is pinned, but one line at 1280x320 and the stacked reason at 280px are laid out by a real browser; the plain-page height pin in plan 23 reads them"

duration: 22min
completed: 2026-12-09
---

# Phase 125 Plan 20: The Diff view Summary

**The Policies tab's `Tree | JSON | Diff` segment and the Diff view over the policy diff session: Run the diff, a focused summary, widenings with the subjects they reach and both explanations side by side, the limits always shown, and a remedies grant that decides what may be shown.**

## Performance

- **Duration:** 22 min
- **Completed:** 2026-12-09
- **Tasks:** 3 (one tracer, one tdd, one auto)
- **Files modified:** 17 (6 created)

## Accomplishments

- `PolicyExplorer` takes the model: the single flipping Tree/JSON button is the `Policy view` segment (`aria-pressed`), `Diff` `aria-disabled` while `diffAvailable` is false with its short reason in the same `.qd-explorer-group` and its full reason as the button's description and `title`, and the kept `simplify`/`apply` group whose sentence is the one flexible item with its whole text in `title`.
- `state/DiffView.ts` `diffView(state, view, context)`: the base line and the `Compare with` select (only with more than one earlier revision), the plan sentence and questions-source line before the run, `Run the diff` / progress and `Stop the diff`, the cancelled and failed sentences, the summary, the three lists (`partial` tags when cancelled, `None among these questions.` when empty, the allowed-where-loaded-failed line), row cards (lead, incomparable note, affected line with eight names then `and {n} more` and `Show all {total} subjects`, witness, disclosure), the changed-nodes disclosure and the limits panel. Every sentence is `policyDiffText`'s or `dockText.diff`'s.
- `DiffPanel.tsx` paints it. Pressing `Run the diff` arms the focus and the announcement: the summary heading takes focus and the summary is announced when the run completes, `Stop the diff` returns focus to `Run the diff` and announces `Diff cancelled. The lists are partial.`, a failed run announces its sentence. The two explanation columns are `PolicyTree`s with status over each side's own trace.
- A dropped draft while `Diff` is shown returns the view to `Tree` (the model's rule) and the explorer hands focus to the tabpanel when the focused control left with it.
- `.qd-explorer-group`, `.qd-explorer-simplify`, `.qd-explorer-sentence`, the `< 560px` container rule and `.qd-diff` styles, each pinned with `declarationsOf`.

## Task Commits

1. **Task 1: the Diff view end to end (tracer)** - `f77a5231b` (feat)
2. **Task 2: every view state, the limits, the grant shown and refused** - `70501cd33` (test)
3. **Task 3: the toolbar groups and the Diff view's styles** - `27508528e` (feat)

The tracer's `<verify>` was re-run end to end before the expansion tasks: passed (`⚡ Tracer verified end-to-end — expanding`).

## Owner-approved expectation changes

Every pre-phase line this plan changed, under approval item (6) of 125-CONTEXT.md `<specifics>` (the Tree/JSON toggle becomes a `Tree | JSON | Diff` segment). Before, the one button was labelled with the current view and pressing it flipped; now each of the three buttons names the view it shows. A click that meant "show JSON" now presses `JSON`, one that meant "back to the tree" presses `Tree`.

| File | Line (after) | Change |
| ---- | ------------ | ------ |
| `test/ported/PolicyExplorer.test.ts` | 118 (highlights the chosen policy only while no draft covers it) | `"Tree"` to `"JSON"` |
| `test/ported/PolicyExplorer.test.ts` | 213 and 217 (the Tree/JSON button switches the view) | `"Tree"` to `"JSON"`, then `"JSON"` to `"Tree"` |
| `test/ported/PolicyExplorer.test.ts` | 224 and 227 (typing and load redraw the tree) | `"Tree"` to `"JSON"`, then `"JSON"` to `"Tree"` |
| `test/ported/PolicyExplorer.test.ts` | 236 (a paste that does not decode) | `"Tree"` to `"JSON"` |
| `test/ported/DockScreens.test.ts` | 261 and 269 (the explorer keeps a pasted draft, its view and an unloaded edit) | `"Tree"` to `"JSON"`, then `"JSON"` to `"Tree"` |

No test title, assertion or value pin changed. Nothing else pre-phase changed: `test/dock/PanelStyles.test.ts` pins that exactly one line starts `@container (width < 560px) { .qd-explorer`, and the new narrow rules were written to keep it true (see Deviations, 3). No test written earlier in this phase was changed. No e2e locator, gate-14 probe or example named the toggle (searched `examples/`, `scripts/`).

## Decisions Made

See `key-decisions`. In short: the session exposes its two policies (`policies()`); the view filters synthesised subjects without the grant as well as never building them; the panel announces and focuses only the run it started; the coverage group waits for plan 23.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The panel needed each side's own policy, which no state value carried**
- **Found during:** Task 1
- **Issue:** a row holds two outcomes only; `inspect(policy, trace)` needs the policy, the branch label in the lead needs the draft's tree, and the changed-node labels need both. `PolicyDiffSession` kept them private (`targetOf`).
- **Fix:** `PolicyDiffSession.policies()` returns `{ loaded, draft }` for the current target, read with the state (a held result is dropped as soon as the target moves, so the pair always matches). `diffView` takes a third parameter `{ compared, granted }`. One new test in `PolicyDiffSession.test.ts`; the overview row names the member (revision 1.243).
- **Files modified:** `packages/devtools/src/model/PolicyDiffSession.ts`, its test, `spec/overview.md`
- **Commit:** `f77a5231b`

**2. [Rule 2 - Missing critical] The cancelled announcement had no words**
- **Found during:** Task 1
- **Issue:** UI-SPEC's polite-region table says `Diff cancelled. The lists are partial.` and `policyDiffText` had no such member; "every word comes from `policyDiffText`".
- **Fix:** `policyDiffText.cancelledAnnouncement`, pinned in `PolicyDiffText.test.ts` and in the all-members phrase scan.
- **Commit:** `f77a5231b`

**3. [Rule 3 - Blocking] A pre-phase pin counts the `< 560px` explorer lines**
- **Found during:** Task 3
- **Issue:** `PanelStyles.test.ts` expects exactly one stylesheet line starting `@container (width < 560px) { .qd-explorer`; two new narrow rules for the toolbar groups started with `.qd-explorer-views` and `.qd-explorer-group`, so the test failed. Changing that expectation needs the owner.
- **Fix:** one `@container (width < 560px)` line led by `.qd-diff-compare { flex-wrap: wrap; }`, holding the toolbar's narrow rules after it (with a comment saying why). The expectation is untouched.
- **Commit:** `27508528e`

**4. [Rule 1 - Correctness] Focus on a removed control**
- **Found during:** Task 2
- **Issue:** the explorer's refocus after a dropped draft treated any non-body active element as still focused; a removed (detached) element would have kept the tabpanel unfocused in an engine that does not reset `activeElement`.
- **Fix:** it also refocuses the tabpanel when the active element is no longer connected.
- **Commit:** `70501cd33`

### Deviations of shape

- The plan's order for Task 2 was tests first, then the complete `diffView`. The tracer already needed every state's layout (the layout is one match over the state), so `diffView` and the panel were complete after Task 1 and Task 2 added the tests, which passed without a source change besides deviation 4.
- The toolbar holds two groups, not three: the coverage group is plan 23's, and an empty group element would add a gap. `.qd-explorer-simplify` has `min-width: 28ch` so the group wraps before its sentence is squeezed to nothing; plan 23's one-line height pin in a real browser is the check on that figure.
- `diffFixtures.ts` is new (not in `files_modified`): a test file cannot import another test file without re-running its tests, and two tests share the fixtures.

**Total deviations:** 4 auto-fixed (1 correctness, 1 missing-critical, 2 blocking). **Impact:** two files outside `files_modified` in `@qadi/devtools` and `spec/overview.md`, all additive.

## Notes for later plans

- `PolicyExplorer` props are now `{ model, idBase, announce, focusPanel }` (was `{ session }`); `Shell.tsx` passes them. The view-segment buttons are plain `<button>`s named `Tree`, `JSON`, `Diff`; the Diff reason is `data-testid=qadi-diff-reason` in the same `.qd-explorer-group.qd-explorer-views` as the segment, the simplify sentence `qadi-simplify-effect` carries its text in `title`. Plan 23 adds the coverage group between `.qd-explorer-views` and `.qd-explorer-simplify`, and the plain-page one-line height pin is the real check on `.qd-explorer-simplify`'s `min-width: 28ch` and the narrow rules.
- Test ids: `qadi-diff` (root), `-base`, `-compare` (select), `-identical`, `-plan`, `-source`, `-run`, `-stop`, `-status`, `-summary`, `-widenings|-narrowings|-failures`, `-row`, `-affected`, `-column`, `-nodes`, `-limits`; the segment's `qadi-view-diff`. Shared test helpers: `packages/devtools-ui/test/support/diffFixtures.ts` (`policiesDock`, `holdDraft`, `runDiff`, `button`, `press`, `one`, `loaded`, `widened`, `carol`).
- Plan 29 (replay section): `DiffPanel` ends with the limits `<section>`; the replay section goes after it inside `.qd-diff` (the column already has `--qd-space-lg` between sections). `DiffViewState` (`subjects`, `explanations`, `changedNodes`) is the place for its disclosures; `diffView(state, view, { compared, granted })` takes the policies and the grant, which a replay view also needs. A DOM test that must observe `Running` holds `requestAnimationFrame` (see `holdFrames` in `DiffPanel.test.ts`): the diff's chunk states its count and then waits on the frame; a failed run is a frame that throws.
- `PolicyDiffSession.policies()` and `policyDiffText.cancelledAnnouncement` are new members (no new export name, surface compare unaffected). Overview revision is 1.243.
- Plan 32 (spec): BEH-QD-1009 gains `policies()`; the polite-region copy for a cancelled diff is `policyDiffText.cancelledAnnouncement`.
- A single widening row groups every question that reached one branch: with the remedies grant the row's affected line is `Reaches carol (Simulator) and any subject holding role contractor.`; an in-process dock reads `Granted`, a `url` dock whose remedies route answers 403 reads `NotGranted` (the DiffGrant fixture).
- Phase review: the "Diff" announcement and focus are armed by a press in the panel; a diff run from elsewhere (model call) is neither announced nor focused, by design. The panel's `useMemo` calls `session.policies()` per state change, which re-reads the explorer; cheap, but a very large policy's two `inspect` calls per opened row are not memoised beyond the layout memo.

## Known Stubs

None.

## Threat Flags

None. T-125-61 (synthesised subjects without the grant) is mitigated twice and tested both ways; T-125-62 (limits hidden so an empty list reads as safety) by the limits panel being part of every result layout and tested on an empty result.

## Self-Check: PASSED

- Files exist: `DiffView.ts`, `DiffPanel.tsx`, `DiffView.test.ts`, `DiffPanel.test.ts`, `DiffGrant.test.ts`, `diffFixtures.ts`; commits `f77a5231b`, `70501cd33`, `27508528e` are ancestors of HEAD.
- Acceptance: `/usr/bin/grep -n "qd-explorer-group" packages/devtools-ui/src/styles/Stylesheet.ts` prints lines 288 and 303; `DiffGrant.test.ts` holds one test per grant state; every changed pre-phase line is listed above under approval item (6).
- Plan `<verification>`: `pnpm vitest run --project devtools-ui --maxWorkers=6 packages/devtools-ui/test` (114 files, 1579 tests), `pnpm vitest run --project devtools-ui --project devtools` before the styles commit (all green), `pnpm exec tsc -b packages/devtools-ui`, `pnpm exec tsc -p tsconfig.test.json --noEmit` (0 errors), `node scripts/check-house-style.mjs` (1038 files clean), `pnpm circular`, `pnpm spec:gates`, `pnpm spec:verify`, `node scripts/check-api-surface.mjs` (1262 exports), `node scripts/spec-revise.mjs --check`.
