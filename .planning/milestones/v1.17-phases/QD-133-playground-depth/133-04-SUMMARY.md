---
phase: QD-133-playground-depth
plan: 04
subsystem: playground
tags: [worker, engine, effect, predicate-sql, trace-diff, hostile-input]
requires:
  - phase: QD-133-playground-depth
    provides: "plans 01 to 03: the lazy editor, both e2e editor modes, the setField/getField helpers"
provides:
  - "engine.js: runSql, runAssertions, runWhoCan, makeDiffSession, their Promise wrappers, errorText and the exported refusal helpers"
  - "limits.js: MAX_INPUT_LENGTH, MAX_ROWS, MAX_SUBJECTS, importing nothing"
  - "worker.js: a closed request kind dispatch (run, sql, assertions, who, diff) with one input guard per kind and one diff session"
  - "page.js posts { id, kind: \"run\", input }"
affects: [133-05, 133-06, 133-07, 133-08, 133-09, 133-10]

requirements-completed: [PLAY-06, PLAY-07, PLAY-08, PLAY-09]

actuals:
  tokens: 40000
  tasks: 3
  commits: 3
plan_head_before: ea09ca026b02d813fcd71e608015156757dbe633
plan_head_after: 57a118d154c9834b62dcabfee7ddb2ade1a317c1

tech-stack:
  added: []
  patterns:
    - "Refused is generic over the field it names (JSDoc @template with a default), so a run keeps its four fields and a tab names its own narrower set"
    - "One decideScenario turns four strings into a decision; runPlayground and the diff session both read it, so a pin and a run cannot read the same text two ways"
    - "A diff baseline is a session closure (makeDiffSession); the engine holds no module state and the worker owns the one session"
    - "A plain-data difference row per TraceDifference kind, projected by a Match.tag chain ending in Match.exhaustive, with null for undefined"

key-files:
  created:
    - apps/website/src/playground/limits.js
    - apps/website/test/sql.test.ts
    - apps/website/test/assertions.test.ts
    - apps/website/test/who.test.ts
    - apps/website/test/diff.test.ts
    - apps/website/e2e/worker.spec.ts
  modified:
    - apps/website/src/playground/engine.js
    - apps/website/src/playground/worker.js
    - apps/website/src/playground/page.js
    - apps/website/src/playground/view.js
    - apps/website/test/hostile.test.ts

key-decisions:
  - "Row index is 0-based (RowDecided/RowRefused/RowFailed .index) and who-can position is 1-based, as the plan and research name them; plan 06's view adds 1 to a row for display"
  - "Refused is generic (default the four run fields) rather than widening PlaygroundField alone, because the page's markField and FieldRefused types read a run's refusal and must not admit subjects or rows"
  - "compare decides the four strings before answering NoBaseline, so a refused compare names its field even with no baseline"
  - "An element refusal in a who-can list keeps the decoder's reason and prefixes the message with Subject N: "

patterns-established:
  - "A reply keeps its 132 shape { type: \"outcome\", id, outcome }; ids are unique across kinds, so the page maps a reply to its kind by id (plan 05)"

coverage:
  - id: D1
    description: "runSql returns core's compiled text and parameters for every preset and dialect, constant only from the predicate's own tag, and every failure as NotCompilable with the error's tag and text"
    requirement: PLAY-09
    verification:
      - kind: unit
        ref: "apps/website/test/sql.test.ts (24 cases)"
        status: pass
    human_judgment: false
  - id: D2
    description: "runAssertions decides each row with decideSubject on its own, in input order, with a row's refusal or failure as that row's value and 21 rows refused TooMany"
    requirement: PLAY-06
    verification:
      - kind: unit
        ref: "apps/website/test/assertions.test.ts (13 cases)"
        status: pass
    human_judgment: false
  - id: D3
    description: "runWhoCan returns decideSubjects split into decided and failed with 1-based positions found by identity, refusing more than 100 entries before reading any and a bad element by its position"
    requirement: PLAY-08
    verification:
      - kind: unit
        ref: "apps/website/test/who.test.ts (9 cases)"
        status: pass
    human_judgment: false
  - id: D4
    description: "makeDiffSession keeps one baseline and returns core's trace differences and flip as plain rows, for every difference kind that can be built from a policy edit"
    requirement: PLAY-07
    verification:
      - kind: unit
        ref: "apps/website/test/diff.test.ts (22 cases)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Every new input's hostile vector resolves under 1,000 ms with Object.prototype unchanged"
    requirement: PLAY-06
    verification:
      - kind: unit
        ref: "apps/website/test/hostile.test.ts (13 new cases)"
        status: pass
    human_judgment: false
  - id: D6
    description: "The real module worker in Chromium answers every kind for every preset exactly as the same engine function in Node, and an unknown kind or bad input is a defect with its id"
    requirement: PLAY-09
    verification:
      - kind: e2e
        ref: "apps/website/e2e/worker.spec.ts (4 cases x 2 projects)"
        status: pass
    human_judgment: false

duration: 16min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 04: The worker's four workbench answers Summary

**The playground worker now answers SQL compile, assertion rows, who-can lists and a one-slot trace diff, every verdict, row, subject, difference and fragment coming from `@qadi/core` or `@qadi/predicate-sql`, pinned equal to core in Node and to Node in the real Chromium worker for every preset.**

## Performance

- **Duration:** about 16 min
- **Tasks:** 3 of 3 (one tracer, two TDD-flagged autos)
- **Files:** 6 created, 5 modified
- **Tests:** `pnpm website` ran typecheck, the vitest suite, build and 183 Playwright tests, all green

## Request and outcome shapes as built

Request: `{ id: number, kind, input }`, `kind` one of `run | sql | assertions | who | diff`. Reply: `{ type: "outcome", id, outcome }`, or `{ type: "defect", id?, message }`.

| kind | input | outcome |
|------|-------|---------|
| `run` | `{ policy, subject, resource, action }` | `Decided \| Refused \| Failed` (132) |
| `sql` | `{ policy, subject, action, dialect }` | `Compiled { text, params, constant: "true"\|"false"\|null } \| NotCompilable { error, message } \| Refused` |
| `assertions` | `{ policy, resource, action, rows: [{ subject }] }` | `Asserted { rows: RowDecided{index,verdict,reason\|null} \| RowRefused{index,input:"subject",reason,message} \| RowFailed{index,error,message} } \| Refused` |
| `who` | `{ policy, resource, action, subjects: string }` | `Answered { decided: [{position,id,verdict,reason\|null}], failed: [{position,id,error,message}] } \| Refused` |
| `diff` | `{ mode: "clear" }` or `{ mode: "pin"\|"compare", fields }` | `Pinned{verdict} \| Cleared \| NoBaseline \| Diffed{differences, flippedAt: string\|null} \| Refused \| Failed` |

`Difference` is a closed union keyed by `kind` over core's eight `TraceDifference` kinds; every row carries `kind`, `path` (the `tracePathKey` text), `policyTag`, then that kind's fields with `undefined` as `null` and an obligation as `{ id, advisory }`. `Refused.input` may now be `subjects` or `rows`, and `RefusalReason` gained `TooMany`; `view.js` has the sentence `TooMany: "has too many entries."`.

## The always-true policy the test found

`{"_tag":"HasRole","role":"editor"}` for a subject holding `editor` folds to `True`, so `runSql` answers `TRUE`, `params: []`, `constant: "true"` (a role the subject lacks gives `FALSE`/`"false"`). `{"_tag":"AllOf","policies":[]}` is not one: it is refused `Malformed` (missing `fieldStrategy`). No preset is constant-true; presets 4 and 6 are `FALSE`, preset 5 is `"authorId" = $1` / `` `authorId` = ? `` / `"authorId" = ?` with params `["u3"]`.

## Hostile vectors (Node, `vitest` verbose, one run)

| Vector | Outcome | Time |
|--------|---------|------|
| assertions: 20 rows of 65,000 characters | 20 `RowDecided` | 2.6 ms |
| assertions: 20 rows of 30,000 nested arrays | 20 `RowRefused` `TooDeep` | 23.2 ms |
| assertions: one row of 70,000 characters | `RowRefused` `TooLarge` | 0.3 ms |
| assertions: `__proto__` in a row's subject | `RowRefused` `Malformed`, the next row decided | 0.3 ms |
| subjects: a 5 MB string | `Refused` `TooLarge` | 0.2 ms |
| subjects: 30,000 nested arrays | `Refused` `TooDeep` | 2.5 ms |
| subjects: 9,000 empty objects | `Refused` `TooMany` | 1.1 ms |
| subjects: 100 subjects of 600 characters | `Answered`, 100 decided | 5.0 ms |
| subjects: `__proto__` at the top of an element | `Refused` `Malformed` | 0.2 ms |
| subjects: `__proto__` under `attributes` | `Answered`, decided `Allow` | 0.3 ms |
| baseline: a 200-deep policy | `Refused` `TooDeep` | 0.2 ms |
| baseline: a 5 MB policy | `Refused` `TooLarge` | 0.1 ms |
| baseline: `__proto__` in the policy | `Refused` `Malformed` | 0.1 ms |

Each asserts under 1,000 ms and that `Object.prototype` has the same own property names and no `admin`.

## Budget

`node scripts/check-website-claims.mjs`: `[playground-budget] initial 8207 B, editor 97453 B, worker 69321 B, total 174981 B of 200,000 B gzip` (plan start: total 168,818 B; the worker chunk now holds `@qadi/predicate-sql` and four more engine functions). `[effect-isolation]` and `[editor-isolation]` pass; `[presets]` passes; the sink scan in `sinks.test.ts` passes over the changed engine and worker.

## Commands

- `pnpm --filter @qadi/website exec vitest run test/sql.test.ts`, then `test/assertions.test.ts test/who.test.ts`, `test/diff.test.ts test/hostile.test.ts`: all pass (24, 22, 22 and 45 cases).
- `pnpm --filter @qadi/website test`: 8 files pass.
- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints (three times).
- `pnpm --filter @qadi/website build`, then `playwright test e2e/worker.spec.ts e2e/playground.spec.ts`: 18 passed after task 1; `worker.spec.ts` 6 then 8 passed after tasks 2 and 3.
- `pnpm website < /dev/null` (typecheck, test, build, `e2e` over both projects): rc 0 after each of tasks 1 and 3; the last run reported 183 Playwright tests passed.
- `node scripts/check-website-claims.mjs`: rc 0, the figures above.
- `pnpm exec oxlint apps/website/src/playground apps/website/test apps/website/e2e`: exit 0, no output.
- Acceptance greps: `limits.js` imports 0; `from "@qadi/predicate-sql"` once, in `engine.js` only; `kind: "run"` once in `page.js`; `JSON.parse|Schema.decode` 0 in `engine.js`; `decideSubject(` and `decideSubjects(` present; `indexOf(` 2, `.id ===` 0; `export const makeDiffSession` 1, `^let ` 0, `makeDiffSession()` in `worker.js` 1, `diffTraces(|flippedAt(|tracePathKey(` 4.

## Task Commits

1. **Task 1 (tracer): a SQL request travels through the real worker to core and back, equal to Node** - `b5ff4bc4` (feat)
2. **Task 2: rows and subject lists decided by core, each row on its own** - `5dcea4a6` (feat)
3. **Task 3: the diff session in the worker, and every new input's hostile vectors timed** - `57a118d1` (feat)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] Widening `PlaygroundField` alone broke the page's types**
- **Found during:** Task 2 typecheck
- **Issue:** adding `"subjects"` and `"rows"` to `PlaygroundField` made `page.js`'s `FieldRefused` input and `markField` fail `astro check`, since a run's refusal can name only four fields.
- **Fix:** `PlaygroundField` is the six-field bound as the plan says, a new `RunField` names the four, and `Refused` takes a JSDoc `@template` defaulting to `RunField`; the helpers are generic over the field, and each tab's outcome names its own set (for example `Refused<"rows" | "policy" | "resource" | "action">`). No page code changed.
- **Files modified:** `apps/website/src/playground/engine.js`
- **Commit:** `5dcea4a6`

**2. [Rule 1 - Bug] Test assumption: `{"id":5}` is a malformed resource**
- **Found during:** Task 2 test run
- **Issue:** core's resource wire accepts a numeric id, so the case decided rows instead of refusing.
- **Fix:** the test uses `"[]"`, which is refused `Malformed`.
- **Commit:** `5dcea4a6`

### Plan-text adjustments

- **TDD commit split.** Tasks 2 and 3 are `tdd="true"` but the plan fixes one `feat(133-04)` commit per task. Task 2 was run RED first (22 of 22 cases failed with `runAssertions is not a function` / `runWhoCan is not a function`, the planned symbols absent) and recorded here, but not committed separately, so no commit leaves the suite red. Task 3's engine was written before its tests (the shared `decideScenario` refactor had to land first), so it has no RED run; its tests compare against core's `diffTraces`/`flippedAt` through a generic projector that shares no per-kind code with the engine.
- **`UndeterminedChanged`** has no hand-built case: no policy edit short of a port-backed question produces it, and the `Match.exhaustive` chain makes a missing or new kind a type error.
- **Compare order.** `compare` decides before answering `NoBaseline`, so a refused or failed compare reports that (the plan lists only the valid-fields case).
- **Hostile table placement.** The new vectors are a second table in `hostile.test.ts` with a `prepare`/`check` shape (built before the clock, outcome checked by a function) because the 132 table's `input` plus `toMatchObject` cannot express "all 20 rows".
- **Run rules.** The plan's final commit uses `Co-Authored-By: Claude Opus 5.5`, and the commit ledger is `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-133-04` (the worktree's git directory belongs to the other checkout). `.planning/config.json` and `.planning/state.json` were left uncommitted. `PLAY-06` to `PLAY-09` stay open in `REQUIREMENTS.md` for the orchestrator.

**Total deviations:** 2 auto-fixed (1 blocking, 1 test bug), 5 plan-text adjustments. **Impact:** none on scope; all inside the plan's files.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-133-09 and T-133-10 are covered by the 13 hostile vectors; T-133-11 by `sql.test.ts` (a parameter value never appears in the text; an unsafe column is `PredicateNotRenderable`); T-133-12 by `worker.spec.ts` (unknown kind, bad shapes and bad modes are defects with their ids); T-133-13 by `structuredClone` round trips and a no-`undefined` walk in each suite.

## Issues Encountered

None.

## Next Phase Readiness

Ready for plan 05. The page must key replies by `(kind, id)` (ids are unique across kinds), post `{ id, kind, input }`, import limits from `limits.js` only, and clear its own baseline flag when the worker restarts, since the diff slot is lost with the worker.

## Self-Check: PASSED

- Created files exist: `limits.js`, `sql.test.ts`, `assertions.test.ts`, `who.test.ts`, `diff.test.ts`, `worker.spec.ts`; commits `b5ff4bc4`, `5dcea4a6` and `57a118d1` are on `website`.
