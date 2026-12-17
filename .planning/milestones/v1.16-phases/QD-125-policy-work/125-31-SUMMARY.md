---
phase: QD-125-policy-work
plan: 31
subsystem: examples
tags: [e2e, effect-ui-newsroom, pins, export, diff, coverage, replay, remedies-grant]

requires:
  - phase: QD-125-policy-work
    provides: "the dock's pins (125-04..09), exported test (125-10..13), policy diff (125-14..20), coverage (125-21..23), replay (125-26..29)"
provides:
  - "the Effect UI newsroom's dock is handed catalogue and testExport (src/client/devtools.ts)"
  - "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts, seven tests in the development project"
  - "examples/effect-ui-newsroom/e2e/dev/golden/pin-export.txt, the exported pin the spec compares against"
affects: [125-32, 125-33, 125-34]

actuals:
  tokens: 8650
  tasks: 3
  commits: 2

plan_head_before: 1a5f97bc3d02b78f7128df7cf8efeda98e219194
plan_head_after: 735b4060409e5961f8d59131ef619bef7b3d66a9

tech-stack:
  added: []
  patterns:
    - "a spec that reads a count of recorded decisions parses it from the dock: the log is every spec's"
    - "the Simulator's own question is the first the diff asks, so the row's witness is the persona the spec put in the form"

key-files:
  created:
    - examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts
    - examples/effect-ui-newsroom/e2e/dev/golden/pin-export.txt
  modified:
    - examples/effect-ui-newsroom/src/client/devtools.ts
    - examples/effect-ui-newsroom/README.md

key-decisions:
  - "The dock also receives catalogue: { policies }, not only testExport: a pin is named only by a catalogue-declared policy, so without it the export would embed the policy's JSON and never take the catalog form the plan asks for"
  - "The replay test pins no flip count: the server's log holds every spec's decisions of publishArticle, so the flips are counted from the summary and the reader's own refusal is the one the spec names"
  - "The coverage test resets the window first, because the page's own decisions and the earlier specs' reach every branch of readArticle"

requirements-completed: [DVPOL-01, DVPOL-02, DVPOL-03, DVPOL-04, DVPOL-05]

coverage:
  - id: D1
    description: "The newsroom's dock exports with its catalog (testExport) and a pin made in the Simulator survives a reload"
    requirement: DVPOL-01
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts#a pin made in the Simulator survives a page reload"
        status: pass
    human_judgment: false
  - id: D2
    description: "A pin's draft badge changes when the Policies tab's draft of its policy changes its verdict"
    requirement: DVPOL-01
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts#a pin's draft badge changes when the draft of its policy changes its verdict"
        status: pass
    human_judgment: false
  - id: D3
    description: "Copy as test shows an export block whose text equals the golden, read from the block and never from the clipboard"
    requirement: DVPOL-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts#Copy as test shows the export block the golden holds"
        status: pass
    human_judgment: false
  - id: D4
    description: "A draft that lets the reader publish is listed as a widening through the reader role with the Simulator's reader as witness, and the editor's diff carries no withheld sentence"
    requirement: DVPOL-03
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts#a draft that lets the reader publish is listed as a widening that names the reader"
        status: pass
    human_judgment: false
  - id: D5
    description: "With Coverage on after a window reset and one reader's read, the branches of readArticle that read never reached carry .qd-cov--unreached and not reached this session"
    requirement: DVPOL-05
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts#with Coverage on after a recorded decision, a branch it never reached reads as not reached this session"
        status: pass
    human_judgment: false
  - id: D6
    description: "The auditor (devtools:read without devtools:remedies) reads the diff's StrengtheningWithheld sentence"
    requirement: DVPOL-03
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts#the auditor's diff states that its strengthenings were withheld"
        status: pass
    human_judgment: false
  - id: D7
    description: "Replay decisions shows Replayed {x} of {y} recorded decisions and one flip row per changed decision, among them the reader's refusal"
    requirement: DVPOL-04
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts#Replay decisions replays the recorded decisions through a draft that flips one"
        status: pass
    human_judgment: false
  - id: D8
    description: "The newsroom's whole suite, the Next newsroom's specs from a throwaway config and the plain page's suite pass with the dock's new features in place"
    verification:
      - kind: e2e
        ref: "newsroom 44 passed (both projects, 3221 and 3222); Next chromium 39 passed and development 5 passed (3299, 3298); plain page 35 passed (3231)"
        status: pass
    human_judgment: false

duration: 35min
completed: 2026-12-09
status: complete
---

# Phase 125 Plan 31: The policy work in real browsers Summary

**The Effect UI newsroom's development dock now pins, exports a catalog-form test, diffs a draft, shows coverage, replays recorded decisions and states the remedies grant's limit, each observed in Chromium by seven tests in `policy-work.spec.ts`, and the Next newsroom's and the plain page's suites still pass.**

## Performance

- **Duration:** about 35 min
- **Tasks:** 3 of 3
- **Files:** 4 (2 created, 2 modified)

## Accomplishments

- `src/client/devtools.ts` hands the dock `catalogue: { policies }` and `testExport: { catalog: { module: "../src/domain/policies.ts", exportName: "catalog" } }` beside `catalog`; the README says so and where a pin is kept.
- Task 1 (tracer): an editor asks "may omar publish" in the Simulator, pins it, and finds the same pin in the Pins tab after a reload. Its end-to-end verify was the test itself, run green before the other tests were written.
- Task 2: the draft badge (`allow draft deny`), the export text against `golden/pin-export.txt`, a widening naming the reader, coverage's `.qd-cov--unreached` rows, the auditor's `StrengtheningWithheld` sentence, and replay (the owner's 2026-12-09 override, so the spec holds the replay test and `Replayed`).
- Task 3: the newsroom's whole suite and the Next newsroom's specs from a throwaway config; the plain page's whole suite as well (carry note 35 names this plan).

## Task Commits

1. **Task 1: the dock exports with its catalog, and a pin survives a reload** - `af82b76ae` (test)
2. **Task 2: the draft badge, the export, the widening, coverage, the withheld limit and replay** - `735b40604` (test)
3. **Task 3: the suites** - no commit: it changes nothing but the README sentences Tasks 1 and 2 already committed.

## Runs and exits

All from `/Users/mohammadalmechkor/Projects/Perso/qadi`; every vitest run `--maxWorkers=6`; no server was running on a port of this plan before it started.

| Run | Exit | Result |
| --- | ---- | ------ |
| newsroom `typecheck`, `vitest run`, `build:e2e`, `build:dev`, `check-bundle-sentinel.mjs`, `pnpm exec node scripts/e2e.mjs` (the steps of its `check`) | 0 | vitest 85 passed; e2e 44 passed (chromium on 3221 and development on 3222), seven of them `policy-work.spec.ts` |
| `policy-work.spec.ts` alone, three times | 0 | 7 passed each time |
| Next newsroom `typecheck`, `vitest run`, `build` | 0 | 59 tests passed in 9 files |
| Next newsroom `playwright.3299.config.ts --project chromium` | 0 | 39 passed |
| Next newsroom `playwright.3299.config.ts --project development` | 0 | 5 passed |
| plain page `typecheck`, `build`, `check-bundle-sentinel.mjs`, `playwright test` (3231) | 0 | 35 passed |
| `node scripts/check-house-style.mjs` | 0 | 1068 files clean |

Each Next run wrote `playwright.3299.config.ts` from `playwright.config.ts` with `3211` to `3299` and `3212` to `3298` (the config names each once, `startPort` and `devPort`), ran one project, and removed the file in the same command whatever the exit; `test ! -e examples/nextjs-newsroom/playwright.3299.config.ts` is true and `git status --short examples/nextjs-newsroom` is empty. **No process was started, probed, bound or stopped on 3211 or 3212.** After the last run nothing listened on 3221, 3222, 3231, 3298 or 3299. The `check` script was run as its own steps rather than as one `pnpm check`-style command only because `vitest run` there has no `--maxWorkers`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical functionality] The dock gets `catalogue: { policies }`**
- **Found during:** Task 1
- **Issue:** the plan adds only `testExport`, but the mount's `catalog` arg is the gate registry's reference catalog and reaches the dock as no `catalogue`; a pin is named only by a catalogue-declared policy name (carry note 26), so the export would embed the policy's JSON and the plan's "catalog form" golden could not exist.
- **Fix:** `catalogue: { policies }` in `devtoolsArgsOf` (the `policies` record `definePolicies` is built from). The Simulator's policy menu and the Policies rail now show `publishArticle`, `readArticle` and so on instead of `editor` and `any of (3)`; nothing in the newsroom's 44 specs read the old labels.
- **Files modified:** `examples/effect-ui-newsroom/src/client/devtools.ts`
- **Commit:** `af82b76ae`

**2. [Rule 3 - Blocking] The replay test does not pin one flip**
- **Found during:** Task 2
- **Issue:** the plan expects "one flip", but the server's log is shared by every spec, so `publishArticle` has a variable number of recorded decisions (3, 7 and 8 were seen), and a draft that adds a role leaf (`anyOf` with `reader`) asks what no record answered, so replay leaves those records out as `UnrecordedLeaf` and flips nothing.
- **Fix:** the draft is `not(hasRole("editor"))`, which asks only the leaf every record answered; the spec reads `N changed of M compared` from the summary, requires exactly N flip rows and that one of them names `yasmine`, the reader the test refused. No literal time is read.
- **Files modified:** `examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts`
- **Commit:** `735b40604`

**3. [Rule 3 - Blocking] The coverage test resets the window**
- **Found during:** Task 2
- **Issue:** with no reset, the page's own `readArticle` decisions and the earlier specs' reach all four nodes, so no row is `not reached this session`.
- **Fix:** Coverage on, `Reset coverage` confirmed, then a reader (in the `request` fixture's own cookie jar, so the dock's session stays the editor's) reads a published article: `2 of 4 nodes of readArticle` are reached, the rest carry `.qd-cov--unreached` and the words. A single read counted as two decisions, so the spec pins the node count and not the decision count.
- **Commit:** `735b40604`

**4. [Rule 3 - Blocking] The widening's witness is set by the Simulator's form**
- **Found during:** Task 2
- **Issue:** the plan reads "the widening's affected line naming that persona's id". The affected line reads `Reaches any subject holding role reader.` and names no persona; the persona is on the `Witness:` line, and which subject is the witness depends on the log (it was `yasmine`, then `omar`).
- **Fix:** the spec fills the Simulator as `yasmine` holding `reader` asking `publish` before the draft is loaded; that question is the first the diff asks (carry note 58: rows follow origin order), so the row reads `through reader` and `Witness: yasmine · publish`, whatever else the log holds.
- **Commit:** `735b40604`

**Total deviations:** 4 auto-fixed (1 Rule 2, 3 Rule 3). **Impact:** the plan's claims all hold; the replay and the witness are worded as the dock words them and not as the plan guessed.

## Owner-approved expectation changes

None. No existing test or e2e expectation was changed.

## Findings for the phase review

- **A named pin's export is always `it.effect.skip`.** `pinCase` sets `reproduces: false` for a `Named` pin (ExportTest.ts, "the dock holds no body to run it against"), and `ExportTest.test.ts` pins that ("is not run, so it does not reproduce"). The text then says "The dock's own run of this question did not give that outcome, so the case is skipped, never asserted", which is not true of a pin the dock could run: the newsroom's pin of omar holding editor asking to publish is allowed under the catalog's policy. The golden is therefore the skipped catalog form, as the dock writes it. If a named pin should export as a running test, the dock would resolve the name through `declared` before running it; that is a product change and was not made here.
- **An unexplained witness.** With nothing in the Simulator's form, a draft `anyOf(editor, reader)` over `publishArticle` once listed one widening `through reader` whose witness read `omar · no action · no resource: denied under the loaded policy, allowed under the draft`. Omar holds `editor`, which the loaded policy allows. It could be a recorded question whose seed dropped the role or a weakening; not investigated.
- **One `GET /api/articles/:id` counted as two decisions** in the coverage row (`reached by 2 decisions` after a single read with the window reset).

## Authentication Gates

None.

## Known Stubs

None created. `.planning/WINDOWS.md` rows for earlier plans' stubs (Copy as test handlers and others) are other plans'.

## Threat Flags

None. The plan's threats hold: T-125-84 by the auditor test (the withheld sentence is present for the auditor and absent for the editor), T-125-85 by the 3299 and 3298 throwaway config removed in the same command, T-125-SC no package installed.

## Notes for later plans

- 125-32/34: the newsroom's suite is now 44 specs (33 chromium, 11 development); the plain page's is 35; the Next newsroom's is 39 chromium and 5 development.
- `node scripts/e2e.mjs` run directly exits 1 without a message, because it calls `playwright` through `execFileSync` and the binary is only on `PATH` under `pnpm`; run it as `pnpm exec node scripts/e2e.mjs`.
- `playwright test <file> --project=development` needs the `=`: `--project` takes several values and swallows a following path.
- The effect-ui example's e2e log is shared by every spec in the run, and the development server is one process: a spec that needs a count of recorded decisions reads it from the dock.
- The export golden is the skipped catalog form; if the finding above leads to a change in how a named pin exports, `golden/pin-export.txt` is the one e2e file that moves.

## Self-Check: PASSED

- `examples/effect-ui-newsroom/e2e/dev/policy-work.spec.ts`, `examples/effect-ui-newsroom/e2e/dev/golden/pin-export.txt`: present.
- Commits `af82b76ae` and `735b40604` are ancestors of HEAD; `git rev-list --count 1a5f97bc3..HEAD` is 2.
- `/usr/bin/grep -n "testExport" examples/effect-ui-newsroom/src/client/devtools.ts` prints one line; the spec holds `StrengtheningWithheld`'s sentence, `.qd-cov--unreached`, `pin-export.txt` and `Replayed`; `125-25-STOP.md` does not exist (it is `125-25-STOP-overridden.md`).
- `test ! -e examples/nextjs-newsroom/playwright.3299.config.ts` exits 0.
