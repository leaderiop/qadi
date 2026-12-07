# Phase 123: Presets and production - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 30 (new or modified, from CONTEXT D-01..D-19 and the threat model)
**Analogs found:** 27 / 30
**Scope note:** line numbers were read on 2026-12-07 at HEAD; re-grep before quoting a range in a plan. No analog path below is a gitignored mirror (all are under `packages/`, `scripts/`, `examples/`, `spec/`).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
| ----------------- | ---- | --------- | -------------- | ----- |
| `packages/devtools/src/server/DevtoolsServer.ts` (new, `./server` entry) | service/preset | request-response (composes routes + layer) | `packages/http/src/DevtoolsRoutes.ts` (`devtoolsRoutes`); `packages/core/src/DecisionLog.ts` `makeDecisionLog` (construction refusal) | role-match |
| `packages/devtools/src/server/index.ts` (new barrel) | barrel | n/a | `packages/devtools/src/react/index.ts`; named-barrel rule, AGENTS.md section 9 | exact |
| `packages/devtools/package.json` (`exports ./server`, optional peer `@qadi/http`) | config | n/a | its own `./react` row + `peerDependenciesMeta.react.optional` | exact |
| `packages/devtools/src/model/DiagnosticsWire.ts` (add `environment`, `epoch` keys) | model/codec | request-response (decode) | itself (`DiagnosticsWire`, `decodeDiagnostics`, `makeDiagnosticsRead` L230) | exact |
| `packages/devtools/src/model/Explanation.ts` (`ForeignLog` exact) | model | transform | itself (L12-19) | exact |
| `packages/devtools/test/server/*.test.ts`, `test/surface.tst.ts` (negative pins) | test | n/a | `packages/devtools/test/surface.tst.ts`, `packages/devtools/test/model/Diagnostics.tst.ts` | exact |
| `packages/devtools-ui/src/Options.ts` (`url`, `headers`, drop `unknownParents`/`reading`, `onLoad`) | model/config | n/a | itself (`validateMountOptions`, `DEFAULT_SHELL`) | exact |
| `packages/devtools-ui/src/Mount.ts` (eager mount, subject-keyed teardown) | service | event-driven | itself (`mountIsland`, module `WeakMap`) | exact |
| `packages/devtools-ui/src/MountOnDemand.ts` (new: chord, probe, literal `import()`) | service | event-driven + request-response | `packages/devtools-ui/src/ToggleKey.ts` (chord listener) + `Mount.ts` (scope, handle) | role-match |
| `packages/devtools-ui/src/MountDevtools.ts` and a new `MountDevtools.ondemand.ts` behind `#mount` | config/wiring | n/a | `MountDevtools.ts` (13 lines); effect `imports` `#ui/dev` | role-match |
| `packages/devtools-ui/package.json` (`imports #mount`, optional peer `@qadi/react`) | config | n/a | `node_modules/effect/package.json` L32-41 | role-match (inverted) |
| `packages/devtools-ui/src/react/QadiDevtools.tsx` | component | event-driven | itself | exact |
| `packages/devtools-ui/src/effect-ui/DevtoolsMount.ts` | component (Mount) | event-driven | itself; `examples/effect-ui-newsroom/src/client/devtools.ts` `questionsOf` | exact |
| `packages/react/src/DevtoolsFeed.ts` (non-throwing feed read) | hook | request-response | `useDevtoolsFeed` in same file | exact |
| `packages/devtools-ui/test/**` (on-demand, subject switch, load outcome) | test | n/a | `packages/devtools-ui/test/Mount.test.ts`, `test/host-kinds/` | exact |
| `packages/devtools-ui/test/surface.tst.ts`, `packages/devtools/test/surface.tst.ts` | test (type pins) | n/a | themselves | exact |
| `scripts/check-house-style.mjs` + `scripts/lib/global-write-scan.mjs` (new rule) | utility/gate | batch | `scripts/lib/renderer-sink-scan.mjs` + the `devtools-ui-renderer` block (L5125-5215) | exact |
| `scripts/check-house-style.mjs` (`devtools-ui-imports` row, pin budget rows) | gate | batch | `DEVTOOLS_UI_ROWS` (L4885-4970) | exact |
| `scripts/check-package-install.mjs` (consumer, conditions, sentinel closure) | gate | batch | its `mountDevtools` happy-dom probe (L761-831) | role-match |
| `scripts/check-api-surface.mjs` (`ENTRY`), `spec/overview.md` Entry points table | gate/doc | n/a | the `@qadi/devtools/react` row (overview L1121-1124) | exact |
| `scripts/check-bundle-sentinel.mjs` (new Vite-manifest check) | utility/gate | batch | `scripts/check-package-install.mjs` style | partial |
| `examples/plain-page/{src/main.ts,vite.config.ts,e2e/*.spec.ts}` | example + e2e | request-response | itself; `csp-and-modal.spec.ts` `watchPolicy` | exact |
| `examples/nextjs-newsroom/src/client/Dock.tsx`, `DockMount.tsx`, `processGlobal.ts` | example | request-response | itself (to be reduced) | exact |
| `examples/effect-ui-newsroom/src/client/devtools.ts`, server file | example | request-response | itself | exact |
| `examples/http-advanced` (comment only) | example | n/a | itself | exact |
| `spec/behaviors/*` (new presets doc), ADR, `spec/devtools-spec/` claims, READMEs, changesets, AGENTS.md sections 9/13/13b/16 | doc | n/a | latest Phase 122 records | role-match |

## Pattern Assignments

### `packages/devtools/src/server/DevtoolsServer.ts` (preset, request-response)

**Analogs:** `packages/http/src/DevtoolsRoutes.ts` (what it composes), `packages/core/src/DecisionLog.ts:263-275` (construction refusal).

**Construction refusal, throw naming the field, at the call (D-03):**
```ts
export const makeDecisionLog = (options: { readonly environment: string; readonly capacity?: number; readonly redaction?: Redaction }): Effect.Effect<DecisionLog> => {
  const capacity = options.capacity ?? DEFAULT_LOG_CAPACITY;
  if (!(Number.isInteger(capacity) && capacity > 0)) {
    throw new Error(`makeDecisionLog: capacity must be a positive integer, got ${options.capacity} — ...`);
  }
  return Effect.gen(function* () { /* epoch = yield* Clock.currentTimeMillis ... */ });
};
```
Copy: validate synchronously before returning any Effect or Layer; message starts `devtoolsServer: <field> ...`. `makeDecisionLog` already exposes the epoch (read once at creation), which D-05 puts on the wire.

**What the preset mounts (D-02, D-04):** `devtoolsRoutes(permission, policy, log, { prefix, reauth, diagnostics, cors })` (`DevtoolsRoutes.ts` header and `DevtoolsRoutesOptions`, L1-40). `diagnostics?: Effect.Effect<Schema.Json>` is what `makeDiagnosticsRead` (`DiagnosticsWire.ts:230`, options `DiagnosticsReadOptions` `{ layer, collector, redaction }` L126) produces; always pass it because the probe needs it. `DevtoolsRoute` and `devtoolsPath` come from `DevtoolsRouteAddress.ts` (closed union for `allowInProduction`).

**Cached single instances (D-04):** use `Effect.cached` for log and collector; the returned `{ layer, routes }` closes over them. No `globalThis`.

**Closed deployment union (D-02):** a `Record<Union, true>` table check, as `Options.ts` does for its literal unions, so a new member is a compile error. The discriminated type is `{ deployment: "development" } | { deployment: "production"; allowInProduction: NonEmptyReadonlyArray<DevtoolsRoute> }`.

**House rules to carry:** `Effect.fn` for effectful functions, `import * as X from "effect/X"`, `.ts` extensions, no `node:*`, no `process.env`, `Data.TaggedError` default (AGENTS.md sections 1, 4, 5, 6). The imports of `@qadi/http` are named imports from the package root (section 1).

---

### `packages/devtools/package.json` (config)

**Analog:** its own `./react` export and optional-peer pattern (L22-60 above):
```json
"./react": { "types": "./lib/react/index.d.ts", "bun": "./src/react/index.ts", "import": "./lib/react/index.js", "default": "./lib/react/index.js" }
...
"peerDependenciesMeta": { "react": { "optional": true } }
```
Add `./server` the same way; add `"@qadi/http": "workspace:^"` under `peerDependencies` (optional via `peerDependenciesMeta`) and `devDependencies`. Same edit set as any new entry (AGENTS.md section 9/16): `spec/overview.md` Entry points table row (overview L1121-1124 shape), `check-api-surface.mjs` `ENTRY`, gate 14 import of `@qadi/devtools/server` plus the installed peer, `tsconfig.build.json` and `tsconfig.json` graphs.

---

### `packages/devtools/src/model/DiagnosticsWire.ts` and `Explanation.ts` (D-05)

**Analog:** itself. Add `environment` and `epoch` as additive keys of `DiagnosticsWire`; decode stays through `untrustedDecoder` so `UNTRUSTED_DECODE_BUDGET` is unchanged (section 7a). `ForeignLog` (Explanation.ts L12-19, "the one case read from another process") compares them when both are present. Follow the `SameKeys<…>` compile-time field-list pairing used in `portReportOf`/`cacheReportOf` (DiagnosticsWire.ts L137-147) so a key added to one side and not the other is a compile error. Placeholder names `IN_PROCESS_ENVIRONMENT`/`ELSEWHERE_ENVIRONMENT` (122-04) live in the model tests and fixtures; grep before editing.

---

### Negative type pins: `packages/devtools/test/surface.tst.ts` (and a new `server.tst.ts`)

**Analogs:** `packages/devtools/test/model/Diagnostics.tst.ts` (function returning an Effect: refuse through `Params<…>`), `packages/devtools-ui/test/surface.tst.ts` (exact-shape pins via `expect<T>().type.toBe<…>()`):
```ts
test("DockPlacement and ThemeChoice are closed literal unions", () => {
  expect<DockPlacement>().type.toBe<"bottom" | "right">();
});
```
Rules (AGENTS.md section 6, `NOT_CALLABLE_PIN_BUDGET`): `devtoolsServer` returns a plain `{ layer, routes }`, so a bare `expect(devtoolsServer).type.not.toBeCallableWith({...})` is allowed, each with a positive `toBeCallableWith` twin of the same subject text in the same file, no `.skip/.only/.todo`. Needed pins: omitted `redact`; omitted `permission`; omitted `deployment`; `production` without `allowInProduction`; a union-typed `deployment`. Every added pin is a row in the `NOT_CALLABLE_PIN_BUDGET` table (AGENTS.md section 6) and in `scripts/check-house-style.mjs` together; both directions are checked. If the preset returned an Effect the pin would go through `Params<typeof f>` instead. Runtime refusals: unit tests calling through `unknown` (threat model section 4).

---

### `packages/devtools-ui/src/MountOnDemand.ts` (new; event-driven + request-response)

**Analogs:** `ToggleKey.ts` (chord), `Mount.ts` (scope, handle, `WeakMap`), `Options.ts` (validation).

**Chord (reuse, do not rewrite; D-12):** `ToggleKey.ts:15-24`:
```ts
export type ChordEvent = Pick<KeyboardEvent, "code" | "altKey" | "shiftKey" | "ctrlKey" | "metaKey">;
export const matchesToggleKey = (event: ChordEvent, key: ToggleKey): boolean =>
  event.code === key.code && event.altKey === (key.alt === true) && ...
```
Its header documents capture phase on `window`, ignored while the user types, `preventDefault` only on a match. Read the rest of the file (L25-58) for the Effect that installs the listener inside a Scope and reuse that.

**Mount shape to mirror (`Mount.ts` L1-40 above):** synchronous mount returning a handle `{ configure, unmount }` (`Options.ts` `DevtoolsHandle`), program fiber interrupted on `unmount` which closes the scope, module-scope `const WeakMap` record cleared on `unmount` (a second mount on one element throws; StrictMode mount/unmount/mount works). Add `open()` to `DevtoolsHandle`.

**Literal import (D-12, T-123-06):** `Effect.tryPromise(() => import("./dock/…"))` with a string-literal specifier only. `async`/`await` and `new Promise` stay forbidden (section 6); `tryPromise` with a dynamic `import()` is the Effect-native form.

**Probe through `HttpClient`:** `HttpClient` + `FetchHttpClient.layer` from the installed effect (`effect/unstable/http/*`; verify the exact module path in `node_modules/effect` before naming it, the plans must name it per the owner's Effect-native rule). Exact 200 only, `cache: "no-store"`, redirect not followed, body through `decodeDiagnostics`.

**Module-state:** closures and the existing `WeakMap` only. Any new `let` at module scope needs a `MODULE_STATE_BUDGET` row, which is not wanted (D-13).

**No-analog part:** the closed load-outcome union (`Loaded | Refused { status } | Failed`) and `onLoad`; model it on `Data.TaggedClass` unions plus `Match.tagsExhaustive` as used elsewhere in this package.

---

### `#mount` imports condition: `packages/devtools-ui/package.json`, `src/MountDevtools.ts`

**Analog (inverted):** `node_modules/effect/package.json` L32-41:
```json
"imports": {
  "#ui/dev": { "production": "./dist/ui/internal/devOff.js", "default": "./dist/ui/internal/devOn.js" }
}
```
Phase 123 deliberately inverts it (D-11): `"development"` resolves to the eager mount, `"default"` to the on-demand mount, `"bun"` keeps `src`. Because the package ships `lib/` for `import`/`default` and `src` for `bun`, the `imports` entry needs both lib and src targets per condition (check how `exports` rows pair `bun` with `./src/...`). `MountDevtools.ts` (13 lines, imports `dockRenderer` and `mountIsland`) is the eager one; the three entries `.`, `./react`, `./effect-ui` import the mount through `#mount`. TypeScript resolution of `#mount` in the repo's `tsconfig` needs checking (`moduleResolution`/`customConditions`); the tests run under whichever condition vitest resolves, so existing tests that read the pill at load must use the development condition (owner-approved, CONTEXT Resolution). Gate 14 must resolve both.

---

### `packages/devtools-ui/src/react/QadiDevtools.tsx` and `effect-ui/DevtoolsMount.ts`

**Analogs:** themselves (above). Keep the `latest`/`applied` identity-compare pattern and layout-effect mount in `QadiDevtools.tsx`; add provider reads (D-10) in front: explicit props win, otherwise values from the non-throwing `@qadi/react` feed read. In `DevtoolsMount.ts` keep `Effect.acquireRelease(Effect.sync(() => mountDevtools(node, options)), (m) => Effect.sync(() => m.unmount()))` and the `Stream.runForEach(changes, …)` configure forward; move `questionsOf` from `examples/effect-ui-newsroom/src/client/devtools.ts` into `effect-ui/` (that directory may reach `effect/ui` by name and no React, section 13b). The `devtools-ui-imports` `react/` row must gain `@qadi/react` (`DEVTOOLS_UI_ROWS`, L4885-4935 in `check-house-style.mjs`); `@qadi/devtools` must stay free of `@qadi/react` (ADR-QD-053).

---

### `packages/react/src/DevtoolsFeed.ts` (modified)

**Analog:** `useDevtoolsFeed`/`runtimeLayer` in the same file. Add a non-throwing variant (name is the planner's); `@qadi/react` calls no DOM API and holds no React state for decisions (section 13). New public name means: named-barrel line, `spec/overview.md` row, `packages/react/test/surface.test.ts` value line, packed gate-14 probe.

---

### `scripts/lib/global-write-scan.mjs` + rule in `scripts/check-house-style.mjs` (new; batch)

**Analog (copy structure exactly):** `scripts/lib/renderer-sink-scan.mjs` (child process, TypeScript parse through a scratch `tsconfig.json`, prints one JSON line of `{ line, token }` per file, run under `runTypescriptChild(SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS })`) and its driver block in `check-house-style.mjs` L5125-5215:
```js
const RENDERER_SINK_SCAN = join(ROOT, "scripts", "lib", "renderer-sink-scan.mjs");
const rendererSinkPlants = [ { what: "...", text: "el.innerHTML = ...;\n", token: "innerHTML" }, ... ];
// scratch dir via mkdtempSync; real files + plants written as f{i}.ts(x); parse; then
failures += 1; console.error(`${rel}:${line}  [devtools-ui-renderer] ...`);
// and per plant: ok = plant.token === null ? tokens.length === 0 : tokens.length === 1 && tokens[0] === plant.token
console.error(`... [devtools-ui-renderer-self-test] ...`);
```
Copy: a `[no-global-write]` rule over `packages/*/src` (not only the island), `[no-global-write-self-test]` with planted violations for each form (assignment to `globalThis.x`, `window.x`, `self.x`; `Object.defineProperty`, `Reflect.set`, `Object.assign` with those targets; `globalThis["x"]` element access), plants for non-violations (a local `const globalThisLike`, a read, a comment), a "walk found no file" guard, and `DeveloperSignals.ts` is not exempt unless it writes one (verify: it uses a module `let`, not a global write). Also register the rule in the header doc comment (L87-110 style) and the `check-house-style` self-listing. `scripts/lib/typescript-server-child.mjs` provides the child runner; reuse it.

---

### `scripts/check-package-install.mjs` (gate 14 consumer)

**Analogs:** the happy-dom `mountDevtools` probe (L761-831: `link("happy-dom", ...)`, `await import("@qadi/devtools-ui")`, read `aria-label` pill, region query, run as a child whose last stdout line is JSON problems) and the peer-range probe (L561-590). Add: (1) one server file with `devtoolsServer({...})` composed into an `HttpRouter` serve, and one client file per host kind, each using no other devtools name, with `@ts-expect-error` lines for omitted `redact`, omitted `permission`, production without `allowInProduction`; (2) the eager probe re-run with `--conditions=development`; (3) the default-condition on-demand run with a stub fetch (403: no dynamic import; 200 decodable: exactly one); (4) the sentinel closure over each entry point's `default`-condition file; (5) every new public name probed (the existing lists at L70 and L207 name the functions the consumer must call, extend them). `@qadi/devtools/server` import goes beside `@qadi/devtools` (L1072) and needs `@qadi/http` installed as a peer.

---

### `scripts/check-bundle-sentinel.mjs` (new, Vite manifest check; D-14)

**Analog:** partial. Use the gates' conventions (a standalone `scripts/check-*.mjs`, wired into `pnpm check` and the DoD table together, `scripts/check-dod-table.mjs`, AGENTS.md section 15). Reads each example's Vite `manifest.json` (needs `build.manifest: true` in `examples/plain-page/vite.config.ts`), walks the entry's static `imports` chunks, fails if one holds the sentinel; passes only if one dynamic chunk does. Adding a step edits `pnpm check` and `spec/process/definitions-of-done.md` in the same change.

---

### `examples/plain-page` (example + e2e; D-15)

**Analogs:** `vite.config.ts` (preview `headers: { "Content-Security-Policy": "style-src 'self'; script-src 'self'" }`, `strictPort`, port 3231), `playwright.config.ts` (`webServer: pnpm exec vite preview`, workers 1, retries 0), `e2e/csp-and-modal.spec.ts` L14-57:
```ts
const watchPolicy = async (page) => { ... await page.addInitScript(() => { Reflect.set(window, "__violations", seen);
  document.addEventListener("securitypolicyviolation", (event) => { seen.push(`${event.violatedDirective} ...`); }); }); ... }
test("the policy bites: an inline style element is refused, so a clean run is not vacuous", ...)
```
Reuse `watchPolicy` and the "policy bites" control; reuse `e2e/dock.ts` (`openDock`, `pill`, `dock`, `TOGGLE_CHORD`) and make `openDock` do chord then probe. New: a preview-server middleware (a Vite plugin with `configurePreviewServer`) answering `/__diagnostics` 200 or 403 by a cookie, and a per-response nonce policy for D-15 spec 2 (policy header is currently one static string; spec 2 and 3 need per-test policies, so the plugin must pick the policy by query or cookie). The init script removing `adoptedStyleSheets` is `Reflect`/`Object.defineProperty` on `Document.prototype` inside the page under test, which the new global-write rule does not govern (e2e is not `packages/*/src`). Global-diff spec: `Object.getOwnPropertyNames(window)` and `getOwnPropertySymbols` before and after. Port 3231 only.

---

### `examples/nextjs-newsroom`, `examples/effect-ui-newsroom`

Analogs are the files themselves. Next: reduce `src/client/Dock.tsx` (hand-written source, role graph, subject memo, `useDevtoolsFeed`) to `<QadiDevtools url="/api" />`; drop `DockMount.tsx`; `processGlobal.ts` pins the preset's returned value instead of a log. Effect UI: `src/client/devtools.ts` `questionsOf` moves into the preset; example becomes `devtoolsMount({ url, gates, subjectKey })`. Server: `devtoolsServer({ environment, deployment, redact, permission })` with `deployment` from the host's build mode (examples may read `process.env.NODE_ENV`/`Config`; the rule binds `packages/*/src` only). Gate `instrument` and `decisionLayer({ gates })` to development. Next e2e: never use port 3211; run from throwaway copies on 3299 (CONTEXT specifics). Effect UI on 3221.

---

## Shared Patterns

### Construction refusal
**Source:** `packages/core/src/DecisionLog.ts:263-275` and `packages/devtools-ui/src/Options.ts` `validateMountOptions`. **Apply to:** `devtoolsServer`, the new mount options (`url`, `headers`, `onLoad`). Throw `Error` naming the field at the call, before any Effect exists (ADR-QD-191).

### Closed-union table check
**Source:** `packages/devtools-ui/src/Options.ts` (`Record<Union, true>`) and AGENTS.md section 5a. **Apply to:** `deployment`, `DevtoolsRoute` names, the load outcome. Use `Match.tagsExhaustive` for `_tag` dispatch, never `switch`.

### New public name checklist
**Source:** AGENTS.md section 9 and `spec/overview.md`. **Apply to:** every new export (`devtoolsServer` and types, `DevtoolsHandle.open`, the load outcome, the non-throwing React feed read): barrel line (alphabetical, value group before type group per module), `spec/overview.md` row, `surface.test.ts` value line, `surface.tst.ts` type pin, packed gate-14 probe.

### Syntax-tree house-style rule with planted violations
**Source:** `check-house-style.mjs` L5125-5215 and `scripts/lib/renderer-sink-scan.mjs`. **Apply to:** `[no-global-write]`; also any budget row added for new tokens.

### Strict-decode of untrusted wire
**Source:** `untrustedDecoder` (`UntrustedDecode.ts`, AGENTS.md section 7a). **Apply to:** the probe body and the diagnostics identity keys. No new `Schema.decode*`, `JSON.parse` or `onExcessProperty` token outside the budgeted files.

### Modules and style
`import * as X from "effect/X"`; relative imports with `.ts`; `import type` for types; no `node:*`, no `process.env`, no `console`, no `Date.now`; no `as`, `any`, `!`, `Record<string, unknown>`; `Effect.fn` for effectful functions; doc comment leads with a one-line summary, the why after it; no `D-NN` ids in comments or titles (`[no-planning-id]`), cite ADR/BEH/INV ids reserved with `scripts/next-id.mjs`.

## No Analog Found

| File | Role | Data Flow | Reason |
| ---- | ---- | --------- | ------ |
| Closed load-outcome union and `onLoad` callback | model | event-driven | No existing outcome callback on a mount; model it on the existing tagged-union style |
| Preview-server cookie/nonce middleware in `examples/plain-page` | example config | request-response | No existing Vite plugin or preview middleware in `examples/`; use Vite's `configurePreviewServer` |
| Vite-manifest sentinel check | gate | batch | No bundle-content gate exists; follow `scripts/check-*.mjs` conventions |
| `imports` condition resolving a package-internal module (`#mount`) | config | n/a | Only effect's `#ui/dev` exists, and it is inverted here; confirm `tsc`, vitest and Vite all resolve `development` the same way |

## Metadata

**Analog search scope:** `packages/devtools`, `packages/devtools-ui`, `packages/http`, `packages/core` (DecisionLog), `packages/react`, `scripts/`, `scripts/lib/`, `examples/`, `spec/overview.md`, `node_modules/effect/package.json`.
**Not read in full (planner must read before editing):** `packages/devtools-ui/src/Mount.ts` L60-224, `ToggleKey.ts` L25-58, `Options.ts` L50-115, `DiagnosticsWire.ts` (whole), `scripts/check-package-install.mjs` L750-840 and L1060-1110, `examples/*/src/client/*`, `122-PATTERNS.md`, `122-UI-SPEC.md` (the 123 UI-SPEC adds no token, key or string; its rule is silence before authorization: the dormant mount draws nothing).
**Pattern extraction date:** 2026-12-07
