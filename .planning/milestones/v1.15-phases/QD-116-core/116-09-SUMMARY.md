---
phase: QD-116-core
plan: 09
subsystem: core
tags: [decide-each, batch, per-row-result, span, span-key-budget, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 08
    provides: the CCR-QD-509 row this plan extends
provides:
  - "@qadi/core exports decideEach(policy, resources, options?) and DecideEachOptions: one policy over many resources, one Result<Decision, EvaluationError> per resource in input order, never failing the call, bounded by resourceConcurrency (default 1), under a qadi.decideEach span carrying qadi.resource_count"
affects: [QD-116-core plans 10 to 11]

actuals:
  tokens: 60000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["Effect.fn(span.name) with annotateAsked before the first row, as decideSubjects", "Struct.omit to drop the refused and the batch-only options at runtime", "a hand-built latch layer on a port (no error constructed) for in-flight counting"]

key-files:
  created:
    - packages/core/test/DecideEach.test.ts
    - .changeset/core-decide-each.md
  modified:
    - packages/core/src/Qadi.ts
    - packages/core/src/EvaluationSpan.ts
    - packages/core/src/index.ts
    - packages/core/test/Qadi.tst.ts
    - packages/core/test/EvaluationSpan.contract.test.ts
    - packages/core/test/EvaluationSpan.test.ts
    - packages/core/test/surface.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/07-enforcement.md
    - spec/behaviors/30-port-calls.md
    - spec/decisions/188-the-evaluate-familys-spans-are-declared-once-and-a-failed-span-says-what-was-asked.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "DecideEachOptions is Omit<EvaluateOptions, resource | evaluationId> with both refused as never plus resourceConcurrency; at runtime Struct.omit drops all three before a row is evaluated, so an untyped caller's resource or id cannot reach a row"
  - "a resourceConcurrency that is not a positive integer reads as 1, failing toward sequential, never toward fan-out"
  - "Struct.omit (effect/Struct) is the installed module that does the option drop; no destructuring with unused names and no hand-written key filter"

requirements-completed: [CWIRE-06, CWIRE-09]

duration: about 15min
completed: 2026-12-03
status: complete
plan_head_before: 7e3412c4f1e0945e444692119ef295c46b11614f
plan_head_after: c6abaef48b021e7d32c67f027ddf15ec9ba79199
commits: 3
---

# Phase QD-116 Plan 09: decideEach Summary

**`decideEach(policy, resources, options?)` returns each resource's own `Result<Decision, EvaluationError>` in input order, with a failing row failing only itself and the call never failing, bounded by `resourceConcurrency` (default 1, anything but a positive integer reads as 1), under a `qadi.decideEach` span whose `qadi.resource_count` is declared once in `EvaluationSpan.ts`.**

## Accomplishments
- `Qadi.ts`: `decideEach` (`Effect.fn(decideEachSpan.name)`, `annotateAsked` first, then `Effect.forEach` of `Effect.result(evaluate(...))` with the validated `concurrency`) and `DecideEachOptions`. An `undefined` element is a row asked with no resource, built without a `resource` key (`exactOptionalPropertyTypes`). The doc comment says why it is not `filter` (reports, keeps failures) and why it is sequential by default (BEH-QD-108's reason). No `orDie`, no `Effect.die`, no `fnUntraced`, no `switch`.
- `EvaluationSpan.ts`: `decideEachSpan`, in `decideSubjectsSpan`'s shape, key `qadi.resource_count` spelled once in source (`git grep qadi.resource_count -- packages/core/src` prints one line).
- Barrel (`decideEach` value, `DecideEachOptions` type) and `ROOT_VALUES`; `decideEachSpan` added to `EvaluationSpan.test.ts`'s `spans`, `questions`, round-trip, no-answer and public-name lists.
- Span golden in `EvaluationSpan.contract.test.ts` ("qadi.decideEach", "a resource batch with an action carries exactly its count, policy tag and action"), header updated.
- Records: BEH-QD-885 (new, `07-enforcement.md`), overview rows for `decideEach` and `DecideEachOptions` and a line in the reporting-versus-enforcing table, BEH-QD-714 and BEH-QD-715 restated with a dated amendment, ADR-QD-188's table row and dated note, traceability rows (BEH-QD-885, `DecideEach.test.ts`, INV-QD-006, BEH-QD-714, `Qadi.tst.ts`), the CCR-QD-509 row extended, and `.changeset/core-decide-each.md` (minor).

## Evidence
- Measured span-key count: `EvaluationSpan.contract.test.ts` moved from 96 to 99 (the golden writes three keys: count, policy tag, action; the span name is not counted). `SPAN_KEY_LITERAL_BUDGET` and AGENTS.md section 6's row both say 99.
- New id: BEH-QD-885 (from `node scripts/next-id.mjs BEH`). A second call made while reading the next free id reserved 886, which is unused: a gap, which the register tolerates.
- New tests: 9 in `DecideEach.test.ts` (per-row failure with the middle row failing through a scripted signature store, empty batch and its zero count read through `decodeSpan`, a single row equal to `decide`'s `Result`, an `undefined` element failing only itself with `MissingResource`, a fresh evaluation id per row, `resourceConcurrency` 3 holding exactly 3 in flight over ten rows with input order kept, no option holding exactly 1, `0`, `-1`, `1.5` and `NaN` each reading as 1, and `options.concurrency` still reaching a row's children); 1 golden in `EvaluationSpan.contract.test.ts`; 1 type test in `Qadi.tst.ts` (positive pins only, no new negative callable pin: `not.toBeCallableWith` count in `Qadi.tst.ts` stays 5, equal to `48585168`).
- Sensitivity: with the invalid-value fallback changed from 1 to 5 the two sequential and invalid-value concurrency tests failed; the source was restored from a copy.
- No RED failure to quote for Task 2: its cases passed on first run (no src gap), so there is no `fix` commit.
- `pnpm check:pr`: exit 0. `Test Files 347 passed (347)`, `Tests 8816 passed (8816)` (plan 08: 8806); second project 34 files, 570 tests; `house-style: 701 file(s) clean (3 declared switch(es), 96 type-test file(s))`; `api-surface: 976 export(s)` (974 before); `package-install: 9 package(s) ... 558 runtime export(s)` (557 before). Tail of `reports/116-09-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit 0
```

## Task Commits
1. **Task 1 (tracer): decideEach, one policy over many resources** - `7613a493` (feat)
2. **Task 2: empty, single, bounded and refused-option cases, type pins** - `c19e2e1e` (test); no src gap, so no fix commit
3. **Task 3: records, changeset** - `c6abaef4` (docs)

## Deviations from Plan

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5** - as in plans 01 to 08 and as the orchestrator directed; one `Co-Authored-By:` line per commit, the trailer check (with the Sonnet name) printed 1 for all three.

**2. [Note] `EvaluationSpan.test.ts`'s public-name list gained `"qadi.decideEach"`.** Adding the span to that file's `spans` list (which the plan names) extended its exact-names expectation by one row; no existing expectation changed.

**3. [Note] The per-row failure test drives the signature port, not the attribute port.** The attribute port is keyed by subject, so it cannot fail one resource and not another; the signature store is keyed by resource id. It is scripted through `scriptedPort` (no hand-built error, `PORT_DOUBLE_BUDGET` untouched). The concurrency tests use a hand-built latch layer on the same port, which constructs no port error.

**Total deviations:** 1 attribution, 2 notes. **Impact:** none on any existing wire, tag, test or budget beyond the planned 96 to 99.

## Issues Encountered
None blocking. Slips of my own, fixed before commit: `makeSubjectId` is exported from `Identity.ts`, not `AuthSubject.ts`; `noUncheckedIndexedAccess` made a destructured row possibly `undefined` (the test maps rows to tags instead); a stray `export -f` printed the shell's function table once.

## Known Stubs
None.

## Threat Flags
None beyond the plan's register. T-116-27 is met by `resourceConcurrency` defaulting to 1 and invalid values reading as 1 (tested for 0, -1, 1.5, NaN); T-116-28 by each row being its own `Result` and the per-row failure test; T-116-29 by `evaluationId` refused by the type, dropped at runtime, and the fresh-id-per-row test.

## User Setup Required
None.

## Next Phase Readiness
`decideEach` is in core for the decisions endpoint (plan 10), which caps rows at 100 itself. CCR-QD-509 stays open.

## Self-Check: PASSED
- Files exist: `packages/core/test/DecideEach.test.ts`, `.changeset/core-decide-each.md`, `packages/core/src/Qadi.ts`, `packages/core/src/EvaluationSpan.ts`.
- Commits `7613a493`, `c19e2e1e`, `c6abaef4` are ancestors of HEAD.
- Acceptance: `qadi.resource_count` in `packages/core/src` 1 line (`EvaluationSpan.ts`); `orDie|Effect.die|fnUntraced` in `Qadi.ts` 0, equal to `48585168`'s count 0; the contract-test number is 99 in `scripts/check-house-style.mjs` and AGENTS.md; `resourceConcurrency` in `DecideEach.test.ts` 7; `not.toBeCallableWith` in `Qadi.tst.ts` 5, equal to `48585168`; `qadi.decideEach` in `30-port-calls.md` 4, `decideEach` in `07-enforcement.md` 6 and `overview.md` 4; trailer check 1 on all three commits; `pnpm check:pr` exit 0; `spec-revise --check`, `verify-traceability --strict`, `pnpm spec:api`, `pnpm spec:package`, `pnpm spec:examples` all pass.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
