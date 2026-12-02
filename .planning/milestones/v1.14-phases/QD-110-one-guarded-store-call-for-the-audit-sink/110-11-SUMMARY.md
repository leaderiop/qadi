---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 11
subsystem: testing
tags: [stryker, vitest-coverage, surface-diff, audit, close]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plan 01's scorer and base records; plans 02-10's source, tests and spec"
provides:
  - "110-mutation-close.json, 110-mutation-fresh.json, 110-coverage-close.json, 110-surface-close.json"
  - "the evidence's Plan 11 section and ADR-QD-223 Rev 1.1 carrying the close's numbers"
affects: [QD-110 plan 12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: 35bb4e030215c5d38a63ff4e275afdb6646aa5ee
plan_head_after: cbd072eae65606c4e00d20dd9806a363c8a6048f

actuals:
  tokens: 9000
  tasks: 2
  commits: 3

tech-stack:
  added: []
  patterns:
    - "a mutant on an added line is killed with a property-titled row in the owner's test file, then the close is re-taken"

key-files:
  created:
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-mutation-close.json
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-mutation-fresh.json
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-coverage-close.json
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-surface-close.json
  modified:
    - packages/audit/test/CircuitBreaker.test.ts
    - .planning/phases/QD-110-one-guarded-store-call-for-the-audit-sink/110-RED-EVIDENCE.md
    - spec/decisions/223-one-guarded-store-call-for-the-audit-sink.md
    - spec/README.md

key-decisions:
  - "The one open fresh mutant (the refused admission's probe flag) was distinguishable, so it was killed with a test and no equivalent record was written."

requirements-completed: []

duration: 15min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 11: The close Summary

**No mutation score or coverage fell, every mutant on an added line is killed, and the public surface is equal (954 exports over 10 entries).**

## Mutation (base invocation, run alone)

| File | Base | Close | Open at close | Mutants on added lines (open) |
| ---- | ---: | ----: | ------------: | ----------------------------: |
| `AuditDecisionSinkLive.ts` | 100 | 100 | 0 | 38 (0) |
| `CircuitBreaker.ts` | 92.21 | 100 | 0 | 17 (0) |
| `GuardedStoreCall.ts` | absent; judged against the sink's 100 | 100 | 0 | 19 (0) |

`compare` and `fresh` exit 0. The first close run scored 98.59 (the breaker 97.95, 3 survivors: lines 574 and 578 not added by the phase, line 583 added). `fresh` failed on line 583, the refused admission's `probe: false` read as `true`; it is distinguishable through the `qadi.audit.probe` span annotation, so a row was added (`babd06d0`) and the close re-taken: final 100.00. No equivalent record exists. The two non-added survivors did not recur in the second run; I did not attribute that between the new row and run-to-run variation.

## Coverage (898 tests, 39 files)

100 / 100 / 100 / 100 (lines, branches, functions, statements) for the sink, the breaker, `GuardedStoreCall.ts` and the audit total, equal to the base's 100s. `coverage compare` exits 0.

## Surface

`surface-diff: equal, 954 exports over 10 entries`.

## Task Commits

1. Gap test: `babd06d0` test(110-11): a refused permit is never annotated as a probe
2. Task 1: `7aef36de` docs(110-11): record the mutation close
3. Task 2: `cbd072ea` docs(110-11): record the coverage and surface closes (evidence, ADR-QD-223 Rev 1.1, README Rev 1.483)

## Deviations from Plan

None - the plan's own gap procedure (a test in `CircuitBreaker.test.ts`, then re-take the close) was used once. No configuration, base, threshold or characterisation line changed (`git diff --quiet <phase_base> -- stryker.audit.mjs stryker.config.mjs vitest.config.ts` exits 0; the characterisation file still has its one `test(110-02)` commit).

`node scripts/spec-revise.mjs --check` and `pnpm spec:verify:strict` pass (21 PASS, 0 FAIL). No other vitest or Stryker process of this repository ran; Stryker finished in about 35 s per run, so contention did not change any timeout outcome that I observed.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- 110-mutation-close.json, 110-mutation-fresh.json, 110-coverage-close.json, 110-surface-close.json found.
- Commits babd06d0, 7aef36de and cbd072ea are ancestors of HEAD; each carries one Co-Authored-By trailer.
