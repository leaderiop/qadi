---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
reviewed: 2026-12-01T00:00:00Z
depth: standard
files_reviewed: 43
files_reviewed_list:
  - .changeset/devtools-questions-is-a-dock-input.md
  - .changeset/devtools-questions-own-cadence.md
  - apps/website/src/content/docs/docs/packages/devtools.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - examples/nextjs-newsroom/src/client/Dock.tsx
  - packages/devtools/README.md
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/DockModel.ts
  - packages/devtools/src/model/Gates.ts
  - packages/devtools/src/model/GatesFeed.ts
  - packages/devtools/src/react/QuestionsPanel.tsx
  - packages/devtools/test/model/ConfigureInputs.tst.ts
  - packages/devtools/test/model/ConfigureRule.test.ts
  - packages/devtools/test/model/DockModel.listeners.test.ts
  - packages/devtools/test/model/DockModel.questions.test.ts
  - packages/devtools/test/model/DockModel.test.ts
  - packages/devtools/test/model/Gates.join.characterisation.test.ts
  - packages/devtools/test/model/Gates.test.ts
  - packages/devtools/test/model/Gates.tst.ts
  - packages/devtools/test/model/GatesFeed.supplied.test.ts
  - packages/devtools/test/model/GatesFeed.test.ts
  - packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx
  - packages/devtools/test/react/DiagnosticsScreens.test.tsx
  - packages/devtools/test/react/DockRegistryReads.test.tsx
  - packages/devtools/test/react/Lens.adapter.test.tsx
  - packages/devtools/test/react/Lens.questions.characterisation.test.tsx
  - packages/devtools/test/react/QuestionsPanel.characterisation.test.tsx
  - packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx
  - packages/devtools/test/react/QuestionsPanel.thunk.test.tsx
  - packages/devtools/test/react/questionsPanelInput.ts
  - packages/devtools/test/react/questionsProp.ts
  - packages/devtools/test/surface.test.ts
  - packages/devtools/test/surface.tst.ts
  - scripts/check-package-install.mjs
  - spec/behaviors/28-devtools-screens.md
  - spec/decisions/169-the-questions-panels-two-host-inputs-are-one-feed.md
  - spec/decisions/192-feeds-and-the-dock-model-take-inputs-only-through-configure.md
  - spec/decisions/196-the-diagnostics-feed-folds-its-reading-as-a-value.md
  - spec/decisions/198-the-hydration-block-is-a-model-row.md
  - spec/decisions/205-the-gates-join-reads-the-feeds-closed-unions.md
  - spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md
  - spec/decisions/index.yaml
  - spec/invariants.md
  - spec/overview.md
  - spec/README.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 0
  info: 3
  total: 3
  necessity: 0
status: clean
---

# Phase QD-109: Code Review Report

**Reviewed:** 2026-12-01
**Depth:** standard
**Files Reviewed:** 43
**Status:** clean

## Summary

This is iteration 2 of the review loop. WR-01 from the first pass is resolved, and the second pass found no new Critical or Warning issue.

**WR-01 is resolved.** Commit 7c6a6c20 changes only `packages/devtools/README.md`. I checked its two edits against the code.

- The README now says the questions are read "on their own cadence, `questionsIntervalMillis` (two seconds by default), not the sampling's `diagnostics.intervalMillis`".
  - `DEFAULT_QUESTIONS_INTERVAL_MILLIS = 2_000` is in `GatesFeed.ts:48`.
  - `cadence()` uses `now.intervalMillis ?? DEFAULT_QUESTIONS_INTERVAL_MILLIS` (`GatesFeed.ts:292`).
  - `feedInputsOf` maps only `inputs.questionsIntervalMillis` onto the gates record (`DockModel.ts:220`).
  - `diagnostics.intervalMillis` goes only to the diagnostics poll.
- The README's claim that a throwing questions thunk "is stated in the React panel while the sampling carries on" matches `askedOutcome`. It catches the throw and returns `Result.fail(stated(thrown))`, which the failure memo turns into `AskedRead.Failed`.
- The `reading` paragraph now says the reading's `questions` "win over the dock's `questions` input, which the dock then does not read". The code agrees. A supplied list returns early in `askedOutcome` (`GatesFeed.ts:213`), and `cadence()` takes the `runs.stop()` branch (`GatesFeed.ts:288`), so the thunk is neither read nor ticked.
- The README's other sentence, "A questions cadence tick that throws ends the cadence too" (line 183), also holds. Only a listener's rethrow can escape `tick`, because the thunk is guarded. The feed doc says the same.

**Second pass over the source diff** (`GatesFeed.ts`, `DockModel.ts`, `Gates.ts`, `QuestionsPanel.tsx`, `index.ts`, `Dock.tsx`). I found no defect.

- The `configure` step re-reads the asked state and re-runs `cadence()` whenever `questions`, `supplied` or `intervalMillis` changes. Every flip between a list, a thunk and neither therefore forks one new run or stops the old one, and no timer leaks.
- The supplied-list identity memo keeps the previous read only for the same array, as the join needs.
- The questions store in `DockModel.ts` now has the feed snapshot as its only parent and key, so a poll status change cannot move it.
- `joinSourcesOf`, `JoinSources`, `QuestionsView.Unsampled` and `QUESTIONS_UNSAMPLED` are removed from `Gates.ts`. The remaining `Match.tagsExhaustive` arms in `QuestionsPanel.tsx` and `Gates.ts` are complete, so a missing arm is a compile error.
- The house rules hold: no `as`, `!`, `any` or `switch`, namespace imports for Effect, and no Node built-ins in `src`.
- The new `DEFAULT_QUESTIONS_INTERVAL_MILLIS` export is a root export in `index.ts`. I did not re-verify the `spec/overview.md` row, the surface test or the type pin for it. The first pass listed those files as reviewed and found nothing.

IN-01 to IN-03 from the first pass still apply and are carried forward unchanged. They are out of the fix scope.

## Info

### IN-01: `questionsIntervalMillis` is a new public dock prop and nothing bounds it

**File:** `packages/devtools/src/model/GatesFeed.ts:292`, `packages/devtools/src/model/DockModel.ts:145`
**Issue:** `cadence()` passes `now.intervalMillis` straight to `Effect.sleep` and `Schedule.spaced`. A host value of `0`, a negative number or `NaN` gives no honest cadence. `0` runs the host's thunk in a tight loop. The input is a new `DevtoolsDockProps` prop, so it is a new way to reach this. `diagnostics.intervalMillis` has the same gap, so this is not a regression. The dock model refuses a bad `capacity` in its normaliser (ADR-QD-191), and this input could follow that precedent.
**Fix:** Either validate in `completeGatesInputs` or `completeDockInputs`, the way `effectiveCapacity` refuses a bad capacity, or state in the field's doc that the value must be a positive finite number.

### IN-02: the `GatesFeed.ts` module doc does not state the new precedence or the stopped cadence

**File:** `packages/devtools/src/model/GatesFeed.ts:1-22`
**Issue:** The header still describes only the thunk and its cadence. It does not say that a supplied list wins and stops the cadence. That rule is the feed's headline responsibility after this phase, and it appears only in the `supplied` field doc and the `cadence()` inline comment. A reader of the module doc learns of the precedence only from the ADR.
**Fix:** Add one sentence, for example: "A supplied list wins over the thunk: the thunk is then neither read nor ticked, and the cadence stops until the list is taken away."

### IN-03: `check-package-install.mjs` hoists a constant to dodge a shadowed name inside the probe

**File:** `scripts/check-package-install.mjs:1049-1056`
**Issue:** The generated consumer builds `suppliedPolicy = hasPermission(read)` outside the `Effect.gen` because the generator body declares its own `const read = feed.getSnapshot().registry`. That shape is fragile. A later edit that moves the line into the generator body hits the shadowed `read` in its temporal dead zone at runtime. The comment states the reason, but renaming the inner variable would remove the trap.
**Fix:** Rename the inner `read` (line 1056, and its uses `read: read._tag` and `read.instances`) to `registryRead`, then build the supplied policy inside the generator and drop the hoisted constant and its comment.

---

_Reviewed: 2026-12-01_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
