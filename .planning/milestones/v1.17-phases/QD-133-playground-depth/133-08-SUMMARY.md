---
phase: QD-133-playground-depth
plan: 08
subsystem: playground
tags: [diff, baseline, trace-diff, tab-controller, aria-disabled, worker-lifecycle]
requires:
  - phase: QD-133-playground-depth
    provides: "plan 04: the worker's diff session (pin, compare, clear) and its Pinned, Cleared, NoBaseline, Diffed, Refused, Failed outcomes; plan 05: the TabController contract, setStatus and the per-kind request lifecycle; plan 07: the Who can controller pattern and markRefused for a tab's refusal"
provides:
  - "diff.js: diffController, the Diff tab's Pin, Clear, baseline line, callout and difference rows"
  - "view.js: differenceView (a closed table over core's eight kinds), diffView, diffRunningView, NO_BASELINE_STATUS, baselineLineView (seven line states)"
  - "playground.astro: the Diff panel (#pin-baseline, #clear-baseline, #baseline-line, #diff-status, #callout, #diff-rows) and its styles"
  - "page.js: the baseline lane, lastRun, and the lost-baseline hook in stopWorker"
affects: [133-09, 133-10]

requirements-completed: [PLAY-07]

actuals:
  tokens: 21000
  tasks: 3
  commits: 3
plan_head_before: 761f90790f0b618590709d97236822ed915da28e
plan_head_after: e983877c0bc3782ed42b34717fc36dec750cbe30

tech-stack:
  added: []
  patterns:
    - "Pin and Clear travel on their own request lane (diff-baseline) that the page maps to the worker's diff kind at post time, so a compare never supersedes a pin and a pin never supersedes a compare"
    - "stopWorker is the one place the baseline is lost: the worker held the slot, so dropping the worker tells the Diff controller, whatever the cause (stop, crash, load timeout, defect)"
    - "A baseline line that says what Pin would do follows the latest Result run; one that says what happened to a baseline (pinned, cleared, lost, evaluator) stays until the visitor acts"
    - "A difference's sentence comes from a table typed as a mapped type over Difference[kind], so a kind the engine gains fails astro check"

key-files:
  created:
    - apps/website/src/playground/diff.js
    - apps/website/e2e/diff.spec.ts
  modified:
    - apps/website/src/pages/playground.astro
    - apps/website/src/playground/view.js
    - apps/website/src/playground/page.js
    - apps/website/test/workbench-view.test.ts
    - apps/website/e2e/tabs.spec.ts

key-decisions:
  - "Pin re-posts the four strings of the last decided Result run, not the current fields, so the baseline is the run the visitor saw even if a field was edited since; the worker re-decides them"
  - "Pin and Clear are requests on a lane of their own, not of the tab's kind: a compare is superseded only by a later compare"
  - "After a Pin or a Clear the Diff status block is emptied (or shows No baseline) rather than comparing at once: nothing has been compared with the new baseline yet"
  - "A pin reply that is Refused or Failed writes the not-decided sentence with that word and the worker keeps its earlier baseline"
  - "A pin that never got an answer (stopped, crashed, not loaded) writes 132's sentence for that state in the baseline line, unless the baseline was lost, which is the better thing to say"

patterns-established:
  - "A controller that owns two kinds of request (a compare and a baseline write) lets the page route the second by lane and call hooks on the controller, instead of widening TabController"

coverage:
  - id: D1
    description: "A visitor pins a decided run, denies the subject, runs, and reads core's differences: the count line, the Flipped at callout (path `$`) and every row equal diffTraces row for row in Node (count, order, tracePathKey paths, tags and sentences), all computed in the worker"
    requirement: PLAY-07
    verification:
      - kind: e2e
        ref: "apps/website/e2e/diff.spec.ts (pin a decided run, deny the subject, run; 2 projects)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Each of core's eight difference kinds and the six baseline sentences (plus the evaluator sentence) read exactly the UI-SPEC's words, with an absent reason, an undefined field list, an empty list and a null label kept distinct, singular and plural counts, and labels, fields and obligation ids cut at 60"
    requirement: PLAY-07
    verification:
      - kind: unit
        ref: "apps/website/test/workbench-view.test.ts (115 cases in the file, 25 new)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every baseline state in the browser: no run, refused last run, none yet, pinned (focus stays on Pin), No difference, cleared (no compare posted), a preset choice keeps the baseline, a stop and a crash lose it with the lost sentence, a reload starts empty, a refused current run shows 132's sentence with no rows, a 70-character label is cut to 60"
    requirement: PLAY-07
    verification:
      - kind: e2e
        ref: "apps/website/e2e/diff.spec.ts (every baseline state says why, and the controls stay focusable; 11 tests x 2 projects)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Pin and Clear never carry the disabled attribute and never change their label; both are aria-disabled with a dashed border while they cannot act, and stay focusable with the reason in #baseline-line"
    requirement: PLAY-07
    verification:
      - kind: e2e
        ref: "apps/website/e2e/diff.spec.ts (expectButtonsIntact at every state)"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 08: The Diff tab Summary

**The Diff tab: pin a decided run as the baseline in the worker's one slot, change an input, run, and read core's `diffTraces` row by row with `flippedAt` called out first; every baseline state, including the baseline lost when the evaluator restarted, says why in the visitor's words, and the rows are pinned equal to Node's `diffTraces`.**

## Performance

- **Duration:** about 12 min (03:58Z to 04:09Z)
- **Tasks:** 3 of 3 (one tracer, two auto; Task 2 was TDD-flagged)
- **Files:** 2 created, 5 modified (7 changed in the plan's three commits)
- **Tests:** `pnpm --filter @qadi/website test` 10 files, 268 passed; `workbench-view.test.ts` 115 passed; full e2e `pnpm --filter @qadi/website e2e` 323 passed over both projects in 2.9 min; `diff.spec.ts` 24 passed (12 in each project)

## What the tab does

`#panel-diff` is the purpose sentence, a `.actions` group with `#pin-baseline` and `#clear-baseline` (outline buttons, `aria-disabled`, `aria-describedby="baseline-line"`, `flex: 1 1 11rem` so they wrap one per row on a narrow screen), `p#baseline-line[role=status]`, `#diff-status`, a hidden `.callout` (the `Flipped at` label and the sentence with the path in `<code>`), and a Void `.panel` holding `ol#diff-rows` (`tabindex=0`, `role=region`, `aria-label="Differences"`, 480px cap, hidden while it has no rows).

`diffController` posts `{ kind: "diff", input: { mode: "compare", fields } }` only while it believes a baseline exists, and otherwise answers `undefined`, which the page turns into the No baseline state without posting. `show` writes `diffView`'s status, callout and rows with `createElement` and `textContent`: line one is `<code>` path, the tag and ` · "label"` for a verdict change; line two the sentence; `Before:` and `Now:` mono lines. Nothing in `diff.js` or `page.js` compares traces or imports core or effect.

## The baseline state machine as built

State is three small facts in two places. `diff.js` holds `hasBaseline`, a `generation` counter (bumped by every pin, clear and loss, so the tab's inputs key changes with its baseline) and the line's current state. `page.js` holds `lastRun` (the four strings the newest Result run sent and how it ended: Allow, Deny, Refused, Failed, Stopped, Crashed or Not loaded) and `sentRun` (the newest Result request, so a reply can be matched to its strings).

| Event | Baseline flag | `#baseline-line` | `#diff-status` | Pin / Clear `aria-disabled` |
|-------|---------------|------------------|----------------|-----------------------------|
| Page load, no run | none | There is no decided run to pin yet. | empty | true / true |
| Result run decided | none | No baseline yet. | unchanged | false / true |
| Result run Refused, Failed, Stopped, Crashed, Not loaded | none | Only a decided run can be a baseline. The last run was {Word}... | unchanged | true / true |
| Pin pressed while not pinnable | none | the reason above (no request) | unchanged | unchanged |
| Pin reply `Pinned` | set | Baseline pinned: {Allow or Deny}. ... | emptied, callout and rows hidden | false / false |
| Pin reply `Refused` or `Failed` | unchanged (worker keeps the old slot) | Only a decided run ... {Refused or Failed} | unchanged | unchanged |
| Run on the Diff tab with a baseline | set | unchanged | Comparing... then the count line, callout, rows | unchanged |
| Run on the Diff tab with none | none | unchanged | No baseline is pinned ... (nothing posted) | unchanged |
| Clear reply `Cleared` | cleared | Baseline cleared. | No baseline state | false / true |
| `stopWorker` (stop, crash, load timeout, defect) with a baseline | cleared | The baseline was lost when the evaluator restarted. Pin a run again. | No baseline state, then any outstanding compare shows its own Stopped or Crashed | unchanged / true |
| Reload | none | as page load | empty | true / true |

A line that says what Pin would do (none yet, no run, not decided) follows the latest Result run; a line that says what happened to a baseline (pinned, cleared, lost, an evaluator state) stays until the visitor acts or a later event replaces it.

## Rows the tracer e2e compared

Preset 1 (editor reads title, subject `u1` with role `editor` and `doc:read`) is run, pinned, then the subject becomes `{ id: "u1", roles: [], permissions: [], attributes: {} }` and the page runs again. In Node, `traceOf` (the same `decide` core makes, no playground code) gives both traces; `diffTraces(before, after)` gives the rows, `flippedAt(before, after)` the flip. The page's count line equals `{n} differences from the baseline.`, the callout path equals `tracePathKey(flipped.path)` and is `$`, the callout text names the node and `allowed before, denied now`, and every row (path, tag, line one, sentence, mono lines) equals `differenceView` of the generic projection of core's own `TraceDifference` values, in core's order. The first row is `Verdict: allowed before, denied now.` A second test pins preset 1, chooses preset 2 and compares against Node's `diffTraces(preset 1, preset 2)`.

## Commands

- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints. `pnpm --filter @qadi/website exec tsc --noEmit -p .`: exit 0 (run last, after the final commit).
- `pnpm --filter @qadi/website build`, then `playwright test e2e/diff.spec.ts` (2 passed after Task 1, 24 after Task 3); `e2e/tabs.spec.ts e2e/states.spec.ts e2e/layout.spec.ts`: 102 passed after Task 1.
- `vitest run test/workbench-view.test.ts`: 115 passed; `pnpm --filter @qadi/website test`: 268 passed.
- `pnpm --filter @qadi/website e2e`: 323 passed over `chromium` and `chromium-editor`.
- `pnpm exec oxlint apps/website/src/playground apps/website/e2e apps/website/test`: no output.
- `node scripts/check-website-claims.mjs`: all gates pass; `[playground-budget] initial 14486 B, editor 97482 B, worker 69321 B, total 181289 B of 200,000 B gzip` (plan 07: 179,467 B; the initial chunk grew by the Diff controller and view). `[effect-isolation]` and `[editor-isolation]` pass.
- Acceptance greps: the five Diff ids in `playground.astro` 5; `diffTraces(|flippedAt(|tracePathKey(|from "@qadi|from "effect` in `diff.js` and `page.js` 0 and 0; `export const differenceView` 1; `^import ` in `view.js` 0; the eight kind names in `workbench-view.test.ts` 27; `no fields` 4; `(no reason)` 3; the lost sentence in `diff.spec.ts` 1; `aria-disabled` in `diff.spec.ts` 12; `disabled = true|setAttribute("disabled"` in `diff.js` 0.

## Task Commits

1. **Task 1 (tracer): the Diff tab compares a pinned baseline with the current run in the worker** - `26cbdc8e` (feat)
2. **Task 2: every difference kind and baseline sentence is pinned** - `e906e3fd` (test)
3. **Task 3: baseline states, the lost baseline and focus are pinned** - `e983877c` (test)

The tracer gate passed: its `<verify>` was re-run end to end (build, `diff.spec.ts`, the suite and typecheck) before Task 2 started.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A 133-07 spec title said Diff had no controller**
- **Found during:** Task 1
- **Issue:** `tabs.spec.ts` "a tab with no controller yet and a hidden tab post nothing" selects Diff. Diff now has a controller, so the title was stale; the assertion (nothing posted) still holds, because with no baseline the controller answers `undefined` and the page posts nothing.
- **Fix:** renamed to "the Diff tab with no baseline, and a hidden tab, post nothing"; the click stays, since it now pins the no-baseline-posts-nothing rule.
- **Files modified:** `apps/website/e2e/tabs.spec.ts` (not in the plan's file list)
- **Commit:** `26cbdc8e`

### Plan-text adjustments

- **Pin and Clear have a request lane of their own.** The plan says they "post `kind: "diff"` with their own ids" and a compare is "superseded only by a later compare". The page tracks outstanding requests per kind, so a pin and a compare of one kind would supersede each other. They travel as lane `diff-baseline` and `post` maps that lane to the wire kind `diff`; `route` and `lifecycle` send the lane to `diff.showBaseline` and `diff.showBaselineLifecycle`. The wire contract is unchanged (`worker.spec.ts` still passes).
- **`hasBaseline` lives in `diff.js`, not `page.js`.** The plan's artifact list puts `lastDecided`, `lastResultWord` and `hasBaseline` in `page.js`. `page.js` holds `lastRun` (the strings and the word together, replacing the first two) and `sentRun`; the controller owns `hasBaseline` and the generation counter, as plans 06 and 07 keep controller state. `stopWorker` calls `diff.baselineLost()`.
- **Seven baseline line states, not six.** The six UI-SPEC sentences are `NoneYet`, `NoDecidedRun`, `NotDecided`, `Pinned`, `Cleared`, `Lost`; a seventh, `Evaluator`, writes 132's sentence into the line when a pin or clear request ends in Stopped, Crashed or Not loaded and the baseline was not lost (a loss says the better thing). It reuses `lifecycleView`'s sentences, so no copy is invented.
- **Pin and Clear are emptied after acting.** The UI-SPEC does not say what `#diff-status` shows right after a Pin. The block is emptied (and the callout and rows hidden), since showing the No baseline sentence would be false and a comparison has not run; the next Run or a tab reselect (the inputs key includes the baseline generation) compares.
- **Task 2 had no RED run.** The view functions landed in Task 1 with the tracer; Task 2 added their cases and they passed first time (25 new cases), so there was no separate failing commit. `view.js` needed no fix.
- **e2e stop and crash use a Worker wrapper, not a stub worker.** To lose a baseline the real worker must first pin it, so the spec wraps `Worker.prototype.postMessage` (record the kind, or drop a message so the worker never answers, or dispatch an `error` event). The page's stop, crash and load-timeout paths are the same functions a real fault reaches; `tabs.spec.ts` keeps covering the real throw.
- **Run rules.** Commits end with `Co-Authored-By: Claude Opus 5.5`; the ledger is `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-133-08`; `.planning/config.json` and `.planning/state.json` were left uncommitted; `PLAY-06` to `PLAY-10` stay open in `REQUIREMENTS.md` for the orchestrator.

**Total deviations:** 1 auto-fixed (bug), 6 plan-text adjustments. **Impact:** none on scope; one file outside the plan's list (`tabs.spec.ts`, a title).

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-133-24: rows, callout and baseline line are written with `createElement` and `textContent`; the sink scan passes over `diff.js`, `view.js` and `page.js`, and the e2e cuts a 70-character label to 60 in its row. T-133-25: `stopWorker` is the single point that clears the page's baseline flag, and e2e covers both a stop (3 s cap with a held worker) and a crash, each writing the lost sentence and showing the No baseline state on the next Run. T-133-26 is accepted as planned: the list scrolls inside its 480px focusable region (plan 09 owns the 320px backstop).

## Issues Encountered

None.

## Next Phase Readiness

Ready for plan 09. Every tab now has a controller, so the backstop checks (320px overflow, the hostile vectors on every tab) can iterate all five panels. `#diff-rows` is a focusable 480px region like `#who-list`.

## Self-Check: PASSED

- Created files exist: `apps/website/src/playground/diff.js`, `apps/website/e2e/diff.spec.ts`; commits `26cbdc8e`, `e906e3fd` and `e983877c` are on `website`.
