# Phase 132: Playground core - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 27 (new or modified)
**Analogs found:** 21 / 27 (all analog paths are git-tracked source)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `apps/website/src/playground/engine.js` | utility (pure Effect fn) | transform | `packages/core/src/AuthSubjectWire.ts` (decoder recipe) + `apps/website/src/data/landing-content.js` (plain-JS shared module) | role-match |
| `apps/website/src/playground/worker.js` | worker | request-response (postMessage) | none in repo | no analog |
| `apps/website/src/playground/page.js` (page script) | component script | event-driven | none (compliance.astro has no script) | no analog |
| `apps/website/src/playground/share.js` (codec) | utility | transform | none (platform `CompressionStream`) | no analog |
| `apps/website/src/pages/playground.astro` | page | request-response (build-time render) | `apps/website/src/pages/compliance.astro` | exact |
| `apps/website/src/data/playground-presets.json` | config/data | static | `apps/website/src/data/landing-content.js` `arch[]` | role-match |
| `apps/website/test/*.test.ts` (engine, presets, sinks scan, share) | test | transform | `examples/effect-ui-newsroom/test/` | role-match |
| `apps/website/vitest.config.ts` | config | n/a | `examples/effect-ui-newsroom/vitest.config.ts` | exact |
| `apps/website/playwright.config.ts`, `e2e/*.spec.ts` | test | e2e | `examples/effect-ui-newsroom/playwright.config.ts` | exact |
| `apps/website/scripts/e2e.mjs` | utility/runner | batch | `examples/effect-ui-newsroom/scripts/e2e.mjs` | exact |
| `apps/website/package.json` | config | n/a | `examples/effect-ui-newsroom/package.json` (scripts/deps) | role-match |
| `apps/website/astro.config.mjs` | config | n/a | itself (`vite: { plugins }` block, lines 78-80) | exact |
| `apps/website/src/components/SiteNav.astro` | component | read | itself (`links` prop) | exact |
| `apps/website/src/components/Header.astro` (line 35) + nav link lists in `index.astro:141`, `blog/index.astro:31`, `blog/[...slug].astro:35`, `compliance.astro:445` | component | read | the "Compliance" entries | exact |
| `scripts/lib/website-claims.mjs` or sibling (preset check) | utility (gate lib) | transform | `scripts/lib/website-claims.mjs` `CLAIMS_SELF_CHECK` / `runClaimsSelfCheck` | exact |
| `scripts/lib/website-bundle.mjs` | utility (gate lib) | file-I/O | `scripts/lib/website-runtime.mjs` (`readBuiltPages`) | role-match |
| `scripts/check-website-claims.mjs` | script | batch | itself (lines 115-120, 57-64) | exact |
| `apps/website/PRODUCT.md`, `DESIGN.md` | docs | n/a | in place (lines 30, 36) | n/a |
| `spec/process/definitions-of-done.md`, `spec/README.md` | docs | n/a | CCR-QD-542 row (`spec/README.md:467`), DoD Rev 1.33 | exact |
| `pnpm-lock.yaml` | config | generated | n/a | n/a |

## Pattern Assignments

### `apps/website/src/playground/engine.js` (transform)

**Core analogs (read-only, in `packages/core/src`):**

Subject decode recipe (`AuthSubjectWire.ts:29-55`): copy the decoder shape, but use `decodeText` (not `decode`) and pass `makeSubject`:
```ts
export const AuthSubjectWire = Schema.Struct({
  id: SubjectIdSchema,
  roles: Schema.Array(Schema.String),
  permissions: Schema.Array(Schema.TemplateLiteral([Schema.String, ":", Schema.String])),
  attributes: ResourceWire,
});
const decoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });
export const decodeAuthSubject = (input: unknown) =>
  Result.map(decoder.decode(input), (wire) => makeSubject(wire));
```
`UntrustedDecode.ts:214`: `decodeText: (text: string) => Result.Result<A, UntrustedRefusal | R>`. `UntrustedRefusal` tags: `NotJson`, `TooDeep`, `Malformed` (map with `Match.tagsExhaustive`, AGENTS 7a). `ResourceWire = Schema.JsonObject` (`ResourceWire.ts:65`).

Policy decode (`Policy.ts:1033-1040`): `fromJson(json: string): Effect<Policy, PolicyDecodeTooDeep | PolicyNotJson | Schema.SchemaError>`. `fromJsonValue` at `Policy.ts:1057`, `toJsonValue` at `Policy.ts:1046` (both Effect).

Decide (`Qadi.ts:74`): `decide(policy, options?: { resource, action, maxDepth }): Effect<Decision, EvaluationError, EvaluationServices>`. Provide `Layer.merge(EvaluationServicesNone, currentSubjectLayer(subject))` (`EvaluationServicesNone.ts:53`, `CurrentSubject.ts:31`). `renderTrace` at `Decision.ts:552`; `explain` at `Explanation.ts:467`; `renderExplanation` at `Explanation.ts:786` (check parameter shapes before use).

**Plain-JS shared-module pattern:** `apps/website/src/data/landing-content.js` is imported by the browser bundle and by the gate with plain `node` (`check-website-claims.mjs:86`):
```js
const landing = await import(pathToFileURL(join(ROOT, "apps/website/src/data/landing-content.js")).href);
```
Do the same for `engine.js`, before the runtime skip. Imports use `import * as Effect from "effect/Effect"` and named `@qadi/core` root imports (AGENTS §1); relative imports carry `.js` here since the file is JS (not `.ts`). No `JSON.parse`, `Schema.decode*`, `async`, `Date.now`, `console` (banned sinks, D-11). Never fail: end with `Effect.catch`/`Effect.result` projection into `Decided | Refused | Failed` plain data.

### `apps/website/src/pages/playground.astro` (page)

**Analog:** `apps/website/src/pages/compliance.astro`. Frontmatter reads facts at build time, standalone `<html>`, `HeadFonts`, `SiteNav`, inline `<style>` with DESIGN tokens (lines 1-48):
```astro
import HeadFonts from "../components/HeadFonts.astro";
import SiteNav from "../components/SiteNav.astro";
...
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <HeadFonts />
    <style> :root { --bg: oklch(0.17 0.014 260); ... --font-mono: ... } </style>
```
Nav usage (`compliance.astro:441-447`):
```astro
<SiteNav links={[{ href: "/docs/", label: "Docs" }, { href: "/blog/", label: "Blog" },
  { href: "/compliance/", label: "Compliance", active: true }]} />
```
Add `{ href: "/playground/", label: "Playground", active: true }`. Build-time default render: `await Effect.runPromise(runPlayground(...))` in frontmatter (compliance's frontmatter already throws `[facts]` on bad input; same style). The CSP `<meta http-equiv>` goes in `<head>`; use an external `<script src>` (no inline), per D-13. Facts line: `readFacts(root)` + `formatDocsBanner` (`website-facts.mjs:214, 298`; returns `undefined` when `pendingChanges === 0`, so the "main matches npm {version}" branch is the caller's). The `set:html` caveat in `formatDocsBanner` applies: version is validated by `RELEASE_VERSION_FORM`.

### Nav entries (SiteNav lists)

`Header.astro:35`, `index.astro:141`, `blog/index.astro:31`, `blog/[...slug].astro:35`, `compliance.astro:445` each hold `{ href: "/compliance/", label: "Compliance" }`; add `{ href: "/playground/", label: "Playground" }` after it. `SiteNav.astro` Props already supports `links[].active`; no component change is needed unless an external-script variant is wanted.

### `apps/website/astro.config.mjs`

Edit only the `vite` block (lines 78-80):
```js
vite: {
  plugins: [tailwindcss()],
},
```
Add `resolve: { dedupe: ["effect"] }`, `worker: { format: "es" }`, and `build.assetsInlineLimit` if the spike needs it. No alias to `packages/core/src` (D-05).

### `apps/website/package.json`

Current scripts (lines 9-15): `dev`, `build`, `preview`, `typecheck: astro check`, `check: pnpm typecheck && pnpm build`. Newsroom analog scripts (`examples/effect-ui-newsroom/package.json:8-17`):
```json
"typecheck": "tsc --noEmit -p tsconfig.json",
"test": "vitest run",
"test:e2e": "playwright test",
"check": "pnpm typecheck && pnpm test && pnpm build:e2e && node scripts/e2e.mjs"
```
Deps pattern there: `"@qadi/core": "workspace:*"`, `"@effect/platform-node": "catalog:"`. Website target `check`: core build, `astro check`, `vitest run`, `astro build`, e2e. Note `scripts/check-website-build.mjs` (what `pnpm website` runs) decides how `check` is invoked and skips below Astro's Node floor; read it before changing `check`.

### `vitest.config.ts` / `playwright.config.ts` / `scripts/e2e.mjs`

Copy from `examples/effect-ui-newsroom/`:
- `vitest.config.ts`: `defineConfig({ test: { name, environment, include: ["test/**/*.test.ts"], testTimeout } })`, deliberately outside root `projects: ["packages/*"]` (explain in a comment). Use `environment: "node"` for engine tests.
- `playwright.config.ts`: `testDir: "./e2e"`, `fullyParallel: false`, `workers: 1`, `retries: 0`, chromium via `devices["Desktop Chrome"]`, `webServer` with `reuseExistingServer: false`. Replace the command with `astro preview` on a fixed port against `dist/`, and `baseURL` to match.
- `scripts/e2e.mjs`: reads `.github/workflows/check.yml` `node-version: [...]` via `/node-version:\s*\[([^\]]*)\]/`, with `say`/`die` helpers; the engines-floor probe is specific to platform-node and can be dropped (the website needs only Playwright 1.65.0 and its Chromium install).

### Presets gate check (`scripts/lib/website-claims.mjs` or a sibling lib; `scripts/check-website-claims.mjs`)

**Replace** `check-website-claims.mjs:115-120` (the stated skip) with a real `[presets]` check placed there (before the `astroFloor` skip), following the `[api-name]` block above it (lines 86-113):
```js
const namesMisjudged = runLandingNamesSelfCheck();
for (const label of namesMisjudged) {
  console.error(`website-claims  [api-name] [names-self-check] planted case "${label}" was not judged as planted (${LANDING_NAMES_SELF_CHECK.length} cases)`);
}
if (namesMisjudged.length > 0) process.exit(1);
console.log(`landing-names: self-check passed (${LANDING_NAMES_SELF_CHECK.length} cases)`);
...
for (const problem of nameProblems) console.error(`website-claims  [api-name] ${problem}`);
if (nameProblems.length > 0) process.exit(1);
console.log(`landing-names: ${nameItems.length} name(s) checked, ${landing.arch.length} arch scenario(s) agree`);
```
Skeleton to copy for planted cases (`website-claims.mjs:452-530`): `Object.freeze([planted(label, expectedTagOrEmptyArray, input), ...])` where `[]` means must-pass and a `"[tag]"` string means a problem starting with that tag; `runClaimsSelfCheck` returns misjudged labels and treats an emptied table as the failure `["no planted case"]`:
```js
export const runClaimsSelfCheck = () =>
  CLAIMS_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : CLAIMS_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkClaims(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);
```
(The `Array.isArray(expect)` test reads inverted at a glance: a must-pass case has `expect: []` and is judged by `problems.length !== 0`.) Write the preset check as a pure `checkPresets({ presets, outcomes, arch })` returning `{ problems }`, with one planted case per D-23 rule (missing file, <4, >6, repeated id, missing required id, one verdict only, Refused/Failed outcome, verdict differs, landing tie breaks). Fact constants: `CLAIM_FLOOR` recorded with its date at `check-website-claims.mjs:53-55`; do the same for the bundle figures.

### `scripts/lib/website-bundle.mjs` (`[playground-budget]`, `[effect-isolation]`)

**Analog:** `scripts/lib/website-runtime.mjs` (`readBuiltPages(DIST)`, `astroFloor`, `belowFloorNotice`, `RUNTIME_SELF_CHECK`/`runRuntimeSelfCheck`) for how the gate reads `dist/`, and `check-website-claims.mjs:122-139` for ordering (floor notice, `readBuiltPages`, then checks). New checks run after the `dist/` read at line ~139. Gzip: `node:zlib` `gzipSync` (scripts may use Node built-ins; the ban is `packages/*/src` only). Export `BUNDLE_SELF_CHECK` + `runBundleSelfCheck` mirroring the two above, with cases: over budget, Effect in a landing chunk, fingerprint missing from the worker, empty closure. Wire its self-check next to lines 57-73 and print measured figures every run.

### Spec bookkeeping (D-33)

- CCR row: model on `spec/README.md:467` (CCR-QD-542): `| CCR-QD-NNN | date | files touched list | **Bold one-line summary.** Detail. |`. Reserve the number with `node scripts/next-id.mjs CCR` first; a placeholder id is refused by the house-style gate.
- DoD: `spec/process/definitions-of-done.md` header table (lines 7-13): bump `Revision` (1.33 to 1.34) and prepend one `Change History` entry in the form `1.33 (2026-12-05): Row 31 and its paragraph: ... (CCR-QD-542)<br>` (newest first, `<br>`-separated, single line). Amend the `pnpm website` (gate 26) and `pnpm spec:website-claims` rows in place; do not add a step. Verify with `node scripts/check-dod-table.mjs`.

## Shared Patterns

### Plain data across the worker boundary
**Source:** CONTEXT D-09. `Decided | Refused | Failed` are plain objects with string fields only; no Effect classes, no `durationMillis`/`evaluationId`. Use `Match.tagsExhaustive` for refusal mapping (AGENTS §5a).

### Untrusted decode
**Source:** `packages/core/src/UntrustedDecode.ts` (AGENTS §7a). Every visitor text goes through `fromJson` or `untrustedDecoder(...).decodeText`. The website carries no `JSON.parse`/`Schema.decode*` token; a vitest scan enforces it over `apps/website/src/playground/**` and the page script (D-11), with a planted file to prove it bites. Preset display via `JSON.stringify(value, null, 2)` is encoding and is allowed.

### Gate skeleton
**Source:** `scripts/lib/website-claims.mjs:452-530` and `check-website-claims.mjs:57-73`: `[tag]` problems, counted pass line, planted self-check before the real scan, empty input fails, stated skip below Astro floor.

### Banned phrases
**Source:** `BANNED_WORDS` at `website-claims.mjs:103`. All playground copy (outside `/docs/`) is scanned (guarantee, compliant, battle-tested, certified, bulletproof and inflections). Say "evaluation", state that enforcement is on the server.

### Fact literals
Any version, package count, gate count or pending count shown must come from `readFacts`; a hand-typed literal fails `[fact-literal]`.

### Imports (house style, AGENTS §1)
`import * as Effect from "effect/Effect"`, `import * as Layer from "effect/Layer"`; named imports from `@qadi/core`; no `import { Effect } from "effect"`. No `async`/`await` in effectful code, no `Date.now`, no `console.*` in `engine.js` (the browser page script and worker are outside `packages/*/src`, but keep to the banned-sinks scan).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `playground/worker.js` | worker | postMessage request-response | No worker exists in the repo; use RESEARCH-less decisions D-12 (`ready`, 20 s load cap, 3 s run cap, terminate and respawn). |
| page script (form wiring, Ctrl+Enter, aria-live) | script | event-driven | `compliance.astro` ships no script; `index.astro` has landing scroll scripts but they are not form-oriented. |
| `share.js` codec | utility | transform | Uses platform `CompressionStream("deflate-raw")`/`DecompressionStream`; nothing similar exists. |
| `[effect-isolation]` fingerprint | check | scan | Spike picks the fingerprint (for example `~effect/` type ids). |
| Tests for hostile vectors | test | transform | Newsroom tests show vitest layout only; vectors are new (D-14). |

## Cautions for the planner

- `compliance.astro:9` imports `../../../../stryker.audit.mjs` from the repo root: pages may read repo files at build time, but nothing from `scripts/lib` may reach the client bundle.
- `AGENTS.md`, `CONTRIBUTING.md`, `scripts/check-house-style.mjs`, `scripts/check-package-install.mjs` and the listed docs pages are never edited in this phase (the sink scan therefore lives in the website vitest suite).
- The `PRODUCT.md` edits are at line 30 (packed tarballs) and line 36 (no evaluator exists yet); not read here, so confirm exact wording before editing.
- `apps/website/dist` exists in the worktree; run `pnpm website` before any bundle measurement.

## Metadata

**Analog search scope:** `apps/website/src`, `packages/core/src`, `scripts/`, `scripts/lib/`, `examples/effect-ui-newsroom/`, `spec/`
**Files scanned:** about 20
**Pattern extraction date:** 2026-12-05
