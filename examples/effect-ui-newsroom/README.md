# Qadi in an Effect UI app

A newsroom whose pages are rendered by a per-request server handler, hydrated in the
browser without a flash of the wrong state, and enforced by `@qadi/http`. It is the
runnable evidence for [`@qadi/effect-ui`](../../apps/website/src/content/docs/docs/packages/effect-ui.md):
a decision is a query, a decisions allow is presentation, and enforcement is the
server's.

```bash
pnpm build                                          # the packages this consumes
pnpm --filter @qadi/example-effect-ui dev           # http://localhost:3221
pnpm --filter @qadi/example-effect-ui check         # step 16 of `pnpm check`
```

`dev` is a development-mode build (`NODE_ENV=development`, so the bundler resolves the `development` import
condition and the dock is the eager one) followed by the server started with `NODE_ENV=development`
(`PORT` overrides 3221; the Next.js newsroom uses 3211), so the dock is the eager one with the
gate registry, and the server mounts all five devtools routes. The server listens on `127.0.0.1` only, so those
routes are not served on the machine's other interfaces. `pnpm build` and `start` are the
production pair: `start` runs the server with `NODE_ENV=production`, and the server reads a missing `NODE_ENV` as production
too, so only an explicit `NODE_ENV=development` mounts the development routes or sends a span to Effect DevTools. The example consumes `@qadi/*` through their `exports`
maps against the emitted `lib/`, as any other consumer does, so `pnpm build` comes
first.

The session cookies are `Secure`, so the app needs a secure context: `http://localhost`
in Chromium (what `dev` serves), or HTTPS. A browser that does not treat the address as
secure never stores them, and every gate reads `Pending`.

---

## What it shows

- **Four policies** (`src/domain/policies.ts`): `readArticle`, `editArticle`,
  `publishArticle` and `publishWithSignOff`, the last an obligated allow for the
  editor. `editArticle` reads the article's id for a legal hold on four articles, so
  every row of the desk is a distinct question.
- **A desk of 200 rows**, each with its own gate. After the adoption window the desk
  re-checks all of them in two `/__decide` requests of 100 for `editArticle`, and
  again after a switch of user.
- **An article page whose publish action is hidden.** A reporter and a reader get
  HTML with no publish button, served and hydrated; an editor gets one. The sign-off
  chip renders the `obligated` arm, never the `allowed` one.
- **A late details gate** on the article page that asks `/__decide` on its own after
  adoption.
- **A fresh branch.** A page state that does not read as ours (another subject's
  entry, a missing or tampered payload) is refused whole and the app renders once
  from an emptied container.
- **Switching user and going back.** Sign-out, sign-in and the browser's back button
  never show the previous subject's allow in any frame.
- **The Qadi devtools dock**, mounted by `devtoolsMount` on one element of the app
  (see "The devtools dock" below).

## The session is an unsigned demo selector

`qadi_session` holds a persona name (`editor`, `reporter`, `reader` or `auditor`). It is
**unsigned**: authentication is outside Qadi, and a real application puts its own
session, a signed cookie or a token, behind `SubjectExtractor` instead. Copying this
cookie into production would let any visitor name themselves an editor. A missing,
empty or unknown value is core's `anonymous`.

`POST /session` and `POST /session/sign-out` carry no cross-site protection (no CSRF
token, no origin check). That is acceptable for an unsigned demo selector and not for a
real session.

There are two cookies, both `Secure` and `SameSite=Lax` on `/`:

| Cookie | `HttpOnly` | Who writes it | What it is |
| ------ | ---------- | ------------- | ---------- |
| `qadi_session` | yes | `POST /session`, cleared by sign-out | The persona. Read by the page render and by `/__decide`, never from a header. |
| `qadi_subject` | no | the server, on every render and on `GET /session` | The key of the subject the page was rendered for. The browser's only source of its own key. |

The key is an HMAC of the subject id, so it reveals nothing about who is asking. The
secret is `QADI_SUBJECT_SECRET` when set, and otherwise random bytes held for the life
of the process (so keys do not survive a restart, which is fine for a demo and wrong
for a deployment with more than one instance).

## Where enforcement lives

`src/server/api.ts` mounts two guarded routes with `addGuardedRoute`
(`GET /api/articles/:id` and `POST /api/articles/:id/publish`). Each evaluates the
policy against the article **the server holds**, on every request.

It evaluates against that article's attributes (`attributesOf`), never the article
itself. A decision's resource is recorded in the decision log, refused requests
included, and the auditor reads that log without being able to read a draft. The body
is read after the Allow (`src/server/content.ts`).

`/__decide` answers for the resource a client *describes*, because that is what a
decisions answer is: a question about what to show. A forged projection can make it
say `Allow`, and the same caller is still refused `403` by both guarded routes. A
decisions allow is presentation, never enforcement (see the page's "What the binding
does not do").

Nothing secret rides in page state. The canary is a sentinel string, `CANARY` in
`src/domain/articles.ts`, in the body of a draft the reader may not read; the tests
look for it in every place a browser could receive it.

## The devtools dock

Two calls set it up. The server makes one `devtoolsServer` per app build (`src/server/app.ts`) and mounts its
`routes`, and the page hands `devtoolsMount` four values (`src/ui/Devtools.ts`):

```ts
// server: one log, one port-call collector and the guarded routes over them
const devtools = devtoolsServer({
  environment: "Server",
  capacity: 500,
  redact: NO_REDACTION,
  permission: readDevtools,
  policy: canReadDevtools,
  remedies: { permission: readRemedies, policy: canReadRemedies }, // see "Remedies", below
  ...deployment, // from NODE_ENV, below
});
// provide devtools.layer where the evaluations record, and mount devtools.routes

// page: the element's mount
host.onMount(devtoolsMount({ url: "/", gates, subjectKey, catalog }));
```

`src/ui/Devtools.ts` renders one empty `div`, and `devtoolsMount` from `@qadi/devtools-ui/effect-ui`
puts the dock on it once the browser has committed the element. A mount never runs on the server, so the
served markup and the markup the browser adopts are identical: the dock adds no client-only element and
cannot break adoption. The browser entry holds the mount's args (`src/client/devtools.ts`) before the app
starts; a server render and the in-process tests hold none, so no dock starts there. `url` is the literal
`"/"` (the routes are at the root, and the island trims the trailing `/`), `subjectKey` is the key of the shared
subject value the component reads (`h.reads.qadiSubject.key`), which is the page's real subject for the whole of a devtools
sandbox (the binding's own entries read a sandbox-first value of their own, `qadiAsking`), so a subject switch reconfigures the dock, and the Guards tab's questions are derived from
`gates` and `catalog` by the wrapper.

- **`deployment` from `NODE_ENV`.** The server reads `NODE_ENV` through `Config` (default `production`, so it fails
  closed): anything but `development` mounts only `allowInProduction: ["decisions", "diagnostics"]`, and `development` mounts all
  seven routes (the fifth to seventh, `remedies`, `whoCan` and `whyNot`, because the newsroom passes those options). Each
  mounted route still re-authorizes on every request, each its own policy: `devtools:read` for the first four, read and
  remedies for `/__remedies`, read and who-can for `/__who-can`, read and why-not for `/__why-not` (the grant `qadi
  explain` and the MCP `explain` tool ask before they show a denial's closest branches or its remedies); the list names exposure and relaxes no guard. So in production `/__decisions/backlog` and `/__permissions` are `404`,
  and `/__decisions` and `/__diagnostics` answer `200` to the editor persona and `403` to the reporter, the
  reader and a request with no session (`test/devtools-routes.test.ts`). The guard is only as strong as the
  session: the personas are an unsigned selector, so the demo grants `devtools:read` to any visitor who
  posts `{"user":"editor"}`, and `/__decisions` then serves every recorded decision, other subjects' ids and
  resources included. A real app puts authentication in front of it.
- **Remedies are a second grant, and the auditor is the reader-only viewer.** Why not (the dock's view of why a
  decision was denied) is shown to every viewer who reads the decisions; the remedies under it, which edit the
  denied input until it would allow and verify the result against the live policy, are shown only to a viewer
  who also holds `devtools:remedies`. The `remedies` option mounts one more route, `/__remedies`, which answers
  `204` to a viewer who holds both permissions and `403` to any other; the dock treats nothing but an exact
  `204` as the grant, and without it draws no remedy heading, button, row or text. The editor holds both. The
  `auditor` persona (Hana, `id: "hana"`) holds `devtools:read` and nothing else: its dock lists the denial and
  its branches and offers no remedy, which `e2e/dev/explaining.spec.ts` scans for seven remedy strings, in Why not
  and in the Simulator. A host enables remedies by naming `remedies: { permission, policy }` in `devtoolsServer`
  (the policy defaults to `hasPermission(permission)`); a production server mounts the route only when
  `allowInProduction` names `"remedies"` as well, and this one does not, so a production page's dock holds no
  remedy even for the editor (`e2e/devtools.spec.ts`, `test/devtools-routes.test.ts`).
- **Pins and exported tests need two options naming the catalog.** `src/client/devtools.ts` hands the dock
  `catalogue: { policies, roles }`, so a pin of `publishArticle` is a named pin and not a copy of its JSON, and
  `testExport: { catalog: { module: "../src/domain/policies.ts", exportName: "catalog" } }`, so `Copy as test`
  imports that `catalog` and resolves the pin's policy by name (the specifier is written as given, so it is the path from `test/`, where
  the exported text is saved, to `src/domain/policies.ts`). The pins live in the browser's `localStorage`
  under the development dock (`sessionStorage` under the on-demand one, so a production page keeps none past its
  tab), and `e2e/dev/policy-work.spec.ts` shows one surviving a reload.
- **Policy work, in a real browser.** `e2e/dev/policy-work.spec.ts` drives the development dock through the rest of
  it: a pin's draft badge changes when the Policies tab's draft of its policy changes its verdict; `Copy as test`
  shows the block `test/PinExport.test.ts` holds (the pin's name resolves through the catalogue the dock was handed,
  so the case is run and reproduces: that file is the golden the spec compares the dock's text with and a running `it.effect` the
  example's `pnpm test` runs against `src/domain/policies.ts`); a draft that lets the reader publish is listed as a widening that names the reader the
  Simulator asked about; `Coverage`, after the window is reset and one reader reads a published article, marks the
  branches of `readArticle` it never reached `not reached this session`; the auditor, who holds `devtools:read`
  without `devtools:remedies`, reads the diff's sentence that no question was synthesised for it; and `Replay
  decisions` replays the log's recorded decisions of `publishArticle` through a draft that flips them. The log is
  every spec's, so a count of recorded decisions is read from the dock and never assumed.
- **The gate registry, in development only.** The client makes one `makeGateRegistry()` and hands it to
  `decisionLayer({ gates })` and to the dock only when `import.meta.env.DEV` is true, so `pnpm dev` lists
  every mounted `Can` in the Guards tab and a production build makes no registry and says
  `no guard registry`.
- **The page pause, in development only.** `src/client/main.ts` adds `devtoolsTimeTravel()` when
  `import.meta.env.DEV` is true, fanned out with the client's own log through `MessageLog.fanout` so the end-to-end
  handle still reads every entry, and the development build records the page for the Inspector's `Pause page here`.
  Pausing hides the paused root's container, so the development dock is mounted in a root of its own
  (`DevtoolsApart`, a container beside `#app`) and the app's `Devtools` host stays a bare `div`; a production build
  adds no layer and mounts the dock where this section began. `e2e/dev/page-pause.spec.ts` pauses the page at a row
  recorded before a publish, clicks the painted copy and counts the page's requests until the resume (none), and
  `e2e/devtools.spec.ts` shows the production dock has no pause control.
- **Production loads the dock on demand.** A production bundle gets the on-demand mount: the page is Dormant
  at load (no pill, no shadow root), the chord (`Alt+Shift+Q`) asks `/__diagnostics`, and only a `200` loads
  the dock's chunk. A subject without `devtools:read` gets a `403`, no dock and no dock code. `pnpm check`
  proves it twice: `scripts/check-bundle-sentinel.mjs` finds the renderer's sentinel only behind a dynamic
  `import()` in the e2e client build (and, run with `--server` on `dist-e2e/server`, finds no live sandbox or joins marker in the
  server bundle: `vite.config.ts` resolves the package `imports` conditions from the build's mode, so an ambient
  `NODE_ENV=development` cannot give a production build the live modules), and `e2e/devtools.spec.ts` reads every script response (none holds
  the sentinel before the `200`, and none ever does for the reporter) and the page's global names and symbols
  before the chord and after the load or the refusal.
- **Not locatable.** An Effect UI `Can` is headless: it has no node of its own, so the lens cannot outline it.
  A development build's Guards tab lists each one as `not locatable: headless, it has no node of its own`,
  and its highlight control says there is nothing to point at.

### The Access and Sandbox tabs

- **Access asks what a policy lets through, over the declared roles.** `src/client/devtools.ts` declares one role per
  persona in the catalogue (`editor`, `reporter`, `reader`, `auditor`), which are the matrix's candidates beside the
  subject who holds no role. The matrix runs one policy over those candidates, the actions and the resources typed in
  the form, and a cell opens the explanation of its verdict; `Who can` lists, for one action on one resource, who is
  allowed with the way in and who is denied with the closest miss. `Who can` is a grant of its own, `devtools:whoCan`,
  which only the editor persona holds: the `whoCan` option mounts `/__who-can`, which answers `204` to a viewer who
  holds `devtools:read` and `devtools:whoCan` and `403` to any other, and the dock draws the view only on an exact `204`.
  The auditor and the reader see the matrix and no `Who can`, and the dock asks the route at most once, for the grant
  (`e2e/dev/exploring.spec.ts`, `test/devtools-routes.test.ts`). A production server does not name `"whoCan"` in
  `allowInProduction`, so the route is `404` there.
- **The Sandbox tab is development only.** It starts a sandbox that decides the page's guards in the browser, with
  faults armed on the ports, questions held `Pending` or `Rechecking`, and any declared or typed subject: a fault on
  `AttributeResolver` turns the `Your access` row to `Couldn't check`, a hold turns the publish control to `Checking…`,
  and `Reset sandbox` on the banner (or an end of the page's own subject) puts the real answers back. The page's server,
  stores, cache, log and `localStorage` are not touched, and `e2e/dev/sandbox.spec.ts` counts no request to
  `/__decide` from the first start to the last reset. The banner is on the viewport's top edge and the dock yields to
  it; `e2e/dev/banner.spec.ts` pins that, and that a host's own `!important` rules do not hide it. In a production build
  the same tab is one sentence, no control: `e2e/devtools.spec.ts` shows it, reads every script response for the
  development build's marker (`qadi-sandbox-live`) and finds none, and `test/Bundle.test.ts` pins the same on the two
  built bundles.
- **What this host limits.** The page knows its subject by key only (the cookie's: the browser never holds the
  subject), so `Yourself`, which needs the subject's grants, is refused with its reason and every sandbox here chooses a
  subject (`any subject holding role editor`, and the like). An Effect UI `Can` registers no element, so the lens has
  nothing to point at and a hold is pressed on the Sandbox tab's held-question rows, which run the same command as the
  lens popover's `Hold Pending`. The sandbox's key is made with Web Crypto, which a browser offers only in a secure
  context: over `https` or on `localhost`, so a development page opened on a LAN address over plain `http` is refused
  with `KeyNotMinted` and the tab says so.

Open the dock with `Alt+Shift+Q`, or from its pill once it has loaded.

### The dock through `qadi devtools`

The same production server can be read from outside the page. `@qadi/cli` is a development dependency here, so
`pnpm exec qadi devtools http://localhost:3221 --port 0` (with the session cookie in `QADI_HEADERS`, for example
`Cookie: qadi_session=editor`, never a flag) serves the production dock on `127.0.0.1` and prints the link, whose
fragment is the run's key. The page reads the key once and drops it from the address, holds no cookie of its own, and
the proxy refuses a page from any other origin. Each upstream must report its own environment: this app's production and
development servers both report `Server`, so naming both is refused with exit code 2, and a second upstream that reports
`Edge` shares the one dock. `e2e/cli-devtools.spec.ts` drives all of it in Chromium against the e2e build (the second
upstream is `e2e/support/EdgeUpstream.ts`, the bin is `e2e/support/QadiProcess.ts`).

### The cross-host pass

The plain page proves the dock by keyboard on a page with no framework; this app proves the same dock on an Effect UI host,
mounted through `devtoolsMount` (`@qadi/devtools-ui/effect-ui`). `e2e/crosshost.spec.ts` (the production build, port 3221) and
`e2e/dev/crosshost.spec.ts` (the development build, port 3222) reach every tab of the dock once by keyboard, each step judged
by `e2e/support/Journey.ts` (focus on an element of the dock's root, a solid ring, the element and its ring wholly in view, no
pointer press or console error), with an axe scan at each tab (`e2e/support/Axe.ts`, in both colour schemes, in every root the
island draws). Production counts nine Log columns and no pause control; development counts ten, `cause` among them, with
`effect/ui`'s development checks running under the dock, so a check it trips is a console error. The development project also
reads the started sandbox by keyboard with its banner and lane (`e2e/dev/sandbox-keyboard.spec.ts`), the time-travel pause
(`e2e/dev/time-travel.spec.ts`) and the caused-by join (`e2e/dev/joins.spec.ts`). Every wait is on a named state of
`e2e/support/Waits.ts` or `e2e/support/Keys.ts`, never on `networkidle` or a sleep, which `node scripts/check-house-style.mjs`
(its `e2e-waits` rule) refuses. `pnpm --filter @qadi/example-effect-ui check` runs it all, and `node scripts/e2e.mjs`, which
finds this example's own Playwright binary, runs the browser suite alone.

### The trace chip and Effect DevTools

In development the Inspector's trace id has one action, `Copy for Effect DevTools`. It copies the full id and says so; it
does not open Effect DevTools, whose protocol has no request that does. The server provides Effect's own `DevTools.layer()`
under an explicit development deployment (`src/server/EffectDevtools.ts`, chosen by the `NODE_ENV` the devtools routes read), so run
Effect DevTools (its server listens on `ws://localhost:34437`), start this app with `pnpm dev`, open a decision in the dock,
press `Copy for Effect DevTools`, and search the copied id in the Tracer. A production server, `pnpm start` or a server
started with no `NODE_ENV`, provides no layer and sends no span. `test/EffectDevtoolsTrace.test.ts` runs effect's `DevToolsServer.run` in-process, evaluates through this app's layer
under `DevTools.layerSocket`, and finds a received `qadi.evaluate` span whose trace id is the decision record's `traceId`.

---

## What building it found

- **A `decisions` entry is keyed on the projection, not on the row.** The desk's policy first read two
  low-cardinality attributes (five authors, three desks), so 200 rows were 15 distinct questions and one
  request, not two of 100. The binding is right: equal projections are one question. The catalog was
  what could not show a 200-row table, so `editArticle` gained a real rule that reads the article id (a
  legal hold on four articles), and every row is now its own question.
- **A layer lives as long as the effect it is provided to.** A browser entry that provided the client
  layer to `start(...)` and then waited outside the provide closed the decisions layer as soon as
  hydration returned: every re-check was logged as started and none was ever sent. The in-process tests
  keep the layer alive until the re-check settles, so only Chromium could see it. The entry now waits
  inside the provide.
- **A render holds a 500 ms budget for its fetches.** Building the evaluation services per fetch, or per
  request, spent it, and a render under load dropped its state entries. The article content takes the
  app's standing services once, from where the app provides them.
- **Logged out is `anonymous`'s key, not no key.** `SetSubject` requires a key, so sign-out sets
  `anonymous`'s, read from the cookie the server sets on `GET /session`.
- **A page that lists every persona leaks them.** A picker served in the HTML put other subjects' names in
  one subject's page, so its options render after a client-only message and a served page names only the
  persona it was rendered for.
- **A title template does not wrap the title of its own component.** The root sets one whole title.
- **A trailing-slash redirect must stay on this origin.** The router prints a request path that begins
  with `//` as `//host`, which a browser follows to another origin, so a redirect target that is not a path
  starting with one `/` is answered `404` instead.

---

## What is where

| Path | What it is |
| ---- | ---------- |
| `src/server/app.ts` | The app as one layer: the pages, the session routes, `/__decide`, the two guarded routes, the `devtoolsServer` log and its guarded routes. Runtime-neutral; tests drive it through `HttpRouter.toWebHandler`. |
| `src/server/main.ts` | The Node entry: the server, the signal handling and the build's files. The only Node file. |
| `src/server/page.ts` | One render per request: the markup, the embedded page state and the cache headers (`private, no-store`, `Vary: Cookie`). |
| `src/server/session.ts` | The two cookies, the demo subject extractor and the session routes. |
| `src/client/start.ts` | `readPageState`, then `Adopt` hydrates and `Fresh` empties the container and mounts. |
| `src/ui/` | The components: `Desk`, `Article`, `Toolbar`, and `App`, whose subscriptions re-read the cookie on `pageshow`, `visibilitychange` and `focus`. |
| `src/ui/Devtools.ts`, `src/client/devtools.ts` | The dock's host element and the args the browser hands `devtoolsMount`: the base url, the gate registry (development only) and the catalog. |
| `src/domain/` | The catalog, the `devtools:read`, `devtools:remedies`, `devtools:whoCan` and `devtools:whyNot` permissions, the 200 deterministic articles and the four demo users. |

---

## Testing

Three layers, each claim tested where it can be observed deterministically. Titles
are the claims; run `pnpm --filter @qadi/example-effect-ui test` for the first two
and `test:e2e` for the third. The e2e server runs on `@effect/platform-node`, which needs
Node `>=22.19.0`; `check` runs the browser suite through `scripts/e2e.mjs`, which skips it,
saying so, on an older Node.

1. **Server render**, node, no socket (`Catalog`, `Session`, `Headers`,
   `Concurrency`, `Enforcement`). The real app layer through
   `HttpRouter.toWebHandler`. `a forged projection that /__decide allows is still
   refused 403 by both guarded routes`; `50 interleaved renders for two subjects
   each hold only their own subject's decisions`; every HTML status carries
   `private, no-store` and `Vary: Cookie`.
2. **In-process client** (`Hydration`, `Adoption.ssr`, `Fresh`, `Desk`, `Article`,
   `Canary`, `Switch.play`), happy-dom. The server half renders through the same
   handler; the client half hydrates the served HTML through a `fetch` that is that
   handler, with every `/__decide` call counted. `Ssr adopts every instance of the
   desk and the article page with no stored fetch inside the window`; `a page state
   that does not read as ours renders the app once from an emptied container`;
   `signing out shows Allowed in no frame and asks nothing as the previous subject`.
3. **Chromium against the e2e build** (`e2e/`), the production build plus the test
   handle (`window.newsroomE2e`, compiled out of production; `test/Bundle.test.ts`
   builds both and pins each): what only a real browser
   shows. The cookie attributes as stored, the requests by URL and time (nothing
   before the window closes, then the desk's two), a back-forward restore with its
   `pageshow`, and the hidden publish button served with JavaScript off.

`pnpm check` runs all of it as one step, named by command:
`pnpm --filter @qadi/example-effect-ui check` (typecheck, the vitest suite with the bundle test, the
e2e build, the development build, the bundle sentinel on the e2e client and, with `--server`, on the e2e server output, then Playwright on port 3221 against a server running with
`NODE_ENV=production` and, for the specs under `e2e/dev/`, on port 3222 against the development build).
