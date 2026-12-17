---
phase: QD-127-beyond-the-browser
plan: 37
subsystem: testing
tags: [mutation, stryker, cli, mcp, devtools, devtools-ui, http, per-file-floor]

requires:
  - phase: 127-36
    provides: every CLI, MCP and joins module of the phase in place, with its stryker scope entries (plans 11 to 33)
provides:
  - fresh full Stryker reports for cli, devtools, devtools-ui, http, react and effect-ui, every break held
  - node scripts/check-mutation-files.mjs passing (68 files in 5 suites at 80 or more)
  - CatalogueWire.ts, LogLine.ts and CliText.ts in the devtools per-file floor (D-41)
  - 127-37-mutation.sha naming the commit the runs measured
affects: [127-38 regression gate, phase review]

actuals:
  tokens: 6900
  tasks: 3
  commits: 4
plan_head_before: 9e6e5275a0ef7082c3f83fe0a54478b7bc713cf7
plan_head_after: 97fdb3cbaa70cc35110e64f5664f21d6dbb2c288

tech-stack:
  added: []
  patterns:
    - "A field-kind mutant of untrusted(text, kind) is killed by an input past that kind's bound, asserting truncated: true; a ref the parameter admits by length reaches the id bound once its controls are escaped"
    - "A layout's optional section is pinned by an exact slice of its lines, so an extra or a missing line is caught"

key-files:
  created:
    - .planning/phases/QD-127-beyond-the-browser/127-37-mutation.sha
  modified:
    - stryker.cli.mjs
    - stryker.devtools.mjs
    - scripts/check-mutation-files.mjs
    - packages/cli/test/Credentials.test.ts
    - packages/cli/test/ExitCode.test.ts
    - packages/cli/test/Explain.test.ts
    - packages/cli/test/ExplainLayout.test.ts
    - packages/cli/test/Upstream.test.ts
    - packages/cli/test/devtools/Guards.test.ts
    - packages/cli/test/mcp/Assertions.test.ts
    - packages/cli/test/mcp/CheckTools.test.ts
    - packages/cli/test/mcp/DiffTool.test.ts
    - packages/cli/test/mcp/Drafts.test.ts
    - packages/cli/test/mcp/PolicyRef.test.ts
    - packages/cli/test/mcp/WhoCanTool.test.ts
    - packages/http/test/DevtoolsRoutes.test.ts

key-decisions:
  - "A survivor that no input can tell apart from the original (an equivalent mutant) is recorded with its reason and left; no source was changed to remove one, no file left a scope, no floor or threshold moved and no Stryker disable comment was added"
  - "The three new devtools modules needed no new case: CatalogueWire 100, CliText 100, LogLine 98.70 with one equivalent survivor"
  - "stryker.http.mjs found the why-not route's devtoolsRoutes wiring untested (mounted or not, and its default policy); a DevtoolsRoutes case now holds it, as the who-can wiring already was"

patterns-established:
  - "Run the six floored configs back to back, one Stryker process at a time, then node scripts/check-mutation-files.mjs, then record the measured commit"

requirements-completed: [DVCLI-01, DVCLI-03, DVCLI-04, DVMCP-02, DVMCP-03]

coverage:
  - id: D1
    description: "The CLI's pure modules are each at or above 80 in a full stryker.cli.mjs run (97.84 overall), survivors killed by new cases"
    requirement: DVCLI-01
    verification:
      - kind: other
        ref: "pnpm exec stryker run stryker.cli.mjs (third run, 13:47 local): every one of 28 files at 80 or more"
        status: pass
      - kind: unit
        ref: "pnpm exec vitest run --project cli --maxWorkers=6: 42 files, 797 tests"
        status: pass
    human_judgment: false
  - id: D2
    description: "CatalogueWire, LogLine and CliText held at the devtools per-file floor; the joins' modules (CommandIndex, JoinsLive, TraceChip) at or above 80 in the full runs"
    requirement: DVMCP-03
    verification:
      - kind: other
        ref: "pnpm exec stryker run stryker.devtools.mjs (92.91) and stryker.devtools-ui.mjs (92.11)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Every floored config and stryker.http.mjs run fresh, node scripts/check-mutation-files.mjs passes, and the measured commit is recorded"
    requirement: DVCLI-04
    verification:
      - kind: other
        ref: "node scripts/check-mutation-files.mjs: 68 file(s) in 5 suite(s) at 80 or more"
        status: pass
    human_judgment: false
  - id: D4
    description: "The why-not route devtoolsRoutes mounts is guarded by the read and why-not permissions together"
    requirement: DVMCP-02
    verification:
      - kind: unit
        ref: "packages/http/test/DevtoolsRoutes.test.ts#whyNot given: /__why-not is served behind the read and why-not permissions together, 204 to a holder of both only"
        status: pass
    human_judgment: false

duration: 2h 15m
completed: 2026-12-13
status: complete
---

# Phase 127 Plan 37: The mutation runs Summary

**Six fresh Stryker runs with every break held, the CLI suite from 94.26 to 97.84 by new cases on 51 survivors, the three new devtools modules on the per-file floor, the why-not route's wiring now tested, and the measured commit recorded in `127-37-mutation.sha`.**

## Performance

- **Duration:** 2h 15m (about 2h of it Stryker wall time)
- **Started:** 2026-12-13T12:19:42Z
- **Completed:** 2026-12-13T14:35:00Z
- **Tasks:** 3
- **Files modified:** 17

## Accomplishments

- `stryker.cli.mjs`, three full runs: 94.26 (80 undetected), 97.32, then 97.84 (29 undetected, each listed below as equivalent or as not reachable through the test doubles). Every one of the 28 floored files is at or above 80.
- `stryker.devtools.mjs`: CatalogueWire.ts, LogLine.ts and CliText.ts joined `perFileFloor` and the `EXPECTED_FLOOR` row. The model glob already mutated them.
- Six configs ran fresh: cli 97.84, devtools 92.91, devtools-ui 92.11, http 92.72, react 96.83, effect-ui 95.07. Then `node scripts/check-mutation-files.mjs` passed: 68 files in 5 suites at 80 or more.
- `127-37-mutation.sha` names `0df1dac44`. No file under `packages/*/src` or `packages/cli/island` changed in this plan, so every run measured that commit's sources.

## Per-file scores (the JSON reports)

**`stryker.cli.mjs`** (final run): Credentials 98.55, Escape 100, TerminalText 100, Untrusted 100, ToolGrant 100, Mode 100, Proxy 96.55, Guards 97.78, ExitCode 96.15, CallBounds 100, PolicyRef 100, Flags 100, Upstream 100, Files 94.59, TailLine 100, ExplainLayout 100, Secret 100, Upstreams 100, McpRedaction 100, ListDecisions 100, ExplainTool 100, CheckTools 95.56, WhoCanTool 97.92, Assertions 97.62, DiffTool 91.21, Inputs 100, Drafts 100, island/Session 100.

**`stryker.devtools.mjs`:** CatalogueWire 100 (16/16), CliText 100 (74/74), LogLine 98.70 (76/77), CommandIndex 100 (28/28). The lowest floored file is Matrix.ts at 87.44.

**Joins:** they ran, since `127-joins-deferred.md` does not exist. CommandIndex 100, `joins/JoinsLive.ts` 100 (1/1), `state/TraceChip.ts` 94.12. None is under 80.

**`stryker.devtools-ui.mjs` floor:** MatrixGrid 83.17, SandboxLive 83.87, BannerHost 85.54, SandboxAnnouncements 88.00, AccessView 88.65, SandboxController 89.29, Stylesheet 90.91, WhoCanView 91.40, TimeTravelLive 92.55, TraceChip 94.12, SandboxView 96.21, LaneView 98.36, JoinsLive 100, FaultsView 100.

**Other floors:** react SandboxSeamLive 87.80 and SandboxRead 96.00. effect-ui SandboxSeamLive 94.94. http WhyNotRoute 100.

## Task Commits

1. **Task 1: the CLI's mutation run, survivors killed** - `9b03fb9ea` (test)
2. **Task 2: the devtools modules on the floor** - `7a4fad083` (test)
3. **Deviation: the why-not wiring in http** - `0df1dac44` (test)
4. **Task 3: the measured tree** - `97fdb3cba` (chore)

## Survivors killed, by module

Each new case fails on the mutant it was written for and passes on the code.

- **Credentials:** a carriage return inside a `QADI_HEADERS` value is refused. The mutant dropped the `$` anchor of `/\r$/`, so the `\r` was stripped and the line was admitted.
- **ExitCode:** a failure whose `_tag` is an array is not a refusal. The mutant dropped the `typeof` check, and `["PortInUse"]` converts to the key `PortInUse`.
- **Guards:** a foreign Origin on the page route is refused with 403. The old Origin tests hit `/qadi-cli/config`, whose secret check also answers 403, so a guard that never read `origin` passed them. A new case also checks that only a 405 carries `allow`.
- **Upstream:**
  - a 400 is `Refused`, and `Response.error()` is `Redirected` 0;
  - an `http:` upstream is refused when any header in the list is a credential, not only when all are (`some` mutated to `every`);
  - each URL-rule refusal states its cliText sentence.
- **ExplainLayout:** the layout of a denial with no blockers, no unmeasured branch and nothing omitted is pinned line by line. So is a reading that ends at its trace. A remedy gets the combined lead only when it is combined and has a branch rank.
- **Assertions, CheckTools, WhoCanTool, Drafts, PolicyRef, DiffTool:** each `untrusted(text, kind)` whose input can pass its bound now has a case with `truncated: true`. This covers pin labels and details, unresolved reasons, field names, duty ids and attributes, path labels, closest branches, failure sentences, joined draft names and compared refs. An unknown ref is also capped: 100 control characters fit the 256-character parameter but come to 600 once escaped.
- **Drafts:** each draft tool's call-log line names that tool.
- **DiffTool:**
  - a `to` that names a draft is compared as that draft;
  - a `to` that names a ref keeps the policy's own draft out of the comparison;
  - a catalogue policy the records already hold adds no second revision.

## Survivors left (29 in cli, each with its reason)

- **Equivalent:**
  - Credentials L100 `colon <= 0`: the empty name is refused by `TOKEN_NAME` either way.
  - ExitCode L167: `Runtime.defaultTeardown` exits a success with 0 as well.
  - Guards L51 `request.host === undefined`: `includes(undefined)` is false either way.
  - Proxy L71 and L118: a regex test of `"undefined"` fails, and `upstreams[undefined]` is undefined.
  - Assertions L26: a `Fail` row always carries an expectation.
  - CheckTools L238: a draft implies the overlay.
  - CheckTools L244 (two mutants): the answer schema drops a `Failed` answer's `at` when it is encoded at the MCP boundary.
  - CheckTools L159: an error tag comes from a closed, short set.
  - DiffTool L237:49: `draftOf` of no overlay answers none.
- **Not reachable from a string:** Files L125 (two mutants). `decodeStoredPins` of text answers only `Stored` or `Unreadable`.
- **WhoCanTool L133:** the placeholder grants that `answerOf` never reads. This is the open phase-review item. The mutant was left for that review, not changed here.
- **DiffTool:**
  - L84 (two mutants): no `#` in a ref, which the evaluator always writes as `name#hash`.
  - L96 and L190: an obligation entry in the timeline, which the fixture upstream records none of.
  - L104: the revision sort. The timeline is already in time order.
  - L110, L121, L122 and L127: the `nodeAt` walk and branch fallbacks.
  - L135, L136, L140 and L142: field-kind literals on the dock's sentences, which never reach the 1024 reason bound.
  - L216 (two mutants): the timeline capacity, which only more than `DEFAULT_TIMELINE_CAPACITY` records would show.
- **devtools LogLine L79:** an obligations entry has no `decision` field, so the mutant reads `undefined` either way.

## Decisions Made

- Equivalent and unreachable mutants are recorded, not suppressed: no Stryker disable comment, no floor or threshold lowered, no file left a scope. No source file was changed.
- The joins ran, so their three modules were read from this plan's full runs. Each is at or above 80, so the plan-stop rule did not trigger.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 2 - Missing test] The why-not route's devtoolsRoutes wiring was untested**
- **Found during:** Task 3 (`stryker.http.mjs`)
- **Issue:** three mutants of `DevtoolsRoutes.ts` L143/L147 survived: the route mounted or not, and its default policy `allOf([policy, hasPermission(whyNot.permission)])` replaced by `&&` or an empty `allOf`. With the empty `allOf`, a holder of the why-not permission alone would be answered.
- **Fix:** a DevtoolsRoutes case: a holder of read and why-not gets 204; read alone, why-not alone and an anonymous request get 403. It mirrors the existing who-can case, with two new fixture subjects.
- **Files modified:** packages/http/test/DevtoolsRoutes.test.ts
- **Verification:** a second `stryker.http.mjs` run killed all three (DevtoolsRoutes 81.82 to 85.71, overall 92.23 to 92.72)
- **Committed in:** 0df1dac44

**2. [Carry notes, close-out] The duplicate mutate pair and the lint warning**
- `stryker.cli.mjs`'s `mutate` listed `PolicyRef.ts` and `CheckTools.ts` twice (a mis-indented pair). The duplicate pair was removed; both paths stay listed once.
- `packages/cli/test/Explain.test.ts:367` had a `no-control-regex` warning. The regex is replaced by a char-code check that asserts the same thing: no code point under 0x20 in the line. It is not suppressed. That test was written in this phase (127-15), so this is a plan-directed update of a test written in this phase.
- **Committed in:** 9b03fb9ea

---

**Total deviations:** 2 (1 missing test added, 1 carry-note cleanup)
**Impact on plan:** None on scope. Both are tests or config; no source moved.

## Issues Encountered

- `stryker.http.mjs` also reports the `mounted` list's conditional rows in `DevtoolsRoutes.ts` (L153 to L157) as surviving. Applied by hand, the why-not row's mutant is killed by `DevtoolsCors.test.ts` ("DVMCP-02: an allowlisted origin preflights the why-not path"). So this is a Stryker instrumentation effect on the layer, not a missing test. The rows for diagnostics, remedies and who-can predate this phase. `DevtoolsCors.ts` (70.83) is not on any floor and was not touched.
- The devtools run took 59 minutes and the devtools-ui run 41 minutes. Each ran alone.

## Carry notes acted on

- **"Close-out: check-mutation-files.mjs exits 1 until a full stryker.cli.mjs run includes Mode.ts and Drafts.ts":** done. The full runs include Mode.ts (100), Drafts.ts (100) and CallBounds.ts (100), and the check passes.
- **"Close-out: duplicate mutate pair; Explain.test.ts:367 lint":** both done (deviation 2).
- **"Close-out: the devtools mutation report is a single-file CommandIndex.ts run":** the full `stryker.devtools.mjs` and `stryker.devtools-ui.mjs` runs were made before `check-mutation-files.mjs`.
- **"Plan 38: full Stryker runs must cover cli, devtools-ui and devtools":** done here on `0df1dac44`. Plan 38 can read `127-37-mutation.sha` rather than run them again, provided no source changes after it.
- **"Plan 22+: ToolGrant.ts surviving 401/403 mutant":** ToolGrant.ts is 100 (31/31), with no survivor, so nothing changed.
- **"Any plan: cli tests from the repo root":** followed. **"Any plan that changes a published signature: tstyche":** no signature changed; `pnpm test:tstyche` passed both passes (114 files) anyway.
- **Phase-review items** (WhoCanTool's placeholder grants, the 5xx probe class, causedBy on an untraced record, the reload attribution): not this plan's. The WhoCanTool L133 mutant remains as evidence for the first.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- Ready for 127-38. `127-37-mutation.sha` names `0df1dac44`, and every floored report on disk is from these runs. If plan 38 changes a file under a mutation scope, those reports are stale again.
- `pnpm typecheck` and `pnpm test:tstyche` exit 0. `node scripts/check-house-style.mjs` and `node scripts/check-dod-table.mjs` (gate 11) pass.
- No `DVCLI`/`DVMCP` requirement was marked complete in REQUIREMENTS.md: the orchestrator does that at phase close.

## Self-Check: PASSED

- FOUND: .planning/phases/QD-127-beyond-the-browser/127-37-mutation.sha
- FOUND: 9b03fb9ea, 7a4fad083, 0df1dac44, 97fdb3cba (each an ancestor of HEAD)
- `node scripts/check-mutation-files.mjs` exit 0; cli project 797 tests pass; `pnpm typecheck` exit 0; `pnpm test:tstyche` exit 0

---
*Phase: QD-127-beyond-the-browser*
*Completed: 2026-12-13*
