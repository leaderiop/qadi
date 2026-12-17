---
phase: QD-128-verification
plan: 20
subsystem: ui
tags: [devtools-ui, focus, effect-deferred, react, playwright, axe, wcag-1.4.3, mutation]

requires:
  - phase: QD-128-verification
    provides: "128-19: R5's edge shade, J-NARROW, W-LOG and W-1280; the plain page's judge, Fixture.ts, Open.ts and Axe.ts"
provides:
  - "IslandInput.committed (a Deferred made per run) completed by Dock's first layout effect through onFirstCommit"
  - "Focus on open and across a rebuild at the renderer's first commit, forked into the run's scope; FOCUS_FRAMES removed"
  - "packages/devtools-ui/test/FocusOnCommit.test.ts (7 cases)"
  - "J-OPEN on a loaded 5,042-row log and on a fresh page's first chord, both builds"
  - "measuredContrast in examples/plain-page/e2e/support/Axe.ts: text over a gradient decided from the drawn pixels, the three selector rows gone"
  - "The Silent card reached by moving the page's clock past the model's window; W-LOG and W-1280 at backlog 0"
affects: [128-21, 128-22, 128-24, 128-26, 128-27, 128-40]

actuals:
  tokens: 137600
  tasks: 5
  commits: 5
plan_head_before: 1283075b379a6cc7281427556a10ab188764c44d
plan_head_after: e6f6366b998afed1b21a06aa1ea5e35a76ba0b8f

tech-stack:
  added: []
  patterns:
    - "A renderer signals its first commit by completing a Deferred the mount made for the run; the mount waits on it in a fiber forked into the run's scope"
    - "A test reads the fibers waiting on a Deferred through its public resumes list"
    - "Contrast axe leaves undecided over a gradient is measured from a capture taken with the text hidden through the CSSOM"
    - "A model's fixed window is reached in e2e by page.clock.install before load and fastForward after the named state that starts it"

key-files:
  created:
    - packages/devtools-ui/test/FocusOnCommit.test.ts
    - .planning/phases/QD-128-verification/128-20-base.sha
  modified:
    - packages/devtools-ui/src/Mount.ts
    - packages/devtools-ui/src/mount/Eager.ts
    - packages/devtools-ui/src/dock/Renderer.tsx
    - packages/devtools-ui/src/dock/Shell.tsx
    - packages/devtools-ui/test/OnDemand.subject.test.ts
    - packages/devtools-ui/test/dock/Shell.test.ts
    - examples/plain-page/e2e/journeys/shell.spec.ts
    - examples/plain-page/e2e/journeys/judges.spec.ts
    - examples/plain-page/e2e/journeys/states.spec.ts
    - examples/plain-page/e2e/journeys/narrow.spec.ts
    - examples/plain-page/e2e/support/Axe.ts
    - spec/traceability.md
    - spec/invariants.md
    - spec/README.md

key-decisions:
  - "The first-commit signal is an Effect Deferred on IslandInput, completed by Deferred.doneUnsafe from Dock's first useLayoutEffect (a child's layout effects run before its parent's, so the whole first tree is committed); Mount.ts and mount/ import no framework"
  - "mountOpened's opening focus runs for the first run only; a rebuilt run's focus is the mount's carried focus, which now waits on the same committed (no frame)"
  - "Both focus sites use focusWithRing (the rebuilt dock's focus used plain focus() before)"
  - "Item A: text over a gradient is decided by pixels read from a capture with the text hidden, not by parsing gradient stops: the worst stop (--qd-border-strong under --qd-muted, about 2.2:1) is never under a tab's text, so a stop-by-stop worst case would fail every scan for a colour no person meets"
  - "Item B: the Silent card's 30 s window is passed with page.clock (install before load, fastForward after streamConnected), since no existing option sets the window and no public option may be added"

patterns-established:
  - "A unit test of focus on commit stubs requestAnimationFrame to a frame that never comes, so a frame count could not pass it"

requirements-completed: [DVVER-01, DVVER-02]

coverage:
  - id: D1
    description: "The opened dock focuses its selected tab, with its ring, at the renderer's first commit, with no frame counted, on an empty and a 5,042-row log"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/FocusOnCommit.test.ts#BEH-QD-1079: the opened dock focuses its selected tab, with its ring, though no animation frame ever runs"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/FocusOnCommit.test.ts#BEH-QD-1079: a dock opened on a 5,042-row log focuses its selected tab as an empty one does"
        status: pass
    human_judgment: false
  - id: D2
    description: "focusIf false at the commit leaves focus on the host field (rule F1)"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/FocusOnCommit.test.ts#BEH-QD-1079: when focusIf no longer holds at the commit, focus stays on the host button"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/OnDemand.subject.test.ts (the three lazy-open focus cases)"
        status: pass
      - kind: e2e
        ref: "examples/plain-page/e2e/production.spec.ts#focus after a lazy open"
        status: pass
    human_judgment: false
  - id: D3
    description: "A renderer that never commits moves nothing and leaves no fiber waiting once unmounted; a rebuilt dock that held focus takes it at its new commit"
    requirement: DVVER-02
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/FocusOnCommit.test.ts#a renderer that never commits; focus across a rebuild"
        status: pass
    human_judgment: false
  - id: D4
    description: "J-OPEN on a loaded 5,042-row log and on a fresh page's first chord, both builds"
    requirement: DVVER-01
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/shell.spec.ts#J-OPEN (production and development)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Mount.ts at or above 80 on its own mutants"
    verification:
      - kind: other
        ref: "pnpm exec stryker run stryker.devtools-ui.mjs --mutate packages/devtools-ui/src/Mount.ts (84.97: 260 killed or timed out, 46 survived or uncovered)"
        status: pass
    human_judgment: false
  - id: D6
    description: "Axe's undecided contrast over a gradient decided by measurement; a planted faint tab refused"
    requirement: DVVER-02
    verification:
      - kind: e2e
        ref: "examples/plain-page/e2e/journeys/judges.spec.ts#the scan measures a tab over the tablist's gradient, and refuses one whose text is planted too faint for it"
        status: pass
      - kind: e2e
        ref: "pnpm exec playwright test (examples/plain-page, 134 passed)"
        status: pass
    human_judgment: false
  - id: D7
    description: "The plain-page check under about 200 s without dropping a journey"
    verification:
      - kind: other
        ref: "pnpm --filter @qadi/example-plain-page check: 188 s total (Playwright 3.1 m); a second Playwright run 2.7 m"
        status: pass
    human_judgment: true
    rationale: "Wall time depends on host load (load average 12 to 87 during these runs); the before and after runs were not a like-for-like pair, so the saving is stated per test rather than proven on the whole"

duration: 52min
completed: 2026-12-14
status: complete
---

# Phase 128 Plan 20: Focus on open at the renderer's first commit Summary

**The dock focuses its selected tab when React commits the first tree (an Effect `Deferred` on `IslandInput`, completed from `Dock`'s first layout effect), with no frame counted, on an empty or a 5,042-row log; axe's undecided contrast over the tablists' gradient is now measured from the drawn pixels instead of accepted by selector; and the plain-page check runs in about 2.7 to 3.1 minutes.**

## Performance

- **Duration:** 52 min
- **Started:** 2026-12-14T07:56:00Z
- **Completed:** 2026-12-14T08:48:14Z
- **Tasks:** 3 plan tasks + 2 orchestrator items (A, B)
- **Files modified:** 16

## Accomplishments

- `IslandInput.committed` is made per run in `draw` (`Deferred.makeUnsafe`); `dockRenderer` hands `Dock` an `onFirstCommit` that completes it, called once from `Dock`'s first `useLayoutEffect`. `Mount.ts` and `mount/Eager.ts` import no framework.
- `mountOpened` forks `Deferred.await(input.committed)` into the run's scope, then focuses the selected tab with `focusWithRing` only if `focusIf()` still holds. `FOCUS_FRAMES`, its `shortcut:` comment and the `Effect.runFork` frame loop are gone.
- A rebuilt dock's carried focus waits on the new run's `committed` in a fiber forked into the run's scope, in place of `yield* nextFrame`.
- `FocusOnCommit.test.ts` (7 cases) stubs `requestAnimationFrame` to a frame that never comes. It covers focus with ring at the commit, a 5,042-row log, `focusIf` false, a renderer that never commits (it moves nothing, and once unmounted no fiber waits on `committed`, read through `Deferred`'s `resumes`), a rebuilt dock focusing at its new commit and not before, and a rebuilt dock that did not hold focus waiting on nothing. The first two cases fail against the old frame count (seen).
- J-OPEN reopens on the loaded 5,042-row log. A new case reads focus at a fresh page's first chord before the backlog is waited for, and again once it is in, in both builds.
- `Mount.ts` alone scores 84.97 under `stryker.devtools-ui.mjs`: 235 killed and 25 timed out (260), 44 survived and 2 not covered (46).
- Item A: the three selector rows (`#tab-`, `-subview-`, `.qd-tab-count`) are gone. `measuredContrast` decides text that axe leaves undecided over a gradient (or calls too short to judge) from a capture taken with the text hidden. The worst ratio must reach 4.5:1 (3:1 for large text). `judges.spec.ts` shows it accept a tab as drawn and refuse one planted at `#c9ced6`, in both builds.
- Item B: the Silent card's test drops from about 31 s to 1.2 s in each build. The page's clock is installed before load and moved past the 30 s window once the stream has connected. W-LOG and W-1280 run at `backlog: 0` (1.5 s to 0.3 s).

## Task Commits

1. **Task 1: the signal end to end** - `dbc6b9dda` (feat)
2. **Task 2: the rebuilt dock's focus, a renderer that never commits, the approved pin** - `5172209e1` (feat)
3. **Task 3: J-OPEN on 5,042 rows, the trace row, the mutation floor** - `44ae55846` (test)
4. **Orchestrator item A: measured gradient contrast** - `c515e75ab` (test)
5. **Orchestrator item B: the plain-page check's time** - `e6f6366b9` (test)

## Files Created/Modified

- `packages/devtools-ui/src/Mount.ts`: `IslandInput.committed`, `focusSelectedTab`, and the carried focus forked on `committed`.
- `packages/devtools-ui/src/mount/Eager.ts`: `FOCUS_FRAMES` removed; the opening focus waits on the first run's `committed`.
- `packages/devtools-ui/src/dock/Renderer.tsx`: hands `Dock` `onFirstCommit`, which completes `committed`.
- `packages/devtools-ui/src/dock/Shell.tsx`: `DockProps.onFirstCommit`, called from `Dock`'s first layout effect.
- `packages/devtools-ui/test/FocusOnCommit.test.ts`: new, 7 cases (BEH-QD-1079).
- `packages/devtools-ui/test/OnDemand.subject.test.ts`: `FOCUS_FRAMES` and `framesPass` replaced by `firstCommit`.
- `packages/devtools-ui/test/dock/Shell.test.ts`: its hand-built `Dock` props gain `onFirstCommit`.
- `examples/plain-page/e2e/journeys/shell.spec.ts`: J-OPEN's reopen on the loaded log and the fresh-page case.
- `examples/plain-page/e2e/support/Axe.ts`: `measuredContrast`, `MEASURED_CONTRAST`, and the three selector rows removed.
- `examples/plain-page/e2e/journeys/judges.spec.ts`: the measured rule's accept-and-refuse case.
- `examples/plain-page/e2e/journeys/states.spec.ts`: the Silent card through `page.clock`.
- `examples/plain-page/e2e/journeys/narrow.spec.ts`: W-LOG and W-1280 at `backlog: 0`.
- `spec/traceability.md` Rev 1.545 to 1.548, `spec/README.md` Rev 1.682 to 1.685 (CCR-QD-604, CCR-QD-605), `spec/invariants.md` Rev 1.315 (INV-QD-517).

## Decisions Made

See `key-decisions` above. The pixel measurement is the substantive one. A worst case over every gradient stop would compare `--qd-muted` text with `--qd-border-strong` (about 2.2:1 in light), a pair that never sits under a tab's text, so every scan would fail. The capture reads what is actually drawn behind the visible part of each line. A tab cut by its scroller that fails there is scrolled into view and measured again.

## Expectation Changes

- **owner-approved expectation change (2026-12-14, item 2):** `packages/devtools-ui/test/OnDemand.subject.test.ts`: the pre-phase `FOCUS_FRAMES = 10` / `framesPass` (`FOCUS_FRAMES + 2` frames) wait in three cases becomes `firstCommit(root)`: the selected tab is drawn, then one task passes. Every assertion is kept. The acceptance diff counts 0 removed `expect(` lines.
- **owner-approved expectation change, standing item (8):** `packages/devtools-ui/test/dock/Shell.test.ts` builds `Dock`'s props by hand. It gains the new required member `onFirstCommit: () => undefined`; no assertion changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `Shell.test.ts` built `Dock`'s props without the new required `onFirstCommit`**
- **Found during:** Task 2 (whole devtools-ui suite)
- **Issue:** `TypeError: onFirstCommit is not a function` in one live-regions case. Task 1's verify ran only two files, so its commit `dbc6b9dda` left this case failing until Task 2.
- **Fix:** the hand-built props gain `onFirstCommit: () => undefined`.
- **Files modified:** `packages/devtools-ui/test/dock/Shell.test.ts`
- **Verification:** devtools-ui suite: 2,345 passed.
- **Committed in:** `5172209e1`

**2. [Rule 1 - Bug] "One settled microtask" does not reach the resumed fiber**
- **Found during:** Task 2
- **Issue:** a fiber resumed by a completed `Deferred`, or newly forked, has not run after a microtask (the forked waits read 0 waiters until a task passed). A microtask wait would let "focus stays on the input" pass before the focus fiber ever ran.
- **Fix:** `firstCommit` and `settled` wait one task (`setTimeout(0)`). To check that the wait is not vacuous, `focusIf` was mutated to be ignored: all four focusIf cases then fail.
- **Committed in:** `5172209e1`

**3. [Rule 2 - Missing] The 5,042-row unit case**
- **Found during:** Task 1
- **Issue:** BEH-QD-1079's Tests list names `FocusOnCommit.test.ts` for "focus at the first commit with an empty and a 5,042-row backlog". The plan's action named only the empty case.
- **Fix:** added the case (`capacity: 10_000`, `aria-rowcount` 5043, the Log tab focused with its ring).
- **Committed in:** `dbc6b9dda`

**4. [Scope choice] J-OPEN's fresh-page case runs in both builds**
- The plan asked for it in production. It runs in both builds with no `test.skip`: in development the eager mount has been streaming since load, and the case still holds there. A skipped test would be a ledger entry.

---

**Total deviations:** 3 auto-fixed (1 blocking, 1 bug, 1 missing) and 1 scope choice. **Impact:** none beyond the plan's intent.

## Issues Encountered

- **J-LOG's 60 s test timeout under host load.** In one full run (load average about 80) J-LOG in production timed out at 60 s. The base suite with no change from this plan failed the same way in development at load 87. Alone it takes 33 to 39 s. The measured contrast adds about 3 to 5 s to J-LOG (10 scans, each in both schemes), cut back by capturing only the strip the text sits in. Plan 27 or plan 40 (three runs in a row) should watch it. Raising the timeout is the lever, not an assertion.
- **Plain-page wall time (item B).** Before, per the carry note: 240 s on a loaded host and 199 s on a quieter run. Base re-run here: 4.6 m at load 17 to 87, 1 failed (J-LOG timeout). After A+B: the whole check took 188 s (Playwright 3.1 m, 134 passed), and a second Playwright run took 2.7 m (164 s), at load 73 to 31. The load-independent savings are about 60 s of worker time (the two Silent cards) and about 2.5 s (W-LOG, W-1280). Item A adds back about one capture per undecided scan.
- **Mount.ts survivor in new code.** Line 270's `if (tab !== null)` mutated to `true` survives: no test has a commit with no selected tab, where `focusWithRing(null)` would only fail a forked fiber. The other 45 survivors and uncovered mutants are pre-existing.

## Next Phase Readiness

- **Plans 21 and 22:** copy `measuredContrast` and `MEASURED_CONTRAST` from `examples/plain-page/e2e/support/Axe.ts`, not the three old rows. `UNDER_THE_EDGE_SHADE` no longer exists.
- **Plan 27 (e2e-waits extension):** `states.spec.ts`'s Silent case uses `page.clock.install()` and `page.clock.fastForward(30_000)` inside an `expect(...).toPass()`. That moves time and does not wait. If the scan refuses `page.clock` forms that only wait, it must leave `install` and `fastForward` used this way allowed, or plan 27 must account for this case.
- **Plan 24 (bench F2):** focus now lands at the renderer's first commit. F2 times the chord's `keydown` to the focused selected tab.

## User Setup Required

None.

## Self-Check: PASSED

- Files: FocusOnCommit.test.ts, 128-20-base.sha and this SUMMARY exist.
- Commits: dbc6b9dda, 5172209e1, 44ae55846, c515e75ab and e6f6366b9 are ancestors of HEAD. Measured from the ledger: 5 commits from 1283075b3.
- Acceptance: `FOCUS_FRAMES|shortcut:` absent from Eager.ts; no `from "react` in Mount.ts or Eager.ts; `FOCUS_FRAMES` absent from OnDemand.subject.test.ts; 0 removed `expect(` lines in its diff from the base.
- Verification: devtools-ui suite 2,345 passed; house style clean; `pnpm typecheck` 0; `pnpm test:tstyche` 0 (648 passed); shell.spec.ts and production.spec.ts 27 passed; the plain-page suite 134 passed (twice); `verify-traceability --strict` 21 PASS, 0 FAIL (after the last spec edit); `spec-revise --check` and `check-dod-table` clean; Mount.ts at 84.97.
