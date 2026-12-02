---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 06
subsystem: devtools
tags: [join, golden, characterisation, devtools]
requires: ["109-05"]
provides:
  - "the join golden over registry, asked and supplied: 48 cells, no poll axis"
affects: [109-07, 109-12]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: b12116aecc2a886925fc358a3ef4261c71f23170
plan_head_after: 1f8331ed10bb53446600e5d7dd456e02f20d4d2f
commits: 2
actuals:
  tokens: 12000
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["a golden table edited by a script over its text, then checked against the base by `109-golden.mjs retained`"]
key-files:
  created: []
  modified:
    - packages/devtools/test/model/Gates.join.characterisation.test.ts
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
key-decisions:
  - "No adapter change was needed: it never named `pollUnsampled`, so only the Cell field, the axis, the id template, the header and the counts moved"
requirements-completed: []
duration: 10min
completed: 2026-12-01
---

# Phase 109 Plan 06: The join golden loses its poll axis Summary

The join golden now pins the join's real inputs: 48 cells over registry, asked and supplied, each byte-identical to the base table's `poll=sampled` row.

## Commits

- `a0f28fcf` test(109-06): the join golden loses its poll axis, 96 cells to 48
- `1f8331ed` docs(109-06): record the golden's axis removal

## What changed

- `Cell.pollUnsampled`, the `polls` axis and the innermost `polls.map` level are gone; ids no longer end in ` poll=…`.
- The 48 ` poll=unsampled` rows were deleted by a script over the file text; the 48 kept rows only lost their ` poll=sampled` suffix. `109-golden.mjs retained` exits 0 (`kept 48 now 48`), so ids, order and `expected` literals match the base.
- The first title names the two reads and the supplied questions; counts read 48 rows and 48 distinct ids, 24 cells with no registry array, 12 with the empty registry. The header describes a cell as one registry read, one asked read and one supplied list, and carries one dated line (2026-12-01, owner-approved).
- `109-characterisation-audit.mjs` exits 0 (`ok model/Gates.join.characterisation.test.ts`, every other file unchanged or ok as before). The golden alone passes, `pnpm typecheck` passes.
- Devtools project: 2193 tests, only `J6` fails (plan 109-07's). `pnpm test:tstyche`: 90 files pass.

## Deviations from Plan

None - plan executed exactly as written. (The header's reflow of its cell sentence is the only prose beyond the plan's wording.)

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `packages/devtools/test/model/Gates.join.characterisation.test.ts` exists; 48 rows start `  { id: "registry=`.
- Commits `a0f28fcf` and `1f8331ed` are ancestors of HEAD.
- `.planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md` holds the `## Plan 06: the join golden's second commit` section.
