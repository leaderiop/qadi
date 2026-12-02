---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 04
subsystem: core
tags: [leaf-judgement, tracer, evaluate, toPredicate, acted-leaves]

requires:
  - phase: QD-111
    provides: "plan 02's golden and plan 03's characterisation audit"
provides:
  - "LeafNeeds.ts: UndeterminedOutcome, HeldJudgement, RefusedJudgement, UndeterminedJudgement, LeafJudgement, LeafJudgements, LEAF_JUDGEMENTS, judgementOf; the acted rows answer judgements"
  - "Walk.ts: LEAF_TRACE, isDenial, leafTrace; evaluateActed builds its trace only through them"
  - "Predicate.ts: LEAF_JUDGED, judged; the AskActed arm folds through them"
  - "Compare.ts: OpenVerdict; VERDICT_UNDETERMINED typed by it"
affects: [QD-111 plans 05 to 13]

actuals:
  tokens: 14000
  tasks: 2
  commits: 2

plan_head_before: 0ad1205c30af4aa74a1fa9522a6f0784486e6a09
plan_head_after: 76ff78bf64c0c3eea44b7b61a974ece9c887ccbd

tech-stack:
  added: []
  patterns:
    - "a table indexed by a tag the code wrote (AGENTS.md 5a's third form) translates a judgement to a trace and to a fold"
    - "a mapped-type table plus a generic accessor, LEAF_JUDGEMENTS[outcome], typed with no cast"

key-files:
  created: []
  modified:
    - packages/core/src/Compare.ts
    - packages/core/src/LeafNeeds.ts
    - packages/core/src/Walk.ts
    - packages/core/src/Predicate.ts
    - packages/core/test/LeafNeeds.test.ts
    - packages/core/test/LeafNeeds.tst.ts
    - packages/core/test/UndeterminedDeny.test.ts
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md

key-decisions:
  - "judgementOf is the generic accessor, not the fallback: it typechecks with no cast under tsc 7.0.2+effect-tsgo.0.67.5, so plans 05 and 06 use it."
  - "A leaf's denial is built only by LEAF_TRACE's Refused and Undetermined entries; no other function taking a leaf tag returns a denial (for ADR-QD-224)."

requirements-completed: []

duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 04: The Tracer Summary

**The acted leaves are judged once (`HasActed`/`HasNotActed` rows answer a `Held`, `Refused` or `Undetermined` judgement) and `evaluate` and `toPredicate` each translate that judgement by its tag through one table, with nothing a caller observes changed.**

Tracer commit `4f14a4e9` (`refactor(111-04): judge the acted leaves once, translated by both interpreters`); evidence commit `76ff78bf` (`docs(111-04): record the tracer`).

## What was built

- `Compare.ts`: `OpenVerdict = "ReferenceAbsent" | "Incomparable"`; `VERDICT_UNDETERMINED` keeps its name and values, its annotation is now `{ readonly [V in Verdict]: V extends OpenVerdict ? true : false }`.
- `LeafNeeds.ts`: the judgement type (distributive `LeafJudgement<O>`), the closed table `LEAF_JUDGEMENTS` (eleven entries, built once at load), `judgementOf`, and the two acted rows as `judgementOf(ACTED_ROWS.<tag>(answer))`. `LEAF_UNDETERMINED` stays for the other arms.
- `Walk.ts`: `AllowingTrace`, `EstablishedDenial`, `MarkedDenial`, `LEAF_TRACE`, `isDenial`, `leafTrace`; `evaluateActed` is one `leafTrace(...)` call with `ACTED_DENIAL`'s sentences unchanged.
- `Predicate.ts`: `True`/`False` variant types, a generic `established`, `LEAF_JUDGED` (its `Undetermined` entry typed `{ holds: False; cannot: True }`) and `judged`; `AskActed` folds through `judged`.
- Tests (OA-2, D-21): the six acted cells expect `{ _tag, outcome }`, the acted row-type pin expects `(answer: ActedResult) => LeafJudgement<ActedOutcome>` and refuses `judgementOf("NotHeld")`, `UndeterminedDeny.test.ts`'s `answerOf` reads the judgement's tag through `ANSWER_OF_KIND`, and a new `describe("judgementOf")` pins that every read of one outcome shares the table's constant.

## judgementOf, not the fallback

`judgementOf = <O extends LeafOutcome>(outcome: O): LeafJudgement<O> => LEAF_JUDGEMENTS[outcome]` typechecks with no `as`: a mapped type indexed by the generic `O` resolves to `LeafJudgement<O>`. `pnpm typecheck` exit 0. The plan's fallback was not taken. `isDenial`'s predicate `judgement is Exclude<J, HeldJudgement>` and `leafTrace`'s generic sentence parameter also compiled with no cast.

## Gates at the tracer commit

| Gate | Result |
| ---- | ------ |
| `pnpm typecheck` | exit 0 |
| core project | 0 failed of 4060; golden ran 65 assertions, all passed |
| `pnpm test:tstyche` | exit 0, 510 passed, 2 skipped |
| `node scripts/check-house-style.mjs` | `683 file(s) clean (3 declared switch(es), 92 type-test file(s))` |
| `pnpm circular` | `No circular dependency found!` |
| characterisation audit | exit 0; golden and `LeafVerdict.test.ts` unchanged, three OA-2/D-21 files `ok` |
| forbidden constructs added | 0; `PortAccess.ts`, `DecisionHistory.ts`, `SignatureMatch.ts` unchanged; no new src file |

The identity test was seen failing on a scratch (`judgementOf` returning `{ ...LEAF_JUDGEMENTS[outcome] }`): `AssertionError: Held: expected { _tag: 'Held', outcome: 'Held' } to equal { _tag: 'Held', outcome: 'Held' }` / `Compared values have no visual difference.` The scratch was reverted with `git checkout -- packages/core/src/LeafNeeds.ts`. Full record: `111-RED-EVIDENCE.md`, `## Plan 04: the tracer`.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Threat Flags

None. T-111-09 and T-111-10 are mitigated by the types of `LEAF_JUDGED.Undetermined` and `LEAF_TRACE.Undetermined`; the golden's fold and mark columns stay green.

## Self-Check: PASSED

- `4f14a4e9` and `76ff78bf` are ancestors of HEAD; `LEAF_JUDGEMENTS`, `OpenVerdict`, `LEAF_TRACE` and `LEAF_JUDGED` are present in the source.
