<!-- Merged: the website branch (milestone v1.17) and main (milestone v1.16, shipped and archived) each wrote this file for their own milestone; both are kept below. -->

# Milestone v1.17 (website) — STACK

# Technology Stack

**Project:** Qadi website, milestone v1.17 "Website: Value and Truth"
**Researched:** 2026-12-05
**Scope:** only the stack additions and changes the new capabilities need. The existing site (Astro 7.3.5, Starlight 0.42.10, Tailwind 4.3.5, TypeScript 6.0.3 locally) and gates 14 and `check-website-doc-examples` are not re-researched.
**Overall confidence:** HIGH. Versions were checked against npm on 2026-12-05. Bundle sizes, linkinator behaviour and the Arabic OG render were measured here, not taken from docs.

## Headline decisions

1. **No UI framework integration.** The playground is a vanilla TypeScript `<script>` island. Do not add `@astrojs/preact` or React.
2. **The playground edits JSON, not TypeScript.** It decodes with core's own `fromJson` and `decodeAuthSubject`. That is the product's differentiator (one schema, one codec) and it avoids running TypeScript in the browser.
3. **Editor: lean CodeMirror 6, loaded lazily on `/playground` only.** A server-rendered `<textarea>` is the baseline and CodeMirror replaces it on visibility. Monaco is rejected.
4. **Tarball-compiled fences: extract gate 14's pack, extract and link steps into one shared lib.** No new dependency.
5. **Version banner: `packages/core/package.json` version, the count of pending `.changeset/*.md`, and the commit SHA, all read at build time.** No npm registry call. Inject it with a Starlight route middleware.
6. **Link checking: `linkinator` over `dist/`, wrapped in a gate script.** Do not add `starlight-links-validator` or `lychee` to `pnpm check`.
7. **og:image: `astro-og-canvas`** with local fontsource fonts.
8. **Arabic wordmark: a CSS and markup fix, plus one font family.** `lang="ar"`, `letter-spacing: 0`, and IBM Plex Sans Arabic.

## Recommended Stack

### Core framework (unchanged)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| astro | 7.3.5 (keep the pin) | Site generator | npm latest is 7.4.14. Every new package below has a peer range that the current pin satisfies (`starlight-links-validator` needs `>=7.2.10`, `astro-og-canvas` needs `^7`). Do not bump in this milestone. |
| @astrojs/starlight | 0.42.10 (keep the pin) | Docs shell | npm latest is 0.43.2. The route middleware used for banner and og:image exists in 0.42. |

Note for the Truth work: `apps/website/PRODUCT.md` says Starlight "0.41.7" while `package.json` pins 0.42.10. That is a stale claim, so derive it or drop it.

### New: in-browser playground

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@qadi/core` | `workspace:*` (website dependency) | Real `fromJson`, `decodeAuthSubject`, `decide`, `foldTrace` / `renderTrace` in the browser | The runtime is neutral: it bundles for `platform=browser` with no `node:*` imports (verified). It shows the real library and not a re-implementation. |
| `effect` | `catalog:` (4.2.0 today) | Core's peer dependency | Must be a direct website dependency so Vite resolves one copy. Add `resolve.dedupe: ["effect"]` in the Vite config for safety. |
| `@codemirror/state` | 6.7.6 | Editor state | See the size table below. |
| `@codemirror/view` | 6.44.2 | Editor view | |
| `@codemirror/commands` | 6.11.2 | Default and history keymaps | |
| `@codemirror/language` | 6.13.1 | Syntax highlighting | |
| `@codemirror/lang-json` | 6.0.2 | JSON mode and `jsonParseLinter` | |
| `@codemirror/lint` | 6.9.8 | Inline error markers | Maps codec failures (core's `SchemaError`, `PolicyNotJson`, `PolicyDecodeTooDeep`) to squiggles. |

**Playground wiring (vanilla, no framework)**

- `src/pages/playground.astro` renders the page. It contains two `<textarea>` elements (policy JSON and subject JSON) with presets pre-filled, plus an empty result region.
- A page `<script>` loads the heavy code with a dynamic `import()` on first interaction or when the editor becomes visible (IntersectionObserver). Astro and Vite then code-split it, so no other page pays for it.
- The evaluation path is `fromJson(policyText)`, then `decodeAuthSubject(JSON.parse(subjectText))`, then `decide(policy)` provided with `Layer.mergeAll(EvaluationServicesNone, currentSubjectLayer(subject), attributeResolverFromRecord(subject.attributes))`, then `Effect.runPromise`. Render the trace by walking the `Decision`'s trace with `foldTrace`.
- Presets are JSON files in the repo. A small node gate script decodes every preset through the built `@qadi/core` `fromJson` and `decodeAuthSubject`. A codec change that breaks a preset then fails `pnpm check` and not production. No new dependency.
- Core's codec is strict. A policy with a wrong field name fails with `Expected no excess property`. The playground's error surface is therefore a feature (it teaches the exact shape), so show the `SchemaError` text, not a generic "invalid".

**Measured bundle cost** (esbuild `--minify`, `platform=browser`, tree-shaken, effect 4.2.0, core at the worktree HEAD):

| Piece | Minified | gzip |
|-------|----------|------|
| core + effect, only the playground's path (`fromJson`, `decide`, `makeSubject`, `renderTrace`, the services layers) | 204 KB | **68 KB** (brotli 61 KB) |
| core + effect, the whole public barrel (upper bound) | 316 KB | 104 KB |
| CodeMirror 6 lean (state, view, commands, language, json, lint, history, line numbers) | 344 KB | **113 KB** |
| CodeMirror 6 with `basicSetup` | 422 KB | 138 KB |
| Both on `/playground` only | | **about 180 KB gzip** |

**Budget to adopt:** playground route at or under 200 KB gzip of JS, loaded lazily. Every other route keeps its current JS. Use lean CodeMirror and not `basicSetup`.

**Bundle effect, do not load it from a CDN.** Do not use esm.sh or an importmap. They break the single-effect-instance rule and the offline build.

### New: tarball-compiled doc fences

No new dependency. Reuse what gate 14 already has.

| Change | Detail |
|--------|--------|
| New `scripts/lib/packed-sandbox.mjs` | Lift gate 14's "pack and extract" block (`scripts/check-package-install.mjs` lines about 288-315: `pnpm pack` per public package, `tar xzf --strip-components=1` into `<sandbox>/node_modules/<name>`) and its "link third-party deps" block (lines about 376-407, including the win32 junction case) into `packPublicPackages({ root, sandbox })`. It returns `{ modules, installed }`. Gate 14 calls it and keeps its checks 0-4 untouched. |
| `check-website-doc-examples.mjs` | Calls the same lib with its own sandbox dir. It writes the extracted fences into `<sandbox>/fences/`. It reuses `extractCodeFences` as-is. It drops `PACKAGE_PATHS` and the `paths` override. |
| Scratch tsconfig | Must resolve through the packed `exports` map. Either extend `tsconfig.react-base.json` with `paths: {}` (an empty object replaces the base map), or write a standalone options block. Keep `moduleResolution: Bundler`. The `"bun": "./src/index.ts"` condition is not matched without `customConditions`, so resolution lands on `types: ./lib/index.d.ts`, which is what npm consumers get. |
| Extra links needed for fences | `link("@types/node")` and `link("react")` / `link("react-dom")` as well as the `@types/react` gate 14 already links. The scratch tsconfig has `types: ["node"]` and `tsx` fences. |
| `refuseRawDecisionReads` | Unchanged. It reads fence text, not resolution. |

**Cost and honesty notes**

- Each gate packing separately roughly doubles pack time (each `pnpm pack` runs `prepack`, which runs `pnpm -w run build`). Accept this in v1.17. If it hurts, the optimisation is a freshness stamp (git HEAD plus dirty state) inside the lib. Do not build it up front.
- "Packed tarballs of this commit" is not "what is on npm `latest`". The first catches broken `exports` maps and `.d.ts` gaps. Fences that use unreleased API still pass, which is exactly what the "docs track main" banner discloses. A non-gating compile against `npm i @qadi/*@latest` is a possible later check. Do not put it in `pnpm check`: `check-publish-status.mjs` already records the rule that the merge gate takes no live-registry input.

### New: "docs track main, last release X" banner

No new dependency.

| Datum | Source | Why this and not another |
|-------|--------|--------------------------|
| Last release | `packages/core/package.json` `version` (the changesets **fixed group** carries the same number across all ten packages, and `check-publish-status.mjs` already treats it as the reference) | Deterministic, offline, and it is what `check-publish-status.mjs` already trusts. Today it reads `0.12.0`, which matches the registry. The only window where it lies is between the release-PR merge and the publish, a few minutes. |
| Unreleased changes | Count of `.changeset/*.md` excluding `README.md` (136 files today) | "N changesets pending" is the honest statement that `main` is ahead of npm. A count of `0` means docs equal the release. |
| Commit | `git rev-parse --short HEAD`, falling back to `GITHUB_SHA` / `CF_PAGES_COMMIT_SHA` / `VERCEL_GIT_COMMIT_SHA` when the build has no `.git` | Allows a deploy host without history. |

- Put this in `apps/website/src/data/release.ts`. Read it with `node:fs` at build time. The AGENTS.md §6 ban on Node built-ins is `packages/*/src` only, and `apps/website` is a separate app.
- Do not use `git describe --tags`. CI checkouts are shallow with no tags, so it silently returns nothing. The tags do exist in this repo, in the form `@qadi/core@0.12.0`.
- Do not query the npm registry in the build. It makes the build network-dependent and non-reproducible, the same reason `check-publish-status.mjs` is deliberately offline.
- Inject it with Starlight's route middleware, not a new component. In `src/routeData.ts`, `defineRouteMiddleware((c) => { c.locals.starlightRoute.entry.data.banner = { content: ... } })`, registered through `starlight({ routeMiddleware: "./src/routeData.ts" })`. Starlight renders `banner.content` natively on every docs page. Add the same data to the landing page footer through the same module.
- Retire the hand-typed version quotes in `src/pages/index.astro`, then trim `check-publish-status.mjs`'s `index.astro` check so the data module is the one source.

### New: built-site link checking

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `linkinator` | 8.1.0 (devDependency of `apps/website`; needs Node >=22, the workspace floor is 22.12) | Crawl `dist/` for broken internal links **and fragments** | Verified here: it serves a directory, `--recurse`, `--check-fragments` flags a bad `#anchor`, and it exits 1 on a broken link. It covers the landing page, Compliance, the blog and docs in one pass. |

**The gate script (new `scripts/check-website-links.mjs`, a DoD row and a `pnpm check` entry edited together per AGENTS.md §15):**

```
linkinator <abs>/apps/website/dist --recurse --check-fragments \
  --skip '^https?://(?!localhost|127\.0\.0\.1)' --format json
```

- **Never pass `--skip '^https?://'`.** I verified that it also skips the local server's own root URL: it scans **0 links and exits 0**, a silent false pass. The negative lookahead above keeps localhost. The wrapper must also parse the JSON and fail if `links.length` falls below a floor (a "checker that finds nothing is looking in the wrong place" rule, as in `extract-code-fences.mjs`), and fail on `passed: false`.
- Run it after `astro build`, inside or right after `check-website-build.mjs`'s build step. It inherits that script's Node-floor skip logic.
- External links are not gated. They need the network and are flaky. If wanted, run `lychee` in a separate scheduled workflow. Do not add it to `pnpm check`.

**Not recommended: `starlight-links-validator` 0.27.1.**

- It does install cleanly (peers: astro `>=7.2.10`, starlight `>=0.42.0`).
- It validates only links inside docs Markdown and MDX. Its source shows that any docs link to a custom page (`/`, `/blog/*`, `/compliance/`) is an "invalid link to custom page" error unless you list it under `exclude`, and the site has three such page families. It never reads the landing, Compliance or blog pages.
- Its one advantage is source file and line numbers. It is not worth a second config to maintain. Revisit only if linkinator's output proves too hard to act on.

### New: og:image and favicon

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `astro-og-canvas` | 0.13.3 (`^7` astro peer satisfied) | Build-time 1200x630 PNG per page through a static endpoint `src/pages/og/[...slug].png.ts` | One dependency (`canvaskit-wasm`), designed for Astro, cached under `node_modules/.astro-og-canvas`. A verified spike renders Marcellus Latin plus IBM Plex Sans Arabic with correctly joined Arabic, using the `@fontsource` `.woff` files directly. |
| `@fontsource/marcellus` | 5.3.0 (devDependency) | Font files for the OG renderer only | Local paths for `fonts: [...]`. This is not for the page, which keeps its Google Fonts link. |
| `@fontsource/ibm-plex-sans` | 5.3.0 (devDependency) | Same | |
| `@fontsource/ibm-plex-sans-arabic` | 5.3.0 (devDependency) | Same | |

- **Per-page meta for Starlight pages** goes in the same `routeData.ts` as the banner: push `{ tag: "meta", attrs: { property: "og:image", content: <abs url> } }` and the `twitter:image` twin into `starlightRoute.head`. Set `twitter:card` to `summary_large_image` (the landing page has `summary` today). The landing, Compliance and blog pages (standalone `.astro`, outside Starlight) get the `<meta>` tags by hand with a shared helper.
- The OG route needs an absolute URL built from `site: "https://qadi.dev"`, which is already set.
- **Gotcha (verified):** `astro-og-canvas` names a loaded family with its weight, so a 600-weight file is `"IBM Plex Sans Arabic SemiBold"`. A `families: ["IBM Plex Sans Arabic"]` stack silently renders the Arabic as blank. Read the real names from the printed "Loaded N font families" line.
- **Gotcha:** list a Latin font first and the Arabic family second in the `families` stack. The renderer falls back per glyph, which is what makes mixed `قاضي — Qadi` work.
- **Favicon:** no dependency. Commit `public/favicon.svg` (the eight-point star polygon already inlined as a data URI on the landing page) and one `apple-touch-icon.png`. Starlight's default `favicon` is `/favicon.svg`, and the site currently ships only `robots.txt` in `public/`.

### New: Arabic wordmark

| Piece | Choice | Why |
|-------|--------|-----|
| Font | **IBM Plex Sans Arabic**, weight 500 | One family with the Plex Sans and Plex Mono the brand already uses. `@fontsource` ships an `arabic` subset. Noto Naskh Arabic (5.3.0) is the calligraphic alternative. Pick it only if the brand wants calligraphy over geometry, because `DESIGN.md` says angular and geometric. |
| Page loading | Append `&family=IBM+Plex+Sans+Arabic:wght@500;600` to the two existing Google Fonts URLs (`HeadFonts.astro` `FONT_HREF`, and the `@import` on `starlight.css` line 1) | Zero new files. Google serves `unicode-range` subsets, so the Arabic file downloads only on pages that actually contain Arabic glyphs. |
| Markup | Wrap the Arabic in its own element: `<span lang="ar" dir="rtl" class="ar">قاضي</span>` | Correct shaping and bidi isolation, and a screen-reader language switch. Today it sits in `SiteNav.astro` as a bare string inside a Latin `nav-tagline` (two places), and on `index.astro:797`. |
| CSS | `.ar { font-family: "IBM Plex Sans Arabic", sans-serif; letter-spacing: 0; text-transform: none; }` | `.nav-tagline` sets `letter-spacing: 0.06em` and the font as IBM Plex Mono, which has no Arabic glyphs, so the browser falls back to an arbitrary system font. Non-zero letter-spacing on Arabic can open gaps between letters that must join. Zero spacing on the Arabic run is the fix and the only place the CSS must differ. |

I did not render the page in a browser, so the exact fallback font and gap behaviour per browser is not observed here. The recommendation follows the CSS rule (cursive scripts should not take letter-spacing) and the verified OG render. Check it in each of Chromium, Firefox and Safari during the phase.

Optional, not required here: Astro's built-in Fonts API (`fonts: [{ provider: fontProviders.fontsource(), subsets: ["arabic"], ... }]`, documented in the Astro docs) would self-host all families and drop the render-blocking Google `@import`. Defer it. It is a performance decision across the whole site and not a need of these five capabilities.

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Editor | Lean CodeMirror 6 plus a server-rendered textarea | Monaco (`monaco-editor` 0.58.0, 80 MB unpacked; Effect's own fork `@effect/monaco-editor` 0.0.3) | Several MB of JS plus workers. It would only pay for itself if we type-checked TypeScript in the browser, which we are not doing. |
| Editor | Lean CodeMirror 6 | Plain `<textarea>` only | 0 KB, but no bracket matching, indentation, undo or inline codec errors on deeply nested JSON, and a Tab key trap is an accessibility issue. Keep it as the pre-enhancement baseline and the no-JS state, not as the product. |
| Editor | Lean CodeMirror 6 | CodeMirror `basicSetup` | 25 KB gzip more for autocompletion, folding and search the playground does not use. |
| Input language | JSON through `fromJson` and `decodeAuthSubject` | TypeScript builders (`allOf(...)`) evaluated in the browser | Needs a TS transpiler (typescript is MB, sucrase or esbuild-wasm is a dependency) plus `new Function` evaluation of user code. It also hides the codec, which is the thing to show. Show builder code in the docs fences, and the JSON the codec produces in the playground. |
| Island framework | None (vanilla `<script>` with a dynamic import) | `@astrojs/preact` 6.1.6 (Node >=22.23.4) or React | The site has no framework integration. One textarea, one result tree and a preset menu do not justify a runtime and a build integration. |
| Link checker | `linkinator` over `dist/` | `lychee` | A Rust binary is not an npm devDependency, so every contributor and CI image needs a separate install. It is right for an external-link job, wrong for an offline merge gate. |
| Link checker | `linkinator` | `starlight-links-validator` 0.27.1 | Docs Markdown only, and it errors on every link to the landing, Compliance or blog pages unless excluded. See above. |
| OG images | `astro-og-canvas` | `satori` 0.64.3 plus `@resvg/resvg-js` 2.6.2 | Satori now shapes Arabic through HarfBuzz (its README says so) and gives full layout control. That is two dependencies and hand-written element trees for a title-plus-description card. Choose it only if the card needs layout `astro-og-canvas` cannot express. Not run here. |
| OG images | `astro-og-canvas` | One static hand-made `og.png` | Cheaper, but every docs page shares one preview, and a committed binary drifts from the brand silently. |
| Banner source | `package.json` plus changesets count | npm registry at build time | Network-dependent, non-reproducible, and contradicts `check-publish-status.mjs`'s documented offline rule. |
| Banner source | `package.json` plus changesets count | `git describe --tags` | Shallow CI clones have no tags. Fails silently. |

## What NOT to add

- `@astrojs/preact`, `@astrojs/react`, `@astrojs/solid-js`, `@astrojs/svelte`: nothing in this milestone needs component state.
- `monaco-editor`, `@effect/monaco-editor`, or `typescript` / `esbuild-wasm` / `sucrase` in the browser bundle.
- `starlight-links-validator`, or `lychee` in `pnpm check`.
- A live npm registry call in the build or in any `pnpm check` step.
- `sharp` as a direct dependency (not needed; OG goes through CanvasKit).
- An Astro or Starlight bump (not needed; it would make the 0.42 to 0.43 change a hidden part of this milestone).
- A second pack implementation for the fences gate. Share gate 14's.

## Installation

```bash
# apps/website runtime (private app, so workspace:* is fine; effect from the catalog)
pnpm --filter @qadi/website add @qadi/core@workspace:* effect@catalog:
pnpm --filter @qadi/website add @codemirror/state@6.7.6 @codemirror/view@6.44.2 \
  @codemirror/commands@6.11.2 @codemirror/language@6.13.1 \
  @codemirror/lang-json@6.0.2 @codemirror/lint@6.9.8

# apps/website dev / build-time
pnpm --filter @qadi/website add -D linkinator@8.1.0 astro-og-canvas@0.13.3 \
  @fontsource/marcellus@5.3.0 @fontsource/ibm-plex-sans@5.3.0 @fontsource/ibm-plex-sans-arabic@5.3.0
```

`astro-og-canvas` runs at build time only, so it can sit in either section. Pin exact versions, as the other website dependencies are.

## Integration risks

1. **`@qadi/core` resolves to `lib/` in Vite.** The `exports` map points `import` at `./lib/index.js`, and Vite does not use the `bun` condition. So the playground and `astro check` need core **built** (`tsc -b`), which `pnpm check`'s typecheck already produces. A bare `pnpm --filter @qadi/website dev` on a fresh clone will fail until `pnpm build` runs. Either document that, or add a Vite alias to `packages/core/src/index.ts` for dev only. This is untested here because the worktree has no `node_modules` installed (the bundle measurements used the main checkout's `node_modules` through esbuild). Verify in the first playground plan.
2. **Single `effect` copy.** The website adds `effect` as a direct dependency from the catalog, which resolves to 4.2.0 and the same pnpm store entry as core's own. Add `resolve.dedupe: ["effect"]`. A second copy would give silent class and tag mismatches in core's Context services.
3. **The pack step doubles in `pnpm check`** once both gates pack. Measure it in the phase and add a freshness stamp only if it hurts.
4. **The link gate's floor** (minimum scanned links) must be set from a real first run and revisited when pages are added or removed.
5. **`PRODUCT.md` states things this milestone changes**: the Starlight version, and "no live in-browser policy evaluator exists yet". Derive or reword them in the same phase.
6. **Linkinator checks fragments only in server-rendered HTML.** An anchor created by landing-page JavaScript would be reported broken. Landing anchors are static today, but keep it in mind for scroll-spy work.

## Sources

- npm registry (`npm view`), 2026-12-05: astro 7.4.14, @astrojs/starlight 0.43.2, astro-og-canvas 0.13.3, linkinator 8.1.0, starlight-links-validator 0.27.1, the codemirror packages, @fontsource 5.3.0, satori 0.64.3, @astrojs/preact 6.1.6, monaco-editor 0.58.0 (80 MB unpacked). HIGH.
- Measured locally with esbuild, core at the worktree HEAD, effect 4.2.0: bundle sizes, a browser-platform build with no Node built-ins, and a runtime run of the `fromJson` then `decide` path. HIGH.
- Measured locally: linkinator 8.1.0 broken-link and fragment detection, exit codes, and the zero-link false pass under `--skip '^https?://'`. HIGH.
- Measured locally: `astro-og-canvas` 0.13.3 with fontsource `.woff` files, Arabic joined correctly, the family-name-includes-weight behaviour. HIGH.
- Read from the packaged source of `starlight-links-validator` 0.27.1 (`dist/index.js`, `dist/libs/validation.js`) and its docs configuration page. HIGH.
- Context7 `/withastro/starlight` route-data guide (`routeMiddleware`, `defineRouteMiddleware`, `starlightRoute.head`), `/withastro/docs` Fonts API and client directives. HIGH.
- Repo files: `scripts/check-package-install.mjs`, `scripts/lib/extract-code-fences.mjs`, `scripts/check-website-doc-examples.mjs`, `scripts/check-publish-status.mjs`, `.changeset/config.json`, `packages/core/package.json` and `src/index.ts`, `apps/website/*`. HIGH.


---

# Milestone v1.16 (devtools enhancement, shipped) — STACK

# Technology Stack — v1.16 Devtools Enhancement

**Project:** Qadi (Effect v4-native authorization library), milestone v1.16 Devtools Enhancement
**Researched:** 2026-12-04
**Scope:** only what the NEW features need (island renderer, shadow mount, virtualization, fetch-based SSE source, `@qadi/cli`, MCP server, Playwright/axe, benchmarks). Existing validated stack is not re-researched.
**Method:** every claim below was read from the installed `effect@4.2.0` (`node_modules/effect/dist/**/*.d.ts`, `ai-docs/`) and `@effect/platform-node@4.2.0`, and the three load-bearing ones (shadow-root mount, 5,000-row virtualization, bundle floor) were run in real Chromium with the repo's own Playwright. npm versions were checked against the registry today. **Context7 is stale for this API (see Gotchas); the installed source wins.**

**Overall confidence: HIGH.** Everything the milestone needs for the renderer, virtualization, SSE, CLI and MCP ships in the already-installed `effect@4.2.0`. The only genuinely new dependencies are `@axe-core/playwright` (dev) and, for the CLI only, `@effect/platform-node`.

---

## Headline: what is covered by what is already installed

| Need | Covered by (installed, verified) | New dependency? |
|------|----------------------------------|-----------------|
| Island renderer | `effect/ui` + `effect/ui/html` (`BrowserHost.mountEffect`) | No |
| Shadow-root mounting | `BrowserHost.mountEffect` into a container inside `host.attachShadow({mode:"open"})`; or `BrowserHost.defineElement(tag, C, { shadow })` | No |
| Virtualized `grid` log | `effect/ui/kit` `VirtualList` (`role="grid"`, `aria-rowcount/rowindex/posinset/setsize`, focused row kept rendered) | No |
| `tablist` | `effect/ui/kit` `Tabs` | No |
| Collapsible/resizable shell, popover (lens), toasts | `effect/ui/kit` `Popover`, `Collapsible`, `Toolbar`, `Toast`, `Positioning` | No |
| Global `Alt+Shift+Q` | `HtmlSubscription.shortcuts` | No |
| Per-frame batching in the island | `HtmlSubscription.onAnimationFrame` | No |
| Model batching (headless) | `Stream.groupedWithin` / `Stream.aggregateWithin`, `Queue.sliding`, `MutableList` | No |
| Fetch-based SSE source (headers, typed refusals) | `effect/http/FetchHttpClient` + `HttpClientResponse.stream` + `Stream.decodeText` + `effect/encoding/Sse` `decode` | No |
| CLI (`tail`, `explain`, `devtools`, `mcp`) | `effect/cli` (`Command`, `Flag`, `Argument`, `CliOutput`, `TerminalCapabilities`) | No |
| MCP server (stdio) | `effect/ai/McpServer` (+ `Tool`, `Toolkit`, `McpProtocol`, `McpTest`, `McpClient`) | No |
| Node runtime for the CLI bin | `@effect/platform-node@4.2.0` (subpath imports only) | **Yes, CLI only** |
| Island/shell tests (no DOM) | `effect/ui/testing` (`Story`, `Play`, `Scene`, `TestHost`) | No |
| Island mount tests (shadow root, focus) | `happy-dom@^21.0.4` (already in devtools) | No |
| Real-browser journeys | `@playwright/test@1.65.0` (already pinned in two examples) | No |
| axe | `@axe-core/playwright` | **Yes, dev only** |
| Benchmarks | `vitest bench` (`pnpm bench`), `scripts/bench/ab.sh` + `analyze.mjs` | No |
| Bundle-budget measurement | `vite@8.1.5` (already pinned in `effect-ui-newsroom`) + `node:zlib` in a `scripts/` file | No |

---

## Recommended Stack

### Core Framework (renderer and shell)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `effect/ui` (+ `/ui/html`, `/ui/kit`, `/ui/testing`) | `effect@4.2.0` (`~4.2.0`, `@stability unstable`) | Dock island renderer | Already installed and already a peer story (`catalog:peerUi`). The model is Effect; `BrowserHost.mountEffect` returns a `Renderer.Root` (send messages, update props) inside a `Scope`, which is exactly the `mountDevtools(el, options)` handle plus dispose. |
| `BrowserHost.mountEffect` into a shadow-root child | same | `mountDevtools` | Verified in the source: event delegation is `container.addEventListener(name, listener, true)` with `event.composedPath()`, and focus uses `getRootNode().activeElement`, so listeners and focus work for a container inside a shadow root. Verified in Chromium: an Effect UI component mounted into `host.attachShadow({mode:"open"})` rendered and scrolled with no errors. Prefer `mountEffect` over `defineElement` for `mountDevtools` (you get the root handle and Scope); use `defineElement("qadi-devtools", ..., { shadow: { styles } })` only if a `<qadi-devtools>` tag wrapper is wanted. |
| `effect/ui/kit` `VirtualList` | same | 5,000-row `grid` log | **Spike pre-check passed.** 5,000 items mounted in a shadow root rendered 14 to 18 DOM rows, `aria-setsize="5000"`, 60 forced 2,000px scroll steps averaged 16.2 ms/frame (vsync-bound), worst frame 19.8 ms. It emits the grid/row ARIA the report asks for and keeps the focused row mounted so Tab order is preserved. `layout: "absolute"` and `sizes`/`measure:false` exist for fixed-height rows (log rows are fixed height, so use `measure:false` + `itemSize`). |
| `effect/ui/kit` `Tabs` | same | Real `tablist` | Replaces today's `aria-pressed` toggle buttons (P11). Arrow-key activation, orientation and RTL are built in. |
| `effect/ui/html` `HtmlSubscription.shortcuts` | same | `Alt+Shift+Q` open/close | Global-listener layer that already accounts for shadow DOM (`editable` is computed through open shadow roots). |
| `effect/ui/testing` (`Story`, `Play`, `Scene`) | same | Shell and tab Story/Play tests | Headless, no DOM; this is the "Story/Play tests" criterion of the spike. Used already in `packages/effect-ui/test/*.play.test.ts`. |

**Fallback (only if the spike fails): React island in a shadow root.** `createRoot(shadowChild).render(...)`. Measured floor: React 19.3.1 + react-dom + Effect core Stream in a shadow root = **89 KB gz** (339 KB min) versus Effect UI floor **104 KB gz** (352 KB min). The 15 KB gz difference is small, so bundle size alone will not decide the spike; interactivity and Story/Play coverage will.

**Virtualization on the fallback path: hand-roll, do not add a library.** Log rows are fixed height, so the window is `[floor(scrollTop/rowH), +visible+overscan)`, a pure function that belongs in `packages/devtools/src/model` (95% coverage bar, fast-check testable) plus one component. Do not add `@tanstack/react-virtual` or `react-window`.

### Data plane in the model (headless, runtime-neutral)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `effect/http/FetchHttpClient` + `effect/http/HttpClient` | 4.2.0 | Fetch-based SSE source (replaces `EventSource`) | Runtime-neutral (uses `globalThis.fetch`), so it works in the browser island, the CLI and tests. `FetchHttpClient.Fetch` is a `Context.Reference<typeof fetch>`: tests inject a fake fetch, no network. `FetchHttpClient.RequestInit` carries `credentials: "include"`. |
| `HttpClientResponse.stream` -> `Stream.decodeText()` -> `Stream.pipeThroughChannel(Sse.decode())` | 4.2.0 | Parse the stream | Verified chain; I built it and bundled it. It adds about **1 KB gz** on top of the Effect UI floor (the runtime is shared), so the island budget is not threatened by it. |
| `effect/encoding/Sse` | 4.2.0 | SSE framing | `Sse.decode` surfaces `retry:` as a `Retry` failure and `EventTooLarge` (default 10 MiB cap) as `SseError`. Map these to the source's `Disconnected { cause }`; map a non-2xx `ResponseError` (via `HttpClient.filterStatusOk`) to `Refused { status }`. **You own reconnection**: `EventSource` reconnected itself and sent `Last-Event-ID`; the fetch source must `Stream.retry` with a `Schedule` and set the `last-event-id` header itself. |
| `Stream.groupedWithin`, `Stream.aggregateWithin` | 4.2.0 | Per-frame batching, bulk backlog insert | Time-bounded batching is deterministic under `TestClock`; use these in the headless model. Use the browser frame (`HtmlSubscription.onAnimationFrame`) only inside the island, never in `packages/devtools/src/model` (no `requestAnimationFrame`, house rules). |
| `Queue.sliding` + a counter, `MutableList` | 4.2.0 | Bounded stores and dropped count | `Queue.sliding` drops silently (that is today's bug, `DecisionLog.ts:67-68`); the dropped count must be your own counter around the offer, there is no built-in. |

### CLI and MCP (`@qadi/cli`, new package)

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `effect/cli` (`Command`, `Flag`, `Argument`) | 4.2.0 (`@stability unstable`) | `tail`, `explain`, `devtools`, `mcp` subcommands | Typed flags, `Command.withSubcommands`, built-in help/completions/`--log-level`. `Flag.Redacted("token")` + `Flag.withFallbackConfig(Config.redacted("QADI_TOKEN"))` gives the bearer-token flag with an env fallback **without our source reading `process.env`** (house rule `no-ambient-console`). `Command.run` takes its argv from the `Stdio` service, so tests use `Stdio.layerTest({ args })`. |
| `effect/cli` `TerminalCapabilities` | 4.2.0 | Colour in `tail` | `canColor` already honours `NO_COLOR`/`TERM=dumb`. Write the few ANSI escapes by hand gated on it. Do not add `chalk`/`picocolors`. |
| `effect/ai/McpServer`, `Tool`, `Toolkit`, `McpProtocol` | 4.2.0 (`@stability unstable`) | Read-only MCP server | `Tool.make(name, { parameters, success })` with `Tool.Readonly = true` and `Tool.Destructive = false` annotations (these become `readOnlyHint`/`destructiveHint`; verified in `McpServer.js`). Every tool's output is a `Schema`, which is the "no free-form dumping" requirement. `McpServer.toolkit(toolkit)` + `toolkit.toLayer({...})` registers it; `McpServer.resource` serves the pins file. |
| `McpServer.layerStdio({ name, version, protocols: [McpProtocol.v2025_11_25], onStdinEnd: "interrupt" })` | 4.2.0 | stdio transport | `protocols` is **required** in 4.2.0. Pick `v2025_11_25` (latest stateful) first; add `v2025_06_18` for older clients. `v2026_07_28` is the stateless revision and has no client session, so skip it for stdio. Use `onStdinEnd: "interrupt"`: with the default `"drain"` a never-completing tool handler keeps the process alive after the client disconnects. Requires the `Stdio` service. |
| `McpServer.layerHttp` | 4.2.0 | Optional HTTP MCP (defer) | Has `allowedOrigins` and `maxSessions`. Not needed for v1.16 (`qadi mcp <url>` is a stdio server). Defer. |
| `McpTest.makeClient` | 4.2.0 | In-process MCP tests | Runs the real JSON-RPC encode/route/middleware path over an in-memory protocol, so the "read-only refuses a write" gate needs no subprocess. |
| `McpClient.layerStdio` (`@stability experimental`) | 4.2.0 | One CLI e2e | Spawns `node bin/qadi.mjs mcp` through `ChildProcessSpawner` and speaks MCP to it, using Effect's own client. Use for a single smoke e2e; use `McpTest` for everything else. |
| `@effect/platform-node` (subpath imports) | 4.2.0 | Node runtime for the bin only | `NodeServices.layer` provides `ChildProcessSpawner | FileSystem | Path | Stdio | Terminal` (exactly what `Command.run` requires); `NodeRuntime.runMain` handles exit codes and SIGINT; `NodeHttpServer` serves `qadi devtools`. **Import by subpath** (`@effect/platform-node/NodeServices`), never the root barrel: the root barrel re-exports `NodeRedis` and so imports `redis`. |
| `FetchHttpClient.layer` (not `NodeHttpClient`) | 4.2.0 | CLI's upstream client | Same code path as the browser source, no undici, one SSE implementation for island, CLI and tests. |
| `effect/http/HttpStaticServer` + `HttpRouter` | 4.2.0 | `qadi devtools <url>` serves the island and proxies the stream | Static assets are the island bundle shipped in the package; the proxy forwards the upstream `HttpClientResponse.stream` through `HttpServerResponse.stream` with the configured headers, which removes the bearer and CORS problems for the viewer. |

**Where the Node-ness lives.** House rule `no-node-builtin-import` covers `packages/*/src`. `@effect/platform-node` is not a Node built-in, but `NodeHttpServer.layer` needs a `createServer` from `node:http`. So `packages/cli/src` stays runtime-neutral and requires `HttpServer`/`Stdio`/`Terminal`/`FileSystem` as services; a plain-JS `packages/cli/bin/qadi.mjs` (shebang, outside `src`, not type-checked) builds the Node layers and calls `runMain`. This matches the report's "the package source imports no node: modules; only the published bin file provides the Node runtime".

### Verification tooling

| Technology | Version | Purpose | Why |
|------------|---------|---------|-----|
| `@playwright/test` | **1.65.0** (pinned in both examples; npm latest is 1.65.2) | One keyboard-only journey per tab | Already in `examples/nextjs-newsroom` and `examples/effect-ui-newsroom` with Chromium installed. Open shadow roots are pierced by Playwright CSS and role locators, so `mode: "open"` is a requirement, not a preference. Keep the pin; if bumped, bump both examples in one change. |
| `@axe-core/playwright` | **4.14.1** (npm latest; peer `playwright-core >=1`) | axe on every screen, fails `pnpm check` | **Not in the repo today.** axe-core traverses open shadow DOM. Pin exactly like Playwright (`4.14.1`), devDependency of the examples that run journeys. |
| Two Playwright `webServer`s (dev and production) | n/a | Journeys against dev and prod builds | `nextjs-newsroom` already builds production in `check`; add a `next dev` server on a second port as a second project. `effect-ui-newsroom` uses `vite build` (prod) and `--mode e2e`; add a dev-mode project. Note the `#ui/dev` import condition: `effect/ui` turns development checks **off** under the `production` condition, so only the dev project exercises them (AGENTS.md §13a: never run the unit suite under `NODE_ENV=production`; the Playwright prod project runs a built bundle, which is the intended exception). |
| `vitest bench` (`pnpm bench`) | `vitest@5.1.0` (tinybench inside) | Pairing O(1) amortized, 5,000-record backlog under 100 ms, 500 records/s accept | Add `packages/devtools/bench/*.bench.ts` and `benchmark: { include: ["bench/**/*.bench.ts"] }` to `packages/devtools/vitest.config.ts` (core's config is the template). Benches are measurement, not a gate (`pnpm check` does not run them); the existing `scripts/bench/ab.sh` + `analyze.mjs` A/B gate takes any bench file and `packages/`-only patch, so reuse it for the pairing rewrite. |
| Real-browser perf probe | `@playwright/test` | Accept-to-paint, 5,000-row interactivity | Not expressible in `vitest bench`. Use `page.evaluate` with `performance.now()` + `requestAnimationFrame` inside the e2e spec (examples are outside the `packages/*/src` ban). My probe harness shape is in the Gotchas section. |
| `vite@8.1.5` + `node:zlib` | 8.1.5 (pinned in `effect-ui-newsroom`; npm latest 8.4.1, do not bump) | Bundle budget and the island asset the CLI ships | `vite build --lib` produced the floor numbers below. A tiny `scripts/` check (`gzipSync` of the built asset against a budget) needs no `size-limit`. The CLI's `prepack` builds the island bundle with the same Vite (Vite 8 is Rolldown-based, as the example's `rolldownOptions` shows). |

**Bundle floors measured today (minified, gzip; `vite build --lib`, shadow-root mount, 5,000-row VirtualList):**

| Variant | Min | Gzip |
|---------|-----|------|
| Effect UI island (runtime + `VirtualList` + shadow mount) | 352 KB | **104 KB** |
| + fetch SSE source (`FetchHttpClient`, `Sse.decode`) | 353 KB | 104 KB (about +1 KB) |
| React 19.3.1 island floor (react-dom + Effect Stream) | 339 KB | **89 KB** |
| Whole `effect-ui-newsroom` client (existing, for scale) | 492 KB | 167 KB |

The spike's budget should be set relative to these, and relative to marginal cost in the host: an Effect UI host already ships the renderer, a React host already ships react-dom.

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Island renderer | Effect UI (spike-gated) | React island in shadow root | Kept as the named fallback; bundle difference is only about 15 KB gz, so choose on interactivity and Story/Play coverage. |
| SSE client | `effect/http` + `effect/encoding/Sse` | `@microsoft/fetch-event-source`, `eventsource` npm | Effect already ships framing, schema-decoded events and a streaming client; a second SSE parser would not share error types with `sourceFromStream`. |
| Virtualization (Effect UI path) | `kit/VirtualList` | any virtual-list package | Already installed, emits the exact ARIA grid contract, preserves focus. |
| Virtualization (React fallback) | Pure window fn in the model + one component | `@tanstack/react-virtual`, `react-window` | Fixed-height rows; the math belongs in the 95%-covered model and is shared. New dependency for 60 lines. |
| CLI framework | `effect/cli` | `commander`, `yargs`, `@clack/prompts` | Native to the stack: schema-validated flags, `Stdio`-driven tests, redacted-flag + `Config` fallback. |
| MCP | `effect/ai/McpServer` | `@modelcontextprotocol/sdk` | Tools are `Schema`s, handlers are Effects over the public dock model, `McpTest` exists, spans follow the OTel MCP conventions for free. The SDK would be a second runtime and a Zod dependency. |
| CLI upstream HTTP client | `FetchHttpClient` | `NodeHttpClient` (undici) | One implementation across island, CLI, tests. |
| Node layer import | `@effect/platform-node/<Module>` subpaths | root barrel `@effect/platform-node` | Root barrel imports `redis` (`NodeRedis`). Subpaths do not. |
| Colour output | hand ANSI gated on `TerminalCapabilities.canColor` | `chalk`, `picocolors` | Four escape codes; the capability service already handles `NO_COLOR`. |
| a11y gate | `@axe-core/playwright` | `jest-axe`/`vitest-axe` in happy-dom | happy-dom has no layout or computed styles, so colour-contrast and many rules cannot run; a real browser is required. |
| Bundle gate | `vite build` + `node:zlib` script | `size-limit`, `bundlesize` | Vite already builds both islands; 15 lines of script. |
| Benchmarks | `vitest bench` + existing A/B scripts | `tinybench`/`mitata` direct | `pnpm bench` and the A/B analyzer already exist and are documented (ADR-QD-034). |

---

## What NOT to Add

- **No `@qadi/cli` dependency on the React stack, `react`, or `@qadi/react`.** The CLI imports the headless model only.
- **No `effect/ui*` import anywhere under `packages/devtools/src/model/**`.** The CLI and the MCP server import the model; a stray UI import would drag the renderer into a terminal binary. Enforce it with a new house-style rule (see Integration).
- **No `@modelcontextprotocol/sdk`, `zod`, `commander`, `yargs`, `chalk`, `picocolors`, `ws`, `express`, `hono`, `eventsource`, `@tanstack/react-virtual`, `react-window`, `size-limit`, `jest-axe`, `puppeteer`.** Each is covered by an installed Effect module or the existing tooling.
- **No `@effect/platform-node` root-barrel import, and no `@effect/platform-node` dependency outside `@qadi/cli`** (published library packages stay runtime-neutral; the library-side `@effect/platform-node` stays a devDependency of tests and examples only).
- **No `effect/ui/internal*`, `effect/ui/html/internal*`, `effect/ui/kit/internal*`** (the exports map nulls them already).
- **No closed shadow root.** `mode: "closed"` breaks Playwright locators and axe, and gains no security (the host page is same-origin and can read the DOM anyway).
- **No `McpServer.layerHttp` in this milestone**, and no write-capable MCP tools beyond the development-only draft/fixture ones the report scopes; read-only is the default and is enforced by the `Tool.Readonly` annotation plus a test that a write is refused.
- **No bump of Playwright (1.65.0), Vite (8.1.5), or the `effect` catalog** as part of this milestone; the lockfile pins them and there is no feature reason.

---

## Integration points and house-rule consequences (what the roadmap must plan for)

1. **Peer-range split (decision for the Phase 3 spike).** `effect/ui` is `@stability unstable` and `@qadi/effect-ui` peers `catalog:peerUi` (`~4.2.0`). A package has one `peerDependencies.effect`. If the island is a subpath of `@qadi/devtools`, the whole package (headless model, React dock) moves from `^4.0.0` to `~4.2.0`. My recommendation: **keep the model and `@qadi/devtools/react` on `catalog:peer`, and ship the island as its own entry on a package whose peer is `catalog:peerUi`** (either a sibling package, mirroring `@qadi/react` vs `@qadi/effect-ui`, or `@qadi/cli` bundling it). Decide in the spike; it changes `tsconfig.build.json`, `spec/overview.md` entry-point table (ADR-QD-099, gate 13) and gate 14.
2. **`@qadi/cli` as an application.** Recommend `effect` as a regular `dependency` (`~4.2.0`; `effect/cli` and `effect/ai` are both unstable) rather than a peer: `npx @qadi/cli` should not need the host to supply an Effect, and the CLI process shares no instances with the app. This is the one place AGENTS.md's "published packages do not depend on effect at runtime" has a reason to differ; record it as an ADR.
3. **Node floor.** `@effect/platform-node@4.2.0` declares `engines.node >=22.19.0`; the workspace and CI matrix lowest leg is `22.12.0`. `@qadi/cli` must declare `>=22.19.0` itself, and any CLI e2e must skip below the floor exactly as `examples/effect-ui-newsroom/scripts/e2e.mjs` already does (it reads the floor from platform-node's manifest). Otherwise the 22.12 leg fails on `ERR_HTTP_CONTENT_LENGTH_MISMATCH`.
4. **`redis` peer.** `@effect/platform-node` lists `redis` as a non-optional peer. A published `@qadi/cli` that depends on it will make npm install `redis` for every user. Subpath imports avoid *loading* it, not installing it. Accept and document, or (if it bothers) depend on `@effect/platform-node-shared` (no redis; has `NodeFileSystem`, `NodePath`, `NodeStdio`, `NodeTerminal`, `NodeChildProcessSpawner`, `NodeRuntime`) and hand-build the layers, taking `NodeHttpServer` from platform-node only for the `devtools` subcommand. Verify in gate 14's sandbox before choosing.
5. **New package checklist (AGENTS.md §16).** `packages/cli` in `tsconfig.build.json` and `tsconfig.json`; a `packages/cli/vitest.config.ts` (project is auto-picked by `projects: ["packages/*"]`) plus a `thresholds` row in root `vitest.config.ts` (90%) and a coverage `exclude` for its barrel; a `stryker.cli.mjs` and an addition to the `mutation` script; `exports` map entries and `spec/overview.md` rows; `README.md`; `workspace:^` on `@qadi/core`/`@qadi/devtools`.
6. **Gate 14 does not know about `bin`.** `scripts/check-package-install.mjs` has no `bin` check. Add one (3d): the tarball contains the bin file with a shebang, it is executable, and in the offline sandbox `node <bin> --help` exits 0 and `node <bin> mcp --help` runs. The sandbox symlinks `effect`/`react` from the repo; it also needs `@effect/platform-node`.
7. **New import-scope rule for `effect/ui` in devtools.** `effect-ui-imports` scans `core/http/react/testing` src and `effect-ui/{src,test}` only, so devtools is currently unscanned. AGENTS.md §13a's closed set is for `@qadi/effect-ui`. Add a rule (and an AGENTS.md section) for the island: allow `effect/ui`, `effect/ui/html`, `effect/ui/kit`, `effect/ui/testing` (tests) only inside the island's directory, never in `model/**`, never `internal`, never `runSync` (`effect-ui-no-run-sync` already exists). `kit` is a deliberate widening of §13a, which today forbids it for `@qadi/effect-ui`; say so in the ADR. Import form: `effect/ui` by name (§1 exception); the `html` and `kit` modules by namespace unless the ADR extends the exception.
8. **CSS in the shadow root.** `defineElement`'s `shadow.styles` and a manual `adoptedStyleSheets` use constructable stylesheets, which are not subject to a CSP `style-src` inline restriction; a plain `<style>` text node is. For "production-like environments" with CSP prefer `adoptedStyleSheets` with a `<style>` fallback for happy-dom. MEDIUM confidence (browser behaviour, not read from the Effect source); the Phase 4 production-loading tests should assert it under a strict CSP.
9. **Test split for the island.** `effect/ui/testing` Story/Play for logic and keyboard (no DOM); `happy-dom` (already the devtools project environment) for shadow-root mount and focus; **real Chromium only for virtualization**. `VirtualList` measures layout, and on a host that runs no mounts it renders just `initialCount` items, so a happy-dom test cannot prove "5,000 rows scroll smoothly".
10. **Existing model reuse.** `sourceFromEventSource` and `DecisionEventSource` already abstract the transport; the new `sourceFromStream` reuses `decodeDecisionStream` (`packages/core/src/DecisionStream.ts`), whose `ReceivedFrame` is exactly what an SSE `Event` maps to (`event`, `id`, `data`).
11. **House-style budgets to expect to touch:** `SWITCH_BUDGET`/`UNTRUSTED_DECODE_BUDGET` (the new source must decode through `untrustedDecoder`, not its own `JSON.parse`; `Sse.decodeDataSchema` JSON-decodes data itself, so route frames to `decodeDecisionStream` as text instead), `MODULE_STATE_BUDGET` (island must hold no module-scope `let`), `no-ambient-console` (CLI output via `effect/Console`, not `console.*`).

---

## Installation

```bash
# @qadi/cli (new package). `effect` is a dependency here (see Integration 2), pinned tilde.
pnpm --filter @qadi/cli add effect@~4.2.0 @effect/platform-node@4.2.0 @qadi/core@workspace:^ @qadi/devtools@workspace:^

# Verification tooling: the only new dev dependency in the milestone
pnpm --filter @qadi/example-nextjs add -D @axe-core/playwright@4.14.1
pnpm --filter @qadi/example-effect-ui add -D @axe-core/playwright@4.14.1

# Nothing to install for: effect/ui, kit, fetch SSE, effect/cli, effect/ai McpServer, vitest bench, Story/Play.
# Chromium is already installed by the examples' `check` (`playwright install --with-deps chromium`).
```

Prefer adding `@effect/platform-node` and `@axe-core/playwright` through `pnpm-workspace.yaml`'s `catalog:` (platform-node is already there as `latest`); do not write the resolved range over `latest` (see the comment block in that file: use `pnpm update -r --no-save`).

---

## Gotchas found while verifying (read before writing code)

- **Context7 and the web docs are stale for this API.** Context7's `effect-smol` snippets use `effect/unstable/ai`, `NodeStdio.layer` plus `stdin`/`stdout` options on `McpServer.layerStdio`, and no `protocols` option. Installed 4.2.0 is `effect/ai/McpServer`, `protocols` is required, and stdio comes from the `Stdio` service. Same for `effect/cli` (was `effect/unstable/cli`). Write against `node_modules/effect/dist/**/*.d.ts` and `ai-docs/`.
- **The shipped doc examples use root named imports** (`import { Effect } from "effect"`). House style is namespace submodule imports (AGENTS.md §1); translate every copied snippet.
- **`McpClient` is `@stability experimental`; `effect/ui`, `effect/cli`, `McpServer` are `unstable`.** Hence tilde ranges and the v1.15 precedent of `catalog:peerUi`.
- **`Sse.decode` failures include `Retry`** (a server `retry:` directive). It is an error channel member by design; handle it as "reconnect after this delay", not as a failure.
- **`Queue.sliding` drops silently** and exposes no dropped count; the count must be owned by the log (P5).
- **A `VirtualList` viewport needs a bounded height and a scrolling `overflow`**, and it writes `padding-block-*` on the list; put spacing on an outer element. Rows should use `keys` so the backlog insert does not shift the viewport.

**Spike harness used here** (kept in the scratchpad, not in the repo): Vite `--lib` build of a 25-line entry (shadow host, `Html.component` + `VirtualList` over 5,000 rows, `BrowserHost.mount`), loaded into Chromium via `page.addScriptTag({ type: "module", content })`, then 60 iterations of `scroller.scrollTop += 2000` awaiting `requestAnimationFrame`, recording per-frame time and `[data-index]` count in the shadow root. The real spike should use the same shape with the real dock, 500 records/s of accept traffic, and a keyboard (ArrowDown) pass instead of `scrollTop`.

## Sources

- `node_modules/effect/dist/ui/{Mount,Renderer,html/BrowserHost,html/HtmlSubscription,kit/VirtualList,kit/Tabs,kit/ListNavigation,MessageLog}.d.ts` and `ui/html/internal/dom.js` (HIGH, installed `effect@4.2.0`)
- `node_modules/effect/dist/ai/{McpServer,McpProtocol,McpTest,McpClient,Tool,Toolkit}.d.ts`, `ai/McpServer.js` (`readOnlyHint`) (HIGH)
- `node_modules/effect/dist/cli/{Command,Flag,TerminalCapabilities,GlobalFlag}.d.ts`, `Stdio.d.ts` (HIGH)
- `node_modules/effect/dist/http/{FetchHttpClient,HttpClientResponse,HttpStaticServer}.d.ts`, `encoding/Sse.d.ts`, `Stream.d.ts` (`groupedWithin`, `aggregateWithin`), `Queue.d.ts` (HIGH)
- `node_modules/.pnpm/@effect+platform-node@4.2.0.../package.json` and `dist/{NodeServices,NodeRuntime,NodeHttpServer,index}.{d.ts,js}`; `@effect/platform-node-shared@4.2.0` (`engines.node`, `redis` peer, `NodeRedis` in the root barrel) (HIGH)
- Repo: `pnpm-workspace.yaml`, `vitest.config.ts`, `packages/{core,devtools,effect-ui}/{package.json,vitest.config.ts}`, `examples/*/{package.json,playwright.config.ts,scripts/e2e.mjs}`, `scripts/{check-house-style,check-package-install}.mjs`, `scripts/bench/*` (HIGH)
- Executed in Chromium with the repo's Playwright 1.65.0 and Vite 8.1.5: shadow-root mount + 5,000-row `VirtualList` scroll probe; three bundle-floor builds (HIGH for the numbers, LOW for generalizing them to the real dock, which is larger)
- npm registry, 2026-12-04: `effect` latest 4.2.0, `@effect/platform-node` 4.2.0, `@playwright/test` 1.65.2, `@axe-core/playwright` 4.14.1, `axe-core` 4.14.1, `vite` 8.4.1 (HIGH)
- Context7 `/effect-ts/effect-smol` MCP.md (LOW: pre-4.2 API paths, used only to confirm the toolkit/`toLayer` shape, which the installed source confirms)
