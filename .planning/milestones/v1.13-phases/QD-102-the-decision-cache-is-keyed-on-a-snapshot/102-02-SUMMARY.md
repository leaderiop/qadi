---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 02
subsystem: testing
tags: [red-tests, decision-cache, red-window, regression]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plan 01's ids (ADR-QD-216) and the committed mutation base"
provides:
  - "seven regressions in three top-level describes of DecisionCache.test.ts, all failing on the phase base"
  - "102-RED-EVIDENCE.md: each regression's failing text on the base, and the collision read counts"
  - "102-red-window.mjs: the window over the three describes (inplace, flood, refused), each closed by 102-05"
affects: [102-03, 102-04, 102-05, 102-06, 102-07, 102-08, 102-09, 102-10, 102-11]
tech-stack:
  added: []
  patterns:
    - "a collision regression counts reads through a counting getter, not wall-clock time"
key-files:
  created:
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-red-window.mjs
    - .planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-RED-EVIDENCE.md
  modified:
    - packages/core/test/DecisionCache.test.ts
key-decisions:
  - "the collision regression reads a counting getter on the resource's id (a Proxy was not needed): the count at 16 and 64 stored questions must be equal"
  - "the collision fixture takes the first N+1 of one 128-id family (7 blocks of aA/FF), so both sizes use ids of one length"
requirements-completed: [CKEY-01, AX-06, AX-08]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: ee6a446a4a0b6d9fde03430c9233777fa5cb5b6f
plan_head_after: b0ab6db2e4a36bd337c37bb70daca81cd275c310
commits: 2
status: complete
actuals:
  tokens: 6000
  tasks: 2
  commits: 2
duration: 25min
completed: 2026-11-28
---

# Phase 102 Plan 02: RED Regressions Summary

**Seven regressions for the snapshot key, written on the unchanged source in three top-level describes and failing there, with their failing text recorded and a self-tested red window every later plan runs through.**

phase_base: `2a13f6b00c58a7a3fa5304130cc64dc171240b37`

## Accomplishments

- Three describes appended to `packages/core/test/DecisionCache.test.ts` (ADR-QD-216 in each title): an object changed in place
  (a resource, a subject's attributes object, a subject's roles `Set`), colliding keys (a read count), and a question the key
  cannot read (boxed numbers walked twice, a concurrent refused pair walked twice, and the lookup counter reading two misses).
  The only edit to existing lines is one added import (`effect/Hash`); the diff against the base has no removed line.
- `pnpm vitest run packages/core/test/DecisionCache.test.ts < /dev/null`: 49 tests, **7 failed, 42 passed**. Exactly the seven
  new tests fail; every existing test passes, so the kept list from CONTEXT is green on the base.
- `102-red-window.mjs` copied from 101.1's with the prefix, usage and `WINDOW` changed; self-test `5 cases checked`; on the base
  `--open inplace,flood,refused` exits 0 and reports `inplace :: 3`, `flood :: 1`, `refused :: 3` failing.
- `102-RED-EVIDENCE.md` holds each failing assertion verbatim and the kept pins by title.

## The seven failing texts

| Describe | Test | Failing text on the base |
| -------- | ---- | ------------------------ |
| in place | a resource changed in place after an allow is checked again | `expected true to be false` (the stale allow was served) |
| in place | a reused subject whose attributes object changes in place is checked again | `expected true to be false` |
| in place | a subject whose roles set gains a role in place is checked again | `expected false to be true` (the stale denial was served) |
| colliding | the reads one further colliding lookup makes do not grow with the stored questions | `one lookup read the id 33 times beside 16 stored questions and 129 beside 64: expected 129 to equal 33` |
| refused | two resources holding different boxed numbers are two questions | `expected [ 'u-1:clearance' ] to deeply equal [ 'u-1:clearance', 'u-1:clearance' ]` |
| refused | a refused question asked twice at once is walked twice, each reported as a miss | `expected 1 to equal 2` (resolver invocations; the second ask coalesced) |
| refused | a refused question asked twice reports two misses and no hit | `expected 1 to equal 2` (`miss` count; the second ask was a hit) |

## Task Commits

1. **Task 1: Write the three RED describes on the base and run them once** - `d58eab3e` (test)
2. **Task 2: Record the failing text and write the red window** - `b0ab6db2` (docs)

**Plan metadata:** the commit that adds this file (docs: complete plan).

## Files Created/Modified

- `packages/core/test/DecisionCache.test.ts` - three top-level describes, seven tests, one import
- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-red-window.mjs` - `WINDOW` with `inplace`, `flood`, `refused`, each `closedBy: "102-05"`
- `.planning/phases/QD-102-the-decision-cache-is-keyed-on-a-snapshot/102-RED-EVIDENCE.md` - the failing text, the counts, the kept pins, the window's output

## Decisions Made

- **Reading instrument for the collision case: a counting getter.** Each resource is an object literal with `get id()` that
  increments a shared counter. It needs no trap and no `as`, and it is read by `Equal.equals`, `Hash.hash` and (after the
  change) `canonicalKey` alike. On the base one further lookup reads `id` 33 times beside 16 stored questions and 129 beside 64
  (two per stored question, plus one), so the count is the defect and no clock is read.
- The ids are the first N+1 of one family of 128 (`aA`/`FF` over 7 blocks), asserted distinct and sharing one `Hash.hash`, so the
  16 and 64 runs differ only in how many are stored.

## Deviations from Plan

None - plan executed exactly as written.

The plan's window command is run as `node <script> --open ... < /dev/null`; the second `<automated>` block of Task 2 pipes it
through `$(...)`, which discards the stdout lines but keeps the exit status. I ran it that way and counted the three `open:` lines.

## Known Stubs

None. No source file under `packages/*/src` was edited (`git diff --stat 2a13f6b0 -- packages/core/src` is empty).

## Threat Flags

None. No network endpoint, auth path, file access or schema change. T-102-03 and T-102-04 are mitigated as the plan states:
each test ran once on the unchanged source with its failing text recorded, and the window names three exact describe titles,
refuses a zero-test or load-failure report, closes on `102-05-SUMMARY.md`, and was self-tested before use.

## Flagged assumption carried forward

CKEY-01 names three defects (an in-place resource, a reused subject with changed attributes, colliding keys). They are taken to
be exhausted by regressions (a) to (d); the roles `Set` case and the three refusal cases come from CONTEXT, and no other
in-place path (a policy changed in place, a `Map` inside a resource) is asserted RED here.

## Self-Check: PASSED

- `102-red-window.mjs`, `102-RED-EVIDENCE.md`, `packages/core/test/DecisionCache.test.ts`: all FOUND.
- Commits `d58eab3e` and `b0ab6db2`: both ancestors of HEAD.
- Task 1 criteria: 4 top-level `describe(` (base 1); 0 removed lines against the base; 0 added lines naming a decision, requirement, plan or phase id; `git diff --stat 2a13f6b0..HEAD -- packages/core/src` empty.
- Task 2 criteria: `closedBy: "102-05"` 3 times; 0 matches for `101-red-window` or `WINDOW.composite`; `phase_base:` equals the base record's; one section per describe naming all seven tests; `git log` shows `docs(102-02)` above `test(102-02)`.
- `tsc -p tsconfig.test.json --noEmit`, `oxlint` and `scripts/check-house-style.mjs` clean.
