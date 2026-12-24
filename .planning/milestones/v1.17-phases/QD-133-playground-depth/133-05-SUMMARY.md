---
phase: QD-133-playground-depth
plan: 05
subsystem: playground
tags: [tabs, wai-aria, worker, request-lifecycle, sql, predicate-sql, presets-gate]
requires:
  - phase: QD-133-playground-depth
    provides: "plan 04: the worker's request kinds (run, sql, assertions, who, diff), runSql and runSqlPromise, limits.js; plan 03: the setField/getField helpers and the two Playwright projects"
provides:
  - "tabs.js: mountTabs, selectedTab, setStatus, byId, the TabController and StatusView typedefs"
  - "sql.js: sqlController, the first tab controller"
  - "page.js: a per-kind request lifecycle (one id counter, the newest request per kind, replies matched by id), Run = Result plus the shown tab, compute-on-select"
  - "view.js: statusLifecycleView, statusRefusedView, sqlView, an exported cutForNotice"
  - "playground.astro: the five-tab strip, five panels, #retry under the strip, the SQL panel, <template id=\"marks\"> with six marks, the workbench styles"
  - "[presets] holds D-07a: at least one preset compiles to SQL and at least one does not, with planted cases"
affects: [133-06, 133-07, 133-08, 133-09, 133-10]

requirements-completed: [PLAY-09]

actuals:
  tokens: 19000
  tasks: 3
  commits: 3
plan_head_before: f00ef6faafc6d59673bf4c80742dec325088f0c3
plan_head_after: 2ace0177000b235e45f4c4fe261a69587edd8848

tech-stack:
  added: []
  patterns:
    - "A tab controller is { kind, status, inputsKey(), request(), show(outcome), showLifecycle(kind, message) }; the page owns the worker, ids and caps and never renders a tab's answer"
    - "Requests are tracked per kind: outstanding Map(kind -> newest id), unanswered Map(id -> kind); a reply is routed by its id's kind and dropped unless it is that kind's newest"
    - "A worker-level state (stopped, crashed, not loaded) reaches every kind with an unanswered request, or the Result card when none is outstanding (a warmed worker)"
    - "Status blocks are written with createElement and a mark cloned from <template id=\"marks\">; the workbench styles are a second <style is:global> because Astro's scope attribute reaches only static markup"

key-files:
  created:
    - apps/website/src/playground/tabs.js
    - apps/website/src/playground/sql.js
    - apps/website/e2e/sql.spec.ts
    - apps/website/e2e/tabs.spec.ts
    - apps/website/test/workbench-view.test.ts
  modified:
    - apps/website/src/pages/playground.astro
    - apps/website/src/playground/page.js
    - apps/website/src/playground/view.js
    - apps/website/e2e/states.spec.ts
    - scripts/lib/website-presets.mjs
    - scripts/check-website-claims.mjs

key-decisions:
  - "The SQL tab's answered status is empty (display none) for a compiled fragment: the UI-SPEC gives no answered sentence for SQL, so nothing is invented; the fragment, its note and the constant sentence are the answer"
  - "The SQL panel notes use their own class (sql-note) rather than `.note`, so the 132 specs that count `.panel .note` stay untouched"
  - "The six marks are idle, attention, match, allow, deny, chosen; status blocks use the first two, later plans clone the rest"
  - "A failed or stopped request deletes the tab's last inputs key, so reselecting the tab asks it again (a lifecycle state is not an answer)"
  - "[presets] judges SQL under the postgres dialect only; the dialect does not change whether a policy compiles"

patterns-established:
  - "A plan 06 to 08 controller registers with controllers.set(controller.kind, controller) in page.js after currentFields, and fills its existing empty panel; selecting its tab then needs no further page.js change"
  - "Count requests in a spec with an init script that wraps Worker.prototype.postMessage and records message.kind (recordPosts in tabs.spec.ts)"

coverage:
  - id: D1
    description: "Choosing the SQL tab compiles the current policy in the worker and shows core's fragment and parameters, equal to Node for every dialect"
    requirement: PLAY-09
    verification:
      - kind: e2e
        ref: "apps/website/e2e/sql.spec.ts (the SQL tab shows core's fragment and parameters, 2 projects)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The strip is a WAI-ARIA manual-activation tablist with one tab stop, arrows with wrapping, Home and End, paired aria-controls and aria-labelledby, never in the URL, Result on every load; the strip and four panels are hidden without JavaScript"
    requirement: PLAY-09
    verification:
      - kind: e2e
        ref: "apps/website/e2e/tabs.spec.ts (the tab strip, without JavaScript; 2 projects)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A tab computes only when shown and asked: selecting posts one request, reselecting without an edit none, Run posts the run plus the shown tab, a dialect change one, a tab with no controller none"
    requirement: PLAY-09
    verification:
      - kind: e2e
        ref: "apps/website/e2e/tabs.spec.ts (when a tab computes; 2 projects)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Loading, Running, Stopped, Crashed (throw and defect), Not loaded (timeout with Retry loading under the strip, no Worker support) show in the SQL tab's block with 132's sentences, never red, the strip operable; a stale reply never repaints"
    requirement: PLAY-09
    verification:
      - kind: e2e
        ref: "apps/website/e2e/tabs.spec.ts (every lifecycle state shows in the SQL tab's block; 2 projects)"
        status: pass
    human_judgment: false
  - id: D5
    description: "Not compilable shows core's tag and message with no fragment; constant fragments say always true or false; zero, one and many parameters render as indexed rows with no value in the text; an empty policy is Refused and marks #policy"
    requirement: PLAY-09
    verification:
      - kind: e2e
        ref: "apps/website/e2e/sql.spec.ts (the SQL tab's states; 2 projects)"
        status: pass
      - kind: unit
        ref: "apps/website/test/workbench-view.test.ts (49 cases)"
        status: pass
    human_judgment: false
  - id: D6
    description: "[presets] fails when no shipped preset compiles to SQL, when every one does, when one is refused or has no outcome"
    requirement: PLAY-09
    verification:
      - kind: gate
        ref: "scripts/check-website-claims.mjs [presets] with 5 planted SQL cases and 2 loader cases (31 cases pass)"
        status: pass
    human_judgment: false

duration: 21min
completed: 2026-12-06
status: complete
---

# Phase 133 Plan 05: The workbench frame and the SQL tab Summary

**A five-tab WAI-ARIA workbench under the inputs, a per-kind worker request lifecycle in `page.js`, and the SQL tab end to end: the fragment and parameters are `compileSql`'s own string and values, or a named Not compilable refusal, pinned equal to Node in both projects, with `[presets]` holding that the shipped presets show both SQL answers.**

## Performance

- **Duration:** about 21 min
- **Tasks:** 3 of 3 (one tracer, one auto, one TDD-flagged auto)
- **Files:** 5 created, 6 modified
- **Tests:** `pnpm website` (typecheck, 202 vitest cases, build, 241 Playwright tests over both projects) rc 0; `node scripts/check-website-claims.mjs` rc 0

## The controller contract as built

```
TabController = {
  kind: string,                       // the request kind and the tab's name (tab-<kind>, panel-<kind>)
  status: HTMLElement,                // the tab's status block, for scrollIntoView
  inputsKey(): string,                // every input the answer depends on
  request(): { kind, input },         // the request to post now
  show(outcome): void,                // an answer into the panel
  showLifecycle(kind, message?): void // an evaluator state into the status block
}
```

`page.js` registers a controller with `controllers.set(controller.kind, controller)` (after `currentFields`, before `mountTabs`), so a tab plan adds a file and one line. The page keeps `outstanding` (kind -> newest id), `unanswered` (id -> kind, for the 3 s cap and kind routing), `lastKey` (kind -> inputs key of the last request) and `queued` (at most one per kind, posted on `ready` only if still newest). `ask(kind, input)` registers, starts the worker, posts or queues; `run()` asks `run` plus the shown tab; `onSelect` asks only when `inputsKey()` differs from `lastKey`; `failAll` reaches every kind with an unanswered request (or the Result card when none) and clears `lastKey` for them. `#result[aria-busy]` is `true` exactly while `outstanding` is non-empty. The single `runId` is gone.

## Request counts the compute-rule tests observed

| Action | Posted kinds (cumulative) |
|--------|---------------------------|
| select SQL | `sql` |
| select Result, select SQL, no edit | `sql` (none added) |
| edit policy, select SQL | `sql, sql` |
| Run with Result shown | `run` |
| then select SQL, Run | `run, sql, run, sql` |
| choose a dialect with SQL shown | one `sql` each (`sql, sql, sql` for MySQL then SQLite) |
| select Assertions, Diff, Who can (no controller yet), Result | none |

## SQL outcome per preset (postgres)

| Preset | Outcome |
|--------|---------|
| 1 editor-reads-title, 2 anonymous-denied | `NotCompilable` `PolicyNotTranslatable` (the policy restricts visible fields, and a predicate selects rows rather than columns) |
| 3 unwired-resolver-denies | `NotCompilable` `PolicyNotTranslatable` (relationship) |
| 4 suspended-editor-refused, 6 publish-needs-action | `Compiled` `FALSE`, no parameters, constant false |
| 5 author-edits-own-draft | `Compiled` `"authorId" = $1`, params `["u3"]` (MySQL `` `authorId` = ? ``, SQLite `"authorId" = ?`) |

Other cases pinned in `sql.spec.ts`: `{"_tag":"HasRole","role":"editor"}` compiles to `TRUE` (always true); `HasResourceAttribute` with `{ "_tag": "In", "values": ["alpha-1","beta-2","gamma-3"] }` compiles to `"status" IN ($1, $2, $3)` (MySQL `` `status` IN (?, ?, ?) ``) with three indexed rows; an empty policy is Refused and marks `#policy`.

## Budget

`[playground-budget] initial 9945 B, editor 97453 B, worker 69321 B, total 176719 B of 200,000 B gzip` (plan 04 end: 174,981 B; the initial chunk grew by the tab strip and SQL controller). `[effect-isolation]`, `[editor-isolation]` and the sink scan pass.

## Commands

- `pnpm --filter @qadi/website typecheck`: 0 errors, 0 warnings, 0 hints. `pnpm --filter @qadi/website exec tsc --noEmit -p .`: exit 0.
- `pnpm --filter @qadi/website exec vitest run test/workbench-view.test.ts`: 49 passed; `pnpm --filter @qadi/website test`: 202 passed over 10 files.
- `pnpm --filter @qadi/website build` then `playwright test e2e/sql.spec.ts` (18 passed over two projects), `e2e/tabs.spec.ts` (40 passed), `e2e/tabs.spec.ts e2e/states.spec.ts` earlier green apart from the two intended breaks below.
- `pnpm website < /dev/null`: rc 0, 241 Playwright tests passed.
- `node scripts/check-website-claims.mjs`: rc 0, `website-presets: self-check passed (31 cases)`, `[presets] 6 preset(s) evaluated by @qadi/core, every expected decision holds`.
- Planted-case probe (plan's verify one-liner): `25 cases, 0 misjudged`.
- `pnpm exec oxlint apps/website/src/playground apps/website/e2e apps/website/test scripts/lib/website-presets.mjs scripts/check-website-claims.mjs`: exit 0, no output.
- Acceptance greps: `id="tab-*"` 5; `id="marks"` 1; `data-mark=` 6; engine/effect/qadi imports in `tabs.js`, `sql.js`, `page.js` 0 each; `\brunId\b` in `page.js` 0; `"tab-result"` in `states.spec.ts` 1; arrow/Home/End mentions in `tabs.spec.ts` 9; `aria-busy` in `tabs.spec.ts` 6; `no preset compiles to SQL` and `every preset compiles to SQL` present; `runSql: engine.runSqlPromise` 1; `PolicyNotTranslatable` in `sql.spec.ts` 1.

## Task Commits

1. **Task 1 (tracer): the SQL tab compiles the policy in the worker and shows core's fragment** - `e8188af8` (feat)
2. **Task 2: the strip's keyboard, the compute rules and every lifecycle state per tab** - `9f4a8699` (test)
3. **Task 3: the SQL tab's states and copy, and the presets gate holding both SQL answers** - `2ace0177` (feat)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The focus-order edit moved from task 2 into task 1**
- **Found during:** Task 1 e2e run
- **Issue:** the tab strip puts `tab-result` between Copy link and the Explanation, so the 132 focus-order spec failed; task 1's verify needs the whole e2e suite green.
- **Fix:** `states.spec.ts` expected order gained `"tab-result"` in task 1's commit (the plan placed it in task 2).
- **Files modified:** `apps/website/e2e/states.spec.ts`
- **Commit:** `e8188af8`

**2. [Rule 1 - Bug] SQL notes broke a 132 spec through a shared class**
- **Found during:** Task 1 e2e run
- **Issue:** the SQL panel's notes used `.note` inside `.panel`, so the 132 test `locator(".panel .note")` matched four elements and failed strict mode.
- **Fix:** the SQL notes use `.sql-note` with the same colour and margin.
- **Files modified:** `apps/website/src/pages/playground.astro`
- **Commit:** `e8188af8`

### Plan-text adjustments

- **`data-mark=` count.** The acceptance grep counts lines containing `data-mark=` and must print 6, so the CSS selectors use `[data-mark~="..."]` (equivalent for a one-word value) and only the six template polygons carry `data-mark="`.
- **Workbench styles are a second `<style is:global>`.** The page script writes status blocks and parameter rows with `createElement`, and Astro's scope attribute reaches only static markup, so scoped selectors would not match them. The first `<style>` block is untouched.
- **TDD for task 3.** The gate rules and their planted cases landed in one commit with the SQL e2e, as the plan fixes one `feat` commit per task; no separate RED commit exists, and the planted cases were run green (25 cases, 0 misjudged) rather than red first.
- **Compiled SQL leaves `#sql-status` empty** (hidden). The UI-SPEC gives no "answered" sentence for SQL; inventing one would break "copy verbatim". A screen-reader user hears Running ("Compiling...") replaced by nothing, and the fragment is in a labelled focusable region. Flagged for plan 10's review rather than decided here.
- **A worker-level state with nothing outstanding reaches the Result card only** (the warm-up case: focus starts the worker, it never loads). A shown tab's block does not say so until the next request; the Result card does, as in 132.
- **The diff baseline flag** that plan 04 asked the page to clear when the worker restarts is plan 08's: no baseline exists in the page yet, and `stopWorker`/`failAll` are the two places it will hook.
- **Run rules.** Commits end with `Co-Authored-By: Claude Opus 5.5`; the ledger is `/private/tmp/claude-502/s/093317744701/scratchpad/plan-head-before-133-05`; `.planning/config.json` and `.planning/state.json` were left uncommitted; `PLAY-06` to `PLAY-10` stay open in `REQUIREMENTS.md` for the orchestrator.

**Total deviations:** 2 auto-fixed (1 blocking, 1 bug), 7 plan-text adjustments. **Impact:** none on scope; every change is inside the plan's files plus the one `states.spec.ts` line the plan itself names for task 2.

## Known Stubs

- `#panel-assertions`, `#panel-diff` and `#panel-who` are empty `role="tabpanel"` shells by design: plans 06 to 08 fill them and register their controllers. Selecting those tabs shows an empty panel and posts nothing until then.

## Threat Flags

None beyond the plan's register. T-133-14: every write is `textContent`, `createElement`, `cloneNode` of `#marks` or an attribute that is not a handler, and the sink scan passes over `tabs.js`, `sql.js`, `page.js`, `view.js` and the page. T-133-15: `#sql-text.textContent` equals `runSql`'s text byte for byte in all three dialects, and a refusal or Not compilable hides both panels. T-133-16: one outstanding newest request per kind, superseded replies dropped (stale-reply spec), the 3 s and 20 s caps per request.

## Issues Encountered

None.

## Next Phase Readiness

Ready for plan 06. Add `assertions.js` exporting a controller (`kind: "assertions"`, a `status` element, `inputsKey`, `request`, `show`, `showLifecycle`), register it in `page.js` beside `sql`, fill `#panel-assertions` in the page, and use `tabs.js`'s `setStatus` with `statusLifecycleView(kind, "Running {n} rows...", message)` and `statusRefusedView`. Note `markRefused` already accepts any outcome whose `_tag` is `Refused` and whose `input` is a left-column field; a `rows` or `subjects` refusal needs its own field marking.

## Self-Check: PASSED

- Created files exist: `tabs.js`, `sql.js`, `sql.spec.ts`, `tabs.spec.ts`, `workbench-view.test.ts`; commits `e8188af8`, `9f4a8699` and `2ace0177` are on `website`.
