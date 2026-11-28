---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 06
subsystem: react
tags: [react, suspense, subject-change, atoms, useDecisionSuspense]

requires:
  - phase: QD-104 plan 04
    provides: subjectPending, the provider's asked subject in the gate scope
provides:
  - makeSubjectDecisions in SeededQuestion.ts (package-private)
  - GateScope.subjectDecision and an exported useGateScope (package-private)
  - the provider-held family, rebuilt per runtime
  - useDecisionSuspense reading the asked subject's decision while pending

affects: [104-07, 104-08, 104-09, 104-10]

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec
ids: ADR-QD-218
mechanism: asked-subject-evaluation

actuals:
  tokens: 5500
  tasks: 2
  commits: 2
plan_head_before: 97a05abdec669357978caabee36e4dcebac9fc67
plan_head_after: f08cf33ca93dc30d0fed5eb28c3ccd0d25742989
commits: 2

tech-stack:
  added: []
  patterns: ["one structurally keyed Atom.family per provider, held in a ref keyed by the runtime"]

key-files:
  created: []
  modified:
    - packages/react/src/SeededQuestion.ts
    - packages/react/src/useGate.ts
    - packages/react/src/QadiProvider.tsx
    - packages/react/src/hooks.ts
    - packages/react/test/SeededQuestion.test.ts
    - packages/react/test/QadiProvider.pending.test.tsx

key-decisions:
  - "mechanism: asked-subject-evaluation (decided autonomously at plan time): while pending, the suspending reader reads its question asked for the provider's subject, an evaluation that settles without the provider's commit."
  - "Where React commits the changing render (s1, s2) the reader resolves once the registry holds the new subject and its decision settles; where React cannot commit until the reader resolves (s3, s4) it resolves with the new subject's own decision, because there the resolution clause and the settle clause of D-07 cannot both hold. Decided autonomously."

requirements-completed: []
requirements-advanced: [SUBJ-02, SUBJ-03]

status: complete
duration: 20min
completed: 2026-11-28
---

# Phase 104 Plan 06: The Suspending Reader Reads the Asked Subject Summary

**`useDecisionSuspense` reads an evaluation of its question for the provider's subject while a subject change is pending, so it never returns the previous subject's decision and waits on no commit; one structurally keyed `Atom.family` per provider, held in a ref, nothing module scope or public.**

mechanism: asked-subject-evaluation (decided autonomously at plan time)

## Accomplishments

- `SeededQuestion.ts`: `makeSubjectDecisions(runtime)` returns `(question, subject) => atom`; one `Atom.family` keyed by a plain `{ policy, resource, subject }` record, each entry `Effect.never` for no subject (stays `Initial`), else `evaluate` under `CurrentSubject`, with `withReactivity([DECISIONS_KEY])`. No seed.
- `useGate.ts`: `GateScope.subjectDecision`; `useGateScope` exported (not in the barrel).
- `QadiProvider.tsx`: a ref holding `{ runtime, open }`, replaced in render only when `atoms.runtime` differs by identity; `subjectDecision` added to the `gateScope` memo. The commit effect, `QadiContextValue`, the asked-subject ref and ticket 34's comment are unchanged.
- `hooks.ts`: `useDecisionSuspense` keeps `useGate` for registration, then reads `scope.subjectDecision({ policy, resource }, scope.subject)` when `subjectPending(scope.subject, held)`, else the gate's atom, through `useAtomSuspense(…, { suspendOnWaiting: true })`.
- Tests: three graph rows (equal question and subject share one atom, another subject another; admin allow and visitor deny; `undefined` stays `Initial` after real turns) and the sign-out row.

## Verification (outputs in the session scratchpad)

- Red window over `packages/react`, no window open: exit 0, 48 files, 866 passed before the new rows and 870 after; no `OUTSIDE ::`, `NO TESTS` or `LOAD FAILURE` line.
- Suspense rows: S1 pass, S2 pass, S3 pass, S4 pass (none `fail-on-stale`, none `hold`).
- Sign-out row: pass (the reader stays on the fallback and logs no `Allow`).
- `pnpm typecheck`, `pnpm lint` (house-style 656 files clean), `pnpm circular`: exit 0.
- `pnpm example` (newsroom e2e, `SuspenseDemo` under a server-action user switch): 30 passed.
- Counted decision reads in `packages/react/src`: `DecisionOutcome.ts` 3, `SeededQuestion.ts` 2 (no counted token added). No module-scope table or family added (only `SubjectAtom.ts` matches the scan, as at base). Barrel untouched.
- No RED, kept or existing expectation edited.

## Owner checkpoint

owner checkpoint: not triggered (no existing test moved, no RED or kept row needed a changed expectation).

## Deviations from Plan

None to the code. One acceptance criterion cannot print 0 as written: the test commit's "no existing line removed" check sees one removed line, the single import `import { makeSeededQuestion } from "../src/SeededQuestion.ts"` that gained `makeSubjectDecisions`. No expectation changed.

The sign-out row was not run against the phase base, so "fails at the phase base" is the plan's claim, not a measurement here.

## Known Stubs

None.

## Threat Flags

None. The asked evaluation runs through the atom set's own runtime (T-104-19, accepted).

## Self-Check: PASSED

- Commits 4c58a692 (fix) and f08cf33c (test) are on `audit-fixes`; the six files exist and are in them.
