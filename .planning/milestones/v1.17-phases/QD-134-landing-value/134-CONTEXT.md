# Phase 134: Landing value - Context

**Gathered:** 2026-12-06
**Status:** Ready for planning
**Mode:** smart discuss, decided autonomously on 2026-12-06 (owner rule: in `/gsd-autonomous`, grey areas are decided, not asked, picking the most complete clean option). One human checkpoint stays: the owner approves the Part 11 table (LAND-07, D-27).

<domain>
## Phase Boundary

A developer who lands on qadi.dev learns from the hero what problem Qadi removes. The landing shows a curated set of what
ships, with "All N" links to new index pages (`/features/`, `/models/`, `/packages/`) and no "+N more" collapse. The
Promise path and `@qadi/effect-ui` are visible on the page. A "one policy, three surfaces" panel shows one policy guarding
a route, gating `<Can>` and compiling to SQL. A new `/compare/` page compares Qadi honestly with CASL, Casbin, Oso, OPA,
Cerbos, SpiceDB and OpenFGA. The Compliance page gains a Part 11 "control → Qadi supports / you provide" table that the
owner approves before it ships. Requirements: LAND-01 to LAND-07.

The plan order is required by the roadmap:
1. Plan 1 decides the section list, the page-length budget and the animated-region budget, before any copy.
2. Plan 2 is the mechanical, no-behaviour-change split of `index.astro`.
3. Then the copy and the new routes.

Phase 135 verifies the budgets at every viewport (SUX-01..03). It also owns the header, fonts, wordmark, favicon and og:image.

Out of bounds: the v1.16-owned files (`AGENTS.md`, `CONTRIBUTING.md`, `scripts/check-house-style.mjs`,
`scripts/check-package-install.mjs`, and the docs pages `devtools.md`, `reference/upgrading.md`,
`concepts/decision-lifecycle.md`, `packages/audit/capabilities.md`). Also out: any `packages/*` change, any `.changeset/`
change, and any release. A page may link to an owned docs page; it never edits one.

</domain>

<decisions>
## Implementation Decisions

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

### Amendments after research (2026-12-06, decided autonomously)
Each resolves a point where 134-RESEARCH.md's evidence contradicted a decision above or the UI-SPEC; the UI-SPEC is read
as amended by these.
- **D-02a Measuring condition:** the budget is measured under the website suite's own condition (Google Fonts stubbed by `e2e/fixtures.ts`), and that condition is recorded beside the figures. D-02's rule applied to the stubbed figures gives 6,500 px desktop and 11,000 px mobile; the UI-SPEC's per-section targets (6,360 and 10,650) already sit under both. The ceilings are never raised.
- **D-02b Ceilings rebased: never longer than today (owner decision, 2026-12-06):** after the restructure the landing measured 7,691 / 13,636 px (fonts stubbed), already shorter than the original 8,146 / 14,139 px, but over D-02's 80% ceilings (6,500 / 11,000), and safe CSS tightening only reached about 7,420 / 12,791. The owner chose: apply the safe tightening (line clamps, tighter code and api rows), then derive each ceiling from the trimmed measurement plus about 3% (still as data, by a rule in `landing-budget.js`, never hand-typed), switch the guard and the height spec on, and record that the 80% target was not met. This supersedes D-02a's 6,500 / 11,000 figures and its "never raised" clause for this one rebase; from here the rebased ceilings are never raised.
- **D-03a No stray infinite animation:** the typing caret's JS-set `animation: blink … infinite` (`landing.js`) is deleted with the typing animation, and `[landing-budget]` scans the landing's JS chunks as well as its markup and CSS for `infinite` outside the two regions.
- **D-03b Section 07 renders on the server:** the architecture diagram and trace are rendered into the server HTML (their first state), so the page is complete without scripts as the UI-SPEC says; the script only animates the region.
- **D-12a Unique ids:** the `/models/` roles-DAG section takes an id no model slug uses (not `rbac-role-dag`), and an e2e asserts every id on each new page is unique.
- **D-12b No check glyph on the index pages:** the feature demo lines that carry ✓/✗ (`landing-content.js` `featDemos`) are rewritten as words (allowed, denied) in the data, so `/features/` and the landing render no check glyph.
- **D-12c No pairing line for excluded models:** the UI-SPEC's "excluded models keep a one-line pairing" is dropped; no glossary entry has one and none is invented.
- **D-17a Oso column:** the column is titled "Oso library (archived)", stays in the embedded-library group as LAND-05 lists it, and carries a note: archived 2026-10-22 and no longer maintained per its README; the maintained Oso Cloud is a centralized service; its licence is "not stated" (never "closed source").
- **D-18a Sourceable rows only:** the "fail-closed default for an unwired data source" row is dropped, because no competitor documents the concept, so no cell could carry a source. Literals on `/compare/` are written so the claims `FAMILIES` cannot read them as Qadi facts (e.g. "Cerbos 0.58.0", no Node floors, no bare "N packages").
- **D-21a "When not to use" wording:** item 6 is reworded so it passes `[banned-phrase]` (no "certified compliance product" wording, not even negated).
- **D-06a Who gathers the closing evidence (after plan check):** D-06's closing evidence (`pnpm check:pr` exit 0 plus the separate mutation run) is gathered by the orchestrator's phase regression gate after the code review, as in Phases 132 and 133, not by a plan task; requirements are marked only after it, by the orchestrator, and LAND-07 also only after the owner's recorded approval (D-27).
- **D-09a Per-task commits inside the restructure (after plan check):** the restructure plan commits each task as usual; the "one commit" of D-09 is satisfied by its intent, because the `[landing-budget]` guard and the height spec are switched on only in the restructure plan's final task, so the landing is never judged half-old and half-new under the guard. This keeps the work recoverable if an executor stops mid-plan.
- **D-23a Two more plain verbs (after plan check):** besides "supports", "records" and "defines a port for", cells may use "detects" (gap detection, INV-QD-054) and "provides" (only in "provides no …" disclosures); the forbidden verbs stay forbidden. The owner checkpoint (D-27) lists the allowed and forbidden verb sets beside the table.
- **D-22a Row granularity and labels:** eCFR titles only sections, so paragraph rows (§ 11.10(a)–(k) and the paragraphs of §§ 11.100, 11.200, 11.300) carry a short editorial label marked as editorial, never presented as the regulation's title; §§ 11.100, 11.200 and 11.300 are split into one row per paragraph wherever the paragraphs have different answers.

### Claude's Discretion
- Exact copy for the hero, section 01, the index pages, `/compare/` and the Part 11 cells, within PRODUCT.md's voice, the banned-phrase family and the decisions above.
- Which 6 features and 8 models are curated (D-13).
- The route-guard API in the panel (D-15), whichever compiles shortest from a package root.
- Component and file names under `src/components/landing/` and the server-only facts helper. Section ids, as long as `pageSections` stays the one source.
- How `[landing-budget]` detects an `infinite` animation outside a marked region (markup and CSS), provided a planted case proves it.
- The final `/compare/` row set within D-18's axes, after the verification pass.
- Splitting the copy work across plans, within the required order: budget → split → content, with the Part 11 plan last (D-27).

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `apps/website/src/data/landing-content.js`: `featureBase`/`featDemos` (14), `modelsShipped`/`modelsWiring`/`modelsExcluded` (34) and `modelGlossary`, `packageBase` (10), `apiRows`, `pageSections`, `proofBars(facts)`, `lines`, `rolesCode` and `arch`. It ships to the browser through `landing.js`, so it never imports facts.
- `apps/website/src/data/landing-samples.md` with `scripts/lib/landing-samples.mjs`. `check-website-doc-examples.mjs` compiles the `hero` and `roles` regions against the packed tarballs and compares each with its tokens. New regions plug in here.
- `scripts/lib/landing-names.mjs` (`[api-name]` against `scripts/lib/public-surface.mjs`), `scripts/lib/website-claims.mjs` (`BANNED_WORDS`, `[fact-literal]` families, planted self-check list) and `scripts/check-website-claims.mjs` (`NEGATED_SENTENCES` allow-list, `CLAIM_FLOOR`).
- `scripts/lib/website-facts.mjs`: `readFacts` (version, packages with `released`, `nodeFloor`, `effectPeer`, `gateCount`, `coverage`, `pendingChanges`) and `formatNodeFloor`.
- `apps/website/src/playground/engine.js`: `runSql`/`runSqlPromise`, `runPlayground`. Already run in Node by the claims gate and by the playground's build-time render.
- `apps/website/src/data/playground-presets.json`: `author-edits-own-draft` (Allow; `HasRole author` plus `HasResourceAttribute authorId = SubjectIdRef`) is the SQL-compilable preset.
- `apps/website/src/pages/compliance.astro`: the standalone-page shell, `SiteNav`, sections 01–04, `cap-list`, `inv-table` (INV-QD-051..055) and `mutationFloor` from config.
- Root exports confirmed: `Can`/`Cannot` (`@qadi/react`, `@qadi/effect-ui`), `toPredicate` (`@qadi/core`), `compileSql` (`@qadi/predicate-sql`), `addGuardedRoute`/`guardApi`/`requiresPermission` (`@qadi/http`), `makeQadi` (`@qadi/promise`).
- `apps/website/e2e/` (Playwright against `astro preview`, run by `pnpm website`) and `apps/website/test/` (vitest): the homes of the height spec and the panel/preset tie test.
- Blog `introducing-qadi.md` already tells the one-Schema story (line 30), which D-11 links.

### Established Patterns
- Gates use the house skeleton: `[family]` prefixes, planted self-checks run on every invocation, empty input fails, offline, no wall-clock or registry input.
- Facts enter pages only through Astro frontmatter. A count renders from its source or a gate compares it to its source.
- Standalone pages (compliance, playground) use `HeadFonts` + `SiteNav` + DESIGN.md tokens, with no UI framework.
- DESIGN.md: Two-Accent Rule (green and red only as verdicts), angles not circles, "never design a badge, seal, or checkmark that implies certified or compliant".
- Every behaviour change to a gate amends its DoD row in place, with one Revision bump, one history line and one CCR.

### Integration Points
- `apps/website/src/pages/index.astro` (902 lines): hero lines ~190–300, marquee ~296–335, sections `#problem` … `#status`, the footer, and the inline `.js` class script for the collapses.
- `apps/website/src/scripts/landing.js` (1,296 lines): `startCycle`/`initTypedCode`, `initHeroArt`, `initMarquee`, `startFeatureCycle`, `startApiCycle`, `startModelCount`, `initDagAnimations`, `initPillToggles`/`initCardToggles`, `initCompareRecap`, `initSectionRail` and `initFooterAnchors`.
- `apps/website/src/components/SiteNav.astro`: unchanged in this phase. Nav entries for the new pages are deferred to 135.
- `apps/website/DESIGN.md` and `PRODUCT.md`: the marquee, the rotating watermark and the hero lines change with D-07.
- `spec/process/definitions-of-done.md` rows 25, 26 and 31, and `spec/README.md` (CCR).

</code_context>

<specifics>
## Specific Ideas

- "Depth on pages, one screen per topic on the landing": the owner's 2026-12-05 decision that the landing links to index pages instead of collapsing lists applies to features, models and packages, and by the same logic to the comparison and the Part 11 table.
- The panel's policy and the hero's policy are both playground presets, so every policy the landing shows is one a visitor can open and run.
- Competitor cells and Part 11 citations are evidence-first: a cell or a section number without a recorded primary source does not ship.

</specifics>

<deferred>
## Deferred Ideas

- Header/nav entries for `/compare/`, `/features/`, `/models/` and `/packages/`: Phase 135 (SUX-05 owns the header). In this phase they are reached from the landing and the footer.
- Links from `/compare/` to the migration guides (from hand-rolled checks, CASL, OPA): Phase 136 (LEARN-04), once those guides exist.
- The landing link to the devtools showcase: Phase 137 (DEVX-02).
- Cedar and Permit.io on `/compare/`: not in LAND-05's list; a later addition with its own verification pass.
- An automated freshness check for competitor cells (a scheduled job outside `pnpm check`).
- A new blog post on the predecessor story; the existing post is linked instead.

</deferred>
