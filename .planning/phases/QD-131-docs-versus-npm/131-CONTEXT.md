# Phase 131: Docs versus npm - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning
**Mode:** smart discuss under /gsd-autonomous: every answer below was decided autonomously (recommended option taken,
most complete design that the v1.16 ownership boundary allows).

<domain>
## Phase Boundary

A docs reader can tell what npm ships from what `main` does: every docs page carries a build-time "docs track main"
banner (last npm release, pending changes), a page about an unreleased package says so and offers no install line that
would 404, and the website doc-examples gate compiles every fence against tarballs packed from the commit instead of
`packages/*/src`. The docs-versus-0.12.0 gap is measured once and recorded. Requirements: NPMD-01..04.

Not in this phase: editing any v1.16-owned file (`docs/reference/upgrading.md`, `docs/packages/devtools.md`,
`concepts/decision-lifecycle.md`, `packages/audit/capabilities.md`, `scripts/check-package-install.mjs`, AGENTS.md,
CONTRIBUTING.md, `scripts/check-house-style.mjs`); spec/'s own fence checker; the playground.

</domain>

<decisions>
## Implementation Decisions

### Banner (NPMD-01)
- **D-01 Mechanism:** the first plan's research verifies on the installed Starlight (0.42.10) which works: route
  middleware (`defineRouteMiddleware`, `starlightRoute.entry.data.banner`) first, a `components.Banner` override as the
  fallback (the roadmap's order). Whichever is chosen, one source decides the banner for every docs page; no page carries
  banner frontmatter of its own.
- **D-02 Content:** "These docs track `main`. The last npm release is **{version}**; **{N} pending change(s)** will ship
  in the next release." `{N}` links to the `.changeset` folder on `main` on GitHub. Wording passes the claims gate (no
  banned phrase) and is written in the site's plain voice (PRODUCT.md, DESIGN.md).
- **D-03 Facts, no registry call:** `{version}` is `readFacts(root).version` (the changesets fixed group, already the
  site's one version source). `{N}` is a new fact, `pendingChanges`: the count of `.changeset/*.md` files other than
  `README.md`, read in `scripts/lib/website-facts.mjs` with planted self-check cases (a missing folder fails, README is not
  counted, zero is a valid answer). The banner is computed at build time from files only; nothing fetches npm.
- **D-04 Zero hides it:** when `pendingChanges` is 0 (right after a version-packages PR consumes the changesets) no
  banner is rendered at all, not an empty one. A planted case proves the zero branch.
- **D-05 Scope:** every Starlight docs page (`/docs/**`). The landing, standalone pages and the blog do not carry it.
- **D-06 Guarded by the claims gate:** `website-claims` gains a `[fact-literal]` family for the banner's
  "N pending change(s)" figure against `pendingChanges` (its version already falls under the version family), with a
  planted disagreeing case. A stale `dist/` built before a changeset was added fails instead of passing.

### Unreleased notice (NPMD-02)
- **D-07 Derived, not flagged:** a package page (`docs/packages/<dir>` and its subpages) shows an "unreleased" notice
  exactly when `readFacts` says that package is not released (`packages[].released`, from its CHANGELOG heading). No
  hand-set frontmatter that can drift; today that is `@qadi/effect-ui` only, and the notice disappears by itself on the
  release that publishes it. Rendered by the same mechanism as the banner (D-01), styled as a Starlight caution aside.
- **D-08 Notice text:** "`@qadi/effect-ui` is not on npm yet. It ships in the next release of the Qadi packages; until
  then the examples on this page track `main`."
- **D-09 Install line:** the `pnpm add @qadi/effect-ui @qadi/core effect` fence on `docs/packages/effect-ui.md` (top of
  the page; v1.16's own edit to that file is at line ~415, so no merge conflict) is replaced by prose stating the install
  line it will be and that it works from the release on, with no copy-paste command block. The peer-range paragraph stays.
- **D-10 Upgrade notes move to Phase 136 (ownership contingency, same pattern as the roadmap's NPMD-03 contingency):**
  the unreleased `0.13:` sections and the `pnpm add @qadi/effect-ui …` line at `upgrading.md:1925` live in a v1.16-owned
  file that v1.16 is still editing (+112 lines on `devtools`). Their notice, the install-line removal and a claims-gate
  rule `[unpublished-install]` (an install command naming a `@qadi/*` package that facts say is unreleased fails, on
  every page) land in Phase 136's first plan, after the merge, where the rule can go live green with no exemption.
  NPMD-02 is therefore **not** marked complete in Phase 131: the traceability row becomes "Phase 131 (package pages),
  Phase 136 (upgrade notes, install-line rule)" and is checked in 136. Decided autonomously: an exemption or an edit to an
  owned file are both worse than a recorded split.

### Doc examples against packed tarballs (NPMD-03)
- **D-11 Pack routine:** `scripts/lib/pack-sandbox.mjs` is a knowingly temporary second copy of gate 14's pack-and-install
  routine (`pnpm pack` each public package from the commit, install the tarballs into a fresh sandbox with pnpm, peers
  from the catalog). Gate 14 (`scripts/check-package-install.mjs`) is v1.16-owned and is not edited; the two are unified
  in Phase 136 (deferred). The header says so, with the date.
- **D-12 Which gate:** only the website doc-examples gate (`pnpm spec:website-examples`,
  `scripts/check-website-doc-examples.mjs`) switches: it compiles every website fence with `@qadi/*` resolved from the
  sandbox's `node_modules`, never through `paths` into `packages/*/src`. spec/'s checker (`check-doc-examples.mjs`) stays
  on src: spec/ is normative for `main` and is not what a consumer installs. The shared compile helper in
  `scripts/lib/extract-code-fences.mjs` takes the resolution as a parameter rather than being forked.
- **D-13 All ten packages:** all ten are packed, `@qadi/effect-ui` included; its page's fences must compile against what its
  tarball will ship.
- **D-14 Planted proof that it bites:** the gate's self-check compiles a planted fence importing a name that exists in
  `packages/*/src` but not in the packed declarations, and requires it to fail; the case first asserts the name really is
  in src and really is absent from the packed `.d.ts`, so it cannot pass vacuously. The current docs must pass.
- **D-15 Cost:** pack time is measured in the first plan. A git-HEAD freshness stamp (reuse a sandbox packed from the same
  clean HEAD) is added to the lib only if the measured time hurts `pnpm check` noticeably; otherwise not built.
- **D-16 Contingency (from the roadmap, unchanged):** if a fence on `docs/packages/devtools.md` fails against the packed
  declarations, the switch lands in Phase 136's first plan instead, NPMD-03 moves with it and the traceability table is
  updated. The gate is never left red and no fence is opted out.
- **D-19 A package defect the trial finds is fixed, not deferred (decided autonomously 2026-12-05, after 131-02):**
  plan 131-02's trial compile against the tarballs failed only on `docs/packages/effect-ui.md` (5 fences, TS2883): the
  packed `@qadi/effect-ui` declarations name `HydrationMarker` and `StartupRecheck`, which its barrel does not export,
  so any consumer compiling with `declaration: true` hits the same error. D-16 covers only `devtools.md` (v1.16-owned);
  the wider "build-output cause" reading came from planning, not from this file. So the contingency is withdrawn: an
  added plan re-exports the two types from the barrel (AGENTS.md section 9, "re-export internal types explicitly where
  `.d.ts` emission needs to name them (TS2883)"), with their `spec/overview.md` rows, proves all 106 fences compile
  against the tarballs, and puts NPMD-03 back on Phase 131 in REQUIREMENTS.md. Plan 131-05 then switches the gate as
  written. `packages/effect-ui/src/index.ts` and `Recheck.ts` are not touched by v1.16; its `spec/overview.md` edits
  may conflict at the Phase 136 merge, which resolves them. No changeset is added: the package is unreleased and its
  existing changesets cover the binding.
- **D-17 Gate bookkeeping:** no new `pnpm check` step. The DoD row for `spec:website-examples` is amended in place
  (Revision bump, one history line, a CCR reserved with `node scripts/next-id.mjs CCR`); `check-dod-table.mjs` must stay
  green.

### The 0.12.0 gap (NPMD-04)
- **D-18 One-off, not a gate:** in a scratch sandbox outside the repo, install `@qadi/core@0.12.0` (and the `effect`
  version its peer range resolves) from npm, compile each TypeScript fence of the Getting Started page
  (`apps/website/src/content/docs/docs/index.md*`) with the same compiler options the gate uses, and record in the phase
  summary: each fence (heading, first line), compiles or not with its first diagnostic, the exact commands, the date and
  the resolved versions. The npm fetch is a public read; nothing is published.

### Claude's Discretion
- Exact component/file names, the aside's styling within DESIGN.md's tokens, and the order of plans (the research plan
  for D-01 and D-15 comes first).

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `scripts/lib/website-facts.mjs` — `readFacts(root)` (version from the fixed group, `packages[].released` from each
  CHANGELOG heading, node floor, effect peer) with `FACTS_SELF_CHECK`/`runFactsSelfCheck`; add `pendingChanges` here.
- `scripts/lib/fixed-group.mjs` — `readFixedGroup(root)` reads `.changeset/config.json`'s fixed group.
- `scripts/lib/extract-code-fences.mjs` — the one scratch-tsconfig/`paths`/compile implementation shared by both fence
  checkers.
- `scripts/lib/website-claims.mjs` — fact families and planted self-check (53 cases), where the banner figure joins.
- `scripts/check-package-install.mjs` (gate 14, read-only here) — the pack-and-install routine to copy.

### Established Patterns
- Gate skeleton: `[check]`-prefixed problems, one-line pass summary, planted self-check run before every real scan.
- Facts are read at build time inside Astro frontmatter (`index.astro` already calls `readFacts`); nothing reaches the
  client bundle (129-04 checked `dist/_astro`).
- Starlight component overrides live in `apps/website/src/components/` and are registered in `astro.config.mjs`
  `components` (Header, ThemeSelect, Sidebar today).

### Integration Points
- `apps/website/astro.config.mjs` (`starlight({ routeMiddleware | components })`), `apps/website/src/content.config.ts`.
- `docs/packages/effect-ui.md` (install fence at the top).
- `package.json` `check` order: `spec:website-examples` runs after `typecheck` (which emits `lib/` for packing).

</code_context>

<specifics>
## Specific Ideas

- `.changeset/` holds 135 changesets today (README excluded), so the banner will show on the first build.
- v1.16 (`devtools`) edits `effect-ui.md` only around line 415; the top-of-page edit here does not conflict.

</specifics>

<deferred>
## Deferred Ideas

- Upgrade-notes "unreleased" notice, removal of the `upgrading.md` install line, and the live `[unpublished-install]`
  claims rule: Phase 136, first plan (D-10).
- One pack routine shared by gate 14 and the doc-examples gate: Phase 136, when gate 14 can be edited (D-11).
- A HEAD-keyed pack cache: only if D-15's measurement says so.

</deferred>
