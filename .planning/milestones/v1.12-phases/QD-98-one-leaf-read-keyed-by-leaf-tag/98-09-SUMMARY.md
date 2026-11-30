---
phase: QD-98-one-leaf-read-keyed-by-leaf-tag
plan: 09
subsystem: testing
tags: [tstyche, vitest, PortAccess, MissingResourceId, seen-failing, scratch-variants]
status: complete
requires:
  - 98-03/98-04 (98-check.mjs's scratch, variant, seen-failing, evidence, scratch-clean and commit modes)
  - 98-08 (the PortAccess.tst.ts base pins, the MissingResourceName.test.ts and QadiHttpError.test.ts RED rows, the red-rows line)
provides:
  - "The `## Plan 09` block of 98-RED-EVIDENCE.md: pin-relationship, pin-custom, pin-signature, pin-any-acted, pin-results, subject-hit-span, scope-ignored and red, each seen failing on a scratch clone"
  - "The 94 RED rows (core 93, http 1) seen red on an unchanged clone of HEAD, every selected row failing, with a read's die, a judgement's throw and the http decode refusal named"
affects:
  - 98-10 (the spike's typing gate compares against base pins now each seen failing)
  - 98-12 (the fix turns these 94 rows green; the scope-ignored and subject-hit-span variants show the green rows that must stay green)
tech-stack:
  added: []
  patterns:
    - "A tstyche pin variant is recorded through `variant -- node scripts/run-tstyche.mjs`, and the failing titles of the full output are added as a `- failing:` line, because the block keeps only the first three lines"
    - "A titled vitest variant is recorded through `seen-failing --plan`, which writes no edit line, so the edit is added by hand under its heading"
key-files:
  created:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-09-SUMMARY.md
  modified:
    - .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md
key-decisions:
  - "pin-results moves askActed's general overload to `Effect<void, ...>` and widens the implementation signature to `ActedResult | void`, not an `Effect.asVoid` on the body, so the Any-scoped overload stays compatible and only the general call's pin moves"
  - "subject-hit-span is recorded by `seen-failing --plan` directly, because a `variant` wrapping `seen-failing` would see its exit 0 on success and refuse the run"
  - "scope-ignored renames requireResourceId's implementation parameter to `_leaf` so the clone's core src compiles clean and the run fails only on the behaviour"
requirements: [LREAD-02, LREAD-03, WX-06]
requirements-completed: []
estimate:
  tokens: 90000
actuals:
  tokens: 2500
  tasks: 2
  commits: 1
plan_head_before: b3c1239795fd38e9ac59630532ea514b620e91cf
plan_head_after: 8c8f30e2b9df24badadc17156b0f7d14fce65301
coverage:
  - id: D1
    description: "Every base pin of plan 08 seen failing on a one-edit scratch variant of HEAD (pin-relationship, pin-custom, pin-signature, pin-any-acted, pin-results)"
    requirement: WX-06
    verification:
      - kind: other
        ref: "node .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-check.mjs evidence --plan 09 pin-relationship pin-custom pin-signature pin-any-acted pin-results subject-hit-span scope-ignored"
        status: pass
    human_judgment: false
  - id: D2
    description: "The subject-hit span and scope-ignored behaviour variants seen failing through the existing green rows"
    requirement: LREAD-02
    verification:
      - kind: other
        ref: "98-check.mjs evidence --plan 09 subject-hit-span scope-ignored"
        status: pass
    human_judgment: false
  - id: D3
    description: "The 94 RED rows seen red on an unchanged clone of HEAD, 94 selected and 94 failing"
    requirement: LREAD-03
    verification:
      - kind: other
        ref: "98-check.mjs seen-failing --plan 09 --label red --pattern \"without a relation\" --count 94; 98-check.mjs evidence --plan 09 ... red"
        status: pass
      - kind: other
        ref: "98-check.mjs commit \"docs(98-09): record the base pins and rows seen failing\" .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md"
        status: pass
    human_judgment: false
duration: 10min
completed: 2026-11-29
---

# Phase 98 Plan 09: The base pins and RED rows seen failing Summary

**Each of the five PortAccess.tst.ts base pins and two behaviour facts broken by one planted edit on a scratch clone and seen failing in tstyche or vitest; the 94 RED rows (core 93, http 1) seen red on an unchanged clone of HEAD, every one failing.**

## Performance

- **Duration:** about 10 min
- **Started:** 2026-11-29T14:00:52Z
- **Completed:** 2026-11-29T14:11:00Z
- **Tasks:** 2
- **Files modified:** 1 (plus this summary)

## Accomplishments

- `pin-relationship`, `pin-custom`, `pin-signature`: a leading `interpreter: Interpreter` parameter on `askRelationship`, `askCustom` and `askSignature` makes each "admits no translator" negative pin fail ("Type is callable with the given arguments"). Its positive twin and the result pin's call fail with it, because the call shape moved. 3 of 492 type tests fail in each tstyche pass, all in `PortAccess.tst.ts`.
- `pin-any-acted`: deleting `askActed`'s `AnyActedLeaf` overload fails only "an acted read of an Any-scoped leaf cannot fail for a missing resource id" (1 of 492).
- `pin-results`: moving each read's result type fails exactly the five result pins, each named in the record. The Any-scoped acted pin keeps passing.
- `subject-hit-span`: `readAttribute`'s subject-hit branch wrapped in `Effect.withSpan(attributeResolverPort.span)` fails both "an attribute the subject carries emits no span" rows, `Evaluate.test.ts:2942` and `Predicate.test.ts:1689`, with "expected NativeSpan … to equal undefined". The clone's core src compiles clean.
- `scope-ignored`: a `requireResourceId` that fails on any absent id, whatever the scope, fails 64 rows of `MissingResourceName.test.ts` under the RED exclusion. Every failing row is an `Any`-scope judgement row; 198 pass and 93 are skipped.
- `red`: `seen-failing --pattern "without a relation" --count 94` on a clone of HEAD selected 94 rows and saw all 94 fail, none passing. The record shows three kinds of failure:
  - a read's die: Schema validation failed inside `qadi.acted`, through `requireResourceId`
  - a judgement's throw: the same error raised at `DecisionHistory.ts:448`
  - the http decode refusal: `SchemaError: Missing key at ["relation"]`

## Task Commits

1. **Task 1: Tracer, one pin seen failing end to end, then every other pin and the two behaviour variants.** Its record was committed together with Task 2's in the plan's one evidence commit, as the plan's output requires.
2. **Task 2: The RED rows seen red, then the evidence commit.** `8c8f30e2` (docs): `docs(98-09): record the base pins and rows seen failing`.

**Plan metadata:** the `docs(98-09): complete the base pins and rows seen failing plan` commit (this summary, STATE.md, ROADMAP.md)

## Files Created/Modified

- `.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md`: the `## Plan 09` heading and its eight blocks
- `.planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-09-SUMMARY.md`: this summary

## Decisions Made

- `pin-results` on `askActed`: the general overload declares `Effect<void, …>` and the implementation signature widens to `ActedResult | void`. Piping the body through `Effect.asVoid` would have made the Any-scoped overload incompatible with the implementation (TS2394).
- `subject-hit-span` is recorded by `seen-failing --plan` directly. `seen-failing` exits 0 when every selected row fails, so wrapping it in `variant` would be refused as "the command passed".
- No Effect-native module applies: this plan writes no code. The variants are one-edit Python string replacements in scratch clones.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The record's three-line failing text does not reach the pin each block is about**
- **Found during:** Task 1 (the tracer, `pin-relationship`)
- **Issue:** `variant` keeps only the first three lines of the run's text. For the three translator variants, those lines show the positive twin's failure, which tstyche prints first. For `pin-results`, the record must name the five titles.
- **Fix:** the same clone was run again, unrecorded, with its output saved under the session scratchpad. A `- failing:` line was then added under each tstyche block's `- exit:` line, naming every failing pin by title and line.
- **Files modified:** 98-RED-EVIDENCE.md
- **Verification:** `evidence --plan 09 …` passes, because the added lines are neither headings nor result lines.

**2. [Rule 3 - Blocking] `seen-failing` blocks carry no edit line, and its default three failing lines show only reads**
- **Found during:** Task 1 (`subject-hit-span`) and Task 2 (`red`)
- **Fix:**
  - `subject-hit-span` got a hand-written `- edit:` line under its heading.
  - `red` got a `- counts:` line and three lines naming a read (the die), a judgement (the throw) and the http decode (the refusal). Their causes were read from a second, unrecorded vitest run of the RED rows on the same unchanged clone.
- **Files modified:** 98-RED-EVIDENCE.md
- **Verification:** `evidence --plan 09 … red` passes.

---

**Total deviations:** 2 auto-fixed (both Rule 3: the record had to say what the plan requires).
**Impact on plan:** None on scope. Every run happened on a scratch clone, and the generated `- result:` lines were never edited.

## Issues Encountered

- The pin variants break callers in `packages/core/src`:
  - the translator variants: `Walk.ts` calls the read with one argument too few
  - `pin-results`: `Walk.ts` reads a `void`
  - `pin-any-acted`: `Predicate.ts` gains `MissingResourceId`, and an import goes unused
  
  tstyche reports only test-file diagnostics, and every failing tstyche entry is a `PortAccess.tst.ts` pin the edit targets. So each block fails for its own reason, and none needed rebuilding.
- No owner Stryker process was running during the runs (`pgrep -fl stryker` was empty).

## User Setup Required

None. No external service configuration required.

## Next Phase Readiness

- Ready for 98-10, the spike's build and typing gate. The base pins it maps the keyed variant against are each shown to fail when their fact moves.
- The scratch root is removed: `scratch-clean --check` passes. The tree is clean outside the owner's never-staged paths.

---
*Phase: QD-98-one-leaf-read-keyed-by-leaf-tag*
*Completed: 2026-11-29*

## Self-Check: PASSED

- FOUND: .planning/phases/QD-98-one-leaf-read-keyed-by-leaf-tag/98-RED-EVIDENCE.md (`## Plan 09` with eight blocks, `evidence --plan 09` exit 0)
- FOUND: 8c8f30e2 on HEAD's history; `98-check.mjs commit` judge exit 0, one trailer
