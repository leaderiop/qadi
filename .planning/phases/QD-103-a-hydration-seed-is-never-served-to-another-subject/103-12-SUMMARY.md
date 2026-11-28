---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 12
subsystem: react
tags: [gap-closure, fix, react, hydration, seed, subject-atom]
status: complete

requires:
  - phase: QD-103
    provides: plan 103-11 (the nine red rows, window keys `unseen` and `unseenProvider`), plan 103-10 (the gap base and ADR-QD-217 1.3)
provides:
  - SubjectAtom.ts, the atom set's subject atom with a per-registry record of every subject held
  - SubjectsHeld, holdSubject, spendsSeed and stepSeedIn in SeedStanding.ts
  - read spending a seed from the record, whether or not its question was read when the subject changed

affects: [103-13, 103-14, 103-15]

requirements-completed: [SEED-02, AX-03, AX-04, AX-06, AX-08]

estimate:
  tokens: 130000
  raw_tokens: 130000
  tasks: 3
  confidence: low
actuals:
  tokens: 9000
  tasks: 3
  commits: 2
plan_head_before: 4e7b84c5b14af0a825bd079efc9fc3c38c64c0c4
plan_head_after: 2bf4f0fdc349dbc9ccf0937bdf155227fc9d7541
commits: 2

tech-stack:
  added: []
  patterns: ["a record kept beside the atom that sees every write, in a WeakMap keyed by the registry, outside the registry's nodes"]

key-files:
  created:
    - packages/react/src/SubjectAtom.ts
  modified:
    - packages/react/src/SeedStanding.ts
    - packages/react/src/QadiAtoms.ts
    - packages/react/src/SeededQuestion.ts
    - packages/react/test/SeededQuestion.test.ts
    - packages/react/src/RegistryOwner.ts
    - packages/react/test/RegistryOwner.test.ts
    - packages/react/test/QadiAtoms.test.ts

key-decisions:
  - "The record is written by the subject atom (every write and every build), so a change nothing read still spends the seed."
  - "The equality moved into SubjectAtom.ts as subjectEquivalence lifted over Option, which drops the hand-written undefined guards the gap base measured as survivors."

duration: 20min
completed: 2026-11-28
---

# Phase 103 Plan 12: The fix Summary

**The subject atom now records every subject each registry has held, and `read` spends a seed from that record, so X to Y to X and X to signed out to X never bring a seed back whether or not anything read its question.**

## Accomplishments

- `SeedStanding.ts` (additions only; `stepSeed` and its table untouched): `SubjectsHeld` (`None` / `One` / `Changed`), `heldNone`,
  `holdSubject`, `spendsSeed`, `stepSeedIn`, dispatched by `Match.type<SubjectsHeld>().pipe(Match.tagsExhaustive(...))` built once at
  module scope.
- `SubjectAtom.ts` (new, package-private, no `"use client"`, imports neither `QadiAtoms.ts` nor `SeededQuestion.ts`): `makeSubjectAtom()`
  returns `{ atom, heldIn }`. The atom is a kept-alive `Atom.writable` whose build returns its own last value (`get.self`) and folds it
  into the record, and whose write folds previous and next into the record of the registry a kept-alive helper atom returns, then
  `setSelf`. The record is a `WeakMap` keyed by registry, one per call. Equality is `subjectEquivalence` lifted over `Option`.
- `QadiAtoms.ts` builds its subject atom with `makeSubjectAtom()` and hands `heldIn` to each question; its own equality and the
  `subjectEquivalence` import are gone. `SeededQuestion.ts`'s `read` takes `heldIn(get.registry)` after its subscribed `get(subject)`
  and steps with `stepSeedIn`; it still has exactly one `AsyncResult.isInitial(` and one `AsyncResult.isSuccess(`.
- Three comments (`RegistryOwner.ts`, RO16, `QadiAtoms.test.ts`) name where the subject is now recorded; only comment lines changed.

## Effect modules used

`effect/Match` (`tagsExhaustive`, hoisted, as `RegistryLease.ts`), `effect/Equivalence` (`mapInput`), `effect/Option`
(`makeEquivalence`, `fromUndefinedOr`, `getOrUndefined`), `effect/reactivity/Atom` (`writable`, `readable`, `withEquality`, `keepAlive`,
`get.self`, `get.registry`, `ctx.setSelf`). Considered and not used: a seed-grant-style node holding the record, because a node is cleared
by `reset` and the record must outlive it.

## Moved test lines

Only the two helpers in `SeededQuestion.test.ts` (`questionOf`, `pendingQuestionOf`): each built `Atom.make<AuthSubject | undefined>(undefined).pipe(Atom.keepAlive)`
and now builds `makeSubjectAtom()` and passes `heldIn`; the `AuthSubject` type import they no longer need is removed, and `makeSubjectAtom`
is imported. The commit removes exactly those three lines. The liveness array and the owner-approved flipped row (plan 103-11,
"Make it literal") are untouched here.

## Verification

- Red window over `packages/react`, no window open: exit 0, 767 passed, no `OUTSIDE ::`, `NO TESTS` or `LOAD FAILURE` line. The nine red rows pass.
- `packages/devtools react http audit testing promise predicate-sql predicate-prisma`: 220 files, 4199 tests passed. Features: 570 passed. Example: 43 passed.
- `pnpm typecheck`, `pnpm lint` (house-style: 654 files clean), `pnpm circular`: clean.
- Forbidden-construct scan over the added source lines: no hit. Plan/decision/requirement id scan over added `packages/react` lines: no hit.
- Acceptance greps: `subjectsEqual`, `Atom.withEquality`, `subjectEquivalence` in `QadiAtoms.ts` 0 each; `makeSubjectAtom()` 1; `stepSeedIn(` 1; `heldIn(get.registry)` 1;
  read-token count 2 in `SeededQuestion.ts`, 0 in the other two; barrel, engine, provider, event, house-style script, AGENTS.md and spec/overview.md unchanged since the gap base.

owner checkpoint: not triggered

No existing expectation other than the helper lines moved, so Task 2 was a no-op.

## Deviations from Plan

**1. [Type error] `Option.fromUndefinedOr<AuthSubject>` did not typecheck against `withEquality`.** Found at `pnpm typecheck`; fixed by
naming the input `AuthSubject | undefined` (`Option.fromUndefinedOr<AuthSubject | undefined>`). Same file, same commit (`1cd0ad93`).

**2. Plan-internal inconsistency, no action.** Task 1's acceptance criterion lists exactly four changed source files from `GAP_BASE..HEAD`;
Task 3's `RegistryOwner.ts` comment edit adds a fifth after the Task 1 commit. At the Task 1 commit it was exactly the four. The next plans' same check should expect five.

## Task Commits

1. Task 1: `1cd0ad93` fix(103-12): a seed is spent by every subject its registry has held
2. Task 2: no-op, checkpoint not triggered
3. Task 3: `2bf4f0fd` docs(103-12): comments name where the subject is recorded

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. No network, auth or schema surface; the record is a private `WeakMap`.

## Self-Check: PASSED

- `packages/react/src/SubjectAtom.ts` exists; `1cd0ad93` and `2bf4f0fd` are ancestors of HEAD.
