---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 06
subsystem: react
tags: [hydration, payload-versioning, undetermined-mark, effect]
requires:
  - phase: QD-101
    provides: "101-03 TraceSchema with the optional undetermined mark"
provides:
  - "hydration PAYLOAD_VERSION 3: dehydrateDecisions writes version 3, hydrateDecisions reads version 3 only"
  - "a disclosed trace carries the undetermined mark through the payload; a withheld trace stays withheld (no trace, no mark)"
  - "versions 2, 4 and none are refused whole as UnsupportedPayloadVersion"
  - "the describe `a disclosed trace keeps the undetermined mark` in HydrationEngine.test.ts"
affects: [101-08, 101-11, 101-12]
actuals:
  tokens: 12000
  tasks: 2
  commits: 2
plan_head_before: c43e1c427ee12d60b6890cb28cf2a3e4fc57859a
plan_head_after: 059f54ed8897494a6f8cbadcadee9d5832f591bb
tech-stack:
  added: []
  patterns: ["the payload keeps its own version, apart from the sink wire's, and reads only the one version its release writes"]
key-files:
  created: []
  modified:
    - packages/react/src/HydrationEngine.ts
    - packages/react/test/HydrationEngine.test.ts
    - packages/react/test/Hydration.test.ts
    - packages/react/test/HydrationCounts.test.ts
    - packages/react/test/HydrationDropEvents.test.ts
    - packages/react/test/HydrationPayload.test.ts
    - packages/react/test/HydrationSeedFields.test.ts
    - packages/react/test/UntrustedSeams.test.ts
    - features/features/hydration-counts/hydration-counts.feature
    - features/features/hydration-counts/hydration-counts.steps.test.ts
    - examples/nextjs-newsroom/src/server/emptyPayload.ts
key-decisions:
  - "PAYLOAD_VERSION is 3 and checkVersion reads 3 only (D-04, D-20): no logic change beyond the constant, because the entry's disclosed trace already embeds core's TraceSchema, which carries the optional mark since 101-03"
  - "Wrong-version cases that used 3 now use 4 (and the engine test pins 2 and none as well); the hydration-counts scenario for an unread version names 2, the previous release's format. Rejected: keeping 2 as a second readable version, since a payload is written and read by the same release"
requirements-completed: [DENY-01, AX-07]
duration: 12min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 06: The hydration payload is version 3 Summary

The `@qadi/react` hydration payload moves to version 3 with its own version check, so a disclosed trace may carry the `undetermined` mark and a client of the previous release refuses such a payload by version rather than by an excess key.

## What changed

- `HydrationEngine.ts`: `PAYLOAD_VERSION = 3`; the docs that named version 2 (entry struct, `PAYLOAD_VERSION`, `checkVersion`, `dehydrateWith`, `hydrateWith`) now name version 3 and say why 2 is refused. No new decode token, no React state (`check-house-style` clean).
- `HydrationEngine.test.ts` (tracer): a marked denial from `evaluate(rules([denyWhen(hasRelationship("blocked"))]))` under `EvaluationServicesNone` is dehydrated disclosed (mark survives into the seeded `Disclosed` trace), dehydrated withheld (payload text has no `undetermined`), and payloads of version 2, 4 and none are refused as `UnsupportedPayloadVersion`.
- The remaining react tests, the `hydration-counts` BDD steps and feature, and the newsroom example's `emptyPayload` speak version 3. `HydrationSeedFields.test.ts`'s `traceArbitrary` draws the mark on denying nodes by conditional spread.

## Verification

- `pnpm vitest run packages/react`: 45 files, 708 tests pass.
- `pnpm build`, then `pnpm --filter @qadi/features test`: 34 files, 570 tests pass.
- `pnpm typecheck` exits 0; `node scripts/check-house-style.mjs` clean.
- `git diff --stat 90fd806a^..059f54ed -- packages/core` is empty.
- `grep -cE "const PAYLOAD_VERSION =[[:space:]]3;"` is 1, `grep -c "version-2 payload"` in the engine is 0, `grep -c "version: 3"` in `emptyPayload.ts` is 1.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The `hydration-counts.feature` scenario named version 3 as the unread version**
- **Found during:** Task 2
- **Issue:** "Given a payload for "alice" of version 3 carrying 2 entries" is now a readable version, so the scenario's refusal could not hold. The feature file was not in `files_modified`.
- **Fix:** the scenario names version 2 (the previous release's format).
- **Files modified:** `features/features/hydration-counts/hydration-counts.feature`
- **Commit:** 059f54ed

**Total deviations:** 1 auto-fixed (1 blocking). **Impact:** none beyond the one scenario line.

## Deferred / not in scope

- `spec/behaviors/19-hydration.md` (lines ~972-979) still states `version: 2` and `MUST write version: 2`; the spec and traceability edits belong to 101-11 and 101-12, which own `spec/behaviors/19-hydration.md`.
- `packages/react/CHANGELOG.md` mentions of `version: 2` are historical entries and stay.
- The examples package is outside the root typecheck graph; `emptyPayload.ts` changes only the literal to match `Schema.Literal(3)`.

## Known Stubs

None.

## Threat Flags

None. T-101-10 (disclosure) is mitigated by the withheld-case test asserting no `undetermined` in the payload text; T-101-11 (version tamper) by the pinned refusal of 2, 4 and none.

## Self-Check: PASSED

- FOUND: packages/react/src/HydrationEngine.ts, packages/react/test/HydrationEngine.test.ts, examples/nextjs-newsroom/src/server/emptyPayload.ts
- FOUND commits: 90fd806a, 059f54ed
