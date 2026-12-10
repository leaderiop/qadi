---
phase: QD-126-exploring
plan: 25
subsystem: devtools-ui
tags: [sandbox, tab, panel, strip, announcements, focus, rule-f1, tab-count]
status: complete

requires:
  - phase: QD-126-exploring
    provides: plan 24's sandboxController, the #sandbox condition modules and the stub seam; plan 20's Sandbox model and sandbox lane; the shared FaultList and resetFaults
provides:
  - "the Sandbox tab, eleventh, between Access and Guards: TabId gains sandbox, the tab reads on while a sandbox is active, and the dock's tab-count pins are eleven (Shell tests, gate 14's two checks, the plain page's e2e)"
  - "SandboxPanel.tsx: the off card with Start sandbox, the on heading (focused after a start), Decide as, Source (Fixtures, Snapshot, no Live), the shared FaultList, the held-question rows, the lane line, and in a production build one paragraph and no control"
  - "the controller publishes state, events and yourself, and start({ source }); the mount announces each sandbox moment once, whichever surface pressed the command"
  - "the strip leads with the sandbox item (Warn) before faults and pause"
  - "state/SandboxView.ts, the tab as a pure view, and state/SandboxAnnouncements.ts, one sentence per controller event"
affects: [QD-126 plans 26 to 29 (banner, popover, lane segment, view-as), plan 34 (AGENTS.md section 13 scrollIntoView list and the #sandbox notes)]

requirements-completed: []

actuals:
  tokens: 74000
  tasks: 3
  commits: 4

plan_head_before: 8638996fef3b9e29ec68658887c344e3c5773920
plan_head_after: 37c7c2c8db1ad7499b2aa62607742c30a1de8de3
commits: 4

tech-stack:
  added: []
  patterns:
    - "a controller that owns its state and its events, so one subscription says each moment once however many surfaces press a command"
    - "rule F1 as a ref cleanup: focus moves only when the dock's own pressed control left while holding the dock's focus"
    - "a panel split at the module's build mark, so hook order never depends on the off module"

key-files:
  created:
    - packages/devtools-ui/src/dock/panels/SandboxPanel.tsx
    - packages/devtools-ui/src/state/SandboxView.ts
    - packages/devtools-ui/src/state/SandboxAnnouncements.ts
    - packages/devtools-ui/test/state/SandboxView.test.ts
    - packages/devtools-ui/test/dock/SandboxPanel.test.ts
    - packages/devtools-ui/test/dock/SandboxSections.test.ts
    - packages/devtools-ui/test/dock/SandboxFocus.test.ts
    - packages/devtools-ui/test/support/sandboxTab.ts
    - packages/devtools-ui/test/support/politeLog.ts
  modified:
    - packages/devtools/src/model/{DockSession,DockText,SandboxText}.ts
    - packages/devtools-ui/src/{Mount.ts,dock/Renderer.tsx,dock/Shell.tsx,sandbox/Sandbox.ts,sandbox/SandboxController.ts,sandbox/SandboxOff.ts,sandbox/SandboxService.ts}
    - packages/devtools-ui/src/state/{StatusStrip,StopCard,Tabs}.ts
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - scripts/check-house-style.mjs
    - scripts/check-package-install.mjs
    - examples/plain-page/e2e/{a11y,isolation}.spec.ts
    - examples/effect-ui-newsroom/test/Bundle.test.ts
    - spec/traceability.md
    - .changeset/{devtools-exploring,devtools-ui-exploring}.md

key-decisions:
  - "The controller owns the sandbox's state (a ReadableStore plus an events listener), so the strip, the tab count and the announcements read one source and the banner and popover of plans 26 to 28 need no state of their own (autonomous)"
  - "An end caused by a rebuild for a new subject has no old announcer left, so IslandSessions.sandboxEnded carries whether the replaced run's sandbox was on and the new run says endedAnnounced once after its first frame (autonomous)"
  - "Before a start the only start setting is the source, kept as panel React state and passed to start({ source }); the subject choice arrives with view-as in plan 29 (autonomous)"
  - "Yourself is a pressed, labelled control with no command beyond start: no command returns a sandbox to yourself from another subject until plan 29 (autonomous)"
  - "capturedAt is stamped by the controller from Clock when the sandbox first takes a Snapshot, because CapturedAnswers carries no time; the matrix session may show another time for the same snapshot (autonomous)"
  - "Show sandbox lane switches to the Log tab and focuses the panel; plan 28 makes the Log's Sandbox lane segment pressed (autonomous)"
  - "A held question no guard registers any more keeps its row, titled by its key, so a hold is never lost from the list (autonomous)"
  - "NoBinding, SubjectRefused and KeyNotMinted had no sentence; three sandboxText.tab sentences were added, and FaultsRefused reuses faultsText.slowLive (autonomous)"

patterns-established:
  - "a new dock panel is added to PANEL_WORDS_FILES and writes no word of its own"

duration: 0
completed: 2026-12-10
---

# Phase 126 Plan 25: The Sandbox tab and the strip's sandbox item Summary

**The dock gains an eleventh Sandbox tab that starts, shows and resets the sandbox end to end: the off card and `Start sandbox`, the focused on heading, Decide as, Source, the shared fault list, held-question rows, the lane line, a leading strip item, a tab count of `on`, and each moment announced once.**

## Performance

- Duration: not timed (the run crossed a context compaction)
- Tasks: 3 of 3, plus one follow-up commit for the pins, spec and changesets
- Commits: 4, measured from the ledger

## Accomplishments

- Task 1 (tracer), verified end to end before expansion: open the tab, see the off card, press `Start sandbox`, the on heading takes focus, the strip's first item reads `sandbox · as yourself (u1), on fixtures` in Warn, the tab count reads `on`, and the polite region holds the started sentence once. The full devtools-ui suite, `tsc -b`, and `check-house-style` were green at the commit.
- Task 2: every section, pinned as a pure view (`SandboxView.test.ts`, 30 cases) and pressed in the real dock (`SandboxSections.test.ts`, 13 cases): `Yourself` and its refusal sentences, `Fixtures` and `Snapshot` with no Live button, the model's one fault list, a question held `Pending`, `Rechecking` and released, the lane line and its button, and a production build's single sentence with no heading, button, input or select.
- Task 3: `Reset sandbox` and every end (`SandboxFocus.test.ts`): focus goes to `Start sandbox` only when Reset held it, an end the dock did not cause is said once and leaves a host `<input>` focused (rule F1), and the strip item and the count clear.
- `pnpm test:tstyche` (both passes, 113 files), gate 14 (eleven tabs, packed and on-demand), `verify-traceability.sh --strict` (21 pass), `spec-revise.mjs --check` and `check-dod-table.mjs` all pass.

## Task Commits

1. Task 1: `a6bcac161` feat(126-25): the Sandbox tab starts the sandbox end to end
2. Task 2: `9037a8d1d` test(126-25): every section of the Sandbox tab
3. Task 3: `b61a5fdbd` test(126-25): Reset and every end from the Sandbox tab
4. Follow-up: `37c7c2c8d` chore(126-25): eleven tabs in gate 14 and the plain page's e2e, the newsroom's development bundle twin, the spec and the changesets

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 147 files, 2015 tests pass. `--project devtools`: 192 files, 3259 pass, 3 skipped (existing).
- `pnpm exec tsc -b packages/devtools-ui` and `tsc -p tsconfig.test.json --noEmit`: clean (ignoring `.stryker-tmp`).
- `node scripts/check-house-style.mjs`: 1189 files clean, run unpiped.
- `pnpm test:tstyche`: 113 files, 638 tests, 1539 assertions pass.
- `node scripts/check-package-install.mjs` (gate 14): pass, including `a 200 ... opens the region with eleven tabs`.
- `bash spec/scripts/verify-traceability.sh --strict`: PASS 21, FAIL 0.
- `examples/effect-ui-newsroom/test/Bundle.test.ts`: 5 pass; the development client bundle holds `qadi-sandbox-live`, the production client does not.
- Plain-page e2e against the production build: see Issues Encountered.

## Deviations from Plan

### Owner-approved expectation changes (126-CONTEXT.md specifics, items 3 and 8)

- `packages/devtools/test/model/DockSession.test.ts` (created 965ff14cf): the closed union of screens is eleven and lists `sandbox` (item 8).
- `packages/devtools-ui/test/state/Tabs.test.ts` (c4b9bab15): eleven tabs, the `Sandbox` label, the arrow-key moves and every `tabCount` call gaining `sandboxOn` (items 3 and 8).
- `packages/devtools-ui/test/state/StopCard.test.ts` (cc2a2577c): `sandbox` joins the tabs that draw no timeline stop (item 8).
- `packages/devtools-ui/test/dock/Shell.test.ts` (0126877c7): the tablist is eleven, with `Sandbox` between `Access` and `Guards`, in the region test, the name and tabindex test and the 320 px test (item 3).
- `packages/devtools-ui/test/dock/AccessPanel.test.ts` (c5c214032): `Access` now sits between `Pins` and `Sandbox` (item 3).
- `scripts/check-package-install.mjs` (two `[role=tab]` counts, 10 to 11) and `examples/plain-page/e2e/{a11y,isolation}.spec.ts` (`toHaveCount(10)` and the loop and set size, 10 to 11) (item 3).

### Plan-directed updates of tests written in this phase

- `packages/devtools-ui/test/sandbox/SandboxOff.test.ts` (created c5de8bfe3): the off controller's exact member list gains `events`, `state` and `yourself`, with three assertions that it holds an empty state, tells no listener and answers `NoBinding`.
- `examples/effect-ui-newsroom/test/Bundle.test.ts` (created 631a15e21): the library-entry twins are replaced by the newsroom's own development and production client builds (carry note for plan 25), now that the panel writes `controller.build` into the page. The development build still names `NotDevelopment` in the live module's refusals, so that negative assertion was dropped.

### Auto-fixed Issues

**1. [Rule 3 - Blocking] CapturedAnswers has no capture time**
- **Found during:** Task 1 (the strip's `on snapshot` text)
- **Fix:** the controller stamps `capturedAt` from `Clock` when the sandbox first takes a Snapshot (state field, not a model change).
- **Commit:** a6bcac161

**2. [Rule 2 - Missing sentences] Refusals with no words**
- **Found during:** Task 1
- **Fix:** three `sandboxText.tab` sentences (`startRefusedNoBinding`, `subjectRefused`, `keyNotMinted`) and tests; `FaultsRefused` reuses `faultsText.slowLive`.
- **Commit:** a6bcac161

**3. [Rule 1 - Bug] A ref callback whose identity changed would run its cleanup on every render**
- **Found during:** Task 1 (rule F1 refs)
- **Fix:** the Start and Reset refs are stable `useCallback`s over one module-level `focusLeaving` helper.
- **Commit:** a6bcac161

## Issues Encountered

- The plain-page e2e (production build, `playwright test e2e/a11y.spec.ts e2e/isolation.spec.ts`) fails on tabs earlier plans own: the Simulator tab (an axe `incomplete` color-contrast result on `.qd-sim-label`) and the Access tab at 320 px (`scrollWidth` 2246). Logged in `deferred-items.md`. A throwaway copy of each spec visiting the Sandbox tab alone (deleted afterwards) passed under axe in both schemes and at 320 px. That e2e serves the production build, so the development Sandbox tab (the panel with controls) is covered by the jsdom-level dock tests, not by a browser run.
- Stryker was not run: `state/**/*.ts` is already in `stryker.devtools-ui.mjs`'s `mutate`, so `SandboxView.ts` and `SandboxAnnouncements.ts` are covered by the next mutation run.
- A binding-announced `Ended` immediately followed by a rebuild may lose the old run's announcement; the inherited-end sentence covers a rebuild that finds the sandbox still on.

## Known Stubs

None. Two later-plan joins are named, not stubbed: `Show sandbox lane` opens the Log tab (plan 28 presses its `Sandbox lane` segment), and `Yourself` has no command beyond a start (plan 29's view-as).

## Threat Flags

None. The tab adds no endpoint, storage or route; every press is a controller command, and the controller writes nothing to a page storage (pinned by plan 24's `SandboxPersists.test.ts`).

## Next Phase Readiness

- Plans 26 to 28 can read `sessions.sandbox.state` and `events` for the banner and popover; they must not reuse `dockText.sandbox`'s `pending` and `rechecking` as their `Hold Pending` and `Hold Rechecking` labels.
- Plan 34: AGENTS.md section 13's `scrollIntoView` list and the `#sandbox` notes; this plan makes none and the panel calls no DOM API beyond a focus call through `focusWithRing`.
- REQUIREMENTS.md was not touched: DVEXR-03 and DVEXR-04 are marked by the orchestrator at phase close.

## Self-Check: PASSED
