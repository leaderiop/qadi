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
  warning: 1
  info: 3
  total: 4
  necessity: 0
status: issues_found
---

# Phase QD-109: Code Review Report

**Reviewed:** 2026-12-01
**Depth:** standard
**Files Reviewed:** 43
**Status:** issues_found

## Summary

The source changes are small and correct. I traced the four areas you named and found no logic defect:

1. **`GatesFeed.ts` precedence and cadence.**
   - `askedOutcome` checks `supplied` first, so a supplied list never calls the thunk.
   - `cadence()` takes the stop branch for a supplied list or a missing thunk. `runs.stop()` is `fork(begin(), Effect.void)`, so it supersedes and interrupts any live timer.
   - Every flip between a supplied list, a thunk and neither goes through the one `configure` step. It re-reads the asked state and re-runs `cadence()` whenever `questions`, `supplied` or `intervalMillis` moved, so each path either forks one new run or stops the old one. I found no leaked timer and no stale read.
   - A thunk that previously threw is replaced by `Read` once a list is handed, because the supplied branch returns `Result.succeed`.
   - The supplied identity memo cannot keep a stale array: the same array keeps the read, and a different one builds a new `Read`.
   - Handing the list away reads the thunk in that same `configure`, before the single publish.
2. **`DockModel.ts`.** `supplied: inputs.reading?.questions` and `intervalMillis: inputs.questionsIntervalMillis` are mapped in `feedInputsOf`, the one mapping place. `completeDockInputs` lists the new field, so the `Required<>` return type forces it. The questions store's only parent and key are now the feed snapshot, so a poll status change cannot move it.
3. **`Gates.ts`.** No path reads the diagnostics status any more. A grep of `packages/*/src` finds no `JoinSources`, `joinSourcesOf`, `QUESTIONS_UNSAMPLED` or `QuestionsView.Unsampled`. `isUnsampled` is still used only for the services and hydration keys, as the locked decision says.
4. **Docs and the upgrade guide.** The before and after fences match the real API: `questionsIntervalMillis` exists on the dock props, `diagnostics.intervalMillis` is a real option, and `AskedQuestionLike` is `{ policy }`. The "nine inputs, eleven props" counts match `completeDockInputs` and `DevtoolsDockProps`. The `0.13` heading matches the sibling sections and the package version `0.12.0`.

The house rules hold in the changed source: no `as`, `!` or `any`; no `switch`; the new `Match` arm table is a module-scope `Match.type`; Effect submodule imports; no Node built-ins. The remaining findings are one stale doc claim and three minor items.

## Warnings

### WR-01: `packages/devtools/README.md` still says the questions are read "on the same cadence" as the sampling

**File:** `packages/devtools/README.md:146`
**Issue:** The README sentence is "The questions are the dock's own prop, beside `gates`, read on the same cadence: one that throws is stated in the React panel while the sampling carries on." The "same cadence" it refers to is the diagnostics sampling in the paragraph above. This phase makes that false. The questions now have their own cadence, `questionsIntervalMillis`, and `diagnostics.intervalMillis` no longer paces them.

The package README is the npm landing page, and it is the first place a host that sets `diagnostics={{ intervalMillis }}` will read about pacing. The website page (`apps/website/.../packages/devtools.md`), the dock model doc, the changeset and the upgrade guide were all corrected. This file was missed, and the phase touches nothing under `packages/devtools/README.md`.

The same README paragraph (around line 163) says the reading's `questions` "win over the dock's `questions` input". It omits that the thunk is then not read, which the website page now states.

**Fix:**
```md
The questions are the dock's own prop, beside `gates`, read on their own cadence
(`questionsIntervalMillis`, two seconds by default): one that throws is stated in the
React panel while the sampling carries on.
```
And on the `reading` paragraph: "... win over the dock's `questions` input, which the dock then does not read."

## Info

### IN-01: `questionsIntervalMillis` is a new public dock prop and nothing bounds it

**File:** `packages/devtools/src/model/GatesFeed.ts:292`, `packages/devtools/src/model/DockModel.ts:140`
**Issue:** `cadence()` passes `now.intervalMillis` straight to `Effect.sleep` and `Schedule.spaced`. A host value of `0`, a negative number or `NaN` gives no honest cadence. `0` runs the host's thunk in a tight loop. The input is a new `DevtoolsDockProps` prop, so it is a new way to reach this. `diagnostics.intervalMillis` has the same gap, so this is not a regression. The dock model does refuse a bad `capacity` in its normaliser (ADR-QD-191), and this input could follow that precedent.
**Fix:** Either validate in `completeGatesInputs` or `completeDockInputs`, the way `effectiveCapacity` refuses a bad capacity, or document in the field's doc that the value must be a positive finite number.

### IN-02: the `GatesFeed.ts` module doc does not state the new precedence or the stopped cadence

**File:** `packages/devtools/src/model/GatesFeed.ts:1-20`
**Issue:** The header still describes only the thunk and its cadence. It does not say that a supplied list wins and stops the cadence. That rule is the feed's headline responsibility after this phase, and it appears only in the `supplied` field doc and the `cadence()` inline comment. A reader of the module doc learns of the precedence only from the ADR.
**Fix:** Add one sentence, for example: "A supplied list wins over the thunk: the thunk is then neither read nor ticked, and the cadence stops until the list is taken away."

### IN-03: `check-package-install.mjs` hoists a constant to dodge a shadowed name inside the probe

**File:** `scripts/check-package-install.mjs:1049-1056`
**Issue:** The generated consumer builds `suppliedPolicy = hasPermission(read)` outside the `Effect.gen` because the generator body declares its own `const read = feed.getSnapshot().registry`. That is a fragile shape. A later edit that moves the line into the generator body hits the shadowed `read`, in its temporal dead zone, at runtime. The comment states the reason, but renaming the inner variable would remove the trap.
**Fix:** Rename the inner `read` (line 1056, and its use at `read: read._tag` and `read.instances`) to `registryRead`, then build the supplied policy inside the generator and drop the hoisted constant and its comment.

---

_Reviewed: 2026-12-01_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
