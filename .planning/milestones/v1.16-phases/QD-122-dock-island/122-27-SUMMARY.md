---
phase: QD-122-dock-island
plan: 27
subsystem: example-effect-ui
tags: [effect-ui-host, devtools-mount, decision-log, devtools-routes, gate-registry, e2e, dvisl-08, dvisl-07]

requires:
  - phase: QD-122-dock-island
    provides: "devtoolsMount at @qadi/devtools-ui/effect-ui (plan 25), the Guards tab's not-locatable listing (plan 20), the owner's unlocatable-effect-ui choice (plan 06), the React host and its e2e approach (plan 26)"
provides:
  - "examples/effect-ui-newsroom serves a decision log and the devtools routes behind devtools:read"
  - "the client hands decisionLayer({ gates }) and the dock one gate registry"
  - "src/ui/Devtools.ts: the host element carrying devtoolsMount, bare on the server and the client"
  - "e2e/devtools.spec.ts (4 specs) and test/devtools-routes.test.ts (2 tests)"
  - "e2e/decideQuiet.ts: the wait the example's specs use instead of networkidle"
affects: [QD-122 plan 30 (documents devtoolsMount's shape and the questions derivation), plan 28 (Chromium focus and axe), plan 34]

key-files:
  created:
    - examples/effect-ui-newsroom/src/domain/devtools.ts
    - examples/effect-ui-newsroom/src/client/devtools.ts
    - examples/effect-ui-newsroom/src/ui/Devtools.ts
    - examples/effect-ui-newsroom/test/devtools-routes.test.ts
    - examples/effect-ui-newsroom/e2e/devtools.spec.ts
    - examples/effect-ui-newsroom/e2e/decideQuiet.ts
    - .planning/phases/QD-122-dock-island/122-27-base.sha
  modified:
    - examples/effect-ui-newsroom/package.json
    - pnpm-lock.yaml
    - examples/effect-ui-newsroom/src/domain/users.ts
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/src/client/start.ts
    - examples/effect-ui-newsroom/src/client/main.ts
    - examples/effect-ui-newsroom/src/ui/App.ts
    - examples/effect-ui-newsroom/e2e/hydration.spec.ts
    - examples/effect-ui-newsroom/e2e/layout.spec.ts
    - examples/effect-ui-newsroom/README.md

key-decisions:
  - "The owner chose option 1 on 2026-12-06: the existing specs' wait changes, their assertions and titles do not"
  - "The editor persona (Omar) holds devtools:read; the reporter, the reader and a request with no session are refused 403"
  - "The Guards tab's questions are derived from the registered gates (each Ref resolved through the catalog, once per question), because Effect UI has no atom set to read them from"
  - "The dock's options sit in one module-level slot set by the browser entry, because a view reads no service"

requirements-completed: []

metrics:
  duration: "about 2 hours, including the checkpoint"
  completed: 2026-12-06

actuals:
  tokens: 30000
  tasks: 3
  commits: 4

status: complete
commits: 4
plan_head_before: c0d152aa8f7bb249a88c8f467ea011d656fdd6f4
plan_head_after: f26150f39ccd28319952030d24d968171e366dee
---

# Phase QD-122 Plan 27: The Effect UI host mounts the dock through `devtoolsMount` Summary

**The Effect UI newsroom logs its decisions, serves `devtoolsRoutes` behind `devtools:read`, registers its gates in one registry the dock also holds, and mounts the dock with `devtoolsMount` on a bare host element; a real browser proves the stream, the refusal and the Guards tab's not-locatable listing.**

`requirements-completed` is empty on purpose: the orchestrator marks DVISL-08 and DVISL-07 (the brief said not to run `requirements.mark-complete`). DVISL-07's on-page outline of an Effect UI `Can` is the known gap plan 06 recorded: this plan proves the listing, never an outline.

## What was built

**Task 1 (tracer), `70e1325ef`.** `app.ts` builds one decision log per app build (`makeDecisionLog`, environment `Server`, capacity 500), merges `log.layer` into the standing services, and mounts `devtoolsRoutes(readDevtools, canReadDevtools, log)`. `src/domain/devtools.ts` holds the `devtools:read` permission and the policy that checks it. The editor persona holds the permission. `test/devtools-routes.test.ts`: the reporter, the reader and a request with no session are refused 403 by all three routes (the status the Next.js example's e2e expects), and the editor's backlog grows after an article read and every element decodes with `decodeStoredRecord`.

**Task 2, `739d74078`.** `main.ts` makes one `makeGateRegistry()`, hands it to `clientLayer({ gates })` and to the dock's options. `src/ui/Devtools.ts` renders one `div`, identical on the server and in the browser, and attaches `devtoolsMount({ options })` only when the browser entry has set the options (server renders and in-process tests set none, so no dock starts there). A mount never runs on the server, so adoption sees the same markup.

**Task 3, `7f99d5223` and `f26150f39`.** `e2e/devtools.spec.ts` has four specs: the server markup carries the bare `<div data-testid="devtools-host"></div>` and the island draws inside it after the browser mounts it; the editor reads `Server` rows in the Log; the reporter reads the "The decision stream refused this viewer (403)." region; the Guards tab lists each `Can` as `not locatable: headless, it has no node of its own`, its highlight control is `aria-disabled`, and pressing Lens draws no box. The README has a "The devtools dock" section.

## Personas used

The editor (Omar, `devtools:read` added to his subject), the reporter (refused) and, in the route test, the reader and an anonymous request (refused). The plan's "chief-editor" maps to the editor.

## Hydration outcome with gates registered

No adoption failure. With `decisionLayer({ gates })` and the dock mounted, and the stream temporarily removed, `hydration.spec.ts` and `layout.spec.ts` passed 21 of 21; with the stream, the whole suite passes (below). Plan 06's `unlocatable-effect-ui` means a registered Effect UI gate renders no marker, so the plan's client-only-marker risk could not arise.

## Checkpoint, and the owner's choice

With the dock live, the editor's page holds the `/__decisions` stream open for as long as it lives. Fourteen existing specs sign in as the editor and then called `page.waitForLoadState("networkidle")`, which never settled: 14 failed, 8 passed. Not caused by hydration or `gates`. The checkpoint listed four options; **the owner chose option 1 on 2026-12-06: change the wait.** The other options (opt-in mount, a fourth persona, a lazily connecting island) were not taken.

## Changed spec helpers (assertions and titles unchanged)

| File | Helper | Old wait | New wait |
| ---- | ------ | -------- | -------- |
| `e2e/hydration.spec.ts` | `settled` | `await page.waitForFunction(... decisionFetches().length > 0)` then `await page.waitForLoadState("networkidle")` | the same `waitForFunction`, then `await decideQuiet(page)` |
| `e2e/layout.spec.ts` | `settled` | the same pair, ending in `networkidle` | the same `waitForFunction`, then `await decideQuiet(page)` |

`decideQuiet` (`e2e/decideQuiet.ts`) tracks the page's `POST /__decide` requests through `page.on('request')`, `requestfinished` and `requestfailed` (listeners attached before `page.requests()` is read), and resolves once none is in flight for a 500 ms quiet window. No fixed sleep. It ignores `/__decisions`. The two doc comments above the helpers now say "its decisions requests are quiet (the dock's stream stays open)". No `expect`, no title and no other line of either file changed (`git diff` is the import, the two comments, and the two wait lines). `session.spec.ts` has no `networkidle` and is unchanged. `decideQuiet.ts` is a new shared file the owner's note did not name, so the two helpers do not duplicate it.

## Deviations from Plan

**1. [Plan file list] `api.ts` and `session.ts` were not modified.** The routes and the log are in `app.ts`, beside `decisionsRoute`. Three files the list does not name were added: `src/domain/devtools.ts` (permission and policy), `src/client/devtools.ts` (the dock's options) and `e2e/decideQuiet.ts`.

**2. [Persona mapping]** "chief-editor" is the editor persona; `permissions: [permissionKey(readDevtools)]` was added to Omar's subject.

**3. [Rule 2 - Missing] The Guards tab lists a guard only under an asked question.** An Effect UI gate has no `atoms.asked()`, so with no `questions` the tab says "No atom set was handed" and lists nothing, though the status strip counts the gates. `src/client/devtools.ts` derives `questions` from the registered gates: each `GatePolicy.Ref` is resolved through `catalog.resolve`, and one question stands for every gate with the same `gateKeyOf`. This may belong in `@qadi/effect-ui` as a helper; plan 30's documentation should mention it.

**4. [Rule 3 - Blocking] A module-level options slot.** A view reads no service, so `src/ui/Devtools.ts` holds the dock's options in one module-level `let`, set once per page load by `main.ts`. It carries the comment `shortcut: one module-level slot, set once per page load; a host that mounts several apps in one document would pass the options as a prop instead.`

**5. [Known limit] A subject switch needs a reload.** The stream opens as the session that loaded the page; switching persona in-app does not reopen it. The README says so.

**6. [Note] Bundle size.** The dock adds React to the client bundle: the e2e client build is about 1.0 MB, 329 KB gzipped (the server bundle about 2.7 MB). `test/Bundle.test.ts` still passes. The dock is in the bundle for every visitor with no production gate (Phase 123's work, as the plan flags).

**7. [Interpretation] The existing 3 e2e specs of the plan's Task 2 acceptance** (`git diff` of `hydration`, `layout`, `session` empty) now holds for `session.spec.ts` only; the other two changed their wait by the owner's choice, above.

## Verification (gate table)

| Command | Exit |
| ------- | ---- |
| `pnpm typecheck` | 0 |
| `pnpm exec vitest run` (479 files, 10,843 tests) | 0 |
| `pnpm test:tstyche` | 0 |
| `node scripts/check-house-style.mjs` | 0 |
| `pnpm spec:api` | 0 |
| `pnpm spec:package` | 0 |
| `pnpm test:bdd` | 0 |
| `pnpm build` | 0 |
| example `typecheck`, example `test` (14 files, 79 tests) | 0 each |
| example e2e, whole suite: 22 existing + 4 new (port 3221, free) | 0 (26 passed) |

`pnpm typecheck` and the house-style gate were re-run after the final commit. The other repo-wide gates ran before the wait change, which touches only the example's e2e files. `pnpm-lock.yaml` gained only the two workspace links (`@qadi/devtools`, `@qadi/devtools-ui`). Port 3211 was not used (this example serves on 3221), and no process I did not start was touched.

## Known Stubs

None.

## Threat Flags

None new. T-122-62: `devtoolsRoutes` is behind `devtools:read`, proven by the route test (403 for reporter, reader, anonymous) and the browser's refusal card. T-122-63: the log has a fixed capacity of 500. T-122-SC: only two workspace links were added to the lockfile.

## Self-Check: PASSED

- Files exist: `src/domain/devtools.ts`, `src/client/devtools.ts`, `src/ui/Devtools.ts`, `test/devtools-routes.test.ts`, `e2e/devtools.spec.ts`, `e2e/decideQuiet.ts`, `122-27-base.sha`.
- Commits `70e1325ef`, `739d74078`, `7f99d5223` and `f26150f39` are ancestors of HEAD.
- `git rev-list --count` from the ledger base to `f26150f39` is 4, matching `commits`.
