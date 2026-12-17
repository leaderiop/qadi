---
phase: QD-128-verification
plan: 18
subsystem: ui
tags: [devtools-ui, accessibility, aria-describedby, title, BEH-QD-1077]

requires:
  - phase: QD-128-verification
    provides: "128-17: one description carrier in the Log, DescriptionCarrier.test.ts and J-AT in log.spec.ts"
provides:
  - "The trace copy button, the unavailable Policies Diff segment and the described Lens carry their description once (aria-describedby, no title)"
  - "DescriptionCarrier.test.ts reads the whole dock root in seven described states, plus the planted case"
  - "BEH-QD-1077 Rev 1.15, traceability Rev 1.541, CCR-QD-602"
affects: [128-21, 128-26, 128-27, 128-40]

actuals:
  tokens: 95000
  tasks: 3
  commits: 3
plan_head_before: 2b6b1b36d1814b1029c96cd0e5dd5e186bdb1e7e
plan_head_after: 4fc38635071285c8cd7da848bec48be87da0eeab

tech-stack:
  added: []
  patterns:
    - "A described element takes no title: compute the describedby id once and give title only when it is undefined"

key-files:
  created:
    - .planning/phases/QD-128-verification/128-18-base.sha
  modified:
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/dock/panels/PolicyExplorer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/test/dock/TraceChip.test.tsx
    - packages/devtools-ui/test/dock/DiffPanel.test.ts
    - packages/devtools-ui/test/dock/PagePause.test.ts
    - packages/devtools-ui/test/dock/DescriptionCarrier.test.ts
    - spec/behaviors/36-devtools-island.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "DescriptionCarrier.test.ts reads dock.root, not the Log grid, in every state (carry note from 128-17); the widening replaces three `doubleCarriers(logOf(dock))` lines with `doubleCarriers(dock.root)`, a stronger check"
  - "The strip items' title is asserted on a mount with two upstreams, the only strip item with a sentence of its own"
  - "The erased mark's announced carrier (carry note: plan 18 or 27) is left to plan 27: a role or carrier change touches the pre-phase pin LogColumns.test.ts:48-51 and needs a J-AT tree read, outside this plan's files"

patterns-established:
  - "One carrier: `title={describedBy === undefined ? text : undefined}`"

requirements-completed: [DVVER-02, DVVER-04]

coverage:
  - id: D1
    description: "The trace copy button carries its description by aria-describedby only"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/DescriptionCarrier.test.ts#draws the Trace sub-view of a traced entry with the copy button's hidden description and no `title`"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/dock/TraceChip.test.tsx#describes the action by a hidden span in the same root, and by no `title` beside it (BEH-QD-1077)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The unavailable Diff segment and the Lens (paused, no guard registry) carry their description once"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/dock/DescriptionCarrier.test.ts (Policies and shell describes)"
        status: pass
      - kind: unit
        ref: "pnpm vitest run --project devtools-ui (171 files, 2326 tests)"
        status: pass
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page exec playwright test (122 passed, both builds)"
        status: pass
    human_judgment: false
  - id: D3
    description: "BEH-QD-1077 and its trace row name every described state and test"
    requirement: DVVER-04
    verification:
      - kind: other
        ref: "bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0)"
        status: pass
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; node scripts/check-dod-table.mjs"
        status: pass
    human_judgment: false

duration: 11min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 18: One description carrier, part two Summary

**The Inspector's trace copy button, the unavailable Policies `Diff` segment and the Lens (paused, or with no guard registry) drop the `title` that repeated their `aria-describedby` sentence, and `DescriptionCarrier.test.ts` now checks the whole dock root in seven described states.**

## Performance

- **Duration:** about 11 min
- **Started:** 2026-12-14T07:04Z
- **Completed:** 2026-12-14T07:15Z
- **Tasks:** 3
- **Files modified:** 11 (3 source, 4 test, 3 spec, 1 base sha)

## Accomplishments

- `Inspector.tsx`: the copy button (`qadi-trace-copy`) keeps `aria-describedby` and has no `title`.
- `PolicyExplorer.tsx`: the unavailable `Diff` segment's one description is its visible reason, which stays beside it. It has no `title`.
- `Shell.tsx`: the Lens works out `lensDescribedBy` once, and gets `title={lens.title}` only when that is undefined.
- `DescriptionCarrier.test.ts` checks the whole dock root in these states: the Log id cell, the cause cell with the erased mark, the pair cell, the Trace sub-view, Policies with `Diff` unavailable, the shell paused, and the shell with no guard registry. It also keeps the planted case, and requires the strip items' and the collapse button's `title` to stay.
- BEH-QD-1077 is now Rev 1.15, traceability Rev 1.541, and CCR-QD-602 was opened in `spec/README.md`.

## Task Commits

1. **Task 1: the trace copy button end to end** - `6c4c026b0` (feat). Tracer gate: verify re-run after the change passed, then expanded.
2. **Task 2: the Diff segment and the Lens button** - `6c598bd94` (feat)
3. **Task 3: pins audit, trace row, plain page suite** - `4fc386350` (docs)

## Changed pins (exactly the approved ones)

| File:line (at base) | Was | Now | Record |
|---|---|---|---|
| `packages/devtools-ui/test/dock/TraceChip.test.tsx:73` | `title` equals `copyTraceDescription` | `hasAttribute("title")` is false (the test title says so too) | owner-approved expectation change (2026-12-14, item 1) |
| `packages/devtools-ui/test/dock/DiffPanel.test.ts:91` | `title` equals `dockText.diff.unavailable.full` | `hasAttribute("title")` is false | owner-approved expectation change (2026-12-14, item 1) |
| `packages/devtools-ui/test/dock/PagePause.test.ts:228` | `lens.title` equals `LENS_PAUSED` | `hasAttribute("title")` is false | owner-approved expectation change (2026-12-14, item 1) |

These stayed as they were: `TraceChip.test.tsx:158` (its gathered texts still hold no "open"), `DiffPanel.test.ts:100` and `:107`, and `Guards.test.ts:160`.

There is also a plan-directed update of a test written in this phase. `DescriptionCarrier.test.ts` was created in `ede24f4f3` (128-17). Its three `expect(doubleCarriers(logOf(dock))).toEqual([])` lines became `expect(doubleCarriers(dock.root)).toEqual([])`. That widens the check from the Log grid to the whole root, as the 128-17 carry note directs, so it checks more, not less. Its `vitest` import also gained `vi`.

The plan's Task 3 awk check lists exactly these four lines (the import line and the three widened checks). Every other removed expectation is one of the three `title` pins above.

## Decisions Made

See key-decisions. The erased mark's carrier is not changed here. Its sentence is still in the resource cell's content, which is not aria-hidden, so a reader does hear it there. Giving it a role or moving its description would change the pre-phase pin `LogColumns.test.ts:48-51`, which is outside approval item 1, and would need J-AT to read it in the tree. That carry note goes to plan 27.

## Deviations from Plan

The Task 3 `<verify>` command, run as written, fails its awk step. That step treats any removed line containing `expect` as non-title, so it catches the `vitest` import line and the three widened `doubleCarriers` lines. The rest of the chain was run separately and passed: traceability strict PASS 21 / FAIL 0, `pnpm build`, both plain page builds, and Playwright with 122 passed. No expectation was weakened.

**Total deviations:** 0 auto-fixed. **Impact:** none.

## Issues Encountered

- `dockText.diff.unavailable.full` is no longer drawn anywhere in `@qadi/devtools-ui`. It is still exported, and `packages/devtools/test/model/DockText.test.ts:115` pins it. I left it in place because removing it would change a pre-phase expectation. Plan 27 or the owner can decide whether to drop it.
- With no guard registry, the Lens's longer sentence ("No gate registry was handed to the dock, so there is nothing to pick.") no longer reaches anyone. Its description is the strip's guards item ("no guard registry"). This is what 128-UI-SPEC asks for, and BEH-QD-1077 now lists it as part of what a mouse user loses.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 171 files, 2326 tests passed.
- `pnpm exec tsc -b packages/devtools-ui`, `pnpm typecheck` and `pnpm test:tstyche` (648 passed, 2 skipped) all exit 0.
- `node scripts/check-house-style.mjs` reports 1345 files clean. `spec-revise --check` and `check-dod-table` both pass.
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0.
- Plain page suite: 122 passed across both projects, 180 s wall (budget 240 s, 2 workers).

## Next Phase Readiness

- Plan 27: the erased mark's announced carrier (carry note from 128-17), and possibly the now-unused `dockText.diff.unavailable.full`.
- Plan 26/40: the status strip items still have `title` plus a hidden span with the same sentence, recorded until the screen-reader pass.

## Self-Check: PASSED

- FOUND: .planning/phases/QD-128-verification/128-18-base.sha, packages/devtools-ui/test/dock/DescriptionCarrier.test.ts
- FOUND commits: 6c4c026b0, 6c598bd94, 4fc386350
- `grep -n "title={chip.description}" packages/devtools-ui/src/dock/panels/Inspector.tsx` prints nothing (Task 1 acceptance)
- DescriptionCarrier draws 7 states plus the planted case (Task 2 acceptance)

---
*Phase: QD-128-verification*
*Completed: 2026-12-14*
