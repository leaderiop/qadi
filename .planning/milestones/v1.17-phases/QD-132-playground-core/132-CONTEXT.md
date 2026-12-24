# Phase 132: Playground core - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning
**Mode:** smart discuss under /gsd-autonomous: every answer below was decided autonomously (recommended option taken,
most complete design that the v1.16 ownership boundary allows).

<domain>
## Phase Boundary

A visitor on `/playground/` edits a policy (JSON), a subject (JSON), a resource (JSON) and an action, runs it (button or
Ctrl+Enter) and sees the decision, the trace and the explanation, all computed in the browser by the real `@qadi/core`
build from `main`. Hostile input yields a readable refusal and never a hang, a crash, a raw `RangeError` or code
execution. Four to six presets are offered and the claims gate evaluates each one in Node. A state can be shared by URL
and is decoded through the same guarded path. The route loads lazily within a 200 KB gzip budget, Effect stays out of
the landing bundle, and both facts are measured and recorded. `PRODUCT.md` stops saying that no evaluator exists.
Requirements: PLAY-01..05.

Required plan order (roadmap): spike, then the engine, then the route, presets and share link, then the claims gate's
preset check and the budget measurement.

Not in this phase:
- the assertions table, the trace diff, the reverse query, the SQL tab and CodeMirror (Phase 133);
- the landing's "Open the playground" CTA and any landing embed (Phase 134);
- "open in playground" links from the docs (Phase 136);
- a site-wide CSP;
- any edit to a v1.16-owned file: AGENTS.md, CONTRIBUTING.md, `scripts/check-house-style.mjs`,
  `scripts/check-package-install.mjs`, `docs/packages/devtools.md`, `docs/reference/upgrading.md`,
  `concepts/decision-lifecycle.md`, `docs/packages/audit/capabilities.md`;
- `.changeset/`, and any release.

</domain>

<decisions>
## Implementation Decisions

### Spike and fallback (plan 1)
- **D-01 The spike is the walking skeleton:** plan 1 is not throwaway. It adds the website dependencies (D-04) and the
  `lib/` build wiring (D-05), and writes a minimal `/playground/` page whose module worker runs the default preset
  through `fromJson` → `decide` → `renderTrace`, with `renderExplanation(explain(policy))` beside it. It then builds the
  site and measures. On a pass, later plans grow these same files. On a fail, the fallback (D-03) reuses them. Its
  SUMMARY records every measurement with the exact commands, the date and the resolved `effect` version.
- **D-02 Spike pass criteria:** all of the following must hold.
  - The route's total JS (D-27) is at most 200,000 bytes gzip. The engine-and-worker share is recorded separately as
    Phase 133's headroom (133 must fit CodeMirror and the tabs under the same budget).
  - A cold first decision (worker spawn, module load, evaluate) completes in at most 1,500 ms after Run on unthrottled
    desktop Chromium in Playwright. The median of 5 runs is recorded, plus a 4x CPU-throttle figure for information.
  - `decide` yields a renderable trace and explanation for the hero's editor (Allow) and anonymous (Deny) scenarios.
  - `astro build` resolves `@qadi/core` to `packages/core/lib`. The bundle and its sourcemaps name no
    `packages/core/src` path, and exactly one copy of `effect` is bundled.
  - The three hostile vectors (D-14) each yield a refusal through the guarded decode within 1,000 ms in Node.
  - Astro 7.3 builds a module worker (`new Worker(new URL(…, import.meta.url), { type: "module" })`).
  - The page runs under the D-13 CSP with no violation.
  - `astro check` reports a planted type error in the `// @ts-check` engine module (D-06), which proves the JS engine
    is type-checked.
- **D-03 Fallback trigger and shape:** the fallback applies if any D-02 criterion fails and the spike cannot fix it
  within the plan, for example by narrowing imports or making a config change.
  - The fallback is a viewer of scenarios that the same engine pre-computes in Node at build time (Astro frontmatter),
    rendered statically. Visitors pick a preset; there is no free editing, and a share link is `#preset=<id>` only.
  - The phase then stops after plan 1. Its SUMMARY names the failed criterion, and REQUIREMENTS.md and ROADMAP.md are
    amended in the same change: PLAY-01's free editing, PLAY-02's hostile-input path and PLAY-04's state link are
    re-scoped and recorded.
  - Nothing ships a second evaluator: the viewer's numbers come from `decide`.

### Build wiring
- **D-04 Website dependencies:** `@qadi/core: workspace:*` and `effect: catalog:` are direct dependencies of
  `@qadi/website`. Dev dependencies are `vitest: catalog:` and `@playwright/test: 1.65.0`, the pin
  `examples/effect-ui-newsroom` already uses. No other package is added:
  - no UI framework;
  - no compression library: `CompressionStream`/`DecompressionStream` are platform APIs, and the main thread must not
    load Effect (D-12), so Effect-native encoding there is ruled out;
  - no editor: Phase 133 owns CodeMirror;
  - no JSON parser.
- **D-05 `lib/` resolution, never a `src` alias:**
  - Vite resolves `@qadi/core` through its `exports` map to `lib/index.js`, which ships.
  - The website's `dev`, `build` and `typecheck` run core's build first (`pnpm --filter @qadi/core build`, an
    incremental `tsc -b` that does nothing when `lib/` is fresh).
  - Use `predev`/`prebuild`/`pretypecheck` if the spike shows pnpm 10.17 runs pre-scripts under this repo's config;
    otherwise chain explicitly inside each script.
  - `vite.resolve.dedupe: ["effect"]` keeps one Effect instance.
  - There is no alias to `packages/core/src`: the playground must show what would ship, not unshipped source.

### Engine (PLAY-01, PLAY-02)
- **D-06 One module, plain JS:**
  - `apps/website/src/playground/engine.js` is the only module that imports `@qadi/core`. It is `// @ts-check`
    JavaScript with JSDoc types, and type-checked by `astro check`.
  - Why JS: the claims gate imports it with plain `node` on the 22.12.0 CI leg, which cannot import `.ts`. The site
    already follows this pattern: `landing-content.js` is shared by the browser bundle and that gate.
  - It uses namespace `effect/*` imports and named imports from the `@qadi/core` root, in the house style.
  - It exports `runPlayground({ policy, subject, resource, action })`. The four inputs are strings, and the function
    returns `Effect.Effect<PlaygroundOutcome>`: it never fails, holds every refusal or failure as a value, and needs no
    services. Its callers run it with `Effect.runPromise`: the worker, the build-time render, the claims gate and the
    tests.
- **D-07 Decode only through core's untrusted-decode path:**
  - Policy: `fromJson(text)`.
  - Subject: `untrustedDecoder(AuthSubjectWire, { unknownKeys: "refuse" }).decodeText(text)`, then `makeSubject`.
    `decodeAuthSubject` takes a value, not text, and composing these public pieces is the same recipe without any
    `JSON.parse` of the website's own.
  - Resource: `untrustedDecoder(ResourceWire, { unknownKeys: "refuse" }).decodeText(text)`.
  - Action: a plain string, where empty means no action.
  - The website never calls `JSON.parse`, `Schema.decode*` or `Schema.decodeUnknown*` on visitor text.
- **D-08 Wiring is exactly "nothing wired":**
  - `decide(policy, { resource, action })` is provided with `Layer.merge(EvaluationServicesNone,
    currentSubjectLayer(subject))` and nothing else.
  - Every port answers with its fail-closed default (`RelationshipResolverNever` and the others), and subject attributes
    are read from the subject, as `PortAccess.ts` does before it asks a resolver.
  - No `attributeResolverFromRecord`, no fixture resolver and no per-preset wiring, so "unwired resolver denies" is the
    real default and not a staged one.
  - Decided autonomously: this overrides the research note that suggested wiring an attribute resolver from the
    subject.
- **D-09 Outcome is plain, cloneable data:** a closed union that crosses `postMessage` without Effect classes.
  - `Decided`: verdict `Allow` or `Deny`, `trace` (core's `renderTrace` text), `explanation` (core's
    `renderExplanation(explain(policy))`), the allow's visible fields and obligations when present, and a deny's
    `reason`.
  - `Refused`: which input (`policy`, `subject`, `resource`, `action`), why (`TooLarge`, `NotJson`, `TooDeep`,
    `Malformed`), and a readable `message` (the parser's text, the depth bound, or the `SchemaError` issue text with its
    path).
  - `Failed`: an evaluation error's `_tag` and message (`PolicyTooDeep`, `MissingResource`, …). This is shown as a
    failure, never as a deny.
  - `durationMillis` and `evaluationId` are never shown, so the output is deterministic. There is no formatting logic
    beyond projecting core's own renderers.
- **D-10 One pre-decode bound, named and tested:**
  - Each input over 65,536 UTF-16 code units is refused as `TooLarge` before decoding. The message gives the length and
    the limit.
  - This is the engine's one check of its own. It bounds work and has nothing to do with authorization.
  - Boundary cases are tested at exactly the limit and at the limit plus one.
- **D-11 Banned sinks, scanned:** a website test scans `apps/website/src/playground/**` and the page's own script.
  - It fails on any of these: `JSON.parse`, `Schema.decode`, `eval(`, `new Function`, `innerHTML`, `outerHTML`,
    `insertAdjacentHTML`, `document.write`, `setAttribute("on…")`, and string `setTimeout`/`setInterval`.
  - A planted file proves that the scan bites.
  - The scan sits in the website suite because `check-house-style.mjs` is v1.16-owned.

### Hostile input and isolation (PLAY-02)
- **D-12 Evaluation runs in a module worker:**
  - The page script never imports Effect or `@qadi/core`; only the worker graph does, so the main thread stays
    Effect-free and responsive.
  - The worker posts `ready` after its imports. Loading is capped at 20 s ("The evaluator did not load", with a retry).
  - A run is capped at 3 s from the moment it is posted to a ready worker. On timeout the worker is terminated and
    respawned on the next interaction, and the message reads "Evaluation stopped after 3 s".
  - A worker `error` event renders as a readable `Crashed` row and never as a blank panel.
- **D-13 Text nodes only, CSP on the page:**
  - All output is written with `textContent` or text nodes. Policy names, roles and messages are visitor text.
  - `/playground/` carries its own `<meta http-equiv="Content-Security-Policy">` with no `'unsafe-eval'`, no
    `'unsafe-inline'` scripts, `worker-src 'self'` and `connect-src 'self'`, plus whatever the shared fonts need.
  - The page keeps its scripts external, so no inline-script hash is needed.
  - Astro's site-wide `security.csp` is not adopted here (deferred): it would change every Starlight and landing page.
- **D-14 Hostile vectors pinned twice:** vitest runs these through the engine in Node, and Playwright runs them through
  the UI.
  - The vectors:
    - a wrong field (excess property);
    - a policy nested 50,000 levels, both as arrays and as `allOf` objects;
    - a 5 MB string as a whole input (`TooLarge`);
    - a 60,000-character string inside an otherwise valid policy (under the cap: decoded or refused by core, within
      time);
    - text that is not JSON;
    - a `__proto__` key.
  - Each must give a `Refused` row, or a `Decided`/`Failed` row where core accepts the input.
  - Each must also produce no `pageerror`, no `RangeError` in the console, and no CSP violation, and the page must stay
    interactive. In Node, each must finish within 1,000 ms.

### Route and interface (PLAY-01, PLAY-05)
- **D-15 A standalone Astro page:**
  - `apps/website/src/pages/playground.astro` uses the shell of `compliance.astro` (`HeadFonts`, `SiteNav`, DESIGN.md
    tokens). It is not a Starlight page and uses no UI framework.
  - It is a `<form>` with labelled controls: three `<textarea>`s (policy, subject, resource), a single-line action
    `<input>`, a preset `<select>`, a Run button (submit), a "Copy link" button, and the result region.
  - Ctrl+Enter, or Cmd+Enter on macOS, runs from any field. A plain textarea keeps Tab moving focus, so there is no
    keyboard trap.
- **D-16 Lazy by interaction, with a pre-rendered default:**
  - The page HTML ships with the default preset's result, computed at build time in Astro frontmatter by the same
    `runPlayground`. The page reads correctly before any JS runs, and no Effect is loaded to show it.
  - The worker is created on first interaction (focus or input in a field, Run, a preset change, Copy link) or at once
    when the URL carries a fragment.
  - Choosing a preset fills the fields and runs.
  - A `<noscript>` line says that editing needs JavaScript.
- **D-17 Labels:**
  - The trace panel is headed as the developer view, with one sentence saying that a server built with `@qadi/http`
    sends a denied client `AccessDeniedPublic`, without this trace.
  - The page says it evaluates `@qadi/core` built from `main`, with the last npm release and the pending-change count.
    Both come from `readFacts` and reuse `formatDocsBanner`'s wording; when nothing is pending it says `main` matches npm
    `{version}`.
  - One line states the wiring: no resolvers are wired, so every port gives its fail-closed answer.
  - Output is called "evaluation", and enforcement is said to happen on the server.
  - All copy passes the claims gate's banned-phrase family, which covers every page outside `/docs/`.
- **D-18 Accessibility:**
  - Every control has a visible label.
  - The result region is `aria-live="polite"`, and loading and timeout states are announced.
  - A refusal sets `aria-invalid` on the offending field and links its message with `aria-describedby`.
  - Focus stays where the visitor ran from.
  - The verdict is stated in words (Allow/Deny/Refused/Failed), not by colour alone.
  - The keyboard hint for Ctrl+Enter is visible.
- **D-19 Navigation:**
  - "Playground" joins the docs header (`components/Header.astro`) and the `SiteNav` link lists of the standalone pages,
    with `aria-current` on `/playground/`.
  - The landing hero CTA is Phase 134's; this phase adds only the nav entry, a minimal hunk.

### Presets (PLAY-03)
- **D-20 One presets file:** `apps/website/src/data/playground-presets.json`, the path the claims gate already probes.
  - Each entry: `{ id, title, summary, policy, subject, resource, action, expect }`.
  - `policy`, `subject` and `resource` are JSON values (the encoded forms); `action` is a string, possibly empty;
    `expect` is `"Allow"` or `"Deny"`.
  - The page shows each value with `JSON.stringify(value, null, 2)`, which is encoding, not decoding.
  - Every evaluation goes through `runPlayground` on that text, exactly as a visitor's would.
- **D-21 Six presets, in order:**
  1. `editor-reads-title`: Allow. This is the hero's `canReadTitle`, `allOf(hasRole("editor"),
     hasPermission(doc:read, { fields: ["id","title"] }))`, for `u1` with `editor` and `doc:read`.
  2. `anonymous-denied`: Deny. Same policy, anonymous subject.
  3. `unwired-resolver-denies`: Deny. A `hasRelationship` policy that the unwired `RelationshipResolverNever` refuses.
  4. `suspended-editor-refused`: Deny. `rules` with a deny that overrides a permit, on a subject attribute.
  5. `author-edits-own-draft`: Allow. The subject id is matched against a resource attribute.
  6. `publish-needs-action`: Deny for an action other than `publish`. It exercises the action field.

  Default: preset 1. The exact JSON of presets 3–6 is the planner's, provided each returns its `expect` and the set
  keeps both verdicts.
- **D-22 Tied to the landing:**
  - A website test builds `canReadTitle` with the builders the hero shows (the region `landing-samples.md` pins) and
    requires `toJsonValue` of it to equal presets 1 and 2's `policy`.
  - The claims gate requires preset 1's `expect` to equal `arch[0].allow` and preset 2's to equal `arch[1].allow`.
  - The landing's hand-typed scenario and the live preset therefore cannot drift apart.
- **D-23 Claims gate `[presets]`:** the stated skip line is replaced by a real check that runs before the runtime skip,
  as `[api-name]` does. It reads `@qadi/core`'s `lib/` built by `pnpm typecheck`. It fails when:
  - the file is missing;
  - there are fewer than 4 or more than 6 entries;
  - an `id` repeats;
  - a required id (1, 2 or 3) is missing;
  - the set lacks one of the two verdicts;
  - any preset is `Refused` or `Failed` through `runPlayground` in Node;
  - any decided verdict differs from `expect`;
  - D-22's landing tie breaks.

  Planted self-check cases cover each rule, in the house skeleton.

### Share by URL (PLAY-04)
- **D-24 Two fragment forms:**
  - When the fields equal a preset exactly, the link is `#preset=<id>`: short, and usable by later docs links.
  - Otherwise it is `#v1.<base64url(deflate-raw(text))>`, where `text` is a `URLSearchParams` string with exactly the
    keys `p`, `s`, `r` and `a`. It is built with `CompressionStream("deflate-raw")`.
  - The container is parsed by `URLSearchParams`, so there is no JSON, no recursion and no Effect on the main thread.
    The field texts are then decoded only by `runPlayground` in the worker.
- **D-25 Guarded open, fallback to the default:**
  - The fragment is refused if it is over 32,768 characters, if its base64url is invalid, if decompression fails or
    passes 270,000 bytes (counted while streaming, then aborted: no decompression bomb), if the version is unknown, if
    any key is unknown, missing or duplicated, or if the preset id is unknown.
  - It is also refused if `runPlayground` refuses any field.
  - In each case the default preset loads, and a readable error names the cause (including the engine's own refusal
    message).
  - A shared state that decodes but fails evaluation, such as `MissingResource`, is valid and opens as shared.
  - `hashchange` re-runs the same path.
- **D-26 Copy link:**
  - The fragment is written with `history.replaceState` and copied with `navigator.clipboard.writeText`.
  - If the clipboard is refused, the link appears in a read-only, pre-selected field.
  - A link over the 32,768 cap is not produced; a readable message says the state is too large to share.

### Budget and Effect isolation (PLAY-05)
- **D-27 Budget definition:**
  - The sum of zlib-default gzip sizes of every JS file reachable from `dist/playground/index.html` is at most 200,000
    bytes. Reachable means the script tags, `modulepreload` links, then the transitive closure of chunk references
    (static, dynamic and the worker URL), including the worker graph.
  - The closure follows any `_astro/<file>.js` filename that appears in a chunk's text. This over-approximates, which
    is safe for a budget.
  - The initial (pre-interaction) JS is reported separately. CSS is not budgeted.
- **D-28 Effect isolation:**
  - An Effect fingerprint, which the spike picks from runtime strings that survive minification (for example the
    `~effect/` type ids), must appear in the worker graph. This positive control fails the check if the fingerprint goes
    stale.
  - It must appear in no chunk reachable from any built page's scripts, the landing included, nor in the playground
    page's own initial chunks.
  - This is stronger than "the landing contains no Effect", at the same cost.
- **D-29 Gated and recorded:**
  - Both checks are new families of the claims gate, `[playground-budget]` and `[effect-isolation]`. They run after the
    `dist/` read, with their logic in `scripts/lib/website-bundle.mjs` and planted cases: over budget, Effect in a
    landing chunk, fingerprint missing from the worker, empty closure.
  - Every run prints the measured figures (initial, total, of 200,000).
  - The first real measurement is recorded with its date in the script (as `CLAIM_FLOOR` is) and in the phase SUMMARY.
- **D-30 PRODUCT.md:**
  - Line 36's "no live in-browser policy evaluator exists yet" sentence is replaced by a true one: `/playground/`
    evaluates policies with `@qadi/core` built from `main`, in the visitor's browser, and everything else is static.
  - Line 30's "type-checked against the library's own package sources" becomes the packed tarballs. This has been stale
    since Phase 131 (NPMD-03) and is the same file and the same FACT-06 rule, so it is corrected here.
  - DESIGN.md gains a short playground component entry only if the UI-SPEC introduces new component patterns.

### Tests and gate bookkeeping
- **D-31 The website gets its own suite:**
  - Following the precedent of `examples/effect-ui-newsroom`, `apps/website` gets `vitest.config` and `test/`, run by
    `vitest run`.
  - It also gets a Playwright e2e against `astro preview` of the built `dist/`, run by a small runner that installs
    Chromium, the same way the newsroom's `scripts/e2e.mjs` does.
  - The website `check` becomes core build → `astro check` → `vitest run` → `astro build` → e2e, so it runs in
    `pnpm website` (gate 26) on every leg that builds the site.
  - The root vitest `projects` stay `packages/*`, so coverage thresholds are unchanged.
- **D-32 Equality is pinned at both layers:**
  - In vitest, for every preset, `runPlayground` equals a reference written directly against core (`fromJsonValue` of
    the preset, then `decide` with the same layers, `renderTrace`, `renderExplanation`). The comparison covers verdict,
    trace text and explanation, which proves the engine adds nothing.
  - In Playwright, for every preset, the browser's rendered verdict, trace and explanation equal `runPlayground`'s result
    computed in the test's Node process. This is PLAY-01's "browser path equals Node evaluation".
  - Playwright also covers: Ctrl+Enter; D-14's vectors; share round trip with `#v1.` and `#preset=`; malformed and
    hostile fragments; the pre-rendered default equalling a live run; no CSP violation; `/` loading no worker or Effect
    chunk.
- **D-33 No new `pnpm check` step:**
  - The DoD rows for `pnpm website` (gate 26) and `pnpm spec:website-claims` are amended in place, each with a Revision
    bump and one history line.
  - A CCR is reserved with `node scripts/next-id.mjs CCR` and recorded in `spec/README.md`.
  - `node scripts/check-dod-table.mjs` must stay green.
  - REQUIREMENTS.md marks PLAY-01..05 complete at verification.

### Claude's Discretion
- File and component names inside `apps/website/src/playground/`.
- Layout and styling within DESIGN.md's tokens; the UI-SPEC decides the visual detail.
- Exact error copy, as long as it is readable and passes the banned-phrase family.
- The Effect fingerprint string (spike).
- The JSON of presets 3–6 within D-21.
- How the e2e runner and the preview server are started.
- Whether the build-time default render and the worker share a small adapter module.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `@qadi/core` root (`packages/core/src/index.ts`) has all of these:
  - decoding: `fromJson`/`fromJsonValue`/`toJsonValue` (`Policy.ts:1033`), `untrustedDecoder`/`MAX_DECODE_DEPTH`
    (`UntrustedDecode.ts`, depth bound 256, strict `onExcessProperty: "error"`), `AuthSubjectWire`/`decodeAuthSubject`
    (`AuthSubjectWire.ts`, permissions are `"type:action"` strings), `ResourceWire` (`Schema.JsonObject`), `makeSubject`;
  - evaluation: `decide` (`Qadi.ts:74`, options `resource`, `action`, `maxDepth` default 64), `EvaluationServicesNone`
    (every port's fail-closed default plus `EvaluationIdLive`), `currentSubjectLayer`;
  - rendering: `renderTrace` (`Decision.ts:552`), `explain`/`renderExplanation` (`Explanation.ts`);
  - errors: `PolicyNotJson`, `PolicyDecodeTooDeep`.
- `Allow` has `trace`, `visibleFields`, `durationMillis`; `Deny` has `trace`, `reason`, `durationMillis`. Never show
  `durationMillis`.
- `scripts/lib/website-facts.mjs`: `readFacts`, `formatDocsBanner` (from Phase 131, used by `src/route-middleware.ts`),
  and `workspaceRoot`.
- `scripts/check-website-claims.mjs:115-120` holds the `[presets]` stated skip that D-23 replaces. `[api-name]` already
  imports `landing-content.js` with plain `node`, before the runtime skip: the pattern for importing `engine.js`.
- `apps/website/src/data/landing-content.js`: `arch[0]` (editor, `allow: true`) and `arch[1]` (anonymous,
  `allow: false`); the hero `lines` and its compiled mirror `apps/website/src/data/landing-samples.md`.
- `examples/effect-ui-newsroom`: precedent for a private app's own `check` with vitest, Playwright 1.65.0 and
  `scripts/e2e.mjs` (installs Chromium, reads the CI matrix), and `test/Bundle.test.ts`.

### Established Patterns
- Gates follow one skeleton: `[check-name]` problems, a counted pass line, a planted self-check before the real scan, a
  stated skip below Astro's floor, and empty input fails.
- Standalone pages (`compliance.astro`) read facts in frontmatter and hold no hand-typed numbers. Nothing from the facts
  module reaches the client bundle.
- `@qadi/core` is `sideEffects: false` and its `exports` map points `import` at `./lib/index.js` (`bun` → `src` is not
  used by Vite).

### Integration Points
- `apps/website/package.json` (dependencies, scripts), `apps/website/astro.config.mjs` (`vite.resolve.dedupe`, worker
  format), the new `src/pages/playground.astro`, `src/playground/`, `src/data/playground-presets.json`,
  `src/components/Header.astro`, and the `SiteNav` link lists.
- `scripts/check-website-claims.mjs` plus the new `scripts/lib/website-bundle.mjs`; the preset logic either in
  `scripts/lib/website-claims.mjs` or a sibling lib.
- `spec/process/definitions-of-done.md` (gate 26 and website-claims rows), `spec/README.md` (CCR row),
  `pnpm-lock.yaml`.
- CI matrix `node-version: ["22.12.0", "26"]` (`.github/workflows/check.yml:59`). Both legs build the site, so both run
  the e2e.

</code_context>

<specifics>
## Specific Ideas

- Contradictions with the roadmap and research, all resolved above:
  - **Subject decoding (D-07):** no public text decoder exists for subjects. `decodeAuthSubject` takes a value, and the
    research's `decodeAuthSubject(JSON.parse(text))` would `JSON.parse` visitor text outside the guard. The public
    `untrustedDecoder` + `AuthSubjectWire` + `makeSubject` covers it. No core change is needed.
  - **The engine cannot be TypeScript (D-06):** the roadmap's "pure function" engine must be importable by the claims
    gate on Node 22.12.0, which cannot import `.ts`.
  - **Resolver wiring (D-08):** the research's suggested `attributeResolverFromRecord` would wire a resolver; the
    playground wires none.
  - **`PRODUCT.md` line 30 is false since Phase 131 (D-30).**
- The core-and-effect path was measured at about 68 KB gzip and lean CodeMirror at about 113 KB (research, esbuild,
  2026-12-05). Phase 133 has to fit CodeMirror, `diffTraces`, `decideSubjects` and `@qadi/predicate-sql` into what
  remains of 200 KB, so the spike records the real headroom.

</specifics>

<deferred>
## Deferred Ideas

- CodeMirror, the assertions table, the trace diff, the reverse query and the SQL tab: Phase 133.
- The landing's "Open the playground" CTA and replacing the landing's hand-typed `arch` traces with build-time engine
  output: Phase 134.
- Docs "open in playground" links (`#preset=<id>` is ready for them): Phase 136.
- A site-wide CSP through Astro's `security.csp`: its own change, reviewed across the Starlight and landing pages.
- A property test of `runPlayground` against direct `decide` over generated policies, and a port-fixture editor
  (relationship edges, history events) for ReBAC and history demos.
- Showing each preset's TypeScript builder form beside its JSON.

</deferred>
