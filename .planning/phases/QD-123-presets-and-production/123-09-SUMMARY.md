---
phase: QD-123-presets-and-production
plan: 09
subsystem: devtools-ui
tags: [subject-key, rebuild, scope, focus, mount-options]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "The preset's data path (`makePresetSource`, `pollReading`, plan 07), `IslandOptions`/`IslandHandle` and the twelve public options (plan 08), ADR-QD-245 and the id ledger (plan 01)"
provides:
  - "`MountDevtoolsOptions.subjectKey`: an opaque key; a `configure` that changes it rebuilds the dock"
  - "`Mount.ts` split into the mount (host, root, stylesheet, preferences, shell, chord) and a run (model, preset source and poll, lens, renderer) in a child scope of the mount's"
  - "A rebuild clears every record, the selection and the filter before the next subject's first record, opens a new stream with `headers` run again, carries the open state and the selected tab, and lands focus on the selected tab only when it was inside the dock"
affects: [123-10, 123-12, 123-16, 123-19, 123-20]

actuals:
  tokens: 36000
  tasks: 2
  commits: 3
plan_head_before: f80c6d33338fd6ca67fa0459e5da4f15fd6bf609
plan_head_after: c7e532e40b5d998c5856f2f98347c9bd73e9900d

tech-stack:
  added: []
  patterns:
    - "A subject-keyed run: a child scope (`Scope.fork` of the mount's) holding the model, source, poll, lens and drawn tree; the mount's scope outlives every run and closes whichever is open"
    - "The new run's model takes its inputs first, inside the rebuild fiber's synchronous prefix, so a refusal still throws from `configure` with the drawn dock untouched; the previous run's scope closes before the new run is drawn"

key-files:
  created:
    - packages/devtools-ui/test/SubjectRebuild.test.ts
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/Options.ts
    - packages/devtools-ui/test/surface.tst.ts
    - spec/overview.md

key-decisions:
  - "A rebuild opens the next subject's run (model configured, stream and poll started) before it closes the previous run's scope, and draws only after that close: a refused input then throws from `configure` as it always did, and no record of one subject is shown under the next because the new model is not drawn until the old scope is gone"
  - "Each run owns its own `makePresetSource()` and its own options, poll and polled reading, so a poll answer landing on a replaced run reconfigures that run with its own subject's options, never the next subject's"
  - "The open state and preferences carry for free because the shell sessions are the mount's; the selected tab is carried by `setTab` on the new model before it is drawn, and a rebuild still in flight hands its carry to a newer one"
  - "`Preset.ts` needed no change: a source builder per run is enough to make the next subject's stream a new request"

requirements-completed: [DVPRE-02]

duration: 12 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "A new subjectKey empties the log and shows the Connecting card before the next subject's first record, which then shows alone; the next stream is a new request whose headers come from a second run of the headers effect"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/SubjectRebuild.test.ts#a new subjectKey rebuilds the dock over a fresh stream (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D2
    description: "An open dock keeps its open state, tab, placement, size, theme and host element, with no filter, no selection, `stream · connecting` and Log 0; a collapsed dock keeps its pill with counts reset to zero"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/SubjectRebuild.test.ts#what a rebuild keeps and what it clears (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Focus inside the dock lands on the rebuilt dock's selected tab; focus on the host page does not move"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/SubjectRebuild.test.ts#focus across a rebuild (ADR-QD-245, DVPRE-02)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The same subjectKey twice opens one stream and keeps the model; an unmount while a rebuild is pending leaves no dock; `subjectKey` is in the type pin and the overview row"
    requirement: DVPRE-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/SubjectRebuild.test.ts#what does not rebuild (ADR-QD-245, DVPRE-02)"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche packages/devtools-ui; pnpm spec:api"
        status: pass
    human_judgment: false
---

# Phase 123 Plan 09: The subject-keyed rebuild Summary

**A new `subjectKey` closes the dock's run (model, stream, poll, lens, drawn tree) and draws the next subject's over a fresh stream and reading, so no record of one subject shows under the next, while the host element, root, shell, chord, open state, tab and preferences stay.**

- Duration: about 12 min (2026-12-07 10:44 to 10:56 +0100)
- Tasks: 2 (one tracer, one TDD)
- Files: 6 (1 created, 5 modified)

## Accomplishments

- `MountDevtoolsOptions.subjectKey` with a doc comment saying to key on the id, never on the subject object.
- `Mount.ts` holds a `Run` per subject in a child scope of the mount's. `configure` with the same key configures the running model as before. A new key starts a rebuild: the new model takes its inputs synchronously (so a refusal still throws), the replaced run's poll stops at once, the previous scope closes, and only then is the new run drawn.
- The rebuild carries the selected tab, and after the rebuilt dock's first frame it focuses the selected tab when focus was inside the dock. Focus on the page is left alone, and nothing is announced.
- `subjectKey` added to the `MountDevtoolsOptions` pin (thirteen options) and the overview row; `spec/overview.md` revision 1.227.

## Task Commits

1. **Task 1 (tracer): one subject switch end to end**: `1b4c7f48d` (feat)
2. **Task 2 RED: what a rebuild keeps and clears, and the focus rule**: `cd8bd4ef9` (test)
3. **Task 2 GREEN: tab carry, focus landing, pin and overview row**: `c7e532e40` (feat)

## TDD (Task 2)

- RED: six new cases. Two failed on their planned assertions: the selected tab after the switch read `Log 0` instead of `Roles` (no tab carry), and `root.activeElement` was `null` instead of the selected tab (no focus landing). The other four (collapsed pill, focus outside, same key twice, unmount during a rebuild) already held after Task 1, as expected, because they pin behaviour the tracer built. No setup, import or syntax failure. The plan's RED was not run through the `tdd-red-evidence` classifier, since this is an `execute` plan with one TDD task rather than a `type: tdd` plan.
- GREEN: all 8 cases pass, three runs in a row.
- REFACTOR: none.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 81 files, 1089 tests pass.
- `pnpm test:tstyche packages/devtools-ui`: 10 tests, 35 assertions, both passes.
- `pnpm spec:api` (1165 exports), `node scripts/spec-revise.mjs --check`, `node scripts/check-house-style.mjs` (886 files), `pnpm typecheck`, `pnpm exec tsc -b packages/devtools-ui` and `pnpm circular` are all clean.
- Tracer gate: Task 1's verify was re-run before Task 2. As a mutation check, turning the key comparison off made both tracer tests fail.
- Acceptance: `grep -n subjectKey packages/devtools-ui/src/Mount.ts` prints lines. The test file has one case each for the open dock, collapsed pill, focus inside, focus outside, same key twice, and unmount during a rebuild.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Order of the new run against the old scope's close**
- **Found during:** Task 1
- **Issue:** The plan's order (close the previous scope, then make the next run's) cannot keep `configure`'s contract that a refused input throws synchronously with nothing moved, because closing a scope that holds a stream fiber is not guaranteed synchronous.
- **Fix:** The next run's model is made and configured first, in the rebuild fiber's synchronous prefix, so a refusal throws and the drawn dock is untouched. The previous run's poll stops at once, and its scope closes before the new run is drawn. No record of the next subject is shown before the previous scope is closed, which is the plan's truth and T-123-07. One consequence: the next subject's stream request may start before the previous one has closed.
- **Files modified:** `packages/devtools-ui/src/Mount.ts`
- **Commit:** `1b4c7f48d`

**2. [Rule 1 - Test] The same-key case changed `capacity`, which re-reads the source by design**
- **Found during:** Task 2 RED
- **Issue:** My first draft of the "same key twice" case configured a new `capacity`. That restarts the timeline feed, which already re-reads the source before this plan, so the case would have pinned the wrong thing.
- **Fix:** The case now configures the same options again and then a new `onInvalidate`, and checks that the model is the same one and that exactly one stream request was made. This is a new test written in this plan, not a change to an existing expectation.
- **Commit:** `cd8bd4ef9`

**Total deviations:** 2 auto-fixed (both Rule 1). **Impact:** the plan's truths all hold. `Preset.ts`, listed in `files_modified`, needed no edit.

## Owner-approved expectation changes

- `packages/devtools-ui/test/surface.tst.ts`: the `MountDevtoolsOptions` pin now has `subjectKey` among its keys, and its title says "thirteen" instead of "twelve". The plan's Task 2 action directs this (the plan's API follow-on). No other existing expectation changed.

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-123-07: the run holding the model closes before the next is drawn, and a test reads an empty log and the Connecting card before the next record. T-123-05: the stream and poll belong to the run, and a switch makes a new request with `headers` run again (tested). T-123-SC: no package installed.

## Not checked

- `spec/behaviors/36-devtools-island.md`, the README and the website docs do not yet describe `subjectKey`. Plans 19 and 20 own those documents. The `inv-subject-isolation` invariant (INV-QD-484 in the ledger) is not written in `spec/` yet, so no code cites it.
- `QadiDevtools` and `devtoolsMount` do not forward a subject key yet; that is the wrappers' plan. The production on-demand teardown and re-probe belong to plan 12.
- A rebuild whose model refuses its inputs after an asynchronous step cannot happen today, because `makeDockModel` and its `configure` are synchronous. If that ever changes, the refusal would end the rebuild with the previous dock still drawn instead of throwing.
- Coverage thresholds, gate 14 and the examples' e2e were not run.

## Next Phase Readiness

Ready for 123-10. The wrappers can forward `subjectKey` through `configure`.

## Self-Check: PASSED

- `packages/devtools-ui/test/SubjectRebuild.test.ts` exists. Commits `1b4c7f48d`, `cd8bd4ef9` and `c7e532e40` are ancestors of HEAD, and `git rev-list --count f80c6d333..HEAD` is 3 before this SUMMARY commit.
