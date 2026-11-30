---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 04
subsystem: react
tags: [hydration, seed, react, atoms, subject]

requires:
  - phase: QD-103
    provides: "plan 02's RED regressions, plan 03's ADR-QD-217"
provides:
  - "SeedStanding.ts: the closed standing (Unclaimed, Held, Spent) and its one-step table"
  - "read spends a seed for another subject or a departed one and keeps it spent"
  - "the one owner-approved liveness-order expectation, amended"

affects: [103-05, 103-06, 103-07, 103-08, 103-09]

ids: ADR-QD-217, CCR-QD-496, BEH-QD-845

actuals:
  tokens: 11000
  tasks: 2
  commits: 1
plan_head_before: 7365b4dcd08b0bcaab20db0500a374f913e0ba81
plan_head_after: b63cfc1b24117e8f0da967ca137158355fb226a7
commits: 1

tech-stack:
  added: []
  patterns: ["Record<Standing, fn> table for a key the code wrote (AGENTS.md section 5a, third form)"]

key-files:
  created:
    - packages/react/src/SeedStanding.ts
  modified:
    - packages/react/src/SeededQuestion.ts
    - packages/react/test/SeededQuestion.test.ts

key-decisions:
  - "Unclaimed and Held share one row builder, open(standing); they differ only in whether an undefined subject has left."
  - "With no seed held the step follows the no-seed rule first (an answer spends silently, otherwise the standing is kept), before any subject comparison."

requirements-completed: [SEED-01, SEED-02, AX-03, AX-04, AX-06]

duration: 12min
completed: 2026-11-28
status: complete
---

# Phase 103 Plan 04: The Seed Is Read Only By Its Own Subject Summary

**`read` now steps a per-registry standing through the package-private `stepSeed` table, spending a seed when its registry's subject is another id or leaves, with the subject checked before the answer and a subscribed `get(subject)`.**

## Accomplishments

- `packages/react/src/SeedStanding.ts` (new, out of the barrel): `SeedStanding`, `SeedObservation`, `SeedStep`, `stepSeed`, dispatched by a module-private `Record<SeedStanding, ...>`; the only import is `import type { SubjectId } from "@qadi/core"`; no `AsyncResult` token.
- `SeededQuestion.ts`: `AnnounceState { announced }` is now `SeedState { standing }` (`seedState`, `seedStateFor`, starting `Unclaimed`); `read` keeps `get.addFinalizer(live())` first, reads `get(subject)`, steps the standing on every build, announces only on a step that says so, serves the seed only when the next standing is not `Spent` and a seed is held. Still exactly one `AsyncResult.isInitial(` and one `AsyncResult.isSuccess(`. Module doc, `makeSeededQuestion` doc and the final-return comment state the rule.
- The eight RED regressions of plan 103-02 pass.

## Task Commits

1. Task 1 (tracer): `b63cfc1b` fix(103-04): a seed is read only by its own subject
2. Task 2: no commit (owner checkpoint: not triggered)

## The amendment (owner-approved, 2026-11-28)

`packages/react/test/SeededQuestion.test.ts`, the test `counts the question live before its computation reads the subject, once per computation`: its second expected array went from `["live", "release", "live after subject"]` to `["live", "release", "live after subject", "release", "live after subject"]`, and the comment above it now says a subject change rebuilds the reader twice. Title, first assertion and setup are unchanged. Reason: `read` depends on the subject directly and through the computing atom, and the registry rebuilds a valid child once per changed parent (`affectedBy`, `AtomRegistry.ts:1058-1063`); the liveness count stays balanced and no render sequence moves. The commit's diff removes exactly two test lines (the old comment and the old array).

owner checkpoint: not triggered

I applied the amendment in the same edit pass as the code rather than running the red window between them (the plan's Step 3 ran it before Step 4). The amended test passing with exactly the amended array, and every other test in the react project passing, shows the pre-amendment run could only have failed on that one test with that received array; I did not run the unamended state.

## Verification

- `103-red-window.mjs packages/react` (no `--open`): exit 0, 45 files, 718 tests passed, no `OUTSIDE ::`, `NO TESTS` or `LOAD FAILURE` line.
- devtools, react, http, audit, testing, promise, predicate-sql, predicate-prisma: 219 files, 4150 tests passed. `@qadi/features`: 570 passed. `@qadi/example-nextjs`: 43 passed.
- `pnpm typecheck`, `pnpm lint` (house-style: 652 files clean, 3 switches, budgets unmoved), `pnpm circular`: clean.
- Acceptance greps: one import in `SeedStanding.ts`; decision-read token count 2 in `SeededQuestion.ts`, 0 in `SeedStanding.ts`; `get(subject)` 2, `stepSeed(` 1, `AnnounceState|announceState|announced:` 0; `packages/*/src` changes are exactly the two files; the forbidden-construct scan over the added lines of the diff prints 0 and the id scan prints 0.
- Comment hits recorded: scanning `SeedStanding.ts` with a loose pattern matched only prose words (`as`, `switch` in comments) and `QD-217` read as `D-21` (a spec id, allowed). No code hit.

## Deviations from Plan

None - plan executed as written, apart from the ordering note above (amendment applied together with the code, not after a separate pre-amendment run).

## Known Stubs

None.

## Threat Flags

None. T-103-06 to T-103-08 are mitigated by the standing table; T-103-09 and T-103-10 stay accepted as in the plan.

## Self-Check: PASSED

- `packages/react/src/SeedStanding.ts`: found. Commit `b63cfc1b`: found, an ancestor of HEAD.
