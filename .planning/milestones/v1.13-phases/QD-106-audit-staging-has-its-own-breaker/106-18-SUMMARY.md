---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 18
subsystem: spec
tags: [gap-closure, adr, circuit-breaker, documentation]
requires: ["106-16"]
provides:
  - "ADR-QD-219 amended (not replaced) for three breakers, the commit after the trail permit, two metrics, the new words, HeldUninterruptibly, the Effect modules checked and the rejected alternative"
  - "ADR-QD-158, 126, 056, 161 and 159 each carry a dated three-breaker note under their 2026-11-28 amendment"
affects: ["106-19", "106-20"]
tech-stack:
  added: []
  patterns: ["the house `> **Amended in CCR-QD-…**` note form under an earlier amendment"]
key-files:
  created: []
  modified:
    - spec/decisions/219-audit-staging-runs-under-its-own-breaker.md
    - spec/decisions/index.yaml
    - spec/decisions/158-the-breakers-rules-are-one-transition-function.md
    - spec/decisions/126-an-audit-store-call-has-a-deadline.md
    - spec/decisions/056-audit-companion-package.md
    - spec/decisions/161-audit-reports-cores-refusal-and-decides-lost-once.md
    - spec/decisions/159-the-sink-emitter-reports-what-it-contains.md
key-decisions:
  - "Amend ADR-QD-219 rather than replace it: its 13 items and accepted text stand as history; the amendment says where the reading differs."
status: complete
requirements-completed: []
plan_head_before: 18accd547dbd8e1236624769d092ae773188e017
plan_head_after: ef440290d0e40fe0c3dca0b3f6dfe60ddab7c1e1
commits: 2
duration: 10min
completed: 2026-11-29
actuals:
  tokens: 6000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 18: The decisions say three breakers Summary

ADR-QD-219 now carries a dated amendment for three breakers (trail, stage, commit), and the five ADRs this phase already amended each gain a note that quotes the one-staging-breaker words and states the current reading.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 | 72adf92f | ADR-QD-219 `## Amendment (2026-11-29, CCR-QD-499)`: three breakers, why, commit after the trail permit, metrics, words, `HeldUninterruptibly`, the rejected alternative, an `Effect modules checked (amendment)` table (`Effect.all` 507, `Effect.flatten` 3084, `Effect.uninterruptible` 15427 used; `Duration.times` 1890 only in discrimination runs). Status cell and `index.yaml` agree: amends 056, 126, 158, 159 and 161; amended 2026-11-29 (CCR-QD-499). ADR-QD-159 added to Related. |
| 2 | ef440290 | `> **Amended in CCR-QD-499 (2026-11-29, ADR-QD-219).**` under the 2026-11-28 amendment of ADR-QD-158, 126, 056, 161 and 159. |

## New Revisions

| Document | Revision |
| -------- | -------- |
| ADR-QD-219 | 1.1 -> 1.2 |
| ADR-QD-158 | 1.8 -> 1.9 |
| ADR-QD-126 | 1.2 -> 1.3 |
| ADR-QD-056 | 1.20 -> 1.21 |
| ADR-QD-161 | 1.7 -> 1.8 |
| ADR-QD-159 | 1.9 -> 1.10 |

## Verification

- `node scripts/spec-revise.mjs --check` and `pnpm spec:verify:strict` pass (21 PASS, 0 FAIL).
- Acceptance greps: amendment heading 1, Effect refs 4, index status 1, removed lines in ADR-QD-219 outside Document Control 0; one note per amended ADR, removed lines outside Document Control 0.

## Deviations from Plan

- Minor: the amendment names the staging port by its real name, `AuditStagingPort`. The Status cell is longer than the Document Control column padding, so that row is wider than its neighbours (the plan's required text does not fit).

Otherwise none; the plan executed as written. No stubs, no source touched, no budget moved.

## Self-Check: PASSED

Both commits (72adf92f, ef440290) are ancestors of HEAD; all seven edited files exist.
