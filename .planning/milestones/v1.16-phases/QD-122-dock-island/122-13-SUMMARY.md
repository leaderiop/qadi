---
phase: QD-122-dock-island
plan: 13
subsystem: devtools-ui
tags: [island, lens, overlay, shadow-dom, hit-testing, flash, popover, cssom, fast-clock]

requires:
  - phase: QD-122-dock-island
    provides: "redecidedGates, gateDecisionLink and the unlocatable Effect UI gate (plans 06 and 07); the shell, theme cell and bindTheme's callers (plan 10); the stylesheet, tokens and adoptIslandStyles (plan 09); the closed import rows for src/lens (plan 12)"
provides:
  - "src/lens/Geometry.ts: GateBox, isMeasurable, boxOf, boxesOf, locatability, gateIdAt, gateIdOfClick, popoverPosition"
  - "src/lens/Overlay.ts: acquireOverlay (a second host on body, its own open root, the island sheet, the dock's theme, one popover container)"
  - "src/lens/Flash.ts: FLASH_MS, FlashState, startFlashes, expire"
  - "src/lens/Driver.ts: makeLensDriver and LensSessions; IslandSessions.lens"
  - "ISLAND_CSS lens rules (overlay, box, verdict line styles, chip, legend, popover container, flash, forced colours) and test/styles/cssRule.ts declarationsOf"
affects: [QD-122 plan 20 (the popover renders into sessions.lens.overlay and lists the unlocatable gates), plan 27 and 28 (e2e and the Chromium check of every computed value), plan 30 (UI-SPEC copy), plan 35 (AGENTS.md section 13b)]

actuals:
  tokens: 34200
  tasks: 3
  commits: 7

tech-stack:
  added: []
  patterns:
    - "the overlay's visual contract is rules in ISLAND_CSS pinned through declarationsOf (a text parser over the shipped string) plus a DOM class assertion; computed values are a real browser's"
    - "a box is fixed to the viewport and placed by --qd-x, --qd-y, --qd-w, --qd-h through style.setProperty; boxOf keeps document coordinates and the overlay subtracts the scroll"
    - "one driver fiber sleeps to the earliest flash end and parks on an unbounded queue while none runs; time is the fiber's Clock, read through Clock.clockWith"
    - "overlay listeners live in the overlay's child scope, so lens off and unmount remove them together"

key-files:
  created:
    - packages/devtools-ui/src/lens/Geometry.ts
    - packages/devtools-ui/src/lens/Overlay.ts
    - packages/devtools-ui/src/lens/Flash.ts
    - packages/devtools-ui/src/lens/Driver.ts
    - packages/devtools-ui/src/styles/Theme.ts
    - packages/devtools-ui/test/styles/cssRule.ts
    - packages/devtools-ui/test/styles/cssRule.test.ts
    - packages/devtools-ui/test/support/lensPage.ts
    - packages/devtools-ui/test/lens/Geometry.test.ts
    - packages/devtools-ui/test/lens/Click.test.ts
    - packages/devtools-ui/test/lens/ShadowHitTest.test.ts
    - packages/devtools-ui/test/lens/Overlay.test.ts
    - packages/devtools-ui/test/lens/Flash.test.ts
    - packages/devtools-ui/test/lens/Driver.test.ts
    - packages/devtools-ui/test/lens/Lifecycle.test.ts
    - .planning/phases/QD-122-dock-island/122-13-base.sha
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts

key-decisions:
  - "A pointer over the dock or over the overlay answers nothing, never the page beneath it: the hit test returns undefined when the topmost element is in a skipped root, because a dock mounted inside a guarded subtree would otherwise pick that guard"
  - "The popover is the driver's own state (sessions.lens.popover, closePopover): the session has no command that drops a pick while idle, so the pick stays as the row the panel selected and Escape closes the popover and leaves the pick; the overlay lives while picking, while a row highlights, or while a popover is open"
  - "boxOf keeps document coordinates (row 7: geometry values kept) and Overlay.draw subtracts the scroll, so a fixed box is correct at any scroll; scroll (capture, passive) and resize on the window redraw"
  - "A gate with no node of its own (a hook, an Effect UI gate) is NotLocatable with the reason `not locatable: headless, it has no node of its own`, and is never boxed; a marker inside any closed root is NotLocatable with `not locatable: inside a closed shadow root`"
  - "The flash is a class with a rule and its lifetime is the Clock: FLASH_MS = 600 exact, one parked fiber, no setTimeout and no animationend"
  - "The class qd-lens-overlay is on a container inside the overlay root, not on the light-DOM host, because a sheet adopted in a root never matches that root's own host; the host carries qd-lens-host and the dock's data-theme"

requirements-completed: []

duration: 55 min
completed: 2026-12-06
plan_head_before: 07333ad2a126f6d4c05fe213380a0eb05aed62bf
plan_head_after: 36a4194d1e1ab98ba256724a470e3204b9594996
commits: 7
status: complete
---

# Phase QD-122 Plan 13: The renderer-free lens Summary

**Geometry that reaches into open shadow roots, an overlay outside the dock's root with CSSOM boxes outlined by verdict, a Clock-driven 600 ms flash on re-decision, and a driver whose three exits and unmount leave no host, fiber or listener behind.**

## What was built

- **Geometry (`src/lens/Geometry.ts`).** The measuring rules of `react/Lens.ts` moved with their bodies kept (a `Range` over the marker's contents, document coordinates, a zero-area guard reported as `empty`). `gateIdAt` starts at `document.elementsFromPoint`, descends each open `shadowRoot` with its own `elementsFromPoint` to the innermost element, then walks composed ancestors (`parentElement`, else the root's host through a `nodeType`/`host` type guard, no `as`) matching by element identity. `gateIdOfClick` reads `composedPath()[0]`. `locatability` answers `Locatable { element }` or `NotLocatable { reason }`. `popoverPosition` places the popover 8 px below, flips above, clamps to 8 px margins and to `100vw - 16px` wide.
- **Overlay (`src/lens/Overlay.ts`).** One host on `body` with its own open root, the island sheet, and the dock's `data-theme` (the shared `bindTheme`, moved to `styles/Theme.ts`). `popover="manual"` plus `showPopover()` where the platform has it, else the container takes the `--fallback` class (`position: fixed`, maximum `z-index`). Boxes are keyed `aria-hidden` elements, one class per verdict, rect written with `style.setProperty`, a chip on the hovered box, a hidden legend and one popover container.
- **Stylesheet.** The lens rules in `ISLAND_CSS`: overlay, box, four verdict line styles (solid allow, dashed deny, dotted warn, double 3px warn), hovered and picked 1 px thicker, caret fill, chip, legend, popover container (`pointer-events: auto`, the only one), the 600 ms `box-shadow` pulse under `no-preference`, the static fill plus thicker outline under `reduce`, and forced colours (`CanvasText`/`Highlight`, line styles kept).
- **Flash and driver.** `Flash.ts` is pure (`startFlashes`, `expire`). `makeLensDriver` subscribes once to `model.lens` and once to `model.questions`, folds each questions snapshot through `redecidedGates` (baseline taken at construction, so a first decision never flashes), keeps flashes in a map of expiries, and runs one fiber that sleeps to the earliest end. The overlay and its listeners (`pointermove`, capture `click`, `keydown` on `document`; capture-passive `scroll` and `resize` on the window) are acquired in a child scope when something is drawn and closed when nothing is.
- **Mount.** `IslandSessions.lens` (`toggle`, `snapshot`, `overlay`, `popover`, `closePopover`, `flashing`), built in the mount's own scope so unmount closes everything.

## Tasks

1. **Task 1 (tracer): one gate end to end** - `9a4f5cc3c`. A marker in an open shadow root registered as `g1`; `sessions.lens.toggle()` creates one overlay host on `body` whose root holds one box with `--qd-w` set through the CSSOM; `gateIdAt` at the marker's centre answers `g1`; toggling off removes the host. Tracer gate: the task's `<verify>` (the test and `tsc -b packages/devtools-ui`) passed on the committed tree before expansion.
2. **Task 2 (tdd): the moved tests and the rules** - RED `803860ea0` (the nine rule groups of `Overlay.test.ts` failed: no lens rules in `ISLAND_CSS`), GREEN `05e23f8c4`. The moved Geometry and Click cases, the closed-root and `popoverPosition` cases passed at once in the RED commit, because task 1 already carried that code.
3. **Task 3 (tdd): the flash, exits, idempotency, lifecycle** - RED `dd6931cf2` (`Flash.ts` absent and `sessions.lens.flashing` absent), GREEN `e307ba080`. The Driver cases (exits, Escape's order, adapter cases) passed at once, task 1's driver carrying them.
4. **Mutation hardening** - `850ba70f2`, with `36a4194d1` fixing a test-graph type error in it.

## Owner approval row 7 (the moved lens tests, approved 2026-12-05)

Titles and geometry values are unchanged except where listed. Counts: `Lens.test.ts` 23 cases and `Lens.click.test.ts` 3 cases became 41 cases in `Geometry.test.ts` (the 23 plus 18 new) and 3 in `Click.test.ts`. The originals stay until plan 34.

| File | Title | Old | New |
| ---- | ----- | --- | --- |
| Geometry.test.ts | `gateIdAt`: all five cases | stubs `document.elementFromPoint` to return the element or `null` | stubs `document.elementsFromPoint` to return `[element]` or `[]`, the call the island's hit test makes (values and expectations unchanged) |
| Click.test.ts | all three cases | the same `elementFromPoint` stub | the same `elementsFromPoint` stub (expectations unchanged) |
| Geometry.test.ts | `boxOf` "adds scroll offsets, so a box stays with its element" | comment "`position: absolute` is the frame" | comment "document coordinates; the overlay subtracts the scroll again for its fixed boxes"; the asserted 210 and 105 are unchanged |
| Geometry.test.ts | "draws one overlay per box" (in `drawLens`, now "drawing over the boxes") | `document.querySelectorAll("[data-qadi-lens]").length` is 2 | the same selector on the overlay root, 2 |
| same | "never intercepts the page's own input" | the style attribute includes `pointer-events:none` | the box carries `qd-lens-box` and no inline `pointer-events`; the rule is pinned in `Overlay.test.ts` |
| same | "is scenery, so it is hidden from assistive technology" | `aria-hidden` on the body overlay | `aria-hidden` on the box in the overlay root |
| same | "gives an empty guard a caret rather than a zero-sized box" | style includes `width:2px`, `height:16px`, `border-left` | `--qd-w` is `2px`, `--qd-h` is `16px`, class `qd-lens-box--empty` |
| same | "REPLACES what it drew before, rather than stacking" | `data-qadi-lens` on `body` children | the same attribute on the overlay root's boxes (the attribute is kept on each box) |
| same | "clears with an empty list, so there is no separate teardown to forget" | `drawLens(document, [])` | `overlay.draw([])` |
| same | title "positions in document coordinates" | style includes `position:absolute`, `top:40px`, `left:20px` | title "positions in the viewport, from the document coordinates the box holds"; `--qd-y` `40px`, `--qd-x` `20px`, `--qd-w` `100px`, `--qd-h` `30px`; `position: fixed` is the rule in `Overlay.test.ts` |
| same | the three `clearLens` cases ("removes every overlay", "leaves the page's own elements alone", "is safe when nothing was drawn") | `clearLens(document)` | `overlay.clear()`; assertions on the overlay root |

No other row was used, and no expectation of a RED test, a characterization test or a value pin was changed.

## The adapter-test mapping (`Lens.adapter.test.tsx` to `Driver.test.ts`, without React)

| React case | Driver case |
| ---------- | ----------- |
| "a click that made a pick is still consumed when a subscriber throws while being told of it, and its failure is not caught by the adapter" | the same title with "driver" for "adapter" |
| "a click made with no pointer is placed by the control it was made on, not by a point it did not report" | the same title |
| "the panel holds one subscription to the lens while it is mounted and none after" | "the driver holds one subscription to the lens and one to the questions store while mounted and none after" (the panel itself is the renderer's, plan 20) |
| "the panel holds one subscription to the questions store while it is mounted and none after" | the same driver case |

## Stubbed geometry in happy-dom (recorded, nothing measures)

- `Range.prototype.getBoundingClientRect` is replaced per test: `{ top: 40, left: 20, width: 100, height: 30 }` in the tracer, the same four values as the moved `boxOf` cases (`40/20/100/30`, `10/5/1/1` with scroll 100 and 200, `12/8/0/0`), `{ 55/1/2/3 }`, `{ 70/9/11/12 }` and `{ 80/9/11/12 }` in the driver's scroll and resize cases.
- happy-dom's `Document` has no `elementsFromPoint` (only `elementFromPoint`) and its `ShadowRoot` has none, so `hitting(scope, elements)` defines it as an own property, topmost first: `[host, body]` on `document` and `[marker]` on the open root in the tracer; `[]`, a host answering itself, and nested roots in the edge cases.
- `window.scrollX` and `window.scrollY` are defined as 100 and 200 for the scroll cases and restored.
- The computed `pointer-events`, outline and animation values are not read here: happy-dom applies no adopted sheet. They are **plan 28's Chromium run** (and plans 27 and 28's visual check of the halo over arbitrary host backgrounds).

## Deviations from Plan

**1. [Rule 1 - Bug] The class `qd-lens-overlay` is on a container inside the overlay root.**
- **Found during:** Task 1 design. A rule in a sheet adopted in a root matches nodes in that root's tree, never the root's own host, so `.qd-lens-overlay { position: fixed; inset: 0; pointer-events: none }` would have styled nothing if the class sat on the light-DOM host.
- **Fix:** the host carries `qd-lens-host` and `data-theme`; the first element in the root carries `qd-lens-overlay` (and `--fallback`), and the DOM class assertions are made there. The rule text is exactly the plan's.
- **Files:** `Overlay.ts`, `Overlay.test.ts`. **Commit:** `9a4f5cc3c`.

**2. [Rule 2 - correctness] Fixed boxes need viewport coordinates, and the plan keeps `boxOf`'s document coordinates.**
- Row 7 forbids moving a geometry value, so `boxOf` still returns document coordinates and `Overlay.draw` subtracts `scrollX` and `scrollY`. The overlay redraws on window `scroll` (capture, passive) and `resize`, which the plan's "tracks scroll and resize" needs and its listener count covers. **Commits:** `9a4f5cc3c`, `e307ba080`.

**3. [Rule 3 - blocking] `bindTheme` moved from `Mount.ts` to `styles/Theme.ts`.** The overlay binds the same `data-theme`, and importing `Mount.ts` from `lens/` would have been a cycle (`pnpm circular` is a gate). Behaviour unchanged. **Commit:** `9a4f5cc3c`.

**4. [Plan wording] `gateIdAt` and `gateIdOfClick` keep their `Document` first parameter and take `skip` as an optional last one.** The plan writes `gateIdAt(x, y, instances, skip)`; the moved tests call `gateIdAt(document, x, y, instances)`, and row 7 keeps their call shapes. `gateIdOfClick` takes a `ClickLike` (a `MouseEvent` fits, and so does the moved tests' plain record) so `composedPath` is read when present.

**5. [Rule 2 - correctness, decided autonomously] The popover is driver state.** The session has no command that drops a pick from idle, and the plan requires "Escape with a popover open closes the popover first". `sessions.lens.popover` (the id of the gate whose popover is open) and `closePopover()` were added to the plan's list (`toggle`, `snapshot`, `overlay`, `flashing`). A pick opens it only from picking; Escape, `closePopover` or starting to pick again close it; the session's pick stays. After the popover closes with nothing else drawn the overlay closes too, so a second Escape finds nothing to leave. No change to `@qadi/devtools`.

**6. [Rule 3 - blocking] The reduced-motion lens rules are inside the stylesheet's one existing `@media (prefers-reduced-motion: reduce)` line.** Plan 09's `Stylesheet.test.ts` asserts exactly one rule line starts with that media text, so a second block failed it. The lens rules join that line through a constant; no test expectation changed.

**7. [Process] Two small commit slips.** `803860ea0` carried an unused `Exit` import in `Geometry.test.ts` (fixed in `05e23f8c4`), and `850ba70f2` carried a `.sort` on a readonly array in a test (fixed in `36a4194d1`). Neither reached a gate: the repo-wide gates below ran after both.

**8. [Plan wording] A pointer over a skipped root answers nothing.** "Skips the dock's root and the overlay's root" is implemented as: when the topmost element at a point is in or hosts a skipped root, the point resolves to no guard. Taking the next element down would pick whatever the dock covers, or the guard the dock is mounted inside.

**Total deviations:** 8 (1 bug, 2 correctness, 2 blocking, 3 plan wording or process). **Impact:** none on behaviour the plan names; all eight are recorded in the commits above.

## Verification (repo-wide, exit codes at `36a4194d1`)

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (427 files, 10225 tests) | 0 |
| `pnpm test:tstyche` (108 files, 580 passed, 2 skipped, as before) | 0 |
| `node scripts/check-house-style.mjs` (848 files clean) | 0 |

Also 0: `pnpm vitest run --project devtools-ui` (24 files, 383 tests before hardening, 392 after), `pnpm exec tsc -b packages/devtools-ui`, `pnpm lint`, `pnpm circular`, `pnpm spec:api` (1155 exports, unchanged: the lens modules are package-private and the barrel did not move).

Mutation (`stryker.devtools-ui.mjs` limited to `src/lens/**`): 87.31 percent before hardening and **96.16 percent** after (Driver 94.41, Flash 100, Geometry 96.97, Overlay 97.65; break threshold 80). The 14 survivors are equivalent or unreachable: the `skip` default and its conditional where handlers exist only while an overlay does, the `isShadowRoot` `nodeType` check that a host-less node never passes anyway, a keyed element that is re-inserted at the same place, and a `view === null` fallback in `onWindow`. The full `pnpm mutation`, `pnpm coverage` and the website gates were not run.

Acceptance criteria: `elementsFromPoint` appears twice in `Geometry.ts` (2 or more), `setProperty` five times in `Overlay.ts`, no `from "react` or `from "effect/ui` in `src/lens`, `FLASH_MS = 600` once in `Flash.ts`, `setTimeout` and `animationend` appear in no non-comment line of `src/lens`, `pointer-events` four times in `Stylesheet.ts`, `Lifecycle.test.ts` asserts added equals removed on `document` and on `window`. T-122-SC: `git diff 07333ad2a -- pnpm-lock.yaml` is empty. `requirements.mark-complete` was not run; DVISL-07 is finished by plan 20's popover and toggle.

## Hand-offs

- **Plan 20 (the list of gates that cannot be outlined).** Plan 06 handed the "not locatable" listing to plan 13 or 20; plan 13 has no list UI (its lens draws boxes only), so it is **plan 20's**. Everything it needs is built and pinned here: `locatability(instance)` answers `NotLocatable { reason }` with `not locatable: headless, it has no node of its own` for a gate with `element: undefined` (an Effect UI gate or a hook; `Driver.test.ts` registers one with `binding: "effect-ui"` and pins that it is never boxed, even while picking) and `not locatable: inside a closed shadow root` for a closed root at any depth. Plan 20 must list such a gate with that reason and never outline it. `locatability` is exported from `Geometry.ts`, which is package-private.
- **Plan 20 (the popover).** Render into `sessions.lens.overlay.getSnapshot()` (the popover container, `undefined` while the overlay is absent) while `sessions.lens.popover.getSnapshot()` names a gate; close through `sessions.lens.closePopover()` (Escape already does). Position with `popoverPosition(box, size, viewport)` in viewport coordinates, written as `--qd-popover-x` and `--qd-popover-y` through `setProperty`: `ISLAND_CSS` already gives `.qd-lens-popover` `position: fixed`, `left: var(--qd-popover-x)`, `top: var(--qd-popover-y)` and `pointer-events: auto`; the body rule (280 px wide, surface, border, radius, padding, shadow) is plan 20's. The flash rules are plan 13's and must stay (plan 20's test re-asserts them).
- **Plan 20 (focus).** The overlay takes no focus and moves none; returning focus to the toggle after Escape or `Close` is the renderer's. After a pick the session is idle, so a toolbar toggle reading `aria-pressed` from `isPicking` goes false at the pick while the popover is open; plan 20 decides what the toggle shows then.
- **Plan 28 (Chromium).** Computed `pointer-events` on the overlay, box and legend (none) and the popover container (auto); the verdict outline styles and colours, the halo ring over arbitrary backgrounds, the flash animation and its reduced-motion replacement, forced-colours outlines, the top layer over a host `z-index`, and the chip's flip below a box near the top.
- **Plan 30 (UI-SPEC).** The legend text is `Lens on. Hover a guard to outline it, click to pick. Esc exits.` followed by the four line styles in words, and the chip words are `Allowed`, `Denied`, `Checking`, `Failed`; the reason strings above are the copy for the not-locatable list.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-122-32: the lens reads geometry and identity only and enters open roots only. T-122-33: every overlay node but the popover container has `pointer-events: none` (rule assertions through `declarationsOf`, class assertions, the overlay absent unless something is drawn). T-122-34: the capture click is consumed only when `choose` says a guard was picked, and a click over the dock or the overlay reaches the host. T-122-35: `Lifecycle.test.ts` counts listeners added and removed on `document` and `window`, and shows the flash fiber interrupted.

## Self-Check: PASSED

Created files exist (the four `src/lens` modules, `styles/Theme.ts`, `test/styles/cssRule.ts`, `test/support/lensPage.ts` and the seven `test/lens` files, and `122-13-base.sha`). Commits `9a4f5cc3c`, `803860ea0`, `05e23f8c4`, `dd6931cf2`, `e307ba080`, `850ba70f2` and `36a4194d1` are ancestors of HEAD, and `git rev-list --count 07333ad2a..36a4194d1` prints 7.
