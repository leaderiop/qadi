---
phase: QD-93-hydration-is-tested-through-its-plan
reviewed: 2026-11-27T00:00:00Z
depth: standard
files_reviewed: 27
files_reviewed_list:
  - packages/react/src/HydrationEngine.ts
  - packages/react/src/HydrationEvent.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/test/HydrationPlan.test.ts
  - packages/react/test/support/hydrationPlan.ts
  - packages/react/test/HydrationConformance.test.ts
  - packages/react/test/HydrationEvent.tst.ts
  - packages/react/test/HydrationEvent.test.ts
  - packages/react/test/HydrationEngine.test.ts
  - packages/react/test/HydrationSeedFields.test.ts
  - scripts/check-house-style.mjs
  - AGENTS.md
  - stryker.react.mjs
  - .changeset/react-hydration-tested-through-its-plan.md
  - spec/decisions/206-hydration-is-tested-through-its-plan.md
  - spec/decisions/052-hydration-is-counted-where-both-ends-can-see-it.md
  - spec/decisions/078-a-seed-is-its-own-type-and-the-payload-is-versioned.md
  - spec/decisions/183-hydration-drop-events-are-derived-from-their-buckets.md
  - spec/decisions/index.yaml
  - spec/behaviors/19-hydration.md
  - spec/invariants.md
  - spec/traceability.md
  - spec/README.md
  - spec/process/definitions-of-done.md
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-check.mjs
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-earlier-checks.mjs
  - .planning/phases/QD-93-hydration-is-tested-through-its-plan/93-mutation.mjs
findings:
  critical: 0
  warning: 3
  info: 6
  total: 9
  necessity: 0
status: issues_found
---

# Phase QD-93: Code Review Report

**Reviewed:** 2026-11-27
**Depth:** standard
**Files Reviewed:** 27
**Status:** issues_found

## Summary

The source change is sound. I read the three source files in full and traced both entry points through
planner and emitter. Nothing in them is a bug, a security gap or a house-rule violation.

- Both entry points call their planner and then their emitter, in order, with the same reporter
  resolution as before.
- The three `Match.type` projections are module-scope and exhaustive over their own unions.
- No `as`, `!` or `any` appears in the new source or test files, and no retired symbol
  (`emitHydration`, `HydrationHooks`, `dehydrateWith`, a `HydrationEvent` value) survives outside
  change-history text.
- `Predicate.isObject` excludes arrays at the installed effect, so `checkVersion`'s "an array passes
  through to be called malformed" is true.
- I re-ran the four touched test files with `--sequence.shuffle`; all 86 tests pass in a random order,
  so the global default registry deltas are not order-dependent.
- `93-mutation-close.json` records the engine at 126 killed, 0 survived, 0 no-coverage.

The findings are in the test and spec layer. Three are Warnings: one is the open question on
`PayloadTooDeep`, one is a conformance helper that cannot see a new drop reason, and one is a
normative spec sentence the planner contradicts. The rest are Info. Necessity was assessed with the
rubric and no necessity finding stands: the one candidate, the policy decoder's unreachable `TooDeep`
arm, is category 3 dead code, was already there before the phase, and is justified in the source
comment.

## Open question: is the `PayloadTooDeep` metric gap real?

Yes, but small. See WR-01.

Before the phase, `HydrationDropEvents.test.ts` asserted the `PayloadTooDeep` drop-counter delta (base
file lines 402-405). After it, no test moves that counter's `PayloadTooDeep` key.

- `HydrationPlan.test.ts:507-512` holds only the event mapping.
- The `PayloadRefused` arm tests in `HydrationEvent.test.ts:175-202` cover `PayloadSubjectMismatch`,
  `MalformedPayload` and `UnsupportedPayloadVersion`.
- `HydrationCounts.test.ts:320-345` has the same three.
- `UntrustedSeams.test.ts` asserts `PayloadTooDeep` only through the reporter's `reason`, never the
  counter.

The arm is reason-agnostic (`drop(reason, ...)` in `HydrationEvent.ts`), so no source mutant could
tell the difference. The engine's 126/126 score confirms that. The "held jointly by a plan row and an
arm row" claim in ADR-QD-206 is true by composition, but only because the arm happens not to
special-case any reason, and no test pins that for this reason. It is a regression a future reasoned
change to `drop` could introduce unseen, and a one-row fix.

## Warnings

### WR-01: `PayloadTooDeep` is no longer counted by any test

**File:** `packages/react/test/HydrationEvent.test.ts:175-202` (also `packages/react/test/HydrationConformance.test.ts:304-337`)
**Issue:** See the section above. ADR-QD-206 says every retired row "has its seam". The `PayloadTooDeep`
counter row does not. Of the four whole-payload reasons, the arm tests and the conformance
`PayloadRefused` rows exercise three. `PayloadTooDeep` is the only reason whose counter delta nothing
pins through either seam.
**Fix:** Add one row to the `PayloadRefused` describe in `HydrationEvent.test.ts`, mirroring the
`UnsupportedPayloadVersion` one:
```ts
it("counts a too-deep payload against its own key", () => {
  expect(
    moved(() => emitHydrate([HydrateEvent.PayloadRefused({ reason: "PayloadTooDeep", entries: [1] })], { dropped: undefined })),
  ).toEqual(only({ dropped: [["PayloadTooDeep", 1]] }));
});
```
Optionally add a conformance `PayloadRefused` row driving `{ version: 2, subjectId: nested(OVER), entries: [good("r5")] }`
through `hydrateWith`, expecting `only({ dropped: { PayloadTooDeep: 1 } })`.

### WR-02: Conformance `REASONS` is a hand-written list with no exhaustiveness check

**File:** `packages/react/test/HydrationConformance.test.ts:87-97`
**Issue:** The file's header promises every row's delta covers "all five metrics", and `snapshot()` reads
each drop reason from this literal array typed `ReadonlyArray<HydrationDropReason>`. Nothing forces the
array to contain every member of the union. A tenth reason added to core's drop-reason table would
compile, would be absent from every conformance snapshot, and any row that moved it would pass
unobserved. The sibling `HydrationEvent.test.ts` avoids this by reading `hydrationDropReasons` from
core. This file wrote the list out so as not to read the code under test, and in doing so lost the
completeness the other file gets for free.
**Fix:** Keep the independent literal but make it total by type, so a new reason is a compile error
here:
```ts
const REASON_SET = {
  ForeignSubject: true, UnencodablePolicy: true, PayloadSubjectMismatch: true,
  MalformedEntry: true, UndecodablePolicy: true, EntryTooDeep: true,
  UnsupportedPayloadVersion: true, MalformedPayload: true, PayloadTooDeep: true,
} satisfies { readonly [R in HydrationDropReason]: true };
// total by type: a new reason is a compile error in REASON_SET; iterate REASON_SET's keys with a type predicate, no `as`
```

### WR-03: BEH-QD-803 states a requirement the hydrate planner does not meet

**File:** `spec/behaviors/19-hydration.md:1365` (planner exit at `packages/react/src/HydrationEngine.ts:610-614`)
**Issue:** The normative requirement reads "every exit of a call MUST be an event of its plan". The
planner's `subjectId === undefined && entries.length === 0` exit returns `{ initialValues: [], events: [] }`
with no event. That is the documented EC-06 fail-quiet outcome. The plan golden pins it
(`HydrationPlan.test.ts:538-542`, "an empty payload with no subject has no event at all"), and the
spec's own paragraph below the requirement lists "one per exit". The spec is normative and the code
follows it, so a requirement the code contradicts is a spec defect. The same overstatement is now
carried into INV-QD-045's Source line ("plan every exit as one event") and ADR-QD-206.
**Fix:** Reword the requirement, for example: "every exit of a call that seeds, drops or refuses MUST
be an event of its plan; a payload that names no subject and carries no entries MUST be an empty plan."
Apply the same qualifier in INV-QD-045's Source and the ADR.

## Info

### IN-01: "Pure planner" and "writes nothing" overclaim for `planHydration`

**File:** `packages/react/src/HydrationEngine.ts:6-7,422,576`; `spec/behaviors/19-hydration.md:1355`
**Issue:** The new text calls each planner "pure" and BEH-QD-803 is titled "writes nothing". The
requirement's own words are narrower ("write no metric and call no reporter") and true. But
`planHydration` calls `seedFor(...).hold(...)` (line 651), which in production is
`SeededQuestion.ts:242-248`: it stores the decision in the question's `WeakMap` and opens the question
through the atom set's closure. Planning twice with a real lookup plants two seeds. The golden hides
this behind `recordingLookup`. A reader who takes "pure" at face value may call `planHydration` for
inspection and leave live seeds behind.
**Fix:** Say "writes no metric and calls no reporter; it does hand each seed to the lookup you give it"
in the doc comments, and retitle BEH-QD-803 to "A plan writes no count and calls no reporter".

### IN-02: The seam rule is a per-file token count, not a call-site check

**File:** `scripts/check-house-style.mjs:1876-1893` (budget at `:712`); `AGENTS.md` section 13
**Issue:** AGENTS.md, INV-QD-432 and ADR-QD-206 say the rule holds "each entry point calls its planner
and then its emitter". What it checks is that each file's count of five identifiers equals a number
(8, 3, 2). A change that deletes `emitHydrate(` from `hydrateWith` and adds a `planHydration(` call
elsewhere in `HydrationEngine.ts` keeps the count at 8 and passes while a path seeds with no report.
The header comment also says `packages/*/src` only while the scan condition is `!isTestFile &&
rel.startsWith("packages/")`. `[hydration-seam-names]` proves only that the four declarations exist.
The failure is contrived, and the phase-local `shape` judge (which does check `dehydrateDecisions`'s
body) is not a standing gate.
**Fix:** Either state the rule honestly ("a per-file count; a count-preserving move is not caught") in
section 13, or add one standing check that the body of `hydrateWith` contains both `planHydration(`
and `emitHydrate(`, as `shape` does for `dehydrateDecisions`.

### IN-03: `HydrationPlan.test.ts`'s `disagreeing` fixture is built by the unit under test

**File:** `packages/react/test/HydrationPlan.test.ts:43-49`
**Issue:** The file's contract is that expected values are independent literals and only the adapter may
change. The fixture for the "trace disagrees with its policy" rows is generated by
`planDehydration(...).payload.entries[0]` and round-tripped through JSON. If `planDehydration` ever
shipped an entry that is malformed for another reason, the row would still report one `MalformedEntry`
event and pass without exercising `entryAgrees`. The cost is low because mutation close shows the
branch is killed by other tests today.
**Fix:** Write the entry as a literal beside `good(...)` in `support/hydrationPlan.ts` (a `Disclosed`
trace with `policyTag: "HasPermission"` on a `HasRole` policy), or assert the precondition that the
generated entry's `disclosure._tag` is `"Disclosed"` and its trace tag differs from its policy tag.

### IN-04: Counts and a stale failure-mode sentence in the records

**File:** `spec/decisions/206-hydration-is-tested-through-its-plan.md:117,125`; `spec/process/definitions-of-done.md:258-260`; `spec/decisions/{052,078,183}-*.md:10`
**Issue:**
- ADR-QD-206 says "43 rows, one per exit" for the plan golden and "20 rows" for the conformance
  tables. Those are the `it` counts: 41 plan rows plus 2 isolation tests, and 14 conformance rows plus
  6 side-level tests. A "row" elsewhere in the same ADR means a table row.
- The Definition of Done's step-22 paragraph still ends "a surviving mutant in them is a re-check
  reading as its old allow ... or a failure reading as a denial". That is the decision-read failure
  mode, and the engine's is a payload trusting the wrong entry, which the stryker header says.
- The status lines in the three amended ADR files (`:10`) were not updated, while `index.yaml`'s status
  for the same ADRs was. Those lines had already drifted before this phase.
**Fix:** Say "43 tests" and "20 tests", or split row from test. Add one clause to the DoD sentence for
the engine's failure mode. Add the 2026-11-27 amendment to each ADR file's own Status line, or leave
both consistently unamended.

### IN-05: Test helpers duplicated across the touched files

**File:** `packages/react/test/HydrationEngine.test.ts:38-58,76-89,202-210`; `packages/react/test/HydrationConformance.test.ts:152-160`; `packages/react/test/support/hydrationPlan.ts:44-56,119-134`
**Issue:** `serverAllow`, a recording seed lookup and `said` (the `console.warn` spy) each exist in two
or three of these files. The `support/hydrationPlan.ts` versions exist for this purpose.
`HydrationEngine.test.ts` keeps its own.
**Fix:** Import `serverAllow` and the shared spy from `support`. Keep a local lookup only where the
atom handle is needed.

### IN-06: Phase tooling: `featureImportBad` message and `STRAY_EXPLAINED` matching

**File:** `.planning/phases/QD-93-hydration-is-tested-through-its-plan/93-check.mjs:903,993,642-660`
**Issue:** The widening in c7ac48fa is correct for the one feature file. The actual imports are
`@effect-cucumber/vitest`, `node:*`, `effect/*`, `@qadi/core`, `@qadi/react`, `@qadi/devtools`, and a
`./` allowance is harmless. But the failure message still says "not the public barrel", though the
allow-list now admits `@qadi/devtools`, `./` files and tooling packages, so a reader is told a
narrower rule than the one enforced. `judgeStrayCommits` finds its explanation by subject only
(`explained.find(e => e.subject === c.subject)`), so any later commit reusing one of the two
subjects inherits the allowance to touch `93-check.mjs`. The scratch cleanup is safe: names and the
root are validated before `rmSync`, and the root must be `qd93` directly under the temporary
directory.
**Fix:** Reword the message to "not an allowed import". Key an explanation by subject and sha, or
assert that exactly one stray commit carries each explained subject.

---

_Reviewed: 2026-11-27_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
