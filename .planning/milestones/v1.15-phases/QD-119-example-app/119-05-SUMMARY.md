---
phase: QD-119-example-app
plan: 05
subsystem: examples
tags: [effect-ui, newsroom, enforcement, guarded-routes, publish, canary, vitest]

requires:
  - phase: QD-119-example-app
    provides: "plans 01 to 04: the member, the catalog, the per-request page handler, the article page, sessions, the 200-row desk"
provides:
  - "ArticleContent: a query answering Readable | Withheld, decided on the server from the article the server holds"
  - "GET /api/articles/:id and POST /api/articles/:id/publish, guarded by addGuardedRoute, loading the article from the server store by path id"
  - "the publish flow: a Command whose invalidates covers every decision and the content, a Published. live announcement"
  - "the proof: a forged projection /__decide allows is refused 403 by both guarded routes, and the canary reaches nothing the browser receives"
affects: [QD-119-06, QD-119-07, QD-119-08, QD-119-09]

status: complete
requirements-completed: []
# EXAPP-03 is not marked here: later plans of this phase still declare it.
commits: 6
plan_head_before: 0990fefb95f84b1b134aa3bbd8c781456a79f362
plan_head_after: bcce97e7116402db9995e7dc7101e942defb17f7

actuals:
  tokens: 16000
  tasks: 3
  commits: 6

tech-stack:
  added: []
  patterns:
    - "a body is released in one place, readFields (core's enforceProjectedLoaded over the stored article), shared by the page's query and the guarded route"
    - "a refusal is a typed answer (Withheld), never a query failure, so no failure is dehydrated"
    - "a guarded route's loadResource reads the path id and the store, never the request body"
    - "the harness records every response the client receives and the log's content results, so a canary search covers all of them"

key-files:
  created:
    - examples/effect-ui-newsroom/src/ui/ArticleContent.ts
    - examples/effect-ui-newsroom/src/ui/Commands.ts
    - examples/effect-ui-newsroom/src/ui/Live.ts
    - examples/effect-ui-newsroom/src/server/store.ts
    - examples/effect-ui-newsroom/src/server/content.ts
    - examples/effect-ui-newsroom/src/server/api.ts
    - examples/effect-ui-newsroom/test/Enforcement.test.ts
    - examples/effect-ui-newsroom/test/Article.test.ts
    - examples/effect-ui-newsroom/test/Canary.test.ts
  modified:
    - examples/effect-ui-newsroom/src/domain/policies.ts
    - examples/effect-ui-newsroom/src/server/app.ts
    - examples/effect-ui-newsroom/src/server/page.ts
    - examples/effect-ui-newsroom/src/client/start.ts
    - examples/effect-ui-newsroom/src/ui/Article.ts
    - examples/effect-ui-newsroom/src/ui/Toolbar.ts
    - examples/effect-ui-newsroom/test/Adoption.ssr.test.ts
    - examples/effect-ui-newsroom/test/support/Harness.ts

key-decisions:
  - "A decisions allow is presentation: /__decide evaluates the resource the client describes, so a lying client gets an Allow. The guarded routes load the article from the server store by path id, so the same lie is a 403 there."
  - "ArticleContent answers a closed union, Readable | Withheld. A denial is Withheld (nothing at all) and only an outage is ArticleUnavailable, so a failure never carries a refusal and the server role never ships one."
  - "An unknown article id loads as an empty resource (loadResource has no error channel): a viewer who may not read gets 403, an editor reaches the handler and gets 404, and the page answers 404 from a store check."
  - "The article page's details panel reads listing metadata (what the desk already shows everyone), so Article.ts imports no body."

duration: 45min
completed: 2026-12-04
---

# Phase QD-119 Plan 05: enforcement, content and publish Summary

**An article body is released in exactly one place, `readFields` over the server-held article, and the guarded routes load that article by path id, so a projection `/__decide` happily allows is still refused 403, and a canary in a denied draft reaches nothing the browser receives.**

## What was built

- `src/ui/ArticleContent.ts`: the `ArticleContent` query (args article id and subject key, `staleTime` and `idleTimeToLive` 1 minute) answering `ArticleAnswer`, `Readable({ fields })` or `Withheld({})`; `ArticleUnavailable` for an outage or an unknown id; `articleContentEntry` (`restore: false`, `dropPrevious: true`, disabled until the subject is known). It imports no article and no body.
- `src/server/store.ts`: `ArticleStore`, a `Ref` seeded from `buildArticles()`; `find` and `publish` (the one write).
- `src/server/content.ts`: `readFields`, `articleServices(subject)` (the server role's `ArticleContent` fetcher, a `PublishArticle` that interrupts because a render issues no command, and the announcer).
- `src/server/api.ts`: `readArticleRoute` (`GET /api/articles/:id`, `article:read`, `readArticle`) and `publishArticleRoute` (`POST /api/articles/:id/publish`, `article:publish`, `publishArticle`), both through `addGuardedRoute` with a `loadResource` that reads the path id and the store. Answers carry `private, no-store` and `Vary: Cookie`.
- `src/server/app.ts`, `src/server/page.ts`: both routes mounted; the page serves 404 for an article id the store does not hold.
- `src/client/start.ts`: `ArticleContentFromApi` (200 `Readable`, 403 `Withheld`, else `ArticleUnavailable`) and `PublishFromApi` (204 succeeds, 403 fails `Refused`, else `Unreachable`).
- `src/ui/Commands.ts`: `PublishArticle`, a `Command.Service` whose `invalidates` is a function returning `[QadiDecision, ArticleContent]` targets, so every decision and the content are asked again.
- `src/ui/Live.ts` and `Toolbar.ts`: one shared read-only `LiveMessage` atom and an `Announce` command write the single polite live region, which says `Published.`.
- `src/ui/Article.ts`: rewritten around the content query: title and meta line from `Readable`, the withheld card for `Withheld`, a publish button that shows `Publishing…` and is disabled while in flight, and `role="alert"` copy for a refused (403) or failed publish.

## Forged request bodies used

`test/Enforcement.test.ts` (node environment, through the app's real handler, as a reporter session):

- `claimedOwn`: `{ id: a-007, authorId: <the reporter's id>, desk, status: "draft" }`, a draft by another author claimed as the reporter's own.
- `claimedPublished`: `{ id: a-007, authorId: <the real author>, desk, status: "published" }`, the same draft claimed published.
- `/__decide` was asked `readArticle`/`editArticle` for the honest resource (`SeededDeny`) and for both lies (three `SeededAllow`). Then `GET /api/articles/a-007` and `POST /api/articles/a-007/publish` each answered **403** with no article field in the body.
- Two concurrent `POST .../publish` carrying a forged JSON body (`status: "published"`, `authorId` the reporter) are both refused **403**, and an editor still reads `"status":"draft"` afterwards.
- An unknown id (`a-999`): `GET` and `POST` as an editor answer 404, and the page answers 404.

## Places the canary was searched

`test/Canary.test.ts` (happy-dom), the sentinel `CANARY` in the body of `nadiaCanaryDraft` (a-042), read as a reader (denied):

1. the served document and the page's html;
2. serializeState's `#state` text;
3. `readPageState`'s decoded state (and it holds `Withheld`);
4. every `ArticleContent` result the client's log recorded (`Mounted` queries and `QueryChanged`), each holding `Withheld`;
5. every `/__decide` reply body (the details toggle asks a decision the server did not), and every response body the client received;
6. the client's whole message log as JSON, and every frame's text;
7. the guarded route's 403 body;
8. a second test mounts fresh (an unreadable page state), so the client asks the guarded route itself, is refused 403, shows the withheld note, and the same places hold nothing.

Controls: for the author (reporter) the same places except the withheld-only ones **do** hold the sentinel (`an allowed reader receives the body and the sentinel`), so no search is over nothing. `grep -rl CANARY examples/effect-ui-newsroom/src` prints only `src/domain/articles.ts`.

## Tests

`pnpm --filter @qadi/example-effect-ui test`: 10 files, 50 tests, all passing (47 after Task 2, 50 with the canary). `typecheck` clean.

Non-vacuity by mutation, each reverted with `git checkout -- <file>`:
- (a) dropping `QadiDecision` from `invalidates` failed 2 tests;
- (b) removing the `disabled` prop failed the in-flight test;
- (c) the publish route asking `readArticle` failed 3 tests;
- (d) `loadResource` trusting a client claim failed 4 tests;
- (e) the content fetcher answering `Readable` with the body on `AccessDenied` failed both canary denial tests.

## TDD gate compliance

- Task 1 (tracer): `7fa1ca92` (`test`, RED: the guarded routes and content did not exist) then `22e1e2b9` (`feat`, GREEN), the tracer verified end to end before Task 2.
- Task 2: Task 1 already carried the publish command's source (the page needed it to typecheck), so its RED could not fail; mutations (a) to (d) are the evidence. `7962ad01`.
- Task 3: the canary test was written against code that already releases a body only through `readFields`, so its RED could not fail either; mutation (e) is the evidence.

## check:pr

`pnpm check:pr < /dev/null > reports/119-05-check-pr.log` in the foreground after the last commit of the code, exit 0. Last lines:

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
| 1 (RED) | 7fa1ca92 | test(119-05): a forged projection /__decide allows is refused 403 by both guarded routes, and a withheld article shows no body |
| 1 (GREEN) | 22e1e2b9 | feat(119-05): content decided on the server, and the forged projection refused |
| 2 | 7962ad01 | feat(119-05): publish, invalidating every decision, and concurrent forged publishes refused |
| fix | 2a9fdbae | fix(119-05): the content layer builds the evaluation services once per request |
| 3 | 5a412a01 | test(119-05): the canary reaches nothing the browser receives |
| fix | bcce97e7 | fix(119-05): the guarded read is private, and the content layer takes the app's standing services |

Base (plan head before): `0990fefb95f84b1b134aa3bbd8c781456a79f362`. Nothing under `packages/` and not `pnpm-lock.yaml` changed.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] The catalog exposes only `ref` and `resolve`**
- **Found during:** Task 1. A guarded route needs the raw `Policy` object.
- **Fix:** `src/domain/policies.ts` now exports `policies` (the four raw objects) and builds `catalog = definePolicies(policies)` from it. No existing expectation changed.

**2. [Rule 3 - Blocking] The components now require `ArticleContent`, `PublishArticle` and `Announce`**
- **Found during:** Task 1. `test/Adoption.ssr.test.ts` no longer typechecked.
- **Fix:** its environment setup gained `articleServices(subject)` and the store and standing services layers. Its assertions are unchanged.

**3. [Rule 1 - Bug] A render dropped its state entries under load**
- **Found during:** Task 3's full-suite run. `test/Concurrency.test.ts` (50 interleaved renders) failed intermittently with no seeded entries: the content fetcher built the evaluation services layer on every fetch and a render holds a 500 ms budget for its fetches.
- **Fix:** commit `2a9fdbae` built the layer once per request; `bcce97e7` takes the standing services the app already provides (`Effect.context`) and the suite was run five times green with the machine at a load average of 70 to 110. The pinned expectations in `Concurrency.test.ts` are unchanged.

**4. [Rule 2 - Missing critical] `GET /api/articles/:id` carried no cache directive**
- **Fix:** `bcce97e7` exports `HTML_HEADERS` (`private, no-store`, `Vary: Cookie`) from `page.ts` and applies it to the 200 answer of the guarded read; `Enforcement.test.ts` asserts it.

### Design notes

- `Live.ts` (the shared `LiveMessage` atom and `Announce` command) is new: it is the mechanism for the single `role="status"` region to say `Published.`; plan 06 can reuse it. `Toolbar.ts` reads it.
- The details panel reads `listing` metadata, so `Article.ts` imports no body.
- A guarded route's 403 for a denied subject is produced by `addGuardedRoute` before the handler runs, so its headers are not set by this code; only the handler's 200 carries the private headers (a known gap, see below).

## Bundle carry-over (still open)

`Article.ts` no longer imports `articles.ts` (bodies and `CANARY`) directly and `ArticleContent.ts` holds no article. **Still open:** `listing.ts` imports `articles.ts`, and `App.ts` imports `listing.ts`, so the client bundle can still reach `articles.ts` through `listing.ts`. Plan 07 closes the rest.

## Known Stubs

None.

## Known gaps

- The 403 and 404 answers of the guarded routes are produced by `addGuardedRoute` and carry no `private, no-store` header; they hold no article content.

## Threat Flags

| Flag | File | Description |
|------|------|-------------|
| threat_flag: network-endpoint | examples/effect-ui-newsroom/src/server/api.ts | `GET /api/articles/:id` and `POST /api/articles/:id/publish`: both are guarded, load the article from the server store by path id, and are covered by the forged-request tests |

## Self-Check: PASSED
