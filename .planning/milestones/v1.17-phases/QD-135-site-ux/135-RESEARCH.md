# Phase 135: Site UX - Research

**Researched:** 2026-12-07
**Domain:** Astro 7.3.5 Fonts API with self-hosted `@fontsource` faces, Starlight 0.42.10 component overrides and Pagefind, cross-engine Playwright (Chromium, Firefox, WebKit), Arabic shaping in browsers and in CanvasKit, build-time og cards, and new claims/links/build gate families in the house style
**Confidence:** HIGH for every mechanism below that was read in installed source or run this session (fonts, Search, 404, og renderer, CSP, three-engine joining, page heights); MEDIUM for the one 404 build outcome that could not be built without writing into `src/` (Open Question 1); LOW only where tagged `[ASSUMED]`

Tags: `[VERIFIED: path:lines]` = file opened this session, value quoted verbatim beside the claim; `[VERIFIED: probe <name>]` = a script run this session in the scratchpad, output pasted; `[VERIFIED: npm registry]` = `npm view` this session; `[CITED: url]` = official docs read this session (Context7); `[ASSUMED]` = not checked this session.

All probe scripts are in `/private/tmp/claude-502/s/093317744701/scratchpad/probe-scripts/`; the scratch build is `/private/tmp/claude-502/s/093317744701/scratchpad/build-dist/` (built from the `website` branch at `90087a72a` with `astro build --outDir`, log `/private/tmp/claude-502/s/093317744701/scratchpad/build.log`). Nothing was written into the repository; `git status --short` after the session shows only the two pre-existing entries (`M .planning/config.json`, `?? .planning/state.json`). The owner's dev server on 4321 was only read (`curl` returned 200 before and after); the scratch static server on 4398 was stopped.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions (verbatim from 135-CONTEXT.md `<decisions>`, including the orchestrator's amendments and Claude's Discretion)

### Fonts, the Arabic wordmark and page length (SUX-03 length, SUX-04, SUX-05 blog fonts)
- **D-01 Self-hosted fonts, one source for every page:** the brand faces are served from the site's own origin through
  Astro's Fonts API with the local provider. Those faces are Marcellus 400, IBM Plex Sans 400/500/600, IBM Plex Mono
  400/500/600, and IBM Plex Sans Arabic for the wordmark only.
  - The files come from exact-pinned `@fontsource` packages (OFL, licence shipped in the package). No font binary is
    committed and no font is fetched from a network at build time.
  - The Google Fonts links go: `HeadFonts.astro`'s `FONT_HREF` and its `onload` swap, the `@import` on line 1 of
    `starlight.css`, and the playground CSP's `fonts.googleapis.com`/`fonts.gstatic.com` hosts and its
    `script-src-attr` hash for that handler. `font-src 'self'` replaces them.
  - The `<Font>` component emits the faces with preloads for the above-the-fold faces and Astro's metric-adjusted
    fallbacks. Starlight pages get it through a `Head` component override.
  - `stubFontHosts` in `e2e/fixtures.ts` is replaced by a fixture that fails a spec on any request to a host other than
    the preview server. The suite stays offline, and an external font request becomes a failure, not a silent stub.
  - Rejected alternatives: keeping the CDN and adding the Arabic family to its URL (research STACK.md). It leaves the gate
    measuring a different page from the one readers get (the 31 px gap of 134-UAT test 2) and keeps a third-party
    request on a site about audit. Committing font binaries was rejected because they carry no provenance.
- **D-02 The Arabic wordmark's markup:** one shared component renders `<span lang="ar" dir="rtl">قاضي</span>`, followed by
  the Latin "the judge" as its own element, with the middle dot kept outside the Arabic run.
  - It is used everywhere the word appears: the header lockup in `SiteNav.astro` (both branches), the landing footer
    (`Footer.astro`) and the og card (D-18).
  - Its CSS: `font-family: "IBM Plex Sans Arabic"` at weight 500, `letter-spacing: 0`, no `text-transform`, and a size
    optically matched to the Latin beside it.
  - The Arabic face is subset to the wordmark's letters (a `unicode-range` or subset file), with its shaping features
    kept, so no other page text can ever fall into it.
  - No curved ornament is placed around it (Angles-Not-Circles).
  - Rejected alternative: an outlined SVG path. It would need no font, but it is not text (no `lang`, no selection), and
    SUX-04 names the font.
- **D-03 Joined letters are checked, not assumed:** a cross-engine spec, run in the Chromium, Firefox and WebKit projects
  (D-07), checks every page type that shows the wordmark:
  - the Arabic face is loaded (`document.fonts.check` for the word);
  - the computed `letter-spacing` of the Arabic run is `0px` or `normal`, and its `lang` is `ar`;
  - joining is real: the run's rendered width differs from a control rendering of the same letters separated by U+200C
    (ZWNJ, which forces isolated forms) by a margin the spec states.

  The claims gate gains `[arabic-wordmark]` over every built page:
  - every occurrence of قاضي sits inside an element with `lang="ar"`;
  - no inline `letter-spacing` sits on that element or an ancestor of it;
  - the stylesheet rule for the shared class sets the Plex Sans Arabic family and zero spacing;
  - planted cases cover a bare string, a mono-tagged string and a spaced string.
- **D-04 DESIGN.md and PRODUCT.md record the exception in the same change (SUX-04, FACT-06):**
  - DESIGN.md's "three faces, three fixed jobs" and the Serif-Judges rule gain the one exception. IBM Plex Sans Arabic
    sets the Arabic wordmark قاضي and nothing else, and it is never a fourth text face.
  - The same change removes the stale lines: "The nav keeps its own sizes until the header is reworked", "no separate
    mobile nav pattern exists yet", and any Google Fonts mention. It describes the header (D-12/D-15), the og card
    (D-18) and the favicon (D-17).
  - PRODUCT.md's brand line names the Plex Sans Arabic wordmark and self-hosted fonts.

  FACT-06 is marked complete by the orchestrator with SUX-04, after the gate evidence.
- **D-05 Shipped browsers are a UAT item, not a blocking checkpoint:** automated evidence is the Playwright Firefox and
  WebKit run (D-03, D-07).
  - `135-UAT.md` carries one item for real Safari on macOS and iOS, and real Firefox: the wordmark is joined, the header
    and search work, the landing's regions pause and play, and reduced motion is honoured.
  - It also absorbs 134-UAT test 1, which asks the same question of the same pages.
  - Nothing waits on it to complete the phase, as in Phases 132 to 134.
- **D-06 Page length is measured with the real fonts and fits the unchanged ceilings:**
  - With D-01 the height spec loads the self-hosted fonts, so the gate measures the page a reader gets.
  - `landing-budget.js` keeps its 2026-12-06 stubbed record, from which `ceilingOf` derives the unchanged ceilings. It
    gains a second dated record for the new condition (self-hosted fonts, engine and OS), and the `condition` string
    states which record the spec enforces.
  - `landing-budget.test.ts` keeps pinning the ceilings at most 7,650 / 13,200 px.
  - The spec runs in Chromium, Firefox and WebKit, and the ceiling binds in all three.
  - If the page is over a ceiling, it is brought under in this order, never by moving a ceiling:
    1. the hero code stops wrapping (D-10), which removes the wrapped rows at 390 px;
    2. spacing and layout;
    3. copy moved to the index pages.
  - Each figure, before and after, per engine and width, goes into the plan SUMMARY. This answers 134-UAT test 2 (the
    real-font 13,231 px at 390), which the orchestrator closes from that evidence.
  - Rejected alternative: keeping the stubbed condition and measuring the real-font page by hand. The gate would keep
    passing a page readers never see.

### The landing at every width and engine (SUX-01, SUX-02, SUX-03 motion)
- **D-07 Three engines in the website suite:** `playwright.config.ts` gains `firefox` and `webkit` projects. They run a
  named cross-engine spec set:
  - the wordmark (D-03);
  - the header and shell (D-16);
  - the rail and label (D-08, D-09);
  - the hero code (D-10, D-11);
  - motion (D-12);
  - the landing budget (D-06).

  `apps/website/scripts/e2e.mjs` installs `chromium firefox webkit` (`--with-deps` on CI only, as today). This stays
  inside step 26 (`pnpm website`). The two Chromium projects keep everything else. Rejected alternative: a separate
  cross-engine command, which would be a new step.
- **D-08 The width matrix:** every SUX-01/SUX-02 spec iterates one exported list of widths: 360, 390, 768, 959, 960, 961,
  1024, 1280, 1440 and 1920, at a 900 px height, plus 1280×560 for the short-height rule.
  - The list lives in `e2e/fixtures.ts`, so the specs cannot drift apart. It includes both sides of every breakpoint
    the rail and header use.
  - Rejected alternative: sampling two widths. 134 shows that is how the overlap regressed (research Pitfall 23).
- **D-09 The rail and its label never overlap content:**
  - At every matrix width where the rail shows, the rail box is disjoint from every content box in `main`: text, cards,
    code regions and figures.
  - With each dot focused in turn, which forces its label visible, the label box is disjoint from them too.
  - The rail shows only where the side gutter holds it. The label shows on hover and focus only where the gutter also
    holds the label. Elsewhere the dot keeps its `aria-label` and the section headings orient the reader.
  - The rail's visibility boundary is made identical in the three engines. 134 found a 1 px WebKit edge at exactly
    960 px. The spec asserts the boundary at 959, 960 and 961 px in all three engines, not one engine's rounding.
  - Rejected alternative: a label that overlays content as a tooltip. SUX-01 says "never".
- **D-10 Hero code never wraps; it scrolls inside itself:** `.hero-code` moves from `white-space: pre-wrap` to `pre`.
  - The code panel becomes a focusable, labelled scroll region on the house `CodeRegion` pattern from 134 (tab stop,
    visible focus ring, no sideways page scroll), so a long line scrolls inside the panel at narrow widths.
  - The 134 mid-token test (`site.spec.ts`, "never wraps mid-token") extends from `.code-region` to `.hero-code` over
    the full matrix in three engines: every line is one rendered row and the page never scrolls sideways.
  - The hero sample's text and its compiled `hero` region in `landing-samples.md` do not change. A line-break change
    would also change the doc-examples mirror.
  - Rejected alternatives: re-flowing the sample to about 35 columns, which harms the desktop read, and
    `overflow-wrap: anywhere`, which wraps mid-token.
- **D-11 Hero code contrast covers every token of every line in every state:** a spec measures the colour of every token
  `span` of every `.hero-code` line against its composited background, at 4.5:1. That background is the lit tint over
  the panel over the page for lit lines, and the panel over the page for unlit lines.
  - It does this once per walkthrough step, each step lit in turn, plus the reduced-motion start state.
  - It uses the existing `contrast.ts` measure. The existing contrast test rates only the first matching span.
  - A failing token colour is fixed in the hero's syntax palette, which the playground's editors reuse (DESIGN.md), and
    stays within the DESIGN.md ramp. Rejected alternative: sampling representative lines.
- **D-12 Motion is re-verified, not rebuilt:**
  - The `landing-motion` spec (134 plan 07) runs in the three engines: both regions advance, pause and resume from their
    controls by mouse, Space and Enter, and start paused under `prefers-reduced-motion` with all content shown.
  - `[landing-budget]`'s rules (2 regions, markers, pause controls, no stray `infinite`) are unchanged.
  - The new shell and header add no autonomous motion. The scroll-progress line is scroll-linked, not autonomous.
    Search's open and close transitions honour reduced motion.
  - Any code change here is a fix to a failure found by the three-engine run.

### One header and one page shell (SUX-05)
- **D-13 One standalone page shell:** a new `SitePage.astro` layout is used by every non-Starlight page: the landing,
  `/compliance/`, `/compare/`, `/features/`, `/models/`, `/packages/`, `/playground/`, `/blog/` and each blog post.
  - It owns `<head>`: charset, viewport, title, description, canonical URL, og and twitter tags (D-18), icons (D-17) and
    fonts (D-01). It also owns the skip link, the header and the `main` landmark.
  - Pages pass a title, a description and slots. The playground passes its CSP `<meta>` through a head slot.
  - The blog moves from `landing.css` alone to the shell's `pages.css` base. Its body text is IBM Plex Sans; today it
    falls back to the browser serif because `.qadi-body` is undefined. Its headings stay Marcellus and its code stays
    Plex Mono.
  - Starlight docs keep their own layout. Their `Header` and a new `Head` override call the same head-meta helper and
    the same header component, so the two shells cannot drift.
  - Rejected alternative: patching each page's hand-written head. Eight hand copies is how the blog lost its body font.
- **D-14 One link list, one header everywhere:**
  - The header is the star mark, "qadi", the Arabic wordmark and "the judge". The brand links to `/` on every page,
    docs included. Today the docs brand links to `/docs/`.
  - Then come the links Home, Docs, Playground, Compare, Blog and Compliance, in that order, from one exported list.
    The active link is chosen by the current path.
  - Then Search, then GitHub.
  - `/compare/` gets its header entry here (134 deferred it). `/features/`, `/models/` and `/packages/` stay reached
    from the landing's "All N" links and the footer, because the bar would not hold ten links and Search at 1280 px.
  - Rejected alternatives: all ten links, and a dropdown menu, which is a new nav pattern DESIGN.md does not have.
- **D-15 Search is the same everywhere:**
  - Every page's header carries the same Pagefind search, with ⌘K/Ctrl+K and a dialog.
  - On docs it is Starlight's `<Search />`, as today. On standalone pages, plan 1 spikes whether Starlight's `Search`
    renders outside a Starlight route. If it does, it is reused; if not, the shell loads Pagefind's own UI
    (`@pagefind/default-ui`, already installed through Starlight) on first open, against the same `/pagefind/` index,
    styled to match.
  - The standalone content pages (blog posts, compliance, compare, features, models, packages) gain
    `data-pagefind-body` on their main content, so search finds them. The landing, the playground and the 404 stay
    unindexed.
  - The playground's CSP gains exactly `'wasm-unsafe-eval'` in `script-src`, for Pagefind's WebAssembly, and nothing
    else. `csp.spec.ts` asserts that one addition and still refuses `'unsafe-eval'` and inline script.
- **D-16 The header at every width, and its targets:**
  - Under 45rem the standalone hamburger opens the same link list, Search and GitHub.
  - Docs keep Starlight's mobile menu, and a `MobileMenuFooter` override renders the same link list there. So every
    page reaches every header link at every width.
  - The skip link, the nav links, the toggle, Search and GitHub each have a 44 px target at every matrix width. These
    are the items 134's UI fix left for this phase (17 px links, the 37 px skip link, the 36 px toggle).
  - The checks:
    - an e2e spec opens the landing, a docs page, a blog post, `/compliance/`, `/playground/` and `/compare/` at 360
      and 1440 px in the three engines. It asserts the same link labels and hrefs in the same order, the brand link
      to `/`, a working Search, and `withoutHitArea44` empty.
    - the claims gate gains `[site-header]` over every built page: the header's link list equals the exported list in
      order, the brand href is `/`, and a search control is present. It has planted cases (a missing link, a reordered
      list, a docs-only brand href).
  - The blog font check asserts that the computed families of a post's body, `h1`, `h2` and `code` resolve to loaded
    brand faces.

### Share previews, favicon, a clean build, and the phase's order and bookkeeping (SUX-06)
- **D-17 Favicon on every page:**
  - `/favicon.svg` (shipped in 130) stays the eight-point star, aligned with the header mark: the teal star and the gold
    centre diamond.
  - A 180×180 `apple-touch-icon.png` is rendered at build from the same SVG, through `sharp`, which is declared as a
    direct dependency pinned to the version Astro already resolves, never committed as a hand-made binary.
  - Every page links both: the shell for standalone pages, and Starlight's `favicon` config plus a `Head` entry for docs.
    Today standalone pages link no icon, so browsers request `/favicon.ico` and get a 404.
- **D-18 A per-page og:image with the wordmark and the title, nothing else:**
  - A static endpoint (`src/pages/og/[...slug].png.ts`, through `astro-og-canvas` as research STACK.md verified) renders
    a 1200×630 PNG for every page at build. It shows the star mark, "qadi" in Marcellus, قاضي in Plex Sans Arabic (D-02)
    and the page's title, on the Ink palette with Seal Gold lines and no curves.
  - The card's text is a pure function of the page title. It takes no description, version, count or other fact, so no
    number is baked in.
  - A title that carries a digit gets the site card instead (the wordmark plus "Effect-native authorization for
    TypeScript"). Today that is only the v1.16-owned "Upgrading to 0.11", which Phase 136 renames.
  - The renderer reads the same `@fontsource` faces as the page (D-01), in a format it accepts. Per research, the family
    name includes the weight, and the Latin family goes first in the stack.
  - Meta: `og:image` and `twitter:image` are absolute URLs on `site` (`https://qadi.dev`). `og:title`, `og:url` and
    `og:type` are set, and `twitter:card` is `summary_large_image` (the landing has `summary` today). The shell sets them
    for standalone pages, and the route middleware pushes them into `starlightRoute.head` for docs.
  - Rejected alternatives: one static card for every page, where every docs share would look the same and a committed
    binary drifts; and `satori` plus `resvg`, which means two dependencies and hand-written element trees.
- **D-19 Share-preview gates:**
  - The claims gate gains `[og-meta]` over every built page. Every page has `og:title`, `og:url`, `og:image`,
    `twitter:card=summary_large_image` and `twitter:image`. The image URLs are absolute on `https://qadi.dev`. The
    card's text, computed by the same pure function from the page title, contains no digit.
  - The links gate gains `[head-asset]`. Every `og:image`, `twitter:image`, `rel=icon` and `rel=apple-touch-icon` path
    resolves to a file in `dist/`, PNGs are read for their size (1200×630, 180×180), and the favicon is an SVG.
  - Both families have planted cases: a relative image URL, a missing file, a wrong size and a card title with a version.
- **D-20 No Starlight 404 warning, and a branded 404:**
  - The warning comes from Starlight's `get404Route` calling `getEntry("docs", "404")` with no entry. The fix is
    Starlight's documented one: a `src/content/docs/404.md` entry (splash template, the site's voice, links to Home, Docs
    and Search). Starlight's 404 route renders it in the same header.
  - The links gate's sidebar-reach rule exempts that one entry by its id, with a reason.
  - The gate: `check-website-build.mjs` (step 26) runs `astro build` with its output captured, not inherited. Its new
    `[build-warning]` family fails on any `[WARN]` line not in an exact allow-list, and each allowed line carries its
    reason. Plan 1 records which warnings exist today. A planted case is the 404 warning line itself.
  - Rejected alternative: matching only the 404 text. The next warning would pass silently.

- **D-21 Plan order:**
  1. Fonts (D-01, D-02), with the real-font heights measured in three engines before any layout work (D-06). Every
     later visual check depends on the real faces. The same plan spikes Starlight `Search` outside Starlight (D-15) and
     captures today's build warnings (D-20).
  2. The shell and the header (D-13 to D-16).
  3. The landing width and engine work (D-07 to D-12), then any page-length fix (D-06).
  4. Favicon, og and 404 (D-17 to D-20).
  5. The DESIGN.md and PRODUCT.md records and the DoD bookkeeping (D-04, D-22), in the last plan.

  Each gate family lands in the commit that makes its rule true, as in 134.
- **D-22 Gate bookkeeping and evidence:** no new `pnpm check` step. The new families and where they run:

  | Step | Gate | New families |
  | ---- | ---- | ------------ |
  | 26 | `pnpm website` | `[build-warning]` in `check-website-build.mjs`, the Firefox and WebKit projects, and the new e2e specs |
  | 30 | `pnpm spec:website-links` | `[head-asset]` |
  | 31 | `pnpm spec:website-claims` | `[arabic-wordmark]`, `[site-header]` and `[og-meta]` |

  - Every rule has planted self-check cases in the house skeleton.
  - The DoD rows for steps 26, 30 and 31 in `spec/process/definitions-of-done.md` are amended in place, with one
    Revision bump and one history line. One CCR is reserved with `node scripts/next-id.mjs CCR` and recorded in
    `spec/README.md`. `node scripts/check-dod-table.mjs` stays green.
  - The closing evidence is the orchestrator's `pnpm check:pr` (exit 0) plus a separate mutation run with
    `--ignorePatterns /.claude`, gathered after the code review (134 D-06a).
  - Requirements, FACT-06 included, are marked by the orchestrator only after that evidence.

### Amendments by the orchestrator (2026-12-07, decided autonomously)
- **D-01a New packages under the release-age rule:** every new dependency (the `@fontsource` faces, `astro-og-canvas`, a directly declared `sharp`) is exact-pinned at its newest non-prerelease version published at least 14 days before the install (`npm view <pkg> time`), as Phase 133's D-21b did; the plan SUMMARY records each version with its publish date, the lockfile diff's transitive set, and that no new package runs an install script other than one already in the lockfile (sharp's native binary is named and justified if it is new).
- **D-08a Matrix widths on both sides of every header boundary (after the UI check):** the UI contract's header tiers break at 45rem (720 px), 50rem (800 px, the docs menu) and 80rem (1280 px), so the D-08 list gains 719, 720, 799, 800 and 1279; every tier's lower bound is inclusive (`min-width`). The list is then 360, 390, 719, 720, 768, 799, 800, 959, 960, 961, 1024, 1279, 1280, 1440, 1920 at 900 px height, plus 1280×560.
- **D-15a The playground's CSP does not change:** the playground evaluates hostile input, and SUX-05's "same header" list (landing, docs, blog, compliance) does not include it, so its security policy gains no `'wasm-unsafe-eval'`. On `/playground/` the header's Search is a link to the search page (the docs search, or a standalone search page on a page that may load Pagefind) instead of loading Pagefind in place; every other header element stays the same there. This supersedes D-15's CSP clause.

### Claude's Discretion
- The shared wordmark component's name, and the Arabic run's exact size and vertical alignment beside the Latin
  lockup, within D-02.
- How the Arabic face is subset (a `unicode-range` on the `@fontsource` arabic subset, or a generated subset file), and
  which faces and weights are preloaded, provided no request leaves the origin.
- The ZWNJ joining margin in D-03, set from what the three engines measure, stated in the spec.
- Which spacing or copy is trimmed if a ceiling is exceeded (D-06), in the stated order and never by moving a ceiling.
- Whether the standalone Search reuses Starlight's component or Pagefind's UI (D-15), as plan 1's spike shows.
- The og card's exact layout and type sizes within the Ink palette, Seal Gold lines and no curves, and the font format
  the renderer reads.
- The names of `SitePage.astro`, the head-meta helper and the exported link list, and how the active link is matched.
- How the rail's gutter test defines "content" boxes in `main`, provided the planted overlap from 134's always-on label
  would fail it.

### Deferred Ideas (OUT OF SCOPE)

- Header entries for `/features/`, `/models/` and `/packages/`. They stay on the landing and in the footer, and can be
  revisited if a grouped nav pattern is ever designed into DESIGN.md.
- Indexing the landing and the playground in search.
- A site-wide footer on every standalone page. Today only the landing has the full footer, and the blog has a simple
  one.
- The facts card's "runtime" label running into its value at 390 px (seen in the 134 UI fix run, outside SUX). This is
  a small layout fix if it touches a plan's file anyway, otherwise backlog.
- /compare/'s heavy footnotes and the Part 11 section's length (134 UI review, kept on purpose). These are copy
  decisions, not SUX.
- Removing the digit fallback of D-18 once Phase 136 renames "Upgrading to 0.11".
- Running the whole e2e suite in Firefox and WebKit, not only the cross-engine set.
- An Astro or Starlight version bump (out of scope for the milestone).

### Project constraints (from CLAUDE.md → AGENTS.md) that bind this phase

`apps/website` is a private app outside `packages/*`, so the `packages/*/src` rules (no Node built-ins, Effect-only
functions) do not bind its `.astro`/`.ts` files; the app already reads `node:fs` at build (`route-middleware.ts`,
`website-facts.mjs`). What binds:

- §11/§15: `spec/` is normative; a gate behaviour change amends its DoD row in place (one Revision bump, one history
  line, one CCR via `node scripts/next-id.mjs CCR`), and `node scripts/check-dod-table.mjs` stays green. Prose that
  names a gate names the script, not only the number.
- §11: no placeholder ids (`ADR-QD-NEXT` …) and no phase decision ids (`D-01`, `D-15a`) in test titles, BDD names or
  comments under `packages/*/{src,test,bench}`, examples or `features/` (`[no-planning-id]`). The website's own files
  are not in that rule's scope, but 134 kept decision ids out of shipped comments too; cite SUX/LAND ids instead.
- §15: the merge gate is `pnpm check`; no new step (D-22). `check:pr` is derived from it.
- §16: `pnpm`, never `npm`, for installs; exact pins in `apps/website/package.json` (the file already pins exactly).
- §1: relative imports carry `.ts`; `import type` for type-only imports (`verbatimModuleSyntax`).
- Out of bounds (CONTEXT): `AGENTS.md`, `CONTRIBUTING.md`, `scripts/check-house-style.mjs`,
  `scripts/check-package-install.mjs`, the v1.16-owned docs pages, any `packages/*`, `.changeset/`, any release, and the
  `sidebar` block of `astro.config.mjs`.
- Owner memory: no release; prefer the most complete clean option in autonomous mode; changing a RED regression
  expectation needs one owner approval; check installed modules before writing new code.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| SUX-01 | The scroll-spy label and the section rail never overlap content at any viewport width from 360px to 1920px. | §Rail: the WebKit "1 px edge" is really Playwright-macOS WebKit's 10 px classic scrollbar (probe `rail-edge`); fixture fix in Pattern 6; matrix in D-08a |
| SUX-02 | Every line of the hero code meets WCAG AA contrast, and no line wraps mid-token on mobile. | §Hero: `pre` saves 97–98 px at 390; the region pattern; token contrast over `contrast.ts` |
| SUX-03 | At most two auto-animated regions with pause, reduced motion; page length within budget. | §Page length: real-font figures per engine; Chromium fits after `pre`, Firefox (+36) and WebKit (+26) need a step-2 trim |
| SUX-04 | قاضي joined in Chromium, Firefox and Safari: IBM Plex Sans Arabic, `lang="ar"`, no letter-spacing. | §Arabic: three-engine width probe (joined 32.95 px vs ZWNJ 44.77 px at 15 px), `document.fonts.check` is useless, FontFace `status` is the proof |
| SUX-05 | Same header with Home and Search on landing, docs, blog, compliance; blog in brand fonts. | §Header/Shell, §Search: Starlight `Search` needs only `Astro.locals.t`, which Starlight's `pre` middleware sets on every route |
| SUX-06 | `/favicon.svg` resolves; og:image per page with wordmark and title, no numbers; no Starlight 404 warning. | §og: CanvasKit loads `.woff2`, names "IBM Plex Sans Arabic Medium", joins Arabic (probe `og-shape`, image rendered); §404 and the two `[WARN]` lines today |
| FACT-06 (last clause) | DESIGN.md/PRODUCT.md record the Plex Sans Arabic wordmark exception. | Written in the last plan with SUX-04 (D-04); no gate needed beyond review |
</phase_requirements>

## Summary

Every mechanism the plans depend on was checked against the installed sources or run in three engines. Astro 7.3.5's
Fonts API ships a `local` provider whose `src` may be a package import, so `src: ["@fontsource/marcellus/files/marcellus-latin-400-normal.woff2"]`
resolves through the `@fontsource` exports map with nothing committed and nothing fetched. The catch that touches
the most files: the `@font-face` family Astro emits is `"<name>-<hash>"`, never the plain family name, so every literal
`"IBM Plex Sans"`/`"IBM Plex Mono"`/`Marcellus` in the site's CSS (about 100 sites, plus Tailwind's `@theme`
`--font-sans`) must read the CSS variable instead. On this Mac, IBM Plex Mono is installed locally
(`~/Library/Fonts/IBMPlexMono`), so a missed literal would still look right here and fail on CI or for readers.

The Arabic wordmark works as decided. With the `@fontsource` arabic-subset 500 file and
`unicode-range: U+0627, U+0636, U+0642, U+064A, U+200C`, Chromium, Firefox and WebKit all render قاضي at 32.95 px and
the ZWNJ-isolated control at 44.77 px (15 px size). That is a ratio of 0.736, against 0.86–0.88 for the system Arabic
fallback, so one ratio check proves both joining and the face. `document.fonts.check()` returns `true` for a family that
does not exist, in all three engines, so it cannot be the "face loaded" proof. Use the `FontFace` entry's
`status === "loaded"`. The og renderer (astro-og-canvas 0.13.3 on canvaskit-wasm 0.42.0) loads the `@fontsource` `.woff2`
directly, names the family "IBM Plex Sans Arabic Medium", and shapes the word joined (3 glyphs against 7). A real card was
rendered and inspected.

The real-font landing heights (the same upstream font files, built page) at 390×844 are 13,255 (Chromium), 13,334
(Firefox) and 13,323 (WebKit, overlay scrollbars) against the owner's 13,200 ceiling. The hero `white-space: pre`
change saves 97–98 px in each engine. That brings Chromium to 13,158 (fits by 42), but Firefox is at 13,236 (+36) and
WebKit at 13,226 (+26). So D-06 step 2 (spacing/layout) is required, and the planner should aim for at least 100 px of
margin, because CI runs on Linux. Desktop is under 7,650 in every engine (max 7,572). Playwright's macOS WebKit draws
classic 10 px scrollbars. Those explain both 134's "1 px WebKit edge at 960" (its media `width` is 950 at a 960
viewport) and WebKit's extra page height at 390. Hiding `::-webkit-scrollbar` in a WebKit-project fixture restores
`width == viewport` (probe `webkit-scrollbar`), which is the overlay-scrollbar condition of iOS and default macOS
Safari.

**Primary recommendation:** register the four faces with `fontProviders.local()` from exact-pinned `@fontsource@5.3.0`
package paths, read them only through four CSS variables, prove the Arabic by `FontFace.status` plus the 0.8 joined/isolated
ratio, give the WebKit project an overlay-scrollbar fixture, and plan a ≥100 px step-2 trim at 390 after the hero `pre`
change.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Self-hosted faces (`@font-face`, preloads, fallbacks) | Build (Astro Fonts API, `astro.config.mjs` `fonts`) | Browser (`<Font>` output in `<head>`) | Files resolved from `node_modules` at build, emitted under the build's assets dir; no runtime fetch elsewhere |
| One header, one link list, active link | Build (SSR of `SiteNav` from `src/data/site-nav.js`) | Browser (hamburger, `#search` open) | Active link is a pure function of the path at build; JS only toggles the menu |
| Search | Browser (Pagefind UI + wasm, loaded by Starlight's `Search` script) | Build (Starlight's Pagefind integration indexes `dist/`) | Index built once; query runs client-side; CSP on `/playground/` forbids it (link instead) |
| og cards, apple-touch icon | Build (static endpoints, CanvasKit / sharp) | — | Pure function of the title; no runtime image service |
| Head meta (og, twitter, icons, canonical) | Build (`HeadMeta.astro` for standalone, route middleware + `Head` override for docs) | — | Static HTML |
| Arabic joining, rail overlap, hero wrap, contrast, heights | Browser (Playwright, three engines) | Build gate (`[arabic-wordmark]`, `[site-header]`, `[og-meta]`, `[head-asset]`) | Rendering facts need an engine; markup facts are cheaper and planted-case-checked in the gates |
| Build-warning gate | CI/gate (`scripts/check-website-build.mjs`) | — | It already runs the site's `check`; capture moves there |

## Standard Stack

### Core (new direct dependencies of `@qadi/website`, D-01a: newest non-prerelease published ≤ 2026-11-23)

| Library | Version (publish date) | Purpose | Why Standard |
|---------|------------------------|---------|--------------|
| `@fontsource/marcellus` | **5.3.0** (2026-07-19) | Marcellus 400 latin `.woff2` for page and og | OFL, licence in package; `./files/*.woff2` export [VERIFIED: npm registry] |
| `@fontsource/ibm-plex-sans` | **5.3.0** (2026-07-19) | Plex Sans 400/500/600 latin | same |
| `@fontsource/ibm-plex-mono` | **5.3.0** (2026-07-19) | Plex Mono 400/500/600 latin | same |
| `@fontsource/ibm-plex-sans-arabic` | **5.3.0** (2026-07-19) | Plex Sans Arabic 500, arabic subset, wordmark only | same |
| `astro-og-canvas` | **0.13.3** (2026-11-02) | og PNGs via static endpoint | peer `astro: ^5 \|\| ^6 \|\| ^7`; maintainer delucis (Starlight lead) [VERIFIED: npm registry] |
| `canvaskit-wasm` | **0.42.0** (2026-08-18) | astro-og-canvas's renderer, declared directly | astro-og-canvas README line 11: "`pnpm` users will also need to install `canvaskit-wasm` as a direct dependency" [VERIFIED: scratchpad tarball README] |
| `sharp` | **0.35.5** (2026-09-27) | apple-touch icon and the og logo PNG from the star SVG | Already in the lockfile as astro's optional dependency `sharp: 0.35.5(@types/node@25.9.5)` [VERIFIED: pnpm-lock.yaml:8053]; 0.35.6 (2026-11-28) is too new; not resolvable from `apps/website` today (`apps/website/node_modules/sharp` absent), so the direct declaration is needed |

Newer versions exist and are excluded by the age rule: every `@fontsource` face has 5.3.1/5.3.2 published 2026-12-06,
and sharp has 0.35.6.

Transitives that are new to the lockfile [VERIFIED: npm registry; `grep` of pnpm-lock.yaml found none of them]:
`canvaskit-wasm@0.42.0` → `@webgpu/types@0.1.21` (2022-07-03); `deterministic-object-hash@2.0.2` (2023-11-20) →
`base-64@1.0.0`; `entities@9.0.0` (2026-10-29; the lockfile has only 4.5.0 and 7.0.1). The `@fontsource` packages have no
dependencies.

**Install scripts:** none of the new packages declares `install`/`postinstall`/`preinstall`. `npm view` printed only
`build`/`test`/`prepublish`-style scripts for astro-og-canvas, canvaskit-wasm, entities, deterministic-object-hash and
base-64, and `npm view sharp@0.35.5 scripts.install scripts.postinstall` printed nothing. sharp's native binary comes from
`@img/sharp-darwin-arm64@0.35.5` / `@img/sharp-linux-x64@0.35.5`, already in the lockfile [VERIFIED: pnpm-lock.yaml:1531,1628].
`onlyBuiltDependencies` (`better-sqlite3`, `esbuild`, `msgpackr-extract`) needs no change [VERIFIED: pnpm-workspace.yaml:46-51].

### Supporting (already installed, reused)

| Library | Version | Purpose |
|---------|---------|---------|
| `@pagefind/default-ui` / `pagefind` | 1.5.2 (via Starlight) | Search UI and index (`pagefind-entry.json` `"version":"1.5.2"`) |
| `@playwright/test` | 1.65.0 | firefox-1572 (Firefox 159.0) and webkit-2388 (WebKit 27.2) are already in `~/Library/Caches/ms-playwright` |
| Expressive Code core | 0.44.1 | `styleOverrides.codeFontFamily` exists (core default `ui-monospace…`) for the blog code font |

### Alternatives Considered

| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `fontProviders.local()` | `fontProviders.npm({ remote: false })` (unifont 0.7.5: reads `@fontsource/<family>/index.css` from `node_modules`) | Less config, but D-01 locks `local`, and `npm` defaults to `remote: true` (jsdelivr) if misconfigured |
| `fontProviders.fontsource()` | — | Fetches from the Fontsource API at build: violates "no font fetched from a network at build time" |
| direct `canvaskit-wasm` | `vite.ssr.external` | `external` still resolves from `apps/website` at run time, which pnpm's strict layout does not allow; README prescribes the direct dependency |

**Installation (one commit, recorded in the plan SUMMARY with the lockfile diff):**
```bash
pnpm --filter @qadi/website add --save-exact @fontsource/marcellus@5.3.0 @fontsource/ibm-plex-sans@5.3.0 \
  @fontsource/ibm-plex-mono@5.3.0 @fontsource/ibm-plex-sans-arabic@5.3.0 astro-og-canvas@0.13.3 \
  canvaskit-wasm@0.42.0 sharp@0.35.5
```
All are build-time only. `dependencies` matches how the file already lists `astro` and `@astrojs/*`; nothing ships to
the browser except the font files Astro copies.

## Package Legitimacy Audit

`gsd-tools query package-legitimacy check --ecosystem npm …` run this session:

| Package | Registry | Age | Downloads/wk | Source Repo | Verdict | Disposition |
|---------|----------|-----|--------------|-------------|---------|-------------|
| `@fontsource/marcellus` | npm | 6 yrs | 109,015 | github.com/fontsource/font-files | SUS (`too-new`: the *latest* 5.3.1 is 1 day old) | Approved at 5.3.0 (140 days old); flag is about the unpinned latest |
| `@fontsource/ibm-plex-sans` | npm | 6 yrs | 3,099,527 | same | SUS (`too-new`, same reason) | Approved at 5.3.0 |
| `@fontsource/ibm-plex-mono` | npm | 6 yrs | 5,586,543 | same | SUS (`too-new`, same reason) | Approved at 5.3.0 |
| `@fontsource/ibm-plex-sans-arabic` | npm | 5 yrs | 540,548 | same | SUS (`too-new`, same reason) | Approved at 5.3.0 |
| `astro-og-canvas` | npm | 4 yrs | 103,598 | github.com/delucis/astro-og-canvas | OK | Approved |
| `sharp` | npm | 13 yrs | 179,252,113 | github.com/lovell/sharp | SUS (`too-new`: 0.35.6 is 9 days old) | Approved at 0.35.5 (already in lockfile) |
| `canvaskit-wasm` | npm | 8 yrs | 4,109,289 | none in `repository`; `homepage` github.com/google/skia/tree/main/modules/canvaskit; maintainers `@google.com` | SUS (`no-repository`) | Flagged: planner adds `checkpoint:human-verify` before install (in autonomous mode the orchestrator records the homepage/maintainer evidence) |
| `deterministic-object-hash` | npm | 3 yrs | 2,336,621 | github.com/zbauman3/Deterministic-Object-Hash | OK | Approved (transitive) |
| `entities` | npm | — | 535,815,705 | github.com/fb55/entities | OK | Approved (transitive) |

**Packages removed due to [SLOP] verdict:** none.
**Packages flagged as suspicious [SUS]:** `canvaskit-wasm` (no `repository` field). The four `@fontsource` packages and
sharp are flagged only because their newest release is new; the pinned versions are months old.

## Architecture Patterns

### System Architecture Diagram

```
                     astro.config.mjs `fonts` (local provider, 4 families)
                                   │  resolves @fontsource/*/files/*.woff2 via require.resolve
                                   ▼
 build ──► Astro Fonts ──► /_astro/fonts/<hash>.woff2  +  <Font> CSS (:root --font-*; @font-face "Name-<hash>")
   │                                                     │
   │   src/data/site-nav.js (one link list + active rule)│
   │          │                                          ▼
   │          ├──► SiteNav ──► SitePage.astro (standalone: head via HeadMeta, skip link, header, main)
   │          └──► SiteNav ──► Header.astro override (docs)  +  MobileMenuFooter override  +  Head override (HeadMeta parts)
   │
   ├──► route-middleware.ts ──► starlightRoute.head += og:image, twitter:image, … (docs)
   ├──► src/pages/og/[...route].ts ──► astro-og-canvas(CanvasKit, @fontsource woff2, star PNG via sharp) ──► /og/*.png
   ├──► src/pages/apple-touch-icon.png.ts ──► sharp(star SVG) ──► 180×180 PNG
   ├──► Starlight 404 route ──► getEntry("docs","404") ──► src/content/docs/404.md (splash)
   └──► Starlight Pagefind integration ──► dist/pagefind/ (indexes only pages with data-pagefind-body)
                                   │
 gates (pnpm check)                ▼
   step 26 check-website-build.mjs: build output teed and scanned → [build-warning]; Playwright chromium, chromium-editor, firefox, webkit
   step 30 check-website-links.mjs: [head-asset] (+ #search fragment rule)
   step 31 check-website-claims.mjs: [arabic-wordmark] [site-header] [og-meta]
```

### Recommended Project Structure (new files only)
```
apps/website/src/
├── layouts/SitePage.astro          # standalone shell (D-13)
├── components/HeadMeta.astro        # head lines shared by both shells (fonts, icons, og, canonical)
├── components/Head.astro            # Starlight override: <Default/> + HeadMeta's font and icon lines
├── components/MobileMenuFooter.astro# Starlight override: the link list + GitHub
├── components/ArabicWordmark.astro  # the one قاضي (D-02)
├── data/site-nav.js                 # NAV_LINKS + activeHref(path); read by SiteNav, the gate and the spec
├── data/og-card.js                  # cardTitle(title) pure function + the digit fallback (shared by route and gate)
├── pages/og/[...route].ts           # og cards
├── pages/apple-touch-icon.png.ts    # sharp
└── content/docs/404.md              # branded 404 (Open Question 1)
apps/website/e2e/  wordmark.spec.ts, header.spec.ts, rail.spec.ts, hero-code.spec.ts (+ fixtures.ts WIDTHS, own-origin fixture)
scripts/lib/       website-head.mjs ([arabic-wordmark], [site-header], [og-meta]), website-build-warnings.mjs ([build-warning])
```
Use the name `[...route].ts`, not D-18's `[...slug].png.ts`. astro-og-canvas's default `pathToSlug` appends `.png` to
each `pages` key (`routing.js:3-10`), so with a `.png.ts` file name the URL would read `….png.png` unless `getSlug` is
overridden. The README's own example is `src/pages/open-graph/[...route].ts`. Note that a key ending in `/index`
collapses: `'docs/index'` becomes `docs.png` (`path.replace(/\/index\.(png|jpeg|webp)$/, extension)`). So pass explicit
keys (`index`, `docs`, `docs/concepts/roles`, `blog/introducing-qadi`, `404`) and have the gate derive the URL with the
same function.

### Pattern 1: Fonts API with the local provider and package paths
[VERIFIED: astro/dist/assets/fonts/providers/local.js:18-34, 50-61]: `#resolveEntrypoint` does `createRequire(root).resolve(entrypoint)`
and falls back to `new URL(entrypoint, root)`; variants carry `weight`, `style`, `unicodeRange`, `display`. The `@fontsource`
exports map has `"./files/*.woff2": { "default": "./files/*.woff2" }` [VERIFIED: npm registry, `npm view … exports`].
```js
// astro.config.mjs (outside `sidebar`)
import { defineConfig, fontProviders } from "astro/config";
const LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD";
const face = (pkg, weight) => ({ src: [`@fontsource/${pkg}/files/${pkg}-latin-${weight}-normal.woff2`], weight, style: "normal", unicodeRange: LATIN });
export default defineConfig({
  fonts: [
    { provider: fontProviders.local(), name: "Marcellus", cssVariable: "--font-marcellus", fallbacks: ["serif"],
      options: { variants: [face("marcellus", 400)] } },
    { provider: fontProviders.local(), name: "IBM Plex Sans", cssVariable: "--font-plex-sans", fallbacks: ["sans-serif"],
      options: { variants: [face("ibm-plex-sans", 400), face("ibm-plex-sans", 500), face("ibm-plex-sans", 600)] } },
    { provider: fontProviders.local(), name: "IBM Plex Mono", cssVariable: "--font-plex-mono", fallbacks: ["monospace"],
      options: { variants: [face("ibm-plex-mono", 400), face("ibm-plex-mono", 500), face("ibm-plex-mono", 600)] } },
    { provider: fontProviders.local(), name: "IBM Plex Sans Arabic", cssVariable: "--font-plex-arabic", fallbacks: ["sans-serif"],
      options: { variants: [{ src: ["@fontsource/ibm-plex-sans-arabic/files/ibm-plex-sans-arabic-arabic-500-normal.woff2"],
        weight: 500, style: "normal", unicodeRange: "U+0627, U+0636, U+0642, U+064A, U+200C" }] } },
  ],
  // …integrations unchanged
});
```
The `LATIN` string is fontsource 5.3.0's own latin `unicode-range`, read from `marcellus/400.css`, `ibm-plex-sans/400.css`
and `ibm-plex-mono/400.css` (identical in all three). The variant names `unicodeRange` as a string; the family-level
`unicodeRange` is an array (`config.d.ts` `ZodTuple`). The exact per-variant field type should be confirmed with
`astro check` in plan 1 [ASSUMED: string per variant, from `unifont` `FontFaceData`].
```astro
---
// HeadMeta.astro (fonts part)
import { Font } from "astro:assets";
---
<Font cssVariable="--font-marcellus" preload />
<Font cssVariable="--font-plex-sans" preload={[{ weight: 400 }]} />
<Font cssVariable="--font-plex-mono" preload={[{ weight: 400 }]} />
<Font cssVariable="--font-plex-arabic" preload />
```
`<Font>` renders `<style set:html={data.css}>` plus `<link rel="preload" … crossorigin>` [VERIFIED: astro/components/Font.astro].
Preload filtering by `weight` works for the local provider. Filtering by `subset` does nothing, because local faces carry no
`meta.subset` [VERIFIED: core/collect-font-assets-from-faces.js:31-38, core/filter-preloads.js:8-21]. Built files land under
`ASSETS_DIR = "fonts"` [VERIFIED: fonts/constants.js:16], i.e. `/_astro/fonts/…` with the default `build.assets` [ASSUMED path prefix].

### Pattern 2: Read faces only through the variables (the family name is hashed)
[VERIFIED: fonts/core/resolve-family.js:12] `uniqueName: \`${name}-${hasher.hashObject(family)}\``, and
[VERIFIED: fonts/core/collect-component-data.js:12-13,28,40] each `@font-face` is generated with `family.uniqueName`.
The `:root` variable holds `uniqueName` plus the metric-adjusted fallbacks (`"<uniqueName> fallback: Arial"`, from
`DEFAULT_FALLBACKS` `sans-serif → Arial`, `serif → Times New Roman`, `monospace → Courier New`). So:
- every `font-family: "IBM Plex Sans", …` becomes `font-family: var(--font-plex-sans)`. That covers SiteNav, Hero's inline
  `font-family:'IBM Plex Mono',monospace`, `landing.css`, `pages.css`, `compliance.astro`, `playground.astro` and
  `Architecture.astro`; a `grep -rnE "font-family|Marcellus|IBM Plex"` over `src/components src/styles src/pages` counted
  103 hits in 11 files;
- `starlight.css` `@theme { --font-sans: "IBM Plex Sans", sans-serif; --font-mono: "IBM Plex Mono", monospace; }`
  [VERIFIED: src/styles/starlight.css:16-18] becomes `--font-sans: var(--font-plex-sans); --font-mono: var(--font-plex-mono);`.
  Starlight-tailwind maps `--sl-font: var(--font-sans)` [VERIFIED: @astrojs/starlight-tailwind/tailwind.css:55-56];
- never name an Astro `cssVariable` `--font-sans`/`--font-mono`, which are Tailwind's `@theme` names;
- line 1 of `starlight.css` (`@import url("https://fonts.googleapis.com/css2?family=Marcellus&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap");`
  [VERIFIED: src/styles/starlight.css:1]) is deleted, and so is `HeadFonts.astro` with its eight importers (the seven
  standalone pages and both blog pages).

### Pattern 3: Starlight overrides (Head, Header, MobileMenuFooter)
- `components` in `astro.config.mjs` today: `Header`, `ThemeSelect`, `Sidebar`, `PageTitle` [VERIFIED: astro.config.mjs:16-21].
  Add `Head: "./src/components/Head.astro"` and `MobileMenuFooter: "./src/components/MobileMenuFooter.astro"`.
- Head override: `import Default from "@astrojs/starlight/components/Head.astro";` (the package exports `"./components/*"`
  [VERIFIED: @astrojs/starlight/package.json exports]); Starlight's `Head.astro` only maps `Astro.locals.starlightRoute.head`
  [VERIFIED: dist/components/Head.astro]. Render `<Default />` and then HeadMeta's font and `apple-touch-icon` lines. og/twitter
  image tags go through the route middleware, because `starlightRoute.head` is already merged when middleware runs;
  `mergeHead` dedupes `meta` by `name`/`property` only inside Starlight's own merge [VERIFIED: utils/head.js:176-212], so
  push only tags Starlight does not emit. Starlight already emits `twitter:card summary_large_image`, `og:title` (the entry
  title, without " | Qadi"), `og:type article`, `og:url`, `og:site_name` and `<link rel="shortcut icon" href="/favicon.svg">`
  [VERIFIED: utils/head.js:50-112; built docs/index.html]. The middleware adds `og:image`, `og:image:width/height/alt` and
  `twitter:image`/`:alt`.
- Brand to `/`: today `Header.astro` passes `homeHref="/docs/"` [VERIFIED: src/components/Header.astro:31]; SiteNav's
  default is `/`. The fix is deleting that prop and the hand list `[{ href: "/", label: "Home" }, … "/compliance/" …]`
  [VERIFIED: Header.astro:32-37] in favour of `site-nav.js`. Starlight's `SiteTitle`/`siteTitleHref` is not rendered by
  this override and needs no change.
- Nav height: Starlight sets `--sl-nav-height: 3.5rem`, `4rem` from `50em`, and `--sl-menu-button-size: 2rem`
  [VERIFIED: dist/style/props.css:101,111,178]. Set `--sl-nav-height: 4.25rem` and `--sl-menu-button-size: 2.75rem` in
  `starlight.css` at both widths (outside the layers, which beats Starlight's layered value).
- The 404 splash has no sidebar, so `PageFrame` renders no `MobileMenuToggle` (`{hasSidebar && <nav …><MobileMenuToggle />`
  [VERIFIED: dist/components/PageFrame.astro:4-13]). The Header override reads `Astro.locals.starlightRoute.hasSidebar` and
  renders SiteNav's own hamburger when it is false (UI-SPEC).
- The default `MobileMenuFooter` renders `SocialIcons`, `ThemeSelect`, `LanguageSelect` [VERIFIED: dist/components/MobileMenuFooter.astro:1-11];
  the override renders the link list and GitHub instead.

### Pattern 4: Search on standalone pages (D-15 spike, answered from source)
Starlight's `Search.astro` reads `Astro.locals.t` and the virtual modules `virtual:starlight/project-context` and
`virtual:starlight/pagefind-config`. It never reads `starlightRoute` [VERIFIED: dist/components/Search.astro:1-15,68;
`grep starlightRoute` empty]. `Astro.locals.t` is set for **every** route by Starlight's middleware, which is registered
`order: "pre"` [VERIFIED: dist/locals.js:5-9; dist/index.js:33-36]. So `<Search />` renders on a non-Starlight page;
plan 1 confirms it with one build. Consequences:
- Its styles use Starlight tokens (`--sl-color-gray-*`, `--sl-text-*`) and Starlight's utility classes (`sl-flex`,
  `sl-hidden`, `md:sl-block`, defined in `dist/style/util.css`), which standalone pages do not load. The restyle in
  `pages.css` must define what the button and dialog need. The `@layer starlight.core` rules still ship with the component.
- It loads Pagefind on `requestIdleCallback` after page load, not on first open (`onIdle(async () => { const { PagefindUI } = await import('@pagefind/default-ui') …`
  [VERIFIED: Search.astro:128-140]). That is the same on docs today. In dev it shows Starlight's dev warning instead of results.
- It carries an `is:inline` `<script>` (the ⌘ label), which the playground's `script-src 'self'` would refuse, a second reason
  besides wasm that the playground gets a link (D-15a).
- Indexing: Pagefind indexes the whole `dist/` (`index.addDirectory({ path })` [VERIFIED: dist/integrations/pagefind.js:14-17]),
  and once any page carries `data-pagefind-body`, pages without it are left out. Today's build "Found 51 HTML files" but
  `pagefind-entry.json` has `"page_count":41` = the 41 docs pages [VERIFIED: probe build log + dist/pagefind/pagefind-entry.json].
  Adding `data-pagefind-body` to the standalone content pages adds exactly them.

### Pattern 5: og card through astro-og-canvas
Verified API [VERIFIED: scratchpad tarball dist/types.d.ts, generateOpenGraphImage.js, routing.js]:
`OGImageRoute({ pages, getSlug?, getImageOptions })` returns `{ getStaticPaths, GET }`. Options: `title`, `description`,
`logo: { path, size }` (a **file path**, read with `fs.readFile`), `bgGradient: [[r,g,b]]`, `border: { color, width, side }`,
`padding`, `font: { title, description: { families, size, lineHeight, color, weight } }`, `fonts: string[]` (URL or
**path relative to cwd**), `cacheDir` (default `./node_modules/.astro-og-canvas`). The image is fixed at `[1200, 630]`.
Layout is fixed: logo at the top, then one paragraph of title + `"\n\n"` at `padding/3` px + description; the paragraph is
`1200 − 2·padding − padding` wide (960 px at padding 80, not UI-SPEC's 1040); with a logo the title starts at
`padding + logoHeight + padding` (80 px gap, not 24). The UI-SPEC's 24 px gaps and 1040 px measure are not expressible.
The plan amends those two figures to the renderer's. **The default `fonts` is a remote URL**
(`'https://api.fontsource.org/v1/fonts/noto-sans/latin-400-normal.ttf'`, generateOpenGraphImage.js:62), so `fonts` must
always be passed, or the build fetches from the network.

The probe rendered `title: "Roles and inheritance"`, `description: "qadi قاضي"` with
`families: ["Marcellus", "IBM Plex Sans Arabic Medium"]`, Ink ground, an 8 px Seal Gold `block-end` border: 1200×630,
25,093 bytes, Arabic visibly joined (`/private/tmp/claude-502/s/093317744701/scratchpad/og-probe.png`). Probe `og-shape` output:
```
woff2 families: 2 ["Marcellus","IBM Plex Sans Arabic Medium"]
 joined   {"w":"87.84","glyphs":"893,18,538"}
 isolated {"w":"119.36","glyphs":"714,3,427,3,11,3,544"}
woff families: 2 ["Marcellus","IBM Plex Sans Arabic Medium"]
```
The `border.width` is drawn with `setStrokeWidth(border.width * 2)` centred on the edge (generateOpenGraphImage.js:125),
so `width: 8` shows 8 px. The star logo: render it with sharp to a PNG file before `OGImageRoute` runs. sharp 0.35.5 with
librsvg 2.63.2 renders the SVG (probe `sharp-icon`: `sharp 0.35.5 vips 8.18.7 rsvg 2.63.2 -> png 180 180`). Write it under
the og cache dir, not `src/` (no committed binary).

### Pattern 6: Cross-engine Playwright inside step 26
- Today: `projects: [chromium, chromium-editor (testIgnore …)]`, `testIgnore: /(^|\/)(cold-start|nav|editor|landing|landing-motion|landing-budget|index-pages|compare|compliance|site)\.spec\.ts$/`
  [VERIFIED: playwright.config.ts:32], pinned by `test/playwright-config.test.ts`. Add
  `{ name: "firefox", use: { ...devices["Desktop Firefox"], editorMode: "plain" }, testMatch: CROSS_ENGINE }` and the same
  for `webkit` with `devices["Desktop Safari"]` (both exist in 1.65.0: `Desktop Firefox` 1280×720 dpr 1, `Desktop Safari`
  1280×720 dpr 2 [VERIFIED: probe `node -e devices[…]`]). Extend the `chromium-editor` ignore list with the new spec
  names and pin both in the vitest file.
- `scripts/e2e.mjs`: `const install = process.env["CI"] ? ["install", "--with-deps", "chromium"] : ["install", "chromium"];`
  [VERIFIED: scripts/e2e.mjs:15] becomes `… "chromium", "firefox", "webkit"`.
- **WebKit fixture (overlay scrollbars).** Playwright's macOS WebKit reserves a 10 px classic scrollbar: at a 960 px viewport
  `clientWidth` is 950 and `(width < 60rem)` matches, so the rail is hidden at 960 **and** 961 [VERIFIED: probe `rail-edge`:
  `webkit 961 shipped:hidden(innerWidth 961, clientWidth 951, width<60rem true)`]. Switching to `min-width` does not change
  it. Injecting `::-webkit-scrollbar{display:none}` does: `{"cw":960,"mq":false,"rail":"flex"}`; `scrollbar-width:none` does
  not [VERIFIED: probe `webkit-scrollbar`]. `isMobile: true` removes the page scrollbar but not element scrollbars (iPhone 13
  descriptor: 13,487 vs 13,323 with the style). Recommended: an auto fixture that, in the `webkit` project only, adds that one
  style through `context.addInitScript`. It emulates the overlay scrollbars of iOS Safari and default macOS Safari, and it
  is stated in the landing-budget record's `condition`. Chromium headless and Firefox already have none (clientWidth equals
  the viewport).
- Cost: each matrix spec loads one page per width (15 + 1 widths). With `workers: 1`, three engines and about six specs,
  budget on the order of 6–10 minutes of e2e locally [ASSUMED estimate]. Loop the widths inside one test per page rather than
  one test per width. `--with-deps` for firefox and webkit on ubuntu adds their apt packages (gstreamer and friends for
  WebKit) and about 200 MB of browsers per leg [ASSUMED: not measured on CI here].

### Anti-Patterns to Avoid
- **`document.fonts.check()` as proof of a loaded face**: true for a non-existent family in all three engines
  (`"checkMissing":true` for chromium, firefox and webkit, probe `arabic-join`).
- **Asserting a literal family name in computed style**: Chromium quotes (`"\"IBM Plex Sans Arabic-abc123\", sans-serif"`),
  Firefox and WebKit do not (`IBM Plex Sans Arabic-abc123, sans-serif`); with Astro the name also carries a hash.
- **Asserting `letter-spacing === "0px"`**: all three engines compute `letter-spacing: 0` as `"normal"` (probe
  `arabic-join`, `"ls":"normal"` ×3). Accept both, as D-03 says.
- **`execFileSync(…, { stdio: "pipe" })` to capture the build**: it buffers until exit and throws past `maxBuffer` (1 MiB
  default); the e2e output alone can exceed it. Use `spawn`, tee each chunk to the terminal and keep the text.
- **Matching `^\d\d:\d\d:\d\d \[WARN\]`**: the 404 warning is printed mid-line, after the route row:
  `12:39:24   ├─ /404.html12:39:24 [WARN] [content] Entry docs → 404 was not found.` [VERIFIED: build.log line 16].
- **The class name `wordmark`** for the new component's root: `SiteNav` already uses `.wordmark` for the "qadi" logotype
  (`<span class="wordmark">qadi</span>` [VERIFIED: SiteNav.astro:45]). Anchor the gate on `.wordmark-ar`.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| `@font-face`, preloads, fallback metrics | hand-written `@font-face` in CSS | Astro Fonts API `<Font>` | Capsize-derived `size-adjust`/`ascent-override` fallbacks and hashed asset URLs come free |
| Arabic shaping in the og image | outlined SVG path, or satori+resvg | astro-og-canvas (CanvasKit HarfBuzz shaping) | Verified joined; one dependency plus its renderer |
| SVG → PNG for icons | a canvas or a committed PNG | sharp 0.35.5 (librsvg) | Already in the lockfile; probe verified |
| Search UI on standalone pages | a custom Pagefind UI | Starlight's `<Search />` (Pattern 4) | Same markup, translations, ⌘K and dialog as docs |
| PNG size for `[head-asset]` | an image library | read IHDR: `buf.readUInt32BE(16)` width, `readUInt32BE(20)` height after the 8-byte signature | Verified on the probe card (`w 1200 h 630`); no dependency in a gate |
| Text contrast | new colour math | existing `e2e/contrast.ts` (`measure`, `expectClears`) | The 132 method, already composited |

**Key insight:** every hard part here (fonts, shaping, search, image encoding) is already solved by a package Astro or
Starlight already uses or by the one renderer added. The phase's own code is wiring, one link list, and checks.

## Common Pitfalls

### Pitfall 1: A literal family name survives and a local font hides it
**What goes wrong:** a `font-family: "IBM Plex Mono"` left in CSS matches no Astro face (those are `IBM Plex Mono-<hash>`)
and falls back. On this Mac it silently matches the locally installed IBM Plex Mono (`~/Library/Fonts/IBMPlexMono`), so
local runs look right. **Avoid:** replace every literal with the variable; add a claims rule or grep check that no built CSS
or inline style names `IBM Plex`/`Marcellus` outside Astro's own `@font-face`. **Detect:** the blog font check asserts that
the computed first family `startsWith` the face's `uniqueName` **and** that this `FontFace` is `loaded`.

### Pitfall 2: The page-length gate still fails after the `pre` change
Measured this session (built page, real faces, `fonts.ready` + 1500 ms, one run; probes `measure-landing`, `webkit-overlay`):

| Engine | 1440 stubbed | 1440 real | 1440 real+`pre` | 390 stubbed | 390 real | 390 real+`pre` |
|--------|------|------|------|------|------|------|
| Chromium 158.0.8127.18 | 7,472 | 7,509 | 7,509 | 12,995 | 13,255 | **13,158** |
| Firefox 159.0 | 7,527 | 7,572 | 7,572 | 13,085 | 13,334 | **13,236** |
| WebKit 27.2, classic scrollbars | 7,465 | 7,509 | 7,509 | 13,442 | 13,600 | 13,461 |
| WebKit 27.2, overlay emulated | — | 7,509 | 7,509 | — | 13,323 | **13,226** |

Ceilings: `ceilingOf(7420)` = 7,650 and `ceilingOf(12791)` = 13,200, from
`const desktop = Object.freeze({ width: 1440, height: 900, scrollHeight: 7420 });` and
`const mobile = Object.freeze({ width: 390, height: 844, scrollHeight: 12791 });` [VERIFIED: src/data/landing-budget.js:46-49].
Note that today's stubbed 390 figure (12,995) is 204 px above the 2026-12-06 record: the page grew during 134's later plans.
Per-section (390, `pre`, overlay WebKit): hero 1376/1380/1376, surfaces 1376/1383/1376, packages 1480/1493/1480, api
992/1011/1060, the others equal ±20. WebKit's extra 68 px are all in `#api`. **Avoid:** step 2 (spacing/layout) after the
`pre` change, aiming for ≥100 px under 13,200 in all three engines, because Linux CI rasterizes differently
[ASSUMED: the size of the CI difference]. The real faces Google serves and `@fontsource` 5.3.0 are the same upstream files
[ASSUMED: identical metrics; re-measure after plan 1 with the self-hosted faces, D-06].

### Pitfall 3: `/docs/#search` breaks the links gate
The links gate accepts a fragment only if it is `top`, a known `#preset=` on `/playground/`, or an element id on the target
(`if (wanted.toLowerCase() !== "top" && !preset && !scanned.get(target).ids.has(wanted))` [VERIFIED: scripts/lib/website-links.mjs:149-151]).
The playground's Search link and the 404's "Search the site" both point at `/docs/#search`, and the UI-SPEC forbids
`id="search"` there. **Avoid:** add a `#search` acceptance to `checkLinks` (only when the target page holds a search control)
with planted cases (accepted on `/docs/`, refused on a page without one), in the same commit as the link.

### Pitfall 4: The 404 fix trades one warning for another
`get404Route` falls back to a built-in entry when `await getEntry("docs", "404")` is empty [VERIFIED: @astrojs/starlight/dist/utils/routing/data.js:86-118].
The empty lookup logs `logger.warn("content", \`Entry ${collection} → ${lookupId} was not found.\`)` [VERIFIED: astro/dist/content/runtime.js:134-138].
`src/content/docs/404.md` silences it. But Starlight's catch-all route maps **every** docs entry to a path
(`return routes.map((route) => ({ params: { slug: slugToParam(route.id) } }))` [VERIFIED: utils/routing/index.js:75]), with
only drafts filtered in production (`import.meta.env.MODE !== "production" || data.draft === false` [VERIFIED: index.js:23-24]).
So id `404` also yields `/404/`, which normalizes to the same `/404` as the injected 404 route. Astro then logs
`PrerenderRouteConflict` as a `[WARN] [build]` by default (`prerenderConflictBehavior: "warn"` [VERIFIED:
astro/dist/core/config/schemas/defaults.js:54; core/build/generate.js:103-125]). This could not be built here without
writing into `src/` (Open Question 1). `draft: true` would avoid the route but renders Starlight's draft notice on the page
(`{starlightRoute.entry.data.draft && <DraftContentNotice />}` [VERIFIED: dist/components/Page.astro:107]; `Hero.astro:47`).

### Pitfall 5: The second warning is not the 404
Today's build prints exactly two `[WARN]` lines [VERIFIED: build.log, `astro build --outDir` of `90087a72a`]:
```
12:39:24 [WARN] [content] The collection "i18n" does not exist or is empty. Please check your content config file for errors.
12:39:24   ├─ /404.html12:39:24 [WARN] [content] Entry docs → 404 was not found.
```
The first comes from Starlight's `getCollection("i18n")` [VERIFIED: dist/utils/translations.js:14] against
`store.hasCollection` [VERIFIED: astro runtime.js:76, data-store.js:52-53]. The documented fix is an
`i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() })` entry [CITED: starlight docs i18n guide] (`i18nLoader`
is exported [VERIFIED: dist/loaders.js:30]). Whether an empty `src/content/i18n/` registers the collection is unverified
(Open Question 2). The `[build-warning]` allow-list must start from these lines and hold the timestamps out of the match.

### Pitfall 6: The playground CSP changes anyway, for fonts
D-15a keeps wasm out, but D-01 changes the policy: `"script-src-attr 'unsafe-hashes' 'sha256-MhtPZXr7+LpJUY5qtMutB+qWfQtMaPccfe7QXtCcEYc='"`,
`"style-src 'self' 'unsafe-inline' https://fonts.googleapis.com"` and `"font-src https://fonts.gstatic.com"` [VERIFIED:
src/pages/playground.astro:29-31] become: no `script-src-attr`, `style-src 'self' 'unsafe-inline'`, `font-src 'self'`.
`csp.spec.ts`'s `SHIPPED_CSP` literal and its "the fonts swap" assertion on `link[href*="fonts.googleapis.com"]` change in
the same commit. `<Font>`'s inline `<style>` is covered by the existing `'unsafe-inline'`. Probe `csp-wasm` confirms that the
shipped `script-src 'self'` blocks WebAssembly in all three engines:
```
chromium shipped blocked: CompileError: WebAssembly.compile(): … 'unsafe-eval' is not an allowed source of script … "script-src 'self'".
firefox shipped blocked: CompileError: call to WebAssembly.compile() blocked by CSP
webkit shipped blocked: CompileError: Refused to create a WebAssembly object because 'unsafe-eval' or 'wasm-unsafe-eval' is not an allowed source …
```
and that `'wasm-unsafe-eval'` would allow it (`compiled` ×3). Pagefind needs wasm (`pagefind.js` calls
`WebAssembly.instantiateStreaming`; `wasm.en.pagefind` ships). So D-15a's link is required, not a preference.

### Pitfall 7: Dropping Plex Sans 700
D-01 lists 400/500/600; the built CSS has 7 `font-weight:700` rules (Starlight/Tailwind, `<strong>`). These render with the
600 face, or synthetic bold [ASSUMED: engine choice]. It is a small visual change on docs; record it, do not add 700.

### Pitfall 8: Two gates' planted "web font" controls go stale
`website-landing.mjs:271,279` and `website-tables.mjs:900` plant `<link … href="https://fonts.googleapis.com/…">` as a
passing control [VERIFIED: grep]. They stay valid as controls, but the scanners now also meet `<Font>`'s inline `<style>` on
every page. Run both self-checks after plan 1.

## Code Examples

### The Arabic joining assertion (verified numbers)
```ts
// e2e/wordmark.spec.ts — run in chromium, firefox, webkit
const r = await page.locator(".wordmark-ar").first().evaluate(async (el) => {
  await document.fonts.ready;
  const face = [...document.fonts].find((f) => f.family.replaceAll('"', "").startsWith("IBM Plex Sans Arabic") && f.status === "loaded");
  const probe = el.cloneNode() as HTMLElement;            // same class, lang and dir
  probe.textContent = "ق\u200Cا\u200Cض\u200Cي";           // ZWNJ forces isolated forms
  el.after(probe);
  const joined = el.getBoundingClientRect().width, isolated = probe.getBoundingClientRect().width;
  probe.remove();
  const cs = getComputedStyle(el);
  return { loaded: face !== undefined, joined, isolated, lang: el.lang, ls: cs.letterSpacing };
});
expect(r.loaded).toBe(true);
expect(r.lang).toBe("ar");
expect(["0px", "normal"]).toContain(r.ls);
// Measured at 15px: joined 32.95, isolated 44.77 in all three engines (ratio 0.736). The system Arabic fallback
// measures 0.859 (Chromium) and 0.878 (Firefox, WebKit), so 0.8 separates the brand face joined from anything else.
expect(r.joined / r.isolated).toBeLessThan(0.8);
```
Source: probe `arabic-join`, output:
```
chromium {"joined":32.953125,"isolated":44.765625,"fbJoined":38.21875,"fbIsolated":44.484375,"faces":["IBM Plex Sans Arabic-abc123:loaded"],"checkReal":true,"checkMissing":true,"ls":"normal",…}
firefox  {"joined":32.94999694824219,"isolated":44.76666259765625,"fbJoined":34.149993896484375,"fbIsolated":38.866668701171875,…,"checkMissing":true,"ls":"normal",…}
webkit   {"joined":32.939998626708984,"isolated":44.76000213623047,"fbJoined":34.13652801513672,"fbIsolated":38.86302185058594,…,"checkMissing":true,"ls":"normal",…}
```
The control span must be in the same face: ZWNJ (U+200C) is in the chosen `unicode-range` and in the arabic file's own
range (`U+200C-200E` [VERIFIED: @fontsource/ibm-plex-sans-arabic 500.css]).

### The own-origin fixture that replaces `stubFontHosts`
```ts
// e2e/fixtures.ts — `auto: true`, every spec
ownOrigin: [async ({ context, baseURL }, use) => {
  const foreign: Array<string> = [];
  const own = new URL(baseURL!).host;          // localhost:4329
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.host === own) return route.continue();
    foreign.push(url.href);
    return route.abort();
  });
  await use();
  expect(foreign, "requests to a host other than the preview server").toEqual([]);
}, { auto: true }],
```
`data:` URLs are not routed. `cold-start.spec.ts` calls `stubFontHosts` on its own context and needs the same helper,
exported as a function as today. (The `!` is a sketch; the suite's style avoids it, so read `baseURL` with a guard.)

### The `[build-warning]` capture (shape)
```js
// scripts/check-website-build.mjs — replaces execFileSync(... stdio: "inherit")
import { spawn } from "node:child_process";
const child = spawn("pnpm", ["--filter", "@qadi/website", "check"], { cwd: ROOT, stdio: ["inherit", "pipe", "pipe"] });
let text = "";
for (const [stream, sink] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
  stream.on("data", (chunk) => { sink.write(chunk); text += chunk; });
}
const status = await new Promise((resolve) => child.on("close", resolve));
// warnings = every `[WARN] [tag] message` found anywhere in a line, timestamp dropped; compare to the allow-list
```
The pure function `warningsOf(text)` and the allow-list live in a `scripts/lib/` module with planted cases. One planted case
is the exact mid-line 404 line above; another is an un-allowed warning; another is the allowed i18n line if it is kept.

## Runtime State Inventory
Not a rename/refactor phase: omitted. (The removed Google Fonts hosts live only in source and in `csp.spec.ts`; no stored
or registered state carries them.)

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `experimental.fonts` | top-level `fonts` with `fontProviders` | `@version 6.0.0` in Astro's config docs | `fonts` and `<Font>` from `astro:assets` are stable in 7.3.5 |
| Google Fonts `<link>` + `onload` swap | `<Font>` with preloads and metric fallbacks | this phase | No third-party request; the CSP hash for the handler goes |
| STACK.md "sharp not needed" | sharp declared (D-17) | 135 CONTEXT | The apple-touch icon and the og logo need a PNG |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | A local variant's `unicodeRange` is typed as a string (family-level is an array) | Pattern 1 | `astro check` fails; trivial fix to the array form |
| A2 | Built fonts land at `/_astro/fonts/…` | Pattern 1 | Only affects how a gate or spec names the path; read it from the built HTML instead |
| A3 | `@fontsource` 5.3.0 files have the same metrics as Google's served faces | Pitfall 2 | Heights differ by a few px; plan 1 re-measures anyway (D-06) |
| A4 | The Linux CI difference is under ~100 px at 390 | Pitfall 2 | A CI-only ceiling failure; trim more |
| A5 | e2e runtime of the three-engine set is about 6–10 min locally; `--with-deps` adds minutes on CI | Pattern 6 | Slower `pnpm check:pr`; not a correctness risk |
| A6 | Missing 700 weight renders as the 600 face (or synthetic bold) | Pitfall 7 | Cosmetic on docs bold text |
| A7 | Why pnpm needs `canvaskit-wasm` declared directly (Vite bundles it when not resolvable from the app, giving `__dirname is not defined`) | Standard Stack | The README requirement stands regardless; only the mechanism is assumed |

## Open Questions (RESOLVED)

1. **Does `404.md` produce a `PrerenderRouteConflict` warning or a `/404/` page?** — RESOLVED (decision rule; outcome observed at execution): plan 02 trial B builds with `404.md` and plan 12 applies the default below and records the observed line in its SUMMARY.
   - Known: the content warning goes; Starlight's catch-all lists id `404`; Astro warns on normalized-path conflicts.
   - Unclear: whether the injected 404 route's pathname normalizes to `/404` (conflict) or to `/404.html` (then `dist/404/index.html` also exists and lands in the sitemap).
   - **Planner's default:** plan 1 adds `404.md` in a throwaway local build (`astro build --outDir` to a temp dir) and records which happens. If a conflict warning appears, allow-list that one line (never set `prerenderConflictBehavior: "ignore"`, which would hide the next conflict) in `[build-warning]` with its reason (Starlight lists the 404 entry in its catch-all; the 404 route wins). If `/404/` is built instead, exclude it in the sitemap `filter` and let `[og-meta]`/`[site-header]` cover it like any page. Do not use `draft: true` (it shows the draft notice).
2. **Does an `i18n` collection with no files silence the i18n warning?** — RESOLVED (decision rule; outcome observed at execution): plan 02 trials C1/C2 try the collection and plan 12 takes the branch below and records the result.
   - **Planner's default:** try `i18n: defineCollection({ loader: i18nLoader(), schema: i18nSchema() })` in plan 1's warning capture. If the warning stays, allow-list it with the reason "Starlight reads an optional UI-strings collection this site does not define". No empty or fake translation file.
3. **Standalone Search reuse** — RESOLVED from source (Pattern 4): `<Search />` renders outside Starlight. Plan 1's spike only confirms the build and the styling cost.
4. **WebKit condition for the rail and the budget** — RESOLVED: overlay-scrollbar fixture in the `webkit` project; the landing-budget record's `condition` names it.
5. **og layout figures (24 px gaps, 1040 px measure)** — RESOLVED: not expressible in astro-og-canvas 0.13.3; the plan amends the UI-SPEC figures to the renderer's (80 px logo gap, 960 px measure at padding 80) in the same commit.
6. **Which trim at 390 (D-06 step 2)** — RESOLVED: plan 09 takes the three spacing levers in order and stops for the owner if they fall short (ceilings never raised, copy moves are the owner's call); target ≥100 px margin in all three engines after `pre`. The candidates are the sections over 1,300 px (hero, surfaces, ships, packages, architecture).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | build, gates | ✓ | 26.13.0 (CI legs 22.12.0, 26) | — |
| pnpm | install | ✓ | 10.17.1 (`packageManager`) | — |
| Playwright Chromium / Firefox / WebKit | D-07 | ✓ | chromium-1254 (158.0.8127.18), firefox-1572 (159.0), webkit-2388 (27.2) in `~/Library/Caches/ms-playwright` | `scripts/e2e.mjs` installs them |
| npm registry (install only) | D-01a | ✓ | — | — |
| Network at build or test time | — | not needed | — | the own-origin fixture enforces none |

Missing dependencies with no fallback: none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (catalog) for `apps/website/test/**/*.test.ts`; `@playwright/test` 1.65.0 for `apps/website/e2e` |
| Config files | `apps/website/vitest.config.ts`, `apps/website/playwright.config.ts` |
| Quick run (unit) | `pnpm --filter @qadi/website exec vitest run test/<file>.test.ts < /dev/null` |
| Quick run (e2e, one engine) | `pnpm --filter @qadi/website build < /dev/null > /dev/null && pnpm --filter @qadi/website exec playwright test e2e/<spec>.spec.ts --project=webkit --reporter=line < /dev/null` |
| Gates | `node scripts/check-website-claims.mjs < /dev/null`, `node scripts/check-website-links.mjs < /dev/null` (both read `apps/website/dist`) |
| Full suite | `pnpm website` (step 26: typecheck, vitest, build, all four Playwright projects), then the two gates; phase gate `pnpm check:pr` |

### Phase Requirements → Test Map
| Req / Decision | Behavior | Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| SUX-01, D-08/D-08a/D-09 | rail and each focused label disjoint from content at every matrix width; boundary at 959/960/961 identical in 3 engines; planted always-on label fails | e2e ×3 | `… playwright test e2e/rail.spec.ts --reporter=line` | ❌ Wave 0 |
| SUX-02, D-10 | every `.hero-code` line one row; region scrolls; `scrollWidth == innerWidth` over the matrix | e2e ×3 | `… playwright test e2e/hero-code.spec.ts` | ❌ Wave 0 (extends `site.spec.ts` mid-token test) |
| SUX-02, D-11 | every token span ≥4.5:1 in every step and the reduced-motion start | e2e ×3 | same file, uses `e2e/contrast.ts` | ❌ Wave 0 |
| SUX-03, D-12 | both regions pause/resume (mouse, Space, Enter), start paused under reduced motion | e2e ×3 | `… playwright test e2e/landing-motion.spec.ts` | ✅ (add to `CROSS_ENGINE`) |
| SUX-03, D-06 | height ≤ ceilings in 3 engines, real faces; second dated record; ceilings pinned ≤7,650/13,200 | e2e ×3 + unit | `… playwright test e2e/landing-budget.spec.ts`; `vitest run test/landing-budget.test.ts` | ✅ both (amend) |
| SUX-04, D-02/D-03 | face loaded (`FontFace.status`), `lang="ar"`, spacing 0/normal, joined/isolated < 0.8, on landing, docs, blog, compliance, compare, 404 | e2e ×3 | `… playwright test e2e/wordmark.spec.ts` | ❌ Wave 0 |
| SUX-04, D-03 gate | `[arabic-wordmark]`: every قاضي inside `lang="ar"`, no inline letter-spacing on it or an ancestor, `.wordmark-ar` rule reads `var(--font-plex-arabic)` and zero spacing; planted bare, mono-tagged, spaced | gate | `node scripts/check-website-claims.mjs` + self-check one-liner | ❌ Wave 0 (`scripts/lib/website-head.mjs`) |
| SUX-05, D-13/D-14 | one link list in order, active link by path | unit | `vitest run test/site-nav.test.ts` | ❌ Wave 0 |
| SUX-05, D-16 | same labels/hrefs/order on 6 pages at 360/1440, brand `/`, Search works (or is the link on `/playground/`), `withoutHitArea44` empty; header one row at every matrix width; blog body/h1/h2/code families are loaded brand faces | e2e ×3 | `… playwright test e2e/header.spec.ts` | ❌ Wave 0 |
| SUX-05, D-16 gate | `[site-header]`: list equals `site-nav.js` in order, brand href `/`, a search control; planted missing, reordered, docs-only brand | gate | claims | ❌ Wave 0 |
| D-15/D-15a | CSP literal: fonts hosts gone, `font-src 'self'`, no `wasm-unsafe-eval`, no `'unsafe-eval'` | e2e | `… playwright test e2e/csp.spec.ts --project=chromium` | ✅ (amend literal) |
| D-15 | `/docs/#search` accepted only where a search control exists | gate | `node scripts/check-website-links.mjs` | ❌ (new rule + planted) |
| D-01 | no request leaves the preview origin, in every spec | e2e fixture | every run | ❌ (replaces `stubFontHosts`) |
| D-07 | firefox/webkit `testMatch` equals the named set; editor project ignores the new specs | unit | `vitest run test/playwright-config.test.ts` | ✅ (amend) |
| SUX-06, D-17/D-19 | `[head-asset]`: og/twitter image, icon and apple-touch paths resolve in `dist/`; PNG 1200×630 and 180×180 by IHDR; favicon SVG; planted missing file, wrong size, relative URL | gate | links | ❌ Wave 0 |
| SUX-06, D-18/D-19 | `[og-meta]`: every page has og:title/url/image, twitter card `summary_large_image`, absolute `https://qadi.dev` URLs, card title with no digit; planted versioned title | gate + unit | claims; `vitest run test/og-card.test.ts` | ❌ Wave 0 |
| SUX-06, D-20 | no `[WARN]` outside the allow-list; planted: the mid-line 404 line | gate | `pnpm website` (`[build-warning]` self-check first) | ❌ Wave 0 |
| D-22 | DoD rows 26, 30, 31 amended, CCR recorded | gate | `node scripts/check-dod-table.mjs < /dev/null` | ✅ |

`CROSS_ENGINE` = wordmark, header, rail, hero-code, landing-motion, landing-budget (D-07).

### Sampling Rate
- **Per task commit:** the task's vitest file, its gate self-check, and the touched spec in `--project=webkit` (the engine most likely to differ).
- **Per plan:** `pnpm website` and both gates.
- **Phase gate:** `pnpm check:pr` exit 0, then a separate mutation run with `--ignorePatterns /.claude` after review (D-22).

### Wave 0 Gaps
- [ ] `e2e/fixtures.ts`: exported `WIDTHS` (D-08a list plus 1280×560), the own-origin fixture, and the WebKit overlay-scrollbar fixture.
- [ ] `e2e/wordmark.spec.ts`, `e2e/header.spec.ts`, `e2e/rail.spec.ts`, `e2e/hero-code.spec.ts`.
- [ ] `test/site-nav.test.ts`, `test/og-card.test.ts`; amend `test/playwright-config.test.ts` and `test/landing-budget.test.ts`.
- [ ] `scripts/lib/website-head.mjs` (three claims families with `*_SELF_CHECK` tables), the `[head-asset]` and `#search` additions in `website-links.mjs`, and a build-warnings lib with planted lines.
- [ ] Browser install: `scripts/e2e.mjs` installs `chromium firefox webkit`.

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | static site |
| V3 Session Management | no | — |
| V4 Access Control | no | — |
| V5 Input Validation | yes (build-time only) | og titles come from repo content; astro-og-canvas decodes with `entities.decodeHTMLStrict`; the card-title function rejects digits; no user input reaches the build |
| V6 Cryptography | no | — |
| V14 Configuration | yes | the playground CSP tightens (`font-src 'self'`, no `script-src-attr` hash, no `'wasm-unsafe-eval'`), held by `csp.spec.ts`'s literal; no third-party origin left on any page, held by the own-origin fixture |
| V10/V14.2 Dependencies | yes | exact pins, release age ≥14 days, lockfile transitive diff and install-script review recorded (D-01a); `canvaskit-wasm` human-verified |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Loosening the playground CSP to make Search work | Elevation of privilege | D-15a: link, not wasm; `csp.spec.ts` refuses `'unsafe-eval'`/`'wasm-unsafe-eval'` |
| Slopsquatted or hijacked package | Tampering | registry-verified names, ages, maintainers; no install scripts; pins |
| Third-party font host as a tracking vector | Information disclosure | self-hosting; the fixture fails any foreign request |
| A future network fetch at build (og default font URL, fontsource provider) | Tampering / availability | always pass `fonts:` paths; `local` provider only |

## Sources

### Primary (HIGH confidence)
- Installed sources: `astro@7.3.5` (`dist/assets/fonts/*`, `components/Font.astro`, `dist/content/runtime.js`, `dist/core/build/generate.js`, `dist/core/config/schemas/*`), `unifont@0.7.5`, `@astrojs/starlight@0.42.10` (`Search.astro`, `Head.astro`, `Header.astro`, `PageFrame.astro`, `MobileMenuFooter.astro`, `locals.js`, `index.js`, `utils/head.js`, `utils/routing/*`, `integrations/pagefind.js`, `style/props.css`), `@astrojs/starlight-tailwind`, `@expressive-code/core@0.44.1`, `playwright-core@1.65.0/browsers.json`
- Tarballs unpacked in the scratchpad: `astro-og-canvas@0.13.3` (README, dist), `@fontsource/*@5.3.0`
- Probes run this session: `og-shape`, `og-card`, `arabic-join`, `csp-wasm`, `measure-landing`, `measure-webkit-mobile`, `webkit-overlay`, `section-heights(-noscroll)`, `rail-edge`, `webkit-scrollbar`, `sharp-icon`; scratch build log
- npm registry (`npm view … time/dependencies/scripts/exports/maintainers`) and `gsd-tools query package-legitimacy check`
- Context7 `/withastro/docs` (Fonts API local provider, `<Font preload>`), `/withastro/starlight` (custom 404 via `404.md`, `disable404Route`)

### Secondary (MEDIUM confidence)
- `.planning/research/STACK.md` (2026-12-05 og spike), consistent with this session's probe

### Tertiary (LOW confidence)
- CI timings for `--with-deps` (A5)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH (registry and source checked, versions under the age rule)
- Architecture: HIGH (overrides, Search and og read in source; og and joining rendered)
- Pitfalls: HIGH for the measured ones; MEDIUM for the 404 outcome (Open Question 1)

**Research date:** 2026-12-07
**Valid until:** 2027-01-06 (stable pins; re-check if Astro or Starlight move)
