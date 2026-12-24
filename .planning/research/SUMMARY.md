<!-- Merged: the website branch (milestone v1.17) and main (milestone v1.16, shipped and archived) each wrote this file for their own milestone; both are kept below. -->

# Milestone v1.17 (website) — SUMMARY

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


---

# Milestone v1.16 (devtools enhancement, shipped) — SUMMARY

# Project Research Summary

**Project:** Qadi, milestone v1.16 Devtools Enhancement (phases 120-128)
**Domain:** Developer tooling (dock island, CLI, MCP server) for an Effect v4-native authorization library
**Researched:** 2026-12-04
**Confidence:** HIGH on integration points and stack (read from source and the installed `effect@4.2.0`); MEDIUM on three open design calls (redaction carrier, replay source, island package home) and on browser/SSE platform behaviour.

## Executive Summary

v1.16 does not add an evaluator. It makes records self-describing (decision, trace and span ids, `name#hash` policy ref, an erased list, a dropped count), makes the dock model public and the dock an island in a shadow root, and gives a second shell (`@qadi/cli`: `tail`, `explain`, `devtools <url>`, `mcp <url>`) the same headless model. Comparable tools (OPA, Cerbos, OpenFGA, SpiceDB, Access Analyzer, Redux/TanStack devtools) confirm the feature set. Qadi can beat them on production-evidence replay combined with a new-access diff, because it already records the explanation tree with each decision. Everything the renderer, virtualization, SSE, CLI and MCP need already ships in the installed `effect@4.2.0` (`effect/ui` with `kit`, `effect/cli`, `effect/ai/McpServer`, `FetchHttpClient`, `effect/encoding/Sse`). The only new dependencies are `@axe-core/playwright` (dev) and, for the CLI only, `@effect/platform-node`.

The recommended approach is data plane first, model second, renderer third. Features then land as pure model modules (why-not, trace, pins, export, diff, replay, coverage, matrix, who-can) that the island, CLI and MCP all render identically. All four research files converged on the same safety order: close the `qadi.reason` span-event leak before anything else, land redaction at the one place a record reaches a sink (`SinkEmit`), and only then build surfaces that can show, export or serve records. The Effect UI spike has a pre-registered fallback (React island in a shadow root). Measured bundle floors are 104 KB gz (Effect UI) versus 89 KB gz (React), so size will not decide it; interactivity and Story/Play coverage will. A 5,000-row `VirtualList` in a shadow root already passed a pre-check in real Chromium.

The main risks are all "wrong or silent" failures, which is the project's core-value test.
- Redaction has six exits, and a design that covers three looks finished.
- The span-event leak is wider than `qadi.reason`, and the scope's first fix does not work.
- Production-ness cannot be read in library source (no `process.env`), so safety must be a property of the data route, not the UI bundle.
- Replay, diff, why-not and who-can must never grow a second evaluator (ADR-QD-004). Replay's only input is recorded leaf verdicts, so it needs a "replayed X of Y" denominator and an `Unreplayable` outcome.
- The MCP server is a prompt-injection and disclosure channel, and `readOnlyHint` is advisory.

## Key Findings

### Recommended Stack

Nothing new to install except two items. Write against `node_modules/effect/dist/**/*.d.ts`: Context7 and web docs are stale (`effect/unstable/ai` vs `effect/ai`; `protocols` is now required on `McpServer.layerStdio`). Shipped doc snippets use root named imports and must be translated to namespace submodule imports (AGENTS.md §1). `effect/ui`, `effect/cli` and `McpServer` are `@stability unstable` (McpClient experimental), hence tilde ranges and drift canaries.

**Core technologies:**
- `effect/ui` + `/html` + `/kit` + `/testing` (`effect@4.2.0`): dock island via `BrowserHost.mountEffect` into a shadow-root child (event delegation uses `composedPath`). `VirtualList` for the `grid` log (measured 14-18 DOM rows for 5,000 items, 16.2 ms/frame), `Tabs`, `HtmlSubscription.shortcuts`, Story/Play headless tests.
- `FetchHttpClient` + `HttpClientResponse.stream` + `Sse.decode`: fetch-based SSE source (about +1 KB gz). You own reconnection and `Last-Event-ID`. Map `Retry`/`SseError` to `Disconnected` and non-2xx to `Refused{status}`.
- `Stream.groupedWithin`/`aggregateWithin`, `Queue.sliding` plus an owned counter: batching and bounded stores. The dropped count has no built-in.
- `effect/cli`, `effect/ai/McpServer` (`Tool.Readonly`, `McpTest`), `@effect/platform-node` by subpath only (the root barrel imports `redis`): `@qadi/cli`. `Flag.Redacted` plus `Config.redacted` gives the token flag without reading `process.env`.
- `@playwright/test` 1.65.0 (keep pin), `@axe-core/playwright` 4.14.1 (new, dev), `vitest bench` plus `scripts/bench/ab.sh`, `vite@8.1.5` (keep pin) plus a `node:zlib` bundle-budget script in `scripts/`.

**Do not add:** `@modelcontextprotocol/sdk`, zod, commander, yargs, chalk, `@tanstack/react-virtual`, `size-limit`, `jest-axe`. No `effect/ui*` import under `packages/devtools/src/model/**`. No closed shadow root (breaks Playwright and axe). No `McpServer.layerHttp` this milestone. No bump of Playwright, Vite or the effect catalog.

### Expected Features

**Must have (table stakes):**
- Records carry ids and policy ref, "what was erased", raw JSON copy, dropped count (N14 core)
- Redaction declared once, applied before any sink
- Why-not (N2) and per-decision trace waterfall with cache/skip badges (N3)
- Permissions matrix (N9) and who-can (N10)
- Semantic policy diff with a "New access" panel (N6) and impact replay of a draft (N7)
- Pinned checks (N4) and export as `@effect/vitest` test with `scriptedPort` fixtures (N5)
- A bounded, keyboard-reachable dock, two-line adoption with a production-safe default, self-explaining states, `qadi tail` and `qadi explain`

**Should have (differentiators):**
- N6 + N7 together: "47 recorded decisions would flip, here is the Deny to Allow one". Access Analyzer reasons abstractly; Styra replays only OPA logs.
- Remedies attached to why-not; timeline diff (N13); coverage overlay labelled "this session only" (N8); view as, dev only (N11); forced states and port faults (N12); the lens finished (N1)
- Read-only MCP (N16) with every tool output a Schema and redaction at the boundary; `qadi devtools <url>` proxy/merge; Effect DevTools / `MessageLog` joins (N17)

**Defer within the milestone if schedule pressure appears:** N17 joins, N8 coverage, N13 page pause (keep the diff), N16 `simulate` with draft edits (ship the read-only set first). Defer to v2+: `McpServer.layerHttp`, server-side pin storage, anything needing a second evaluator.

**Anti-features (all four files agree):**
- No second evaluator.
- No live re-evaluation on "time-travel jump".
- Never guess redacted values in replay or exported tests. Count "not replayable" and emit typed placeholders.
- Never treat `readOnlyHint` as the security boundary.
- No free-form "dump record" tool.
- No view-as or fault injection in production.
- No server-side pin storage.
- Ranked view by default, raw trace as a toggle.

### Architecture Approach

Three moves: records become self-describing, the model goes public and the dock becomes an island, and a second shell reads the same model.
- Redaction is one `shapeRecord` call in `SinkEmit`, the single lint-enforced place a record reaches a sink (`sink-read-once`).
- Port calls join records by `call.parentSpanId === record.spanId`.
- New record fields are additive optional keys in the single `SinkRecordFields.ts` struct (ADR-QD-135).
- `@qadi/http` must not learn devtools types. `diagnosticsRoute(read: Effect<Json>)` lives in http; schema and composition live in `@qadi/devtools/server`.
- Preflight is answered by `HttpMiddleware.cors` ahead of the guard, never by a registered `OPTIONS` route.

**Major components:**
1. `core`: `SinkRecordFields`/`SinkEmit`/new `Redaction.ts` (ids, `policyRef`, `erased`, `shapeRecord`); `DecisionLog` (`dropped` from seq gaps); `PolicyCatalog.refOf`/`policyHashOf`; new `GateRegistry.ts` moved from `react/GateWriter.ts`, keyed by `PolicyRef`.
2. `http`: `DecisionStreamRoute` (`reauth` default flips, `ReauthPolicy`), new `DiagnosticsRoute`, `DevtoolsCors`.
3. `devtools` headless model: `sourceFromStream` with a `Data.taggedEnum` `SourceState`, incremental `PairIndex`, `acceptMany`, per-frame injected `defer`, public `DockModel`, and feature modules (`WhyNot`, `TraceView`, `TimelineDiff`, `Pins`, `ExportTest`, `PolicyDiff`, `ImpactReplay`, `Coverage`, `Matrix`, `WhoCan`, `Faults`).
4. `devtools/island` (shadow root, `mountDevtools`), `devtools/server` (`devtoolsServer`), `devtools/lens` (pure, moved from react). The lens overlay must paint outside the dock shadow root and hit-test through open shadow roots.
5. `@qadi/cli`: runtime-neutral source over `effect/cli` and `effect/ai/McpServer`; Node layers built in the published bin only.

### Critical Pitfalls

1. **Redaction at the wrong layer or polarity (C1).**
   - Six exits: sink record, trace, reason/failure text, port spans and metric labels, HTTP body, every UI export.
   - Use one closed `Redaction` value and one projection function called from every exit.
   - Use allowlist polarity for resources, declared per sink (audit needs full fidelity, devtools the opposite).
   - Show `erased` as classes/counts unless path names are policy-public.
   - Use a keyed hash (WebCrypto HMAC) or no hash.
   - Write a generative fast-check substring test over the whole `SinkRecordFields` schema.
   - Redaction is a projection at the sink boundary, never a rewrite of what the evaluator and cache see.
   - A failing `shapeRecord` fails closed to a minimal record.
2. **The span-event leak is wider than `qadi.reason` (C2).**
   - `tracerLogger` copies every annotation and uses the log message as the event name, so moving the reason into the message does nothing.
   - Fix at the emission site by excluding `Logger.tracerLogger` from `Logger.CurrentLoggers` for that one call.
   - Write a failing test first, run under both logger configurations at `MinimumLogLevel` Debug.
   - Add a canary in `v4-api-smoke.test.ts`.
   - **A second leak not in the brief:** `packages/http/src/QadiHttpError.ts` `logDenial` (about line 458) logs `error.reason` in the message at `Warning`, on by default. Under default loggers the http denial reason reaches the server span today. Fix and test both lines (AccessDenied branch only).
   - This is a security fix: ship it first and separately.
3. **Production-ness cannot be read in library source (C3).**
   - There is no `process.env`, so a naive `enabled` default is whatever the author guessed. "Loaded on demand" is not a control because the chunk is a static asset.
   - Safety is a property of the data route. The server preset refuses to build its layer without a `Redaction`, a permission, and (if the host declares production) an explicit `allowInProduction`.
   - Production is a host-declared input plus package `exports` conditions (`development` / default) resolving to a no-op stub.
   - Assert on the production build: no dock chunk before the toggle, no `instrument` registry on `globalThis`, stream route 403 without permission, and a sentinel-string bundle grep.
4. **A second evaluation path (C5).**
   - Replay, diff, why-not, who-can and simulation all call `evaluate` (or `decideSubjects`/`filter`) through the sealed `evaluationEnvironment`.
   - No devtools model function pattern-matches on policy tags to compute a verdict. Enforce it with a budget in the `SWITCH_BUDGET` style.
   - Replay results are a closed union `Same | Changed | Unreplayable{reason} | Failed`, always printed with "N of M replayable", the observation window and the dropped count.
   - A calibration replay must reproduce the recorded outcome first.
   - A structural diff may explain; only evaluation may claim "new access".
   - Remedies are verified by re-evaluation and sit behind their own permission.
5. **MCP is a prompt-injection and disclosure channel (C7).**
   - Log content is attacker-writable (subject ids, reasons). Use fenced, control-stripped, length-capped `untrusted` fields with a fixed preamble.
   - Read-only is a construction-time property: write tools are unregistered unless `--dev-writes` against a dev server, never a tool argument.
   - Enforce permission server-side. `who_can` and `why_not` get their own permission, since they are enumeration and "how to gain access" oracles.
   - stdout carries only JSON-RPC, checked by a corpus test that makes the library log.
   - The token comes via `Config.redacted`, never argv. stdio first; HTTP deferred.
6. **Silent loss and certainty claims (C8, C6).**
   - Records are lost at four stages: server sliding queue, disconnect gap, client ring, hidden-tab frame batch. Use one drop ledger by stage with `Unknown`, and never say "0 dropped" after an unrecoverable gap.
   - Fetch SSE loses `EventSource` behaviours. `Refused` (4xx) is terminal; only network errors and 5xx retry, with capped backoff and jitter.
   - Never put a token in the URL.
   - Use an exact-origin CORS allowlist with `Vary: Origin`. No `*` with credentials, and no `text/plain` body acceptance (CCR-QD-517).

Also carried as moderate:
- View-as uses the sealed environment, never the live layer, and never persists or writes the real log (C4).
- Exports carry only redacted data (M1).
- Shadow-root traps: ARIA ids across roots, retargeting, focus, and the shortcut matched by `e.code === "KeyQ"` (M4).
- `role="grid"` virtualization needs `aria-rowcount`, id-keyed focus and a throttled live region (M5).
- Pairing is differential-tested against the old implementation (M2).
- The `qadi devtools` proxy is a credentialed open proxy unless it has a loopback bind, a per-run secret and Host/Origin checks (M7).

## Cross-Cutting Agreement (all four researchers)

- **Order is safety first:** reason-leak fix, then ids/redaction/drop count, then model, then island and presets, then features, then CLI/MCP, then verification. Redaction must exist before CLI/MCP.
- **Feature = pure model first, view second.** The island, CLI and MCP render the same value, and view logic stays under Stryker (`src/react` and any renderer are outside Stryker).
- **No second evaluator.** Replay and diff evaluate through the sealed environment.
- **Wire changes are additive optional top-level keys** (`unknownKeys: "ignore"` on the sink wire). Do not touch the `decision.trace` shape (strict content) this milestone; timings come from spans.
- **All new inbound JSON goes through core's `untrustedDecoder`** (diagnostics, SSE frames, pins file, MCP inputs). A new decode site elsewhere is a `UNTRUSTED_DECODE_BUDGET` row. Route SSE frames to `decodeDecisionStream` as text instead of using `Sse.decodeDataSchema`.
- **Open shadow root (`mode: "open"`).** Use real Chromium for virtualization and axe; happy-dom only for mount and focus.
- **Spike first, with pre-registered criteria** (renderer, pairing benchmark, replay source). A recorded rejection is an acceptable close.
- **Every new public name** needs a named-barrel line, a `spec/overview.md` row (gate 13), a `surface.test.ts` value line, a packed probe in gate 14 for every name (not a sample), and an `exports` row for any subpath (ADR-QD-099).

## Disagreements and Open Decisions

| Topic | Positions | Recommendation |
|-------|-----------|----------------|
| Redaction carrier and scope | ARCHITECTURE: optional `shaping?` on `DecisionSinkShape`, "declared once on the log", `ingest` re-applies and unions `erased`. PITFALLS: per-sink (per audience), allowlist polarity, six exits. FEATURES: erased paths shown with a lock icon. | Adopt `shaping?` per sink (each `decisionSinkAll` member carries its own, which satisfies both), allowlist polarity, and one projection function called from all six exits. The UI shows `erased` as classes with counts unless path names are policy-public; revise the N14 requirement text to match. |
| `WIRE_VERSION` | ARCHITECTURE: no bump for optional top-level keys (ADR-QD-096). PITFALLS: bump once (ARCH-85). | The first plan in Phase 120 verifies against ADR-QD-096 and ARCH-85 and records one answer. Default to ARCHITECTURE (additive optional keys, no bump), with golden wire fixtures gaining rows. Confidence LOW-MEDIUM. |
| Replay and export source | ARCHITECTURE: recorded leaf verdicts keyed by policy-node key, because port spans carry no values (INV-QD-044); absent or short-circuited leaves are not replayable. PITFALLS: evaluate through `evaluationEnvironment` with fixtures built from the record. FEATURES: "captured port answers". | Compatible once reconciled: seed fixtures from recorded leaf verdicts, evaluate the draft through the real evaluator, and count the rest `Unreplayable{reason}`. Attribute leaves cannot be rebuilt from spans. A pre-registered spike opens ImpactReplay work in Phase 125; "replayed X of Y" is always visible. |
| Island home vs peer range | ARCHITECTURE: subpath `@qadi/devtools/island`, root keeps `effect ^4.0.0`, document `>= 4.2.0` for `/island`, split to `@qadi/devtools-ui` only if install breaks. STACK: keep the model and `/react` on `catalog:peer`, ship the island on a package with `catalog:peerUi` (`~4.2.0`), either a sibling package or bundled into `@qadi/cli`. PITFALLS: React hosts should not depend on an unstable API. | Decide in the Phase 122 spike. Default to a separate package with a peerUi range (STACK), because a package has one `peerDependencies.effect` and a subpath cannot carry a second range. Fall back to the subpath only if a published-install probe in gate 14 shows no breakage. Either choice edits `tsconfig.build.json`, the `spec/overview.md` entry table and gates 13/14. |
| `@qadi/cli` effect dependency | STACK: regular `dependency` `~4.2.0` (an app; `npx @qadi/cli` must not need a host effect; record an ADR). ARCHITECTURE: `peerDependencies` via `catalog:peer`. | Take STACK (regular dependency, tilde) and record the ADR. AGENTS.md says published packages are peers, so this is a conscious exception. |
| Node-ness of the bin | STACK: plain-JS `bin/qadi.mjs` outside `src`, not type-checked, builds Node layers. ARCHITECTURE: `no-node-builtin-import` scans the bin too; use `NodeRuntime`/`NodeServices`. PITFALLS: bin file budgeted with an exact count and reason. | The bin imports only `@effect/platform-node/<Module>` subpaths (no `node:*`) and gets an exact budget row. Everything else stays runtime-neutral. |
| `redis` peer and Node floor | `@effect/platform-node` has `redis` as a non-optional peer; `engines.node >=22.19`; the CI lowest leg is 22.12. | Declare `>=22.19.0` on `@qadi/cli`; CLI e2e skips below the floor (precedent: `effect-ui-newsroom/scripts/e2e.mjs`). Check in the gate 14 sandbox whether to use `@effect/platform-node-shared` plus `NodeHttpServer` only for `devtools`. |
| `qadi devtools` island asset | Bare `effect/ui` imports do not load in a browser from `tsc` output. | Pre-bundle the island asset (esbuild per ARCHITECTURE, or the repo's Vite 8 in `prepack` per STACK; pick one). Ship it in `files`, have gate 14 assert it is in the tarball, and amend ADR-QD-049 ("no bundler"). |
| View-as server route | FEATURES: dev only and permission-gated. ARCHITECTURE: explicit `devtoolsServer({ viewAs })` option mounting a gated route, never `NODE_ENV`. PITFALLS C4: the route variant is an oracle, do not build it. | Local evaluation through the sealed environment only, with no server route this milestone (owner said development-only). A route later needs its own threat model. |
| Gate registry writer | ADR-QD-080 keeps the writer package-private ("a `<Can>` that does not exist"); effect-ui registration and N1 need it in core. | The reversal needs an ADR amending ADR-QD-080, ADR-QD-140, ADR-QD-053 and the `react-free-write-side` rule. Recommended form: a writer obtainable only from the registry value a binding is handed. `binding` stays a closed union (`"react" \| "effect-ui"`). The join becomes ref-keyed (`PolicyRef` plus resource id and subject key), which changes characterisation cells that pin today's structural join. That needs the owner's RED-amendment approval (standing rule). |
| Dropped count | ARCHITECTURE: derive from cursor `seq` gaps in core and expose `dropped`. PITFALLS: a ledger by stage with `Unknown`. | Do both. Seq gaps supply the server-queue stage and gap size where known; the ledger (`ServerQueue \| Gap \| ClientRing \| Backgrounded`) lives in the model. Retention eviction is not "dropped". |
| `effect/ui/kit` widening | AGENTS §13a forbids `kit` for `@qadi/effect-ui`, but the island needs `VirtualList` and `Tabs`. | Add a `devtools-island-imports` rule (island directory only; never `model/**` or `react/**`, never `internal`, never `runSync`), an AGENTS section, and an ADR stating the widening. |
| Production gate mechanism | STACK/ARCHITECTURE: examples gate the dock by build mode. PITFALLS: that alone is not a control. | Data-route refusal is the control. Production is a host-declared input plus `exports` conditions. Examples gating is convenience only. No ambient read anywhere in library source. |

## Implications for Roadmap

Nine phases (120-128, owner-approved, one milestone), ordered by dependency.

### Phase 120: Data plane
**Rationale:** The single gate for six features and the safety precondition for everything shared. Nothing here depends on the renderer.
**Delivers, in internal order:**
- (a) A failing RED test, then the reason-leak fix on both lines (`Lifecycle.ts` and `QadiHttpError.ts` `logDenial`), shipped first and separately as a security fix.
- (b) `SinkRecordFields` ids, `policyRef` and `erased` as one edit, then `Redaction`/`shapeRecord` in `SinkEmit` with `DecisionSinkShape.shaping?`.
- (c) The dropped count from `seq` gaps.
- (d) `@qadi/http`: reauth default flips (Breaking minor with a changeset and upgrade note), `HttpMiddleware.cors` with an exact-origin allowlist, `DiagnosticsRoute`.
- (e) devtools: `PortCalls` parent ids, `sourceFromStream` with `Refused/Disconnected/Connected/Gap`, diagnostics wire.
- Also fix the Playwright host route here. The container route found in v1.0 was paid for twice already.

**Addresses:** N14 core, redaction, re-authorized streams, CORS, fetch SSE.
**Avoids:** C1, C2, C6, C8 (server stage), M3 (fields), m3 (bounded intervals), raw-record exits at `SinkEmit`.

### Phase 121: Model
**Rationale:** The island must not be built on a private, quadratic model. The pairing and batching work is independent and de-risks the island's 5,000-row criterion, so run it first.
**Delivers:**
- Incremental `PairIndex`, `acceptMany`, per-frame injected `defer`, bounded stores.
- Benchmarks pre-registered: flat from 500 to 5,000 entries, backlog open under 100 ms.
- The gate registry contract in core (ADR reversal), implemented by react and effect-ui.
- A public `DockModel`, effect-ui hydration counters, bounded `questionsIntervalMillis`/`syncTimeout`, and the drop ledger.
- The agreement corpus (features vs `evaluate`) starts here so later phases inherit it.

**Avoids:** M2 (old pairing kept as a differential oracle), M10 (`surface-diff.mjs` lists exactly the moved names), `pnpm circular` (keep `GateRegistry.ts` a leaf), C8 (ledger, injected scheduler).

### Phase 122: Island
**Rationale:** Opens with the Effect UI spike under pre-registered, committed criteria. The fallback is a React island in a shadow root, a recorded and acceptable outcome. The `mountDevtools(el, opts)` API is the same either way, and view logic stays headless in the model.
**Spike criteria:**
- 5,000-row log interactive at 50 and 500 records/s.
- Gzip budget set relative to the measured 104 KB floor.
- Story/Play covers the shell.
- Keyboard works inside the shadow root, and axe runs through it.
- Dev-vs-production behaviours diffed on one scenario.

**Delivers:** shadow-root island, `tablist`, virtualized `grid`, live regions, self-explaining states, lens moved to `devtools/lens` and painted outside the shadow root, thin React and Effect UI wrappers, the peer-range decision, and the `devtools-island-imports` rule.
**Avoids:** C9, M4, M5.

### Phase 123: Presets and production
**Rationale:** `devtoolsServer` depends only on 120/121 and can be pulled earlier. The client preset and on-demand loading (probe, then dynamic import) need 122.
**Delivers:**
- `devtoolsServer`, which refuses without redaction, permission and extractor, and requires an explicit `allowInProduction`.
- `QadiDevtools`/`mountDevtools`.
- On-demand loading behind the diagnostics probe (200 loads, 403 never fetches).
- Examples drop to two calls.
- `exports` conditions and a frozen surface.
- A gate 14 consumer that compiles exactly the two-call setup, and a type pin that omitting `redact` does not compile.

**Avoids:** C3, m3, M10.

### Phase 124: Explaining
**Rationale:** The cheapest visible value once ids exist. These are pure models over existing explanation trees, with no second evaluator.
**Delivers:**
- WhyNot, with verified remedies behind a separate permission.
- TraceView: waterfall plus Sequence. A cache hit or coalesced waiter reads `record.cache`, and "calls not retained" is shown instead of an empty waterfall.
- TimelineDiff: diff only. Page pause stays Effect UI-only and deferrable.
- Views land after 122.

**Avoids:** C5, M3, M9, M1 (copy raw JSON reads the redacted record only).

### Phase 125: Policy work
**Rationale:** N6 before N7, and pins before export-pins. ImpactReplay comes last, after the replay-source spike.
**Delivers:**
- Pins: reuse `SimulationSession`; store keys and expected outcomes only.
- ExportTest: generated text compiled in the devtools suite, using `scriptedPort`, with no cast, typed placeholders, and no literal `hasCustom(` token.
- PolicyDiff: reuse the `Edits` weakening sweep and `FieldLattice`, with a property test that every single-step weakening is reported and its limits stated.
- Coverage, labelled "this session only".
- ImpactReplay: chunked, cancellable and off the paint path, with `Same | Changed | Unreplayable | Failed`, a calibration replay and "replayed X of Y".

**Avoids:** C5, M1, `PORT_DOUBLE_BUDGET`, `HAS_CUSTOM_BUDGET`.

### Phase 126: Exploring
**Delivers:**
- Matrix via `decideEach`: snapshot/fixtures by default, live evaluation opt-in with a cost note.
- WhoCan via `decideSubjects`.
- Faults via `scriptedPort`/`PortReply` in the sealed environment only, never wrapping the live layer.
- View-as last: sealed environment, banner owned by the shadow root, nothing persisted, records tagged, subject-key rule INV-QD-463, no server route.
- A written threat model before planning.

**Avoids:** C4, M8, C7 oracles.

### Phase 127: CLI and MCP
**Rationale:** Needs the 120 wire plus the 124-126 models. `devtools <url>` needs the 122 island bundle.
**Delivers:**
- `@qadi/cli`: `tail`, `explain`, `devtools <url>` (loopback bind, per-run secret, Host/Origin validation, fixed upstream paths) and `mcp <url>` over stdio.
- A read-only MCP tool set mirroring the models.
- Effect DevTools/`MessageLog` joins by trace id (deferrable).
- The AGENTS §16 new-package checklist: `tsconfig.build.json` and `tsconfig.json`, vitest config and coverage threshold row, `stryker.cli.mjs`, exports, `spec/overview.md`, README.
- Gate 14 learns `bin`: shebang, executable, `node <bin> --help` and `mcp --help` exit 0 offline, and the tarball contains the island asset.
- Node `>=22.19` floor; retire the three gate 12 "no rendered surface" claims.

**Avoids:** C7, M6, M7.

### Phase 128: Verification
**Delivers:**
- Playwright journeys per tab, keyboard only, on a 5,000-row backlog seeded through the API.
- axe scoped into the open root.
- A large-feed benchmark, a UI review, and website docs.
- Both dev and production projects required.
- Joining `pnpm check` is an edit to `check` and `spec/process/definitions-of-done.md` together (gate 11). Prefer folding it into the existing `pnpm example` step so `check:pr` is not lengthened.

**Avoids:** M11 (namespaced fixtures per test, `retries: 0` in the gate, named wait states, never `networkidle` on a stream), C9 (the production build runs with `effect/ui` dev checks off; the dev project exercises them).

### Phase Ordering Rationale

- 120 gates six features. 121 precedes 122 so the island is not built on a quadratic private model. 123's server half has no 122 dependency. 124-126 are pure models whose views land after 122. 127 needs 120's wire, 124-126's models and 122's bundle. 128 needs everything.
- Redaction (120) comes before any export, CLI or MCP surface. Write a threat model before planning each of 120 (redaction, SSE/CORS), 126 (view-as, faults) and 127 (MCP, proxy). This follows the v1.13 lesson that a phase walking untrusted host values took three review rounds.
- Two sub-spikes carry an explicit stop verdict: the renderer (122) and the replay source (125). The v1.14 precedent shows a speculative phase works when it has an escape.

### Research Flags

Needs deeper research or a spike before planning:
- **Phase 122:** renderer spike; shadow-root focus/ARIA in the target browsers; CSP and `adoptedStyleSheets` fallback; island peer-range decision.
- **Phase 125 (ImpactReplay):** pre-registered replay-source spike (recorded leaf verdicts, calibration replay).
- **Phase 126:** view-as and port-fault threat model.
- **Phase 127:** MCP and proxy threat model; `effect/ai/McpServer` and `effect/cli` API shape at 4.2.0 (both unstable); the `redis` peer; bundling of `effect/ui` for the CLI asset (LOW).
- **Phase 120:** short threat model (redaction, SSE/CORS). Also two LOW items: verify `HttpMiddleware.cors` option names in 4.2.0, and whether `decisionCacheLayer`'s coalesced compute inherits the leader's span in all paths.

Standard patterns (skip research-phase): 121 (pairing with an oracle, batching), 124 (reads over existing trees), 128 (Playwright/axe, once the host route is fixed), and 123 beyond its threat model.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Read from installed `effect@4.2.0` and platform-node. Shadow-root mount, 5,000-row virtualization and bundle floors were executed in Chromium. LOW only for generalizing the floors to the real, larger dock. |
| Features | MEDIUM-HIGH | Scope from the report and source is HIGH. OPA, OpenFGA, Cerbos and Access Analyzer are cited to vendor docs. Oso, SpiceDB and Redux/TanStack behaviours come from prior knowledge. |
| Architecture | HIGH | Every integration file was read in this tree. MEDIUM for the three open design calls; LOW for three unverified items (listed under Research Flags). |
| Pitfalls | HIGH / MEDIUM | HIGH for repo-derived and MCP-spec-derived findings. MEDIUM for browser/SSE/shadow-DOM/CORS platform behaviour; verify against the target browser matrix in Phases 122 and 120. |

**Overall confidence:** HIGH for sequencing and stack, MEDIUM for the open decisions flagged above.

### Gaps to Address

- **Wire version (bump or not):** settle in Phase 120's first plan against ADR-QD-096 and ARCH-85.
- **Replay feasibility for attribute leaves:** the spike decides how large "not replayable" is in practice. If it is most records, N7's value shrinks and N6 must stand on its own.
- **Renderer and island package home:** decided by the Phase 122 spike. Both outcomes are pre-approved.
- **Effect UI drift:** `effect/ui` is unstable and tilde-pinned. Add a drift canary per behaviour the island uses (v1.15 precedent). The fallback React island is also the upgrade-safety plan.
- **`effect@4.2.0` doc/source drift:** write against the installed `.d.ts`, not Context7.
- **Hashing low-entropy ids:** decide keyed HMAC (WebCrypto, not `node:crypto`) versus no hashing in Phase 120.
- **CSP behaviour of constructable stylesheets (MEDIUM):** assert under a strict CSP in Phases 123 and 128.
- **Standing rule:** changing a RED/characterisation expectation (the gates join) needs one owner approval even in autonomous mode.
- **Stale verification:** expect four or more earlier phases to read stale as later phases edit their files. Budget a re-verify in each touching phase's last plan.
- **House-style budgets to touch deliberately:**
  - `UNTRUSTED_DECODE_BUDGET`
  - `MODULE_STATE_BUDGET` (the island uses a `const WeakMap`, no `let`)
  - `SCHEMA_ERROR_BUDGET` (new errors default to `Data.TaggedError`/`taggedEnum`)
  - `SPAN_KEY_LITERAL_BUDGET` (an optional `qadi.policy_ref` span key moves the contract count 99 to 101; skip unless wanted)
  - `UNTRACED_BUDGET` (redaction runs in the emit path, so benchmark it)
  - `HYDRATION_SEAM_BUDGET` (react-only today; effect-ui needs a parallel budget or a recorded reason)
  - `no-planning-id` and `no-numbering-placeholder` (reserve ids with `scripts/next-id.mjs`)

## Sources

### Primary (HIGH confidence)
- Installed `effect@4.2.0` (`ui`, `ai/McpServer`, `Tool`, `cli`, `http/FetchHttpClient`, `encoding/Sse`, `Logger.tracerLogger`, `Tracer`) and `@effect/platform-node@4.2.0` source and `.d.ts`.
- Repo source read in this session:
  - core: `SinkRecordFields`, `SinkEmit`, `Lifecycle`, `DecisionLog`, `DecisionStream`, `PolicyCatalog`
  - http: `DevtoolsRoutes`, `DecisionStreamRoute`, `QadiHttpError`
  - devtools model: `Source`, `Pairing`, `PortCalls`, `Replay`, `Simulation`
  - react `GateWriter`; effect-ui `Gates`
  - AGENTS.md, `.planning/RETROSPECTIVE.md`, `.planning/devtools-enhancement/index.html`, `.planning/PROJECT.md`
- MCP specification 2025-06-18 (transports, tools); OpenFGA testing docs; AWS Access Analyzer `CheckNoNewAccess`.
- Executed in Chromium (Playwright 1.65.0, Vite 8.1.5): shadow-root `VirtualList` probe and bundle floors.

### Secondary (MEDIUM confidence)
- OPA debugging/CLI docs, Cerbos playground and effect-matrix docs, MCP annotations blog posts, npm registry versions (checked 2026-12-04).
- Browser, SSE, shadow-DOM, CORS and virtualization platform behaviour (established practice, not re-fetched).

### Tertiary (LOW confidence)
- Context7 `effect-smol` MCP snippets (pre-4.2 API paths; only used to confirm toolkit shape).
- Oso Explain, SpiceDB, Redux/TanStack/React/Apollo devtools behaviour from the report and prior knowledge.

Detail lives in `.planning/research/STACK.md`, `FEATURES.md`, `ARCHITECTURE.md`, `PITFALLS.md`.

---
*Research completed: 2026-12-04*
*Ready for roadmap: yes*
