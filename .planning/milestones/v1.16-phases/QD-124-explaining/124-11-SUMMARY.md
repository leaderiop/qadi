---
phase: QD-124-explaining
plan: 11
subsystem: devtools
tags: [public-surface, named-barrel, spec-overview, type-pins, INV-QD-487]

requires:
  - phase: QD-124-explaining
    provides: "the models of plans 03 and 05 to 10 (PortCallOutcome, whyNot, remedies, traceView, timelineDiff, rawRecordJson and their text)"
provides:
  - "the @qadi/devtools named barrel exports every explaining model name, in module-path order, with no runner and no bound constant"
  - "spec/overview.md rows for each name; PortCallLog and DiagnosticsWire describe evaluations and outcome"
  - "surface.test.ts value list and surface.tst.ts tag and shape pins"
  - "INV-QD-487's type pin: a Question is refused as rawRecordJson's argument, with its positive twin and budget row"
affects: [124-12, 124-14, 124-16, 124-17, 124-18, 124-20, 124-25, 124-27]

actuals:
  tokens: 9000
  tasks: 2
  commits: 2

plan_head_before: 10fbc8b7eaa448b6cc0bec966fe204a70bafc187
plan_head_after: 762822a6fb67c685b6aad871684b1de5c079de60

tech-stack:
  added: []
  patterns:
    - "a model name is public only through a named-barrel group; a runner (evaluateAllBranches, verifyRemedies, calibrate, planEvaluateAll, planRemedies) stays package-private so a verdict is computed only by simulate (T-124-29)"

key-files:
  created: []
  modified:
    - packages/devtools/src/index.ts
    - packages/devtools/test/surface.test.ts
    - packages/devtools/test/surface.tst.ts
    - spec/overview.md
    - spec/README.md
    - spec/decisions/246-explaining-a-decision-why-not-verified-remedies-a-trace-a-diff-and-a-page-pause.md
    - scripts/check-house-style.mjs
    - AGENTS.md
    - .planning/phases/QD-124-explaining/124-surface-expected.txt
    - .planning/phases/QD-124-explaining/124-surface-expected-deferred.txt

key-decisions:
  - "Three names beyond ADR-QD-246's pre-stated list were added: DiffVerdict (type, named inside ChangedQuestion), TimedTrace (type, named by sequenceOf's signature) and dropsBetween (value). The ADR Surface section, both 124-surface-expected*.txt files (now 42 and 39 lines), spec/overview.md, spec/README.md's CCR-QD-558 row, surface.test.ts and surface.tst.ts moved together."
  - "dropsBetween is exported rather than folded into timelineDiff: the caller stamps one drop reading per marked point and timelineDiff alone knows which point is the earlier one, but folding would change the four-argument timelineDiff signature and every one of plan 06's call sites and plan 20's stated design for one name of saving. Plan 20 can import it from @qadi/devtools."
  - "TraceCache, EvaluateOutcome, TraceRow, TimelineDiffCard, FailureKind, TIMELINE_DIFF_BOUND, WHY_NOT_BRANCH_BOUND, subPolicyAt, remeasure, neverAskedLeaves and LeafAnswer stay out of the barrel: no consumer plan needs a name for them (their module d.ts files carry them), and a plan that does adds the name to the ADR Surface then."
  - "No Denied alias is exported: WhyNotRun.ts and WhyNotText.ts each declare their own module-local alias, which their emitted d.ts carries; consumers write Extract<WhyNot, { _tag: 'Denied' }>."
  - "INV-QD-487's pin lives in packages/devtools/test/surface.tst.ts (budget row callable 1, AGENTS.md section 6 table row beside it), not in a new file: the file already pins the package's public types."

requirements-completed: [DVEXP-01, DVEXP-03, DVEXP-04, DVEXP-05, DVEXP-07]

coverage:
  - id: D1
    description: "Every explaining model name is public through the named barrel and documented in spec/overview.md; no runner or bound is exported"
    requirement: DVEXP-01
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs (named-barrel), pnpm spec:api, pnpm exec tsc -b packages/devtools"
        status: pass
    human_judgment: false
  - id: D2
    description: "The new values are pinned by surface.test.ts and each new union's tags and PortCallLog's keys by surface.tst.ts"
    requirement: DVEXP-03
    verification:
      - kind: unit
        ref: "packages/devtools/test/surface.test.ts; pnpm test:tstyche packages/devtools (both passes)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A Question is refused as rawRecordJson's argument, with a positive twin (INV-QD-487)"
    requirement: DVEXP-05
    verification:
      - kind: other
        ref: "packages/devtools/test/surface.tst.ts#the raw JSON of a record is encoded or not encodable, and only a timeline entry is read (INV-QD-487)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The built surface moved only by expected names"
    requirement: DVEXP-07
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 124-surface-base.json against a fresh build: 33 ADDED, no REMOVED or CHANGED, every line in 124-surface-expected.txt"
        status: pass
    human_judgment: false

duration: 30min
completed: 2026-12-07
status: complete
---

# Phase QD-124 Plan 11: Publishing the explaining models Summary

**The `@qadi/devtools` barrel now publishes the why-not, remedy, trace, sequence, timeline-diff and raw-record models (33 new names, no runner), each with an overview row and a value or type pin, and a Question is refused as `rawRecordJson`'s argument by a type pin.**

## Performance

- **Duration:** about 30 min
- **Tasks:** 2 of 2
- **Files modified:** 10

## Accomplishments

- Named-barrel groups in module-path order: `PortCallOutcome` and `EvaluationRow` extend `model/PortCalls.ts`; new groups for `RawRecord`, `TimelineDiff`, `TimelineDiffText`, `TraceText`, `TraceView`, `WhyNot`, `WhyNotRun` and `WhyNotText`. `SkippedRemedy` was already public.
- `spec/overview.md` (1.233) has a row per name; the `PortCallLog` row says `evaluations` replace the span ids and each call carries an `outcome`, and the `DiagnosticsWire` row says the wire carries both.
- `surface.test.ts` lists the 21 new values; `surface.tst.ts` re-exports the 23 new types and pins `WhyNot`, its blockers, `RemedyResult`, `TraceView`, `PortCallOutcome`, `TimelineDiff` and `RawRecordJson` tags, `ChangeKind`, and `keyof PortCallLog`.
- INV-QD-487's enforcement: `expect(rawRecordJson).type.not.toBeCallableWith(question)` with the positive twin `toBeCallableWith(entry)`; `NOT_CALLABLE_PIN_BUDGET` row `packages/devtools/test/surface.tst.ts` (callable 1) and the AGENTS.md section 6 table row were added together.

## Task Commits

1. **Task 1: barrel groups and overview rows** - `89cb5e91c` (feat)
2. **Task 2: value list, type pins and the INV-QD-487 pin** - `762822a6f` (test)

## Surface compare (fresh `pnpm build` against `124-surface-base.json`)

```
ADDED @qadi/devtools CalibrationRefusal (type)
ADDED @qadi/devtools ChangeKind (type)
ADDED @qadi/devtools ChangedQuestion (type)
ADDED @qadi/devtools DiffVerdict (type)
ADDED @qadi/devtools EvaluateAllOutcome (both)
ADDED @qadi/devtools EvaluationRow (type)
ADDED @qadi/devtools PolicyComparison (both)
ADDED @qadi/devtools PortCallOutcome (both)
ADDED @qadi/devtools RawRecordJson (both)
ADDED @qadi/devtools RemedyReport (both)
ADDED @qadi/devtools RemedyResult (both)
ADDED @qadi/devtools SequenceMessage (both)
ADDED @qadi/devtools TimedTrace (type)
ADDED @qadi/devtools TimelineDiff (both)
ADDED @qadi/devtools TimelineDiffText (type)
ADDED @qadi/devtools TraceCall (type)
ADDED @qadi/devtools TraceText (type)
ADDED @qadi/devtools TraceView (both)
ADDED @qadi/devtools VerifiedRemedy (type)
ADDED @qadi/devtools WhyNot (both)
ADDED @qadi/devtools WhyNotBlocker (both)
ADDED @qadi/devtools WhyNotBranch (type)
ADDED @qadi/devtools WhyNotText (type)
ADDED @qadi/devtools dropsBetween (value)
ADDED @qadi/devtools erasedText (value)
ADDED @qadi/devtools rawRecordJson (value)
ADDED @qadi/devtools sequenceOf (value)
ADDED @qadi/devtools timelineDiff (value)
ADDED @qadi/devtools timelineDiffText (value)
ADDED @qadi/devtools traceText (value)
ADDED @qadi/devtools traceView (value)
ADDED @qadi/devtools whyNot (value)
ADDED @qadi/devtools whyNotText (value)
surface-diff: 33 difference(s)
```

No `REMOVED` or `CHANGED` line; every `ADDED` line is in `124-surface-expected.txt`. Still to land, from later plans: `RemediesGrant`, `WhyNotSession`, `WhyNotState`, `fetchRemediesGrant` (`@qadi/devtools`), `remediesRoute`, `RemediesRouteOptions` (`@qadi/http`) and the three `@qadi/devtools-ui/effect-ui` lines (deferral unit).

## Files Created/Modified

See the frontmatter. The surface lists are `124-surface-expected.txt` (42 lines) and `124-surface-expected-deferred.txt` (39 lines).

## Decisions Made

See `key-decisions`. For plan 27: the final compare must equal the 42-line list (39 on deferral), not the 39 and 36 the ADR first stated; the ADR (revision 1.3) and CCR-QD-558's README row (revision 1.597) say so.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] Three names beyond the pre-stated surface**
- **Found during:** Task 1
- **Issue:** carry notes from plans 06 and 08 required `DiffVerdict` and `TimedTrace` as types named by public types, and `dropsBetween` for plan 20's changes session; none was in ADR-QD-246's Surface.
- **Fix:** added them to the barrel, the ADR Surface section (and its line counts), both expected files, `spec/overview.md`, `spec/README.md`, `surface.test.ts` and `surface.tst.ts` in the same change.
- **Files modified:** as listed above
- **Commit:** `89cb5e91c`, `762822a6f`

**2. [Rule 3 - Blocking] A `declare const` inside a tstyche `test` callback is refused (ts 1184)**
- **Found during:** Task 2
- **Fix:** the two `declare const`s moved to module scope in `surface.tst.ts`.
- **Commit:** `762822a6f`

No existing RED, characterization or value-pin expectation was changed: the `keyof PortCallLog` pin and every other pin added here is new.

## Known Stubs

None.

## Threat Flags

None. T-124-29: no runner is exported, `simulate` and `whatIf` remain package-private; the acceptance greps on the barrel print nothing.

## Self-Check: PASSED

- `packages/devtools/src/index.ts`, both commits (`89cb5e91c`, `762822a6f`) and the files above exist; `node scripts/check-house-style.mjs`, `pnpm spec:api`, `pnpm spec:verify:strict`, `node scripts/spec-revise.mjs --check`, `pnpm exec tsc -b packages/devtools`, `pnpm build`, the devtools surface vitest and `pnpm test:tstyche packages/devtools` (both passes) all pass.
- Not run: the full `pnpm check`, and gate 14 (`pnpm spec:package`), which plan 27 owns.

## Notes for later plans

- 124-12, 14, 16, 17, 18, 20: import any public model name from `@qadi/devtools`; `dropsBetween` is public for plan 20's `ChangesSession`.
- Any later name: edit the ADR-QD-246 Surface section, both `124-surface-expected*.txt`, `spec/overview.md` (cite CCR-QD-558), `surface.test.ts` and `surface.tst.ts` together, and bump the counts (42 and 39 today).
- 124-27: add `TimelineDiff.ts`, `TimelineDiffText.ts`, `WhyNot.ts`, `WhyNotText.ts`, `RawRecord.ts` to `stryker.devtools.mjs` if no glob covers them (carry notes 17 and 20).
- Close-out deviation carried from plan 05: its SUMMARY commit `aa5961b87` has no Co-Authored-By trailer (not amended).
