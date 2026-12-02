---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 09
subsystem: spec
tags: [adr, amendments, ccr, spec, devtools]
requires: ["109-08"]
provides:
  - "ADR-QD-222, indexed: the feed owns precedence, read state and cadence; the deletions; the identity memo; the owner's approvals quoted with their dates"
  - "Dated 2026-12-01 amendments on ADR-QD-169 (Rev 1.6), 192 (1.9), 198 (1.2) and 205 (1.1), their index statuses agreeing"
  - "The CCR-QD-502 row, open, naming the files, approvals, deviations and the reservations"
affects: [109-10, 109-12]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: 469466cc1fe5173d403190a943299fc6ab82a5ad
plan_head_after: c298d0d44079a521aa3e280a282a791ea7cfef59
commits: 1
actuals:
  tokens: 16000
  tasks: 2
  commits: 1
tech-stack:
  added: []
  patterns: ["a decision record that names its rejected options and quotes each owner approval with its date"]
key-files:
  created:
    - spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md
  modified:
    - spec/decisions/index.yaml
    - spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md
    - spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md
    - spec/decisions/198-the-hydration-block-is-a-model-row.md
    - spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md
    - spec/README.md
    - spec/traceability.md
key-decisions:
  - "ADR-QD-222's decision 2 records the identity memo for a supplied list as measured, with the failing rows of the Equal.equals variant"
  - "The ADR-QD-222 decision row in traceability.md is written here, not in plan 109-10, because gate 5 (verify-traceability, strict) fails on an untraced ADR"
requirements-completed: []
duration: 25min
completed: 2026-12-01
---

# Phase 109 Plan 09: The decision record Summary

ADR-QD-222 records why the gates feed alone owns what has been asked, with four dated amendments on the ADRs it changes, the index and the open CCR-QD-502 row.

## Commits

- `c298d0d4` docs(109-09): ADR-QD-222, four amendments and the CCR-QD-502 row (both tasks, one commit, as the plan says)

`plan_head_before` is `469466cc`, the HEAD before this plan's commit.

## What changed

- **ADR-QD-222** (Rev 1.0, Status `Accepted — amends ADR-QD-169, ADR-QD-192, ADR-QD-198 and ADR-QD-205`): Context with the defect, its cause, the crossed interval and four measured failure lines from `109-RED-EVIDENCE.md`; ten numbered decisions; Alternatives rejected (read-and-discard, `AskedRead.Supplied`, the crossing, a fixed cadence, nesting the cadence, the `Equal.equals` memo); Effect modules checked (`Match`, `Schedule`, `Equal`, with their line numbers in `effect@4.1.2`); Consequences, with the mutation and coverage close left as "measured at close" naming `109-mutation-close.json`; Related. Decision 10 quotes "Approve all" and "Approve all (Recommended)", both 2026-12-01, and the keys in `109-owner-decision.json`. No discussion number (`D-NN`) appears in it.
- **Amendments** `## Amendment (2026-12-01, ARCH-147, CCR-QD-502): …` on ADR-QD-169 (decision 7, and the consequence that a stopped poll still shows the questions, now true), 192 (the interval no longer crosses), 198 (decision 3: two predicates remain) and 205 (`JoinSources`, `joinSourcesOf` gone). Each Status cell gained `; amended 2026-12-01 (ADR-QD-222: …)`, and each revision header moved through `scripts/spec-revise.mjs … --date 2026-12-01`. No earlier amendment or decision text was edited; ADR-QD-169's amendment sits beside its two earlier ones, before Consequences.
- **`spec/decisions/index.yaml`**: the ADR-QD-222 entry, and the four amended entries' status strings copied from their files.
- **`spec/README.md`** Rev 1.477: the `CCR-QD-502` row directly after CCR-QD-501, naming every file this phase changed with its revision (`spec/overview.md`, `spec/invariants.md` and `spec/behaviors/28-devtools-screens.md` and siblings marked "Rev completed at close in plan 109-10"), the owner approvals, four deviations and the reservations. `Unused: none so far`: BEH-QD-848 to BEH-QD-852 and INV-QD-451 and INV-QD-452 are written in plan 109-10, which names each it leaves unused.
- **`spec/traceability.md`** Rev 1.381: the ADR-QD-222 decision row, linking INV-QD-343, 357 and 358.

## Verification

- The plan's verify commands: exit 0. `node scripts/spec-revise.mjs --check`: every Revision matches its newest history entry. `pnpm spec:gates`: 27 steps match, 204 references resolve.
- `pnpm spec:verify:strict`: PASS 21, FAIL 0 (gate 10's "ADR Document ID = file number": 156 ADRs agree). `pnpm spec:claims`, `pnpm spec:examples` (126 blocks compile) and `pnpm lint` (679 files clean) pass.
- `/usr/bin/grep -cE "(^|[^A-Z])D-[0-9]{2}"` on ADR-QD-222: 0. The CCR rows 501 and 502 are lines 438 and 439. The commit's trailer is the single `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Cross-plan constraint: plan 109-08's upgrade-guide link to `spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md` resolves to the file written here; no link was changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The strict traceability gate refused an untraced ADR**
- **Found during:** Task 2 verification (`pnpm spec:verify:strict`: `decisions -> traceability: untraced: ADR-QD-222`)
- **Issue:** the plan leaves traceability to plan 109-10, but `pnpm check` runs the strict verifier, so the commit would leave the tree red.
- **Fix:** one decision row in `spec/traceability.md` (links to the three existing invariants), one `spec-revise` entry, and the CCR row names it; plan 109-10 adds the BEH and INV rows and the test-file rows.
- **Files modified:** spec/traceability.md, spec/README.md
- **Commit:** c298d0d4

## Known Stubs

None. The consequences' "measured at close" is a stated hand-off to plan 109-11, not a stub in shipped code.

## Threat Flags

None.

## Self-Check: PASSED

- FOUND: spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md
- FOUND: c298d0d4 (ancestor of HEAD)
