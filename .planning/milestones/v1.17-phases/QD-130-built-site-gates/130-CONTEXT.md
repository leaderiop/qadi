# Phase 130: Built-site gates - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning
**Mode:** smart discuss, decided autonomously (owner rule: in `/gsd-autonomous`, grey areas are decided, not asked, picking the most complete clean option)

<domain>
## Phase Boundary

Two new merge gates read the **built** site (`apps/website/dist`) and fail `pnpm check` on a broken link or a false
claim, so the copy phases 131-137 write is checked as it lands:

- `scripts/check-website-links.mjs` (`pnpm spec:website-links`, SGATE-01)
- `scripts/check-website-claims.mjs` (`pnpm spec:website-claims`, SGATE-02)

Both are wired as `pnpm check` steps with DoD rows, the README count and a history line (SGATE-03), in the phase's last
plan, after a non-destructive merge check against `devtools` decides the step numbers.

Not in this phase: external links (never gated; network and flaky), playground presets (Phase 132 adds the file; the
claims gate states "no presets file, skipped" until then), the ordered sidebar (Phase 137), copy rewrites (131-135).

Files v1.16 touches stay untouched: `AGENTS.md`, `CONTRIBUTING.md`, `scripts/check-house-style.mjs`,
`scripts/check-package-install.mjs`, and the docs pages `devtools.md`, `reference/upgrading.md`,
`concepts/decision-lifecycle.md`, `packages/audit/capabilities.md`. Never read or write the other checkout
(`/Users/mohammadalmechkor/Projects/Perso/qadi`).

</domain>

<decisions>
## Implementation Decisions

### Shared skeleton (both gates)
- **House gate skeleton**, as `check-api-surface.mjs` and `check-dod-table.mjs`: named checks, each problem printed with a
  `[check-name]` prefix, a one-line pass summary with counts, exit 1 on any problem, and a planted-bad-input self-check
  that runs on every invocation before the real scan (`<gate>: self-check passed (N cases)`), like
  `runFactsSelfCheck`. The logic lives in `scripts/lib/website-links.mjs` and `scripts/lib/website-claims.mjs` (pure
  functions over an in-memory page set, so the self-check feeds planted pages without touching disk); the two
  `scripts/check-website-*.mjs` files read `dist/` and call them.
- **They read `dist/`, they do not build it.** In `pnpm check` they run after `pnpm website` (gate 26), which builds
  `dist/`. Run alone they read whatever `dist/` exists; that is stated in each script's header.
- **Runtime skip is shared, not re-parsed (ADR-QD-059).** When the runtime is below Astro's declared floor, gate 26 skips
  the build, so there is no fresh `dist/`; the new gates then print the same stated skip and exit 0. The floor test is
  lifted from `scripts/check-website-build.mjs` into `scripts/lib/website-runtime.mjs` and imported back by gate 26
  (behaviour identical: gate 26's output unchanged). No third parser.
- **Empty input fails.** A missing `dist/`, a `dist/` with no HTML page, or a scan below its floor exits 1, so a
  zero-page or zero-link run cannot pass.
- **HTML is read with a small attribute scanner, no new dependency.** `linkinator` was the research's option; it needs a
  local server, adds a devDependency, cannot do the sidebar orphan check, and its `--skip` foot-gun (0 links, exit 0) is
  documented. Astro's output is regular, so a scanner for `href`, `src`, `id`/`name` and visible text (script and style
  bodies dropped, entities unescaped) is enough, and its self-check proves it on planted pages. Decided autonomously:
  no supply-chain addition for what about a hundred lines of `node:fs` do. `scripts/` may use Node built-ins.

### Link gate (SGATE-01)
- **`[broken-link]`:** every internal `href`/`src` (root-relative or relative; external `http(s)://`, `mailto:`,
  `tel:`, `data:` and protocol-relative are out of scope) resolves to a file in `dist/` by Astro's rules (`/x/` →
  `x/index.html`, `/x` → `x.html` or `x/index.html`, assets by path). The message names the page and the target.
- **`[missing-fragment]`:** a `#fragment` (same-page or cross-page) must exist as an `id` (or `name`) on the target
  page. Fragments added at runtime by script are not visible to a static scan; any such case is fixed in markup, never
  allow-listed.
- **`[orphan-page]`:** every docs page (`dist/docs/**/index.html`) is reachable from the Starlight sidebar. The sidebar
  is read from the built pages themselves (the union of the sidebar `<nav>` links across docs pages), not from
  `astro.config.mjs`, so it checks what a reader sees. The docs index counts as reached.
- **`[link-floor]`:** the gate fails when it scans fewer internal links than a floor. The floor is set from the first real
  run (rounded down well below it, recorded with the date in the script) and revisited when pages are added or removed.
- **What the first run finds is fixed, never allow-listed.** If a fix would edit a v1.16-owned page, the plan stops and
  records it as a blocker rather than editing it. An orphan fixed by adding a sidebar entry edits `astro.config.mjs`'s
  sidebar block, which Phase 137 reorders; keep any such hunk minimal.

### Claims gate (SGATE-02)
- **`[api-name]`:** every API name the landing states is a package-root export. This **moves** the Phase 129
  `checkLandingNames` call (`scripts/lib/landing-names.mjs`, unchanged) out of `check-website-doc-examples.mjs` into the
  claims gate, so one gate owns "what the landing claims"; DoD row 25 is amended back in place (Revision bump) and row
  25's paragraph stops mentioning names. Decided autonomously: one owner per check over running it twice.
- **`[fact-literal]`:** the visible text of every built page except `blog/` (posts are framed in their own time) is
  scanned for claim patterns, each compared with `readFacts(root)`:
  - package counts: `(N|<number word>) (public )?packages` against `packages.length` (and "N on npm" / "N of M" against
    the released count);
  - versions: `0.\d+.\d+`-shaped Qadi version literals and `v0.\d+` against `facts.version` (an effect or Node version
    is not a Qadi version: patterns are anchored to Qadi context and tuned on the real `dist/` for false positives);
  - Node: `Node (>=|≥)?\d+(\.\d+)*` and `node@…` against `facts.nodeFloor`;
  - gate counts: `N (merge-gate|merge) (steps|gates)` and number-word forms against `gateCount`.
  Patterns are tuned on the real `dist/` until the current site passes with no allow-list; each pattern has a planted
  disagreeing case in the self-check.
- **`[banned-phrase]`:** `compliant`, `certified`, `validated`, `compliance-ready`, `provably`, `guarantee` (and its
  inflections), `bulletproof`, `battle-tested`, matched as whole words, case-insensitive, outside an allow-list of
  **exact negated sentences** kept in the script, each entry the whole sentence as it renders.
  **Scope: every page outside `/docs/`** (the landing, `/compliance/`, the blog, the 404, and any later standalone page
  such as the playground), i.e. where the site speaks about itself. Docs pages are technical reference where "the type
  system's guarantee", "validated at the trust boundary" and Clark–Wilson's "certified transaction procedures" are terms
  of art: a scan of the current `dist/` finds 12 such hits in docs, and one of them is on a v1.16-owned page. Decided
  autonomously; the docs keep their vocabulary, and the claim surfaces get the brand rule. The one current non-docs hit
  (`/compliance/`: the gap between "wired and tested" and "compliant") is a negated sentence and becomes the first
  allow-list entry if it reads as one; otherwise it is reworded.
- **`[presets]`:** prints `no presets file, skipped` while `apps/website/src/data/playground-presets.json` is absent
  (Phase 132 adds the check). Stated, not silent.

### Wiring (SGATE-03), last plan only
- **Opens with `git fetch` and a non-destructive merge check of `devtools` into `website`**: `git merge-tree
  --write-tree HEAD <devtools ref>` (no working-tree change, no commit), then read `package.json`'s `check` from the
  result. If v1.16 appended steps, the new gates take the next free numbers after them; otherwise 30 and 31. The actual
  merge of `devtools` is Phase 136's job, not this phase's.
- **Order:** `pnpm spec:website-links` then `pnpm spec:website-claims`, appended after the last step (after gate 26's
  build, which they read).
- **Edited together:** `package.json` (`check` plus the two scripts), `spec/process/definitions-of-done.md` (two rows,
  their paragraphs, a revision history line), `README.md` ("all twenty-nine gates" → the new count in words), and a
  reserved CCR (`node scripts/next-id.mjs CCR`) recorded in `spec/README.md`. `node scripts/check-dod-table.mjs`,
  `node scripts/spec-revise.mjs --check` and the facts line (`readFacts().gateCount`, now 31) agree. The landing's
  merge-gate figure follows automatically from `readFacts`.
- **A full `pnpm check` runs green with both in the chain** before the phase closes (the mutation step included; if its
  runtime makes that impractical, `pnpm check:pr` plus a separate `pnpm mutation` run, both reported).

### Claude's Discretion
- Exact regexes, the floor value, scanner internals, message wording, and how the self-check fixtures are laid out.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/lib/website-facts.mjs`: `readFacts(root)` (version, packages with `released` and `effectPeer`, nodeFloor,
  effectPeer, coverage, gateCount) and the self-check pattern (`FACTS_SELF_CHECK`, `runFactsSelfCheck`).
- `scripts/lib/landing-names.mjs`: `checkLandingNames` with its 9-case self-check (moves to the claims gate).
- `scripts/lib/merge-gate.mjs`: `mergeGateSteps(root)`; `scripts/lib/public-surface.mjs`: `surfaceOf`.
- `scripts/check-website-build.mjs`: Astro floor read from Astro's manifest, stated skip (source of the runtime lift).

### Established Patterns
- `[check-name]` prefixed problems, counted pass lines, planted self-checks run on every invocation.
- Script names: `spec:*` in `package.json`; `spec:claims` is already taken by the devtools-claims gate (gate 12), hence
  `spec:website-claims`.

### Integration Points
- `package.json` `check`, `spec/process/definitions-of-done.md` (Revision 1.30 now), `README.md` line 459,
  `spec/README.md` CCR rows (last CCR-QD-535).

</code_context>

<specifics>
## Specific Ideas

- The current built site (46 pages) is the tuning corpus; both gates must pass on it with nothing allow-listed except
  exact negated sentences.

</specifics>

<deferred>
## Deferred Ideas

- External link checking (a scheduled `lychee` job outside `pnpm check`), if ever wanted.
- Source file and line numbers in link-gate messages (`starlight-links-validator` style).

</deferred>
