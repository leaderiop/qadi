---
phase: QD-119-example-app
reviewed: 2026-12-04T03:30:00Z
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
  critical: 1
  warning: 4
  info: 4
  total: 9
status: issues_found
---

# Phase QD-119: Code Review Report

**Reviewed:** 2026-12-04T03:30:00Z
**Depth:** standard
**Files Reviewed:** 64
**Status:** issues_found

## Summary

I read every file in the example (source, tests, e2e, configs) and the diffs of the shared files (workflow, root
`package.json`, house-style comment, README, CONTRIBUTING, website page, spec records). I ran, from the repo root with
stdin closed: `tsc --noEmit -p` on the example (clean), `vitest run` in the example (12 files, 70 tests, green),
`oxlint examples/effect-ui-newsroom` (clean) and `node scripts/check-dod-table.mjs` (29 steps match, 221 references
resolve). I did not run Playwright or start any server. I probed the app through the example's own harness and
`HttpRouter.toWebHandler` with a throwaway test kept outside the repo, and I grepped the built `dist/client` and found
no `CANARY`, no article body and no `QADI_SUBJECT_SECRET` (the canary is in `dist/server/main.js` only).

The authorization design holds. The guarded routes load the article from the store by path id and ignore the request body.
The `Enforcement` test shows `/__decide` allowing a forged projection while both guarded routes refuse it. Page state
carries only keys and decisions, never the subject. The cookie attributes match D-08. Headers are set once, around the page
handler, and cover 200, 404, a redirect and 500.

One real vulnerability exists: the router's trailing-slash redirect is an open redirect (CR-01). The remaining findings
are test-strength and record issues.

Known item, verified: the root-subscription comment in `src/ui/App.ts` (lines 62-65) is now accurate against the installed
`effect`. `HtmlSubscription.WindowEvents` is `focus`, `blur`, `scroll` and `resize` only, `DocumentEvents` has no
`visibilitychange`, and `onVisibility` is documented as "sends the current `visible` value when it starts". No change
needed.

Necessity review was not assessed (no `necessity:` count emitted).

## Critical Issues

### CR-01: Trailing-slash redirect is an open redirect (`//host/` answers `301 Location: //host`)

**File:** `examples/effect-ui-newsroom/src/server/page.ts:104-106`
**Issue:** When `routes.resolve` reports `redirected` or `invalid`, the handler answers
`Response.redirect(routes.print(route), ...)` with no check on the printed target. The catch-all route `/*` prints a
request path that begins with two slashes as `//…`, and a `Location: //evil.com` is a protocol-relative URL that browsers
follow to another origin. I reproduced this through the example's own harness (`HttpRouter.toWebHandler(appLayer())`):

```
GET //evil.com/        -> 301  Location: //evil.com
GET /\evil.com/        -> 301  Location: //evil.com
GET /%2Fevil.com/      -> 301  Location: //evil.com
```

A link such as `http://localhost:3221//evil.com/` therefore bounces a visitor to an attacker's site, and the 301 is
cacheable by the browser. `Headers.test.ts` only exercises `/articles/a-017/`, so nothing pins this.
**Fix:** Refuse any printed target that is not a single-rooted path, and pin it with a test:
```ts
if (redirected || invalid.length > 0) {
  const target = routes.print(route);
  // `//host` and `/\host` are read by a browser as another origin; only a path that starts with one "/" is ours.
  if (!/^\/(?![/\\])/.test(target)) return Response.text("Not found", { status: 404 });
  return Response.redirect(target, { status: invalid.length > 0 ? 302 : 301 });
}
```
Add to `Headers.test.ts`: for `//evil.com/`, `/%2Fevil.com/` and `/\evil.com/`, the status is not 301/302 or `location` does
not start with `//`.

## Warnings

### WR-01: The concurrency test says the renders overlap "by construction", but the hold sits before the render starts

**File:** `examples/effect-ui-newsroom/test/Concurrency.test.ts:6-9,89-103` (hold point: `examples/effect-ui-newsroom/src/server/page.ts:113-114`)
**Issue:** The file header says "the two renders overlap in time by construction". `beforeRender` runs at `page.ts:113`
and `renderToHtml` starts at `page.ts:114`. The editor's request is therefore parked before its registry, decision layer and
render exist, and the reporter's whole render then runs and finishes while the editor's has not begun. The test forces
overlap of requests. It does not force two subjects to be mid-render at once, and `order` only proves the reporter's
response preceded the editor's. Mid-render overlap happens only incidentally, when pair j's reporter runs while pair i's
released editor renders, so a leak that needs mid-render overlap (state written at the start of a render and read at its
end) could pass. D-14 asks to "force interleaving rather than hoping for it".
**Fix:** Hold inside the render, so one subject's render is suspended with its registry live while the other's completes.
For example, add a second hook (or move `beforeRender`) to run inside the request's scope, after `environment(...)` is
provided and before `renderToHtml` yields; or have the held request's `ArticleContent` fetch wait on the `Deferred`. If the
current weaker claim is intended, reword the header to say requests overlap, not renders.

### WR-02: The e2e canary collects response bodies from an un-awaited async listener, and one response satisfies its non-empty check

**File:** `examples/effect-ui-newsroom/e2e/hydration.spec.ts:248-262`
**Issue:** `page.on("response", async (response) => { received.push(await response.text().catch(() => "")) })` is not
awaited by anything. Bodies are pushed whenever each `text()` resolves, so the later assertions
(`received.length > 0`, `received.filter(...includes(CANARY))` equals `[]`) can run before the guarded-route and
`/__decide` bodies have been pushed. `.catch(() => "")` also turns a failed read into an empty string that cannot match.
`received.length > 0` is satisfied by the HTML document alone, so the check does not show that the `/api/articles` or
`/__decide` replies were searched. The in-process `Canary.test.ts` asserts `decided.length > 0` and a 403 on the API, so
only the browser half is weak.
**Fix:** Collect promises and await them before asserting, and assert the replies were seen:
```ts
const pending: Array<Promise<string>> = [];
page.on("response", (response) => { pending.push(response.text().catch(() => "")); });
// ... after settled(page):
const received = await Promise.all(pending);
expect(received.length).toBeGreaterThan(2);
```
Also assert that a response whose URL ends in `/__decide` and one for `/api/articles/<id>` was among them.

### WR-03: The harness's settle loop can outlast vitest's default 5 s test timeout, and settling is wall-clock polling

**File:** `examples/effect-ui-newsroom/test/support/Harness.ts:236-247,291-308`; `examples/effect-ui-newsroom/vitest.config.ts:15-20`
**Issue:** `settle` polls in 100 ms pauses and gives up after `SETTLE_PAUSES = 100`, so one `settle` may legitimately take
about 10 s. `vitest.config.ts` sets no `testTimeout`, so the default 5 s applies to every `it.live`. Several tests call
`settle` three or four times (`click`, `choose`, `fire`, `router.*`), and the slowest tests already take 1.0 to 1.5 s on a
dev machine, which leaves about 3x headroom. On a slow CI runner the failure is a timeout that names no cause, and the
`quiet` condition (`before === mark()` over one 100 ms pause, with `answeredRows > answeredSince || asked() === 0`) can
declare steady while a late request is still coming. Because the example runs with `retries: 0` philosophy and is
`pnpm check` step 16, a flake blocks the merge gate.
**Fix:** Set an explicit `testTimeout` above the worst-case settle (for example 60_000) in `vitest.config.ts`, and make
`settle` fail with a message of its own when it hits `SETTLE_PAUSES`, instead of returning silently.

### WR-04: The example README omits the "What building it found" section that D-21 requires

**File:** `examples/effect-ui-newsroom/README.md` (whole file)
**Issue:** `119-CONTEXT.md` D-21 and its code-context note say the README follows the Next.js newsroom's form: what is
where, how to run, and what building it found. The README has "What it shows", "The session is an unsigned demo
selector", "Where enforcement lives", "What is where" and "Testing", and no section of findings.
`examples/nextjs-newsroom/README.md` has that section (lines 47, 190, 213). D-16a, which cost a catalog change to make the
desk's 200 rows distinct, is exactly the kind of observation that section records, and today it appears only in the
`policies.ts` comment.
**Fix:** Add "What building it found", with at least the grouped-resolver observation (a `decisions` entry is keyed on the
projection, so a policy that reads two low-cardinality attributes asks 15 questions, not 200) and anything else the
executors recorded in the plan summaries. If there is truly nothing to report, say so in one line so the omission is
deliberate.

## Info

### IN-01: A test hook is installed on `window` in the production bundle

**File:** `examples/effect-ui-newsroom/src/client/main.ts:56-63`
**Issue:** `Object.defineProperty(window, "newsroomE2e", ...)` ships in the bundle every visitor receives. It returns
`JSON.stringify(log.entries())`, which holds whatever the client's message log holds, including an allowed reader's article
body. Script on the page could already read the DOM, so this is not a new capability, but it is a test seam in shipped
code.
**Fix:** Install it only when the e2e build asks for it (a Vite `define` set by the e2e build, or a `?e2e` flag read at
start), or document in the README that the example ships this handle on purpose.

### IN-02: Dead export `anonymousSubject`

**File:** `examples/effect-ui-newsroom/src/domain/users.ts:48-49`
**Issue:** `anonymousSubject` is exported and referenced nowhere in `src`, `test` or `e2e`. The server uses core's
`anonymous` directly.
**Fix:** Delete it, along with its now-unused `anonymous` import.

### IN-03: The Playwright config gives the wrong reason for one worker

**File:** `examples/effect-ui-newsroom/playwright.config.ts:21-24`
**Issue:** The comment says one worker is needed "because every spec signs in through the same server's cookies". Playwright
gives each test its own browser context and cookie jar. The real reason is that all specs share one server process and its
`ArticleStore`, which `POST /api/articles/:id/publish` mutates. No e2e spec publishes today, so parallelism would work, but a
future one would break the others.
**Fix:** Reword: the specs share one server and its article store, so they run one at a time.

### IN-04: The README does not say the example only works on `localhost` or over HTTPS, nor that sign-in and sign-out are unprotected against cross-site posts

**File:** `examples/effect-ui-newsroom/README.md:6-12,36-43` (behaviour: `src/server/session.ts:47-51,81-92`)
**Issue:** Both cookies are `Secure`. Chromium stores them on `http://localhost` (the Playwright config says so), but a
browser or host that does not treat plain HTTP as secure never stores them. Safari does not on `http://localhost`, and
nothing does on a LAN address. In that case `qadi_subject` stays unreadable, the client's subject state is `undefined`, and
every gate reads `Pending`, which shows "Checking..." forever with no explanation. Separately, `POST /session` decodes the
body with `schemaBodyJson`, which does not check the content type, and `POST /session/sign-out` needs no cookie, so a
cross-site form post can sign a visitor in as a demo persona or out (login and logout CSRF). Both are acceptable for an
unsigned demo selector, and the README already says the session is unsigned.
**Fix:** Add one line under "How to run": use `http://localhost:3221` in Chromium, or serve over HTTPS. Add one line to the
unsigned-session section that sign-in and sign-out are unprotected against cross-site posts, as any demo selector is.

---

_Reviewed: 2026-12-04T03:30:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
