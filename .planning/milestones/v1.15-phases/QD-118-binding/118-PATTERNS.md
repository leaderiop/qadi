# Phase 118: Binding - Pattern Map

**Mapped:** 2026-12-03
**Files analyzed:** ~45 new/modified (grouped below)
**Analogs found:** all groups have an analog except the Effect UI source files (analog = installed `effect/ui` source and guide, not repo code)

All analog paths below were checked tracked (`git ls-files`) or are under `node_modules/effect` (installed package, read-only reference). Line numbers are from this checkout.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/effect-ui/package.json` | config | n/a | `packages/react/package.json` (+ `packages/http/package.json` for peer shape) | exact |
| `packages/effect-ui/tsconfig.json`, `tsconfig.src.json` | config | n/a | `packages/http/tsconfig.src.json` (extends `tsconfig.base.json`, no DOM/JSX) + `packages/react/tsconfig.json` | exact |
| `packages/effect-ui/vitest.config.ts` | config | n/a | `packages/http/vitest.config.ts` (no happy-dom: D-08 says DOM-free) | exact |
| `stryker.effect-ui.mjs` | config | batch | `stryker.http.mjs`, `stryker.react.mjs` | exact |
| root `tsconfig.json`, `tsconfig.build.json`, `tsconfig.base.json` `paths`, `vitest.config.ts`, `.changeset/config.json`, `package.json` `mutation` | config | n/a | the `react`/`http` line in each | exact |
| `scripts/lib/extract-code-fences.mjs` `PACKAGE_PATHS` | config | n/a | line 60 `@qadi/react` row | exact |
| `scripts/check-house-style.mjs` (`effect-ui-imports` rule + plants, `NAMED_BARRELS`, `NOT_CALLABLE_PIN_BUDGET`, `DECISION_READ_BUDGET` plant) | utility (gate) | transform | `no-node-builtin-import` + `react-free-write-side` + `named-barrel` | exact |
| `packages/effect-ui/src/index.ts` | barrel | n/a | `packages/react/src/index.ts` | exact |
| `packages/effect-ui/test/surface.test.ts` | test | n/a | `packages/react/test/surface.test.ts` | exact |
| `src/Subject.ts` | model/state | event-driven | `ai-docs/src/90_ui/05_state/60_sharing-atoms.ts` (UiAtom.share) | role-match (upstream guide) |
| `src/DecisionQuery.ts` | service (Query) | request-response | `ai-docs/src/90_ui/04_data/10_component-queries.ts` + `Query.Service` at `Query.ts:472` | role-match (upstream) |
| `src/DecisionBatcher.ts`, `src/Evaluation.ts` | service | batch / request-response | `packages/http/src/RemotePorts.ts` (HttpClient client) + `RequestResolver.makeGrouped` (`RequestResolver.ts:324`) | role-match |
| `src/DecisionLayer.ts` | layer | request-response | `packages/http/src/RemotePorts.ts:55` (`Layer.Layer<…, never, HttpClient.HttpClient>`) | role-match |
| `src/Asking.ts`, `Reading.ts`, `Gates.ts`, `Recheck.ts` | utility / component / command | transform | `packages/core/src/DecisionOutcome.ts` (readers), `packages/react/src/components.tsx` (`Can`/`Cannot`), `ai-docs/.../03_headless/10_drawing-a-headless-component.ts` | role-match |
| `src/PageState.ts` | utility | transform (untrusted decode) | `packages/core/src/DecisionsWire.ts:185` (`untrustedDecoder(...).decode`) | exact |
| `src/BindingMetrics.ts` | utility | event-driven | any `Metric.counter` declaration + `HydrationMetrics.ts` | role-match |
| `packages/testing/src/SeededFixtures.ts` + `index.ts` (`subjectState`) | utility (fixture) | transform | `makeSeededAllow` same file, lines 18-30 | exact |
| `packages/core/src/{ResourceWire,DecisionsWire}.ts` (IN-02/03) | modified | transform | themselves (`DecisionsWire.ts:119-128`) | n/a |
| `spec/behaviors/35-effect-ui.md` + `index.yaml` row | spec | n/a | `spec/behaviors/34-remote-ports.md` | exact |
| two ADRs + `spec/decisions/index.yaml` rows | spec | n/a | `spec/decisions/229-…md` | exact |
| invariants / traceability / `.feature` + steps | spec / test | n/a | INV-QD-463 row, REQ-QD-032 row, `features/features/wire-versions/` | exact |
| website page, sidebar, README row, upgrading.md, changesets | docs | n/a | `apps/website/.../packages/http.md`, `astro.config.*:48`, README `:396`, `.changeset/core-decisions-wire.md` | exact |

## Pattern Assignments

### Package scaffold

**`packages/effect-ui/package.json`** — copy `packages/react/package.json` (keys: name, `version 0.12.0`, `type: module`, license/author/repository/homepage/bugs/publishConfig, `sideEffects: false`, `exports` with `types/bun/import/default`, `files: [lib, src, README.md]`, scripts `build/prepack/typecheck/test`, `engines`). Replace the dependency blocks per D-06:

```json
"exports": { ".": { "types": "./lib/index.d.ts", "bun": "./src/index.ts", "import": "./lib/index.js", "default": "./lib/index.js" } },
"scripts": { "build": "tsc -b tsconfig.json", "prepack": "pnpm -w run build", "typecheck": "tsc -b tsconfig.json", "test": "vitest run" },
"dependencies": { "@qadi/core": "workspace:^" },
"peerDependencies": { "effect": "catalog:peerUi" },
"devDependencies": { "@effect/vitest": "catalog:", "effect": "catalog:", "fast-check": "catalog:", "typescript": "catalog:", "vitest": "catalog:" }
```
(react's devDeps incl. `happy-dom`, `react*`, `@testing-library/*` are dropped; the `peerUi` catalog already exists: `pnpm-workspace.yaml` `catalogs.peerUi.effect: ~4.2.0`.) `@qadi/http` is needed only in tests (the `decisionsRoute` fixture) if used: add as devDependency `workspace:^`, and alias it in vitest config.

**`tsconfig.json`** — copy `packages/react/tsconfig.json` verbatim: `{ "files": [], "references": [{ "path": "./tsconfig.src.json" }] }`.

**`tsconfig.src.json`** — copy `packages/http/tsconfig.src.json` (extends `../../tsconfig.base.json`, NOT `tsconfig.react-base.json`; no `types`, no JSX):
```json
{ "extends": "../../tsconfig.base.json", "include": ["src/**/*.ts"],
  "compilerOptions": { "composite": true, "noEmit": false, "outDir": "./lib", "rootDir": "./src", "tsBuildInfoFile": "./.tsbuildinfo" },
  "references": [{ "path": "../core/tsconfig.src.json" }] }
```

**`vitest.config.ts`** — copy `packages/http/vitest.config.ts` (alias `@qadi/core` and `@qadi/testing` to `../*/src/index.ts`; `test: { name: "effect-ui", include: ["test/**/*.test.ts"] }`). No `environment: "happy-dom"` (D-08).

**Root registrations (one line each, mirror the `react`/`http` neighbour):**
- `tsconfig.json` lines 3-30: add `{ "path": "packages/effect-ui" }` after `packages/audit`.
- `tsconfig.build.json`: add `{ "path": "packages/effect-ui/tsconfig.src.json" }`.
- `tsconfig.base.json` `paths` (lines ~51-60, alphabetical): `"@qadi/effect-ui": ["./packages/effect-ui/src/index.ts"],` (after `@qadi/devtools`). Note the language-service plugin `namespaceImportPackages` includes `effect`; D-07's named `effect/ui` import is the stated exception and may need `diagnostics` consideration: check `tsconfig.base.json:66-78` when the first `import { Query } from "effect/ui"` is typechecked. Also `diagnosticSeverity.unstableApiUsage` is already `"off"`, which covers `effect/ui` being `@stability unstable`.
- `vitest.config.ts`: coverage `exclude` list (lines 12-25) add `"packages/effect-ui/src/index.ts"`; thresholds block (lines ~76-90) copy the `"packages/react/src/**": { lines: 90, functions: 90, branches: 90, statements: 90 }` entry for `packages/effect-ui/src/**`. Also check the root `test.projects` list in the same file (grep `projects`) for the per-package project registration.
- `.changeset/config.json` lines 6-16: append `"@qadi/effect-ui"` to the single `fixed` group array (`check-publish-status.mjs` `[fixed-group]` reads every `packages/*/package.json` and requires equal versions, line 63-90: version `0.12.0` must match).
- `package.json:30` `mutation`: append ` && stryker run stryker.effect-ui.mjs`.
- `scripts/lib/extract-code-fences.mjs:57-68` `PACKAGE_PATHS`: add `"@qadi/effect-ui": ["../packages/effect-ui/src/index.ts"],`.
- Gate 13 (`check-api-surface.mjs:134`) and gate 14 (`check-package-install.mjs:225`) both discover packages with `readdirSync(packages)`; so the new directory is picked up automatically. The explicit work is: gate 14's consumer fixture (the `import … from "@qadi/http"` block at `check-package-install.mjs:709`, the `expect("react provider", typeof QadiProvider, "function")` call at `:752`, and the packed-export probe at `:1551`) gains one `@qadi/effect-ui` import and call; and `effect` `~4.2.0` peer must be resolvable in the sandbox (see how `link("@types/react")` at `:408-410` links a devDep). Read those sections before editing; they are 1,600+ lines, read by grep offsets.
- `spec/overview.md:46-52` Packages table: add `| @qadi/effect-ui | … |` row (gate 13 direction 1) plus an exports table row per name.

**`stryker.effect-ui.mjs`** — copy `stryker.http.mjs`, set `vitest.configFile: "packages/effect-ui/vitest.config.ts"`, `dir: "packages/effect-ui"`, reporters `reports/mutation-effect-ui/…`, `mutate` list:
```js
mutate: ["packages/effect-ui/src/Reading.ts", "packages/effect-ui/src/PageState.ts", "packages/effect-ui/src/DecisionBatcher.ts"],
thresholds: { high: 90, low: 80, break: 80 }, timeoutMS: 20000, ignoreStatic: true, coverageAnalysis: "perTest",
```
Header doc comment pattern: `stryker.react.mjs:1-60` (why these files decide, which test files cover them). DoD table row: `spec/process/definitions-of-done.md:46` (row 22 is `stryker.react.mjs`); add a row after it and renumber per `check-dod-table.mjs` (it checks the table equals `pnpm check`'s commands in order, and any "gate N" prose names its command).

### `scripts/check-house-style.mjs` — `effect-ui-imports` rule (D-07/D-08)

**Important finding: the rule engine already has the prefix form.** `RULES` entries take `under: "packages/"` (prefix match, `check-house-style.mjs:164-168`, applied at `:1638`) in addition to exact `files`. D-07's "engine gains a prefix form" is already satisfied by `under`; only multiple prefixes (core, http, react, testing src) need more than one rule entry or a regex over the path (a rule has one `under` string). Plan: one rule `effect-ui-imports-forbidden-elsewhere` per prefix, or a single rule whose `under: "packages/"` and a path check inside a custom scan block. Follow the AST-based scans that exist for `module-state-scan` / `audit-row-record-scan` (`scripts/lib/*-scan.mjs`, through `typescript`'s parse) because D-07 requires static, `export … from`, `import type` and dynamic `import()` reading from the syntax tree; line-regex rules (below) cannot read a specifier on the next line (the `no-node-builtin-import` comment says so explicitly).

**Closest line-regex analog to copy shape from** (`:305-320`):
```js
{
  id: "no-node-builtin-import",
  re: /(?:\bfrom\s*|\bimport\s*\(\s*|\brequire\s*\(\s*|^\s*import\s*)["'](?:node:[^"']+|(?:assert|…)(?:\/[^"']*)?)["']/,
  message: "Qadi runs on any JavaScript runtime: …",
  raw: true,
  skipLineComments: true,
  under: "packages/",
},
```
and the fixed-file variant (`:378-394`, `react-free-write-side`) with `files: [...]`, `raw: true` and a regex that handles `from`, `import`, `import(`, `/* c */` and template-literal specifiers.

**Planted self-test: how a plant is run.** Two precedents:
1. Line plants (`:3794-3822`) for `no-node-builtin-import`: array of `{ raw, hit }`; the check is `rule.re.test(raw)` after `!isCommentOnlyLine(raw)`; a mismatch increments `failures` and prints `[<id>-self-test] a planted … was not refused`.
```js
const rule = RULES.find((candidate) => candidate.id === "no-node-builtin-import");
const plants = [ { raw: 'import x from "node:fs";', hit: true }, …, { raw: 'import x from "effect/Path";', hit: false } ];
for (const { raw, hit } of plants) {
  const refused = rule !== undefined && !isCommentOnlyLine(raw) && rule.re.test(raw);
  if (refused !== hit) { failures += 1; console.error(`scripts/check-house-style.mjs  [no-node-builtin-import-self-test] …: ${raw}`); }
}
```
2. Tree-based plants (`:4079-4117`, `signature-row-leaf`/`signatureLeafScanPlants`): `{ what, text, refused }` objects run through the same syntax-tree scan the rule uses. Use this one for effect-ui since D-07 mandates tree reading. Required plants (EUI-03 specifics): refuse `effect/ui/html`, `effect/ui/html/testing`, `effect/ui/kit`, `effect/ui/internal/x`, `effect/ui/Query`, a dynamic non-literal `import(x)` in effect-ui src, `effect/ui` in each of core/http/react/testing src, and `runSync` in effect-ui src; accept `effect/ui`, `effect/ui/testing`, `effect/Effect`, `effect/http/HttpClient`.
3. The planted-file shape for NAMED_BARRELS (`:2883-2910`, `namedBarrelPlants(text)`): `{ what, text, expect: [reason substrings] }` appended to each listed barrel's real text.

**`NAMED_BARRELS`** (`:2792-2798`): add `"packages/effect-ui/src/index.ts",` alphabetically after `packages/devtools/src/react/index.ts`. The planted self-test iterates `NAMED_BARRELS` automatically (`:2911`).

**`DECISION_READ_BUDGET`** (`:697-711`) unchanged; its planted self-test gets an effect-ui plant (read `:1980-2012` and the plant block it feeds; plant a file `packages/effect-ui/src/X.ts` containing `AsyncResult.isSuccess(` and expect refusal).

**`NOT_CALLABLE_PIN_BUDGET`** (`:996-…`): row format `"packages/<pkg>/test/<File>.tst.ts": { callable: N, constructable: 0 },` and a matching AGENTS.md §6 table row (`| \`path\` | N | 0 | reason |`), alphabetical; `[not-callable-pin-table]` checks both directions. Counts are measured on the written files. Every negative pin needs a positive twin with the same form, kind and subject text (`[not-callable-control]`); pins on functions returning an `Effect`/`Stream` go through `Params<F>`/`paramsOf` (see `packages/core/test/PortAccess.tst.ts`, `packages/http/test/GuardApi.tst.ts`).

### `packages/effect-ui/src/index.ts` (named barrel) and `test/surface.test.ts`

**Analog:** `packages/react/src/index.ts:1-30` and `packages/react/test/surface.test.ts:1-30`.
Barrel rules (AGENTS.md §9): one value group then one type group per module, modules in path order, names in ASCII order, no inline `type` in a value group, `.ts` extensions:
```ts
export { SetSubject, QadiSubject, qadiReads, subjectInitialValue } from "./Subject.ts";
export type { SubjectState } from "./Subject.ts";
```
Header doc comment: copy react's ("**The list below is the interface** … Adding a value is a line here, a row in `spec/overview.md` and a line in `test/surface.test.ts`'s value list").
Surface test:
```ts
import { assert, describe, it } from "@effect/vitest";
import * as Root from "../src/index.ts";
const ROOT_VALUES: ReadonlyArray<string> = [ /* every value name, sorted */ ];
```
The scaffold commit exports only `SubjectState` (type + schema value, so a value name exists for the surface test).

### `src/Subject.ts` (state, event-driven)

**Analog (upstream guide):** `node_modules/effect/ai-docs/src/90_ui/05_state/60_sharing-atoms.ts:1-40`:
```ts
import { Effect, Layer, Schema } from "effect"
import { Atom, AtomRegistry } from "effect/reactivity"
import { UiAtom, UiSchema } from "effect/ui"
export const themeAtom = Atom.make<"light" | "dark">("light").pipe(Atom.keepAlive)
export const Theme = UiAtom.share(themeAtom, { name: "Theme", schema: Schema.Literals(["light", "dark"]) })
```
House-style adaptation: the guide's `import { … } from "effect"` is forbidden by §1; use `import * as Schema from "effect/Schema"`, `import * as Atom from "effect/reactivity/Atom"`, `import * as AtomRegistry from "effect/reactivity/AtomRegistry"`, and name-import only `effect/ui` (`import { Command, UiAtom } from "effect/ui"`, D-07).
Signature: `UiAtom.share` at `UiAtom.ts:130` takes `(atom, { name, schema })` and returns `Shared<Name, A>` (`UiAtom.ts:76`), which has no `.set` for a read-only atom (D-18). `SetSubject` is `Command.Service<SetSubject>()("qadi/SetSubject", { args: {...} })` (`Command.ts:1529`; `Command.make` refused for non-framework services, `:1219`). Core imports: `SubjectKey` (`packages/core/src/SubjectKey.ts:42-48`, branded string, pattern `#[A-Za-z0-9_-]{43}$`), `AuthSubjectWire` (`AuthSubjectWire.ts`), `AuthSubject`. AGENTS.md §2 service shape (separate `…Shape` interface) applies to `Context.Service` classes; `Command.Service`/`Query.Service` are Effect UI's own constructors, so follow their guide form rather than §2 (record the reading in the ADR).

### `src/DecisionQuery.ts` (`QadiDecision`)

**Analog:** installed `Query.Service` (`Query.ts:472-520`), exact option names: `args`, `success`, `error`, `staleTime` (required), `idleTimeToLive`, `refetchInterval`, `tags`, `persist`, `reactivityKeys`. Pass only:
```ts
export class QadiDecision extends Query.Service<QadiDecision>()("qadi/Decision", {
  args: { subject: SubjectKey, policy: PolicyRefWire, resource: Schema.optionalKey(ResourceWire) },
  success: ClientDecisionWire, error: DecisionUnavailable,
  staleTime: "5 minutes", idleTimeToLive: "1 minute", refetchInterval: (…) => … }) {}
```
`RefetchInterval` type at `Query.ts:120` (function form receives the result; check its exact param shape before writing). Invalidation helper to test with: `Query.invalidatesEntry` (`Query.ts:1629`). Core pieces: `ClientDecisionWire` (`packages/core/src/ClientDecisionWire.ts`), `ResourceWire = Schema.JsonObject` (`ResourceWire.ts:65`), `DecisionUnavailable` (`Errors.ts`, a `Schema.TaggedError`, usable as a query `error` schema).
Entries/guide: `ai-docs/src/90_ui/04_data/10_component-queries.ts` (query entries `{ query, args, … }`, `queryMany`, `onChange`, `waiting`).

### `src/DecisionBatcher.ts` / `src/Evaluation.ts` (remote evaluation)

**Analog 1 (client over `HttpClient`):** `packages/http/src/RemotePorts.ts:20-21,55-58`:
```ts
import * as HttpClient from "effect/http/HttpClient";
import * as HttpClientRequest from "effect/http/HttpClientRequest";
): Layer.Layer<PortServices, never, HttpClient.HttpClient> =>
  Layer.effect(… Effect.gen(function* () { const client = yield* HttpClient.HttpClient; …
```
Read the file's `send` helper (`RemotePorts.ts` top ~40 lines, doc says JSON POST, host provides `FetchHttpClient.layer`) before writing the `POST` + `decodeDecisionsAnswer` code. Core seams: `DecisionsRequest` (`DecisionsWire.ts:82`, `{ subject: SubjectKey, rows: Array<{id, policy, resource?}> }` max 100), `DecisionsAnswer` (`:119`, `Answered{subject, rows[{id, answer: ClientDecisionWire | DecisionUnavailable}]} | Refused{reason}`), `decodeDecisionsAnswer` (`:185`, `untrustedDecoder(DecisionsAnswer, { unknownKeys: "refuse" }).decode`), `DECISIONS_ROUTE_PATH = "/__decide"` (`:65`), `DECISIONS_MAX_ROWS = 100` (`:68`). Match replies by `id` only.
**Analog 2 (grouped resolver):** `node_modules/effect/src/RequestResolver.ts:324` `makeGrouped<A, K>({ key, resolver })` with doc example at `:297`; `setDelay` `:755`; `batchN` `:1075`. These are the only upstream sources; the repo has no existing `makeGrouped` user (`grep` before relying on this).
Metric/typing house rules: no `async`, `Date.now`, `performance.now` (§6); time is `Clock`/`TestClock`.

### `src/DecisionLayer.ts`

**Analog:** `packages/http/src/RemotePorts.ts:48-60` (`Layer.effect`, requirement `HttpClient.HttpClient`) and AGENTS.md §3 (layers are exported top-level consts or functions returning layers, never `static`; fail-closed default named for its specific answer). `decisionLayer(catalog, { role, evaluate, disclose? })` is a function returning `Layer`, like `remotePortsLayer`. `SetSubject.layer` is merged in (nest `Layer.mergeAll` groups, §3 gotcha not an issue at this size).

### `src/PageState.ts` (`readPageState`)

**Analog (exact):** `packages/core/src/DecisionsWire.ts:185`:
```ts
export const decodeDecisionsAnswer = untrustedDecoder(DecisionsAnswer, { unknownKeys: "refuse" }).decode;
```
`untrustedDecoder` is in `packages/core/src/UntrustedDecode.ts` (exports `MAX_DECODE_DEPTH`; answers a `Result` whose refusal is `UntrustedRefusal` = `NotJson | TooDeep | Malformed`, mapped by the seam with `Match.tagsExhaustive`; `prepare` hook receives the projection; `unwalked` names keys another decoder guards). `PageState.ts` holds no `JSON.parse`/`Schema.decode*`/`onExcessProperty`/`exceedsJsonDepth` token (`UNTRUSTED_DECODE_BUDGET`, AGENTS.md §7a; the table lists exact files, so a token here fails `[untrusted-decode]`). Refusal union: `Data.TaggedEnum` with `Data.taggedEnum` (precedent `ResourceWire.ts:50-62`, `ResourceProjection.ts:39-46`). `Renderer.State` at `effect/ui/Renderer.ts:395`; hydration window `Query.ts:3195-3216`, `:6926-6990`. Dehydrated tuple shape and `HydrationDecodeFailed` (D-15) must be read from `Query.ts` at those ranges during the prototype plan.
Client decision decoder: `decodeClientDecision` in `ClientDecisionWire.ts` (keyed arms `:66-104`).

### `src/Reading.ts` (readers) — all through `outcomeOf`

**Analog:** `packages/core/src/DecisionOutcome.ts:179-215`:
```ts
export const outcomeOf = <E = EvaluationError>(result: DecisionResult<E>, current?: SubjectKey): DecisionOutcome<E> =>
  AsyncResult.isInitial(result) ? PENDING : result.waiting ? waiting(result, current) : settled(result);
export const currentDecision = <E = EvaluationError>(result: DecisionResult<E>, current?: SubjectKey): ClientDecision | undefined =>
  DecisionOutcome.$match(outcomeOf(result, current), { Pending: () => undefined, Rechecking: () => undefined, Failed: () => undefined, Allowed: ({ decision }) => decision, … });
```
Dispatch over the five outcomes uses the generated `DecisionOutcome.$match` (as above) or `Match.type<…>().pipe(Match.tagsExhaustive({…}))` hoisted to module scope (AGENTS.md §5a); no `switch`. No `AsyncResult.isSuccess/isInitial/.waiting` token in effect-ui src (`DECISION_READ_BUDGET`, and `[decision-read-budget]` scans `packages/*/src`). `DecisionOutcome` is a `Data.TaggedEnum` with `Pending | Rechecking | Allowed | Denied | Failed` (`:73-87`). Obligation binding vs advisory: `packages/core/src/Obligation.ts`.

### `src/Gates.ts` (`Can`/`Cannot`) — headless components

**Analogs:** upstream guide only: `ai-docs/src/90_ui/03_headless/10_drawing-a-headless-component.ts`, `20_composing-headless-components.ts`, `10_testing/70_headless.ts` (Story.parts), and `Component.define` (`Component.ts:4420`, docs `:1745-1810`). Repo analog for the product shape (render-prop with arms `allowed`/`denied`/…): `packages/react/src/components.tsx` (`Can`/`Cannot`). Note `define` rather than `Html.component` (no `/html`, D-07/D-16).

### `src/Recheck.ts` (`RecheckDecisions`)

**Analog:** `Command.Service` at `Command.ts:1529`, with `invalidates: [QadiDecision]` (`Service.Options` field; verify the option name in `Command.ts` near `:1529-1640` before writing). Test with `Query.invalidatesEntry` (`Query.ts:1629`) and `ai-docs/src/90_ui/10_testing/50_command.ts`.

### `src/BindingMetrics.ts`

**Analog:** `packages/core/src/HydrationMetrics.ts` (module-scope `const` metrics, `qadi_…` id on the declaration, exported). Rules: declared once, listed in `spec/behaviors/25-inspection.md`'s "Every metric Qadi declares" table in the same change (`[metric-table]` checks id, type, file both ways); a test reads one with `Metric.value(x)` never by finding an id in a snapshot, and never re-declares one (`METRIC_ID_LITERAL_BUDGET`). A tagged counter is exported as its series record, never as the untagged base. Existing counters to reuse by import: `hydrationRechecksTotal`, `hydrationMismatchesTotal` (core).

### `packages/testing/src/SeededFixtures.ts` — `subjectState`

**Analog (exact):** same file lines 18-30:
```ts
export type SeededAllowInput = Partial<ConstructorParameters<typeof SeededAllow>[0]>;
export const makeSeededAllow = (fields: SeededAllowInput = {}): SeededAllow =>
  new SeededAllow({ evaluationId: "seeded-allow", subjectId: nobody.id, durationMillis: 0, obligations: [], disclosure: { _tag: "Withheld" }, ...fields });
```
Add `subjectState({ key?, subject? })` the same way (header doc comment states "every field defaulted, never random or clock-derived"); `nobody` from `./Fixtures.ts`. `packages/testing/src/index.ts` is a pure `export *` barrel (alphabetical; `SeededFixtures.ts` already listed), so no barrel edit if the function lives in `SeededFixtures.ts`; add `spec/overview.md` row (gate 13) and a changeset. `@qadi/testing` must not import `effect/ui` or `@qadi/effect-ui` (the import rule refuses it).

### Core edits (IN-02/IN-03)

`packages/core/src/ResourceWire.ts:167` (depth check) and `:198` `encodeResourceWire`; `DecisionsWire.ts:119-128` the row schema in `DecisionsAnswer` becomes a keyless arm. Extend the existing unreleased `.changeset/core-decisions-wire.md` (frontmatter `"@qadi/core": minor`, one long paragraph; keep the same style). Existing assertion changing: `packages/core/test/ResourceWire.test.ts:129-137` (owner approval 1).

## Spec and docs patterns

- **Behaviours file `spec/behaviors/35-effect-ui.md`:** copy `spec/behaviors/34-remote-ports.md` header: `# 34 — Remote Ports`, a `> **Document Control**` table (Document ID `QADI-BEH-34`, Revision, Effective Date, Status, Author, Classification, Change History), `_Previous: [33 — …](./33-….md)_`, then prose, ```` ```typescript ```` fences (compiled by `check-doc-examples.mjs`; import `@qadi/effect-ui` works once `PACKAGE_PATHS` has it) and `REQUIREMENT:` blocks per `25-inspection.md` style. Index entry: append to `spec/behaviors/index.yaml` (tail: `- id: "BEH-QD-329" file: "34-remote-ports.md" title: "34 — Remote Ports"`), using `node scripts/next-id.mjs` for ids; revise via `scripts/spec-revise.mjs --date 2026-12-03`.
- **ADRs:** copy `spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md` (Document Control table with `Document ID QADI-ADR-229`, `Status Accepted — amends …`, `## Context`, `## Decision` with bolded numbered items linking BEH/ADR). Index row in `spec/decisions/index.yaml` tail:
```yaml
  - id: "ADR-QD-229"
    file: "229-the-decisions-route-answers-only-the-sessions-own-decisions.md"
    title: "…"
    status: "Accepted — amends ADR-QD-228"
```
- **Invariant evidence row:** model on `spec/invariants.md:5901` (`## INV-QD-463: A waiting seed is a decision only for the subject key it was decided for`); add evidence rows to INV-QD-006/011/022/028/045/305 pointing at effect-ui tests.
- **Traceability / features:** `spec/traceability.md:1191` row shape `| REQ-QD-032 | \`features/features/wire-versions/wire-versions.feature\` | BEH-…, INV-… |`. Feature: `features/features/wire-versions/wire-versions.feature` (first line `@wire-versions @REQ-QD-032`, `Feature:`, prose paragraph, `Scenario:` with Given/When/Then); step files in `features/step-definitions/*Given|When|ThenSteps.ts` (e.g. `SubjectSetGivenSteps.ts`) and a `*.steps.test.ts` beside the feature (`features/features/hydration-counts/hydration-counts.steps.test.ts`, the one that imports a sibling package, so it is the closest analog for importing `@qadi/effect-ui`). `hasCustom` budget is irrelevant. The `features` workspace resolves `@qadi/*` through `tsconfig.base.json` `paths`.
- **AGENTS.md:** new section after §13 in the same style (bold lead rule + bullet list); edit §1 table/paragraph, §9 named-barrel list sentence (lists `@qadi/core`, `@qadi/react`, `@qadi/audit`, `@qadi/devtools`), §16 "currently eight: …" to nine, and §6 `NOT_CALLABLE_PIN_BUDGET` table rows. Gate `check-house-style.mjs` cross-checks the §6 and §13 tables against budgets, so they land with the code.
- **Website:** pages under `apps/website/src/content/docs/docs/packages/` (`http.md` single-page analog with frontmatter `title`, `description`; `react/` is a folder with overview/hooks/hydration). Sidebar: `apps/website/astro.config.*:48-52` (`label: "@qadi/react", items: [{ label: "Overview", slug: "docs/packages/react" }, …]`). Fences are checked by `check-website-doc-examples.mjs` (a fence reading a decision directly needs `// qadi:raw-decision-read — reason`, so route through the readers).
- **README:** root `README.md:389-396` package diagram alt text + table row `| \`@qadi/react\` | \`QadiProvider\`, hooks, \`Can\`/\`Cannot\`, server-render hydration |`; add the effect-ui row. Also `packages/effect-ui/README.md` (copy `packages/react/README.md` opening: title, one-line description, `pnpm add …`).
- **Upgrade guide:** `apps/website/.../reference/upgrading.md`, `## <topical heading>` sections (e.g. `## A decision is built from its trace`, line 99); add one for the new package and the core IN-02/IN-03 changes.
- **Changesets:** `.changeset/*.md` files with frontmatter `"@qadi/<pkg>": minor|patch`; one prose paragraph (analog `.changeset/core-decisions-wire.md`).

## Shared Patterns

### Import discipline
**Source:** AGENTS.md §1 + D-07. `import * as X from "effect/X"` for everything except `effect/ui` and `effect/ui/testing`, which are named imports (`import { Query, Command, Component, UiAtom } from "effect/ui"`). Relative imports end in `.ts`; `import type` for type-only; cross-package named imports from the package root only (`import { outcomeOf } from "@qadi/core"`). No Node built-ins in `src` (`no-node-builtin-import`).

### Untrusted JSON
**Source:** `packages/core/src/DecisionsWire.ts:185`. Every parse of a wire value goes through `untrustedDecoder`; tokens `JSON.parse`, `Schema.decode*`, `onExcessProperty`, `exceedsJsonDepth` are budgeted per file (§7a).

### Errors
**Source:** AGENTS.md §4. `Data.TaggedError` default; `DecisionUnavailable` is core's `Schema.TaggedError`. Never `Effect.orDie` in evaluation paths; the server role's "turn failure into interrupt" uses `Effect.interrupt`, not `die`. Use array-form `Effect.catchTag([...])`, never `catchTags`.

### Functions and dispatch
**Source:** AGENTS.md §5/§5a. Effectful functions are `Effect.fn("qadi.…")(function* …)` (new `Effect.fnUntraced` fails `UNTRACED_BUDGET`); tag dispatch is `Match.tagsExhaustive` or generated `$match`; a new `switch` in `packages/*/src` fails `SWITCH_BUDGET`.

### Forbidden in src
`async/await`, `new Promise`, `Date.now`, `performance.now`, `crypto.randomUUID`, `console.*`, `process.env`, `Effect.either`, `as`, `any`, `!` (§6). Plus `runSync` in effect-ui src (new rule, P17). Never run the suite under `NODE_ENV=production` (`#ui/dev` flips off, D-04).

### Tests
**Source:** `@effect/vitest` (`it.effect`, `it.layer`, `TestClock`); effect-ui's own harness is `effect/ui/testing` (`TestQuery.fetches` `TestQuery.ts:293`, `Story`, `Scene`, `Play`, `TestHost.layer`). Guide: `ai-docs/src/90_ui/10_testing/{10_story,30_scene,50_command,60_play,70_headless,90_app}.ts`. Drift canary analog: `packages/core/test/v4-api-smoke.test.ts` (and `packages/react/test/v4-reactivity-smoke.test.ts`); new file `packages/effect-ui/test/v4-ui-smoke.test.ts` + `.tst.ts`. A broken port is scripted with `scriptedPort`, not hand-built (`PORT_DOUBLE_BUDGET`); a metric is read through its export; no exact `qadi.*` span key in a test outside titles.

## No Analog Found

| File | Role | Data Flow | Reason |
|------|------|-----------|--------|
| `src/Subject.ts`, `DecisionQuery.ts`, `Gates.ts`, `Recheck.ts`, `PageState.ts` Effect-UI portions | Query/Command/Component/Share | event-driven | No repo code uses `effect/ui` yet (`grep` of `packages/*/src` finds none); use the installed source and guide examples cited above |
| `src/DecisionBatcher.ts` grouped resolver | service | batch | No `RequestResolver.makeGrouped` user in repo; use `RequestResolver.ts:297-324` doc example |
| `test/prototypes/*` | test | n/a | Prototype tests are new by design (D-10); closest shape is a `v4-*-smoke.test.ts` |
| tree-based import scan for `effect-ui-imports` | gate | transform | Line-regex rules cannot read a specifier on the next line; reuse the TypeScript-parse pattern of `scripts/lib/module-state-scan.mjs` / `audit-row-record-scan.mjs` (plant shape `signatureLeafScanPlants`, `check-house-style.mjs:4079-4117`) |

## Metadata

**Analog search scope:** `packages/{react,http,core,testing}`, `scripts/`, root configs, `spec/`, `features/`, `apps/website`, `.changeset/`, `node_modules/effect/{src,ai-docs}/ui`.
**Not read in full (read by offset when implementing):** `scripts/check-package-install.mjs` consumer fixture, `scripts/check-api-surface.mjs`, `Query.ts` hydration ranges, `Command.ts` `invalidates` option, `vitest.config.ts` projects list.
**Pattern extraction date:** 2026-12-03
