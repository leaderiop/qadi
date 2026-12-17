# Phase 122: Dock island - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 34 (new/modified/moved groups)
**Analogs found:** 31 / 34 (all cited paths verified with `git ls-files`; no gitignored mirror paths)

Line numbers are from the working tree at mapping time. Where a file was only partly read, the section says so.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/devtools-ui/package.json` | config | n/a | `packages/effect-ui/package.json` (+ react peers from `packages/devtools/package.json`) | exact |
| `packages/devtools-ui/tsconfig.json`, `tsconfig.src.json` | config | n/a | `packages/effect-ui/tsconfig.json`, `tsconfig.src.json` | exact (src include must add `*.tsx` if React wins; add `../devtools/tsconfig.src.json` reference) |
| `packages/devtools-ui/vitest.config.ts` | config | n/a | `packages/devtools/vitest.config.ts` (happy-dom) + `packages/effect-ui/vitest.config.ts` (alias list) | role-match |
| `stryker.devtools-ui.mjs` (+ `package.json` `mutation` script) | config | batch | `stryker.effect-ui.mjs` | exact |
| `tsconfig.json`, `tsconfig.build.json`, `pnpm-workspace.yaml` (comment) | config | n/a | their `packages/effect-ui` lines | exact |
| `packages/devtools-ui/src/index.ts` (named barrel) | barrel | n/a | `packages/effect-ui/src/index.ts` | exact |
| `packages/devtools-ui/test/surface.test.ts`, `surface.tst.ts` | test | n/a | `packages/effect-ui/test/surface.test.ts`, `packages/devtools/test/surface.test.ts`, `packages/devtools/test/surface.tst.ts` | exact |
| `packages/devtools-ui/src/mount.ts` (`mountDevtools`) | service | event-driven (scope + fiber) | `packages/effect-ui/src/GateRegistration.ts` (acquireRelease, closure counter); `@qadi/promise` facade shape named in ARCHITECTURE | role-match |
| `packages/devtools-ui/src/state/*` (shell, tab keys, grid window/focus, announcer) | utility | transform | `packages/devtools/src/model/DockSession.ts` (closed unions, pure), `DropLedger.ts` | role-match |
| `packages/devtools-ui/src/lens/*` | utility | file-I/O-free DOM | `packages/devtools/src/react/Lens.ts`, `useLens.ts` (moved) | exact (move) |
| `packages/devtools-ui/src/styles` / theme | config | transform | `packages/devtools/src/react/theme.ts` | role-match (inline objects -> CSS text) |
| renderer directory (`src/<renderer>/*`) | component | request-response / event-driven | `packages/devtools/src/react/DevtoolsDock.tsx`, `DecisionLog.tsx`, panels | exact (React); none for Effect UI |
| `packages/devtools-ui/src/react/QadiDevtools.tsx` | component | event-driven | `packages/devtools/src/react/useLens.ts` (effect-owned side effects, `"use client"`) | role-match |
| `packages/devtools-ui/src/effect-ui/*` (`devtoolsMount`) | component | event-driven | `packages/effect-ui/src/GateRegistration.ts` (`effect/ui` `Subscription`, `acquireRelease`) | partial |
| `scripts/check-house-style.mjs` (`devtools-ui-imports`, `NAMED_BARRELS`) | config/gate | batch | `effect-ui-imports` block (lines 2767-2800, 4590-4830) | exact |
| `scripts/check-api-surface.mjs`, `scripts/check-package-install.mjs` | gate | batch | their `@qadi/effect-ui` and `@qadi/devtools/react` handling | exact |
| `packages/devtools/src/react/index.ts` (drop dock) | barrel | n/a | itself (lines 1-35) | exact |
| `packages/devtools/test/surface.test.ts`, `surface.tst.ts`, `manifest.test.ts` | test | n/a | themselves | exact (row 1) |
| `packages/devtools/src/model/DockModel.ts` + new `connection`/explanation stores | model | event-driven | `DockModel.ts`, `DropLedger.ts` (ledger reset with source), `ModelBounds.ts` | exact |
| `packages/devtools/src/model/PortCards.ts` ("not a port") | model | transform | itself (~line 233) | exact |
| `packages/core/src/GateRegistry.ts` (`decisionId`) | model | CRUD | itself, `GateInstance` lines 72-94 | exact |
| `packages/react/src/GateWriter.ts` (writes `decisionId`) | service | event-driven | itself (`reconcile`, `KIND_FACTS`) | exact |
| `packages/effect-ui/src/GateRegistration.ts`, `Gates.ts` (marker, `decisionId`) | service | event-driven | itself | exact |
| `examples/plain-page/*` | example | request-response | `examples/effect-ui-newsroom` (vite, playwright.config.ts, `scripts/e2e.mjs`) | role-match |
| `examples/nextjs-newsroom/src/client/Dock.tsx` + e2e specs | example | request-response | themselves (`DevtoolsDock` import line 1 of the excerpt) | exact |
| `examples/effect-ui-newsroom` mount + e2e | example | request-response | `e2e/layout.spec.ts`, `playwright.config.ts` | role-match |
| `spec/overview.md` rows + Entry points (line 1062) | doc | n/a | existing `@qadi/devtools/react` row | exact |
| `spec/behaviors/28-devtools-screens.md`, `25-inspection.md`, `spec/devtools-spec/*` | doc | n/a | themselves; gate 12 claim tables | exact |
| `AGENTS.md` 13b + 9 + 13 + 16 | doc | n/a | section 13a | exact |

No analog: Effect UI renderer components (`VirtualList`, `Tabs`, `BrowserHost.mountEffect`) and the spike harness (see end).

## Pattern Assignments

### `packages/devtools-ui/package.json` (config)

**Analog:** `packages/effect-ui/package.json` (verbatim shape), with react peers from `packages/devtools/package.json`.

Copy `name`, `repository.directory`, `publishConfig`, `sideEffects: false`, `files: [lib, src, README.md]`, `engines`, `scripts` (`build`/`prepack`/`typecheck`/`test`, effect-ui lines 28-33), `keywords`. Changes:

```json
"exports": {
  ".":          { "types": "./lib/index.d.ts", "bun": "./src/index.ts", "import": "./lib/index.js", "default": "./lib/index.js" },
  "./react":    { "types": "./lib/react/index.d.ts", "bun": "./src/react/index.ts", "import": "./lib/react/index.js", "default": "./lib/react/index.js" },
  "./effect-ui":{ "types": "./lib/effect-ui/index.d.ts", "bun": "./src/effect-ui/index.ts", "import": "./lib/effect-ui/index.js", "default": "./lib/effect-ui/index.js" }
},
"dependencies": { "@qadi/core": "workspace:^", "@qadi/devtools": "workspace:^" },
"peerDependencies": { "effect": "catalog:peerUi", "react": ">=19.2.4", "react-dom": ">=19.2.4" },
"peerDependenciesMeta": { "react": { "optional": true }, "react-dom": { "optional": true } }
```

The `./react` subpath block is the exact shape of `packages/devtools/package.json` lines 28-32. devDependencies: take effect-ui's list (lines 42-52: `@effect/vitest`, `effect`, `fast-check`, `happy-dom`, `typescript`, `vitest`) plus devtools' (`@testing-library/react`, `@types/react`, `@types/react-dom`, `react`, `react-dom`) per renderer verdict. `pnpm-workspace.yaml` lines 40-43: the `peerUi` comment names `@qadi/effect-ui` only; add the second package there.

### `tsconfig.src.json` / `tsconfig.json` / vitest config

**Analog:** `packages/effect-ui/tsconfig.src.json` (all 12 lines):

```json
{ "extends": "../../tsconfig.base.json", "include": ["src/**/*.ts"],
  "compilerOptions": { "composite": true, "noEmit": false, "outDir": "./lib", "rootDir": "./src", "tsBuildInfoFile": "./.tsbuildinfo" },
  "references": [{ "path": "../core/tsconfig.src.json" }] }
```

Add `"src/**/*.tsx"` to `include` if React is the renderer (devtools' own tsconfig.src.json is the jsx example, not read here; check it for the `jsx` option) and a reference to `../devtools/tsconfig.src.json`. Register in root: `tsconfig.json` (`{ "path": "packages/effect-ui" }`, line 32) and `tsconfig.build.json` (`{ "path": "packages/effect-ui/tsconfig.src.json" }`, line 13) — both graphs (ADR-QD-033, AGENTS.md section 16).

`vitest.config.ts`: start from `packages/devtools/vitest.config.ts` (alias block lines 5-10, `environment: "happy-dom"`, `include` both `.test.ts` and `.test.tsx`, the `setupTests.ts` cleanup note) and add the `@qadi/devtools` alias to `../devtools/src/index.ts` and `@qadi/devtools/react`. Only `packages/devtools/test/react/` may need `@testing-library/react` setup, via `test/setupTests.ts` (CCR-QD-119).

### `stryker.devtools-ui.mjs` (config, batch)

**Analog:** `stryker.effect-ui.mjs` (whole file). Copy it, changing `vitest.configFile`/`dir`, `htmlReporter`/`jsonReporter` paths (`reports/mutation-devtools-ui/…`), the header (must say which files decide and why the renderer and wrappers are excluded, per D-35), and:

```js
mutate: [
  "packages/devtools-ui/src/state/**/*.ts",
  "packages/devtools-ui/src/lens/**/*.ts",
  "packages/devtools-ui/src/mount.ts", /* + styles, preferences */
],
thresholds: { high: 90, low: 80, break: 80 },
```

Append `&& stryker run stryker.devtools-ui.mjs` to root `package.json` `mutation` (line 31). Keep `tsconfigFile: "tsconfig.stryker-disabled.json"`, `ignoreStatic: true`, `plugins: ["@stryker-mutator/vitest-runner"]`.

### `packages/devtools-ui/src/index.ts` and `test/surface.test.ts` (named barrel)

**Analog:** `packages/effect-ui/src/index.ts` lines 1-30. Doc header states "The list below is the interface" and the three-edit rule; then one value group and at most one type group per module, modules in path order, names in ASCII order, no inline `type`:

```ts
export { mountDevtools } from "./Mount.ts";
export type { DevtoolsHandle, MountDevtoolsOptions } from "./Mount.ts";
export type { DockPlacement, ShellOptions, ThemeChoice, ToggleKey } from "./Shell.ts";
```

(`./react` and `./effect-ui` are their own barrels; the `./react` one is also an implementation root or a named barrel, add whichever to `NAMED_BARRELS` at `check-house-style.mjs` line 2984.)

`test/surface.test.ts`: copy `packages/effect-ui/test/surface.test.ts` (doc header lines 1-12, `ROOT_VALUES` array, then the `it` comparing to `Object.keys`). It must cover all three entry points, as `packages/devtools/test/surface.test.ts` imports both `../src/react/index.ts` and `../src/index.ts` (lines 13-14). `surface.tst.ts`: model on `packages/devtools/test/surface.tst.ts` (type pins; negative pins need a positive twin and a row in AGENTS.md section 6's `NOT_CALLABLE_PIN_BUDGET` table and `scripts/check-house-style.mjs` budget).

Per D-07 the named-barrel rule needs a planted self-test run: `NAMED_BARRELS` (lines 2984-2991) is the list; add `packages/devtools-ui/src/index.ts` (and `src/react/index.ts`, `src/effect-ui/index.ts` if named).

### `packages/devtools-ui/src/mount.ts` — `mountDevtools` (service, scope + fiber)

**Analog:** `packages/effect-ui/src/GateRegistration.ts`.

- Imports (lines 22-30): Effect namespace imports only (`import * as Effect from "effect/Effect"`, `Layer`, `Option`, `Stream`, `Context`), then `@qadi/core` named imports, `import type` for types.
- `acquireRelease` for a resource and its teardown (lines 125-137):

```ts
yield* Effect.acquireRelease(
  Effect.sync(() => writer.register({ ... })),
  (handle) => Effect.sync(handle.unregister),
);
```

- Counters/ids live in the closure, never at module scope (lines 40-41, 62-65): `let next = 0` inside `Layer.sync`. A `let` inside a function is not counted by `MODULE_STATE_BUDGET` (`check-house-style.mjs` line 1064; it counts only module-scope `let`/`var`). The per-element record is a module-scope `const WeakMap` (counted nowhere).
- Doc comment shape: one-line summary, then the why (AGENTS.md preamble).
- Do not use `Date.now`, `new Date`, `console.*`, `performance.now`, `process.env`; `nextFrame` is `Effect.callback` over `requestAnimationFrame` with `cancelAnimationFrame` (D-12). No `async`/`await`.
- `Effect.fn("…")(function* …)` for every effectful function (AGENTS.md section 5).
- A `Data.TaggedError` with a plain tag for any new error (section 4).

### `packages/devtools-ui/src/state/*` (pure utilities)

**Analog:** `packages/devtools/src/model/DockSession.ts` (lines 1-50): doc comment states the rules the module owns and why they live outside the view; `export type TabId = "log" | "inspector" | "policies" | "roles" | "services" | "simulator" | "questions";` is the closed union the tab-key function is keyed on (D-20), and `DockSnapshot` shows the snapshot-record style. `ShellState`/`GridFollow` are `Data.taggedEnum` unions read with `Match.tagsExhaustive` (AGENTS.md section 5a). Hoist `Match.type<T>()` to module scope.

Preferences decode must go through `@qadi/core`'s `untrustedDecoder` (AGENTS.md section 7a); no `JSON.parse`, `Schema.decode*` or `onExcessProperty` token in this package (`UNTRUSTED_DECODE_BUDGET` counts those; grep `UNTRUSTED_DECODE_BUDGET` in `scripts/check-house-style.mjs` for the use of `untrustedDecoder`). The announcer uses `Clock`/`Schedule`, never `setTimeout`.

Tests: fast-check for the window function (D-21); `TestClock` for the announcer (`@effect/vitest` `it.effect`, AGENTS.md section 10).

### `packages/devtools-ui/src/lens/*` (moved from `packages/devtools/src/react/Lens.ts`, `useLens.ts`)

**Analog:** the files themselves. Move, then change:

- `Lens.ts` imports `{ colors, withAlpha } from "./theme.ts"` (line 38) — re-point to the island's tokens (CSS custom properties, D-18). It must lose `"use client"` and the React-only wording.
- Keep: `GateBox` (lines 41-52), the `Range`-over-contents measuring (lines 55-90 doc, `document.createRange()` at line 86), the type predicate for measurable elements (lines 54+).
- **Change**: `overlay.setAttribute("style", overlayStyle(box))` (line 142) and `target.body.appendChild(overlay)` (line 147) — D-14 forbids any `style` attribute string; write geometry through `element.style.setProperty`. The overlay attaches to a separate overlay host's open shadow root (D-31), not `document.body`.
- Hit-testing (`gateIdAt`, `gateIdOfClick`): descend into open `shadowRoot` through `root.elementsFromPoint` (D-30); target-based keyboard click uses `composedPath()[0]`.
- `useLens.ts` (lines 1-70) is React; the island's version is the plain-DOM listener wiring over `LensSession` from `@qadi/devtools` (`isPicking`, `LensSnapshot` are public since phase 121): `isPicking(snapshot)` (line 46), effect-owned `document` listeners with a closer per listener (`Effect.acquireRelease`). It must import no `react*` and no `effect/ui*` (D-34 `src/lens/**`).
- Source tests to move to `packages/devtools-ui/test/lens/`: `packages/devtools/test/react/Lens.test.ts`, `Lens.click.test.ts`, `Lens.adapter.test.tsx` (owner row 7). Verify with `git ls-files packages/devtools/test/react | grep Lens`.

### Styles (`packages/devtools-ui/src/styles*`)

**Analog:** `packages/devtools/src/react/theme.ts`. Existing `colors` tokens (lines 18-34: `surface #14161a`, `text #e6e8ec`, `allow #3fb950`, `denyInk #f47067`, `error #e3a008`, …) are the dark set to keep as CSS custom properties; `withAlpha` (line ~44) decomposes `#rrggbb`. Its header (lines 2-14) argues for inline styles and against an injected `<style>` at import time ("sideEffects: false"); D-14 replaces this with an adopted stylesheet built at mount time (not import time), so that rationale still holds: build the sheet inside `mountDevtools`, never as a module side effect. The contrast test `packages/devtools/test/react/theme.contrast.test.ts` moves with it and gains light rows (owner row 15).

### Renderer directory

**React renderer analog (if React wins):** `packages/devtools/src/react/DevtoolsDock.tsx` — the `TABS` constant (lines 40-48) with `as const satisfies ReadonlyArray<{ id: TabId; label: string }>`; relabel `questions` from `"React"` to `"Guards"` (owner row 5). `DecisionLog.tsx` (empty text at lines 43-48 replaced by `DockExplanation` text), `Inspector.tsx`, `PolicyExplorer.tsx`, `RoleViewer.tsx`, `ServicesPanel.tsx`, `Simulator.tsx`, `QuestionsPanel.tsx`, `StoppedBox.tsx`, `TimelineNotice.tsx`, `DiagnosticsNotice.tsx`, `VerdictTag.tsx`, `VerdictTreatment.ts`, `WhatIfTable.tsx`, `focusRing.ts`, `useStopNotice.ts`. Pattern to keep: panels render what the model produced and compute nothing (`index.ts` header lines 7-9). Re-point every `../model/*` import to `@qadi/devtools` public names (D-10): `grep -h "from \"../model/" packages/devtools/src/react/*.ts*` produces the list the surface-diff must equal.

Imports in this package follow section 1: relative `.ts`/`.tsx` extensions, `import type` for types, cross-package named imports from the dependency root (`import { guard, CurrentSubject } from "@qadi/core"` style; never `import * as`).

**Effect UI renderer:** no analog (see "No Analog Found").

### `packages/devtools-ui/src/react/QadiDevtools.tsx` (component, event-driven)

**Analog:** `packages/devtools/src/react/useLens.ts` lines 1-70 for the file-header shape: `"use client";` first line, then doc comment explaining effect-only DOM access ("Every `document` reference is inside an effect"), `useEffect` with cleanup returning teardown. For D-32 use `useLayoutEffect` to call `mountDevtools(node, options)` and return `() => handle.unmount()`; a second effect forwards changed props to `handle.configure`. No `useState` for decisions (AGENTS.md section 13). The component renders one empty `display: contents` element (class a `<span style=...>`? No: the no-inline-style rule D-14 applies to the island's DOM; for the wrapper's own mount point, set `display: contents` through a ref and `element.style.setProperty`, or use `hidden`-free `<div>` with a data attribute and a stylesheet-free approach as appropriate; resolve in the plan).

Tests: Testing Library over `happy-dom` (as `packages/devtools/vitest.config.ts` configures), asserting `mountDevtools` called once per mount under `StrictMode`.

### `packages/devtools-ui/src/effect-ui/*` (Effect UI `Mount`)

**Analog:** `packages/effect-ui/src/GateRegistration.ts` lines 22-30 (imports: `import { Subscription } from "effect/ui";` — the named-import exception, AGENTS.md section 1) and lines 95-140 (`Subscription.make(name, deps, build)`, `Stream.unwrap(Effect.gen(...))`, `acquireRelease`, `Stream.never` to hold a scope open, "the build never runs on the server"). The `Mount` for D-33 acquires `mountDevtools(node, args)` and releases `unmount`. Names: `Mount` is read from the installed declarations `node_modules/effect/dist/ui/Mount.d.ts` (the executor must read it; not read in this mapping). The one `effect/ui` canary is modelled on `packages/effect-ui/test/v4-ui-smoke.test.ts` (and `v4-ui-smoke.tst.ts`, `hydration/v4-ui-smoke.hydration.test.ts`).

### `scripts/check-house-style.mjs` — `devtools-ui-imports` (gate, batch)

**Analog:** the `effect-ui-imports` block (`scripts/check-house-style.mjs` lines ~2767-2800 for the data, ~4590-4830 for the plant list and the run) plus the `scripts/lib/signature-leaf-scan.mjs` reader (133 lines, reused unchanged: it emits `{ line, form, specifier, typeOnly, bindings, attributes }` per reach). Copy this structure:

1. Constants for roots and allowed sets (lines 2767-2790 style):

```js
const EFFECT_UI_PACKAGE_ROOTS = ["packages/effect-ui/src/", "packages/effect-ui/test/"];
const EFFECT_UI_ALLOWED = new Set(["effect/ui", "effect/ui/testing"]);
const underEffectUi = (specifier) => specifier === "effect/ui" || specifier.startsWith("effect/ui/");
```

2. A pure refusal function `(rel, reach) => string | undefined`, with `if (specifier === null) return \`${reach.form} with a non-literal module specifier\`` first (the non-literal-refused rule D-34 states) and `describeSignatureLeafReach(reach)` in messages. Model the per-directory table (lens/state: no `react*`/`effect/ui*`; react wrapper: `react` only; effect-ui wrapper: `effect/ui` only; renderer: by verdict; everything else: neither) as one ordered table of `{ prefix, allowed }` rows, first match wins, and "devtools src: no `effect/ui*`" joins `EFFECT_UI_SIBLING_ROOTS` (line 2769) so the two rules agree. Compare specifiers whole (`effect/uikit` is not under `effect/ui`; see the `effect/uikit` plant).
3. A plant list with `{ what, rel, text, refused }` in both directions (lines 4684-4720): one plant per import form (`import`, `export … from`, `import()` with next-line specifier, non-literal `import(name)`, `require`, `import("…")` type, `/// <reference types>`, `from` on two lines), at least one refused and one accepted plant per directory row, a comment-and-string plant, and an `effect/ui/kit` named-member allow-list plant if D-34's named-member list is enforced (needs the import's bound names: extend the scan output or read `kit` members separately; the scan today does not report bound names).
4. The run block (lines 4781-4830): `mkdtempSync` scratch project, write real files plus plants as `f${i}.ts`/`.tsx`, write a `tsconfig.json` with `{ noEmit, noResolve, types: [], allowImportingTsExtensions, jsx: "preserve" }`, run `runTypescriptChild(SIGNATURE_LEAF_SCAN, [scratch, ...names], { timeoutMs: SIGNATURE_LEAF_SCAN_TIMEOUT_MS })`, JSON.parse, increment `failures` with `[effect-ui-imports]`-style ids (`[devtools-ui-imports]`, `[devtools-ui-imports-self-test]`, `[devtools-ui-imports-scan]`), `rmSync` in `finally`.

Add `listEffectUiFiles`' reuse (line 4658) for the walk. Also edit the header comment (lines 75-86 describe `effect-ui-imports`) and AGENTS.md 13a/13b together. The rule has no budget table, so no AGENTS.md table to sync, but its `effect-ui-imports` sibling list change must be reflected in section 13a's sentence "`packages/{core,http,react,testing}/src` import no `effect/ui*` at all".

### `scripts/check-api-surface.mjs` and `scripts/check-package-install.mjs`

**Analog:** their existing `@qadi/effect-ui` and `@qadi/devtools/react` handling (not fully read; both are large). Targets found:

- `scripts/check-package-install.mjs` line 837 `import { DevtoolsDock, type DevtoolsDockProps } from "@qadi/devtools/react";`, line 1025 `expect("devtools dock", typeof DevtoolsDock, "function");`, line 1276 `const dockProps: DevtoolsDockProps = {` — the probes that owner row 1 moves to `@qadi/devtools-ui` (`mountDevtools`, `QadiDevtools`, the Effect UI wrapper). Pattern at 1023-1025 and 1044-1045 is `expect(label, actual, expected)`. Every newly public `@qadi/devtools` name needs a probe (D-10).
- `spec/overview.md` "Entry points" at line 1062: add rows for `@qadi/devtools-ui/react` and `@qadi/devtools-ui/effect-ui`, rewrite the `@qadi/devtools/react` row; add a Change History entry at the top (line 13 style: `1.209 (2026-12-05): …`). Run `node scripts/check-api-surface.mjs` and `node scripts/surface-diff.mjs snapshot` before first edit.

### `packages/devtools/src/react/index.ts`, `test/surface.test.ts`, `surface.tst.ts`, `manifest.test.ts` (owner row 1)

**Analog:** itself. In `index.ts` delete lines 20-21 (`DevtoolsDock`, `DevtoolsDockProps`), keep the hook exports (lines 18-35), and rewrite the header (lines 1-18) to say the dock lives in `@qadi/devtools-ui`. In `test/surface.test.ts` the `ReactEntry` value list loses `"DevtoolsDock"`. Doc comment rule: the header's "The list below is the interface" statement stays.

### `packages/devtools/src/model/*` (new stores, explanation, "not a port")

**Analog:** `packages/devtools/src/model/DockModel.ts` (public `makeDockModel`, derived stores, `bounds`, `drops`, `lens`), `DropLedger.ts` (`describeDrops`, `dropTotal`; the drop ledger resets with the source, which is the precedent D-24 names for `connection`), `ModelBounds.ts` (compile-enforced row per store: a new store without a row is a compile error; the `Fixed` kind), `DockSession.ts` (closed unions + store via `makeExternalStore`, `import { makeExternalStore } from "./ExternalStore.ts"`), `Source.ts` (`SourceState`), `StreamSource.ts` (`Refused { status }`/`Disconnected { cause }`), `Wiring.ts` (`PortReport.present`, the `DecisionSink` row), `PortCalls.ts` (parent-span join), `TimelineFeed.ts` (`runSource`). Not read line by line in this mapping beyond DockSession; the planner's first action for those plans is to read each, noting `Data.taggedEnum` usage with `Match.tagsExhaustive` for the `DockExplanation` texts (D-25), and a per-case test asserting words and fix (one test per case, mutation-tested under `stryker.devtools.mjs`).

`PortCards.ts` "never called" (~line 233): change only for the four non-port services; owner row 11 lists the six test files that follow.

### `packages/core/src/GateRegistry.ts` (`decisionId`), react `GateWriter.ts`, effect-ui `GateRegistration.ts`/`Gates.ts`

**Analog:** `GateInstance` (`packages/core/src/GateRegistry.ts` lines 72-94): readonly fields each with a doc comment explaining absence, e.g.

```ts
/** The marker element wrapping what this instance rendered. … */
readonly element: object | undefined;
```

Add `readonly decisionId: string | undefined;` the same way (doc: the `evaluationId` of the client decision currently rendered, undefined while pending/rechecking, seeded, or failed). The leaf rule `gate-registry-leaf` (AGENTS.md section 9) limits `GateRegistry.ts` imports to `effect/*` namespaces, `GateState.ts`, `PolicyCatalog.ts`, `PortKey.ts`, and types of `Policy.ts`/`Resource.ts`: the field must not require a new import. `GateRegistration.ts` lines 125-137 is the literal to extend (`element: undefined` at line 134 becomes the marker element when registered; add `decisionId`), with the "read through the same `readKeyed` its render uses" requirement (D-28); `Subscription.make` deps (line ~109) must include `decisionId` so a change of it closes and re-registers (write count assertion changes are listed under owner row 9). `GateRegistrationEntry` (lines 99-104) gains the field.

React side: analog is `packages/react/src/GateWriter.ts` (`reconcile`, `KIND_FACTS`; not read here). All `GateInstance` literals in tests (owner row 9 list) gain the field with other values unchanged.

### Examples

- `examples/nextjs-newsroom/src/client/Dock.tsx`: line 1 of the Dock excerpt `import { DevtoolsDock } from "@qadi/devtools/react";` is replaced by `import { QadiDevtools } from "@qadi/devtools-ui/react";`; the prop list (header lines 1-20 mention eleven optional `DevtoolsDockProps` fields) maps to `MountDevtoolsOptions` (D-13). `DockMount.tsx` holds the spacer/mount wrapper (delete the 45vh spacer, D-36). Tests: `e2e/lens.spec.ts` (header explains why a real engine is needed; Playwright `test.describe`, `context.addCookies` login by cookie at lines 29-35), `e2e/decision-log.spec.ts`, `e2e/ssr.spec.ts`; unit `test/dock-wiring.test.tsx`. Locators become shadow-piercing CSS (Playwright's CSS engine pierces open roots by default).
- `examples/effect-ui-newsroom`: `playwright.config.ts` (Chromium only, production build, localhost), `vite.config.ts`, `e2e/layout.spec.ts`, `scripts/e2e.mjs` (runs Playwright per supported Node; header describes the platform-node floor). `package.json` line 16: `"check": "pnpm typecheck && pnpm test && pnpm build:e2e && node scripts/e2e.mjs"` is the shape `examples/plain-page` copies. Root `package.json` line 55 `"example": "pnpm --filter @qadi/example-nextjs check && pnpm --filter @qadi/example-effect-ui check"` gains a third `&& pnpm --filter @qadi/example-plain-page check`. Per CONTEXT D-36 the DoD table (gate 11) changes only if the `pnpm check` command list changes.
- `examples/plain-page/` (new): Vite static page; copy `examples/effect-ui-newsroom/vite.config.ts` and `playwright.config.ts` shapes; `@axe-core/playwright` is the one new dependency (D-04).

### Records (`AGENTS.md`, `spec/`)

**Analog:** AGENTS.md section 13a (the bullet list opening "`@qadi/effect-ui` binds Qadi to `effect/ui`…") is the template for new section 13b: a one-sentence thesis in bold, then bullets, "Imports are a closed set, enforced", the house-style rule name, "Tests import the same set, with one allowance". Also edit section 9's named-barrel and surface-test lists (`@qadi/core`, `@qadi/react`, `@qadi/audit`, `@qadi/effect-ui`, `@qadi/devtools`), section 13's DOM-in-devtools bullets, and section 16's `workspace:^` count (nine -> ten). Use `scripts/next-id.mjs` for every ADR/BEH/INV/CCR number (no placeholders: `[no-numbering-placeholder]`; no `D-NN` ids in comments/test titles: `[no-planning-id]` — this matters for every comment copied from CONTEXT.md; cite ADR/BEH/INV/CCR/ARCH ids only).

## Shared Patterns

### Import rules (all new `src` files)
**Source:** AGENTS.md section 1; `packages/effect-ui/src/GateRegistration.ts` lines 22-30.

```ts
import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import { Subscription } from "effect/ui";            // only in the effect-ui wrapper/renderer, named
import { GatePolicy, gateWriterFor } from "@qadi/core";
import type { GateKind, GateRegistry } from "@qadi/core";
```

Relative imports carry `.ts`/`.tsx`; `import type` mandatory. No `node:*` in `packages/*/src` (`no-node-builtin-import`); `document`, `window`, `requestAnimationFrame`, `localStorage` are DOM globals, not Node built-ins, but `console.*` and `process.env` are refused outside `DeveloperSignals.ts`. A module-scope `let` fails `MODULE_STATE_BUDGET`.

### One-read decisions
**Source:** AGENTS.md section 13 bullet "Read decisions through `outcomeOf`". The island and bindings never read `AsyncResult` fields (`DECISION_READ_BUDGET`); `decisionId` comes from the same `outcomeOf` read the render uses.

### Closed unions
`Data.taggedEnum` + `Match.tagsExhaustive` (AGENTS.md section 5a); a table keyed by a tag the code wrote needs no default row. Never `Record<string, unknown>` widening, never `old | "New"` (memory feedback).

### Named barrels and the three-edit rule
**Source:** `packages/effect-ui/src/index.ts` header lines 1-12: adding a public value is (1) barrel line, (2) `spec/overview.md` row (gate 13), (3) `test/surface.test.ts` value list; a type is (1) and (2) plus a `surface.tst.ts` pin where one exists (devtools).

### Docs and test-title hygiene
Doc comments: one-line summary then rationale. No decision id `D-NN` in any comment, title, or scenario name (`[no-planning-id]`).

### Tests
`@effect/vitest` (`it.effect`, `TestClock`), `happy-dom` environment, fast-check for pure windows; Stryker covers `state/`, `lens/`, mount, styles, preferences, never the renderer or wrappers.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| Effect UI renderer (`VirtualList`, `Tabs`, `BrowserHost.mountEffect` into a shadow root) | component | event-driven | No `effect/ui/html` or `effect/ui/kit` use exists in `packages/*/src` (the `effect-ui-imports` rule forbids them there). Only `packages/effect-ui/test/hydration/*` touch `effect/ui/html`. Read `node_modules/effect/dist/ui/{Mount,Component}.d.ts`, `html/BrowserHost.d.ts`, `kit/VirtualList.d.ts`, `kit/Tabs.d.ts` and `packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts`. |
| `packages/devtools-ui/spike/*` (harness, criteria.json) | script | batch | No benchmark harness for a browser frame budget exists; `pnpm bench` is a vitest benchmark in `packages/core/bench`. Shape in `.planning/research/STACK.md`. `node:zlib` is allowed outside `packages/*/src`. |
| Constructable stylesheet + `popover="manual"` + overlay host | utility | DOM | No existing use of `adoptedStyleSheets`, `showPopover` or open-root hit-testing; `Lens.ts` is the only DOM geometry analog and does not cross shadow roots. |

## Metadata

**Analog search scope:** `packages/effect-ui`, `packages/devtools` (src, test, config), `packages/core/src/GateRegistry.ts`, `scripts/` (house-style, lib scans, package-install), `examples/*`, `spec/overview.md`, root configs.
**Not read (planner must, before editing):** `packages/devtools/src/model/{DockModel,TimelineFeed,PortCards,ModelBounds,DropLedger}.ts` bodies, `packages/react/src/GateWriter.ts`, `packages/effect-ui/src/Gates.ts`, `scripts/check-api-surface.mjs`, the `NAMED_BARRELS` check body (lines 3010-3130), the panels in `packages/devtools/src/react/`, installed `effect/ui*` declarations, `122-UI-SPEC.md` (not read; UI surfaces were taken from CONTEXT.md only).
**Pattern extraction date:** 2026-12-05
