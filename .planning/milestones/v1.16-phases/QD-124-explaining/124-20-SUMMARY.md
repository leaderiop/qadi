---
phase: QD-124-explaining
plan: 20
subsystem: devtools-ui
tags: [devtools, changes-tab, timeline-diff, a11y]
requires:
  - phase: QD-124-explaining
    provides: "timelineDiff, timelineDiffText, dropsBetween (plans 06, 11); PointsSession and the m and c keys (plan 19)"
provides:
  - "TabId gains changes (third); the tablist is Log, Inspector, Changes, Policies, Roles, Services, Simulator, Guards"
  - "ChangesSession: the diff of the two points, the drop stamps, compare and clear"
  - "ChangesPanel: the empty and marked cards, the diff, scope block, one card per changed question, both explanations side by side"
  - "PolicyTree flippedPath: the flipped node's tint and word in both trees"
affects: [124-23 examples, 124-25 records, 124-28 Chromium check]
tech-stack:
  added: []
  patterns: ["a per-mount session over a narrow model type (ChangesModel) so a test scripts the ledger without a whole model"]
key-files:
  created:
    - packages/devtools-ui/src/state/ChangesSession.ts
    - packages/devtools-ui/src/dock/panels/ChangesPanel.tsx
    - packages/devtools-ui/test/state/ChangesSession.test.ts
    - packages/devtools-ui/test/dock/ChangesPanel.test.ts
  modified:
    - packages/devtools/src/model/DockSession.ts
    - packages/devtools-ui/src/state/Tabs.ts
    - packages/devtools-ui/src/state/PointsSession.ts
    - packages/devtools-ui/src/state/StopCard.ts
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/dock/panels/PolicyTree.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/support/denials.ts
key-decisions:
  - "The c key and the Compare button follow one rule in PointsSession.compare: c on point A refuses with the button's reason and the sentence is announced"
  - "Compare goes through ChangesSession.compare, which sets B, switches to Changes and answers the announcement; Log forwards it and asks for the tabpanel's focus"
  - "A drop stamp is the ledger total read when the dock first holds an entry; an entry held at session start is stamped AtLeast; stamps are pruned to the timeline's entries"
  - "The Changes tab draws the timeline's stop card, as the Inspector does (StopCard row)"
  - "The change line and the Open A/B actions read by point (A then B), the diff's own earlier and later are mapped by atPoints"
requirements-completed: []
duration: 40min
completed: 2026-12-08
status: complete
commits: 4
plan_head_before: f8778634b44ecc31e58c39feb3f1418d93bde64d
plan_head_after: 0baeed3039a9a2fbe6b98a8d02cc5d8c9cd7e7bd
actuals:
  tokens: 26100
  tasks: 3
  commits: 4
---

# Phase 124 Plan 20: The Changes tab Summary

**Two marked log points open an eighth Changes tab that lists the questions whose decision changed, states what the comparison covers (including an honest dropped-records line), and shows both explanations side by side with the flipped node marked in each tree.**

## Accomplishments

- `TabId`, `TAB_ORDER`, `TAB_LABELS`, `tabCount` (now `{ logRows, changed }`) and the stop-card row carry `changes`, third; Home and End keep Log and Guards.
- `ChangesSession` (state, no framework) holds one `ChangesView`: a card (no comparison, point A marked, a point that left the log, the same row) or a `Diff`. Every sentence is `timelineDiffText`'s; the diff is `timelineDiff`'s; `dropped` is `dropsBetween` of the stamps the dock took when it first held each point's entry.
- `ChangesPanel` paints the empty cards, then the summary, `Clear points`, the `what this covers` block (the dropped line in warn ink), a `<ul>` of cards with the question line, `A verdict -> B verdict` and the kind, `Show both explanations` (`aria-expanded`, `aria-controls`), `Open A in inspector` and `Open B in inspector`. Expanded: the flipped or policy-changed line, then `At A` and `At B` trees (`PolicyTree` with status), two columns, stacked below a 560px container.
- The flipped node takes `--qd-warn-tint` and the word `flipped` in both trees (`PolicyTree flippedPath`).
- `c` and `Compare with A` switch to Changes, announce the summary or the card's title and focus the tabpanel. `Clear points` clears, announces `Point A cleared.` and focuses the tabpanel. A test pins the timeline snapshot identity across mark, compare, expand and clear (T-124-44).

## Task Commits

1. Task 1 (tracer): `e7a0a021f` tab, session, panel, tracer DOM test
2. Task 2: `954736004` session and panel tests for every state and the flipped node
3. Task 3: `2f8e6d55b` styles, 320px tablist test, gate-14 and e2e tab counts
4. Fix: `0baeed303` the tests and comments cite BEH-QD-988 (the Changes tab's behavior), not BEH-QD-989

Tracer gate (interactive end-of-phase mode, automated verify only): the tracer verify re-ran green before expansion.

## Owner-approved expectation changes (D-17 Changes tab, 124-CONTEXT.md first round)

- `packages/devtools-ui/test/state/Tabs.test.ts`: the order and label pins gain `changes`; `tabCount` takes `{ logRows, changed }` (callers updated); ArrowRight from `inspector` reaches `changes`.
- `packages/devtools-ui/test/dock/Shell.test.ts`: tab count 7 to 8 in the `mountDevtools` open test; the tablist test lists eight names, eight tabindex values and eight `aria-selected` values; the hand-built `Dock` props gain the new required `changes` session (mechanical).
- `packages/devtools/test/model/DockSession.test.ts`: the `TabId` closed-union test lists `changes` and its title says eight.
- `scripts/check-package-install.mjs` (gate 14, `scripts/check-package-install.mjs`): the three probes that wait for and demand seven `[role=tab]` now demand eight. `examples/plain-page/e2e/a11y.spec.ts` and `isolation.spec.ts`: `toHaveCount(7)` and the seven-tab loops and the distinct-names count are eight. Same class of pin as the shell tests; their titles still say "seven" (see Notes).

No `*.characterisation.test.ts` file changed (`git diff --name-only` against the phase base prints nothing).

## Plan-directed updates of tests written in this phase

- `packages/devtools-ui/test/state/PointsSession.test.ts` (created in `95ab121b3`): the test that pinned "`c` on point A sets B to A" now pins the orchestrator's decision: `c` on A refuses with `announcements.otherThanA`, the compare button's reason, and changes nothing.
- `packages/devtools-ui/test/dock/LogColumns.test.ts` (created in `eb9d1cf56`): the test that presses `c` on another row now returns to the Log tab (`goTo`) before reading the tags, because a compare opens Changes.

## Deviations from Plan

**1. [Rule 3 - Blocking] Gate 14's probe and the plain-page e2e pinned seven tabs.** Found during Task 3. `scripts/check-package-install.mjs` would fail `pnpm check` with eight tabs, and the plain-page a11y and isolation specs count the tablist. Updated the counts only (listed above); not run here (gate 14 packs and installs; e2e needs a browser).

**2. [Rule 2 - Missing] The `c` key refused nothing.** The orchestrator decision in the carry notes: PointsSession.compare now refuses point A with the button's sentence, so `compareButton`'s reason reads the same constant.

**3. [Rule 1 - Citation] First commits cited BEH-QD-989 (the lens popover) for the Changes tab.** Fixed in `0baeed303`; the Changes tab is BEH-QD-988.

## Known Stubs

None.

## Notes for later plans

- 124-23/124-24 (examples) and 124-28 (Chromium): the tablist has eight tabs; the e2e files above still carry titles that say "seven tabs" (`a11y.spec.ts` "the open dock has no violation on any of its seven tabs", `isolation.spec.ts` "on each of the seven tabs"). BEH-QD-941 (spec/behaviors/36-devtools-island.md) cites the second title and says seven tabs, and `spec/behaviors/28-devtools-screens.md` and `examples/plain-page/README.md` repeat "seven": plan 25 owns the spec text and should rename them together.
- 124-25: cite for BEH-QD-988 as built: the key's five parts are plan 06's; the Changes view is a closed card-or-diff; `tabCount` shows the changed count (changed plus omitted) of a shown diff, `Changes 0` for an empty diff; a compare of a row with point A is refused by both key and button (`Select a row other than point A.`, announced); `SamePoint` is unreachable through the UI (the session never holds B equal to A) but the session maps it to its card; a cleared view reads `Point A has scrolled out of the log.` (the diff cannot tell eviction from a clear); both rows held when the dock mounted read `The number of records dropped between the two points is unknown.` in warn ink (an `AtLeast` zero), which is the honest reading for a comparison of mount-time rows.
- 124-25: the stamp rule: the ledger is read when the timeline notifies the session, and the feed folds the timeline before it updates the ledger, so a record lost in the same batch that delivered a point counts after that point's stamp. Under-counting by one batch at most; the line says `at least` whenever any stage is unknown.
- 124-25: `ChangesModel` is the session's narrow input (shown timeline, drop ledger, `dock.setTab`); `makeChangesSession` and `ChangesSession` are island-internal (no barrel change). `test/support/denials.ts` gained `evaluatedRecord` (a real evaluation for alice with given roles) for diff tests.
- 124-28: Chromium check of the two-column region at 560px, the flipped tint contrast in both themes, the eight-tab tablist at 320px, and the empty card's 48px top space (a `min-height: 600px` media query: a viewport query, not the dock's height, because the dock's container query is inline-size only).
- No public name of any package changed: `TabId` gained a member only, so no ADR-QD-246 Surface or overview row moves (its Surface table already lists `TabId` as gaining `changes`).

## Self-Check: PASSED

Files created exist (`ChangesSession.ts`, `ChangesPanel.tsx`, `ChangesSession.test.ts`, `ChangesPanel.test.ts`); commits `e7a0a021f`, `954736004`, `2f8e6d55b`, `0baeed303` are ancestors of HEAD. Task 1 acceptance: `"changes"` appears on one line of `DockSession.ts` naming all eight members, and `timelineDiff(` is absent from `ChangesPanel.tsx`. Task 2 acceptance: the panel test asserts `qd-node--flipped` and the text `flipped` in both the At A and At B regions; the session test names SamePoint, PointEvicted, AtLeast and unkeyable. Task 3 acceptance: `qd-node--flipped` names `--qd-warn-tint`; no characterisation file changed. Plan verification: the whole devtools-ui suite (97 files, 1319 tests) and the devtools suite (116 files, 2459 tests) pass, `tsc -b packages/devtools packages/devtools-ui`, `tsc -p tsconfig.test.json --noEmit`, `pnpm circular` and `node scripts/check-house-style.mjs` pass. Not run: gate 14 (`scripts/check-package-install.mjs`) and the plain-page e2e.
