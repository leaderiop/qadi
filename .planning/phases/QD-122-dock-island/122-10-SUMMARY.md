---
phase: QD-122-dock-island
plan: 10
subsystem: devtools-ui
tags: [island, shell, tabs, pill, status-strip, resize, theme, fast-check]

requires:
  - phase: QD-122-dock-island
    provides: "sessions.toggles, sessions.preferences and writePreferences, the stylesheet and tokens (plan 09); mountIsland and the IslandRenderer seam (plan 08); the public makeExternalStore, ConnectionView and DropLedger names (plans 02 and 03)"
provides:
  - "Shell.ts: ShellState (Collapsed | Open), ResizeOutcome, DEFAULT_SIZE, sizeBounds, clampSize, toggleShell, placeShell, resizeShell, separatorStep, nextTheme, toggleHint, makeShellSessions"
  - "Tabs.ts: TAB_ORDER, TAB_LABELS (questions is Guards), tabKey, logTabCount"
  - "Pill.ts: pillView"
  - "StatusStrip.ts: StripTone, StripItemId, StripItem, StripInput, stripItems"
  - "IslandSessions gains shell (state and theme stores plus toggle, place, resize, cycleTheme, collapse) and isMac"
affects: [QD-122 plans 11 to 20 and 17 (renderers project sessions.shell, pillView, stripItems, tabKey), plan 28 (320 px check), plan 30 (UI-SPEC)]

actuals:
  tokens: 14500
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "a size outside 120 px to 90% of the axis is refused at the command (OutOfBounds { min, max }); the separator's key step clamps instead, so the handle and the command agree"
    - "closed Record rows (axis, grow and shrink key, next theme) keyed by DockPlacement and ThemeChoice, so a new member is a compile error; Match.tagsExhaustive for every _tag dispatch"
    - "a part the host did not hand reads as unknown (NotHanded tone), never as absent"

key-files:
  created:
    - packages/devtools-ui/src/state/Shell.ts
    - packages/devtools-ui/src/state/Tabs.ts
    - packages/devtools-ui/src/state/Pill.ts
    - packages/devtools-ui/src/state/StatusStrip.ts
    - packages/devtools-ui/test/state/Shell.test.ts
    - packages/devtools-ui/test/state/Shell.property.test.ts
    - packages/devtools-ui/test/state/Tabs.test.ts
    - packages/devtools-ui/test/state/Pill.test.ts
    - packages/devtools-ui/test/state/StatusStrip.test.ts
    - .planning/phases/QD-122-dock-island/122-10-base.sha
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/test/Mount.test.ts

key-decisions:
  - "Guards relabel: TAB_LABELS.questions is Guards (owner row 5), rated one-way and settled; the other six labels and the order are today's"
  - "Placement-aware separator step, decided autonomously: the arrow toward the page grows the dock (ArrowUp at the bottom, ArrowLeft at the right), the opposite shrinks it, the cross-axis arrows answer undefined, Shift multiplies by four, Home and End are the bounds"
  - "AtLeast { 0 } reads dropped: unknown on the pill and in its accessible name; Exact { 0 } omits the clause; never 0 dropped when unknown"
  - "isMac is read once in Mount.ts, the only file in src that names navigator: userAgentData.platform (through Predicate.hasProperty guards, no as) ?? navigator.platform, matched against /Mac|iPhone|iPad/i; pillView and toggleHint take it as an argument"
  - "Precedence: stored preferences win over the host's shell options, then DEFAULT_SHELL; a placement change resets the remembered size to that placement's default, because a size does not carry across axes"
  - "A stored size is clamped into the bounds when the shell opens (it is untrusted and may come from a larger screen); that is a restore, not a resize command, so it does not break the never-clamp rule"
  - "The shell reacts to a toggle inside the key listener's callback, beside the sessions.toggles publish, so a press right after mount is never lost to a consumer fiber that has not subscribed yet; sessions.toggles still carries every press"
  - "Strip words for what is not handed: sink unknown and port calls unknown (hollow NotHanded), distinct from sink absent and port calls not collected (Absent); a refused stream keeps its own words over a stopped timeline, which otherwise outranks connected, connecting and reconnecting"
  - "Erases words are class names (whole record, resource fields, resource id, text) from the latest record's erased counts; a path is never named"

requirements-completed: [DVISL-02, DVISL-04, DVISL-06]

duration: 35 min
completed: 2026-12-06
plan_head_before: 370c22de5ba039b60a504833fa6a51e79cbfabf1
plan_head_after: dbe95870e065aae896039476633c3427258403f0
commits: 5
status: complete
---

# Phase QD-122 Plan 10: The shell, tabs, pill and status strip as pure state Summary

**The dock's open state, placement, bounded resize, separator keys, tab keys, pill name and six-item status strip are decided by pure, fast-checked functions, and the mount holds the shell cell that starts Collapsed, opens on the capture-phase key with the restored placement and size, and writes preferences on every change.**

## Tasks

1. **Task 1 (tracer): one toggle end to end** - `650eba44d`. `Shell.ts` with the shell state, bounds, resize, separator, theme and hint functions and `makeShellSessions`; the mount's shell and theme cells, `data-theme` on the host, `isMac` read once. Tracer: stored `right`/`400`, the mount starts `Collapsed`, an Alt+Shift+KeyQ keydown makes it `Open { right, 400 }` and a second collapses it. Tracer gate: the task's `<verify>` (35 tests and `tsc -b packages/devtools-ui`) passed on the committed tree before expansion.
2. **Task 2 (tdd): resize bounds, separator steps, tab keys** - RED `c4b9bab15` (Tabs absent: the file did not resolve), GREEN `f2187fe60`. The Shell cases and the five fast-check properties were added in the RED commit and passed at once, because task 1 already carried the Shell functions the plan listed there.
3. **Task 3 (tdd): the pill and status strip** - RED `da22fde63` (both modules absent), GREEN `dbe95870e`.

## What was built

- **Shell.** `ShellState` is a `Data.taggedEnum` of `Collapsed | Open { placement, size }`, read with `Match.tagsExhaustive`; `COLLAPSED` is one frozen value, so collapsing a collapsed shell notifies nothing. Defaults are 320 (bottom) and 420 (right). `sizeBounds` is 120 to `floor(0.9 * axis)` in integer arithmetic. `resizeShell` answers `Resized { state }` or `OutOfBounds { min, max }` and leaves the state unchanged on a refusal (a `NaN` and an infinity are refused). The mount's `resize` writes preferences only on `Resized`.
- **Separator.** `separatorStep(key, shiftKey, current, bounds, placement)` as decided under key-decisions; a step past a bound stops at it.
- **Tabs.** `TAB_ORDER` and `TAB_LABELS` over the closed `TabId`; `tabKey` wraps; `logTabCount` is `toLocaleString("en-US")`.
- **Pill.** Counts, `dropped` (`1,284 dropped`, `at least 1,284 dropped`, `dropped: unknown`, or `undefined` at exactly zero), the hint and `Open Qadi devtools. 12 allowed, 3 denied, 0 failed, 1,284 dropped.`.
- **Strip.** Six items in order (source, sink, portCalls, guards, erases, drops); the drops item is `describeDrops` unchanged, `Muted` for exactly nothing lost and `Warn` otherwise.
- **Mount.** `sessions.shell` and `sessions.isMac`; the host's `data-theme` follows the theme cell (`system` removes the attribute), subscribed in the mount's scope and released with it.

## Verification

`pnpm vitest run --project devtools-ui` (11 files, 194 tests), `pnpm exec tsc -b packages/devtools-ui`, `pnpm lint` (no warning in `packages/devtools-ui`; the `.codex` hook warnings are untracked files outside this plan), `pnpm circular` (no cycle) and `node scripts/check-house-style.mjs` (821 files clean) all pass. Acceptance greps: `tagsExhaustive` in `Shell.ts` 3, react or `effect/ui` imports in `Shell.ts` 0, `questions: "Guards"` 1, `fc.assert|fc.property` lines in the property file 9, `describeDrops` in `StatusStrip.ts` 3, `navigator` only in `Mount.ts`, `@qadi/devtools/` or `../../devtools` imports in `src/state` 0, lockfile diff against the base 0 lines. The Stryker run was not executed here: it is the plan-08 configuration, first run by the phase gate.

**Red window (plan 05).** `pnpm typecheck` exits 1 with 14 errors, every one a `GateInstance` literal missing `decisionId` under `packages/devtools/test`; none is in `packages/devtools-ui`. Those files belong to plan 32. The package-scoped equivalents above are the proof for this plan.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The platform pattern missed `userAgentData.platform`'s own spelling**
- **Found during:** Task 1 (the isMac case with `userAgentData: { platform: "macOS" }`).
- **Issue:** The plan's `/Mac|iPhone|iPad/` is case-sensitive, and Chromium reports `macOS` on a Mac, so the `userAgentData` path would have read false on every Chromium Mac while `navigator.platform` (`MacIntel`) read true.
- **Fix:** The pattern is `/Mac|iPhone|iPad/i`, with a comment naming both spellings, and a table of five cases pins the `userAgentData`-first rule, the fallback and a non-string `platform`.
- **Files modified:** `packages/devtools-ui/src/Mount.ts`, `packages/devtools-ui/test/Mount.test.ts`
- **Commit:** `650eba44d`

**2. [Rule 2 - Critical] A stored size is clamped when the shell opens**
- **Found during:** Task 1 (threat T-122-24).
- **Issue:** The decoder accepts any finite size, so a stored `1e9` (any script on the origin can write the key) would open a dock covering the page, which the threat model says must never happen.
- **Fix:** `makeShellSessions.toggle` clamps the remembered size into `sizeBounds` on open; the resize command still refuses and never clamps. One mount case pins it.
- **Files modified:** `packages/devtools-ui/src/state/Shell.ts`, `packages/devtools-ui/test/Mount.test.ts`
- **Commit:** `650eba44d`

### Judgement calls inside the plan's latitude

- The shell consumes a toggle in the listener callback rather than from a forked consumer of `sessions.toggles` (see key-decisions); the stream is unchanged.
- `sizeBounds` raises the maximum to the minimum in a viewport under 134 px on the axis (a `shortcut:` comment states the limit), so a valid size always exists.
- `resizeShell` on a collapsed shell answers `Resized` with itself, as a collapsed shell has no size.
- The strip's input names `portCallsCollected` and `guards` as separate fields because the wiring report carries neither; the host or the renderer plan supplies them.

## Known Stubs

None.

## Threat Flags

None. T-122-24 is mitigated: a size outside 120 px to 90% is refused at the command, the separator stops at the bound, a restored size is clamped on open, and the property tests assert no `Resized` or step leaves the bounds. T-122-25 is mitigated: pill and strip text is built from counts, closed tags and `describeDrops`, and a case plants a subject id and a resource in the wiring names, the erased paths and the stop reason and asserts no item carries them. T-122-SC holds: no package installed, the lockfile diff against the base is empty.

## Hand-offs

- Renderers (plans 11 and later) project `sessions.shell.state` and `.theme`, call `toggle`, `place`, `resize`, `cycleTheme` and `collapse`, read the viewport-bound maximum from `sizeBounds` for `aria-valuemax`, and pass `sessions.isMac` to `pillView` and `toggleHint`.
- `stripItems` needs the renderer to hand `portCallsCollected`, `guards` and the latest record's `erased`; a part it cannot hand is `undefined` and reads as unknown.
- The tablist's scroll-into-view below 480 px is the renderer's (plan 17).

## Self-Check: PASSED

- Files exist: `Shell.ts`, `Tabs.ts`, `Pill.ts`, `StatusStrip.ts`, `test/state/{Shell.test.ts,Shell.property.test.ts,Tabs.test.ts,Pill.test.ts,StatusStrip.test.ts}`, `122-10-base.sha`.
- Commits `650eba44d`, `c4b9bab15`, `f2187fe60`, `da22fde63`, `dbe95870e` are ancestors of HEAD; `commits: 5` is `git rev-list --count 370c22de5..dbe95870e`.
