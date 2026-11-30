---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 11
subsystem: devtools
tags: [devtools, gates-join, tstyche, type-pins, house-style, surface]

requires:
  - phase: QD-92 plan 09
    provides: "RegistryRead.Failed, JoinSources, joinSourcesOf and joinQuestions(sources) in Gates.ts"
  - phase: QD-92 plan 10
    provides: "92-ROWS.md naming the refusing pin title"
provides:
  - "Gates.tst.ts: two negative pins with positive twins, the registry read that cannot carry guards and a failure, the join input that cannot carry supplied questions and an unsampled flag"
  - "NOT_CALLABLE_PIN_BUDGET row and AGENTS.md section 6 row for the new file, in the same commit"
  - "surface pins refusing joinSourcesOf and JoinSources from the package root"
  - "six variants seen failing on scratch clones"
affects: [QD-92 plan 12, QD-92 plan 15, QD-92 plan 16]

actuals:
  tokens: 6000
  tasks: 2
  commits: 2
plan_head_before: db83a0e1aee1090a6bdfe6799ecf7937fdc7a535
plan_head_after: f89953e783478d9d0eb48e10f912c9164a9d8fef

tech-stack:
  added: []
  patterns:
    - "A bare negative callable pin on a plain-return subject, each with a same-subject positive twin"

key-files:
  created:
    - packages/devtools/test/model/Gates.tst.ts
  modified:
    - scripts/check-house-style.mjs
    - AGENTS.md
    - packages/devtools/test/surface.tst.ts
    - .planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md

key-decisions:
  - "Pins are bare, no Params indirection: both subjects return a plain value (decided autonomously, as the plan assumes)"

requirements-completed: [GJOIN-03, WX-04, WX-06]

duration: 12min
completed: 2026-11-27
status: complete
---

# Phase QD-92 Plan 11: Type pins for the join's impossible inputs Summary

**Two impossible input states, a registry read carrying guards beside a failure and join input carrying supplied questions beside an unsampled flag, are refused by counted, twinned tstyche pins; the fold and its input type stay out of the package root by surface pins.**

## Performance

- **Duration:** 12 min
- **Started:** 2026-11-27T04:16:00Z
- **Completed:** 2026-11-27T04:30:00Z
- **Tasks:** 2
- **Files modified:** 5 (one created)

## Accomplishments

- `packages/devtools/test/model/Gates.tst.ts` holds the two pin pairs; the first test's title is the one the rows ledger names, so `92-check.mjs pins` finds it.
- `NOT_CALLABLE_PIN_BUDGET` and AGENTS.md section 6 gain the `Gates.tst.ts` row (2 callable, 0 constructable) directly after the `Diagnostics.tst.ts` row, in the pin commit.
- `surface.tst.ts` gains `@ts-expect-error` pins for `joinSourcesOf` and `JoinSources`; `surface.test.ts` is unchanged.
- Six variants each seen failing: `registry-failed-widened`, `join-input-flattened` (tstyche, the negative pins), `budget-miscounted` (`[not-callable-pin]`), `twin-dropped` (`[not-callable-control]`), `fold-exported`, `input-exported` (TS2578 unused directive).

## Task Commits

1. **Task 1: pin pairs, budget and AGENTS.md rows, surface pins** - `021658f4` (test)
2. **Task 2: the type pins seen failing** - `f89953e7` (docs)

**Plan metadata:** the docs commit that carries this summary.

## Files Created/Modified

- `packages/devtools/test/model/Gates.tst.ts` - the two negative pins and their twins
- `scripts/check-house-style.mjs` - the budget row
- `AGENTS.md` - the section 6 table row
- `packages/devtools/test/surface.tst.ts` - the two root-export refusals
- `.planning/phases/QD-92-the-gates-join-reads-the-feed-s-closed-unions/92-RED-EVIDENCE.md` - `## Plan 11`, six blocks

## Verification

- `pnpm test:tstyche` exit 0 (both passes; 84 files, the new one listed by `tstyche --listFiles`), `pnpm typecheck` clean, `pnpm lint`'s house-style line clean (649 files, 84 type-test files; the warnings printed beside it are in untracked `.codex/`).
- `92-check.mjs pins`, `commit` (both subjects), `seen-failing packages/devtools/test/model/Gates.tst.ts` and `scratch-clean --check` all exit 0.

## Decisions Made

None beyond the plan's stated assumptions.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None.

## Known Stubs

None.

## Next Phase Readiness

Ready for plan 12 (the ADR and spec records).

## Self-Check: PASSED

- `packages/devtools/test/model/Gates.tst.ts` exists; commits `021658f4` and `f89953e7` are ancestors of HEAD.

---
*Phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions*
*Completed: 2026-11-27*
