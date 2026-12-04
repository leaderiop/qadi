---
phase: QD-119-example-app
reviewed: 2026-12-04T04:00:00Z
depth: standard
files_reviewed: 64
files_reviewed_list:
  - .github/workflows/check.yml
  - CONTRIBUTING.md
  - README.md
  - apps/website/src/content/docs/docs/packages/effect-ui.md
  - examples/effect-ui-newsroom/.gitignore
  - examples/effect-ui-newsroom/README.md
  - examples/effect-ui-newsroom/e2e/hydration.spec.ts
  - examples/effect-ui-newsroom/e2e/layout.spec.ts
  - examples/effect-ui-newsroom/e2e/session.spec.ts
  - examples/effect-ui-newsroom/package.json
  - examples/effect-ui-newsroom/playwright.config.ts
  - examples/effect-ui-newsroom/src/client/SubjectCookie.ts
  - examples/effect-ui-newsroom/src/client/main.ts
  - examples/effect-ui-newsroom/src/client/start.ts
  - examples/effect-ui-newsroom/src/domain/articles.ts
  - examples/effect-ui-newsroom/src/domain/listing.ts
  - examples/effect-ui-newsroom/src/domain/policies.ts
  - examples/effect-ui-newsroom/src/domain/users.ts
  - examples/effect-ui-newsroom/src/server/api.ts
  - examples/effect-ui-newsroom/src/server/app.ts
  - examples/effect-ui-newsroom/src/server/content.ts
  - examples/effect-ui-newsroom/src/server/main.ts
  - examples/effect-ui-newsroom/src/server/page.ts
  - examples/effect-ui-newsroom/src/server/session.ts
  - examples/effect-ui-newsroom/src/server/store.ts
  - examples/effect-ui-newsroom/src/ui/App.ts
  - examples/effect-ui-newsroom/src/ui/Article.ts
  - examples/effect-ui-newsroom/src/ui/ArticleContent.ts
  - examples/effect-ui-newsroom/src/ui/Commands.ts
  - examples/effect-ui-newsroom/src/ui/Desk.ts
  - examples/effect-ui-newsroom/src/ui/Live.ts
  - examples/effect-ui-newsroom/src/ui/Toolbar.ts
  - examples/effect-ui-newsroom/src/ui/Viewer.ts
  - examples/effect-ui-newsroom/src/ui/routes.ts
  - examples/effect-ui-newsroom/src/ui/styles.ts
  - examples/effect-ui-newsroom/test/Adoption.ssr.test.ts
  - examples/effect-ui-newsroom/test/Article.test.ts
  - examples/effect-ui-newsroom/test/Canary.test.ts
  - examples/effect-ui-newsroom/test/Catalog.test.ts
  - examples/effect-ui-newsroom/test/Concurrency.test.ts
  - examples/effect-ui-newsroom/test/Desk.test.ts
  - examples/effect-ui-newsroom/test/Enforcement.test.ts
  - examples/effect-ui-newsroom/test/Fresh.test.ts
  - examples/effect-ui-newsroom/test/Headers.test.ts
  - examples/effect-ui-newsroom/test/Hydration.test.ts
  - examples/effect-ui-newsroom/test/Session.test.ts
  - examples/effect-ui-newsroom/test/Switch.play.test.ts
  - examples/effect-ui-newsroom/test/support/Harness.ts
  - examples/effect-ui-newsroom/tsconfig.json
  - examples/effect-ui-newsroom/vite.config.ts
  - examples/effect-ui-newsroom/vitest.config.ts
  - package.json
  - scripts/check-house-style.mjs
  - spec/README.md
  - spec/behaviors/23-http.md
  - spec/behaviors/35-effect-ui.md
  - spec/decisions/056-audit-companion-package.md
  - spec/decisions/059-a-gate-runs-where-its-toolchain-runs.md
  - spec/decisions/093-a-decision-is-read-once.md
  - spec/decisions/098-mutation-runs-stay-sequential.md
  - spec/decisions/206-hydration-is-tested-through-its-plan.md
  - spec/process/definitions-of-done.md
  - spec/roadmap.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 0
  info: 5
  total: 5
status: issues_found
---

# Phase QD-119: Code Review Report (iteration 2)

**Reviewed:** 2026-12-04T04:00:00Z
**Depth:** standard
**Files Reviewed:** 64
**Status:** issues_found

## Summary

This is the re-review after the five fix commits (b4ffa9f4, f5e7e121, 6744bf76, 2fcf4814, fd677a8d). I read the diffs of
`page.ts`, `Headers.test.ts`, `Concurrency.test.ts`, `Harness.ts`, `hydration.spec.ts`, `vitest.config.ts` and the README
against the iteration-1 findings. CR-01 and WR-01 to WR-04 are fixed, with one caveat on WR-01 noted below. The fixes introduced
no new Critical or Warning issue. Only Info items remain: the four carried from iteration 1 (all still true) and one
note that WR-01's narrowed claim is weaker than the decision it traces to.

I did not run Playwright or start a server. The review was read-only. I ran one throwaway vitest probe kept in the session
scratchpad, outside the repo, against the example's own harness (`HttpRouter.toWebHandler(appLayer())`).

**CR-01, verified fixed, including bypass probing.** The guard in `page.ts:104-108` tests the printed redirect target with
`/^\/(?![/\\])/`, and answers 404 when it fails. I served these paths through the real handler and read the real `Location`
header (status / location):

- `//evil.com/`, `/\evil.com/`, `/%2Fevil.com/`, `/%2f%2fevil.com/`, `///evil.com/`, `/..//evil.com/`, `/%2e%2e//evil.com/`: 404, no `Location`.
- Raw tab and newline (`/\t/evil.com/`, `/\n/evil.com/`): 404. Their percent-encoded forms (`/%09/evil.com/`, `/%0a/...`, `/%0d/...`, `/%00/...`) redirect to the
  same string still encoded (`/%09/evil.com`), so the `Location` carries no raw control character for a browser to strip,
  and a browser does not decode `%09` in a path.
- Backslash forms: `/%5Cevil.com/` -> `/%5Cevil.com` (encoded, so not read as a separator), `/%5C%5Cevil.com/` stays encoded.
- Absolute URLs: `/http://evil.com/` -> `/http%3A//evil.com`, a path on this origin. A printed target cannot start with a scheme because
  every target begins with `/` and the second character is checked.
- `/a/%2F/evil.com/` -> `/a///evil.com`: the double slash is inside the path after `/a`, so the target is still same-origin.
- `/./evil.com/` -> `/evil.com` and `/%2F/` -> `/`: same-origin.

No printed target reached another origin. The new test in `Headers.test.ts:50-61` fails without the fix: unfixed, `//evil.com/`
is answered `301` (the iteration-1 reproduction), so `assert.notInclude([301, 302], answer.status)` fails on the first path;
the fixer's stash run agrees. The test also asserts the private headers on the 404 it now gets, and the probe confirms they
are present.

**WR-02, WR-03 and WR-04, verified fixed.** The e2e listener now stores a promise per response, awaits `Promise.all(pending)`
before asserting, and requires the document path and `/__decide` among the responses read. `vitest.config.ts` sets
`testTimeout: 60_000`, and `settle` dies with a message of its own (`Harness.ts:463-467`) when `SETTLE_PAUSES` is exhausted with
`steady < 2`. The README gained "What building it found", with entries that match the code I checked (the 500 ms budget
comment in `content.ts:64`, the picker options in `Toolbar.ts`, the `Effect.never` inside the provide in `client/main.ts`).

## Info

### IN-01: The redirect guard's test names three inputs and does not pin the encoded control-character forms

**File:** `examples/effect-ui-newsroom/test/Headers.test.ts:53-60`
**Issue:** The new test covers `//evil.com/`, `/\evil.com/` and `/%2Fevil.com/`. The guard is correct for tab, newline,
carriage return and NUL only because the router percent-encodes them when printing (`/%09/evil.com`). Nothing pins that. If
a router change started decoding them, a `Location` holding a raw tab or newline would reach a browser, which strips them
and could turn `/<tab>/evil.com` into `//evil.com`, and the one-leading-slash regex would still accept it.
**Fix:** Add `/%09/evil.com/`, `/%0a/evil.com/` and `/%5Cevil.com/` to the path list, and also reject a `location` that matches
`/[\u0000-\u001f]/`, so the pin covers the characters a browser removes.

### IN-02: WR-01's claim is narrowed, not met; D-14's "force interleaving" is weaker than the decision asks

**File:** `examples/effect-ui-newsroom/test/Concurrency.test.ts:5-12`; hold point `examples/effect-ui-newsroom/src/server/page.ts:117`
**Issue:** The hold now runs inside the request's scope (`Effect.andThen(hold, renderToHtml(...))` under the provided
environment), and the test header says plainly that two renders suspended at once is not forced. This is accurate and the
earlier misstatement is gone. A defect that needs two renders suspended mid-render at once, such as state written at the start of one render
and read at its end, is still not forced, and only the incidental overlap across pairs could catch it. Left as Info because
the comment no longer overclaims; the gap is a known limit.
**Fix:** Optional. A hook inside the render (for example, the article content fetch awaiting the `Deferred`) would hold a render
itself. Otherwise leave as is.

### IN-03: A test hook is installed on `window` in the production bundle (carried from iteration 1)

**File:** `examples/effect-ui-newsroom/src/client/main.ts:56-63`
**Issue:** Still true. `Object.defineProperty(window, "newsroomE2e", ...)` ships to every visitor, and `logText()` returns
`JSON.stringify(log.entries())`, which holds whatever the client's message log holds, including an allowed reader's article
body. Script already on the page can read the DOM, so this is no new capability, but it is a test seam in shipped code.
**Fix:** Install it only in the e2e build (a Vite `define`, or a `?e2e` flag read at start), or say in the README that the
example ships this handle on purpose.

### IN-04: Dead export `anonymousSubject` (carried from iteration 1)

**File:** `examples/effect-ui-newsroom/src/domain/users.ts:48-49`
**Issue:** Still true. `anonymousSubject` is referenced nowhere in `src`, `test` or `e2e` (grep confirms); the server uses core's
`anonymous` directly.
**Fix:** Delete it and its now-unused `anonymous` import.

### IN-05: Two comments and one README gap remain from iteration 1

**File:** `examples/effect-ui-newsroom/playwright.config.ts:17-18`; `examples/effect-ui-newsroom/README.md:6-12,50`
**Issue:** Both still true. (a) The Playwright comment says one worker is needed "because every spec signs in through the same
server's cookies". Playwright gives each test its own cookie jar; the real reason is that the specs share one server process
and its `ArticleStore`, which publish mutates. (b) The README states both cookies are `Secure` but does not say the example
needs `http://localhost` in Chromium or HTTPS (a browser that does not treat plain HTTP as secure never stores them, so every
gate reads `Pending`), nor that `POST /session` and `/session/sign-out` carry no cross-site protection, which is acceptable for
an unsigned demo selector and worth one line.
**Fix:** Reword the comment to name the shared server and store. Add one line to "How to run" about localhost or HTTPS, and one
line to the unsigned-session section about cross-site sign-in and sign-out.

---

_Reviewed: 2026-12-04T04:00:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
