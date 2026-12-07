# Phase 123: Presets and production - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning
**Mode:** smart discuss. Every grey area was decided autonomously (`/gsd-autonomous`; the owner's standing rule: decide,
prefer the complete and clean option, breaking changes are fine because nothing is released, closed unions over widening,
no `Record<string, unknown>`, Effect-native modules from the installed `effect@4.2.0` first and named, no `node:*` and no
`process.env` in `packages/*/src`, never release or publish). Each decision records what was rejected. Items marked
"flagged for the owner" are decided here only as the default and are NOT approved by this file: the orchestrator asks the
owner once, before execution. No ADR, BEH, INV or CCR number is written here: the planner reserves each once with
`scripts/next-id.mjs`. The threat model is `123-THREAT-MODEL.md`; every mitigation it lists is a plan obligation.

<domain>
## Phase Boundary

A team adopts devtools in two calls, one on the server and one in the browser, and a production deployment cannot expose
it by accident. Requirements: DVPRE-01..05.

In the phase:
- `devtoolsServer` in a new `@qadi/devtools/server` entry: it owns the per-process log and the port-call collector, mounts
  the guarded devtools routes, will not compile without `redact` and `permission`, and refuses production without
  `allowInProduction` (DVPRE-01).
- The client preset: `mountDevtools(element, { url })`, `<QadiDevtools url=… />` and `devtoolsMount({ url })` own the
  stream source, the remote diagnostics reading, the merge with an in-process source, the subject-keyed rebuild, the role
  graph and the layout (DVPRE-02).
- On-demand loading: under the package's default `exports` condition the dock chunk is fetched only after the diagnostics
  probe answers 200; a 403 never fetches it; nothing is put on `globalThis`; a sentinel check proves the initial bundle
  holds no dock code (DVPRE-03). The strict-CSP behaviour of the stylesheet adoption is asserted here (roadmap note).
- The three examples drop to the two calls and gate the dock mode and `instrument` by build mode (DVPRE-04).
- The surface is frozen behind the presets, and gate 14's consumer compiles exactly the two-call setup (DVPRE-05).
- The exact log identity Phase 122 deferred here (122 CONTEXT `<deferred>`): the preset owns the log, so the stream and the
  diagnostics reading can name the same log, and the model's `ForeignLog` case becomes exact.

Not in this phase: why-not, remedies and their permission (124); pins, export, diff, replay, coverage (125); the matrix,
who-can and its permission, view-as and fault injection (126); `@qadi/cli`, its proxy, the pre-bundled island asset and the
MCP server (127); keyboard journeys on a 5,000-record backlog in development and production builds inside `pnpm check`,
axe on every tab, the large-feed benchmark, the UI review, the website pages (128).

Already settled, cited and not re-decided:
- The diagnostics route (`diagnosticsRoute`, `/__diagnostics`) doubles as the capability probe, and its 200/403 behaviour
  is pinned (120 D-16, BEH-QD-914). It is guarded, `GET` only, `private, no-store`, `vary: Cookie`.
- `Redaction` is one closed, branded value; "no redaction" is the explicit `NO_REDACTION`; the preset is what refuses to
  build without a declared one (120 D-05, D-06).
- The stream re-authorizes by default and a revocation is seen through a live `SubjectExtractor` (DVDATA-06, 120).
- `sourceFromStream` fetches through a host `HttpClient`, sends headers per attempt, never puts a token in the URL, and
  ends `Refused { status }` terminally (120 D-17, D-18).
- The island is `@qadi/devtools-ui`, a React renderer in an open shadow root (ADR-QD-242 verdict `react`), with
  `mountDevtools` as the one mount and `QadiDevtools`/`devtoolsMount` as thin wrappers; Phase 123's `url` preset extends
  those components, not second ones (122 D-12, D-32, D-33).
- Styles: one constructed sheet adopted through `adoptedStyleSheets`, a `<style>` fallback carrying `styleNonce`, geometry
  through the CSSOM, no `style` attribute strings (122 D-14, AGENTS.md section 13b).
- No module-scope `let` without a `MODULE_STATE_BUDGET` row; no ambient `console`/`process.env` outside
  `DeveloperSignals.ts` (AGENTS.md section 6).

</domain>

<decisions>
## Implementation Decisions

All decisions below were made autonomously on 2026-12-06 under the owner's standing instruction (see the Mode line).

### Area 1: The server preset (DVPRE-01)

- **D-01 — Home: a new `@qadi/devtools/server` entry point.** `devtoolsServer` composes `@qadi/http`'s `devtoolsRoutes`
  with `@qadi/devtools`' `makeDiagnosticsRead`, so it lives where both are visible. `@qadi/devtools` gains `@qadi/http` as
  an **optional peer** (`workspace:^`, used only by `./server`) and a dev dependency. Edits: `exports` row, the
  `spec/overview.md` "Entry points" table (ADR-QD-099 amendment), gate 13's `ENTRY`, gate 14's import and the installed
  peer, both tsconfig graphs (AGENTS.md section 16). (decided autonomously)
  - Rationale: `@qadi/http` must not learn devtools types (120 D-16), and a preset in the root would drag `@qadi/http` into
    every headless consumer.
  - Rejected: putting it in `@qadi/http` (reverses the package graph); a new `@qadi/devtools-server` package (a third
    package for one function, with the same peer range as `@qadi/devtools`).

- **D-02 — The shape: one options record, a closed deployment union, compile-time refusals.**
  `devtoolsServer(options)` returns `{ layer, routes }` synchronously.
  - `environment: string`, the log's record label (as `makeDecisionLog` takes it); `capacity?: number`;
    `redact: Redaction` (required, no default: `NO_REDACTION` must be written out); `permission: Permission` (required);
    `policy?: Policy`, defaulting to `hasPermission(permission)`; `prefix?`, `cors?`, `reauth?` passed through to
    `devtoolsRoutes`; `services?: Layer` (the host's layer whose wiring the diagnostics reading reports; absent,
    `WiringRead.NotHanded`).
  - `deployment` is a closed discriminant: `{ deployment: "development" } | { deployment: "production";
    allowInProduction: NonEmptyReadonlyArray<DevtoolsRoute> }`. Omitting `redact`, `permission` or `deployment`, or
    declaring `"production"` without `allowInProduction`, is a compile error, pinned by negative pins in a `.tst.ts`
    (each with its positive twin, a `NOT_CALLABLE_PIN_BUDGET` row, AGENTS.md section 6). A union-typed discriminant (a
    host passing a value of type `"development" | "production"`) is refused the same way, because TypeScript checks each
    member.
  - `allowInProduction` names the routes a production server mounts; a route not named is not mounted in production.
    Every mounted route stays guarded by `permission`; this names exposure, it never relaxes the guard.
  - Flagged for the owner (see `<specifics>`): `deployment` is a sixth required field beside the success criterion's five.
  - Rejected: `allowInProduction: true` (names nothing, research PITFALLS C3 asks for "names what is exposed"); a
    `deployment` defaulting to development (a forgotten line exposes); reusing `environment` for the deployment (it is the
    record label every record already carries).

- **D-03 — The refusal happens when the preset is called, before any layer exists.** For an untyped or `any`-typed
  caller, `devtoolsServer` validates at the call and throws an `Error` naming the field: a missing or non-branded
  `redact`, a missing `permission`, an unknown `deployment`, `"production"` without a non-empty `allowInProduction`, a
  route name outside `DevtoolsRoute`, a `capacity` that is not an integer in its bound. This is the house precedent for a
  construction refusal (`makeDecisionLog`, `decisionStreamRoute`, ADR-QD-191) and it is earlier than layer build, so a
  server that builds layers lazily per request (a Next route handler) still fails at module load, never at first request.
  (decided autonomously)
  - Rejected: a typed failure in the `Layer`'s error channel (it surfaces at layer build, which is per request in some
    hosts); a runtime default for any of the three.

- **D-04 — The preset owns one log, one collector and the diagnostics read, shared by `layer` and `routes`, held by the
  returned value and never by a global.** The log (`makeDecisionLog({ environment, capacity, redaction: redact })`) and the
  port-call collector (`collectPortCalls`) are each made once per `devtoolsServer` call behind a cached effect
  (`Effect.cached`), so whichever runtime builds `layer` (the `DecisionSink` plus the collector's tracer) and `routes`
  (`devtoolsRoutes` with `diagnostics: makeDiagnosticsRead(...)` always mounted, because the probe needs it) gets the same
  instances. Process-wide uniqueness across bundler module graphs stays the host's: the host pins the one returned value
  (the Next example's `processGlobal.ts` pins it instead of a log). `routes` keeps `SubjectExtractor` in its requirements,
  so the extractor the re-authorizing stream needs is a compile-time requirement, as research SUMMARY asked.
  `capacity` gets an upper bound as well as the log's lower one (research PITFALLS m3: a preset must not expose an
  unbounded input); the bound's value is the planner's, stated with its reason. (decided autonomously)
  - Rejected: the preset pinning the log on `globalThis` (the global registry this phase forbids); the host still calling
    `makeDecisionLog` (then the preset does not own the log, DVPRE-01).

- **D-05 — Exact log identity: the diagnostics reading carries the log's `environment` and `epoch`.** The preset knows the
  log it serves, so `DiagnosticsWire` gains two additive keys, the environment label and the log's epoch (the same epoch the
  stream's `<epoch>.<seq>` cursors carry). The model's `ForeignLog` explanation compares the two when both are present and
  stays as 122 left it when either is absent; 122-04's placeholder environment names (`IN_PROCESS_ENVIRONMENT`,
  `ELSEWHERE_ENVIRONMENT`) give way to the real name when the wire carries it. Decoded through the existing
  `untrustedDecoder` seam, so `UNTRUSTED_DECODE_BUDGET` is unchanged. (decided autonomously)
  - Rejected: an epoch in a new stream hello frame (a wire change to core's stream for a fact the diagnostics reading can
    carry); leaving the heuristic (122 deferred exactly this to 123).

- **D-06 — The devtools permission model is one permission per capability, and later capabilities add their own field.**
  `permission` guards the read capability: the stream, the backlog, the registry and the diagnostics reading (the probe).
  Phases 124 and 126 add their own required-or-absent fields (remedies, who-can) whose routes mount only when given, each
  behind its own permission; this phase writes that rule into the preset's ADR so 124 extends it in one direction.
  (decided autonomously)
  - Rejected: a `permissions: Record<…>` bag now (a widening for fields that do not exist yet).

### Area 2: The client preset (DVPRE-02)

- **D-07 — `url` is the preset, on the one mount.** `MountDevtoolsOptions` gains `url?: string` (the devtools prefix's base,
  for example `"/api"`; the preset appends `devtoolsPath(route)` itself, so a client and a route cannot drift, ARCH-66) and
  `headers?: Effect<Headers.Input>` (as `sourceFromStream` takes it). Given `url`, the mount builds
  `sourceFromStream({ url: url + devtoolsPath("decisions"), httpClient: FetchHttpClient.layer, headers })`, polls
  `url + devtoolsPath("diagnostics")` for the remote reading (decoded with `decodeDiagnostics`, fed to the model's `reading`),
  and merges the stream with the optional in-process `source` (`mergeSources`). `FetchHttpClient` and `HttpClient` are the
  Effect-native modules used; credentials stay the host's `FetchHttpClient.RequestInit`. `QadiDevtools` and `devtoolsMount`
  forward the same options. (decided autonomously)
  - Rejected: a separate `QadiDevtoolsPreset` component (122 D-32 says the preset extends this component); taking full
    stream and diagnostics URLs (two strings that can disagree on prefix).

- **D-08 — The options shape is reshaped around the preset (Breaking).** The mount's options keep what only the host can
  know and lose what the preset now owns:
  - kept: `url`, `headers`, `source` (in-process, merged), `subjectKey`, `catalogue`, `gates`, `questions`,
    `questionsIntervalMillis`, `diagnostics` (the in-process sample), `ports`, `onInvalidate`, `capacity`, `shell`;
  - removed: `unknownParents` (the preset resolves the role graph from `catalogue.roles` with `resolveRoleGraph` and shows
    the dropped parents itself) and `reading` (the remote reading is the preset's, from `url`).
  The planner states the final field list and the surface diff in the preset ADR before the first edit, as 122 D-10 did.
  (decided autonomously)
  - Rejected: keeping `DockModelInputs` spread into the options (the surface would not be frozen behind the preset; the
    model stays public for a host that builds it itself).

- **D-09 — The subject-keyed rebuild tears the dock down, not just the source.** `subjectKey?: string` is an opaque key; a
  change of it closes the model's scope (every held record, the ring and the inspector's selection go), re-probes (D-11) and
  builds a fresh source and model. A record seen under one subject is never shown under the next, which matters on a shared
  machine. In React, `QadiDevtools` derives the key from the provider's subject (`useSubject`) and the host writes nothing;
  `mountDevtools` and `devtoolsMount` take it as an option or arg, forwarded by `configure`/`changes`. (decided
  autonomously)
  - Rejected: rebuilding only the source (the previous subject's rows stay on screen, threat T-123-07); keying on the
    whole subject object (identity churn reopens the stream every render, the defect the Next example documents).

- **D-10 — `QadiDevtools` reads the provider itself, so the React host writes one element.** Inside a `QadiProvider` it
  takes `gates`, `questions`, `onInvalidate`, `diagnostics.layer` and the subject key from the provider (what
  `useDevtoolsFeed` returns today); explicit props win. Outside a provider it works on its props alone. This needs
  `@qadi/react` to export a non-throwing read of its feed (name at the planner's discretion) and `@qadi/devtools-ui` to
  declare `@qadi/react` an optional peer used only by `./react`; the `devtools-ui-imports` rule's `react/` row gains
  `@qadi/react`. `@qadi/devtools` stays free of `@qadi/react` (ADR-QD-053's structural rule holds for the model package).
  The Effect UI wrapper derives `questions` from the gate registry and a catalog as the example's `questionsOf` does today,
  so that logic moves into the preset. Flagged for the owner (see `<specifics>`): a new peer edge and a new `@qadi/react`
  export. (decided autonomously)
  - Rejected: `<QadiDevtools url {...useDevtoolsFeed({})} />` as the documented setup (a second call, against "alone");
    `@qadi/react` depending on `@qadi/devtools-ui` (a production binding depending on a dev tool, rejected in 122 D-06).

### Area 3: Production loading (DVPRE-03)

- **D-11 — Production is chosen by a package `imports` condition that fails closed.** `@qadi/devtools-ui` gains an
  `imports` entry (`#mount`, effect's own `#ui/dev` precedent in `node_modules/effect/package.json`) that resolves to the
  **eager** mount under the `development` condition and to the **on-demand** mount under `default`. All three entry points
  (`.`, `./react`, `./effect-ui`) import the mount through it, so one switch covers every host. The inversion of effect's
  precedent is deliberate: a production build, Node without flags, a test runner and any unknown toolchain all get the
  on-demand mount; only a toolchain that says `development` (Vite dev, `next dev`, webpack development mode) gets the eager
  one. The `bun` condition keeps pointing at `src`. Gate 14 resolves the packed package under both conditions. Flagged for
  the owner (see `<specifics>`): it changes what existing tests and gate 14 see by default. (decided autonomously)
  - Rejected: a `production` condition for the on-demand module with the eager one as default (an unconditioned consumer
    gets the dock eagerly, which is the accident this phase exists to prevent); a host flag on the mount (library source
    cannot read the build mode, AGENTS.md section 6, and a flag defaults to whatever the author thought, PITFALLS C3).

- **D-12 — The on-demand mount: a chord, a probe, then a literal `import()`.** Before activation it renders nothing and
  holds only the toggle-chord listener (the shell's `ToggleKey` matching, by `event.code`, capture phase) and a handle whose
  `configure` and `unmount` work as before. On the chord (or `handle.open()`, a new handle member, so a host can offer its
  own button):
  1. One probe at a time: `GET url + devtoolsPath("diagnostics")` through `HttpClient` with the host's `headers`,
     `cache: "no-store"`, redirects not followed.
  2. Only an exact `200` whose body decodes through `decodeDiagnostics` counts. Any other status, a redirect, a network
     failure or an undecodable body is a refusal, and the chunk is not requested.
  3. On 200, `Effect.tryPromise(() => import("./dock/…"))` with a **string-literal specifier**, then the eager mount runs
     inside the same scope, opened.
  4. Without `url` there is nothing to ask, so the on-demand mount never loads the dock.
  The outcome is a closed union reported to an optional `onLoad` callback (`Loaded | Refused { status } | Failed`;
  names the planner's), because a refusal must not be silent to the host while staying invisible to the viewer. A 200 is
  never cached across a `subjectKey` change (D-09). (decided autonomously)
  - Rejected: probing at page load (every visitor pays a request for a tool almost none of them may open); a visible
    launcher before the probe (dock code before authorization); a variable `import()` specifier (it defeats chunking
    silently, PITFALLS C3).

- **D-13 — Nothing global, checked twice.** The on-demand and eager mounts keep their state in closures and the existing
  module-scope `const WeakMap` (122 D-12); no property is written to `globalThis`, `window` or `self`, no `Symbol.for` key,
  no hook object. A new house-style rule refuses a write to a global object in `packages/*/src` (an assignment,
  `Object.defineProperty`, `Reflect.set` or `Object.assign` whose target is `globalThis`, `window`, `self` or `document`'s
  default view), read from the syntax tree with planted violations on every run, as `devtools-ui-renderer` does. The
  e2e (D-15) diffs the page's own global property names and symbols before and after the probe on a production build.
  (decided autonomously)
  - Rejected: the e2e alone (it sees only the example pages); a budget instead of a rule (there is no legitimate write to
    budget).

- **D-14 — A sentinel proves the dock is not in the initial bundle, at three levels.** The dock renderer's module holds
  one unique string that minification keeps (written to the DOM it renders, so it cannot be dropped as dead code; the text
  is the planner's).
  - Packed artifact (gate 14): the static import closure of each entry point's `default`-condition file holds no sentinel,
    and exactly one dynamically imported file does.
  - Build output (each Vite example: plain page, Effect UI newsroom): a script reads the Vite manifest and fails when the
    entry's static chunks hold the sentinel.
  - Network (each example's production e2e): no script response before the probe's 200 contains the sentinel; after a 403
    none ever does.
  (decided autonomously)
  - Rejected: a grep of the whole `dist` directory (the lazily loaded chunk is in it on purpose).

- **D-15 — The CSP assertion lives in the plain page's production e2e, in Chromium, and was measured first.** The page
  gains a preview-server probe route (a middleware answering `/__diagnostics` 200 or 403 by a cookie the spec sets) so the
  production build exercises on-demand loading under its strict policy. Specs:
  1. Under `style-src 'self'; script-src 'self'`: chord, 200, the lazily loaded chunk renders the dock and the lens overlay
     styled, with zero `securitypolicyviolation` events and zero console errors; after a 403, no chunk request and no
     violation.
  2. Under a per-response nonce policy (`style-src 'nonce-…'; script-src 'self'`) with `adoptedStyleSheets` removed by an
     init script and `shell.styleNonce` passed: the `<style>` fallback applies, zero violations.
  3. The same removal under `style-src 'self'` with no nonce: one `style-src-elem` violation and an unstyled dock. This pins
     the documented limit (a root without `adoptedStyleSheets` under a strict policy needs a nonce) as a tested fact.
  4. The existing 122 specs (isolation, keyboard, axe, host modal) open the dock through the probe.
  The three-engine measurement in `123-THREAT-MODEL.md` goes into the preset ADR. Phase 128 re-asserts in its development and
  production journeys. (decided autonomously)
  - Rejected: Chromium, Firefox and WebKit projects in the gate (all three behaved identically in the measurement, and the
    cost is two more browser installs in `pnpm check`); a unit test only (happy-dom has no CSP).

### Area 4: Examples, the frozen surface and gate 14 (DVPRE-04, DVPRE-05)

- **D-16 — Each example shows the two calls and gates by build mode in its own code.**
  - Server: `devtoolsServer({ environment, deployment, redact, permission, … })`, with `deployment` read from the host's
    own build mode (`process.env.NODE_ENV` in the Next host, a `Config` value in the Effect UI server, which examples may
    read; AGENTS.md section 6 binds `packages/*/src` only). In production each example names the routes its production
    e2e needs in `allowInProduction`.
  - Client: `<QadiDevtools url="/api" />` (Next), `devtoolsMount({ url, gates, subjectKey })` (Effect UI),
    `mountDevtools(host, { url?, source })` (plain page). The Next example's `Dock.tsx`, `DockMount.tsx` and the hand-written
    source, role-graph and subject-memo code go; `processGlobal.ts` pins the preset's value instead of a log.
  - `instrument` (React) and the gate registry handed to `decisionLayer({ gates })` (Effect UI) are on in development only.
  - `examples/http-advanced` keeps its per-route constructors (the documented escape for a host that guards routes
    differently) and gains a comment pointing at the preset.
  Examples gating is convenience; the data route and the `imports` condition are the controls (roadmap note).
  (decided autonomously)
  - Rejected: removing the dock from production example builds entirely (the production e2e must exercise on-demand
    loading).

- **D-17 — "Frozen" means pinned, labelled and diffed.** The presets (`devtoolsServer` and its options and result types,
  `mountDevtools`, `QadiDevtools`, `devtoolsMount`, `MountDevtoolsOptions`, `DevtoolsHandle`, the load outcome) are the
  stable surface: each option and result type gets an exact-shape type pin in its package's `surface.tst.ts`, so any
  change fails a type test and is a reviewed edit. `spec/overview.md` and each README state the stability split: the
  presets stable, the feeds, the model and the per-route constructors public but advanced. `node scripts/surface-diff.mjs
  snapshot` is taken before the first edit and the last plan's compare equals the list the preset ADR pre-states.
  (decided autonomously)
  - Rejected: hiding the advanced names (Phase 121 made the model public on purpose, ADR-QD-241); a new gate for stability
    (the type pins and gate 13 already fail on drift).

- **D-18 — Gate 14's consumer compiles exactly the two-call setup.** The consumer gains one server file
  (`devtoolsServer({...})`, its `layer` and `routes` composed into an `HttpRouter` serve) and one client file of each host
  kind (`<QadiDevtools url="/api" />`, `mountDevtools(el, { url: "/api" })`, `devtoolsMount({ url: "/api" })`), each using
  no other devtools name; `@ts-expect-error` lines prove the omitted `redact`, the omitted `permission` and production
  without `allowInProduction` do not compile. It runs the on-demand mount under happy-dom against a stub fetch (403: no
  dynamic import; 200 with a decodable body: one), keeps the existing eager mount probe under `--conditions=development`,
  checks the sentinel closure (D-14), and probes every new public name, not a sample (research PITFALLS).
  (decided autonomously)
  - Rejected: compiling only (the on-demand path is runtime behaviour gate 14 can reach cheaply).

- **D-19 — Plan order.**
  1. Spec first: reserve ids; the preset ADR (server and client shape, the `imports` condition and its inversion of effect's
     precedent, the permission-per-capability rule, the CSP measurement, the pre-stated surface diff); DVPRE wording kept.
     Surface snapshot. No `src` edit.
  2. Server: `@qadi/devtools/server`, `devtoolsServer`, the diagnostics wire's identity keys and the exact `ForeignLog`
     (D-01..D-06), with type pins.
  3. Client preset on the eager mount: `url`, `headers`, `subjectKey`, the role graph, the reshaped options, the React
     provider read and the Effect UI questions (D-07..D-10).
  4. The `imports` switch, the on-demand mount, the probe and `onLoad`, the global-write rule (D-11..D-13).
  5. Gate 14 (D-14, D-18), then the examples one per plan (D-15, D-16), the plain page first because it hosts the CSP specs.
  6. Records last: BEH/INV/CCR, traceability, `spec/overview.md`, `spec/devtools-spec/` claims (gate 12), AGENTS.md
     (sections 9, 13, 13b, 16), READMEs, changesets with upgrade notes (Breaking: `MountDevtoolsOptions`, `unknownParents`
     and `reading` removed, the default condition is on-demand), the surface compare, a re-verify of Phases 120 to 122 for
     every file this phase touches, and `pnpm check:pr` green.
  (decided autonomously)

### Claude's Discretion
- Names: the load outcome union and its callback, the non-throwing `@qadi/react` feed read, the sentinel text, the
  `#mount` import name, the `services` option name.
- The capacity upper bound's value (D-04), with its reason.
- How the plain page's preview server mints a per-response nonce (Vite's `html.cspNonce` or a preview middleware).
- Whether `handle.open()` also closes (a toggle) or only opens.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `packages/http/src/DevtoolsRoutes.ts` `devtoolsRoutes(permission, policy, log, { prefix, reauth, diagnostics, cors })`:
  the routes the preset mounts, unchanged.
- `packages/http/src/DiagnosticsRoute.ts`: the probe, guarded, `private, no-store`, `vary: Cookie`; its header comment
  already names Phase 123's probe.
- `packages/http/src/DevtoolsRouteAddress.ts` `devtoolsPath`, `DevtoolsRoute` (`decisions | backlog | permissions |
  diagnostics`): the closed union `allowInProduction` names.
- `packages/core/src/DecisionLog.ts` `makeDecisionLog({ environment, capacity, redaction })` (throws for a bad capacity);
  `packages/core/src/Redaction.ts` `Redaction` (branded), `NO_REDACTION`; `Policy.ts` `hasPermission`.
- `packages/devtools/src/model/DiagnosticsWire.ts` `makeDiagnosticsRead`, `decodeDiagnostics`, `DiagnosticsWire` (strict
  decode through `untrustedDecoder`); `StreamSource.ts` `sourceFromStream`; `Source.ts` `mergeSources`; `PortCalls.ts`
  `collectPortCalls`; `Explanation.ts` `ForeignLog`.
- `packages/devtools-ui/src/Mount.ts` `mountIsland` (the eager mount, a module-scope `WeakMap` of mounted elements);
  `MountDevtools.ts`; `Options.ts` `validateMountOptions`, `DEFAULT_SHELL`; `ToggleKey.ts`; `styles/Stylesheet.ts`
  `adoptIslandStyles` (adopted sheet, `<style>` fallback with nonce); `react/QadiDevtools.tsx`;
  `effect-ui/DevtoolsMount.ts`.
- `packages/react/src/DevtoolsFeed.ts` `useDevtoolsFeed`, `runtimeLayer`: what `QadiDevtools` will read from the provider.
- `examples/effect-ui-newsroom/src/client/devtools.ts` `questionsOf`: the gate-registry-to-questions derivation that moves
  into the Effect UI preset.
- `examples/nextjs-newsroom/src/client/Dock.tsx`: the hand-written source, role graph and subject memo the preset replaces.
- `examples/plain-page/e2e/csp-and-modal.spec.ts`: the policy watcher (`securitypolicyviolation` from an init script) and the
  "the policy bites" control to reuse.

### Established Patterns
- Construction refusals throw an `Error` naming the field at the call (ADR-QD-191, `makeDecisionLog`,
  `decisionStreamRoute`, `validateMountOptions`).
- Closed literal unions checked by a `Record<Union, true>` table, so a new member is a compile error (`Options.ts`).
- Conditional module resolution through a package `imports` entry: effect's `#ui/dev` (`production` / `default`).
- Every new public name: named-barrel line, `spec/overview.md` row, `surface.test.ts` value line, packed gate-14 probe
  (AGENTS.md section 9, research PITFALLS).
- House-style rules read the syntax tree and plant their own violations on every run (`devtools-ui-renderer`,
  `devtools-ui-imports`).

### Integration Points
- `packages/devtools/package.json` (`exports` `./server`, optional peer `@qadi/http`), `packages/devtools-ui/package.json`
  (`imports` `#mount`, optional peer `@qadi/react`), `tsconfig.build.json`, `tsconfig.json`.
- `scripts/check-api-surface.mjs` (gate 13 `ENTRY`), `scripts/check-package-install.mjs` (gate 14 consumer, conditions,
  sentinel closure), `scripts/check-house-style.mjs` (global-write rule, `devtools-ui-imports` row, pin budget rows).
- `spec/overview.md` (entry points, stability), `spec/devtools-spec/` (gate 12 claims), `spec/behaviors/` (a presets
  behaviour document), AGENTS.md sections 9, 13, 13b, 16.

</code_context>

<specifics>
## Specific Ideas

- Two calls, literally: `devtoolsServer({ environment: "Server", deployment, redact, permission })` on the server and
  `<QadiDevtools url="/api" />` in the browser. Gate 14 compiles exactly that.
- The CSP behaviour was measured on 2026-12-06 (throwaway page, three engines) and is recorded in `123-THREAT-MODEL.md`
  section 5: an adopted constructed sheet applies under `style-src 'self'`, `'nonce-…'`, `'none'` and `default-src 'self'`
  with no violation; a `<style>` applies only with a matching nonce; CSSOM writes always apply; a `style` attribute string
  is always refused.
- Port 3211 belongs to the owner's ssh tunnel on this host and the Next example's e2e is configured on it. Never kill it.
  As in 122-26, run the Next specs from throwaway copies on another port (3299) and never commit the copies; the plain page
  stays on 3231 and the Effect UI example on 3221.

**Flagged for the owner (decided here as the default, not approved by this file):**
1. **D-02, a sixth required option.** `deployment` is required beside the success criterion's
   `{ environment, capacity, redact, permission, policy }`. Recommended: keep it required, with no default.
2. **D-11, the default condition is on-demand.** This inverts effect's own `#ui/dev` precedent and changes existing
   expectations: the plain page's 122 specs (pill visible at load on a production build) and gate 14's `mountDevtools`
   probe under happy-dom (pill read immediately) would no longer hold as written. Under the standing rule a changed test
   expectation needs the owner first. Recommended: approve; the specs open the dock through the probe and gate 14 keeps
   its eager probe under `--conditions=development`.
3. **D-10, a new dependency edge and a new public export.** `@qadi/devtools-ui` takes `@qadi/react` as an optional peer and
   `@qadi/react` exports a non-throwing feed read. Recommended: approve; the alternative is a second call in every React
   host.

**Resolution (2026-12-07, by the orchestrator, recorded before planning):**
- Item 2 (D-11) is **owner-approved** (AskUserQuestion, "Approve the change"): the plain page's production specs open the
  dock through the probe, and gate 14 keeps its eager probe under `--conditions=development` beside new 200/403
  on-demand checks. Only expectations this change makes false may change; each is recorded as owner-approved.
- Items 1 (D-02) and 3 (D-10) are **decided autonomously** as recommended: they are API design choices, not changes to an
  existing test expectation, and the owner's standing rule (prefer complete; breaking changes OK) covers them.

</specifics>

<deferred>
## Deferred Ideas

- The remedies permission and why-not routes (124); the who-can permission and route (126). D-06 fixes the shape they
  extend.
- View-as and fault injection, development only, with no server route (126).
- `qadi devtools <url>`, its credentialed proxy and the pre-bundled island asset (127); the CLI reuses the probe rule.
- Keyboard journeys on a 5,000-record backlog in development and production builds inside `pnpm check`, a Next development
  project, axe on every tab, the CSP re-assertion in those journeys, a WebKit or Firefox project if 128 wants one (128).
- The website pages for the presets (128); this phase updates READMEs and `spec/` only.
- A CSP for the Next and Effect UI examples (not requested; the plain page is the strict-policy host).

</deferred>
</content>
</invoke>
