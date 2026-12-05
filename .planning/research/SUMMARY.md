# Project Research Summary

**Project:** Qadi website, milestone v1.17 "Website: Value and Truth"
**Domain:** Marketing and docs site for a pre-1.0 TypeScript authorization library (Astro 7.3.5, Starlight 0.42.10, pnpm monorepo, merge gate `pnpm check`)
**Researched:** 2026-12-05
**Confidence:** MEDIUM-HIGH. HIGH for stack, architecture and repo-derived pitfalls (read from the worktree, several measured). MEDIUM for features (competitor claims, one page each). Playground runtime behaviour and the Starlight banner key are unexercised.

**Fixed owner decisions (not re-litigated):** docs-vs-npm is solved by a "docs track main" banner plus doc fences compiled against packed tarballs. A live in-browser playground is in scope. Phases start at 129. The docs-content phase goes last, after v1.16 (branch `devtools`, QD-120..128) merges.

## Executive Summary

v1.17 is a truth pass and a value pass on a site whose brand is "measured, not asserted". The site hard-types facts that have already drifted: "24 checks" (29 expanded steps), "all nine packages" (ten; `@qadi/effect-ui` is missing), "Node 20+" (floor is `>=22.12.0`), "No Effect required" (`effect` is a required peer of `@qadi/promise`), "provably agree" (property-tested, not proven), and a quickstart that uses `declare const loadDocument` and cannot run. The research converges on one rule: a fact has one reader, and the site either renders from it or a gate compares built output against it. A `readFacts` module (version, package set, Node floor, gate count) feeds the templates. A scan of built `dist/` HTML catches numbers that live in prose. Gates precede copy, so the hero rewrite and the new sections are checked as they land.

The value work follows what the best library sites do (Effect, Zod, tRPC): an outcome-led hero in the reader's terms ("access rules in three places that disagree" becomes one policy for route, UI and SQL), an install pill, a "Get started" primary CTA, and a runnable quickstart with Effect and Promise tabs. The substitute for logos, which do not exist and must not be faked, is derived measured evidence. The two real differentiators are a live in-browser playground (JSON policy and subject, decision, trace, presets, URL-hash share, running the real `@qadi/core` build) and a Part 11 "Qadi provides / you provide" table with no certification wording. The playground edits JSON through core's own codec, not TypeScript. That avoids an in-browser compiler and `eval`, and it shows the product's one-schema differentiator. Measured cost is about 68 KB gzip for core and effect on the playground path. Lean CodeMirror would add 113 KB, so a textarea baseline is the cheap start.

The main risks are the gates ending up red or lying, and merge collisions with v1.16. The risks are: hero edits deleting the string anchors `check-publish-status.mjs` reads, DoD, `package.json` and README edits colliding with v1.16 (the DoD change-history is one long line both branches prepend), a tarball gate that passes while npm is behind (`@qadi/core` is 0.12.0 on npm, `@qadi/effect-ui` is a 404), the playground disagreeing with what npm ships, and a compliance table that reads as a compliance claim. Mitigations: new files over edits to v1.16-touched files, all shared-file edits in the last plan of their phase, markers instead of prose anchors, a banner that states the gap honestly, and an owner read of the compliance table before it ships.

## Reconciled Disagreements

Each item gives my recommendation. Items 1 and 5 need owner confirmation.

### 1. New gates: append rows 30-31, or fold into steps 25-27?

ARCHITECTURE appends `spec:website-links` and `spec:website-claims` as rows 30-31. PITFALLS folds the checks into existing steps (links and API-names into step 26, counts into step 27, tarballs into step 25), so `check` and the DoD row count do not change. AGENTS.md §15 requires the DoD table and `check` to change together either way, and the gate already enforces it.

**Recommendation: write them as separate scripts and append them as rows 30-31 (ARCHITECTURE), with the wiring confined to the last plan of phase 130.**
- Folding makes step 26 do three jobs (build, link scan, claim scan). A red step then names none of them. Step 26 is also runtime-scoped (skips below Astro's Node floor), which every folded check would inherit by accident. `check-publish-status.mjs` (step 27) is deliberately offline and reads literals, so putting a `dist/` scan in it is the wrong coupling.
- Separate scripts keep the house skeleton (named checks, `[check-name]` prefixes, empty-input failure, planted-bad-input self-check) and can run alone (`pnpm spec:website-links`).
- Conflict risk is real but bounded: one `check` line, two table rows, one README count word and the history line. Contain it. Build and test the scripts first as standalone commands. Do the `check`, DoD, README and history edit as the final plan of phase 130, right after `git fetch` and a dry-run merge of `devtools`. If v1.16 has already appended rows, take the next numbers and re-run `node scripts/check-dod-table.mjs`. Never insert mid-chain.
- Fallback if the owner wants zero conflict surface: fold, but as a call from `check-website-build.mjs` into the same two script modules after its build. The scripts stay separate and no row is added. Record this as the decided alternative.
- Whichever route: ids come from `scripts/next-id.mjs`, never hand-picked.

### 2. Tarball fences: own pack, or reuse gate 14's tarballs?

STACK and ARCHITECTURE: extract a shared lib and pack again. PITFALLS: read `.package-check/` from gate 14.

**Recommendation: one shared lib (`scripts/lib/pack-sandbox.mjs`; ARCHITECTURE's name, STACK's contents), and the fences gate packs into its own sandbox. Do not read gate 14's.**
- Gate 14 `rmSync`s `.package-check` at the end (line about 1681). Reuse would be an ordering contract between two steps, and `pnpm spec:website-examples` run alone would find nothing.
- Gate 14 is edited by v1.16 (a `sourceFromStream` probe, commit `5b75b424`). Do not edit it in phases 129-133. Adopt the shared lib in gate 14 in the docs-content phase, after the merge, so a duplicated pack routine does not live forever. The plan that creates `pack-sandbox.mjs` must say it is a temporary second copy.
- Cost: pack time roughly doubles because each `pnpm pack` runs `prepack`, which runs the build. It is incremental `tsc -b` after gate 14, so likely tens of seconds. Measure it in phase 131 and add a git-HEAD freshness stamp inside the lib only if it hurts.
- One sandbox location (`.website-doc-examples/`), git-ignored.
- PITFALLS' deeper point is accepted: a tarball of main is not npm, and the banner discloses this. Add two cheap supports. First, a one-off manual `npm i @qadi/core@0.12.0 effect` compile of the Getting Started fences in phase 131, to size the gap. Second, the quickstart avoids unreleased API, and `@qadi/effect-ui` pages say "not yet on npm" with no copy-paste install line that 404s. A committed released-baseline compile per fence is deferred. Revisit it only if the one-off shows a large gap.
- Resolution: `resolution: "installed"` in `compileFencedExamples` (default stays `"src"`, so the spec checker is untouched), no `paths`, `moduleResolution: Bundler`. Link `@types/node`, `react`, `react-dom` in the sandbox. `refuseRawDecisionReads` stays unchanged; extend its import pattern to `@qadi/promise` if a fence imports it. If a v1.16-owned page (devtools.md) fails against `lib/*.d.ts`, defer the switch to phase 134 rather than leaving the gate red or opting fences out.

### 3. Banner source: package version plus changeset count, or per-page `availableIn`?

STACK: core `package.json` version plus the count of pending `.changeset/*.md`, injected by Starlight `routeMiddleware`. PITFALLS: required per-page `availableIn` frontmatter plus a committed release baseline, because a blanket banner is false on some pages.

**Recommendation: STACK's global banner, plus an optional (not required) per-page marker for wholly unreleased pages.**
- The owner decided on a "docs track main" banner. A global banner is true by construction ("these docs follow `main`; npm has X; N changes are pending"). It carries the number that makes it honest: `packages/core/package.json` version (the fixed group, which gate 27 already trusts) and the `.changeset/*.md` count (136 today). `0` means docs equal the release. No registry call, because the merge gate takes no live input.
- A required `availableIn` on about 40 pages means touching every page, including v1.16-owned ones, and adds a second hand-maintained version literal. Do not require it. Add an optional `unreleased: true` flag on pages that are entirely unreleased (`effect-ui`, the 0.13 upgrade notes), rendering a stronger inline note. This captures PITFALLS' point at the cost of a handful of pages.
- Do not use `git describe --tags` (shallow CI checkouts have no tags). Commit SHA falls back to `GITHUB_SHA`, `CF_PAGES_COMMIT_SHA` or `VERCEL_GIT_COMMIT_SHA` when there is no `.git`.
- Mechanism: `routeMiddleware` setting `starlightRoute.entry.data.banner` (STACK), with ARCHITECTURE's `components.Banner` override as the fallback. Neither is exercised on Starlight 0.42.10, so the first plan of phase 131 verifies the working one. Use one rendering path for the landing footer too. Fix the "Upgrading to 0.11" sidebar label (the page has 0.13 sections) only in phase 134, because it is a v1.16-touched line.

### 4. What "gate count" means

**Recommendation: the expanded step count (29 today, 31 after the new rows).**
- It is what the DoD table rows, the README ("all twenty-nine gates") and `check-dod-table.mjs` check 4 already use. It is the only definition a gate already enforces. The 19 top-level `&&` parts are not a thing anything checks.
- Compute it with `expandCheck`, extracted from `check-dod-table.mjs` into `scripts/lib/merge-gate.mjs` (ARCHITECTURE). If the extraction is unwelcome, count the DoD table rows (gate 11 already guarantees rows equal steps).
- Word it as "N merge gates (the steps `pnpm check` runs)". The landing's `24 / 24` goes away, and any quoted count renders from facts.

### 5. Full visibility of features, models, packages versus page length (FLAG FOR OWNER)

The review wants everything visible (the "+N more" hides 11 of 14 features, 12 of 16 models, 6 of 9 packages) and a shorter page (8,234 px desktop, 14,383 px mobile).

**Recommendation: dedicated index pages with counts derived from the `landing-content.js` arrays (`/features`, `/models`, a packages index). The landing keeps a curated set plus a derived "All N features" link.**
- Inlining everything recreates the page-length finding. Keeping "+N" recreates the visibility finding. Making N a link resolves both.
- The same answer fits the comparison and the Part 11 table: depth on pages (`/compare/`, Compliance, `/playground/`), a one-screen summary plus a link per topic on the landing.
- **Owner confirmation needed before phase 133:** it adds three or four routes and changes the landing's information architecture. Decide the landing section list and a section and animated-region budget in the first plan of phase 133, before any copy. The landing has six auto-animated regions today. Target two, each with a pause control.

### Smaller conflicts, settled

- **Playground editor.** STACK measured lean CodeMirror (113 KB gzip). FEATURES says a textarea is enough for v1. PITFALLS says custom editors trap Tab and have weak screen-reader semantics. Ship labelled `<textarea>`s with a Run button, Ctrl+Enter, `aria-live` errors and the decoder's JSON path. CodeMirror is a post-v1 enhancement, only if the Tab trap is solved. This keeps the route near 70 KB gzip against a 200 KB budget.
- **Worker versus main thread.** PITFALLS wants a Web Worker with a terminate timeout. STACK uses a lazy dynamic import. Do the lazy dynamic import on its own route, cap input (about 20 KB), and decode only through core's `fromJson` (which routes through `untrustedDecoder`). Add the worker only if the phase's first plan shows a pathological policy can freeze the page. Test a 50,000-level nesting and a multi-megabyte string: each must give an error row, not a hang or a `RangeError`.
- **Playground state in the URL.** FEATURES wants share links. PITFALLS flags `#policy=` as XSS-shaped. Share by preset id plus subject JSON, or decode any fragment through the same guarded path and fall back to the default. Render all output as text nodes, never `innerHTML`, and ship no `unsafe-eval`.
- **Preset source of truth.** ARCHITECTURE: `playground-presets.json` with `expect`. PITFALLS: one TypeScript builder per example, serialised to JSON. Do ARCHITECTURE's version now (JSON with `expect`, evaluated in Node by the claims gate). Add PITFALLS' stronger form (a compiled builder fence whose `toJson` equals the preset) for presets that also appear in docs, as a should-have in phase 132.
- **Phrase gate.** Only PITFALLS has it. Adopt it inside `check-website-claims.mjs`: fail on `compliant|certified|validated|compliance-ready|provably|guarantee|bulletproof|battle-tested` outside an allow-list of exact negated sentences.

## Key Findings

### Recommended Stack (STACK.md)

No framework integration, no Astro or Starlight bump (latest are 7.4.14 and 0.43.2; a bump would hide the 0.42 to 0.43 change inside this milestone), no registry call in the build, no new dependency for fences.

**Core technologies:**
- `@qadi/core` (`workspace:*`) and `effect` (`catalog:`, 4.2.0): the real evaluator in the browser (`fromJson`, `decodeAuthSubject`, `decide`, `foldTrace`/`renderTrace`). It bundles for `platform=browser` with no `node:*` imports (verified). Set `resolve.dedupe: ["effect"]` so Vite resolves one copy.
- Vanilla TypeScript island, dynamic `import()` on `/playground` only: about 204 KB minified and 68 KB gzip for core and effect on the playground path. Budget at or under 200 KB gzip, lazy. Never load effect from a CDN or importmap.
- `scripts/lib/pack-sandbox.mjs`: gate 14's pack, extract and link blocks (about lines 288-315 and 376-407) as one shared lib.
- `apps/website/src/data/release.ts` plus `routeMiddleware`: version, changeset count, commit SHA, read at build with `node:fs` (legal in `apps/website`; the §6 ban is `packages/*/src` only).
- `linkinator` 8.1.0: crawls `dist/` for broken links and fragments. Never pass `--skip '^https?://'`: that also skips the local server's own URL and scans zero links with exit 0. Use the negative-lookahead skip, parse the JSON, and fail below a link floor. Not `starlight-links-validator` (docs Markdown only, errors on links to custom pages) and not `lychee` in the gate.
- `astro-og-canvas` 0.13.3 with `@fontsource` Marcellus, IBM Plex Sans and IBM Plex Sans Arabic: build-time 1200x630 per page. The loaded family name includes its weight ("IBM Plex Sans Arabic SemiBold"), and the Latin family must come first in the stack.
- Arabic wordmark: `<span lang="ar" dir="rtl" class="ar">` with `letter-spacing: 0` and IBM Plex Sans Arabic 500, added to the two Google Fonts URLs. A fourth face breaks DESIGN.md's "three faces, three fixed jobs", so record the exception or use an inline SVG path with `role="img"`.

### Expected Features (FEATURES.md)

**Must have (table stakes):**
- Outcome-led hero with install and "Get started" as the primary CTA, and the reader's problem as section 01.
- Runnable quickstart (Effect and Promise tabs, a printed result, a Deny path), compiled against tarballs.
- Requirements stated (Node `>=22.12`, `effect@^4` also for Promise users).
- Full inventory of features, models and packages through index pages with derived counts, with `@qadi/effect-ui` and the Promise path visible.
- Ordered Concepts sidebar (explicit `slug:` list, not alphabetical autogenerate).
- Wider comparison by architecture category (tri-state matrix, footnotes, date stamp, "choose X when", rows where Qadi loses) and "when not to use".
- Honest status: the banner, pre-1.0, no logos or testimonials.
- Gates before copy: derived counts, API-name check, built-site link check.
- Guides (error handling, multi-tenancy, performance/caching, persisting policies, testing, migration, FAQ) and an example walkthrough from `examples/nextjs-newsroom`, excerpted from the real files at build time (last phase).
- Spec ids (`ADR-QD-`, `INV-QD-`, `BEH-QD-`) out of docs prose (about 90 lines cite them inline).

**Should have (differentiators):**
- Live in-browser playground v1: JSON policy, subject, resource, decision, trace, `renderExplanation`, 4-6 presets, URL share, version label, "evaluates main" disclosure. The two landing `arch` traces become presets 1-2 and stop being hand-typed.
- "One policy, three surfaces" (route guard, `<Can>`, SQL `WHERE`) as a static, derived panel.
- Part 11 control table (provides / you provide), with owner review before it ships.
- Measured evidence strip, derived at build.
- Competitor cells verified on the day they ship.

**Defer (v1.17.x and later):**
- Playground assertions table and `diffTraces` view, reverse-query and SQL tabs, port-fixture editor, visual graph trace.
- `llms.txt` (cheap, optional), versioned docs (at 1.0), CodeMirror.
- Anti-features, never: a playground that executes TypeScript, a second simplified evaluator, accounts or server-side runs, benchmark numbers without command, hardware and date, "compliant/validated/certified" wording, an unqualified "only Effect-native", pricing or "book a demo" CTAs, an AI policy generator.

### Architecture Approach (ARCHITECTURE.md)

One idea: a fact has one reader, and the site renders from it or a gate compares against it. Two mechanisms: render from `readFacts` where a template owns the number (landing, banner, footer, packages table), and scan built `dist/` HTML where prose owns the number (docs, compliance; blog excluded as dated history). Facts enter through `index.astro` frontmatter only, never through `landing-content.js`, which is bundled into the browser by `landing.js`.

**Major components:**
1. `scripts/lib/website-facts.mjs`: `readFacts(root)` returns `{ version, nodeFloor, packages[], gateCount }`, pure `node:fs`. Shared by Astro frontmatter and the gates.
2. `scripts/lib/merge-gate.mjs` and `scripts/lib/public-surface.mjs`: `expandCheck` and `surfaceOf`, lifted verbatim from `check-dod-table.mjs` and `check-api-surface.mjs` (behaviour identical; run both gates to prove it). The API-name check reuses the gate-13 surface scan and never keeps a second list.
3. `scripts/check-website-links.mjs`: internal hrefs and src resolve, every `#fragment` exists as an id, every docs page is reachable from the sidebar (orphan check). Fails on an empty `dist/`. Skips by runtime the way gate 26 does (extract the floor test; do not write a third parser, ADR-QD-059).
4. `scripts/check-website-claims.mjs`: API-NAME, COUNT (scan `dist/` for `Node \d+`, `(nine|ten|\d+) packages`, `\d+ gates`, version literals), PRESETS (decode and evaluate each preset), plus the phrase gate.
5. `scripts/lib/pack-sandbox.mjs` and `compileFencedExamples({ resolution })`: tarball fences.
6. The banner via `routeData.ts` (or a `components.Banner` override), `playground.astro`, `playground/engine.ts` (the only module importing `@qadi/core`; a pure function of `(policyText, subjectText)` so the claims gate can call it in Node), `playground-presets.json`.
7. `index.astro` split into `components/landing/*.astro`, one per `pageSections` entry, as a mechanical no-behaviour-change first plan of the landing phase.

`check-publish-status.mjs` shrinks, it does not duplicate. Once `index.astro` renders the version from facts there is no literal for gate 27 to check, so drop `index.astro` from its list and its `--fix` rewrite and amend DoD row 27, in the same plan.

### Critical Pitfalls (PITFALLS.md)

1. **Hero rewrite deletes `check-publish-status.mjs`'s prose anchors** (`class="mono hero-in d5"` through `>merge gate<`) and fails step 27 late in a long run. Replace the anchors with explicit markers or render the version from facts before touching copy, and run the gate on every landing commit.
2. **Derived counts that are not derivable.** Only what the repo states can be derived: package count, version, gate count, Node floor, thresholds. The achieved mutation score (92%) has no committed source, because Stryker reports are gitignored. Cite the enforced threshold or a dated, labelled measurement, and have the facts module throw on a missing source (an empty derivation is a failure, not zero).
3. **New gates colliding with v1.16** (DoD change-history line, `package.json`, README count). Contain with last-plan-of-phase wiring and `node scripts/check-dod-table.mjs` after every `scripts/` or `package.json` edit (see Reconciled item 1).
4. **Tarball green, npm behind.** `@qadi/core` is 0.12.0 on npm, `@qadi/effect-ui` is a 404, and docs already describe 0.13 (wire version 3). The banner discloses this. The quickstart must not use unreleased API.
5. **The playground disagrees with production or runs hostile input.** Version skew (main evaluates a deny rule whose condition cannot be established differently from 0.12.0), a full deny trace shown where `@qadi/http` withholds it, faked resolvers that hide the fail-closed default, and hand-rolled decoding that reopens INV-QD-305. Call the public evaluator with no logic of its own, label the trace as the developer view, include an "unwired resolver" toggle that shows deny, decode only through core, execute no code, and pin a Node-versus-browser decision equality test.
6. **Two milestones editing the same files.** Docs-content last, `git fetch && git diff main...origin/devtools --name-only` at each phase start, treat `STATE.md` and `ROADMAP.md` conflicts as append-only, take ids from `scripts/next-id.mjs`.
7. **The compliance table reads as a claim.** Use "supports" and "records", never an empty "you provide" cell, no check glyphs or green (Allow Green is meaning-locked to verdicts), regulation section numbers exact and re-checked against eCFR, and every "provides" cell cites an invariant. `INV-QD-054` detects sequence gaps and duplicates, which is not tamper-evidence, so imply no hash chain.

## Truth Catches Carried Forward

| Claim | Reality | Fix and gate |
|-------|---------|--------------|
| "24 / 24" checks (`landing-content.js` `bars`) | 29 expanded steps | Render from `gateCount`; COUNT scan |
| "all nine packages" (hero badge, "Where it stands", PRODUCT.md) | Ten; `@qadi/effect-ui` missing from `packageBase` | Set from facts, both-direction check against `landing-content.js` entries |
| "Node.js 20+" | Floor is `>=22.12.0` | Render from `engines.node`; state the workspace floor, never Astro's floor or the CI matrix legs |
| "No Effect required" | `effect` is a required peer of `@qadi/promise` | Reword to "no Effect knowledge needed"; state the peer in requirements and the FAQ |
| "provably agree" (`toPredicate` card) | Property-tested, not proven | Reword; banned-word phrase gate |
| Quickstart with `declare const loadDocument` | Cannot run | Real runnable quickstart, executed and not only compiled (run in Node against the tarball, assert the printed decision) |
| `check-publish-status.mjs` literal hero anchors | A hero rewrite breaks it | Markers or facts-rendered version in phase 129, before the hero is touched |
| `apps/website/PRODUCT.md` / `DESIGN.md` | Stale: Starlight "0.41.7" (installed 0.42.10), "nine packages", "39 pages", "no live in-browser evaluator exists yet", "three faces" | Edit in the same commit as each behaviour change; do not restate dependency versions in prose; include PRODUCT.md in the facts check |
| `92% mutation` | No committed source | Cite the threshold from `stryker*.mjs` or a dated measurement |
| "the only Effect-native authorization library" | Absence is unverifiable | "Built for Effect" unless a search proves "only" |
| Sidebar "Upgrading to 0.11" | Page has 0.13 sections | Unversioned label, in phase 134 |
| og:image / favicon with baked numbers or a circular star | Unreachable copy of a derived fact; breaks Angles-Not-Circles | Wordmark and tagline only, absolute URL from `site`, `twitter:card=summary_large_image`, SVG favicon plus 180px apple-touch |

## Implications for Roadmap

Six phases, numbered 129-134. Order: facts before gates (gates read facts), gates before content (content is checked as written), banner/tarball and playground independent of each other (new or non-v1.16 files, so they run now), landing after gates and playground, and every edit to a v1.16-touched file in the last phase.

### Phase 129: Facts foundation and truth corrections
**Rationale:** Every later phase reads a fact, so the single reader comes first. The visible change is only corrected numbers, so it ships safely alone. The hero-anchor trap (Pitfall 1) must be defused before any copy moves.
**Delivers:** `merge-gate.mjs`, `public-surface.mjs` and `website-facts.mjs`; `index.astro` hero badge, "Where it stands", packages set and `bars` rendered from facts; `@qadi/effect-ui` added and the Node floor corrected; `index.astro` removed from `check-publish-status.mjs` and `--fix`, and DoD row 27 text amended, in the same plan; PRODUCT.md and DESIGN.md stale claims corrected.
**Addresses:** derived counts, status honesty, truth catches 1-3 and 8.
**Avoids:** Pitfalls 1, 2, 25; hard-typed counts; `node:*` in the client bundle.
**Close first:** the deploy root question.

### Phase 130: Built-site gates (links, claims)
**Rationale:** Gates precede copy. Both need `dist/`, so they come after step 26 anyway.
**Delivers:** `check-website-links.mjs` and `check-website-claims.mjs` (API-NAME, COUNT, phrase gate; PRESETS reports "no presets file, skipped" until phase 132, stated and not silent); fixes to what they find on the current site; last plan: rows 30-31 appended to `check`, DoD, README count word and history line (Reconciled item 1).
**Uses:** `linkinator` 8.1.0 (zero-link false-pass guard and link floor), `readFacts`, `public-surface`.
**Avoids:** Pitfalls 3, 11 (phrase gate), 17, 18. External links are not gated.

### Phase 131: Docs vs npm (banner and tarball fences)
**Rationale:** Resolves the milestone's headline goal before the quickstart and hero point at anything. Independent of 132.
**Delivers:** the global banner (with the `unreleased` flag on unreleased pages); `pack-sandbox.mjs`, `resolution: "installed"`, `check-website-doc-examples.mjs` switched; the one-off 0.12.0 scratch compile that sizes the gap; fences fixed on pages v1.16 does not touch.
**Uses:** Starlight `routeMiddleware`. A knowingly temporary second pack copy, stated in the plan.
**Avoids:** Pitfalls 4, 5, 16; gate 14 edits.
**Flags:** verify the banner key on 0.42.10; expect new type errors from compiling against `lib/*.d.ts`.

### Phase 132: Playground
**Rationale:** The headline differentiator, on its own route, so it ships independent of the landing. It needs the browser-bundle spike first, because a failed spike changes the fallback (a pre-computed scenario viewer from the real evaluator).
**Delivers:** website deps (`@qadi/core`, `effect`) and a `prebuild`/`predev` workspace build; `engine.ts`, `playground-presets.json` with `expect`, `playground.astro`, nav link; PRESETS check goes live; recorded chunk size; PRODUCT.md updated (it says no evaluator exists).
**Uses:** `fromJson`, `decodeAuthSubject`, `decide`, `renderTrace`; labelled textareas; the lazy `/playground` island.
**Avoids:** Pitfalls 6, 7, 12, 13, 14, 15.
**Flags:** spike first: bundle and cold start, whether `fromJson` plus `decide` plus the subject layer yields a renderable trace, and whether `@qadi/devtools`' headless `makeSimulationSession` imports without React.

### Phase 133: Landing value and UX
**Rationale:** Depends on the gates (129-130) and the playground link (132); touches no v1.16 files. The first plan decides the section list and budget (Reconciled item 5), because adding sections and cutting length in separate plans is how the page gets worse.
**Delivers:** mechanical split of `index.astro` into `components/landing/*`; outcome-led hero with server-rendered headline, sample and CTA; reader's problem as 01 with renumbered watermarks, `SiteNav` and scroll-spy ids; `/features`, `/models` and packages index pages with derived counts; Promise path and `@qadi/effect-ui` visible; wider comparison and "when not to use"; Part 11 table on Compliance (owner review); scroll-spy overlap, hero code wrap, header, fonts, favicon, og:image, Arabic wordmark; reduced-motion CSS.
**Avoids:** Pitfalls 9, 10, 11, 20-24, 26.
**Note:** if the roadmapper judges this too large, split value (hero, sections, comparison, compliance) from UX polish (fonts, wordmark, favicon, og, motion), which pushes docs content to 135.

### Phase 134: Docs content (LAST, after v1.16 merges into `website`)
**Rationale:** Owner decision. It holds every v1.16-touched file edit so there is one conflict-resolution point.
**Delivers:** merge `devtools` first and re-run `pnpm check`; ordered Concepts sidebar (explicit `slug:`); "Upgrading" label fix; quickstart (Effect and Promise tabs) and example walkthrough from `examples/nextjs-newsroom` excerpted from the real files; the seven guides; spec ids moved out of prose; wrong-example fixes (devtools fences included); the tarball switch if deferred from 131; gate 14 adopts `pack-sandbox.mjs`; gate count and DoD history recomputed; final orphan pass.
**Avoids:** Pitfalls 8, 19.

### Research Flags

Needs deeper research or a spike during planning:
- **Phase 129:** deploy root (no `vercel.json` or `netlify.toml` in the repo). If the host builds with root `apps/website` only, `readFacts` cannot read `packages/*`. Fallback is a committed `facts.generated.json` written by the same function and compared to a fresh read by the claims gate.
- **Phase 131:** Starlight 0.42.10 banner key (`banner` through `routeMiddleware` versus `components.Banner`); the 0.12.0 scratch compile; pack time.
- **Phase 132:** bundle and cold-start spike; Vite resolving `@qadi/core` to built `lib/` (the `exports` map points `import` at `./lib/index.js` and Vite ignores the `bun` condition, so a fresh clone needs `pnpm build` before `dev`; a dev-only alias to `src` would show unshipped behaviour, so prefer the `prebuild`/`predev` build); a public untrusted-decode seam confirmed for policy JSON; Vite `server.fs.allow` reaching `examples/` if excerpts use `?raw`.
- **Phase 133:** competitor facts (CASL, Casbin, Cedar, OPA, Cerbos, Oso, SpiceDB, OpenFGA) re-verified the day the comparison ships, Oso's open-source status in particular; owner read of the Part 11 table; section and animated-region budget.

Standard patterns (skip research-phase):
- **Phase 130** (house gate skeleton; the COUNT pattern table needs tuning on the real `dist/`, false positives such as "the first nine"), **Phase 134** (content plus conflict resolution), and the polish items inside **Phase 133**.

## Open Questions

1. **Deploy root.** Which host and build root? Needed before phase 129 relies on `readFacts` at build time.
2. **Starlight `Banner` on 0.42.10.** `routeMiddleware` banner data or `components.Banner`: unexercised.
3. **Vite and `@qadi/core`.** Does it resolve `lib/` as expected under `astro check` and `dev`, and does a fresh clone need the workspace build first? The worktree has no `node_modules`, so this was not run.
4. **Pack time.** How much does a second `pnpm pack` pass add to `pnpm check`, and is a freshness stamp needed?
5. **Owner decisions still open:** index pages versus page length (item 5); fold versus append for gates (item 1); Arabic font (Plex Sans Arabic versus Noto Naskh) and whether a fourth face is an accepted DESIGN.md exception; who reads and approves the Part 11 table.
6. **v1.16 overlap list.** The full diff of `devtools` was not read; re-run `git diff main...origin/devtools --name-only` at the start of each phase.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Versions checked against npm on 2026-12-05. Bundle sizes, linkinator behaviour (including the zero-link false pass) and the Arabic OG render were measured. Not exercised: the Starlight banner on 0.42.10, Vite resolving `lib/`, a browser run of the playground. |
| Features | MEDIUM | Qadi capability claims are HIGH (read from `index.ts` and the docs tree). Competitor patterns are MEDIUM (one page each; CASL, Casbin and Cedar are LOW). Every competitor cell needs re-verification when published. |
| Architecture | HIGH | Read from the worktree (gate scripts, `astro.config.mjs`, `landing-content.js`, exports maps). The v1.16 collision list is MEDIUM (inferred from commits, not a full diff). |
| Pitfalls | HIGH for repo-tied items, MEDIUM for playground and Astro behaviour | Playground bundle, worker handling and WCAG criterion numbers were not measured or re-read from W3C. |

**Overall confidence:** MEDIUM-HIGH. The truth work is well-grounded. The playground and the banner are the two places a spike can change the plan, and both have a stated fallback.

### Gaps to Address

- Browser behaviour of the Arabic wordmark per engine: not observed. Check Chromium, Firefox and Safari in phase 133.
- Achieved mutation score has no committed source: cite the threshold or a dated measurement.
- A published-baseline compile of docs fences is deferred. Revisit if the one-off 0.12.0 compile shows a large gap.
- Part 11 section titles were written from memory: re-check against eCFR before the table ships.
- Whether `pnpm check`'s total time stays acceptable after two new gates and a second pack.

## Sources

### Primary (HIGH)
- Worktree reads: `apps/website/astro.config.mjs`, `src/data/landing-content.js`, `src/pages/index.astro`, `compliance.astro`, `SiteNav.astro`, `HeadFonts.astro`, `src/scripts/landing.js`, `apps/website/PRODUCT.md` and `DESIGN.md`; `scripts/check-package-install.mjs`, `check-website-doc-examples.mjs`, `check-website-build.mjs`, `check-publish-status.mjs`, `check-dod-table.mjs`, `check-api-surface.mjs`, `scripts/lib/extract-code-fences.mjs`, `scripts/next-id.mjs`; `spec/process/definitions-of-done.md`; root and `packages/core` `package.json`; `packages/core/src/index.ts`; `AGENTS.md` §6, §7a, §11, §12, §15, §16; `.planning/PROJECT.md` (v1.17).
- npm registry, 2026-12-05: `@qadi/core` 0.12.0, `@qadi/effect-ui` 404, astro 7.4.14, Starlight 0.43.2, astro-og-canvas 0.13.3, linkinator 8.1.0, the CodeMirror packages, `@fontsource` 5.3.0.
- Local measurements: esbuild browser bundles of core and effect 4.2.0, linkinator broken-link, fragment and false-pass behaviour, astro-og-canvas Arabic render.
- Context7 `/withastro/starlight`: `routeMiddleware`, `defineRouteMiddleware`, overrides reference.

### Secondary (MEDIUM)
- Fetched 2026-12-05: effect.website, trpc.io, zod.dev, orm.drizzle.team, openfga.dev, cerbos.dev, osohq.com, permit.io, the TanStack Query comparison, Prisma "Why Prisma", the OPA, Cerbos and OpenFGA playgrounds.
- `git diff main...devtools --name-only` snapshot for the v1.16 overlap.

### Tertiary (LOW)
- CASL, Casbin, Cedar and Oso current status (search snippets or memory). WCAG criterion numbers cited from memory.

---
*Research completed: 2026-12-05*
*Ready for roadmap: yes*
