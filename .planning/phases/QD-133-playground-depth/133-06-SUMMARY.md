---
phase: QD-133-playground-depth
plan: 06
subsystem: playground
tags: [assertions, tab-controller, row-cards, presets-gate, worker-request]
requires:
  - phase: QD-133-playground-depth
    provides: "plan 05: the TabController contract, mountTabs, setStatus, the #marks template, the per-kind request lifecycle; plan 04: the worker's assertions request and limits.js"
provides:
  - "assertions.js: assertionsController, the Assertions tab's rows, Add row, Remove row, request and per-row marks"
  - "view.js: assertionsView, assertionsEmptyView, assertionsRunningView"
  - "playground.astro: the Assertions panel markup and the row-card styles"
  - "playground-presets.json: 2 to 4 assertions rows per preset, each { subject, expect, mark }"
  - "[presets] checks every shipped row against the engine, with 19 new planted cases and 2 loader cases"
affects: [133-07, 133-08, 133-09, 133-10]

requirements-completed: [PLAY-06]

actuals:
  tokens: 18500
  tasks: 3
  commits: 3
plan_head_before: 7acbb926289647c3e4dfa5b489fd74e7f6a37fe3
plan_head_after: c7b4fc7119b5af892e354f2c37a1919be63dca5d

tech-stack:
  added: []
  patterns:
    - "A controller whose tab can have nothing to ask returns undefined from request(); the page then calls show(undefined) and the controller writes its empty state"
    - "An answer is read against the rows and expectations the request held (a snapshot taken in request()), so an edit or a Remove row between request and reply never marks the wrong card"
    - "Row cards are built with createElement and styled in the global style block, because Astro's scope attribute reaches only static markup; the status block's .line, .word, .sentence and .mono rules are shared with .row-result through :is(.status, .row-result)"

key-files:
  created:
    - apps/website/src/playground/assertions.js
    - apps/website/e2e/assertions.spec.ts
  modified:
    - apps/website/src/pages/playground.astro
    - apps/website/src/playground/view.js
    - apps/website/src/playground/page.js
    - apps/website/src/playground/tabs.js
    - apps/website/src/data/playground-presets.json
    - scripts/lib/website-presets.mjs
    - scripts/check-website-claims.mjs
    - apps/website/test/workbench-view.test.ts
    - apps/website/e2e/tabs.spec.ts

key-decisions:
  - "Row 2 of the tracer e2e expects Deny, not the plan's default Allow: the anonymous subject is denied, so only an expected Deny gives the plan's `Matches` and the count line '1 of 2 rows match. 1 differs.'"
  - "The page loads on the first preset's rows, not on an empty list: a preset's rows replace on choice, so the loaded preset must show its own too"
  - "A whole-request Refused on `rows` (unreachable from the page, which caps at 20) writes the status block and marks no field; policy, resource and action refusals go through the page's markRefused"
  - "A state that made no answer (stopped, crashed, not loaded) clears every row's mark, as SQL hides its panels; Loading and Running keep the last marks"
  - "Adding the first row clears the empty sentence and removing the last restores it, so the status block never says 'No rows yet' beside a row"

patterns-established:
  - "A tab controller that can carry state of its own exports an extended object (setRows) and page.js calls it from fillPreset"

coverage:
  - id: D1
    description: "A visitor adds rows (Add row copies the Subject and expects Allow), runs them, and each row is marked Matches or Differs from core's decision, equal to Node, with the count line"
    requirement: PLAY-06
    verification:
      - kind: e2e
        ref: "apps/website/e2e/assertions.spec.ts (rows run against the policy and each is marked from core's decision, equal to Node; 2 projects)"
        status: pass
      - kind: unit
        ref: "apps/website/test/workbench-view.test.ts (assertionsView counts, rows and whole requests; 65 cases in the file)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Counts and plurals, entry order, identical rows, the 20-row cap sentence, Remove row focus and renumbering, an emptied subject as that row's Refused, Failed rows that say they are not a Deny, a whole-request Refused marking the field, Control+Enter, and Add and Remove enabled while Running"
    requirement: PLAY-06
    verification:
      - kind: e2e
        ref: "apps/website/e2e/assertions.spec.ts (13 tests in each of 2 projects)"
        status: pass
    human_judgment: false
  - id: D3
    description: "No Differs, Refused or Failed row uses the Deny colour for its word or mark"
    requirement: PLAY-06
    verification:
      - kind: e2e
        ref: "apps/website/e2e/assertions.spec.ts (expectNoDenyColor on Differs, Refused and Failed rows)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Every preset carries 2 to 4 rows with stored marks; [presets] runs every row in Node and fails on a disagreeing mark, a refused or failed row, a wrong count, a missing or extra Differs row, each with a planted case"
    requirement: PLAY-06
    verification:
      - kind: gate
        ref: "scripts/check-website-claims.mjs [presets] with 19 planted rows cases and 2 loader cases (49 cases pass)"
        status: pass
    human_judgment: false

duration: 21min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 06: The Assertions tab Summary

**The Assertions tab: rows of subject and expected decision run together against the current policy, resource and action, each marked Matches, Differs, Refused or Failed from core's own decision (never a Deny, never red), seeded by every preset and checked by `[presets]` against the engine.**

## Performance

- **Duration:** about 21 min (03:02Z to 03:23Z)
- **Tasks:** 3 of 3 (one tracer, one TDD-flagged auto, one TDD-flagged auto)
- **Files:** 2 created, 9 modified
- **Tests:** `pnpm --filter @qadi/website e2e` 269 passed over both projects; `vitest` 202 + 16 new view cases (workbench-view 65); `node scripts/check-website-claims.mjs` rc 0

## What the tab does

The panel is a purpose sentence, `Add row`, `#rows-note`, `#assertions-status` and `ol#rows`. A row card is a `fieldset.row-card` (legend `Row N`) holding a plain textarea (`Subject (JSON)`, rows 5), a select (`Expected decision`), a hidden result line and `Remove row`. `request()` snapshots the rows and expectations; `show(outcome)` reads the answer against that snapshot through `assertionsView`, writes the count line into the status block, writes each row's result line (mark cloned from `#marks`: `match` square for Matches, `attention` gold diamond for the rest) and sets `aria-invalid` and `aria-describedby` on a refused row's textarea.

## Preset rows (marks from running each row in Node, then stored)

| Preset | Rows (subject, expect, stored mark) |
|--------|-------------------------------------|
| 1 editor-reads-title | u1 editor with doc:read, Allow, Matches; u4 viewer with doc:read, Deny, Matches; anonymous, Deny, Matches |
| 2 anonymous-denied | anonymous, Deny, Matches; u1 editor with doc:read, Allow, Matches; u5 no role with doc:read, Deny, Matches |
| 3 unwired-resolver-denies (surprise) | u1 editor, Allow, **Differs** (relationship port fails closed); u2 admin, Allow, **Differs**; anonymous, Deny, Matches |
| 4 suspended-editor-refused (surprise) | u2 editor suspended, Allow, **Differs** (the deny rule wins); u7 editor not suspended, Allow, Matches; anonymous, Deny, Matches |
| 5 author-edits-own-draft | u3 author, Allow, Matches; u8 author (not the owner), Deny, Matches; u3 without the role, Deny, Matches |
| 6 publish-needs-action | u1 editor, Deny, Matches; anonymous, Deny, Matches |

Allow and Deny expectations are mixed in presets 1, 2 and 3.

## The `[presets]` rules and their planted cases

New rules: `assertions` is a ninth key (`lacks key "assertions"`), must be an array, holds 2 to 4 rows (`N assertion rows; presets carry 2 to 4`), each row's `expect` is Allow or Deny and `mark` is Matches or Differs, the stored mark equals the mark the engine's decision gives against `expect` (`row N is stored as X but the engine gives Y`), no row is refused (`row N was refused`) or failed (`row N was not decided`), no whole request refused or unknown or missing, a surprise preset (`SURPRISE_PRESET_IDS`) has at least one `Differs` row and no other preset has one. 19 planted rows cases (a missing key, a non-array, one row, five rows, both directions of a wrong mark, a refused row, a failed row, a refused request, an unknown outcome, a missing outcome, a row with no outcome, a surprise with no Differs, a plain preset with one, a bad `expect`, a bad `mark`) and 2 loader cases (a rows run that throws, no rows runner) join the 28 from plan 05: `PRESETS_SELF_CHECK` 41 cases plus `LOADER_SELF_CHECK` 8 = 49, 0 misjudged.

## Budget

`[playground-budget] initial 11672 B, editor 97453 B, worker 69321 B, total 178446 B of 200,000 B gzip` (plan 05: 176,719 B). `[effect-isolation]`, `[editor-isolation]` and the sink scan pass.

## Commands

- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints. `pnpm --filter @qadi/website exec tsc --noEmit -p .`: exit 0.
- `pnpm --filter @qadi/website build` then `playwright test e2e/assertions.spec.ts`: 28 passed (14 tests, 2 projects).
- `pnpm --filter @qadi/website test`: 10 files passed. `vitest run test/workbench-view.test.ts`: 65 passed. `vitest run test/presets.test.ts`: 12 passed.
- `node scripts/check-website-claims.mjs`: rc 0, `website-presets: self-check passed (49 cases)`, `[presets] 6 preset(s) evaluated by @qadi/core, every expected decision holds`.
- Plan verify one-liner: `41 cases, 0 misjudged` (and the labels contain `row`).
- `pnpm exec oxlint apps/website/src/playground apps/website/e2e apps/website/test scripts/lib/website-presets.mjs scripts/check-website-claims.mjs`: exit 0, no output.
- `pnpm --filter @qadi/website e2e` (final, after all commits): 269 passed in 2.2 min.
- Acceptance greps: `id="add-row"` 1; `id="rows"` 1; `export const assertionsView` 1; `from "./limits.js"` in `assertions.js` 1; `engine.js`, `effect` and `@codemirror` imports in `assertions.js` 0; row counts per preset `3,3,3,3,3,2`; `SURPRISE_PRESET_IDS` 4 lines; `runAssertions: engine.runAssertionsPromise` 1; `Refused: at most 20 rows. Remove a row before adding another.` 1 in the spec; `removed.` and `not a Deny` present.

## Task Commits

1. **Task 1 (tracer): the Assertions tab runs rows against the policy and marks each against core** - `8b72a388` (feat)
2. **Task 2: presets carry assertion rows the gate checks against the engine** - `72db6dc0` (feat)
3. **Task 3: every Assertions state, count, cap and focus move is pinned** - `c7b4fc71` (test)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A 132-era spec expected the Assertions tab to post nothing**
- **Found during:** Task 3 full e2e run (`pnpm website`)
- **Issue:** `tabs.spec.ts` "a tab with no controller yet and a hidden tab post nothing" selected Assertions among the tabs with no controller; the tab now asks.
- **Fix:** removed the `#tab-assertions` click from that test; Diff and Who can still have no controller.
- **Files modified:** `apps/website/e2e/tabs.spec.ts` (not in the plan's file list)
- **Commit:** `c7b4fc71`

**2. [Rule 3 - Blocking] `TabController.request` could not say "nothing to ask"**
- **Found during:** Task 1
- **Issue:** the plan has `request` return `undefined` with zero rows, but the typedef and `askTab` destructured it.
- **Fix:** `tabs.js` typedef allows `undefined` (and `show(undefined)` for the empty state); `askTab` in `page.js` calls `controller.show(undefined)` instead of posting.
- **Files modified:** `apps/website/src/playground/tabs.js` (not in the plan's file list), `apps/website/src/playground/page.js`
- **Commit:** `8b72a388`

### Plan-text adjustments

- **Tracer e2e row 2 expects Deny.** The plan adds "a second row whose subject is preset 2's" and expects `Matches`; preset 2's subject is anonymous, which core denies, so the default Allow would be `Differs`. The spec sets that row to Deny to give the plan's `Matches` and "1 of 2 rows match. 1 differs.".
- **The Task 1 e2e clears the seeded rows first** (`openEmpty`) so it holds before and after Task 2 seeds them.
- **The page loads on the first preset's rows.** The plan names preset choice and preset links only; seeding at load makes the loaded preset consistent with a chosen one.
- **No separate RED commits for tasks 2 and 3.** The plan fixes one commit per task; the planted cases and the view cases were written with their rule and run green (41 cases, 0 misjudged; 65 view cases) rather than red first, as in plan 05.
- **One transient e2e failure.** A full `pnpm website` run failed `hostile.spec.ts` ("a __proto__ key in the policy", `chromium-editor`) on a 60 s click timeout; the spec passed alone (20 of 20) and the following full e2e run passed 269 of 269. Not reproduced, so not attributed to this plan; flagged for plan 09's hostile work.
- **"0 of 1 rows match."** The UI-SPEC's count sentence is used verbatim, so one failing row reads "0 of 1 rows match. 1 differs."; flagged for plan 10's copy review.
- **Run rules.** Commits end with `Co-Authored-By: Claude Opus 5.5`; the ledger is `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-133-06`; `.planning/config.json` and `.planning/state.json` were left uncommitted; `PLAY-06` to `PLAY-10` stay open in `REQUIREMENTS.md` for the orchestrator.

**Total deviations:** 2 auto-fixed (1 bug, 1 blocking), 6 plan-text adjustments. **Impact:** none on scope; two files outside the plan's list (`tabs.js`, `tabs.spec.ts`) each changed by one line for a reason the plan itself implies.

## Known Stubs

- `#panel-diff` and `#panel-who` are still empty `role="tabpanel"` shells by design: plans 07 and 08 fill them and register their controllers.

## Threat Flags

None beyond the plan's register. T-133-17: every row and result is written with `createElement`, `textContent`, `cloneNode` of `#marks` and attributes that are not handlers, and the sink scan passes over `assertions.js`, `view.js`, `page.js` and the page. T-133-18: Differs, Refused and Failed rows use the gold mark and word, a Failed sentence says "this is not a Deny", and the e2e compares computed colours with the Deny token. T-133-19: `MAX_ROWS` refused in the page (the 21st row) and in the engine; the 20-row request runs. T-133-20: `[presets]` runs every row in Node with a planted case for each rule.

## Issues Encountered

None beyond the transient hostile-spec timeout recorded above.

## Next Phase Readiness

Ready for plan 07 (Diff). The pattern is the same: a controller file, `controllers.set(...)` in `page.js`, a filled panel. Diff needs its baseline flag cleared where `stopWorker` and `failAll` run (plan 05 noted both). `tabs.spec.ts`'s "a tab with no controller yet" test now lists Diff and Who can; each plan that fills one removes its click there.

## Self-Check: PASSED

- Created files exist: `apps/website/src/playground/assertions.js`, `apps/website/e2e/assertions.spec.ts`; commits `8b72a388`, `72db6dc0` and `c7b4fc71` are on `website`.
