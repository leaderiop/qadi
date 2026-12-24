# Phase 135: Site UX - Pattern Map

**Mapped:** 2026-12-07
**Files analyzed:** 52 new/modified (counting grouped page rows once per file)
**Analogs found:** 49 / 52 (`404.md` splash, the og route and the apple-touch endpoint have only partial analogs)

Every analog path below was checked with `git ls-files` on the `website` worktree: all are tracked source, none is a mirror.
Line numbers are from the files as read on 2026-12-07 at `c9ddbddfa`.

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `apps/website/src/layouts/SitePage.astro` (new) | layout | request-response (static render) | `src/pages/features.astro` L1-45 (head + SiteNav + main) and `src/pages/index.astro` L39-67 (og tags, skip link) | role-match (extract) |
| `apps/website/src/components/HeadMeta.astro` (new) | component | transform (props -> head tags) | `src/pages/index.astro` L40-65 (the only page with canonical/og/twitter) + `HeadFonts.astro` (shared head partial shape) | exact (extract) |
| `apps/website/src/components/SiteNav.astro` (modify) | component | transform | itself | exact |
| `apps/website/src/data/site-nav.js` (new) | data | transform (path -> active link) | `src/data/landing-budget.js` (frozen data read by page, gate and spec) | role-match |
| `apps/website/src/components/Header.astro` (modify) | Starlight override | transform | itself | exact |
| `apps/website/src/components/Head.astro` (new) | Starlight override | transform | `Header.astro` L25-26 (import Starlight default from `components/*`) | role-match |
| `apps/website/src/components/MobileMenuFooter.astro` (new) | Starlight override | transform | `Header.astro` + `SiteNav.astro` L99-112 (link list + GitHub) | role-match |
| `apps/website/src/components/ArabicWordmark.astro` (new) | component | transform | `src/components/landing/CodeRegion.astro` (small props-only component) | role-match |
| `apps/website/src/components/HeadFonts.astro` (delete) | component | — | — | — |
| `apps/website/src/components/landing/Footer.astro` (modify L20) | component | transform | itself | exact |
| `apps/website/src/components/landing/Hero.astro` (modify L92) | component | transform | `CodeRegion.astro` L15 (region role, label, tabindex) | exact |
| `apps/website/src/pages/{index,compliance,compare,features,models,packages,playground}.astro`, `blog/{index,[...slug]}.astro` (modify) | page | request-response | `features.astro` L1-45 | exact |
| `apps/website/src/pages/playground.astro` (modify CSP L27-39) | page/config | — | itself | exact |
| `apps/website/astro.config.mjs` (modify, outside `sidebar`) | config | build | itself L1-21 | exact |
| `apps/website/src/styles/starlight.css`, `landing.css`, `pages.css` + ~100 inline `font-family` sites (modify) | style | — | `starlight.css` L1, L16-18 | exact |
| `apps/website/src/route-middleware.ts` (modify) | middleware | request-response | itself L13-18 | exact |
| `apps/website/src/pages/og/[...route].ts` (new) | endpoint | file-I/O (build) | `src/pages/blog/rss.xml.js` (static endpoint reading a collection) | partial |
| `apps/website/src/data/og-card.js` (new) | utility | transform (pure) | `landing-budget.js` `ceilingOf` L37-46 | role-match |
| `apps/website/src/pages/apple-touch-icon.png.ts` (new) | endpoint | file-I/O (build) | `blog/rss.xml.js` | partial |
| `apps/website/src/content/docs/404.md` (new) | content | — | `src/content/docs/docs/index.md` L1-4 (frontmatter) | partial (no splash exists) |
| `apps/website/src/content.config.ts` (maybe: `i18n` collection) | config | — | itself L7-8 | exact |
| `apps/website/package.json` (add exact pins) | config | — | itself L21-35 (`"astro": "7.3.5"`) | exact |
| `apps/website/playwright.config.ts` (firefox/webkit projects) | config | — | itself L27-34 | exact |
| `apps/website/scripts/e2e.mjs` (install 3 engines) | script | batch | itself L15 | exact |
| `apps/website/e2e/fixtures.ts` (WIDTHS, own-origin, webkit scrollbar) | test fixture | event-driven | itself L26-74 | exact |
| `apps/website/e2e/cold-start.spec.ts` (modify L1, L22) | e2e | — | itself | exact |
| `apps/website/e2e/{wordmark,header,rail,hero-code}.spec.ts` (new) | e2e | request-response | `e2e/site.spec.ts` L328-366, `e2e/nav.spec.ts` L53-72 | exact |
| `apps/website/e2e/landing-budget.spec.ts`, `landing-motion.spec.ts` (modify) | e2e | — | themselves | exact |
| `apps/website/e2e/csp.spec.ts` (modify L33-64) | e2e | — | itself | exact |
| `apps/website/e2e/nav.spec.ts` (modify, link list) | e2e | — | itself L53-72 | exact |
| `apps/website/src/data/landing-budget.js` (second dated record) | data | — | itself L48-65 | exact |
| `apps/website/test/{site-nav,og-card}.test.ts` (new) | unit test | — | `test/landing-budget.test.ts` | exact |
| `apps/website/test/playwright-config.test.ts`, `landing-budget.test.ts` (modify) | unit test | — | themselves | exact |
| `scripts/lib/website-head.mjs` (new: `[arabic-wordmark]`, `[site-header]`, `[og-meta]`) | gate lib | transform over `Map<path,html>` | `scripts/lib/website-landing.mjs` | exact |
| `scripts/check-website-claims.mjs` (wire 3 families) | gate script | batch | itself L215-224, L318-338 | exact |
| `scripts/lib/website-links.mjs` (`[head-asset]`, `#search`) | gate lib | transform + file-I/O | itself L128-247 | exact |
| `scripts/check-website-links.mjs` (pass DIST for PNG reads) | gate script | batch | itself L61-79 | exact |
| `scripts/lib/website-build-warnings.mjs` (new, `[build-warning]`) | gate lib | transform (text -> problems) | `scripts/lib/website-links.mjs` L218-247 (planted table + runner) | role-match |
| `scripts/check-website-build.mjs` (spawn + capture) | gate script | streaming | itself L143-152 | exact |
| `apps/website/DESIGN.md`, `PRODUCT.md` (modify) | doc | — | themselves | exact |
| `spec/process/definitions-of-done.md` (rows 26, 30, 31, paragraphs, Revision 1.36) | doc | — | itself L8, L13, L50-55, L102-112, L408-422 | exact |
| `spec/README.md` (CCR row) | doc | — | itself L469 (CCR-QD-550) | exact |
| `.planning/phases/QD-135-site-ux/135-UAT.md` (new) | planning | — | `.planning/phases/QD-134-landing-value/134-UAT.md` | exact |

## Pattern Assignments

### `apps/website/src/layouts/SitePage.astro` (layout, new; no `src/layouts/` dir exists yet)

**Analog:** `src/pages/features.astro` L1-45 (the cleanest standalone page: `pages.css`, no inline head extras) plus `index.astro` L66-67 (skip link) and L128 (main landmark).

Head every standalone page hand-writes today (features.astro L23-30) — this is what moves into the shell:
```astro
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{title}</title>
    <meta name="description" content={description} />
    <HeadFonts />
  </head>
  <body>
    <SiteNav links={[ { href: "/docs/", label: "Docs" }, ... ]} />
    <main>
```
Skip link and main (index.astro L67, L128) — move the inline style into `pages.css` and grow to 44 px (D-16):
```astro
<a href="#main-content" class="mono skip-link" style="position:absolute;top:-40px;...">Skip to content</a>
...
<main id="main-content" tabindex="-1" style="position:relative;outline:none;">
```
Conventions to keep:
- Frontmatter doc comment first, citing requirement ids (SUX-05), not decision ids (134 kept `D-NN` out of shipped comments).
- Props: `title`, `description`, optional `path`/`ogTitle`; slots: default, `head` (playground CSP `<meta>`, landing JSON-LD index.astro L54-63), and anything before `main` (the landing's section rail). Note the landing's NAV comment (index.astro L69-80): the header must stay a sibling of the `overflow-x:hidden` wrapper, never inside it, or sticky breaks.
- `import "../styles/pages.css"` is the base (blog moves off `landing.css`-only, `blog/[...slug].astro` L3, `class="qadi-body"` L29 is undefined).
- `data-pagefind-body` goes on `main` via a prop for content pages only (not landing, playground, 404).

---

### `apps/website/src/components/HeadMeta.astro` (component, new)

**Analog:** `index.astro` L45-53 (only page with canonical/og/twitter) and `HeadFonts.astro` (a head-only partial imported by every page).
```astro
<link rel="canonical" href="https://qadi.dev/" />
<meta property="og:type" content="website" />
<meta property="og:url" content="https://qadi.dev/" />
<meta property="og:title" content="Qadi — Effect-native authorization for TypeScript" />
<meta name="twitter:card" content="summary" />        <!-- becomes summary_large_image -->
```
Build URLs from `Astro.site` (`site: "https://qadi.dev"`, astro.config.mjs L7) so they are absolute; never hand-type the host twice. Fonts part per RESEARCH Pattern 1 (`<Font cssVariable=… preload />` from `astro:assets`). Icons: `<link rel="icon" type="image/svg+xml" href="/favicon.svg">` (replaces the data-URI icon at index.astro L46) and `<link rel="apple-touch-icon" href="/apple-touch-icon.png">`. Export the head pieces so the Starlight `Head.astro` override renders the font + apple-touch lines only (Starlight already emits og:title/url/type, twitter:card, shortcut icon — RESEARCH Pattern 3).

---

### `apps/website/src/components/SiteNav.astro` (component, modify)

**Analog:** itself. Props block L15-28; two duplicated branches L31-115 (brand L35-48 and L76-89 are byte-identical); styles L117+, `.nav-tagline` at style L31-34 (`font-family: "IBM Plex Mono"; letter-spacing: 0.06em`), breakpoints `@media (max-width: 50rem|45rem|40rem)`; `<script>` for the toggle at file L~332.

Brand to replace in both branches:
```astro
<span class="wordmark">qadi</span>
<span class="nav-divider" aria-hidden="true" />
<span class="nav-tagline">قاضي · the judge</span>
```
-> `<ArabicWordmark />` (keep `.wordmark` for "qadi"; the new root class is `.wordmark-ar`, RESEARCH anti-pattern).
Link list: `links.map((link) => <a href={link.href} class={link.active ? "navlink nav-active" : "navlink"} aria-current={link.active ? "page" : undefined}>` (L59-63) stays; `links` comes from `site-nav.js` + current path instead of each caller. Keep `<slot name="extra" />` (L64) for Search. Delete the `homeHref` prop (brand is always `/`). UI-SPEC tiers use `min-width` lower bounds (D-08a); today's are `max-width` — convert when touching. Every literal `font-family` here moves to `var(--font-…)`.

---

### `apps/website/src/data/site-nav.js` (data, new)

**Analog:** `src/data/landing-budget.js` L46-65 — JSDoc-typed, `Object.freeze`, imported by page, e2e spec and the claims gate via `pathToFileURL` (check-website-claims.mjs L202).
```js
export const LANDING_BUDGET = Object.freeze({
  sectionIds: Object.freeze(pageSections.map(({ id }) => id)),
  ...
});
```
Shape: `export const NAV_LINKS = Object.freeze([{ href: "/", label: "Home" }, { href: "/docs/", label: "Docs" }, { href: "/playground/", label: "Playground" }, { href: "/compare/", label: "Compare" }, { href: "/blog/", label: "Blog" }, { href: "/compliance/", label: "Compliance" }].map(Object.freeze))` plus a pure `activeHref(path)`. Plain `.js` so the `.mjs` gate can import it without a TS loader (same reason landing-budget.js is `.js`). The four hand lists it replaces: `index.astro` L90-98, `features.astro` L32-39, `blog/[...slug].astro` L30-37, `Header.astro` L32-37.

---

### `apps/website/src/components/Header.astro` (Starlight override, modify)

**Analog:** itself L25-45.
```astro
import Search from "@astrojs/starlight/components/Search.astro";
import SiteNav from "./SiteNav.astro";
---
<div class="qadi-header">
  <SiteNav homeHref="/docs/" links={[ ... ]} mobileToggle={false} chrome={false}>
    <div slot="extra" class="qadi-search sl-flex print:hidden"><Search /></div>
  </SiteNav>
</div>
```
Change: drop `homeHref` and the hand list; read `Astro.locals.starlightRoute.hasSidebar` and pass `mobileToggle={!hasSidebar}` (404 splash has no Starlight toggle, RESEARCH Pattern 3). Update the doc comment L2-24 (it argues for `/docs/` brand — now false). The `@media (max-width: 50rem)` hide (L55-59) stays the docs tier.

### `apps/website/src/components/Head.astro` / `MobileMenuFooter.astro` (Starlight overrides, new)

**Analog:** `Header.astro` L19-25 import convention: `import Default from "@astrojs/starlight/components/Head.astro";` (Starlight's public `components/*` export; it ships no `virtual:starlight/*` types). Render `<Default />` then the HeadMeta font + apple-touch lines. MobileMenuFooter renders the `NAV_LINKS` list + GitHub anchor exactly as SiteNav L99-111. Register both in `astro.config.mjs` `components` (L16-21) — nowhere near `sidebar` (L22+).

---

### `apps/website/src/components/ArabicWordmark.astro` (component, new)

**Analog:** `src/components/landing/CodeRegion.astro` L1-23 (header comment citing requirement ids, `interface Props`, one root element, classes live in a stylesheet).
Markup per D-02: `<span class="wordmark-ar" lang="ar" dir="rtl">قاضي</span>` then a separate `·` and Latin `the judge` element. CSS rule (in a shared stylesheet the gate reads): `font-family: var(--font-plex-arabic); font-weight: 500; letter-spacing: 0; text-transform: none`. Callers: SiteNav (both branches), `Footer.astro` L20, og card text.

Footer line to replace (Footer.astro L20) — note the inline `letter-spacing:0.06em` the gate must refuse:
```astro
<span class="mono" style="font-size:13px;letter-spacing:0.06em;color:var(--footnote-gold);">قاضي · the judge</span>
```

---

### `apps/website/src/components/landing/Hero.astro` (modify L92)

**Analog:** `CodeRegion.astro` L15: `<div class="code-region mono" role="region" aria-label={label} tabindex="0">`.
Current L92: `<pre class="hero-code" style="margin:0;font-size:13px;line-height:1.5;white-space:pre-wrap;font-family:'IBM Plex Mono',monospace;">` -> `white-space:pre`, `font-family:var(--font-plex-mono)`, and the scrolling wrapper gets `role="region" aria-label="…" tabindex="0"` with `.code-region`'s focus ring rules from `landing.css`. Line text / `landing-samples.md` unchanged (D-10).

---

### Standalone pages (`index`, `compliance`, `compare`, `features`, `models`, `packages`, `playground`, `blog/index`, `blog/[...slug]`)

**Analog:** `features.astro` L1-45. Each loses `import HeadFonts` + `import SiteNav` + the hand `<html><head>` and wraps its body in `<SitePage title={title} description={description}>`. Keep each page's own frontmatter checks (`features.astro` L11-17 throws on empty/duplicate data: build fails rather than renders a default). `compliance.astro` L33+ inline `:root` tokens stay page-local.

### `apps/website/src/pages/playground.astro` (CSP, modify L19-39)

Current:
```js
"script-src 'self'",
"script-src-attr 'unsafe-hashes' 'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='",
"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
"font-src https://fonts.gstatic.com",
```
-> drop `script-src-attr`, `style-src 'self' 'unsafe-inline'`, `font-src 'self'`. No `'wasm-unsafe-eval'` (D-15a). Rewrite the L19-20 comment (it names the HeadFonts handler). The `<meta http-equiv>` moves into SitePage's `head` slot. Header Search here is a link to `/docs/#search`.

### `apps/website/e2e/csp.spec.ts` (modify)

`SHIPPED_CSP` literal L52-64 changes in the same commit as the page (its comment L47-51 states exactly that rule). Test L33-45 "…and the fonts swap" asserts `link[href*="fonts.googleapis.com"]` media=all — replace with a self-hosted font assertion (a `FontFace` with `status === "loaded"`), keep `__cspViolations` empty and the `consoleMessages` check. Add explicit `not.toContain("'unsafe-eval'")` / `"'wasm-unsafe-eval'"` on the literal.

---

### `apps/website/astro.config.mjs` (config)

**Analog:** itself L1-21. Change `import { defineConfig } from "astro/config"` (L1) to `import { defineConfig, fontProviders } from "astro/config"`; add top-level `fonts: [...]` (RESEARCH Pattern 1, four families, `cssVariable` names `--font-marcellus|--font-plex-sans|--font-plex-mono|--font-plex-arabic`, never `--font-sans`/`--font-mono`); in `starlight({...})` add `favicon: "/favicon.svg"` and `components.Head` / `components.MobileMenuFooter`. Sitemap `filter` only if `/404/` gets built (RESEARCH Open Question 1). Do not touch `sidebar`.

### Styles: font-family migration

**Analog:** `starlight.css` L1 and L16-18:
```css
@import url("https://fonts.googleapis.com/css2?family=Marcellus&family=IBM+Plex+Sans:wght@400;500;600;700&...");  /* delete */
@theme {
  --font-sans: "IBM Plex Sans", sans-serif;   /* -> var(--font-plex-sans) */
  --font-mono: "IBM Plex Mono", monospace;    /* -> var(--font-plex-mono) */
```
Then `grep -rnE "font-family|Marcellus|IBM Plex" src/components src/styles src/pages` (about 103 hits, 11 files: SiteNav style L16/L32/L78/L114, Hero L92 inline, `landing.css`, `pages.css`, `compliance.astro`, `playground.astro`, `Architecture.astro`). Every one reads the variable; a missed literal is invisible on this Mac (Plex Mono is installed locally).

---

### `apps/website/src/route-middleware.ts` (middleware, modify)

**Analog:** itself L10-18:
```ts
import { defineRouteMiddleware } from "@astrojs/starlight/route-data";
export const onRequest = defineRouteMiddleware((context) => {
  const { entry } = context.locals.starlightRoute;
  if (entry.id !== "docs" && !entry.id.startsWith("docs/")) return;
  ...
});
```
Add, for every route (the banner guard stays only around the banner), pushes into `context.locals.starlightRoute.head` of `{ tag: "meta", attrs: { property: "og:image", content } }`, `og:image:width/height/alt`, `twitter:image`. Push only tags Starlight does not already emit. Image URL from the same `og-card.js` key function the route and gate use. Keep the doc comment's style (what, then why).

### `apps/website/src/pages/og/[...route].ts` and `apple-touch-icon.png.ts` (endpoints, new)

**Analog (partial):** `src/pages/blog/rss.xml.js` L1-21 — a static endpoint that reads a collection with the same draft filter as the page:
```js
const posts = await getCollection("blog", ({ data }) => import.meta.env.MODE !== "production" || data.draft !== true);
```
The og route is `export const { getStaticPaths, GET } = await OGImageRoute({ pages, getSlug, getImageOptions })` (RESEARCH Pattern 5): name the file `[...route].ts` (not `.png.ts`), pass explicit keys, always pass `fonts:` as `@fontsource` file paths (the default is a remote URL), logo PNG rendered by sharp into the og cache dir (never `src/`). The apple-touch endpoint: `GET` returns `new Response(await sharp(svgBytes).resize(180,180).png().toBuffer(), { headers: { "Content-Type": "image/png" } })` reading `public/favicon.svg`. Build-time `node:fs` is allowed in `apps/website` (route-middleware already reads facts at build).

### `apps/website/src/data/og-card.js` (utility, new)

**Analog:** `landing-budget.js` `ceilingOf` L37-46 — a JSDoc'd pure function exported from data, pinned by a vitest file and reused by a gate:
```js
/** A measured page height plus 3 %, rounded up to a multiple of 50 px. ... @param {number} height @returns {number} */
export const ceilingOf = (height) => Math.ceil((height * 103) / 5000) * 50;
```
`cardTitle(title)` returns the site card text when `/\d/.test(title)`; `ogKey(path)`/`ogUrl(path)` shared by route, middleware, SitePage and `[og-meta]`.

### `apps/website/src/content/docs/404.md` (content, new)

**Analog (partial):** `src/content/docs/docs/index.md` L1-4 frontmatter (`title`, `description`). Add `template: splash`, no `draft` (shows the draft notice). Body links: `/`, `/docs/`, `/docs/#search`. Exempt in the links gate's orphan rule by id (`website-links.mjs` L176-178 `unreached` filter: add `/404/index.html` beside the `/docs/index.html` exemption, with a one-line reason) only if it lands under `/docs/`; else it is outside that rule.

---

### `apps/website/playwright.config.ts` (config)

**Analog:** itself L27-34:
```ts
projects: [
  { name: "chromium", use: { ...devices["Desktop Chrome"], editorMode: "plain" } },
  { name: "chromium-editor", use: { ...devices["Desktop Chrome"], editorMode: "editor" },
    testIgnore: /(^|\/)(cold-start|nav|editor|landing|landing-motion|landing-budget|index-pages|compare|compliance|site)\.spec\.ts$/ },
],
```
Add `const CROSS_ENGINE = /(^|\/)(wordmark|header|rail|hero-code|landing-motion|landing-budget)\.spec\.ts$/` and `{ name: "firefox", use: { ...devices["Desktop Firefox"], editorMode: "plain" }, testMatch: CROSS_ENGINE }`, same for `webkit` / `devices["Desktop Safari"]`. Append the four new names to the editor ignore list. Update the header comment L4-14 ("Chromium only, in two projects").

### `apps/website/test/playwright-config.test.ts` (unit test, modify)

**Analog:** itself L4-22 (`config.projects?.find((p) => p.name === …)`, names loop under relative and absolute paths, a negative list that must not be swallowed). Add: the four new names in the skip list; a `describe` pinning firefox/webkit `testMatch` to exactly the six names (and not e.g. `site`, `playground`).

### `apps/website/scripts/e2e.mjs` (L15)

```js
const install = process.env["CI"] ? ["install", "--with-deps", "chromium"] : ["install", "chromium"];
```
-> `"chromium", "firefox", "webkit"` in both arms; update the L2-4 comment.

### `apps/website/e2e/fixtures.ts` (fixture, modify)

**Analog:** itself. Replace `stubFontHosts` (L26-34) and the `fontHosts` auto fixture (L53-60) with an own-origin fixture (RESEARCH "own-origin fixture"; read `baseURL` with a guard, no `!`). Keep an exported function form, since `cold-start.spec.ts` L1/L22 calls it on its own context. Auto-fixture shape to copy:
```ts
export const test = base.extend<{ fontHosts: void; editorMode: EditorMode; editorSetup: void }>({
  fontHosts: [async ({ context }, use) => { await stubFontHosts(context); await use(); }, { auto: true }],
```
WebKit overlay-scrollbar fixture: auto, `testInfo.project.name === "webkit"` only, `context.addInitScript` adding `::-webkit-scrollbar{display:none}` (the `editorSetup` fixture L62-73 is the `addInitScript` precedent). Add `export const WIDTHS = Object.freeze([360, 390, 719, 720, 768, 799, 800, 959, 960, 961, 1024, 1279, 1280, 1440, 1920])` at height 900 plus `SHORT = { width: 1280, height: 560 }`. JSDoc each export with the why, as L5-10 does for `withoutHitArea44` (reused as-is for D-16).

### New e2e specs (`wordmark`, `header`, `rail`, `hero-code`)

**Analog:** `e2e/site.spec.ts` L328-353 (width loop inside one test, `evaluateAll` reading computed style, `noSidewaysScroll`):
```ts
test("LAND-06: a code line in the panel never wraps mid-token, at 320px and at 1440px", async ({ page }) => {
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/", { waitUntil: "load" });
    const rows = await page.locator(".code-region").evaluateAll((regions) => ...);
    for (const row of rows) { expect(row.whiteSpace).toBe("pre"); ... }
```
and `e2e/nav.spec.ts` L53-72 (`for (const [path, own] of [...] as const) test(...)` per page, `aria-current="page"` and `nav-active` class). Imports always `import { expect, test } from "./fixtures.ts"` (never `@playwright/test` directly for `test`). Titles start with the requirement id (`SUX-04: …`), no decision ids. Contrast via `e2e/contrast.ts` `measure`/`expectClears` (site.spec.ts L3). Wordmark assertion per RESEARCH Code Examples (`FontFace.status`, ratio < 0.8, `["0px","normal"]`). Loop widths from `WIDTHS`, one test per page. `site.spec.ts`/`nav.spec.ts` keep their tests; update `nav.spec.ts` `LABELS` to the six-link list.

### `apps/website/src/data/landing-budget.js` + `test/landing-budget.test.ts` + `e2e/landing-budget.spec.ts`

**Analog:** landing-budget.js L48-65. Keep `desktop`/`mobile` 2026-12-06 record and `ceilings` derived from it; add a second frozen record (`measuredSelfHosted`, date, condition naming self-hosted fonts, engine list, WebKit overlay emulation, OS) and a field stating which record the spec enforces. Test L26-29 asserts `condition` contains `"stubbed"` — keep it and add a test for the second record; keep L7-10 pins (7650/13200). Spec L5-7 comment says "The fixture stubs…" — reword; L22 `toBeLessThanOrEqual(LANDING_BUDGET.ceilings[name])` unchanged.

### `apps/website/test/site-nav.test.ts`, `og-card.test.ts` (unit, new)

**Analog:** `test/landing-budget.test.ts` L1-30: `import { describe, expect, it } from "vitest"`, import the `.js` data module by relative path, `describe("… (SUX-05)")`, small `it` blocks each pinning one rule.

---

### `scripts/lib/website-head.mjs` (gate lib, new: `[arabic-wordmark]`, `[site-header]`, `[og-meta]`)

**Analog:** `scripts/lib/website-landing.mjs` — exact skeleton.
- Header doc comment (L1-15): what the family holds, the requirement id, the markup it reads, and "both the rule and its planted self-check live here".
- Reuse helpers rather than re-writing: `stripComments` L25, `tagsOf` L28-37 (tag + attribute map with quoted `>` handled) — either export them from `website-landing.mjs` or import from `website-claims.mjs` (`visibleBlocks` L67, `valueOf` L95 are already exported there). Do not invent a third HTML tokenizer.
- Check function shape (L87-92):
```js
export const checkLandingBudget = ({ html, styles, scripts, sections, budget }) => {
  if (html === undefined) return { problems: ["[empty-input] no built landing page"] };
  const problems = [];
  const fail = (family, detail) => problems.push(`[landing-budget] ${PAGE}: ${family}: ${detail}`);
```
  -> `checkSiteHead({ pages, styles, navLinks, site, cardTitle })`, empty `pages` -> `[empty-input]`, problems `[arabic-wordmark] <path>: …`, `[site-header] <path>: …`, `[og-meta] <path>: …`.
- Planted builder + table (L170-198):
```js
const planted = (label, expect, patch) => ({ label, input: patch === null ? { ...landingSite(), html: undefined } : landingSite(patch), expect });
export const LANDING_BUDGET_SELF_CHECK = Object.freeze([
  planted("a clean landing", [], {}),
  planted("an extra section", "[landing-budget] /index.html: sections", { shown: [...] }),
```
  Required planted cases: bare قاضي, mono-tagged قاضي, inline-spaced قاضي (or spaced ancestor), stylesheet rule missing the family; missing link, reordered list, docs-only brand href `/docs/`, no search control; relative og:image, `twitter:card=summary`, missing `twitter:image`, card title with a digit; plus one clean control and one `null` -> `[empty-input]`.
- Runner (L396-405), including the "emptied table is itself a failure" guard:
```js
export const runLandingBudgetSelfCheck = () =>
  LANDING_BUDGET_SELF_CHECK.every(({ expect }) => Array.isArray(expect))
    ? ["no planted case"]
    : LANDING_BUDGET_SELF_CHECK.filter(({ input, expect }) => {
        const { problems } = checkLandingBudget(input);
        return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
      }).map(({ label }) => label);
```
- Stale controls to re-run after fonts land (RESEARCH Pitfall 8): `website-landing.mjs` L271/L279 and `website-tables.mjs` L900 plant a `fonts.googleapis.com` link as a passing control.

### `scripts/check-website-claims.mjs` (gate script, modify)

**Analog:** itself. Self-check block before the skip (L215-224):
```js
const landingBudgetMisjudged = runLandingBudgetSelfCheck();
for (const label of landingBudgetMisjudged) {
  console.error(`website-claims  [landing-budget] [landing-self-check] planted case "${label}" was not judged as planted (${LANDING_BUDGET_SELF_CHECK.length} cases)`);
}
if (landingBudgetMisjudged.length > 0) process.exit(1);
console.log(`website-landing: self-check passed (${LANDING_BUDGET_SELF_CHECK.length} cases)`);
```
Real check after `readBuiltPages` (L318-338 pattern: import the site data module with `await import(pathToFileURL(join(ROOT, "apps/website/src/data/site-nav.js")).href)`, run, print problems prefixed `website-claims  `, `process.exit(1)` on any, then one summary `console.log`). Stylesheets for `[arabic-wordmark]` come from `linkedStyleHrefs` (website-landing.mjs L45) read out of `DIST`. Add one paragraph per family to the header comment L21-38.

### `scripts/lib/website-links.mjs` (`[head-asset]`, `#search`)

**Analog:** itself. Fragment rule (L147-153):
```js
const preset = target === PLAYGROUND && wanted.startsWith(PRESET_FRAGMENT) && presetIds.has(wanted.slice(PRESET_FRAGMENT.length));
if (wanted.toLowerCase() !== "top" && !preset && !scanned.get(target).ids.has(wanted)) {
  problems.push(`[missing-fragment] ${page}: ${value} (no id "${wanted}" on ${target})`);
}
```
Add a `search` acceptance only when `scanned.get(target)` holds a search control (Starlight's `site-search` element / the shell's marker), documented in the `checkLinks` JSDoc (L118-127) beside the preset rule. `[head-asset]`: `checkLinks` gets an optional `readAsset(path) -> Buffer` (the script passes `(p) => readFileSync(join(DIST, p))`; planted cases pass an in-memory map) — keeps the lib free of `DIST`. PNG size by IHDR (`buf.readUInt32BE(16)`, `readUInt32BE(20)` after the 8-byte signature check). Absolute `https://qadi.dev/...` image URLs map to `dist` paths. Planted cases go into `LINKS_SELF_CHECK` (L218-238) via `withBody`/`site()` (L189-211; extend `files` in `site()` beyond `/favicon.svg`): accepted `/docs/#search`, refused `#search` on a page with no control, missing og file, 1199×630 PNG, 179×180 icon, a favicon that is not SVG. The control page already has `<link rel="icon" href="/favicon.svg">` (L193).

### `scripts/check-website-links.mjs`

**Analog:** itself L61-79 (`readBuiltPages`, preset ids read from source, one summary line). Pass `readAsset`; add the head-asset count to the summary `console.log`. Keep `LINK_FLOOR` comment style (L27-30, dated measurement) if the floor is revisited.

### `scripts/lib/website-build-warnings.mjs` (new) + `scripts/check-website-build.mjs`

**Analog for the lib:** `website-links.mjs` L210-247 planted-table/runner shape (above). `warningsOf(text)` matches `[WARN] [tag] message` anywhere in a line (the 404 line is mid-line: `12:39:24   ├─ /404.html12:39:24 [WARN] [content] Entry docs → 404 was not found.`), drops timestamps, compares exact against `BUILD_WARNING_ALLOW = Object.freeze([{ line, reason }])`. Problems prefixed `[build-warning]`. Planted: the exact 404 line (refused), an unknown warning (refused), the allowed i18n line if kept (accepted), a clean log (accepted).

**Analog for the script:** `check-website-build.mjs` L143-152:
```js
try {
  execFileSync("pnpm", ["--filter", "@qadi/website", "check"], { cwd: ROOT, stdio: "inherit" });
} catch (error) {
  process.exit(typeof error.status === "number" ? error.status : 1);
}
```
-> `spawn` with `stdio: ["inherit", "pipe", "pipe"]`, tee each chunk to `process.stdout`/`stderr` and accumulate, await `close`, exit with the child status if non-zero, then run `warningsOf` and fail via `die()` (L29-33, `PREFIX = "website-build: "`). Self-check runs first, before the build, and before the below-floor skip like the other gates. Never `stdio: "pipe"` with `execFileSync` (1 MiB `maxBuffer`). Imports stay `node:` prefixed (L19-22).

---

### `apps/website/DESIGN.md` / `PRODUCT.md` (docs)

Edit in place:
- DESIGN.md L104 ("Type carries the judge vs. evidence split…") and L109 ("three faces, three fixed jobs, never swapped"): add the one Plex Sans Arabic exception (wordmark only, never a fourth text face).
- DESIGN.md L146 (Footnote Gold: "the nav's 'قاضي · the judge' subtitle") — update to the wordmark component.
- DESIGN.md L228-232 Navigation: delete "no separate mobile nav pattern exists yet"; describe the header tiers, Search, 44 px targets; grep for "keeps its own sizes until the header is reworked" and any Google Fonts mention. Add the og card and favicon.
- PRODUCT.md L41 brand line: "Marcellus … IBM Plex Sans/Mono" gains the Plex Sans Arabic wordmark and self-hosted fonts.

### `spec/process/definitions-of-done.md` + `spec/README.md`

**Analog:** the 1.35 entry (L8, L13) and CCR-QD-550 (README L469).
- L8 `Revision | 1.35` -> `1.36`; prepend to L13's Change History: `1.36 (2026-12-0X): Row 26 and its paragraph: …[build-warning], Firefox and WebKit projects, the wordmark, header, rail and hero-code specs; row 30 and its paragraph: [head-asset] and the /docs/#search fragment; row 31 and its paragraph: [arabic-wordmark], [site-header] and [og-meta] (CCR-QD-NNN)<br>` — one entry, newest first, `<br>`-joined.
- Rows L50 (26), L54 (30), L55 (31) amended in place (append clauses; L50 currently lists specs `landing, landing-motion, landing-budget, index-pages, compare, compliance and site` — add the four new ones and the engines), and their paragraphs: step 26 at L102-112, step 30 at L408+, step 31 at L422+. Name the script with every number (`node scripts/check-website-build.mjs`), per AGENTS.md §15.
- CCR: reserve with `node scripts/next-id.mjs CCR` (never a placeholder; `[no-numbering-placeholder]`). Row shape (README L469): `| CCR-QD-NNN | date | spec/README.md (this row, opened here), spec/process/definitions-of-done.md Rev 1.36 (rows 26, 30 and 31 and their paragraphs), <files> | **One-sentence bold summary.** No step was added: … (SUX-01 to SUX-06). |`
- Verify: `node scripts/check-dod-table.mjs < /dev/null`.

## Shared Patterns

### Gate house skeleton (all new families)
**Source:** `scripts/lib/website-landing.mjs` L87-92, L188-198, L396-405; `scripts/lib/website-links.mjs` L218-247; `scripts/check-website-claims.mjs` L215-224.
**Apply to:** `website-head.mjs`, `website-build-warnings.mjs`, the `website-links.mjs` additions.
- `[family] <page>: <detail>` problem strings; `[empty-input]` on no input; `[]` expect for clean controls; planted tables frozen and run every invocation before any `dist/` read; an all-control table reports `"no planted case"`; offline, no wall-clock, no registry.
- Pure check functions take data (`Map<path,html>`, file reader) so planted cases need no disk.

### One definition, many readers
**Source:** `landing-budget.js` imported by `e2e/landing-budget.spec.ts` L1, `test/landing-budget.test.ts` L3 and the claims gate L202.
**Apply to:** `site-nav.js` (SiteNav, MobileMenuFooter, header.spec, `[site-header]`), `og-card.js` (route, middleware, HeadMeta, `[og-meta]`), `WIDTHS` in `fixtures.ts` (every matrix spec). Plain `.js` + JSDoc so `.mjs` gates import without a loader.

### Fonts only through variables
**Source:** `starlight.css` L16-18 `@theme`.
**Apply to:** every CSS file and inline style in `src/`. Astro's family name is `"<name>-<hash>"`, so a literal never matches. Specs assert `FontFace.status === "loaded"`, never computed family text or `document.fonts.check`.

### Requirement ids in titles and comments
**Source:** `site.spec.ts` titles (`"LAND-06: …"`), `route-middleware.ts` L2 (`NPMD-01`).
**Apply to:** every new spec title and shipped comment: cite `SUX-0N`/`FACT-06`, never `D-NN`.

### Build-time failure over defaults
**Source:** `index.astro` L29-33, `features.astro` L11-17, `route-middleware.ts` L5-7.
**Apply to:** og route (throw on an empty title), site-nav (throw on an unknown active path only if that is the rule), apple-touch (no fallback image).

## No Analog Found

| File | Role | Data Flow | Reason |
|---|---|---|---|
| `apps/website/src/pages/og/[...route].ts` | endpoint | file-I/O | No image endpoint exists; follow RESEARCH Pattern 5 (`OGImageRoute`), with `rss.xml.js` only for endpoint/collection conventions |
| `apps/website/src/pages/apple-touch-icon.png.ts` | endpoint | file-I/O | No binary endpoint exists; sharp per RESEARCH (probe `sharp-icon`) |
| `apps/website/src/content/docs/404.md` | content | — | No `template: splash` page exists; Starlight's documented 404 entry (RESEARCH Pitfall 4, Open Question 1) |

## Metadata

**Analog search scope:** `apps/website/{src,e2e,test,scripts}`, `scripts/check-website-*.mjs`, `scripts/lib/website-*.mjs`, `spec/process/definitions-of-done.md`, `spec/README.md`, `.planning/phases/QD-134-landing-value/134-PATTERNS.md`
**Files scanned:** about 40 read or grepped
**Pattern extraction date:** 2026-12-07
