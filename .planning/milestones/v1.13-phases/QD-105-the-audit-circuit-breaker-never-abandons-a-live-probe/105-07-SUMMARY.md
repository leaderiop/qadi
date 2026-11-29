---
phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
plan: 07
subsystem: testing
tags: [mutation, stryker, circuit-breaker, spec, audit]

requires:
  - phase: QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe
    provides: "105-01 mutation base and instrument; 105-04 claimed window; 105-05 boundary rows; 105-06 spec restatement and changeset"
provides:
  - "105-mutation-close.json: close scores of both files with close_head"
  - "105-mutation-fresh.json: the mutants on the lines the phase added, per file"
  - "CCR-QD-498 completed in spec/README.md"
  - "ADR-QD-158 consequences carry the base and close scores"
affects: [105-08]

key-files:
  created:
    - .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-mutation-close.json
    - .planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/105-mutation-fresh.json
  modified:
    - spec/README.md
    - spec/decisions/158-the-breakers-rules-are-one-transition-function.md

key-decisions:
  - "No killing row was needed: the first close run passed compare and fresh, so nothing was added, re-baselined or suppressed."

requirements-completed: [PROBE-03, AX-02, AX-05]

actuals:
  tokens: 4500
  tasks: 2
  commits: 2
plan_head_before: 0808fd63f10dda5ae3a87afb426341c9f2a76ce1
plan_head_after: bbde73d5
commits: 2

duration: 15min
completed: 2026-11-28
status: complete
---

# Phase 105 Plan 07: The mutation close Summary

The close was measured with the base's exact invocation (`--ignorePatterns .claude`), alone: neither file's score fell and no mutant on an added line survived.

## Scores

| File | Base | Close | Killed (base -> close) | Survived (base -> close) |
| ---- | ---- | ----- | ---------------------- | ------------------------ |
| `CircuitBreaker.ts` | 85.29 | 91.56 | 116 -> 141 | 20 -> 13 |
| `AuditDecisionSinkLive.ts` | 100 | 100 | 49 -> 49 | 0 -> 0 |

`compare` and `fresh` both exited 0. Fresh lines: `CircuitBreaker.ts` 76 added lines, 33 mutants (28 killed, 5 ignored); `AuditDecisionSinkLive.ts` 27 added lines, 3 mutants (2 killed, 1 ignored); none Survived or NoCoverage. The 13 survivors that remain in `CircuitBreaker.ts` all began in the base's 20.

## Deviations from Plan

None in behaviour. No row was added to close a mutant, nothing was re-baselined, `stryker.audit.mjs` is unchanged and no suppression comment was added; the base record has one commit.

One acceptance check reads differently from its intent: the grep for ids in added `spec` lines (`D-NN`) counts 1, on the `spec/README.md` `Change History` header line, which `spec-revise` rewrites whole on every bump; the matches (`D-20-b`, `D-01`) are old history text on that line, not text this plan wrote. Every line this plan wrote is free of them.

Owner question: no owner checkpoint fired.

## Commits

- 77b76904 docs(105-07): record the mutation close and the added lines
- bbde73d5 docs(105-07): complete CCR-QD-498 with the close

## Known Stubs

None.

## Self-Check: PASSED

Both records and the two edited spec files exist, `spec:verify:strict` (21 pass) and `spec-revise --check` exit 0, and `git status --short packages` is empty.
