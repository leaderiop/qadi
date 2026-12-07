# Phase 135: Site UX - Context

**Gathered:** 2026-12-07
**Status:** Ready for planning
**Mode:** smart discuss, decided autonomously on 2026-12-07 (owner rule: in `/gsd-autonomous`, grey areas are decided, not asked, picking the most complete clean option). No blocking human checkpoint: the shipped-browser check of the Arabic wordmark and the header is automated in Playwright Firefox and WebKit and kept as a UAT item for real Safari (macOS and iOS) and real Firefox (D-05).

<domain>
## Phase Boundary

The site looks and behaves as one product at every viewport width, in every engine and in every share preview.
Requirements: SUX-01 to SUX-06. The last clause of FACT-06 (the Plex Sans Arabic exception in `DESIGN.md` and
`PRODUCT.md`) is written here, in the same change as SUX-04.

What this phase delivers:
- the landing's section rail, its label and the hero code checked from 360 px to 1920 px in Chromium, Firefox and WebKit;
- the two animated regions and the page-length ceilings re-verified with the real fonts the reader gets;
- the Arabic wordmark قاضي set correctly and joined in three engines;
- one header and one page shell on every page, with Home and Search, and the brand fonts on the blog;
- a favicon on every page, a per-page og:image with the wordmark and the title, and a build with no Starlight 404 warning.

Phase 134 already built the landing's sections, its two regions with pause controls, the `[landing-budget]` guard and
the height spec. This phase verifies them at every width and engine and fixes what fails; it adds no section.

Fixed constraints:
- The page-length ceilings are owner-decided: 7,650 px at 1440×900 and 13,200 px at 390×844 (134 D-02b). They are never
  raised. A real-font height that does not fit is fixed by fonts, layout or trimming (D-06).
- No new `pnpm check` step. New checks are families of existing steps (D-22).
- Out of bounds: the v1.16-owned files (`AGENTS.md`, `CONTRIBUTING.md`, `scripts/check-house-style.mjs`,
  `scripts/check-package-install.mjs`, and the docs pages `devtools.md`, `reference/upgrading.md`,
  `concepts/decision-lifecycle.md`, `packages/audit/capabilities.md`), any `packages/*` change, any `.changeset/` change
  and any release. `astro.config.mjs` is edited only outside its `sidebar` block, which v1.16 also edits.

</domain>

<decisions>
## Implementation Decisions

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
- **D-18 A per-page og image with the wordmark and the title, nothing else:**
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

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `apps/website/src/components/SiteNav.astro`: the shared nav (brand lockup with `.nav-tagline` "قاضي · the judge" in
  Plex Mono at `letter-spacing: 0.06em`, two branches by `chrome`, hamburger under 45rem, `slot="extra"` for Search).
- `apps/website/src/components/Header.astro`: the docs header. It renders `SiteNav` with `chrome={false}`, the brand
  linking to `/docs/`, links Home/Playground/Blog/Compliance and Starlight's `Search`, and hides its links under 50rem.
- `apps/website/src/components/HeadFonts.astro`: the Google Fonts preconnect/preload/`onload` swap that D-01 removes.
- `apps/website/src/route-middleware.ts`: Starlight `defineRouteMiddleware` (the NPMD-01 banner). It is where the docs
  og/twitter head entries are pushed.
- `apps/website/e2e/fixtures.ts` (`withoutHitArea44`, `stubFontHosts`), `e2e/contrast.ts` (`measure`, `expectClears`,
  composited layers), `e2e/site.spec.ts` (hero contrast, the mid-token test for `.code-region`, 44 px tests),
  `e2e/landing-motion.spec.ts`, `e2e/landing-budget.spec.ts`, `e2e/csp.spec.ts` and `e2e/nav.spec.ts`.
- `apps/website/src/data/landing-budget.js`: `LANDING_BUDGET`, `ceilingOf`, the 2026-12-06 stubbed record (7,420 /
  12,791 → 7,650 / 13,200). `apps/website/test/landing-budget.test.ts` pins the ceilings.
- `apps/website/src/components/landing/CodeRegion.astro`: the focusable scroll region pattern D-10 reuses.
- `apps/website/src/components/Mark.astro`: diamond marks, no circles.
- `apps/website/public/favicon.svg`: the star polygon, teal only.
- Installed and usable: `sharp` 0.35.5 and `@pagefind/default-ui` 1.5.2 (through Astro and Starlight), and Playwright's
  Firefox and WebKit builds on the dev machine.
- `scripts/check-website-claims.mjs` with `scripts/lib/website-claims.mjs`, `website-landing.mjs` and
  `website-tables.mjs`, and `scripts/check-website-links.mjs` with `scripts/lib/website-links.mjs`
  (`readBuiltPages`): the families and planted-case skeleton the new families follow.
- `scripts/check-website-build.mjs`: runs `pnpm --filter @qadi/website check` with `stdio: "inherit"`, which is where
  `[build-warning]` captures the build output.

### Established Patterns
- The gate house skeleton: `[family]` prefixes, planted self-checks on every run, empty input fails, offline, no
  wall-clock or registry input.
- Standalone pages are Astro pages with `pages.css` tokens, no UI framework, and `SiteNav`. Docs are Starlight with
  component overrides (`Header`, `ThemeSelect`, `Sidebar`, `PageTitle`).
- DESIGN.md rules this phase must respect: Two-Accent Rule, No-Wallpaper Rule, Angles-Not-Circles, Serif-Judges/Mono-
  Cites, a 44 px target, and "never design a badge, seal or checkmark that implies certified or compliant".
- Each gate behaviour change amends its DoD row in place, with one Revision bump, one history line and one CCR.
- Ceilings and budgets are data read by the gate and the spec, never hand-typed twice (134 D-04).

### Integration Points
- Every standalone page's hand-written `<head>`: `src/pages/{index,compliance,compare,features,models,packages,
  playground}.astro` and `src/pages/blog/{index,[...slug]}.astro`. Only the landing has og tags today, with no image.
- `apps/website/astro.config.mjs`: the `fonts` config, `favicon`, and `components` (`Head`, `MobileMenuFooter`). The
  `sidebar` block is left alone (v1.16).
- `apps/website/src/styles/starlight.css` line 1 (the Google `@import`), `src/styles/landing.css` (rail at
  `width < 60rem`, `.hero-code .line`), and `src/styles/pages.css` (the body font base the blog adopts).
- `apps/website/src/components/landing/Hero.astro` line 92 (`pre.hero-code`, `white-space: pre-wrap` inline) and
  `Footer.astro` line 20 (the footer's Arabic, inline `letter-spacing: 0.06em`).
- `apps/website/src/pages/playground.astro` lines 19–35 (the CSP).
- `apps/website/playwright.config.ts` (projects) and `apps/website/scripts/e2e.mjs` (browser install).
- `apps/website/DESIGN.md` (lines 104–110, 146, 159–181, 228–232) and `PRODUCT.md` (line 41–42).
- `spec/process/definitions-of-done.md` rows 26, 30 and 31, and `spec/README.md` (CCR).

</code_context>

<specifics>
## Specific Ideas

- "The gate measures the page the reader gets": self-hosting the fonts removes the last difference between the
  measured page and the shipped one (the 31 px of 134-UAT test 2), and it removes a third-party request from a site
  that argues for auditability.
- One header is a structural guarantee, not a convention. One shell, one link list and one head-meta helper, with a gate
  that compares every built page's header with the list.
- Arabic joining is tested by what renders (the width against forced isolated forms), not only by the CSS that should
  produce it.
- Share cards say what the page is: the wordmark and the title. They carry no fact that could go stale.

</specifics>

<deferred>
## Deferred Ideas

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

</deferred>
