---
phase: QD-122-dock-island
plan: 26
subsystem: example-nextjs
tags: [react-host, qadi-devtools, shadow-root, e2e, empty-state, keyboard-toggle, leftovers-audit, dvisl-05]

requires:
  - phase: QD-122-dock-island
    provides: "QadiDevtools at @qadi/devtools-ui/react (plan 25), mountDevtools (plan 17), the island's tablist, grid, toolbar Lens and explanation cards (plans 10 to 24)"
provides:
  - "examples/nextjs-newsroom mounts the dock through <QadiDevtools> and holds no spacer"
  - "e2e/dock.ts: the shared shadow-piercing locators and the toggle gesture"
  - "e2e/island.spec.ts: the Refused explanation, the toggle chord by code (page opens and collapses; a text field does not), and no layout push"
  - "lens.spec.ts presses the toolbar Lens and reads boxes in the overlay's own shadow root"
  - "122-ui-leftovers-audit.md: 36 findings of the eight UI reviews, 20 fixed and 16 kept, none open"
affects: [QD-122 plan 27 (the Effect UI example), plan 28 (Chromium focus and axe), plan 30 (the questions spec line), plan 34 (deletes DevtoolsDock)]

key-files:
  created:
    - examples/nextjs-newsroom/e2e/dock.ts
    - examples/nextjs-newsroom/e2e/island.spec.ts
    - .planning/phases/QD-122-dock-island/122-ui-leftovers-audit.md
    - .planning/phases/QD-122-dock-island/122-26-base.sha
  modified:
    - examples/nextjs-newsroom/package.json
    - pnpm-lock.yaml
    - examples/nextjs-newsroom/src/client/Dock.tsx
    - examples/nextjs-newsroom/src/client/DockMount.tsx
    - examples/nextjs-newsroom/test/dock-wiring.test.tsx
    - examples/nextjs-newsroom/e2e/decision-log.spec.ts
    - examples/nextjs-newsroom/e2e/lens.spec.ts
    - examples/nextjs-newsroom/e2e/ssr.spec.ts
    - examples/nextjs-newsroom/README.md
    - packages/devtools-ui/src/styles/Stylesheet.ts

key-decisions:
  - "The e2e opens the dock with the toggle chord and reads the log through the grid's own aria-rowcount, because the island starts collapsed and the grid renders a window of rows, never all of them"
  - "The chord-in-a-text-field case carries a positive control (blur, press again, the dock opens), because a bare 'stays collapsed' assertion also passes before a wrong toggle has rendered"
  - "The leftovers audit counts a review's own 'no action' and 'recommendation, not debt' dispositions as kept with that reason, so every row is fixed or kept"

patterns-established:
  - "A host's e2e reads the island through Playwright's role and CSS engines, which pierce open shadow roots; the few island class names it needs live in one file, e2e/dock.ts"

requirements-completed: []

metrics:
  duration: "about 20 minutes"
  completed: 2026-12-06

actuals:
  tokens: 36000
  tasks: 3
  commits: 4

status: complete
commits: 4
plan_head_before: 0a363d7262f4fc7fa42324d5a341d665c8e51970
plan_head_after: b1ed4f16e277cec1fc2e34b63d6f00d9bbfb638e
---

# Phase QD-122 Plan 26: The React host through `QadiDevtools` and the leftovers audit Summary

**The Next.js newsroom mounts the dock with `<QadiDevtools>` and no spacer, its e2e reads the island through the shadow root and proves the Refused explanation, the toggle chord by code and a page that does not move, and every UI-review finding is fixed or kept.**

`requirements-completed` is empty on purpose: the orchestrator marks DVISL-08, DVISL-05, DVISL-02 and DVISL-06 (the brief said not to run `requirements.mark-complete`).

## What was built

**Task 1 (tracer), `dde65ee56`.** `Dock.tsx` imports `QadiDevtools` from `@qadi/devtools-ui/react` and renders it with the feed's props, `source`, `unknownParents` and `ports`; the `45vh` spacer and its comment are gone. The catalogue is now a module-scope value (`dockCatalogue`), because the model compares its inputs by identity and an inline literal would configure the island on every render. The refused-viewer card stays. `DockMount.tsx`'s two comments name `@qadi/devtools-ui`. `@qadi/devtools-ui` is in `dependencies` at `workspace:*`, and `pnpm-lock.yaml` gained exactly that importer entry (the lockfile diff is three lines, no third-party entry).

`e2e/dock.ts` holds what the specs share: `pill`, `dock` (the `region` named `Qadi devtools`), `grid`, `openDock` (waits for the pill, presses `Alt+Shift+KeyQ`, waits for the region), `renderedRowsFrom` and `filteredRowCount`.

**Task 2, `c8bd8f7c8`.** `island.spec.ts` has the three cases the plan names. `lens.spec.ts` gained two cases that open the dock, press the toolbar `Lens` (`aria-pressed` goes true), find boxes in the overlay's shadow root (`.qd-lens-host [data-qadi-lens]`, `aria-hidden`, non-zero size, none inside the dock's root), and find none after turning it off. `ssr.spec.ts` changed only its one dock assertion.

**Task 3, `11781b9c8` and `b1ed4f16e`.** The audit (below), the README's description of the dock, and one stylesheet fix (deviation 1).

## Owner approval rows: every changed expectation (file, title, old, new)

Row 16 governs all of these. Rows 4, 5 and 14 were met nowhere in the example (no e2e queries a tab, the `React` label or the drops line), so no change sits under them. No expected text changed anywhere.

**Row 16, with row 6 (log rows become grid rows):**

| File | Title | Old | New |
| ---- | ----- | --- | --- |
| `e2e/decision-log.spec.ts` | an Edge-ingested record appears in the dock's Log | waits for `getByTestId("qadi-devtools")`; counts `[data-testid="qadi-log-row"] [data-environment="Edge"]` > 0 | waits for the island's pill, calls the edge route, then opens the dock by the chord; counts `[role="rowgroup"] [role="row"] .qd-col-env .qd-tag` reading `Edge` > 0. The text `Edge` and the `> 0` are kept. |
| `e2e/decision-log.spec.ts` | the dock shows server decisions older than any replay window | counts rendered Server badges >= 40 | opens the dock, presses the `Server` button of the `Environment` group, and reads the grid's `aria-rowcount` less its header row >= 40. The `40` is kept; a virtualized grid renders a window, so rendered rows cannot be counted. |
| `e2e/ssr.spec.ts` | the server feed connects after switching to a subject who may read it | polls `[data-testid="qadi-devtools"] tbody tr` whose text starts `Server`, > 0 | opens the dock, filters to `Server`, reads `aria-rowcount` less the header row, > 0. The `> 0` and the refused-line assertions before it are kept. |
| `test/dock-wiring.test.tsx` | (new) the dock, mounted through QadiDevtools: draws inside an open shadow root and leaves the page's own tree alone | no test mounted the dock; the file's three cases render only `useDevtoolsFeed` and `useDiagnostics` | added; the three existing cases are unchanged. |
| `test/dock-wiring.test.tsx` | (new) the dock's props: is mounted through the island, with no spacer | no such case | added next to the existing source assertion, which is unchanged. |

**Row 16, with row 7 (the lens toggle in the toolbar):**

| File | Title | Old | New |
| ---- | ----- | --- | --- |
| `e2e/lens.spec.ts` | the file's header and one comment in "a point inside that box walks up to the marker" | said the dock's spacer leaves room for the scrolled box | says an open dock covers the bottom of the viewport and the box is scrolled to the top. The assertion (`found` is true) is unchanged. |
| `e2e/lens.spec.ts` | (new) the toolbar Lens draws a box over a guard, in the overlay's own shadow root; turning the Lens off removes the overlay | the four existing cases read the guard's DOM and never pressed a lens control | two added; the four existing cases are unchanged. |

**Row 16, `ssr.spec.ts` where it touches the dock:** the one case above. Its other 31 cases read served HTML or the host's own `data-testid`s and are untouched.

## The leftovers audit

`122-ui-leftovers-audit.md`: 36 rows across the eight reviews (25: 10, 26: 4, 34: 5, 36: 6, 47: 2, 49: 3, 55: 3, 56: 3). **20 fixed, 16 kept, 0 open.** Every `fixed` row names a plan and an island file; the `kept` rows are D-19's two named keeps (49 #2, 56 #1) or the review's own disposition (no action, or a recommendation it called not debt).

**Judgement calls the owner may want to look at.** No row is `open`, but these `kept` rows go beyond D-19's two named keeps, because the closed list does not mention them:

- 25's recommendations: terse `run` and `what if` labels, no progress text while running, an uncapped policy select, no "cancelled" copy. The reviews called them frozen by contract and not debt, and owner rows 2 and 3 keep every expected text.
- 26 #2: an `Activity` hide-then-show rebuilds the island, so tab, filter and scroll reset (placement, size and theme persist; the open state never does).
- 34 #3 and 36's clipped-ring note: browser backstops. This plan's Chromium e2e covers the toggle, overlay and refusal card, and plan 28 (not yet run) is where the ring and axe checks run.

## Verification

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm test:bdd` | 0 |
| `pnpm build`, example `typecheck`, example `test` (7 files, 45 tests) | 0 each |
| example e2e, all 35 specs, on port 3299 (see deviation 2) | 0 (35 passed) |
| `pnpm vitest run --project devtools-ui` after the stylesheet fix (76 files, 1,017 tests) | 0 |

Acceptance criteria: `grep -c 45vh` and `grep -c "@qadi/devtools/react"` on `Dock.tsx` both print 0; `island.spec.ts` has the three cases; the audit grep for an open row finds none; `grep -c DevtoolsDock` on the README prints 0.

## Deviations from Plan

**1. [Rule 1 - Bug] The island's stylesheet still held off-scale spacing.** *Found during:* Task 3. D-19 item 8 (and the 25, 55 recommendations) promise one spacing scale of multiples of 4, but `.qd-sim-row` (margin-bottom 6 px), `.qd-direction` (margin-right 6 px), `.qd-table` cells (3 px padding) and `.qd-chip` (2 px gap) were still raw. Marking the row `fixed` would have been untrue and marking it open would have stopped the plan for a four-value change inside an approved decision. *Fix:* 8 px, 4 px, 4 px and 4 px. No test pins the old values; the devtools-ui project passes. *Files:* `packages/devtools-ui/src/styles/Stylesheet.ts`. *Commit:* `11781b9c8`.

**2. [Rule 3 - Blocking] Port 3211 is held by an `ssh` tunnel on this host, so `pnpm --filter @qadi/example-nextjs check` could not run as written.** Playwright's `webServer` refuses a busy port and `reuseExistingServer` is false. I did not touch the tunnel. The same specs, with `3211` replaced by `3299` in throwaway copies (deleted afterwards, never committed), passed 35 of 35 on a fresh production build; the example's typecheck, unit tests and build were run as `check` runs them. `check`'s `playwright install --with-deps chromium` step was not run (Chromium is already installed). The committed specs and config still say `3211`, so on a host with the port free `check` runs unchanged, but it has not been run end to end here.

**3. [Rule 2 - Missing] `e2e/dock.ts` is a new file the plan's file list does not name.** Three specs need the same four locators and one gesture, and a spec cannot be imported by another without registering its tests twice. Playwright's `testMatch` skips it.

**Total deviations:** 3 (1 bug, 1 blocking, 1 missing-critical). **Impact:** none on scope; deviation 2 leaves one command unproven on this host.

## Known Stubs

None.

## Threat Flags

None new. T-122-60: the refused-viewer e2e proves a viewer without `devtools:read` sees the `Refused` card's title and the server's guard is untouched. T-122-61: the chord typed in a host text field leaves the dock collapsed, with a positive control. T-122-SC: the lockfile gained one line-group, the workspace link for `@qadi/devtools-ui`, and no third-party entry.

## Self-Check: PASSED

- Files exist: `Dock.tsx`, `dock.ts`, `island.spec.ts`, `122-ui-leftovers-audit.md`, `122-26-base.sha`.
- Commits `dde65ee56`, `c8bd8f7c8`, `11781b9c8` and `b1ed4f16e` are ancestors of HEAD.
- `git diff --stat` for `pnpm-lock.yaml` against the plan's base shows only the `@qadi/devtools-ui` importer entry.
