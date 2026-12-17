---
phase: QD-123-presets-and-production
plan: 13
subsystem: devtools-ui
tags: [on-demand-mount, activation-identity, subject-change, focus, races]
status: complete

requires:
  - phase: QD-123-presets-and-production
    provides: "the on-demand mount, `mountOpened` and `MountRecord` (plan 12), the eager subject rebuild (plan 09), ADR-QD-245 (plan 01)"
provides:
  - "`OnDemand.ts`: every probe-and-load is an activation with a closure number; a settling probe or load whose number is no longer current reports nothing and mounts nothing, and no answer is kept"
  - "The production subject-change rows: open dock torn down and probed again at once, collapsed pill removed at once and the page Dormant, Dormant unchanged, Probing or Loading superseded and probed again"
  - "A chord focus rule that reads the deep active element (through open shadow roots), and an open-dock subject change that returns focus to the tab only if the dock held it"
  - "`mountOpened` waits up to ten frames for the selected tab, so a first draw that lands after the first frame still gets focus"
affects: [123-14, 123-15, 123-16, 123-17, 123-18]

actuals:
  tokens: 45000
  tasks: 2
  commits: 2
plan_head_before: 40423a1a973515e20cfcfee00b4795ce87749a95
plan_head_after: bf84da360269c837bc0c5b2faaf59c340aeff555

tech-stack:
  added: []
  patterns:
    - "An activation counter in the mount's closure (never a global) guards each await of a probe-and-load; a superseded fiber is interrupted and its late answer is also ignored by number"
    - "State settles before the host's `onLoad` hears of it, so a callback that throws cannot leave the mount in a wrong state"

key-files:
  created:
    - packages/devtools-ui/test/OnDemand.subject.test.ts
  modified:
    - packages/devtools-ui/src/mount/OnDemand.ts
    - packages/devtools-ui/src/mount/Eager.ts
    - packages/devtools-ui/test/OnDemand.test.ts

key-decisions:
  - "A superseded activation reports nothing to `onLoad`: a stale outcome belongs to no subject, so the host hears only of the activation that is current"
  - "A subject change with the dock open takes focus back to the tab only when the torn-down dock held it (UI-SPEC focus row); the chord's rule stays 'still on the element that held focus, or on body'"
  - "The chord rule reads focus through open shadow roots (`shadowRoot.activeElement`), so a move between two controls of one host shadow tree is seen as a move"
  - "`mountOpened` retries the tab lookup for up to ten frames instead of one: the dock's first draw can land after the first frame, and one frame silently skipped the focus"

requirements-completed: [DVPRE-03, DVPRE-05]

duration: 30 min
completed: 2026-12-07

coverage:
  - id: D1
    description: "A late probe answer after a subject change mounts nothing and a fresh probe runs for the new subject; a subject change during a load supersedes it"
    requirement: DVPRE-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.subject.test.ts#DVPRE-03: a probe answered 200 after the subject changed loads nothing, and a fresh probe for the new subject loads once"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.subject.test.ts#DVPRE-03: a subject change during a held load probes again and mounts only the new subject's dock"
        status: pass
    human_judgment: false
  - id: D2
    description: "One probe in flight, idempotent `open()`, one dock keydown listener after a load, no late mount or import after unmount, no probe without a url, a refusal not retried until the next chord"
    requirement: DVPRE-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.subject.test.ts#DVPRE-03: a chord and open() during a held probe add no second probe, and the 200 loads once"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#DVPRE-03: one dock keydown listener remains after the load, and the chord collapses and reopens it with no new probe"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.subject.test.ts#DVPRE-03: unmount during a held probe, then a 200, loads nothing"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.test.ts#DVPRE-03: a 403 is not retried by itself, and the next chord probes again"
        status: pass
    human_judgment: false
  - id: D3
    description: "The production subject-change rows: open dock re-probed at once (200 reopens, refusal leaves Dormant), collapsed pill removed with no request, Dormant unchanged"
    requirement: DVPRE-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.subject.test.ts#the production subject-change rows (4 cases and the focus case)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The focus rule after a lazy open: tab focused when focus did not move, left alone when it moved (also inside a host shadow tree); Chromium confirmation is the plain page keyboard spec"
    requirement: DVPRE-03
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.subject.test.ts#the focus rule after a lazy open (3 cases)"
        status: pass
    human_judgment: true
    rationale: "The UI-SPEC marks the focus row as a backstop held by plan 15's Chromium keyboard spec; happy-dom pins the rule, not a real browser's focus"
---

# Phase 123 Plan 13: On-demand mount edges Summary

**The production mount follows an activation number through probe and load, so a late 200 after a subject change or unmount mounts nothing, a subject change tears down and re-probes by the UI-SPEC rows, and the lazy open's focus rule sees moves inside shadow trees and waits for the first draw.**

## Performance

- **Duration:** about 30 min (estimated; the start time was not recorded)
- **Completed:** 2026-12-07T10:36Z
- **Tasks:** 2 (one tracer, one auto)
- **Files modified:** 4

## Accomplishments

- `OnDemand.ts` gives each activation a closure counter value. Each await (probe answer, import) checks it; a stale one returns without reporting, loading or mounting, and the superseded fiber is interrupted as well. `unmount` bumps the counter, so no `import()` starts after it.
- A `subjectKey` change in `configure`: Probing or Loading probes again under the new key; Loaded and open tears the dock down (`inner.unmount()`), re-records the handle, re-arms the one chord listener and probes at once; Loaded and collapsed does the same and stays Dormant; Dormant changes nothing. A change with no `subjectKey` difference still forwards to the loaded dock.
- The focus rule: `deepActiveOf` reads focus through open shadow roots; an open-dock subject change returns focus to the tab only when the dock held it.
- `Eager.ts`: `mountOpened` looks for the selected tab for up to ten frames (see Deviation 1).

## Task Commits

1. **Task 1 (tracer): a late probe answer mounts nothing and a subject change probes again**: `102c2c560` (feat)
2. **Task 2: focus after the first draw, deep focus, the other edges under test**: `bf84da360` (feat)

## Tracer gate

Auto mode: Task 1's verify (`OnDemand.subject.test.ts`, `tsc -b packages/devtools-ui`) passed before Task 2 started.

## Owner-approved expectation changes

None. No existing expectation was changed: both test files only gained cases, and the 1123 `devtools-ui` tests pass.

## Decisions Made

See `key-decisions` in the frontmatter.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The lazy open's focus missed a dock whose first draw landed after the first frame**
- **Found during:** Task 2 (the focus case with a held probe)
- **Issue:** `mountOpened` looked for the selected tab after exactly one frame; when the dock's first draw had not yet committed, `querySelector` found nothing and the focus was silently skipped, though `focusIf()` held.
- **Fix:** the lookup repeats for up to ten frames, re-checking `focusIf()` each frame; it stops as soon as the viewer has moved focus. The bound carries a `shortcut:` comment.
- **Files modified:** `packages/devtools-ui/src/mount/Eager.ts`
- **Commit:** `bf84da360`

**Total deviations:** 1 auto-fixed (one bug in a plan-12 file the plan lists). **Impact:** none on the plan's truths; it makes the focus rule hold when the draw is late.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 83 files, 1123 tests pass (three consecutive runs of the two on-demand files were green).
- `pnpm exec tsc -b packages/devtools-ui` and `pnpm typecheck` (src and tests): clean.
- `node scripts/check-house-style.mjs`: 892 files clean.
- `grep -n "globalThis\|Symbol.for" packages/devtools-ui/src/mount/OnDemand.ts` prints nothing.
- `oxlint packages/devtools-ui`: one pre-existing warning in `test/state/WhatIfView.test.ts`, not touched.
- The deep-active test was shown to fail when the shadow-root walk is removed.

## Carry-forward from plan 12

`onLoad` still cannot strand the mount: the state is written before the host's callback runs, and a callback that throws is swallowed. Both outcomes are pinned: after a swallowed throw on a refusal the next chord probes, and after one on a 200 the dock stays loaded.

## Threat Flags

None beyond the plan's register. T-123-34 (no answer kept; stale answer ignored by activation number), T-123-35 (open dock torn down before the re-probe, collapsed pill removed at once) and T-123-10 (one probe in flight, a refusal not retried until the next activation) are mitigated and tested.

## Issues Encountered

The focus tests could not run under React's `act`: `act` holds the dock's first draw back until its scope exits, past the frames the dock waits through. The `describe` for the lazy-open focus cases switches `IS_REACT_ACT_ENVIRONMENT` off for its own cases and restores it after, and waits on real time instead.

## Known Stubs

None.

## Next Phase Readiness

- Plan 15's plain-page keyboard spec is the Chromium confirmation of the focus rule (the UI-SPEC's backstop row); this plan pins it under happy-dom only.
- A `configure` that changes `url` while a probe is in flight keeps the probe's original target for that activation (the subject-change path re-probes with the new options); the plan does not ask for more.

---
*Phase: QD-123-presets-and-production*
*Completed: 2026-12-07*

## Self-Check: PASSED
