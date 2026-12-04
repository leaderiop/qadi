---
phase: QD-119-example-app
plan: 02
subsystem: examples
tags: [effect-ui, newsroom, ssr, hydration, a-for-b, decisions-route, vitest]

requires:
  - phase: QD-119-example-app
    provides: "plan 01: the workspace member, the catalog, the article fixtures"
provides:
  - "a per-request page handler and the decisions route in one runtime-neutral HttpRouter layer"
  - "the article page (publish gate, sign-off chip, late Show details gate) hydrated under the client role"
  - "an in-process harness that drives the app's own web handler with a counted client fetch"
affects: [QD-119-03, QD-119-04, QD-119-05, QD-119-06, QD-119-07, QD-119-08, QD-119-09]

status: complete
requirements-completed: []
# EXAPP-01 and EXAPP-02 are not marked here: this plan lays the first page and its hydration
# claims, and the orchestrator marks them when the phase's later plans have closed them.
commits: 2
plan_head_before: e3db850596d460da25669d985db3d29140a87bea
plan_head_after: c564ed2fcdd8051fa40a3f78b82d01f288473ef5

actuals:
  tokens: 12700
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "one registry, one decision layer and one router per request, built inside the request's scope"
    - "the client's key comes only from the qadi_subject cookie the page set; the client never derives it"
    - "a toWebHandler middleware reads Set-Cookie at the HttpServerResponse, because happy-dom's Response drops it"

key-files:
  created:
    - examples/effect-ui-newsroom/src/ui/routes.ts
    - examples/effect-ui-newsroom/src/ui/App.ts
    - examples/effect-ui-newsroom/src/ui/Article.ts
    - examples/effect-ui-newsroom/src/client/start.ts
    - examples/effect-ui-newsroom/src/server/session.ts
    - examples/effect-ui-newsroom/src/server/page.ts
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/test/support/Harness.ts
    - examples/effect-ui-newsroom/test/Hydration.test.ts
    - examples/effect-ui-newsroom/test/Adoption.ssr.test.ts
  modified: []

key-decisions:
  - "The sign-off and publish decisions are Can gates over the binding's gate arms (obligated, pending), not hand-written reads of a decision."
  - "The page handler is written per request rather than HtmlServerHttp.layerHttp, because the subject belongs to the request."
  - "The harness reads Set-Cookie at the server response through a toWebHandler middleware; the web Response loses it under happy-dom."

metrics:
  duration: "about 1h30m"
  completed: 2026-12-04
---

# Phase QD-119 Plan 02: the first page, server-rendered and hydrated end to end

**A per-request Effect UI page handler and the keyed `/__decide` route in one runtime-neutral layer, an article page whose publish, sign-off and late details gates hydrate under the client role from the cookie's key, proved by an A-for-B probe and a fetch-free-window test through the app's own web handler.**

## What was built

- `src/server/page.ts` renders each `GET` in its own scope: resolve the URL with the app's routes, read the
  `qadi_session` persona into a subject (or `anonymous`), compute the keyed subject key, build a fresh registry
  seeded with that key and subject, the server role's decision layer over local evaluation and a static router,
  `renderToHtml`, and answer the document with `serializeState` embedded and `qadi_subject` set to the key it
  rendered for. Responses are `private, no-store` and vary on `Cookie`. Nothing per request is module-level.
- `src/server/app.ts` merges the page route and `decisionsRoute(catalog, { key })` over one Mac key (the configured
  secret, else random bytes), so the key a page's cookie carries is the key the route compares.
- `src/client/start.ts` reads page state once and adopts under the client role (`hydrateEffect`), or mounts fresh
  after clearing the container. `RecheckOnAdoption` appears once, under the root in `App.ts`.
- `src/ui/Article.ts` has the publish gate (no denied arm: no button, no text for a reporter or reader), the
  sign-off chip (only the `obligated` arm renders it) and the Show details panel, mounted only when open so the
  server never renders it and the client asks its `editArticle` decision itself after adoption.
- `test/support/Harness.ts` drives `HttpRouter.toWebHandler(appLayer())`, keeps a cookie jar, counts every
  `/__decide` request (subject key and policies, in order), records frames with a `MutationObserver`, and can
  answer the decisions route with 500.

## The A-for-B probe

The first test in `test/Hydration.test.ts` renders the page for the editor, then hydrates that markup under the
reporter's cookie key. **First result: it passed on its first run against the real stack, no assertion weakened.**
No gate read a seed: the first client frame after the served one is `Pending` (`Checking…`), no client frame shows
`Publish article` or `Needs sign-off`, and every `/__decide` request names the reporter's key, none the editor's.
The same-key run in the same session showed frame 1 equal to the served markup and no frame `Pending`, so the
probe separates the two cases.

## Tests

`pnpm --filter @qadi/example-effect-ui test`: 3 files, 13 tests, all passing. In `Hydration.test.ts` (6 `it.live`):

1. the A-for-B probe (first in the file)
2. a seeded page asks `/__decide` nothing inside the adoption window and re-checks each seed once after it
3. the first client frame shows the served markup and every seeded gate reads its seed's verdict
4. the sign-off gate renders its obligated arm, never its allowed arm
5. the late Show details gate asks `/__decide` on its own after adoption (exactly one `editArticle` call)
6. a Show details row reads `Couldn't check` when its fetch fails

`Adoption.ssr.test.ts`: `Ssr.ssr` adopts the desk and the article page with no stored fetch inside the window.

## TDD gate compliance

Task 2 is `tdd="true"`, but its source (the sign-off arm, the details toggle and panel) had to exist for Task 1's
tracer page to be the production page, so Task 2's tests were written against code that already held the behaviour
and **went green on their first run; no RED commit exists for them**. They are not vacuous: test 6 needs the real
failed-fetch path to read `Couldn't check`, test 5 needs exactly one late `editArticle` call, and test 3 fails if any
frame shows `Pending`. The tests were committed separately from the source (`test(119-02)` after `feat(119-02)`).

## check:pr

`pnpm check:pr` into `reports/119-02-check-pr.log`, foreground, one run, green on the first attempt (the
`EngineAgreement` flake did not occur; no rerun). Last lines:

```
[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | 5c0cc43f | feat(119-02): the Effect UI newsroom's first page, server-rendered and hydrated end to end |
| 2 (tdd) | c564ed2f | test(119-02): the late gate, the obligated chip and Ssr adoption of the app |

BASE (plan head before): `e3db850596d460da25669d985db3d29140a87bea`. Nothing under `packages/` or in
`pnpm-lock.yaml` changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] `Config.redacted` does not exist in effect 4.2.0**
- **Found during:** Task 1 typecheck
- **Fix:** `Config.Redacted("QADI_SUBJECT_SECRET")`
- **Files modified:** `src/server/app.ts`

**2. [Rule 3 - Blocking] `.class(...)` is not on `h.el(...)`'s builder**
- **Found during:** Task 1 typecheck
- **Fix:** `h.div.class(...)`, `h.span.class(...)`, `h.p.class(...)`; gate arms annotated `render<Shown>` with `View.Input`
- **Files modified:** `src/ui/Article.ts`

**3. [Rule 1 - Bug] happy-dom's `Response` drops `Set-Cookie`**
- **Found during:** Task 1, first run of the probe ("no qadi_subject cookie was set")
- **Fix:** the harness reads cookies at the handler's `HttpServerResponse` through a `toWebHandler` middleware and filing them under a per-request id header, instead of from the web `Response`. Documented at the top of `Harness.ts`.
- **Files modified:** `test/support/Harness.ts`

**4. [Rule 1 - Bug] the harness's frame list included the unmount**
- **Found during:** Task 1 debugging (a trailing empty frame)
- **Fix:** the observer is disconnected before the client layer's scope closes.

### Simplifications recorded

- The sign-off gate is a `Can` with `allowed: () => ""` and an `obligated` arm, rather than a custom read.
- Only the publish gate renders `Checking…`; the sign-off and edit rows use their own pending behaviour, to avoid three identical placeholders on one page.
- Styling (`class` names such as `actions`, `chip`, `muted`) is placeholder markup for plan 03.

## Known Stubs

None that block the plan's goal. The desk route renders only `The desk` (a heading); the list arrives in a later plan.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: bundle-content | examples/effect-ui-newsroom/src/ui/Article.ts | The page component imports `articles.ts` (bodies and the CANARY) so it can project attributes. If a later client bundle includes this module, article bodies ship to the browser. Deferred to plans 04, 05 and 07, which own the bundle and the canary checks. |
| threat_flag: unsigned-session | examples/effect-ui-newsroom/src/server/session.ts | `qadi_session` is an unsigned persona selector, as in the Next.js newsroom; authentication is outside Qadi. |

## Self-Check: PASSED

All ten created files exist, both commits are ancestors of HEAD, each prints a trailer count of 1, and
`git diff e3db8505..HEAD` touches nothing under `packages/` and not `pnpm-lock.yaml`.
