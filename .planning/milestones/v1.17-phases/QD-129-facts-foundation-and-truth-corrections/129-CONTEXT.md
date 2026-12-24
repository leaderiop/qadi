# Phase 129: Facts foundation and truth corrections - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning
**Mode:** smart discuss, decided autonomously (owner rule: in `/gsd-autonomous`, grey areas are decided, not asked, picking the most complete clean option)

<domain>
## Phase Boundary

Every fact the website states (version, package set, Node floor, effect peer range, merge-gate count) renders from one reader of the repo source that owns it. Every false claim the 2026-12-05 review found is corrected. `check-publish-status.mjs` stops reading literal hero text before any hero copy moves.

This phase corrects in place. It does not redesign the landing: the hero rewrite, the section order and the index pages are phase 134. New site-wide gates are phase 130. The banner is phase 131.

Files v1.16 touches (`AGENTS.md`, `CONTRIBUTING.md`, `scripts/check-house-style.mjs`, `scripts/check-package-install.mjs`, the docs pages `devtools.md`, `upgrading.md`, `concepts/decision-lifecycle.md`, `audit/capabilities.md`) are not edited here. Measured with `git diff main...devtools --stat` on 2026-12-05.

</domain>

<decisions>
## Implementation Decisions

### The facts reader
- **One module, `scripts/lib/website-facts.mjs`.** It exports `readFacts(root)`, which is synchronous and pure `node:fs`. It returns `{ version, nodeFloor, effectPeer, packages: [{ name, dir, released }], gateCount }`, plus any derived counts, which are computed from those fields and never stored separately.
- **Version is the changesets fixed-group version.** Every public `packages/*/package.json` must agree, by the same rule `check-publish-status.mjs` check 1 uses. That derivation is lifted into a shared lib, and the gate imports it back, so there is one reader.
- **"On npm" is derived from the repo, never from the registry.** A package counts as released when its `CHANGELOG.md` has a `## <fixed-group version>` heading. Changesets writes that heading at version time, and the release workflow publishes that commit. Today nine are released; `@qadi/effect-ui` has no CHANGELOG.md, so it reads as not yet on npm. A merge gate takes no live input, so no registry call is allowed.
- **Node floor is the `engines.node` every public package declares.** Today that is `>=22.12.0` in all ten. It is displayed as "Node ≥22.12". A missing or disagreeing `engines.node` throws, naming the package.
- **The effect peer range is `catalogs.peer.effect` in `pnpm-workspace.yaml`.** That is what `catalog:peer` expands to at pack time, today `^4.0.0`. It is rendered verbatim, not shortened by hand. `@qadi/effect-ui`'s separate `catalog:peerUi` range is not shown as the general requirement.
- **Gate count is the number of expanded steps of `pnpm check`,** 29 today. It is computed by `expand`, lifted verbatim from `check-dod-table.mjs` into `scripts/lib/merge-gate.mjs`, and gate 11 imports it back. `pnpm spec:gates` must stay green, which proves the lift changed no behaviour. The site words it "N merge-gate steps" and never "N / N passing", because the site cannot know CI state.
- **A missing source throws, and an empty derivation is a failure, not zero.** The error names the file it could not read. This covers: no packages, an unreadable manifest, fixed-group disagreement, no catalog entry, and zero steps.
- **One reader for the public surface.** The roadmap's `scripts/lib/public-surface.mjs` lifts the root-surface reader out of `check-api-surface.mjs`, and gate 13 imports it back. If `scripts/lib/surface-scan.mjs` already serves that purpose, reuse it and do not write a second list. Its first new consumer is the landing API-name check below. Phase 130 adds the dist-wide scan.
- **Facts reach pages only through Astro frontmatter** (`index.astro`, and `compliance.astro` if it needs one). `src/data/landing-content.js` is bundled into the browser by `landing.js`, so it never imports the facts module and never holds a count. Where it has one today, such as the `bars` entry "24 / 24", the value is computed in frontmatter and passed in.
- **The new logic carries a planted-bad-input self-check,** in the house gate skeleton. A fixture with disagreeing versions, a missing `engines.node`, no packages or a zero step count must throw. The check runs inside a step `pnpm check` already has, for example the site build that imports the reader, or a gate that imports the shared lib. Phase 129 adds no DoD row; new rows are phase 130.

### Gate 27, hero anchors (FACT-05)
- **The hero version renders from facts, so `index.astro` has no version literal left to check.** Both `index.astro` targets therefore come out of `check-publish-status.mjs`'s `TARGETS` (`--fix` follows `TARGETS`). Its header comment is updated, and DoD row 27's text is amended to name what the gate now checks. All of this lands in one plan and one commit, before any hero copy changes.
- **The gate stays offline and literal for the four Markdown documents.** `apps/website/PRODUCT.md`'s "Capabilities and Constraints" paragraph stays a target.
- **`node scripts/check-dod-table.mjs` (`pnpm spec:gates`) and `pnpm spec:publish` both pass after that plan.** The real script names are `spec:publish`, `spec:gates`, `website` and `spec:website-examples`; the roadmap's `spec:publish-status` is a typo for `spec:publish`.
- **Wording for an unreleased package is "not yet on npm" everywhere.** The gate's `STALE_PHRASES` refuses "not yet published" and "unpublished" inside the gated paragraphs, so those phrases are not used.

### Landing truth corrections (FACT-02, FACT-03, FACT-04)
These are minimal in-place edits with no restyle. Phase 134 rewrites the hero and the sections.
- **Hero badge:** `v{version} · pre-1.0, API may move · {released} of {total} packages on npm`, all from facts.
- **Packages section:** `@qadi/effect-ui` is added to `packageBase` with its docs link (`/docs/packages/effect-ui/` exists). The "not yet on npm" marker renders from `released === false`. Frontmatter checks in both directions that the `packageBase` names equal the facts package names, and throws at build time if they differ.
- **"Where it stands" paragraph:** the "Every item the roadmap committed to has shipped" sentence goes. It is replaced by an honest current state: pre-1.0, development continuing, the released packages published at `{version}`, and `@qadi/effect-ui` not yet on npm. The package list comes from facts, not typed out.
- **Status card:** version, the runtime row as "Node ≥22.12 · effect {range} (peer)", the merge-gate row as "{gateCount} steps", then coverage and license. Every derivable value comes from facts.
- **Requirements are stated on the landing (FACT-02):** Node ≥22.12 and the effect peer range, and the Promise facade needs effect too. Exact placement is Claude's discretion, but it must be visible without opening docs.
- **"No Effect required" becomes "No Effect knowledge needed".** The card text says `effect` stays a peer dependency.
- **"provably agree" becomes property-tested agreement.** It is backed by `packages/predicate-sql/test/EngineAgreement.test.ts` (fast-check).
- **The hero code swaps `qadiServices` for `EvaluationServicesNone`,** a real root export.
- **The obligations card's API label drops `onObligations`.** That is an `EnforceOptions` key, not a package-root export, though it is real and docs use it correctly. The label becomes `obliged · ObligationHandler`, both root exports. The card text keeps describing discharge.
- **The roles code is changed to match the diagram and the screen-reader text,** which already agree with each other:
  - admin inherits editor and reviewer
  - editor holds doc:read and doc:write
  - reviewer holds doc:write

  The code defines `reviewer` and drops `viewer`. This keeps the diamond, which shows that flattening merges `doc:write` once.
- **Architecture deny scenario:** "enforce → AccessDenied" becomes `enforceProjected → AccessDenied`, the call the hero policy actually uses.
- **The multi-line landing samples get a compiled TypeScript mirror.** These are the hero walkthrough and the roles code. The mirror is compiled against the package roots, so a wrong name or signature fails the build. The rendered tokens or markup are checked equal to the mirror's text, and any hidden prelude, such as `declare const loadDocument`, sits outside the compared region. The mechanism is the planner's choice: prefer the existing fence compiler (`scripts/lib/extract-code-fences.mjs`, the compile in `check-website-doc-examples.mjs`), running inside an existing `pnpm check` step. The one-line feature demos are covered by the name check, not compiled.

### Other false claims (FACT-03)
- **Blog `introducing-qadi.md` (dated 2026-08-27):** the post is dated history, so it is framed in time rather than rewritten. Example: "When this post was written, Qadi was at `0.0.0` and not yet on npm. It has since been published; the changelog has the current release." The exact phrase "`0.0.0` and unpublished" must not remain, and no current version literal is added to the blog.
- **Compliance page:**
  - "five capabilities" becomes the actual count of the `cap-list`, derived or recounted.
  - The "nothing silently lost" sentence is replaced by what `AuditDecisionSinkLive` actually does when the breaker is open and when best-effort staging fails, sourced from the audit spec's behaviours and invariants.
  - The "92% mutation score … gate 20" stat becomes the enforced threshold, "build fails below 80%" (`stryker.audit.mjs` `break: 80`). The step is named by its script (`pnpm mutation`), not by a number (AGENTS.md §15).
  - The `measured-line` "92%" changes the same way.
- **The `landing.css` "92%" matches are CSS lengths, not claims,** so they are untouched.

### PRODUCT.md and DESIGN.md (FACT-06)
- **Both must match the repo when this phase closes:** the ten-package set with `@qadi/effect-ui` marked not yet on npm, no restated dependency versions such as the Starlight version, and no "39 pages"-style count that drifts.
- **Nothing may claim what a later phase has to unmake.** For example, "no live in-browser evaluator exists yet" stays true until phase 132 changes it. Phase 132 then edits that line and phase 135 records the Plex Sans Arabic exception.
- **PRODUCT.md's mutation-score claim** becomes the enforced threshold, the same way as on the compliance page.
- **PRODUCT.md's "Capabilities and Constraints" paragraph stays a gate-27 target,** so any version literal there must equal the fixed group.

### Claude's Discretion
- Exact placement and markup of the requirements line on the landing.
- How a count reaches `landing-content.js` consumers (a function taking facts, or values computed in `index.astro`), as long as the facts module never enters the client bundle.
- Whether the compiled-mirror check lives in `check-website-doc-examples.mjs` or in a small sibling run by an existing step.
- Whether coverage thresholds and the license also render from config, if a reliable non-TypeScript-parsing source exists; otherwise they stay literal and phase 130's claims gate compares them.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/check-dod-table.mjs`: `expand(command, alias)` recursively expands `pnpm check`, not following `pnpm --filter`. 19 top-level parts become 29 steps.
- `scripts/check-publish-status.mjs`: the FIXED-GROUP reader (every `packages/*/package.json` version equal), `TARGETS` with the start and end anchors, `STALE_PHRASES` and `--fix`.
- `scripts/check-api-surface.mjs`: the root-surface reader for gate 13. `scripts/lib/surface-scan.mjs` scans built `.d.ts` files through a TypeScript server child, which is heavier.
- `scripts/lib/extract-code-fences.mjs` and `scripts/check-website-doc-examples.mjs`: the fence compiler, which compiles against `packages/*/src`.
- `packages/core/src/index.ts` exports `EvaluationServicesNone`, `obliged`, `ObligationHandler` (type), `role`, `currentSubjectLayer`, `fromRoles`, `enforceProjected`, `hasRole`, `hasPermission` and `allOf`.

### Established Patterns
- Gates follow the house skeleton: named checks with `[check-name]` prefixes, failure on empty input, planted-bad-input self-checks, offline, no markdown library.
- `node:fs` is legal in `apps/website` and `scripts/`. The §6 ban covers `packages/*/src` only.
- Scripts have no vitest project (`vitest.config.ts` projects are `packages/*`), so self-checks run inside gate scripts.

### Integration Points
- `apps/website/src/pages/index.astro`:
  - hero badge, line 212: `class="mono hero-in d5"`, "v0.12.0 · … all nine packages on npm"
  - roles code, lines 676-678
  - roles diagram and screen-reader text, lines 613-662
  - "Where it stands", lines 738-770: the paragraph, the version row, "Node.js 20+", "24 checks"
- `apps/website/src/data/landing-content.js`:
  - `featureBase`, lines 30-45: the `onObligations`, "provably agree" and "No Effect required" cards
  - `packageBase`, lines 114-124: nine entries
  - `bars`, line 140: "24 / 24"
  - `lines`, line 198: `qadiServices`
  - `arch`, the deny scenario's last trace line
- `apps/website/src/pages/compliance.astro`: line 463 "five capabilities", line 476 "nothing silently lost", lines 584 and 626 "92%".
- `apps/website/src/content/blog/introducing-qadi.md:60`.
- `apps/website/PRODUCT.md`: lines 35 and 50; `DESIGN.md` line 253.
- `spec/process/definitions-of-done.md`: row 27 (line 51) and the prose near line 331.

</code_context>

<specifics>
## Specific Ideas

- The site's brand is "measured, not asserted": every number either renders from its source or a gate compares it to that source.
- Each fact has one reader. The gates and the templates import the same lib functions; nothing keeps a second copy of a list.

</specifics>

<deferred>
## Deferred Ideas

- Dist-wide claims and link scans, and the banned-phrase gate: phase 130.
- The "docs track main" banner and the unreleased-page notice: phase 131.
- Hero rewrite, section order, index pages, `/compare`: phase 134.

</deferred>
