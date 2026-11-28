---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 04
subsystem: audit
tags: [test-doubles, held-reply, type-pins, budget]
requires: ["106-02", "106-03"]
provides:
  - "AuditPortReply.Held({ started, release }): the call opens started, awaits release, then answers Ok"
  - "the live-probe regression rescripted through a held trail write, title and claim unchanged"
affects: [106-06, 106-07]
key-files:
  modified:
    - packages/audit/src/AuditPortReply.ts
    - packages/audit/src/AuditPortReplyInterpreter.ts
    - packages/audit/test/AuditPortReply.test.ts
    - packages/audit/test/AuditSinkDeadline.test.ts
    - packages/audit/test/AuditPortReply.tst.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
key-decisions:
  - "Held is built on Latch.Latch (open/await), not Deferred: nobody needs a carried value."
status: complete
plan_head_before: 03bf3888e7e6b1009df2955cf2ea5a621bfe4299
plan_head_after: 1246524b2f3d0d9cda1c3dfa763ea7b0d063674e
commits: 2
duration: 15min
completed: 2026-11-28
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 04: The held reply Summary

A scripted audit double can now hold a call (`AuditPortReply.Held`), and the live-probe regression keeps its claim by making the trail write itself the slow probe.

## Commits

- `b5cd1005` `test(106-04): a held store call, and the live probe is the held trail write`: the `Held` variant, its `answerReply` arm (interruptible, so a store deadline still bounds it), the runtime row in `AuditPortReply.test.ts`, and the rescripted regression.
- `1246524b` `feat(106-04): pin Held, the negative-pin budget and the overview row`: the type pins, `NOT_CALLABLE_PIN_BUDGET` with its AGENTS.md row, and the `spec/overview.md` row (revision 1.153, ADR-QD-219, CCR-QD-499).

## Owner-approved moves of existing assertions

1. `packages/audit/test/AuditSinkDeadline.test.ts:333-366`, "a probe still running when the reset timeout passes settles, and its success closes the breaker" (title, describe, claim and options unchanged). Before: the probe's stage was a `Latch` reply (a hung staging store) and the expected outcomes were `["WriteFailed/Staged", "Skipped/Staged", "Written/StageFailed", "Written/Committed"]`. After: the trail write call 1 is `AuditPortReply.Held({ started, release })`, staging is `AuditStagingPortTest()`, the test opens `release` at 10 s, and the expected outcomes are `["WriteFailed/Staged", "Skipped/Staged", "Written/Committed", "Written/Committed"]` (line 362). Reason: the stage leaves the trail probe in plan 106-07, so the probe has to be slow through the trail write; the claim, that a probe outliving the reset closes the breaker, is kept. `probeStaging` is gone.
2. `packages/audit/test/AuditPortReply.tst.ts:14`, the union pin. Before: `the reply union is exactly the six modes`. After: `the reply union is exactly the seven modes`, with `"Held"` added. Reason: the union gained the variant.

## Budget change

`NOT_CALLABLE_PIN_BUDGET["packages/audit/test/AuditPortReply.tst.ts"]` goes from `{ callable: 2, constructable: 0 }` to `{ callable: 3, constructable: 0 }` (`scripts/check-house-style.mjs:778`), and the AGENTS.md row reads `3 | 0` naming `AuditPortReply.Held`, in one commit. The new pin `Held needs both latches` has its positive twin. `PORT_DOUBLE_BUDGET` and `AUDIT_HAND_LAYER_BUDGET` are untouched.

## Verification

- `pnpm vitest run packages/audit`: two failures, both the staging regressions (`a record does not wait on a staging store its breaker has shed`); the `Held` row and the live-probe regression pass; no unloaded file.
- `pnpm typecheck`, `pnpm test:tstyche` (both passes), `pnpm lint` (house-style clean), `pnpm spec:api` and `spec-revise --check` pass.

## Deviations from Plan

None - plan executed exactly as written. One placement choice: the type test `Held needs both latches` sits at the end of `AuditPortReply.tst.ts`; the plan did not name its position.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Both commits exist (`b5cd1005`, `1246524b`); every file listed above is modified in them.
