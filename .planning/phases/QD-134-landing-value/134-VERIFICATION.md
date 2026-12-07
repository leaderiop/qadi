---
phase: QD-134-landing-value
verified: 2026-12-07T10:25:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - ".planning/phases/QD-134-landing-value/134-01-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-01-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-02-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-02-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-03-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-03-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-04-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-04-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-05-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-05-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-06-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-06-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-07-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-07-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-08-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-08-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-09-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-09-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-10-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-10-SUMMARY.md"
  - ".planning/phases/QD-134-landing-value/134-11-PLAN.md"
  - ".planning/phases/QD-134-landing-value/134-11-SUMMARY.md"
  - "apps/website/DESIGN.md"
  - "apps/website/PRODUCT.md"
  - "apps/website/e2e/compare.spec.ts"
  - "apps/website/e2e/compliance.spec.ts"
  - "apps/website/e2e/contrast.ts"
  - "apps/website/e2e/fixtures.ts"
  - "apps/website/e2e/index-pages.spec.ts"
  - "apps/website/e2e/landing-budget.spec.ts"
  - "apps/website/e2e/landing-motion.spec.ts"
  - "apps/website/e2e/landing.spec.ts"
  - "apps/website/e2e/site.spec.ts"
  - "apps/website/e2e/states.spec.ts"
  - "apps/website/playwright.config.ts"
  - "apps/website/src/components/Mark.astro"
  - "apps/website/src/components/SectionDivider.astro"
  - "apps/website/src/components/landing/Api.astro"
  - "apps/website/src/components/landing/Architecture.astro"
  - "apps/website/src/components/landing/CodeRegion.astro"
  - "apps/website/src/components/landing/Footer.astro"
  - "apps/website/src/components/landing/Hero.astro"
  - "apps/website/src/components/landing/Packages.astro"
  - "apps/website/src/components/landing/PauseControl.astro"
  - "apps/website/src/components/landing/Problem.astro"
  - "apps/website/src/components/landing/Proof.astro"
  - "apps/website/src/components/landing/SectionHead.astro"
  - "apps/website/src/components/landing/Ships.astro"
  - "apps/website/src/components/landing/Sits.astro"
  - "apps/website/src/components/landing/Status.astro"
  - "apps/website/src/components/landing/Surfaces.astro"
  - "apps/website/src/data/compare.js"
  - "apps/website/src/data/landing-budget.js"
  - "apps/website/src/data/landing-content.js"
  - "apps/website/src/data/landing-samples.md"
  - "apps/website/src/data/part11.js"
  - "apps/website/src/data/site-packages.js"
  - "apps/website/src/pages/compare.astro"
  - "apps/website/src/pages/compliance.astro"
  - "apps/website/src/pages/features.astro"
  - "apps/website/src/pages/index.astro"
  - "apps/website/src/pages/models.astro"
  - "apps/website/src/pages/packages.astro"
  - "apps/website/src/scripts/landing.js"
  - "apps/website/src/styles/landing.css"
  - "apps/website/src/styles/pages.css"
  - "apps/website/test/compare.test.ts"
  - "apps/website/test/curated.test.ts"
  - "apps/website/test/landing-budget.test.ts"
  - "apps/website/test/playwright-config.test.ts"
  - "apps/website/test/regexp-escape.test.ts"
  - "apps/website/test/site-packages.test.ts"
  - "apps/website/test/surfaces.test.ts"
  - "scripts/check-website-claims.mjs"
  - "scripts/check-website-doc-examples.mjs"
  - "scripts/check-website-links.mjs"
  - "scripts/lib/landing-names.mjs"
  - "scripts/lib/regexp-escape.mjs"
  - "scripts/lib/website-claims.mjs"
  - "scripts/lib/website-landing.mjs"
  - "scripts/lib/website-links.mjs"
  - "scripts/lib/website-presets.mjs"
  - "scripts/lib/website-tables.mjs"
  - "spec/README.md"
  - "spec/process/definitions-of-done.md"
covered_digest: "v4:sha256:14707eabba3176b0c010944f77ff378bd58903f6eb8132abe4ce7b66121a4fb7"
behavior_unverified: 0
overrides_applied: 1
overrides:
  - must_have: "the landing stays within the page-length budget plan 1 set (80% of the measured height: 6,500 px desktop, 11,000 px mobile)"
    reason: "D-02b: after the restructure and safe CSS tightening the landing measured 7,420 / 12,791 px (fonts stubbed), shorter than the original 8,146 / 14,139 px but over the 80% ceilings. The owner chose 'never longer than today': ceilings rebased once to the trimmed figure plus 3% (7,650 / 13,200 px), derived by ceilingOf in landing-budget.js, pinned by landing-budget.test.ts never to rise again. The roadmap goal's 'without a longer page' holds; the 80% target was explicitly not met."
    accepted_by: "owner"
    accepted_at: "2026-12-06T00:00:00Z"
human_verification:
  - test: "Open /, /features/, /models/, /packages/, /compare/ and /compliance/ in real Firefox and real Safari (desktop and iOS). On the landing, watch the hero walkthrough and the architecture scenarios, press each Pause/Play control with mouse, Space and Enter, pin a scenario, and turn the OS reduced-motion setting on and off."
    expected: "Both regions advance, pause and resume; the control's name flips between Pause and Play and focus stays put; under reduced motion both start paused on Play with all content shown; the compare table scrolls inside its region with the first column sticky; Part 11 rows stack under 48rem."
    why_human: "The suite is Chromium-only by decision. The verifier ran the phase's five specs (landing, landing-motion, index-pages, compare, compliance) in Playwright Firefox (92/92 passed) and WebKit (91/92): the one WebKit failure is the rail boundary test at exactly 960 px (`.section-rail` stays hidden at 60rem in WebKit, shown in Chromium), a 1 px media-query boundary, not a content defect. Playwright WebKit is not real Safari, and iOS was not run."
  - test: "Measure the landing's scrollHeight at 1440x900 and 390x844 on the CI runner (ubuntu fallback fonts, fonts stubbed as in e2e/fixtures.ts) and in a real browser with the real web fonts after Phase 135's font change."
    expected: "Under the gate's own condition both stay within 7,650 / 13,200 px. With real fonts the page stays shorter than the original 8,146 / 14,139 px."
    why_human: "The ceilings are measured with fonts stubbed on macOS (headroom 178 px desktop, 205 px mobile after the UI fix). The verifier measured the owner's dev server with the real Google fonts loaded: 7,509 px at 1440 (under) and 13,231 px at 390, which is 31 px over the 13,200 px mobile ceiling. The ceiling is defined under the stubbed condition (D-02a), so the gate is not wrong, but a real reader's mobile page is at the ceiling, and ubuntu's fallback fonts may measure taller on CI. Phase 135 owns the fonts and SUX-03's re-verification of the budget."
  - test: "Before qadi.dev is deployed with /compare/, re-read each competitor cell's source if the deploy day is later than the cells' checked date (2026-12-06; Cerbos 2026-12-07), and read the hero and section 01 copy once as a skeptical developer."
    expected: "Every cell still matches its primary source (Oso archived, versions below or above 1.0, in-process and query-filter answers); no hero or section 01 line reads as a superlative, a named-tool comparison or a claim that a bug class is removed entirely."
    why_human: "LAND-05 says every cell is re-verified on the day it ships; [compare-table] checks shape, source, evidence and date but takes no wall-clock input (D-20), so freshness and the truth of a cell are a human read. The verifier spot-checked one cell (osohq/oso archived, last push 2026-10-22, via the GitHub API) and found it correct. Two prohibitions here are judgment-tier (see below)."
  - test: "Optionally, have a reader from a regulated (GxP) setting read /compliance/#part11 beyond the owner's approval."
    expected: "No row reads as a coverage, certification or compliance claim; every 'You provide' cell is concrete enough to act on."
    why_human: "The owner approved the table on 2026-12-07 and re-approved the two citation changes; [part11-table] enforces the verb, glyph, colour, disclosure and control-set rules. Whether a regulated reader understands it as intended is not machine-checkable. Not a blocker: the roadmap asks for the owner's review, which is recorded."
---

# Phase QD-134: Landing value Verification Report

**Phase Goal:** A developer who lands on qadi.dev learns from the hero what problem Qadi removes, sees everything that ships without a longer page, can compare Qadi honestly with the alternatives, and finds the Part 11 control table on the Compliance page.
**Verified:** 2026-12-07T10:25:00Z
**Status:** passed, with the four human items deferred by the owner (2026-12-07). The verifier returned human_needed: all five roadmap success criteria hold in the built site and in tests the verifier re-ran; four items need a human or a non-Chromium browser, and none of them blocks the goal. The owner chose to complete the phase with all four kept pending in `134-UAT.md` for `/gsd-verify-work 134`, the real-font landing height going to Phase 135, which owns the fonts, as for Phases 132 and 133.
**Re-verification:** No, initial verification.

## Goal Achievement

### Observable Truths (roadmap success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | The hero states the outcome, "Get started" (to the quickstart) is the main button, with an install line and a playground link; section 01 is the reader's problem in four statements; the predecessor story moved to proof (LAND-01, LAND-02) | ✓ VERIFIED | Built `dist/index.html`: h1 "Write an access rule once. Your API, UI and queries follow it." (`Hero.astro`, no `.hero-in`); "Get started" `btn-primary` → `/docs/` (built title "Getting Started | Qadi"), "Open the playground" → `/playground/`, install line `pnpm add @qadi/core effect` with copy button, peer range and version from facts. Section `#problem` holds "Checks scattered across handlers", "Denials nobody can explain", "Fields leaking", "The UI and the API disagreeing" in that order, each with a link. "predecessor" appears only in `#proof` ("Why one Schema", link `/blog/introducing-qadi/`). e2e `landing.spec.ts` LAND-01/LAND-02 tests (incl. no-script and reduced motion) pass. |
| 2 | `/features/`, `/models/` and `/packages/` list everything with derived counts; the landing shows curated sets with "All N" links and no "+N more"; the Promise path ("No Effect knowledge needed", `effect` a peer) and `@qadi/effect-ui` are on the page; the landing stays within the budget (LAND-03, LAND-04) | ✓ VERIFIED (budget part PASSED by override) | `/features/` 14 cards, lede from `features.length`; `/models/` 34 `dt` ids in groups shipped (16), wiring recipe (12), excluded (6), role DAG at `#role-dag-diagram`; `/packages/` 10 entries, lede from `joinPackages`. Landing: 6 features, 8 model pills, 5 packages picked by `pickNamed` (throws on unknown/duplicate), links "All 14 features" → `/features/`, "All 34 models" → `/models/`, "All 10 packages" → `/packages/`, each count rendered from array length. `+N more`, `card-toggle`, `pill-toggle`, marquee, canvas: 0 in the built page. Section 04 callout "No Effect knowledge needed … `effect@^4.0.0` is still a peer dependency you install" (`facts.effectPeer`), `@qadi/effect-ui` card with "not yet on npm". `[landing-budget]` judges the built page: 9 of 9 sections, 2 of 2 regions, ceilings 7,650 / 13,200 px; `landing-budget.spec.ts` passes. Budget = owner-rebased ceilings (D-02b, override below); the page is shorter than the original 8,146 / 14,139 px. |
| 3 | `/compare/` groups alternatives by architecture, each cell yes/partial/no with footnotes, a date stamp, rows Qadi loses, and ends with "when not to use Qadi" (LAND-05) | ✓ VERIFIED | `compare.js` groups: embedded library (Qadi, CASL, Casbin, Oso library (archived)), sidecar (OPA, Cerbos), Zanzibar-style (SpiceDB, OpenFGA). 7 rows, 56 competitor cells each with value, source, checked date and evidence; 28 footnotes rendered with 28 back-references. Qadi loses 4 rows (other languages, standalone service, Zanzibar storage, 1.0 release). Page shows "Checked on 2026-12-06" (earliest cell date) and links the repository's issues; the last h2 is "When not to use Qadi" with six items. `[compare-table]` passes (30 planted cases); `compare.spec.ts` passes. Oso archived status spot-checked against the GitHub API: archived, last push 2026-10-22. |
| 4 | A "one policy, three surfaces" panel shows one policy guarding a route, gating `<Can>` and compiling to SQL, using only package-root exports (LAND-06) | ✓ VERIFIED | Built section `#surfaces`: policy `editOwnDraft = allOf([hasRole("author"), hasResourceAttribute("authorId", eq(subjectId()))])`, route `addGuardedRoute(…)` (`@qadi/http`), `<Can policy={editOwnDraft} …>` (`@qadi/react`), `toPredicate` → `compileSql`, fragment `"authorId" = $1` with param `"u3"` computed at build by `runSqlPromise` in `Surfaces.astro` frontmatter (throws unless `Compiled`); link `/playground/#preset=author-edits-own-draft`. Doc-examples gate: "7 sample(s) match", 109 blocks compile against the ten packed tarballs (root exports only); `[api-name]` 49 names; `surfaces.test.ts` ties the policy to the preset; `[effect-isolation]` 0 fingerprints outside the playground. |
| 5 | Compliance has a Part 11 "control → Qadi supports / you provide" table, no empty "you provide", no certification wording, check glyph or verdict green; states no tamper-evidence, host clock, store immutability; the owner reviewed it (LAND-07) | ✓ VERIFIED | `/compliance/` section "03 21 CFR Part 11 controls": 17 rows (`§ 11.10(a)–(k)`, 11.30, 11.50, 11.70, 11.100, 11.200, 11.300), every "You provide" non-empty (117–382 chars), 8 rows say Qadi does not address it. The three disclosures render above the table ("Qadi provides no tamper-evidence.", "Timestamps come from the host clock.", "Row immutability belongs to your store."); caption cites the eCFR URL and "up to date as of 2026-12-03"; "Not 21 CFR Part 11 support out of the box." kept. Check glyphs on the page: 0; "certification" appears only negated or as the regulation's own § 11.100(c) duty. `[part11-table]` (122 planted cases) and `compliance.spec.ts` (no Allow Green, no Deny red) pass. Owner approval 2026-12-07 ("approved") and re-approval of the two citation changes ("Approve both changes") recorded in 134-11-SUMMARY.md and STATE.md:2027-2028. LAND-07 is still Pending in REQUIREMENTS.md, by design (D-27, orchestrator marks it). |

**Score:** 5/5 truths verified (0 present, behavior-unverified; 1 override applied for the budget figure)

### Plan must-haves (11 plans)

Every plan's frontmatter truths were read against the code and the built site. The ones that are behaviour (motion, reduced motion, pause controls, aria-live, clipboard, 320 px layout) each have a named e2e test that passed in the orchestrator's `pnpm check:pr` run and, for the landing/compare/compliance/index specs, again in the verifier's Firefox/WebKit run.

| Plan | Must-haves | Status | Notes |
|------|-----------|--------|-------|
| 01 budget module and `[landing-budget]` rules | 7 | ✓ (2 via override) | `LANDING_BUDGET` derives `sectionIds` from `pageSections`, `maxSections` 9, `maxRegions` 2, regions `hero-walkthrough`/`arch-scenarios`; self-check 41 cases. The "80% → 6,500/11,000" ceiling rule and the "measured = original figures" record are superseded by D-02b (override); the originals 8,146/14,139 are pinned in `landing-budget.test.ts` as the upper bound. |
| 02 mechanical split | 4 | ✓ | Components in `src/components/landing/`; byte-identical proof is a one-time historical procedure (134-02-SUMMARY). |
| 03 panel and Promise callout | 17 | ✓ | See truths 2 and 4; `[presets]` and the link gate's `#preset=` rule have planted cases. |
| 04 `/packages/` and `joinPackages` | 6 | ✓ | `site-packages.test.ts` passes; vitest guards `landing.js` imports. |
| 05 `/features/`, `/models/`, `[index-count]` | 13 | ✓ | `[index-count]` 8 literals agree, 22 planted cases; backstop 320 px rows pass (`index-pages.spec.ts`, `site.spec.ts`). |
| 06 `/compare/` and `[compare-table]` | 25 | ✓ | Two backstops (320 px table, wrapping item) have passing tests. 7 rows survived the sourcing pass (floor 6). |
| 07 regions server-rendered, pause controls, proof panel | 16 | ✓ | `landing-motion.spec.ts` (11 tests) passes in Chromium, Firefox and WebKit. |
| 08 `SectionHead`, spacing | 5 | ✓ | Hero padding 72/48 px in `Hero.astro`. |
| 09 restructure, guard on | 27 | ✓ | Guard and height spec on; old sections, loops and collapses absent from the built HTML, CSS and JS. |
| 10 contrast, type ramp, 320 px, DoD | 12 | ✓ | DoD Rev 1.35, CCR-QD-550; out-of-bounds files (`packages/`, `.changeset/`, v1.16-owned files, lockfile, manifests) have no diff since `3c36d634`; all seven backstops have passing `site.spec.ts` tests. |
| 11 Part 11 table, owner review | 22 | ✓ | Two backstops pass (`compliance.spec.ts`); owner approval recorded. |

### Prohibitions (judgment tier, non-authoritative verdicts)

| Plan | Prohibition | Verdict | Enforcement |
|------|-------------|---------|-------------|
| 01, 09 | MUST NOT raise a page-length ceiling or region budget to fit copy | Held after one owner-approved rebase (D-02b) | `landing-budget.test.ts` pins ceilings ≤ 7,650/13,200 and < 8,146/14,139 |
| 03 | MUST NOT imply a Promise caller can skip installing `effect` | Not violated | e2e LAND-04 compares the callout's range with `readFacts` |
| 03 | MUST NOT show unchecked landing code or hand-typed SQL | Not violated | doc-examples gate (7 samples, packed tarballs); SQL from `runSqlPromise` |
| 06 | MUST NOT publish a competitor cell without a primary source read on the ship day, nor word a tool's status beyond its docs | Not violated as far as read; flagged: unverified-prohibition, human review recommended | `[compare-table]` requires source, evidence, date; truth and freshness are human item 3 |
| 06 | MUST NOT carry a value judgement in colour or order | Not violated | e2e: every value word in Parchment, data order fixed |
| 09 | MUST NOT make an unproven claim in the hero or section 01 | Not violated as read (no superlative, no named tool, no "removes entirely"); flagged: unverified-prohibition, human review recommended | `[banned-phrase]` scans the page; human item 3 |
| 11 | MUST NOT present the Part 11 table as a compliance/certification/coverage claim | Not violated | `[part11-table]`, owner approval |
| 11 | MUST NOT mark LAND-07 complete before the owner's recorded approval | Not violated | REQUIREMENTS.md LAND-07 `[ ]` Pending; approval recorded |

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `apps/website/src/data/landing-budget.js` | ✓ VERIFIED | `LANDING_BUDGET`, `ceilingOf`; read by the claims gate and `landing-budget.spec.ts`, not by the landing |
| `apps/website/src/components/landing/*.astro` (14) | ✓ VERIFIED | Rendered by `index.astro`; `Features/Models/Roles.astro` removed in plan 09 as planned |
| `apps/website/src/components/landing/Surfaces.astro` | ✓ VERIFIED | Imports `runSqlPromise`; output in built HTML |
| `apps/website/src/data/site-packages.js` | ✓ VERIFIED | Called by `index.astro` and `packages.astro` |
| `apps/website/src/pages/{features,models,packages,compare}.astro` | ✓ VERIFIED | Built to `dist/<page>/index.html` with data-derived content |
| `apps/website/src/data/compare.js` | ✓ VERIFIED | Read by `compare.astro` and `Sits.astro` |
| `apps/website/src/data/part11.js` | ✓ VERIFIED | Read by `compliance.astro`; 17 rows rendered |
| `scripts/lib/website-landing.mjs`, `website-tables.mjs` | ✓ VERIFIED | Called by `check-website-claims.mjs`; self-checks run every invocation |
| e2e specs (landing, landing-motion, landing-budget, index-pages, compare, compliance, site) | ✓ VERIFIED | In the `chromium` project; all pass in the gate log |

### Key Link Verification

| From | To | Via | Status |
|------|----|-----|--------|
| `landing-budget.js` | `landing-content.js` | `pageSections` import | WIRED |
| `check-website-claims.mjs` | `website-landing.mjs` | `runLandingBudgetSelfCheck`, `checkLandingBudget` on `dist/index.html`, `checkIndexCounts` | WIRED (gate output lines) |
| `Surfaces.astro` | `playground/engine.js` | `runSqlPromise` at build | WIRED |
| `check-website-doc-examples.mjs` | `landing-samples.md` | `surface-policy`, `surface-route`, `surface-can`, `surface-sql`, `promise` | WIRED (7 samples match) |
| `index.astro`, `packages.astro` | `site-packages.js` | `joinPackages` | WIRED |
| `features.astro` | `landing-content.js` | `features`, `slugOf` | WIRED |
| `compare.astro`, `Sits.astro` | `compare.js` | groups, rows, `whenNotToUse` | WIRED |
| `compliance.astro` | `part11.js` | rows, disclosures, caption | WIRED |
| `landing.js` | `PauseControl.astro` | un-hides `[data-pause-for]` | WIRED (motion e2e) |

### Data-Flow Trace (Level 4)

| Artifact | Data | Source | Real data | Status |
|----------|------|--------|-----------|--------|
| Hero peer/version/install | `facts.effectPeer`, `facts.version` | `readFacts` (workspace manifests) | yes | ✓ FLOWING |
| Section 02 SQL | `fragment.text`, `fragment.params` | `runSqlPromise` over the preset at build | yes | ✓ FLOWING |
| "All N" counts | `features.length`, `modelCount`, `packageRows.length` | data arrays | yes | ✓ FLOWING |
| `/compare/` cells | `rows[].cells` | `compare.js` | yes | ✓ FLOWING |
| Part 11 table | `rows`, `disclosures`, `PART11_SOURCE` | `part11.js` | yes | ✓ FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Claims gate on current `dist/` (built 11:07 after HEAD `eb31e1cb1`) | `node scripts/check-website-claims.mjs` | exit 0; `[landing-budget]` 9/9, 2/2; `[index-count]` 8 agree; `[compare-table]` 7 rows, 56 cells, 4 loss rows; `[part11-table]` 17 rows | ✓ PASS |
| Phase vitest files | `vitest run test/{surfaces,landing-budget,curated,site-packages,compare}.test.ts` | 5 files, 36 tests passed | ✓ PASS |
| Phase e2e in other engines | Playwright Firefox + WebKit, landing/landing-motion/index-pages/compare/compliance, preview on 4339 | Firefox 92/92; WebKit 91/92 (rail at exactly 960 px) | ✓ PASS (1 WebKit boundary note) |
| Real-font landing height | Playwright against the owner's dev server on 4321 (read only) | 7,509 px at 1440; 13,231 px at 390 | ? see human item 2 |
| Full gate | orchestrator `pnpm check:pr` | exit 0, 20 of 21 steps, mutation skipped; `pnpm website` 536 passed, 2 skipped | ✓ PASS (orchestrator evidence) |
| Mutation run | separate Stryker run | exit 0 after 3,098 s, all eight configs at or above the break threshold 80 (97.08, 99.27, 95.45, 92.44, 98.97, 98.50, 98.74, 94.33), recorded by the orchestrator after verification | ✓ PASS (orchestrator evidence) |

### Probe Execution

Step 7c: SKIPPED. No `scripts/*/tests/probe-*.sh` declared by the phase; its checks are claims-gate families with planted self-checks, run above.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| LAND-01 | 02, 07, 09, 10 | Outcome hero, Get started to quickstart, install line, playground link | ✓ SATISFIED | Truth 1 |
| LAND-02 | 02, 07, 09, 10 | Section 01 the reader's problem; predecessor story to proof | ✓ SATISFIED | Truth 1 |
| LAND-03 | 01, 04, 05, 08, 09, 10 | Index pages with derived counts, curated landing with "All N", no collapse | ✓ SATISFIED | Truth 2 |
| LAND-04 | 03, 09, 10 | Promise path, "no Effect knowledge needed", `effect` a peer | ✓ SATISFIED | Truth 2 |
| LAND-05 | 06, 10 | `/compare/` by architecture, yes/partial/no with notes, date, losses, when-not-to-use | ✓ SATISFIED (freshness at deploy is human item 3) | Truth 3 |
| LAND-06 | 03, 10 | One policy, three surfaces | ✓ SATISFIED | Truth 4 |
| LAND-07 | 11 | Part 11 table, disclosures, eCFR numbers, owner review | ✓ SATISFIED (owner approval recorded; marking is the orchestrator's, D-27) | Truth 5 |

All seven IDs are claimed by at least one plan and map to Phase 134 in REQUIREMENTS.md; no orphaned requirement.

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| (63 changed files) | - | `TBD`/`FIXME`/`XXX`/`TODO`/`HACK`/placeholder | none found | - |
| `scripts/lib/website-tables.mjs` | 367 | `shortcut:` later coordinated clause held only to forbidden verbs (IN-10) | ℹ️ Info | Accepted as AR-134-02; reachable only by editing the owner-approved table |
| `scripts/lib/website-claims.mjs` | 196, 209, 261 | `shortcut:` notes on fact-literal reading | ℹ️ Info | Recorded limits with upgrade conditions |
| `apps/website/src/styles/landing.css` | 373 | rail hidden at `width < 60rem`; WebKit hides it at exactly 960 px | ℹ️ Info | Boundary only; the rail is decorative navigation |

### Human Verification Required

### 1. Real Firefox and Safari

**Test:** Open the landing and the five new or changed pages in real Firefox and real Safari (desktop and iOS); exercise both animated regions, their pause controls, scenario pins and the OS reduced-motion setting.
**Expected:** Regions pause and resume, controls rename without moving focus, reduced motion starts both paused with all content shown, compare and Part 11 tables lay out as in Chromium.
**Why human:** The suite is Chromium-only. Playwright Firefox passed 92/92 and WebKit 91/92 of the phase's specs (the miss is the rail's 960 px boundary), but Playwright WebKit is not Safari, and iOS was not run.

### 2. Landing height under CI fonts and real fonts

**Test:** Measure `scrollHeight` at 1440x900 and 390x844 on the ubuntu CI runner (fonts stubbed) and, after Phase 135's font change, with the real fonts.
**Expected:** Within 7,650 / 13,200 px under the gate's condition; shorter than the original 8,146 / 14,139 px in a real browser.
**Why human:** The verifier measured 13,231 px at 390 with real Google fonts on the dev server, 31 px over the stubbed-condition mobile ceiling (desktop 7,509, under). The gate's condition is the stubbed one (D-02a), so this is a risk for Phase 135, not a failure of this phase's goal: the page is still shorter than before.

### 3. Competitor cells and landing copy, read on the deploy day

**Test:** If /compare/ deploys after 2026-12-07, re-read each cell's source; read the hero and section 01 for unproven claims.
**Expected:** Every cell still matches its source; no superlative, named-tool comparison or "removes entirely" claim.
**Why human:** Freshness and truth of a third-party fact take a wall-clock read the gate deliberately does not do (D-20). Two judgment-tier prohibitions route here.

### 4. A regulated reader on the Part 11 table (optional)

**Test:** A GxP reader reads /compliance/#part11.
**Expected:** No row reads as a coverage or compliance claim; each "You provide" is actionable.
**Why human:** Reader interpretation; the owner's approval, which the roadmap requires, is recorded.

### Gaps Summary

No gap. All five success criteria are met in the built site and held by gates with planted cases and by e2e tests. The one deviation from the plans, the page-length ceilings, is the owner's recorded D-02b decision: the 80% target was not met, the landing is shorter than before, and the rebased ceilings are pinned never to rise. The mutation run was still in progress when this report was written and is recorded as pending. LAND-07 stays Pending in REQUIREMENTS.md until the orchestrator marks it after the gate, as D-27 requires.

---

_Verified: 2026-12-07T10:25:00Z_
_Verifier: Claude (gsd-verifier)_
