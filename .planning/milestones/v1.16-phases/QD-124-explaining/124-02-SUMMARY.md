---
phase: QD-124-explaining
plan: 02
subsystem: core
tags: [port-reply, scripted-port, testclock, effect-sleep, spec]

requires:
  - phase: QD-124-explaining
    provides: "plan 01: ADR-QD-246 (PortReply.after), CCR-QD-558 reserved for the surface, the pre-stated surface diff"
provides:
  - "PortReply gains the fifth member After(duration, reply) and the constructor PortReply.after"
  - "PortReplyNow, the exported alias of the three immediate replies, as After's inner reply type"
  - "scriptedPort's interpreter answers, fails or dies after a stated duration through Effect.sleep"
  - "an exact TestClock test through evaluate for all three delayed outcomes"
affects: [QD-124 plans that pin trace offsets exactly (DVEXP-03, DVEXP-04), the Fixtures simulation]

actuals:
  tokens: 35000
  tasks: 2
  commits: 3
plan_head_before: b361d30d4a02ffa7a786843a81a837641e146009
plan_head_after: c41e8f7d5b43f40a1ab523371a7d4105979ea54d
commits: 3

tech-stack:
  added: []
  patterns:
    - "a closed reply union grows by one member: the type, its constructor and the one module-scope Match.tagsExhaustive arm, so a sixth member is a compile error"

key-files:
  created:
    - packages/core/test/PortReplyAfter.test.ts
  modified:
    - packages/core/src/PortDescription.ts
    - packages/core/src/PortDoubles.ts
    - packages/core/test/PortDescription.test.ts
    - spec/behaviors/06-services.md
    - spec/overview.md

key-decisions:
  - "PortReply.answer, fail and die return PortReplyNow, not PortReply, so their result is assignable to After's inner reply; the closed PortReply union is unchanged and PortReplyNow is a subtype of it"
  - "PortReplyNow stays out of @qadi/core's barrel and out of the surface diff, as the plan decided autonomously; it is reachable as Parameters<typeof PortReply.after>[1]"
  - "The spec history entries cite CCR-QD-558, reserved by plan 01 as the surface CCR; its README row is written by the plan the ledger assigns it to, as plan 01 recorded"

patterns-established:
  - "A delayed reply is Effect.sleep then the immediate reply's own arm, so TestClock drives it and no live clock is read in the interpreter"

requirements-completed: [DVEXP-03, DVEXP-04]

coverage:
  - id: D1
    description: "A scripted port answers, fails or dies after a stated duration: not before it, exactly at it"
    requirement: DVEXP-04
    verification:
      - kind: unit
        ref: "packages/core/test/PortReplyAfter.test.ts#a delayed answer is not read before its duration and is read exactly at it"
        status: pass
      - kind: unit
        ref: "packages/core/test/PortReplyAfter.test.ts#a delayed failure is the port's own typed error at its duration, a failed decision and not a denial"
        status: pass
      - kind: unit
        ref: "packages/core/test/PortReplyAfter.test.ts#a delayed die is a defect at its duration"
        status: pass
    human_judgment: false
  - id: D2
    description: "The type refuses a Throw or a nested After as the inner reply, and replyTable answers a delayed entry"
    requirement: DVEXP-04
    verification:
      - kind: unit
        ref: "packages/core/test/PortDescription.test.ts#PortReply.after's inner reply (ADR-QD-246)"
        status: pass
      - kind: unit
        ref: "packages/core/test/PortDescription.test.ts#answers a delayed entry through the table once its duration has passed (ADR-QD-246)"
        status: pass
    human_judgment: false
  - id: D3
    description: "BEH-QD-310 and the @qadi/core overview row name After and PortReply.after, revisions bumped"
    requirement: DVEXP-03
    verification:
      - kind: other
        ref: "pnpm spec:api && node scripts/spec-revise.mjs --check && pnpm spec:examples"
        status: pass
    human_judgment: false

duration: 10min
completed: 2026-12-07
status: complete
---

# Phase QD-124 Plan 02: Delayed port replies Summary

**`PortReply.after(duration, reply)` delays a scripted port's answer, failure or defect through `Effect.sleep`, so a test pins every trace offset exactly under `TestClock`, with the inner reply typed to refuse `Throw` and a nested `After`.**

## Performance

- **Duration:** about 10 min
- **Completed:** 2026-12-07
- **Tasks:** 2 (the first test-first: RED, GREEN)
- **Files modified:** 6 (1 created)

## Accomplishments

- `PortReply<A>` is the closed union `Answer | Fail | Die | Throw | After`, `After` carrying a `Duration` and a `PortReplyNow<A>` (`Answer | Fail | Die`, written out, not `Exclude`), built by `PortReply.after`.
- `scriptedPort`'s interpreter stays one module-scope `Match.type<PortReply<A>>()` with `Match.tagsExhaustive`; its `After` arm is `Effect.andThen(Effect.sleep(reply.duration), replyWith(reply.reply)(args))`. No `Date.now` or `performance.now` in the file.
- An evaluation of a policy reading a delayed attribute is not done at 19 ms and is done at 20 ms; a delayed `fail` is the port's own `AttributeResolveError` at 5 ms (a failed evaluation, not a `Deny`); a delayed `die` is a defect at 5 ms.
- `replyTable` answers a delayed entry; two `@ts-expect-error` lines pin the two refusals, each beside positive twins.
- `spec/behaviors/06-services.md` (1.35, BEH-QD-310) and `spec/overview.md` (1.232) name the fifth member and its constructor.

## TDD Gate Compliance

- **RED** (`cba8596cf`, `test(124-02)`): `PortReplyAfter.test.ts` ran 3 tests, 3 failed. Semantic assessment: each target test executed and failed on its planned first assertion (`reading.pollUnsafe()` expected `undefined`, received an already-finished exit) because `PortReply.after` was not a function, which the double turned into an immediate defect; no syntax, import, collection or fixture fault, no unrelated failure. The `gsd_run check tdd-red-evidence` classifier was not run (the plan is `type: execute`, and `workflow.tdd_mode` is not set in the config); the evidence is the vitest output read by hand.
- **GREEN** (`c80e0f4fb`, `feat(124-02)`): the member, the constructor and the interpreter arm; the 3 new tests and `PortDescription.test.ts` pass, `tsc -b packages/core` is clean.
- **REFACTOR:** none needed.

## Task Commits

1. **Task 1: a delayed answer end to end** - `cba8596cf` (test, RED) then `c80e0f4fb` (feat, GREEN)
2. **Task 2: the refusals pinned and the spec rows** - `c41e8f7d5` (test and spec)

**Plan metadata:** the docs commit that carries this SUMMARY, STATE.md and ROADMAP.md.

## Files Created/Modified

- `packages/core/src/PortDescription.ts` - `After` member, `PortReplyNow`, `PortReply.after`, `import type * as Duration`
- `packages/core/src/PortDoubles.ts` - the `After` arm of `replyWith`
- `packages/core/test/PortReplyAfter.test.ts` - exact timing under `TestClock`, through `evaluate`
- `packages/core/test/PortDescription.test.ts` - delayed `replyTable` entry, two `@ts-expect-error` refusals with positive twins (count 0 to 2)
- `spec/behaviors/06-services.md`, `spec/overview.md` - the listing, one REQUIREMENT, the row, revisions 1.35 and 1.232

## Decisions Made

- `PortReply.answer`, `fail` and `die` now return `PortReplyNow<...>`. The plan's own test passes `PortReply.answer(...)` straight into `PortReply.after`, which needs an immediate reply type; `PortReplyNow` is a subtype of `PortReply`, so every existing caller (`PortScript` returns, `replyTable` entries) is unaffected, and `PortReply.throw` and `after` keep returning `PortReply`, which is what makes the two refusals compile errors.
- `PortReplyNow` is not in the barrel, per the plan (decided autonomously; the surface diff is unchanged). Plan 124's flagged fallback (gate 14 check 3c) was not exercised in this plan.
- The spec history entries cite CCR-QD-558, the reserved surface CCR; plan 01's SUMMARY records that its README row is written later, so no row was added here.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Immediate constructors return `PortReplyNow`**
- **Found during:** Task 1 (GREEN)
- **Issue:** with `answer`/`fail`/`die` typed `PortReply<...>`, `PortReply.after(d, PortReply.answer(v))` (the plan's own call shape) does not typecheck, since a `PortReply` may be a `Throw` or an `After`.
- **Fix:** typed the three constructors as `PortReplyNow`; the closed union and every consumer are unchanged.
- **Files modified:** `packages/core/src/PortDescription.ts`
- **Verification:** `pnpm typecheck` clean, core suite 4421 tests pass, the two `@ts-expect-error` lines are each used.
- **Committed in:** `c80e0f4fb`

### Owner-approved expectation changes

None needed: the search the plan asked for (`git grep -n "Throw:" -- packages/*/test features`) found no exhaustive `Match` or `switch` over `PortReply` outside `PortDoubles.ts`, so no existing type pin or test expectation changed. (`AuditPortReply` is a separate union and is untouched.)

---

**Total deviations:** 1 auto-fixed (1 blocking). **Impact on plan:** none beyond the constructor return types; no scope creep.

## Issues Encountered

None. A zero duration was not tested (the plan's flagged edge: `Effect.sleep(0)` yields once, and no test depends on it).

## Known Stubs

None.

## Threat Flags

None. A scripted reply is test or simulation data; T-124-16 (a huge `After` stalling a simulation) is accepted in the plan.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

The delayed reply is the primitive later plans use for exact trace offsets and a slow fault. The README row for CCR-QD-558 is still unwritten, as plan 01 reserved it for the plan that writes the surface CCR.

## Self-Check: PASSED

- `packages/core/test/PortReplyAfter.test.ts` exists; commits `cba8596cf`, `c80e0f4fb`, `c41e8f7d5` are on HEAD's history.
- `pnpm vitest run --project core --maxWorkers=6` (116 files, 4421 tests), `pnpm typecheck`, `pnpm spec:api`, `node scripts/spec-revise.mjs --check`, `pnpm spec:examples`, `pnpm lint:style` all pass.
- Acceptance: `After:` appears once in `PortDoubles.ts`, `Effect.sleep` once, no `Date.now`/`performance.now`; `After(duration, reply)` is in `06-services.md`, `PortReply.after` is in `overview.md`, `@ts-expect-error` in `PortDescription.test.ts` went from 0 to 2.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*
