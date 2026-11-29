---
phase: QD-104-children-see-rechecking-while-a-subject-change-is-pending
plan: 04
subsystem: react
tags: [react, decision-outcome, subject-change, gates, house-style]

requires:
  - phase: QD-104 plan 02
    provides: the fourteen window rows and four kept rows, the red-window script
  - phase: QD-104 plan 03
    provides: ADR-QD-218, the pending mapping
provides:
  - subjectPending and awaitingSubject in DecisionOutcome.ts
  - useGates marking every result while the asked subject is not the registry's
  - the provider's asked subject held by equivalence in the gate scope
  - DECISION_READ_BUDGET for DecisionOutcome.ts at 3, with AGENTS.md section 13

affects: [104-05, 104-06, 104-07, 104-08, 104-09, 104-10]

phase_base: d7a18d079b9385b144635070f75edcdc9cb3b7ec
ids: ADR-QD-218

actuals:
  tokens: 9000
  tasks: 1
  commits: 1
plan_head_before: 835148c64419f118bca81e03f890ff9d1bba563f
plan_head_after: 2ec269fa8cdaabe8b3bba54c70e5dd4da3ff9b5e
commits: 1

tech-stack:
  added: []
  patterns: ["a render-time ref that holds only what was asked, replaced by equivalence"]

key-files:
  created: []
  modified:
    - packages/react/src/DecisionOutcome.ts
    - packages/react/src/useGate.ts
    - packages/react/src/QadiProvider.tsx
    - scripts/check-house-style.mjs
    - AGENTS.md

key-decisions:
  - "The marker is AsyncResult's waiting constructor, called only in DecisionOutcome.ts; the budget rises by that one counted token."
  - "useGates returns the atom's own record when not pending, so an unpending render keeps identity."

requirements-completed: []
requirements-advanced: [SUBJ-02, SUBJ-03]

status: complete
duration: 25min
completed: 2026-11-28
---

# Phase 104 Plan 04: Every Gate Reads Rechecking While a Subject Change Is Pending Summary

**`useGates` compares the provider's asked subject with the registry's (subscribed read, structural equivalence) and marks every result as a re-check while they differ, so `<Can>`, `<Cannot>`, `useCan`, `useDecision`, `useProjected`, `usePolicies`, `useQuestions` and the gate registry read `Rechecking` in the changing render; nothing is written in render.**

## Accomplishments

- `DecisionOutcome.ts`: `subjectPending(asked, held)` (module-private `sameSubject`, the `Option` lift `SubjectAtom.ts` uses) and `awaitingSubject(result, pending)`, beside `outcomeOf`. Package-private, not in the barrel.
- `useGate.ts`: `GateAtoms` adds `"subject"`, `GateScope.subject`, one `useAtomValue(scope.atoms.subject)`; while pending `results` is mapped through `awaitingSubject`, otherwise it is the atom's own record. Entries, the registry's recorded `state` and the returned `results` all read the marked record.
- `QadiProvider.tsx`: `asked` ref replaced only when `subjectPending(asked.current, subject)`; `gateScope` carries `subject: askedSubject`. Ticket 34's comment last sentence rewritten. The commit effect, `RegistryOwner.ts`, `SubjectAtom.ts`, `useSubject`, `QadiContextValue` and the barrel are untouched.
- Budget: `DecisionOutcome.ts` 2 to 3, names `["outcomeOf", "awaitingSubject"]`, AGENTS.md section 13 sentence, same commit.

## Verification (outputs in the session scratchpad)

- Red window, `--open suspense`, `packages/react`: exit 0; 4 failing, all in the `suspense` entry (S1 to S4, plan 104-06's); 862 passed, 47 of 48 files green. The `window` entry no longer fails.
- devtools, http, audit, testing, promise, predicate-sql, predicate-prisma: 3432 passed. BDD suite: 570 passed. Example tests: 43 passed.
- `pnpm typecheck`, `pnpm lint` (house-style: 656 files clean), `pnpm circular`: exit 0.
- `pnpm example` (newsroom e2e): 30 passed.
- Decision-read counts: `[["DecisionOutcome.ts",3],["SeededQuestion.ts",2]]`.
- No RED, kept or existing test was edited.

## Owner checkpoint

owner checkpoint: not triggered (no existing test moved).

## Deviations from Plan

None to the code. One acceptance criterion cannot print 0 as written: the AX-04 scan over added lines matches ` as [A-Z{]`, which hits the two namespace imports the plan itself mandates (`import * as Equivalence`, `import * as Option`). Those are the only two hits; no `as` assertion, `!`, `any`, `switch`, `fnUntraced` or module-scope `let` was added. The `owner.commit(atoms, subject` check prints 0 on a zero-context diff (the line shows only as context in a default diff, because the ticket 34 comment above it was edited).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- Commit 2ec269fa present on `audit-fixes`; the five files exist and are in it.
