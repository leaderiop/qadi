---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 02
subsystem: testing
tags: [red-first, regression, characterisation, devtools, gates-feed]
requires: ["109-01"]
provides:
  - "Eleven regressions seen RED on the unchanged source by their assertions, one preserved-behaviour pin green"
  - "The join golden's 12 unsampled cells equal their sampled twins; 109-golden.mjs halves and retained"
affects: [109-03, 109-04, 109-05, 109-06, 109-07]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: 448979692dde7eaa9b50ea2fda2522d2332fbaeb
plan_head_after: e822d20f13588becec09e8310fac6c64b87b03e6
commits: 3
actuals:
  tokens: 14000
  tasks: 2
  commits: 3
tech-stack:
  added: []
  patterns: ["const-bound input records so a field the base lacks fails by assertion, not by compile error"]
key-files:
  created:
    - packages/devtools/test/model/DockModel.questions.test.ts
    - packages/devtools/test/model/GatesFeed.supplied.test.ts
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-golden.mjs
  modified:
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/Gates.join.characterisation.test.ts
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
key-decisions:
  - "The golden diff gate is semantic, not a line count: 12 `Unsampled` expected lines and 4 `asked: [] } },` tails are removed, because the Listed twins carry multi-line rows"
requirements-completed: []
duration: 30min
completed: 2026-12-01
---

# Phase 109 Plan 02: Regressions red on the base Summary

Every behaviour this phase changes is pinned by a test seen RED on the unchanged source (a starting or stopped poll hides the thunk's rows, a supplied list does not win inside the feed, the questions cadence follows the diagnostics interval), and the join golden's 12 unsampled cells now read as their sampled twins.

## Commits

- `f53c0bbc` test(109-02): the questions view, the feed's precedence and the questions cadence, red on the base
- `70a587bb` test(109-02): the join golden's unsampled half reads as its sampled half
- `e822d20f` docs(109-02): record the regressions and the golden flip red on the base

No file under `packages/devtools/src` changed in any commit (`git diff --stat bcf4b5df..HEAD -- packages/devtools/src` is empty).

## Row titles and base status

| File | Title | Base |
| ---- | ----- | ---- |
| `DockModel.questions.test.ts` | a thunk's rows are shown while the diagnostics poll is starting | red |
| `DockModel.questions.test.ts` | a thunk's rows are shown after the diagnostics poll stopped before its first sample | red |
| `DockModel.questions.test.ts` | with no question source handed, a starting poll reads as absent | red |
| `DockModel.questions.test.ts` | a supplied list wins and the thunk is never called, at configure or on the cadence | red |
| `GatesFeed.supplied.test.ts` | a supplied list is the feed's read, and the thunk is neither called nor ticked | red |
| `GatesFeed.supplied.test.ts` | a configure that takes the list away reads the thunk in that configure and restarts its cadence | red |
| `GatesFeed.supplied.test.ts` | a fresh list equal to the held one is read as the list handed | red |
| `GatesFeed.supplied.test.ts` | while a list is supplied, moving only the thunk or the interval calls nothing and publishes nothing | red |
| `GatesFeed.supplied.test.ts` | a supplied list wins over a thunk that throws, and no failure is stated | red |
| `GatesFeed.supplied.test.ts` | a configure that hands a thunk publishes once, and that publish already carries the thunk's read | green |
| `DockModel.test.ts` | the questions store moves once per key field (new quiet row "the poll's status") | red |
| `DockModel.test.ts` | J6: the questions input is paced by its own interval, never by the diagnostics interval | red |

The second new quiet row, "the poll's stop before a sample", is green on the base (seen by a scratch copy with the status row neutralised; the copy was deleted).

## `halves` counts

- Before the edit: `rows 96 same 36 diff 12`, exit 1.
- After the edit: `rows 96 same 48 diff 0`, exit 0.
- `retained`: `kept 48 now 96`, exit 1 (the axis is still there, so the check is seen failing; plan 109-06 turns it green).
- The golden through the unchanged adapter: 1 failed, 1 passed; the first `it` fails on `registry=Unwatched asked=Unhanded supplied=absent poll=unsampled` (expected `Absent`, actual `Unsampled`). With a scratch `fromAsked` that ignores `unsampled`, both pass; reverted, `src` clean.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The plan's golden diff gate counted lines, and the flip changes more than 12**
- **Found during:** Task 2
- **Issue:** the second verify of Task 2 requires exactly 12 removed and 12 added lines. The 4 `asked=Listed` twins carry multi-line `asked: [ … ]` bodies, so the flip removes 16 lines (12 `expected:` lines with `questions: "Unsampled"` plus 4 `      asked: [] } },` tails) and adds 28. The literal gate would fail on a correct edit.
- **Fix:** checked semantically instead: every removed line is one of those two shapes, exactly 12 are `Unsampled` expected lines, and `109-golden.mjs halves` proves each flipped literal equals its twin character for character. No other line of the file moved.
- **Files modified:** none (verification only)
- **Commit:** 70a587bb

**2. [Rule 1 - Bug] `rowsOf` read the last row without its trailing newline**
- **Found during:** Task 2
- **Issue:** the first draft of `109-golden.mjs` sliced the table at `\n];`, so the last row (a sampled twin) lacked its newline and showed a 13th spurious difference.
- **Fix:** slice one character further, so every row ends the same way. `halves` then printed the planned `same 36 diff 12`.
- **Files modified:** `109-golden.mjs`
- **Commit:** 70a587bb

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Files exist: `DockModel.questions.test.ts`, `GatesFeed.supplied.test.ts`, `109-golden.mjs`. Commits f53c0bbc, 70a587bb and e822d20f are ancestors of HEAD. `git diff --quiet -- packages/devtools/src` exits 0. The devtools suite is red after this plan on purpose; plans 109-04 to 109-07 turn it green.
