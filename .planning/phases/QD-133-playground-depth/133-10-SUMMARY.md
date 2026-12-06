---
phase: QD-133-playground-depth
plan: 10
subsystem: playground
tags: [bundle-budget, claims-gate, design-notes, sink-scan, e2e, contrast]
requires:
  - phase: QD-133-playground-depth
    provides: "plans 01-09: the editor chunk, the four tabs, the gate's four figures and the workbench proofs"
provides:
  - "scripts/lib/website-bundle.mjs: PLAYGROUND_MEASURED re-recorded on the finished route; designFigureSentence, checkDesignFigure, DESIGN_FIGURE_SELF_CHECK, runDesignFigureSelfCheck"
  - "scripts/check-website-claims.mjs: runs the design-figure self-check and holds DESIGN.md equal to the recorded figure"
  - "apps/website/DESIGN.md: the workbench surfaces sentence and the recorded figure"
  - "apps/website/test/sinks.test.ts: the sink scan's floor is 13 files"
  - "playground.astro: ol#sql-params is a capped, focusable region and its values read Parchment, Code (orchestrator-assigned)"
affects: []

requirements-completed: [PLAY-10]

actuals:
  tokens: 12000
  tasks: 2
  commits: 5
plan_head_before: da9f05c3d3fcab33c892504d175e78fde0fad964
plan_head_after: 6d23b87fd0f7cf2741069f3af83fbffc8fb47bd2

tech-stack:
  added: []
  patterns:
    - "A figure a design note states is built from the gate's recorded constant by one function, and the gate requires the note to hold that exact sentence, with planted notes for a different total, a different date and a missing sentence"
    - "A page-state read that a re-render can invalidate names its probes and measures them in one retried step (expect(...).toPass())"

key-files:
  created: []
  modified:
    - scripts/lib/website-bundle.mjs
    - scripts/check-website-claims.mjs
    - apps/website/DESIGN.md
    - apps/website/test/sinks.test.ts
    - apps/website/src/pages/playground.astro
    - apps/website/e2e/sql.spec.ts
    - apps/website/e2e/states.spec.ts
    - .planning/phases/QD-133-playground-depth/deferred-items.md

key-decisions:
  - "No D-20a cut: the measured total is 181,289 B, 18,711 B under the budget and over the 8,000 B threshold, so editor.js is untouched (standardKeymap and history() stay)"
  - "The DESIGN.md figure is checked by the claims gate, not typed freehand (DESIGN.md's own rule on numbers)"

patterns-established:
  - "designFigureSentence(PLAYGROUND_MEASURED) is the one source of the DESIGN.md sentence"

coverage:
  - id: D1
    description: "The finished route, every tab, the editor chunk and the worker graph counted, is within 200,000 B gzip: 181,289 B total (14,486 initial, 97,482 editor, 69,321 worker), recorded with its date"
    requirement: PLAY-10
    verification:
      - kind: command
        ref: "node scripts/check-website-claims.mjs ([playground-budget] line)"
        status: pass
    human_judgment: false
  - id: D2
    description: "DESIGN.md states the recorded figure and the gate fails if the total, the date or the sentence differs (four planted cases)"
    requirement: PLAY-10
    verification:
      - kind: command
        ref: "node scripts/check-website-claims.mjs (website-design-figure self-check, 4 cases)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The sink scan reaches all thirteen playground files and the website check, claims gate and link check pass on the final tree"
    requirement: PLAY-10
    verification:
      - kind: command
        ref: "pnpm --filter @qadi/website check (405 passed, 2 skipped); check-website-claims.mjs; check-website-links.mjs"
        status: pass
    human_judgment: false
  - id: D4
    description: "The SQL parameters list is a 480px capped, focusable region, a 1,000-value In policy keeps the page height bounded, and a parameter value is Parchment, Code"
    requirement: PLAY-10
    verification:
      - kind: e2e
        ref: "apps/website/e2e/sql.spec.ts (1,000-value test); apps/website/e2e/states.spec.ts (parameter value equals the token), both projects"
        status: pass
    human_judgment: false

duration: 56min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 10: Budget record and the closing gates Summary

**The finished workbench measures 181,289 B gzip of its 200,000 B budget (18,711 B of headroom, so no cut), the figure is recorded once in the gate and stated in DESIGN.md with the claims gate holding the two equal, the sink scan's floor is the final 13 files, and the website check, claims gate and link check are green; before that, the SQL parameters list became a capped focusable region with Parchment, Code values.**

## Performance

- **Duration:** about 56 min (04:20Z to 05:16Z)
- **Tasks:** 2 of 2 plus the orchestrator-assigned addition
- **Files:** 7 in code and tests, plus `deferred-items.md`

## Orchestrator-assigned addition (done first): plan 09's two deferred items

`fix(133-10): the SQL parameters are a capped focusable region and their values read Parchment, Code` (`8fe40dde`).

- `ol#sql-params` gets `max-height: 480px`, `overflow: auto`, `tabindex="0"`, `role="region"` and `aria-label="Parameters"`, the form of its siblings (`pre#sql-text`, `ol#diff-rows`, `ol#who-list`).
- `.param code` takes `color: var(--parchment-code)`.
- `e2e/sql.spec.ts` pins, in both projects, that a 1,000-value `In` policy renders 1,000 rows in a region of at most 480 px (computed `max-height` 480px, `overflow-y` auto, scrollHeight over clientHeight, focusable, `role` and `aria-label`), and that the page grows by at most 480 px against the same page with three values.
- `e2e/states.spec.ts` asserts, beside the existing parameter-value contrast pair, that the value's colour equals the resolved `--parchment-code` token (the pair alone passed for Testimony too).
- Both items are marked RESOLVED in `deferred-items.md` with the commit.

## Task 1: measure, record, state, check (tracer)

- **Measurement (`pnpm website`, `node scripts/check-website-claims.mjs`):** initial 14,486 B, editor 97,482 B, worker 69,321 B, total 181,289 B of 200,000 B gzip. **Headroom 18,711 B**, over the 8,000 B threshold, so **no D-20a cut was taken** and `editor.js` is untouched (`standardKeymap` and `history()` stay; JSON highlighting kept; the budget is still 200,000). The recorded figure after plan 01 was 168,379 B, so the workbench's four tabs, the diff and the editor additions added 12,910 B. The measured total includes the SQL-region CSS from the addition above.
- **Record:** `PLAYGROUND_MEASURED` is `{ date: "2026-12-06", initial: 14486, editor: 97482, worker: 69321, total: 181289 }` with its doc comment updated. `designFigureSentence(measured)` builds the sentence (numbers through `toLocaleString("en-US")`); `checkDesignFigure({ text, measured })` returns `[playground-budget] DESIGN.md does not state the recorded figure: expected "<sentence>"` when it is absent; `DESIGN_FIGURE_SELF_CHECK` has four cases (a note that states it, a total one byte different, another date, no sentence) and `runDesignFigureSelfCheck()` reports `no planted case` for an emptied table.
- **Gate wiring:** `check-website-claims.mjs` runs the self-check (4 cases), reads `apps/website/DESIGN.md`, runs `checkDesignFigure` and exits non-zero on any problem.
- **DESIGN.md:** the Playground entry gains the UI-SPEC sentence (surfaces, selected tab, editor syntax colours, no tab but Result uses the verdict word or Marcellus) and the figure sentence.
- Commit `03a71ada` `docs(133-10): record the finished route's figure in the gate and DESIGN.md, checked to agree`.

## Task 2: the sink floor and the final run

- `sinks.test.ts`: `toBeGreaterThanOrEqual(4)` became `(13)`, with a comment that the floor is the twelve modules plus the page. Commit `6d23b87f` `test(133-10): the sink scan reaches every playground module`.
- **Final run, on the committed tree:**

| Command | Exit | Result |
|---------|------|--------|
| `pnpm --filter @qadi/website check` | 0 | typecheck, vitest, build, e2e: 405 passed, 2 skipped (the editor-only tests in the plain project), 3.7 min |
| `node scripts/check-website-claims.mjs` | 0 | gate lines below |
| `node scripts/check-website-links.mjs` | 0 | 47 pages, 3,422 internal links resolve, 915 fragments found, 41 docs pages reached from the sidebar |
| `pnpm --filter @qadi/website typecheck` | 0 | `astro check` |
| `pnpm --filter @qadi/website exec tsc --noEmit -p .` | 0 | |
| `oxlint` over the two scripts and `src/playground` | 0 | no output |

- Gate lines of the final run:
  - `[playground-budget] initial 14486 B, editor 97482 B, worker 69321 B, total 181289 B of 200,000 B gzip (recorded 2026-12-06: total 181289 B)`
  - `[playground-budget] DESIGN.md states the recorded figure (total 181289 B, 2026-12-06)`
  - `[effect-isolation] 2 fingerprints in 1 worker chunk(s), in none of 15 chunk(s) reached from 46 other page(s)`
  - `[editor-isolation] 3 fingerprints in 1 editor chunk(s), in none of 4 initial, 1 worker and 15 other-page chunk(s)`
- **Definitions of done:** row 26 (`check-website-build.mjs`, core's `lib/` built first) still holds, because `apps/website`'s `pretypecheck`/`prebuild` build `@qadi/predicate-sql`, whose `tsc -b` builds core; row 31 (`check-website-claims.mjs`, route within 200,000 B with Effect only in the worker graph) is exactly what the gate printed above. `git diff` of `spec/process/definitions-of-done.md` is empty, and `git diff ea3e31e42 -- package.json` is empty, so no `pnpm check` step was added.
- `ls apps/website/src/playground/*.js | wc -l` is 12; `grep -c 'export const PLAYGROUND_BUDGET = 200_000;'` is 1.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] A flaky editor syntax-pair test failed the website check**
- **Found during:** the first `pnpm website` run (Task 1 measurement)
- **Issue:** plan 09's `the editor's syntax pairs and its selected-text pairs clear their minimums` named its probe tokens once and then measured them; the highlighter or a selection re-render replaced the spans in between, giving `no element [data-probe="property"]` in about one run in three, and once in a full-suite run after a first fix.
- **Fix:** naming became `nameProbes()`, and each of the two blocks names the five probes again and measures them inside one `expect(async () => …).toPass()`; the tint probe is replaced instead of duplicated. 12 consecutive isolated runs passed and the full suite passed.
- **Files modified:** `apps/website/e2e/states.spec.ts`
- **Commits:** `acc9f07b` (first, poll-only attempt), `69ac23a5` (the retried-step fix that held)

**2. [Rule 3 - Blocking] The plan's first `e2e/sql.spec.ts` shape did not re-run on a second `setField`**
- **Found during:** the orchestrator addition
- **Issue:** after the first policy the page does not re-run on a field change alone, so the 1,000-value rows never appeared.
- **Fix:** the test clicks `#run` after the second `setField`.
- **Files modified:** `apps/website/e2e/sql.spec.ts` (inside `8fe40dde`)

**Total deviations:** 2 auto-fixed (1 bug in a prior plan's test, 1 blocking test detail). **Impact:** none on the product; the flaky test was the only thing that could turn the final gate red.

## Known Stubs

None.

## Threat Flags

None. The page change adds attributes and CSS to an existing list; no new network, file or schema surface.

## Issues Encountered

None open. The `.planning/config.json` change and `.planning/state.json` file that predate this plan were left uncommitted, as instructed.

## Note for the orchestrator

The phase gate follows this plan: `pnpm check:pr` exit 0 and the separate mutation run (D-25). PLAY-06 to PLAY-09 were not marked complete here, and `phase.complete` was not run.

## Commits

- `8fe40dde` fix(133-10): the SQL parameters are a capped focusable region and their values read Parchment, Code
- `acc9f07b` test(133-10): the editor syntax pairs wait until all five probes are named
- `03a71ada` docs(133-10): record the finished route's figure in the gate and DESIGN.md, checked to agree
- `69ac23a5` test(133-10): the editor syntax pairs name and read their probes in one retried step
- `6d23b87f` test(133-10): the sink scan reaches every playground module
