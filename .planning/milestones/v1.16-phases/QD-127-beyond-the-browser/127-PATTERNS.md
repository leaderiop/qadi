# Phase 127: Beyond the browser - Pattern Map

**Mapped:** 2026-12-10
**Files analyzed:** 58 new or modified (from 127-CONTEXT.md D-01 to D-45, 127-UI-SPEC.md with its checker amendments, 127-THREAT-MODEL.md)
**Analogs found:** 52 / 58 (no in-repo analog for the stdio MCP server, the loopback proxy, the `Untrusted` fence, `terminalSafe`, a spawned-bin e2e and a bin-only package's gate-13 reading)

Every analog path below is git-tracked source (no `.gsd` mirror). 126-PATTERNS.md still holds for `Grants`, the
capability route, `#sandbox`-style conditions, sessions, `*Text.ts` words, the agreement corpus and the e2e helpers; this
map repeats only what 127 copies and adds the rest. Line numbers are as of commit `a50180b9d`.

## Verified facts the plans must use (installed `effect@4.2.0`, `@effect/platform-node@4.2.0`)

These correct or pin CONTEXT.md's wording:

1. **`Config.Redacted`, capital R.** `node_modules/effect/dist/Config.d.ts:1441`:
   `export declare function Redacted(name?: string): Config<Redacted<string>>;` There is no lower-case `Config.redacted`.
   D-08's `Config.redacted("QADI_TOKEN")` is `Config.Redacted("QADI_TOKEN")`.
2. **Constant-time compare exists.** `effect/dist/crypto/Mac.d.ts:276` `export declare const timingSafeEqual: (a: Uint8Array, b: Uint8Array) => boolean;`.
   D-17 can use it directly on the two byte arrays. If the planner prefers HMAC-then-compare, use `Mac.key(Mac.hmacSha256, bytes)` (218) with `Mac.layerWebCrypto` (203, needs `SecureRandom`).
   The secret's bytes come from `SecureRandom.layerWebCrypto` (`SecureRandom.d.ts:169`), which is `@stability unstable`.
3. **`NodeServices` is exactly `effect/cli`'s environment.** `platform-node/dist/NodeServices.d.ts:20`
   `type NodeServices = ChildProcessSpawner | FileSystem | Path | Stdio | Terminal`, and `cli/Command.d.ts:359`
   `type Environment = FileSystem.FileSystem | Path.Path | Terminal.Terminal | ChildProcessSpawner | Stdio.Stdio`.
   So the bin provides `NodeServices.layer` (`NodeServices.d.ts:35`), and `src` asks for the services.
4. **`NodeHttpServer.layer(evaluate, options)`** (`NodeHttpServer.d.ts:210`) takes `LazyArg<Http.Server | …>` and provides
   `HttpServer | NodeServices | HttpPlatform | Etag.Generator`. That is why `createServer` is the bin's one built-in.
   `layerConfig` (220) is the `Config.Wrap<Options>` form the newsroom uses.
5. **platform-node subpaths.** Its `exports` has `".": "./dist/index.js"` and `"./*": "./dist/*.js"`, so
   `@effect/platform-node/NodeRuntime`, `/NodeServices` and `/NodeHttpServer` resolve. `engines.node` is `">=22.19.0"`
   (package.json:28-30), and `peerDependencies` holds `"redis": ">=5.1.0 <7.0.0"` (non-optional) and `"effect": "^4.2.0"` (58-61).
   It sits at `node_modules/.pnpm/@effect+platform-node@4.2.0_effect@4.2.0_redis@6.2.1/`, **not** in root `node_modules`.
6. **`effect/cli` run.** `Command.run(command, { version, renderErrors? })` returns
   `Effect<void, E | CliError, R | Environment>` and reads argv from `Stdio` (`Command.d.ts:2782-2810`).
   `Command.runWith(command, config)(input)` (2988) takes argv explicitly: use it in tests.
   `Command.make(name, config, handler)` is at 574, `withSubcommands([...])` at 1534 and `withHandler` at 914.
   Flags are `Flag.String`, `Flag.Boolean`, `Flag.Int`, `Flag.Literals`, `Flag.optional`, `Flag.withDefault`,
   `Flag.withDescription` and `Flag.atLeast` (repeatable `--header`, `--catalogue`). Args are `Argument.String` and
   `Argument.variadic` (`qadi devtools <url…>`, `Argument.d.ts:569`).
   **Do not use `Flag.Redacted` / `Flag.withFallbackConfig`**: D-08 rejects them.
7. **`TerminalCapabilities`** (`cli/TerminalCapabilities.d.ts:20-44`):
   `interface { canColor; canAnimate; canPrompt }` and `TerminalCapabilities: Context.Reference<…>`, plus `layer: Layer<never, never, Stdio>` (84).
8. **MCP.** These signatures are all in `ai/McpServer.d.ts`, `ai/McpProtocol.d.ts`, `ai/McpTest.d.ts` and `ai/McpClient.d.ts`:
   - `McpServer.layerStdio({ name, version, instructions?, protocols, registrations?, onStdinEnd?: "drain" | "interrupt" })` (767-779) requires `Stdio`;
   - `McpProtocol.v2025_11_25` (184), `v2025_06_18` (192) and `v2026_07_28` (176, stateless, left out);
   - `McpServer.toolkit(toolkit, options?)` returns a `Layer` (1028), and `registerToolkit` (984);
   - `McpTest.makeClient(registrations, { protocols, … })` returns an `Effect<Client, …, Scope | …>` (120);
   - `McpClient.layerStdio({ name, version, command: ChildProcess.Command, protocol, … })` returns a `Layer<McpClient, McpClientError, ChildProcessSpawner>` (420-445).
9. **Tools.** These are all in `ai/Tool.d.ts` and `ai/Toolkit.d.ts`:
   - `Tool.make(name, { description?, parameters?, success?, failure?, failureMode? })` (1091; options 1001-1013);
   - annotations go through `.annotate(Tool.Readonly, true)` with `Tool.Readonly` (1577), `Tool.Destructive` (1602), `Tool.Idempotent` (1627) and `Tool.OpenWorld` (1652). Each is a `Context.Reference<boolean>`, and an unannotated tool defaults to `readOnlyHint: false`;
   - `Toolkit.make(...tools)` (381), and handlers through `toolkit.toLayer({...})` (68).
10. **HTTP client.** `FetchHttpClient.layer` (`http/FetchHttpClient.d.ts:111`); `FetchHttpClient.Fetch` is a `Context.Reference<typeof fetch>` (30) and
    `FetchHttpClient.RequestInit` a service class (70). Fetch follows redirects unless `RequestInit` sets `redirect: "manual"` (doc at 84-100).
    `RemoteDiagnostics.getOnce` already sets it (see below). Confirm that `StreamSource.ts`'s request does too before D-09 relies on it.
11. **Static files.** `HttpStaticServer.layer({ root, index?, cacheControl?, mimeTypes?, prefix? })` (`http/HttpStaticServer.d.ts:88-95`) needs
    `HttpRouter | FileSystem | Path | HttpPlatform`, all provided by `NodeHttpServer.layer`. It sets no CSP, so D-16's headers are added by the CLI's own route or middleware.
12. **Rate and bounds.** `RateLimiter.consume({ algorithm?, onExceeded?, window, limit, key, tokens? })` (`persistence/RateLimiter.d.ts:45-57`),
    `RateLimiter.layer` (94, needs `RateLimiterStore`) and **`RateLimiter.layerStoreMemory`** (489): the in-memory store D-34 asks to confirm exists.
13. **The joins.**
    - `MessageLog.CommandStarted` (`ui/MessageLog.d.ts:593-600`) is `{ _tag: "CommandStarted"; name; issued; spanId: string; traceId: string; parentSpanId? }`
      and extends `InstanceBase`, which adds `path: string`, `instance` and `component` (233-235);
    - `MessageLog.fanout(layers)` (921), `fanoutAll(logs)` (905) and `makeMemory({ size })` (880);
    - Effect DevTools: `DevTools.layer(url?)` (`devtools/DevTools.d.ts:61`), `DevTools.layerSocket` (22) and `DevToolsServer.run(handle)` (`devtools/DevToolsServer.d.ts:46`).

    **Caution:** the recorder D-37 extends (`TimeTravelLive.ts:32-33`) uses `MessageLog.makeMemory`, not `fanout`. The
    command index either reads that memory log's `entries()` filtered to `CommandStarted`, or the layer becomes one
    `MessageLog.fanoutAll([memory, index])`. That stays one recorder, so D-37's "no second fanout" holds either way.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/cli/package.json` (new: `bin`, `exports: {"./package.json"}`, `files`, `engines >=22.19.0`, deps not peers) | config | — | `packages/devtools-ui/package.json` (whole) | role-match |
| `packages/cli/tsconfig.json`, `tsconfig.src.json` (new); `tsconfig.bin.json`, `island/tsconfig.json` (new) | config | — | `packages/http/tsconfig.src.json` (server-only base) | role-match (bin/island have none) |
| `packages/cli/vitest.config.ts` (new) | config | — | `packages/devtools/vitest.config.ts` (aliases) | exact |
| `vitest.config.ts`, `tsconfig.build.json`, `tsconfig.json`, `package.json` (`build`, `mutation`) (mod) | config | — | themselves (`packages/devtools-ui` rows) | self |
| `stryker.cli.mjs` (new) + `scripts/check-mutation-files.mjs` `EXPECTED_FLOOR` (mod) | config/gate | batch | `stryker.devtools-ui.mjs` (whole), `check-mutation-files.mjs:33-70` | exact |
| `packages/cli/bin/qadi.ts` (new) | entry / runtime | request-response | `examples/effect-ui-newsroom/src/server/main.ts` (whole, 65 lines) | exact |
| `packages/cli/src/Program.ts` / `Commands.ts` (new: command tree) | controller | request-response | no in-repo `effect/cli` user; `Command.d.ts` examples | no analog |
| `packages/cli/src/Upstream.ts` (new: client, headers, probes, grants) | service | request-response | `packages/devtools/src/model/RemoteDiagnostics.ts:197-233` (`getOnce`, `neverFailing`), `Grants.ts` (whole) | exact |
| `packages/cli/src/Credentials.ts` (new: `QADI_TOKEN`/`QADI_HEADERS`, argv list) | utility | transform | `examples/effect-ui-newsroom/src/server/main.ts` (Config read); `Pins.ts:225-258` (closed refusal) | partial |
| `packages/cli/src/ExitCode.ts` (new) | utility | transform | `packages/devtools-ui/src/state/LogRow.ts:138-152` (module-scope `Match.type().pipe(Match.tagsExhaustive)`) | role-match |
| `packages/cli/src/TerminalText.ts` (`terminalSafe`) (new) | utility | transform | none | no analog |
| `packages/cli/src/Tail.ts` (new) | controller | streaming | `StreamSource.ts:223` `sourceFromStream`, `Timeline`/`DropLedger.ts:127` `describeDrops`, `Filters.ts:34` `applyFilters` | role-match |
| `packages/cli/src/Explain.ts` (new) | controller | request-response | dock's Inspector reading (`whyNot`, `traceText`, `explanationText`); `Remedies.ts` | role-match |
| `packages/cli/src/devtools/{Proxy,Listener,Secret,Guards,ConfigRoute}.ts` (new) | middleware/route | request-response, streaming | `packages/http/src/WhoCanRoute.ts` (route shape), `examples/plain-page/vite.config.ts:41-80` (route table) | partial |
| `packages/cli/src/mcp/{Server,Mode,Tools,ToolGrant,Answers,Untrusted,Inputs,Bounds,Drafts}.ts` (new) | service/controller | request-response | none for MCP; `Grants.ts` (grant table), `Pins.ts:224` (decoder seam), `Simulation.ts` (sealed run) | partial |
| `packages/cli/island/{index.html,main.ts,vite.config.ts}` (new) | component entry | event-driven | `examples/plain-page/vite.config.ts`, its `index.html`/`src/main.ts` | role-match |
| `packages/cli/README.md` (new) | docs | — | `packages/devtools-ui/README.md` | role-match |
| `packages/cli/test/**` (new: unit, in-process HTTP, `McpTest`, spawned bin) | test | — | `packages/devtools/test/server/DevtoolsServer.test.ts:30-60`, `packages/http/test/PortRoutes.test.ts:150`, `packages/core/test/PortKeyAbort.test.ts:31-43` | role-match |
| `packages/http/src/WhyNotRoute.ts` (new), `DevtoolsRouteAddress.ts`, `DevtoolsRoutes.ts`, `index.ts` (mod) | route | request-response | `packages/http/src/WhoCanRoute.ts` (whole, 45 lines) | exact |
| `packages/devtools/src/server/DevtoolsServer.ts` (mod: `whyNot`, `deployment` into the reading) | config/preset | — | itself (`whoCan` lines 80, 112-130, 182-194, 204-210, 271-278) | self |
| `packages/devtools/src/model/Grants.ts` (mod: `"whyNot"`) | model | request-response | itself lines 24-50 | self |
| `packages/devtools/src/model/DiagnosticsWire.ts` (mod: `deployment`), `RemoteDiagnostics.ts` (`Deployment` reading) | model/codec | transform | itself lines 129-136, 275-306 | self |
| `packages/devtools/src/model/LogLine.ts` (new, moved from island) | model | transform | `packages/devtools-ui/src/state/LogRow.ts:48-130` (`LogRowView`, `logRowView`) | exact (move) |
| `packages/devtools/src/model/CatalogueWire.ts` (new) | model/codec | transform | `packages/devtools/src/model/Pins.ts:30-48, 224-258` | exact |
| `packages/devtools/src/model/CliText.ts` (new) | words | transform | `packages/devtools/src/model/WhoCanText.ts:1-40, 64, 214` | exact |
| `packages/devtools/src/model/CausedBy.ts` (new: `CommandIndex`, `causedBy`) | model | transform | `Grants.ts:36-41` (closed `Data.TaggedEnum`) | role-match |
| `packages/devtools/src/model/DockModel.ts` (`commands` input), `ModelBounds.ts` (rows), `index.ts` (barrel) | composition/config | — | themselves (`DockModel.ts:139`, `ModelBounds.ts:61-155`) | self |
| `packages/devtools-ui/src/state/LogRow.ts` (mod: reads `logLine`, gains `causedBy`) | state | transform | itself | self |
| `packages/devtools-ui/src/dock/panels/Inspector.tsx` (mod: trace chip, cause line), `Log.tsx` (cause column) | component | render | `Inspector.tsx:207-214` (ids line), `RawJsonPanel.tsx` / `TestExportPanel.tsx` (copy + Selection) | exact |
| `packages/devtools-ui/src/effect-ui/TimeTravelLive.ts` / `TimeTravelOff.ts` (mod: command index), or a new dev-only condition | dev-only module | event-driven | itself lines 32-100; `TimeTravelOff.ts` (13 lines) | self |
| `packages/devtools-ui/src/Mount.ts` (mod: `whyNot` is probed automatically) | mount | request-response | itself lines 312-350 | self |
| `scripts/check-house-style.mjs` (new `CLI_BIN_BUDGET`, `cli-imports`; `POLICY_WALK_PREFIXES` + `packages/cli/src/`) | gate | batch | `GUARDED_STORE_CALL_BUDGET` (998-1023, 2552-2622), `devtools-ui-imports` (4900-5200) | exact |
| `scripts/check-package-install.mjs` (new check 3l) | gate | batch | check 3g (1187-1247), pack loop (604-627), `link` (690-722) | exact |
| `scripts/check-api-surface.mjs` (bin-only package, Commands/Tools tables) | gate | batch | itself lines 236-248 (`entryPointsOf`), 380-428 (entry points) | self |
| `scripts/check-devtools-claims.mjs` + `spec/devtools-spec/README.md:67-73` (retired rows) | gate/docs | — | itself | self |
| `scripts/check-bundle-sentinel.mjs` (`ABSENT_EVERYWHERE` + joins sentinels; run on `island-dist`) | gate | batch | itself lines 1-35 | self |
| `packages/devtools/test/agreement/{AgreementFeature,runners}.ts` (mod: `mcp`) | test | — | `AgreementFeature.ts:15-40`, `runners.ts:784` | self |
| `examples/effect-ui-newsroom/e2e/cli-devtools.spec.ts`, dev join specs (new) | e2e | — | `examples/plain-page/e2e/production.spec.ts:1-60`, `examples/effect-ui-newsroom/e2e/dev/*.spec.ts` | exact |

## Pattern Assignments

### The package skeleton (D-01, D-03, D-04, D-05, D-07)

**`package.json`.** The analog is `packages/devtools-ui/package.json`. Keep its shape: `type: module`, `license`, `author`,
`repository.directory`, `homepage`, `bugs`, `publishConfig.access: public`, `keywords` and `engines`. Change these:
- `"bin": { "qadi": "./lib/bin/qadi.js" }`.
- `"exports": { "./package.json": "./package.json" }` only, with no `"."`.
- `"files": ["lib", "island-dist", "README.md"]`. Leave out `src`: there is no import surface. The planner decides
  whether `src` ships for source maps.
- `"dependencies"`: `"effect": "~4.2.0"` (the one non-peer effect, ADR-QD-250), `"@effect/platform-node": "4.2.0"`,
  and `"@qadi/core"`, `"@qadi/http"`, `"@qadi/devtools"` as `"workspace:^"`.
- No `peerDependencies`.
- `devDependencies`: `@qadi/devtools-ui` `workspace:^`, `react`/`react-dom` `catalog:`, `vite` at the examples' pin
  (8.1.5), `vitest`/`@effect/vitest`/`fast-check`/`typescript` `catalog:`.
- `"scripts": { "build": "tsc -b tsconfig.json", "build:island": "vite build --config island/vite.config.ts", "prepack": "pnpm -w run build", "test": "vitest run" }`.
- `"engines": { "node": ">=22.19.0" }`.

Gate 14's peer-range probe (`check-package-install.mjs:732-760`) reads only `@qadi/devtools-ui` and `@qadi/devtools`.
Any check that requires a `catalog:peer` effect peer needs the exact `@qadi/cli` exception row D-03 names. Find it with
`rg -n "catalog:peer|peerDependencies\?\.effect" scripts`.

**tsconfig.** The `tsconfig.src.json` analog is `packages/http/tsconfig.src.json` (server-only, `tsconfig.base.json`, no DOM):
```json
{ "extends": "../../tsconfig.base.json", "include": ["src/**/*.ts"],
  "compilerOptions": { "composite": true, "noEmit": false, "outDir": "./lib", "rootDir": "./src", "tsBuildInfoFile": "./.tsbuildinfo" },
  "references": [{ "path": "../core/tsconfig.src.json" }] }
```
- `rootDir: ./src` cannot hold `bin/`. A second project, `tsconfig.bin.json` with `rootDir: "."`, `include: ["bin/**/*.ts"]`
  and `outDir: "./lib"`, gives `lib/bin/qadi.js`.
  - It imports `../src/*.ts` with `rewriteRelativeImportExtensions`, so it must reference `tsconfig.src.json`, or the bin's
    project includes `src` too and `lib/src/…` is emitted.
  - Choose one layout. `lib/bin/qadi.js` importing `../Program.js` requires `src` to emit into `lib/` and the bin into
    `lib/bin/`.
- `tsconfig.json` is `{ "files": [], "references": [src, bin] }`. Both go in root `tsconfig.build.json` (one
  `{ "path": "packages/cli/tsconfig.src.json" }` row and a bin row). Root `tsconfig.json` gets `{ "path": "packages/cli" }`.
  Gate 14 checks both (`check-package-install.mjs:546-582`).
- **`tsconfig.test.json` includes only `packages/*/src`, `test` and `bench`** (line 19). `bin/` and `island/` are not
  type-checked by `pnpm typecheck`'s second step. D-05's island tsconfig must be its own project in `tsconfig.json`'s
  references, or `pnpm typecheck` gains a `tsc -p packages/cli/island/tsconfig.json` step.

**vitest.** The analog is `packages/devtools/vitest.config.ts`. Copy its `resolve.alias` (`@qadi/core`, `@qadi/http`,
`@qadi/devtools`, `@qadi/testing` → `../x/src/index.ts`) and `test: { name: "cli", include: ["test/**/*.test.ts"] }`, with
no `happy-dom`. Root `vitest.config.ts`:
- `projects: ["packages/*"]` picks the package up on its own;
- add `"packages/cli/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 }` beside the
  `"packages/http/src/**"` row (lines ~68-80);
- there is no barrel to exclude.

**Stryker.** Copy `stryker.devtools-ui.mjs` whole:
- `export const perFileFloor = [...]` (the D-41 modules);
- `vitest: { configFile: "packages/cli/vitest.config.ts", dir: "packages/cli" }`;
- `tsconfigFile: "tsconfig.stryker-disabled.json"`;
- `jsonReporter: { fileName: "reports/mutation-cli/mutation.json" }`;
- `thresholds: { high: 90, low: 80, break: 80 }`;
- `ignoreStatic: true`.

Add `"stryker.cli.mjs": [...]` to `EXPECTED_FLOOR` (`scripts/check-mutation-files.mjs:33`). The
`stryker.devtools.mjs` row gains `CatalogueWire.ts`, `LogLine.ts`, `CausedBy.ts` and `CliText.ts`. The root `mutation`
script gains `&& stryker run stryker.cli.mjs` before `node scripts/check-mutation-files.mjs`. A Stryker run is in
progress: do not start one while planning.

**Root `build`.** It is `"tsc -b tsconfig.build.json"` (root package.json). D-05 makes it
`"tsc -b tsconfig.build.json && pnpm --filter @qadi/cli run build:island"`. Gate 14 runs `pnpm build` before packing
(`check-package-install.mjs:586-593`), so the asset is in the tarball.

### `bin/qadi.ts` (D-02, D-11)

**Analog:** `examples/effect-ui-newsroom/src/server/main.ts` (whole). Its header (lines 1-15) already states "the example's only Node file … `createServer` is the one built-in it needs, because `NodeHttpServer` takes the server to listen with".
```ts
import { NodeHttpServer, NodeRuntime } from "@effect/platform-node";   // ROOT BARREL: the CLI must use subpaths instead
import { createServer } from "node:http";
...
  Layer.provide(NodeHttpServer.layerConfig(createServer, { port: Config.withDefault(Config.Port("PORT"), 3221) })),
...
Layer.launch(Main).pipe(NodeRuntime.runMain);
```
The CLI's form:
- `import * as NodeRuntime from "@effect/platform-node/NodeRuntime"`, and the same for `NodeServices` and
  `NodeHttpServer` (namespace imports, AGENTS.md section 1);
- `#!/usr/bin/env node` on line 1;
- `program.pipe(Effect.provide(NodeServices.layer), NodeRuntime.runMain)`. The `devtools` subcommand's layer takes
  `NodeHttpServer.layer(createServer, { host: "127.0.0.1", port })`, so `src` receives the server factory as a parameter
  or a layer and never imports `node:http`.

**Exit codes (D-11).** Copy the module-scope matcher from `devtools-ui/src/state/LogRow.ts:138-152`:
```ts
const noticed: (explanation: DockExplanation) => boolean = Match.type<DockExplanation>().pipe(
  Match.tagsExhaustive({ NoSource: () => false, Refused: () => true, /* every tag */ }),
);
```
`ExitCode` is a `Data.TaggedEnum`, and the numeric table is a `{ readonly [K in ExitCode["_tag"]]: number }` own-property
table (AGENTS.md section 5a's third dispatch form).

### `Upstream.ts`: the client, the probe, the grants (D-09, D-10)

**Analog:** `RemoteDiagnostics.ts:197-233` (`getOnce`) and `Grants.ts:52-63`:
```ts
const probe = Effect.fn("qadi.devtools.fetchGrant")(function* (capability: DevtoolsCapability, options: FetchDiagnosticsOptions): Effect.fn.Return<Grant> {
  yield* Effect.annotateCurrentSpan("qadi.devtools.capability", capability);
  const answer = yield* getOnce(options, (response) => Effect.succeed(response.status === 204));
  return Result.isSuccess(answer) && answer.success ? Grant.Granted() : Grant.NotGranted();
});
export const fetchGrant = (capability, options) => neverFailing<Grant>(probe(capability, options), Grant.NotGranted());
```
- **Reuse, do not restate.** These are already public: `fetchGrant`, `fetchDiagnostics`, `DEVTOOLS_CAPABILITIES`,
  `grantsOf` and `decodeDiagnostics` (`index.ts:69,144`).
- `FetchDiagnosticsOptions` has `url` and `headers?: Effect<Headers.Input>` (`RemoteDiagnostics.ts:42-60`). The CLI passes
  `url: base + devtoolsPath(capability, prefix)` and `headers` built from the `Redacted` token, unwrapping it with
  `Redacted.value` only inside that effect.
- `getOnce` already sets `redirect: "manual"` and `cache: "no-store"` (lines 11-14, 217-221). D-09's no-redirect rule
  holds for every probe. A 3xx is `Refused`.
- The stream: `sourceFromStream({ url, headers })` (`StreamSource.ts:41-60, 223`). Its states are at lines 151-206, and
  the 4xx→`Refused` table is at 112-123.
- Merge: `mergeSources` (`Source.ts:219`).

### `Credentials.ts` (D-08)

- `Config.Redacted("QADI_TOKEN")` (see fact 1), and `Config.Redacted("QADI_HEADERS")` parsed into a closed list.
  - The precedent for reading config as `Redacted` and never handing the value to a printer is the newsroom header, lines
    10-11: "read there as `Redacted`, and this file never sees it, so it cannot log it".
  - No `process.env` (AGENTS.md section 6). Effect's default `ConfigProvider` reads the environment.
- The argv refusal is a closed `Data.TaggedError` per section 4, for example `CredentialOnArgv { header }`. The message
  names the fix and never the value.

### `TerminalText.ts`, `mcp/Untrusted.ts` (D-13, D-28): no analog

Write from the RESEARCH-free spec in CONTEXT.md:
- one `terminalSafe(text, cap)` and one fence function;
- `Schema.TaggedStruct("Untrusted", { text: Schema.String, truncated: Schema.Boolean, length: Schema.Int })`. This is a
  `Schema.TaggedStruct`, not an error, so `SCHEMA_ERROR_BUDGET` does not move.

The caps are `ModelBounds`-style exported constants (`Pins.ts:33,43`: `PIN_BOUND`, `PIN_TEXT_BOUND`, each with a one-line
reason).

### `logLine` move (D-12): `packages/devtools/src/model/LogLine.ts`

**Source being moved:** `packages/devtools-ui/src/state/LogRow.ts:48-130`. It holds `LogRowView` (13 cells) and the
private `subjectOf`, `resourceOf` and `durationOf`, plus `idDescription` and `logRowView(row: PairedEntry)`. It already
imports only `@qadi/devtools` names (`displayOfVerdict`, `entryKey`, `erasedInputOf`, `erasedText`, `verdictOf`) and
two island helpers:
- `resourceText` from `state/Words.ts`. It must move or have a model twin, because `@qadi/devtools` cannot import the
  island.
- `treatmentOf` from `state/VerdictTreatment.ts`. This is island presentation (tone): keep it in the island, so `logLine`
  answers the `Verdict`/display value and `LogRow.ts` maps it to a `Treatment`.

Keep the island's `LogRowView` as `logLine(entry)` plus the island-only fields (`pair`, `pairHint`, `verdict` tone and,
in development, `cause`). The pins that move are `packages/devtools-ui/test/state/LogRow*.test.ts` (find them with
`rg -l logRowView packages/devtools-ui/test`). Under orchestrator approval 6 these are additive. A changed expectation
goes to the owner.

### `CatalogueWire.ts` (D-15)

**Analog:** `Pins.ts:30-48, 210-258`. Copy the bound, the decoder and the refusal mapping:
```ts
export const PIN_TEXT_BOUND = 1_000_000;          // checked before any parse
const decoder = untrustedDecoder(PinsEnvelope, { unknownKeys: "refuse", prepare: versionRefusal });   // Pins.ts:224
const refusalOf = (refusal: UntrustedRefusal | OtherVersion): PinStorageRefusal =>
  Match.value(refusal).pipe(Match.tagsExhaustive({ NotJson: …, TooDeep: …, Malformed: …, OtherVersion: … }));
export const decodeStoredPins = (text: string | null): PinStorageRead => { if (text.length > PIN_TEXT_BOUND) …; return Result.match(decoder.decodeText(text), …) };
```
- The policy schema is used as in `PinPolicyWire` (`Pins.ts:45-48`, `Schema.TaggedStruct("Inline", { policy: Policy })`).
- **`UNTRUSTED_DECODE_BUDGET` does not move.** `untrustedDecoder` is the counted seam, and calling it is not a counted
  token (Pins.ts has no budget row).
- Version: `{ version: 1 }` with a `prepare` refusal, as `versionRefusal`.

### `CliText.ts` (D-39)

**Analog:** `WhoCanText.ts`:
- the header (1-12): words verbatim from UI-SPEC, "so the island, the CLI and the MCP server read one set";
- one `export interface WhoCanText {…}` (64) and one `export const whoCanText: WhoCanText = {…}` (214).

The UI-SPEC "Copywriting Contract" sections at 311-462 hold the CLI sentences, and checker amendment 1 (UI-SPEC:714)
gives each refusal its fix. The barrel is `export { cliText } from "./model/CliText.ts"; export type { CliText } from …`
(index.ts:401-402 form).

### `whyNot` capability and route (D-26)

**Route analog:** `packages/http/src/WhoCanRoute.ts` (whole):
```ts
export interface WhoCanRouteOptions extends DevtoolsRouteOptions {}
export const whoCanRoute = <P extends Permission>(permission: P, policy: Policy, options?: WhoCanRouteOptions) =>
  addGuardedRoute("GET", devtoolsPath("whoCan", options?.prefix), permission, policy)(() =>
    Effect.succeed(HttpServerResponse.empty({ status: 204, headers: { "cache-control": "private, no-store", vary: "Cookie" } })),
  );
```
Every full-union edit site:
- `DevtoolsRouteAddress.ts`: the union at 21 and `SEGMENT` at 33-40 (`whyNot: "__why-not"`).
- `DevtoolsRoutes.ts`:
  - `DevtoolsPermissionShared.grant` (39-40, `"remedies" | "whoCan"` gains `"whyNot"`);
  - the option at 72;
  - the throw at 101-103;
  - the merge at 123-129;
  - the CORS list at 131-138.
- `index.ts:24`: `export * from "./WhyNotRoute.ts";`, alphabetical, in a pure barrel.
- `DevtoolsServer.ts`:
  - the option at 80;
  - `ROUTE_ORDER` at 112-119;
  - `ROUTE_NAMES` at 122-129;
  - the `allowInProduction` message string at 167;
  - validation at 182-194;
  - the mount predicate at 204-210;
  - `byName` at 271-278.
- `Grants.ts`: `DevtoolsCapability` at 24, `CAPABILITY_ORDER` at 27-30 and `grantsOf` at 47-50.
- **The island probes every capability already.** `devtools-ui/src/Mount.ts:312-316` runs
  `Effect.forEach(DEVTOOLS_CAPABILITIES, (capability) => fetchGrant(capability, { url: target.url + devtoolsPath(capability), … }))`,
  so `whyNot` is probed with no island edit. The dock must not read `grants.whyNot` (124's rule kept, resolution 3).
- Tests and pins:
  - `packages/http/test/WhoCanRoute.test.ts` (copy it for `WhyNotRoute.test.ts`);
  - `packages/http/test/DevtoolsRouteAddress.tst.ts` (6 negative pins, `NOT_CALLABLE_PIN_BUDGET` row; a new negative pin
    moves the budget and the AGENTS.md section 6 table together);
  - `packages/devtools/test/server/DevtoolsServer.{test,tst}.ts`;
  - `packages/devtools/test/model/Grants.test.ts`;
  - `surface.tst.ts`.

### Diagnostics `deployment` (D-33)

`DiagnosticsWire.ts:129-136` is `Schema.Struct({ …, environment: Schema.optionalKey(Schema.String), epoch: Schema.optionalKey(Schema.Finite) })`.
- Add `deployment: Schema.optionalKey(Schema.Literals(["development", "production"]))`.
- It is written in `makeDiagnosticsRead` (275-285, beside `identity`) from a new `log`/option field that
  `DevtoolsServer.ts:252-257` passes from `options.deployment`.
- The decoder at 297 (`unknownKeys: "refuse"`) is unchanged.
- The closed client reading `Deployment = Development | Production | Undeclared` goes in `RemoteDiagnostics.ts`
  `readingOfWire` (181-195).

### MCP server (D-22 to D-34): composition guidance, no analog

- **Mode before layer (D-23):** compute `McpMode` in an `Effect.gen`, then
  `Layer.unwrap(Effect.map(mode, (m) => Match.value(m).pipe(…)))` choosing
  `McpServer.toolkit(ReadToolkit)` or `Layer.merge(McpServer.toolkit(ReadToolkit), McpServer.toolkit(DraftToolkit))`.
  The shape is `Layer.unwrap(Effect.gen(…))` from `DevtoolsServer.ts:249-282`.
- **The grant table (D-25):** a mapped type, never `Record<string, …>`, in `Grants.ts`'s `CAPABILITY_ORDER` form:
  `const TOOL_GRANT: { readonly [T in ToolName]: ReadonlyArray<Capability> } = { list_decisions: ["read"], who_can: ["read", "whoCan"], … }`.
- **Sealed evaluation (D-30):** the 126 seal, through `simulate` (`Simulation.ts:59`), `whoCan` (`WhoCan.ts:350`) and
  `diffOfPairs` (`PolicyDiff.ts:450`). Sources come from `SimulationSource.ts:64` (`fixtures`) and `:66` (`snapshot`)
  only, with no `live` import.
- **Redaction (D-27):** `redactRecord(self: Redaction, record: SinkRecord): SinkRecord` (`core/src/Redaction.ts:562`) and
  `redaction({ resource?, subjectAttributes? })` (130).
  - `SINK_DELIVER_BUDGET` counts `.record(` calls in `packages/*/src`. The MCP must project with `redactRecord` and never
    call a sink's `.record(`.
- **Stdout guard (D-22):** a `Logger` to `Stdio`'s stderr plus `Layer.succeed(References.MinimumLogLevel, "Warning")`.
  The `References` usage is 126-PATTERNS "The seal" (`References.d.ts:350`). `no-ambient-console`: no `console.*` in `src`.
- **Tests:** `McpTest.makeClient(registrations, { protocols: [McpProtocol.v2025_11_25] })` inside `it.effect`.

### `qadi devtools` proxy (D-16 to D-20)

- The route table is a closed mapped type over `DevtoolsRoute` (as `SEGMENT`), resolved with `devtoolsPath(route, prefix)`.
  `/u/<index>/<segment>` is matched against the table's segments and never against a free path.
- Static assets: `HttpStaticServer.layer({ root: island-dist, index: "index.html", cacheControl: "no-store" })` (fact 11),
  with D-16's headers set by the CLI.
- Streaming forward: `HttpServerResponse.stream` over the upstream response stream. The in-repo stream route is
  `packages/http/src/DecisionStream*.ts` (`decisionStreamRoute`).
- The in-process test harness is `HttpRouter.toWebHandler(app, { disableLogger: true }).handler`
  (`packages/devtools/test/server/DevtoolsServer.test.ts:52`). The upstream fake is `devtoolsServer(...)` itself, and the
  CLI's client reaches it through `Layer.succeed(FetchHttpClient.Fetch, (input, init) => handler(new Request(input, init)))`
  (`packages/http/test/PortRoutes.test.ts:150`; `packages/effect-ui/test/fixtures/ScriptedEndpoint.ts:79` for the
  `FetchHttpClient.layer.pipe(Layer.provide(…))` form). This makes "the fake upstream receives nothing" countable.

### Island asset (D-05, D-21)

- Build: Vite 8.1.5 as `examples/plain-page/vite.config.ts`, whose production build already loads the dock on demand under
  `style-src 'self'; script-src 'self'` (lines 10-30).
- The entry calls `mountDevtools(document.body, { url: proxyBase0, headers: Effect.succeed({ "x-qadi-session": secret }), source: mergeSources(...), catalogue })`.
  The options are in `packages/devtools-ui/src/Options.ts:52-77`, and `headers` is validated at 243-244.
- Sentinel: `scripts/check-bundle-sentinel.mjs` (usage `node scripts/check-bundle-sentinel.mjs <dist>` after a build with
  `build.manifest: true`):
  - `SENTINEL = "qadi-dock-renderer"` must be dynamic-only;
  - `ABSENT_EVERYWHERE = ["qadi-sandbox-live"]` gains the joins' markers and any fault or time-travel live marker;
  - run it on `packages/cli/island-dist` in `build:island` or gate 14.

### Joins (D-35 to D-38; UI-SPEC 485-541, checker amendment 3-4)

- **Copy:** `devtools-ui/src/Clipboard.ts:15-28` `copyText(text)` returns `"Copied" | "Unavailable" | "Refused"`. It is
  called from a click handler only. The chip is its third caller, and that is added to AGENTS.md section 13.
- **Selection:** the same form as `RawJsonPanel.tsx` (`globalThis.getSelection()?.selectAllChildren(pre)`). This is the
  island's third Selection API call, and AGENTS.md section 13 is edited in the same plan.
- **Ids line:** `Inspector.tsx:207-214`, `<p className="qd-muted qd-insp-ids" data-testid="qadi-inspector-ids">{lines.ids.map(…)}</p>`.
  The trace part becomes the chip in development only. Production DOM stays byte-identical (UI-SPEC pin 1).
- **Dev-only condition:** copy `#timeTravel` (`devtools-ui/package.json` `imports`), which needs
  `types`/`bun.{development,default}`/`development`/`default`, with a type-identical off module (`TimeTravelOff.ts`, whole
  file, 13 lines).
  - Gate 14 learns it as check 3g does (1187-1247): a `registerHooks({ resolve })` probe, run under default and under
    `--conditions=development`.
  - The house rule is the `sandbox-dev-only` form (`check-house-style.mjs:5222-5300`), or the existing `#timeTravel` is
    reused (amendment 4: the planner names it).
- **Index source:** `TimeTravelLive.ts:32-33` (`MessageLog.makeMemory({ size })`) and 90-100 (`Layer.effectContext`
  providing `MessageLog.MessageLog`). See fact 13 for `CommandStarted.traceId`, `name` and `path`.
- **`causedBy` answer:** a closed `Data.TaggedEnum<{ Command: { name; path }; NoCommandRecorded: {}; NotRecording: {} }>`,
  in `Grants.ts:36-41`'s form.
- **Same trace proof (D-36):** `DevToolsServer.run(handle)` with a `SocketServer` and `DevTools.layerSocket` (fact 13). It
  is a test-only Node server, so it lives in `test/`, where node built-ins are allowed.

### House-style rules (D-02, D-40)

**`CLI_BIN_BUDGET`.** Model it on `GUARDED_STORE_CALL_BUDGET` (`check-house-style.mjs:998-1023` declaration,
2552-2622 checks):
```js
const GUARDED_STORE_CALL_BUDGET = { "packages/audit/src/CircuitBreaker.ts": 1, "packages/audit/src/GuardedStoreCall.ts": 3 };
const GUARDED_STORE_CALL_BUDGET_NAMES = { "packages/audit/src/CircuitBreaker.ts": ["makeCircuitBreaker"], … };
// both directions: budgeted file count !== found → fail; found in unbudgeted file → fail; names exist; AGENTS.md table
const header = agents.findIndex((l) => /^\|\s*Guarded store call\s*\|\s*Count\s*\|\s*Why\s*\|/.test(l));
```
**Critical:** the line-rule pass reads only `collect(packages/<pkg>/src)` and `packages/<pkg>/test` (`srcSources` and
`testSources`, 1517-1531). `packages/cli/bin/` and `packages/cli/island/` are walked by no rule today.
- `no-node-builtin-import` (371-385, `under: "packages/"`) therefore never sees the bin.
- `CLI_BIN_BUDGET` must walk `packages/cli/bin` itself and count `node:*` specifiers there (exactly
  `{ "packages/cli/bin/qadi.ts": 1 }`).
- The rule must also refuse any built-in in `island/` (or `cli-imports` covers it).
- The AGENTS.md section 6 table header is `| CLI bin | Count | Why |`, or the planner's equivalent, matched by the same
  regex form.

**`cli-imports`.** Model it on `devtools-ui-imports` (4900-5200):
- a row list with `prefix`, `description` and `refuses(specifier)`, sorted by prefix length;
- `devtoolsUiImportRefusal` (5023), which refuses a non-literal specifier;
- the plant array (`{ what, rel, text, refused }`, 5043-5126);
- a scratch dir run through `runTypescriptChild(SIGNATURE_LEAF_SCAN, …)` (5130-5200);
- the tags `[cli-imports]`, `[cli-imports-self-test]` and `[cli-imports-scan]`.

Rows:
- `packages/cli/src/` refuses `node:*`/bare built-ins, `@effect/platform-node*`, `react*`, `@qadi/devtools-ui*` and
  `effect/ui*`.
- `packages/cli/bin/` refuses `@effect/platform-node` (root barrel) and every built-in but `node:http`. The count is
  `CLI_BIN_BUDGET`'s.
- `packages/cli/island/` is the browser entry, held to a set the planner states (`@qadi/devtools-ui` root, `@qadi/devtools`,
  `effect/*`).

Plant the root-barrel import in the bin, a platform-node subpath in `src` and a `node:fs` in `src`.

**`POLICY_WALK_BUDGET`.** `POLICY_WALK_PREFIXES = ["packages/devtools/src/", DEVTOOLS_UI_SRC]` (5531) gains
`"packages/cli/src/"` with zero budget rows. The error string at 5612 names only "@qadi/devtools or @qadi/devtools-ui";
update it.

**Budgets that must not move:**
- `UNTRUSTED_DECODE_BUDGET`: every decode goes through existing `untrustedDecoder` users;
- `SINK_DELIVER_BUDGET`: no `.record(` in cli `src`;
- `MODULE_STATE_BUDGET` (1107): no module `let` (the secret, the drafts `Ref` and the rate limiter live in scope);
- `SCHEMA_ERROR_BUDGET`: CLI errors are `Data.TaggedError`;
- `METRIC_ID_LITERAL_BUDGET`, `SPAN_KEY_LITERAL_BUDGET`.

`NOT_CALLABLE_PIN_BUDGET` moves only with new negative `.tst.ts` pins plus their AGENTS.md row. The named barrel
(`@qadi/devtools` index.ts) gets new groups in module-path order. `[no-planning-id]`: no `D-NN` in any test title or
comment.

### Gate 14 check 3l (D-06)

- **Pack:** the loop at 604-627 already packs every non-private package under `packages/` (`publicPackages`, 532-540), so
  `@qadi/cli` is packed and extracted to `SANDBOX/node_modules/@qadi/cli` automatically.
  - The sandbox has no install step, so there is no `.bin/qadi` link. Check 3l must create the link itself, or run
    `node node_modules/@qadi/cli/lib/bin/qadi.js`, and assert the mode on the extracted file.
  - D-06's "installed link executable" needs the planner's chosen mechanism stated.
- **Link deps:** `link(dependency, packageDir)` (690-712) falls back to `<packageDir>/node_modules/<dep>` when root
  `node_modules` lacks it. `@effect/platform-node` is not at root (fact 5), so it resolves from
  `packages/cli/node_modules`. Its peer `redis` and `@effect/platform-node-shared` resolve through pnpm's realpath.
- **Probe:** copy check 3g's `registerHooks({ resolve })` recorder (1196-1213) into a probe. It runs the bin's `--help`
  and `mcp --help` (or imports the built program), then asserts that no resolved URL contains `/redis/` and that stdout
  names every Commands-table command.
- **Node floor:** use `examples/effect-ui-newsroom/scripts/e2e.mjs:26-72`. It reads `engines.node` through
  `createRequire(...).resolve("@effect/platform-node/package.json")`, parses `^>=(\d+)\.(\d+)\.(\d+)$` and runs
  `satisfies(process.versions.node…)`.
- **Protocol:** check 1 (633-645) already refuses `workspace:`/`catalog:` in every packed manifest.

### Gate 13 (`check-api-surface.mjs`) for a bin-only package

`entryPointsOf` (236-248) always adds `src/index.ts` (`entries.add(join(src, "index.ts"))`) and `surfaceOf` reads it, so
a package with no `src/index.ts` makes `readFileSync` throw.
- The bin-only branch must skip the surface read when `bin` is set and `exports` has no `"."`.
- `./package.json` in `exports` makes `@qadi/cli/package.json` an entry-point specifier. It needs a row in
  `spec/overview.md` "Entry points" (380-428), or the entry check must skip `./package.json`. The planner picks one.
- The new Commands/Tools table check reads the built program's command tree (`lib/…`) and the registered tool names, in
  both directions, like section 2 "Stale" (342-363).

### Tests

- **Unit/in-process:** `@effect/vitest` `it.effect` and `TestClock`, with the HTTP harness above.
- **Spawned bin:** `packages/core/test/PortKeyAbort.test.ts:31-43`
  (`spawnSync(process.execPath, [...], { encoding: "utf8", timeout })`, assert `child.signal === null` and the status, parse
  the stdout lines). For stdio JSON-RPC use `McpClient.layerStdio({ command: ChildProcess.make(...) , protocol })`
  (fact 8). The test reads the platform-node floor as `e2e.mjs` does, and skips with a reason.
- **Agreement `mcp`:**
  - `AgreementFeature` union at `packages/devtools/test/agreement/AgreementFeature.ts:28-40` (full edit);
  - `runners: Record<AgreementFeature, Runner>` at `runners.ts:784` (a missing runner does not compile).
  - The runner imports the CLI's tool handlers relatively (`../../../cli/src/mcp/...`). Check that this does not trip
    `pnpm circular` (madge over `packages/*/src` only, so tests are outside it). Otherwise host the `mcp` member in
    `packages/cli/test/agreement/` and reuse `corpus.ts`.
- **E2E:** `examples/plain-page/e2e/production.spec.ts`:
  - `PRODUCTION_SENTENCE = "The sandbox is available in development builds only."` (21);
  - the `collectScripts` response collector (36-46);
  - `holdProbe` (49-60).

  Request counting is in `examples/effect-ui-newsroom/e2e/dev/page-pause.spec.ts:88-94`. Never use ports 3211/3212.

## Shared Patterns

- **Closed values:** `Data.TaggedEnum` with module-scope `Match.type<T>().pipe(Match.tagsExhaustive({...}))` (LogRow.ts:138).
  Tables are mapped types over the union (`Grants.ts:27`, `DevtoolsRouteAddress.ts:33`), never `Record<string, …>`.
- **Grant:** a guarded `GET` answering an exact 204 (`WhoCanRoute.ts`), probed per call through `fetchGrant`
  (`Grants.ts:62`). Not granted is a typed refusal, never an empty answer.
- **Untrusted input:** `untrustedDecoder(schema, { unknownKeys: "refuse", prepare? })` with a text bound checked before
  parsing (`Pins.ts:224-258`), and a refusal mapped with `Match.tagsExhaustive` over `NotJson | TooDeep | Malformed`.
- **Runtime split:** runtime-neutral `src` and one Node entry file (`examples/effect-ui-newsroom/src/server/main.ts`), with
  the platform floor read from the platform's manifest (`scripts/e2e.mjs`).
- **Dev-only:** an `imports` condition with a type-identical off module, gate 14 run under both conditions (check 3g), a
  bundle sentinel (`check-bundle-sentinel.mjs`) and a syntax-tree house rule with plants.
- **Budget rule:** the `GUARDED_STORE_CALL_BUDGET` shape. A per-file count, a names guard and an AGENTS.md table, checked
  in both directions.
- **Words:** in `@qadi/devtools/src/model/*Text.ts`, one interface plus one const. The island and the CLI only lay them out.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `packages/cli/src/Program.ts` (command tree) | controller | request-response | No `effect/cli` user in the repo; use `cli/Command.d.ts` examples (574+, 2782+) |
| `packages/cli/src/mcp/*` | service | request-response | No `effect/ai` user in the repo; use `McpServer.d.ts`, `Tool.d.ts`, `Toolkit.d.ts`, `McpTest.d.ts` |
| `packages/cli/src/TerminalText.ts`, `mcp/Untrusted.ts` | utility | transform | No escape or fence function exists |
| `packages/cli/src/devtools/Proxy.ts` | middleware | streaming | No forwarding proxy exists; the route-table discipline is `DevtoolsRouteAddress.ts` |
| Spawned stdio MCP e2e | test | — | Nearest is `PortKeyAbort.test.ts`'s `spawnSync`; the stdio client is `McpClient.layerStdio` |
| Gate 13's bin-only reading | gate | batch | `check-api-surface.mjs` assumes `src/index.ts` exists |

## Metadata

**Analog search scope:**
- `packages/{core,http,devtools,devtools-ui}/src` and their tests;
- `examples/{effect-ui-newsroom,plain-page}`;
- `scripts/{check-house-style,check-package-install,check-api-surface,check-mutation-files,check-bundle-sentinel}.mjs`;
- `stryker.devtools-ui.mjs`, root `tsconfig*.json`, `vitest.config.ts`, `package.json`;
- `node_modules/effect/dist/{cli,ai,http,crypto,persistence,ui,devtools}/*.d.ts`, `Config.d.ts`;
- `@effect/platform-node@4.2.0` (`package.json`, `NodeHttpServer`, `NodeServices`, `NodeRuntime`).

**Pattern extraction date:** 2026-12-10
