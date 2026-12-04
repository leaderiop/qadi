---
phase: QD-119-example-app
plan: 03
subsystem: examples
tags: [effect-ui, newsroom, session, cookies, cache-headers, concurrency, vitest]

requires:
  - phase: QD-119-example-app
    provides: "plans 01 and 02: the member, the catalog, the per-request page handler, the article page, the harness"
provides:
  - "POST /session, POST /session/sign-out and GET /session, each private and varying on Cookie"
  - "the Viewer query (keyed by the subject key) and the toolbar's Viewing as label"
  - "the page frame, the stylesheet, the 404 page and the static 500 page, with one private-headers wrapper"
  - "session, header and concurrency tests, including 50 forced A/B interleavings"
affects: [QD-119-04, QD-119-05, QD-119-06, QD-119-07, QD-119-08, QD-119-09]

status: complete
requirements-completed: []
# EXAPP-01 and EXAPP-04 are not marked here: later plans of this phase still declare each of them.
commits: 4
plan_head_before: f842e6d8c55633fe92b26df68fb0a5fd2284dae0
plan_head_after: 3360794985f913d741fecba681d1b615ba749295

actuals:
  tokens: 12100
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "one wrapper (withPrivateHeaders) sets Cache-Control and Vary around every HTML and session answer; the decisions route keeps its own"
    - "a query keyed by the subject key through qadiReads, answered per request on the server and by GET /session in the browser"
    - "a harness jar that drops expired cookies, and serveAs for requests that must not share a session"
    - "expected subject keys computed in the test with the harness's own secret, never read back from the app"

key-files:
  created:
    - examples/effect-ui-newsroom/src/ui/Viewer.ts
    - examples/effect-ui-newsroom/src/ui/Toolbar.ts
    - examples/effect-ui-newsroom/src/ui/styles.ts
    - examples/effect-ui-newsroom/test/Session.test.ts
    - examples/effect-ui-newsroom/test/Headers.test.ts
    - examples/effect-ui-newsroom/test/Concurrency.test.ts
  modified:
    - examples/effect-ui-newsroom/src/server/session.ts
    - examples/effect-ui-newsroom/src/server/page.ts
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/src/ui/App.ts
    - examples/effect-ui-newsroom/src/client/start.ts
    - examples/effect-ui-newsroom/test/support/Harness.ts
    - examples/effect-ui-newsroom/test/Adoption.ssr.test.ts

key-decisions:
  - "The Viewer label carries no data-state: that attribute marks a decision element, and plan 02's tests pin the data-state list of the article page."
  - "The page title is one whole string set by the root, because a title template wraps only a title set below its component."
  - "The 500 page is static (no state, no cause, no session cookie) and the one wrapper marks it private like every other HTML answer."
  - "The harness is configured with a fixed secret so a test computes a subject's key itself and compares it with the cookie."

duration: 20min
completed: 2026-12-04
---

# Phase QD-119 Plan 03: session, headers and concurrency Summary

**Sign-in, sign-out and the anonymous render with both cookies' attributes pinned, one wrapper that makes every HTML answer `private, no-store` and `Vary: Cookie` (200, 404, 301 and a 500), and 50 forced A/B interleavings in one process that never mix two subjects.**

## What was built

- `src/server/session.ts`: `sessionHandlers(key)`. `POST /session` decodes an untrusted JSON body against the closed `Persona` union (a refusal is 400 and sets nothing), answers 204 and sets `qadi_session` (`HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`) and `qadi_subject` (the keyed key; the same attributes, not `HttpOnly`). `POST /session/sign-out` answers 204 and expires both with `Max-Age=0` and the attributes they were set with, whether or not a session was there. `GET /session` answers `{ user: Persona | null }`. The cookie attributes are written once (`COOKIE_ATTRIBUTES`).
- `src/server/page.ts`: `pageRoute` is the page handler inside one wrapper. A failure or a defect becomes the static 500 page (no state, no cause, no cookie); an interruption passes through. `withPrivateHeaders` is the only place `private, no-store` and `Vary: Cookie` are written, and `app.ts` reuses it for the three session routes. The decisions route keeps its own headers, once (a test pins `vary` equal to exactly `Cookie`).
- `src/ui/Viewer.ts`, `Toolbar.ts`: the `Viewer` query takes the current subject's key through `qadiReads` (with `dropPrevious` and `restore: false`), so a label from another subject is never shown; success is `NullOr(Persona)`. The server answers it for the request's persona (a per-request layer in `page.ts`), the browser from `GET /session` (`start.ts`). The toolbar card shows `Viewing as` and `Omar — Editor`, or `Not signed in`, and an empty `role="status"` polite region.
- `src/ui/App.ts`, `styles.ts`: the page frame on every route (skip link, `Desk` nav with `aria-current`, toolbar, `<main id="content">`), the 404 copy in the UI, titles `Desk | Article a-017 | Not found — Qadi newsroom (Effect UI)`, and the one stylesheet inlined as a single `<style>`.
- `test/support/Harness.ts`: `serve` no longer needs a DOM (it reads `#app` and `#state` between the handler's own delimiters), the jar drops expired cookies as a browser does, new `signIn`, `signInRaw`, `signOut`, `session`, `request`, `serveAs` (one request of its own, no jar, optional headers) and `keyOf`, and `stateEntries` to read a page's query entries.

## Redirect case

The router does declare a redirect form: a trailing slash. `GET /articles/a-017/` answers **301** with `Location: /articles/a-017`, and `Headers.test.ts` asserts it carries both headers. The routes declare no search key, so the other form (an undeclared key, 302) is not reachable and has no case.

## Tests

`pnpm --filter @qadi/example-effect-ui test`: 6 files, 29 tests, all passing (13 from plans 01 and 02, 16 new).

- `Session.test.ts` (7, node environment): sign-in attributes, 400 for six bad bodies, `qadi_subject` equals the independently computed key for editor, reporter, reader and no session, anonymous render, sign-out twice, the render after sign-out names no trace of the editor (key, `omar`, `Publish article`, `Needs sign-off`), `GET /session`.
- `Headers.test.ts` (5): the four status classes, the 404 page, the 500 page carrying no state and no cause, the decisions route's own headers, the document titles.
- `Concurrency.test.ts` (4): 50 pairs, each editor render held in `beforeRender` on a `Deferred` (selected by the test-only `x-test-hold` header, after the subject and key are known) until the reporter's response is back, so each pair overlaps by construction. Every page: 200, both headers, its own `qadi_subject`, `readPageState` is `Adopt`, every entry naming a subject names only its own key, and the other subject's key, user id and allowed-only text appear nowhere in its document, state, headers or cookies, with positive controls on the editor's own page. Also: two requests share no atom value (the second's Viewer answer is `null`), the same page rendered twice seeds the same decisions and verdicts, and a second sign-out is the same 204.

Non-vacuity, by mutation, each reverted with a specific-file copy: the session cookie made not `HttpOnly` failed the sign-in and sign-out tests; sign-out not clearing `qadi_subject` failed the sign-out test; `Vary: Accept` failed the status-class test; a module-level `lastPersona` that the Viewer answer reads after the held render (a cross-request leak) failed the 50-pair test at `editor 0: Nadia`.

## TDD gate compliance

- Task 2 has a red-then-green pair: `52b6b829` (`test(119-03)`, 2 of 5 failing: the 404 and the title tests, the document had no usable title) then `dba3f334` (`feat(119-03)`, green). Its other three cases were green on arrival because Task 1 had already built the wrapper, the redirect and the 500 page (they are needed by `GET /session` and the page frame).
- Task 3 is tests only for behaviour Tasks 1 and 2 had already made per-request, so **its RED could not fail**: the tests were green on first run. The mutation above is the evidence they are not vacuous. The only source change in that commit is `PageRequest.headers`, which the test-only hold needs.

## check:pr

`pnpm check:pr < /dev/null > reports/119-03-check-pr.log` in the foreground, one run, exit 0 (the `EngineAgreement` flake did not occur; no rerun). Last lines:

```
> qadi-monorepo@0.4.0 surface:self-test /Users/mohammadalmechkor/Projects/Perso/qadi
> node scripts/surface-diff.mjs --self-test

surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | c8d248c3 | feat(119-03): session cookies, sign-in, sign-out and the anonymous render |
| 2 (RED) | 52b6b829 | test(119-03): every HTML answer is private and varies by cookie, whatever its status |
| 2 (GREEN) | dba3f334 | feat(119-03): the page title is the whole title, so the desk, an article and the 404 each have one |
| 3 | 33607949 | test(119-03): two subjects rendered at the same instant never see each other |

Base (plan head before): `f842e6d8c55633fe92b26df68fb0a5fd2284dae0`. The tracer's `<verify>` was automated-only and ran green, so the tracer gate logged "verified end-to-end, expanding". Nothing under `packages/` and not `pnpm-lock.yaml` changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The new `Viewer` query is a required service of the app**
- **Found during:** Task 1 typecheck
- **Issue:** adding the toolbar made `Viewer` a requirement of `App`, so `test/Adoption.ssr.test.ts` (which builds the page's environment itself, "the way the page handler builds it") no longer typechecked.
- **Fix:** that test's environment gained `Viewer.toLayer(() => Effect.succeed("editor"))` beside the decision layer. No expectation, assertion or title of it changed.
- **Files modified:** `test/Adoption.ssr.test.ts`

**2. [Rule 1 - Bug] A title template does not wrap the title of its own component**
- **Found during:** Task 2 RED (the `Headers.test.ts` title test)
- **Issue:** the root set `Head.titleTemplate` and `Head.title` together and the page emitted `<title data-eui>Desk</title>`.
- **Fix:** one whole title string from the root. (The test reads the title with a regex, because the server marks the tag with `data-eui`.)
- **Files modified:** `src/ui/App.ts`, `test/Headers.test.ts`
- **Commit:** dba3f334

**3. [Rule 2 - Missing critical] The page request needed its headers for a held render**
- **Found during:** Task 3
- **Fix:** `PageRequest` gained `headers` (additive), so the test-only `x-test-hold` header can name the render to hold.
- **Files modified:** `src/server/page.ts`
- **Commit:** 33607949

### Plan wording

- The plan says the harness's `signIn(persona)` steps "update the jar". The existing `signIn` was a synchronous jar-setter used only inside `serve`; it is now the internal `setSession`, and `signIn`/`signOut` are the real requests to the routes. No test used the old name.
- Most of Task 2's source (the wrapper, the 404, the 500, the stylesheet, the frame) landed in Task 1's commit because Task 1's `GET /session` and page frame needed it; Task 2 then added its RED tests and the title fix.

**Total deviations:** 3 auto-fixed (Rule 3, Rule 1, Rule 2). **Impact:** none on scope; no existing expectation changed.

## Known Stubs

None that block the plan. The toolbar has no interactive controls yet (plan 06) and the desk still renders only its heading (plan 04). Both are named in the plan.

## Threat Flags

None new. T-119-04 is mitigated and asserted (`Headers.test.ts`, 50 pairs), T-119-05 by the 50 forced interleavings, T-119-09 by the six refused bodies. Carry-over from 119-02, unchanged: `src/ui/Article.ts` imports `src/domain/articles.ts` (bodies and `CANARY`), and this plan did not widen that import surface (`Toolbar.ts` imports only `users.ts`); plans 04, 05 and 07 close it.

## Self-Check: PASSED

- All six created files exist and the four commits are ancestors of HEAD; `git rev-list --count f842e6d8..HEAD` is 4 and `plan_head_after` is HEAD.
- The trailer check prints 1 for each commit; no commit deletes a file.
- Acceptance greps: `Max-Age=0` and `HttpOnly` in `Session.test.ts` (2 and 5), `@vitest-environment node` 1, `Not signed in` in `Toolbar.ts` 2, `qadiReads` in `Viewer.ts` 1, `private, no-store` in `page.ts` outside comments 1, `Page not found` in `src/ui` 1 file and 0 in `page.ts`, `Deferred`, `50` and `readPageState` in `Concurrency.test.ts`.
