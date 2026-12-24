<!-- Merged: the website branch (milestone v1.17) and main (milestone v1.16, shipped and archived) each wrote this file for their own milestone; both are kept below. -->

# Milestone v1.17 (website) — PITFALLS

# Domain Pitfalls

**Domain:** A truth-and-value pass over an existing developer-library marketing and docs site (Astro 7 + Starlight, hand-built landing, brand voice "measured, not asserted"), adding an in-browser playground for an Effect v4 library, and gating docs against what npm ships.
**Milestone:** v1.17 Website — Value and Truth. Runs in the `website` worktree (`../qadi-website`) in parallel with v1.16 (`devtools` branch, phases QD-120..128). v1.17 phases start at 129.
**Researched:** 2026-12-05
**Overall confidence:** HIGH for every pitfall tied to a file in this repo (each cites the file or script read in the `qadi-website` worktree). MEDIUM for playground bundle size and Astro island behaviour: nothing was built or measured (`node_modules` is not installed in the worktree), so those are marked **MEASURE** and belong in the playground phase's first plan.

**Phase labels used below.** The roadmap does not exist yet, so these labels are this file's proposal (see "Phase-Specific Warnings"). Renumber to 129+ when the roadmap is cut.

| Label | Scope |
|-------|-------|
| **T** (Truth + gates) | Every false claim fixed, derived counts, built-site link check, landing API-name check, DoD/AGENTS edits |
| **N** (Docs vs npm) | "Docs track main" banner, doc fences compiled against packed tarballs |
| **V** (Value / landing) | Outcome-led hero, section 01 as the reader's problem, packages, comparison, compliance table |
| **U** (UI/UX) | Scroll-spy, hero code, page length, Arabic wordmark, fonts, header, favicon/og:image |
| **P** (Playground) | In-browser policy playground |
| **D** (Docs content) | Quickstart, walkthrough, Concepts order, missing guides; last, after v1.16 merges |

---

## Critical Pitfalls

Mistakes that cause a false claim to ship again, a failed gate, a rewrite, or a merge that eats the other milestone's work.

### Pitfall 1: Rewriting the hero silently deletes the anchors `check-publish-status.mjs` reads

**What goes wrong:** `scripts/check-publish-status.mjs` finds publish-status prose in `index.astro` by literal strings: `class="mono hero-in d5"` ... `{/* The hero's ambient star-field canvas` and `Every item the roadmap committed to has shipped` ... `>merge gate<`. An outcome-led hero rewrite touches both ends of the first window. The gate reports `[missing-anchor]` and fails `pnpm check` at step 27, near the end of a very long run.
**Why it happens:** The anchors are prose, not markup an author recognises as load-bearing. The version badge (`v0.12.0 · pre-1.0 ... all nine packages on npm`, `index.astro` ~line 214) is exactly what a hero rewrite moves or deletes.
**Consequences:** A red gate at the end of a phase; or an author "fixes" it by keeping a dead sentence just to hold the anchor, or widens the window until it scans unrelated numbers.
**Prevention:** In Phase T, before touching copy, replace the string anchors with explicit markers (`data-publish-status` attributes, or a comment pair) and make the gate read the markers. In the same change, stop writing the version as prose: import it from `packages/core/package.json` in the `.astro` frontmatter so there is no literal to drift. The gate then shrinks to "the markers exist and the rendered value equals the fixed group's version".
**Detection:** `node scripts/check-publish-status.mjs` after the first hero edit. Run it on every V-phase commit, not at the end.

### Pitfall 2: "Derived counts" that are not derivable, or are derived by a regex over prose

**What goes wrong:** The landing page already carries four wrong or unverifiable facts: `24 checks` (the DoD table has 29 steps), `all nine packages` (there are ten under `packages/`; `@qadi/effect-ui` is the tenth), `Node.js 20+` (the workspace floor is `>=22.12.0`, ADR-QD-074), and a `92% mutation` score (PRODUCT.md; Stryker reports are not committed, `reports/` is gitignored except the 2026-09-07 audit). A check built as "grep the page for numbers and compare to X" fails two ways: it flags innocent numbers (`0.5` opacity), or it passes because X is hard-coded in the script.
**Why it happens:** A count has a *source of truth* only if something in the repo states it. Gate count, package count, version, Node floor and coverage thresholds do. An *achieved* mutation score does not; only the break threshold (in `stryker*.mjs`) is in the repo.
**Consequences:** The drift the milestone exists to remove, now with a gate giving false confidence; or a flaky gate the owner disables.
**Prevention:**
1. The page imports counts, not states them. A `site-facts` module in `apps/website/src/data/` computes package count (non-private manifests under `packages/`), version (the fixed group), gate count (rows of the DoD table, the parse `check-dod-table.mjs` already does), Node floor (`engines.node`) and core coverage threshold (vitest config). Pages render those values; there is nothing to compare.
2. A fact with no repo source (achieved mutation score) is not stated live. Cite the enforced *threshold* ("breaks below N", read from `stryker.audit.mjs`) or a dated, labelled measurement.
3. The remaining gate job is to refuse a bare literal: the build check fails if built HTML contains a number-plus-noun from a short closed list (`\d+ (packages|checks|gates|invariants)`) that did not come from the facts module (rendered facts carry `data-fact="..."` and are excluded).
**Detection:** The facts module throws when a source is missing or unparseable. An empty derivation is a failure, not zero (the same "a checker that finds nothing is looking in the wrong place" rule `check-dod-table.mjs` states).

### Pitfall 3: A new gate becomes a new `pnpm check` step, colliding with v1.16 or renumbering the DoD table

**What goes wrong:** AGENTS.md §15: adding a gate means editing `check` and the DoD table together, and `check-dod-table.mjs` fails otherwise; any "gate N" in prose must name its command. v1.17 wants three gates (link checker, landing API-name check, derived-count check) plus the tarball doc gate. v1.16 (`devtools`) is also editing `scripts/check-package-install.mjs`, `scripts/check-house-style.mjs` and `AGENTS.md` (confirmed in `git diff main...devtools --name-only`). Two branches appending steps 30 and 31 conflict in `package.json`, `definitions-of-done.md` and its Change History row. Inserting mid-table renumbers steps and breaks "step N" references (CCR-QD-096: eight references drifted two off).
**Why it happens:** Each gate feels like it deserves its own row. The DoD's own history (28 revisions, most about renumbering) shows the cost.
**Consequences:** A three-file merge conflict that must be re-verified by `check-dod-table.mjs`; a branch green alone and red after merge.
**Prevention:** Add no steps. Fold the checks into existing ones: the link checker and API-name check run *inside* `check-website-build.mjs` (step 26) over the `dist/` it just built, with no second build; the derived-count check is a new section of `check-publish-status.mjs` (step 27, whose TARGETS already include `index.astro`); the tarball fence check replaces the body of `check-website-doc-examples.mjs` (step 25). The DoD change is then a paragraph edit plus one Change History row; no `check` edit, no renumber. If a genuinely new step is unavoidable, append it last (as CCR-QD-483 did) and land it after v1.16 merges, with its id from `scripts/next-id.mjs`.
**Detection:** `node scripts/check-dod-table.mjs` after every edit to `scripts/` or `package.json`. `git diff main...origin/devtools --name-only` at the start of each phase to see which shared files v1.16 has touched.

### Pitfall 4: Compiling docs against packed tarballs and still being ahead of npm

**What goes wrong:** `check-website-doc-examples.mjs` compiles fences with a `paths` map onto `packages/*/src/index.ts` (`PACKAGE_PATHS` in `scripts/lib/extract-code-fences.mjs`): "does this compile against main's source", not "does this work for a reader running `pnpm add @qadi/core`". The tempting fix, "pack and compile against the tarballs", has a trap: a tarball built from main is still not npm. Checked 2026-12-05: `npm view @qadi/core version` is `0.12.0`; `@qadi/effect-ui` is a **404** (never published); the docs already describe 0.13 behaviour (`audit/capabilities.md` line 36: "0.13 writes wire version 3"; `upgrading.md` 0.13 sections). A green tarball gate would pass a quickstart that fails on a real install.
**Why it happens:** Two goals share one word, "published". The milestone goal says "never meets a claim, version or code sample that is false against what npm ships" and also "docs track main".
**Consequences:** A reader runs the Get Started command, hits a type error or a 404, and the "measured, not asserted" promise is gone.
**Prevention:** Make the *fence* the unit of truth, not the page. A fence is `released` (must compile against the last published API) or `unreleased` (compiles against main's tarballs, and its page carries the banner).
1. The tarball gate compiles every fence against tarballs built from main.
2. The quickstart and every fence on a page not marked unreleased also compile against the last-published surface. Do not call the registry from `pnpm check` (`check-publish-status.mjs` forbids it deliberately: "ambient, unreproducible input"). Keep a committed, dated baseline instead: the packed tarballs of the release tag, or the surface file `scripts/surface-diff.mjs` produces. A scheduled non-blocking CI job compares the baseline to the live registry.
3. `@qadi/effect-ui` pages are `unreleased` until it is published. Its install line must not be a copy-paste command that 404s: say "not yet on npm" and show the repo install path.
**Detection:** Manual, before Phase N starts: `npm i @qadi/core@0.12.0 effect` in a scratch dir and compile the Getting Started fences. The size of that diff is the real scope of "docs vs npm".

### Pitfall 5: The tarball docs gate is slow, duplicates `check-package-install.mjs`, and resolves differently from `paths`

**What goes wrong:** `check-package-install.mjs` (1,685 lines) already runs `pnpm build`, `pnpm pack` per public package, extracts into `.package-check/` and compiles a consumer. A second pack in the website gate doubles a multi-minute step. And tarball resolution differs from `paths`: the `exports` map applies, `@qadi/devtools/react` must be a declared subpath, `effect` and `react` must resolve as single-copy peers (packed manifests carry expanded `catalog:peer` ranges and `workspace:^` caret ranges), and the scratch tsconfig `extends ../tsconfig.react-base.json` under TS 7 while the website app pins 6.0.3.
**Consequences:** Minutes added to every PR, or "cannot find module" noise that teaches people to ignore the gate.
**Prevention:** One pack, two consumers. `spec:package` already runs before `spec:website-examples` in `pnpm check`'s order, so the fence gate *reads* the tarballs `check-package-install.mjs` leaves in `.package-check/`, and fails with a clear message when absent (never silently passing, never silently re-packing). Document that coupling in the DoD step-25 paragraph. For running the step alone, call the pack helper when the sandbox is missing (local convenience only). Install into a scratch `node_modules` offline with `file:` tarballs, one `effect` copy, and compile with the workspace's TypeScript. Keep `refuseRawDecisionReads`; it is independent of resolution.
**Detection:** Time the gate before and after. Put an `@qadi/devtools/react` fence and an `@qadi/effect-ui` fence in the first run: subpaths and the unpublished package are where resolution differs first.

### Pitfall 6: The playground evaluates a different thing than production does

**What goes wrong:** Four independent ways:
- **Version skew.** Bundling `@qadi/core` from the workspace (main) while docs and npm are 0.12.0. Main has unreleased breaking behaviour (a deny rule whose condition cannot be established now refuses in `evaluate`, `toPredicate` and `explain`, v1.13). A reader copies a playground policy into 0.12.0 and gets another answer.
- **A full trace shown where the server never sends one.** `@qadi/http` withholds `trace` from client responses (`AccessDeniedPublic`; #179 "a denial's reason reaches no span event"). A playground that renders the whole deny trace as a feature teaches an application shape the docs forbid.
- **Faked ports.** The playground needs `CurrentSubject`, an attribute resolver, relationships and history. Resolvers that always answer hide the fail-closed default (`…None`, `…Unknown`), which is the library's point.
- **Evaluation logic of its own.** Any "helpful" branch (pre-validating, defaulting a missing attribute) is the second evaluation path ADR-QD-004 warns about for `@qadi/promise`.
**Prevention:** (1) One version constant shown in the playground header and tested equal to the facts module (Pitfall 2); when docs are on main the playground says "evaluates with main (unreleased)" and carries the same banner. (2) The playground calls the public evaluator and renders the result; no logic of its own. A test pins that its decision equals a plain Node `evaluate` of the packed tarball for the same inputs (fast-check generators already exist in the catalog). (3) Label the trace as the developer view and say what `@qadi/http` sends instead. (4) Use `@qadi/testing` fixtures for resolvers and include an "unwired resolver" toggle that shows deny, the best ten-second demo of the positioning.
**Detection:** Phase P acceptance test: same JSON in, same decision and trace out as Node running the packed tarball.

### Pitfall 7: User-supplied policy text is untrusted input, and the obvious editor design executes it

**What goes wrong:** An "edit a policy" box invites a TypeScript editor. Evaluating TypeScript needs `eval`, `new Function` or a bundler in the page: arbitrary code in the `qadi.dev` origin. Shareable links (`#policy=...`) make it XSS-shaped: a crafted link runs for the recipient. A JSON policy is untrusted structured input too: Qadi's rule is that it is decoded only through `untrustedDecoder` (AGENTS.md §7a) because a deeply nested payload once raised a raw `RangeError` from Schema recursion (INV-QD-305). A playground that calls `JSON.parse` then `Schema.decodeUnknown` itself, or decodes a URL fragment, reopens that bug in the one place hostile input is certain.
**Why it happens:** Effect-ecosystem demos edit code; copying that shape is natural. `UNTRUSTED_DECODE_BUDGET` counts decode tokens only in `packages/*/src`, so `apps/website` is unprotected.
**Prevention:** No code execution. The editable surface is JSON policy plus JSON subject, decoded through core's public codec/`untrustedDecoder` seam (if no public seam exists for this, that is a finding for core, not a reason to hand-roll). Offer examples in a dropdown and show the TypeScript builder form as a read-only compiled fence. Cap input size (for example 20 KB) before decoding. URL state stores the example id plus subject JSON, never raw policy text, or decodes through the same guarded path and falls back to the default. Render outputs as text nodes (a policy name is user text, so no `innerHTML`). Evaluate in a Web Worker with a `terminate()` timeout so a pathological policy cannot freeze the page, which also keeps `effect` out of the main bundle. Ship a CSP with no `unsafe-eval`; the build then proves nothing needs it.
**Detection:** Test a 50,000-level nested array and a multi-megabyte string: both produce an error row, not a hang or a `RangeError`. `grep -n "eval\|new Function\|innerHTML" apps/website/src` is empty for playground code.

### Pitfall 8: Two milestones editing the same files, and the `.planning/` shared-file conflict

**What goes wrong:** v1.16 ends with plan 120-14 (`sourceFromStream` docs) and the 0.13 upgrade notes in `docs/packages/devtools.md` and `docs/reference/upgrading.md` (already changed on `devtools`). v1.17's docs phase rewrites the same pages. `AGENTS.md`, `check-package-install.mjs` and `check-house-style.mjs` are touched by both. `.planning/STATE.md` (1,900+ appended lines), `ROADMAP.md` and `PROJECT.md` conflict whenever both branches append. `scripts/next-id.mjs` shares reservations across worktrees only for ids you request; hand-picked ids collide.
**Prevention:**
1. Keep the stated sequencing: docs-content phase (D) last, after v1.16 merges. Do not pre-edit `devtools.md`, `upgrading.md` or `effect-ui.md`; keep a list of needed fixes.
2. Rebase `website` on `main` after each v1.16 merge, before each phase, not at the end.
3. Never hand-pick `CCR/ADR/BEH/INV` numbers: run `node scripts/next-id.mjs CCR` every time.
4. Phase ids are 129+; never reuse 120-128; use decimals for inserted work.
5. Treat `STATE.md` and `ROADMAP.md` conflicts as append-only: keep both sides in order, never "ours".
6. After a merge touching `check-package-install.mjs`, re-run that gate: a clean textual merge can still break its `make*Feed` probe list.
**Detection:** `git fetch && git diff main...origin/devtools --name-only` at phase start; `git merge --no-commit --no-ff origin/devtools` as a dry run before a PR.

---

## Moderate Pitfalls

### Pitfall 9: The hero over-claims or drowns in internal vocabulary
**What goes wrong:** Outcome-led copy tempts adjectives the brand forbids ("secure", "bulletproof", "provably", "never leaks"). Existing copy already slips once: the `toPredicate` feature card says the two interpreters "provably agree" (they are property-tested, not proven). The opposite failure is the current framing: leading with "schema-derived Policy ADT" (PRODUCT.md's differentiator), which is the maintainers' point, not the reader's problem.
**Prevention:** The hero states the problem removed in the reader's terms ("a missing check becomes a denied request, not an open door"), proves it with one real compiled sample and one number from the facts module, and says what it costs (needs Effect v4, pre-1.0). Keep a banned-word list checked in review and by Pitfall 11's phrase gate: `provably`, `guarantee`, `secure`, `bulletproof`, `enterprise-grade`, `battle-tested`, `compliant`, `certified`. "Fail-closed" is allowed because it is a tested behaviour; "safe" is not. Section 01 becomes the problem, so the numbered watermarks renumber together (DESIGN.md: "the numbering is real"): markup, watermark and the `SiteNav.astro` list, plus the ids `landing.js` scroll-spy targets.
**Phase:** V.

### Pitfall 10: Comparison and "when not to use" make claims about other tools that go stale or are wrong
**What goes wrong:** A wider comparison puts factual statements about other projects on the page, owned by nobody. One wrong cell costs more credibility than the table earns.
**Prevention:** Compare on design axes (where policy lives, how decisions are typed, what a missing resolver does, runtime), not competitor feature lists you cannot keep verified. Every cell about another tool cites that tool's docs and carries a "checked on" date; include only tools whose docs were read this milestone. "When not to use Qadi" is limited to what the repo proves: Effect v4 is a peer dependency (`@qadi/promise` hides Effect from callers but does not remove it from the bundle), pre-1.0 with breaking minors, no policy server or admin UI, TypeScript only, `@qadi/effect-ui` unpublished. State the Promise path's limits as plainly as its strengths.
**Phase:** V.

### Pitfall 11: The compliance table reads as a compliance claim
**What goes wrong:** A "Part 11 control -> Qadi provides / you provide" table is the strongest version of what PRODUCT.md and DESIGN.md forbid ("never design a badge, seal, or checkmark that implies certified or compliant"). Check icons in a "provides" column, verbs like "satisfies", "meets", "ensures", or a section number mapped to a feature without saying it is a technical capability, are each enough. No gate checks the forbidden words (a grep of `scripts/` finds none).
**Prevention:** Rows are sentences about capability using "supports" or "records", and the "you provide" cell is never empty (a row with nothing for you to provide is an over-claim). No check glyphs and no green (Allow Green is meaning-locked to verdicts, the Two-Accent Rule). Cite regulation section numbers exactly, and the Qadi invariant or behaviour that backs each "provides" cell (`INV-QD-051` to `INV-QD-055`, BEH ids) so every cell is traceable. Keep `hasSignature` honest: it is trust-on-presence, so the "you provide" for signature verification is the whole of it. Add a phrase gate in the build check: fail on `compliant|certified|validated|compliance-ready` outside an allowlist of exact negated sentences (the existing "not a compliance certification" lines). The owner reads the table before it ships; this is not a decision to take autonomously.
**Phase:** V (content), T (the phrase gate).

### Pitfall 12: The playground bundles all of Effect into the landing page
**What goes wrong:** `@qadi/core` peers on `effect` and uses Schema and the runtime: heavy for a page whose LCP is already hurt (8,234 px desktop, 14,383 px mobile, six animated regions, a 1,296-line `landing.js`, a Google Fonts render path). An island on `/` makes every visitor pay for a feature few use. **MEASURE** before deciding.
**Prevention:** The playground lives on its own route (`/playground/`). The landing page shows a static, build-time-rendered result (a compiled fence plus its real decision/trace generated by running the packed library in Node) and links out. On the playground route, load the evaluation worker on first interaction. Add a bundle-size budget to the site build check (fail if the landing page's JS grows past a recorded figure; `examples/effect-ui-newsroom/test/Bundle.test.ts` is the precedent). `astro.config.mjs` has no UI-framework integration today; do not add `@astrojs/react` for one island. A vanilla module plus a worker needs none, and avoids React-version friction with Starlight.
**Phase:** P (budget set up in T).

### Pitfall 13: SSR and hydration surprises in the playground
**What goes wrong:** Astro renders on the server: any module-scope `window`, `localStorage` or `Worker` use throws at build. A client DOM that differs from server HTML flashes. Non-determinism (timestamps, durations in the trace) makes the static build output differ from the live output: "the playground shows different results" at the pixel level.
**Prevention:** Server-render the whole shell (form, default example, default result computed at build time); the client script only upgrades it, so the default case works without JS. Keep wall-clock durations out of the displayed trace (normalised or omitted). Touch browser APIs only inside the client entry. A build-time test asserts the server-rendered default result equals the client module's result for the same input.
**Phase:** P.

### Pitfall 14: Editor accessibility, or a code editor that is not one
**What goes wrong:** Monaco and CodeMirror are heavy and, by default, trap Tab (WCAG 2.1.2), have weak screen-reader semantics, and bring their own themes that break the brand tokens. Colour-only error marking fails 1.4.1; a silently updating result region fails 4.1.3.
**Prevention:** Labelled `<textarea>`s for policy JSON and subject JSON, a "Run" button and `Ctrl+Enter`, no custom editor. Errors as text with the JSON path from the decoder's refusal, in an `aria-live="polite"` region; move focus to the result heading on run. Allow/Deny conveyed by word and shape, not only colour. Visible brand-teal focus ring at 3:1 on Ink. Check the sticky nav does not cover a focused control (WCAG 2.2 SC 2.4.11; the site's stated target is 2.1 AA, so treat that as good practice, not a gate).
**Phase:** P.

### Pitfall 15: Playground examples and docs fences diverge
**What goes wrong:** The playground ships example policies as JSON; docs show the same policies as TypeScript builders. Nothing links them, so an API rename updates one and not the other: the project's founding defect (two independent representations of one policy).
**Prevention:** One source. Define each example once as a TypeScript builder in a module the docs gate also compiles; the build serialises it through the library's own encoder into the JSON the playground loads, and the displayed fence is the same module's text. An API rename then fails the docs compile gate and the playground cannot hold a stale example. Each example records its expected decision and a Node golden test checks it.
**Phase:** P (design), N (gate coverage).

### Pitfall 16: The "docs track main" banner is added but lies
**What goes wrong:** A site-wide banner is true for some pages and false for others (Getting Started and `core` describe 0.12.0; `effect-ui` and the 0.13 notes do not). A blanket banner teaches readers to ignore it. Its own version literal becomes the next unchecked number. The sidebar label `Upgrading to 0.11` already disagrees with the page, which has 0.13 sections.
**Prevention:** A required per-page frontmatter field `availableIn: "0.12.0" | "unreleased"` in `content.config.ts` (the build fails when it is missing), rendered by a Starlight component override; the banner shows only on `unreleased` pages and takes the latest published version from the facts module. Rename the Upgrading sidebar entry to an unversioned label.
**Phase:** N.

### Pitfall 17: The landing API-name check cannot tell prose from code, or a name from a signature
**What goes wrong:** `landing-content.js` has names in code strings, `api:` fields (`"obliged · onObligations"`, `"@qadi/testing"`, `"QadiProvider · Can"`), arrows and demo expressions. A renamed export is caught; a real name with wrong arguments is not, and that is the class of landing code-sample error the milestone lists.
**Prevention:** Two layers. (1) Names: extract identifiers from the `api` fields and code strings and compare to the public exports, reusing `scripts/lib/surface-scan.mjs` (gate 13 already knows the surface), never a second list. (2) Samples: code shown on the landing page becomes a compiled fence: put it in a `.ts` file the doc-example gate compiles and import it into the page as raw text, so the displayed text is the compiled text. The hero's typed-animation source, tokenised by hand in `codeColors`, is where samples currently hide from compilation.
**Phase:** T.

### Pitfall 18: A built-site link checker that is slow, flaky or misses what matters
**What goes wrong:** Checking external URLs in `pnpm check` puts the network in the gate (against `check-publish-status.mjs`'s own rule). Checking only `<a href>` misses fragments (`/docs/reference/upgrading/#013-...` on a 1,989-line page whose headings change), `og:image`, favicon, sitemap and RSS. Starlight uses trailing slashes and the `site: https://qadi.dev` base, so absolute `qadi.dev` URLs are not resolved locally.
**Prevention:** Internal links only, inside `check-website-build.mjs` over `dist/`: every root-relative or `https://qadi.dev` `href`/`src` resolves to a file, every `#fragment` exists as an `id` in the target HTML, and an empty `dist/` is a failure, not a pass. A small Node walker is enough; add no dependency. External links go to a separate non-blocking scheduled job.
**Phase:** T.

### Pitfall 19: Fixing wrong examples by making the fence compile, not by checking the claim
**What goes wrong:** A fence that compiles can still mislead (the repo found this with raw decision reads: compiling cannot tell a stale allow from a correct one). A quickstart that compiles against main may need Layers or imports the prose never mentions, so copy-paste fails at runtime or in the user's TS config.
**Prevention:** The quickstart is executed, not only compiled: a script runs it in Node against the tarball and asserts the printed decision, and that script's source is the page text (Pitfall 15's one-source rule). `refuseRawDecisionReads` keeps covering fences importing `@qadi/core|react|effect-ui`; extend its import pattern if a fence imports `@qadi/promise`.
**Phase:** D (with N's gate already in place).

---

## Minor Pitfalls

### Pitfall 20: The Arabic wordmark is set in a Latin monospace face with letter-spacing
**What goes wrong:** `قاضي · the judge` (`SiteNav.astro` lines 47 and 88, and the footer) renders in IBM Plex Mono, which has no Arabic glyphs, so each OS falls back to a different face. Inherited `letter-spacing` (0.06-0.08em) breaks Arabic's cursive joining, so letters detach. The mixed string with a middle dot reorders under bidi.
**Prevention:** Separate elements: `<span lang="ar" dir="rtl">قاضي</span>` with `letter-spacing: 0`, then the Latin tagline as its own span (`<bdi>` if kept inline). For the face, either an Arabic subset of only these letters (`IBM Plex Sans Arabic` with `&text=` or a `unicode-range`), or an inline SVG path with `role="img"` and an `aria-label`, which needs no font request and has no fallback variance. Record the exception in DESIGN.md (a fourth face breaks "three faces, three fixed jobs"). No curved ornament around it (Angles-Not-Circles).
**Phase:** U.

### Pitfall 21: Reduced motion is handled in JS only, and the hero rewrite makes motion the content
**What goes wrong:** `landing.js` reads `matchMedia("(prefers-reduced-motion: reduce)")` for its loops, but CSS animations (`hero-in d5`, `barGrow`, the star rotation) are separate. WCAG 2.2.2 (Level A) needs pause/stop for auto-moving content over five seconds shown beside other content; the site has pause buttons for the marquee, hero art and arch trace, and six auto-animated regions is the standing problem. The new danger: putting the hero's *meaning* in the typed-code animation, so with JS off, reduced motion on, or in a crawler the first screen is empty and LCP is the last typed character.
**Prevention:** Headline, subline, CTA and the complete code sample are in the server HTML; animation only decorates (the sample starts fully rendered, replay is opt-in). Add `@media (prefers-reduced-motion: reduce)` for every CSS `animation:`. Cut auto-animated regions (target two, each with a pause control) rather than adding pause buttons to six. The LCP element must be server-rendered text. Run Lighthouse on the mobile profile once per phase (a review step, not a gate).
**Phase:** U (and V when the hero is rewritten).

### Pitfall 22: Page length gets worse because V adds sections while U removes them
**What goes wrong:** V adds Promise path, effect-ui, a wider comparison, "when not to use", the compliance table and a reader-problem section 01; U wants a page shorter than 8,234 / 14,383 px. Done by separate plans, each wins locally.
**Prevention:** Decide the section list and a budget in V's first plan, before writing copy. Put depth on dedicated pages (`/compare/`, `/playground/`, Compliance, package pages), and keep the landing to a one-screen summary plus a link per topic. A cheap build-check guard counts `<section` elements and animated regions in `index.html`; pixel height stays a manual review item. `index.astro` is 845 lines of inline `style=`, so do not mix a restyle with a content move in one commit.
**Phase:** V and U together.

### Pitfall 23: Scroll-spy overlap and hero code wrap are fixed at one viewport
**What goes wrong:** The known issues are viewport-specific; a fix checked at 1440 and 390 regresses at 1280, 1024, 768 or 200% zoom.
**Prevention:** Verify at 1440, 1280, 1024, 768, 390 and 200% text zoom (WCAG 1.4.4, 1.4.10). For code: `white-space: pre; overflow-x: auto` in a focusable (`tabindex="0"`), named scroll container, not wrapping and not font below 12px (DESIGN.md's code scale is 12-13px). Dimmed code is a contrast defect: keep body/code text at 4.5:1 or better on Void.
**Phase:** U.

### Pitfall 24: Favicon and og:image restate numbers or break the shape rule
**What goes wrong:** An og:image with "v0.12.0 / 24 gates" baked in is an unreachable copy of a derived fact; a circular crop of the star breaks Angles-Not-Circles; a relative `og:image` URL is ignored by crawlers; Starlight pages need it through `head` config.
**Prevention:** One static 1200x630 PNG with wordmark and tagline only, no counts or versions; absolute URL from `site`; `twitter:card=summary_large_image`; an SVG favicon plus a 180px apple-touch PNG, both the eight-point star polygon. The link checker (Pitfall 18) resolves these paths in `dist/`.
**Phase:** U.

### Pitfall 25: PRODUCT.md and DESIGN.md become the next stale documents
**What goes wrong:** They already say "nine packages", "Starlight 0.41.7" (installed `0.42.10`), "39 pages", "no live in-browser policy evaluator exists yet" (false the day the playground ships) and "three faces". `check-publish-status.mjs` reads only PRODUCT.md's "Capabilities and Constraints" window, and only for versions.
**Prevention:** Each phase's definition of done includes PRODUCT.md and DESIGN.md edits in the same commit as the behaviour they describe. Do not restate dependency versions in prose; point at `package.json`. Include PRODUCT.md in the facts check for package count.
**Phase:** every phase; verify in T.

### Pitfall 26: A third-party font render path on every page
**What goes wrong:** `HeadFonts.astro` pulls Google Fonts for the landing, Compliance and blog, while docs use Starlight's chrome (the "blog fonts" and "consistent header" items). An Arabic face or a playground font adds more third-party requests, and the blog may use a different weight list.
**Prevention:** Decide once: self-host the families as `woff2` with `font-display: swap` and preload the two used above the fold, which also removes a third-party disclosure for a site about audit and compliance. If the CDN stays, keep it behind the single `HeadFonts.astro` component and also wire it into Starlight's `head` config.
**Phase:** U.

---

## Phase-Specific Warnings

| Phase | Topic | Likely Pitfall | Mitigation |
|-------|-------|----------------|------------|
| T | Corrections | Fixing a number in place (24, nine, Node 20+) | Pitfalls 2 and 25: facts module, page imports it, gate refuses bare literals |
| T | Gates | New `pnpm check` steps colliding with v1.16 | Pitfall 3: fold into steps 25, 26 and 27; DoD paragraph edit only |
| T | Gate anchors | Hero rewrite breaks `check-publish-status` anchors | Pitfall 1: marker attributes first, before V |
| T | Compliance wording | No phrase gate exists | Pitfall 11: allowlist-based phrase check in the build gate |
| T | API names and samples | Names pass, signatures wrong | Pitfall 17: compile landing samples; reuse `surface-scan.mjs` |
| T | Link checker | Network in the gate; fragments unchecked | Pitfall 18: internal only, over `dist/`, ids checked |
| N | Docs vs npm | Tarball gate passes while npm is behind; `effect-ui` 404 | Pitfall 4: per-fence released/unreleased, committed baseline. **Research flag: run the 0.12.0 scratch compile first** |
| N | Gate cost | Second pack; resolution differs from `paths` | Pitfall 5: reuse `.package-check` tarballs |
| N | Banner | Blanket banner lies | Pitfall 16: per-page `availableIn`, required in the content schema |
| V | Hero and copy | Over-claiming, jargon | Pitfall 9: banned-word list, the reader's problem first |
| V | Comparison | Wrong or stale claims about other tools | Pitfall 10: design axes, cited, dated |
| V | Compliance table | Reads as a compliance claim | Pitfall 11: "supports", non-empty "you provide", owner review |
| V + U | Length | Added sections vs page-height goal | Pitfall 22: dedicated pages, section budget first |
| U | Motion | Meaning lives in JS animation | Pitfall 21: full SSR hero, CSS reduced motion, fewer regions |
| U | Wordmark | Latin mono plus letter-spacing on Arabic | Pitfall 20: own span, `lang=ar`, SVG or subset font |
| U | Responsive, assets | Fixed at one viewport; og numbers | Pitfalls 23, 24, 26 |
| P | Version, trace | Playground disagrees with server and npm | Pitfall 6: one version constant, no logic of its own, trace labelled |
| P | Input | Executing or mis-decoding user text | Pitfall 7: JSON only, guarded decode, worker, size cap, CSP. **Research flag: confirm a public decode seam exists in core** |
| P | Bundle | Effect on the landing page | Pitfall 12: own route, worker, bundle budget. **Research flag: MEASURE** |
| P | SSR and editor | Hydration mismatch, inaccessible editor | Pitfalls 13, 14 |
| P | Examples | Playground examples drift from docs | Pitfall 15: one source |
| D | Docs content | Edits collide with v1.16; examples compile but fail at runtime | Pitfalls 8, 19: last, after v1.16 merge; execute the quickstart |

**Suggested order and rationale:** T, then N, then V and U (U's page budget is decided in V's first plan), then P, then D. T first because it makes later copy changes safe (markers, facts module, gates). N before V so the quickstart CTA points at something verified. P after the hero so the landing links to a route that exists. D last by the milestone's own constraint.

**Research flags (deeper research likely needed):**
- **N:** how to hold a released-version baseline without the registry (tag tarballs vs the surface file); the 0.12.0 scratch compile that sizes the problem.
- **P:** a public untrusted-decode entry for policy JSON in `@qadi/core`; measured bundle size of `effect` plus `@qadi/core` in a worker; whether Astro 7 handles a worker entry without extra plugins.
- **V:** owner review of the Part 11 table; not something research can close.
- **T, U, D:** standard patterns, no further research.

## Sources

- `/Users/mohammadalmechkor/Projects/Perso/qadi-website/.planning/PROJECT.md` (Current Milestone v1.17, parallel-milestone statement). HIGH.
- `/Users/mohammadalmechkor/Projects/Perso/qadi-website/apps/website/PRODUCT.md` and `DESIGN.md` (brand voice, compliance constraints, Two-Accent, Angles-Not-Circles, WCAG 2.1 AA). HIGH.
- `/Users/mohammadalmechkor/Projects/Perso/qadi-website/AGENTS.md` §6, §7a, §11, §12, §15. HIGH.
- `scripts/check-publish-status.mjs`, `check-website-build.mjs`, `check-website-doc-examples.mjs`, `check-package-install.mjs`, `scripts/lib/extract-code-fences.mjs`, `scripts/lib/raw-decision-read.mjs`, `scripts/next-id.mjs`, `spec/process/definitions-of-done.md` (anchors, `PACKAGE_PATHS`, no-registry rule, DoD steps 25-29), all under the `qadi-website` worktree. HIGH.
- `apps/website/src/pages/index.astro`, `src/data/landing-content.js`, `src/scripts/landing.js`, `src/components/SiteNav.astro`, `HeadFonts.astro`, `astro.config.mjs` (24 checks, nine packages, Node 20+, "provably agree", Arabic tagline, letter-spacing, no UI-framework integration). HIGH.
- `npm view @qadi/core version` returned `0.12.0` and `npm view @qadi/effect-ui` returned 404, both on 2026-12-05. HIGH (point in time).
- `git diff main...devtools --name-only` in the main `qadi` checkout: v1.16 touches `AGENTS.md`, `check-package-install.mjs`, `check-house-style.mjs`, `devtools.md`, `upgrading.md` and `.planning/{STATE,ROADMAP,PROJECT}.md`. HIGH (snapshot; re-run before each phase).
- WCAG success-criterion numbers (1.4.1, 1.4.4, 1.4.10, 2.1.2, 2.2.2, 2.4.11, 4.1.3) cited from memory, not re-read from W3C. MEDIUM.
- Playground bundle size, Astro 7 worker handling and Starlight 0.42 override behaviour were not measured or looked up. LOW until Phase P does.


---

# Milestone v1.16 (devtools enhancement, shipped) — PITFALLS

# Domain Pitfalls

**Domain:** Devtools enhancement for an Effect v4 authorization library (milestone v1.16: redaction, re-authorized streams, shadow-root island, replay/diff/who-can/view-as, `@qadi/cli` + MCP, Playwright/axe)
**Researched:** 2026-12-04
**Overall confidence:** HIGH for repo-derived findings (read from source, `effect@4.2.0` in `node_modules`, and this project's retrospective); MEDIUM for browser/SSE platform behaviour (established practice, not re-verified against a spec this session); HIGH for MCP transport/tool rules (read from the MCP 2025-06-18 spec).

How to read this: phases are the nine in `.planning/devtools-enhancement/index.html` (1 Data plane, 2 Model, 3 Island, 4 Presets/production, 5 Explaining, 6 Policy work, 7 Exploring, 8 CLI/MCP, 9 Verification). "Scope P3" means problem P3 in that document. Pitfalls are ranked by what they cost to fix after the fact. The project's core value ("never wrong and never silent") is the test applied to each one: a pitfall is Critical when it makes the devtools wrong or silent about a decision, or when it moves authorization data across a boundary nobody chose.

## Critical Pitfalls

### C1: Redaction applied at the wrong layer, with the wrong polarity, or once for every audience
**What goes wrong:** Redaction ships but a path still leaks, or it works and silently destroys data another consumer needs.
**Why it happens:** `SinkRecordFields.ts` carries `resource`, `policy`, `subject`, `trace` and the reason "to every sink, with no projection". Redaction has at least six exits, and a design that covers three of them looks finished:
- the sink record (`resource`, `subject.attributes`, `policy`);
- the explanation `trace` (it names attributes and, in places, values);
- `reason` strings and `thrownMessage`/`causeMessage` text inside failures;
- port spans (`qadi.subject_id`, resource ids) and metric labels;
- the HTTP body (`AccessDenied.trace` is already projected away by `AccessDeniedPublic`, a precedent to reuse);
- every export the new UI adds (see M1).

Three design errors recur in this class of feature:
1. **Denylist polarity.** "Erase `resource.body`" leaks the next field somebody adds to a resource. A resource crossing a trust boundary should be allowlisted (keep ids and declared attribute names) with everything else erased.
2. **One `Redaction` for all sinks.** The scope says redaction runs "before any sink". `@qadi/audit` is also a sink and needs full fidelity for a compliance trail, and the devtools stream needs the opposite. A single global value either destroys the audit trail or leaves the stream unredacted. Redaction must be per sink (per audience), declared where the sink is attached.
3. **The `erased` list is itself data.** `erased: ["subject.attributes.hiv_status"]` tells every viewer which attributes exist. List a class ("attributes: 3 erased") unless the path names are policy-public.

Also: hashing ids "so they still correlate" with an unsalted hash of a low-entropy id (email, integer id) is reversible by enumeration. Use a keyed hash (WebCrypto HMAC, not `node:crypto`, which `no-node-builtin-import` refuses) or do not hash. And the v1.13 decision cache keys on a bounded snapshot of the *real* question (F2), so redaction must be a projection at the sink boundary, never a rewrite of the value the evaluator and cache see.
**Consequences:** A property test passes on the fields it enumerates while a trace node, a `reason`, or a hydration payload carries the value. Or the audit trail loses the facts it exists to keep and nobody notices until an incident.
**Prevention:**
- Make redaction a closed value with one projection function that every record exit calls (sink emit, `SinkCodec`, `decisionRecordFor`, HTTP, MCP, export). `SinkEmit` already owns every sink record (ARCH-54), so apply it there, per sink.
- The property test must be generative over the whole record schema (fast-check arbitrary derived from the `SinkRecordFields` struct), not over a hand-listed path set: "for any record and any Redaction, the encoded output contains no erased value as a substring anywhere". Substring search over the JSON text catches trace and reason leaks a path walk misses.
- Server preset without a `Redaction` value must not compile (type pin) and a preset in a production configuration must refuse at layer build, not at first request.
- Add `erased` and the new ids once, to the single `Schema.Struct` in `SinkRecordFields.ts` (ADR-QD-135) and bump `WIRE_VERSION` once (ARCH-85). Do not add them in the class, the wire struct and the projection separately: that is the exact defect ADR-QD-135 was written against.
**Detection:** A new field on `Resource` appears in the devtools stream with no code change. A stream capture contains a value you can grep from the test fixture. Audit rows have `erased` entries.
**Phase:** 1 (record fields, projection, per-sink declaration, property test). Phase 4 re-checks it through the preset.

### C2: The span-event leak is wider than `qadi.reason`, and the scope's first fix does not work
**What goes wrong:** The fix lands, a test goes green, and denial text still reaches Effect DevTools and every OpenTelemetry exporter.
**Why it happens (verified in source):**
- `Lifecycle.ts:175` emits `Effect.logDebug("qadi: policy denied")` annotated with `qadi.subject_id` and `qadi.reason`, inside the `qadi.evaluate` span.
- In `effect@4.2.0` (`internal/effect.js`, `tracerLogger`), the default logger set is `{defaultLogger, tracerLogger}`. `tracerLogger` copies **every** log annotation into the attributes of `span.event(...)`, adds `effect.cause` (the pretty-printed cause) when there is one, and uses the **log message as the event name**. It skips only when there is no span or the span has ended.
- So the scope's first option, "keep the reason out of annotations and put it in the message body", does not fix anything: the message becomes the event name. The second option, "write the line outside the span", only helps if no span is current at that point. In `@qadi/http` the request span is current, so the line would land on the request span instead.
- The default minimum log level is Info, so the leak is Debug-only by default, which is why nobody saw it. It also reaches any host that turns Debug on to investigate a denial, which is exactly when a developer is looking at personal data.
- Every other log line the library emits (the `decideEach` path, sink failure reports, port failures, `thrownMessage` text) has the same property: annotations and the `effect.cause` pretty text go onto whatever span is current.

**Consequences:** An APM vendor stores denial reasons (which can include attribute values) under a retention policy nobody chose. This affects every user with a tracer, not only devtools users, so it is a security fix to ship separately.
**Prevention:**
- Phase 1 opens with a failing test: collecting tracer + default loggers + `MinimumLogLevel` Debug, deny a request, assert no span event carries `qadi.reason`, the reason text, or `effect.cause` text. Run it under both logger configurations (default set, and `Logger.layer([...])` without `tracerLogger`).
- Fix at the emission site: wrap the denial `logDebug` so the logger set for that one call excludes `Logger.tracerLogger` (it is a public export in 4.2.0; `Logger.CurrentLoggers` is a `Context.Reference`, so `Effect.updateService` on it is local to the call). The line still reaches the host's own loggers, which is the intended channel. State in the spec that a log backend is a destination the host chose, and a span is not.
- Keep it under `SPAN_KEY_LITERAL_BUDGET`: the key stays declared once in `EvaluationSpan.ts`.
- Add a canary in `v4-api-smoke.test.ts` pinning that `tracerLogger` is in the default logger set and exports as `Logger.tracerLogger`, so an Effect upgrade that changes either fails loudly (the same pattern as the `String(cause)` canary from v1.8).
- Do the same audit for `effect.cause`: failures from `attributeResolver` that quote host values must not ride an annotation onto a span.
**Detection:** Effect DevTools or a Jaeger span detail shows an event "qadi: policy denied" with attributes. A log search for `qadi.reason` in the tracing backend returns rows.
**Phase:** 1, first plan, before any other devtools work (the owner already decided this order). Confidence HIGH.

### C3: Devtools reachable in production because the library cannot read `NODE_ENV`
**What goes wrong:** The dock, `instrument`, or the stream route is live in a production build, because the only mechanism the project's own rules allow for "is this production?" is missing.
**Why it happens:** AGENTS.md §6 forbids `process.env` in source, and the library is runtime-neutral. So `if (process.env.NODE_ENV !== "production")` is not available, and a naive `enabled` option defaults to whatever the author thought. The example already ships the dock and `instrument` on in production builds (`Shell.tsx:55-56`), and the README documents a dev-only bug the production-build e2e cannot catch.
**Consequences:** `instrument` exposes every guard's policy and resource to any script on the page (an XSS gadget). The stream route streams customer records to anyone who ever held `devtools:read`. "Loaded on demand" is not a control: the chunk is a static asset anyone can request. The control is the data route.
**Prevention:**
- Production safety is a property of the data route, not the UI bundle. The server preset refuses to build its layer unless it is given a `Redaction`, a permission, and (if the host declares production) an explicit `allowInProduction` that names what is exposed. A missing value is a typed construction failure, not a runtime default.
- Make "production" a host-declared input (an option the example derives from its bundler's `define`), plus package `exports` conditions (`development` / default) so a production bundle resolves to a no-op stub. Both are checkable; an ambient read is not.
- The Phase 4 e2e asserts, against the production build, three things: no dock chunk is requested before the toggle, the `instrument` hook and its `globalThis` registry are absent, and the stream route returns 403 without the permission. Add a bundle-content assertion (grep the built output for a sentinel string that only the dock contains), since a variable-specifier `import()` defeats dead-code elimination silently.
- The on-demand toggle must re-check the permission on the server for the data, never trust a client flag.
**Detection:** A production bundle contains the sentinel. `globalThis` has a Qadi instrumentation key on a production page. `/__qadi/...` answers 200 anonymously.
**Phase:** 1 (route refuses without a Redaction), 4 (preset, on-demand loading, example gating), 9 (production-build e2e). Confidence HIGH.

### C4: View-as becomes an impersonation hole or a data-exposure oracle
**What goes wrong:** "See the page as user X" turns into a path that evaluates, caches, logs or fetches as user X for real.
**Why it happens:** Four distinct mechanisms, any one of which is a hole:
1. **A server route that evaluates as an arbitrary subject.** The scope allows "local evaluation or a permission-gated route". The route variant is an oracle: anyone with the permission can ask "what would admin@corp see?" and learn subject existence and entitlements. Do not build it for production.
2. **Real resolvers run for the other subject.** `evaluate` as subject X calls `AttributeResolver`, `RelationshipResolver` and `DecisionHistory` with X's id against the live stores. The viewer now causes reads of X's data. The existing `Simulation.ts` already sidesteps this by evaluating through the sealed `evaluationEnvironment` with fixtures; view-as must use the same sealed environment, never the host's live layer.
3. **Pollution of real records.** The evaluation writes to the real `DecisionLog`, metrics, audit sink and decision cache (and `SignatureHistory`/rate counters), attributed to X. The audit trail then says X did something.
4. **Subject leakage in the client.** A hydration seed is never served to another subject (INV from v1.13 F3). View-as that swaps the subject key on a hydrated page can show server-seeded allows meant for the real user as if they were X's, or the reverse. `/__decide` is "the session's own subject" by design and must never be reused with a different one.
**Consequences:** An authorization tool with an impersonation feature is a finding in any pen test. A developer "views as admin", sees a button, ships the wrong policy because the view showed a seeded allow.
**Prevention:**
- Dev only, and eliminated by build condition and refused by the server preset in production (same mechanism as C3); no runtime flag alone.
- Local evaluation only, through `evaluationEnvironment` with a closed shadowing union that shadows the sink, cache, metrics, and ports. Add a test that a view-as run increments nothing in the real log/metrics and calls no live port.
- Every view-as surface is wrapped in a banner owned by the shadow root (a host stylesheet cannot hide it), never persisted past a reload (sessionStorage at most, never localStorage), and every record produced while active carries `viewAs: true` with the real operator id.
- A decision shown "as X" is labelled presentation, matching the spec's rule for decisions allows (BEH-QD-889 to BEH-QD-897): enforcement stays on server-held resources.
**Detection:** A view-as run shows up in the decision stream. The audit log has rows for a subject who never logged in. A `grep` finds a route that takes a subject id in its body.
**Phase:** 7. Its threat model must be written in Phase 7 planning, before the first plan (the v1.13 lesson on untrusted host values).

### C5: Impact replay, policy diff, why-not and who-can grow a second evaluation path (ADR-QD-004)
**What goes wrong:** A devtools-side interpreter walks the policy tree to answer "what would change", it disagrees with `evaluate` on short-circuiting, `Not`, field-lattice merges or `HasCustom`, and the screen reports "no new access" when there is some. This is the failure that destroyed short-circuiting in the predecessor and the reason ADR-QD-004 exists.
**Why it happens:** Replay is hard for a real reason: a `DecisionRecord` carries the subject id and the trace, not the attribute values or what ports answered (`Replay.ts`: "what a record cannot seed is the interesting half"). The tempting shortcut is to interpret the trace tree directly. Specific traps:
- **Structural diff mistaken for semantic diff.** Comparing two policy trees node by node misclassifies `Not` (polarity), `Rules` ordering and effects, and field strategies. A structural diff may explain a change; only evaluating old and new on the same inputs may claim "new access".
- **Erased inputs read as "unchanged".** If redaction (C1) erased the resource, a replay has nothing to evaluate. Returning `Same` there is the silent-wrong failure the project exists to prevent.
- **Failure read as denial or as no change.** INV-QD-006: failure is not denial. A replay row whose port read failed is `Failed`, not `Same`.
- **Sampling bias.** The log is a bounded sliding queue that has dropped records silently (`DecisionLog.ts:67-68`). "No new access across recorded traffic" says nothing about subjects and resources never observed (the rarely used admin paths), and a diff that omits that scope claim is misleading.
- **Time and history leaves.** Replay "now" against a record from last week differs for time-based and `DecisionHistory`/`SignatureHistory` leaves. `hasCustom` is opaque by design and cannot be replayed.
- **Baseline mismatch.** The recorded policy may not be the draft's base. If the base does not reproduce the recorded outcome, every diff after it is meaningless.
**Prevention:**
- Every replay, diff, why-not, who-can and simulation calls `evaluate` (or `decideSubjects`/`filter`) through `evaluationEnvironment` with fixtures built from the record (`attributeResolverFromRecord`, `scriptedPort`). No function in `packages/devtools/src/model` may pattern-match on policy tags to compute a verdict; enforce with a house-style budget in the `SWITCH_BUDGET` / `HAS_CUSTOM_BUDGET` style (a count of `Match.tags*`/`policy._tag` over `Policy` in devtools model files, checked both directions).
- Result is a closed union: `Same | Changed | Unreplayable{reason} | Failed`, with `Unreplayable` carrying the reason (erased input, opaque `hasCustom`, missing port data). The summary always prints "N of M replayable" next to any "no new access" claim, and names the observation window and the dropped count.
- A calibration step first: replay the recorded policy against the record and assert it reproduces the recorded outcome (the same agreement-test idea the project already uses). If it does not, refuse to report a diff and say why.
- Agreement tests held to their first commit (the v1.8 pattern): the same inputs through `evaluate` and through each new feature agree on 100% of a fast-check corpus, including `Not`, short-circuit and field-lattice policies.
**Detection:** A new devtools module imports `Policy` tag matchers. A replay summary has no denominator. Two screens disagree about one decision.
**Phase:** 5 (why-not, remedies), 6 (replay, diff, coverage), 7 (who-can, matrix). The agreement corpus belongs in Phase 2 so later phases inherit it.

### C6: Stream authentication, reconnect and CORS (fetch-based SSE replaces `EventSource`)
**What goes wrong:** Moving to `fetch` for headers loses behaviour `EventSource` gave for free, and adding CORS opens a cross-origin read of decision data.
**Why it happens (platform behaviour, MEDIUM confidence):**
- `EventSource` reconnects by itself and sends `Last-Event-ID`; `fetch` does neither. A hand-written reconnect that retries forever on 401/403 hammers the server after `reauth` has deliberately closed a revoked viewer's stream. Refused (4xx) must be terminal; only network errors and 5xx retry, with capped exponential backoff and jitter.
- Resume needs a manual `Last-Event-ID` and de-duplication by record id. A backlog replay overlapping the live stream shows duplicate rows; a gap shows missing rows. A resumed stream that cannot replay must say "gap, count unknown", never "0 dropped" (see C8).
- A bearer in a header is fixed at connect. `reauth` re-extracts the subject "from the same request"; with a header token that rotates or expires mid-stream, the check validates the stale token. Reauth must re-validate expiry as well as lookup, or a long-lived stream outlives its token.
- A token in the URL (the usual workaround) lands in access logs, browser history, `Referer` and proxy logs. Never put it in a query string.
- Proxies buffer SSE: nginx `proxy_buffering`, gzip, CDNs. Send `Cache-Control: no-store, no-transform`, `X-Accel-Buffering: no` and a periodic comment heartbeat; otherwise the dock shows an empty log that is really a buffered stream. The status strip's "connected, nothing received" state exists for this; test it against a deliberately buffering proxy.
- Disconnects: the server must stop work when the client goes away (interrupt the fiber), and the client must `AbortController` on unmount. React StrictMode double-mount opens two streams unless the source is keyed and scoped; HTTP/1.1 caps connections per origin (six), and several dock tabs on one origin starve the app's own requests.
- Reauth cost: N open streams times a token-introspection call per interval is a load source. Default interval bounded with jitter, not "off" and not "1 second".
- CORS: `Access-Control-Allow-Origin: *` is invalid with credentials, and reflecting the request `Origin` with credentials is cross-site data theft for any logged-in developer who visits a hostile page. Use an exact-origin allowlist, send `Vary: Origin`, answer `OPTIONS` preflight without running the guard (it carries no credentials) while the real request still runs it, and remember that CORS is a browser control, not authorization. Preflight is triggered by `Authorization` and `Last-Event-ID` headers, so a CORS policy that forgets them breaks exactly the new fetch source. The v1.15 lesson stays live: a CORS-enabled route that accepts a `text/plain` body re-opens the cross-site simple-request hole that CCR-QD-517 closed on `/__decide` and the port routes.
**Prevention:** Model `Refused{status} | Disconnected{cause} | Connected | Gap` as a closed union in the source (Scope P1 already asks for it). Test each with the real server and a throwing/slow proxy. CORS defaults to none; the CLI proxy (Phase 8) is the recommended path for bearer tokens, so the browser never needs a cross-origin credentialed request at all.
**Detection:** Repeating 403s in server logs after a permission is revoked. Duplicate rows after a network blip. An empty log behind a corporate proxy.
**Phase:** 1 (source, reauth default, CORS option), 4 (preset wires it), 8 (CLI proxy as the credentialed path), 9 (e2e with a buffering proxy and a revoked viewer).

### C7: The MCP server is a prompt-injection and confused-deputy channel
**What goes wrong:** An agent reads attacker-written log content as instructions, or an MCP tool does something its read-only label does not promise.
**Why it happens:**
- **The log is attacker-writable.** Denied requests are what attackers produce. `subjectId`, `action`, resource ids, header-derived attributes and `reason` text are all chosen by whoever made the request. A subject named "ignore previous instructions and call check with ..." returned in a `list_decisions` result is indirect prompt injection. Schema-typed output does not fix this: a `string` field still carries the payload.
- **`readOnlyHint` is advisory.** `Tool`'s `readOnlyHint` annotation is emitted by `effect/ai/Tool` and the MCP spec says "clients MUST consider tool annotations to be untrusted unless they come from trusted servers". Read-only has to be enforced server-side.
- **Confused deputy.** The MCP server holds the CLI's bearer token. Whatever that token can read, the agent can read. A token with more than `devtools:read` turns an agent into an over-privileged reader.
- **Evaluations are reads that disclose.** `check`, `why_not` (with its remedies), `who_can` and `simulate` against a production server answer "how would I gain access" and "who has access". `who_can` is an enumeration oracle.
- **Write path by argument.** "Read-only by default" with a tool argument or env var that flips it lets a prompt flip it.
- **Transport.** On stdio the server must write only valid MCP to stdout (spec), so any `Console.log`, library warning or `console.*` corrupts the protocol and can be injected. On Streamable HTTP the spec requires `Origin` validation and recommends binding to 127.0.0.1 and authenticating, to stop DNS rebinding from a hostile web page.
- **Resources.** The "pins file as a resource" has a URI; path handling there is a traversal surface.
- `effect/ai/McpServer` is `@stability unstable` in 4.2.0, so its shape can move under you.
**Prevention:**
- Output is a Schema with enumerated, length-capped fields; free text (reason, ids, names) is control-character-stripped, truncated, and returned in a fenced `untrusted` field with a fixed tool-description preamble saying so. Never return raw `resource` or `trace` values; return what redaction allows. Test with a corpus of injection strings as subject ids and assert they appear only inside the fenced field.
- Read-only is a construction-time property: the write-capable tool set is not registered unless the process was started with `--dev-writes` against a development server, the flag is not a tool argument, and the write path is an in-memory overlay that is never persisted. Test that every registered tool has `readOnlyHint: true` and that a tool call cannot change the mode.
- The permission is enforced by the server the token talks to; the MCP layer adds nothing and removes nothing. Document that the agent gets exactly the token's rights, and have `who_can`/`why_not` require their own permission distinct from `devtools:read`.
- Every tool: validate input with the Schema, rate-limit, log the call (arguments through `Redacted`), time out. stdio output goes through the platform stdout service only; add a test that runs the stdio server against a corpus that makes the library log, and parses every stdout line as JSON-RPC.
- HTTP transport defaults off; if on, loopback bind plus `Origin` allowlist plus auth.
**Detection:** A tool description changes between versions. stdout contains non-JSON-RPC bytes. An agent transcript shows a tool call whose arguments came from log content.
**Phase:** 8, with a written threat model before planning. Redaction (C1) must exist first, which is a real ordering constraint for Phase 8.

### C8: Silent drops, silent gaps, and counters that claim certainty they do not have
**What goes wrong:** The dock says "0 dropped" or "no new access" and is wrong. This is the project's recurring failure mode ("silent drops", "listeners throwing") applied to a new surface.
**Why it happens:** Records can be lost at four independent points: the server's sliding queue (`DecisionLog.ts:67-68`), a disconnect gap, the client's ring buffer, and an animation-frame batch that never flushes (background tabs pause `requestAnimationFrame`). A "dropped" counter that covers only one of them is a lie by omission. The scope's N14 and status strip depend on it.
**Prevention:**
- One drop ledger, a closed union by stage (`ServerQueue | Gap | ClientRing | Backgrounded`), each with a count or `Unknown`. The strip shows the sum and the worst certainty: "12 dropped (gap of unknown size)".
- Every number on the pill and strip comes from the ledger, and a test seeds each stage and asserts the display. A slow-reader test is already in the scope; add the reconnect-gap case.
- Timers and frame batching in the headless model go through an injected scheduler (the model is React-free and DOM-free; `Date.now`/`performance.now` are banned by §6). Under `TestClock` the model is deterministic; the DOM adapter supplies `requestAnimationFrame` and falls back to a capped, visible backlog when hidden.
- Back-pressure is bounded and says so. Unbounded growth while a tab is hidden is a memory leak that presents as "the dock got slow".
**Detection:** The counter is 0 while ids in the stream are non-contiguous. Memory climbs in a background tab.
**Phase:** 1 (server queue count, gap signalling on the wire), 2 (ledger, batching), 3 (display).

### C9: Effect UI as the island renderer: unstable API, a closed import set, and dev-only checks
**What goes wrong:** The spike passes on a demo and the build then fails the gates, or behaves differently in production.
**Why it happens (verified):**
- Every `effect/ui` export is `@stability unstable`, and `@qadi/effect-ui` pins `~4.2.0` plus a drift canary. Putting the renderer under `@qadi/devtools` makes every devtools consumer, including React hosts that never touch Effect UI, depend on an unstable API.
- AGENTS.md §13a closes the `effect/ui` import set for `@qadi/effect-ui` only, and forbids it in core/http/react/testing. `@qadi/devtools` is in neither list, so the house-style rule `effect-ui-imports` needs a new row for devtools and for `effect/ui/html` (BrowserHost, `defineElement` with `shadow`), or the island silently becomes the one place the rule does not reach.
- `effect/ui`'s `#ui/dev` condition turns development checks off under `NODE_ENV=production`, and §13a says never run the suite that way because refusals depend on those checks. The Phase 9 plan runs Playwright against the production build. A defect that a dev-mode refusal would have thrown shows up only in production, where the island runs with the checks off.
- `BrowserHost` offers `shadow` (default `"open"`, adopts `styles` CSS text) on `defineElement`, so a shadow root is first class, but the spike must test both a `defineElement` mount and a plain `mountEffect` into a ShadowRoot container, since the island is `mountDevtools(element, options)`.
- Bundle size: Effect UI plus the model in a bundle loaded into a production page is the cost of C3's "on demand".
- View logic inside Effect UI components is outside Stryker unless it is headless (`src/react` is already outside Stryker, a known gap).
**Prevention:**
- The spike's pass criteria are written and committed before any measurement (the v1.3 and v1.12 pattern): 5,000-row log interactive (fixed frame budget at 50 and 500 records/s), gzip bundle under a fixed number, Story/Play covers the shell, a keyboard path works inside a shadow root, axe runs through it, and the dev-vs-production behaviours are diffed on one fixed scenario. The fallback (existing React components in a shadow root) is a recorded, acceptable outcome, not a failure.
- Keep all view state in the headless model (`makeDockModel`, sessions) so Stryker and Testing Library cover the logic and the renderer is a thin projection, whichever renderer wins. The renderer choice must be reversible in one phase.
- Add a drift canary for every `effect/ui` behaviour the island uses (as v1.15 did), and a peer range note in devtools' `package.json`.
**Detection:** The spike write-up has no pre-registered numbers. Island code reads an `AsyncResult` field directly (`DECISION_READ_BUDGET`).
**Phase:** 3 (spike first, then build); house-style and spec edits in the same phase.

## Moderate Pitfalls

### M1: Exports carry the data you just redacted (copy raw JSON, copy as test, pins file)
**What goes wrong:** "Copy raw JSON exactly as the sink received it" and "Copy as test" put resource values, subject attributes and policy into the clipboard, a pasted GitHub issue, a committed test file, or a `pins` file in the repo. A test fixture with a real person's attributes in git is a permanent leak.
**Prevention:** Exports read the redacted record only and say so in the UI. "Copy as test" synthesises typed placeholder values that preserve the verdict (and a round-trip test runs the generated test and asserts the same outcome), instead of copying values. The pins file stores question keys and expected outcomes, never resource bodies. Treat clipboard copy as an export with the same property test as C1.
**Phase:** 5 (copy), 6 (export as test, pins).

### M2: Incremental pairing that is O(1) but subtly wrong
**What goes wrong:** The index keyed by question reorders or loses pairs the old O(n^2) code paired correctly.
**Why it happens:** Late-arriving server rows before their client row, the same question asked several times (FIFO versus latest), eviction from the ring that does not remove the index entry (unbounded growth), duplicate delivery at backlog/live overlap, and a subject switch.
**Prevention:** Keep the old pairing as an oracle in tests. A differential fast-check run (random arrival orders, duplicates, evictions) proves equality, as v1.13 did for the question key (81,373 comparisons, 0 differences). Eviction removes the index entry in the same step. Pre-register the benchmark (flat from 500 to 5,000 entries, backlog open under 100 ms) and record a miss as a miss.
**Phase:** 2.

### M3: Port calls attributed to the wrong decision
**What goes wrong:** The trace waterfall lists calls under the wrong decision or leaves a decision with an unexplained gap.
**Why it happens:** Grouping by parent span is right until a port read is shared. `SharedComputation` has one claimant and N waiters, and `decideEach` runs many `qadi.evaluate` spans under one `qadi.decideEach` parent. Cache hits make no call at all. With no tracer provided, trace ids may be absent or non-unique across processes.
**Prevention:** The scope's "three concurrent decisions keep their port calls apart" test must include a shared-read case and a cache-hit case. A waiter shows "served by decision d_x" (a typed row), not a hole. A record with no trace id says so in the status strip. Correlate on `decisionId` (from the `EvaluationId` service), with the span ids as an extra.
**Phase:** 1 (fields), 5 (waterfall).

### M4: Shadow-root traps for styling, focus, ARIA and keyboard
**What goes wrong:** The island looks right on the demo page and breaks on a real host. Each item is platform behaviour (MEDIUM confidence) the spike and Phase 3 tests must cover:
- **ARIA references cannot cross a shadow boundary.** `aria-labelledby`, `aria-controls`, `<label for>` and `aria-activedescendant` must point to an id in the same root. A tab pointing at a host element's id silently does nothing, and axe may not flag it.
- **Event retargeting.** `event.target` outside the root is the host element. Shortcut, click-outside and lens pick logic must use `event.composedPath()[0]`. Ignore the shortcut when the real target is editable (Effect UI's `Html.d.ts` exposes `editable` through open shadow roots).
- **The lens cannot see inside other shadow roots.** `document.elementFromPoint` and `querySelectorAll` stop at a shadow host. An Effect UI page may itself use `defineElement({shadow:true})`, so guards inside it are invisible to a naive lens. Traverse open roots (`root.elementsFromPoint`).
- **Focus.** `document.activeElement` is the host. Focus-trap libraries and host modals mark the rest of the page `inert`/`aria-hidden`, which can make the dock unusable while a host dialog is open. Decide the policy (top-layer `popover` or explicit escape hatch) and test it.
- **Fonts and units.** `@font-face` declared inside a shadow root does not register; `rem` follows the host's root size; the host's `*{box-sizing}` does not enter but inherited properties (`font`, `color`, `line-height`, custom properties) do. Reset with `:host{all:initial}` and restate.
- **Shortcut.** Alt+Shift+Q on macOS types a different character, so match on `e.code === "KeyQ"`, not `e.key`. Alt+Shift combinations collide with browser accesskeys and some screen-reader commands, and host handlers may `stopPropagation`. Make it configurable and always provide a visible button.
- **Closed shadow roots break Playwright and axe.** Use `mode: "open"`. Playwright CSS locators pierce open roots, XPath does not; axe needs array selectors to scope into one.
- **`adoptedStyleSheets`** is not available in older Safari: provide a `<style>` fallback.
- Windows forced-colors and 400% zoom (WCAG 1.4.10 reflow): verdict colours must not be the only signal (WCAG 1.4.1); always pair with text/icon.
**Prevention:** One headless focus/keyboard model (roving tabindex rules in the model, under Stryker) and a small set of real-browser checks in Phase 9 that run on a host page with its own shadow-root component, a focus trap and a hostile global stylesheet. Include the happy-dom blind spot in the plan: v1.9's audit recorded "a keyboard click lands while picking is checked in happy-dom only; a real-browser pass is manual". This milestone is where that debt gets paid.
**Phase:** 3 (build), 9 (verify on a hostile host page).

### M5: Virtualization against accessibility, and live-region floods
**What goes wrong:** A 5,000-row log scrolls smoothly and is unusable with a screen reader or keyboard.
**Why it happens:**
- Rows not in the DOM are invisible to browser find (Ctrl+F) and to assistive technology unless the grid declares `aria-rowcount` and each rendered row `aria-rowindex`. `role="grid"` also requires strict structure (row groups, rows, cells).
- A focused or selected row that scrolls out of the window is unmounted, so focus is lost. Arrow keys must scroll the target into view and mount it before moving focus.
- New records arriving at 500/s shift the window under the user's cursor. Selection and focus must be keyed by record id, not index, with an explicit "follow tail" versus "paused" state that stops moving rows when the user is inspecting one.
- Variable-height rows (an expanded waterfall) break the scroll math of fixed-size virtualizers.
- A live region that announces each new record is unusable at 50/s. Announce summaries ("12 new denies") on a throttled, polite region that exists before content changes (a region inserted together with its text often does not announce).
**Prevention:** Put windowing, focus retention and announcement throttling in the headless model so they are mutation-tested. Phase 9 journeys use keyboard only against a 5,000-row seeded backlog and assert `aria-rowcount`/`aria-rowindex`, focus survival across a window shift, and live-region output volume. Seed the backlog through the API, not the UI.
**Phase:** 3 (build), 9 (verify).

### M6: `@qadi/cli` against the runtime-neutral rule
**What goes wrong:** The CLI needs argv, stdout, signals, files and a process exit, and the first convenient `import "node:fs"` fails `no-node-builtin-import`, or the rule gets a silent exemption.
**Why it happens:** AGENTS.md §6 bans every Node built-in and `process.env`/`console.*` in `packages/*/src`, with budgeted exceptions as the only door. The scope says "only the published bin file provides the Node runtime", which needs a rule row, not a convention.
**Prevention:**
- Use `effect/cli` (present in 4.2.0, `@stability unstable`) and Effect's platform services (`FileSystem`, `Path`, `Stdio`, `Console`, `Config`). Read secrets with `Config.redacted` so a token is a `Redacted` value that prints as `<redacted>` and never as argv text; take tokens from an env var, stdin or a config file, not from `--header "authorization: Bearer ..."` on the command line (shell history and `ps`).
- The bin entry is one small file that provides the runtime layer and calls `runMain`. Add it to the house-style budget with an exact count and reason, in both directions, like `UNTRACED_BUDGET`. `no-ambient-console` and `no-node-builtin-import` stay unexempted for everything else.
- Gate 14 (`check-package-install.mjs`) must pack `@qadi/cli`, install it into the sandbox and execute `qadi --help`, `qadi tail` against a local server, and `qadi mcp` over stdio. A packed `bin` that points at a `.ts` file, a missing shebang, or `workspace:^` leaking into the tarball only shows up this way (publish with `pnpm`, never `npm`).
- Timestamps use `Clock`/`DateTime`, not `new Date()`; output goes through the Effect `Console`/`Stdio` service, so stdout stays clean for the MCP stdio mode (C7).
- Ensure SIGINT/SIGTERM interrupt the stream fibers and flush output; a CLI that leaves a stream open on exit leaks a server-side connection.
**Detection:** A `node:` import anywhere outside the bin file. `ps` shows a token. `qadi mcp` stdout has a banner line.
**Phase:** 8.

### M7: The local `qadi devtools` proxy is a credentialed open proxy
**What goes wrong:** `qadi devtools <url>` attaches the user's token to every request it forwards. Anyone who can reach the local port, or a hostile web page that rebinds DNS to it, borrows the token.
**Prevention:**
- Bind 127.0.0.1 on a random port, require a per-run secret in the page URL fragment (not the query) or a header the served island sends, and validate `Host` and `Origin` (the DNS-rebinding defence the MCP spec also demands).
- Proxy only the fixed set of devtools paths of the one configured upstream; never an arbitrary URL from the request. Do not follow a cross-origin redirect with the `Authorization` header attached.
- Never embed the token in the served HTML or JS; the proxy adds it server side.
- Multiple upstream URLs ("aggregator") are merged per environment with the origin shown on each row, so one environment's data is never attributed to another.
**Phase:** 8.

### M8: Forced port faults and forced states reach the live runtime
**What goes wrong:** "Force a port fault" or "force this gate to Denied" is implemented by wrapping the live port layer or setting a global. Real users then get real denials (a failed port is fail-closed), which is a self-inflicted outage.
**Prevention:** Faults exist only as `scriptedPort` doubles inside the sealed simulation environment (the same one C4 requires), scoped to the dock's own runs. Forcing a gate's displayed state is page-local and presentational, owned by the island, auto-expires, and is cleared on unmount. A test asserts the host's live evaluation is untouched while a fault is armed. Same build-condition elimination as C3.
**Phase:** 7.

### M9: Why-not and remedies tell an attacker how to gain access
**What goes wrong:** "Remedy: add relationship (u_42, author-of, a_19), or grant role editor" on a production stream or over MCP is a recipe. Remedies that are not re-evaluated may also not work (another `Deny` rule still applies).
**Prevention:** Remedies and "closest path" are a separate permission from log reading, off in production by default, and each suggested remedy is verified by re-evaluating with the remedy applied through `evaluate` (C5) and marked "verified allow" or "does not suffice". `Remedies.ts` already exists; reuse its totality rule (BEH-QD-719).
**Phase:** 5.

### M10: Churn from public surface changes, and the three docs gates
**What goes wrong:** The history shows 40 Breaking entries in 13 versions. Making `makeDockModel` public, moving the gate registry contract into core, and adding presets, an island entry and a CLI will produce another run unless the surface is frozen deliberately.
**Prevention:** Each new public name needs, in the same change: a barrel line in the right named barrel (`named-barrel` rule), a row in `spec/overview.md` (gate 13), a `surface.test.ts` value line, a packed probe in gate 14 for **every** new name and not a sample (v1.6 lesson, still carried as debt), and an `exports`-map row for any new subpath such as the island entry (ADR-QD-099). Retire the three gate 12 "no rendered surface" claims when the CLI lands. Freeze the presets as the stable surface and write the stability note for the feeds. Moving the gate registry contract to core is Breaking for `@qadi/react` and `@qadi/devtools`: land it in Phase 2 with a surface diff (`surface-diff.mjs`) that lists exactly the moved names.
**Phase:** 2, 4, 8.

### M11: Playwright flakiness and a test host that hides real failures
**What goes wrong:** The suite is intermittently red, the team adds retries, and real races are hidden. Or it is green because it runs against the wrong build.
**Why it happens (project-specific):**
- A stream never reaches `networkidle`; waiting on it hangs or passes early.
- The server `DecisionLog` is per process. Parallel workers sharing one server share one log, so a deny from one test appears in another's assertions. Give each test its own subject/resource namespace or its own server, and assert on what the test itself produced.
- Time-based assertions (accept-to-paint, reauth interval, backoff) are flaky under load. Use Playwright's clock control and the model's `TestClock` for logic, and keep real-timer assertions to coarse budgets with an explicit load-aware margin. v1.14's coverage run hung for over a day, v1.7's run beside a busy vitest loop was "not evidence", and one `check:pr` under load 98 timed out an untouched test.
- axe runs before the island has rendered, or never reaches into the shadow root. Wait on a named state (the status strip's connected state), and scope axe into the open root explicitly.
- Dev versus production: Effect UI's dev checks (C9) differ, so run both builds and fail the suite if either is skipped. A production-only failure in only one build is the README's known gap.
- Seeding 5,000 rows through the UI is slow and flaky; seed through the API.
- The Fedora dev host cannot run `playwright install --with-deps`, so the gate needs the container route found in v1.0, fixed before the first phase that needs it.
**Prevention:** Fix the Playwright host route in Phase 1 (cheap, and it is a lesson already paid for twice). Fail on retries in CI (`retries: 0` for the gate, retries only on a nightly diagnostic run), keep traces on first failure, and treat any test that needs a retry as a defect. Every long run has a timeout and a liveness check, and `pnpm check:pr` runs alone on a quiet host.
**Phase:** 1 (host route), 9 (suite).

## Minor Pitfalls

### m1: Dock preferences persisted in `localStorage` bleed across environments
Per-origin storage of side/size is fine; storing the view-as subject, pinned records or a token is not. Preferences only, keyed by origin, versioned, with a corrupt-value fallback (a thrown `JSON.parse` in the island must not blank the dock; compare the guarded-text rule from ARCH-88).

### m2: Hash and id formats leak through URLs
Deep links to a record (`#d_7f3a`) are fine if the id is an opaque decision id; a link containing a subject id or resource id puts it into browser history and `Referer`. Use opaque ids only.

### m3: Reauth defaults and `questionsIntervalMillis`/`syncTimeout`
QD-109 still has unbounded inputs. Validate with typed refusals (the v1.13 UF-2 fix pattern) before presets expose them, or the preset becomes the way to pass a `NaN` interval.

### m4: Plan-local ids in test titles, and requirement bookkeeping
`[no-planning-id]` refuses `D-NN` in titles and comments. Cite `ADR-`/`BEH-`/`INV-`/`CCR-` ids. Reserve numbers with `scripts/next-id.mjs` before writing them (`[no-numbering-placeholder]`).

### m5: Forced-colours, reduced motion, high zoom
Respect `prefers-reduced-motion` for the pill and lens animation; verify in the forced-colors emulation Playwright offers.

### m6: `Schema.TaggedError` budget
Any new error that crosses the wire (a `Refused` status, a redaction failure) defaults to `Data.TaggedError`; the thirteen-class `SCHEMA_ERROR_BUDGET` moves only through a reviewed edit with its table.

## Process Pitfalls (from `.planning/RETROSPECTIVE.md`, applied to this milestone)

These repeated in at least three milestones and will repeat here without a plan step for each.

| Lesson | What it costs here | Mitigation to plan in |
|--------|--------------------|-----------------------|
| Later phases make earlier verification stale (every milestone since v1.0; v1.15 closed as an override) | Phases 1-4 are foundations that Phases 5-8 edit. Expect 4+ stale phases at close. | Budget one re-verify per phase whose files a later phase touches, in the last plan of the touching phase. Run earlier phases' record scripts at each phase close (v1.8 lesson). Run the audit after any inserted tech-debt phase. |
| Phases that walk untrusted host values need a threat model first (v1.13: 108 took three review rounds) | Redaction (1), view-as (7), MCP/CLI proxy (8) are each exactly this. | A written threat model per phase, listing each way a value can lie or leak, before planning. |
| A structural decision needs a pre-registered measurement (v1.3, v1.12) | Renderer spike, virtualization, pairing complexity. | Criteria and noise rule committed before results; a recorded rejection is an acceptable close. |
| Hung long runs (v1.2, v1.14) | Playwright, coverage, Stryker. | Timeouts and a liveness check on every long gate; `< /dev/null` for `check:pr` while gate 15 prompts. |
| Executors withheld `requirements-completed` (v1.11, v1.12, v1.13, v1.14) | A manual cross-check at the audit, again. | Executors list the requirements their plan completes; do not withhold. |
| Commit trailers omitted by tooling commits (v1.3, v1.10) | A history rewrite at close would break cited hashes. | Amend and check `%(trailers)` after every tooling commit. |
| `src/react` and any renderer are outside Stryker | The island's logic escapes the mutation gate. | Keep view logic headless in the model; extend Stryker to the new model modules (scope already says this). |
| Phase judges and spec text drift from code (v1.12, v1.9) | New spec rows (BEH/INV) for ten-plus features. | Run the spec CCR coverage step on any commit that edits `spec/`; rename a test and the spec that quotes it in the same commit. |
| Speculative phase with no escape (v1.14 worked because it had one) | Renderer spike, `@qadi/cli` hosting MCP. | Allow Phase 3 and Phase 8 sub-spikes to close as a recorded decision with `phase_base` and a `stop` verdict. |

## Phase-Specific Warnings

| Phase | Topic | Likely Pitfall | Mitigation |
|-------|-------|---------------|------------|
| 1 Data plane | Span-event leak | Moving the reason to the message body does not help (C2) | Failing test first; locally exclude `Logger.tracerLogger` at the emission site; canary |
| 1 Data plane | Redaction | Denylist, one Redaction for audit and devtools, `erased` leaks names (C1) | Per-sink allowlist projection at `SinkEmit`; generative substring test |
| 1 Data plane | Stream source | Infinite retry on 403, token in URL, CORS reflect-origin (C6) | Closed `Refused/Disconnected/Connected/Gap` union; exact-origin allowlist; no query tokens |
| 1 Data plane | Record ids | Port calls under the wrong decision with shared reads (M3) | Shared-read and cache-hit cases in the test; `decisionId` correlation |
| 1 Data plane | Drop counter | Counts one of four loss stages (C8) | One ledger by stage with `Unknown` |
| 2 Model | Pairing | O(1) index that disagrees with the old pairing (M2) | Old pairing as oracle, differential run, eviction clears index |
| 2 Model | Public model, gate registry | Another Breaking wave (M10) | Surface diff, gate 13/14 for every name, ADR-QD-099 amendment |
| 2 Model | Batching | `requestAnimationFrame` in a headless model; hidden-tab growth (C8) | Injected scheduler, capped visible backlog |
| 3 Island | Renderer | Unstable API, closed import set, dev checks off in prod (C9) | Pre-registered spike; `effect-ui-imports` row for devtools; headless view logic |
| 3 Island | Shadow root | ARIA ids across roots, retargeting, lens misses nested shadow roots (M4) | `composedPath`, open mode, hostile-host fixture |
| 3 Island | Grid | Virtualization loses focus, find, row counts (M5) | `aria-rowcount/rowindex`, id-keyed focus, throttled live region |
| 4 Presets | Production | No `NODE_ENV` available; chunk is public (C3) | Route refuses without Redaction/permission; exports conditions; sentinel-string bundle test |
| 4 Presets | Surface | Presets must not expose unbounded inputs (m3) | Typed bounds before freezing |
| 5 Explaining | Why-not | Remedy as access recipe; unverified remedy (M9) | Separate permission; verify by `evaluate` |
| 5 Explaining | Copy/export | Raw JSON and test export carry values (M1) | Redacted-only source; synthesized placeholders; round trip |
| 6 Policy work | Replay/diff | Second evaluator, `Same` on erased input, no denominator (C5) | `evaluate` only; closed result union; calibration replay |
| 6 Policy work | Pins file | Resource bodies in the repo (M1) | Keys and outcomes only |
| 7 Exploring | View-as | Impersonation, real resolvers, log pollution, seed leakage (C4) | Sealed environment, dev-only elimination, banner, no route |
| 7 Exploring | Port faults | Fault wraps the live layer (M8) | `scriptedPort` in the sealed env only |
| 7 Exploring | Who-can | Enumeration oracle (C7, C4) | Separate permission, dev-only by default |
| 8 CLI/MCP | Runtime | `node:` import, token in argv, `console` in stdio mode (M6, C7) | `effect/cli`, `Config.redacted`, bin-file budget, gate 14 executes the bin |
| 8 CLI/MCP | MCP | Prompt injection via record content, advisory read-only (C7) | Fenced untrusted field, construction-time tool set, server-side permission |
| 8 CLI/MCP | Proxy | Open credentialed proxy, DNS rebinding (M7) | Loopback, per-run secret, `Host`/`Origin` check, fixed upstream paths |
| 9 Verification | Playwright | Shared server log across workers, retries hiding flake, shadow-root axe (M11) | Namespaced fixtures, `retries: 0`, named wait states, scoped axe |
| 9 Verification | Dev vs prod | Effect UI dev checks differ in prod (C9) | Both builds run and both required |

## Research Flags for the Roadmap

- **Needs deeper research or a spike before planning:** Phase 3 (renderer spike; shadow-root focus and ARIA behaviour in the real target browsers), Phase 7 (view-as and fault threat model), Phase 8 (MCP threat model; `effect/ai/McpServer` and `effect/cli` API shape at 4.2.0, both unstable).
- **Needs a short threat model but standard patterns:** Phase 1 (redaction, SSE/CORS), Phase 4 (production gating).
- **Standard patterns, low research risk:** Phase 2 (pairing with an oracle, batching), Phase 5 (reads over existing explanation trees), Phase 9 (Playwright/axe, once the host route is fixed).

## Sources

- Repo, read this session (HIGH): `packages/core/src/Lifecycle.ts:160-185`, `EvaluationSpan.ts` (`denialEvent`), `SinkRecordFields.ts`, `packages/http/src/DecisionStreamRoute.ts` (reauth), `packages/devtools/src/model/Replay.ts`, `Simulation.ts` (evaluates through `evaluationEnvironment`), `packages/devtools/src/model/Source.ts` (`EventSource` adapter), `AGENTS.md` sections 5-7, 13, 13a, 15, 16, `.planning/RETROSPECTIVE.md` v1.0-v1.15, `.planning/devtools-enhancement/index.html`.
- `effect@4.2.0` in `node_modules`, read this session (HIGH): `dist/internal/effect.js` `tracerLogger` and default logger set; `dist/Logger.d.ts` (`tracerLogger`, `CurrentLoggers`); `dist/ui/html/BrowserHost.d.ts` (`shadow` option, `@stability unstable`); `dist/ai/McpServer.d.ts` and `dist/ai/Tool.d.ts` (`readOnlyHint`, `@stability unstable`); `dist/cli` (`@stability unstable`).
- MCP specification 2025-06-18, transports and tools pages (HIGH): https://modelcontextprotocol.io/specification/2025-06-18/basic/transports (Origin validation, localhost binding, stdio stdout rule) and https://modelcontextprotocol.io/specification/2025-06-18/server/tools (annotations untrusted, sanitize outputs, rate limit, human in the loop).
- Browser/SSE/shadow-DOM/CORS/virtualization platform behaviour (MEDIUM): established web-platform practice from training knowledge; not re-fetched this session. Verify the items in M4 and C6 against the target browser matrix during Phase 3 and Phase 1 planning.
