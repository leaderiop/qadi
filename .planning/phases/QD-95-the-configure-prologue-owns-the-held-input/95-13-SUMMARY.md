---
phase: QD-95-the-configure-prologue-owns-the-held-input
plan: 13
subsystem: testing
tags: [prologue, variants, red-evidence, configure, type-pins]

requires:
  - phase: QD-95-the-configure-prologue-owns-the-held-input
    provides: the moved prologue (plan 12), the base blocks of the same variants (plan 10), the phase checks `variant`, `seen-failing` and `evidence` (plan 03)
provides:
  - five `## Plan 13` blocks in 95-RED-EVIDENCE.md, each a variant written against `makeConfigure`'s body and seen failing on a scratch clone of HEAD, each with the reach it measured
  - every CH row that was red in plan 10 red again against the moved prologue
affects: [QD-95 plan 15, which re-applies the memo variants after the failure memo moves]

phase_base: e32704f0c6380aeeebbed7c64d544abfadeacce1
plan_head_before: 01d3f3f3
plan_head_after: 8b31ad17d890d5091eb19f3c7234c9685c4e8958
commits: 1

actuals:
  tokens: 2500
  tasks: 2
  commits: 1

tech-stack:
  added: []
  patterns: ["a variant against the moved prologue is one hand edit to `makeConfigure` in a clone of HEAD, since the feeds hold nothing of their own to edit"]

key-files:
  created: []
  modified:
    - .planning/phases/QD-95-the-configure-prologue-owns-the-held-input/95-RED-EVIDENCE.md

key-decisions:
  - "the reader variant (`prologue-reader`) is recorded with the vitest rows of ConfigurePrologue.test.ts naming CP8, and its whole-project reach lists CP3, CP4, CP5, CP7 and CP8 beside it"

requirements: [CPRO-02, CPRO-01, WX-06]
requirements-completed: []

duration: 12 min
completed: 2026-11-28
status: complete
---

# Phase 95 Plan 13: The prologue variants re-run after the move Summary

**The write-after, closed-guard-after-normaliser, closed-guard-dropped, hold-back and reader variants are each seen failing against the moved prologue's single body, and the reach of each is written beside the plan 10 base it is compared with.**

## Performance

- **Duration:** 12 min
- **Completed:** 2026-11-28
- **Tasks:** 2 (a tracer and an auto task)
- **Files modified:** 1

## Accomplishments

One shared clone of HEAD (`arch-wave-17`, `node_modules` linked, `QD95_MAIN_TREE` set); each variant was one hand edit to the clone's `ConfigurePrologue.ts`, run through `variant --plan 13`, and reset with `git checkout -- <file>`.

| Variant | Edit to `makeConfigure` | Red rows | Whole devtools project (2113 tests) |
| ------- | ----------------------- | -------- | ----------------------------------- |
| `prologue-write-after` | `steps(wanted, before)` before `held = wanted` | CH1, CH2, CH3; CP4, CP5, CP7, CP8; GF5 to GF8 | 203 red (plan 10: 204 of 2106) |
| `prologue-closed-after-normaliser` | the guard after `rule.complete(raw)` | CH4, CP1, SC12 | 3 red (plan 10: 6) |
| `prologue-closed-guard-dropped` | the guard deleted | CH4, CH5, CH6, CP1, F25, M36, G36, SC12, TF24 | 9 red (plan 10: 12) |
| `prologue-hold-back` | `readonly hold?: (wanted: Held) => void;` added to `ConfigureRule` | the rule's golden and the refusal of the `hold` literal | tstyche: 2 of 7 red |
| `prologue-reader` | `held: () => rule.initial` | CP3, CP4, CP5, CP7, CP8 and CH2, CH3, GF5 to GF8 and others | 210 red |

Every CH row red in plan 10 is red here: CH1 to CH3 under write-after, CH4 under the after-normaliser guard, CH4 to CH6 under the dropped guard. GF5 to GF8 turned red again under write-after (`expected Failed, read Unhanded`), as plan 10 found.

## Task Commits

1. **Task 1 (tracer): the write-after variant, then the two closed-guard variants** - recorded with Task 2 in `8b31ad17`
2. **Task 2: the hold-back and reader variants; the evidence commit** - `8b31ad17` (docs)

**Plan metadata:** the commit that carries this summary with STATE.md and ROADMAP.md.

## Decisions Made

None beyond the plan; the variants were those the plan names.

## Deviations from Plan

None - plan executed exactly as written. The findings below are measured reach that differs from plan 10's, stated rather than hidden; none is a pin that stopped biting.

## Findings to carry forward

- **CP2, CP3 and CP8 no longer see the guard's position.** Plan 10's base run of the after-normaliser variant failed CH4, CP1, CP2, CP3, CP8 and SC12; here it fails CH4, CP1 and SC12. The same three rows are green under the dropped guard (9 red here, 12 there). The base CP rows logged each call of a hand-built rule in one list beginning with the owner's `closed` read, so a moved guard changed the list; the retargeted rows count the rule's own calls and do not read the owner. The property is still pinned: CP1 (`completed()` is 0 for a closed configure) and, through real feeds, CH4 and SC12, which are red under both guard variants. The plan's acceptance (every CH row red in plan 10 is red in one of the three blocks) holds, and the plan's own "a base row that stays green is a pin that does not bite" test names the CH rows, so this is reported, not stopped on.
- **CP3 is green under write-after.** The base CP3's positive control logged `held=5` inside the steps, which the swap breaks; the retargeted CP3 reads the step count and `held()` after the configures settle, which the swap does not change. CP4 and CP5 read the write's order inside the steps, and CP7 the throw.
- **The hold-back variant turns two type tests red, not each golden.** Only one golden states the rule's shape; the other five of the file's seven stay green because the added key changes none of the shapes they state (the pair, the owner, the parameters of `makeConfigure`, the refusals of a `held` and a `closed` key).
- The prologue's own variants are all one-line edits to one function: no feed was edited for any variant.

## Issues Encountered

None. A scratch directory left by an earlier circular record was removed by `scratch-clean`; `scratch-clean --check` passes.

## Known Stubs

None.

## Threat Flags

None. Every variant lived under the scratch root; `git status -- packages scripts spec features .changeset` prints nothing, and the one tracked change of the plan is `95-RED-EVIDENCE.md`.

## Self-Check: PASSED

- `evidence --plan 13` over the five tokens exits 0; `commit "docs(95-13): record the held-input pins seen failing across the move"` exits 0 (one commit, one path, one trailer).
- Commit `8b31ad17` is an ancestor of HEAD.
- `scratch-clean` then `scratch-clean --check` passed; no `src` or test file differs from HEAD.
