branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 23
subsystem: devtools-ui
tags: [island, react, tests, mapping-table, happy-dom, owner-rows, lens, bdd]

requires:
  - phase: QD-122-dock-island
    provides: "the island's Guards panel, lens driver and toolbar toggle (plans 20 and 21), mountDock with its `adapt` seam, the shell and panel maps (plans 21 and 22)"
provides:
  - "test/ported/: 11 ported test files (the Guards, lens and questions tests and the remaining dock screen tests), 135 original titles mapped one by one in 122-test-map-guards.md, no row blocked"
  - "test/support/gatesInput.ts, questionsInput.ts and lensDock.ts: the guard and questions input seams and the lens driving steps"
  - "makeGateRegistryDouble with failing reads, failing subscribes and counts"
  - "the devtools-screens acceptance steps mounting the island through mountDevtools"
affects: [QD-122 plan 29 and 34 (delete the old files only when every title is mapped)]

key-files:
  created:
    - packages/devtools-ui/test/support/gatesInput.ts
    - packages/devtools-ui/test/support/questionsInput.ts
    - packages/devtools-ui/test/support/lensDock.ts
    - packages/devtools-ui/test/ported/Lens.questions.characterisation.test.ts
    - packages/devtools-ui/test/ported/Lens.dock.test.ts
    - packages/devtools-ui/test/ported/Lens.dock.characterisation.test.ts
    - packages/devtools-ui/test/ported/QuestionsPanel.test.ts
    - packages/devtools-ui/test/ported/QuestionsPanel.key.test.ts
    - packages/devtools-ui/test/ported/QuestionsPanel.gates.test.ts
    - packages/devtools-ui/test/ported/QuestionsPanel.characterisation.test.ts
    - packages/devtools-ui/test/ported/QuestionsPanel.feed.characterisation.test.ts
    - packages/devtools-ui/test/ported/QuestionsPanel.hydration.characterisation.test.ts
    - packages/devtools-ui/test/ported/QuestionsPanel.thunk.test.ts
    - packages/devtools-ui/test/ported/DockScreens.test.ts
    - .planning/phases/QD-122-dock-island/122-test-map-guards.md
    - .planning/phases/QD-122-dock-island/122-23-base.sha
  modified:
    - packages/devtools-ui/test/support/fixtures.ts
    - features/features/devtools-screens/devtools-screens.steps.test.ts
    - features/package.json
    - pnpm-lock.yaml

key-decisions:
  - "A guard reaches the island as the dock's `gates` registry and a question as its `questions` thunk, so the model joins them; where the join must not be input (a registry or thunk that threw, a hydration view) the renderer is handed a view written out by hand through `mountDock`'s `adapt`"
  - "Goldens are the island's markup, captured and then compared against the old literal after dropping `style`, `class` and `tabindex`; the hydration block is identical in all 13 cells"
  - "The lens tests drive the real driver through the toolbar `Lens` toggle, with `elementsFromPoint` stubbed and the overlay read in its own root"
  - "`@qadi/devtools-ui` is a `workspace:*` dependency of the features package: one `link:` importer line in the lockfile"

requirements-completed: []

metrics:
  duration: "about four sessions"
  completed: 2026-12-06

actuals:
  tokens: 71000
  tasks: 3
  commits: 3

status: complete
commits: 3
plan_head_before: aa8cae3fd0b9e1e70f1bc884c66f9ddf5f3290b1
plan_head_after: 8e5c6a0a368e66e5ab1349fea4f0b1bd86159529
---

# Phase QD-122 Plan 23: The Guards, lens and questions tests ported into the island Summary

**The old dock's Guards, lens and questions tests (109 titles) and the remaining `DevtoolsDock` titles (26) now run against the mounted island, each title mapped exactly once with its owner rows, and the devtools-screens BDD steps mount the island; no title is blocked.**

## What was written

- **Branch:** `react`; the effect-ui branch is struck. Every case mounts the island through `mountDock` and queries inside the open root.
- **Files ported:** `Lens.questions.characterisation` (4), `Lens.dock` (4), `Lens.dock.characterisation` (10), `QuestionsPanel` (14), `.key` (3), `.gates` (26), `.characterisation` (12 whole-panel goldens), `.feed.characterisation` (18 goldens), `.hydration.characterisation` (13 goldens), `.thunk` (5) and `DockScreens` (26, the part of `DevtoolsDock.test.tsx` the shell map does not hold).
- **Map:** `122-test-map-guards.md` holds 135 rows plus a table of the BDD steps. A check script confirmed each original title of the ten Guards, lens and questions files appears exactly once, every island title exists in its file, and the union with `122-test-map-shell.md` covers all 69 `DevtoolsDock.test.tsx` titles exactly once.
- **Goldens:** each was captured from the island and compared with the old literal after dropping `style`, `class` and `tabindex` attributes. The diffs are exactly the changes listed below; the hydration block's 13 cells are identical.
- **Acceptance steps:** `devtools-screens.steps.test.ts` mounts the island with `mountDevtools`, opens it from its pill, reads inside the open root and runs every step in `act`. All 13 scenarios, their names and tags are unchanged, and `devtools-screens.feature` needed no edit (it names no `React` tab). `grep -c DevtoolsDock` on the steps file prints 0.
- **Support:** `gatesInput.ts` (a static registry, a marker element, a guard builder, a skewed state), `questionsInput.ts` (`questionsProp`, `mountGuards`, `mountQuestionsView`, `mountHydration` and test-id readers), `lensDock.ts` (the toggle, picking, hover and escape steps) and a fuller `makeGateRegistryDouble` in `fixtures.ts`.

## Expectation changes, by owner row

Only rows 2, 4, 5, 7, 12 and 13, the plan-21 and plan-22 precedents and owner decision C4 were used. Each map row's last column states its change.

| Owner row | What changed | Where |
| --------- | ------------ | ----- |
| 2 (mount the island) | Every case. Text expectations are unchanged. | all eleven files and the steps |
| 4 (tab, not heading) | Panels are reached as tabs; selected is `aria-selected`. | every file |
| 5 ("React" becomes "Guards") | The tab and the titles that named it. | every file that opens the panel |
| 7 (lens toggle, overlay in its own root) | The pick button is the toolbar `Lens` toggle (`aria-pressed`, `aria-disabled` while no registry is handed). The overlay is read in its own root: boxes are `[data-qadi-lens]` and the rect is `--qd-x/-y/-w/-h`. The legend reads `Esc exits`. The unavailable highlight is `aria-disabled` with the title `none of these guards has an element to point at`; a hook's note is `not locatable: headless, it has no node of its own`. While the lens is on every located guard is boxed and the hovered one marked. | `Lens.*` (3 files), `QuestionsPanel.gates` (about 12 titles), `QuestionsPanel.thunk` Q1 |
| 7, owner-approved 2026-12-06: the lens is the island's and works from any tab | Four lens cases state a behaviour that follows: a pick's popover and a highlight outlive a tab switch, a pick keeps its guard's box until the popover closes, Escape closes the popover first, entering picking again takes two presses, and a switch to the log while picking keeps picking (the old case asserted the opposite and is rewritten with its title). | `Lens.dock.characterisation`: 5 titles |
| 12, 13 (single alert region) | The old polite diagnostics region is gone from the panel goldens; a stop is the root's one alert and its card is plain (`qadi-stop-card`, `qadi-stop-restart`, a `details` holding `qadi-stop-reason`). | `QuestionsPanel.characterisation` and `.feed.characterisation` (all goldens) |
| inline style to class (plan-21 precedent, flagged not blocked) | Two rows compared inline `color` or `style` attributes; they read the stylesheet's rule or the `class` attribute. | `QuestionsPanel.gates`: 3 titles |
| `aria-disabled` for disabled controls (plan 20 owner note) | The simulator's Live source. | `DockScreens`: 1 title |
| C4 (a hidden `Activity` is a dock mounted again) | A remount stands in for the Activity hide and show. | `DockScreens`: 1 title |
| the per-guard decision note (island) | A guard row carries `this gate reported no decision id` or `waiting for its first decision`. | the markup goldens that list guards |

## Verification (exit codes)

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (475 files, 10825 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` (927 files clean) | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |

Also run: `pnpm vitest run --project devtools-ui` (72 files, 999 tests, passing), `pnpm test:bdd` (38 files, 608 tests, three consecutive passes), `pnpm lint` (house-style clean; the remaining warnings are in other packages and `.codex/`, out of scope). The only lockfile change against `122-23-base.sha` is the three-line `link:` importer entry for `@qadi/devtools-ui` under `features`.

## Task commits

1. Task 1 (tracer), `e7375eee8`: the lens questions characterisation ported against the island through the toolbar toggle, with its fixtures and first map rows. Verified end to end before expanding.
2. Task 2, `92c396787`: the Guards, lens, questions and dock screen tests ported, with the complete map.
3. Task 3, `8e5c6a0a3`: the devtools-screens acceptance steps mount the island.

## Deviations from Plan

**1. [Rule 3 - Blocking] A dependency for the acceptance steps.** The features package had no way to resolve `@qadi/devtools-ui`. A `workspace:*` dependency was added (a three-line `link:` entry in `pnpm-lock.yaml`, installed offline); no registry package was added.

**2. [Rule 1 - Bug] Unhandled `window is not defined` after the last scenario.** React's scheduler still held work for the unmounted roots when `AfterAllScenarios` unregistered happy-dom. The hook flushes a macrotask inside `act` before it unregisters. Three consecutive runs are clean.

**3. [Rule 1 - Bug] `lensDock.ts` return types.** `inAct` over a `dispatchEvent` answers a boolean, so the three steps return `Promise<boolean>`, which the typecheck required.

**4. Extra support files.** `gatesInput.ts`, `questionsInput.ts` and `lensDock.ts` are not in the plan's `files_modified`; the eleven files share them. `fixtures.ts` gained the fuller registry double.

**5. Commit message count.** The Task 2 commit message says 136 titles; the map holds 135 rows (109 Guards, lens and questions titles and 26 dock titles).

No owner row was exceeded, so there is no checkpoint.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. Only tests, a dev-time workspace link and the map changed.

## Not covered

- Happy-dom has no layout or hit testing: the lens cases stub `elementsFromPoint` and read the custom properties the box carries, never a measured pixel. Plan 28 owns the Chromium pass.
- The old files are not deleted here; plans 29 and 34 do that.
- `HydrationView`'s constructors, `gateGroups` and `joinQuestions` are not public, so hydration views are handed through `adapt` as hand-written tagged values and the join is exercised through real inputs.

## Self-Check: PASSED

- Created files exist (the 11 ported test files, the three support files, the map and `122-23-base.sha`).
- Commits `e7375eee8`, `92c396787` and `8e5c6a0a3` are ancestors of HEAD.
