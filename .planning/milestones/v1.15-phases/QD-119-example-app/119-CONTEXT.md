# Phase 119: Example app - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning
**Mode:** smart discuss, every grey area decided autonomously (`/gsd-autonomous`; owner's standing rule: decide, prefer the complete option, record it)

<domain>
## Phase Boundary

A second runnable example, an Effect UI newsroom, shows the whole v1.15 feature end to end. An Effect HTTP server
renders pages through its own per-request handler around `HtmlServer.renderToHtml`, with one registry per request and the
`qadi_subject` cookie. The browser hydrates the seeded decisions without a flash, re-checks them once after the window
through `RecheckOnAdoption`, hides a denied action, and asks a 200-row table in two `POST`s to `@qadi/http`'s
`decisionsRoute`. Enforcement stays with `@qadi/http`'s guarded routes, which refuse a forged projection the decisions
endpoint allowed. `pnpm example` runs this example and the Next.js newsroom inside `pnpm check`. Requirements
EXAPP-01..04. Success criteria 1-4 of the roadmap are binding.

The binding (`@qadi/effect-ui`, Phase 118), the decisions route (Phase 117) and the core wire (Phase 116) are as-built and
locked. This phase changes no library behaviour and adds no export. If the example exposes a binding defect, stop and
report it. Do not patch the library inside this phase without the owner.

Not in this phase: devtools for Effect UI (next milestone), a published package, real authentication, ports in the
example's policies.

</domain>

<decisions>
## Implementation Decisions

### App shape and domain
- **D-01 — A new workspace member, `examples/effect-ui-newsroom`, package `@qadi/example-effect-ui`, `"private": true`,
  `"version": "0.0.0"`, never published (decided autonomously).** It sits beside `examples/nextjs-newsroom` and follows the
  same shape. It has a standalone `tsconfig.json` that does not extend `tsconfig.base.json` and is not a project reference
  of the root graph, so it consumes `@qadi/*` through their `exports` maps against the emitted `lib/`. It has its own
  `vitest.config.ts`, outside the root `projects` and the coverage thresholds. Dependencies are `workspace:*` (as the
  newsroom's are) on `@qadi/core`, `@qadi/http`, `@qadi/effect-ui` and `@qadi/testing` (dev), plus `effect` and
  `@effect/platform-node` from `catalog:`. No `.changeset` entry: a private package is never versioned. Rejected: a
  second app inside `nextjs-newsroom`, which would mix two hosts in one build. Rejected: `apps/`, which holds the website.
- **D-02 — One story with the Next.js newsroom: the same newsroom domain, restated small in the example's own
  `src/domain/` (decided autonomously).** The users come from the newsroom: an editor, a reporter, a reader, plus core's
  `anonymous`. The articles have `id`, `authorId`, `desk`, `status` and a body. Each example stays self-contained and
  copyable, so nothing is imported across examples. Rejected: a shared domain workspace package, which is machinery for
  two demos.
- **D-03 — Policies read only subject roles and attributes and resource attributes. No port leaf (decided
  autonomously).** One `definePolicies` catalog is shared by the server render, `decisionsRoute` and the guarded routes:
  - `readArticle`: published, or you wrote it, or you edit.
  - `editArticle`: the row decision of the 200-row table. You wrote it, or you are an editor on its desk.
  - `publishArticle`: editors only. This is the hidden denied action.
  - `publishWithSignOff`: an editor's allow that carries a binding obligation, rendered through `gate`'s `obligated` arm.
    It shows D-13b/D-13c: an obligated allow is never shown as an allow.
  Attribute-only policies make the forged projection meaningful, because the whole decision is in the projected
  attributes. The render's `localEvaluation(EvaluationServicesNone)` and the route's standing services then answer
  identically. Rejected: reusing the newsroom's port-reading policies. Port reads are that example's subject, they would
  need the same in-memory ports wired twice, and they add nothing to EXAPP-01..04.
- **D-04 — Two routed pages on `effect/ui`'s `Router` (decided autonomously).**
  - `/` (the desk): the 200-row table, `decisions(editArticle, { resources })` read per row with `decisionAt`, and an
    "edit" affordance per row.
  - `/articles/:id`: the article page. It holds the publish button, wrapped in `Can(publishArticle)` with no `denied`
    arm, so it is absent for a reporter and a reader. It holds the sign-off gate (`gate` with `obligated`) and the
    article content.
  The article page also has a "show details" toggle that mounts a gate for a question the server did not ask. This is the
  late-mounted gate of EXAPP-02; one is enough, and the desk has no question its render did not already ask (amended after
  the UI-SPEC check, decided autonomously). Two routes exist so back-after-switch is a real history navigation. `RecheckOnAdoption`
  is placed once, under the root component, never per page (D-13a). Unknown paths render the router's catch-all with
  status 404.
- **D-05 — Article content is never decided by a decisions allow (decided autonomously).** The body and the fields
  travel as the app's own `ArticleContent` query, whose answer is a closed union `Readable({ fields })` | `Withheld`.
  `Withheld` carries no trace, no reason text and no body.
  - On the server, the fetcher loads the server-held article and narrows it with core's enforcement and `project`.
  - In the browser, the fetcher calls the guarded `GET /api/articles/:id` (D-09).
  So the denied article's body, which holds the canary, has no path into the HTML, the page state, a query result or a
  `/__decide` reply. This is the newsroom's first lesson, restated: decide against attributes, never against content. A
  denial is a typed answer, never a query failure, so no failure is dehydrated.

### Server and client runtime
- **D-06 — The server is plain Effect: one `HttpRouter` app layer, runtime-neutral, plus a Node entry (decided
  autonomously).** `src/server/app.ts` builds the router layer: pages, `decisionsRoute`, guarded API routes, session
  routes, static assets through `effect/http`'s `HttpStaticServer`. Tests drive that layer through
  `HttpRouter.toWebHandler`. `src/server/main.ts` is the only Node file. It serves the layer with
  `@effect/platform-node`'s `NodeHttpServer` and `NodeRuntime.runMain`. `HtmlServerHttp.layerHttp` is not used: it shares
  one service set across requests, and the subject belongs to the request (its own doc says to write your own handler).
  Rejected: Next.js or another framework. This example exists to show the host-free Effect path.
- **D-07 — The page handler is per request (decided autonomously).** For each `GET` it does the following:
  1. It resolves the URL with the app's routes. `notFound` gives 404, a redirect gives 301/302, as `layerHttp` does.
  2. It reads the session cookie into a demo user, or core's `anonymous`.
  3. It computes the subject's key with keyed `subjectKeyOf(subject, macKey)`.
  4. It builds a fresh scope holding the following:
     - `AtomRegistry.layerOptions({ initialValues: [subjectInitialValue({ key, subject: Option.some(Redacted.make(wire)) })] })`
     - `decisionLayer(catalog, { role: "server", evaluate: localEvaluation(EvaluationServicesNone) })` with `disclose`
       off
     - the server `ArticleContent` fetcher
     - `Router.static` at the URL
  5. It runs `renderToHtml(App, Router.props(routes))` in that scope.
  6. It answers the document with `serializeState(state)` in a `<script type="application/json" id="state">` tag.
  Nothing per request is a module-level value, a `ManagedRuntime` or a shared layer. Keyed subject keys match the keyed
  `decisionsRoute(catalog, { key })`. The Mac key comes from `Config.redacted("QADI_SUBJECT_SECRET")`, with a fresh random
  key per process when it is unset, and is built through `effect/crypto`'s `Mac.layerWebCrypto`.
- **D-08 — Cookies and headers (EXAPP-01, decided autonomously).**
  - Every HTML response carries `Cache-Control: private, no-store` and `Vary: Cookie`, set once around the page handler.
    That covers 200, 404, redirects and a 500 from a render failure, so no branch can forget them. Hashed static assets
    keep ordinary caching.
  - Two cookies, both set through `HttpServerResponse` cookie options:
    - `qadi_session` is the demo identity selector: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`.
    - `qadi_subject` holds the rendered subject's `SubjectKey`: `Secure`, `SameSite=Lax`, `Path=/`, not `HttpOnly`,
      because the browser reads it. It is the only place the browser's key comes from (locked: never page state, never
      props).
  - Every page render sets `qadi_subject` to the key it rendered for, `anonymous`'s key included.
  - Sign-out (`POST /session/sign-out`) clears both cookies in its response (`Max-Age=0`). The next render, with no
    session, renders as `anonymous` and sets that key anew.
  - Sign-in (`POST /session`, a JSON `{ user }`) answers 204 and sets both cookies.
  - The session cookie is an unsigned demo selector, as in the Next.js newsroom (authentication is outside Qadi). The
    README says so.
- **D-09 — Enforcement routes (EXAPP-03, decided autonomously).** `decisionsRoute(catalog, { key })` is mounted at
  `DECISIONS_ROUTE_PATH` (`"/__decide"`, Phase 116, not the milestone draft's `/qadi/decisions`). A `SubjectExtractor`
  reads `qadi_session`. Two routes are guarded by `addGuardedRoute` with a `loadResource` that loads the server-held
  article by id:
  - `GET /api/articles/:id` under `readArticle`, answering the projected content.
  - `POST /api/articles/:id/publish` under `publishArticle`.
  The guard never reads anything the client sent about the resource. That is why a forged projection that
  `/__decide` answers `Allow` for still gets 403 here.
- **D-10 — The client bundle is built with Vite (decided autonomously).** Vite 8 is already in the lockfile through
  vitest, and it is the toolchain `effect/ui`'s guide documents. `vite build` makes the browser bundle from
  `src/client/main.ts`. `vite build --ssr src/server/main.ts` makes the runnable server, because CI's Node 22.12 leg
  cannot run `.ts` directly. Playwright's `webServer` runs `node dist/server/main.js`. `vite` is added as a devDependency
  at the version already locked, so no new download. Rejected: `tsx` or `--experimental-strip-types` (an undeclared
  transitive dependency, or a flag). Rejected: `HtmlServerVite.plugin`, which renders through its own handler and so
  defeats D-06/D-07.
- **D-11 — Client start follows the as-built docs exactly (decided autonomously).**
  - `src/client/main.ts` reads `qadi_subject` through a small `SubjectCookie` service. That is a
    `Context.Service` with a `document.cookie` implementation and a test implementation. It decodes the value with
    `SubjectKey`'s schema. A missing or invalid value gives an `undefined` subject state, which reads `Pending`.
  - It builds the client registry with `subjectInitialValue({ key, subject: Option.none() })` and
    `decisionLayer(catalog, { role: "client", evaluate: remoteEvaluation({ url: DECISIONS_ROUTE_PATH }), onSeedSuperseded })`
    over `FetchHttpClient.layer`.
  - It runs `readPageState(stateText)`. `Adopt` leads to `HtmlHydrate.hydrateEffect(App, Router.props(routes), container,
    reading.state)`. `Fresh` calls `container.replaceChildren()` and then `BrowserHost.mountEffect`, or the page renders
    twice.
  - `effect/ui/html` is namespace-imported (`import * as EffectHtml from "effect/ui/html"`), as the docs page and the
    binding's hydration tests do. `effect/ui` is imported by name (AGENTS.md §1).
- **D-12 — Subject switch, sign-out and back (EXAPP-04, decided autonomously).**
  - Sign-in as another user is in-app with no reload. A `SignIn` `Command.Service` posts `/session` and then re-reads
    `qadi_subject` through `SubjectCookie`. That gives the server-set key, never one the browser computed. It then runs
    `SetSubject({ key, subject: Option.none() })`, so every decision re-asks as B and no frame shows A's allow.
  - Sign-out is a `SignOut` Command. It posts `/session/sign-out`, finds the cookie cleared and runs
    `SetSubject(undefined)`, so every gate reads `Pending` (no `Allowed` frame). It then navigates to `/` for a fresh
    anonymous render.
  - A root subscription re-reads `qadi_subject` on `pageshow` (bfcache restores), `visibilitychange` and `focus`, and
    runs `SetSubject` when the key differs. This covers back after a switch made in another tab or before a bfcache
    restore.
  - Mutations (publish) list `invalidates: () => [QadiDecision]`, a function and never an array. The toolbar has a
    "re-check" button issuing `RecheckDecisions`.

### Test strategy
- **D-13 — Three layers, each claim tested where it can be observed deterministically (decided autonomously).**
  1. **Server-render tests** (vitest, `@effect/vitest`, node environment) drive the real app layer through
     `HttpRouter.toWebHandler`.
  2. **In-process hydration and Play tests** (vitest, `happy-dom`):
     - The server half renders through the same handler.
     - The client half hydrates the served HTML with `effect/ui/html`'s `HtmlHydrate`, or drives with
       `effect/ui/testing`'s `Play` and `effect/ui/html/testing`'s `Ssr.ssr`.
     - The client's `HttpClient` is `FetchHttpClient` whose `fetch` is the server's web handler, so the full stack runs
       with no socket. Every `/__decide` call is counted at that seam. This follows the binding's
       `test/hydration/StartupRecheck.test.ts` pattern.
  3. **Playwright e2e** (Chromium, `@playwright/test` at the newsroom's pinned version) runs against the production build,
     for what only a real browser shows: cookie attributes as stored, network requests by URL and time, bfcache, the
     real `mountEffect` append behaviour.
  Tests are written in AGENTS.md style (`it.effect`, `Effect.fn`, no `as`/`any`/`!`). The Playwright specs are the one
  `async`/`await` exception, as the newsroom's are. No suite runs under `NODE_ENV=production` (AGENTS.md §13a). The e2e
  runs against a production bundle, and none of its claims depend on `effect/ui`'s development checks.
- **D-14 — EXAPP-01 proofs.**
  - The concurrent test forces interleaving rather than hoping for it. A test-only wrapper holds A's render on a
    `Deferred` until B's render completes, then releases A. The test then runs 50 interleaved A/B pairs.
  - Each page's `readPageState` reading is `Adopt`. Every entry names only its own subject key. The other subject's
    key, user id and allowed-only text appear nowhere in its HTML.
  - Header tests cover every HTML status class (200, 404, 500): `private, no-store` and `Vary: Cookie`.
  - Cookie tests check the attributes of `qadi_subject` and `qadi_session` on render and sign-in, and `Max-Age=0` for
    both on sign-out.
  - A two-request test shows the registry is per request: no atom value survives across requests.
- **D-15 — EXAPP-02 proofs.**
  - `Ssr.ssr` over the app passes: every instance adopted, and no hydrated entry fetched inside the fetch-free window.
  - The first client frame's markup equals the served markup, and each gate reads the seed's verdict through the keyed
    covered re-check.
  - After the window, `RecheckOnAdoption` re-checks each hydrated seed once (counted at the handler seam).
  - **A for B:** HTML rendered for A, hydrated with a `qadi_subject` cookie of B. No gate ever reads a seed. Every gate's
    first client frame is `Pending`, and the first `/__decide` request names B's key.
  - The late "show details" gate issues its own fetch.
  - E2e repeats the window claim in Chromium: no request to `/__decide` before the window closes, then the re-check
    requests.
- **D-16 — EXAPP-03 proofs.**
  - The publish button is absent from the served HTML and from the hydrated DOM for a reporter and a reader, and present
    for an editor. The sign-off gate renders the `obligated` arm, never `allowed`.
  - The 200-row table's re-check after the window, and its re-ask after a switch to B, are each exactly two `POST`s for
    `editArticle` (100 + 100), counted per policy. Other policies are separate groups of the grouped resolver. Asserted
    in process and in e2e.
  - The forged projection: a reporter `POST`s `/__decide` with a projection claiming a draft is theirs or published, and
    gets `Allow`. The same reporter is refused 403 by both guarded routes for that article.
  - The canary: a sentinel string in a denied draft's body is absent from that page's HTML, `serializeState` text,
    `readPageState`'s decoded state, every `ArticleContent` result, every `/__decide` reply body and the client's message
    log. A control case for an allowed reader shows the body (and the sentinel) does arrive, so the check is not vacuous.
- **D-17 — EXAPP-04 proofs.**
  - **Sign-out**, as a Play test: record every frame of every gate across `SignOut`, and none reads `Allowed`.
  - **Sign-out**, as a server-render test: after sign-out, a request with the cleared cookies renders as `anonymous`.
    A's key appears nowhere, and `qadi_subject` is `anonymous`'s key.
  - **Back-after-switch**, as a Play test: A on `/articles/:id`, navigate to `/`, `SignIn(B)`, `Router` back. The article
    page's decisions are re-fetched under B's key, and no frame shows A's allow (`restore: false`).
  - **Back-after-switch**, in e2e with a real `page.goBack()`, including the `pageshow` cookie re-read.
  - **Fresh branch**: a tampered page state, for example a foreign-subject entry inserted by `page.route` in e2e or by
    the test in process, is `Fresh`. The container holds exactly one app render: no duplicated markup.

### Gates, docs and the newsroom
- **D-18 — `pnpm example` runs both examples as two steps (decided autonomously).** The root script becomes
  `pnpm --filter @qadi/example-nextjs check && pnpm --filter @qadi/example-effect-ui check`.
  `scripts/check-dod-table.mjs` expands it into two rows, because a workspace boundary is one step. So
  `spec/process/definitions-of-done.md` gains step 16, `pnpm --filter @qadi/example-effect-ui check`, and steps 16-28
  renumber to 17-29. Every "step N"/"gate N" reference outside change history is updated (gate 11 finds each one). The
  table's prose gets a paragraph for the new step. `scripts/run-check.mjs`'s `FAST_DROPS` keeps dropping `pnpm example`
  as one alias. Rejected: one `--filter a --filter b` step, which runs two Playwright servers concurrently and hides
  which example failed. The example's own `check` mirrors the newsroom's: `pnpm typecheck && pnpm test && pnpm build &&
  playwright install --with-deps chromium && pnpm test:e2e`. The e2e port is 3221; the newsroom uses 3211.
- **D-19 — "The newsroom example uses the core imports" means the names Phase 116 moved from `@qadi/react` to
  `@qadi/core`:** `outcomeOf`, `currentDecision`, `DecisionOutcome`, `DecisionResult`, `ClientDecision`,
  `SeededAllow`/`SeededDeny`, `permits` and `isSeeded`. Commit `5772b00d` (116-02) already changed the newsroom:
  `Guards.tsx` (`outcomeOf`), `Invalidation.tsx` and `test/seed.test.tsx` (`currentDecision`), `SuspenseDemo.tsx`
  (`permits`). `@qadi/react` no longer exports them, so the newsroom's `typecheck` (step 15) fails on any regression.
  This phase verifies it with a repo-wide grep showing no moved name imported from `@qadi/react` under `examples/`, and
  states it in the verification report. Nothing to change unless the grep finds one.
- **D-20 — Spec and process records (decided autonomously).**
  - One CCR row for the new DoD step, with its id from `scripts/next-id.mjs`. That is the CCR-QD-076 precedent for step
    15.
  - `spec/traceability.md` rows EXAPP-01..04 point at the example's tests.
  - `spec/behaviors/35-effect-ui.md` gains end-to-end evidence lines ("also pinned by") on BEH-QD-895 (startup
    re-check), 896 (page state and the fresh branch) and 897 (canary) naming the example's tests.
  - The HTTP behaviour doc's "presentation, not enforcement" rule gets the forged-projection test as evidence.
  - Documents are revised through `scripts/spec-revise.mjs --date 2026-12-03`.
  - No new BEH, INV or ADR: the example adds no library behaviour.
  - No `.feature` file: there is no new requirement in `spec/behaviors/`.
  - `scripts/check-house-style.mjs`'s doc comment on the scan scope (`:112-121`) names both example steps.
- **D-21 — Docs (decided autonomously).** The example gets a `README.md` in the newsroom's style: what is where, how to
  run, and what building it found. The website's `docs/packages/effect-ui.md` gets one "See it running" link to it, and
  the root README's examples mention gets one line. All website fences stay compiling (step 24).

### Claude's Discretion
- File layout inside `src/` (`domain/`, `server/`, `client/`, `ui/`), component names, styling (minimal inline CSS, no
  framework), the article fixtures and the exact canary string.
- How the 200 articles are generated (deterministic from the domain module) and how the interleaving wrapper of D-14
  is injected (a test-only layer argument to the app builder is fine).
- The plan split, as long as each plan ends with `pnpm check:pr` green. `pnpm example` must be green from the plan that
  first wires the example into it. A full `pnpm check` (with mutation) runs before the phase closes.
- Whether `dev` is `vite build --watch` plus a restarting server, or build-then-start. It is not part of any gate.

### Owner approvals needed
None expected. The DoD table renumbering, the `example` script and the house-style doc comment are what EXAPP-04 asks
for, not changes to an existing expectation. If any existing test expectation goes red (the newsroom's suite, a
binding test, a gate's pinned list beyond D-18), stop and ask the owner first, even in autonomous mode.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `@qadi/effect-ui` (as built):
  - `decisionLayer`, `localEvaluation`/`remoteEvaluation`
  - `decision`/`decisions`/`projectFor`
  - `gate`/`isAllowed`/`decisionAt`/`visibleOf`/`isVisible`, `Can`/`Cannot`
  - `QadiSubject`/`SetSubject`/`subjectInitialValue`/`qadiReads`
  - `RecheckDecisions`, `RecheckOnAdoption`, `readPageState`
  The docs page `apps/website/src/content/docs/docs/packages/effect-ui.md` (Server render section, `:405-466`) is the
  client-start template, including `replaceChildren()`.
- `packages/effect-ui/test/hydration/StartupRecheck.test.ts`: the in-process server-render-then-hydrate pattern (happy-dom,
  `renderToHtml` and `HtmlHydrate`, two registries, two roles). `test/fixtures/Policies.ts` is the catalog fixture style.
- `@qadi/http`:
  - `decisionsRoute(catalog, { key })` (`DecisionsRoute.ts:154-175`), which sets `private, no-store` and `Vary: Cookie`
    itself
  - `addGuardedRoute(method, path, permission, policy, loadResource)` (`GuardRoute.ts:113-140`)
  - `SubjectExtractor`
- `@qadi/core`:
  - `definePolicies`, `subjectKeyOf` (keyed overload `SubjectKey.ts:111-116`), `SubjectKey`, `AuthSubjectWire`
  - `anonymous`, `EvaluationServicesNone`, `DECISIONS_ROUTE_PATH`, `project`, `obligation`/`obliged`
- `@qadi/testing`: `subjectState`, `makeSeededAllow`/`makeSeededDeny`.
- `effect@4.2.0`:
  - `effect/ui/html`: `HtmlServer.renderToHtml` (`HtmlServer.ts:186`), `serializeState` (`:243`),
    `HtmlHydrate.hydrateEffect` (`HtmlHydrate.ts:765`), `BrowserHost.mountEffect` (`BrowserHost.ts:558`),
    `BrowserRouter.layer`
  - `effect/ui/html/HtmlServerHttp.layerHttp`: its route-resolution and status rules are the model for D-07's own handler
  - `effect/ui/html/testing`: `Ssr.ssr`, which fails on a window fetch or an unadopted instance, and `TestHtmlHost`
  - `effect/ui/testing`: `Play`, `TestHost`
  - `effect/http`: `HttpStaticServer`, `Cookies`, `FetchHttpClient`
  - `effect/crypto`: `Mac.layerWebCrypto`
  - `@effect/platform-node` 4.2.0: in the catalog
  - The guide: `node_modules/effect/ai-docs/src/90_ui/09_server/`.
- `examples/nextjs-newsroom`: the package shape (standalone tsconfig, own vitest config, `check` script, Playwright config
  against a production server), the domain (users, articles, policy shapes) and the README's "What building it found"
  form.

### Established Patterns
- Examples consume `lib/` through `exports` maps, so they run after `pnpm spec:package` (step 14) builds. They are outside
  the house-style scan and the root coverage, are linted by root `oxlint`, and are gated by their own `check` as one DoD
  step each.
- Decisions are presentation and enforcement is the guarded route on server-held resources (ADR-QD-230, BEH-QD-889..897,
  `07-enforcement.md`).
- Readers take the subject state last (D-36 of Phase 118). An obligated allow is not an allow to any reader (D-13b,
  D-13c).
- The DoD table is checked against `pnpm check`'s expansion. Inserting a step renumbers what follows, and gate 11 finds
  each stale reference (the CCR-QD-108 precedent).

### Integration Points
- New: `examples/effect-ui-newsroom/**`.
- Edited:
  - `package.json` (`example`) and `pnpm-lock.yaml` (the new member)
  - `spec/process/definitions-of-done.md` (step 16, renumbering) and every reference to a renumbered step
  - `spec/traceability.md`, `spec/behaviors/35-effect-ui.md`, the HTTP behaviour doc, `spec/` CCR table
  - `scripts/check-house-style.mjs` (doc comment only)
  - `apps/website/src/content/docs/docs/packages/effect-ui.md` (one link), `README.md`

</code_context>

<specifics>
## Specific Ideas

- **Conflicts and tensions with the roadmap wording, resolved here:**
  - **"`qadi_subject` … cleared on sign-out" against "logged out is core's `anonymous`, a known state".** The sign-out
    response clears the cookie, the client reads `undefined` (every gate `Pending`), and the next render, as
    `anonymous`, sets `anonymous`'s key anew (D-08, D-12).
  - **"No client fetch inside the window" against D-13a's startup re-check.** Both hold, because the re-check starts
    after the window closes (BEH-QD-895's prototype: `inWindow: false`). So a test asserts "none inside, exactly one per
    seed after", never "none at all" (D-15).
  - **"A page for A with B's cookie adopts no seed".** As built, `readPageState` takes no expected key (Phase 118 D-46
    rejected comparing with the cookie), so A's entries are adopted into the cache but never read: B's components ask
    under B's key. "Adopts no seed" is therefore tested as "no gate reads a seed and the first frame is `Pending`", not
    as a `Fresh` reading (D-15). Planning should check early that `Ssr.ssr`/`HtmlHydrate` accept a root whose query args
    differ from the server's without refusing adoption. If it refuses, stop and report it as a binding finding.
  - **The decisions route path is `/__decide`** (`DECISIONS_ROUTE_PATH`), not the milestone draft's `/qadi/decisions`.
  - **"A 200-row table … in two requests":** the grouped resolver groups by subject and policy, so the count is per
    policy (D-16).
- `invalidates: () => [QadiDecision]` is a function. `RecheckOnAdoption` goes once under the root. The fresh branch calls
  `container.replaceChildren()` first. These three are the Phase 118 hand-offs, each with a test in this phase.
- Secure cookies over plain HTTP in Playwright: use `http://localhost:3221` as the base URL, a secure context in
  Chromium, rather than `127.0.0.1`. Confirm at planning that Chromium stores `Secure` cookies there.

</specifics>

<deferred>
## Deferred Ideas

- Devtools for Effect UI hosts: the next milestone (`.planning/MILESTONE-CONTEXT.devtools.md`).
- A `readPageState(text, expectedKey)` that refuses a page rendered for another subject up front, so A's markup is
  replaced at script start rather than at the first re-render. That is a binding change Phase 118 D-46 rejected. Reopen
  only with the owner.
- Signed or real sessions in the example (authentication is outside Qadi, the same stance as the Next.js newsroom).
- Port-reading policies in the Effect UI example (the Next.js newsroom covers ports).
- Scanning `examples/*` with the house-style rules (the scan's documented scope excludes examples).
- `reactivityKeys` (EUI-F1) and `localEvaluation` browser hardening (EUI-F2) stay deferred from Phase 118.

</deferred>

## Owner decision D-16a (2026-12-04, during 119-04)

119-04's executor measured the desk asking 15 questions in one `POST`, not 200 in two. The binding keys a
`decisions` entry on the resource as `projectFor` cuts it, and `editArticle` read only `authorId` and `desk`
(5 authors × 3 desks), so equal projections were one question. The binding is right; the catalog could not
show EXAPP-03's "a 200-row table served in two requests".

The owner chose (AskUserQuestion, 2026-12-04): **`editArticle` gains a real rule that reads the article id** — a
legal hold: a short, fixed list of held article ids that no one may edit. Every row then projects to a distinct
question, so the re-check after the window and the re-ask after a switch to B stay exactly two `POST`s of 100
for `editArticle`. EXAPP-03, D-16 and plans 05 to 08 stand unchanged.

- Editing `src/domain/policies.ts` and `test/Catalog.test.ts` for the hold is owner-approved: the `editArticle`
  oracle in the catalog test gains the hold, and new rows pin that a held article is denied to its author and to
  its desk's editor. No other expectation changes.
- The held ids are none of the named fixtures (`karimPoliticsDraft` a-007, `nadiaCanaryDraft` a-042,
  `longTitleArticle` a-099) and none an earlier or later plan names; `readArticle`, `publishArticle` and
  `publishWithSignOff` are untouched.
