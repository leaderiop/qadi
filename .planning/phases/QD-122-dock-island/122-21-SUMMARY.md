branch: react
struck: effect-ui
---
phase: QD-122-dock-island
plan: 21
subsystem: devtools-ui
tags: [island, react, tests, mapping-table, happy-dom, owner-rows]

requires:
  - phase: QD-122-dock-island
    provides: "the shell, log, stop cards, announcer and status strip (plans 11 to 20), mountDock and the grid"
provides:
  - "the Log's counts line, the partner key, Space to select and the timeline stop card above Inspector, Policies and Simulator, each with tests in pure state and through the mounted dock"
  - "test/ported/: 12 ported test files, 145 original titles mapped one by one in 122-test-map-shell.md"
  - "test/support/fixtures.ts: the shared builders, doubles and driving steps for the ported tests"
  - "test/dock/StoppedBox.test.ts: the stop card drawn from a view (the empty-reason cases no source can make)"
  - "the log's erased mark carries its test id and title again (Log.tsx)"
affects: [QD-122 plan 22 and 23 (the panel and guards maps), plan 29 and 34 (delete the old files only when every title is mapped)]

key-files:
  created:
    - packages/devtools-ui/test/support/fixtures.ts
    - packages/devtools-ui/test/dock/StoppedBox.test.ts
    - packages/devtools-ui/test/ported/Dock.test.ts
    - packages/devtools-ui/test/ported/DecisionLog.test.ts
    - packages/devtools-ui/test/ported/DockFrame.announce.characterisation.test.ts
    - packages/devtools-ui/test/ported/DockFrame.stops.characterisation.test.ts
    - packages/devtools-ui/test/ported/DockFrame.renders.test.ts
    - packages/devtools-ui/test/ported/ConfigureFirstRender.characterisation.test.ts
    - packages/devtools-ui/test/ported/Lifetimes.test.ts
    - packages/devtools-ui/test/ported/TimelineNotice.test.ts
    - packages/devtools-ui/test/ported/TimelineNotice.drops.test.ts
    - packages/devtools-ui/test/ported/StopNotices.characterisation.test.ts
    - packages/devtools-ui/test/ported/DiagnosticsNotice.test.ts
    - packages/devtools-ui/test/ported/StopNotice.test.ts
    - .planning/phases/QD-122-dock-island/122-test-map-shell.md
    - .planning/phases/QD-122-dock-island/122-21-base.sha
  modified:
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/state/Grid.ts
    - packages/devtools-ui/src/state/GridSession.ts
    - packages/devtools-ui/src/state/LogRow.ts
    - packages/devtools-ui/src/state/StopCard.ts
    - packages/devtools-ui/test/support/mountDock.ts

key-decisions:
  - "A changed expectation no owner row names is not changed: six titles stopped at a checkpoint, and the owner decided each on 2026-12-06 (below); all six are ported"
  - "The partner key is plain p (decided autonomously): no grid, tab or toggle key uses it and a Ctrl, Alt or Meta chord is never the grid's"
  - "The partner key reuses the Inspect command and the session focuses its target; Space joins Enter in the one key-table arm"
  - "Hook and Activity cases are re-read at the mount: StrictMode is mountDock's remount, a re-render is a configure, a hidden Activity that returns rebuilt is a dock mounted again"
  - "A React Profiler cannot wrap the island's own root, so a commit count is a count of DOM mutations (MutationObserver) under the root"

requirements-completed: []

metrics:
  duration: "about four sessions"
  completed: 2026-12-06

actuals:
  tokens: 62227
  tasks: 3
  commits: 5

status: complete
commits: 5
plan_head_before: 260d66e2e4172cd21de99f8960e37787380eda31
plan_head_after: 36a2b909c23254bdac30a1da97bd69d492b0f947
---

# Phase QD-122 Plan 21: Renderer plan 7c part one, the shell, log, stop and announcement tests ported Summary

**Twelve old React test files are ported into the island and all 145 original titles map to a passing island test; the six titles that stopped at a checkpoint are ported against the owner's 2026-12-06 decisions, which added a pair partner key, Space to select, a Log counts line and the timeline stop card above four screens.**

## What was written

- **Branch:** `react`; the Effect UI branch is struck.
- **Ported files** (`packages/devtools-ui/test/ported/`): `DockFrame.announce.characterisation` (10 tests), `DockFrame.stops.characterisation` (3), `DockFrame.renders` (3), `DecisionLog` (9), `Dock` (45), `ConfigureFirstRender.characterisation` (11), `Lifetimes` (12: both lifetime files), `TimelineNotice` (13), `TimelineNotice.drops` (6), `StopNotices.characterisation` (11), `DiagnosticsNotice` (14), `StopNotice` (4). Plus `test/dock/StoppedBox.test.ts` (3) for the stop card drawn from a view.
- **The map** (`122-test-map-shell.md`): 145 rows, one per original `it(` title of the twelve files and of `DevtoolsDock.test.tsx` outside lines 711 to 1278. A script checked each original title appears once and each island title exists in its file: 145 rows, 145 mapped, 0 blocked, 0 mismatches.
- **The old files in `packages/devtools/test/react/` are not edited.**

## The owner's decisions of 2026-12-06 and what each added

Each new behavior was written test first; the new tests were run against the old source (six source files reverted by path, then restored) and 20 of them failed for the reason named, before the code was applied. C4 and C6 are value changes with no code, so they passed on the old source as expected.

| # | Decision | Behavior and where it lives | Island test |
| - | -------- | --------------------------- | ----------- |
| 1 | The pair badge moves to the partner, from either end | `p` (`PARTNER_KEY`) on a focused Log row moves focus and selection to the row's pair partner, as Enter does for a row (selects it, opens the Inspector). A row with no partner, or whose partner is evicted from the window or hidden by the filter, does nothing. The grid keeps its one tab stop. The rule is `pairPartner` and the `gridKey` arm in `src/state/Grid.ts`; `GridSession` supplies the filtered rows and focuses the target on `Inspect`. A family of three is walked round, so every member is reachable. The pair cell has `title` and the row's first cell a visually hidden span, both `Press p to move to the other row of this pair.` (`pairHint`, `src/state/LogRow.ts`). **Key choice decided autonomously.** | `Dock` "the pair badge moves to the partner, from either end" and "the partner key does nothing on a row alone…"; `Grid.test`, `GridSession.test`, `LogRow.test` |
| 2 | Reports counts of the whole timeline | A muted counts line in the Log toolbar, `data-testid="qadi-counts"`, the old dock's words: `N decisions · N denied · N errors` and `· N unattached` only when an outcome has no decision. `countsLine`, `src/state/LogRow.ts`, read from `dock.counts` (the whole timeline, not the filtered rows). | `Dock` "reports counts of the whole timeline" and "the counts of the whole timeline do not narrow with the filter"; `LogRow.test` |
| 3 | Selects on Space | `" "` joins Enter in `gridKey`'s one `Inspect` arm. | `DecisionLog` "selects on Space"; `Grid.test`, `GridSession.test` |
| 4 | C4 and C6 | Ported with the approved values, listed below. | `ConfigureFirstRender` C4 and C6 |
| 5 | TN2: the stop card on four screens | `timelineStopCardAbove(tab, explanation)` (`src/state/StopCard.ts`, one closed row per tab) answers the timeline's card for Inspector, Policies and Simulator; `OpenDock` in `Shell.tsx` draws it first in the tabpanel. The Log draws its own, as before. Roles, Services and Guards draw none. The card has no alert role: the root keeps its one `role="alert"` on every tab. | `TimelineNotice` TN2 (two tests); `StopCard.test` |

### Old and new values under the owner's approval (C4, C6)

| Row | Old | New |
| --- | --- | --- |
| C4, mounted once | subscribe calls `2` | `1` |
| C4, mounted again (StrictMode) | subscribe calls `3` | `2` |
| C6, a capacity of 50 | first render `0@500`, then `1@50` | first read `1@50`, and `1@50` after the settle |
| C6, no capacity handed (the same title's second case) | `0@500`, then `1@500` | `1@500` from the first read; **flagged**: the owner's text names the bounded case, and this is the same mechanism for the other line of the same title |

C4's other assertions hold unchanged (every line reads `gates=Failed[]`, no listener stays live).

## Verification (exit codes)

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (454 files, 10557 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` (901 files clean) | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |

Also run: `pnpm exec vitest run --project devtools-ui` (51 files, 731 tests), `oxlint packages/devtools-ui` (clean). `pnpm-lock.yaml` is unchanged against `122-21-base.sha`. `/usr/bin/grep -c 'name: "React"'` over the ported files prints 0.

## Task commits

1. Task 1 (tracer), `d1977804b`: the announce file ported end to end with its first ten map rows; verified before expanding.
2. Task 2, `97f49fad8`: the dock, log, stops, renders, configure and two lifetime files, plus the erased-mark fix and their map rows.
3. Task 3, `f40f1e04a`: the stop-notice, timeline-notice, drops, diagnostics-notice and hook files, `StoppedBox.test.ts`, and the complete map.
4. Checkpoint, `070081215`: the six blocked rows recorded for the owner.
5. Owner decisions, `36a2b909c`: the five decisions implemented test first, the six rows ported and the map completed.

## Changes by owner row (file, title, old, new)

The per-title detail is the map's "Change" column; the expectations that actually changed are:

**Row 2 (mount and queries, every file).** `DevtoolsDock`/notice components become `mountDock` (`mountIsland` with the real renderer); queries are `within(root)` role queries; `rerender` with new props is `handle.configure`; StrictMode is `mountDock(…, true)`; a hidden `Activity` that returns rebuilt is a dock mounted again. `DockFrame.renders` R1 to R3: old a `Profiler` commit count -> new a `MutationObserver` mutation count (zero while the status stays Live, positive on a stop). `ConfigureFirstRender` C7 to C9: old `Activity` swaps -> new `configure` swaps; the first registry's subscribe count (1) is not asserted in C8 and C9 because each `configure` that hands a registry subscribes it. `TimelineLifetime`/`DiagnosticsLifetime`: the hook rules are read at the mount; counts kept.

**Row 4 (`tab` role) and row 5 (`Guards`).** `getByRole("button", { name: "Services" })` -> `getByRole("tab", …)`; `"React"` -> `"Guards"` in `Dock` (the registry cases), `TimelineNotice`, `TimelineNotice.drops` (TD5) and the lifetime files.

**Row 6 (grid rows).** `Dock`, `DecisionLog`: table rows and cells -> `row`/`gridcell` read by column class; `qadi-log-empty` and `No decisions to show.` -> the explanation's own title card; `data-verdict` on a row -> the `qd-verdict--{allow,deny,error}` class of the verdict tag; the row's tab stop is the one roving `tabindex=0`.

**Row 7 (lens toggle).** `Dock` "subscribes to nothing and says where guards come from when handed no registry": the Guards tab's pick button disabled -> the toolbar `Lens` toggle `aria-disabled="true"`.

**Row 12 (one sentence in the alert).** `DiagnosticsNotice` N4, N5, N7, N11, N12; `StopNotices.characterisation`; `TimelineNotice` TN3: the alert text old = the lead and the whole body -> new = the model's one sentence; the rest of today's words is on the card as plain text; the reason block is a collapsed `details` after Restart; `data-announce`, `data-sampled` and the per-box `role=alert` are gone; the test ids become `qadi-stop-card`, `qadi-stop-restart`, `qadi-stop-reason`. The strings are unchanged.

**Row 13 (throttled summaries and the once-per-stop alert).** `DockFrame.announce` A1 to A5, `DockFrame.stops` DS1 to DS3, `TimelineNotice` TN4, TN6 to TN8, TN10, `DiagnosticsNotice` N9, N12, N13: the alert is the root region; a stop is announced once whichever screen is open; the run announces one sentence where the old boxes announced two. N13: the Starting copy is plain text and no longer in a polite region. TN4's old identity assertion (the same notice element between timeline tabs) is not made, because the card is one element per screen.

**Row 14 (drops line in the strip).** `TimelineNotice.drops` TD1 to TD6: read from the strip's last item with `describeDrops`' words unchanged. TD1 and TD6: old = no line when lossless -> new = `no records lost` (muted). TD5: old = the line on four tabs and no other -> new = the strip on every tab.

**Owner decisions of 2026-12-06.** TN2 old: a notice slot first in the dock body on four screens (`qadi-timeline-notice-slot`), none elsewhere -> new: the `qadi-stop-card` first in the tabpanel on Inspector, Policies and Simulator, the Log's own card on the Log, none elsewhere, one root alert always. The rest are in the table above.

## Flagged for the owner's review (kept, but not named by a row)

These were ported with the island's value and are listed here and in the map, not blocked, because the rule they protect holds and the old value cannot exist in an island with no inline style and one tabpanel: `Dock` "carries its own typography and colours…" and "contains a long value…" (inline style -> the adopted stylesheet's rules, read from `ISLAND_CSS`); `TimelineNotice` TN5, TN9, TN12, TN13 and `StopNotices` Restart rows (the `qadi-dock-body` focus target -> the tabpanel, `tabindex=-1` -> `0`, inline outline -> the stylesheet's `:focus-visible` ring); `DiagnosticsNotice` N10 (`tabIndex -1` and `padding 12` not asserted; `data-diagnostics-status` kept), N14 (ring offset `-2px` -> `2px`, the one focus token); N8 (the `aria-label` null check is kept, an inline-outline-empty check is vacuous). Also: C6's second case (`1@500` from the first read, above).

## New strings and keys for plan 30

Plan 21's text has no rule that requires `122-UI-SPEC.md` to change, so it is not edited; plan 30 reconciles it.

- **Key reference, Grid row:** add `Space` (selects, as Enter) and `p` (moves focus and selection to the focused row's pair partner; a row with no partner does nothing).
- **Copy:** `Press p to move to the other row of this pair.` (the pair cell's `title` and a visually hidden span in the first cell of a paired row).
- **Copy:** the counts line in the Log toolbar, `N decisions · N denied · N errors` plus `· N unattached` when an outcome has no decision.
- **Stop card placement:** the timeline's stop card also stands first in the tabpanel on Inspector, Policies and Simulator.

## Deviations from Plan

**1. [Rule 1 - Bug] The erased mark had lost its test id and title.** `RowCells` in `Log.tsx` rendered `(erased)` with neither the `qadi-erased-mark` test id nor the count title the old row asserts, so `DecisionLog` "is marked erased…" could not pass. The span now carries both. (Commit `97f49fad8`.)

**2. [Rule 3 - Blocking] Shared fixtures were moved into `test/support/fixtures.ts`.** `watchAlert`, `stopsAgain`, `cardLed`, `diagnosticsCard` and `timelineCard` were local to the announce file and are needed by four more; they moved there and the announce file imports them.

**3. Two extra test files beyond the plan's list.** `test/dock/StoppedBox.test.ts` draws the stop card from a view, because no source or poll can make a stop with an empty reason and `test/ported/` may not import `react`. `Lifetimes.test.ts` holds both lifetime files.

**4. Existing island expectations amended for the owner's decisions.** `Grid.test.ts`'s "answers nothing for an unhandled key…" listed `" "` among the unhandled keys: removed, since Space is now handled (decision 3), with Space added to the Ctrl and empty-list cases and `P` (capital) added as unhandled. `Grid.property.test.ts` gained `" "` and `"p"` among the keys it tries; its `$match` is unchanged, because the partner key answers `Inspect`. `TimelineNotice.test.ts`'s header and `122-test-map-shell.md`'s TN4 row were re-worded for TN2's new placement.

## Auth gates

None.

## Known Stubs

None added or closed. `.planning/WINDOWS.md` entry 1 (the strip's wiring, port-call, guard and erased inputs) stays open and is not this plan's.

## Threat Flags

None. The new key reads only keys and evaluation ids the grid already holds, and every new string reaches the DOM as a text node or a `title` attribute.

## Not covered

- `DockFrame.renders` R1's zero is a mutation count under the root, not a React commit count; a re-render that changes no DOM would pass it.
- No real browser run: the ring, containment and placement rules are read from the stylesheet text (plan 28 owns the Chromium pass). The counts line's wrapping in a narrow toolbar and the partner key under a real screen reader are likewise unchecked.
- The partner key's hint adds a sentence to each paired row's accessible text; whether that is too chatty is a call for plan 28's screen-reader pass.

## Self-Check: PASSED

- Created and modified files exist (checked by path) and commits `d1977804b`, `97f49fad8`, `f40f1e04a`, `070081215`, `36a2b909c` are ancestors of HEAD.
- The map has no BLOCKED row and no `(none yet)`.
