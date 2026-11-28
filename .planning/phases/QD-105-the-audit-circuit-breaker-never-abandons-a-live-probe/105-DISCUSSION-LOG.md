# Phase 105: Discussion Log

**Date:** 2026-11-28
**Mode:** `--auto` (autonomous): every question took the recommended option, with no AskUserQuestion. The log is for audit only.

[--auto] Selected all gray areas: the age-out rule, where the bound comes from, `Duration.infinity`, tests, spec.

- [auto] The age-out rule. Q: "How does a claimed window avoid ageing out before its probe's bound?" (REQUIREMENTS PROBE-02 leaves "claim time on the state, or no age-out while claimed" to discuss)
  → Selected: "Extend the claimed window's limit to `halfOpenAt + reset + probeBound`, with `Claim` applying the unclaimed age-out first so every claim lands before `halfOpenAt + reset`" (recommended: exact bound, no new state field, today's timing reproduced by a zero bound). Rejected: a `claimedAt` field (exact, but every `StateHalfOpen` literal must carry it for nothing more); no age-out while claimed (a probe that never settles would wedge the breaker half-open).
- [auto] Where the bound comes from. Q: "Who decides the probe's bound?"
  → Selected: "The sink, once: store calls a probe makes before it settles (two with staging, one without) × `storeCallTimeout`, passed as a required package-private `CircuitBreakerOptions.probeBound`" (recommended: one source, no user setting, no breaker default). Rejected: a fixed `2 ×` regardless of staging (over-bounds the unstaged sink); an optional breaker field with a default (a second opinion of the bound).
- [auto] `Duration.infinity`. Q: "What bound does a claimed window get when store calls have no deadline?"
  → Selected: "One more cooldown: `probeBound = resetTimeout`, so it ages out at `halfOpenAt + 2 × reset`" (recommended: a hung probe is released, a slow one still has a full extra cooldown). Rejected: never age out (a store that hangs once wedges the breaker for good).
- [auto] Tests. Q: "Which regressions open the phase?"
  → Selected: "A pure `step` row and a sink row under `TestClock`, both with the defect's numbers (`reset 5000`, 3 s per call, probe still running at 5 s), RED on the base; exact-boundary rows either side of every limit" (recommended; PROBE-01, PROBE-03).
- [auto] Spec. Q: "New ADR or amendment?"
  → Selected: "Amend ADR-QD-158; restate INV-QD-052 and BEH-QD-251; one CCR row from `next-id`" (recommended; PROBE-04 names the amendment).

## Claude's Discretion
Names, comment wording, how the rows split across the existing test files, and whether the bound's resolution sits in `SinkOptionChecks.ts` or `makeCircuitBreaker`.

## Deferred Ideas
- A probe bound that counts the staging commit, if Phase 106 makes commit part of a probe.
- The probe bound as an observable (span attribute or metric).
