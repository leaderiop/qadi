---
phase: QD-133-playground-depth
plan: 09
subsystem: playground
tags: [e2e, hostile-vectors, layout, contrast, reduced-motion, node-equality]
requires:
  - phase: QD-133-playground-depth
    provides: "plans 01-08: the editor, the two Playwright projects and field helpers, the worker kinds, and the Assertions, Who can, SQL and Diff tab controllers with their ids and states"
provides:
  - "e2e/workbench.spec.ts: every tab per preset equals the Node engine (Assertions, Who can, SQL in three dialects, Diff against a preset-1 baseline), in both projects"
  - "e2e/hostile.spec.ts: WORKBENCH_VECTORS, 20 hostile vectors through a row's subject, the Subjects field and the current run on the Diff tab at 320 px"
  - "e2e/layout.spec.ts: the nine UI-SPEC backstops at 320 px"
  - "e2e/states.spec.ts: every new colour pair measured in the page, the editor syntax and selected-text pairs, reduced motion for the new elements, no .cm-cursor"
  - "playground.astro: two style fixes the measurements found"
affects: [133-10]

requirements-completed: [PLAY-06, PLAY-07, PLAY-08, PLAY-09, PLAY-10]

actuals:
  tokens: 42000
  tasks: 3
  commits: 3
plan_head_before: 59512b77791d24cb9495eb95cc78a1e1e0f59e70
plan_head_after: fbc767825b8d0f248cff3c240cec34c7d43e45b2

tech-stack:
  added: []
  patterns:
    - "A tab's expected text is built in the test with the page's own import-free view functions over the Node engine's outcome, so a failure is either the worker's answer or the page's rendering"
    - "A hostile vector is a recipe plus the outcome Node must give (`RowRefused:TooLarge`, `Refused:TooDeep`, `Diffed`), asserted against the Node engine and then against the page, so a vector that stops meaning what its name says fails in Node first"
    - "A pair's pseudo-element (`#plain-editor:checked::before`) is read through getComputedStyle's second argument; a selection tint is composited over the void in a canvas before the token pairs are rated"

key-files:
  created:
    - apps/website/e2e/workbench.spec.ts
  modified:
    - apps/website/e2e/hostile.spec.ts
    - apps/website/e2e/layout.spec.ts
    - apps/website/e2e/states.spec.ts
    - apps/website/src/pages/playground.astro
    - .planning/phases/QD-133-playground-depth/deferred-items.md

key-decisions:
  - "Aria-disabled Pin is pressed with focus plus Enter in the hostile spec, as diff.spec does: Playwright's click refuses an aria-disabled target"
  - "The 60,000-character status-block backstop uses a defect reply (shown as Crashed with the message) for Assertions, Who can and SQL, and a decided run, a pin and a Failed compare for Diff, because only the Diff outcome type carries a Failed with a message; the plan said Failed for every kind"
  - "The two style fixes live in playground.astro's global block: border-box for script-built row controls, and Testimony, Bright for a row's sentence"

patterns-established:
  - "Read a node by selector inside page.evaluate when a run's second reply can replace the node a locator resolved earlier"

coverage:
  - id: D1
    description: "For every one of the six presets, the Assertions rows and count line, the Who can rows and count line, the SQL text, parameters or Not compilable state in each of postgres, mysql and sqlite, and the Diff rows and callout against a preset-1 baseline all equal the page's view functions over the Node engine, in both field modes"
    requirement: PLAY-06
    verification:
      - kind: e2e
        ref: "apps/website/e2e/workbench.spec.ts (4 tests x 2 projects)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Twenty hostile vectors through a row subject, the Subjects field and the current run on the Diff tab at 320 px each answer as Node does inside the 3 s cap, with no page error, CSP violation, console error or sideways scroll, and the page still runs; a hostile current run keeps the pinned baseline and Pin says the run was not decided"
    requirement: PLAY-08
    verification:
      - kind: e2e
        ref: "apps/website/e2e/hostile.spec.ts (WORKBENCH_VECTORS, 20 tests x 2 projects; 150 repeats in chromium-editor)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The nine UI-SPEC backstops hold at 320 px: two tab rows with five unclipped tabs, a Refused row subject, a wrapping engine message in a row and in each tab's status block, a scrolling 480px diff region, Refused subjects text with a responsive field, a 100-subject list, a 1,000-value IN fragment and a 60,000-character parameter"
    requirement: PLAY-06
    verification:
      - kind: e2e
        ref: "apps/website/e2e/layout.spec.ts (13 new tests x 2 projects)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Every new foreground and background pair of the UI-SPEC's Color table clears its minimum in the states it appears in, measured in the page, and the editor syntax and selected-text pairs in the editor project"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/states.spec.ts (every new pair of the workbench; the editor's syntax pairs)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Under prefers-reduced-motion the tabs, row cards, status blocks and new buttons have a 0s transition and no animation, and no editor draws .cm-cursor, so the caret (Verdict Teal, Bright) is the only motion"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/states.spec.ts (reduced motion describe; motion allowed counterpart)"
        status: pass
    human_judgment: false

duration: 47min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 09: Workbench proofs Summary

**Every tab of the finished workbench is pinned equal to the Node engine for all six presets in both field modes, twenty hostile vectors run through rows, the Subjects field and the Diff tab at 320 px, the nine UI-SPEC backstops and every new colour pair are measured in the page, and the measurements found and fixed two real style faults: a row's textarea sat 17 px outside its card at 320 px, and a row's sentence was Testimony instead of Testimony, Bright.**

## Performance

- **Duration:** about 47 min (04:08Z to 04:55Z)
- **Tasks:** 3 of 3 (one tracer, two auto)
- **Files:** 1 created, 4 modified in code (`workbench.spec.ts`; `hostile.spec.ts`, `layout.spec.ts`, `states.spec.ts`, `playground.astro`), plus this summary, `deferred-items.md` and the state files
- **Tests:** full `pnpm exec playwright test`: 403 passed and 2 skipped (the two editor-only tests, skipped in the plain project) over 405, 3.9 min

## Task 1: each tab equals Node, per preset (tracer)

`workbench.spec.ts`: one test per tab, each looping the six presets (`editor-reads-title`, `anonymous-denied`, `unwired-resolver-denies`, `suspended-editor-refused`, `author-edits-own-draft`, `publish-needs-action`). The expected text comes from `assertionsView`, `whoView`, `sqlView` and `diffView` over `runAssertions`, `runWhoCan`, `runSql` and a Node `makeDiffSession`, and the page is polled until it equals it.

| Tab | What is compared, per preset | Result |
|-----|------------------------------|--------|
| Assertions | the count line, state, and each row's word, sentence and mono line (rows = preset's `assertions`: 3, 3, 3, 3, 3, 2) | 6 of 6 equal, both projects |
| Who can | the count line and each row's id, word, position and mono line (rows = preset's `subjects`: 5, 3, 3, 3, 3, 2) | 6 of 6 equal, both projects |
| SQL | in each of postgres, mysql, sqlite: `#sql-text`, the constant sentence, the parameter note and every `#sql-params` index and value; or, for Not compilable, the status state, word, tag sentence and core's message with both panels hidden | 18 of 18 equal, both projects |
| Diff | preset 1 run and pinned in the page and in a Node session, then each preset compared: the count sentence, the callout and every row (path, tag, label, sentence, Before and Now) | 6 of 6 equal, both projects |

Guards that the loops are not vacuous: the SQL test requires at least one compiled, one parameterised and one Not compilable result across the presets; the Diff test requires at least one preset with rows; the Assertions and Who can tests require Node's row count to equal the preset's. The tracer gate (`<verify>` re-run end to end: build, `workbench.spec.ts` 8 passed) passed before Task 2 started.

## Task 2: the hostile table and its outcomes

`WORKBENCH_VECTORS` in `hostile.spec.ts`, run at 320 px, each row carrying the outcome Node must give (asserted first against `runAssertions`, `runWhoCan` or a Node diff session, then required of the page):

| Input | Vector | Node's outcome |
|-------|--------|----------------|
| row | a 70,000-character subject | RowRefused TooLarge |
| row | 30,000 nested arrays | RowRefused TooDeep |
| row | a valid 65,000-character subject | RowDecided |
| row | text that is not JSON | RowRefused NotJson |
| row | a `__proto__` key in the subject | RowRefused Malformed |
| subjects | a 5 MB string | Refused TooLarge |
| subjects | a 70,000-character string | Refused TooLarge |
| subjects | 30,000 nested arrays | Refused TooDeep |
| subjects | 30,000 nested arrays as the second element after a valid subject | Refused TooDeep |
| subjects | 9,000 empty objects | Refused TooMany |
| subjects | 100 subjects of 600 characters | Answered |
| subjects | text that is not JSON | Refused NotJson |
| subjects | a `__proto__` key at the top of the second element | Refused Malformed |
| subjects | a `__proto__` key under the second element's attributes | Answered |
| diff | 200 nested AllOf objects | Refused TooDeep |
| diff | 50,000 nested arrays (over the length cap) | Refused TooLarge |
| diff | a 5 MB string | Refused TooLarge |
| diff | a 60,000-character role | Diffed |
| diff | text that is not JSON | Refused NotJson |
| diff | a `__proto__` key in the policy | Refused Malformed |

Each case compares the status block (state, word, sentence, mono) and every row with the page's view over Node's outcome; a refusal marks `#subjects` or the row textarea; then it asserts no page error, no `error:` console line, no `RangeError`, no CSP violation, `scrollWidth <= innerWidth` at 320, and that restoring valid input decides again. A Refused or Failed current run on the Diff tab keeps the pinned baseline: Pin pressed with the keyboard says `baselineLineView({ NotDecided })` and stays aria-disabled, and the restored preset-1 run reads "No difference." against the kept baseline. All 60 hostile tests (10 earlier vectors and 20 new, over two projects) passed, and no vector hit the 3 s cap (the exact answer was awaited with a 10 s ceiling and a Stopped state would have failed the equality).

**The orchestrator's repeat request.** `hostile.spec.ts --project=chromium-editor --repeat-each=5` (150 tests): 150 passed, 1.6 min. The "__proto__ key in the policy" vector alone, repeated 5 times in that project in two runs, also passed. The 60 s click timeout seen once in plan 06 did not reproduce in any of: the 60-test file twice, the full e2e run, the 150-test repeat. No cause was found and none could be provoked, so nothing was changed for it; it stays a one-off to watch.

## Task 3: backstops, contrast, motion

Nine backstops at 320 px (`layout.spec.ts`, 13 new tests: the nine, with the status-block backstop run once per tab): two tab rows with five unclipped tabs; a 70,000-character row subject Refused on its row while the other row is decided; a 60,000-character engine message wrapping in a row card (`pre-wrap`, `overflow-wrap: anywhere`, card no wider than itself); a 64-level diff capped at 480 px, scrolling, focusable; a 70,000-character Subjects text Refused with the field accepting a keystroke within 500 ms; a 100-subject list capped and scrolling; a 1,000-value IN fragment in a capped scrolling pre; one 60,000-character parameter wrapping in its row; and a 60,000-character message in each of the four status blocks. Every one also asserts no sideways page scroll.

Every contrast pair measured in the page (ratio, minimum), from the final run; the UI-SPEC figure is shown where it names one:

| State | Pair | Measured | Min |
|-------|------|----------|-----|
| tabs | unselected tab label on Ink (7.71) | 7.70 | 4.5 |
| tabs | selected tab label on Ink, Raised (15.03) | 15.03 | 4.5 |
| tabs | selected tab border, Teal on Ink (8.51) | 8.46 | 3 |
| tabs | selected tab diamond, Teal Bright on Raised (9.72) | 9.75 | 3 |
| tabs | unselected tab border, Footnote on Ink (4.85) | 4.82 | 3 |
| tabs | purpose sentence, Testimony on Ink (6.64) | 6.60 | 4.5 |
| tabs | toggle border, Footnote on Ink | 4.82 | 3 |
| assertions | row subject text, Parchment Code on Void | 11.54 | 4.5 |
| assertions | row control border, Footnote on Raised (4.68) | 4.66 | 3 |
| assertions | row label on Raised / row legend on Raised | 11.70 / 15.03 | 4.5 |
| assertions | Matches word / Matches sentence / Matches square on Raised (15.03 / 7.45 / 7.45) | 15.03 / 7.46 / 7.46 | 4.5 / 4.5 / 3 |
| assertions | count line, Parchment on Raised (15.03) | 15.03 | 4.5 |
| assertions | Add row border, Footnote on Ink / label on Ink | 4.82 / 15.51 | 3 / 4.5 |
| assertions | Differs and Refused word, Gold Bright on Raised (11.62) | 11.64 | 4.5 |
| assertions | Differs and Refused sentence, Testimony Bright on Raised (7.45) | 7.46 (after the fix; 6.39 before) | 4.5 |
| assertions | Differs reason and Refused message, Parchment Code on Raised (10.58) | 10.57 | 4.5 |
| assertions | Differs and Refused diamond, Gold on Raised (8.19) | 8.21 | 3 |
| assertions | refused row border, Gold on Raised | 8.21 | 3 |
| who can | count line on Raised | 15.03 | 4.5 |
| who can | subject id / word / reason, Parchment Code on Void | 11.54 | 4.5 |
| who can | position, Testimony Bright on Void (8.11) | 8.14 | 4.5 |
| who can | Allow mark on Void (9.55) / Deny mark on Void (5.77) | 9.53 / 5.79 | 3 |
| who can | Subjects label, Parchment Dim on Ink | 12.07 | 4.5 |
| diff, no baseline | Pin label on Ink / Pin border / aria-disabled Clear label (6.64) / Clear border | 15.51 / 4.82 / 6.60 / 4.82 | 4.5 / 3 / 4.5 / 3 |
| diff, no baseline | baseline line on Ink / No baseline sentence on Raised | 6.60 / 7.46 | 4.5 |
| diff, a flipped run | count line, callout label and sentence on Raised | 15.03 | 4.5 |
| diff, a flipped run | callout path, Before and Now lines | 10.57 / 11.54 | 4.5 |
| diff, a flipped run | row path / tag (8.11) / sentence (16.37) on Void | 11.54 / 8.14 / 16.39 | 4.5 |
| sql, not compilable | word, Gold Bright on Raised (11.62) / sentence (7.45) / message (10.58) / diamond (8.19) | 11.64 / 7.46 / 10.57 / 8.21 | 4.5 / 4.5 / 4.5 / 3 |
| sql, not compilable | dialect label on Ink / dialect text on Void | 12.07 / 11.54 | 4.5 |
| sql, a fragment | fragment text / note (8.11) / parameter index (8.11) / parameter value on Void | 11.54 / 8.14 / 8.14 / 6.98 | 4.5 |
| toggle, checked | inner diamond, Parchment (15.51) / label / editor status line (7.71) | 15.51 / 12.07 / 7.70 | 3 / 4.5 / 4.5 |
| editor syntax | text and punctuation (11.52) / property names (9.48) / strings (8.92) / numbers and literals (10.59) on Void | 11.54 / 9.47 / 8.96 / 10.64 | 4.5 |
| editor selection | punctuation (6.71) / property (5.52) / string (5.20) / number and literal (6.17) on the tint | 6.70 / 5.50 / 5.20 / 6.18 | 4.5 |

The selection-tint row against Void stays unrated, as the UI-SPEC says. The canvas rounds to 8-bit channels, so a figure differs from the UI-SPEC's unrounded one by up to about 0.04.

Motion: with `prefers-reduced-motion: reduce`, all five `.tab`, every `.row-card`, all four `.status`, `#add-row`, `#pin-baseline` and `#clear-baseline` have `transitionDuration` `0s` and `animationName` `none` (a counterpart in the no-preference describe shows a tab has a real transition, so the check is not vacuous); in the editor project, with each of the three editors focused, `.cm-cursor` is absent and every `.cm-content` has a `caret-color` equal to the Verdict Teal, Bright token.

## Fixes the measurements found (both in `playground.astro`)

1. **A row's textarea sat 17 px outside its card at 320 px.** The 60,000-character engine-message backstop failed with the row's `scrollWidth` 297 against a `clientWidth` of 280. Cause: the page's `* { box-sizing: border-box }` is Astro-scoped, so it never reaches the script-built row textareas, selects and Remove row buttons; `width: 100%` plus 32 px of padding and 2 px of border then overflowed the card. The page never scrolled sideways (the textarea stopped at 317 of 320), which is why the earlier plans' checks missed it. Fix: `box-sizing: border-box` on `.row-card textarea`, `.row-card select` and `button.remove-row`. Verified by `layout.spec.ts` and `assertions.spec.ts` in both projects.
2. **A row's result sentence was Testimony (6.39:1), not Testimony, Bright (7.45:1) as the UI-SPEC's "row result sentences" role says.** It inherited the colour. Fix: `.row-result .sentence { color: var(--testimony-bright) }`; `states.spec.ts` now also asserts the sentence's colour equals the token, since a ratio cannot tell the two apart.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Row controls overflowed their card at 320 px**
- **Found during:** Task 3 (the row engine-message backstop)
- **Issue / Fix / Files:** as fix 1 above; `apps/website/src/pages/playground.astro`
- **Commit:** `fbc76782`

**2. [Rule 1 - Bug] Row sentence colour was inherited, not the UI-SPEC's role**
- **Found during:** Task 3 (the contrast table)
- **Issue / Fix / Files:** as fix 2 above; `apps/website/src/pages/playground.astro`
- **Commit:** `fbc76782`

### Plan deviations (no fix to source)

**3. The status-block backstop uses a defect reply for three tabs, not a Failed.** The plan says to answer each kind with a `Failed` whose message is 60,000 characters. Assertions, Who can and SQL outcomes have no `Failed` shape (`assertionsView`, `whoView` and `sqlView` would throw on one), so a stub that sent it would test a page crash and not a layout. A worker `defect` reply shows the same status block (`Crashed`, with the message in `.mono`); the Diff tab, the one outcome type that carries a `Failed` message, gets a decided run, a `Pinned` reply and a `Failed` compare.

**4. The `.param` selector in the plan is `#sql-params .param code` in the page.** No change.

**5. `chromium-editor` repeat run.** The repeat-each=5 request was run on the whole file, not only the `__proto__` vector; neither reproduced the 60 s click timeout (see Task 2).

**Total deviations:** 2 auto-fixed bugs, 3 recorded differences. **Impact:** none on scope; the two bugs were style faults in the plan's own `files_modified` file.

## Deferred

`deferred-items.md` gains two items: the SQL Parameters list is not a capped focusable region (a 1,000-value policy renders 1,000 rows in the page flow; it never widens the page), and a parameter value reads Testimony where the other mono data reads Parchment, Code.

## Commands

- `pnpm --filter @qadi/website build`, then `playwright test e2e/workbench.spec.ts`: 8 passed (4 tests x 2 projects).
- `playwright test e2e/hostile.spec.ts`: 60 passed; `--project=chromium-editor --repeat-each=5`: 150 passed.
- `playwright test e2e/layout.spec.ts e2e/assertions.spec.ts`: 64 passed after the box-sizing fix; `e2e/states.spec.ts -g "every new pair|editor's syntax|reduced|motion"`: 12 passed.
- `pnpm exec playwright test` (the whole suite, both projects): 403 passed, 2 skipped, 3.9 min.
- `pnpm exec oxlint apps/website/e2e`: no output.
- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints (64 files). `pnpm --filter @qadi/website exec tsc --noEmit -p .`: exit 0.
- `node scripts/check-website-claims.mjs`: all gates pass; `[playground-budget]` total 181,289 B of 200,000 B (unchanged: this plan touched CSS and tests only).
- Acceptance greps: `workbench.spec.ts`: engine calls 8, dialect lines 3, `.value = ` 0; `hostile.spec.ts`: `WORKBENCH_VECTORS` 4, `"row"|"subjects"|"diff"` 26, `__proto__` 12; `layout.spec.ts` size literals 14; `states.spec.ts`: `cm-cursor` 1, new-pair selectors 11.

## Task Commits

1. **Task 1 (tracer): every tab equals the Node engine for every preset** - `8d5f0307` (test)
2. **Task 2: the hostile vectors run through rows, subjects and the diff in the UI** - `9a9740a2` (test)
3. **Task 3: the backstops, the new contrast pairs and reduced motion are measured** - `fbc76782` (test, with the two `playground.astro` style fixes)

## Known Stubs

None.

## Threat Flags

None: tests and CSS only; no new endpoint, auth path or file access.

## Self-Check: PASSED
