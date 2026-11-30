---
phase: QD-99-the-review-s-small-finds
reviewed: 2026-11-30T06:07:43Z
depth: standard
iteration: 3
files_reviewed: 62
files_reviewed_list:
  - .changeset/core-fixture-judgement-asks-read-members.md
  - .changeset/devtools-pre-build-snapshot-stated-once.md
  - .changeset/react-hydration-vocabulary-in-its-module.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - packages/core/src/DecisionHistory.ts
  - packages/core/src/PortKey.ts
  - packages/core/src/SignatureHistory.ts
  - packages/core/src/SignatureMatch.ts
  - packages/core/test/FixtureJudgementMembers.tst.ts
  - packages/devtools/src/model/Diagnostics.ts
  - packages/devtools/src/model/DiagnosticsFeed.ts
  - packages/devtools/src/model/ExternalStore.ts
  - packages/devtools/src/model/HydrationView.ts
  - packages/devtools/src/model/TimelineFeed.ts
  - packages/devtools/src/model/TimelineStore.ts
  - packages/devtools/src/react/DiagnosticsNotice.tsx
  - packages/devtools/src/react/QuestionsPanel.tsx
  - packages/devtools/src/react/StoppedBox.tsx
  - packages/devtools/src/react/TimelineNotice.tsx
  - packages/devtools/src/react/useSimulationSession.ts
  - packages/devtools/test/model/ExternalStore.test.ts
  - packages/devtools/test/model/PreBuildSnapshot.test.ts
  - packages/devtools/test/model/SharedSnapshot.test.ts
  - packages/devtools/test/react/Simulator.broke.test.tsx
  - packages/devtools/test/react/StopNotices.characterisation.test.tsx
  - packages/devtools/test/react/useSimulationSession.test.tsx
  - packages/react/src/DeveloperSignals.ts
  - packages/react/src/GateWriter.ts
  - packages/react/src/HydrationEngine.ts
  - packages/react/src/HydrationEvent.ts
  - packages/react/src/QadiAtoms.ts
  - packages/react/src/SeededDecision.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/index.ts
  - packages/react/test/DeveloperSignalReporters.test.tsx
  - packages/react/test/DeveloperSignals.test.ts
  - packages/react/test/DeveloperSignals.tst.ts
  - packages/react/test/Hydration.test.ts
  - packages/react/test/Hydration.tst.ts
  - packages/react/test/HydrationConformance.test.ts
  - packages/react/test/HydrationCounts.test.ts
  - packages/react/test/HydrationEngine.test.ts
  - packages/react/test/HydrationEvent.test.ts
  - packages/react/test/HydrationPayload.test.ts
  - packages/react/test/HydrationPlan.test.ts
  - packages/react/test/HydrationSeedFields.test.ts
  - packages/react/test/HydrationVocabulary.tst.ts
  - packages/react/test/SeededQuestion.test.ts
  - packages/react/test/UntrustedSeams.test.ts
  - packages/react/test/support/hydrationPlan.ts
  - scripts/check-api-surface.mjs
  - scripts/check-package-install.mjs
  - spec/README.md
  - spec/behaviors/06-services.md
  - spec/behaviors/09-react.md
  - spec/behaviors/19-hydration.md
  - spec/behaviors/28-devtools-screens.md
  - spec/decisions/173-the-devtools-headless-interface-is-its-feeds.md
  - spec/decisions/184-developer-signal-reporters-are-resolved-through-one-table.md
  - spec/decisions/201-a-stop-notices-box-keys-itself-and-owns-the-announce-once-rule.md
  - spec/decisions/212-five-small-facts-each-stated-once-where-it-is-read.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/overview.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 0
  info: 1
  total: 1
  necessity: 0
status: issues_found
---

# Phase QD-99: Code Review Report (iteration 3)

**Reviewed:** 2026-11-30T06:07:43Z
**Depth:** standard
**Files Reviewed:** 62
**Status:** issues_found

## Summary

This pass re-reviewed the four iteration-2 fixes (`c07ac920`, `2c0f22ea`, `2953995a`, `8b93bf1b`) against the source as it is at
`8b93bf1b`. For the rest of the phase it relied on the iteration-1 and iteration-2 reviews.

Each iteration-2 fix is correct. One small overclaim remains. It was introduced by iteration-1's `77dde395` and was not caught by
either earlier review (IN-01 below).

**WR-01 (`GuardedMembers`): verified.**
- I compiled a scratch probe against the real `PortKey.ts` and `PortDescription.ts` types under `tsconfig.base.json`
  (`exactOptionalPropertyTypes` on). It gave three errors:
  - A record with no `signerRole` that `satisfies GuardedMembers<Pick<…, "meaning" | "signerRole" | "scope">>` fails with TS2741.
  - A record with an extra `fields` key fails with TS2353. `satisfies` keeps the excess-property check, so narrowing a `Pick`
    without changing the record is also an error.
  - A `Pick` widened to include `fields`, checked against a record that does not read `fields`, fails with TS2741.
- So dropping an optional member, or widening the `Pick`, is now a compile error at both guarded reads.
- `GuardedMembers` is used in exactly three places: the two judgements' `satisfies` clauses (`DecisionHistory.ts:467`,
  `SignatureHistory.ts:505`) and the type pin. `PortKey.ts` is not in the core barrel, and a `satisfies` inside a function body
  does not reach emitted declarations, so the public surface is unchanged.
- The ask Picks are guarded by `GuardedMembers`. The `leafName` and `signatureOutcomeOf` Picks are written separately, but each is
  pinned with `toBe` in `FixtureJudgementMembers.tst.ts`. The tst header's "its `Pick`" refers to an ask, so it is accurate.
- ADR-QD-212 decision 5, its "What enforces it" bullet, and BEH-QD-835's prose and Pinned-by now say exactly what the code does.

**WR-02 (deep freezes): verified.**
- Freezing Data values is safe. In `effect@4.1.2`, Hash caches in `WeakMap`s (`dist/Hash.js:472-473`) and Equal caches its
  results in a `WeakMap` (`dist/Equal.js:96`). Neither writes to the value.
- Nothing in `packages/devtools/src` mutates a shared snapshot:
  - No `Object.assign` or `defineProperty` targets one.
  - The array mutators that exist all operate on locally built arrays.
  - `foldReading` builds a new record and keeps the frozen fields by reference.
  - The `show` identity check `status === diagnosticsStarting.status` still holds, because `Object.freeze` returns its argument.
- `useSyncExternalStore` compares by `Object.is`, so freezing does not affect it.
- I ran `pnpm exec vitest run --project devtools`: 2150 tests passed.
- Every module-level value handed to `idleStore`/`makeExternalStore` is now frozen: `diagnosticsOff`, `diagnosticsStarting`,
  `EMPTY_AT_DEFAULT_BOUND`, `READING` and `UNWIRED`. `NO_SESSION` is `undefined`. Every other store builds its first snapshot
  per instance.
- Each type involved is `readonly` all the way down (`Diagnostics`, `Timeline`, the tagged enums), so the changeset's
  "a TypeScript caller is unaffected" is true.

**IN-01 (changeset): verified.** The changeset's list of frozen values matches the `Object.freeze` calls one for one. It also
matches INV-QD-443's Enforcement and ADR-QD-212 decision 3.

**IN-02 (`lead`): verified.** The fix itself is correct. Its paragraph still contains the half-true sentence reported as IN-01
below.

Per orchestrator notes, the pre-existing IN-04 (stop passed twice) is not re-raised.

## Narrative Findings (AI reviewer)

## Info

### IN-01: "Neither can move to the other row" holds in one direction only: the timeline row's `body` and `sampled` fit the diagnostics row

**File:** `packages/devtools/src/react/StoppedBox.tsx:86-88`, `spec/behaviors/28-devtools-screens.md:5012-5014`

**Issue:** Two places claim the type stops the rows' `body` and `sampled` from being swapped:
- The `FEEDS` comment: "a row's `body` and `sampled` read that feed's stop and cannot be moved to the other row".
- BEH-QD-834: "The type pins the stop each row's `body` and `sampled` read, so neither can move to the other row".

That holds only for the diagnostics row's functions. They read `stop.sampled`, which the timeline's `Stopped` does not have
(TS2339). The timeline row's functions read no stop: `body: () => "…"` and `sampled: () => undefined`. A function with fewer
parameters is assignable where `(stop: DiagnosticsStop) => …` is expected, so moving either one into the diagnostics row compiles.

I checked this with a probe:
- `{ body: () => "Timeline text", sampled: () => undefined }` typed as `StoppedFacts<DiagnosticsStop>` compiles.
- The reverse direction fails with TS2339.

`StopNotices.characterisation.test.tsx` would still catch such a swap at run time, because it pins each row's rendered copy and
`data-sampled`. Nothing is broken today: this is a claim about compile-time enforcement that is only half true. It was introduced
by iteration-1's `77dde395`, which is in this phase.

**Fix:** Narrow both sentences to what the type does. For example, in the comment: "the diagnostics row's `body` and `sampled`
read its stop's `sampled`, so they cannot move to the timeline row; the timeline row's read no stop, so they, the prefix, the
focus target, the lead and the two labels would compile in the other row, and `StopNotices.characterisation.test.tsx` pins each
row." Use the same wording in BEH-QD-834.

---

_Reviewed: 2026-11-30T06:07:43Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
