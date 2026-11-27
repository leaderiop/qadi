---
phase: QD-92-the-gates-join-reads-the-feed-s-closed-unions
plan: 12
subsystem: spec
tags: [spec, adr, gates-join, records, amendments]

requires:
  - phase: QD-92 plan 03
    provides: "the three madge verdicts of the unions' homes"
  - phase: QD-92 plan 09
    provides: "JoinSources, joinSourcesOf, fromRegistry, fromAsked as landed"
  - phase: QD-92 plan 10
    provides: "the variants and the rows ledger the ADR cites"
  - phase: QD-92 plan 11
    provides: "Gates.tst.ts and its budget row"
provides:
  - "ADR-QD-205 at Revision 1.0, its index entry, the CCR-QD-484 row and the traceability ADR row"
  - "dated notes on ADR-QD-162, 169, 185 and 198 pointing at ADR-QD-205, each one minor revision above its base"
affects: [QD-92 plan 13, QD-92 plan 14, QD-92 plan 16]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2
plan_head_before: a4c0773f6d1afcb4de753d3224622e0a3ad5c5f5
plan_head_after: 7d4a155c85ad52a946300f6aa36f443de12d2f2b

tech-stack:
  added: []
  patterns: ["a new decision record plus dated notes on the older decisions whose text it makes stale, each bumped once through spec-revise"]

key-files:
  created:
    - spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md
  modified:
    - spec/decisions/index.yaml
    - spec/README.md
    - spec/traceability.md
    - spec/decisions/162-gates-are-the-dock-models-eighth-store-and-their-states-are-stated-once.md
    - spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md
    - spec/decisions/185-the-dock-models-computed-stores-are-derived-stores.md
    - spec/decisions/198-the-hydration-block-is-a-model-row.md

key-decisions:
  - "ADR-QD-185 and ADR-QD-198 are amended beyond the two named in the plan, because their text names JoinKey and the inline key guard (decided autonomously)"
  - "The dated notes open `> **Note (2026-11-27, ADR-QD-205, CCR-QD-484).**`, the shape 92-check.mjs's records --close reads and the corpus has 14 times, not the plan's `Amended 2026-11-27 (CCR-QD-484)` (decided autonomously)"
  - "The traceability ADR-QD-205 row sits after the ADR-QD-204 row, in ascending order, not above it; its behaviour and invariant cell names the reserved ids as plain text until the records exist (decided autonomously)"

requirements-completed: []

duration: 14min
completed: 2026-11-27
status: complete
---

# Phase 92 Plan 12: The gates join decision recorded Summary

**ADR-QD-205 records that the join reads the feed's closed unions through two exhaustive matchers over a two-member input, with the three madge verdicts, the fold and why it takes a boolean, the precedence and the rejected homes, inputs and fold placements; the four decisions whose text it makes stale carry a dated pointer at it.**

commits: a04e58ba (docs(92-12): record the gates join decision), 7d4a155c (docs(92-12): amend the decisions the join's input makes false)

## What was done

- Task 1 (`a04e58ba`, exactly the four planned files): `205-the-gates-join-reads-the-feeds-closed-unions.md` born at 1.0 with Document ID `QADI-ADR-205` and the Status `Accepted — amends ADR-QD-162, ADR-QD-169, ADR-QD-185 and ADR-QD-198`. Its decision sections are the vocabulary beside the join (with the madge table quoting the recorded cycle lists: none for the unions in `Gates.ts`, two for `Gates.ts` importing the feed's snapshot, one for `Gates.ts` importing `isUnsampled`), the input (the two-member `JoinSources` as a ` ```ts ` listing and its two impossible states), the fold, the two matchers (two tables), and the precedence. `What enforces it` separates what `pnpm check` runs from what is kept with the planning. Its fences are ` ```ts `, so none is compiled. The `index.yaml` entry follows ADR-QD-204, the CCR-QD-484 row follows CCR-QD-483, and the traceability ADR-QD-205 row follows the ADR-QD-204 row.
- Task 2 (`7d4a155c`, exactly the six planned files): one `spec-revise` bump per ADR, a dated note under the passage each makes stale, a `; amended 2026-11-27 (ADR-QD-205: ...)` clause on each Status row and on each `index.yaml` status, and the CCR-QD-484 row completed in place (no second README bump).

| Document | Base revision | New revision | Note placed |
| -------- | ------------- | ------------ | ----------- |
| `spec/decisions/205-...md` | none | 1.0 | born |
| `spec/README.md` | 1.417 | 1.418 | the CCR-QD-484 row, born with this bump, completed in place |
| `spec/traceability.md` | 1.336 | 1.337 | the ADR-QD-205 row |
| ADR-QD-162 | 1.7 | 1.8 | under decision 2 (the join reads the feed's snapshot through `JoinSources`) and under decision 5 (the `Failed` arm of `fromRegistry` states the no-claim rule) |
| ADR-QD-169 | 1.3 | 1.4 | under decision 2 (the reads are declared in `Gates.ts`, the root unchanged) and under decision 6 (each failure lives in its own read, `JoinInput` replaced) |
| ADR-QD-185 | 1.8 | 1.9 | under decision 9 (the questions key is `JoinSources`, no `JoinKey`) |
| ADR-QD-198 | 1.0 | 1.1 | under decision 3 (the questions key's guard is the fold) |

## Verification

| Check | Result |
| ----- | ------ |
| `pnpm spec:verify:strict` | PASS 21, FAIL 0 (after each commit) |
| `pnpm spec:gates` | 27 steps match `pnpm check`, 192 references resolve |
| `pnpm spec:examples` | 122 blocks compile |
| `92-check.mjs scan-ids` | no id or phase wording in added lines |
| `92-check.mjs commit` (both subjects) | exit 0 |
| `92-check.mjs trailers` | 31 commits since `phase_base`, each with the one trailer |
| acceptance greps | `QADI-ADR-205` 1; `id: "ADR-QD-205"` 1; `^| CCR-QD-484 |` 1; `ADR-QD-205` in `index.yaml` 5; typescript and tsx fences in the ADR 0 |
| `git status --porcelain -- spec packages` | empty |

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The dated note's opener follows the phase script, not the plan's literal**
- **Found during:** Task 2
- **Issue:** the plan asks for `> **Amended 2026-11-27 (CCR-QD-484).** ...`, but `92-check.mjs`'s `datedNote` (read by `records --close` in plan 16) accepts a block opening `> **Note (` or `> **Amended (`, so a note in the plan's shape would fail the close, and the plan's acceptance grep `Amended 2026-11-27 (CCR-QD-484)` and the close cannot both hold without editing a committed phase script outside this plan's paths.
- **Fix:** the notes open `> **Note (2026-11-27, ADR-QD-205, CCR-QD-484).**`, which has 14 precedents in `spec/decisions/` and names the date, ADR-QD-205 and CCR-QD-484. The acceptance grep therefore counts 0 for the literal `Amended 2026-11-27 (CCR-QD-484)`; the intent (a dated note naming CCR-QD-484 in each of the four) holds, 1 or 2 notes each.
- **Files modified:** the four ADRs.
- **Verification:** `pnpm spec:verify:strict`, `scan-ids`; the close itself runs in plan 16.
- **Commit:** 7d4a155c

**Total deviations:** 1 auto-fixed (Rule 1), plus two placement decisions recorded above (the traceability row after ADR-QD-204; ids as plain text in its behaviour cell, because the BEH and INV records do not exist until plan 13 and a link to an absent heading fails `spec:verify:strict`). **Impact:** none on content.

## Known Stubs

None. The CCR-QD-484 row states `Unused: none` and is completed in place by plans 13 and 14, as the plan says; the ADR's Related list names the reserved BEH and INV ids as plain text, which plan 13 makes real.

## Threat Flags

None. The ADR restates that `Failed.reason` is the host's own process text and adds no reader of it and no field to a public `Failed` member (T-92-17); every edit carries a dated Change History entry from `spec-revise.mjs` and the CCR row names each document at its revision (T-92-16); no dependency or lockfile change (T-92-SC).

## Next

Ready for 92-13.

## Self-Check: PASSED

- `spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md`: FOUND.
- commits `a04e58ba` and `7d4a155c` are ancestors of HEAD: FOUND.
