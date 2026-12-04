---
phase: QD-119-example-app
plan: 07
subsystem: examples
tags: [effect-ui, newsroom, vite, playwright, chromium, e2e, node-server, bundle]

requires:
  - phase: QD-119-example-app
    provides: "plans 01 to 06: the member, the per-request page handler, sessions, the 200-row desk, the guarded routes, the publish flow, switching and the browser entry"
provides:
  - "vite builds the client bundle (hashed entry, manifest) and the runnable server (dist/server/main.js) from one config"
  - "src/server/main.ts, the example's only Node file: NodeHttpServer and NodeRuntime.runMain, PORT (3221), the client entry read from the manifest through FileSystem"
  - "assetsLayer: dist/client under /assets, outside the page header wrapper; pages load the hashed entry as a module"
  - "a read-only window.newsroomE2e handle over the client's own bounded message log"
  - "playwright.config.ts and three specs (session, hydration, layout): 18 specs, every claim of EXAPP-01 to EXAPP-03 again in Chromium against the production build"
  - "the example's own check script (typecheck, test, build, playwright install, test:e2e), green"
affects: [QD-119-08, QD-119-09]

status: complete
requirements-completed: [EXAPP-01, EXAPP-02, EXAPP-03]
# EXAPP-04 is declared by this plan too, and by the DoD and docs plans after it: not marked here.
commits: 3
plan_head_before: c2c644dec9353536a584835333895568e93acdf7
plan_head_after: 53cbd4f4ad8058fbfae2bd992e43516d03c5bd37

actuals:
  tokens: 10900
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "the production build is what the e2e runs: node dist/server/main.js, never a dev server"
    - "a layer lives as long as the effect it is provided to, so the browser entry parks Effect.never inside the client layer's scope"
    - "the metadata a browser bundle may hold (listing.ts) is the source, and the server-held module with bodies (articles.ts) builds on it, so the bundle's import graph cannot reach a body"
    - "the e2e reads the adoption window from the client's own log through one read-only window handle, not from the network"

key-files:
  created:
    - examples/effect-ui-newsroom/vite.config.ts
    - examples/effect-ui-newsroom/playwright.config.ts
    - examples/effect-ui-newsroom/.gitignore
    - examples/effect-ui-newsroom/src/server/main.ts
    - examples/effect-ui-newsroom/e2e/session.spec.ts
    - examples/effect-ui-newsroom/e2e/hydration.spec.ts
    - examples/effect-ui-newsroom/e2e/layout.spec.ts
  modified:
    - examples/effect-ui-newsroom/package.json
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/src/server/page.ts
    - examples/effect-ui-newsroom/src/client/main.ts
    - examples/effect-ui-newsroom/src/domain/listing.ts
    - examples/effect-ui-newsroom/src/domain/articles.ts

key-decisions:
  - "The bundle carry-over is closed in the source: listing.ts now holds the 200 headlines and imports nothing; articles.ts adds the bodies and the canary on top of it and keeps every export it had. The client bundle's import graph reaches listing.ts and never articles.ts."
  - "The static files are a separate assetsLayer(root) that main.ts merges beside appLayer, and appLayer takes only the entry path (assetEntry). appLayer provides HttpServer.layerServices, whose FileSystem is a no-op that would shadow the platform's real one."
  - "main.ts types HttpRouter.serve's handler requirements the way toWebHandler does (net of what the layer provides), because serve's default asks for each service appLayer already provides."
  - "The e2e's pageshow claim is exercised twice: a real navigate-away-and-back (Chromium may evict a Cache-Control: no-store page from the back-forward cache when a cookie changes, so it may be a plain reload) and a deterministic dispatch of pageshow with persisted: true after the cookie changed out of the page's sight."

patterns-established:
  - "A spec records POST /__decide with DecisionsRequest's own schema and asserts by policy name, as the in-process harness does"

duration: ~25 min
completed: 2026-12-04
---

# Phase QD-119 Plan 07: The Production Build and Chromium Summary

**A Vite client bundle and server run as `node dist/server/main.js` on 3221, and 18 Chromium specs show the window, two requests, the hidden action, the forged 403, back after a switch, the fresh branch, the canary and the 375px layout against that build.**

## Accomplishments

- `pnpm --filter @qadi/example-effect-ui build` writes `dist/client` (one hashed entry, `.vite/manifest.json`) and `dist/server/main.js`. The server reads the manifest through `FileSystem`, puts the hashed entry in every page and serves `dist/client/assets` under `/assets` (immutable cache, outside the private-header wrapper).
- Session e2e: the served page carries `Cache-Control: private, no-store` and `Vary: Cookie`; the browser stores `qadi_session` (`httpOnly`, `secure`, `Lax`) and `qadi_subject` (`secure`, `Lax`, not `httpOnly`) and holds neither after sign-out. Chromium does store `Secure` cookies on `http://localhost:3221`.
- Hydration e2e, all against the production build: a seeded article page has re-check fetches and none `inWindow`; the editor's desk re-checks as two `POST /__decide` of 100 `editArticle` rows each; the publish button is absent for a reporter and a reader (JavaScript disabled, and hydrated) and present for an editor; a forged projection `/__decide` answers `SeededAllow` is refused 403 by `GET` and `POST …/publish`; after a switch `page.goBack()` shows the withheld article, no publish button and every request after the switch names the reporter's key; a `pageshow` after an out-of-sight cookie change switches the subject; a tampered `#state` renders one `main#content`, one `h1`, one toolbar; the canary is in no page, response body or message log for a reader and is in the author's page (the control).
- Layout e2e at 375px: no page scrolls sideways (desk, long-title article, the canary draft as its author, an unknown path), the long title is shown whole on the desk and on its page with no ellipsis, the desk table scrolls inside its own region, and the toolbar wraps with every control inside the viewport.

## Task Commits

1. Task 1 (tracer): `f73abee8` feat(119-07): the production build, served in Chromium
2. Task 2: `2d1022cc` test(119-07): every claim again in Chromium
3. Task 3: `53cbd4f4` test(119-07): the narrow layout, and the example's check green

Commits is 3 (measured with `git rev-list --count c2c644de..HEAD` before this SUMMARY's own commit). The Task 1 tracer's `<verify>` (`playwright test e2e/session.spec.ts`: 1 passed; `pnpm lint` exit 0) was re-run end to end before Task 2 expanded.

## Results the plan asked for

- **`.oxlintrc.json` did not change.** `pnpm lint` exits 0 and reports nothing under `examples/effect-ui-newsroom`: `dist/` is gitignored and root `oxlint` respects it (the plan's assumption held).
- **`dist/client` search** (`grep -rlF` over every file, counting files): `CANARY` 0, `QADI_SUBJECT_SECRET` 0, `The body of` 0, `Karim's draft` 0, `Nadia's unpublished` 0, `A published piece with a very long` 0; `desk report` (the listing's own title text) is present, so the search could find text. `HMAC`/key never reaches the bundle: `main.ts` of the client imports no server module.
- **e2e pass counts:** `pnpm --filter @qadi/example-effect-ui check` ran typecheck, vitest (12 files, 70 tests passed), the build and Playwright: **18 passed** (session 1, hydration 14, layout 3), exit 0.
- **`pnpm check:pr`** exit 0 on the first run (the `EngineAgreement` flake did not occur, so no rerun). Last lines of `reports/119-07-check-pr.log`:

```
[run-check 18/18] pnpm surface:self-test
> node scripts/surface-diff.mjs --self-test
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] The browser entry ended the client layer's scope, so no re-check ever ran in a browser**
- **Found during:** Task 2 (the desk's two-POST spec saw no request)
- **Issue:** 119-06's `src/client/main.ts` provided `clientLayer(...)` to `start(...)` and then waited on `Effect.never` outside the provide. A layer lives as long as the effect it is provided to, so the decisions layer was closed as soon as hydration returned: 200 `FetchStarted` entries were logged, no `fetch` was ever made, and the page kept its seeds forever. The in-process harness keeps the layer alive until the re-check settles, which is why nothing before this plan could see it.
- **Fix:** `Effect.andThen(start(...), Effect.never)` inside the provide. No other file changed for it.
- **Files modified:** `src/client/main.ts`
- **Verification:** the window and desk specs now see the re-check (and nothing `inWindow`); all 18 specs pass.
- **Committed in:** `2d1022cc`

**2. [Rule 3 - Blocking] Plan acceptance "no `from \"node:` under `src/`" cannot hold beside `NodeHttpServer`**
- **Found during:** Task 1
- **Issue:** `NodeHttpServer.layer` takes the server to listen with, and the only source of one is `node:http`'s `createServer` (no `@effect/platform-node` export wraps it). The plan's own D-06 makes `src/server/main.ts` the one Node file.
- **Fix:** `main.ts` imports `createServer` from `node:http` and nothing else under `src/` imports a Node built-in or `@effect/platform-node` (a comment in `app.ts` that named the package was reworded, so that grep prints 1). The criterion's count is 1 (`main.ts`), not 0; its intent (the app layer is runtime-neutral) holds.
- **Files modified:** `src/server/main.ts`, `src/server/app.ts` (comment)
- **Committed in:** `f73abee8`

**3. [Rule 3 - Blocking] The static files are a separate layer, not an `appLayer` option**
- **Found during:** Task 1
- **Issue:** the plan has `appLayer({ assets: { root, entry } })` mount `HttpStaticServer`. `appLayer` provides `HttpServer.layerServices`, whose `FileSystem` is a no-op, which would shadow the platform's real one.
- **Fix:** `appLayer` takes `assetEntry` (the path every page loads); `assetsLayer(root)` is exported from `app.ts` and merged by `main.ts`. Tests pass neither, so they stay runtime-neutral and unchanged.
- **Files modified:** `src/server/app.ts`, `src/server/page.ts`, `src/server/main.ts`
- **Committed in:** `f73abee8`

**4. [Rule 3 - Blocking] The bundle carry-over needed `listing.ts` and `articles.ts` swapped**
- **Found during:** Task 1 (the plan's own carry-over)
- **Issue:** `listing.ts` imported `articles.ts` (bodies and `CANARY`), and `App.ts` imports `listing.ts`, so the browser bundle's import graph reached every body.
- **Fix:** `listing.ts` is now the source of the 200 headlines (and `ARTICLE_STATUSES`, `ArticleStatus`, `Headline`, the three named headlines) and imports nothing; `articles.ts` adds bodies and the canary and re-exports what it had. Every export of both files is unchanged in name and shape (`Headline` is a type alias, not an interface, because the desk's props are read as a record); no test changed. Proved by the `dist/client` search above, not by stripping output.
- **Files modified:** `src/domain/listing.ts`, `src/domain/articles.ts`
- **Committed in:** `f73abee8`

**5. [Rule 3 - Blocking] `.gitignore` for Playwright output**
- **Issue:** `test-results/` and `playwright-report/` were not ignored (the Next.js example has its own `.gitignore` for them).
- **Fix:** `examples/effect-ui-newsroom/.gitignore` with `dist/`, `playwright-report/`, `test-results/`.
- **Committed in:** `f73abee8`

---

**Total deviations:** 5 (1 bug, 4 blocking). **Impact on plan:** each was needed to make the production build run or to prove a claim; no scope growth, no change under `packages/`, no existing expectation, budget row, rule or plant changed. The plan's `files_modified` also lists `app.ts` and `page.ts` for the entry option (done) and `.oxlintrc.json` (not needed).

## Issues Encountered

- One of the 70 vitest tests failed once in a single run of the example's suite, before any later change, and passed in the five runs after it (the example's own `check` and `check:pr` included). The failing test was not captured, so the cause is unknown; no test was edited. Worth watching if it recurs.
- `NODE_ENV` is never set by any script or config of the example. `vite build` uses its own default mode for the client bundle (which resolves `effect/ui`'s `#ui/dev` to the off form); a development-mode client build was tried while debugging deviation 1 and behaved the same, so none of the e2e claims depend on the development checks.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-119-19: the key is read inside `appLayer` as `Config.Redacted` and `main.ts` never sees it; the `dist/client` search found neither the variable's name nor any body. T-119-20: `HttpStaticServer.layer` resolves paths under `dist/client/assets` only, mounted outside the page wrapper. T-119-21: `window.newsroomE2e` answers `{ inWindow, trigger }` per decisions fetch and the log the client already holds, and is on the production page by design. T-119-SC: `@playwright/test` is the 1.65.0 the Next.js example already installs; no package entered the lockfile (`git diff` of `pnpm-lock.yaml` is empty).

## Self-Check: PASSED

Created files exist (`vite.config.ts`, `playwright.config.ts`, `.gitignore`, `src/server/main.ts`, `e2e/session.spec.ts`, `e2e/hydration.spec.ts`, `e2e/layout.spec.ts`) and commits `f73abee8`, `2d1022cc`, `53cbd4f4` are ancestors of HEAD; every task's acceptance greps pass (`goBack` 2, `inWindow` 1, `javaScriptEnabled: false` 1, `declare global` 1, `localhost:3221` in the Playwright config, `scrollWidth` and `375` in the layout spec, `@effect/platform-node` named in one file under `src/`); each of the three commits carries exactly one `Co-Authored-By: Claude Sonnet 5.5` line.
