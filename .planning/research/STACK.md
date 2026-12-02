# Stack Research: v1.15 Effect UI Binding

**Domain:** Effect-native authorization library gaining an `effect/ui` binding (`@qadi/effect-ui`), plus core/http additions and an example app
**Researched:** 2026-12-02
**Confidence:** HIGH for the 4.2.0 move, export map, catalog mechanics and tsconfig facts (each reproduced, not read off a doc). MEDIUM for the parts not run (mutation, coverage thresholds, lint, gate 14 itself, `next build`/e2e).

All `file:line` citations below are in the unpacked 4.2.0 package (`.../effect-4.2.0-pkg/package/`, shortened to `4.2.0:`) unless they start with a repo path.

## Verdict

1. **Effect 4.1.2 to 4.2.0 is a lockfile move, not a code change.** No file in `packages/*/src`, any test, or the example app needs an edit. Evidence is in "How it was checked".
2. **No catalog entry changes for the Effect trio.** The `catalog:` entries are `latest`, and npm `latest` is already 4.2.0. The only `pnpm-workspace.yaml` edit is adding the `peerUi` catalog. `v1.15-CONTEXT.md` says "dev catalog 4.2.0"; writing a literal `4.2.0` there would break the file's own rule (never a pin, CCR-QD-384).
3. **`effect/ui` is inside `effect` and adds no dependency.** `@effect/ui` does not exist on npm (E404). `effect@4.2.0` has no `dependencies` and no `peerDependencies`. The `effect/ui` and `effect/ui/testing` code imports only other `effect/*` modules.
4. **`@qadi/effect-ui` needs no DOM lib, no JSX, no `react-base`.** It extends `tsconfig.base.json` exactly as `@qadi/core` does. Only `effect/ui/html` needs `DOM`.
5. **Named catalog `peerUi: ~4.2.0` works on the repo's pnpm 10.17.1** and expands verbatim at pack time.

## Recommended Stack

### Core (changes this milestone)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `effect` (dev, `catalog:` = `latest`) | 4.2.0 (npm `latest` and `staging`, published 2026-12-02T04:38Z) | Everything, incl. `effect/ui` | Only 4.2.0 ships `effect/ui` (`4.2.0:package.json:70-84`, release note "Add `effect/ui`"). 4.1.2 has no `ui` export. |
| `effect` (peer of `@qadi/effect-ui` only, `catalog:peerUi`) | `~4.2.0` | Consumer's single effect instance | Every `effect/ui` export is `@stability unstable`; the release note says its "API is unstable and may change in minor releases". `~` stops a 4.3.0 from reaching a consumer silently. |
| `effect` (peer of the nine existing packages, `catalog:peer`) | `^4.0.0`, unchanged | | Nothing in them needs 4.2. Moving it would strand consumers (`pnpm-workspace.yaml:16-18`). |

### Effect siblings, verified with `npm view` on 2026-12-02

| Package | Repo dev version | npm `latest` | Peer deps at latest | Action |
|---------|------------------|--------------|---------------------|--------|
| `effect` | 4.1.2 | 4.2.0 | none | bump via lockfile |
| `@effect/vitest` | 4.1.2 | 4.2.0 | `effect ^4.2.0`, `vitest >=5.0.0 <6.0.0` | bump with effect; vitest 5.1.0 satisfies |
| `@effect/atom-react` | 4.1.2 | 4.2.0 | `effect ^4.2.0`, `react >=19.0.0 <20`, `scheduler >=0.25.0 <0.29.0` | bump with effect (repo has react 19.3.1, scheduler 0.28.0) |
| `@effect/platform-node` | 4.1.2 | 4.2.0 | `effect ^4.2.0`, optional `redis >=5.1.0 <7.0.0`; deps `undici ^8.14.0`, `@effect/platform-node-shared 4.2.0` (`ws ^8.23.1`) | bump; `features` only. `engines.node >=22.19.0`, same as 4.1.2, so no new Node constraint |
| `@effect-cucumber/vitest`, `gherkin` | 0.10.3 (latest) | 0.10.3 | `effect ^4.0.0` | none; satisfied |
| `@effect/language-service` | 0.87.5 | 0.87.5 | n/a | none |
| `@effect/tsgo` (pinned) | 0.67.5 | 0.74.1 | n/a | **leave.** 4.2.0 compiles clean under 0.67.5 with the plugin on (below) |

`@effect/vitest` and `@effect/atom-react` 4.2.0 hard-require `effect ^4.2.0`, so all four move together. The workspace comment already prescribes that:
`pnpm update -r --no-save effect @effect/vitest @effect/platform-node @effect/atom-react` (`pnpm-workspace.yaml:9`). `--no-save` is mandatory or pnpm rewrites the catalog and deletes its comments.

Install size: `effect` unpacked 56.6 MB (4.1.2) to 78.0 MB (4.2.0), +38%.

### Exact edits for the Effect 4.2 phase (115)

`pnpm-workspace.yaml`, under the existing `catalogs:` block (the `peer` entry stays as is):

```yaml
catalogs:
  peer:
    '@effect/atom-react': ^4.0.0
    effect: ^4.0.0
  # `effect/ui` (new in 4.2.0) is @stability unstable and may change in a minor release, so
  # @qadi/effect-ui peers a tilde range, not the `peer` catalog's caret. `latest` in `catalog:`
  # moving past 4.2.x means widening this in the same change (pnpm-lock.yaml does not record it).
  peerUi:
    effect: ~4.2.0
```

Then run the `pnpm update ... --no-save` command above. Expected diff: `pnpm-lock.yaml` only (`catalogs.default` versions, the `@effect/vitest` snapshots, `undici`/`ws`/`@effect/platform-node-shared` if resolved newer). `pnpm-lock.yaml` records only the `default` catalog (`pnpm-lock.yaml:7-8`) and no `peerDependencies`, so adding `peerUi` before a package uses it changes nothing in the lock.

No `package.json` edit is needed in phase 115. `@qadi/effect-ui`'s own manifest is phase 4's:

```json
"dependencies":    { "@qadi/core": "workspace:^" },
"peerDependencies": { "effect": "catalog:peerUi" },
"devDependencies": { "@effect/vitest": "catalog:", "effect": "catalog:", "fast-check": "catalog:", "typescript": "catalog:", "vitest": "catalog:" }
```

## How it was checked (reproduce before trusting)

A scratch copy of `packages/`, `features/`, `scripts/`, `spec/`, the root tsconfigs and `examples/nextjs-newsroom`, with `node_modules` symlinked from the repo except `effect`, `@effect/vitest`, `@effect/atom-react`, `@effect/platform-node(-shared)` and `@effect-cucumber/*`, which were the 4.2.0 builds. The repo and its `node_modules` were not touched.

| `pnpm check` step | Result on 4.2.0 |
|-------------------|-----------------|
| `tsc -b tsconfig.build.json --force` (9 packages, plugin on) | 0 errors |
| `tsc -p tsconfig.test.json` (all `src`, `test`, `bench`) | 0 errors in `packages/*` |
| `vitest run` (all packages) | 337 files, 8694 tests pass, incl. `v4-api-smoke` (Context.Service, catchTag array form, Match, Metric registry isolation) and `v4-reactivity-smoke` |
| `scripts/run-tstyche.mjs` (both passes) | 92 files, 512 tests pass, 0 failed |
| BDD (`features`) | 34 files, 570 tests pass. The log carries `UnusedStepDefinition` notices; not diffed against a 4.1.2 run |
| `scripts/check-doc-examples.mjs` | 126 blocks compile |
| `examples/nextjs-newsroom` `tsc` + `vitest` | clean, 43 tests pass |
| gate-14 compile options (`nodenext`, `skipLibCheck: false`, `lib es2023+esnext.disposable+dom`, `types: [react]`) importing `effect/*`, `effect/ui`, `effect/ui/testing` | 0 errors |

**Not run** (the planner must run them; nothing here predicts a failure): `oxlint` and `check-house-style.mjs`, `madge`, coverage thresholds, Stryker, `spec:verify:strict`, gates 11-14 themselves (`pnpm pack` needs an install), website build, `next build` and Playwright, `pnpm bench`.

## 4.1.2 to 4.2.0: what changed in APIs this repo uses

Export-name diff of every `effect/*` module the repo imports (about 80 modules): **zero removals**. Additions only (`Effect.withSupervisor`, `Match.whenFilter`, `Filter.map`, `Context.isServiceNotFoundError`, `Latch.isLatch`, `Semaphore.withPermitsTraced`, `HttpServerResponse.appendHeader`, `Headers.append`, `HttpApiClient.fromGroup`, others). Nothing the repo uses breaks. These behaviours changed and are worth knowing:

| Change | Where in 4.2.0 | Repo exposure | Action |
|--------|---------------|---------------|--------|
| Atom registry seeding: readers of a serialization key share the first node; a seed is dropped when runtime acquisition fails, or when a waiting node is replaced | `reactivity/AtomRegistry.ts:545`, `:633`, `:878-885`, `:1141-1145` | `@qadi/react` hydration (`hydrateDecisions`, seeded questions). All react/hydration tests pass | none now. Re-read when the Covered re-check lands, since `outcomeOf` reads a *waiting* seed |
| `Atom.runtime`: a waiting `Initial` runtime result now yields `waitingFrom(previous)`; `Atom.subscriptionRef` set uses `runFork`, not `runSync` | `reactivity/Atom.ts:285-287`, `:1165`, `:1167` | not used by qadi | none |
| `Metric` rewritten around per-wrapper series caches. Registry is still read per update, key is still `type, id, description, sorted attributes` (JSON tuple now, not a `:` join) | `Metric.ts:1726-1735`, `:4416-4423` | 55 imports. The registry-isolation canaries in `v4-api-smoke.test.ts` pass | none. The memory note "keys on `type:id:description`" is now a JSON tuple; same content |
| `Metric.value` / `snapshot` keep a frequency count stable when later updates land (was aliased) | release note (4.2.0, Patch) | `Metric.frequency` in `packages/audit/src/CircuitBreaker.ts:449`, `:462` | none |
| `Schema.Struct` field reads use own enumerable keys, so `toString` is not mistaken for a supplied field | `Schema.ts:3715`, `:3783` | positive for the untrusted decoders (AGENTS.md §7a) | none |
| `Effect.race`/`raceFirst`/`timeoutOption` no longer let a loser finish after settle; a loser in its own uninterruptible region is awaited | `Effect.ts:9848-9856`, `:9901-9909` | `Effect.timeoutOrElse` in `packages/audit/src/GuardedStoreCall.ts:83`, `packages/core/src/PortDerivation.ts:402`; `timeoutOption` in `packages/core/src/DecisionStream.ts:415`. Their tests pass | none |
| `Effect.fn` and `withSpan` allocate less; new `captureStackTrace: false` option | `Effect.ts:25067-25068`, `:25175-25176` | AGENTS.md §5's 2.7-2.9 microsecond figure is a 4.1.2 measurement | **do not adopt the option.** §5 says converting anything outside its table needs a benchmark first. The figures are stale; no gate reads them |
| `Cookies.cookies` is now `ReadonlyArray<Cookie>`, keyed by name+domain+path; `cookies.cookies[name]` is gone | `http/Cookies.ts:64` | **zero uses in `packages/*/src`**, but the `qadi_subject` cookie work (example app, `decisionsRoute`) will touch it | use `Cookies.get` / `Cookies.getValue`; same domain and path to overwrite or expire |
| `HttpRouter.toHttpEffect` and `serve` build their own router; sub-app routes no longer register on the outer one | release note, 4.2.0 Minor | `@qadi/http` and the example's `toWebHandler` (`examples/nextjs-newsroom/app/api/[[...route]]/route.ts:30`). Typecheck and tests pass | none |
| Browser fibers yield via `scheduler.postTask` when `setImmediate` is absent | release note (Patch); `Scheduler.ts:116-124` | Node has `setImmediate`, so the test suite is unaffected | none |
| `Match` object patterns read own enumerable properties; `Match.tags` skips undefined handlers | `Match.ts:11-14` | repo uses `Match.type<T>().pipe(Match.tagsExhaustive(...))` | none |

`effect@4.2.0` is hours old (2026-12-02). 4.1.3 to 4.1.7 (2026-11-10 to 2026-11-27) are folded in; their notes held nothing relevant beyond the rows above.

Stale text, not stale behaviour (edit only if the phase is already touching the file): `AGENTS.md:226` says "`effect@4.1.2` still ships `Effect.catchTags` with an object-form signature". Still true on 4.2.0 (`Effect.ts:4998`), so the house rule `no-catchtags-object-form` stays; update the version. Source comments "measured on 4.1.2" at `packages/core/src/PortKey.ts:33`, `packages/http/src/AuthorizeRequest.ts:166` and `packages/react/test/RegistryOwner.test.ts:308` are historical records, leave them. Record the bump as a CCR row, as CCR-QD-383 did for 4.0.0 to 4.1.2; that precedent moved no published range and needed no changeset.

## `effect/ui` export map (4.2.0)

`package.json` keys, with `4.2.0:package.json` line numbers. Every export in every barrel below carries `@stability unstable` and `@since 4.2.0`. A search of `src/ui` finds no other stability tag.

| Specifier | Resolves to | `package.json` | Exports |
|-----------|-------------|----------------|---------|
| `effect/ui` | `./dist/ui/index.js` | `:70` | 19 namespaces (`src/ui/index.ts`): `Command`, `Component`, `Feature`, `Head`, `MessageLog`, `Mount`, `Query`, `QueryPersistence`, `Renderer`, `Route`, `Router`, `RouterStack`, `Subscription`, `UiAtom`, `UiSchema`, `UiStruct`, `Validation`, `View`, `Virtualizer`. Confirmed at runtime: `Object.keys(await import("effect/ui")).length === 19` |
| `effect/ui/testing` | `./dist/ui/testing/index.js` | `:71` | 8: `Case`, `Locator`, `Play`, `Scene`, `Steps`, `Story`, `TestHost`, `TestQuery` (`src/ui/testing/index.ts:12-54`) |
| `effect/ui/html` | `./dist/ui/html/index.js` | `:72` | 15: `BrowserHost`, `BrowserRouter`, `Canvas`, `Html`, `HtmlCommand`, `HtmlFiles`, `HtmlHead`, `HtmlHydrate`, `HtmlImages`, `HtmlKeyboard`, `HtmlScheduler`, `HtmlServer`, `HtmlSubscription`, `Markdown`, `MarkdownParser`. The barrel excludes `HtmlServerHttp`, `HtmlServerVite`, `MarkdownVite` (`src/ui/html/index.ts:16`) |
| `effect/ui/html/testing` | `./dist/ui/html/testing/index.js` | `:73` | `ssr` plus 11: `BrowserCase`, `HtmlLocator`, `HtmlPlay`, `HtmlScene`, `Ssr`, `TestAnimationFrames`, `TestFiles`, `TestGlobalEvents`, `TestHtmlHost`, `TestImages`, `TestMediaQueries` |
| `effect/ui/kit` | `./dist/ui/kit/index.js` | `:80` | 55 `export *` lines (Accordion to VirtualList): components exported by their own name; `Dismissal`, `ListNavigation`, `Positioning`, `Swipe`, `Typeahead`, `VirtualKeyboard` as namespaces (`src/ui/kit/index.ts:25-339`) |
| `effect/ui/html/HtmlServerHttp` | `./dist/ui/html/HtmlServerHttp.js` | **no entry of its own.** Reached through the `"./*": "./dist/*.js"` wildcard (`:81`) | `layerHttp` (`src/ui/html/HtmlServerHttp.ts:119`), `@stability unstable` at `:10` and `:115`. Kept out of `effect/ui/html` so a browser bundle does not pull `effect/http` (`HtmlServerHttp.ts:3-8`) |
| `effect/ui/html/MarkdownContent`, `.../HtmlServerViteDocument` | `types` only, `./src/ui/html/*.d.ts` | `:74-79` | Vite virtual-module typings |
| `effect/ui/internal/*`, `/html/internal/*`, `/kit/internal/*`, `effect/internal/*` | `null` (blocked) | `:82-85` | not importable |

Consequences for the binding:

- `effect/ui/Query`, `effect/ui/testing/Story` and the rest also resolve through the wildcard (probed under `moduleResolution: Bundler` and `nodenext`) but are not documented entry points. The 4.2.0 guide's 64 `effect/ui` imports are all named barrel imports (`import { Component, Query } from "effect/ui"`).
- AGENTS.md §1 says "submodule namespace imports only". The gate that enforces it, `no-barrel-effect-import` (`scripts/check-house-style.mjs:189-193`), matches the exact string `"effect"`, so `from "effect/ui"` passes. **Decide the form in the spec and encode it in the import-list rule.** Recommended: the named barrel import, matching the guide and `v1.15-CONTEXT.md`. The rule must allow ordinary `effect/<Module>` imports; it should forbid only `effect/ui/html*`, `effect/ui/kit*`, `effect/ui/internal*` and any `effect/ui/<Module>` deep path.
- Only `effect/ui` and `effect/ui/testing` are needed. Phase 5's example app is the sole consumer of `effect/ui/html`, `effect/ui/html/testing` and `effect/ui/html/HtmlServerHttp`.

## What `effect/ui` needs from its host

**Runtime dependencies: none new.** Scan of `dist/ui/**/*.js` for bare specifiers: only `effect/*` internals and two package-private `#` imports. Third-party or Node specifiers (`node:fs/promises`, `node:path`, `node:stream`, `node:url`, `virtual:effect/ui/document`) occur only in `html/HtmlServerVite.js`, which is not in any barrel. `effect/ui` pulls `effect/reactivity` (`AsyncResult`, `Reactivity`, `Atom`: `dist/ui/Query.js:68-69`, `UiAtom.js:42`), already a dependency of `@qadi/react`.

**Package `imports` map** (`4.2.0:package.json:32-41`): `#ui/dev` resolves to `devOn.js`, or to `devOff.js` under the `production` condition; `#ui/hot` likewise. `devOn` enables the dev-only checks that make `TestHost.settle` and Play tests fail on `Command.InterruptedByRemount` unless `expectProblem` consumes it (release note). Consequences:
- The repo's `moduleResolution: Bundler` reads the `imports` map; no `customConditions` needed.
- Vitest resolves the default condition (dev checks on). Never run the effect-ui suite with `NODE_ENV=production`; the dev checks vanish and tests asserting them go false. `.github/workflows` and every `vitest.config.ts` set no `NODE_ENV` today.
- The example app's `next build` picks `production` and gets `devOff`.

**DOM, `lib`, JSX** (each reproduced with `tsc`, `skipLibCheck: false`, `strict`, `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess`):

| Compile | `lib` | `types` | `effect/ui` + `effect/ui/testing` |
|---------|-------|---------|----------------------------------|
| `tsconfig.base.json` as is | `["ESNext"]` | `["node"]` | 0 errors, with the language-service plugin on |
| no DOM, no node | `["ESNext"]` | `[]` | fails, but in `effect`'s own `Effect.d.ts`/`Schema.d.ts` (`AbortSignal`, `URL`, `ReadableStream`), not in `ui`. Same for `@qadi/core` today |
| gate-14 sandbox | `es2023, esnext.disposable, dom` | `["react"]`, `nodenext` | 0 errors |
| `effect/ui/html` with `lib ESNext`, `types node` | | | **fails**: `Document`, `Node`, `Element`, `ShadowRootMode` in `dist/ui/html/BrowserHost.d.ts` |

- **No DOM:** `effect/ui` and `effect/ui/testing` are DOM-free. `Mount.d.ts` mentions `HTMLElement` only in doc comments. In vitest `TestHost.layer()` builds in the default node environment (reproduced: `yield* TestHost.TestHost` under `it.effect` with `Effect.provide(TestHost.layer())`; `4.2.0:src/ui/testing/TestHost.ts:595`). `Story`/`Scene`/`Play` need no happy-dom. `HtmlScene`, `ssr` and `BrowserHost` do, and only the example app uses them.
- **No JSX:** views are a typed hyperscript builder (`view: (h, model) => h.form.on(...)`), via `Html.component`, which is `Component.withElements(Html.vocabulary)` (`src/ui/html/Html.ts:2211`). The guide has zero JSX. The headless entry for `Can`/`Cannot` is `Component.define` / `Component.Define<V extends View.Elements>` (`src/ui/Component.ts:4035`, `:4420`), in `effect/ui`, no `/html`.
- **Needs `@types/node` (or `DOM`) anyway**, for `effect` itself. `tsconfig.base.json` already supplies `types: ["node"]`.

### tsconfig for `@qadi/effect-ui` (phase 4)

Mirror `packages/core/tsconfig.src.json`: `extends ../../tsconfig.base.json`, `include: ["src/**/*.ts"]`, `composite`, `outDir ./lib`, `rootDir ./src`, `tsBuildInfoFile ./.tsbuildinfo`, `references: [{ "path": "../core/tsconfig.src.json" }]`. **Do not extend `tsconfig.react-base.json`.** Its own comment (lines 2-9) says DOM there "widens what those packages' own sources can silently reference". `@qadi/effect-ui` is the same kind of package as `@qadi/core`.

Caveat: `tsconfig.test.json` extends `react-base` (DOM and JSX on) for the one flat test compile, so a stray `document` in an effect-ui *test* would not be caught. Only the per-package src compile guards the binding.

Enumerations of packages that need a new row (collected so phase 4 does not rediscover them): `tsconfig.base.json` `paths`, `tsconfig.json`, `tsconfig.build.json`, `vitest.config.ts` (coverage `exclude` for `src/index.ts` and its own 90% threshold block), `package.json` `mutation` plus a `stryker.effect-ui.mjs`, `scripts/check-package-install.mjs`, `scripts/check-house-style.mjs`, `.github/workflows/check.yml`, `README.md`, AGENTS.md §16's count.

## The `peerUi` named catalog (question 3)

Reproduced with the repo's `pnpm@10.17.1` in a scratch workspace holding `catalog: {effect: latest}`, `catalogs.peer.effect: ^4.0.0` and `catalogs.peerUi.effect: ~4.2.0`. A package with `"peerDependencies": {"effect": "catalog:peerUi"}`, then `pnpm pack`: the tarball manifest has `"peerDependencies": {"effect": "~4.2.0"}`. The camelCase name is accepted.

- **Coexists** with `catalog:` and `catalog:peer`. A package's `devDependencies.effect` can be `catalog:` while its peer is `catalog:peerUi`.
- **Gate 14** (`scripts/check-package-install.mjs:212`): `UNRESOLVED = /^(catalog:|workspace:|link:|file:|portal:)/` is a prefix match, so a `catalog:peerUi` that survived packing is caught with no edit to the script. `AGENTS.md` §16's wording ("`catalog:peer` expands verbatim") needs the second catalog added.
- **Publish with `pnpm`, not `npm`**, as §16 says; `npm` would ship `catalog:peerUi` verbatim.
- **Drift hazard.** `effect: latest` in `catalog:` and `peerUi: ~4.2.0` are independent. When 4.3.0 ships, `pnpm update` moves every dev install to 4.3 while the peer range still says `~4.2`. Nothing in `pnpm check` compares them. Two options: leave it and rely on the comment above, or add one assertion to the effect-ui smoke test. Do not give `@qadi/effect-ui` a `catalog:peerUi` *dev* dependency: after 4.3 the workspace would hold two effect copies, and one effect instance (`pnpm-workspace.yaml:10-15`) is what lets core's types flow into the binding.
- **Canary.** Add `packages/effect-ui/test/v4-ui-smoke.test.ts` in the shape of `packages/core/test/v4-api-smoke.test.ts`, pinning the `effect/ui` APIs the binding needs, so a 4.2.x break names itself. The scratch probe shows `effect/ui` loads under vitest with no environment.

## Alternatives Considered

| Recommended | Alternative | Why not |
|-------------|-------------|---------|
| `latest` in `catalog:` plus `--no-save` update | literal `4.2.0` in the catalog | The file forbids pins (`pnpm-workspace.yaml:7-8`); the lockfile already makes installs reproducible |
| `peerUi: ~4.2.0` | `^4.2.0` in `peer` | A minor can break `effect/ui` (unstable). A tilde stops that |
| `@qadi/effect-ui` extends `tsconfig.base.json` | `react-base` | DOM would let a stray global compile; the package is DOM-free |
| Import `effect/ui` barrel | `effect/ui/Query` deep paths | Deep paths work only through a wildcard, are not documented, and the guide never uses them |
| `Html.component` only in the example app | `Html.component` in the binding | Needs `/html` and `DOM`; the binding's `Can`/`Cannot` use `Component.define` |

## What NOT to Add

| Don't | Why | Instead |
|-------|-----|---------|
| `@effect/ui`, `effect-ui` | does not exist (npm E404); `effect/ui` ships inside `effect` | `effect@4.2.0` |
| `@effect/ui-devtools` 4.2.0 (peers `effect ^4.2.0`, `@effect/platform-node ^4.2.0`) | the next milestone (`.planning/MILESTONE-CONTEXT.devtools.md`); it would also add a `platform-node` peer | defer |
| `@effect/ui-native` 4.2.0, `@effect/ui-opentui` 4.2.0 | experimental hosts (release note); peers `react-native`, `vite`, `@opentui/core` | never |
| `effect/ui/html`, `/kit`, `/html/testing`, `/html/HtmlServerHttp` in `@qadi/effect-ui` | drags `DOM`, `effect/http`, Vite-only code into a server-neutral package (`HtmlServerHttp.ts:3-8`) | example app (phase 5) only, behind the import-list rule |
| `jsx`, `DOM` lib, `@types/react` in effect-ui | views are hyperscript; `effect/ui` is DOM-free | `tsconfig.base.json` |
| `happy-dom` in effect-ui tests | `Story`/`Scene`/`Play` run under `TestHost.layer()` in node | `HtmlScene`/`ssr` in the example app only |
| a new runtime `dependencies` entry | `effect/ui` brings none | none |
| a `^`/`~` pin to replace `latest`, a change to `peer` | breaks CCR-QD-384; strands consumers | the `peerUi` catalog only |
| `@effect/tsgo` 0.74.1, `vitest` 5.1.2, `fast-check` 4.11.0 | 4.2.0 passes on the pinned ones; unrelated churn | a separate refresh, as CCR-QD-383 did |
| `Effect.fn({ captureStackTrace: false })` | `fn` convention and its budget (AGENTS.md §5) require a benchmark first | keep `Effect.fn(name)` |
| `Cookies` through `cookies.cookies[name]` | gone in 4.2.0 | `Cookies.get`/`getValue` |
| a `pnpm check` step that compares `peerUi` to the lock | a second definition of "done" (§15) | the smoke test and the catalog comment |
| `NODE_ENV=production` on any effect-ui test run | `#ui/dev` flips to `devOff` | default conditions |

## Version Compatibility

| Package | Compatible with | Notes |
|---------|-----------------|-------|
| `effect@4.2.0` | `@effect/vitest@4.2.0`, `@effect/atom-react@4.2.0`, `@effect/platform-node@4.2.0` | all declare `effect ^4.2.0`; do not mix with 4.1.x siblings |
| `@effect/vitest@4.2.0` | `vitest 5.1.0` (peer `>=5.0.0 <6.0.0`) | catalog pins 5.1.0 |
| `@effect/atom-react@4.2.0` | `react 19.3.1`, `scheduler 0.28.0` | within its ranges |
| `@effect-cucumber/vitest@0.10.3` | `effect@4.2.0` | peer `^4.0.0`; BDD suite passes |
| `@effect/tsgo@0.67.5` + `@effect/language-service@0.87.5` + `typescript@7.0.2` | `effect@4.2.0` | `unstableApiUsage: "off"` in `tsconfig.base.json` already silences `effect/ui` imports |
| `node >=22.12.0` (repo floor, CI matrix `22.12.0` and `26`) | `effect@4.2.0` | `effect` declares no `engines`; `platform-node` needs `>=22.19.0` in 4.1.2 and 4.2.0 alike (`features` only) |

## Installation

```bash
# Phase 115 (Effect 4.2): move the lockfile only; do not run without --no-save
pnpm update -r --no-save effect @effect/vitest @effect/platform-node @effect/atom-react

# Phase 4 (binding): after creating packages/effect-ui/package.json as above
pnpm install
```

## Open Questions

- Import form for the new package (barrel named import vs deep namespace path): recommended above, but it is the owner's call and has to land in the spec and the house-style rule together.
- Whether to add a drift assertion for `peerUi` against the installed effect (smoke-test line) or only the catalog comment.
- The unrun gates above, in particular gate 14 and the mutation score for the new package.

## Sources

- `4.2.0:package.json:32-102` (imports and exports), `4.2.0:src/ui/index.ts`, `src/ui/testing/index.ts`, `src/ui/html/index.ts`, `src/ui/kit/index.ts`, `src/ui/html/HtmlServerHttp.ts`, `ai-docs/src/90_ui/**`: HIGH, primary source.
- `npm view` for `effect`, `@effect/vitest`, `@effect/atom-react`, `@effect/platform-node`, `@effect/platform-node-shared`, `@effect-cucumber/*`, `@effect/ui-*`, `@effect/language-service`, `@effect/tsgo` (dist-tags, peers, engines, publish times), 2026-12-02: HIGH.
- GitHub release notes `Effect-TS/effect` tags `effect@4.2.0` and `effect@4.1.3` to `4.1.7`: HIGH (official; read in full for the 4.2.0 entry, filtered for the rest).
- Repo: `pnpm-workspace.yaml`, `package.json`, `pnpm-lock.yaml:1-60`, `tsconfig.base.json`, `tsconfig.react-base.json`, `scripts/check-house-style.mjs:189`, `scripts/check-package-install.mjs:212`, `AGENTS.md` §1, §6, §9, §15, §16.
- Scratch probes (reproducible, in the session scratchpad): the full-suite run on 4.2.0, the DOM/`lib` matrix, the `pnpm pack` catalog expansion, the vitest `TestHost.layer()` load.
