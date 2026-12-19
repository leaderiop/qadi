branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 18
subsystem: devtools-ui
tags: [island, react, renderer, log, grid, roving-focus, follow, anchor, explanation, empty-states]

requires:
  - phase: QD-122-dock-island
    provides: "the verdict (react, plan 16), the React shell and its test helper (plan 17), the grid's pure rules and session (plan 11), declarationsOf (plan 13), the explanation model (plan 04)"
provides:
  - "src/dock/Log.tsx: the log tab: toolbar, a virtualized ARIA grid, the explanation card, the notice above rows and the filtered-empty state"
  - "src/state/LogRow.ts: a row's cells, the pair cue, the verdict tag, the verdict filter options and the log's body (card, filtered-empty or grid with notice), as pure state"
  - "src/state/Grid.ts additions: followOffset, isAtBottom, heldScrollTop, newerThan, tabStopKey, and a key with Alt or Meta held is left to the page"
  - "src/dock/Store.ts: the shared useStore hook and CustomProperties type"
  - "the log's rules in ISLAND_CSS, with the container queries that hide columns"
affects: [QD-122 plans 19 to 24 (they fill the other tabpanels), plan 21 (ports the oldest-first tests under the newest-at-bottom order), plan 28 (Chromium and axe checks), plan 33 (stop cards)]

key-files:
  created:
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/src/dock/Store.ts
    - packages/devtools-ui/src/state/LogRow.ts
    - packages/devtools-ui/test/dock/Log.test.ts
    - packages/devtools-ui/test/state/LogRow.test.ts
    - .planning/phases/QD-122-dock-island/122-18-base.sha
  modified:
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/state/Grid.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/dock/Shell.test.ts
    - packages/devtools-ui/test/state/Grid.test.ts
    - packages/devtools-ui/test/styles/cssRule.ts
    - packages/devtools-ui/test/support/timelines.ts

key-decisions:
  - "The renderer builds the grid session (makeGridSession over model.timeline and a filters store it keeps in step with model.dock), so the roving row, the anchor and the follow state outlive a visit to another tab; the grid unmounts with the Log tab and sits back at its anchored row on return."
  - "Rows are rendered from the model's own paired, filtered rows (dock.rows) at the indices the session's window names; the session's keys give the count, the tab stop and the focus. Nothing is keyed by index but position."
  - "`Jump to latest · {n} new` counts the rows newer than the newest row when the view was anchored (newerThan), shown only while anchored and n is above zero, because the plan's own case anchors on a focused row among 50 and expects 10 new, not the rows below it."
  - "An anchored row holds its place on screen when older rows are evicted: the scroll offset moves by the rows it moved (heldScrollTop), pinned by a test."
  - "The pair cell is aria-hidden and the cue is read once, in a visually hidden span in the first cell (always present), so it is never read twice and survives a hidden column."

patterns-established:
  - "declarationsOf takes `{ container }` beside `{ media }`: an @container rule is pinned the same way an @media one is."

metrics:
  duration: "about one session"
  completed: 2026-12-06

actuals:
  tokens: 19500
  tasks: 2
  commits: 2

status: complete
commits: 2
plan_head_before: 22a028b79d53835281d1a12e70e52067e622da4d
plan_head_after: 08c677a2ab515e4ba2f7d2756670665bfd3aa283
---

# Phase QD-122 Plan 18: The log tab as a virtualized grid Summary

**The Log tab is now a `role="grid"` named `Decisions` that renders exactly the window the grid session answers (20 of 5,000 rows under a 320 px scroller), with one tab stop, keys through the session, follow and anchor with `Jump to latest · {n} new`, today's filters and pause, and the model's explanation in place of an empty log.**

## What changed

- **Grid.** `aria-rowcount` is the header plus the filtered count (5001 for 5,000), the sticky header is a `row` of eight `columnheader`s, each rendered row has `aria-rowindex` from `ariaRowIndex`, `aria-selected` and eight `gridcell`s. Rows are 28 px, absolutely positioned at `--qd-row`, inside a rowgroup whose height is `--qd-rows` rows, both written by React through the CSSOM. The window is the session's, the focused row included.
- **Focus and keys.** The focused row has `tabindex="0"` and every other `-1`; with no focus, the newest row is the stop while following and the first rendered row otherwise (`tabStopKey`). Keys go to `grid.key`; DOM focus follows the focus key once the row is rendered; Enter and a click select the entry in `model.dock` (which selects the Inspector tab) and focus the tabpanel. Alt and Meta chords are not handled, so the toggle chord reaches its listener.
- **Follow and anchor.** Following scrolls to the newest row on every change. Focusing a row or scrolling away anchors; End, Ctrl+End, the control and a scroll to the bottom follow again. The store's `live`/`paused` toggle (today's text, `aria-pressed`) is a separate control, and a test pins that pausing leaves an anchored view as it is.
- **Empty states.** `logBody` decides: no record shows the explanation card (a `region` labelled by its title's id from `sessions.ids`, `explanationText` and `explanationFix`, no live region); records hidden by the filter show `No decision matches this filter.` and `Clear filters`; records under a Refused, Stopped or Reconnecting explanation keep the rows and add a one-line `region` named by the title alone.
- **Toolbar.** `filter` label over `Filter decisions` input (placeholder `subject, action, resource…`), `Environment` and `Verdict` groups of `aria-pressed` buttons (`All` / `Any` and the options, today's words), `live`/`paused`, and `clear view`.
- **Styles.** `LOG_RULES`: column template as the custom property `--qd-cols`, row states in precedence order (zebra, continuation, differs, selected), the three verdict tags, the card and notice, and the two `@container` rules on the dock body (below 560 px `ms` and `evaluation` go, below 400 px `pair` goes).
- **Verification of the tracer** (task 1's gate, plan's "stub what the branch reads"): happy-dom has no layout, so the test defines `clientHeight` as 320 on `HTMLElement.prototype` and restores the original descriptor in `afterEach`; this is the only viewport read the React branch makes (`scrollTop` is read back from happy-dom, which keeps what is written). 20 body rows render (at least 12, at most 100), equal to `end - start` of `gridWindow` for the same inputs. A mutation to `end - start + 1` was seen to fail. Struck branch: no Effect UI file, import or dependency; the VirtualList stub the plan describes for that branch was not needed.

## Text kept from `DecisionLog.tsx` that the UI-SPEC does not state

- The cells' text: the subject, the action, the resource's `id` (or its keys joined with `, ` when it has none), the duration only a decided record has (blank for a failed one, `withheld` for a withheld one), and ` (erased)` after the resource when the record's own `erased` says something was taken out (the `title` it had is dropped: rows carry no title).
- The pair cue `⇅ continued` for the origin of a pair that agrees; the UI-SPEC names only `continues` and `differs`.
- The verdict word `NO DECISION` for an obligation outcome whose decision never arrived, and the filter option `Unknown` for it.
- The segment buttons' words `All` and `Any`, and the verdict options `Allow`, `Deny`, `Error`, `Unknown`.
- The `clear view` button (empties the dock's view only, never a sink's log).
- Clicking a row opens the decision in the Inspector, as today.
- Not kept: the pair cell's partner-navigation button. A button in a cell is a second tab stop, which D-21's one tab stop forbids, and the UI-SPEC makes the cell text only. Owner decision wanted if partner navigation is still wanted (a key on the focused row would fit).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Pure state so the renderer decides nothing**
- **Issue:** a row's cells, the log's body, the follow offset, bottom test, held offset, new-row count and tab stop would otherwise be branches in `src/dock/`.
- **Fix:** `src/state/LogRow.ts` and five functions in `src/state/Grid.ts`, each with tests. `GridKeyEvent` gained optional `altKey` and `metaKey` (plan 17 left Alt and Meta filtering to this plan); the existing key tests are unchanged and pass.
- **Commit:** 406958a41

**2. [Rule 3 - Blocking] A shared hook module and props the shell needed**
- **Issue:** `Log.tsx` needs `useStore`, and `Shell.tsx` imports `Log.tsx`, so the hook cannot live in the shell (a cycle).
- **Fix:** `src/dock/Store.ts`. `Dock` takes the grid session and `ShellIds` carries `logTitle`; the one test that renders `Dock` directly (`Shell.test.ts`, the live-regions case) supplies both. No expectation changed.
- **Commit:** 406958a41

**3. [Rule 3 - Blocking] `declarationsOf` could not read an `@container` rule**
- **Issue:** the plan pins the hiding of columns with `declarationsOf(..., { media })` "on the body's container query"; the helper reads `@media` only, and a media query would size to the viewport, not the dock.
- **Fix:** an additive `container` option (test helper, no behaviour of an existing case changed). The rules are `@container (width < 560px)` and `(width < 400px)`.
- **Commit:** 406958a41

**4. [Rule 1 - Process] No RED commit for Task 2**
- **Issue:** the tracer commit already carried the toolbar, follow and anchor and empty states (the tracer renders the whole tab, and a grid-only slice would have been rewritten), so the Task 2 behaviour tests were written against working code. Their power was checked by planted mutations: dropping `heldScrollTop` fails the eviction case, dropping the `moved` flag fails the tracer's ArrowDown case, and a changed window length fails the 5,000-row case.
- **Commit:** 08c677a2a

### Interpretations recorded

- **Jump control placement.** The UI-SPEC lists it in the toolbar and also places it at the grid's bottom-right inset 16 px; it is the latter (an absolutely positioned button over the grid, outside the scroller), and appears only while anchored with newer rows.
- **Zebra** tints the second row, fourth and so on (odd indices, 1-based even), by the row's position in the filtered list.
- **Middle-ellipsis on the evaluation id** is an end ellipsis: CSS has no middle one, and the UI-SPEC does not ask for a script. Plan 28's check decides if it matters.
- **Eviction and DOM focus.** The roving `tabindex` moves to the surviving neighbour (tested). Whether the browser also keeps DOM focus on a removed focused row is browser-dependent and not asserted here; plan 28's Chromium run should check it.
- **A `ResizeObserver`** reports the scroller's size so a resized dock re-windows; happy-dom never fires it, so the tests report size through the mount.
- **Stop cards are not here.** A Stopped explanation renders its title, body and fix; the `Restart timeline` button and the collapsed reason block belong to plan 33.
- **Test warnings.** `Log.test.ts` prints React's "not wrapped in act" notice for some cases (an update reaches the open log after its `inAct` step has returned, most likely one of the model's derived stores, which publish from the model's own fibers). Plan 17's `Shell.test.ts` prints none. No assertion depends on it and every case settles through `inAct`; the cause was not isolated.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (431 files, 10,315 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm lint`, `pnpm exec tsc -b packages/devtools-ui` | 0 each |

Acceptance: exactly one of `Log.ts` and `Log.tsx` exists (`Log.tsx`); `aria-rowcount`/`ariaRowCount` appear in it; `No decisions to show` appears in neither; the tracer asserts at least 12 body rows under the 320 px stub; `git diff <base> -- pnpm-lock.yaml` is empty.

## Known Stubs

None added. `.planning/WINDOWS.md` entry 2 (the tabpanel is an empty frame for every tab) stays open: the Log tab is filled, the Inspector, Policies, Roles, Services, Simulator and Guards panels are not (plans 19, 20, 33 and the ones after). Entry 1 (the strip's wiring inputs) is unchanged.

## Threat Flags

None new. T-122-45: cells are text nodes; a test renders a record whose resource is `<img src=x onerror="alert(1)">` and asserts the text, no child element and no `img` in the root. T-122-46: the window is bounded by `gridWindow` (20 rows of 5,000, test, and never above 100), and records reach the grid through the model's own batching. T-122-SC: no package installed; the lockfile diff against the base is empty.

## Self-Check: PASSED

- Files: `src/dock/Log.tsx`, `src/dock/Store.ts`, `src/state/LogRow.ts`, `test/dock/Log.test.ts`, `test/state/LogRow.test.ts` and `122-18-base.sha` exist; `src/dock/Log.ts` does not (struck branch).
- Commits `406958a41` and `08c677a2a` are ancestors of HEAD.
