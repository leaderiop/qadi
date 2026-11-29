---
phase: QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi
plan: 05
subsystem: core
tags: [port-key, budget, key-refusal, request-key]
requires: ["108-03", "108-04"]
provides:
  - "requestKey and PORT_KEY_BOUND (262144) in PortKey.ts, not in the barrel"
  - "KeyRefusal.TooLarge, the one public refusal for an over-budget key"
  - "walkKey reads each array length once, copies a Set or Map at most the remaining budget plus one, and tallies child slots"
  - "customPredicatePort.key reads its subject inside readGuarded"
affects: [108-06, 108-08, 108-11]
key-files:
  modified:
    - packages/core/src/PortKey.ts
    - packages/core/src/PortDescription.ts
    - packages/core/src/Question.ts
    - packages/core/src/PortDerivation.ts
    - packages/core/src/CustomPredicate.ts
    - packages/core/test/PortKey.test.ts
    - packages/core/test/PortKeyAbort.test.ts
    - .planning/phases/QD-108-a-port-request-key-refuses-a-host-value-it-cannot-walk-withi/108-RED-EVIDENCE.md
key-decisions:
  - "The slot tally runs at the limit, not twice it: no earlier budget row moved, so the fallback was not used"
  - "hold ignores a slot count that is not above zero, so a NaN length cannot poison the tally and switch it off"
  - "Question.ts's QuestionKeyTooLarge and QuestionKeyRefusal are deleted; its refusal is KeyRefusal.TooLarge with the question key's own limit"
requirements-completed: []
duration: 40 min
completed: 2026-11-29
status: complete
phase_base: f630e3a0aa935c66c837cbab521f73607286ea28
commits: 3
plan_head_before: 28989c04e6b4c54470fb4ff0a74c1d1957411cb3
plan_head_after: 271f2752feceead9453642a813d19b7712b4b064
actuals:
  tokens: 9000
  tasks: 3
  commits: 3
---

# Phase 108 Plan 05: A port request key walks under a budget Summary

Every port request key now walks under `PORT_KEY_BOUND` through `requestKey`, a host value too large to key is a typed `KeyRefusal.TooLarge`, and all twenty-four regressions pass with no existing assertion moved.

## Accomplishments

- `PortKey.ts`: `requestKey(value)` is `walkKey` under `PORT_KEY_BOUND = 262144`; `canonicalKey` and `walkKey` keep their signatures and `canonicalKey`'s doc names it the unbudgeted reference definition. An array's `length` is read once (`Number(child.length)`) and its frame is a lazy generator over the indices; a `Set` or `Map` is copied with `Iterable.take(child, copyCap(per))`, at most `remaining + 1` members (`floor(remaining / 2) + 1` entries); `hold(slots)` tallies child slots walk-wide and refuses past the limit. The module comment states each cost and the two accepted residuals (own-key listing, bigint text).
- `PortDescription.ts`: `KeyRefusal.TooLarge { path, limit }` with its `describeKeyRefusal` arm, naming where and the limit, never the value.
- `Question.ts`: `tooLarge` builds `KeyRefusal.TooLarge({ path, limit: QUESTION_KEY_BOUND })`; the private refusal types are gone and `questionKey` and `questionKeyParts` return `Result<…, KeyRefusal>`; `arrayToken` reads `Number(array.length)` once. Key text and bound unchanged.
- `PortDerivation.ts` and `CustomPredicate.ts` call `requestKey`; no `packages/*/src` file but `PortKey.ts` calls `canonicalKey`. The custom key builds its tuple in `readGuarded([], …)`, so a throwing getter or a `null` subject is `Unreadable` at the root.
- Test literals swapped for the declarations (`PORT_KEY_BOUND`, `QUESTION_KEY_BOUND`).

## Moved-assertion inventory

0 failing tests after the fix, so no class (b) or (c) row; Task 2 owner checkpoint: not reached. The only entries are the class (a) literal swaps recorded in `108-RED-EVIDENCE.md`:

| File:line (before) | Before | After |
| ------------------ | ------ | ----- |
| `packages/core/test/PortKey.test.ts:639` | `const PORT_BOUND = 262_144;` | imported `PORT_KEY_BOUND` |
| `packages/core/test/PortKeyAbort.test.ts:9-10` | `PORT_BOUND = 262_144`, `QUESTION_BOUND = 65_536` | imported `PORT_KEY_BOUND`, `QUESTION_KEY_BOUND` |

Slot tally threshold: the limit.

## Verification

`pnpm typecheck`, `pnpm lint` (house-style 659 files clean), `pnpm circular`, `pnpm test:tstyche` exit 0. `pnpm vitest run packages/core packages/devtools`: 5650 passed, 0 failed, 0 base tests lost, all 24 red rows green. `index.ts`, `surface.test.ts` and `packages/devtools` are unchanged against the phase base.

## Task Commits

1. Task 1: `32ea822f` fix(108-05): a port request key walks under a budget and reads each size once
2. Task 3 tests: `a5b2eeec` test(108-05): the regressions read the bounds from their declarations
3. Task 3 evidence: `271f2752` docs(108-05): the regressions pass and nothing else moved

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A NaN length would poison the slot tally**
- **Found during:** Task 1
- **Issue:** `held += NaN` makes `held` NaN for the rest of the walk, and `NaN > limit` is false, so one hostile array whose length coerces to NaN would switch the tally off for later containers.
- **Fix:** `hold` adds only a count above zero. No clamp, as the plan prohibits.
- **Files modified:** `packages/core/src/PortKey.ts`
- **Commit:** `32ea822f`

**2. Doc wording only:** two doc sentences were reworded so the plan's acceptance greps (`as [A-Z{]`, one `too large to key within` in `PortDescription.ts`) count what they mean to.

## Known Stubs

None.

## Known gap for the mutation plan

No test pins the NaN-length guard in `hold` (the plan allows no new test rows here); plan 108-11's mutation run may report `slots > 0` surviving. A row that keys a proxy array whose `length` is NaN followed by a chain of claiming containers would kill it.

## Threat Flags

None. `spec/traceability.md`, `spec/invariants.md` and ADR-QD-216 and ADR-QD-221 still name `QuestionKeyRefusal`; updating the spec is for the later plans of this phase.

## Self-Check: PASSED

- Commits `32ea822f`, `a5b2eeec`, `271f2752` are ancestors of HEAD; the five source files and both test files exist and are modified as listed.
