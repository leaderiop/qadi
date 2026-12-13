---
phase: QD-127-beyond-the-browser
plan: 38
subsystem: testing
tags: [merge-gate, surface-diff, gate-14, examples, playwright, mutation, close-out]

requires:
  - phase: QD-127-beyond-the-browser
    provides: "plans 01 to 37: the CLI, the served dock, the MCP server, the joins, the records and the mutation runs (127-37-mutation.sha)"
provides:
  - "127-surface-after.json: the built tree's public surface, equal to the 21 names 127-surface-expected.txt pre-stated"
  - "every pnpm check step but pnpm example and pnpm mutation green, stepwise, vitest capped at six workers"
  - "the three examples green with the owner's tunnel (3211, 3212) untouched; the Next e2e from a throwaway 3299/3298 copy, deleted"
  - "gate 14 calls every value this phase publishes from @qadi/devtools through the packed root"
affects: [phase-127-close, phase-review, verify-work]

actuals:
  tokens: 32331
  tasks: 3
  commits: 2
plan_head_before: 518e36ef48815d0385318242f140ebf3623d8c72
plan_head_after: f5dd77d9e2517be37074ff1740443dd53541b202

tech-stack:
  added: []
  patterns:
    - "a stepwise merge gate: check's steps read from package.json, pnpm example and pnpm mutation left out, coverage and test:bdd substituted with --maxWorkers=6 after their scripts are checked unchanged"

key-files:
  created:
    - .planning/phases/QD-127-beyond-the-browser/127-surface-after.json
  modified:
    - scripts/check-package-install.mjs

key-decisions:
  - "Gate 14's DEVTOOLS_RUNTIME_PROBES gains every value this phase published that it did not call: the joins (causedBy, CausedBy, COMMAND_INDEX_BOUND, the plan-38 carry note) and the later headless names (runPins, PIN_TEXT_BOUND, simulate, remedyRunOf, RemedyRun, CatalogueWire), so deleting a call fails node scripts/check-package-install.mjs"
  - "Mutation was not rerun: no file under packages/*/src, packages/cli/island or stryker*.mjs changed since 0df1dac44 (127-37-mutation.sha); node scripts/check-mutation-files.mjs passes on plan 37's reports"
  - "The joins ran (no 127-joins-deferred.md), so the compare was held to 127-surface-expected.txt, the full 21-line list"

patterns-established:
  - "The Effect UI newsroom's e2e step runs as pnpm exec node scripts/e2e.mjs outside its pnpm check script, so node_modules/.bin (playwright) is on PATH as the script itself expects"

requirements-completed: [DVCLI-01, DVCLI-02, DVCLI-03, DVCLI-04, DVMCP-01, DVMCP-02, DVMCP-03, DVJOIN-01, DVJOIN-02]

coverage:
  - id: D1
    description: "The surface compare of 127-surface-base.json with the built tree reports 21 differences, its sorted ADDED lines equal 127-surface-expected.txt, no REMOVED, KIND or ENTRY line, and no @qadi/cli entry"
    requirement: DVCLI-04
    verification:
      - kind: other
        ref: "node scripts/surface-diff.mjs compare 127-surface-base.json 127-surface-after.json (2>&1), count and sorted-line diff against 127-surface-expected.txt"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every pnpm check step except pnpm example and pnpm mutation passes, in order, every vitest run capped at six workers"
    verification:
      - kind: other
        ref: "/tmp runner over package.json scripts.check (18 steps, each exit 0)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The three examples pass: plain page on 3231, the Effect UI newsroom on 3221/3222 with its CLI and joins specs, the Next newsroom's typecheck, tests, build and both e2e projects on 3299/3298"
    requirement: DVJOIN-02
    verification:
      - kind: e2e
        ref: "examples/effect-ui-newsroom e2e (71 passed, incl. e2e/cli-devtools.spec.ts and e2e/dev/joins.spec.ts)"
        status: pass
      - kind: e2e
        ref: "examples/nextjs-newsroom playwright.3299.config.ts chromium (41 passed) and development (8 passed)"
        status: pass
      - kind: e2e
        ref: "pnpm --filter @qadi/example-plain-page check (46 passed)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Gate 14 calls each value this phase publishes from @qadi/devtools through the packed root"
    requirement: DVMCP-01
    verification:
      - kind: integration
        ref: "node scripts/check-package-install.mjs (12 packages, 789 runtime exports)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Mutation on the tree that ships: plan 37's six runs measured it, and every per-file floor holds"
    verification:
      - kind: other
        ref: "node scripts/check-mutation-files.mjs (68 files in 5 suites at 80 or more) with git diff --quiet 0df1dac44 -- packages/*/src stryker*.mjs"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-13
status: complete
---

# Phase 127 Plan 38: The final full gate Summary

**The phase's public surface moved by exactly the 21 names ADR-QD-249 stated. Every `pnpm check` step (with the examples run stepwise in place of `pnpm example`) passes, the three examples pass with 3211 and 3212 untouched, and gate 14 now calls each new `@qadi/devtools` value through the packed root.**

## Performance

- **Duration:** 13 min
- **Started:** 2026-12-13T14:36:59Z
- **Completed:** 2026-12-13T14:50:09Z
- **Tasks:** 3
- **Files modified:** 2 (one created, one modified)

## Accomplishments

- `127-surface-after.json` holds 1393 exports over 15 entries. The compare against `127-surface-base.json` prints `surface-diff: 21 difference(s)`, every line an `ADDED` line of `127-surface-expected.txt`. It has no `REMOVED`, `KIND` or `ENTRY` line, and the snapshot has no `@qadi/cli` entry, because that package is bin-only.
- The merge gate ran stepwise with every vitest run capped at six workers. All 18 steps exited 0 (table below).
- All three examples passed, including the newsroom's CLI spec and joins spec. The Next e2e ran from the throwaway 3299/3298 config, which was deleted in the same run.
- Gate 14 (`node scripts/check-package-install.mjs`) now runs the phase's headless pins, simulation, remedy and join values through the packed `@qadi/devtools` root.

## Task Commits

1. **Task 1: The surface compare end to end** - `6ce79fa42` (chore). The tracer gate (auto mode) re-ran `<verify>`, it passed, and the plan expanded.
2. **Task 2: Every merge-gate step and the three examples** - `f5dd77d9e` (test). This is the gate 14 probe addition (deviation 1). The steps themselves write no file.
3. **Task 3: Mutation on the tree that ships** - no commit. Plan 37's runs stand at `0df1dac44`.

## Merge-gate steps (`pnpm check`, stepwise, in order)

The step list was generated from `package.json` `scripts.check` by the plan's own node program. That program checks three scripts still read as they do today (`coverage` = `vitest run --coverage`, `test:bdd` = `pnpm --filter @qadi/features test`, `features` `test` = `vitest run`) and that no other step's script runs vitest. It exited 0.

| # | Step (as run) | Exit | Duration |
|---|---------------|------|----------|
| 1 | `pnpm typecheck` | 0 | 4 s |
| 2 | `pnpm lint` | 0 | 5 s |
| 3 | `pnpm circular` | 0 | 2 s |
| 4 | `pnpm test:tstyche` (both passes) | 0 | 33 s |
| 5 | `pnpm exec vitest run --coverage --maxWorkers=6` (for `pnpm coverage`; 688 files, 13880 tests passed, 3 skipped) | 0 | 80 s |
| 6 | `pnpm --filter @qadi/features exec vitest run --maxWorkers=6` (for `pnpm test:bdd`; 38 files, 608 tests) | 0 | 4 s |
| 7 | `pnpm spec:examples` | 0 | 1 s |
| 8 | `pnpm spec:verify:strict` (`bash spec/scripts/verify-traceability.sh --strict`, PASS 21, FAIL 0, SKIP 0) | 0 | 104 s |
| 9 | `pnpm spec:gates` (gate 11, `node scripts/check-dod-table.mjs`) | 0 | 1 s |
| 10 | `pnpm spec:claims` (gate 12, `node scripts/check-devtools-claims.mjs`) | 0 | 0 s |
| 11 | `pnpm spec:api` (gate 13, `node scripts/check-api-surface.mjs`) | 0 | 1 s |
| 12 | `pnpm spec:package` (gate 14, `node scripts/check-package-install.mjs`, 12 packages, 789 runtime exports) | 0 | 32 s |
| 13 | `pnpm example` → run stepwise below | 0 | see below |
| 14 | `pnpm mutation` → not rerun, see Task 3 | 0 (plan 37) | n/a |
| 15 | `pnpm spec:website-examples` | 0 | 2 s |
| 16 | `pnpm website` | 0 | 5 s |
| 17 | `pnpm spec:publish` | 0 | 1 s |
| 18 | `pnpm bench:self-test` | 0 | 0 s |
| 19 | `pnpm surface:self-test` | 0 | 0 s |
| 20 | `pnpm bench:criteria:self-test` | 0 | 1 s |

## Examples (in place of `pnpm example`)

| Step | Exit | Duration |
|------|------|----------|
| `pnpm --filter @qadi/example-plain-page check` (port 3231, 46 passed) | 0 | 27 s |
| effect-ui `pnpm typecheck` | 0 | 1 s |
| effect-ui `pnpm exec vitest run --maxWorkers=6` (18 files, 96 tests) | 0 | 13 s |
| effect-ui `pnpm build:e2e` | 0 | 1 s |
| effect-ui `pnpm build:dev` | 0 | 1 s |
| effect-ui `node ../../scripts/check-bundle-sentinel.mjs dist-e2e/client` | 0 | 0 s |
| effect-ui `node scripts/e2e.mjs`, first attempt (outside pnpm: `playwright` not on PATH) | 1 | 0 s |
| effect-ui `pnpm exec node scripts/e2e.mjs` (3221/3222; 71 passed, incl. `e2e/cli-devtools.spec.ts` and `e2e/dev/joins.spec.ts`) | 0 | 79 s |
| next `pnpm typecheck` | 0 | 0 s |
| next `pnpm exec vitest run --maxWorkers=6` (10 files, 62 tests) | 0 | 3 s |
| next `pnpm build` | 0 | 5 s |
| next `playwright test --config playwright.3299.config.ts --project chromium` (3299; 41 passed) | 0 | 21 s |
| next `playwright test --config playwright.3299.config.ts --project development` (3298; 8 passed) | 0 | 7 s |

The plan's shape check on the three examples' scripts exited 0, so they still read as the plan expects. Before the runs, 3221, 3222, 3231, 3298 and 3299 were all free, so nothing had to wait. After the runs none was listening, and `playwright.3299.config.ts` no longer exists. **Nothing was started, probed or stopped on 3211 or 3212.** The Next example's committed `playwright.config.ts` was used only as the `sed` source, and its own `check` and `test:e2e` were never run.

## Task 3: mutation

`git diff --quiet 0df1dac44 -- packages/*/src stryker*.mjs` exits 0, and so does the same check over `packages/cli/island`. So plan 37's six runs measured the tree that ships, and Stryker was not rerun. `node scripts/check-mutation-files.mjs` exits 0 on the existing reports: 68 files in 5 suites at 80 or more. Plan 37's suite scores were cli 97.84, devtools 92.91, devtools-ui 92.11, http 92.72, react 96.83 and effect-ui 95.07. Per-file scores below 100:

- **cli:** ExitCode 96.15, Credentials 98.55, Files 94.59, devtools/Guards 97.78, devtools/Proxy 96.55, mcp/CheckTools 95.56, mcp/WhoCanTool 97.92, mcp/Assertions 97.62, mcp/DiffTool 91.21. Every other cli file, island/Session.ts included, is at 100.
- **devtools-ui:** AccessView 88.65, MatrixGrid 83.17, WhoCanView 91.40, SandboxView 96.21, LaneView 98.36, SandboxAnnouncements 88.00, TraceChip 94.12, SandboxController 89.29, SandboxLive 83.87, BannerHost 85.54, TimeTravelLive 92.55, Stylesheet 90.91. FaultsView and JoinsLive are at 100.
- **devtools:** Grants 92.31, Candidates 95.74, MeasuredUnder 96.36, Matrix 87.44, MatrixSession 87.92, MatrixText 94.57, WhoCan 92.70, WhoCanSession 89.79, WhoCanText 99.06, PortFaults 97.78, Sandbox 91.84, ObservedResources 89.29, SandboxHolds 92.86, Coverage 91.90, LogLine 98.70. CommandIndex, CatalogueWire, CliText, Verdict and the faults and sandbox text and session modules are at 100.
- **effect-ui:** SandboxSeamLive 94.94.
- **react:** SandboxSeamLive 87.80, SandboxRead 96.00.

## Expected surface files

Neither file was edited in this plan: `git diff --quiet HEAD` on both exits 0. Three commits have touched them. Each cites the `ccr-surface` row, CCR-QD-575.

| Commit | Plan | Change | `ccr-surface` |
|--------|------|--------|---------------|
| `205f7e302` | 127-02 | Wrote both lists (17 and 13 names) and ADR-QD-249's Surface section | CCR-QD-575 (cited by role, `ccr-surface`, until its README row existed) |
| `d9887c00f` | 127-25 | `runPins`, `PIN_TEXT_BOUND` join both lists | CCR-QD-575 (overview Change History 1.643) |
| `70656e415` | 127-35 | `RemedyRun`, `remedyRunOf` join both lists (the carry note naming plans 35/38) | CCR-QD-575 (commit body) |

The phase also added `simulate` and `SimulationOptions`, but they were in the plan-02 list from the start as a planner addition recorded under `ccr-surface`.

## The orchestrator's nine resolutions and the plans that used them

| # | Resolution | Plans |
|---|------------|-------|
| 1 | DVCLI-04: the bin imports platform-node subpaths plus one `node:http` `createServer`, under `CLI_BIN_BUDGET` | 01 (ADR), 08 (the bin, DVCLI-04 wording), 09, 18 (the budget row and §13c) |
| 2 | `redis` installed as the platform's peer, never loaded; gate 14 asserts it | 01 (ADR-QD-250), 08, 10 (gate 14 check 3l: "no redis resolved", seen in this run's gate 14 output), 32 |
| 3 | `whyNot` is its own grant for the MCP only; the dock and `qadi explain` keep why-not under read | 01, 02, 03 (`whyNotRoute`, capability), 21 and 23 (`toolGrant`), 36 |
| 4 | The diagnostics `deployment` key, additive | 04 (wire), 05, 10 (gate 14 probe `Deployment`), 12, 27 (mode), 33, 35, 36 |
| 5 | DVJOIN-01: the chip copies and identifies the trace, proven the same trace; "opens" amended | 33 (chip, requirement wording), 34 (browser proof), 35 (records, ROADMAP criterion) |
| 6 | `DockModelInputs.commands`, a `ModelBounds` row, `logLine` with `causedBy`, additive | 05 and 06 (`logLine`), 14 (`qadi tail`), 31 (`CommandIndex`, `causedBy`, the bound row), 32, 34 |
| 7 | The agreement corpus gains `mcp` | 26 (the `mcp` member), 29, 35 |
| 8 | The root `build` gains the island bundling step, with ADR-QD-049 amended | 01 (ADR-QD-049 rev 1.1), 17 (`build:island`), 30 |
| 9 | The MCP's strict default redaction (resource ids only, subject attributes dropped) | 22 (`McpRedaction`, `--redact`), 23, 24, 35, 36 |

## The planner's recorded deviations and their outcome

- **The draft and call bounds are CLI constants, not `ModelBounds` rows.** Plan 27 put the draft bounds in `packages/cli/src/Bounds.ts` (`DRAFT_COUNT_BOUND = 16`, `DRAFT_TEXT_BOUND = 100_000`), and plan 28 did the same for the call bounds (10 s deadline, 60 per minute, 4 concurrent). `ModelBounds` is `@qadi/devtools`' published model, and the overlay and the call bounds belong to the CLI alone. Outcome: held. Each constant is pinned by name and value, and `Drafts.ts` and `CallBounds.ts` are at 100 in the mutation floor.
- **The published `simulate` and pins names.** Plan 24 published `simulate` and `SimulationOptions` (on the plan-02 list). Plan 25 published `runPins` and `PIN_TEXT_BOUND` and added them to both lists. Plan 15's `RemedyRun` and `remedyRunOf` joined both lists in plan 35. Outcome: the compare equals the list. In this plan, gate 14 began calling each of these values through the packed root.
- **The catalogue bound's row.** Plan 07 recorded a deviation from D-15: `CATALOGUE_TEXT_BOUND` stays beside the codec and is not a `ModelBounds` row, because the dock model never holds the file's text. It is recorded in ADR-QD-249 rev 1.3 and CCR-QD-575. Outcome: held. `CatalogueWire.ts` is at 100 in the mutation floor, and gate 14 probes `CATALOGUE_TEXT_BOUND` and `CatalogueWire`.
- **The joins ran.** No `127-joins-deferred.md` exists. Plans 31 to 34 ran, so the compare was held to the full list.

No release, `changeset version`, publish or push was made. No requirement was marked complete in REQUIREMENTS.md: the orchestrator does that at phase close.

## Carry notes acted on

| Note | Action |
|------|--------|
| Plan 38: gate 14 `DEVTOOLS_RUNTIME_PROBES` may need `CommandIndex`, `causedBy`, `COMMAND_INDEX_BOUND` | Added `causedBy`, `CausedBy` and `COMMAND_INDEX_BOUND` (`CommandIndex` is a type and is used to type the consumer's index). Also added the phase's other unprobed values (deviation 1). Commit `f5dd77d9e`. |
| Plans 35/38: `RemedyRun`, `remedyRunOf` on both expected lists | Already done by plan 35 (`70656e415`, CCR-QD-575). The compare confirms it. |
| Close-out: `check-mutation-files.mjs` must pass after full runs (cli Mode, Drafts, CallBounds; devtools-ui sandbox and joins; devtools Grants, CommandIndex) | Plan 37's full runs include them, and `node scripts/check-mutation-files.mjs` exits 0. |
| Close-out: `stryker.cli.mjs` lists `PolicyRef.ts` and `CheckTools.ts` twice; `Explain.test.ts:367` no-control-regex warning | Both already fixed in `9b03fb9ea` (127-37). `mutate` has no duplicate, and `oxlint packages/cli` reports nothing. |
| Close-out regression: the newsroom server binds 127.0.0.1 | Already in place (`4d23eb2a3`). The e2e ran against it. |
| Plan 38: include `e2e/dev/joins.spec.ts` in the regression run | Ran under the `development` project, 3 cases passed. |
| Any plan: cli tests from the repo root; a published signature change runs `pnpm test:tstyche` | No signature changed. `pnpm test:tstyche` ran as step 4 anyway. |

## Files Created/Modified

- `.planning/phases/QD-127-beyond-the-browser/127-surface-after.json`: the built tree's public surface.
- `scripts/check-package-install.mjs`: nine new `DEVTOOLS_RUNTIME_PROBES` names, two new `VALUE_PROBES` numbers, and a consumer block that calls each.

## Decisions Made

- The gate 14 probe list was widened to every value this phase published, not only the three the carry note named. Plan 10's rule was "this phase's new `@qadi/devtools` values, each exercised once through the packed artifact", and the six later names were simply never added to the list.
- Mutation was not rerun, because no mutated source changed since the measured sha.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing critical] Gate 14 did not call nine of this phase's published `@qadi/devtools` values**
- **Found during:** Task 2, before the gate run (carry note for plan 38)
- **Issue:** `DEVTOOLS_RUNTIME_PROBES` held plan 10's five names. The joins (`causedBy`, `CausedBy`, `COMMAND_INDEX_BOUND`) and the later headless names (`runPins`, `PIN_TEXT_BOUND`, `simulate`, `remedyRunOf`, `RemedyRun`, `CatalogueWire`) shipped with no call through the packed root, so a build that dropped one would still pass.
- **Fix:** Added each name to the list, added the two numbers to `VALUE_PROBES`, and wrote a consumer block that calls each. That block runs a pins file with and without the catalogue that names a pin (2 passed, then 1 passed and 1 unresolved), simulates a policy (Allow), plans and verifies a recorded denial's remedies (Planned with runs > 0, then Verified), joins a record to its Command and reads both reasons none is named, and decodes a catalogue with `CatalogueWire`. The first gate run failed to type-check because `PinPolicy.Named` needs `pinnedAt`. That was fixed in the same commit.
- **Files modified:** `scripts/check-package-install.mjs`
- **Verification:** `node scripts/check-package-install.mjs` exits 0 (34 s), and passed again as step 12 of the stepwise gate.
- **Committed in:** `f5dd77d9e`

**2. [Rule 3 - Blocking] The newsroom's e2e step needs `node_modules/.bin` on PATH**
- **Found during:** Task 2
- **Issue:** The plan's command runs `node scripts/e2e.mjs` outside pnpm. `e2e.mjs` calls `execFileSync("playwright", …)`, which fails with ENOENT and exits 1 silently. Inside the example's `pnpm check`, pnpm puts `.bin` on PATH.
- **Fix:** Ran the step as `pnpm exec node scripts/e2e.mjs`. The command is otherwise the same and now runs in the same environment `pnpm check` gives it. No file changed.
- **Verification:** 71 passed in 79 s.
- **Committed in:** none (no file change)

---

**Total deviations:** 2 auto-fixed (1 missing critical, 1 blocking)
**Impact on plan:** The probe widening makes gate 14 cover the whole of the phase's new surface. The PATH fix only reproduces what `pnpm check` already does. Neither expected surface file and no test expectation changed.

## Issues Encountered

- `pnpm lint` exits 0 with 61 warnings, all in files this plan did not touch, for example `scripts/check-package-install.mjs:1006`'s useless escapes and `packages/core/test/ResourceWire.test.ts`. They are out of scope and were not fixed.

## Next Phase Readiness

- Phase 127 is done by `pnpm check`'s definition: every step but `pnpm example` (run stepwise in its place) and `pnpm mutation` (measured at `0df1dac44`) passes, and the surface is exactly as stated.
- For the phase review: the judgement items the carry notes leave open are unchanged by this plan. They are `WhoCanTool`'s placeholder inputs, `causedBy` on a record with no trace id, the dock redraw on an index change, the reload attribution in `cli-devtools.spec.ts`, and the 5xx probe exit class.

## Self-Check: PASSED

- FOUND: `.planning/phases/QD-127-beyond-the-browser/127-surface-after.json`
- FOUND: `6ce79fa42`, `f5dd77d9e` (ancestors of HEAD)
- Both expected surface files untouched (`git diff --quiet HEAD` exits 0)
- `127-surface-after.json` has no `@qadi/cli` entry (the acceptance check exits 0)
- `examples/nextjs-newsroom/playwright.3299.config.ts` absent

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-13*
