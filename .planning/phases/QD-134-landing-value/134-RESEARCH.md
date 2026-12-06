# Phase 134: Landing value - Research

**Researched:** 2026-12-06
**Domain:** Astro 7 static marketing site (landing split, five new standalone pages), claims-gate families in the existing house style, a primary-source competitor matrix, and a 21 CFR Part 11 responsibility table
**Confidence:** HIGH for repo mechanics and measurements (all run or read this session); MEDIUM for the competitor matrix (about two thirds of cells verified from primary pages, the rest listed as NOT VERIFIED for the plan's D-19 task); HIGH for the Part 11 section numbers and text (eCFR API, read this session)

Tags used below: `[VERIFIED: path:lines]` = file opened this session (value quoted verbatim); `[VERIFIED: command]` = command run this session; `[CITED: url]` = primary page fetched 2026-12-06; `[ASSUMED]` = not checked this session.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

### Landing structure, budgets and gates (plans 1 and 2, and the gate bookkeeping)
- **D-01 The section list (plan 1):** after this phase the landing has the hero and then at most nine numbered sections, in this order:
  1. `01 · the problem`: the reader's problem (D-10).
  2. `02 · one policy, three surfaces`: the panel (D-15).
  3. `03 · what ships`: curated features and a curated models strip, with "All N" links (D-12).
  4. `04 · packages`: curated packages and the Promise path (D-13, D-14).
  5. `05 · where it sits`: the architecture categories, the top "when not to use" lines and a link to `/compare/` (D-21).
  6. `06 · api`: the six-call table, unchanged and static.
  7. `07 · architecture`: the decision trace.
  8. `08 · proof`: the measured bars and the predecessor story (D-11).
  9. `09 · status`: where it stands, plus the closing CTA.

  Changes from today:
  - The model marquee is deleted: it is decorative, a duplicate of the models list and an animated region.
  - The old "02 where it sits" three-column card is deleted, with its unverified OPA/Cerbos/Permit.io claims.
  - The roles DAG section moves to `/models/` under "RBAC + role DAG", with its diagram, screen-reader text and the compiled `roles` sample (D-13a).

  `pageSections` in `landing-content.js` stays the one list that drives the rail, the scroll-spy, the watermarks and the section components. Rejected alternative: keeping all ten sections and adding three. That is the page-gets-longer failure the roadmap names.
- **D-02 Page-length budget (plan 1):** plan 1 measures today's landing with the website's own Playwright harness, using `scrollHeight` after load and fonts settled, at 1440×900 and at 390×844.
  - It records both figures with the date in a budget module (D-04) and in the SUMMARY.
  - The budget at each width is 80% of the measured height, rounded down to a multiple of 500 px.
  - With the research figures (8,234 / 14,383 px) that gives 6,500 px desktop and 11,500 px mobile. Plan 1's own measurement is what counts.
  - The budget is a ceiling the copy plans fit under. It is never raised to fit copy: depth goes to the dedicated pages instead.
- **D-03 Animated-region budget (plan 1):** an animated region is any content that starts moving by itself and loops or lasts more than 5 s (WCAG 2.2.2), whether CSS or JS. One-shot entrance transitions under 5 s are not regions, but they honour `prefers-reduced-motion`.
  - The landing keeps exactly two regions, each with a visible pause control:
    1. The hero walkthrough's step highlight. The code is fully server-rendered and the steps highlight in turn. The typing animation goes, so the hero's meaning never depends on JS.
    2. The architecture trace's scenario alternation, which keeps its pause and pin controls.
  - Deleted or made static:
    - the hero star-field canvas (the static star pattern stays);
    - the marquee;
    - the features highlight cycle;
    - the API chip cycle;
    - the model count-up;
    - the drift demo's `floaty`, `driftOut`, `driftAlarm` and `dashFlow` loops;
    - the `swapA`/`swapB`/`beamDot` loops, which go with the old 02;
    - the status star's `starSpin`.
  - Under reduced motion, both regions start paused with all content shown.
  - Rejected alternative: keeping the canvas as one of the two. It carries no meaning.
- **D-04 The budget is data plus a guard:** plan 1 writes the budget as data that the later plans and the gates read, never as a second hand-typed copy: the section ids, the max section count of 9, the max of 2 regions and the two pixel ceilings, as an export beside `pageSections`. It does not enable the guard, because today's page would fail it.
  - The guard lands in the same commit that brings the landing within budget (D-09). It is a new family, `[landing-budget]`, in the claims gate (`pnpm spec:website-claims`). It checks the built `dist/index.html`:
    - the numbered sections equal `pageSections` and stay within the max;
    - each animated region carries a marker attribute and a pause control that names it;
    - the regions stay within the max;
    - no `infinite` animation exists outside a marked region, in the page's markup or its CSS;
    - no `card-toggle` or `pill-toggle` remains, and no "+N more" text.
  - A Playwright spec in the website suite (run by `pnpm website`) asserts both pixel ceilings.
  - Every rule has a planted self-check case, in the house skeleton.
- **D-05 Mechanical split (plan 2):** `index.astro` becomes a shell that keeps the facts frontmatter, `<head>`, the nav, the rail and the footer slot. It renders one component per `pageSections` entry from `apps/website/src/components/landing/` (`Hero.astro`, `Problem.astro`, …, `Footer.astro`), and facts pass in as props.
  - Nothing else changes: no copy, style, order or script edit.
  - Proof: the built `dist/index.html` before and after is byte-identical. If Astro emits a differing generated attribute, only that attribute is normalised and the normalisation is recorded.
  - The playground, `[effect-isolation]` and every gate stay green.
  - Rejected alternative: splitting while restyling. Pitfall 22 says never mix a restyle with a content move.
- **D-06 Gate bookkeeping:** no new `pnpm check` step. Every new check is a family of an existing step:
  - claims gate, step 31: `[landing-budget]`, `[index-count]`, `[compare-table]`, `[part11-table]`, and the extended `[api-name]` and `[presets]`;
  - doc-examples gate, step 25: the new landing-sample regions;
  - `pnpm website`, step 26: the new e2e specs.

  The DoD rows for steps 25, 26 and 31 are amended in place with one Revision bump and one history line. One CCR is reserved with `node scripts/next-id.mjs CCR` and recorded in `spec/README.md`. `node scripts/check-dod-table.mjs` stays green. Evidence follows 132/133: `pnpm check:pr` exit 0, plus a separate mutation run with `--ignorePatterns /.claude`, before any requirement is marked.
- **D-07 Docs that describe the landing move with it:** a plan that deletes the marquee, the canvas, the rotating status star or a section also edits the `DESIGN.md` and `PRODUCT.md` lines that describe them, in the same change (FACT-06's rule). Phase 135 still records the Plex Sans Arabic exception.

### Hero, problem and the curated landing (LAND-01 to LAND-04, LAND-06)
- **D-08 Hero (LAND-01):**
  - The `h1` states the reader's outcome in their nouns: one access rule, enforced the same way by the API, the UI and the query. Exact words are the executor's, within PRODUCT.md's voice and the banned-phrase family. It is not the category line "Effect-native authorization for TypeScript", which moves to the subline and the `<title>`.
  - The subline says what it costs: Effect v4 as a peer, pre-1.0.
  - The main button is "Get started" (teal, primary), linking to `/docs/` (the Getting Started page; Phase 136 makes it runnable). The second is "Open the playground" (`/playground/`). GitHub becomes a text link; the nav already carries the GitHub button.
  - The install line with copy, the requirements line from facts and the version badge from facts stay.
  - The `h1` stays the un-faded LCP element. The hero code panel is server-rendered in full (D-03).
- **D-09 One restructure commit brings the page within budget:** the plan that rewrites the hero and section 01 also does the rest of the restructure in one commit, so the landing never sits half-old and half-new under the guard:
  - deletes the marquee, the canvas, the cycles and the collapses (and their `landing.js` functions and the inline `.js` class script that only served the collapses);
  - renumbers the watermarks, the eyebrows and the rail;
  - updates the footer's section anchors;
  - enables `[landing-budget]` and the height spec.

  The planner may split the copy across plans by section, but only that commit flips the guard on.
- **D-10 Section 01 is the reader's problem (LAND-02):** four statements, one each, in the requirement's order:
  1. checks scattered across handlers;
  2. denials nobody can explain;
  3. fields leaking;
  4. the UI and the API disagreeing.

  Each has one line on what Qadi does about it and a link to where that is shown: the panel, the playground trace, `enforceProjected` on `/features/`, `<Can>` in the panel. Static, no animation. The "failure ≠ denial / defaults fail closed / determinism" cards move to the `/features/` intro, where they are principles rather than the reader's problem.
- **D-11 The predecessor story goes to proof (LAND-02):** section 08 gains a compact, static "why one Schema" panel: the hand-maintained serializer that dropped a field on a JSON round trip, the one-Schema fix, and a link to the existing blog post `introducing-qadi.md`, which already tells it. The sticky `compare-recap` element goes with the old demo. No new blog post. Rejected alternative: deleting the story. It is the proof behind "one definition per concept".
- **D-12 Index pages (LAND-03):** `/features/`, `/models/` and `/packages/` are standalone Astro pages in the `compliance.astro` shell (`HeadFonts`, `SiteNav`, DESIGN.md tokens). They are not Starlight pages, they use no UI framework and they have no auto-animation.
  - `/features/` lists all features (`api`, title, description, demo) from `featureBase`/`featDemos`.
  - `/models/` lists shipped, wiring-recipe and excluded models with their glossary, plus the roles DAG panel, and links the docs reference page `/docs/reference/models/`.
  - `/packages/` lists every package from `packageBase` joined with facts: released or "not yet on npm", tag, docs link and peer exceptions. The facts join moves out of `index.astro` frontmatter into one server-only helper that the landing and `/packages/` both call, never into `landing-content.js`, which ships to the browser.
  - Every count on these pages and every "All N …" link renders from the array length.
  - A new claims family, `[index-count]`, compares any "N features" / "N models" / "All N …" literal on any non-blog page with those lengths, with planted cases. Package counts are already covered by `[fact-literal]`.
- **D-13 Curated sets on the landing (LAND-03):** the landing shows named subsets: 6 features, 8 shipped-model pills and 5 packages. Each is chosen by name in `landing-content.js`, and the build throws on a name the full list lacks, so a renamed entry cannot vanish quietly. Each set ends in a derived link: "All {n} features" → `/features/`, "All {n} models" → `/models/`, "All {n} packages" → `/packages/`. Nothing collapses, and the curated cards are always visible.
  - The 5 packages are `@qadi/core`, `@qadi/http`, `@qadi/react`, `@qadi/promise` and `@qadi/effect-ui`.
  - Which 6 features and 8 models, within D-02's budget, is the planner's choice.
- **D-13a The roles sample keeps its gate:** `rolesCode` stays in `landing-content.js` and in the compiled `roles` region of `landing-samples.md`, now rendered on `/models/`. The mirror check compares data with its twin, not a page, so it holds wherever the sample renders.
- **D-14 Promise path and `@qadi/effect-ui` (LAND-04):**
  - Section 04 has a Promise-path callout headed "No Effect knowledge needed". It shows a two- or three-line `@qadi/promise` sample (`makeQadi(layer)` then `check`/`decide`), compiled as a new `promise` region in `landing-samples.md` (D-16). One sentence says `effect` is still a peer dependency you install, with the range from facts, and that a denial resolves while a failure rejects.
  - `@qadi/effect-ui` is one of the five curated package cards, with its "not yet on npm" marker from facts. Its card links its docs page, which already carries the unreleased notice.
- **D-15 One policy, three surfaces (LAND-06):** one panel, static, in section 02.
  - The policy is the playground preset that compiles to SQL, today `author-edits-own-draft`: `allOf(hasRole("author"), hasResourceAttribute("authorId", …subject id…))`. A website test requires `toJsonValue` of the panel's policy to equal that preset's `policy`, as D-22 of Phase 132 ties the hero to presets 1 and 2.
  - Three columns:
    1. a route guarded by `@qadi/http` (`addGuardedRoute` or `guardApi`, whichever reads shortest and compiles);
    2. `<Can>` from `@qadi/react` (released, unlike the effect-ui `Can`);
    3. `toPredicate` → `compileSql`, with the resulting `WHERE` fragment and its parameters.
  - The panel links "Open in the playground" to `/playground/#preset=author-edits-own-draft`.
- **D-16 How the panel's code is checked:** the route, `<Can>` and SQL snippets, and the Promise sample (D-14), are new regions in `apps/website/src/data/landing-samples.md` (`surface-route`, `surface-can` as a ```tsx fence, `surface-sql`, `promise`). Their rendered tokens live in `landing-content.js`, and `check-website-doc-examples.mjs` compares each region with its tokens, as it does for `hero` and `roles`.
  - That gate compiles against the ten packed tarballs (NPMD-03, step 25). The tarballs' `exports` maps are closed, so a deep import cannot compile: "only exports a package root exports" is enforced by the compiler, not by a list.
  - `[api-name]` (`landing-names.mjs`) is extended to read the panel's and the Promise sample's tokens, so a name is also checked against `public-surface.mjs`.
  - The SQL output is not typed: the landing's frontmatter computes it at build time with the playground engine's `runSql` in Node over the preset. A test pins that the rendered fragment equals `runSql`'s answer. This adds no Effect to any browser chunk, and `[effect-isolation]` keeps guarding that.
  - Rejected alternative: a hand-typed SQL string pinned by a test. A second representation is the defect class.

### `/compare/` (LAND-05)
- **D-17 Page and data:** `/compare/` is a standalone Astro page in the same shell. It renders from one data module, `apps/website/src/data/compare.js`. Each competitor cell holds a value, a footnote, a source URL and the date it was checked.
  - Columns are grouped by architecture:
    - embedded library: CASL, Casbin, Oso;
    - sidecar decision service: OPA, Cerbos;
    - Zanzibar-style service: SpiceDB, OpenFGA.
  - Each value is exactly `yes`, `partial` or `no`. `partial` and `no` always carry a numbered footnote.
  - Each tool's name links to its own docs.
  - The page shows "Checked on {date}" from the data and invites corrections with a link to the repository's issues.
- **D-18 Rows are design axes, losses included:** about ten rows:
  - where policy lives;
  - policy language;
  - typed policies in the host language;
  - runs in-process with no network hop;
  - usable from services in other languages;
  - a central policy service or admin UI;
  - relationship data at Zanzibar scale;
  - a decision trace or explanation;
  - compiles to a query filter (SQL/ORM);
  - field-level visibility;
  - fail-closed default for an unwired data source;
  - stable 1.0 API.

  The rows where Qadi loses are stated as they are: other languages, a central service or admin UI, Zanzibar scale, a stable API. Qadi is not first on every row. Where SpiceDB/OpenFGA compose with Qadi (as the store behind `RelationshipResolver`, a "wiring recipe" model), the footnote says so: composition, not either/or. The final row set is the planner's within these axes, after the research pass.
- **D-19 Verified on the day it ships, with evidence:** the plan's first task re-reads each competitor's primary docs (official site, repository README or license, docs page). Oso's open-source status gets an explicit check of what is open source today and what is a hosted product.
  - The plan SUMMARY records, per cell: URL, date and a short quote or paraphrase.
  - A cell without a primary source is not published; the row or tool is footnoted "not verified" or the row is dropped.
  - Research-phase findings are a starting point, never the published value.
  - If the plan does not ship the same day the cells were checked, it re-checks.
- **D-20 Gate `[compare-table]`:** a family of the claims gate, reading the data module and the built `/compare/` page. Every competitor cell has a value in the closed set, a source URL and a checked date. Every `partial`/`no` has a footnote that renders. The page shows the data's date. At least two rows have Qadi at `partial`/`no` while a competitor is `yes`. The page ends with a "When not to use Qadi" section. All of this is tested with planted cases.
  - No wall-clock age check: a merge gate takes no ambient input, as with the no-registry rule. Freshness is the D-19 task, not a gate.
- **D-21 "When not to use Qadi" and the landing summary:** `/compare/` ends with "When not to use Qadi". It lists only what the repo proves:
  - services in other languages need the same decisions;
  - Zanzibar-scale relationship data, where Qadi composes with a store;
  - a policy admin UI or central hot reload;
  - a frozen API today, since Qadi is pre-1.0;
  - simple role checks in a non-Effect codebase, where `effect` is still a peer even for Promise callers;
  - a certified compliance product.

  Each line names what fits better. `@qadi/effect-ui` being unreleased renders from facts, never typed. Landing section 05 shows the three categories with their tool names, the top three of these lines and a link to `/compare/`. It shows no yes/no cells, so verified facts live in one place.

### Part 11 table on Compliance (LAND-07)
- **D-22 Every control, not a selection:** the table has one row for each control of 21 CFR Part 11:
  - Subpart B: § 11.10(a)–(k), § 11.30, § 11.50, § 11.70;
  - Subpart C: § 11.100, § 11.200, § 11.300.

  Each row has three cells: the control (section number and the regulation's own short title), "Qadi supports" and "You provide". Where Qadi contributes nothing, the supports cell says so in words ("Qadi does not address this") and the row stays. Rejected alternative: listing only rows where Qadi contributes, which reads as a coverage claim.
- **D-23 Wording and evidence:** supports cells use "supports", "records" or "defines a port for", never "satisfies", "meets", "ensures" or "complies". Each one names the backing export or invariant (INV-QD-051..055, the audit behaviours, `hasSignature`, `SignatureCapturePort`, `AuditDecisionSinkLive`). No "you provide" cell is empty.
  - `hasSignature` is trust-on-presence, so the "you provide" for § 11.50/§ 11.70/§ 11.200/§ 11.300 includes signer authentication, signature binding and the identification controls in full.
  - No check glyph, no Allow Green, no certification wording in the table. Allow Green stays meaning-locked to verdicts (DESIGN.md Two-Accent Rule).
  - The existing sentence "Not 21 CFR Part 11 support out of the box." stays and is consistent with the table.
- **D-24 The three disclosures:** directly above the table, as their own list:
  - Qadi provides no tamper-evidence. INV-QD-054 detects sequence gaps and duplicates, which is not tamper-evidence; there is no hash chain.
  - Timestamps come from the host clock (Effect's `Clock`), and Qadi does not attest them.
  - Row immutability belongs to your store.
- **D-25 Section numbers re-checked against eCFR:** the research step and the plan's first task read the current text of 21 CFR Part 11 on ecfr.gov. Every section number and short title in the table is taken from it, and the URL and the "up to date as of" date are recorded in the SUMMARY. The table's caption cites the eCFR URL.
- **D-26 Data and gate `[part11-table]`:** the rows are data, `apps/website/src/data/part11.js`, rendered on `/compliance/` as a new numbered section after "What you still bring". The claims gate family checks, with planted cases:
  - every row has three non-empty cells;
  - the set of section numbers equals the D-22 list;
  - the three D-24 statements render on the built page;
  - `/compliance/` has no check glyph (✓ ✔ ☑ ✅);
  - the table has no Allow Green token in its markup or styles;
  - the existing banned-phrase family applies.
- **D-27 Owner checkpoint, blocking:** the plan that carries the table ends with a `checkpoint:human-verify` task, `gate="blocking"`. It shows the final rendered table (every row), the three disclosures, the eCFR URL and date, and the evidence each supports cell cites.
  - The owner's requested changes are applied and the table is shown again until approved.
  - Nothing marks LAND-07 complete before the owner approves: not the plan, not `phase.complete` (if it ticks LAND-07 early it is returned to Pending by hand, as in earlier phases) and not the verifier.
  - The approval, with its date, is recorded in the plan SUMMARY and STATE.md.
  - Because the checkpoint blocks, the compliance plan runs last among the content plans, so the rest of the phase is not held behind it.

### Claude's Discretion
- Exact copy for the hero, section 01, the index pages, `/compare/` and the Part 11 cells, within PRODUCT.md's voice, the banned-phrase family and the decisions above.
- Which 6 features and 8 models are curated (D-13).
- The route-guard API in the panel (D-15), whichever compiles shortest from a package root.
- Component and file names under `src/components/landing/` and the server-only facts helper. Section ids, as long as `pageSections` stays the one source.
- How `[landing-budget]` detects an `infinite` animation outside a marked region (markup and CSS), provided a planted case proves it.
- The final `/compare/` row set within D-18's axes, after the verification pass.
- Splitting the copy work across plans, within the required order: budget → split → content, with the Part 11 plan last (D-27).

### Deferred Ideas (OUT OF SCOPE)

- Header/nav entries for `/compare/`, `/features/`, `/models/` and `/packages/`: Phase 135 (SUX-05 owns the header). In this phase they are reached from the landing and the footer.
- Links from `/compare/` to the migration guides (from hand-rolled checks, CASL, OPA): Phase 136 (LEARN-04), once those guides exist.
- The landing link to the devtools showcase: Phase 137 (DEVX-02).
- Cedar and Permit.io on `/compare/`: not in LAND-05's list; a later addition with its own verification pass.
- An automated freshness check for competitor cells (a scheduled job outside `pnpm check`).
- A new blog post on the predecessor story; the existing post is linked instead.

</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| LAND-01 | Outcome hero, "Get started" main button, install line, playground link | Section 3 (hero markup is `index.astro:225-259`, hero code is JS-built from `lines`: must be server-rendered), Section 7 test map |
| LAND-02 | Section 01 is the reader's problem; predecessor story to proof | Section 3 (drift demo lines 336-410 leave), D-11 link target `introducing-qadi` blog post exists |
| LAND-03 | `/features`, `/models`, packages index; curated landing with derived "All N"; no "+N more" | Section 5 (counts: features 14, models 16+12+6=34, packages 10; slug rule; facts join), Section 6 `[index-count]` |
| LAND-04 | Promise path visible, effect still a peer | Section 4 (`promise` sample probe compiles), facts `effectPeer` |
| LAND-05 | `/compare/` grouped by architecture, yes/partial/no, footnotes, date, loses-rows, when-not-to-use | Section 1 (verified cells, sources, loses-rows), Section 6 `[compare-table]`, pitfalls on banned words and fact-literal families |
| LAND-06 | One policy, three surfaces | Section 4 (all four snippets compiled against the packed tarballs; SQL computed in Node) |
| LAND-07 | Part 11 table, disclosures, owner approval | Section 2 (eCFR text, mapping draft, disclosure evidence), Section 6 `[part11-table]` |
</phase_requirements>

## Summary

The mechanics are sound and cheaper than they look. `index.astro` can be split into one component per `pageSections` entry with a **byte-identical** `dist/index.html`: two scratch builds of today's site are byte-equal to each other and to the existing `dist/index.html` (sha256 `dd0ce35c97077f8c5c06f2b26b41346dd40f126f4e400bdc4d222821474b6c03`, 131,057 B), and a scratch Astro 7.3.5 project with the same shape (comments, `{/* */}` blocks, `.map`, fragments, a scoped-style child, a hoisted `<script>`) built to identical bytes before and after a split. The two things that break identity are moving the `<script>` (its chunk is named after the component that owns it) and adding or moving a `<style>` (scoped hash). Keep both, plus the `landing.css` import, in the shell.

Three CONTEXT/UI-SPEC statements are contradicted or under-specified by evidence and the planner must settle them (details under "Contradictions"): (1) the Playwright harness stubs the font hosts, so the page height it can measure differs by environment (desktop 8,146 stubbed vs 8,257 with real fonts; mobile 14,139 vs 14,478), and D-02's rounding then gives a different mobile ceiling (11,000 vs 11,500); (2) the eCFR text gives §11.10(a)-(k), §11.100, §11.200 and §11.300 **no titles of their own** (paragraphs are untitled sentences), so "the regulation's own short title" (D-22) exists only for the section-level rows; (3) Oso's embedded library is archived (GitHub archived 2026-10-22, last release 2023-12-18), and the maintained product is a "centralized authorization service", so LAND-05's grouping "embedded library: ... Oso" needs a stated caveat.

**Primary recommendation:** Do plan 1 (budget module + section list) with the measurement under the suite's own stubbed-font conditions and record the platform; do plan 2 (split) as a pure move that keeps the one `<script>` and the CSS import in `index.astro` and proves identity with `cmp` plus a whole-`dist` `diff -rq`; do the content plans against the closed data modules (`compare.js`, `part11.js`, `landing-budget.js`) and add the four claims families as one new lib file in the existing `website-bundle.mjs` style, with no new `pnpm check` step.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Landing, `/features/`, `/models/`, `/packages/`, `/compare/` markup and copy | Build-time render (Astro frontmatter, static HTML) | CDN / Static | All nine sections and every count are data; no runtime state. `[VERIFIED: apps/website/astro.config.mjs]` has no adapter, so output is static |
| Guarded-route SQL fragment in the panel | Build-time render (frontmatter runs `runSql` in Node) | none | `playground.astro:12` already imports `runPlayground` from `engine.js` in frontmatter, so the precedent exists |
| Hero walkthrough highlight, architecture scenario alternation, pause controls | Browser (`landing.js`) | none | The only two moving regions (D-03); content must be in the server HTML so a no-JS reader loses only the motion |
| Copy button, scroll-spy, rail, scroll progress | Browser | none | Existing, unchanged |
| Landing budget, `[index-count]`, `[compare-table]`, `[part11-table]` | Merge gate (claims gate, step 31) | Playwright (pixel ceilings, step 26) | Built-HTML facts belong to the gate; rendered geometry needs a browser |
| Competitor and eCFR facts | Data modules (`compare.js`, `part11.js`) | Plan SUMMARY (evidence log) | One definition; gates read the same modules the pages render |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| astro | 7.3.5 | Static pages, components, build | `[VERIFIED: apps/website/package.json]` `"astro": "7.3.5"`; already the site's generator |
| @playwright/test | 1.65.0 | Height spec, reduced-motion spec, contrast/width specs | `[VERIFIED: apps/website/package.json]`; Chromium 1254 is installed locally `[VERIFIED: ls ~/Library/Caches/ms-playwright]` |
| vitest | `catalog:` | Panel-to-preset tie, SQL equals `runSql`, data-module shape tests | `[VERIFIED: apps/website/vitest.config.ts]` `include: ["test/**/*.test.ts"]` |
| TypeScript (workspace) | 7.0.2 | Compiles the new `landing-samples.md` regions against the packed tarballs | `[VERIFIED: node_modules/.bin/tsc --version]` -> `Version 7.0.2+effect-tsgo.0.67.5` |

### Supporting
None to install. **This phase adds no npm dependency** (UI-SPEC "Registry Safety"; the competitor and eCFR URLs are plain links). `[VERIFIED: 134-UI-SPEC.md "This phase adds no npm dependency"]`

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| New file `scripts/lib/website-landing.mjs` for the four families | Append to `website-claims.mjs` | `website-claims.mjs` is 530 lines of `checkClaims` over `Map<path, html>`; `website-bundle.mjs` is the precedent for a second built-site family file with its own planted self-check. Use the new file |
| `landing-budget.js` as a separate module | An export beside `pageSections` inside `landing-content.js` | `landing.js` imports `landing-content.js` (`landing.js:17`), so anything exported there ships to the browser. D-04 says "beside"; a sibling module satisfies it without shipping gate data |

**Installation:** none.

## Package Legitimacy Audit

No external package is installed by this phase, so no legitimacy check applies. Packages named in the matrix (CASL, Casbin, OPA, Cerbos, SpiceDB, OpenFGA, Oso) are described, never installed, and appear only as links. `npm view` was used read-only to read versions (`@casl/ability` 7.1.4, `casbin` 5.51.1, `oso` 0.27.3) for the matrix.

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** none

## Architecture Patterns

### System Architecture Diagram

```
 pnpm website (step 26)                                  pnpm spec:website-claims (step 31)
        |                                                        |
        v                                                        v
 astro build  --reads-->  src/data/{landing-content.js, landing-budget.js (NEW, gate-only),
        |                          compare.js (NEW), part11.js (NEW), landing-samples.md}
        |                 scripts/lib/website-facts.mjs (readFacts)      +-- built dist/*.html
        |                 src/playground/engine.js (runSql, Node)  <------+   [landing-budget]
        v                                                                    [index-count]
 dist/index.html  <-- index.astro (SHELL: frontmatter, <head>, nav, rail,   [compare-table]
 dist/features/       footer slot, ONE <script>, landing.css import)         [part11-table]
 dist/models/             |                                                  [banned-phrase] [fact-literal]
 dist/packages/           +-- components/landing/{Hero,Problem,Surfaces,Ships,Packages,Sits,Api,
 dist/compare/                                    Architecture,Proof,Status,Footer}.astro
 dist/compliance/ <-- compliance.astro (+ Part 11 section from part11.js)
        |
        v
 apps/website/e2e (Playwright vs astro preview): landing height ceilings, regions + reduced motion,
 320px no-sideways-scroll, contrast; apps/website/test (vitest): panel==preset policy, SQL==runSql
```

### Recommended Project Structure
```
apps/website/src/
├── components/landing/    # one component per pageSections entry + PauseControl, Mark, SectionHead (UI-SPEC)
├── data/
│   ├── landing-content.js # ships to the browser: no facts, no budget, no compare data
│   ├── landing-budget.js  # NEW: section ids, max 9, max 2 regions, two px ceilings + date (gate/spec only)
│   ├── compare.js         # NEW (D-17)
│   ├── part11.js          # NEW (D-26)
│   ├── site-packages.js   # NEW server-only facts join (D-12); never imported by landing.js
│   └── landing-samples.md # + regions surface-policy, surface-route, surface-can, surface-sql, promise
├── pages/                 # index.astro (shell), features.astro, models.astro, packages.astro, compare.astro
└── styles/pages.css       # shared token block for the four new pages (UI-SPEC)
scripts/lib/website-landing.mjs   # NEW: the four families + planted self-checks, called from check-website-claims.mjs
```

### Pattern 1: Split without changing bytes
**What:** the shell keeps everything Astro hoists or hashes; components hold markup only.
**When to use:** plan 2 only. Components take facts as props; they declare no `<style>` and no `<script>`.
**Example (scratch project, built twice, `cmp` says IDENTICAL):**
```astro
---
// src/pages/index.astro (shell): imports, facts, and the ONE <script> stay here
import Hero from "../components/landing/Hero.astro";
const facts = { v: "0.1.0" };
---
<main id="main-content" tabindex="-1" style="position:relative;outline:none;">
  <Hero facts={facts} />
</main>
<script>
  import "../scripts/landing.js";
</script>
```
`[VERIFIED: scratch build /private/tmp/claude-502/s/093317744701/scratchpad/proj/{mono,split}]` The build also collapses whitespace between tags, so even a line break between inline siblings across a component boundary did not change a byte (`<p><span>x</span><b>y</b>tail</p>` on both sides).

### Pattern 2: A gate family in the house style
**What:** pure functions over `Map<site path, html>` plus a frozen `*_SELF_CHECK` array of `{label, input, expect}` and a `run*SelfCheck()` that returns the labels judged wrongly; the gate script runs the self-check first, prints `website-claims  [family-self-check] planted case "x" was not judged as planted (N cases)` and exits 1 on any miss. `[VERIFIED: scripts/check-website-claims.mjs:run order; scripts/lib/website-claims.mjs "CLAIMS_SELF_CHECK", "runClaimsSelfCheck"; scripts/lib/website-bundle.mjs]`

### Anti-Patterns to Avoid
- **Moving the `<script>` into a component.** Verified: the chunk becomes `Footer.astro_astro_type_script_index_0_lang.<hash>.js` and the page differs at byte 1378. Today it is `index.astro_astro_type_script_index_0_lang.1vI10g_X.js` `[VERIFIED: grep of dist-a/index.html]`.
- **A `<style>` in a landing component.** It adds a `data-astro-cid-*` attribute to every element of that component and a new inline `<style>`; there is no `<style>` in `index.astro` today `[VERIFIED: grep -c "<style" dist-a/index.html -> 0]`.
- **Importing `site-packages.js` or the budget from `landing.js`.** `landing.js:17` imports `landing-content.js` into the browser bundle.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Package facts (version, released, peer) | A second reader | `readFacts(workspaceRoot(process.cwd()))` (`index.astro:49`) | FACT-01; a missing source throws |
| Landing-sample vs compiled-twin comparison | New comparer | `compareLandingSamples` / `mirrorRegions` (`scripts/lib/landing-samples.mjs`) | Exact code-point line compare, planted cases exist |
| Name check against package roots | A name list | `landingNames`/`checkLandingNames` over `public-surface.mjs` (`scripts/lib/landing-names.mjs`) | `[api-name]`; extend its inputs, do not fork it |
| SQL for the panel | A typed SQL string | `runSqlPromise` from `src/playground/engine.js` | D-16; verified output below |
| Built-page reading | A crawler | `readBuiltPages(DIST)` and `visibleBlocks(html)` | Already used by claims, links gates |
| Packed-tarball compile | A new sandbox | `packSandbox` + `compileFencedExamples` (step 25) | One pack routine |
| Next spec id | A guessed number | `node scripts/next-id.mjs CCR` | Reads every worktree and a shared reservation file (`scripts/next-id.mjs:1-14`); I did not run it (it writes a reservation) |

**Key insight:** every new check is a pure function over data the page already renders from. A gate that re-types a count or a cell is the defect class this site's brand warns about.

## 1. Competitor matrix (D-17..D-21, LAND-05)

All URLs accessed 2026-12-06. GitHub figures come from `api.github.com/repos/<owner>/<repo>` and `/releases/latest` (run this session, unauthenticated). **D-19 still applies**: the plan re-reads these on the day it ships; this section is the starting point. A cell marked **NV** had no primary page I could read this session; it must not be published until the plan's first task reads one (or the row/tool is dropped per D-19).

### 1a. Per-tool primary evidence

| Tool | Licence / status | Version signal | Primary sources read |
|------|------------------|----------------|----------------------|
| CASL | MIT, active `[CITED: https://api.github.com/repos/stalniy/casl]` (`license: MIT`, `pushed_at 2026-12-05`) | `@casl/ability` 7.1.4 (npm, modified 2026-12-01) `[VERIFIED: npm view @casl/ability]` | README `https://github.com/stalniy/casl` ("Node.js 18+, browsers IE 11+"; packages for React, Vue, Angular, Svelte; `@casl/mongoose`, `@casl/prisma`); `https://raw.githubusercontent.com/stalniy/casl/master/packages/casl-prisma/README.md` ("returns ... `WhereInput`"; no other ORM named); `.../casl-ability/README.md` ("sophisticated support for TypeScript"; only boolean `can`/`cannot` and `ForbiddenError` shown). `casl.js.org` pages are JS-rendered and returned only a title |
| Casbin | Apache-2.0; "Apache Casbin (Incubating) ... has yet to be fully endorsed by the ASF" `[CITED: https://casbin.apache.org/docs/overview/]` (old host `casbin.org` 301-redirects here) | Go `v3.11.0` (2026-08-20), node-casbin `v5.51.1` (2026-06-25) `[CITED: api.github.com/repos/casbin/casbin, casbin/node-casbin]` | Overview: natively Go, Java, Node.js, PHP, Python, C#, C++, Rust; "roles (RBAC), attributes (ABAC), relationships (ReBAC)"; does not do authentication or user/role list management. `https://casbin.apache.org/docs/supported-models/` (ACL, RBAC, ABAC, PBAC, BLP, Biba, LBAC, OrBAC, UCON; ReBAC only as `rebac_model.conf` in examples). `https://casbin.apache.org/docs/api-overview/` (`EnforceEx` returns "the matching policy"; filtered functions retrieve policy, not data). `https://casbin.apache.org/docs/frontend/` (Casbin.js, manual and auto mode) |
| Oso | **Legacy library: Apache-2.0, archived.** `archived: true`, `pushed_at 2026-10-22T23:38:04Z`, description "Legacy Oso open source library (archived)", latest release `v0.27.1` published 2023-12-18 `[CITED: api.github.com/repos/osohq/oso]`. README: "This repository was archived by the owner on Oct 22, 2026", "It's no longer maintained, and this repository is archived and read-only", "If you're looking for where Oso went, it's Oso Cloud" `[CITED: https://github.com/osohq/oso]`. **Oso Cloud:** "a centralized authorization service built on Polar" `[CITED: https://www.osohq.com/docs]` | Library on npm `oso` 0.27.3 `[VERIFIED: npm view oso]`; the docs' 2023-12-18 notice said it would not end-of-life the library "for at least 12 months" and planned to open source "core components of the latest Oso implementation" `[CITED: web search result summarising osohq.com/docs/oss/project/changelogs/2023-12-18.html; the page itself returned 404 to fetch]`: **no evidence found that any component was open sourced** | `https://www.osohq.com/docs/develop/facts/local-authorization` ("Local Authorization supports PostgreSQL and MySQL"); `https://www.osohq.com/docs/llms.txt` (SDK changelogs: Node.js, Python, Ruby, Java, Go, .NET; "Debugging a Policy ... Logs and Explain"; "Logs and auditing"; no licence statement anywhere in the index) |
| OPA | Apache-2.0, CNCF Graduated `[CITED: api.github.com/repos/open-policy-agent/opa; https://www.openpolicyagent.org/docs/philosophy "a Cloud Native Computing Foundation Graduated project"]` | `v1.23.0` (2026-11-26) | philosophy ("sidecar, host-level daemon, or library"; Rego); `.../management-decision-logs` ("The decision logs contain events that describe policy queries"; console or remote HTTP); `.../filtering/partial-evaluation` (partial evaluation yields conditions that are then "translated into SQL"); `.../wasm` ("OPA is able to compile Rego policies into executable Wasm modules"; a JavaScript SDK for running them); Compile API selects SQL or UCAST targets through the `Accept` header, with an open MySQL `LIKE` issue (`open-policy-agent/opa#9624`) `[CITED: https://www.openpolicyagent.org/docs/rest-api via search result]` |
| Cerbos | Apache-2.0 `[CITED: api.github.com/repos/cerbos/cerbos]` | `v0.58.0` (2026-11-23); docs index shows "version 0.58.0 as current, 0.59.0-prerelease" and "doesn't make explicit stability guarantees" `[CITED: https://docs.cerbos.dev/cerbos/latest/]` | `.../api/index.html` (`CheckResources`, `PlanResources`, "query plan adapters"; SDKs Go, Java, JavaScript, .NET, Laravel, PHP, Python, Ruby, Rust); docs index (adapters for Prisma, Drizzle, Mongoose, Convex, LangChain/ChromaDB, SQLAlchemy; audit logging described under Cerbos Hub: "All requests and decisions made by the PDPs are aggregated and stored"; deployment as Kubernetes service/sidecar/daemonset, serverless, systemd) |
| SpiceDB | Apache-2.0 `[CITED: api.github.com/repos/authzed/spicedb]` | `v1.57.1` (2026-11-10) | `https://authzed.com/docs/spicedb/concepts/zanzibar` ("SpiceDB is based on Google Zanzibar"; LookupResources/LookupSubjects "return a flattened list of results"); `.../getting-started/client-libraries` (official gRPC clients: Go, Node, Python, Ruby, Java, .NET); `.../concepts/caveats` (caveats are "a name, one or more well-typed parameters, and a CEL expression returning a boolean value") |
| OpenFGA | Apache-2.0 `[CITED: api.github.com/repos/openfga/openfga]`; "owned by the Cloud Native Computing Foundation" `[CITED: https://openfga.dev/docs/fga]` (maturity stage not stated on that page) | `v1.23.0` (2026-11-20) | `https://openfga.dev/docs/fga` (SDKs for Java, .NET, JavaScript, Go, Python; "some ABAC scenarios with Contextual Tuples and Conditional Relationship Tuples"; HTTP and gRPC APIs; Helm charts); `.../interacting/relationship-queries` (ListObjects/ListUsers flat results; Expand returns "a tree of users or usersets" and "is used for debugging and to understand why a user has a particular relationship"; Check is not designed to answer "Why does user:X have relationship Y") |

### 1b. Oso, explicitly (D-19)

What is open source today: the **legacy library** (Apache-2.0), **archived 2026-10-22**, last tagged release 2023-12-18, no longer maintained per its own README. What is not: nothing in the Oso Cloud documentation index states a licence or a source repository for Oso Cloud (`llms.txt` search found none), so "Oso Cloud is closed source" is **not verified, only unsupported**; publish "no open-source licence is stated in its documentation" rather than "closed source". Oso Cloud has a self-hosting page only for "Oso for Agents" ("Run Oso for Agents on your own infrastructure with Docker Compose") `[CITED: https://www.osohq.com/docs/llms.txt]`. The 2023 plan to open source core components is on record; nothing seen shows it happened.

### 1c. Draft cells (value, then V = verified above, NV = not verified)

Rows are phrased as yes/no questions so each value is exactly `yes`, `partial` or `no` (D-17). Footnote text is one line; the source URL is the one in 1a.

| Row | Qadi | CASL | Casbin | Oso (library, archived) | OPA | Cerbos | SpiceDB | OpenFGA |
|-----|------|------|--------|-------------------------|-----|--------|---------|---------|
| Runs in your process, no network hop | yes | yes (V: library; README) | yes (V: "access control library") | yes (V as a library; archived) | partial (V: "sidecar, host-level daemon, or library"; Wasm) | no (V: PDP deployments are services) | no (NV: service by design; page not read) | partial (V: page mentions "running it as a library from a Go-based service"; exact statement to re-read) |
| Policies are typed in the host language | yes (`Authorized<P>`, builders) | yes (V: TypeScript support) | no (V: model/policy files, `syntax-for-models`) | no (NV: Polar) | no (V: Rego) | no (NV: YAML policies; page did not say) | no (NV: schema language) | no (NV: DSL) |
| Usable from services in other languages | no (TypeScript only; `@qadi/promise` is still JS) | no (NV: absence-based, README lists JS packages only) | yes (V: eight languages) | yes (V weak: libraries on PyPI, npm, RubyGems, crates, pkg.go.dev) | yes (V: service) | yes (V: nine SDKs) | yes (V: six official clients) | yes (V: five SDKs) |
| Central policy service or admin UI | no | no (NV) | no (NV) | no (library) | partial (NV: management and bundle APIs exist; no admin UI read) | partial (V: Cerbos Hub aggregates decisions; hub is hosted) | partial (NV) | partial (NV) |
| Relationship data at Zanzibar scale | no | no (NV) | no (NV) | no (NV) | no (NV) | no (NV) | yes (V: "based on Google Zanzibar") | yes (NV: Zanzibar-inspired; page did not say; scale claim needs a source) |
| Relationship (ReBAC) model | partial (`hasRelationship` leaf plus a resolver you wire) | no (NV) | partial (V: "relationships (ReBAC)"; example model only) | NV | no (NV) | NV | yes (V) | yes (V) |
| Decision trace or explanation | yes (`decide`, `explain`, `renderTrace`) | partial or no (NV: only `can`/`cannot` and `ForbiddenError` on the page read) | partial (V: `EnforceEx` returns the matching policy) | NV | partial (NV: explain exists, page not read) | NV | NV | partial (V: `Expand`; Check explains nothing) |
| Compiles to a query filter (SQL/ORM) | yes (`toPredicate`, `compileSql`, Prisma) | partial (V: Prisma `WhereInput` and Mongoose only) | no (V: absence; filtered functions return policy) | partial (NV for the library; V for Oso Cloud local filtering: PostgreSQL, MySQL) | partial (V: Compile API, SQL/UCAST targets; open MySQL issue) | yes (V: `PlanResources` + adapters) | partial (V: Lookup returns a flat list, not a filter) | partial (V: ListObjects returns a list) |
| Field-level visibility | yes (`enforceProjected`) | yes (V: README "fields") | no (NV) | NV | no (NV) | no (NV) | no (NV) | no (NV) |
| UI-side checks | yes (`@qadi/react` `Can`; `@qadi/effect-ui` is unreleased: partial) | yes (V: React, Vue, Angular, Svelte packages) | partial (V: Casbin.js) | NV | partial (V: Wasm in JavaScript) | no (NV) | no (NV) | no (NV) |
| Decision or audit log | partial (`makeDecisionLog`; `@qadi/audit` sink; not tamper-evident) | no (NV: absence) | NV | yes for Oso Cloud (V: Logs, Explain); library NV | yes (V: decision logs) | yes (V via Hub; PDP audit NV) | NV | NV |
| Open source, maintained | yes (MIT) | yes (V) | yes (V; incubating) | **no** (V: archived, "no longer maintained") | yes (V) | yes (V) | yes (V) | yes (V) |
| Stable 1.0 API | no (0.12.0) | yes (V: 7.1.4) | yes (V: 3.11.0, 5.51.1) | no (V: 0.27.x, archived) | yes (V: 1.23.0) | **no** (V: 0.58.0, "no explicit stability guarantees") | yes (V: 1.57.1) | yes (V: 1.23.0) |

Qadi's own cells, each from this repo: in-process and typed (`packages/core/package.json` `"license": "MIT"`, version `0.12.0` at line 3); trace and explanation (`spec/overview.md:154` `explain`, `renderExplanation`; `:196` `renderTrace`); field projection (`:171` `enforceProjected`); filters (`packages/predicate-sql/src/index.ts:313` `compileSql`, `packages/predicate-prisma`); `Can` (`spec/overview.md:52`); relationship model (`:122` `hasRelationship`; `apps/website/src/content/docs/docs/reference/models.md:49` "Zanzibar-style relationship stores (SpiceDB, OpenFGA) — via `RelationshipResolver`"); audit and its limit (`packages/audit/README.md:124` "Not tamper-evident (WD-07)"). `[VERIFIED: files read this session]`.

**Rows where Qadi loses (D-18/D-20 need at least two; there are six):** other languages (CASL aside, five tools are `yes`); central policy service or admin UI; relationship data at Zanzibar scale (SpiceDB, OpenFGA `yes`); the ReBAC model row (SpiceDB, OpenFGA `yes` vs Qadi `partial`); decision or audit log (OPA `yes` vs Qadi `partial`); stable 1.0 API (five tools `yes`). Qadi is **not** alone pre-1.0: Cerbos (0.58.0) and the archived Oso library (0.27.x) are too, which the stable-API footnote should say.

### 1d. Row-set advice (the planner's discretion under D-18)

- **Drop or reword "fail-closed default for an unwired data source".** No competitor documents an "unwired data source" concept, so no cell can have a primary source; D-19 says such a row is dropped. If a default-deny row is wanted, phrase it "Denies when no rule matches" and verify it per tool (all NV today).
- **Oso column.** Keep the column in the "embedded library" group as LAND-05 requires, but title it "Oso library (archived)" and add one note that the maintained product, Oso Cloud, is "a centralized authorization service" with its own cells not shown. This is the one place the data contradicts LAND-05's grouping as written. Autonomous resolution: keep LAND-05's seven names, caveat in the header and the note; do not move Oso to another group.
- **Absence-based cells** (CASL "no" for other languages, "no" for audit log, "no" for explanation; Casbin "no" for data filtering): by the absent-evidence rule these are not `[VERIFIED]`. Publish them only after the D-19 task reads the specific docs section (CASL's `rule.reason`/`relevantRuleFor` and its ability-checking docs; Casbin's policy-filter pages) or tag the row not verified and drop the cell.
- **Do not write competitor versions with a `v` prefix, a "Node N+" phrase, or "N packages"** on `/compare/`; the claims families read them as Qadi facts (see Pitfall 4).

## 2. Part 11 (D-22..D-26, LAND-07)

**Source:** eCFR, Title 21, Part 11. `https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11` (human page) and the API read this session: `https://www.ecfr.gov/api/versioner/v1/full/2026-12-03/title-21.xml?part=11` (needs `--compressed`). `titles.json` states for title 21: `up_to_date_as_of: 2026-12-03`, `latest_amended_on: 2026-12-02` `[VERIFIED: curl https://www.ecfr.gov/api/versioner/v1/titles.json]`. Part 11's own latest amendment is `88 FR 13018, Mar. 2, 2023` (cited on § 11.100) `[VERIFIED: eCFR XML CITA]`. Record "up to date as of 2026-12-03" and re-read on the ship day.

### 2a. Structure, exactly as eCFR gives it

Part: "PART 11—ELECTRONIC RECORDS; ELECTRONIC SIGNATURES". Subpart A "General Provisions" (§ 11.1 Scope, § 11.2 Implementation, § 11.3 Definitions: not controls, outside D-22). **Subpart B "Electronic Records":** § 11.10 "Controls for closed systems", § 11.30 "Controls for open systems", § 11.50 "Signature manifestations", § 11.70 "Signature/record linking". **Subpart C "Electronic Signatures":** § 11.100 "General requirements", § 11.200 "Electronic signature components and controls", § 11.300 "Controls for identification codes/passwords". There is nothing else in Subparts B and C. `[VERIFIED: parse of part11.xml, DIV6/DIV8 HEAD]` (D-22's set is complete.)

Paragraph structure, verbatim openings (so labels are not invented):

| Ref | eCFR text (opening words) |
|-----|---------------------------|
| § 11.10 intro | "Persons who use closed systems to create, modify, maintain, or transmit electronic records shall employ procedures and controls designed to ensure the authenticity, integrity, and, when appropriate, the confidentiality of electronic records, and to ensure that the signer cannot readily repudiate the signed record as not genuine. Such procedures and controls shall include the following:" |
| (a) | "Validation of systems to ensure accuracy, reliability, consistent intended performance, and the ability to discern invalid or altered records." |
| (b) | "The ability to generate accurate and complete copies of records in both human readable and electronic form suitable for inspection, review, and copying by the agency." |
| (c) | "Protection of records to enable their accurate and ready retrieval throughout the records retention period." |
| (d) | "Limiting system access to authorized individuals." |
| (e) | "Use of secure, computer-generated, time-stamped audit trails to independently record the date and time of operator entries and actions that create, modify, or delete electronic records. Record changes shall not obscure previously recorded information. ..." |
| (f) | "Use of operational system checks to enforce permitted sequencing of steps and events, as appropriate." |
| (g) | "Use of authority checks to ensure that only authorized individuals can use the system, electronically sign a record, access the operation or computer system input or output device, alter a record, or perform the operation at hand." |
| (h) | "Use of device (e.g., terminal) checks to determine, as appropriate, the validity of the source of data input or operational instruction." |
| (i) | "Determination that persons who develop, maintain, or use electronic record/electronic signature systems have the education, training, and experience to perform their assigned tasks." |
| (j) | "The establishment of, and adherence to, written policies that hold individuals accountable and responsible for actions initiated under their electronic signatures, in order to deter record and signature falsification." |
| (k) | "Use of appropriate controls over systems documentation including:" (1) distribution, access and use of documentation; (2) revision and change control procedures with an audit trail of documentation changes |
| § 11.30 | single paragraph: "procedures and controls designed to ensure the authenticity, integrity, and, as appropriate, the confidentiality of electronic records from the point of their creation to the point of their receipt ... such as document encryption and use of appropriate digital signature standards" |
| § 11.50 | (a) signed records contain (1) printed name of the signer, (2) date and time of signing, (3) the meaning (review, approval, responsibility, authorship); (b) those items subject to the same controls as records and included in any human readable form |
| § 11.70 | one paragraph: signatures "shall be linked to their respective electronic records to ensure that the signatures cannot be excised, copied, or otherwise transferred to falsify an electronic record by ordinary means" |
| § 11.100 | (a) unique to one individual, never reused or reassigned; (b) the organization verifies identity before assigning; (c) certification to the agency, with (1) signed handwritten certification and (2) additional certification or testimony on request |
| § 11.200 | (a) non-biometric: (1) at least two distinct components, (i) first signing in a continuous session uses all components, later ones at least one, (ii) otherwise all components each time, (2) used only by genuine owners, (3) administered so misuse needs collaboration of two or more individuals; (b) biometric signatures designed so they cannot be used by anyone but their owners |
| § 11.300 | (a) uniqueness of each ID code and password combination; (b) periodic check, recall or revision of issuances; (c) loss management and electronic deauthorization of lost tokens; (d) transaction safeguards against unauthorized use and detection and reporting of attempts; (e) initial and periodic testing of token and card devices |

**Finding that contradicts D-22/UI-SPEC:** eCFR gives short titles only at section level. The paragraphs (a)-(k) of § 11.10 are untitled sentences, and §§ 11.100, 11.200, 11.300 paragraphs likewise. So a row label for `§ 11.10(e)` cannot be "the regulation's own short title". Recommended: the `control` cell shows the section number and, for paragraphs, a **short editorial label written by the plan and marked as such** (e.g. "Audit trails (editorial label)") together with the regulation's opening words in a quote, and the three section-level rows show the real title. The `[part11-table]` rule must check section numbers only. `[VERIFIED: eCFR XML]`

**Second finding:** one row per § 11.100, § 11.200 and § 11.300 bundles paragraphs with opposite answers (e.g. § 11.100(c) is a certification letter to FDA, which Qadi does not touch; § 11.200(a)(1) is a two-component rule Qadi does not model). D-22 fixes the row set (17 rows), so keep 17 and let each cell name its paragraphs `(a)`, `(b)`, `(c)`. If the owner asks for finer rows at the checkpoint, the gate's "set of section numbers" check should compare section numbers, not row counts. `[ASSUMED]` that finer rows are not wanted.

### 2b. Honest mapping draft (not binding; confirm each citation in the plan)

Allowed verbs: "supports", "records", "defines a port for", "detects", "provides". Every cell that contributes names an export or id. "Does not address" rows are real rows.

| Control | Qadi supports (evidence) | You provide |
|---------|--------------------------|-------------|
| § 11.10(a) validation of systems | Qadi does not address this. The package's own tests and mutation floor describe the package, not your system | Validation of your deployment (IQ/OQ/PQ), your means to discern invalid or altered records |
| § 11.10(b) accurate and complete copies | Defines the JSON wire a row is stored as (`encodeAuditEntry`, `decodeAuditEntry`), `archiveAuditTrail`/`readAuditArchive` (BEH-QD-722), `renderTrace` for a human-readable decision | The export and inspection tooling, the human-readable and electronic copies for the agency |
| § 11.10(c) record protection and retrieval | Provides `planRetention` and `planPurge` (INV-QD-053, BEH-QD-253), which delete nothing and select a purge only for rows an archive read back from your store holds | Durable storage, backup, retrieval, your retention schedule |
| § 11.10(d) limiting access | Supports deciding access in code: `enforce`, `guard`, `addGuardedRoute` (`@qadi/http`), `<Can>` (`@qadi/react`); unwired services fail closed (BEH-QD-043) | Identity and authentication, the policies themselves, who may change them |
| § 11.10(e) audit trails | Records each decision with `subjectId`, `action`, `evaluationId` and `at` through `AuditDecisionSinkLive` (INV-QD-051, INV-QD-052, BEH-QD-249); defines `AuditTrailPort`; detects sequence gaps and duplicates (INV-QD-054). It records decisions, not operator changes to your records | Secure, independent, append-only storage, capture of the record changes themselves, retention at least as long as the records, review procedures |
| § 11.10(f) operational system checks | Supports expressing a precondition as policy (`hasActed`, `hasNotActed` over the `DecisionHistory` port; `obliged` obligations) | The workflow that sequences steps and events |
| § 11.10(g) authority checks | Supports deciding who may use the system, sign, alter or perform an operation, per action and resource (`decide`, `enforce`, `hasPermission`, `hasRole`) | Subject identity, role assignment, the list of operations and devices to guard |
| § 11.10(h) device checks | Qadi does not address this | Source and device validity checks; any device attribute you feed an attribute resolver is yours |
| § 11.10(i) education, training, experience | Qadi does not address this | Training records and qualification |
| § 11.10(j) written accountability policies | Qadi does not address this | Written policies, accountability for signatures |
| § 11.10(k) documentation controls | Qadi does not address this | Controls over your system documentation, revision and change control |
| § 11.30 open systems | Qadi does not address this. `AuditArchive.keyMaterial` is "carried, never used to sign or verify anything" (`AuditArchive.ts:97-100`) | Encryption, digital signature standards, the open-system determination |
| § 11.50 signature manifestations | Defines the `Signature` record (`signerId`, `meaning`, `signerRole`, `signedAt`; `packages/core/src/Signature.ts`), the `SIGNATURE_MEANINGS` vocabulary, and `SignatureCapturePort` (INV-QD-055) | Printed name of the signer, showing all of the items in every human-readable form, the same controls as for records |
| § 11.70 signature/record linking | Provides `SignatureLedger`, a store keyed by `(subjectId, resourceId)` (`SignatureLedger.ts` `ledgerKeyOf`); `hasSignature` reads by that key and is trust-on-presence (`Policy.ts:768-789`) | The binding that prevents a signature being excised, copied or transferred, in your store |
| § 11.100 general requirements | Qadi does not address this | Uniqueness of each signature, identity verification, the certification to the agency |
| § 11.200 signature components | Defines a port for capture and later validation (`SignatureCapturePort`; `capture` once per discharge, INV-QD-055, BEH-QD-256). It models no reauthentication and "no default ships" (BEH-QD-255) | Two distinct components, session rules, genuine-owner controls, biometric controls, the capture implementation |
| § 11.300 ID codes and passwords | Qadi does not address this | Uniqueness, aging, loss management, transaction safeguards, device testing |

Count line (derived, never typed): 17 controls, Qadi contributes to 9 (b, c, d, e, f, g, 11.50, 11.70, 11.200) and does not address 8 (a, h, i, j, k, 11.30, 11.100, 11.300). `[ASSUMED]` the planner and owner agree on (a), (f) and (h); (a) and (f) are the two closest calls.

### 2c. The three disclosures, confirmed from the repo

1. **No tamper-evidence.** `packages/audit/README.md:124-135`: "The audit trail this package produces is not cryptographically tamper-evident, and archiving it does not make it so. ... there is no per-entry hash, nothing links one entry to the next, and an attacker who can modify stored rows can renumber them and pass the check." `packages/audit/src/AuditArchive.ts:97-103`: "**Not tamper-evident** (WD-07 ...) — `keyMaterial` is carried, never used to sign or verify anything". INV-QD-054 (`spec/invariants.md:2707`): `verifySequenceIntegrity` "fails `SequenceIntegrityError` if and only if the rows' defined `sequenceNumber`s, sorted ascending, contain a gap or a duplicate". `[VERIFIED]`
2. **Timestamps from the host clock.** `packages/core/src/SinkRecordFields.ts:58`: "When evaluation started, in epoch millis, from `Clock`." Qadi never attests the clock. `[VERIFIED]`
3. **Row immutability is the store's.** `packages/audit/README.md:15-17`: "`@qadi/audit` itself opens no connection, generates no key, and assumes no schema. Every capability that needs real storage, identity or crypto is a caller-supplied port." `AuditTrailPort` is one `write(entry)` method (`apps/website/src/content/docs/docs/packages/audit/capabilities.md`, "Audit trail"). `[VERIFIED]`

`ADR-QD-016` (`spec/decisions/016-gxp-out-of-scope.md`) is the decision this package narrows; cite it only in the SUMMARY, not on the page (spec ids stay out of user prose is Phase 136's rule, but the existing page already cites invariant ids).

## 3. Landing mechanics

### 3a. What `index.astro` is today (902 lines)

`[VERIFIED: apps/website/src/pages/index.astro]` Frontmatter 1-77 (imports; `readFacts` at line 49; the package-card facts join at lines 52-76). `<head>` 80-111 (includes the blocking inline `<script is:inline>document.documentElement.classList.add("js");</script>` at 109, which only served the collapses). Body: `SiteNav` 137, section rail 159-170 (`pageSections.map`), the sticky `#compare-recap` 184-187, outer `<div>` 189, `<main>` opens 192 and closes 843, footer 846-894, outer `</div>` 896, the single `<script>import "../scripts/landing.js";</script>` 898-900.

| Block | Lines | Today | Fate (D-01, D-03) |
|-------|-------|-------|-------------------|
| Hero | 191-293 | star-pattern overlay (static), `#hero-art-mount` canvas mount 209, `#typed-code` empty `<pre>` 279 (typed by `landing.js`), `#hero-art-pause-btn` 259, `#pause-btn`/`#replay-btn` 276-277, step dots 285-288, `#cap-*` | canvas, replay, typing go; code server-rendered |
| Marquee | 301-334 | `#marquee-track` (items rendered twice), `#marquee-pause-btn` | deleted (sits between hero and `#problem`, belongs to no `pageSections` entry: leave it in the shell for plan 2, delete in the restructure commit) |
| `#problem` | 336-410 | drift demo: `floaty` 361, `driftOut` 369, `dashFlow` 384-385, `driftAlarm` | replaced |
| `#compare` | 411-467 | three-column card, `swapA`/`swapB` 427, `beamDot` 442 | replaced by `sits` |
| `#features` | 468-522 | `card-toggle` 518 (`data-more="+N more"`) | curated 6 |
| `#models` | 523-560 | `pill-toggle` 539, 550; `#model-count` count-up | curated 8 |
| `#packages` | 561-599 | `card-toggle` 595 | curated 5 |
| `#api` | 600-640 | six-call table, chips cycle | static |
| `#dag` | 641-729 | `floaty` x5 (693-709), 5 `animateMotion` dots | moves to `/models/`, static |
| `#architecture` | 730-761 | `#arch-diagram` and `#arch-trace` **empty in the server HTML** (745, 752); `landing.js:344` `buildArchDiagram` fills them | region 2 |
| `#proof` | 762-783 | `barGrow` one-shot | keep, add "why one Schema" |
| `#status` | 784-842 | `starSpin 140s infinite` (788) | static |
| Footer | 846-894 | anchors `#problem #packages #architecture #proof`, site links Blog, Compliance | renumber, add four links |

Infinite animations in today's built HTML `[VERIFIED: grep -o in dist-a/index.html]`: `starSpin 45s` x10 (the ten `SectionDivider`s, `SectionDivider.astro:15` inline), `starSpin 140s` x1, `floaty` x6, `dashFlow` x2, `driftOut`, `driftAlarm`, `swapA`, `swapB`, `beamDot` x1 each. `landing.css` has **no** `infinite` (the keyframes are there, the iteration counts are inline). **`landing.js:438` sets `animation:blink 1s step-end infinite` from JavaScript**, so it is not in `dist/index.html` at all: a `[landing-budget]` rule that scans only markup and CSS cannot see it. `getAnimations()` in a browser can (see 6a).

JS that must go or change in the one restructure commit (`landing.js`, 1,296 lines): `initTypedCode`/`startCycle`/`buildTypedCodeRows`, `initHeroArt` (1138), `initMarquee` (1075), `startFeatureCycle`/`startApiCycle`/`updateApiMode`/`initFeatureCardControl`, `startModelCount` (687), `initDagAnimations` (1025), `initPillToggles` (795), `initCardToggles` (837), `initGlossaryTooltips` (816), `initCompareRecap` (980). Its import `import { arch, codeColors, features, lines, modelCount, stepInfo } from "../data/landing-content.js"` (line 17) shows which exports reach the browser.

### 3b. The split (D-05) and how to prove byte identity

Component boundaries that keep markup balanced: `<main>` and `</main>` (lines 192, 843) and the outer `<div style="font-family:'IBM Plex Sans'...">` (189, 896) stay in the shell. The hero's own `position:relative` wrapper and grid close inside the hero block (294 comment), so `Hero.astro` is balanced; the marquee stays inline in the shell until D-09. One component per `pageSections` entry (ten today: problem, compare, features, models, packages, api, dag, architecture, proof, status) plus `Hero.astro` and `Footer.astro`; facts go in as props (`facts`, `packageRows`, `peerExceptions`, `releasedCount`, `nodeFloor`).

**Evidence that identity is achievable:** two scratch builds of the unmodified site are byte-equal (`cmp dist-a/index.html dist-b/index.html` and `diff -rq dist-a dist-b`: no output, 135 files) and equal the existing `apps/website/dist/index.html` (sha256 `dd0ce35c97077f8c5c06f2b26b41346dd40f126f4e400bdc4d222821474b6c03`, 131,057 B). The build takes 2.9 s. `[VERIFIED: astro build --outDir <scratch>]` The scratch project (frontmatter, `<!-- -->` and `{/* */}` comments, `.map`, `<>` fragments, a scoped-style `Divider` imported from the page and again from children, a hoisted `<script>`) built identically monolith vs split. Whitespace between tags is collapsed by Astro, so indentation and blank lines in new files do not matter.

**Procedure for plan 2:**
1. On the commit before the split, `cd apps/website && ./node_modules/.bin/astro build --outDir <scratch>/before` (use `--outDir` so `dist/` is untouched).
2. After the split, build to `<scratch>/after`.
3. `cmp before/index.html after/index.html` must print nothing, and `diff -rq before after` must print nothing (this also covers `_astro/` hashed names, `compliance/`, `playground/`, docs and the sitemap).
4. Record the sha256 in the SUMMARY. **Compare against a fresh build of the preceding commit, not against `dd0ce35c...`**, because plan 1 may legitimately change other files (`DESIGN.md` does not affect the build, but anything under `src/` imported by the page does).

**What can break identity (all observed or inferred from the mechanism):**
- A `<script>` in a component: observed, chunk renamed `Footer.astro_astro_type_script_index_0_lang.BQxrQoi2.js`, page differs at byte 1378.
- A `<style>` in a component (scoped hash attribute on every element, inline style tag); a `class:list`/`define:vars` addition.
- Moving `import "../styles/landing.css"` out of the shell (link order and the hashed CSS name `landing.CCi1RmNc.css` can change).
- Plan 1 editing anything `landing.js` or `index.astro` imports (`landing-content.js`, `landing.css`): the hashed chunk and CSS names in the built HTML change. Put the budget in a **new sibling module** that nothing on the page imports.
- Reordering imports does not matter; reordering sibling markup does.
- The sitemap and Pagefind outputs are deterministic here; new pages in later plans change them, which is why the identity check belongs to plan 2 alone.

### 3c. Measuring page height (D-02)

The suite never loads Google Fonts: `e2e/fixtures.ts` `stubFontHosts` fulfils `https://fonts.googleapis.com/**` with an empty stylesheet and aborts `fonts.gstatic.com` for every spec, "so the suite needs no network". So "after load and fonts settled" in the suite means **fallback fonts**. `[VERIFIED: apps/website/e2e/fixtures.ts]`

Measured 2026-12-06, macOS, Chromium (Playwright 1.65.0), `document.documentElement.scrollHeight` after `load`, `document.fonts.ready` and 1.5 s (script `/private/tmp/claude-502/s/093317744701/scratchpad/measure/height.mjs`, served from a scratch build with a local static server that I stopped afterwards):

| Condition | 1440x900 | 390x844 |
|-----------|----------|---------|
| Fonts stubbed (the suite's condition) | **8,146** | **14,139** |
| Real Google Fonts (network) | 8,257 | 14,478 |
| CONTEXT's research figures | 8,234 | 14,383 |

D-02's rule (80 %, rounded down to a multiple of 500): stubbed gives 6,516 -> **6,500** desktop and 11,311 -> **11,000** mobile; real fonts give 6,605 -> 6,500 and 11,582 -> **11,500**; the research figures give 6,500 and 11,500. **The mobile ceiling differs by 500 px depending on the condition.** Per-section heights (stubbed, desktop/mobile): hero 826/1584, problem 895/1903, compare 658/1408, features 677/1166, models 895/1238, packages 551/995, api 871/1590, dag 632/920, architecture 805/1319, proof 359/518, status 593/976, footer 276/413. (`.hero-grid` heights; sections measured with `getBoundingClientRect`.)

Recommendation (autonomous): the height spec runs in the suite's own condition (fonts stubbed), the budget module records that figure, the date, the viewport and "fonts stubbed, macOS, Chromium 1254"; the ceiling is 80 % of **that** figure. **Unknown (LOW):** ubuntu CI uses a different generic `sans-serif`/`monospace` fallback, so the same page may measure differently there. UI-SPEC's targets sum to 6,360 against 6,500 (2 % headroom) which a font change can eat. Ask plan 1 to leave at least 5 % headroom in the copy plans, or to state the CI figure after the first CI run. Self-hosted fonts would make this deterministic but belong to Phase 135. `[ASSUMED]` ubuntu's fallback differs from macOS's.

**Spec shape:** a new `apps/website/e2e/landing-budget.spec.ts` imports `landing-budget.js`, opens `/` at 1440x900 and 390x844, waits for `load`, runs `document.fonts.ready`, and asserts `scrollHeight <= ceiling`. Add it to the `chromium-editor` project's `testIgnore` regex in `playwright.config.ts` (`/(cold-start|nav|editor)\.spec\.ts$/`), or it runs twice for no reason.

## 4. Code on the page (D-15, D-16, LAND-06)

### 4a. How samples are checked today
- `apps/website/src/data/landing-samples.md` holds `typescript` fences; the lines between `// landing-sample: <name>` and `// landing-sample: end` are compared, line by line by code point, with the tokens rendered from `landing-content.js` (`mirrorRegions`, `compareLandingSamples`, `scripts/lib/landing-samples.mjs`). The fences are then compiled with the docs' fences against the **ten packed tarballs** with `paths: {}` (`scripts/check-website-doc-examples.mjs`), so only package-root exports compile. Regions today: `hero`, `roles`.
- To add a region, three edits must agree: the fence in `landing-samples.md`; the token array exported from `landing-content.js`; and the `samples` object in `check-website-doc-examples.mjs` (`const samples = { hero: heroLines, roles: rolesCode }`). A region with no entry in `samples` is `[unknown-region]`; an entry with no region is `[missing-region]`.
- ` ```tsx ` fences compile through the same path (`COMPILED_EXTENSIONS = { typescript: "ts", tsx: "tsx" }`, and the scratch tsconfig extends `tsconfig.react-base.json` for `jsx`). `[VERIFIED: scripts/lib/extract-code-fences.mjs]`
- `[api-name]`: `landingNames` reads `features[].api`, `apiRows[].call`, `featDemos`; `checkLandingNames` checks each against the union of the public packages' root surfaces and checks each `arch` scenario's last call against the hero text (`scripts/lib/landing-names.mjs`). Extension: add the new samples' tokens through the same `CALL` and `COMPONENT` regexes, and avoid adding a local identifier (`LOCAL_NAMES` admits only `handler`): write `() => Effect.succeed(draft)`, with `draft` declared in the fence prelude, instead of calling a declared `loadDraft`.

### 4b. The four snippets, compiled (all pass `tsc` against the packed tarballs)
I compiled these in `/private/tmp/claude-502/s/093317744701/scratchpad/probe/` with a tsconfig extending `tsconfig.react-base.json`, `paths: {}`, and `node_modules` pointing at the gate's existing pack sandbox (ten `0.12.0` tarballs, `.website-doc-examples/node_modules`); `tsc` printed nothing. A control file importing `nope` and `guardRoute` from `@qadi/http` produced `TS2305 ... has no exported member`, so the compile is real. `[VERIFIED: tsc run this session]`

```typescript
// surface-policy   (prelude imports: allOf, eq, hasResourceAttribute, hasRole, subjectId from "@qadi/core")
const editOwnDraft = allOf([
  hasRole("author"),
  hasResourceAttribute("authorId", eq(subjectId())),
]);

// surface-route    (prelude: Effect, HttpServerResponse from "effect/http/HttpServerResponse", permission, addGuardedRoute, `declare const draft: Resource`)
export const editDraft = addGuardedRoute(
  "PUT", "/drafts/:id", permission("draft", "edit"), editOwnDraft,
  () => Effect.succeed(draft),
)(() => Effect.succeed(HttpServerResponse.text("saved")));
```
```tsx
// surface-can
export const EditButton = () => (
  <Can policy={editOwnDraft} resource={draft}>
    <button>Edit draft</button>
  </Can>
);
```
```typescript
// surface-sql
export const where = toPredicate(editOwnDraft, { action: "edit" }).pipe(
  Effect.flatMap((predicate) => compileSql(predicate, { dialect: "postgres" })),
);
// promise
const qadi = makeQadi(EvaluationServicesNone);
const allowed = await qadi.check(makeSubject({ id: "u1", roles: ["editor"] }), hasRole("editor"));
```
(The `promise` fence uses top-level `await`; if the compile config rejects it, wrap in `export const allowed = () => qadi.check(...)`. It compiled here.)

- **Route guard API.** `addGuardedRoute<P extends Permission>(method: RouteMethod, path: PathInput, permission: P, policy: Policy, loadResource?)` is overloaded (`packages/http/src/GuardRoute.ts:113-125`); `P` is **inferred from the `permission` argument** and types the `Authorized<P>` witness handed to the handler, so no type argument is written. It returns a function of the handler giving a `Layer`; `RouteMethod` is `"*" | "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "OPTIONS"` (`UnguardedRoute.ts:53`). The `effect/http/HttpServerResponse` import is an `effect` peer subpath, which the fence compiles against. `guardApi` (`GuardApi.ts:86`) and `requiresPermission` (`RequirePermission.ts:162`) need an `HttpApi` group and endpoint schema, so they are longer; use `addGuardedRoute`. Every name above is a package-root export (`http/src/index.ts` is `export *` of `GuardRoute.ts`).
- **Width.** UI-SPEC caps lines at 42 characters; the route's second line is about 66, so it scrolls inside its focusable region. That is allowed ("the cap is a design target"); wrap the arguments one per line if it must fit.
- **`<Can>` props** `policy`, `resource?`, `fallback`, `pending`, `failure`, `children` (`packages/react/src/components.tsx:75-123`). The `@qadi/react` `Can`, not the unreleased effect-ui one.
- **Panel policy equals the preset.** `allOf([hasRole("author"), hasResourceAttribute("authorId", eq(subjectId()))])` serialises to exactly the preset's `policy` (`{"_tag":"AllOf","policies":[{"_tag":"HasRole","role":"author"},{"_tag":"HasResourceAttribute","attribute":"authorId","matcher":{"_tag":"Eq","ref":{"_tag":"SubjectIdRef"}}}],"fieldStrategy":"Intersection"}`; `JSON.stringify` equality `true`, run in Node against core's built `lib/`). `toJsonValue` is the Effect-returning encoder (`test/presets.test.ts:97` uses it). The existing tie test (`presets.test.ts:84-101`) re-types the builders by hand; do the same for this panel but also read the `surface-policy` region text from `landing-samples.md` and assert it contains the three builder lines, so the page and the test cannot drift.

### 4c. The SQL at build time (D-16)
`runSqlPromise` runs in plain Node from Astro frontmatter; `playground.astro:12` already imports `runPlayground` from the same module and `Effect` from `effect/Effect` in its frontmatter. Output for the preset, run this session via `/private/tmp/claude-502/s/093317744701/scratchpad/probe/sql.mjs` `[VERIFIED: command output]`:

```
postgres {"_tag":"Compiled","text":"\"authorId\" = $1","params":["u3"],"constant":null}
sqlite   {"_tag":"Compiled","text":"\"authorId\" = ?","params":["u3"],"constant":null}
mysql    {"_tag":"Compiled","text":"`authorId` = ?","params":["u3"],"constant":null}
```
Input shape: `{ policy: JSON.stringify(preset.policy), subject: JSON.stringify(preset.subject), action: preset.action, dialect: "postgres" }`. The role leaf folds away because the preset subject holds the role, leaving one condition with the subject's id as parameter `u3`; the panel should say the parameter is the subject's id so a reader does not think `u3` is a constant of the policy. Throw in the frontmatter unless `_tag === "Compiled"` (an unwrapped `NotCompilable` must fail the build). The vitest pin: `runSqlPromise` on the preset equals the string rendered in the built panel. `[effect-isolation]` should be unaffected because frontmatter runs only at build; confirm by running the claims gate (the playground precedent suggests it holds, unverified for the landing: I did not edit `index.astro`).

## 5. Data-derived counts (D-12, D-13, LAND-03)

`[VERIFIED: node probe/slugs.mjs over landing-content.js]`: features `features.length` = 14 (titles unique as slugs), models `modelsShipped` 16 + `modelsWiring` 12 + `modelsExcluded` 6 = 34 (`modelCount`, `landing-content.js:70`; 34 unique slugs), packages `packages.length` = 10 (`packageBase`, lines 114-125). Every model has a `modelGlossary` entry (no missing key). Counts must render from these lengths; there is no hand-typed count in `landing-content.js`, and `index.astro` renders `{modelCount}` into `#model-count` (528) that `startModelCount` counts up (deleted by D-03).

- **Curated sets by name.** Add `curatedFeatures`, `curatedModels`, `curatedPackages` as arrays of names, and one `pick(list, names, key)` that throws `[curated] "X" is not in <list>` on a missing or duplicate name (D-13). Feature titles to use exactly (note the comma): "Field-level projection", "Explainable decisions", "Query-side enforcement", "Typed witnesses", "React, hydration included", "Obligations". Model labels: "RBAC + role DAG", "ABAC", "ReBAC", "capability tokens", "field-level visibility", "ordered rule tables (RuBAC)", "separation of duty", "row-level security". Four shipped labels carry a trailing `*` (XACML parity, MLS, HBAC, NGAC); none is in the recommended eight.
- **Slug function.** One shared pure function (`lower-case, non-alphanumerics to "-", trim`), used by the `/features/` and `/models/` ids and by every landing link to them, with a build-time uniqueness assertion. **Collision found:** the slug of "RBAC + role DAG" is `rbac-role-dag`, which is also the `id` UI-SPEC gives the `/models/` roles section (`id="rbac-role-dag"`): two elements with one id. Use a different id for the section (for example `role-dag-diagram`) or let the model's `dt` link to the section. The links gate checks that a fragment exists, not that it is unique.
- **Check glyph in feature copy.** `featDemos[3]` is `→ [ u1 ✓, u2 ✗, u3 ✓ ]` (`landing-content.js:17`) and `/features/` will render every demo line, which breaks UI-SPEC's "no ✓ anywhere in this phase's new markup". Change that demo string (it contains no API name, so `[api-name]` is unaffected) or state the exception. `/compliance/` is unaffected (the glyph rule is gated there only).
- **Excluded models' "what pairs instead".** UI-SPEC says excluded entries keep a one-line pairing "where `modelGlossary` has one"; none of the six glossary entries for the excluded models says anything is paired instead (probe printed an empty list). Nothing to render.
- **Facts join (D-12).** The join is `index.astro:52-76` today: `releasedByName` map, throw on a card missing from `packages/`, throw on a duplicate, throw on a public package with no card; plus `peerExceptions` (73), `releasedCount`, `releasedNames`, `unreleasedNames`. Move it to `apps/website/src/data/site-packages.js` exporting `joinPackages(facts, cards)`; the module imports nothing from `landing.js`. Enforce "never reaches the browser" with a vitest that reads `src/scripts/landing.js` and fails if it imports `site-packages`, `website-facts` or `compare`. `/packages/` and the landing's five cards both call it; the landing filters with `pick`.
- **Where the singular/plural rule lives.** The shipped plural rule for "package(s)" is inline in the section 05 heading in `index.astro`; export one helper next to the join so `/packages/` and the landing share it. `[ASSUMED]` (I did not open that block's exact expression).

## 6. Gates (D-04, D-06, D-20, D-26)

**Wiring, no new `pnpm check` step.** `scripts/check-website-claims.mjs` already runs, in order: claims self-check, runtime self-check, `readFacts`, `[api-name]`, `[presets]`, the stated Node-floor skip, `readBuiltPages(DIST)`, `checkClaims`, the playground bundle families. Add one import (`scripts/lib/website-landing.mjs`: `LANDING_SELF_CHECK`, `runLandingSelfCheck`, `checkLanding`) and a block **after** `checkClaims` that: runs the self-check first (print `website-claims  [landing-self-check] planted case "x" was not judged as planted (N cases)`, exit 1), then runs the four families over `built.pages` plus the data modules (imported with `pathToFileURL`, as `landing-content.js` already is at the top of the script), prints one `website-claims: [family] ...` line each, exits 1 on any problem. Data-only checks that need no `dist/` (the `[compare-table]` shape of `compare.js`, the `[part11-table]` set equality) belong **before** the stated skip, with `[api-name]` and `[presets]`, so they run on every leg including where the site build is skipped. Problem lines follow the existing form `[tag] <page>: <detail>` and empty input is a failure.

**`[landing-budget]`** (reads `dist/index.html`, the CSS and JS it links, and `landing-budget.js`):
1. The built section ids and eyebrows equal `pageSections` in order, at most `maxSections` (9). Detect with the existing rail markup (`<button class="section-rail-dot" data-section="...">`, index.astro:161-168) and each section's `id`; compare the eyebrow text `NN · title` to `${n} · ${title}`.
2. `data-animated-region="<name>"` elements number at most `maxRegions` (2); each has a control with `data-pause-for="<name>"` whose `aria-controls` names the region's `id`, and that control carries `hidden` in the HTML (UI-SPEC: the script un-hides it).
3. **No `infinite` outside a marked region.** Read three places: inline `style="..."` attributes and `<style>` bodies in the HTML; every `<link rel=stylesheet>` the page references (`readBuiltPages` returns HTML only, so add a small CSS/JS reader like `readChunks` in `website-bundle.mjs`); **and the landing's own JS chunk** (the `<script type="module" src>` that carries `landing.js`), because `landing.js:438` sets `animation:blink 1s step-end infinite` from script. Simplest: delete that caret in the restructure commit so the rule reads "no `infinite` and no `repeatCount="indefinite"` in the landing's HTML, CSS and JS"; the two regions move by timers, not by CSS loops. To exempt a marked region's subtree in the HTML, strip its balanced element first using the tag scanner in `scripts/lib/website-links.mjs`.
4. No `card-toggle`, `pill-toggle`, `card-extra`, `pill-extra`, `data-more`, `data-less`, `<canvas`, `hero-art-mount`, `marquee` anywhere in the HTML, CSS or JS, and no `\+\d+ more`.
5. Planted cases (each must be judged by tag): an extra section; a missing section; a duplicate id; three regions; a region with no control; a control that is not `hidden`; `infinite` in an inline style; `infinite` in a `<style>`; `infinite` in a linked CSS; `infinite` in the JS chunk; `repeatCount="indefinite"`; a `card-toggle`; "+3 more"; a `<canvas`; a clean control page. The control page and every planted page are built in memory like `site()` in `website-claims.mjs`.
6. Pixel ceilings are **not** in the gate (a gate takes no browser): they are in the Playwright spec (3c), reading the same `landing-budget.js`.

**`[index-count]`** (every page except `/blog/`, `visibleBlocks`): literals `N features`, `N models` (optionally `access-control`/`shipped`), `All N …`, digits or words, compared with `features.length` and `modelCount` read from `landing-content.js`, and with the three index pages' own rendered counts (parse the number out of each page's lede). Package counts are already `[fact-literal]`'s (`(NUMBER) (?:public )?packages`). I scanned today's built site with that pattern: **one hit**, the landing's "34 access-control models" (`/private/tmp/.../scan-counts.mjs`), so the family adds no false positive on docs or the playground today. Planted cases: 35 models; 13 features; "All 11 packages" (caught by `[fact-literal]`, include it to prove the families do not double-report); a word count; a count on a blog page (ignored); an "All N" link whose target page shows a different N.

**`[compare-table]`** (data module plus `dist/compare/index.html`): every tool and row cell has `value` in `{yes, partial, no}`, a non-empty source URL (`https:`), and a checked date (`YYYY-MM-DD`); every `partial` and `no` carries a footnote number that exists and renders (`id="fn-N"`) and no footnote is unreferenced; the data's one date renders on the page; at least two rows have Qadi `partial` or `no` while some competitor is `yes`; the page ends with the heading "When not to use Qadi"; the group order is embedded, sidecar, Zanzibar-style; each tool name links to a docs URL. No wall-clock freshness (D-20). Planted: a cell value `maybe`; a missing source; a missing date; a `no` with no footnote; an orphan footnote; Qadi never losing; a missing "When not to use" heading; a date that does not render.

**`[part11-table]`** (data module plus `dist/compliance/index.html`): 17 rows; each has three non-empty cells (`you provide` included); the set of section numbers equals the D-22 list (`11.10(a)`..`11.10(k)`, `11.30`, `11.50`, `11.70`, `11.100`, `11.200`, `11.300`); the three D-24 strings (UI-SPEC wording) render above the table; no `✓ ✔ ☑ ✅` anywhere on the built page (`/compliance/` today contains none: its glyph spans hold `—` and digits, `compliance.astro:565`); no Allow Green token (`oklch(0.75 0.14 150)` is the landing's verdict green, `landing-content.js:227`) in the table's markup or the page's styles; the eCFR URL and the date render in the caption. The existing `[banned-phrase]` family already scans `/compliance/` for the fifteen banned words. Planted: an empty "you provide"; a missing section; an extra row; a disclosure missing; a `✓`; the green token in a style; "satisfies" is **not** in `BANNED_WORDS` (the list is the fifteen words in `website-claims.mjs:103-119`), so D-23's verb rule needs its own list in this family (satisfies, meets, ensures, complies, certifies as whole words, in the table only).

**DoD and spec bookkeeping.** `spec/process/definitions-of-done.md` rows 25, 26 and 31 (lines 49, 50, 55) change in place: row 25 gains "the landing's panel and Promise samples (`surface-*`, `promise` regions)"; row 26 gains the landing height ceilings and the new e2e specs; row 31 gains `[landing-budget]`, `[index-count]`, `[compare-table]`, `[part11-table]` and the extended `[api-name]` and `[presets]`. Revision `1.34` (line 8) becomes `1.35` with one new "Change History" entry citing the new CCR; the paragraphs under the table for those steps change with them. `check-dod-table.mjs` compares the table's commands with `pnpm check`'s expansion, which does not change, so it stays green if only descriptions change. Reserve the CCR with `node scripts/next-id.mjs CCR` (highest on disk in this worktree is CCR-QD-543, `spec/README.md:468`; the script also reads other worktrees) and add the row to `spec/README.md`.

## 7. Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest (`catalog:`) for data and Node logic; Playwright 1.65.0, Chromium only, against `astro preview` of `dist/`; the claims gate's planted self-checks |
| Config file | `apps/website/vitest.config.ts` (`include: ["test/**/*.test.ts"]`), `apps/website/playwright.config.ts` (two projects: `chromium`, `chromium-editor` with `testIgnore: /(cold-start|nav|editor)\.spec\.ts$/`) |
| Quick run command | `cd apps/website && pnpm test` (vitest) |
| Full suite command | `pnpm website` (step 26: check, vitest, build, e2e), then `pnpm spec:website-claims`, `pnpm spec:website-links`, `pnpm spec:website-examples` |

### Phase Requirements -> Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| LAND-01 | `h1` states the outcome; "Get started" -> `/docs/`, "Open the playground" -> `/playground/`; install line; `h1` is the unfaded LCP element; hero code fully server-rendered | Playwright + claims | `cd apps/website && pnpm exec playwright test e2e/landing.spec.ts --project=chromium` (after `pnpm build`) | Wave 0: `e2e/landing.spec.ts` |
| LAND-01 | no canvas, no typing, no replay in the built page | claims | `pnpm spec:website-claims` (`[landing-budget]` rule 4) | Wave 0: `scripts/lib/website-landing.mjs` |
| LAND-02 | four problem statements in order, each with its link target present (`#surfaces`, `/playground/`, `/features/#field-level-projection`, `#surfaces`); predecessor panel links the blog post | Playwright + links gate | `pnpm exec playwright test e2e/landing.spec.ts`; `pnpm spec:website-links` | Wave 0 |
| LAND-03 | `/features/`, `/models/`, `/packages/` list all 14 / 34 / 10; counts equal array lengths; landing curated 6 / 8 / 5 with derived "All N"; no toggles, no "+N more"; a curated name missing from the full list throws | vitest + claims | `cd apps/website && pnpm test` (curated `pick`, slug uniqueness, `site-packages` join); `pnpm spec:website-claims` (`[index-count]`, `[landing-budget]`) | Wave 0: `test/curated.test.ts`, `test/site-packages.test.ts` |
| LAND-03 | page length within the ceilings at 1440x900 and 390x844 | Playwright | `pnpm exec playwright test e2e/landing-budget.spec.ts --project=chromium` | Wave 0 |
| LAND-04 | Promise callout present with "No Effect knowledge needed", states `effect@{range}` from facts, `promise` region compiles and equals tokens | doc-examples gate + vitest | `pnpm spec:website-examples` | region added to `landing-samples.md` (Wave 0) |
| LAND-05 | every cell `yes/partial/no` with source and date; footnotes render; Qadi loses at least two rows; ends with "When not to use Qadi"; no banned word; 320px no sideways scroll | claims + Playwright | `pnpm spec:website-claims` (`[compare-table]`); `pnpm exec playwright test e2e/compare.spec.ts` | Wave 0: `src/data/compare.js`, `e2e/compare.spec.ts` |
| LAND-06 | panel policy `toJsonValue` equals preset `author-edits-own-draft`; the rendered fragment equals `runSqlPromise`'s text and params; the four regions compile against the tarballs; `[api-name]` covers their names | vitest + doc-examples gate | `cd apps/website && pnpm test`; `pnpm spec:website-examples`; `pnpm spec:website-claims` | extend `test/presets.test.ts` or add `test/surfaces.test.ts` (Wave 0) |
| LAND-07 | 17 rows, three non-empty cells, section-number set equals D-22, three disclosures above the table, no glyph, no verdict green, no `--danger`; stacked card layout at 320px; owner approval recorded | claims + Playwright + checkpoint | `pnpm spec:website-claims` (`[part11-table]`); `pnpm exec playwright test e2e/compliance.spec.ts`; `checkpoint:human-verify` | Wave 0: `src/data/part11.js`, `e2e/compliance.spec.ts` |
| D-03 | at most two infinite or long-running animations on the landing; both paused under `prefers-reduced-motion`; pause control name changes and has no `aria-pressed` | Playwright | `page.emulateMedia({ reducedMotion: "reduce" })` then `document.getAnimations().filter(a => a.effect?.getComputedTiming().iterations === Infinity)` | Wave 0: `e2e/landing-motion.spec.ts` |
| D-05 | split is byte-identical | manual procedure in the plan | `astro build --outDir` before and after, `cmp`, `diff -rq` | not a repo test |

### Sampling Rate
- **Per task commit:** `cd apps/website && pnpm test`, plus `pnpm spec:website-examples` when a region changed.
- **Per wave merge:** `pnpm website`, `pnpm spec:website-links`, `pnpm spec:website-claims`.
- **Phase gate:** `pnpm check:pr` exit 0 (not run by me) plus a separate mutation run with `--ignorePatterns /.claude` (D-06), before any requirement is marked.

### Wave 0 Gaps
- [ ] `apps/website/src/data/landing-budget.js` (sibling module, nothing on the page imports it)
- [ ] `scripts/lib/website-landing.mjs` with the four families and `LANDING_SELF_CHECK`
- [ ] `apps/website/e2e/landing-budget.spec.ts`, `landing-motion.spec.ts`, `compare.spec.ts`, `compliance.spec.ts` (add the first two and the landing spec to `testIgnore` in `playwright.config.ts`)
- [ ] `apps/website/test/` additions: panel-to-preset tie, SQL pin, curated `pick`, slug uniqueness, `site-packages` join, "landing.js imports no server module"
- [ ] regions `surface-policy`, `surface-route`, `surface-can`, `surface-sql`, `promise` in `landing-samples.md` and in `check-website-doc-examples.mjs`'s `samples`

## Common Pitfalls

### Pitfall 1: Measuring the ceiling under one font condition and enforcing it under another
**What goes wrong:** budget from a networked run, spec under stubbed fonts (or CI's fallback font): the spec fails or passes by accident. **Why:** `stubFontHosts` blocks Google Fonts for every spec. **Avoid:** record the figure from the suite's own condition; leave 5 % headroom. **Warning sign:** a ceiling that is a round number only in one condition (mobile 11,000 vs 11,500).

### Pitfall 2: `index.astro` identity broken by a hoisted asset
Moving `<script>`, adding `<style>`, or editing `landing-content.js`/`landing.css` in plan 1 changes hashed names that appear in the HTML. See 3b.

### Pitfall 3: The banned-phrase family scans `/compare/` and `/compliance/` whole-sentence
`BANNED_WORDS` has `certified`, `certify`, `certifies`, `certifying`, `validated`, `compliant`, `guarantee*`. UI-SPEC "when not to use" item 6 ("You need a certified compliance product") contains `certified`, and the allow-list admits only a sentence that **negates** the claim (`check-website-claims.mjs` `NEGATED_SENTENCES`, "An entry is added only for such a sentence"). Reword ("You need a product that holds a certification"). Keep the regulation's own words `certify` (§ 11.100(b)-(c)) out of the cells; paraphrase.

### Pitfall 4: Competitor literals are read as Qadi facts
`FAMILIES` in `website-claims.mjs` matches, on every non-blog page: `v0.58.0` or `version 0.58.0` or `Qadi 0.58.0` (version family; `v0.58` alone is read against Qadi's minor), `Node 18+` and `Node.js 22 or later` (floor family), `N packages`, `N gates`, `N pending changes`. A footnote saying "Cerbos v0.58.0" or "CASL needs Node 18+" **fails the gate**. Write "Cerbos 0.58.0" (no prefix; the plain form passes the planted control `release 0.11.0 changed the default`) and avoid Node floors. This interaction is verified from the regexes, not by building a page.

### Pitfall 5: Absence is not evidence
Several matrix cells say "no" because a README did not mention something (CASL explanation, audit log, other languages; Casbin data filtering). Under this project's own provenance rule these are unverified; D-19 drops a cell without a primary source.

### Pitfall 6: A pause control that exists in the markup but not in the gate's reading
UI-SPEC makes the control `hidden` until the script runs. `[landing-budget]` must read `hidden` as present, not as absent.

### Pitfall 7: New specs run twice
`playwright.config.ts` runs every spec in `chromium` and `chromium-editor`; only `cold-start`, `nav`, `editor` are excluded. A landing spec does not edit fields.

### Pitfall 8: Architecture diagram is JS-only
`#arch-diagram` and `#arch-trace` are empty in the server HTML (`index.astro:745,752`) and `[api-name]`'s arch check reads the data, not the HTML. UI-SPEC's "no-JS: every section's content and meaning are in the server HTML" is false for section 07 as shipped. Server-render scenario 1's diagram and trace (the data is `arch[0]`), or amend the no-JS sentence.

### Pitfall 9: Duplicate ids and the links gate
`[links]` checks that a fragment exists, not that it is unique. See `rbac-role-dag` in section 5.

### Pitfall 10: Section heights do not add up to the page height
The ten sections (6,936) plus the hero grid (826) plus the footer (276) are 8,038 of the 8,146 stubbed desktop total. The other 108 px are the nav and the marquee band, which I did not measure `[ASSUMED]`. A per-section budget in the copy plans must add the hero's padding, the nav and the footer, or it will overshoot the ceiling by about 110 px (desktop). The ceiling is on `scrollHeight` of the document, so the spec measures that, never a sum.

## Contradictions with CONTEXT / UI-SPEC (the planner must resolve)

1. **D-22 "the regulation's own short title"** does not exist for § 11.10(a)-(k) or the paragraphs of §§ 11.100/11.200/11.300 (2a). Use section numbers from eCFR and marked editorial labels.
2. **D-02 "fonts settled"** is ambiguous under the suite (3c): two conditions give different mobile ceilings (11,000 vs 11,500).
3. **LAND-05 / D-17 puts Oso in "embedded library"**, but the library is archived (2026-10-22) and Oso's maintained product is a service (1b).
4. **D-18 row "fail-closed default for an unwired data source"** cannot be sourced for any competitor (1d).
5. **D-04's `[landing-budget]` reading of "the page's markup or its CSS"** misses an `infinite` animation set by `landing.js:438` (3a, 6).
6. **UI-SPEC "no-JS: everything in server HTML"** is false for section 07 (Pitfall 8).
7. **UI-SPEC `/models/` anchor `rbac-role-dag`** duplicates the model entry's slug (section 5).
8. **UI-SPEC "no ✓ in new markup"** meets `featDemos[3]` containing `✓ ✗` (section 5).
9. **UI-SPEC "excluded entries keep a one-line pairing"**: the glossary has none (section 5).
10. **UI-SPEC when-not-to-use #6 wording** trips the banned-phrase gate (Pitfall 3).
11. **UI-SPEC lines "42 characters"** for the route snippet: the shortest compiling `addGuardedRoute` call is about 66 characters wide (4b); allowed by its own "design target" note.

## Security Domain

`[VERIFIED: .planning/config.json:9-12]` `"nyquist_validation": true`, `"security_enforcement": true`, `"security_asvs_level": 1`, `"security_block_on": "high"`.

| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V5 Input validation | no (no form, no query handling; the playground is untouched) | not applicable |
| V10 Malicious code / V14 Config | yes (supply chain) | no new dependency; competitor and eCFR URLs are static links |
| V12 Files/resources | yes (external links) | `rel="noopener noreferrer"` on any `target="_blank"` link to a competitor |
| V6 Cryptography, V2/V3 Auth, V4 Access | no | none in this phase |

| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| SQL shown on the page is computed from a static preset | Tampering | build-time `runSql`, throw unless `Compiled`; parameters displayed separately, never interpolated (SQL-injection warning in OPA's own Compile API history, `open-policy-agent/opa#9624`, is the reason to show the engine's output verbatim) |
| False compliance claim | Repudiation | `[banned-phrase]`, `[part11-table]`, owner checkpoint |
| Stale competitor claim | Information disclosure (misleading) | dated cells, D-19 re-verification, issues link |

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node | build, gates | yes | v26.13.0 (CI also runs 22.12.0) | none needed |
| astro build offline | step 26 | yes | 7.3.5, 2.9 s | none needed |
| Playwright Chromium | height, motion specs | yes | chromium 1243/1248/1254 cached | `pnpm exec playwright install chromium` (`apps/website/scripts/e2e.mjs` does it) |
| Network to Google Fonts | optional measurement | yes here | | the suite stubs it |
| eCFR API | Part 11 re-check | yes | `up_to_date_as_of 2026-12-03` | the human page |
| Pack sandbox tarballs | doc-examples compile | yes | ten `0.12.0` tarballs at `.website-doc-examples/` | the gate repacks |

**Missing dependencies with no fallback:** none.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Ubuntu CI's generic fallback fonts produce a different page height than macOS | 3c | The ceiling passes locally and fails on CI (or the reverse) |
| A2 | `[effect-isolation]` stays green with `runSql` in the landing's frontmatter | 4c | The claims gate fails after plan 3; fix by checking the chunk graph |
| A3 | The owner wants 17 rows, not one row per paragraph | 2a | Rework of `part11.js` and the gate's row count |
| A4 | (a) validation and (f) sequencing are correctly "does not address" / "supports" | 2b | Owner changes a row at the checkpoint |
| A5 | Oso Cloud has no stated open-source licence (documentation silent) | 1b | Wrong "no licence stated" wording; publish only what the page says |
| A7 | The plural rule for "package(s)" sits inline in the section heading | 5 | The shared helper has to be written rather than moved |
| A8 | Competitor cells marked NV in 1c can be filled from primary pages by the D-19 task | 1c | Rows or cells dropped, page ships thinner |

## Open Questions (RESOLVED)

1. **Oso column wording** (1d). Keep "Oso library (archived)" plus a note, or drop Oso from the table? LAND-05 names it; I recommend keep and caveat. — RESOLVED: kept with the caveat, CONTEXT D-17a.
2. **Height ceiling condition** (3c). Stubbed fonts, recorded; the CI figure appears only after a CI run. — RESOLVED: measured under the suite's stubbed-font condition and recorded, CONTEXT D-02a.
3. **Server-rendering section 07** (Pitfall 8). Recommend yes: scenario 1's diagram and trace in the HTML, JS only swaps scenarios. — RESOLVED: yes, CONTEXT D-03b.
4. **Does the owner want paragraph-level Part 11 rows?** Settle at the checkpoint (A3). — RESOLVED for planning: rows split per paragraph wherever answers differ (CONTEXT D-22a); the granularity is shown to the owner at plan 11's blocking checkpoint (D-27), who may ask for finer rows.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| Oso as an embedded library | Oso Cloud, a centralized service; library archived | notice 2023-12-18, archived 2026-10-22 | The "embedded library" group has two live members, CASL and Casbin |
| OPA SQL via third-party translators | Compile API with SQL and UCAST targets | present in v1.x | OPA's query-filter cell is `partial`, not `no` |
| casbin.org | casbin.apache.org, "Apache Casbin (Incubating)" | seen 2026-12-06 | Link the new host |

## Sources

### Primary (HIGH confidence)
- eCFR API `https://www.ecfr.gov/api/versioner/v1/titles.json` and `/full/2026-12-03/title-21.xml?part=11`; human page `https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11` (not fetched, same data).
- GitHub REST API for `stalniy/casl`, `casbin/casbin`, `casbin/node-casbin`, `osohq/oso`, `open-policy-agent/opa`, `cerbos/cerbos`, `authzed/spicedb`, `openfga/openfga` (license, archived, pushed_at, latest release), 2026-12-06.
- npm registry: `@casl/ability`, `@casl/prisma`, `casbin`, `oso`.
- This repository: files cited inline; scratch builds and probes under `/private/tmp/claude-502/s/093317744701/scratchpad/` (`dist-a`, `dist-b`, `proj/`, `probe/`, `measure/`, `ecfr/`).

### Secondary (MEDIUM confidence)
- Documentation pages fetched 2026-12-06 and summarised by the fetch tool: `casbin.apache.org` (overview, supported-models, syntax-for-models, api-overview, frontend), `openpolicyagent.org` (philosophy, management-decision-logs, filtering/partial-evaluation, wasm), `docs.cerbos.dev` (index, api), `authzed.com/docs/spicedb` (zanzibar, client-libraries, caveats), `openfga.dev` (fga, relationship-queries), `osohq.com/docs` (index, `llms.txt`, local-authorization), `github.com/stalniy/casl` and its package READMEs.

### Tertiary (LOW confidence)
- Web-search summaries for: Oso's 2023-12-18 deprecation wording (the page 404s on fetch), OPA Compile API SQL targets and the MySQL issue, Oso Cloud SDK languages and list filtering.

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH, nothing new is installed.
- Architecture and split mechanics: HIGH, built and compared this session.
- Competitor matrix: MEDIUM, about 55 of about 100 cells verified; the rest NV by design.
- Part 11 text and structure: HIGH; the mapping draft is MEDIUM until the owner reads it.
- Pitfalls: HIGH where marked from regexes and files; the CI font delta is LOW.

**Research date:** 2026-12-06
**Valid until:** competitor cells 7 days (D-19 re-check on the ship day); repo mechanics until `index.astro` or the gate libs change.

## Project Constraints (from CLAUDE.md)

`CLAUDE.md` imports `AGENTS.md` (read). Those that bind this phase: no `packages/*/src` change (out of bounds anyway); the v1.16-owned files stay untouched (`AGENTS.md`, `CONTRIBUTING.md`, `scripts/check-house-style.mjs`, `scripts/check-package-install.mjs`, docs pages `devtools.md`, `reference/upgrading.md`, `concepts/decision-lifecycle.md`, `packages/audit/capabilities.md`); `no-node-builtin-import` applies to `packages/*/src` only, not to `apps/website` or `scripts/`; spec fences: ` ```typescript ` compiles, ` ```ts ` does not (§12); gates are `pnpm check` only (§15), so no new workflow step; a placeholder id (`ADR-QD-NEXT`, `CCR-QD-NEXT`) in shipped source is refused, reserve numbers with `scripts/next-id.mjs`; a phase decision id `D-NN` in a test title or comment under `packages/*`, examples and `features/` is refused by `[no-planning-id]` (this does not reach `apps/website` or `scripts/`, but keep `D-` ids out of anything shipped); memory rules: no `Record<string, unknown>` widening, closed unions, breaking changes acceptable, no release, ask once when blocked, in autonomous mode decide, never edit a RED regression expectation without approval.
