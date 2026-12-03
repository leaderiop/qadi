---
phase: QD-118-binding
plan: 13
subsystem: effect-ui-reading
tags: [effect-ui, decisionAt, queryMany, stale-allow, decision-read-budget, self-test]
requires:
  - phase: QD-118
    provides: plan 12's readers and their module-private read, plan 11's decisions entry, core's outcomeOf
provides:
  - "decisionAt(results, ref, row, subject): one row of a decisions list read by its recomputed args"
  - "DecisionAt.test.ts: every row of a queryMany reads Pending across SetSubject, through the real layer"
  - "[decision-read-budget-self-test] and rawDecisionReadsIn in scripts/check-house-style.mjs"
  - "prototype (b) retired"
affects: [page-state plan, Can and Cannot plan, hydration plan, EUI-08]

plan_head_before: 6e3c361979a12ea1878185fbc6ed9f13993f5718
plan_head_after: fcfce6473c2056c6975ec9a63bb32ce2f9b97053
actuals:
  tokens: 22000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A list row is found by the args the entry constructor builds, recomputed from the subject key, the reference and the row, never by position"
    - "A gate scan factored into a function its own self-test calls, so a plant is read by the code that will refuse it"

key-files:
  created:
    - packages/effect-ui/test/DecisionAt.test.ts
  modified:
    - packages/effect-ui/src/Reading.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - scripts/check-house-style.mjs
    - spec/overview.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/effect-ui-binding.md
  deleted:
    - packages/effect-ui/test/prototypes/QueryManySwitch.test.ts

key-decisions:
  - "decisionAt reads an absent entry as Pending itself and every present entry through the shared read, which reads Initial as Pending via outcomeOf; no subject-differs rule, as prototype (b) recorded"
  - "decisionAt's row parameter is ProjectedResource<NoInfer<Ref>>, so a projection made for another policy is refused as in decisions"
  - "The self-test counts a plant with the scan's own function, rawDecisionReadsIn, and defines refused as outside DECISION_READ_BUDGET with a count above zero"

requirements-completed: []

coverage:
  - id: D1
    description: "decisionAt reads each row of a decisions list by its args, whatever order the resources were asked in"
    requirement: EUI-08
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/DecisionAt.test.ts#decisionAt reads each row's own answer by its args"
        status: pass
    human_judgment: false
  - id: D2
    description: "After SetSubject every row reads Pending until the new answers land, and no frame shows A's allow on any row"
    requirement: EUI-08
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/DecisionAt.test.ts#after SetSubject every row reads pending until the new answers land"
        status: pass
    human_judgment: false
  - id: D3
    description: "A row not asked, a list asking nothing and an unknown subject read Pending"
    requirement: EUI-08
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/DecisionAt.test.ts (a row not asked; a list asking nothing; an undefined subject)"
        status: pass
    human_judgment: false
  - id: D4
    description: "A raw decision read in packages/effect-ui/src is proven refused; a test file and an outcomeOf line are proven not counted; DECISION_READ_BUDGET unchanged"
    requirement: EUI-08
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs ([decision-read-budget-self-test]); shown to fail when a plant's count is changed"
        status: pass
    human_judgment: false
  - id: D5
    description: "Records: BEH-QD-893 as built, the prototype outcome row, overview, traceability, CCR-QD-511 and changeset"
    verification:
      - kind: other
        ref: "spec-revise --check; verify-traceability.sh --strict (21 PASS, 0 FAIL); pnpm spec:api; pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 25min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 13: decisionAt and the raw-read self-test Summary

**`decisionAt` reads one row of a `decisions` list by the args recomputed from the subject key, the reference and the row (absent, `Initial` and unknown-subject read `Pending`, the rest through `outcomeOf`), a Play-style test shows every row `Pending` across `SetSubject(B)` with no frame showing A's allow, and `[decision-read-budget-self-test]` proves a raw read in the effect-ui binding is refused while `DECISION_READ_BUDGET` stays as it was.**

## Performance

- **Duration:** about 25 min
- **Completed:** 2026-12-03T13:09Z
- **Tasks:** 3
- **Files:** 1 created, 9 modified, 1 deleted

## Accomplishments

- `decisionAt(results, ref, row, subject)` in `packages/effect-ui/src/Reading.ts`, exported from the barrel, with the surface list and the overview row.
- `DecisionAt.test.ts` (5 tests, DOM-free, through `decisionLayer` and `TestHost`): the same three rows asked in either order read `Allowed,Denied,Allowed`; after `SetSubject(bob)` the frames show `Pending,Pending,Pending` until bob's answers land and then `Denied,Denied,Denied`, no frame containing `Allowed`; a row not asked reads `Pending`; a list asking nothing reads `Pending`; a stub list holding a failure reads `Failed` for a known subject and `Pending` for an undefined one.
- `rawDecisionReadsIn(rel, line, isTestFile)` is the scan's own per-line count, called by the scan and by the new self-test.
- Prototype (b), `prototypes/QueryManySwitch.test.ts`, is deleted and the folder with it. Row (b)'s evidence is `DecisionAt.test.ts`.

## Self-test plant list

`[decision-read-budget-self-test]` (counts through `rawDecisionReadsIn`; "refused" is a count above zero at a path outside `DECISION_READ_BUDGET`):

| Path | Line | Counted | Refused |
| ---- | ---- | ------- | ------- |
| `packages/effect-ui/src/Reading.ts` | `if (AsyncResult.isSuccess(result) && !result.waiting) {` | 2 | yes |
| `packages/effect-ui/test/Reading.test.ts` (test file) | the same line | 0 | no |
| `packages/effect-ui/src/Reading.ts` | `const outcome = outcomeOf(result, subject?.key);` | 0 | no |
| `packages/core/src/DecisionOutcome.ts` | `if (AsyncResult.isInitial(result)) {` | 1 | no (budgeted) |

It also fails if no plant is under `packages/effect-ui/`. Bite check: with the first plant's expected count changed from 2 to 3 the gate printed `[decision-read-budget-self-test] planted ... counts 2 and is refused; expected 3 and refused.` and exited 1; restored from a copy. The budget entries are unchanged (the diff against `64d2c64f` removes no `SubjectPending.ts` line).

## Task Commits

1. **Task 1 (tracer): decisionAt, and a queryMany list across a subject switch** - `8628581a` (feat)
2. **Task 2: the raw decision read self-test with an effect-ui plant** - `c1618e0c` (test)
3. **Task 3: retire the queryMany prototype and record decisionAt** - `fcfce647` (test)

Trailer check printed `1` after each. Tracer gate: Task 1's two test files, `pnpm typecheck`, `check-house-style.mjs` and `pnpm spec:api` passed before Task 2.

## Evidence

`pnpm check:pr` (`reports/118-13-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`spec-revise --check` passes; `verify-traceability.sh --strict` 21 PASS, 0 FAIL. `test -e packages/effect-ui/test/prototypes` fails (gone). `DecisionAt.test.ts` appears in the "Prototype outcomes" section. `pnpm-lock.yaml` untouched: nothing was installed.

## Decisions Made

See `key-decisions`. `decisionAt` does not branch on `Initial` itself: the shared `read` goes through `outcomeOf`, which reads `Initial` as `Pending`, and a raw `isInitial` would be a read the budget refuses.

## Deviations from Plan

None - plan executed exactly as written. Two small notes: the plan's list of `files_modified` for Task 1 was extended by nothing; the test's "undefined subject" case builds a stub `KeyedResults` by hand (a failure entry under any args) so that only the subject state decides the read, which the mounted tests cannot show.

## Issues Encountered

None. The new tests passed on the first run; their discrimination rests on asserting the whole frame text on each side of the switch and on the stub case reading `Failed` for a known subject.

## Known Stubs

None.

## Threat Flags

None new. T-118-35: `decisionAt` reads by the current key's args and the test checks every row in every frame across the switch. T-118-36: the self-test plants a raw read in `packages/effect-ui/src/Reading.ts` and sees it refused. T-118-SC: no package installed.

## Next Phase Readiness

All five readers exist and are pinned; both binding-rule prototypes are retired. The page-state, `Can`/`Cannot` and hydration plans can read through them. EUI-08 is declared again by 118-18 and is not marked complete here.

## Self-Check: PASSED

`Reading.ts` (`export const decisionAt`), `DecisionAt.test.ts` exist; `prototypes/` is gone; commits `8628581a`, `c1618e0c` and `fcfce647` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` and `verify-traceability.sh --strict` pass.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
