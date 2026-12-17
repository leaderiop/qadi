# ADR-QD-245 — Devtools in two calls: a server preset, a client preset and on-demand production loading

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-245                                                       |
> | Revision       | 1.7                                                                |
> | Effective Date | 2026-12-07                                                         |
> | Status         | Accepted — amends ADR-QD-099, ADR-QD-236, ADR-QD-237, ADR-QD-242, ADR-QD-053; amended 2026-12-07 (ADR-QD-246: the `remedies` option and route); amended 2026-12-08 (ADR-QD-247: the `testExport` option); amended 2026-12-09 (ADR-QD-248: the `whoCan` option and route); amended 2026-12-10 (ADR-QD-248: the `subjects` option, the seventeenth); amended 2026-12-10 (ADR-QD-248: the provided feed's `sandbox` seam) |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.7 (2026-12-15): Note: the presets as built, the whyNot option and route (seven routes) and the upstreams option (eighteen options) (CCR-QD-622)<br>1.6 (2026-12-10): Note: amended by ADR-QD-248, ProvidedDevtoolsFeed's development-only sandbox seam (CCR-QD-565)<br>1.5 (2026-12-10): Note: amended by ADR-QD-248, the subjects option, the seventeenth (CCR-QD-568)<br>1.4 (2026-12-09): Note: amended by ADR-QD-248, the whoCan option and route (CCR-QD-568)<br>1.3 (2026-12-08): Note: amended by ADR-QD-247, the testExport mount option, the sixteenth (CCR-QD-561)<br>1.2 (2026-12-07): Note: amended by ADR-QD-246, the remedies option and route (CCR-QD-557)<br>1.1 (2026-12-07): Surface: the pre-stated surface diff in compare form (CCR-QD-551)<br>1.0 (2026-12-07): accepted, with the server and client presets, the `#mount` condition, on-demand loading and the measured CSP table (CCR-QD-551) |

---

## Context

A team that adopts devtools today writes the same wiring by hand in every host: it makes the decision log, collects port calls,
mounts four route constructors with one guard, builds a stream source, resolves a role graph, polls the diagnostics route, keys the
dock by subject and decides whether the dock may ship in a production build. The three examples each wrote a different version of
it, and the Next example's `Dock.tsx` is 80 lines of it. Two failures follow from that shape (DVPRE-01 to DVPRE-05).

- **A forgotten line exposes.** A production server that mounted the routes because its author did not say it was production, or
  wrote no redaction, serves every decision of the process. A production bundle that mounts the dock eagerly ships dock code to
  every visitor, who then asks the server for data it will refuse.
- **A hand-written client drifts.** A client and a route that each spell the path, a subject change that reuses the previous
  subject's rows, a role graph whose dropped parents the dock never shows.

The threat model for the phase (`T-123-01` to `T-123-12`, recorded in the phase directory) names the assets: the decision log and
stream, the diagnostics reading, the dock's in-memory state, the devtools session and the dock chunk. The chunk is code only and is
public once deployed; everything the dock shows comes through a guarded route. So the design is two calls, one on the server and one
in the browser, each of which refuses what a hand-written setup would forget, and a production client that fetches no dock code
until the server has said the viewer may have it.

## Decision

**Devtools is two calls: `devtoolsServer(options)` on the server and a client preset (`mountDevtools(element, { url })`,
`<QadiDevtools url=… />`, `devtoolsMount({ url })`) in the browser. The server refuses to build without `redact`, `permission` and
`deployment`, and refuses production without a named `allowInProduction`. The client loads the dock on demand in every build but
`development`, after the diagnostics probe answers 200.** Twelve points follow, each with the decision it comes from and what it
rejects.

### a. The server preset (the home and shape)

`devtoolsServer(options)` lives at a new entry point, `@qadi/devtools/server`, because it composes `@qadi/http`'s per-route
constructors with `@qadi/devtools`' `makeDiagnosticsRead`, so it must live where both are visible. `@qadi/http` is an **optional
peer** of `@qadi/devtools` (`workspace:^`, used only by `./server`) and a dev dependency, so no headless consumer's graph holds it.

The options are one record:

| Field | Type and rule |
| ----- | ------------- |
| `environment` | `string`, the log's record label, as `makeDecisionLog` takes it |
| `capacity?` | an integer from 1 to 10,000 (see the bound below) |
| `redact` | `Redaction`, required, no default: `NO_REDACTION` must be written out |
| `permission` | `Permission`, required |
| `policy?` | `Policy`, default `hasPermission(permission)` |
| `prefix?`, `cors?`, `reauth?` | passed through to the route constructors |
| `services?` | the host's layer whose wiring the diagnostics reading reports; absent, the wiring read is `NotHanded` |
| `deployment` | a closed discriminant, below |

`deployment` is a closed union, `DevtoolsDeployment`: development, `{ deployment: "development"; allowInProduction?: never }`, or
production, `{ deployment: "production"; allowInProduction: NonEmptyReadonlyArray<DevtoolsRoute> }`. The development member types
`allowInProduction` as `never`, so a union-typed discriminant (a host passing a value of type `"development" | "production"`)
fails both members, because TypeScript checks each. Omitting `redact`, `permission` or `deployment`, or declaring `"production"`
without `allowInProduction`, is a compile error, pinned by negative type pins each with a positive twin. `deployment` is a sixth
required field beside the five a reader might expect; it is required and has no default, because a default of development is the
forgotten line this decision exists to refuse, and reusing `environment` for it would overload the label every record carries.

`allowInProduction` names the routes a production server mounts (`decisions`, `backlog`, `permissions`, `diagnostics`); a route not
named is not mounted in production. Every mounted route stays guarded by `permission`: the list names exposure and never relaxes
the guard. Development mounts all four.

The result is `DevtoolsServer`, `{ layer, routes, ingest }`, returned synchronously. `layer` carries the `DecisionSink` and the
port-call collector's tracer; `routes` is the guarded routes and keeps `SubjectExtractor` in its requirements, so the extractor
the re-authorizing stream needs is a compile-time requirement. `ingest` is the served log's own, so a host that aggregates another
runtime's records feeds the one log without holding it. The preset owns one log (`makeDecisionLog` with `redaction: redact`), one
`collectPortCalls` and the diagnostics read, always built because the client probe needs it. Each is made once per `devtoolsServer`
call and memoised with `Effect.cached`, obtained once at the call: the outer effect only allocates the memo and reads no clock, so
that is safe at module scope. Whichever runtime builds `layer` or `routes` gets the same instances, and they are held by the
returned value and never by a global. Process-wide uniqueness across bundler module graphs stays the host's: the host pins the one
returned value. The routes are composed from the per-route constructors that `devtoolsRoutes` merges, mounting all four in
development and exactly the named ones in production, with `devtoolsCors` given that same list.

**Refusal happens at the call.** For an untyped or `any`-typed caller, `devtoolsServer` throws an `Error` naming the field,
before any layer exists: a missing or non-branded `redact`, a missing `permission`, an unknown `deployment`, `"production"` without
a non-empty `allowInProduction`, a route name outside `DevtoolsRoute`, a `capacity` that is not an integer in its bound. This is the
house precedent for a construction refusal (`makeDecisionLog`, `decisionStreamRoute`, ADR-QD-191), and it is earlier than layer
build, so a server that builds layers lazily per request (a Next route handler) fails at module load, never at the first request.

**The capacity bound.** The preset enforces an integer from 1 to 10,000 on `capacity`, the upper bound being twice the 5,000-record
backlog the keyboard journeys of the last phase of the milestone load, so one backlog answer and one process's ring stay bounded.
The log's own check stays the lower bound. A preset must not expose an unbounded input.

**One permission per capability.** `permission` guards the read capability: the stream, the backlog, the registry and the
diagnostics reading. Phases that add a capability (remedies, who-can) add their own field, whose routes mount only when given,
each behind its own permission. A `permissions` bag now would be a widening for fields that do not exist yet.

Rejected: `allowInProduction: true`, which names nothing exposed; a `deployment` defaulting to development; putting the preset in
`@qadi/http`, which would make the package that must not learn devtools types depend on them; a new `@qadi/devtools-server`
package for one function with the same peer range; a typed failure in the layer's error channel, which surfaces at layer build,
per request in some hosts; the preset pinning the log on `globalThis`, which the global-write rule of point f forbids.

### b. Exact log identity

`DecisionLog` gains `readonly epoch: number`, the epoch it already reads once when it is made (ADR-QD-012), the same epoch the
stream's `<epoch>.<seq>` cursors carry. `makeDiagnosticsRead` takes the served log's identity, and `DiagnosticsWire` gains two
optional keys, `environment` and `epoch`, **written both or neither**; the strict decode through `untrustedDecoder` is unchanged,
so `UNTRUSTED_DECODE_BUDGET` is unchanged. `DiagnosticsReading` gains `log: { environment, epoch }` when both are present.

The model names the reading taken elsewhere by that environment (else Phase 122's `server`), and keys the `ForeignLog` baseline by
epoch: a reading whose epoch differs from the baseline's is another log, so the baseline is retaken and earlier calls never count.
With either epoch absent, the Phase 122 rule holds unchanged.

**Why the comparison is with the baseline and not the stream.** The stream names its epoch only on record frames, and `ForeignLog`
applies only while no record has arrived, so a comparison against the stream could never fire. The baseline is the earliest reading
of the wait, taken in the same clock the reading names.

Rejected: an epoch in a new stream hello frame, a wire change to core's stream for a fact the diagnostics reading can carry;
leaving the heuristic Phase 122 deferred here.

### c. The client preset and its option list

`url` is the preset, on the one mount. The final `MountDevtoolsOptions`, each field typed from its source:

| Field | Type |
| ----- | ---- |
| `url?` | `string`, the devtools prefix's base (for example `"/api"`); the preset appends `devtoolsPath(route)` itself, so a client and a route cannot drift (ARCH-66) |
| `headers?` | `Effect<Headers.Input>`, as `StreamSourceOptions` takes it, sent per attempt, never in the URL |
| `credentials?` | `RequestCredentials`, for the stream, the poll and the probe alike; `"include"` is how a session cookie crosses origins (the server's `cors` then needs `credentials: true`) |
| `source?` | `DockModelInputs["source"]`, an in-process source merged with the stream (`mergeSources`) |
| `subjectKey?` | `string`, an opaque key; a change tears the dock down (point e) |
| `catalogue?` | `Catalogue`, as `DockModelInputs`; its `roles` give the role graph |
| `gates?` | `GateRegistry`, as `DockModelInputs` |
| `questions?` and `questionsIntervalMillis?` | as `DockModelInputs` |
| `diagnostics?` | `DiagnosticsOptions`, the in-process sample, as `DockModelInputs` |
| `ports?` | as `DockModelInputs` |
| `onInvalidate?` | `() => void` |
| `capacity?` | `number`, as `DockModelInputs` |
| `shell?` | `ShellOptions` |
| `onLoad?` | `(outcome: DevtoolsLoad) => void`, point e |

Removed: `unknownParents`, which the mount derives (it resolves the role graph from `catalogue.roles` with `resolveRoleGraph` and
shows the dropped parents itself), and `reading`, which is the preset's (the remote reading, from `url`). `DockModelInputs` stays
public for a host that builds the model itself; it is no longer spread into the mount's options, so the frozen surface is the
preset's.

Given `url`, the mount builds `sourceFromStream({ url: url + devtoolsPath("decisions"), httpClient: FetchHttpClient.layer, headers })`,
reads `url + devtoolsPath("diagnostics")` for the remote reading through `fetchDiagnostics` (a new `@qadi/devtools` value over the
same `HttpClient` shape as `sourceFromStream`, taking `FetchDiagnosticsOptions` and answering `RemoteDiagnostics`, a closed union
of a decoded reading, a refusal with its status and a failure), and merges the stream with the optional in-process `source`.
`FetchHttpClient` and `HttpClient` are the Effect-native modules used. Credentials are the `credentials` option, passed to `sourceFromStream`
and `fetchDiagnostics` alike, which lay it over any `FetchHttpClient.RequestInit` in scope instead of replacing that service (the mount runs
its effects with no host context, so a host's own `RequestInit` could not have reached them, and replacing it would have dropped one that
could); a token in `headers` needs no option. Review fix WR-04 (CCR-QD-555): this paragraph first said credentials stayed the host's
`RequestInit`, which no preset user could provide and which the diagnostics read overwrote.

`DevtoolsHandle` is `configure`, `open` and `unmount`. `QadiDevtoolsProps` is `MountDevtoolsOptions`; inside a `QadiProvider`
`QadiDevtools` reads `useProvidedDevtoolsFeed()`, a new non-throwing read of `@qadi/react`'s feed that answers `undefined` outside a
provider (type `ProvidedDevtoolsFeed`), taking `gates`, `questions`, `onInvalidate`, `diagnostics.layer` and the subject key from it;
explicit props win. `devtoolsMount` takes the same fields as flat args plus `catalog`, and derives `questions` from `gates` and
`catalog`, so the gate-registry-to-questions derivation the Effect UI example wrote moves into the preset.

`@qadi/devtools-ui` gains `@qadi/http` as a dependency (for `devtoolsPath`) and `@qadi/react` as an **optional peer** used only by
`./react`. `@qadi/devtools` stays free of `@qadi/react`. `@qadi/react` must not depend on `@qadi/devtools-ui`: a production binding
depending on a development tool was rejected in ADR-QD-242.

Rejected: a separate `QadiDevtoolsPreset` component, since the preset extends the one component; taking full stream and
diagnostics URLs, two strings that can disagree on prefix; `<QadiDevtools url {...useDevtoolsFeed({})} />` as the documented setup,
a second call.

### d. The `#mount` import condition

`@qadi/devtools-ui` gains an `imports` entry, `#mount`, following effect's own `#ui/dev` precedent in `node_modules/effect/package.json`.
**It resolves to the eager mount under the `development` condition and to the on-demand mount under every other**, `bun` resolving
`src` under the same two rules. All three entry points (`.`, `./react`, `./effect-ui`) import the mount through it, so one switch
covers every host.

**Why it inverts effect's precedent.** Effect resolves `#ui/dev` to the development file by default and to the production file only
under an explicit `production` condition: a toolchain that says nothing gets the checks. Here the unsafe outcome is the eager one,
so the default is the on-demand mount, and only a toolchain that says `development` (Vite dev, `next dev`, webpack in development
mode) gets the eager one. A production build, Node without flags, a test runner that does not set `development` and any unknown toolchain all fail closed; Vite
resolves `development` whenever `NODE_ENV` is not `production`, so a Vitest suite gets the eager mount (corrected by review fix IN-01, CCR-QD-555). A
`production` condition for the on-demand module with the eager one as the default was rejected: an unconditioned consumer would get
the dock eagerly, which is the accident this decision exists to prevent. A flag on the mount was rejected: library source cannot read
the build mode (AGENTS.md section 6), and a flag defaults to whatever its author thought.

A misconfigured toolchain that sets `development` in a production build gets the eager mount. That is documented as the host's duty
and bounded: every byte the dock shows comes through a guarded route, and a production server refuses without `allowInProduction`.

### e. On-demand loading and its outcome

In the on-demand mount, before activation the mount renders nothing and holds only the toggle-chord listener (matched by
`event.code`, capture phase) and a handle. The states are Dormant, Probing, Refused, Loading, Open and Collapsed:

| State | What holds |
| ----- | ---------- |
| Dormant | initial, and after any refusal; nothing drawn, nothing in the tab order |
| Probing | one probe in flight; a second chord or `open()` is ignored |
| Refused | any status but an exact 200, a redirect, a network failure or an undecodable body; back to Dormant at once, not retried until the next activation |
| Loading | after an exact 200 whose body decodes; nothing drawn until the chunk resolves |
| Open | the dock mounted Expanded in the same scope, the eager mount run opened |
| Collapsed | the 122 pill; from here the chord toggles with no further probe |

The probe is one `GET url + devtoolsPath("diagnostics")` through `HttpClient` with the host's `headers`, **`cache: "no-store"` and
`redirect: "manual"`**. Only an exact 200 whose body decodes through `decodeDiagnostics` counts. The load is
`Effect.tryPromise(() => import("./dock/…"))` with a **string-literal specifier**: a variable one defeats chunking silently. Without
`url` there is nothing to ask, so the on-demand mount never loads the dock.

The outcome is a closed union, `DevtoolsLoad`, given to `onLoad`: `Loaded`, `Refused { status }` and `Failed { stage: "probe" |
"chunk" | "options" }`. A network failure, a `headers` effect that died and a chord or `open()` with no `url` are `Failed` at `probe`, a failed chunk import is `Failed` at `chunk`, a model that refuses the options it is handed at load is `Failed` at `options` (its error, which names the field, also goes to the page's handler), and an opaque redirect is
`Refused` with status 0. A refusal is invisible to the viewer and never silent to the host. The library prints nothing. A callback that throws cannot strand the mount: the state is written first and the error is rethrown on a fresh
microtask, so the page's own error handling sees the host's defect.

`open()` only opens and is idempotent: it neither toggles nor closes, so a host button labelled "Open devtools" can never close the
dock. After a load there is one `keydown` listener, never two. Focus lands on the selected tab only if focus is still on the element
that held it when the chord was pressed, or on `body`. No 200 is cached: each activation probes, and a change of `subjectKey` tears
the dock down (closing the model's scope, so every held record, the ring and the inspector's selection go) and probes again. A
record seen under one subject is never shown under the next. Preferences (placement, size, theme) are kept.

Rejected: probing at page load, since every visitor would pay a request for a tool almost none may open; a visible launcher before
the probe, which is dock code before authorization; rebuilding only the source on a subject change, which leaves the previous
subject's rows on screen; keying on the whole subject object, whose identity churn reopens the stream every render.

### f. Nothing global

The on-demand and eager mounts keep their state in closures and the existing module-scope `const WeakMap`. No property is written
to `globalThis`, `window` or `self`, no `Symbol.for` key is minted, and no hook object exists. A house-style rule refuses a write to a
global object in `packages/*/src` (an assignment, `Object.defineProperty`, `Reflect.set` or `Object.assign` whose target is
`globalThis`, `window`, `self` or the document's default view) and a `Symbol.for` key, read from the syntax tree with planted
violations on every run, as `devtools-ui-renderer` does; there is no budget, because there is no legitimate write to budget. Each
example's production e2e diffs the page's own global property names and symbols before and after the probe. The e2e alone was
rejected: it sees only the example pages.

### g. The sentinel

The dock renderer's module holds one unique string that minification keeps, `qadi-dock-renderer` (as the `data-qadi-renderer` attribute), written to the DOM it
renders so it cannot be dropped as dead code. Three levels prove the dock is not in the initial bundle. In the packed artifact
(gate 14, `scripts/check-package-install.mjs`), the static import closure of each entry point's `default`-condition file holds no sentinel and exactly one dynamically
imported file does. In each Vite example's build output, a script reads the Vite manifest and fails when the entry's static chunks
hold the sentinel. On the network, in each example's production e2e, no script response before the probe's 200 contains it, and after
a 403 none ever does. A grep of the whole `dist` directory was rejected: the lazily loaded chunk is in it on purpose.

### h. The measured CSP table

Measured on 2026-12-06 with a throwaway page driven by the repository's Playwright 1.65.0 in Chromium 158.0.8127.18, Firefox 159.0
and WebKit 27.2: each case styles a `<p>` in an open shadow root and reads its computed colour. All three engines gave identical
results and each reported `adoptedStyleSheets` supported.

| Case | `style-src 'self'` | `style-src 'nonce-N'` | `style-src 'none'` | `default-src 'self'` |
| ---- | ------------------ | --------------------- | ------------------ | -------------------- |
| `adoptedStyleSheets` with `replaceSync` | applied | applied | applied | applied |
| `adoptedStyleSheets` with `replace` (async) | applied | applied | applied | applied |
| `<style>` in the shadow root, no nonce | refused | refused | refused | refused |
| `<style>` with `nonce` set as a property | refused | applied | refused | refused |
| `<style>` with `nonce` set as an attribute | refused | applied | refused | refused |
| `element.style.setProperty` (CSSOM) | applied | applied | applied | applied |
| `element.style.cssText` (CSSOM) | applied | applied | applied | applied |
| `setAttribute("style", …)` | refused | refused | refused | refused |

Each refusal fired one violation (`style-src-elem` for an element, `style-src-attr` for the attribute); the adopted sheets and CSSOM
writes fired none. So the island's default path, an adopted constructed sheet plus CSSOM geometry, renders styled under every strict
style policy tried, including `style-src 'none'`. The `<style>` fallback works only with a nonce the policy names, so `styleNonce`
is required wherever the fallback can run under a strict policy. **The stated limit: a root without `adoptedStyleSheets` under a
strict policy needs `styleNonce`.** No current engine needs the fallback, so the plain page's production e2e exercises it by removing
`adoptedStyleSheets` in an init script. That e2e, in Chromium only, holds three cases: the lazily loaded chunk styled under
`style-src 'self'` with zero violations, the fallback styled under a nonce policy, and the fallback refused under `style-src 'self'`
with no nonce as a tested negative control. Three engines in the gate were rejected: they behaved identically, and each costs a
browser install in `pnpm check`. A unit test alone was rejected: happy-dom has no CSP.

### i. Examples are convenience

Each example shows the two calls and reads its own build mode, which examples may and `packages/*/src` may not
(`process.env.NODE_ENV` in the Next host, a `Config` value in the Effect UI server). In production each names the routes its e2e
needs in `allowInProduction`. `instrument` (React) and the gate registry handed to `decisionLayer({ gates })` (Effect UI) are on in
development only. Gating by build mode in an example is convenience: the guarded data route and the `#mount` condition are the
controls.

### j. Frozen means pinned, labelled and diffed

The stable surface is the presets: `devtoolsServer` with its options and result types, `mountDevtools`, `QadiDevtools`,
`devtoolsMount`, `MountDevtoolsOptions`, `DevtoolsHandle` and `DevtoolsLoad`. Each option and result type gets an exact-shape type pin
in its package's `surface.tst.ts`, so any change fails a type test and is a reviewed edit. `spec/overview.md` and each README state
the split: the presets stable; the feeds, the model and the per-route constructors public but advanced. A new gate for stability was
rejected: the type pins and gate 13 (`scripts/check-api-surface.mjs`) already fail on drift. Hiding the advanced names was rejected: Phase 121 made the model public
on purpose.

### k. The consumer of gate 14 (`scripts/check-package-install.mjs`)

The packed-package consumer compiles exactly the two-call setup: one server file (`devtoolsServer({...})`, its `layer` and `routes`
composed into an `HttpRouter` serve) and one client file of each host kind (`<QadiDevtools url="/api" />`,
`mountDevtools(el, { url: "/api" })`, `devtoolsMount({ url: "/api" })`), each using no other devtools name. `@ts-expect-error` lines
prove the omitted `redact`, the omitted `permission` and production without `allowInProduction` do not compile. It runs the
on-demand mount under happy-dom against a stub fetch (403: no dynamic import; a 200 with a decodable body: one), keeps the eager
mount probe under `--conditions=development`, checks the sentinel closure of point g, and probes every new public name, not a sample.
Compiling only was rejected: the on-demand path is runtime behaviour gate 14 (`scripts/check-package-install.mjs`) can reach cheaply.

### l. The surface

The names this phase adds, removes or re-kinds are stated before the first edit, as ADR-QD-242 point 7 did. The added names are
`fetchDiagnostics`, `FetchDiagnosticsOptions` and `RemoteDiagnostics` of `@qadi/devtools`; `devtoolsServer`, `DevtoolsServerOptions`,
`DevtoolsServer` and `DevtoolsDeployment` of the new entry point `@qadi/devtools/server`; `DevtoolsLoad` of `@qadi/devtools-ui`; and
`useProvidedDevtoolsFeed` and `ProvidedDevtoolsFeed` of `@qadi/react`. Nothing is removed and no name changes kind.

**Breaking shape changes**, which the surface comparison cannot see because it tracks names and kinds only, and which the exact-shape
type pins of point j hold: `MountDevtoolsOptions` (gains `url`, `headers`, `subjectKey`, `onLoad`; loses `unknownParents` and
`reading`), `DevtoolsHandle` (gains `open`), `devtoolsMount`'s args (flat, with `catalog`), `DiagnosticsWire` (gains `environment` and
`epoch`), `DiagnosticsReading` (gains `log`) and `DecisionLog` (gains `epoch`). The default condition becomes on-demand. The surface
lines and any name a later plan adds are recorded under "The pre-stated surface diff" below.

## Consequences

**Breaking, with changesets and upgrade notes** (Phase 123's last plans): `MountDevtoolsOptions`, `unknownParents` and `reading`
removed, `DevtoolsHandle.open` added, the default `exports` condition now on-demand, `DecisionLog.epoch` and the diagnostics wire's
two keys added. Nothing is released by this record.

**Amended records.** ADR-QD-099 (a new entry point), ADR-QD-236 (the diagnostics route is the client preset's probe and carries the
log's identity), ADR-QD-237 (the client preset builds the stream source and reads diagnostics through the same client shape),
ADR-QD-242 (the mount resolves through `#mount`, and the wrappers read the provider or derive questions) and ADR-QD-053 (the
`@qadi/devtools-ui` to `@qadi/react` edge). Each gets a dated note naming this record.

## What enforces it

Negative type pins with positive twins and a unit test per refusal for the server; both resolutions of the packed artifact, the
sentinel closure and the on-demand runtime check in gate 14 (`scripts/check-package-install.mjs`); the syntax-tree global-write rule with planted violations; the three
example production e2e specs and the plain page's CSP cases; and the surface comparison, which must equal the lines below.

## The pre-stated surface diff

`node scripts/surface-diff.mjs compare` from the snapshot taken before the phase's first edit (the phase directory's
`123-surface-base.json`, from a fresh `pnpm build`) to a snapshot of the final build must print exactly these lines, with no removal
and no kind change:

```
ADDED @qadi/devtools FetchDiagnosticsOptions (type)
ADDED @qadi/devtools RemoteDiagnostics (type)
ADDED @qadi/devtools fetchDiagnostics (value)
ADDED @qadi/devtools-ui DevtoolsLoad (type)
ADDED @qadi/react ProvidedDevtoolsFeed (type)
ADDED @qadi/react useProvidedDevtoolsFeed (value)
ENTRY @qadi/devtools/server is only in the second snapshot
```

`compare` prints a new entry point as that one `ENTRY` line and does not list the names under it. The names `@qadi/devtools/server`
must export are `devtoolsServer` (value), and `DevtoolsServerOptions`, `DevtoolsServer` and `DevtoolsDeployment` (types); the
exact-shape type pins and the packed-package probe hold them, one name each. In the phase's `123-surface-expected.txt` they are
`#` lines, which the comparison ignores. Any name a later plan adds is recorded in its SUMMARY and joins that file in the same commit.

## Related

[ADR-QD-099](./099-entry-points-are-a-closed-list.md), [ADR-QD-236](./236-the-devtools-routes-reauthorize-by-default-allow-exact-origins-and-serve-diagnostics.md),
[ADR-QD-237](./237-the-devtools-source-is-fetch-based-states-its-connection-and-counts-its-gaps.md),
[ADR-QD-242](./242-the-dock-island-a-renderer-chosen-by-a-pre-registered-spike-in-its-own-package.md),
[ADR-QD-053](./053-a-gate-can-be-found.md).

> **Amended 2026-12-07 by ADR-QD-246 (CCR-QD-557): the `remedies` option and its route.** `devtoolsServer` and `devtoolsRoutes`
> gain `remedies?: { permission; policy? }`, which mounts a fifth guarded route, `remedies` (path segment `__remedies`, `GET`
> only, an exact `204` with `private, no-store` and `vary: Cookie`, inside the same CORS allowlist), behind its own permission
> and absent when the option is. `DevtoolsRoute` gains `"remedies"`, so `allowInProduction` can name it: a production server mounts
> it only then, and naming it without the `remedies` option is refused at the call. The client preset probes it after the
> diagnostics 200, once per activation and per `subjectKey`, and only an exact 204 grants; a revocation takes effect at the next
> activation or subject change. This is the "one permission per capability" rule of point a applied to its first later capability.
> **Breaking** for an exhaustive match over `DevtoolsRoute` and for the exact-shape pins of `DevtoolsServerOptions`.

> **Amended 2026-12-08 by ADR-QD-247 (CCR-QD-561): the `testExport` mount option, the sixteenth.** `MountDevtoolsOptions` gains
> `testExport?: { catalog: TestExportCatalog }`, where `TestExportCatalog` is `{ module, exportName }`: where the host's policy
> catalogue lives, so an exported test imports the live policy by name. The option is the only addition to point c's list, which
> then names sixteen options; Phase 123's fifteen-option pins become sixteen (approved by the owner on 2026-12-08). It decides
> nothing: it is handed to `exportTest`, which emits the module specifier as a `JSON.stringify` literal and refuses an export name
> that is not one identifier. See [ADR-QD-247](./247-policy-work-pins-export-as-a-test-a-diff-witnessed-by-evaluation-impact-replay-and-session-coverage.md).

> **Amended 2026-12-09 by ADR-QD-248 (CCR-QD-568): the `whoCan` option and its route.** `devtoolsServer` and `devtoolsRoutes`
> gain `whoCan?: { permission; policy? }`, which mounts a sixth guarded route, `whoCan` (path segment `__who-can`, `GET` only, an
> exact `204` with `private, no-store` and `vary: Cookie`, inside the same CORS allowlist), behind its own permission and absent
> when the option is. The default policy is the read policy and `hasPermission(whoCan.permission)` together, so neither permission
> alone grants it: who-can lists the subjects a policy admits, an enumeration oracle. `DevtoolsRoute` gains `"whoCan"`, so
> `allowInProduction` can name it: a production server mounts it only then, and naming it without the `whoCan` option is refused at
> the call. No route computes who-can or takes a subject, a policy or a resource; the answer is the dock's, over candidates the dock
> holds. This is the "one permission per capability" rule applied to its second later capability. **Breaking** for an exhaustive
> match over `DevtoolsRoute` and for the exact-shape pins of `DevtoolsServerOptions`.

> **Amended 2026-12-10 by ADR-QD-248 (CCR-QD-568): the `subjects` option, the seventeenth.** `MountDevtoolsOptions`, and
> `devtoolsMount`'s args, gain `subjects?: SubjectDirectory`, the host's list of subjects, typed from `DockModelInputs["subjects"]`.
> The mount passes it to the model's inputs untouched (`modelInputsOf` strips only what is not the model's) and never calls it:
> not at mount, not on a `configure`, not by the page. The dock reads it only when the viewer presses `Load directory subjects`,
> only under the who-can grant and bounded, so a viewer the who-can route refuses never causes a read of real subjects. A
> `subjects` that is not a record with a `list` function is refused by name, as `testExport` is. The options are seventeen, and
> the pins that said sixteen move with them. **Breaking** for a structural copy of the options type. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

> **Amended 2026-12-10 by ADR-QD-248 (CCR-QD-565): the provided feed's sandbox seam.** `ProvidedDevtoolsFeed` gains `sandbox`, the
> React binding's seam for the sandbox (`{ enter, leave, active, yourself, subscribe, reask }`), present only where the package's
> `#sandbox` condition resolves to the live slot (`development`) and absent otherwise, so `QadiDevtools` hands the island a seam only in
> a development build and no mount option carries it. The Effect UI wrapper reads the same seam from `sandboxSeamOf(gates)` of the
> host's gate registry. The seventeen mount options are unchanged. The text above is history and stays as written. See
> [ADR-QD-248](./248-exploring-a-matrix-and-who-can-in-the-sealed-environment-port-faults-as-scripted-doubles-and-a-development-only-sandbox.md).

> **Note (2026-12-15, CCR-QD-622): the presets as built, read against the code.** The notes above stop at six routes and seventeen
> mount options. `devtoolsServer` and `devtoolsRoutes` also take `whyNot?: { permission; policy? }`, which mounts a seventh guarded
> route, `whyNot` (path segment `__why-not`, an exact `204`, behind its own permission and absent when the option is); `DevtoolsRoute`
> holds seven members, `allowInProduction` can name `"whyNot"`, and naming it without the option is refused at the call
> ([ADR-QD-249](./249-beyond-the-browser-a-cli-a-loopback-proxy-and-a-read-only-mcp-server-over-the-same-models.md), BEH-QD-1065). So
> development mounts the four read routes and each optional route its option names, up to seven, and point a's "Development mounts
> all four" and point a's list of four route names are the record's first state. `MountDevtoolsOptions` holds eighteen options:
> `upstreams?`, the labels of the upstreams a CLI-served dock reads (ADR-QD-249), is the eighteenth
> (`packages/devtools-ui/src/Options.ts`; `packages/http/src/DevtoolsRouteAddress.ts`; `packages/devtools/src/server/DevtoolsServer.ts`).
> The text and the notes above are history and stay as written.
