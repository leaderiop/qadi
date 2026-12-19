---
phase: QD-128-verification
plan: 27
subsystem: devtools
tags: [devtools, devtools-ui, fix-wave, ui-review, forced-colours, a11y, performance, benchmark, e2e]
status: complete
requires:
  - phase: QD-128-verification
    provides: "128-UI-REVIEW.md and 128-ui-ledger.md (plan 26), the journeys and judges (plans 06 to 22), the benchmark harness and ADR-QD-251/252/253 (plans 23 to 25)"
provides:
  - "Every BLOCKER and WARNING of the UI ledger fixed with a test; every minor fixed or recorded; no journey excuse or LeftOut left"
  - "The four per-update walks over every held entry removed, each with a test, and a measured benchmark run after them"
  - "128-UI-REVIEW.md's closing table and 128-27-files.txt"
affects: [128-28, 128-29, 128-35, 128-40]
tech-stack:
  added: []
  patterns:
    - "A per-entry derived string (search text, entry key) built once per immutable entry, in a module-scope const WeakMap"
    - "A chunked run held by the page's animation frames (support/Frames.ts holdFrames) so a Stop is reached deterministically"
key-files:
  created:
    - .planning/phases/QD-128-verification/128-27-SUMMARY.md
    - .planning/phases/QD-128-verification/128-27-files.txt
    - .planning/phases/QD-128-verification/128-27-base.sha
    - examples/plain-page/e2e/support/Frames.ts
  modified:
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools/src/model/DockText.ts
    - packages/devtools-ui/src/state/ChangesSession.ts
    - packages/devtools/src/model/Filters.ts
    - packages/devtools/src/model/Timeline.ts
    - packages/devtools/src/model/DockSession.ts
    - packages/devtools/src/model/PairIndex.ts
    - packages/devtools/src/model/TimelineStore.ts
    - packages/devtools-ui/src/state/Grid.ts
    - examples/plain-page/e2e/journeys/policies.spec.ts
    - examples/plain-page/e2e/journeys/forced-colours.spec.ts
    - spec/decisions/251-verifying-the-devtools-keyboard-journeys-in-two-builds-axe-in-every-root-and-a-pre-registered-large-feed-benchmark.md
    - spec/decisions/252-the-docks-heap-is-flat-at-capacity-a-pre-registered-leak-measure.md
    - spec/decisions/253-the-docks-live-set-is-flat-at-capacity-the-last-leak-measure.md
    - .planning/phases/QD-128-verification/128-ui-ledger.md
    - .planning/phases/QD-128-verification/128-UI-REVIEW.md
key-decisions:
  - "L-120 moved the scroller to .qd-panel instead of moving the toolbar and strip out of .qd-dock-body, because pre-phase pins name .qd-dock-body > .qd-toolbar and > .qd-strip"
  - "L-121 keeps owner approval 7's tracks but floors the policy track by its header (minmax(auto, 0.6fr) with the header cell min-width: max-content), because minmax(0, 0.6fr) cut POLICY at 720 px and broke BEH-QD-1078 R6"
  - "L-122 (owner approval 9) covers every dock button label: the renderer's literal button words (Run, What if, Pairs, the clocks, Simplify, Cancel, Apply, Load, Invalidate all, Only what changed) moved into dockText too"
  - "The Changes tab's drop stamps are keyed by the entry's record object, so a merged outcome keeps its decision's stamp and a record that left and returned is stamped afresh, with no entry key per held entry"
  - "Visual-only minors the example pages cannot produce (L-19, L-45, L-46, L-47, L-79) are recorded with the tests that hold each rule, not fixed by fixture changes made only for a visual read"
patterns-established:
  - "A run held by animation frames in an e2e: holdFrames before the press, release after the Stop is judged"
requirements-completed: []
duration: 147min
completed: 2026-12-15
plan_head_before: 98a22a2cd389c4d1f28bb3fed23cc71a4f71e4df
plan_head_after: d3289a86b729f73c170ef66545156bd27ddfcb50
actuals:
  tokens: 208660
  tasks: 3
  commits: 37
---

# Phase 128 Plan 27: The review's fix wave Summary

**Every BLOCKER and WARNING of the UI ledger fixed with a test (forced-colours labels, one scroller, focus and announcements, sentence-case button words from `dockText`, the Log's tracks), the minors fixed or recorded, the journeys left with no excuse, and the four per-update walks removed so F4's throttled frame p95 went from 66.7 ms to 16.8 to 33.3 ms.**

The orchestrator split the plan into four sequential parts (A styles and layout, B focus/ARIA/words, C test determinism, D
performance and the close). Parts A to C kept their own records (`fix27-A.md` to `fix27-C.md` in the kit); this summary is
written from all four. Base `98a22a2cd`, 37 commits to `d3289a86b` (two of them, `d05deb4c0` and `d6ad816e7`, are the
orchestrator's owner-approval notes).

## Ledger rows: final states

| row | sev | outcome | commit | test that failed before the fix |
|-----|-----|---------|--------|---------------------------------|
| L-119 | BLOCKER | fixed: `forced-color-adjust: none` on a pressed button; BEH-QD-1076 Table A amended | `e6abfdf8c` | `ForcedColours.test.ts` Table A (3 failed); J-FC `expectPressedLegible` read 1.32:1 before, at least 3:1 after |
| L-120 | WARNING | fixed: `.qd-panel` is the one scroller under a fixed toolbar and strip | `2cb659455` | `Reflow.test.ts` "only the panel scrolls" |
| L-113, L-100, L-101, L-102, L-111 | WARNING | fixed: end-of-content room, Inspector boxes bounded, scroll-padding on every scroller; every RING_CUT and SUB_PANEL excuse removed | `2cb659455` | `Reflow.test.ts` cases; the removed excuses |
| L-103 | WARNING | fixed: the Policy JSON box scrolls into view on focus | `cf4969bb4` | `PolicyRail.test.ts` (scrollIntoView spy) |
| L-07, L-10, L-13, L-16, L-123 | WARNING/minor | fixed: hover states, rail accent, tabular counts, 24 px chip target, MS and PAIR apart | `97e3bcb25` | `UiReviewFixes.test.ts` |
| L-107 | WARNING | fixed: `aria-pressed` on role chips | `2501000ee` | `Panels.test.ts` |
| L-99, L-110 | WARNING | fixed: Clear filters and Remove {chip} focus the emptied input | `b5e469476` | `Log.test.ts`, `Simulator.test.ts` |
| L-104, L-105 | WARNING | fixed: a summary in the 250 ms beat follows the action; a run ending after focus left moves no focus | `39e93d7c1` | `Announcer.test.ts`, `DiffPanel.test.ts`, `ReplaySection.test.ts` |
| L-108, L-109 | WARNING | fixed: a Simulator run is announced; the failed-simulation group is a defect's (UI-SPEC row) | `70f3d0ee5`, `4d1689fa8` | `Simulator.test.ts` |
| L-115 | WARNING | fixed: Show decision anchors the grid on its row | `b84aef15e` | `Guards.test.ts` |
| L-118 | WARNING | fixed: the Sandbox decide segment scrolls its button into view (seventh `scrollIntoView`, AGENTS.md §13) | `00900f7dc` | `SandboxPanel.test.ts` |
| L-114 | spec row | fixed: production holds a matrix and who-can run by its frames and presses Stop | `b7860e3d3` | the production J-ACCESS had no stop to reach |
| L-26 | WARNING | fixed `d7b886588` (128-12), confirmed in part C | `d7b886588` | — |
| L-08 | WARNING | fixed: the absent dot fills `var(--qd-muted)` | `fb1d774f6` | `ShellStyles.test.ts:140` (updated pin, 3 failed before with the Log one) |
| L-121 | WARNING | fixed: verdict 88 px, id `minmax(0, 1fr)`, policy `minmax(auto, 0.6fr)` floored by its header, overrides in step | `fb1d774f6`, `94e3e36cd` | `LogColumns.test.ts`; W-LOG failed at 720 px (POLICY 43 px in 39) until the floor |
| L-122 | WARNING | fixed: every dock button label sentence case, its words in `dockText` | `6a012f36a` | `DockText.test.ts` "every dock button word is sentence case" |
| L-95 | spec row | fixed: J-FC reads the trace chip's copy button frame (1px CanvasText) in development | `43f2d30d3` | — (a journey check of a state no journey read) |
| L-59, L-77 | WARNING/minor | recorded (part B): contract-mandated, and a pre-phase pin | `c4156733b`, `4d1689fa8` | — |
| L-15, L-62, L-124 | minor | recorded (part A) | `8d1657d3f` | — |
| L-29, L-30 | minor | recorded (part C) | `39a5fb757` | — |
| L-19, L-45, L-46, L-47, L-79 | minor | recorded (part D): visual reads the example pages cannot produce; each names the test that holds the rule | `d3289a86b` | — |
| L-34, L-96 (website half) | spec row | open: the website pages, owned by plans 128-28 and 128-29 | — | — |

Ledger counts: 89 fixed, 31 recorded, 2 resolved, 2 open, 124 rows. No BLOCKER or WARNING is open.
`grep -E "\| *(BLOCKER|WARNING) *\|.*\| *open *\|" 128-ui-ledger.md` prints nothing.

## Part D: performance

The run 2 profile in ADR-QD-251 named four walks over every held entry on every update. Each was removed with a test that
failed first:

| walk (profile share) | fix | commit | test that failed before |
|----------------------|-----|--------|-------------------------|
| `ChangesSession.ts` `stampAll` (about 13%) | stamps keyed by the entry's record, each timeline snapshot walked once, a record no timeline holds dropped by the walk's mark; no key string, no set | `562b3eeb7` | `ChangesSession.test.ts`: an arrival read held ids 8 times, now 0 |
| `setTimeline` and the filter's per-entry text (about 11%) | unfiltered rows are the store's paired rows as they are; `searchTextOf` and `entryKey` built once per entry (module-scope const WeakMap) | `38fcaa24f` | `DockSession.test.ts` (rows not the paired array; 4 id reads), `Timeline.test.ts` (1 read) |
| record pairing (about 7%) | `pairedRowsAfter` reuses each row whose family the fold did not touch; a pause's end rebuilds all | `af1f5f04f` | `TimelineStore.test.ts`: an untouched row was a new object |
| the grid's focus fallback set (about 3%) | a surviving focus is found by index before any set is built | `ad248b9b7` | `Grid.test.ts`: the whole list was iterated |

### The three bench runs

`pnpm --filter @qadi/example-plain-page bench < /dev/null`, three repeats on `43f2d30d3`, every printed line in ADR-QD-251's run 3
(F6's in ADR-QD-252, F7's in ADR-QD-253). Each repeat exits 1 because F3 still misses, as every earlier run did. No bound changed.

| repeat | wall | 1-min load over the repeat (at `capacity_sampled_rate_500`) | F1 frame p95 rate_50 / rate_500 | F2 | F3 | F4 frame p95 / keypress p95 | F5 presses (frame p95 record) | F6 | F7 |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 259 s | 3.24 to 4.41 (3.67) | 16.7 / 16.7 PASS | 288 ms PASS | 1.572 MISS | 16.8 / 37.0 ms PASS | 60/60 PASS (33.4) | 1.012 PASS | 1.024 PASS |
| 2 | 260 s | 2.49 to 3.56 (3.56) | 16.7 / 16.8 PASS | 278 ms PASS | 1.567 MISS | 33.3 / 36.7 ms PASS | 60/60 PASS (33.4) | 1.012 PASS | 1.027 PASS |
| 3 | 259 s | 2.33 to 4.81 (2.85) | 16.8 / 16.7 PASS | 281 ms PASS | 1.569 MISS | 33.2 / 36.4 ms PASS | 60/60 PASS (33.4) | 1.015 PASS | 0.976 PASS |

Against run 2 (before the walks were removed): F4 frame p95 was 50.1, 66.7 and 66.7 ms (bound 66.8), F5's frame record 99.9 to
116.7 ms, F6 1.13, 0.98 and 1.14 (a miss in two of three). F3 stays ADR-QD-251's known gap (the held log, not a leak).

## The three examples' suites (after the last code commit)

| example | command | result | wall | 1-min load |
|---------|---------|--------|------|-----------|
| plain page | `pnpm --filter @qadi/example-plain-page check` | 144 passed | 152 s | 3.60 to 6.08 |
| Effect UI newsroom | `pnpm build:e2e && pnpm build:dev && node scripts/e2e.mjs` | 79 passed | 162 s with builds | 6.08 to 41.68 |
| Next newsroom | throwaway `playwright.3299.config.ts` (3299/3298, `--hostname`), deleted in the same command | 50 passed (41 chromium, 9 development) | 35 s with build | 41.68 to 33.89 |

Part C's three plain-page runs in a row: 144 passed each, 155, 148 and 162 s. An earlier part D run (before `94e3e36cd`) failed
W-LOG in both builds at 720 px, which the policy floor fixed; W-LOG, J-FC and J-LENS were re-run and passed before the run above.

## Owner-approved expectation changes

- (2026-12-14, item 1): `dockText.diff.unavailable.full` and its pin `DockText.test.ts:115` removed (part B).
- (2026-12-15, item 7): `LogColumns.test.ts:171-178`. The policy track's string reads `minmax(auto, 0.6fr)`, not the approved
  `minmax(0, 0.6fr)`: see the deviation below.
- (2026-12-15, item 8): `ShellStyles.test.ts:140`.
- (2026-12-15, item 9): the pins that name the dock's buttons: `Log.test.ts`, `ChangesPanel.test.ts`, `ported/Dock.test.ts`,
  `ported/Lifetimes.test.ts`, `ported/PolicyExplorer.test.ts`, `ported/Simulator.test.ts`, `InspectorViews.test.ts`,
  `RemediesAbsent.test.ts`, `Simulator.test.ts`, `Guards.test.ts`, `state/AccessView.test.ts` (`No role`), `DockText.test.ts`, and the
  plain page's journeys `simulator`, `guards`, `policies`, `inspector`, `access` and `policies-toolbar.spec.ts`. The Effect UI and
  Next e2e named none of these buttons.
- Plan-directed update of a test written in this phase: J-GUARDS' opposite pin on Show decision (plan 128-11, part B).

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Owner approval 7's policy track cut its header at 720 px**
- **Found during:** part D, the plain page's check
- **Issue:** with `minmax(0, 0.6fr)` W-LOG (BEH-QD-1078 R6) failed in both builds: `POLICY` needs 43 px and the share gave 39.
- **Fix:** the track is `minmax(auto, 0.6fr)`, and only the header cell raises the `auto` floor (`min-width: max-content`), so a long
  policy name never widens it. The approved weights and fixed tracks are unchanged. The owner should know the pinned string differs
  from the approval's text by that floor.
- **Files modified:** `Stylesheet.ts`, `LogColumns.test.ts`, `128-UI-SPEC.md`
- **Commit:** `94e3e36cd`

**2. [Rule 2 - Scope of approval 9] The renderer's own button literals**
- `Run`, `What if`, `Pairs`, the two clocks, `Only what changed`, `Simplify`, `Cancel`, `Apply`, `Load` and `Invalidate all` were
  lowercase literals in `src/dock/`; approval 9 asks every dock button label sentence case with its words in `dockText`, so they moved
  into new `dockText` groups (`simulator`, `explorer`, `guards`). `spec/behaviors/36-devtools-island.md` Rev 1.21 names them so.

**3. Parts A to C** (from their records): L-120 moved the scroller rather than the elements (pre-phase pins on `.qd-dock-body > …`);
L-105's rule also lets a run move focus while focus is still where the press left it; L-108's `simulation` member is optional;
L-114 holds runs by frames rather than a larger candidate set; part B touched 15 source files past the eight-file split, which the
four-part split stands in for.

## Known Stubs

None.

## Threat Flags

None: no new endpoint, decode site, storage key or import condition. Two module-scope `const` WeakMaps (`Filters.ts`,
`Timeline.ts`) hold derived strings per entry; `MODULE_STATE_BUDGET` counts only `let`/`var`, and AGENTS.md §6 names a const WeakMap
as the allowed form.

## Notes for later plans

- axe reports no node below the viewport: it returns no result for it at all. The journeys bring content into view by their steps,
  and the in-view rule only decides what a scroller hides inside the viewport (`support/Axe.ts`'s IN_VIEW comment). A node a journey
  never scrolls to is not scanned.
- L-34 and L-96's website half are plans 128-28 and 128-29's.
- `holdFrames` (`examples/plain-page/e2e/support/Frames.ts`) now holds the matrix, who-can, diff and replay Stops; J-POLICIES'
  `Stop replay` is deterministic too.
- CCR ids: 611 (A), 612 (B), 613 (C), 615 (D). `next-id.mjs` returned 615, so 614 is held by another worktree.
- Spec revisions: `36-devtools-island.md` 1.21, `spec/README.md` 1.702, ADR-QD-251 1.6, ADR-QD-252 1.3, ADR-QD-253 1.2.
- Checks after the last code commit: `pnpm typecheck` 0, `pnpm test:tstyche` 0 (1589 assertions, 6 skipped), house style clean (1348
  files), `vitest --project devtools-ui --project devtools` 5878 passed / 3 skipped (375 files), `spec-revise --check` ok,
  `check-dod-table` 34 steps, `verify-traceability --strict` PASS 21 / FAIL 0.

## Part E: the second review pass's findings (added after the second UI pass, 2026-12-15)

Base `9c3fb0184` (the second pass, 17/24). Eleven commits, `7c09a58e9` to `6f97dd3d1`; CCR-QD-616; `36-devtools-island.md` Rev 1.22,
`spec/README.md` Rev 1.703, AGENTS.md §13 (the eighth `scrollIntoView` call). Each finding is a ledger row (L-125 to L-139) with its
severity and screenshot; the record is `/private/tmp/claude-502/qadi-v116-kit/p128x/fix27-E.md`.

| finding | row | outcome | commit | the test that failed first |
|---------|-----|---------|--------|----------------------------|
| NEW-08 WARNING side-dock separator over the content | L-125 | fixed: ring inset `-2px`; the dock pads its start 4 px, so the content starts at the 12 px box's edge (a 12 px gutter cut W-280's matrix cell) | `7c09a58e9`, `6f97dd3d1` | `UiReviewFixes.test.ts`; W-280 in both builds |
| L-122 reopened WARNING `highlight 2`, `typed subjects`, `directory subjects` | L-122 | fixed: `dockText.guards.highlight(n)`, `highlightNone`; `Typed subjects`, `Directory subjects` | `b139d1b23` | `DockText.test.ts`, `GuardsView.test.ts` |
| NEW-09 WARNING sandbox `p` reset | L-126 | fixed: `:where(.qd-sandbox) p`; the reason line is a card line | `7c09a58e9` | `UiReviewFixes.test.ts`, `SandboxSections.test.ts` |
| NEW-10 WARNING Reset sandbox cut under the strip | L-127 | fixed: the heading's row scrolled into view on focus | `008874f82` | `SandboxPanel.test.ts`; J-SANDBOX-DEV reads Reset's top |
| NEW-11 WARNING `⇅ continues` into the id | L-128 | fixed: row gap `--qd-space-sm` | `7c09a58e9` | `UiReviewFixes.test.ts` |
| NEW-12 WARNING `code` smaller | L-129 | fixed: `code { font: inherit; }` | `7c09a58e9` | `UiReviewFixes.test.ts` |
| NEW-13 WARNING Simulator prose in label style | L-130 | fixed: `.qd-muted` body text | `9ef4a402a` | `Simulator.test.ts` |
| NEW-14 WARNING id input out of column | L-131 | fixed: `qd-sim-label` on the id label | `9ef4a402a` | `Simulator.test.ts` |
| NEW-15 WARNING three `docReview` rows | L-132 | fixed: a repeated label's row names `#hash` | `34b009ce0` | `Words.test.ts`, `DiffPanel.test.ts` |
| NEW-16 WARNING `5042` vs `5,042` | L-133 | fixed: `dockText.logCounts` | `a042e3b80` | `LogRow.test.ts` |
| NEW-17 WARNING lens hint over a guard | L-134 | fixed: the legend moves to the page's bottom edge above a bottom dock while the top would cover a box (BEH Rev 1.22) | `de5f98f0d`, `0b176616a` | `Overlay.test.ts`; J-LENS (it covered `widget-action` and `linked-action`) |
| NEW-18 INFO three Inspector action rows | L-135 | recorded: the pre-phase pin `InspectorViews.test.ts:225-226` reads `[data-testid=qadi-inspector] > .qd-sim-row button`; reported to the owner | none | none |
| NEW-19 INFO own permissions in verdict green | L-136 | fixed: plain ink | `4f7a6c2ee` | `RoleViewer.test.ts` |
| NEW-20 INFO empty connected Log silent for 30 s | L-137 | fixed: `Waiting for the first decision.` until Silent (`logBody` unchanged) | `585c508a3` | `Log.test.ts` |
| NEW-21 INFO chip beside its label at 320 | L-138 | fixed: the label takes its own line below 400 px | `7c09a58e9` | `UiReviewFixes.test.ts` |
| NEW-22 INFO toolbar's second row left-aligned | L-139 | fixed: `justify-content: flex-end` | `7c09a58e9` | `UiReviewFixes.test.ts` |

Expectation changes: owner-approved expectation change (2026-12-15, item 9) for `highlight N` in `GuardsView.test.ts:121,128`,
`Guards.test.ts:91,174,202`, the two `QuestionsPanel` characterisations and J-GUARDS, and for `typed subjects`/`directory subjects`
in `DockText.test.ts`; plan-directed update of a test written in this phase for J-POLICIES' declared `docReview` row
(`policies.spec.ts`, created `2664f51cc`). Not changed and reported: `InspectorViews.test.ts:225-226` (NEW-18).

Checks after the last code commit: `pnpm typecheck` 0; `pnpm test:tstyche` 0 (648 tests, 2 skipped); house style clean (1348 files);
`vitest --project devtools --project devtools-ui` 5894 passed / 3 skipped (375 files); plain page `check` 144 passed (wall 213 s,
1-min load 67.5 at start, 26.6 at end); Effect UI newsroom `node scripts/e2e.mjs` 79 passed (wall 154 s, load 28.0 to 16.9);
`spec-revise --check` ok; `check-dod-table` 34 steps; `verify-traceability --strict` PASS 21 / FAIL 0. Not run: the Next example.

## Self-Check: PASSED
