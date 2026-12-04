---
phase: QD-116-core
plan: 10
subsystem: core
tags: [decisions-envelope, wire, untrusted-decode, schema-tagged-error, subject-key, spec, changeset, effect]

requires:
  - phase: QD-116-core plan 09
    provides: decideEach, the batch each group of rows is decided through
  - phase: QD-116-core plans 05 to 07
    provides: ClientDecisionWire, ResourceWire, PolicyCatalog and PolicyRefWire, SubjectKey and subjectKeyOf
provides:
  - "@qadi/core exports answerDecisions(catalog, options?)(body): decodes a decisions request only through untrustedDecoder, refuses it before any evaluation (Malformed, TooDeep, TooManyRows, DuplicateId, SubjectMismatch), answers the session's own subject only, never fails"
  - "@qadi/core exports DecisionsRequest, DecisionsRefusal, DecisionsAnswer, DECISIONS_ROUTE_PATH (/__decide), DECISIONS_MAX_ROWS (100), decodeDecisionsAnswer and AnswerDecisionsOptions"
  - "DecisionUnavailable, the thirteenth Schema.TaggedError, carrying only reason Evaluation | UnknownPolicy; SCHEMA_ERROR_BUDGET 13 with AGENTS.md section 4"
affects: [QD-116-core plan 11, Phase 117 http decisions route, Phase 118 effect-ui remote evaluation]

actuals:
  tokens: 62000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns: ["a free-tagged prepare refusal (TooManyRows) merged into the decoder's refusal union and mapped with Match.tagsExhaustive", "one generic answering function over the key's service, two public overloads (Digest unkeyed, Mac keyed) as subjectKeyOf has", "rows grouped by ref in first-seen order, one decideEach per group, reassembled by the request's unique id"]

key-files:
  created:
    - packages/core/src/DecisionsWire.ts
    - packages/core/test/DecisionsWire.test.ts
    - packages/core/test/DecisionsWire.tst.ts
    - .changeset/core-decisions-wire.md
  modified:
    - packages/core/src/Errors.ts
    - packages/core/src/index.ts
    - packages/core/test/surface.test.ts
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/overview.md
    - spec/behaviors/19-hydration.md
    - spec/decisions/060-schema-taggederror-for-the-nine-wire-crossing-errors.md
    - spec/decisions/072-schema-taggederror-for-accessdenied-and-undischargedobligation.md
    - spec/decisions/143-untrusted-json-is-decoded-through-one-module.md
    - spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "answerDecisions takes the catalog's resolve only (Pick<PolicyCatalog<...>, resolve>) internally, with the public overloads generic over PolicyCatalog<R>, because a PolicyCatalog<R>'s ref is contravariant in R and would not assign to a wider record"
  - "a session subject that cannot be keyed (KeyRefusal, or CryptoError on the keyed path) is SubjectMismatch with one warning naming neither subject nor cause, so the refusal set stays the five"
  - "an encodeClientDecision failure (never reached for a seed the classes accept) reads as DecisionUnavailable(Evaluation), never a throw or a defect"
  - "groups run one after another, so options.resourceConcurrency bounds the rows in flight across the whole request, not per group"

requirements-completed: [CWIRE-07, CWIRE-09]

duration: about 30min
completed: 2026-12-03
status: complete
plan_head_before: c01f6119321d603a8ccce7167843764f3e3554b4
plan_head_after: 23be9985cbc5217b0d5d0d54b84cf6e2791cc532
commits: 3
---

# Phase QD-116 Plan 10: The decisions envelope Summary

**`answerDecisions(catalog, options?)(body)` answers a decisions request for `CurrentSubject` only and never fails: it decodes through `untrustedDecoder`, settles every refusal (Malformed, TooDeep, TooManyRows, DuplicateId, SubjectMismatch) before any port is asked, then answers one keyless, trace-free row per request row under the session key, with `DecisionUnavailable` (the thirteenth `Schema.TaggedError`, only a reason) for an unknown ref or a failed row.**

## Accomplishments
- `Errors.ts`: `DecisionUnavailable` after `CustomPredicateError` as `Schema.TaggedError` with `reason: Schema.Literals(["Evaluation", "UnknownPolicy"])`. It is named in none of `EvaluationError`, `QadiError` or `ERROR_CODES`. The header's exception paragraph gained one sentence.
- `scripts/check-house-style.mjs` `SCHEMA_ERROR_BUDGET` 12 to 13 (comment's boundary list extended) and AGENTS.md section 4 ("Thirteen", the `AccessDeniedPublic` sentence now "the twelfth by order", a `DecisionUnavailable` table row) in the same commit as the class; `[schema-error]` and `[schema-error-table]` pass.
- `DecisionsWire.ts`: the request schema (rows capped by `Schema.isMaxLength(DECISIONS_MAX_ROWS)`), the closed five-reason `DecisionsRefusal`, `DecisionsAnswer`, `DECISIONS_ROUTE_PATH = "/__decide"`, the module-level request decoder (`unknownKeys: "refuse"`, `prepare` refusing an own `rows` array over the cap as a free-tagged `TooManyRows` before its rows are decoded), `decodeDecisionsAnswer`, and `answerDecisions` as `Effect.fn("qadi.answerDecisions")` with an unkeyed (`Digest`) and a keyed (`options.key`, `Mac`) overload. No `orDie`, `Effect.die`, throw, `Schema.decode*`, `JSON.parse`, `encodeSync` or `switch`; the dispatch is `Match.tagsExhaustive`.
- Barrel at its path position (value group, `AnswerDecisionsOptions` type group, `DecisionUnavailable` in the Errors group) and `ROOT_VALUES` (the nine new value names).
- Records: BEH-QD-886 (the id the orchestrator had reserved) in `19-hydration.md`, overview rows and the Errors prose, notes on ADR-QD-060, 072 and 143, ADR-QD-228 amended to 1.5 (decision item 5 and a consequence), traceability rows, the CCR-QD-509 row extended, and `.changeset/core-decisions-wire.md` (`@qadi/core` minor).

## Evidence
- RED/GREEN: Task 1 is a tracer, one `feat` commit with its first test. Task 2's 28 added cases all passed against Task 1's source on first run, so there was no RED to quote and no `fix` commit (the plan anticipates this: "fix `DecisionsWire.ts` only where a case shows a gap"). To show the tests bite, four temporary mutations were each run and reverted with `git checkout -- packages/core/src/DecisionsWire.ts`: no `===` subject check failed "another subject's key is a SubjectMismatch" and the keyed-server case; no `prepare` failed both 101-row cases; `resourceConcurrency` ignored failed the "at most 3 rows in flight" case; `includeTrace` true failed the keyless, trace-free case.
- Refusal tests, each asserting a reply of exactly the keys `_tag` and `reason`, a signature store with zero reads, and no `qadi.evaluate` or `qadi.decideEach` span: "undefined is Malformed", "a number is Malformed", "an empty object is Malformed", "a missing rows field is Malformed", "an extra top-level key is Malformed", "an extra key inside a row is Malformed", "a ref without a hash is Malformed", "a subject key that is not a key is Malformed", "101 rows are TooManyRows", "101 rows that would not decode are TooManyRows, checked before they are decoded", "a repeated row id is a DuplicateId", "another subject's key is a SubjectMismatch", "a resource nested 10,000 levels is TooDeep, never a RangeError". Plus "a session subject that cannot be keyed is a SubjectMismatch, with one warning naming nothing" and, in the keyed block, "refuses the unkeyed key sent to a keyed server as a SubjectMismatch, before any evaluation".
- Other cases: the reply shape and round trip, an empty `rows`, exactly 100 rows answered, an unknown, tampered or unkeyable ref (`UnknownPolicy`, no port asked) and the others still answered, a failed port and a resource-less row (`Evaluation`, the encoded form exactly `_tag` and `reason`, no "offline" text), two sessions answered at once (a latched store sees both in flight; each reply has its own key and decisions), `resourceConcurrency: 3` holding exactly 3 in flight over ten rows with request order kept (and 1 with no option), the keyed key answered, and `decodeDecisionsAnswer` reading back every reason and row kind, refusing an undeclared key and an unknown reason.
- Types (`DecisionsWire.tst.ts`, 3 positive pins, `not.toBeCallableWith` count 0): unkeyed needs `EvaluationServices | Digest.Digest`, keyed `EvaluationServices | Mac.Mac`, error `never`, and `DecisionsRefusal` is exactly the five literals.
- Counts: `extends Schema.TaggedError` in `Errors.ts` 13 (was 12); `"packages/core/src/Errors.ts": 13` in the budget 1; "Thirteen measured, budgeted exceptions" in AGENTS.md 1; the forbidden-token grep over `DecisionsWire.ts` (comment lines excluded) prints 0. `UNTRUSTED_DECODE_BUDGET` needed no row: the module holds no counted token, so the gate passed without an edit. `SCHEMA_ERROR_BUDGET` was the only budget that moved.
- `pnpm check:pr`: exit 0. `Test Files 348 passed (348)`, `Tests 8845 passed (8845)` (plan 09: 8816); second project 34 files, 570 tests; `house-style: 703 file(s) clean (3 declared switch(es), 97 type-test file(s))` (96 before); `api-surface: 985 export(s)` (976 before); `package-install: 9 package(s) ... 566 runtime export(s)` (558 before). `DecisionsWire.ts` coverage 100% statements, 90.62% branches, 100% lines. Tail of `reports/116-10-check-pr.log`:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

- Spec gates also run on their own before the last commit: `spec-revise --check`, `verify-traceability --strict` (21 pass), `pnpm spec:api`, `pnpm spec:package`, `pnpm spec:examples`.

## Task Commits
1. **Task 1 (tracer): the decisions envelope and DecisionUnavailable** - `8ff60a13` (feat)
2. **Task 2: refusals, rows, concurrency, keyed overload, types** - `b553ec37` (test); no src gap, so no fix commit
3. **Task 3: records, changeset** - `23be9985` (docs); the merge gate ran after it and needed no fix

## Deviations from Plan

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5** - as plans 01 to 09 did and as the orchestrator directed; one `Co-Authored-By:` line per commit, the trailer check (with the Sonnet name) printed 1 for all three.

**2. [Note] Task 2 had no RED.** The cases were written after Task 1's source, which the tracer shape requires, and all passed first time. The four mutation runs above stand in for the red step; none touched an existing expectation.

**3. [Note] The test file's `answer` helper takes a closure instead of options.** `answerDecisions` has two overloads (unkeyed, keyed), and one options-typed helper would have chosen the unkeyed overload for a keyed call; a closure keeps each call on its own overload's types.

**4. [Note] ADR-QD-228's own consequence links ADR-QD-036 by its real file name** (`036-qadi-http-package-shape.md`); the plan did not name one. `spec/decisions/index.yaml` was not edited because no title or status changed.

**Total deviations:** 1 attribution, 3 notes. **Impact:** none on any existing test, budget or wire; the only budget that moved is `SCHEMA_ERROR_BUDGET`, 12 to 13, as planned.

## Issues Encountered
None blocking. Slips of my own, fixed before commit: a literal-widening type error in the refusal `Match` (each arm annotated `DecisionsRefusal`); a test that forked its fibers inside `Effect.all` and so lost them when their parents ended (forked sequentially from the test body); `undefined` cannot go through `JSON.stringify` (that one case skips the wire step).

## Known Stubs
None.

## Threat Flags
None beyond the plan's register. T-116-30 is met by the evaluated subject being `CurrentSubject` and a key not `===` the session's being refused with a counting store showing no read; T-116-31 by `seedEntryOf(..., false)`, keyless rows, a reason-only `DecisionUnavailable` and a warning that names no subject, key or cause (asserted against the carol and session-key text); T-116-32 by the depth guard, the pre-decode row cap and `resourceConcurrency`; T-116-33 by `catalog.resolve` recomputing the hash (a tampered ref is `UnknownPolicy` with no read); T-116-34 by the behaviour stating that a decisions allow is presentation.

## User Setup Required
None.

## Next Phase Readiness
The envelope and its route path are in core for Phase 117 (the http route, which owns the byte cap and turns an unparseable body into `undefined`) and Phase 118 (effect-ui's remote evaluation, which reads the reply with `decodeDecisionsAnswer`). Plan 11 runs the full `pnpm check`. CCR-QD-509 stays open.

## Self-Check: PASSED
- Files exist: `packages/core/src/DecisionsWire.ts`, `packages/core/test/DecisionsWire.test.ts`, `packages/core/test/DecisionsWire.tst.ts`, `.changeset/core-decisions-wire.md`.
- Commits `8ff60a13`, `b553ec37`, `23be9985` are ancestors of HEAD.
- Acceptance: `extends Schema.TaggedError` in `Errors.ts` 13; the budget line 1; "Thirteen measured, budgeted exceptions" 1; forbidden tokens in `DecisionsWire.ts` 0; `DecisionUnavailable` in `Errors.ts` 2 and not in the `EvaluationError`, `QadiError` or `ERROR_CODES` declarations; refusal-name lines in `DecisionsWire.test.ts` 17; `not.toBeCallableWith` in `DecisionsWire.tst.ts` 0; `answerDecisions` in `spec/overview.md` and `spec/behaviors/19-hydration.md` at least 1 each; `DecisionUnavailable` in ADR-QD-060 and 072 at least 1 each; trailer check 1 on all three commits; `pnpm check:pr` exit 0.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
