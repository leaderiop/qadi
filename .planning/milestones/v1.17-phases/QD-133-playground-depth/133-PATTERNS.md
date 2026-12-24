# Phase 133: Playground depth - Pattern Map

**Mapped:** 2026-12-06
**Files analyzed:** 17 (new or modified)
**Analogs found:** 17 / 17 (all in-repo, git-tracked source under `apps/website` and `scripts/lib`; no gitignored mirrors named)

All paths are relative to the worktree `/Users/mohammadalmechkor/Projects/Perso/qadi-website`. Line numbers come from this pass; re-grep before relying on an exact line.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `apps/website/src/playground/engine.js` (add `runAssertions`, `runDiff`, `runWhoCan`, `runSql`) | service | request-response (pure Effect, closed outcome union) | itself: `runPlayground` (l.~150-215) | exact |
| `apps/website/src/playground/worker.js` (kind dispatch, baseline slot) | worker | event-driven (postMessage) | itself (60 lines) | exact |
| `apps/website/src/playground/page.js` (tabs, lifecycle per tab, editor toggle) | component/controller | event-driven | itself (461 lines) | exact |
| `apps/website/src/playground/view.js` (table/list views per tab) | utility | transform (outcome to text) | itself: `verdictView`, `panelsView`, `lifecycleView` | exact |
| `apps/website/src/playground/editor.js` (new, CodeMirror loader and mirror) | component | event-driven, lazy `import()` | `page.js` lazy worker start | role-match |
| `apps/website/src/playground/tabs.js` (new, optional split) | component | event-driven | `page.js` field/lifecycle helpers | partial |
| `apps/website/src/playground/share.js` | utility | transform | unchanged unless fields added (deferred: no `#v2.`) | n/a |
| `apps/website/src/pages/playground.astro` | page | request-response (static) | itself | exact |
| `apps/website/src/data/playground-presets.json` (+`assertions`, `subjects`) | config/data | batch | itself (8 keys per preset) | exact |
| `apps/website/test/engine.test.ts` (extend) / new `engine-workbench.test.ts` | test | request-response | `engine.test.ts` + `reference.ts` | exact |
| `apps/website/test/hostile.test.ts` (extend) | test | request-response | itself | exact |
| `apps/website/test/presets.test.ts` (extend) | test | batch | itself | exact |
| `apps/website/test/sinks.test.ts` (new files covered) | test | transform (AST scan) | itself | exact |
| `apps/website/e2e/*.spec.ts` (new `workbench.spec.ts`, `editor.spec.ts`; edit existing) | test | e2e | `playground.spec.ts`, `states.spec.ts`, `hostile.spec.ts`, `csp.spec.ts` | exact |
| `scripts/lib/website-presets.mjs` | utility (claims gate) | batch | itself | exact |
| `scripts/lib/website-bundle.mjs` | utility (claims gate) | batch | itself | exact |
| `apps/website/package.json` | config | n/a | itself | exact |

## Pattern Assignments

### `apps/website/src/playground/engine.js` (service, request-response)

**Analog:** same file, `runPlayground`. New functions copy it one for one.

**Header and imports** (l.1-36): `// @ts-check`, plain JS with JSDoc, namespace imports for `effect/*`, named from `@qadi/core`. Add `diffTraces`, `flippedAt`, `tracePathKey`, `decideSubjects`, `toPredicate` from `@qadi/core`, `compileSql` from `@qadi/predicate-sql`. No `.ts` extensions: engine imports `./view.js`.
```js
import { AuthSubjectWire, EvaluationServicesNone, ResourceWire, currentSubjectLayer, decide, explain, fromJson,
  makeSubject, renderExplanation, renderTrace, untrustedDecoder } from "@qadi/core";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Match from "effect/Match";
import * as Result from "effect/Result";
import { capitalized } from "./view.js";
```

**Bound and decoders** (l.~85-92): reuse, do not redeclare.
```js
export const MAX_INPUT_LENGTH = 65_536;
const subjectDecoder = untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" });
const resourceDecoder = untrustedDecoder(ResourceWire, { unknownKeys: "refuse" });
```

**Refusal constructors** (l.~94-140): `refused(input, reason, message)`, `lengthRefusal`, `tooDeep`, `policyRefusal` (Match.tag chain on `fromJson` failure), `decodeRefusal` (Match.tag chain on `UntrustedRefusal`), `failed(error, message)`. Extend `PlaygroundField` and `RefusalReason` typedefs for D-02a (`TooMany`; fields `assertions`, `subjects`); keep `Match.tag` chains plus `Match.exhaustive`, not `tagsExhaustive({...})` (comment at l.~118 explains JS widening).

**Core pattern** (l.~165-215): order is lengths, then policy, subject, resource; first refusal wins; `Effect.fn("playground.run")` with JSDoc-typed generator param; failures from `Effect.result` become values; services supplied with `Layer.merge(EvaluationServicesNone, currentSubjectLayer(subject))`.
```js
const decision = yield* Effect.result(
  decide(policy.success, { resource: resource.success, ...(input.action === "" ? {} : { action: input.action }) }).pipe(
    Effect.provide(Layer.merge(EvaluationServicesNone, currentSubjectLayer(subject))),
  ),
);
if (Result.isFailure(decision)) return failed(decision.failure._tag, decision.failure.message);
```
Name the new ones `Effect.fn("playground.runAssertions")` etc. Each row of assertions and each subject of who-can repeats subject decode via `subjectDecoder.decodeText` and a per-row `Refused`/`Failed` value (D-06, D-11: failures shown, never dropped). Check count caps (20 rows, 100 subjects) before any decode, as `lengthRefusal` precedes decode. SQL: run `toPredicate` with `currentSubjectLayer`, then `compileSql` with the dialect; map `PredicateNotRenderable` and other refusals to `NotCompilable { error: _tag, message }`.

**Promise wrapper** (end of file): `export const runPlaygroundPromise = (input) => Effect.runPromise(runPlayground(input));`. Add promise twins only where the claims gate or tests need them (gate needs assertions/subjects/SQL for D-07/D-07a).

**Testing analog:** `apps/website/test/engine.test.ts` l.1-80 (see below).

---

### `apps/website/src/playground/worker.js` (worker, event-driven)

**Analog:** same file.

**Imports and ready** (l.1-17): only `effect/Effect` and the engine; `globalThis.postMessage({ type: "ready" })` after imports.

**Request guard + defect reply** (l.19-60): a hand-written `isRequest` type predicate over `unknown`; a non-request still answers `{ type: "defect", id?, message }` so the page shows Crashed instead of waiting out the cap; run with `Effect.runPromise(...).then(ok, defect)`.
```js
globalThis.addEventListener("message", (event) => {
  const data = event.data;
  if (!isRequest(data)) {
    globalThis.postMessage({ type: "defect",
      ...(typeof data === "object" && data !== null && "id" in data && typeof data.id === "number" ? { id: data.id } : {}),
      message: "The worker received a request it could not read." });
    return;
  }
  const { id, input } = data;
  Effect.runPromise(runPlayground(input)).then(
    (outcome) => globalThis.postMessage({ type: "outcome", id, outcome }),
    (defect) => globalThis.postMessage({ type: "defect", id, message: defect instanceof Error ? defect.message : String(defect) }),
  );
});
```
New: add closed `kind` to the request (`run | assertions | diff | whoCan | sql | pin`), dispatch with `Match` (or a frozen table read via `Object.hasOwn`, per house style); unknown kind falls to the existing defect reply (IN-13). The baseline is one module-scope slot in the worker (D-09); note `let` is fine here (apps/website is not under the `packages/*` module-state gate). `type: "outcome"` reply should echo `kind` so the page can route it.

---

### `apps/website/src/playground/page.js` (controller, event-driven)

**Analog:** same file.

**Helpers** (l.19-48): `byId` throws if missing; `fieldById` asserts `HTMLInputElement | HTMLTextAreaElement`; `form instanceof HTMLFormElement` guard; `cardChild(selector)`. Copy these for tab panels, tab buttons, `#who-status`, the dialect select.
```js
const byId = (id) => { const element = document.getElementById(id);
  if (element === null) throw new Error(`playground: #${id} is missing`); return element; };
```
**Constants** (l.58-65): `LOAD_CAP_MILLIS = 20_000`, `RUN_CAP_MILLIS = 3_000`, `FIELD_IDS`; caps apply per request (D-02). Output only via `textContent`/`hidden`/`createElement` (D-04). Lifecycle states come from `view.js` `lifecycleView`/`lifecyclePanels`; reuse for every tab.

Read the rest of `page.js` (l.70-461: worker start on first interaction, request id correlation, cap timers, share/preset wiring) before planning edits; only l.1-70 were excerpted here. The editor loader hooks into the same "first interaction" idea but on `focusin` of a JSON field (D-14).

---

### `apps/website/src/playground/view.js` (utility, transform)

**Analog:** same file. Exports (l.30-273): `NO_DECISION`, `BUILT_CAPTION`, `capitalized`, `verdictView(outcome, builtAtBuildTime)`, `lifecycleView(kind, message)`, `lifecyclePanels(kind)`, `panelsView(outcome)`, `linkNotice`, `shareStatus`, `presetTexts(preset)`. Pure functions: plain data in, plain strings and state names out; shared by the page script and the Astro frontmatter. New per-tab view functions (assertion row marks Matches/Differs/Refused/Failed, who-can count line, diff rows, SQL answer) follow this: return data, never touch the DOM. `engine.js` imports `capitalized` from here, so keep `view.js` free of `effect`/`@qadi/core` imports (bundle isolation).

---

### `apps/website/src/pages/playground.astro` (page)

**Scoped styles and tokens** (l.67-175): one `<style>` block, custom properties on a root rule. Reuse: `--ink`, `--ink-raised`, `--hairline`, `--gold`, `--deny-red` (real Deny only), `--teal`, `--allow-green`, `--font-mono`; focus ring `outline: 2px solid var(--gold)` (l.135). Gold is for every non-decision state (D-06).

**CSP meta** (l.30-47, applied l.61 `<meta http-equiv="Content-Security-Policy" content={csp} />`): unchanged by D-17.
```js
const csp = ["default-src 'self'", "script-src 'self'",
  "script-src-attr 'unsafe-hashes' 'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com", "font-src https://fonts.gstatic.com",
  "img-src 'self' data:", "worker-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self'"].join("; ");
```
**Build-time result** (l.50-56): frontmatter runs `runPlayground` for preset 1 and throws if it disagrees with `expect`; keep it. Result tab content stays exactly this markup (`#verdict`, `#explanation`, `#trace`).

**Markup conventions** (l.668-700): `<form id="playground" novalidate>`, `<section aria-labelledby="...">`, label + `.hint` paragraph + `<textarea id=... wrap="off" readonly spellcheck="false" autocapitalize="off" autocorrect="off" autocomplete="off" aria-describedby="x-hint">` + `<p id="x-error" class="field-error" hidden>`. `readonly` and `disabled` are removed by the script on first interaction (so the no-JS state is honest). Live regions: `role="status" aria-live="polite"`. Page script is one line (l.804-806): `<script> import "../playground/page.js"; </script>`. Presets rendered with `presets.map(...)` plus a hidden `custom` option.

---

### `apps/website/src/data/playground-presets.json` (data)

Array of presets, keys in order `id, title, summary, policy, subject, resource, action, expect` (`PRESET_KEYS`). Required ids: `editor-reads-title`, `anonymous-denied`, `unwired-resolver-denies`; six in total, in the order asserted by `test/presets.test.ts`. Add `assertions` (2-4 rows `{ subject, expect }`) and `subjects` (array) per D-07/D-10; preset 1 (visible-fields restriction) must be a non-compilable SQL case, one other must compile (D-07a). Summaries are plain text, no backticks.

---

### `scripts/lib/website-presets.mjs` (claims gate, batch)

**Analog:** same file. Pattern: pure `checkPresets({ presets, outcomes, arch })` returning `[presets] ...` problem strings, `checkPresetText({ text, source, arch, run })` which runs the engine passed in (the file imports neither `effect` nor the engine), `loadAndCheckPresets`, plus a planted self-check (`ARCH`, a `preset(id, expect)` builder at l.~137+; see the rest of the file for the table that runs).
```js
export const PRESET_KEYS = Object.freeze(["id","title","summary","policy","subject","resource","action","expect"]);
...
} else if (expectValid && outcome.verdict !== preset.expect) {
  problems.push(`[presets] ${id}: expect is "${preset.expect}" but the engine decided "${outcome.verdict}"`);
}
```
Extend: add `assertions`/`subjects` to the key handling (decide whether `PRESET_KEYS` grows or they stay optional; D-07 says every preset gets them), pass new run functions (`runAssertions`, `runWhoCan`, `runSql`) alongside `run`, flag a row whose stored expectation disagrees with the real decision, and require at least one compiles and one non-compiles SQL preset (D-07a). For each new rule add a planted case in the self-check table (read l.137-296 for the exact planted-case shape before editing).

---

### `scripts/lib/website-bundle.mjs` (claims gate, batch)

**Analog:** same file.
- Constants: `PLAYGROUND_PAGE`, `PLAYGROUND_BUDGET = 200_000` (l.37; unchanged), `EFFECT_FINGERPRINTS`, `WORKER_SINKS`, `PLAYGROUND_MEASURED = Object.freeze({ date, initial, total, worker })` (l.258; re-record, D-18).
- `bundleFigures` (l.215-250) computes three closures over the page's roots: `static` (initial), `any` (total, includes dynamic imports and `new URL` worker refs), `main` (main thread). `worker = total - initial`. A dynamically imported editor chunk is already reached by `"any"`, so it counts toward `total` and also `main`; verify with a planted case that an `import("./editor...")` chunk is counted (D-18) and that a CodeMirror fingerprint on the landing or docs pages fails (D-19). Because `worker` is defined as total minus initial, editor chunks would be misfiled as worker; fix the figure (for example derive worker from the worker's own closure) or the `[effect-isolation]` positive control and `worker` figure mislead.
- `checkBundle` (l.270-340): `[playground-budget]` (missing page, no JS, missing chunks, total over budget), `[worker-sinks]` loop over `figures.files.total`, `[effect-isolation]` fingerprint checks including "by a dynamic import" message (l.315).
- Planted cases (l.340-491): synthetic site builder and helper
```js
const site = (patch = (s) => s) => patch({ pages: new Map([...]), chunks: new Map([...]), fingerprints: [FINGERPRINT, FINGERPRINT_TWO], budget: 10_000 });
const planted = (label, expect, patch) => ({ label, input: site(patch), expect });
export const BUNDLE_SELF_CHECK = Object.freeze([ planted("a clean site", [], undefined),
  planted("a total over the budget", "[playground-budget] total", (s) => ({ ...s, budget: 10 })), ... ]);
export const runBundleSelfCheck = () => ...
```
Add planted cases: editor chunk reached only by dynamic import is in `total`; editor chunk pushes total over budget; a CodeMirror fingerprint in a landing chunk fails; editor chunk holding `eval(` fails `[worker-sinks]`. Reminder: the embedded `FINGERPRINT` strings are synthetic, so a CodeMirror fingerprint needs its own constant and its own positive control (stale fingerprint check), mirroring l.303-306.

---

### `apps/website/package.json` (config)

Current scripts (all three build core first, which `@qadi/predicate-sql` also needs through `@qadi/core`):
```json
"predev": "pnpm --filter @qadi/core build",
"prebuild": "pnpm --filter @qadi/core build",
"pretypecheck": "pnpm --filter @qadi/core build",
"check": "pnpm typecheck && pnpm test && pnpm build && pnpm e2e"
```
Dependencies use exact pins for site libs (`"astro": "7.3.5"`, `"tailwindcss": "4.3.5"`) and `workspace:*` for `@qadi/core`. Add `"@qadi/predicate-sql": "workspace:*"` and the six CodeMirror/Lezer packages as exact pins (D-21, D-21a/b). Extend the three pre-scripts to `pnpm --filter @qadi/core --filter @qadi/predicate-sql build` (or two filters) only if predicate-sql resolves through its built `lib/` (confirm in `packages/predicate-sql/package.json` `exports`); this is the open item for the planner, since `engine.js` runs under bare `node` in the claims gate too.

---

### Vitest files in `apps/website/test`

**`engine.test.ts`** (analog, l.1-80): `Effect.runPromise(runPlayground(input))`; `type Outcome = Awaited<ReturnType<typeof run>>`; `decided()` narrowing helper that throws with the JSON of a non-decision; scenarios table; equality against core through `./reference.ts` (`reference({ policy, subject, resource, action })`); `toStrictEqual`. Policy built from core constructors and `toJsonValue`, `fromJsonValue` round trip. New tests (D-22): call `decideSubjects`, `diffTraces`, `toPredicate` + `compileSql` directly and compare with the engine functions' outcomes, via an extended `reference.ts`.
**`hostile.test.ts`** (D-23): add the same vectors for assertion rows, subjects array, baseline; same timing assertion (< 1,000 ms). Recipes in e2e `hostile.spec.ts` mirror the Node ones, so keep both tables in step.
**`presets.test.ts`** (l.20-45): `presets` read via `readFileSync(new URL("../src/data/playground-presets.json", import.meta.url))`, `decide(preset)` helper using `presetTexts`; pins the six ids in order and no backticks in summaries; add per-preset assertions/subjects checks and the SQL both-answers rule.
**`sinks.test.ts`**: `readdirSync` over source dirs and a TypeScript-AST scan with rules `json-parse, schema-decode, eval, new-function, inner-html, outer-html, insert-adjacent-html, document-write, set-attribute-on, string-timer, set-html`, with a planted table that must hit every rule. New playground files are picked up if the scan walks the directory; confirm it does (not read past l.50). Note `editor.js` will touch CodeMirror's DOM only through its API; `JSON.parse` is a flagged rule, so keep any parsing of visitor text in `engine.js`/core, not in `page.js` or `editor.js` (who-can textarea parsing happens in the engine).

---

### Playwright specs in `apps/website/e2e`

**Fixture** (`fixtures.ts`): every spec imports `{ test, expect }` from `./fixtures.ts`, never from `@playwright/test`. It re-exports `expect` and extends `test` with an auto fixture that calls `stubFontHosts(context)`; a spec that opens its own context must call `stubFontHosts(context)` itself (cold-start).
```js
export const stubFontHosts = async (context) => {
  await context.route("https://fonts.googleapis.com/**", (route) => route.fulfill({ contentType: "text/css", body: "" }));
  await context.route("https://fonts.gstatic.com/**", (route) => route.abort());
};
```
**Targeting the textareas today:** by id, `page.locator("#policy")`, `#subject`, `#resource`, `#action`, read with `.inputValue()` and written with `.fill(...)` (`playground.spec.ts` l.63, 97; `states.spec.ts`; `share.spec.ts`; `layout.spec.ts`), run with `#run`, preset with `#preset`, result via `#verdict` (`data-state`, `.word`, `.detail`, `.engine-text`), `#explanation`, `#trace`, `#visible-fields`, `#visible-row`, errors `#policy-error`, `aria-invalid`. `hostile.spec.ts` l.130 builds text in-page by evaluating on the element and asserts `instanceof HTMLTextAreaElement`; `layout.spec.ts` asserts the elements are textareas with `wrap=off`. Once CodeMirror is mounted on first focus, `fill` on a hidden textarea will not drive the editor: D-14 keeps the textarea as source of truth, so decide per spec: use the "Plain text editor" toggle (D-16) for text-editing specs and run the same ones in both modes, or type into `.cm-content`. The layout and hostile specs' `instanceof HTMLTextAreaElement` checks must continue to resolve the real textarea (keep the textarea in the DOM, visually hidden, not removed).
**Preset equality** (`playground.spec.ts` l.20-60): reads the presets JSON, builds `texts(preset)`, runs the real engine in Node, compares exact `textContent` per element. Copy for each tab (D-22). Imports `EFFECT_FINGERPRINTS` from the bundle lib and `runPlayground` from `../src/playground/engine.js`.
**CSP** (`hostile.spec.ts` l.1-8 declares `window.__cspViolations`; `csp.spec.ts` asserts zero violations): extend to load the editor, then assert zero violations (D-17). **Keyboard trap** pin: for each JSON field, focus, press Esc then Tab, assert focus left (D-15). **States** (`states.spec.ts`): per-tab lifecycle copy copies the "refused on its field" test shape (`#policy-error`, `aria-describedby="policy-hint policy-error"`).

---

## Shared Patterns

### Closed outcome unions, no throws across the worker
**Source:** `engine.js` typedefs l.38-90 and `worker.js`. `Refused | Decided | Failed` (plus `TooMany`, `Compiled`, `NotCompilable`); every failure is a value; `Effect.result` + `Result.isFailure`; only a library defect reaches the worker's `defect` reply. Apply to all four new engine functions and any new worker message.

### Text-node-only output
**Source:** `page.js` header comment and `view.js`. `textContent`, `hidden`, `createElement`; never `innerHTML`. Enforced by `test/sinks.test.ts` and `[worker-sinks]`. Apply to every tab and to the editor mirror.

### Pre-decode bound and decode path
**Source:** `engine.js` `MAX_INPUT_LENGTH`, `lengthRefusal`, `untrustedDecoder(..., { unknownKeys: "refuse" })`, `fromJson`. Every visitor text, including each assertion subject and the who-can array, goes through these; bound first.

### Effect isolation
**Source:** `website-bundle.mjs` `[effect-isolation]`. `view.js`, `page.js`, `editor.js` import no `effect`/`@qadi/*`; only `engine.js` and `worker.js` do. `diffTraces`, `decideSubjects`, `toPredicate`, `compileSql` stay in the engine.

### Gate self-checks with planted cases
**Source:** `website-bundle.mjs` `BUNDLE_SELF_CHECK`, `website-presets.mjs` self-check table. Every new rule lands with a planted bad case that must fail and a clean control that must pass.

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `apps/website/src/playground/editor.js` (CodeMirror mount, Mod-Enter keymap, mirror to textarea) | component | event-driven | No editor, no third-party UI lib, and no main-thread dynamic `import()` exists. Use RESEARCH.md; model the lazy-start timing on `page.js`'s lazy worker start. |
| Tablist (WAI-ARIA, manual activation) | component | event-driven | No tabs elsewhere on the site. Use 133-UI-SPEC.md; reuse `byId`/`fieldById` guard style and gold focus ring. |

## Metadata

**Analog search scope:** `apps/website/src/{playground,pages,data}`, `apps/website/{test,e2e}`, `apps/website/package.json`, `scripts/lib/website-{bundle,presets}.mjs`
**Files scanned:** about 25 (partial reads of `page.js` after l.70, `view.js` bodies, `sinks.test.ts` after l.50, `website-presets.mjs` l.140-296 not read)
**Pattern extraction date:** 2026-12-06
