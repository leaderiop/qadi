---
phase: QD-127-beyond-the-browser
plan: 33
subsystem: devtools-ui
tags: [devtools-ui, trace-chip, effect-devtools, dev-only, mutation, newsroom-example]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plan 32: the #joins condition, Joins { build, causeOf, chip } and the Inspector's joins prop; plan 31: dockText.joins"
provides:
  - "state/TraceChip.ts: the chip's view (action, description, last copy result, the Select trace id fallback) from the record, the joins and the last CopyResult"
  - "the Inspector's trace id as a chip with `Copy for Effect DevTools`, copying through the island's one clipboard write and announcing the result, development only"
  - "examples/effect-ui-newsroom/src/server/EffectDevtools.ts: DevTools.layer() under a development deployment, an empty layer under production, provided by main.ts"
  - "test/EffectDevtoolsTrace.test.ts: effect's own DevToolsServer.run in-process receives a qadi.evaluate span whose traceId is the decision record's"
  - "DVJOIN-01 amended to say the chip copies and identifies the trace, proven to be the same trace"
affects: [127-35, 127-36, 127-37, 127-38]

requirements-completed: [DVJOIN-01]

actuals:
  tokens: 8300
  tasks: 3
  commits: 3

plan_head_before: 6f0bf8c676b0c78def1b26bd79b2b97334025d06
plan_head_after: 3ae828375ac7ec9972700820c50e9dd8bb41a8b6

tech-stack:
  added: []
  patterns:
    - "a join's state module takes the resolved Joins and the entry and answers a view or undefined, so the off build and a record without the field share one absent state"
    - "a layer that must differ by deployment is chosen by reading the deployment the routes already read, and takes the real layer as a parameter so a test connects it to a server of its own"

key-files:
  created:
    - packages/devtools-ui/src/state/TraceChip.ts
    - packages/devtools-ui/test/state/TraceChip.test.ts
    - packages/devtools-ui/test/dock/TraceChip.test.tsx
    - examples/effect-ui-newsroom/src/server/EffectDevtools.ts
    - examples/effect-ui-newsroom/test/EffectDevtoolsTrace.test.ts
  modified:
    - packages/devtools-ui/src/state/InspectorView.ts
    - packages/devtools-ui/src/dock/panels/Inspector.tsx
    - packages/devtools-ui/src/styles/Stylesheet.ts
    - packages/devtools-ui/test/joins/JoinsOff.test.ts
    - packages/devtools-ui/test/support/records.ts
    - stryker.devtools-ui.mjs
    - scripts/check-mutation-files.mjs
    - examples/effect-ui-newsroom/src/server/main.ts
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/test/support/Harness.ts
    - examples/effect-ui-newsroom/README.md
    - .planning/REQUIREMENTS.md
    - AGENTS.md

key-decisions:
  - "The chip's action, description, result and fallback sit in a row directly below the ids and cause lines, and the trace id stays in the ids line as a code element: the ids line's text is pinned by InspectorViews.test.ts and by plan 32's `directly under the ids line` test, and the off join must read exactly as phase 124 did, so no button or hidden span may sit inside it"
  - "A sandbox lane entry has no chip, as it has no cause line: it was decided in the sandbox, never by the app whose DevTools layer sends spans (INV-QD-502)"
  - "One closed Record<CopyResult, row> in TraceChip.ts gives each result its sentence, ink and whether `Select trace id` follows, so a result the clipboard gains is a compile error until it has words"
  - "EffectDevtools.ts takes the deployment from the exported `deploymentOf` rather than restating the NODE_ENV rule, and `effectDevtoolsWith(layer)` takes the DevTools layer as a parameter so the in-process test provides DevTools.layerSocket over its own socket"
  - "Only the Effect UI newsroom is wired, as the plan flags: its server makes the decisions the proof needs; the Next newsroom and the plain page are unchanged"

patterns-established:
  - "the same-trace proof: a real DevToolsServer.run on 127.0.0.1 port 0, the app layer under DevTools.layerSocket, and a poll for a received span of the record's trace id, with a production control that asserts zero connections and zero spans"

duration: about 14 min
completed: 2026-12-13
status: complete

coverage:
  - id: D1
    description: "The Inspector draws the trace id as a development-only chip whose action `Copy for Effect DevTools` copies the full id through the island's one clipboard write and announces Copied, Unavailable or Refused, with Select trace id after the last two"
    requirement: DVJOIN-01
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/dock/TraceChip.test.tsx"
        status: pass
      - kind: unit
        ref: "packages/devtools-ui/test/state/TraceChip.test.ts"
        status: pass
    human_judgment: false
  - id: D2
    description: "A record with no trace id, a lane entry and the off join draw no chip, and under the off join the ids line reads exactly as phase 124 did with no button"
    requirement: DVJOIN-01
    verification:
      - kind: automated_ui
        ref: "packages/devtools-ui/test/joins/JoinsOff.test.ts#the off joins' trace id"
        status: pass
    human_judgment: false
  - id: D3
    description: "The newsroom's development server provides DevTools.layer() and a production one provides nothing; an in-process DevToolsServer receives a qadi.evaluate span whose trace id is the decision record's, and a production deployment sends no span and opens no connection"
    requirement: DVJOIN-01
    verification:
      - kind: integration
        ref: "examples/effect-ui-newsroom/test/EffectDevtoolsTrace.test.ts"
        status: pass
    human_judgment: false
  - id: D4
    description: "No word on screen says the chip opens anything, and DVJOIN-01 reads that the chip copies and identifies the trace"
    requirement: DVJOIN-01
    verification:
      - kind: unit
        ref: "packages/devtools-ui/test/state/TraceChip.test.ts#has words that never claim the chip opens anything"
        status: pass
    human_judgment: false
  - id: D5
    description: "state/TraceChip.ts scores at least 80 in its own Stryker run, so plan 37 holds no join module"
    requirement: DVJOIN-01
    verification:
      - kind: other
        ref: "pnpm exec stryker run stryker.devtools-ui.mjs --mutate packages/devtools-ui/src/state/TraceChip.ts (94.12: 16 killed, 1 survived, 14 static ignored)"
        status: pass
    human_judgment: false
---

# Phase 127 Plan 33: the joins, part three (trace chip) Summary

**A development-only `Copy for Effect DevTools` chip on the Inspector's trace id, effect's DevTools layer in the newsroom's development server, and an in-process `DevToolsServer` test that finds the dock's trace id on a received `qadi.evaluate` span.**

## Performance

- **Duration:** about 14 min
- **Started:** 2026-12-13T05:08:00Z
- **Completed:** 2026-12-13T05:22:00Z
- **Tasks:** 3
- **Files modified:** 18 (5 created, 13 modified)

## Accomplishments

- **The chip.** `state/TraceChip.ts` answers `traceChipOf(joins, entry, lastResult)`: absent when the build has no chip or the record has no trace id, otherwise the full id, the action (`dockText.joins.copyTrace`), its description, the last result's sentence and ink, and `Select trace id` only after `Unavailable` or `Refused`. `Inspector.tsx` paints it: the id in `<code>` in the ids line, the action a `.qd-button` with its description in a visually hidden span named by `aria-describedby` (id minted per mount from the dock's id base) and mirrored in `title`, the result beside it and in the polite region, and the fallback selecting the id's text node and focusing it as `RawJsonPanel` does for JSON. The copy is `copyText(traceId)` from `Clipboard.ts`, from the click handler only.
- **Nothing on the off join.** Under `JoinsOff` and for a record without a trace id the ids line is `evaluation {id} · trace {traceId} · span {spanId}` as text with a `<span>` and no button; `JoinsOff.test.ts` compares it exactly.
- **The newsroom.** `EffectDevtools.ts` is `DevTools.layer()` under a development deployment and `Layer.empty` under production, chosen by the same `deploymentOf` `NODE_ENV` read the devtools routes use; `main.ts` merges it into the served layer.
- **The proof.** `EffectDevtoolsTrace.test.ts` runs effect's `DevToolsServer.run` on a `NodeSocketServer` at `127.0.0.1` port 0, builds the newsroom's layer under `DevTools.layerSocket` over a client socket to it, evaluates the guarded article route as the editor, and finds a received span named `qadi.evaluate` whose `traceId` equals a decision record's `traceId` from the backlog. The production control builds the same layers with `NODE_ENV=production` and asserts zero connections and zero spans. Replacing the development layer with an empty one made the first test fail with `a qadi.evaluate span of trace … did not hold in 10000 ms`, so it is not vacuous.
- **The requirement.** DVJOIN-01 now reads "copies and identifies the decision's trace for Effect DevTools (development only), proven to be the same trace" (flag resolution 5).
- **The floor.** `state/TraceChip.ts` is in the island's `perFileFloor` and `EXPECTED_FLOOR` row (`mutate` already holds `src/state/**`). Its own Stryker run scored 94.12 (16 killed, 1 survived, 14 static mutants ignored); the one survivor, `result === undefined ? undefined : RESULTS[result]` mutated to `RESULTS[result]`, is equivalent at run time because `RESULTS[undefined]` is `undefined`.

## Task Commits

1. **Task 1: the chip end to end (tracer)** - `da339f39f` (feat)
2. **Task 2: every chip state, the off join, the words, the mutation floor** - `61f372ed8` (test)
3. **Task 3: the newsroom's development layer and the same-trace proof** - `3ae828375` (feat)

**Plan metadata:** the docs commit that follows this file (docs: complete plan)

## Files Created/Modified

- `packages/devtools-ui/src/state/TraceChip.ts` - the chip's view and its closed result rows
- `packages/devtools-ui/src/state/InspectorView.ts` - `traceIdOf` and `TRACE_ID_TEST_ID`, which `headerLines` and the chip share
- `packages/devtools-ui/src/dock/panels/Inspector.tsx` - the chip row, the `<code>` trace id and the fallback
- `packages/devtools-ui/src/styles/Stylesheet.ts` - `.qd-insp-trace`
- `packages/devtools-ui/test/{state,dock}/TraceChip.test.ts(x)`, `test/joins/JoinsOff.test.ts`, `test/support/records.ts` - the cases
- `stryker.devtools-ui.mjs`, `scripts/check-mutation-files.mjs` - `TraceChip.ts` in the floor
- `examples/effect-ui-newsroom/src/server/EffectDevtools.ts`, `main.ts`, `app.ts` (exports `deploymentOf`), `test/EffectDevtoolsTrace.test.ts`, `test/support/Harness.ts`, `README.md`
- `.planning/REQUIREMENTS.md` - DVJOIN-01's wording; `AGENTS.md` - §13's Selection API and clipboard sentences

## Decisions Made

See `key-decisions`. The one that shapes later plans: the chip's action sits in a row beside the ids line, not inside it, because two existing pins hold the ids line's text and its direct sibling.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The chip's controls cannot sit inside the ids line**
- **Found during:** Task 1
- **Issue:** the plan draws the chip in the ids line, but `InspectorViews.test.ts` (a pre-phase test, run under the live joins) pins `qadi-inspector-ids`'s text to `evaluation ev-h · trace tr-1 · span sp-1`, and `CauseColumn.test.ts` (plan 32) pins the cause line as the ids line's next sibling. A button and a hidden span inside the line change its text.
- **Fix:** the id stays in the ids line (a `<code>` under the live joins, a `<span>` otherwise), and the action, description, result and fallback are a row after the cause line. No existing expectation changed.
- **Files modified:** `Inspector.tsx`
- **Committed in:** `da339f39f`

**2. [Rule 3 - Blocking] Files the plan did not list**
- **Found during:** Tasks 1 to 3
- **Issue:** a `.qd-insp-trace` rule for the chip row (`Stylesheet.ts`); `traceId`/`spanId` options on the `obligationRecord` fixture so an orphan with a trace can be built (`test/support/records.ts`); `deploymentOf` exported from `app.ts` so `EffectDevtools.ts` reads the rule the routes read instead of restating it; and an `extra` layer parameter on `makeHarness` so the proof builds the app under `DevTools.layerSocket` with the example's own handler, cookies and backlog reader.
- **Fix:** each is additive (one rule, two optional fields, one `export`, a defaulted parameter) and changes no existing behaviour.
- **Committed in:** `da339f39f`, `61f372ed8`, `3ae828375`

**3. [Rule 2 - Missing critical] AGENTS.md §13 named two Selection API calls and two clipboard users**
- **Found during:** Task 1
- **Issue:** the chip adds a third `getSelection()?.selectAllChildren` call (`Inspector.tsx`) and a third caller of `copyText`, and §13 states both exactly.
- **Fix:** the two sentences now name the Inspector's call and the chip's copy (BEH-QD-1073).
- **Files modified:** `AGENTS.md`
- **Committed in:** `da339f39f`

---

**Total deviations:** 3 (2 blocking, 1 missing critical)
**Impact on plan:** none on scope; every row of UI-SPEC's chip table is built. The visible difference is the action's position (a row below the ids and cause lines, not inline).

## Authentication Gates

None.

## Issues Encountered

- The acceptance line `git grep -n -e "navigator.clipboard" -- packages/devtools-ui/src` prints nothing, not `Clipboard.ts`: that file reads `globalThis.navigator?.clipboard`, which the pattern does not match. The criterion's intent holds: `git grep -n -E "navigator|writeText" -- packages/devtools-ui/src` shows only `Clipboard.ts` touching the clipboard (the other `navigator` read is `Mount.ts`'s platform sniff).

## Owner-approved expectation changes and test updates

None. No existing expectation changed; the chip is placed so the pre-phase and plan 32 pins hold as written.

## Known Stubs

None.

## Threat Flags

None. The tracer boundary (T-127-117) is the plan's own: the layer is empty under production and the no-span case pins it; the chip's words say copy and identify (T-127-118) and a test refuses `open` outside the copied sentence's own instruction.

## Carry-notes acted on

- "Plan 33: read Joins.chip from sessions.joins; it also edits JoinsOff.test.ts": the Inspector reads `joins.chip` from the `joins` prop the shell passes from `sessions.joins`, and `JoinsOff.test.ts` gained the plain ids line case.
- "Any plan that changes a published signature: run pnpm test:tstyche": no published signature changed; `pnpm test:tstyche` (both passes, 114 files) exits 0 anyway.
- "Phase review: the newsroom's main.ts gives its server no host": judged and left. `main.ts` still binds every interface, and the example's Playwright config, README and `qadi devtools` spec all address `http://localhost:3221`; binding `127.0.0.1` is the cleaner shape but its e2e could not be run here (port 3221 may be held by another worktree), so it is for the phase's regression plan to do with that suite, not a change made untested.

## Verification

- `pnpm vitest run --project devtools-ui --maxWorkers=6`: 168 files, 2,271 tests pass; the example's suite (`vitest run`, 18 files, 96 tests) passes and `pnpm --filter @qadi/example-effect-ui typecheck` exits 0; the server bundle builds (`vite build --ssr src/server/main.ts` to a scratch directory) and holds the DevTools layer.
- `pnpm typecheck` exit 0; `pnpm test:tstyche` (both passes, 114 files, 648 tests) exit 0; `pnpm circular` clean; `node scripts/check-house-style.mjs` clean; `pnpm spec:gates` (`node scripts/check-dod-table.mjs`, gate 11) clean.
- Gate 14 (`node scripts/check-package-install.mjs`) exit 0: 12 packages pack, resolve and authorize, including the joins check and the on-demand runs.
- Stryker, `stryker.devtools-ui.mjs` over `state/TraceChip.ts` alone: 94.12.
- `node scripts/check-mutation-files.mjs` reads the on-disk report, which is this one file, so it still lists every other file's absence as it did before this plan; the full `stryker.devtools-ui.mjs` run is the close-out's.
- Not run: the example's Playwright suite (ports), and a live `pnpm dev` with Effect DevTools open, which the README paragraph describes; `main.ts`'s wiring is proven at the layer level (the same `effectDevtoolsWith` under `toWebHandler`) and by type and bundle, not by a served request.

## Next Phase Readiness

- The joins are complete in the island: plan 37 holds no join module (`JoinsLive.ts` 100, `TraceChip.ts` 94.12, `CauseView.ts` 100).
- Plan 35 (records): BEH-QD-1073's "Tests" paragraph still says the chip's tests are planned, and the chip's row sits below the ids and cause lines, not inside the ids line; ROADMAP.md's phase-127 success criterion 5 still says "opens the same trace" and should read as DVJOIN-01 now does; AGENTS.md §13b still needs the `#joins` condition and the `joins/` import row (plan 32's note).
- Plan 36: the example's README has the Effect DevTools paragraph; the changeset need not name anything of the chip's, since `TraceChip.ts` is package-private.

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-13*

## Self-Check: PASSED

- Created files exist: `TraceChip.ts`, both `TraceChip.test` files, `EffectDevtools.ts`, `EffectDevtoolsTrace.test.ts`.
- Commits exist: `da339f39f`, `61f372ed8`, `3ae828375`.
