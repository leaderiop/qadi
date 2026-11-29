---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 16
subsystem: audit
tags: [gap-closure, circuit-breaker, test-doubles, discrimination]
requires: ["106-15"]
provides:
  - "AuditPortReply.HeldUninterruptibly: a scripted store call that a store deadline cannot cut short"
  - "the one-deadline window test made able to fail under a doubled probe bound, and a companion that fails under a zero bound"
affects: ["106-17", "106-18", "106-19", "106-20"]
tech-stack:
  added: []
  patterns: ["a closed reply union gains an arm in the one interpreter (Match.tagsExhaustive)"]
key-files:
  created: []
  modified:
    - packages/audit/src/AuditPortReply.ts
    - packages/audit/src/AuditPortReplyInterpreter.ts
    - packages/audit/test/AuditPortReply.test.ts
    - packages/audit/test/AuditPortReply.tst.ts
    - packages/audit/test/AuditSinkDeadline.test.ts
    - .planning/phases/QD-106-audit-staging-has-its-own-breaker/106-RED-EVIDENCE.md
key-decisions:
  - "WR-02 is closed by a new scripted reply, not a hand-built layer, so PORT_DOUBLE_BUDGET and AUDIT_HAND_LAYER_BUDGET do not move."
status: complete
requirements-completed: []
plan_head_before: 5e9f9651e7f4aab5dfa23ed636ff86780dbc4974
plan_head_after: 5f19e7eb3804fdf3749e71c868dea17788fa2bac
commits: 2
duration: 20min
completed: 2026-11-29
actuals:
  tokens: 9000
  tasks: 3
  commits: 2
---

# Phase 106 Plan 16: The one-deadline window pinned on both sides Summary

`AuditPortReply.HeldUninterruptibly` gives the audit doubles a store call that outlives its deadline, so the owner-approved one-deadline test now fails under a doubled probe bound and a companion fails under a zero bound.

## Tasks

| Task | Commit | What |
| ---- | ------ | ---- |
| 1 (tracer) | 877f8729 | `HeldUninterruptibly` in the union, its interpreter arm (`Effect.uninterruptible` over `Held`'s effect), a runtime row, the union pin at eight modes |
| 2 | 5f19e7eb | The window test's scene strengthened (title, claim, options and the five outcomes kept), its companion added, three discrimination runs recorded in `106-RED-EVIDENCE.md` |
| 3 | none | `owner checkpoint: not triggered` (a scene keeping title, claim and outcomes failed under the doubled bound) |

## Discrimination (one deadline)

Weakness first: on the unchanged test, `probeBound = Duration.times(storeCallTimeout, 2)` left the test passing (`2 passed | 19 skipped`).

| `probeBound` | kept for one deadline, the write's | not aged out before one deadline |
| ------------ | ---------------------------------- | -------------------------------- |
| `storeCallTimeout` (as written) | pass | pass |
| `Duration.times(storeCallTimeout, 2)` | FAIL (`"Skipped/Staged"` where `"Written/Committed"`) | pass |
| `Duration.zero` | pass | FAIL (`"Written/Committed"` where `"Skipped/Staged"`) |

Each temporary edit to `AuditDecisionSinkLive.ts` was restored with `git checkout --`; `git status --porcelain -- packages/audit/src` was empty after each run. Full output in `106-RED-EVIDENCE.md` `## Discrimination (one deadline)`. WR-02: closed.

## Deviations from Plan

- [Process] The weakness run on the unchanged test was made by checking the committed test file out over the new one for that run and copying the new file back, because the new scene was already written. Same result as running it first.
- The plan's acceptance check `git diff $GAP_BASE -- scripts/check-house-style.mjs AGENTS.md packages/audit/src/index.ts` cannot be empty any more: plans 106-14 and 106-15 moved `check-house-style.mjs` after the gap base. Checked against this plan's own base instead: nothing in `scripts/check-house-style.mjs`, `AGENTS.md` or `packages/audit/src/AuditDecisionSinkLive.ts` moved in these two commits, and `index.ts` is untouched.
- Design-forced test move recorded: `AuditPortReply.tst.ts` `the reply union is exactly the seven modes` became `…the eight modes` (a closed pin names every member).

None other; no budget, table or barrel line moved.

## Verification

`pnpm typecheck`, `pnpm lint` (house-style: 656 files clean) and `pnpm test:tstyche` (83 files) pass; `AuditPortReply.test.ts` and `AuditSinkDeadline.test.ts` pass in full.

owner checkpoint: not triggered

## Known Stubs

None.

## Self-Check: PASSED

Commits 877f8729 and 5f19e7eb exist; the changed files exist.
