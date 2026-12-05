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
