---
phase: QD-124-explaining
plan: 19
subsystem: devtools-ui
tags: [devtools, log-grid, points, a11y]
requires:
  - phase: QD-124-explaining
    provides: "erasedText (plan 07); the Inspector sub-views (plan 15)"
provides:
  - "LogRowView traceId, spanId, policy, erasedDetail and idDescription"
  - "a nine-column log grid (id, policy) hiding by container query"
  - "PointsSession: point A and B by entryKey, the m and c keys, the Mark and Compare buttons"
affects: [124-20 Changes tab, 124-25 records, 124-28 Chromium check]
tech-stack:
  added: []
  patterns: ["a per-mount session built in Renderer.tsx beside the grid session and handed to the Shell and the Log"]
key-files:
  created:
    - packages/devtools-ui/src/state/PointsSession.ts
    - packages/devtools-ui/test/state/PointsSession.test.ts
    - packages/devtools-ui/test/dock/LogColumns.test.ts
  modified:
    - packages/devtools-ui/src/state/LogRow.ts
    - packages/devtools-ui/src/state/Grid.ts
    - packages/devtools-ui/src/state/GridSession.ts
    - packages/devtools-ui/src/dock/Log.tsx
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
key-decisions:
  - "The id cell's column class is `qd-col-id` (was `qd-col-evaluation`), so every selector in the island tests moved with the header"
  - "Compare's disabled reason order is no selection, no point A, selected is A"
  - "A row that is both points reads `A` (one tag per row); the Changes tab reports SamePoint"
  - "The erased mark keeps its existing `title` text; the new description span and aria-describedby carry erasedText (see Deviations)"
requirements-completed: []
duration: 25min
completed: 2026-12-08
status: complete
commits: 3
plan_head_before: ed82503d012409cc3f38cbcd82bad3d1c122c86b
plan_head_after: 3c1f023c067ae4c1b193ee488cadc706d65bec75
actuals:
  tokens: 15400
  tasks: 3
  commits: 3
---

# Phase 124 Plan 19: Log id, policy and erased columns, and point marking Summary

**The log grid gains `id` and `policy` columns with accessible id and erased descriptions, and a per-mount `PointsSession` marks point A and B by entry key through the plain `m` and `c` keys and two toolbar buttons that say why they cannot act.**

## Accomplishments

- `LogRowView` carries `traceId`, `spanId`, `policy` (`policyRef`, `inline`, blank for an unattached outcome) and `erasedDetail` (`erasedText`, from `@qadi/devtools`); `idDescription` words `trace {t} · span {s}`.
- Nine columns, one template; `policy` goes below 720px, `ms` and `id` below 560px, `pair` below 400px, by container queries only.
- The id cell and the erased mark each hold a visually hidden description span with a per-mount id, referenced by `aria-describedby`; the id cell mirrors it in `title`.
- `PointsSession` (state, no framework): `mark`, `compare`, `clear`, the announcements, `pointTag`, `markButton`, `compareButton`. The Log announces through the shell's announcer; the words live in state.
- `GridCommand` is `Move | Inspect | Follow | Mark | Compare`; `MARK_KEY` and `COMPARE_KEY` are plain keys (Ctrl, Alt or Meta answer nothing).
- Marking writes only the points store; a DOM test pins the timeline snapshot identity across mark, compare and clear (T-124-42). The erased description is `erasedText` output, classes and counts and paths only (T-124-41).

## Task Commits

1. Task 1 (tracer): `eb9d1cf56` row view, nine columns, descriptions, `m`, session, buttons, tracer DOM test
2. Task 2: `95ab121b3` points rules, key bindings, button reasons, row view tests
3. Task 3: `3c1f023c0` header and cell-count pins, template and breakpoint assertions

Tracer gate (auto mode not asserted; interactive end-of-phase mode, automated verify): the verify command re-ran green before the expansion.

## Owner-approved expectation changes (D-21, 124-CONTEXT.md first round)

- `test/dock/Log.test.ts`: header cells `evaluation` to `id`, `policy` added; cells per row 8 to 9; `.qd-col-evaluation` selectors to `.qd-col-id`; the 560px hiding pin moved to the id column; a 720px pin for `policy` added.
- `test/dock/Panels.test.ts` and `test/ported/Dock.test.ts`: the same selector and helper-name rename only (`column(dock, "id")`), expected values unchanged.
- `test/support/fixtures.ts`: `column` accepts `id` and `policy`; its doc comment names nine columns.

## Plan-directed and mechanical test edits (not expectation changes)

- `test/dock/Shell.test.ts`: the hand-built `Dock` props gain the new required `points` session (the file predates this plan; no expectation changed).
- `test/state/Grid.property.test.ts`: the exhaustive `GridCommand.$match` gains the two new arms and the key generator gains `m` and `c`; the invariant is unchanged.

## Deviations from Plan

**1. [Owner decision needed] The erased mark's `title` keeps its existing text.** UI-SPEC says the description is "mirrored in `title`". The mark's current title (`{n} resource fields erased by this record's redaction`) is pinned by `test/ported/DecisionLog.test.ts:77`, an existing test that D-21's approval does not name. I kept that title unchanged and added the `erasedText` description span with `aria-describedby`; the id cell mirrors its description in `title` as specified. If the owner approves changing that one pin, the mark's title becomes `erasedDetail` and the DecisionLog assertion follows. No other existing expectation was changed.

**2. [Order of work] TDD in Task 2 ran green first time.** The tracer task built the session and keys with their tests alongside, so Task 2's tests had no failing step to fix; they were written against the finished behaviour.

## Known Stubs

None. `Compare` sets point B only; the Changes tab switch and the diff are plan 20 (flagged in the plan).

## Notes for later plans

- 124-20: `makePointsSession` is built in `Renderer.tsx` and passed to `Dock` as `points`; `PointsSession.compare` returns the refusal sentence or `undefined`; add the tab switch and the diff announcement in `Log.tsx` where `Compare` is handled (the key arm in `DecisionGrid`'s `onKeyDown` and the button's `onAct` in `LogToolbar`). `Points` is `{ a, b }` entry keys.
- 124-25: cite the compare button's reason order (no selection, no point A, selected is A) and that `c` on A sets B to A while the button refuses it; ids in the grid are `{logTitle}-r{index}-id` / `-erased`, the toolbar reasons `{logTitle}-mark` / `-compare`.
- 124-28: Chromium check of nine-column fit at 720px, the policy column ellipsis, and the A/B tag next to the id.
- No public name changed in any barrel; `PointsSession` is island-internal.

## Self-Check: PASSED

Files created exist (PointsSession.ts, PointsSession.test.ts, LogColumns.test.ts); commits eb9d1cf56, 95ab121b3, 3c1f023c0 are ancestors of HEAD; the whole devtools-ui suite (95 files, 1275 tests), `tsc -b packages/devtools-ui`, `tsc -p tsconfig.test.json`, `pnpm circular` and `node scripts/check-house-style.mjs` pass.
