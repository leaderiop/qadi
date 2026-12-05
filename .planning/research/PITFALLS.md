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
