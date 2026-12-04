---
phase: QD-116-core
plan: 01
subsystem: core
tags: [rename, sink, spec, changeset, effect]

requires:
  - phase: QD-115
    provides: the v1.15 Effect UI milestone brief and its owner decisions
provides:
  - "@qadi/core exports the sink outcome type as EvaluationOutcome (Decided | Failed); the name DecisionOutcome is free for the decision reader moving in"
  - "ADR-QD-228, the CCR-QD-509 row, core's Breaking changeset and the first 0.13 upgrade-guide section of the phase"
affects: [QD-116-core plans 02 to 11]

actuals:
  tokens: 27000
  tasks: 3
  commits: 2

tech-stack:
  added: []
  patterns: ["mechanical rename proven by reverse substitution against the base commit"]

key-files:
  created:
    - spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md
    - .changeset/core-evaluation-outcome-renamed.md
  modified:
    - packages/core/src/DecisionRecord.ts
    - packages/core/src/SinkCodec.ts
    - packages/core/src/SinkEmit.ts
    - packages/core/src/index.ts
    - spec/README.md
    - spec/decisions/index.yaml
    - spec/traceability.md
    - apps/website/src/content/docs/docs/reference/upgrading.md

key-decisions:
  - "The sink's outcome type is EvaluationOutcome and SinkCodec's private projection is outcomeWireOf (ADR-QD-228)"
  - "ADR-QD-044 and ADR-QD-135 keep their text and take a dated amendment note instead of an edit"

requirements-completed: [CMOV-01, CWIRE-09]

duration: 20min
completed: 2026-12-03
status: complete
plan_head_before: c4cec73ef46bc793dae32ebf2a1a29c442fd4f5f
plan_head_after: a1f6a4f57fb99dc3e039563bd833ab975f63fdfd
commits: 2
---

# Phase QD-116 Plan 01: Rename the sink outcome type Summary

**`@qadi/core`'s sink type `DecisionOutcome` is now `EvaluationOutcome` and `SinkCodec`'s private `outcomeOf` is `outcomeWireOf`, a byte-for-byte mechanical rename across 22 code files, with ADR-QD-228, CCR-QD-509, a Breaking changeset and an upgrade-guide section opened.**

## Performance

- **Completed:** 2026-12-03T01:31Z
- **Tasks:** 3
- **Files modified:** 36 (22 code, 14 records)

## Accomplishments
- The sink type is `EvaluationOutcome` in core, devtools and the devtools-simulator steps; the barrel's `./DecisionRecord.ts` type group reads `EvaluationOutcome, ObligationOutcome, SinkRecord` in ASCII order.
- Every changed code file reverse-substitutes to its `48585168` content (the loop printed no path), so the wire, the `Decided`/`Failed` tags and every encoded byte are untouched.
- Spec and ADR records: ADR-QD-228 (new, Rev 1.0), dated notes on ADR-QD-044 and ADR-QD-135, the CCR-QD-509 row, the traceability and index entries, and the sink type renamed in `overview.md`, behaviours 24, 25, 28, 29 and the devtools-spec overview.
- `.changeset/core-evaluation-outcome-renamed.md` (`@qadi/core` minor, `**Breaking.**`) and the `## 0.13: the sink's outcome type is EvaluationOutcome` upgrade section, whose After fence compiles under `pnpm spec:website-examples`.

## Evidence

- `git grep -n -w DecisionOutcome -- packages/core packages/devtools features ':!**/CHANGELOG.md'`: 61 lines before, 1 after (`packages/core/test/v4-api-smoke.test.ts:144`, a comment on `@qadi/react`'s reader). `git grep -n -w outcomeOf -- packages/core/src` is empty (2 lines before); `outcomeWireOf` appears twice in `SinkCodec.ts`.
- Reverse-substitution loop (`EvaluationOutcome` to `DecisionOutcome`, `outcomeWireOf` to `outcomeOf`) against `48585168`: empty output over 22 changed files.
- `pnpm vitest run --project core --project devtools`: `Test Files 217 passed (217)`, `Tests 6249 passed (6249)` before and after.
- `pnpm typecheck` 0 `error TS`; `pnpm test:tstyche`, `pnpm test:bdd`, `node scripts/check-house-style.mjs` exit 0; `pnpm circular`: "No circular dependency found!" before and after.
- Records: `node scripts/spec-revise.mjs --check` ok; `verify-traceability.sh --strict` PASS 21, FAIL 0; `spec:website-examples` 92 blocks compile; `spec:examples` 126; `spec:claims` 8 claims; `spec:gates` 27 steps match.
- Ids: ADR-QD-228 (Rev 1.0), CCR-QD-509. `spec/README.md` Revision 1.502 to 1.503.
- `git diff --name-only 48585168 -- packages/react` prints nothing.
- `pnpm check:pr` exit 0; last lines of the log:

```
[run-check 17/18] pnpm bench:self-test
self-test: 25 passed
[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
```

## Task Commits

1. **Task 1: rename the sink type and private projection** - `3e2e7ac2` (refactor)
2. **Task 2: records, ADR-QD-228, CCR-QD-509, changeset, upgrade section** - `a1f6a4f5` (docs)
3. **Task 3: merge gate** - no commit; `pnpm check:pr` green first time

**Plan metadata:** the docs commit following this summary.

## Decisions Made
- Followed the plan. The rename is the type's name and one private const only.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Commit trailer names Sonnet 5.5, not Opus 5.5**
- **Found during:** Task 1 commit
- **Issue:** the plan's run rules require the trailer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`, but this session's attribution instruction names `Claude Sonnet 5.5`, the model that actually made the commits.
- **Fix:** both commits carry exactly one `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` line. The plan's trailer-check command, run verbatim, prints 0; with the model name swapped it prints 1.
- **Commits:** `3e2e7ac2`, `a1f6a4f5`

**2. [Note] Two acceptance counts differ from the plan's by a cosmetic amount**
- `/usr/bin/grep -c "EvaluationOutcome" spec/behaviors/24-decision-sink.md` prints 3, not 2: the Change History entry that `spec-revise.mjs` writes names the type. The two code mentions are renamed as planned.
- `spec/devtools-spec/00-overview.md` has no Revision or Change History rows, so `spec-revise.mjs` cannot revise it; its one sentence was renamed and no revision row exists to bump. `spec:claims` stays green.

**Total deviations:** 1 attribution (trailer model name), 2 count/revision notes. **Impact:** none on behaviour or the wire.

## Issues Encountered
- zsh does not word-split an unquoted variable, so the first perl rename call opened one bogus path and failed before editing anything; it was redone under `bash -c`.

## Known Stubs
None.

## Threat Flags
None.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
- The name `DecisionOutcome` is free in `@qadi/core`'s barrel; plans 116-02 onward can move the readers in. ADR-QD-228 and the CCR-QD-509 row are open for later revisions to extend.

## Self-Check: PASSED
- Files exist: ADR-QD-228 file, `.changeset/core-evaluation-outcome-renamed.md`.
- Commits `3e2e7ac2` and `a1f6a4f5` are ancestors of HEAD.

---
*Phase: QD-116-core*
*Completed: 2026-12-03*
