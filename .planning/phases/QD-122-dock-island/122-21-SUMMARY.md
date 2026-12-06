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
    - packages/devtools-ui/test/support/mountDock.ts

key-decisions:
  - "A changed expectation no owner row names is not changed: six titles are left unported and listed as BLOCKED in the map, each with the value that would move"
  - "Hook and Activity cases are re-read at the mount: StrictMode is mountDock's remount, a re-render is a configure, a hidden Activity that returns rebuilt is a dock mounted again"
  - "A React Profiler cannot wrap the island's own root, so a commit count is a count of DOM mutations (MutationObserver) under the root"

requirements-completed: []

metrics:
  duration: "about three sessions"
  completed: 2026-12-06

actuals:
  tokens: 56315
  tasks: 3
  commits: 3

status: blocked
commits: 3
plan_head_before: 260d66e2e4172cd21de99f8960e37787380eda31
plan_head_after: f40f1e04a59bef49835f2e31c88e676699ac0b58
---

# Phase QD-122 Plan 21: Renderer plan 7c part one, the shell, log, stop and announcement tests ported Summary

**Twelve old React test files are ported into the island and every original title has one row in the committed map; six titles are blocked on owner decisions because porting them would move an expectation no owner row names, so the plan stops at a checkpoint rather than complete.**

## What was written

- **Branch:** `react`; the Effect UI branch is struck.
- **Ported files** (`packages/devtools-ui/test/ported/`): `DockFrame.announce.characterisation` (10 tests), `DockFrame.stops.characterisation` (3), `DockFrame.renders` (3), `DecisionLog` (8), `Dock` (41, the `DevtoolsDock` cases outside lines 711 to 1278), `ConfigureFirstRender.characterisation` (9), `Lifetimes` (12: both lifetime files), `TimelineNotice` (11), `TimelineNotice.drops` (6), `StopNotices.characterisation` (11), `DiagnosticsNotice` (14), `StopNotice` (4). Plus `test/dock/StoppedBox.test.ts` (3) for the stop card drawn from a view.
- **The map** (`122-test-map-shell.md`): 145 rows, one per original `it(` title of the twelve files and of `DevtoolsDock.test.tsx` outside lines 711 to 1278; none of 711 to 1278 appears. A script checked each original title appears once and each island title exists in its file (145 rows, 139 mapped, 6 blocked, 0 mismatches).
- **Log.tsx:** the erased mark (`(erased)`) carries `data-testid="qadi-erased-mark"` and a `title` stating the count again.
- The old files in `packages/devtools/test/react/` are not edited.

## Verification (exit codes)

| Gate | Exit |
| ---- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (454 files, 10533 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` (901 files clean) | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |

Also run: `pnpm vitest run --project devtools-ui` twice (51 files, 707 tests, stable), `tsc -p tsconfig.test.json`, `oxlint packages/devtools-ui` (clean). `/usr/bin/grep -c 'name: "React"' packages/devtools-ui/test/ported/*.ts*` prints 0 for every file. `pnpm-lock.yaml` is unchanged against `122-21-base.sha`.

## Task commits

1. Task 1 (tracer), `d1977804b`: the announce file ported end to end with its first ten map rows; verified before expanding.
2. Task 2, `97f49fad8`: the dock, log, stops, renders, configure and two lifetime files, plus the erased-mark fix and their map rows.
3. Task 3, `f40f1e04a`: the stop-notice, timeline-notice, drops, diagnostics-notice and hook files, `StoppedBox.test.ts`, and the complete map.

## Blocked on the owner (not changed, not ported)

Each stops under the standing rule that a changed expectation outside an owner row needs approval. The map holds the same text.

| # | Old file and title | Why it stops | What would move |
| - | ------------------ | ------------ | --------------- |
| 1 | `DevtoolsDock.test.tsx` "the pair badge moves to the partner, from either end" | The island's pair cue is text only; there is no click-through to the partner (the open decision in plan 18's SUMMARY) | Either the badge gains navigation, or the owner approves the row going |
| 2 | `DevtoolsDock.test.tsx` "reports counts of the whole timeline" | The island has no `qadi-counts` line: nothing says `N decisions`, `N errors` or `N unattached`; the pill names allowed, denied and failed only | The three words and the orphan count have no home; either the pill name or the Log toolbar gains them, or the owner approves them going |
| 3 | `DecisionLog.test.tsx` "selects on Space" | The grid's keys are Enter, arrows, Page, Home, End; the old row expects Space to select | `Space selects` -> unhandled, unless the key table gains Space |
| 4 | `ConfigureFirstRender` C4 (registry whose subscribe throws) | The hook retried once, so the old counts are 2 and 3 (StrictMode); the island's mount subscribes once | `2` -> `1` and `3` -> `2` |
| 5 | `ConfigureFirstRender` C6 (`0@500` then `1@50`) | The island's first read is already `1@50` | `0@500` -> `1@50` |
| 6 | `TimelineNotice` TN2 (the notice above four screens and nowhere else) | The island draws the timeline stop card on the Log only, and announces the stop on every tab | The card on Inspector, Policies and Simulator, or approval of Log alone |

## Changes by owner row (file, title, old, new)

The per-title detail is the map's "Change" column; the expectations that actually changed are:

**Row 2 (mount and queries, every file).** `DevtoolsDock`/notice components become `mountDock` (`mountIsland` with the real renderer); queries are `within(root)` role queries; `rerender` with new props is `handle.configure`; StrictMode is `mountDock(…, true)`; a hidden `Activity` that returns rebuilt is a dock mounted again. `DockFrame.renders` R1 to R3: old a `Profiler` commit count -> new a `MutationObserver` mutation count (zero while the status stays Live, positive on a stop). `ConfigureFirstRender` C7 to C9: old `Activity` swaps -> new `configure` swaps; the first registry's subscribe count (1) is not asserted in C8 and C9 because each `configure` that hands a registry subscribes it. `TimelineLifetime`/`DiagnosticsLifetime`: the hook rules are read at the mount; counts kept.

**Row 4 (`tab` role) and row 5 (`Guards`).** `getByRole("button", { name: "Services" })` -> `getByRole("tab", …)`; `"React"` -> `"Guards"` in `Dock` (the registry cases), `TimelineNotice`, `TimelineNotice.drops` (TD5) and the lifetime files.

**Row 6 (grid rows).** `Dock`, `DecisionLog`: table rows and cells -> `row`/`gridcell` read by column class; `qadi-log-empty` and `No decisions to show.` -> the explanation's own title card (`mounted with no source…`, `clearing empties the view`); `data-verdict` on a row -> the `qd-verdict--{allow,deny,error}` class of the verdict tag; the row's tab stop is the one roving `tabindex=0`.

**Row 7 (lens toggle).** `Dock` "subscribes to nothing and says where guards come from when handed no registry": the Guards tab's pick button disabled -> the toolbar `Lens` toggle `aria-disabled="true"`.

**Row 12 (one sentence in the alert).** `DiagnosticsNotice` N4, N5, N7, N11, N12; `StopNotices.characterisation`; `TimelineNotice` TN3: the alert text old = the lead and the whole body -> new = the model's one sentence (`Timeline stopped. The source failed with an unexpected error and is no longer delivering decisions.`, and the two diagnostics sentences); the rest of today's words is on the card as plain text; the reason block is a collapsed `details` after Restart (old order: alert, reason, Restart); `data-announce`, `data-sampled` and the per-box `role=alert` are gone; test ids `qadi-timeline-notice`, `-stopped`, `-reason`, `-restart` and the diagnostics equivalents become `qadi-stop-card`, `qadi-stop-restart`, `qadi-stop-reason`. The strings are unchanged.

**Row 13 (throttled summaries and the once-per-stop alert).** `DockFrame.announce` A1 to A5, `DockFrame.stops` DS1 to DS3, `TimelineNotice` TN4, TN6 to TN8, TN10, `DiagnosticsNotice` N9, N12, N13: the alert is the root region; a stop is announced once whichever screen is open (old: on the first visit to a screen with a notice, TN8 and A4); the run announces one sentence where the old boxes announced two because the model names the timeline stop before the diagnostics stop; the diagnostics' own second stop is announced when it is the model's explanation. N13: the Starting copy is plain text and no longer in a polite region.

**Row 14 (drops line in the strip).** `TimelineNotice.drops` TD1 to TD6: read from the strip's last item with `describeDrops`' words unchanged. TD1 and TD6: old = no line when lossless -> new = `no records lost` (muted). TD5: old = the line on four tabs and no other -> new = the strip on every tab.

## Flagged for the owner's review (kept, but not named by a row)

These were ported with the island's value and are listed here and in the map, not blocked, because the rule they protect holds and the old value cannot exist in an island with no inline style and one tabpanel: `Dock` "carries its own typography and colours…" and "contains a long value…" (inline style -> the adopted stylesheet's rules, read from `ISLAND_CSS`); `TimelineNotice` TN5, TN9, TN12, TN13 and `StopNotices` Restart rows (the `qadi-dock-body` focus target -> the tabpanel, `tabindex=-1` -> `0`, inline outline -> the stylesheet's `:focus-visible` ring); `DiagnosticsNotice` N10 (`tabIndex -1` and `padding 12` not asserted; `data-diagnostics-status` kept), N14 (ring offset `-2px` -> `2px`, the one focus token); N8 (the `aria-label` null check is kept, an inline-outline-empty check is vacuous).

## Deviations from Plan

**1. [Rule 1 - Bug] The erased mark had lost its test id and title.** `RowCells` in `Log.tsx` rendered `(erased)` with neither the `qadi-erased-mark` test id nor the count title the old row asserts, so `DecisionLog` "is marked erased…" could not pass. The span now carries both. No other source file changed. (Commit `97f49fad8`.)

**2. [Rule 3 - Blocking] Shared fixtures were moved into `test/support/fixtures.ts`.** `watchAlert`, `stopsAgain`, `cardLed`, `diagnosticsCard` and `timelineCard` were local to the announce file and are needed by four more; they moved there and the announce file imports them.

**3. Two extra test files beyond the plan's list.** `test/dock/StoppedBox.test.ts` draws the stop card from a view, because no source or poll can make a stop with an empty reason (the model's reasons are `Cause.pretty` text, never empty) and `test/ported/` may not import `react`. `Lifetimes.test.ts` holds both lifetime files.

## Auth gates

None.

## Known Stubs

None added or closed. `.planning/WINDOWS.md` entry 1 (the strip's wiring, port-call, guard and erased inputs) stays open and is not this plan's.

## Threat Flags

None. The only source change draws a count as a title attribute and text.

## Not covered

- The six blocked titles above have no island test until the owner decides.
- `DockFrame.renders` R1's zero is a mutation count under the root, not a React commit count; a re-render that changes no DOM would pass it.
- No real browser run: the ring, containment and placement rules are read from the stylesheet text (plan 28 owns the Chromium pass).

## Self-Check: PASSED

- Created files exist (checked by path) and commits `d1977804b`, `97f49fad8`, `f40f1e04a` are ancestors of HEAD.
- The plan is not marked complete: STATE and ROADMAP are not advanced and no requirement is marked complete, because six titles are unmapped.
