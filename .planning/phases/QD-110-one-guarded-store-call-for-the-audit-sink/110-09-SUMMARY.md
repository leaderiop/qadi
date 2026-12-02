---
phase: QD-110-one-guarded-store-call-for-the-audit-sink
plan: 09
subsystem: spec
tags: [adr, audit, decision-record, amendments, ccr]

requires:
  - phase: QD-110-one-guarded-store-call-for-the-audit-sink
    provides: "plans 01-08: the guarded store call, the sink's order, the matrix move, the pin and gate, the permit shrink, and their evidence"
provides:
  - "ADR-QD-223 Rev 1.0, with the six sections, both owner answers quoted with 2026-12-01, and the standing port-registry rejection"
  - "dated amendments to ADR-QD-126 (Rev 1.4), ADR-QD-158 (Rev 1.10) and ADR-QD-219 (Rev 1.4), and the index entries"
  - "the CCR-QD-503 row, opened, directly after CCR-QD-502 (spec/README.md Rev 1.481)"
affects: [QD-110 plans 10-12]

phase_base: 49e3c804865485ed199321b06aba880ffc36fc5b
plan_head_before: 2361b7f97f3a66b2d451ae939f185050671e9327
plan_head_after: f0f0c25d096446570f56484d27fcde3e4199206f

actuals:
  tokens: 7000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "a decision record quotes the owner's answer verbatim with its date, and states no fallback for an approved move"

key-files:
  created:
    - spec/decisions/223-one-guarded-store-call-for-the-audit-sink.md
  modified:
    - spec/decisions/index.yaml
    - spec/decisions/126-an-audit-store-call-has-a-deadline.md
    - spec/decisions/158-the-breakers-rules-are-one-transition-function.md
    - spec/decisions/219-audit-staging-runs-under-its-own-breaker.md
    - spec/README.md

key-decisions:
  - "ADR-QD-223 dates itself 2026-12-02, the real edit date; the owner's answers keep their own date, 2026-12-01."
  - "The ADR names BEH-QD-853 to 857 and INV-QD-453 to 454 as plain text, not links: their anchors do not exist until the behaviour and invariant revisions land."
  - "The ADR states no fallback for OA-1 or OA-2; both moves are recorded as approved and taken."

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase 110 Plan 09: The decision record Summary

**ADR-QD-223 records the guarded store call, its closed answer, the bound by construction, the permit shrink and the matrix move, with the owner's two answers quoted; ADR-QD-126, ADR-QD-158 and ADR-QD-219 carry dated amendments; CCR-QD-503 is open.**

## ADR-QD-223's decisions (Rev 1.0)

1. `GuardedStoreCall.ts` is package-private (ADR-QD-099) and owns one store call: permit, deadline inside the attempt, bound equal to the deadline.
2. `makeGuardedStoreCall` checks `storeCallTimeout` first and passes the checked deadline as the breaker's bound; `storeError` is fixed per instance.
3. `run` answers `Shed | Failed { cause } | Ok { value }`; a caller's interruption is none of the three (BEH-QD-251).
4. `run` opens no span; the breaker's `withPermit` span stays the one span per call.
5. The instance has no `status`: no caller reads a breaker's status.
6. The sink holds three instances and states only stage, write, commit; the commit follows the trail permit by construction, with no flatten; a call is passed unevaluated (`Effect.suspend`) so a shed call never reaches the store.
7. The bound cannot be supplied separately: the type pin, the `[guarded-store-call]` gate (1 + 3 tokens) and the window rows (six fail under a doubled bound).
8. The permit shrinks to `Admitted { attempt }`; OA-1, 2026-12-01: "Shrink the permit (Recommended)".
9. The matrix moves, 13 tests moved and 11 kept; OA-2, 2026-12-01: "Move the matrix (Recommended)".
10. `step` and everything frozen in ADR-QD-158 is unchanged; the breaker header's constructor sentence was corrected.

Sections: Context, Decision, Alternatives rejected (nine, including "Joining core's port registry", which stays rejected), Effect modules checked (six rows), Consequences (the five deviations; the close's scores and coverage follow) and Related.

## The four revisions

| Document | Revision | What |
| -------- | -------- | ---- |
| `spec/decisions/223-…md` | 1.0 (new) | accepted (ARCH-148, CCR-QD-503) |
| `spec/decisions/126-…md` | 1.3 -> 1.4 | the deadline and the bound live in `GuardedStoreCall.ts` |
| `spec/decisions/158-…md` | 1.9 -> 1.10 | decision 7's bound is the guarded call's own checked deadline |
| `spec/decisions/219-…md` | 1.3 -> 1.4 | one binding in each guarded call; the commit after the trail permit by construction |
| `spec/README.md` | 1.480 -> 1.481 | the CCR-QD-503 row, opened |

`spec/decisions/index.yaml` has the ADR-QD-223 entry after ADR-QD-222 and three statuses naming the amendment. No accepted text was edited: each amendment is a dated section below the existing ones.

## Task Commits

1. Task 1: `963d7464` docs(110-09): record ADR-QD-223, one guarded store call for the audit sink
2. Task 2: `f0f0c25d` docs(110-09): amend ADR-QD-126, ADR-QD-158 and ADR-QD-219, open CCR-QD-503

## Verification and the known red window

- The plan's two automated checks exit 0; `node scripts/spec-revise.mjs --check` prints "every Revision matches its newest Change History entry".
- `pnpm spec:verify`: PASS 20, FAIL 1. The one failure is `decisions -> traceability: untraced: ADR-QD-223`, the planned red window; plan 110-10 adds the traceability row. Relative link integrity passes (7189 links).
- Ids written: ARCH-148, ADR-QD-223 and CCR-QD-503 only; no placeholder, `scripts/next-id.mjs` not run.

## Deviations from Plan

None - plan executed exactly as written. The Document Control `Status` rows of ADR-QD-126, 158 and 219 are not changed (the plan names only the index statuses).

## Known Stubs

None.

## Threat Flags

None. T-110-18 is mitigated: both owner answers are quoted verbatim with 2026-12-01 in ADR-QD-223, and the CCR row names the approvals.

## Self-Check: PASSED

- `spec/decisions/223-one-guarded-store-call-for-the-audit-sink.md` found; both commits are ancestors of HEAD and each carries one `Co-Authored-By` trailer.
- `/usr/bin/grep -cE 'NEXT'` on the ADR is 0; `pnpm-lock.yaml` unchanged.
