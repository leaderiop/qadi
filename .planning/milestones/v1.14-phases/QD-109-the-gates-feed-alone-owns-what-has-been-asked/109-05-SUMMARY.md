---
phase: QD-109-the-gates-feed-alone-owns-what-has-been-asked
plan: 05
subsystem: devtools
tags: [join, gates-feed, questions-store, characterisation, devtools]
requires: ["109-04"]
provides:
  - "joinQuestions(feed: GatesSnapshot): the join reads the feed's snapshot and nothing else"
  - "a questions store whose only parent is the gates feed, so no poll status moves it"
  - "JoinSources, joinSourcesOf, QuestionsView.Unsampled, QUESTIONS_UNSAMPLED and the panel's Unsampled arm deleted"
affects: [109-06, 109-07]
status: complete
phase_base: bcf4b5df8b2bc68bde0d118b0de48974746e4ddf
plan_head_before: 2a53aa9dd30b0be0becce2c237b8065da059b3e6
plan_head_after: be8a91504d52756c4ea8cbf41946982930386eea
commits: 2
actuals:
  tokens: 60000
  tasks: 2
  commits: 2
tech-stack:
  added: []
  patterns: ["a derived store with one parent, keyed by that parent's snapshot", "a golden adapter that runs each cell through the real feed it models"]
key-files:
  created: []
  modified:
    - packages/devtools/src/model/Gates.ts
    - packages/devtools/src/model/DockModel.ts
    - packages/devtools/src/react/QuestionsPanel.tsx
    - packages/devtools/test/model/Gates.test.ts
    - packages/devtools/test/model/Gates.tst.ts
    - packages/devtools/test/model/Gates.join.characterisation.test.ts
    - packages/devtools/test/model/DockModel.test.ts
    - packages/devtools/test/model/ConfigureRule.test.ts
    - packages/devtools/test/react/Lens.adapter.test.tsx
    - packages/devtools/test/react/Lens.questions.characterisation.test.tsx
    - packages/devtools/test/react/ConfigureFirstRender.characterisation.test.tsx
    - packages/devtools/test/react/QuestionsPanel.feed.characterisation.test.tsx
    - packages/devtools/test/react/QuestionsPanel.characterisation.test.tsx
    - packages/devtools/test/react/DiagnosticsScreens.test.tsx
    - packages/devtools/test/react/questionsPanelInput.ts
    - packages/devtools/test/surface.tst.ts
    - .planning/phases/QD-109-the-gates-feed-alone-owns-what-has-been-asked/109-RED-EVIDENCE.md
  deleted:
    - packages/devtools/test/model/Gates.join.mutation.test.ts
key-decisions:
  - "The join golden's adapter keeps each Failed cell's own read after asserting the feed's stated reason contains the cell's text: no throw value makes causeMessage return the bare text"
requirements-completed: []
duration: 40min
completed: 2026-12-01
---

# Phase 109 Plan 05: The join reads the gates feed alone Summary

The questions view is now decided by the gates feed's snapshot alone: a dead or starting diagnostics poll no longer blanks the Questions tab, and every name that carried the poll into the join is deleted with nothing added in its place.

## Commits

- `43738fec` refactor(109-05): the questions view is decided by the gates feed alone
- `be8a9150` docs(109-05): record the join's single parent and every moved expectation

## What changed

- `Gates.ts`: `joinQuestions(feed)`; `fromAsked` is a module-scope `Match.type<AskedRead>().pipe(Match.tagsExhaustive(...))` of shape `(read) => (rowOf) => QuestionsView` (`Unhanded` to `Absent`, `Read` to `Rows` or `Empty`, `Failed` to `Failed`). `QuestionsView.Absent`'s doc says no question source was handed, neither a thunk nor a supplied list.
- `DockModel.ts`: the questions store is `makeDerivedStore({ parents: [gatesFeed], key: () => gatesFeed.getSnapshot(), compute: joinQuestions })`; the configure comment and the `reading` input's doc follow. `isUnsampled` and `shownInputOf` stay for the services and hydration keys; the store count is unchanged.
- `QuestionsPanel.tsx`: the `Unsampled` arm is gone.
- Tests: the golden's adapter runs each cell through a real gates feed, reads its snapshot once and joins it (the 96 expected literals are untouched and pass); `Gates.test.ts` uses `feedWith`; the join mutation test is deleted; M32, M32 b, J4 and the "unsampled flag" mover row are restated; CR22 is restated with measured counts; four characterisation values, `STARTING`/`STARTING_B` and D5 move to the owner-approved, forecast values.

## Results

`vitest --project devtools` (2193 tests): only J6 fails, and J6 is plan 109-07's. Every Plan-02 row for the poll and the quiet row "the poll's status" is green. `pnpm test:tstyche`, `pnpm typecheck`, `pnpm lint` and `109-characterisation-audit.mjs` exit 0; the join golden diff has no added or removed `expected:` line. The four moved golden values equal plan 109-03's forecast: lengths 3590, 1731, 4506 and 1731 as source, and removing the inserted blocks gives the base value byte for byte.

## Scratch evidence (reverted, `git diff --quiet -- packages` exits 0)

- Two parents (`[gatesFeed, shownReading]`, key with the status): CR22, M34, the questions table and J6 fail; the thunk row of "the poll's status" fails with `a status flip with a thunk keeps the snapshot`.
- Equal memo in the feed's supplied branch: `GatesFeed.supplied.test.ts`'s fresh-list row and `DockModel.characterisation.test.ts`'s "a guard, two moving configures and a repeat notify the stores in one fixed order" fail; no feed panel cell moves.

## Moved expectations

The full inventory, with before, after and the covering decision, is in `109-RED-EVIDENCE.md` under "Plan 05". CR22 moved from questions 2 and 3 to 1 and 1, so its title now reads "one more on three stores".

## Deviations from Plan

**1. [Plan-directed] D-18 adapter fallback.** `causeMessage(Cause.die(new Error("thunk threw")))` is `Error: thunk threw` plus a stack, and the bare string gives `Error: thunk threw`; neither equals the cell's `thunk threw`. The adapter throws the cell's own text, asserts the feed's reason contains it and the cell's tag, and joins the cell's own `Failed` read. It uses a structural registry, not `makeGateRegistryDouble`, so `instances` stays the cell's own array.

**2. [Plan defect, noted] An unsatisfiable verify grep.** The plan's `git grep -e "Unsampled: "` count cannot reach 0: it also matches `isUnsampled: (status…` in `DiagnosticsFeed.ts` (kept, ADR-QD-198) and the golden's `pollUnsampled` field (kept until plan 109-06). The four deleted names have 0 hits.

### Auto-fixed Issues

None.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None. T-109-12 is mitigated (each moved value was compared with the forecast and the audit exits 0); T-109-14 is mitigated (each golden cell's feed runs in its own `Effect.scoped`, and the run completes).

## Self-Check: PASSED

- `Gates.ts`, `DockModel.ts`, `QuestionsPanel.tsx`, the 14 test files and `109-RED-EVIDENCE.md` exist and are committed; `Gates.join.mutation.test.ts` is gone (`git ls-files` prints nothing).
- `43738fec` and `be8a9150` are ancestors of HEAD; `git rev-list --count 2a53aa9d..HEAD` is 2 (before this summary's commit).
- `109-RED-EVIDENCE.md` holds exactly one `## Plan 05: the join reads the feed alone`.
