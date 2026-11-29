---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 09
subsystem: spec
tags: [spec, behaviours, invariants, traceability, port-key]
requires: ["108-06", "108-07", "108-08"]
provides:
  - "BEH-QD-409, 410, 440, 844 restated within PORT_KEY_BOUND and naming requestKey and KeyRefusal.TooLarge"
  - "BEH-QD-847 and INV-QD-450 written"
  - "INV-QD-280, 286, 448 moved; traceability rows, overview rows and the CCR-QD-501 row extended"
affects: [108-10, 108-11, 108-12]
key-files:
  modified:
    - spec/behaviors/06-services.md
    - spec/behaviors/21-decision-cache.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/overview.md
    - spec/README.md
    - spec/decisions/221-a-port-request-key-walks-under-a-budget.md
key-decisions:
  - "The new behaviour and invariant take the ids next-id.mjs printed: BEH-QD-847 and INV-QD-450, CCR-QD-501, ADR-QD-221"
  - "ADR-QD-221 revised once (1.0 to 1.1): the seven planning-local decision markers removed, Related links to BEH-QD-847 and INV-QD-450 made; no decision changed"
  - "The deleted-type names that remain in ADR-QD-216 and ADR-QD-221 are dated amendment notes and the description of the deletion, so they stay as written"
requirements-completed: []
duration: 35 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
commits: 2
plan_head_before: 00f2de26d607f8e83b2c21a8ee458ad65c2d1db6
plan_head_after: d2e26a9140f0044b5a7d67a301a8d96dc2b4017d
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
---

# Phase 108 Plan 09: The specification for the port request key bound Summary

The spec now says what the code does: a port request key walks under `PORT_KEY_BOUND` through `requestKey` and refuses past it with `KeyRefusal.TooLarge`, BEH-QD-847 and INV-QD-450 state the O(bound) refusal, and every row traces to its tests.

## Accomplishments

- `06-services.md` (1.24 to 1.25): BEH-QD-409 holds within the bound and says a request past it is refused; BEH-QD-410 gains the `TooLarge` member in its listing, its requirement, and capture's pass-through and replay's failure naming the refusal; BEH-QD-440 says `key` succeeds with `requestKey` (no longer `canonicalKey`) within the bound and refuses past it, and that the custom key reads inside `readGuarded`; BEH-QD-847 added after it, with one `typescript` example over public exports that compiles.
- `21-decision-cache.md` (1.13 to 1.14): BEH-QD-844's refusal is the public `KeyRefusal.TooLarge`, the walk reads each size once, and its Enforcement names the new tests.
- `invariants.md` (1.252 to 1.253): INV-QD-280 and 286 name `requestKey` and hold within the bound; INV-QD-448's Source names `KeyRefusal.TooLarge` where it named the package-private `QuestionKeyRefusal`; INV-QD-450 added after INV-QD-449 in its form, residuals named.
- `traceability.md` (1.365 to 1.366): rows for BEH-QD-847 and INV-QD-450, a `PortKeyAbort.test.ts` row, the rows of the BEH-QD-843, BEH-QD-844, INV-QD-280, 286 and 448 claims corrected, and the test-file rows of `PortKey`, `PortConformance`, `PortDescription`, `DecisionHistory`, `SignatureHistory`, `Question` and `Capture` naming the new ids. No present-tense claim names `QuestionKeyTooLarge`, `QuestionKeyRefusal` or a port keying through `canonicalKey`.
- `overview.md` (1.156 to 1.157): the `KeyRefusal` row lists `TooLarge`, the `describeKeyRefusal` row says one sentence for each of the four. Table rows: 451 before and after.
- `README.md` (1.456 to 1.457): the CCR-QD-501 row extended with each document's revision.
- `decisions/221-…md` (1.0 to 1.1): the seven `[D-NN]` markers removed keeping each sentence's meaning; the Related list links BEH-QD-847 and INV-QD-450.

## Task Commits

1. Task 1: `7cc9ec8c` docs(108-09): a port request key over its bound refuses, the behaviours and invariants
2. Task 2: `d2e26a91` docs(108-09): the traceability, overview and change record for the port key bound

## Verification

`pnpm spec:verify:strict` (21 pass, 0 fail), `node scripts/spec-revise.mjs --check`, `pnpm spec:examples` (126 blocks compile) and `pnpm spec:api` (945 exports documented) exit 0. `pnpm spec:verify:strict` was red between the two commits (INV-QD-450 untraced until Task 2), as the plan's split puts the traceability row in Task 2.

## Deviations from Plan

- **Plan 108-09 Task 1 acceptance grep** expects `^### BEH-QD-<b>: `; the file's behaviour headings are `##`, so BEH-QD-847 is written `## BEH-QD-847: …`, the file's own form.
- **ADR-QD-221 revised in the Task 2 commit** (orchestrator notes 2 and 3), through `spec-revise.mjs`: the Related mentions became links once Task 1 had created the targets, and the markers were removed in the same revision.
- **ADR-QD-216 untouched.** Its live-looking mentions of `QuestionKeyRefusal` (section (b), the Consequences) are followed by the dated amendment note plan 108-03 wrote, which states they are superseded; they are change history and stay as written.

## Known Stubs

None.

## Threat Flags

None. T-108-19: the stale claims were grepped for and corrected; INV-QD-450's Enforcement names each test file and describe.

## Self-Check: PASSED

- Commits `7cc9ec8c` and `d2e26a91` are ancestors of HEAD; all seven spec files exist and carry the revisions above.
