---
phase: QD-122-dock-island
plan: 11
subsystem: devtools-ui
tags: [island, grid, roving-focus, virtual-window, follow-tail, live-region, alert, fast-check, testclock]

requires:
  - phase: QD-122-dock-island
    provides: "the public model names (entryKey, applyFilters, verdictOf, dropTotal, explanationAlert, announcesStop, recordStop, noStops, makeExternalStore) from plans 02 to 04; the package, the state directory and its Stryker scope from plans 08 to 10"
provides:
  - "Grid.ts: ROW_HEIGHT, OVERSCAN, visibleRows, gridWindow, GridCommand, GridKeyEvent, gridKey, ariaRowIndex, ariaRowCount, survivingNeighbour, GridFollow, FOLLOWING, FollowEvent, followAfter"
  - "GridSession.ts: makeGridSession and GridSession (focusKey, follow, keys and window stores; key, focusRow, viewport, scrolled, jumpToLatest)"
  - "Announcer.ts: POLITE_INTERVAL, VerdictCounts, summarise, Announcer, AnnouncerModel, makeAnnouncer (polite and alert as stores)"
  - "test/support/timelines.ts: stored, orphan, timelineOf, keysOf over the model's own fold"
affects: [QD-122 plan 17 (renderers project the session and the announcer), plans 15 and 16 (spike C1 and C3 run both candidates over these rules), plan 30 (UI-SPEC)]

actuals:
  tokens: 18500
  tasks: 3
  commits: 6

tech-stack:
  added: []
  patterns:
    - "focus and the follow anchor are entry keys, handed to the nearest surviving neighbour when their entry leaves the filtered list; an index is never held"
    - "a window is arithmetic over a fixed 28 px row height, bounded to visible + 2 * OVERSCAN rows plus the one focused row"
    - "an announcer reads three ReadableStore halves, so a real DockModel fits and a test moves each store itself; time is Schedule.spaced under the fiber's Clock"
    - "a new stop publishes even when its sentence equals the last, so a screen reader announces it again; an equal stop read again notifies nothing"

key-files:
  created:
    - packages/devtools-ui/src/state/Grid.ts
    - packages/devtools-ui/src/state/GridSession.ts
    - packages/devtools-ui/src/state/Announcer.ts
    - packages/devtools-ui/test/state/Grid.test.ts
    - packages/devtools-ui/test/state/Grid.property.test.ts
    - packages/devtools-ui/test/state/GridSession.test.ts
    - packages/devtools-ui/test/state/Announcer.test.ts
    - packages/devtools-ui/test/support/timelines.ts
    - .planning/phases/QD-122-dock-island/122-11-base.sha
  modified: []

key-decisions:
  - "Ctrl+End answers Follow and the session moves focus to the last filtered row; plain End answers Move to the last row of the visible list and then returns to Following, as the UI contract lists End among the ways back to Following"
  - "A key with Ctrl held is handled only for Home and End, so a browser's Ctrl shortcuts are never swallowed; ArrowUp at the first row and ArrowDown at the last answer Move with the same key, so the renderer still prevents the page scroll"
  - "When nothing of the previous list survives, or the previous list did not hold the focus, the newest row takes focus (where a followed tail sits); an empty list answers no focus"
  - "An anchor whose entry is evicted moves to its nearest surviving neighbour, and to Following when the list is empty"
  - "The session also takes viewport(scrollTop, viewportHeight), because Home, End and a page need the visible rows; the plan's scrolled(atBottom) anchors to the top visible row"
  - "The announcer counts only decision records that arrive after it is built; an obligation outcome with no decision (verdict Unknown) is not a verdict and is not counted; the backlog present at mount is not announced"
  - "AtLeast { 0 } (an unknown gap with nothing known) adds no drop clause: the UI contract states no words for it"
  - "Drop growth is the total since the last announcement, not a second subscription: a ledger that reset counts again from zero, and drops with no record say nothing and wait for the next one"
  - "The alert empties when the dock leaves a stop, so the same stop after a restart is a change a screen reader announces; a stop's identity is an equal explanation value, because the model recomputes the explanation for reasons that do not change which stop it names"

requirements-completed: [DVISL-04]

duration: 22 min
completed: 2026-12-06
plan_head_before: 7c4a0b152a2398a5e18b12fc8314ed606651c74f
plan_head_after: 8511cdc10a8d86377b234ffbe4326b4f5cbbf14e
commits: 6
status: complete
---

# Phase QD-122 Plan 11: The grid's window, focus and follow rules, and the throttled announcer Summary

**The log grid's window, roving focus by entry key, eviction hand-off, follow versus anchored, and the polite summary (at most one text per 3 s under `Schedule.spaced`) with the once-per-stop alert are decided by pure, fast-checked, mutation-tested state that imports neither React nor Effect UI.**

## Tasks

1. **Task 1 (tracer): one keypress end to end** - `61299d978`. `Grid.ts` (the window, `gridKey`, the ARIA numbers) and `GridSession.ts` (focus key, keys and window stores, `key`, `focusRow`, `viewport`). Tracer: a session over a 50-entry snapshot with focus on entry 10; ArrowDown moves the focus key to entry 11's key, and a scroll that excludes row 11 still answers it as `extra`. Tracer gate: the task's `<verify>` (the GridSession test and `tsc -b packages/devtools-ui`) passed on the committed tree before expansion.
2. **Task 2 (tdd): every key, eviction, follow, anchoring, properties** - RED `fff53b8b7` (the follow and neighbour names did not exist: `Grid.test.ts` failed to import, and the session cases for `follow`, `scrolled` and `jumpToLatest` failed), GREEN `076fb2a07`. The window, key and ARIA cases passed at once in the RED commit, because task 1 already carried those functions.
3. **Task 3 (tdd): the announcer** - RED `502d391f8` (the module was absent; confirmed by hiding the file and watching the test fail to resolve), GREEN `30ac0b557`.
4. **Mutation hardening** - `8511cdc10` (a refactor of `Enter` plus tests for the survivors the first Stryker run listed).

## What was built

- **Window.** `[floor(scrollTop / 28) - 8, floor(scrollTop / 28) + visible + 8)` clamped to the rows there are; the first visible row is clamped so a stale scroll offset after evictions shows the tail. `extra` is the focus index when it is a row outside the window. A negative, `NaN` or infinite measurement reads as zero.
- **Keys.** ArrowUp and ArrowDown one row, PageUp and PageDown `max(1, pageSize - 1)` rows, Home and End the visible list's ends (the whole list when nothing is measured yet), Ctrl+Home the first filtered row, Ctrl+End `Follow`, Enter `Inspect` for the focused key, anything else `undefined`. An absent or evicted focus reads as the position before the first row.
- **Eviction.** `survivingNeighbour` answers the next newer surviving entry, else the next older one. The session applies it to the focus and to an anchor on every change of the filtered list, so focus is always in the list, or absent exactly when the list is empty.
- **Follow.** `GridFollow = Following | Anchored { key }` with `followAfter` over `Focused | ScrolledAway | ReachedLatest`. It returns the same value when nothing changed, so a store holding it does not notify. The session has no input named for the store's pause, so anchoring is independent of it by construction (one case republishes a frozen snapshot).
- **Announcer.** `summarise` is the UI contract's sentence. `makeAnnouncer` counts new decision records by verdict in the timeline listener, and one fiber forked in the caller's scope runs `Effect.repeat` on `Schedule.spaced("3 seconds")`, publishing and resetting when the counts are non-empty. The alert reads `explanationAlert` and applies the model's `announcesStop` and `recordStop`.

## Window-cap arithmetic against spike criterion C1

C1 judges `row_elements_max <= 100`. A window is at most `visible + 2 * OVERSCAN` rows, plus the one focused row: `visible + 17`, and the header row is one more element, so `visible + 18` elements in all. With `visible = ceil(viewportHeight / 28)`:

| Grid viewport | visible | Row elements (incl. header) |
|---------------|---------|-----------------------------|
| 336 px (a 320 px dock less its chrome, rounded up) | 12 | 30 |
| 600 px (a full 600 px dock, an upper bound for its grid) | 22 | 40 |
| 972 px (90% of a 1080 px viewport) | 35 | 53 |

The bound holds for 100 elements while `visible <= 82`, a grid 2,296 px tall, so no dock size the shell allows under a 1080 px viewport comes near it, and the count does not grow with the 5,000-row backlog (a property test pins `end - start <= visible + 2 * OVERSCAN` and the rendered count with `extra` at most one more, over 0 to 6,000 rows). The cells of a row are not rows: C1 counts row elements.

## Overscan and throttle changes

None. Overscan stays 8 rows and the throttle 3 s (`POLITE_INTERVAL`). The first summary can wait up to 3 s after its first record, which is inside the UI contract's "at most once per 3 s".

## Verification

`pnpm vitest run --project devtools-ui` (15 files, 279 tests), `pnpm exec tsc -b packages/devtools-ui`, `tsc -p tsconfig.test.json --noEmit` (no error under `packages/devtools-ui`; the repo's 14 are the plan-05 red window under `packages/devtools`), `pnpm lint` (no warning in `packages/devtools-ui`; house-style 829 files clean) pass. The lockfile diff against the base is empty. Acceptance greps: `ROW_HEIGHT = 28` 1, react or `effect/ui` imports in `Grid.ts` and `GridSession.ts` 0, `fc.assert|fc.property` lines in the property file 10, `Schedule.spaced` in `Announcer.ts` 1, `setTimeout|setInterval|Date.now` outside comments 0, `TestClock` in the announcer test 25, an eviction case named "keeps the same focus key when ten entries ahead of the focused row are evicted".

Stryker (`stryker.devtools-ui.mjs`, the three files): 94.72% (305 killed, 16 survived, 1 uncovered; break threshold 80). Survivors are equivalent by construction: unreachable `undefined` branches under `noUncheckedIndexedAccess` (`Grid.ts` 108 and 111), an `indexOf(undefined)` that is already -1 (`Grid.ts` 104, `GridSession.ts` 79), a guard that a second clause already makes redundant (`Grid.ts` 65, 152, 156, 157), a bucket guard whose mutant writes to an unread key (`Announcer.ts` 125), the alert store's initial string that the first `onExplanation` overwrites (112), the identity of a stop that is `undefined` until set (145, 147), a branch that sets the same value (`GridSession.ts` 97), a window comparison whose mutant only adds a notification the cases do not observe at one field (53), and the `Follow` arm's `?? ""`, unreachable because `gridKey` answers nothing over an empty list.

**Red window (plan 05).** The repo-wide `pnpm typecheck` still fails only on the 14 `GateInstance` literals under `packages/devtools/test`; none is in `packages/devtools-ui`.

## Deviations from Plan

### Auto-fixed Issues

None.

### Judgement calls inside the plan's latitude

- **The announcer keeps its counts in closure variables, not a `Ref`.** The plan names a `Ref`; the timeline listener runs outside any fiber, and effect's `Ref` has no synchronous write (`makeUnsafe` and `getUnsafe` only), so a `Ref` would need `Effect.runSync` inside the listener. The state is per announcer, in the constructor's closure, as the model's silence window and stores hold theirs. The counts are three integers, so the T-122-26 mitigation (no per-record allocation retained) holds.
- **`AnnouncerModel` is three `ReadableStore`s, not `Pick<DockModel, ...>`.** `DockModel.timeline` is a `TimelineStore`, which a test cannot double without the whole store; a `DockModel` still satisfies the narrower type, and one case runs the announcer over a real `makeDockModel`.
- **`GridSession` gained `viewport` and `keys` and `window` stores** beyond the plan's list, because Home, End and a page need the visible rows, the renderer needs the rows to render, and `aria-rowcount` needs the filtered count.
- **`alert.publish`, not `set`, on a new stop**, so the ledger rule is observable: an equal sentence for a new stop still notifies. Without it the ledger would have been invisible and a mutation run showed it.

## Known Stubs

None.

## Threat Flags

None. T-122-26 is mitigated: one fiber, one text change per 3 s whatever the record rate (a flood case asserts at most 10 changes in 30 s of 50 records a second), counts are three integers. T-122-27 is mitigated: both regions' texts are counts or the model's fixed sentences, and a case plants a subject id in records and a stack in a stop reason and asserts neither region carries them. T-122-28 is mitigated: the window is bounded by a property test and the focused row adds at most one. T-122-SC holds: no package installed, the lockfile diff against the base is empty.

## Hand-offs

- Plan 17's renderers create the session and the announcer in their own scope (no mount edit here), call `session.viewport` and `session.scrolled` from the scroller, call `session.key` from the row's `keydown` and prevent default on any answer other than `undefined`, open the inspector on `Inspect { key }`, and render the announcer's two stores in the always-present `role="status"` and `role="alert"` nodes.
- A renderer scrolls the focused row into view itself: the session's `window` carries it as `extra`, so it is mounted, but the session holds no scroll offset to move.
- `Jump to latest · {n} new` needs a count the session does not hold: `Anchored { key }` names the anchor, and the number of rows newer than it is `keys.length - 1 - keys.indexOf(key)`, left to the renderer plan.
- The key event is `{ key, ctrlKey }` as the plan states; a renderer should not pass an event with Alt or Meta held, so a browser's own shortcut is never taken.

## Self-Check: PASSED

- Files exist: `Grid.ts`, `GridSession.ts`, `Announcer.ts`, `test/state/{Grid.test.ts,Grid.property.test.ts,GridSession.test.ts,Announcer.test.ts}`, `test/support/timelines.ts`, `122-11-base.sha`.
- Commits `61299d978`, `fff53b8b7`, `076fb2a07`, `502d391f8`, `30ac0b557`, `8511cdc10` are ancestors of HEAD; `commits: 6` is `git rev-list --count 7c4a0b152..8511cdc10`.
