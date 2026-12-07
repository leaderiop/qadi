---
phase: QD-124-explaining
plan: 05
subsystem: devtools
tags: [why-not, inspect, ranking, effect-order, taggedEnum, tdd]

requires:
  - phase: QD-124-explaining
    provides: "plan 01's reserved ids (ADR-QD-246, BEH-QD-972, BEH-QD-973, INV-QD-486) and plan 04's policy-walk budget, which this module stays clear of"
provides:
  - "whyNot(entry): WhyNot, a closed union NotADenial | Undisclosed | Denied { branches, blockers, omitted, bound } read only from inspect(policy, trace)"
  - "WhyNotBranch (rank, path, label, measured, denied, neverAsked, undetermined, evaluatedOnRequest) and WhyNotBlocker (DenyRowMatched | NegatedHeld)"
  - "WHY_NOT_BRANCH_BOUND = 50"
  - "whyNotText: every Why not sentence of the UI-SPEC as one function per string"
affects: [124-08, 124-09, 124-10, 124-11, 124-13, 124-14, 124-25]

actuals:
  tokens: 8850
  tasks: 3
  commits: 5

plan_head_before: bfb81555d44861b6fdbd3e373745908cee199da3
plan_head_after: ae63aa469624caa65ba79aca3d6baa4d856bd2af

tech-stack:
  added: []
  patterns:
    - "a reading is a Record over InspectKind (each row a Step { emit, descend }) driven by one explicit-stack walk, so a new kind is a compile error and depth cannot overflow"
    - "ordering is Order.combineAll of Order.mapInput rows sorted with Array.sort, one order for both groups (measured flag first)"

key-files:
  created:
    - packages/devtools/src/model/WhyNot.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/test/model/WhyNot.test.ts
    - packages/devtools/test/model/WhyNotText.test.ts
  modified: []

key-decisions:
  - "Dispatch on InspectKind is a Record<InspectKind, ...> table indexed directly by the kind inspect wrote (AGENTS.md section 5a's third form), walked with an explicit stack like flattenTree, so WhyNot.ts holds no recursion and none of the six policy-walk identifiers"
  - "One Order covers both groups: measured flag, then denied count, then unknown-leaf count, then path; for a measured branch the unknown count is zero, so it reduces to D-03's measured order"
  - "whyNotText.omitted answers string | undefined (undefined when nothing was left out), so the view paints the line by the value and decides nothing"
  - "A denial with no branch and no blocker reads 'Denied. No branch could have allowed.' with no reason after it: the UI-SPEC variant names the first blocker, and inventing one would state a reason the model does not hold"
  - "The summary counts branches.length + omitted, so a list cut at the bound does not understate how many branches could have allowed"

requirements-completed: [DVEXP-01]

coverage:
  - id: D1
    description: "whyNot lists every alternative that could have allowed, measured branches before not fully measured ones, ranked 1-based, blockers apart, built only from inspect"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNot ranks the alternatives of a real denial"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNot reads a blocker apart from a branch"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNot never ranks a guess as close"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNot over generated policies"
        status: pass
    human_judgment: false
  - id: D2
    description: "The list is bounded at 50, says how many it left out and carries the bound; a truncated trace is Undisclosed; every non-denial is a NotADenial with its reason"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNot bounds the list and says what it left out"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNot on a trace that was not disclosed"
        status: pass
      - kind: unit
        ref: "packages/devtools/test/model/WhyNot.test.ts#whyNot answers NotADenial for anything but a recorded denial"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every Why not sentence of the UI-SPEC lives beside the model, pluralised by count, tested against the exact strings"
    requirement: DVEXP-01
    verification:
      - kind: unit
        ref: "packages/devtools/test/model/WhyNotText.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "No second evaluator: WhyNot.ts and WhyNotText.ts import none of foldPolicyCases, PolicyCases, POLICY_TAGS, foldTraceCases, TraceCases, childrenOf"
    requirement: DVEXP-01
    verification:
      - kind: other
        ref: "grep -n -E 'foldPolicyCases|PolicyCases|POLICY_TAGS|foldTraceCases|TraceCases|childrenOf' packages/devtools/src/model/WhyNot.ts packages/devtools/src/model/WhyNotText.ts (empty); node scripts/check-house-style.mjs (clean, POLICY_WALK_BUDGET unchanged)"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-07
status: complete
---

# Phase QD-124 Plan 05: The why-not model Summary

**whyNot reads a denied entry's inspect tree into ranked branches (measured first, never-asked and undetermined leaves kept out of the denied count), blockers apart, a 50-branch bound that states what it omitted, and whyNotText holds the UI-SPEC's sentences verbatim.**

## Performance

- **Duration:** 9 min
- **Started:** 2026-12-07T20:36:00Z
- **Completed:** 2026-12-07T20:45:00Z
- **Tasks:** 3 (5 commits: two RED, two GREEN, one test-only)
- **Files modified:** 4 (all created)

## Accomplishments

- `whyNot(entry)` answers `NotADenial` (Allowed, Failed, Withheld, Orphan), `Undisclosed` (a truncated trace) or `Denied { branches, blockers, omitted, bound }`. Every status comes from `inspect(policy, trace)`; nothing is run and no policy tag is named.
- Branches are the alternatives that could have allowed, through `Named`, `Owing`, the not-allowed parts of an `Any` and the not-allowed `Permit` rows of a `Table`, flattened through nested ones. An `All` is one branch whose leaves are its not-allowed parts. A denied `Negated` and a matched `Deny` row are blockers, with their paths, and are never descended into.
- Ranking is one `Order.combineAll`: measured first, then denied count, then unknown-leaf count, then path; `rank` is assigned after sorting. A real `evaluate` of `anyOf(hasRole admin, allOf(hasRole editor, dept = news))` for a viewer gives rank 1 `admin` (measured, 1 denied) and rank 2 the `all of` (1 denied, 1 never asked, because the evaluator stopped after the first denial).
- The bound is `WHY_NOT_BRANCH_BOUND = 50`; 60 denied requirements list 50 branches with `omitted` 10 and `bound` 50, and exactly 50 omit nothing.
- `whyNotText` has one function per string: `summary`, `branchLine`, `branchPath`, `denied`, `neverAsked`, `undetermined`, `blocker`, `omitted`, `undisclosed`, tested against the exact UI-SPEC strings including the singular and plural forms.

## Task Commits

1. **Task 1: tracer, one real denial ranked end to end**
   - `fc4bddd5e` test: failing test (the module holds the types and the bound; `whyNot` answers `Undisclosed`)
   - `19eca987d` feat: implement `whyNot` ranking
2. **Task 2: every case of the reading** - `6d5e62b1e` (test; see Deviations: no RED step existed)
3. **Task 3: the sentences**
   - `feca41eb4` test: failing test (every function answers an empty string)
   - `ae63aa469` feat: implement the sentences

**Plan metadata:** the docs commit that carries this file.

## Files Created/Modified

- `packages/devtools/src/model/WhyNot.ts` - the model: types, constructors, the bound, three `Record<InspectKind, ...>` readings (alternatives, leaves, blockers), one stack walk, the order, `whyNot`
- `packages/devtools/src/model/WhyNotText.ts` - `WhyNotText` and `whyNotText`
- `packages/devtools/test/model/WhyNot.test.ts` - 19 tests, every tree from a real `evaluate` except the truncated trace; one fast-check property over generated policies
- `packages/devtools/test/model/WhyNotText.test.ts` - 14 tests against exact strings

## TDD Gate Compliance

- **RED (Task 1):** the target `lists the measured alternative first and the one the trace stopped short of second` ran under the TAP reporter and failed on its first planned assertion: the stub answered `Undisclosed` where `Denied` was expected. `gsd_run check tdd-red-evidence` returned `RED_EVIDENCE_OK` (`target_test_failed`). Semantic assessment: the target executed; there was no load, syntax or fixture fault.
- **GREEN (Task 1):** `19eca987d`, the target passes.
- **RED (Task 3):** all 14 targets failed on string equality against empty-string stubs; the classifier returned `RED_EVIDENCE_OK`.
- **GREEN (Task 3):** `ae63aa469`.
- **No REFACTOR commit:** nothing to clean up.

## Decisions Made

See `key-decisions`. In short: table dispatch with an explicit stack instead of `Match` plus recursion; one combined `Order`; `omitted` is `string | undefined`; the no-branch-no-blocker summary carries no invented reason; the summary counts the omitted branches too.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The RED commit carries a stub of `WhyNot.ts`**
- **Found during:** Task 1 and Task 3 (RED)
- **Issue:** a test importing a module that does not exist fails at load, which the RED classifier refuses (`fixture_or_load_failure`); the plan's "commit the failing test first" needs a module to fail against.
- **Fix:** the RED commit holds the types, constructors and bound with `whyNot` answering `Undisclosed` (Task 1), and the interface with empty-string functions (Task 3), so the target fails on its assertion.
- **Files modified:** `packages/devtools/src/model/WhyNot.ts`, `packages/devtools/src/model/WhyNotText.ts`
- **Committed in:** `fc4bddd5e`, `feca41eb4`

**2. [Rule 1 - Bug] Planning ids in comments**
- **Found during:** Task 3 (GREEN)
- **Issue:** a `D-25` in a doc comment and in the test header were refused by `[no-planning-id]`.
- **Fix:** both cite ADR-QD-246.
- **Committed in:** `ae63aa469`

### Plan-wording differences, not deviations in behaviour

- **Task 2 had no RED step.** Its tests pass against Task 1's implementation, which was written to the whole feature. To show they can fail, I broke the leaf classification (a never-asked leaf counted as denied) and 6 of the 19 tests went red; the change was reverted with `git checkout -- packages/devtools/src/model/WhyNot.ts`. Task 2 is a single `test(124-05)` commit with no `feat`.
- **The first behaviour's ranks differ from the feature sketch.** The sketch says rank 2 is "the All with its denied leaves"; a real `evaluate` stops an `AllOf` after its first denial, so the `All` is a not fully measured branch (1 denied, 1 never asked) ranked second. That is the behaviour the plan's third bullet describes, and the test pins the real values.
- **The property uses `FastCheck.assert(FastCheck.property(...))`**, as `Redecided.property.test.ts` does, not `it.prop`.

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug). **Impact on plan:** none on the outputs or on any existing expectation.

## Owner-approved expectation changes

None. No existing RED, characterization or value-pin expectation was touched.

## Issues Encountered

- `Order.String` and `Order.Number` are documented as equal-returns-0; the source's `make` wrapper handles identity, so `combineAll` ties fall through to the next order as intended (checked before relying on it).

## Known Stubs

None. `evaluatedOnRequest` is `false` from `whyNot` by design; plan 09's runner sets it.

## Flagged for later plans

- **An undetermined `Deny` row is neither a blocker nor a branch.** When a table refuses because a deny row's condition could not be established (the `memberTable` of `Inspect.test.ts`), `whyNot` lists the unreached `Permit` rows as never-asked branches and says nothing of the refused deny row. The plan fixes `WhyNotBlocker` to two members, so I did not add a third. Plan 09/10 or the records plan may want one (a `DenyRowUndetermined` member would also make the `Undisclosed`-style honesty complete).
- Sorting by path is lexical (`$.1.10` before `$.1.2`), as the plan says (`Order.String`).

## Next Phase Readiness

- **Plan 11** must add `WhyNot`, `WhyNotBlocker`, `WhyNotBranch`, `WHY_NOT_BRANCH_BOUND`, `whyNot`, `WhyNotText` and `whyNotText` to the `@qadi/devtools` named barrel, `spec/overview.md` (citing CCR-QD-558) and `surface.test.ts`; none is public yet. The branch type has no exported alias for the `Denied` member (`WhyNotText` names it with `Extract<WhyNot, { readonly _tag: "Denied" }>`); plan 11 may export one.
- **Plans 09 and 10** read `WhyNotBranch.denied/neverAsked/undetermined` and set `evaluatedOnRequest`. `WhyNot.ts` holds no policy-walk identifier, so `POLICY_WALK_BUDGET` still has its one row (`Remedies.ts`: 4); plan 09's runner is the first to need `childrenOf` here and must add its row and the AGENTS.md section 6 row together.
- **Plan 13 (owner-approved change A)** adds the `whyNot` row to `ModelBounds`; BEH-QD-973 requires a `ModelBounds` row stating the bound (50, `WHY_NOT_BRANCH_BOUND`).
- **Plan 25** fills the BEH-QD-972 and BEH-QD-973 traceability paths: `packages/devtools/test/model/WhyNot.test.ts`, `WhyNotText.test.ts`.
- Mutation (`pnpm mutation`) was not run; `stryker.devtools.mjs` mutates `src/model/**` so both files are in its scope on the release PR.

## Self-Check: PASSED

- `packages/devtools/src/model/WhyNot.ts`, `WhyNotText.ts`, `test/model/WhyNot.test.ts` and `WhyNotText.test.ts` exist.
- Commits `fc4bddd5e`, `19eca987d`, `6d5e62b1e`, `feca41eb4`, `ae63aa469` are ancestors of HEAD; `git rev-list --count bfb81555d..HEAD` is 5.
- `pnpm vitest run --project devtools --maxWorkers=6` (the whole project): 104 files, 2280 tests pass; `tsc -b packages/devtools` and `tsc -p tsconfig.test.json` exit 0; `oxlint` on the four files is silent; `node scripts/check-house-style.mjs` is clean; `pnpm circular` is clean.
- The acceptance greps print nothing: the six walk identifiers and `switch` are absent from `WhyNot.ts`; `requirement away` appears 5 times in `WhyNotText.test.ts`, singular and plural.

---
*Phase: QD-124-explaining*
*Completed: 2026-12-07*

## Follow-up: undetermined deny row

Closes the "undetermined `Deny` row" gap flagged above (decided autonomously: complete over simple, closed union with every member written out).

**Commits:** `7336a21b2` test (RED), `bb5aebbed` feat (GREEN), `25a4db558` spec (BEH-QD-972 rev 1.1, ADR-QD-246 rev 1.2, README rev 1.596, CCR-QD-560 row clause), `435826731` planning records (UI-SPEC row, CONTEXT D-02 amendment).

**What changed**
- `WhyNotBlocker` is now `DenyRowMatched | NegatedHeld | DenyRowUndetermined`, each `{ path, label }`.
- **Detection rule** (in the `blockers` reading, `Table` arm, only for a `Denied` table): for each child row with `effect === "Deny"`: `status === "Allowed"` is `DenyRowMatched`; `status === "Denied"` and `undetermined` (the `Trace.undetermined` mark of ADR-QD-214, read through `inspect`) is `DenyRowUndetermined`; any other row (established non-match, never resolved) emits nothing. No verdict is computed and no walk identifier is added, so `POLICY_WALK_BUDGET` is unchanged. Ranking is untouched; the unreached `Permit` rows stay never-asked branches.
- `whyNotText`: the sentence arm reads `A deny row could not be established: ${label}`. `blocker()` prefixes `!` for this member and `✕` for the other two, as UI-SPEC's row says (warn); this is the one place the brief's "the text carries no glyph" is refined: the arm (`blockerSentence`) has none, the `blocker` line carries the glyph per member, as it already did for `✕`.
- Tests: `WhyNot.test.ts` +3 (real `evaluate` with no relationship resolver: undetermined deny row plus two never-asked permit branches; an established deny row before an undetermined one yields only the undetermined blocker; a matched deny row followed by an undetermined one yields only `DenyRowMatched`). `WhyNotText.test.ts` +1 assertion in two existing tests (the blocker line and the no-branch summary). Both files together: 36 tests (was 33; the RED run showed 4 failing). Whole devtools project: 104 files, 2283 tests pass.
- **Both a matched and an undetermined deny row cannot be produced by `evaluate`**: the first stops the table walk and the second is never asked, so the third test pins that the later row is not a blocker.
- No existing expectation changed; every edit is new coverage. No exhaustive pin listed blocker tags.

**For later plans**
- Plan 09 (evaluate-all) and 10 (remedies, `whyNot` agreement member): a `DenyRowUndetermined` row is, like `DenyRowMatched`, not something a remedy satisfies; `remedyEdits` today ignores undetermined deny rows. Any agreement member comparing blockers must expect three tags. Evaluate-all does not apply to the row (it is not a never-resolved subtree).
- Plan 16 (Why not view) and 18 (popover): draw `whyNotText.blocker(b)` as given; the `!` glyph and warn styling belong to this member only, the other two keep `✕`. The summary line with no branch names the first blocker, possibly this one.
- Plan 11 (surface): `WhyNotBlocker` was already unexported; the new member needs no extra name.
- Spec: BEH-QD-972 is still "decided" text; the records plan rewrites it as built and should keep the three blocker names.
- Deviation: this follow-up is a plan-05 amendment, and each commit above carries the Co-Authored-By trailer (the earlier SUMMARY commit `aa5961b87` still has none; not amended).
