---
phase: QD-124-explaining
plan: 28
subsystem: devtools-ui
tags: [devtools, time-travel, effect-ui, e2e, spec, docs, changeset]
requires:
  - phase: QD-124-explaining
    provides: "devtoolsTimeTravel, DevtoolsTimeTravel (plan 21) and the dock's page pause (plan 22)"
provides:
  - "the Effect UI newsroom's development build records and pauses its page, with the dock in a root of its own"
  - "e2e/dev/page-pause.spec.ts: pause at a row before a publish, zero page requests while paused, Resume restores the live page"
  - "a production spec asserting no Pause page here control and no page paused strip item"
  - "behaviour 38's BEH-QD-991 and BEH-QD-992, INV-QD-489, their traceability rows and the screens line, as built"
  - "README and website sections, an upgrade paragraph and .changeset/devtools-ui-time-travel.md (minor)"
affects: [124-27]
actuals:
  tokens: 26000
  tasks: 3
  commits: 3
tech-stack:
  added: []
  patterns: ["a development-only pause host: the dock mounted in a second Effect UI root that registers nothing with Controllables and logs to MessageLog.noop"]
key-files:
  created:
    - examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts
    - .changeset/devtools-ui-time-travel.md
  modified:
    - examples/effect-ui-newsroom/src/client/main.ts
    - examples/effect-ui-newsroom/src/ui/Devtools.ts
    - examples/effect-ui-newsroom/e2e/devtools.spec.ts
    - examples/effect-ui-newsroom/README.md
    - spec/behaviors/38-devtools-explaining.md
    - spec/invariants.md
    - spec/traceability.md
    - spec/devtools-spec/02-screens.md
    - packages/devtools-ui/README.md
    - apps/website/src/content/docs/docs/packages/devtools-ui.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
key-decisions:
  - "The newsroom's development dock moves out of the app root into a root of its own (DevtoolsApart, a container beside #app), because pausing hides the paused root's container and a dock inside it vanishes; the in-app Devtools host stays a bare div so adoption is unchanged, and production keeps the in-app on-demand dock"
  - "The dock's root gets Controllables as a no-op registry and MessageLog.noop, so it is never paused and its entries never number the app's log position (page.latest() is the newest entry of the shared log)"
  - "The spec states the built type Layer.Layer<never> for devtoolsTimeTravel in both resolutions, with the contravariance reason (decided autonomously by the orchestrator, carried from plan 21)"
  - "A row 'recorded before the publish' is made deterministic by a guarded GET the server records while the page shows the draft; the dock stamps it live with the page's position then, whereas backlog rows all take the stamp of the dock's first hold"
requirements-completed: []
duration: 62min
completed: 2026-12-08
status: complete
commits: 3
plan_head_before: 93726ea49a7cc28e5e77f8acd425fa43dab198ad
plan_head_after: 2c479a82553b1fba58d3be5fe7d437ae1126cb93
---

# Phase 124 Plan 28: The page pause on a real host, as built Summary

**The Effect UI newsroom's development build now pauses its page from the dock (the dock sits in a root the pause does not hide), a Playwright spec proves a paused page paints the draft, sends no request when clicked, and resumes to the publish, and BEH-QD-991/992, INV-QD-489, the README, website page, upgrade section and a minor changeset state it as built.**

`requirements-completed` is empty by owner rule: DVEXP-06 is marked by the orchestrator at phase close.

## Accomplishments

- `main.ts`: under `import.meta.env.DEV` the program provides `MessageLog.fanout([Layer.succeed(MessageLog.MessageLog, log), devtoolsTimeTravel()])`, so the e2e handle's `log` still receives every entry; any other build keeps `Effect.provideService(MessageLog.MessageLog, log)`. The e2e and production bundles hold no `timeTravel.pauseAt` (grep over `dist-e2e/client/assets`: none; the dev bundle has it).
- `ui/Devtools.ts` gains `DevtoolsApart` and `holdDevtoolsArgs(args, { apart })`. In development `main.ts` mounts it in a second Effect UI root (a `div` appended to `body`), under a no-op `Controllables` and `MessageLog.noop`; the in-app `Devtools` host stays a bare `div` (`data-testid="devtools-host"`, so the production specs and server markup are unchanged).
- `e2e/dev/page-pause.spec.ts`: editor opens the dock on the politics draft; a guarded `GET` makes the server record a decision while the page shows `draft` (the dock stamps it live); the editor publishes (`meta` reads `published`); selecting that row and pressing `Pause page here` paints `draft` again, the strip shows `page paused at HH:MM:SS.mmm`, the lens toggle is `aria-disabled`; real-mouse clicks on the painted publish area and article send zero page requests (the dock's own `/__decisions`, `/__remedies`, ... reads are excluded, `/__decide` is counted as the page's); `Resume page` restores `published` and announces `Page resumed.`.
- `e2e/devtools.spec.ts` (production build): the editor's dock, with a row selected so the Inspector actions row is drawn, has no `Pause page here`, no `Resume page` and no `page paused` text.
- Spec: BEH-QD-991 (compiled `MessageLog.fanout` fence, `Layer.Layer<never>` and why, the dock-in-its-own-root rule, tests incl. gate 14 check 3g and the newsroom e2e), BEH-QD-992 (stamps, one pause at a time, four resume triggers, strip, lens gate, announcements; `ts` fence with a one-line reason), INV-QD-489 (sources and enforcement), traceability rows for all three, the intro exception sentence removed from file 38, and one sentence in `02-screens.md`. Revisions: file 38 to 1.3, invariants 1.290, traceability 1.471.
- Docs: "Pausing an Effect UI page" section (README and website, one compiled fence each), an optional subsection at the end of the 0.13 dock upgrade section, the newsroom README bullet, and `.changeset/devtools-ui-time-travel.md` (`@qadi/devtools-ui`: minor).

## Tasks

| Task | Commit | Notes |
| ---- | ------ | ----- |
| 1 tracer: pause the newsroom's page before a publish, Resume restores it | 02b2f0d85 | main.ts, Devtools.ts, both specs |
| 2 behaviour 38, invariant, traceability, screens | 9d764666a | spec only |
| 3 README, website, upgrade, changeset, newsroom README | 2c479a825 | docs only |

## Verification

- `cd examples/effect-ui-newsroom && pnpm typecheck && pnpm test` (85 passed) and `pnpm build:e2e && pnpm build:dev && pnpm exec playwright test`: 37 passed (production and development projects, run twice, the second after the final edit).
- `node ../../scripts/check-bundle-sentinel.mjs dist-e2e/client`: renderer only behind a dynamic import.
- `pnpm build`, `pnpm spec:examples` (161 blocks), `pnpm spec:website-examples` (134), `bash spec/scripts/verify-traceability.sh --strict` (21 pass), `node scripts/spec-revise.mjs --check`, `pnpm spec:claims`, `pnpm spec:gates`, `pnpm website`, `pnpm exec changeset status`, `node scripts/check-house-style.mjs` and `oxlint` over the example: green.
- Acceptance: `grep -n "devtoolsTimeTravel()" main.ts` prints one line (inside the `import.meta.env.DEV` branch); `Pause page here` appears twice in `e2e/devtools.spec.ts`; `devtoolsTimeTravel` appears in file 38 five times; `page-pause.spec.ts` is in three traceability rows; `page pause` is in `02-screens.md`; `minor` is in the changeset.

## Chromium look at the earlier plans' visual items

Measured in a throwaway Playwright spec against the development build (deleted; screenshots in `/private/tmp/claude-502/s/148556760093/scratchpad/p124/shots28/`). Checked:

- Sub-view tablist (124-15): 4 tabs, 32 px tall, a 2 px accent underline on the selected one, `display: flex`.
- Raw JSON (124-15): `pre-wrap` with `overflow-wrap: anywhere`, no horizontal scroll (`scrollWidth` = `clientWidth` at 1280), 126 px tall for a one-line record. `Select JSON` selects the block across the shadow root (`window.getSelection()` is 747 characters, not collapsed) and focuses it.
- Trace (124-17): row 28 px, bar 8 px (evaluate bar `rgb(112,120,135)`), the bar column `display: none` at a 280 px dock, no horizontal overflow at 320 px and 280 px.
- Why not (124-16) at 320 px: no horizontal overflow (`scrollWidth` 320). 
- Log (124-19) at 720 px: nine columns present, policy cell `text-overflow: ellipsis; white-space: nowrap; overflow: hidden`, 57 px wide; the `A` and `B` tags appear in the Log after Mark and Compare.
- Changes (124-20): the empty card's `margin-top` is 48 px at a viewport 800 px tall and 0 px at 500 px.

Not checked, and still open: the dashed in-flight bar, the arrow heads and the 96 px-lane scroller of the sequence view (the recorded denial has no port call, so the sequence view drew no arrow and no in-flight bar); the closest line at 280 px with a long label (the newsroom's gates are headless, so the lens cannot pick one; the plain-page example is the place); the Why not focus ring on programmatic headings (a script `.focus()` does not match `:focus-visible`, the dock's own `data-programmatic-focus` hand-off is what draws it) and the calibration card; the Changes view's two-column region at 560 px and its tint contrast (the A/B pair I could mark compared to zero changes, so no diff card was drawn). Plan 27's ui-review should take these.

## Owner-approved expectation changes

None. No existing expectation was changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The dock vanished on the first pause**
- **Found during:** Task 1 (carry note from 124-22)
- **Issue:** the newsroom mounts the dock with an element `onMount` inside the app root; `pauseAt` pauses every root registered with `Controllables` and Effect UI hides a paused root's container, so the dock would disappear.
- **Fix:** `DevtoolsApart` in a second root (own container, no-op `Controllables`, `MessageLog.noop`); the in-app `Devtools` host stays bare under development.
- **Files modified:** `examples/effect-ui-newsroom/src/ui/Devtools.ts`, `src/client/main.ts`
- **Commit:** 02b2f0d85

### Plan-directed choices inside the plan's latitude

- The spec drives the pause from a row the server records live (a guarded `GET`), because the dock stamps every backlog row at its first hold, which may precede the page's content.
- `examples/effect-ui-newsroom/README.md` also states the dock-in-its-own-root arrangement.

**Total deviations:** 1 auto-fixed (Rule 1). **Impact:** the development dock is no longer a child of the app's DOM; production is unchanged.

## Known Stubs

None.

## Notes for later plans

- Plan 27: the surface files are unchanged (no public name added); the HostKinds pin was settled by approval H before this plan.
- The e2e `page-pause.spec.ts` publishes the politics draft on the development server and relies on running after `explaining.spec.ts` and `guards.spec.ts` (name order, one worker).
- Port 3221 and 3222 were held by two orphaned servers from one of my own timed-out Playwright runs; I stopped those two (pids I had started, cwd in this example) and no server of mine remains.

## Threat Flags

None. T-124-48 is mitigated by the zero-request assertion, and T-124-49 by the DEV-only layer, the empty `#timeTravel` resolution and the production absence spec.

## Self-Check: PASSED

`page-pause.spec.ts` and `devtools-ui-time-travel.md` exist; commits 02b2f0d85, 9d764666a and 2c479a825 are ancestors of HEAD; every `<acceptance_criteria>` command above prints what the plan names.
