---
phase: QD-101-a-deny-rule-that-cannot-get-an-answer-refuses
plan: 09
subsystem: explanation-inspector-simplify
tags: [explain, inspector, devtools, simplify, undetermined, property]
requires:
  - phase: QD-101
    provides: "101-04 the rules walk marks and refuses; 101-07 the trace readers read the mark"
provides:
  - "`InspectNode.undetermined`, read from the aligned node's trace mark (never the reason); `NodeStatus` unchanged"
  - "`PolicyTree` renders `could not be established` (`data-undetermined`) beside a marked denied node when statuses are shown"
  - "`renderExplanation` states the deny-row rule for a table with a row evaluated as Deny"
  - "the property `simplify preserves the verdict and the mark` (800 seeded samples), with no `Simplify.ts` change"
affects: [101-10, 101-11, 101-12]
actuals:
  tokens: 30000
  tasks: 3
  commits: 3
plan_head_before: ac339a36ae1be31cff7500b7ed3a4a2b240b871c
plan_head_after: 8a0f7fd86591bf1fcd2cc1991988f17fb2ccef85
tech-stack:
  added: []
  patterns: ["a rendering is chosen by the row's evaluated effect (`effectiveEffect`), so a written effect outside the union earns the sentence too"]
key-files:
  created: []
  modified:
    - packages/devtools/src/model/Inspect.ts
    - packages/devtools/src/react/PolicyTree.tsx
    - packages/devtools/test/model/Inspect.test.ts
    - packages/devtools/test/react/VerdictTreatment.test.tsx
    - packages/core/src/Explanation.ts
    - packages/core/test/Explanation.test.ts
    - packages/core/test/ClosedUnionReaders.test.ts
    - features/features/explanation/explanation.feature
    - packages/core/test/Simplify.test.ts
key-decisions:
  - "The Simplify property draws a weighted mix (generic answer-leaf policies, tables over open leaves wrapped in the shapes simplify rewrites, and half the worlds with relationship and history both unanswered) because the plain generator marked only 128 of 800 samples"
  - "A marked evaluation is counted as a sample that holds a marked node anywhere (the plan's wording), with a second floor of 100 marked at the root"
  - "Rejected: parsing `reason` for the inspector, and adding a fourth `NodeStatus`"
requirements-completed: [DENY-05]
duration: 25min
completed: 2026-11-27
status: complete
---

# Phase 101 Plan 09: The inspector and the explanation show a denial that could not be established Summary

**The devtools inspector reads an undetermined denial from the aligned trace mark and shows `could not be established`; `renderExplanation` states that a deny row whose condition cannot be established applies; `Simplify.ts` is proven (800 samples) to keep (allowed, undetermined) with no source change.**

## Accomplishments

- Tracer (`Inspect.ts`, `PolicyTree.tsx`): `InspectNode.undetermined` is `node.trace !== undefined && !node.trace.allowed && node.trace.undetermined === true`. For the member table (`rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("reader"))], DenyOverrides)`, no resolver wired) the root and row 0 are marked `Denied` and row 1 (never run) is not; an established denial, an allow, and a tree with no trace are marked nowhere. A test rewords the reason and drops the mark to prove the reader follows the field. `PolicyTree` shows the muted `could not be established` span (`data-undetermined="true"`) only with statuses shown (INV-QD-041). Tracer verify (the two devtools files, 72 passed; `pnpm typecheck`) re-run green before expansion.
- Explanation (`Explanation.ts`): the `Table` arm inserts `, and a deny row whose condition cannot be established applies` between the combining text and the colon when any row's `effectiveEffect` is `"Deny"`. Permit-only and empty tables read as before; a row whose written effect is outside the union (evaluated as Deny) earns the sentence. Leaf sentences unchanged (D-10).
- Simplify (`Simplify.test.ts`): `simplify preserves the verdict and the mark` over 800 samples (seed 4243, `maxDepth: 3`). No counterexample, so `Simplify.ts` is not edited (D-22; `git diff ac339a36..HEAD -- packages/core/src/Simplify.ts` is empty).

## Task Commits

1. **Task 1 (tracer): the inspector shows a denial that could not be established** - `864399ce` (feat)
2. **Task 2: the explanation states the deny-row rule** - `6af3864e` (feat). TDD: the RED is 101-01's `the explanation says an undetermined deny row applies (ADR-QD-214)` describe (3 failing on the base: `expected 'a rule table where any applying deny …' to include ', and a deny row whose condition cann…'`); this commit is its GREEN and moves the old pins.
3. **Task 3: simplify preserves the verdict and the mark** - `8a0f7fd8` (test)

## moved_pins

- features/features/explanation/explanation.feature: 72: the described rule table has a Deny row, so its sentence gains `, and a deny row whose condition cannot be established applies` after `any applying deny row wins` (D-21)
- features/features/explanation/explanation.feature: 93: the `Xor` outside-union table has a `denyWhen` row; same sentence after `so any applying deny row wins`
- features/features/explanation/explanation.feature: 94: the `__proto__` outside-union table, same reason as 93
- packages/core/test/Explanation.test.ts: 415 (`renders a rule table with its combining algorithm and row indices`): a table with a `denyWhen` row gains the sentence
- packages/core/test/Explanation.test.ts: 796 (`a rule table names the value verbatim and the algorithm it is walked under`): the table holds `denyWhen(b)`; the sentence follows the `so any applying deny row wins` text
- packages/core/test/ClosedUnionReaders.test.ts: 193: a row whose effect is outside the union is evaluated as Deny (ADR-QD-213), so the rendering gains the sentence after `the first row that applies decides`
- Added (not moved): `a table with no deny row reads as before, whatever its algorithm` in `Explanation.test.ts`. `TraceAlignment.test.ts` asserts no table text and is unchanged. The Explanation.test.ts permit-only pins (lines 105, 378, 403, 426-427) pass unchanged.

## red_window

`node 101-red-window.mjs --open toPredicate,predicate-agreement packages/core packages/devtools`: exit 0, 0 `OUTSIDE ::` lines, 200 files, 6 failed / 5332 passed, the 6 being exactly 101-10's keys:

- `toPredicate :: 3 failing` (`UndeterminedDeny.test.ts`: a history that is not available / a reference the subject does not carry / a column that is not comparable)
- `predicate-agreement :: 3 failing` (`Predicate.test.ts`: INV-QD-018 properties, three)

The `explain` describe is closed and passes. `pnpm --filter @qadi/features test` (after `pnpm build`): 34 files, 570 tests passed. `pnpm typecheck` exit 0.

## Decisions Made (autonomous)

- **Generator weighting for the Simplify property.** The plain `policyArbitrary({ draws: "answers" })` marked a node in only 128 (then 288 with a table-biased mix) of 800 samples, under the 300 floor, so the property mixes the answer-leaf policies with tables over open leaves wrapped in shapes `simplify` rewrites (single-child, same-kind nesting, `labeled`, `not`) and draws half its worlds with relationship and history both `Unknown`. Rejected: lowering the floor (the plan fixes it), and raising `numRuns` alone (the plan fixes 800).
- **Two floors.** Samples with a marked node anywhere (the plan's wording) must be at least 300, and samples marked at the root at least 100, since a root mark is what the property is about.
- **A property failure from `evaluate` is compared, not skipped:** if either side fails, both must fail with the same tag.

## ax03 (Effect-native modules checked)

`Effect.result` and `Result.isFailure` (already used in the tests) compare the failure case; `Match` is not needed because no `_tag` dispatch was added (the `Table` arm uses the existing `effectiveEffect` and a `some`). `FastCheck` is the generator source per D-26 (`Arbitrary.schema` draws no answers).

## Deviations from Plan

None - plan executed as written. (`spec/behaviors/18-explanation.md` lines 156-157 still quote the old sentence for the `toString` example; spec is another plan's scope, noted below.)

## Findings (outside this plan's files)

- `spec/behaviors/18-explanation.md:156-157` shows the old combining sentence in its `toString` example; the spec chain plan must add the new clause there (the doc fence is `→` prose, not a compiled fence).

## Known Stubs

None.

## Threat Flags

None. T-101-14 mitigated: the sentence is driven by the rows' evaluated effect, the inspector reads the trace field, and a test pins that rewording the reason changes nothing.

## Self-Check: PASSED

- Files: Inspect.ts, PolicyTree.tsx, Explanation.ts, Simplify.test.ts, explanation.feature all present.
- Commits `864399ce`, `6af3864e`, `8a0f7fd8` are ancestors of HEAD; `git rev-list --count ac339a36..HEAD` was 3 at the last task commit.
