# Phase 119: Example app - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** 22 new/modified groups
**Analogs found:** 20 / 22 (all analog paths verified git-tracked with `git ls-files`)

## Verified names (effect@4.2.0, `node_modules/effect/src/`)

| Name in CONTEXT.md | Exists? | Real location |
|---|---|---|
| `HtmlServer.renderToHtml` | yes | `ui/html/HtmlServer.ts:186` |
| `HtmlServer.serializeState` | yes | `ui/html/HtmlServer.ts:243` |
| `HtmlHydrate.hydrateEffect` | yes | `ui/html/HtmlHydrate.ts:765` |
| `BrowserHost.mountEffect` | yes | `ui/html/BrowserHost.ts:558` |
| `Router.static` | yes, exported as an alias: `static_ as static` | `ui/Router.ts:2835`; used `ui/html/HtmlServerHttp.ts:195` as `Router.static({ routes, url: request.url })` |
| `Router.props(routes)` | yes | `ui/Router.ts:919` |
| `HttpRouter.toWebHandler` | yes. Import path is `effect/http/HttpRouter`, NOT `unstable/http` | `http/HttpRouter.ts:1585` |
| `Ssr.ssr` | not grep-confirmed; `effect/ui/html/testing` is the module. Open `ui/html/testing/` before planning the Ssr plan. | |
| `class` and `data-*` on plain elements | `class`: yes, `h.el("p").class("x")` (`ui/html/Html.ts:1207`). `data-*`: no dedicated method; use `.attr("data-state", v)` (`.attr` is the generic form, used `Html.ts:99`). `.style(...)` also exists (`:1169`). So the stylesheet-plus-`data-state` plan in UI-SPEC works. | |
| `effect/http` modules | `Cookies.ts`, `FetchHttpClient.ts`, `HttpStaticServer.ts` all exist. `effect/crypto/Mac.ts` exists. | `node_modules/effect/src/http/`, `crypto/` |

## House-style gate: nothing to add for the example

`effect-ui-imports` (`scripts/check-house-style.mjs:75-85`) reads only `packages/{core,http,react,testing}/src` and
`packages/effect-ui/{src,test}`. The only `effect/ui/html` allowance is `packages/effect-ui/test/hydration/`. The example is NOT scanned
(`scripts/check-house-style.mjs:112-121`: "`examples/*` and `apps/*` are deliberately not scanned"). So CONTEXT.md's premise that the
example must be added to an allow-list is false. No allow-list edit is needed. The only edit to that file is the doc comment at `:112-121`
(D-20), where "(step 15 of `pnpm check`)" becomes both example steps. `NAMED_EFFECT_UI_SPECIFIERS` (`:2658`) is scoped to `packages/effect-ui/`; irrelevant.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `examples/effect-ui-newsroom/package.json` | config | n/a | `examples/nextjs-newsroom/package.json` | exact |
| `.../tsconfig.json` | config | n/a | `examples/nextjs-newsroom/tsconfig.json` | exact (drop next plugin/jsx) |
| `.../vitest.config.ts` | config | n/a | `examples/nextjs-newsroom/vitest.config.ts` | exact |
| `.../playwright.config.ts` | config | n/a | `examples/nextjs-newsroom/playwright.config.ts` | exact (port 3221, `localhost`) |
| `.../vite.config.ts` (client + ssr build) | config | batch | none in repo | no analog |
| `.../src/domain/{users,articles,policies}.ts` | model | transform | `examples/nextjs-newsroom/src/domain/subjects.ts`, `articles.ts`, `policies.ts` | role-match |
| `.../src/server/session.ts` (cookie read/write) | service | request-response | `examples/nextjs-newsroom/src/server/session.ts` (`userFromCookieHeader`) | role-match |
| `.../src/server/app.ts` (HttpRouter layer) | route | request-response | `examples/http-advanced/server.ts` | role-match |
| `.../src/server/page.ts` (per-request render) | controller | request-response | `packages/effect-ui/test/hydration/StartupRecheck.test.ts` (`environment`, `hydrated`) and `HtmlServerHttp.ts:119-200` | partial |
| `.../src/server/main.ts` (Node entry) | config | request-response | `examples/http-advanced/server.ts` (tail, `NodeHttp`) | role-match |
| `.../src/client/main.ts` (client start) | component | event-driven | `apps/website/.../effect-ui.md:405-466` and `PageStateFresh.test.ts` `clientFor` | partial |
| `.../src/client/SubjectCookie.ts` | service | request-response | AGENTS.md section 2 shape | no analog (convention only) |
| `.../src/ui/*` (App, Desk, Article, Toolbar) | component | event-driven | `StartupRecheck.test.ts` `Page`, `PageStateFresh.test.ts` `Page` | role-match |
| `.../test/*.test.ts` (render, hydrate, Play) | test | request-response | `packages/effect-ui/test/hydration/*.test.ts`, `packages/effect-ui/test/Canary.play.test.ts`, `packages/http/test/DecisionsRoute.test.ts` | role-match |
| `.../e2e/*.spec.ts` | test | request-response | `examples/nextjs-newsroom/e2e/ssr.spec.ts` | exact |
| `package.json` (root `example`) | config | n/a | itself, line 54 | exact |
| `spec/process/definitions-of-done.md` | config | n/a | itself, table lines 28-50 | exact |
| `scripts/check-dod-table.mjs`, `scripts/run-check.mjs` | utility | n/a | read only; expected no edits | n/a |
| `spec/traceability.md`, `35-effect-ui.md`, HTTP behaviour doc, README | doc | n/a | revise via `scripts/spec-revise.mjs` | n/a |

## Pattern Assignments

### `examples/effect-ui-newsroom/package.json`

**Analog:** `examples/nextjs-newsroom/package.json` (full file read).

```json
{ "name": "@qadi/example-nextjs", "version": "0.0.0", "private": true, "type": "module", "license": "MIT",
  "scripts": {
    "typecheck": "tsc --noEmit -p tsconfig.json",
    "test": "vitest run",
    "test:e2e": "playwright test",
    "check": "pnpm typecheck && pnpm test && pnpm build && playwright install --with-deps chromium && pnpm test:e2e" },
  "dependencies": { "@qadi/core": "workspace:*", "effect": "catalog:" },
  "devDependencies": { "@playwright/test": "1.65.0", "@types/node": "^22.12.0", "happy-dom": "catalog:", "typescript": "catalog:", "vitest": "catalog:" },
  "engines": { "node": ">=22.12.0" } }
```

Change the name to `@qadi/example-effect-ui`. Add deps `@qadi/http`, `@qadi/effect-ui`, `@effect/platform-node` (`catalog:`), devDeps `@qadi/testing`, `@effect/vitest` (`catalog:`; it is in `pnpm-workspace.yaml`'s catalog) and `vite`. Add `build` = `vite build && vite build --ssr src/server/main.ts`. Add `start` = `node dist/server/main.js`. Mirror the exact `check` string. The package filter name must be exactly `@qadi/example-effect-ui` (D-18). `pnpm-workspace.yaml` already globs `examples/*`, so no workspace edit; only `pnpm-lock.yaml` changes.

### `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`

**Analogs:** the three sibling files. Excerpts to copy:
- tsconfig: standalone (no `extends`), `moduleResolution: "bundler"`, `allowImportingTsExtensions`, `verbatimModuleSyntax`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `strict`, `types: ["node"]`, `lib: [ES2023, DOM, DOM.Iterable]`. Drop `jsx`, the `next` plugin and `.next` includes. Keep the long "deliberately standalone" comment, reworded for Vite. Add `"exclude": ["node_modules", "dist"]`.
- vitest.config.ts: `defineConfig({ test: { name: "example-effect-ui", environment: "happy-dom", include: ["test/**/*.test.ts"] } })`. It is outside root `projects: ["packages/*"]`. Server-render tests that need node can use `// @vitest-environment node` (the binding's hydration tests use the `// @vitest-environment happy-dom` file header, `StartupRecheck.test.ts:1`).
- playwright.config.ts: `testDir: "./e2e"`, `fullyParallel: false`, `workers: 1`, `retries: 0`, `use.baseURL`, `projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }]`, `webServer: { command, url, reuseExistingServer: false, timeout: 60_000 }`. Here: `command: "node dist/server/main.js"`, port 3221, and `baseURL`/`url` are `http://localhost:3221` (a secure context for `Secure` cookies, D-specifics).

### `src/domain/*` (users, articles, policies)

**Analog:** `examples/nextjs-newsroom/src/domain/subjects.ts` (`DemoUser` shape, `fromRoles`, labels "Yasmine — Reader") and `packages/effect-ui/test/fixtures/Policies.ts:1-80` for the attribute-only catalog:

```typescript
export const catalog = definePolicies({
  readDoc: hasRole("editor"),
  ownDoc: hasResourceAttribute("ownerId", eq(subjectId())),
});
export const alice = makeSubject({ id: "alice", roles: ["editor"] });
```

Policies are attribute-only (D-03). Build `readArticle`/`editArticle`/`publishArticle` from `hasRole`, `hasResourceAttribute`, `eq`, `subjectId`, `anyOf`/`allOf`. `publishWithSignOff` uses `obligation`/`obliged` from `@qadi/core` (grep its signature in `packages/core/src` before writing; I did not excerpt it).
`stateOf` in `Policies.ts:62-72` is the exact recipe for the server's subject state (`subjectKeyOf` + `encodeAuthSubject` + `Redacted.make`). For this example use the KEYED overload with a `Mac.Key` (`SubjectKey.ts:111-116`) and provide `Mac.layerWebCrypto` (the analog uses `Digest.layerWebCrypto`; the unkeyed form).

### `src/server/session.ts` (cookie to demo user)

**Analog:** `examples/nextjs-newsroom/src/server/session.ts`, `userFromCookieHeader` (works with no Next context, lines ~39-60):

```typescript
export const userFromCookieHeader = (header: string | null): DemoUser => {
  const found = (header ?? "").split(";").map((p) => p.trim()).find((p) => p.startsWith(`${SESSION_COOKIE}=`));
  if (found === undefined) return userById(undefined);
  try { return userById(decodeURIComponent(found.slice(SESSION_COOKIE.length + 1))); } catch { /* malformed -> anonymous */ }
```

Do not copy `import "server-only"` or `next/headers`. Prefer `effect/http/Cookies` (exists) for parsing and setting `qadi_session`/`qadi_subject` with `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/` options (D-08).

### `src/server/app.ts` (HttpRouter app layer: pages, decisionsRoute, guarded routes, session, static)

**Analogs:** `examples/http-advanced/server.ts` (imports at lines ~38-70 show the house import style and the composition of `addGuardedRoute`, `SubjectExtractor` and `HttpRouter`), and `packages/http/test/DecisionsRoute.test.ts` (mounting and testing).

Imports to copy (named imports from `@qadi/*` roots, namespace imports for `effect/*`, AGENTS.md section 1):
```typescript
import * as Layer from "effect/Layer";
import * as HttpRouter from "effect/http/HttpRouter";
import * as HttpServer from "effect/http/HttpServer";
import * as HttpServerResponse from "effect/http/HttpServerResponse";
import { PermissionRegistryLive, addGuardedRoute, decisionsRoute } from "@qadi/http";
```
(`http-advanced/server.ts:41-48,59-60`; confirm the `@qadi/http` barrel exports `decisionsRoute` and `SubjectExtractor`, which `DecisionsRoute.test.ts` imports from `../src/...`).

Mount shape for the decisions route (keyed form, requires `Mac.Mac`, `StandingEvaluationServices`, `SubjectExtractor`; `DecisionsRoute.ts:159-162`):
```typescript
decisionsRoute(catalog, { key })   // Mounted<StandingEvaluationServices | Mac.Mac | SubjectExtractor>; path defaults to DECISIONS_ROUTE_PATH
```
Guarded route shape (`GuardRoute.ts:119-125`):
```typescript
addGuardedRoute(method, path, permission, policy, loadResource: (request) => Effect<A, never, LR>)(handler)
```
`decisionsRoute` already sets `Cache-Control: private, no-store` and `Vary: Cookie` (`DecisionsRoute.ts:137`, `CACHE_HEADERS`). Your page handler must set them itself (D-08).

Layering for the extractor: `SubjectExtractor` is a `Layer` built like `subjectExtractorBearer` (`SubjectExtractor.ts:85-98`): `Layer.succeed(SubjectExtractor, { extract: (request) => Effect<AuthSubject, SubjectExtractionFailed> })`. Write a cookie variant the same way. Return core's `anonymous` when there is no session (that file does).

Test-stack composition (`packages/http/test/fixtures/stack.ts:17-24`; tracked): nest `routes.pipe(Layer.provideMerge(PermissionRegistryLive))`, then the subjects layer, then the services layer, then `HttpServer.layerServices`. Reuse this order for the app builder. Services for the route: `portsLayer({...})` (empty ports OK), `EvaluationIdLive`, `Digest.layerWebCrypto`, `Mac.layerWebCrypto.pipe(Layer.provide(SecureRandom.layerWebCrypto))` (`DecisionsRoute.test.ts:57-65`).

### `src/server/page.ts` (the per-request render handler)

No app-level analog. Compose from:
1. `HtmlServerHttp.layerHttp` (`node_modules/effect/src/ui/html/HtmlServerHttp.ts:119-200`) as the model for route resolution and status (do not call it; D-06). Excerpt:
```typescript
const resolved = options.routes.resolve(request.url)
if (Option.isNone(resolved)) return Effect.succeed(HttpServerResponse.text("Not found", { status: 404 }))
const { invalid, notFound, redirected, route } = resolved.value
// redirected || invalid.length > 0 -> HttpServerResponse.redirect(canonical(...), { status: invalid.length > 0 ? 302 : 301 })
render.pipe(Effect.provide(Router.static({ routes: options.routes, url: request.url })), ...)
```
(`render = HtmlServer.renderToHtml(component, Router.props(options.routes), { budget, static })`, `:178-182`.) `canonical` is module-private there; re-derive the redirect target in the app.
2. The server-role environment (`StartupRecheck.test.ts`, `environment`, the lines starting `const environment = <R>(role...`):
```typescript
Layer.mergeAll(decisionLayer(catalog, { role, evaluate }), StageLayer)
  .pipe(Layer.provideMerge(AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })))
```
Server: `evaluate = localEvaluation(EvaluationServicesNone)` (`StartupRecheck.test.ts`: `const local = localEvaluation(EvaluationServicesNone)`). Run `renderToHtml` inside `Effect.scoped` with that layer provided:
```typescript
const server = yield* EffectHtml.HtmlServer.renderToHtml(Page, { staging }).pipe(Effect.provide(serverEnv));  // { html, state }
```
Embed `serializeState(state)` as the script text (docs page `effect-ui.md:437-441`). Build one environment per request (D-07). Imports from the binding: `decisionLayer`, `localEvaluation`, `subjectInitialValue`, `Can`, `RecheckOnAdoption`, `readPageState`, `projectFor` (`StartupRecheck.test.ts` imports them from `../../src/*.ts`; the example imports them from `@qadi/effect-ui`, the barrel; confirm `localEvaluation` and `subjectInitialValue` are public in `packages/effect-ui/src/index.ts`).

### `src/client/main.ts` and `SubjectCookie`

**Analog:** `apps/website/src/content/docs/docs/packages/effect-ui.md:437-466` (excerpted in full above in CONTEXT; the start function) and `PageStateFresh.test.ts` `clientFor`:

```typescript
const reading = yield* readPageState(stateText);
return yield* reading._tag === "Adopt"
  ? EffectHtml.HtmlHydrate.hydrateEffect(Page, {}, container, reading.state)
  : Effect.suspend(() => {
      container.replaceChildren();
      return EffectHtml.BrowserHost.mountEffect(Page, {}, container);
    });
```
Client environment for the browser: `decisionLayer(catalog, { role: "client", evaluate: remoteEvaluation({ url: DECISIONS_ROUTE_PATH }), onSeedSuperseded })` over `FetchHttpClient.layer` (`effect/http/FetchHttpClient`). In-app root must also provide `MessageLog` and `Query.Problems` in tests the way the hydration tests do (`Effect.provideService(MessageLog.MessageLog, log)`, `Effect.provideService(Query.Problems, (problem) => {...})`). `root.adopted` is the Effect to await adoption (`StartupRecheck.test.ts`: `yield* root.adopted`).
`SubjectCookie` as a `Context.Service` with a separately exported `…Shape` interface (AGENTS.md section 2); layers as top-level consts.

### `src/ui/*` (components)

**Analog:** the `Page` in `StartupRecheck.test.ts` and `PageStateFresh.test.ts`:

```typescript
const Page = EffectHtml.Html.component({
  name: "FreshPage", props: Schema.Struct({}), model: Schema.Struct({}), message: Schema.Never,
}).make({
  init: ($) => $.set({}),
  update: ($) => $.model,
  view: (h) => h.el("ul").children(
    RecheckOnAdoption(h, { props: {} }),
    Can(h, { key: "a", props: { policy: catalog.ref("readDoc") },
      view: ({ render }) => h.el("li").children(render({ allowed: () => "a:allowed", denied: () => "a:denied", pending: () => "a:pending" }) ?? "") }),
  ),
});
```
`RecheckOnAdoption(h, { props: {} })` goes once under the root. Per-resource gates pass `props: { policy, resource }` where `resource = Result.getOrThrow(projectFor(catalog, ref, { ownerId, title }))` (`StartupRecheck.test.ts`, the `ownedByAlice` const). `Can` with no `denied` arm for the publish button; `gate` with `obligated` for sign-off (read `packages/effect-ui/src/Gates.ts` for the exact arm names; I did not excerpt it). `Command.Service` shape for `SignIn`/`SignOut`/`Stage` (`StartupRecheck.test.ts`):
```typescript
class Stage extends Command.Service<Stage>()("test/Stage", { args: {...}, success: Message }) {}
const StageLayer = Stage.toLayer(({ step }) => Effect.succeed(...));
```
Styling: `.class("...")`, `.attr("data-state", ...)`, `.attr("data-testid", ...)`.
Routing: `Router.props(routes)` supplies the root's `{ route }` prop; the component's props type must carry `route` (`HtmlServerHttp.ts` component constraint: `{ readonly route: U["Type"] }`). Read `ui/Router.ts` around `:910` and the `BrowserRouter` doc example (`BrowserRouter.ts:79`) for route definitions (not excerpted).

### `test/*.test.ts` (server-render, hydration, Play)

**Analogs (all tracked):**
- Server-render through a web handler: `packages/http/test/DecisionsRoute.test.ts` (the `serve` helper, `Effect.acquireUseRelease(Effect.sync(() => HttpRouter.toWebHandler(stack(...), {...})), ...)`; handler type `(request: Request) => Promise<Response>`).
- In-process hydration with counted fetches: `packages/effect-ui/test/hydration/StartupRecheck.test.ts` (`hydrated`, `MessageLog.makeMemory({ size: Infinity })`, filter `entry._tag === "FetchStarted" && entry.query === "qadi/Decision"`, `MutationObserver` frames, `it.live`, `Effect.sleep("100 millis")`).
- Fresh branch: `PageStateFresh.test.ts` (`withDecisions`, `clientFor`).
- Play and canary: `packages/effect-ui/test/Canary.play.test.ts` and `fixtures/Canary.ts` (read these before writing the canary test; I did not excerpt them).
- Header file comment: `// @vitest-environment happy-dom`; `import { assert, describe, it } from "@effect/vitest";`.
- Replace the analogs' `../../src/*.ts` imports with `@qadi/effect-ui`.

The AGENTS.md test rules (no `as`/`any`/`!`, `it.effect`) apply by choice (D-13); the house-style scan does not enforce them on `examples/`.

### `e2e/*.spec.ts`

**Analog:** `examples/nextjs-newsroom/e2e/ssr.spec.ts`: read served HTML via `fetch` with a `cookie` header, count `data-state="…"` with `matchAll(/data-state="([A-Za-z]+)"/g)`, `test.describe`, `expect`. Replace its `127.0.0.1:3211` with `localhost:3221`; its cookie-jar helper uses `domain: "127.0.0.1"`, which must become `localhost`.
`async`/`await` is accepted here (D-13).

### Gate wiring

**Root `package.json:54`:** `"example": "pnpm --filter @qadi/example-nextjs check"` becomes `"pnpm --filter @qadi/example-nextjs check && pnpm --filter @qadi/example-effect-ui check"` (D-18). `check` (line 43) keeps the single `pnpm example` token, so `scripts/run-check.mjs:33` `FAST_DROPS` (`["pnpm mutation", "pnpm example", ...]`) needs no edit.

**DoD table** `spec/process/definitions-of-done.md` (tracked): row 15 is `| 15 | \`pnpm --filter @qadi/example-nextjs check\` | The Next.js example type-checks, builds, and its claims hold in a browser |`. Insert row 16 `| 16 | \`pnpm --filter @qadi/example-effect-ui check\` | ... |`; current rows 16-26 shift (up through the table's last row, which I did not read; the table runs at least to row 26 and CONTEXT says 28; read to the end). The row list contains hard-coded step numbers in prose (examples seen: line 22 row 22 mentions "scored by step 16"; line 54 "Step 24 ... sibling of step 9"; `check-house-style.mjs:119` "step 15", "step 25"). `scripts/check-dod-table.mjs:52-58` documents that `pnpm --filter …` is NOT expanded and a workspace boundary is one step, and `expand` splits `command.split("&&")`, so `pnpm example` expanding to two `--filter` parts yields two rows as D-18 says, with no script edit expected. Run `node scripts/check-dod-table.mjs` after to find every stale "step N" (CCR-QD-108 precedent).

**`pnpm-workspace.yaml`:** `packages: [packages/*, features, examples/*, apps/*]` already covers the new member. `catalog:` includes `@effect/vitest`, `@effect/platform-node`, `effect`, `happy-dom`, `typescript`, `vitest` (confirmed), so those entries resolve. `vite` and `@playwright/test` are not catalog entries; pin as the newsroom does (`"1.65.0"` for playwright) and use the locked vite version.

**Root `tsconfig.json`:** the example is not to be a reference (D-01); I did not read it, and the newsroom's standalone note says it is also not a reference. No edit.

## Shared Patterns

### Imports (AGENTS.md section 1; applies to examples by choice)
`import * as X from "effect/X"` namespace imports; `effect/ui` by name (`import { Command, MessageLog, Query, UiSchema } from "effect/ui"`, `StartupRecheck.test.ts`); `import * as EffectHtml from "effect/ui/html"`; `@qadi/*` named imports from the package root; relative imports end in `.ts`.

### Per-request isolation (EXAPP-01)
Fresh `AtomRegistry.layerOptions({ initialValues: [subjectInitialValue(state)] })` plus `decisionLayer(...)` built per request, scoped by `Effect.scoped` (`StartupRecheck.test.ts`, `hydrated`). No module-level registry or `ManagedRuntime`.

### Decision read (never reads `AsyncResult` directly)
Use the binding's `gate`/`Can`/`decisionAt`/`isAllowed` with the subject state last. Do not import `outcomeOf` from `@qadi/react` (D-19: `Guards.tsx`, `Invalidation.tsx`, `SuspenseDemo.tsx`, `seed.test.tsx` already use the core imports; the planner's grep is `grep -rn "from \"@qadi/react\"" examples/`).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `vite.config.ts` | config | batch | No Vite config in `examples/`; `HtmlServerVite.ts` (`effect/ui/html`) is the documented but rejected route (D-10). Planner uses RESEARCH-less defaults; check `node_modules/effect/ai-docs/src/90_ui/09_server/` for the client-build recipe. |
| `SubjectCookie` | service | request-response | No `document.cookie` service in the repo. Use the AGENTS.md section 2 shape. |
| Server `ArticleContent` query fetcher and the browser guarded fetch | service | request-response | No example of an app-owned `Query.Service` with a closed-union answer; read `Query.ts` in `effect/ui` and `packages/effect-ui/src/DecisionQuery.ts` for the entry shape. |

## Risks to resolve at planning time

1. `Ssr.ssr` in `effect/ui/html/testing` was not grep-confirmed by name (only the directory exists); confirm before committing D-15's plan.
2. CONTEXT.md's "A for B" claim (`HtmlHydrate` accepting a root whose query args differ from the server's) is unverified, as CONTEXT already flagged.
3. A leaked-scope hazard in the binding's own tests: the client layer must stay alive until the re-check settles (`StartupRecheck.test.ts` comment: "a layer's scope ends with the effect it is provided to"). Copy that structure.

## Metadata

**Analog search scope:** `examples/`, `packages/effect-ui/{src,test}`, `packages/http/{src,test}`, `scripts/`, `spec/process/`, `apps/website/.../effect-ui.md`, `node_modules/effect/src/{ui,http,crypto}`.
**Files read in full or in part:** about 20. Not read: `Gates.ts`, `Canary.play.test.ts`, `Router.ts` route definitions, root `tsconfig.json`, DoD table rows 27+.
**Pattern extraction date:** 2026-12-03
