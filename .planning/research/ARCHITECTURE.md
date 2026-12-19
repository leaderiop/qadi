<!-- Merged: the website branch (milestone v1.17) and main (milestone v1.16, shipped and archived) each wrote this file for their own milestone; both are kept below. -->

# Milestone v1.17 (website) — ARCHITECTURE

# Architecture Patterns: v1.17 Website — Value and Truth

**Domain:** Astro 7 + Starlight 0.42 marketing/docs site inside a pnpm monorepo whose merge gate (`pnpm check`, 29 expanded steps) already polices prose against code
**Researched:** 2026-12-05
**Scope:** how the six new pieces (playground, tarball-compiled fences, derived facts, track-main banner, docs/sidebar, three gates) attach to the site and gate code that exists in the `website` worktree, and the build order that keeps merge pain with the parallel v1.16 (`devtools`) branch small. Confidence is HIGH for everything read from the worktree; MEDIUM where marked.

## What exists (read from the worktree, not assumed)

| Piece | Fact that constrains the design |
|-------|--------------------------------|
| `apps/website/src/data/landing-content.js` (256 lines) | Imported by BOTH `index.astro` (server) and `src/scripts/landing.js` (client bundle: `arch, codeColors, features, lines, modelCount, stepInfo`). Anything that touches `node:fs` must never be imported here. `bars` (`"24 / 24"` hard-typed) and `packageBase` (nine hard-typed packages, no `@qadi/effect-ui`) live here. |
| `index.astro` (845 lines) | Hard-types `v0.12.0 · … all nine packages on npm` (line 214) and a "Where it stands" paragraph listing nine packages and `0.12.0` (line 748). `scripts/check-publish-status.mjs` (gate 27) reads exactly those two spots, and `pnpm release:version` runs it with `--fix` to rewrite them. |
| `check-website-doc-examples.mjs` (gate 25) | Walks `apps/website/src/content/docs/**/*.md(x)`, calls `compileFencedExamples` from `scripts/lib/extract-code-fences.mjs`, which writes a scratch tsconfig with `paths: PACKAGE_PATHS` pointing at `packages/*/src/index.ts`. So fences compile against SOURCE, never against the packed `exports` map / `.d.ts`. `PACKAGE_PATHS` is shared with `check-doc-examples.mjs` (spec). |
| `check-package-install.mjs` (gate 14, ~1,680 lines) | Builds, `pnpm pack`s every non-private package into `.package-check/`, extracts each to `.package-check/node_modules/@qadi/<name>`, symlinks root-installed deps (`link()`), probes, type-checks a consumer, then `rmSync(SANDBOX)` at the end (line 1681). The sandbox does not survive the script, and the script is v1.16-touched (commit `5b75b424`). |
| `check-website-build.mjs` (gate 26) | Runtime-scoped (reads Astro's `engines.node`, ADR-QD-059); runs `astro check && astro build` in `apps/website`; output `apps/website/dist` (git-ignored) survives the step. |
| `check-dod-table.mjs` (gate 11) | Expands `scripts.check` recursively with a local `expand`, compares row-for-row to the DoD table, and (check 4) compares README's "all twenty-nine gates" to the count. The DoD has 29 rows; `check`'s top-level `&&` has 19 parts. The landing's `24 / 24` matches neither. **The only defensible definition of "gate count" is the expanded step count (29)**: it is what the DoD and README already use and what check 4 already enforces. |
| `astro.config.mjs` | Hand-written sidebar (Concepts is `autogenerate` = alphabetical), `components` overrides already for `Header`, `ThemeSelect`, `Sidebar`. A `slug:` that does not exist fails `astro build`, which is an existing integrity check. Sidebar label reads "Upgrading to 0.11" (v1.16's 120-17 will almost certainly edit this line). |
| `packages/core` exports map | `types/import/default` point at `./lib/*` (built); only a `bun` condition points at `src`. So a Vite island that imports `@qadi/core` resolves to **built `lib/`**, which exists in `pnpm check` after gate 14's `pnpm build` but not in a fresh clone. |
| Public package source of truth | `packages/*/package.json` where `private` is not true (gate 14 already discovers them this way); version = the changesets fixed group (gate 27's reference); Node floor = root `package.json` `engines.node` (`>=22.12.0`); API names = the surface `check-api-surface.mjs` computes (`surfaceOf`, regex over `src/index.ts` re-exports). |
| Policy codec | `@qadi/core` exports `fromJson`/`fromJsonValue`/`toJson` (`Policy.ts`) and `decide`/`evaluate`; there is no `PolicyFromJson`. The playground uses `fromJson`. |

## Recommended Architecture

One idea carries the whole milestone: **a fact has one reader, and the site renders from it or a gate compares against it. Never a third hand-typed copy.** Two mechanisms, chosen per surface:

1. **Render** from facts where a template owns the number (landing, banner, footer, packages table).
2. **Scan built HTML** against facts where prose owns the number (docs `.md`, compliance; blog excluded as dated history). One scan of `dist/` covers every page regardless of how the number got there.

```
 repo files (single sources)                      consumers
 ───────────────────────────                      ─────────
 packages/*/package.json ─┐
 root package.json        ├─► scripts/lib/website-facts.mjs ──► index.astro frontmatter ─► landing sections,
   (engines, scripts.check)│     readFacts(root) → plain JSON    DocsBanner.astro        hero badge, banner,
 packages/*/src index ────┘     (pure node:fs, NO astro)         packages table          footer
                                       │
                                       ├─► check-website-claims.mjs  (dist HTML scan + API names + playground presets)
                                       └─► check-publish-status.mjs  (shrinks: index.astro leaves its list)

 packages (pnpm pack) ─► scripts/lib/pack-sandbox.mjs ─► .website-doc-examples/node_modules/@qadi/* ─► fences compile via real exports map
 apps/website/dist ───► check-website-links.mjs   (internal hrefs, anchors, sidebar orphans)
 @qadi/core lib/ ─────► playground island (dynamic import, own page) ─► presets decoded+evaluated in check-website-claims
```

### Component Boundaries

| Component | New / Modified | Responsibility | Talks to |
|-----------|---------------|----------------|----------|
| `scripts/lib/website-facts.mjs` | **NEW** | `readFacts(root)` returns `{ version, nodeFloor, packages[], gateCount }`. Pure `node:fs` + `node:path`; no Astro import, so gates and Astro frontmatter both use it. | root + package manifests, `merge-gate.mjs` |
| `scripts/lib/merge-gate.mjs` | **NEW (extract)** | `expandCheck(scripts)` lifted verbatim from `check-dod-table.mjs`; that script and `website-facts.mjs` both import it. One definition of "the steps `pnpm check` runs". Fallback if the extraction is unwelcome: count the DoD table rows (gate 11 already guarantees rows equal steps). | `package.json` |
| `scripts/lib/public-surface.mjs` | **NEW (extract)** | `surfaceOf(pkg)` and its parser lifted from `check-api-surface.mjs`; that script and the landing API check import it. | `packages/*/src/index.ts` |
| `scripts/lib/pack-sandbox.mjs` | **NEW** | `packPublicPackages({ sandbox })` returns `{ installed[], modules }`: build, `pnpm pack`, `tar xzf`, link root deps. Lifted from gate 14 lines ~286-405. | gate 14 (late), website fence checker |
| `scripts/lib/extract-code-fences.mjs` | **MODIFIED** | `compileFencedExamples` gains `resolution: "src" \| "installed"` (default `"src"`, so the spec checker is untouched). `"installed"` omits `paths` and compiles inside the sandbox dir so `@qadi/*` resolves through `node_modules`. | both fence checkers |
| `scripts/check-website-doc-examples.mjs` | **MODIFIED** | Packs once via `pack-sandbox.mjs` into `.website-doc-examples/`, compiles with `resolution: "installed"`, still runs `refuseRawDecisionReads` first. Gate number and command unchanged; DoD row 25 text amended. | `pack-sandbox`, `extract-code-fences` |
| `scripts/check-website-links.mjs` | **NEW gate** | Walks `apps/website/dist/**/*.html`: every internal `href`/`src` resolves to a file, every `#fragment` exists as an `id`, every docs page is reachable from the sidebar nav (orphan check). Fails if `dist` is absent or empty. | `dist/` |
| `scripts/check-website-claims.mjs` | **NEW gate** | Three named checks, `check-api-surface` style. (1) API-NAME: every identifier the landing declares as an API (`features[].api`, `apiRows[].call`, `lines` tokens tagged `f`, `featDemos`, `@qadi/*` names) is a public export or a package name. (2) COUNT: scan `dist/**/*.html` (blog excluded) for claim patterns (`Node \d+`, `(nine\|ten\|\d+) packages`, `\d+ (merge )?gates`, version literals) and compare with `readFacts`. (3) PRESETS: decode and evaluate each playground preset with built `@qadi/core` and compare to its stated decision. | `website-facts`, `public-surface`, `dist/`, `landing-content.js`, presets JSON |
| `apps/website/src/data/landing-content.js` | **MODIFIED** | Keeps presentation data only. `packageBase` loses its authority over *which* packages exist: names come from facts, `tag`/`desc`/`href` stay here keyed by name. A package with facts but no entry (today: `@qadi/effect-ui`), or the reverse, fails COUNT. `bars` loses `"24 / 24"`; the value is filled in `index.astro`. Stays free of `node:*` (it is in the client bundle). | `index.astro` |
| `apps/website/src/pages/index.astro` | **MODIFIED, then split** | Frontmatter calls `readFacts`; hero badge and "Where it stands" render from it. Then (landing phase) split into `src/components/landing/*.astro`, one per `pageSections` entry. | facts, landing components |
| `apps/website/src/components/DocsBanner.astro` | **NEW** | Starlight `Banner` override (MEDIUM: key is in Starlight's overrides reference; unexercised on 0.42.10). Always renders "These docs track `main`; npm has `<facts.version>`" with a link to the upgrade notes. Registered in `astro.config.mjs` `components`. | facts, Starlight |
| `apps/website/src/pages/playground.astro` | **NEW** | Standalone page (same shell as `compliance.astro`, `SiteNav`), hosts a custom element; its `<script>` does a **dynamic `import()` of the engine on first interaction / when visible**, so landing and docs pay nothing. | `playground/engine.ts`, presets |
| `apps/website/src/playground/engine.ts` | **NEW** | The only module that imports `@qadi/core`. `fromJson(text)` (core's untrusted-input decoder; never `eval`) → subject from JSON → `decide(policy)` with the subject/resolver layers → `{ decision, trace } \| { refusal }`. A pure function of `(policyText, subjectText)` so the claims gate can call it in Node. | `@qadi/core` `lib/` |
| `apps/website/src/data/playground-presets.json` | **NEW** | `{ name, policy, subject, expect: "Allow" \| "Deny" }`. `expect` is what PRESETS pins, so a preset cannot lie. | claims gate, engine |
| `apps/website/package.json` | **MODIFIED** | Adds `"@qadi/core": "workspace:^"` and `"effect": "catalog:"` (one effect instance, AGENTS.md §16) and a `prebuild`/`predev` that runs the workspace build so `lib/` exists on a fresh clone. | pnpm workspace |
| `apps/website/astro.config.mjs` | **MODIFIED (twice)** | `components.Banner` registration (early); final ordered sidebar with explicit `slug:` entries (last). | Starlight |
| `package.json` (root) | **MODIFIED** | Append `spec:website-links` and `spec:website-claims` to the **end** of `check`; add script entries. | gate chain |
| `spec/process/definitions-of-done.md`, `README.md` | **MODIFIED** | Rows 30-31 appended, row 25/27 text amended, change-history 1.29, step paragraphs; README "twenty-nine" becomes "thirty-one" (`check-dod-table` check 4 enforces). | `check-dod-table` |

### Data Flow for Derived Facts

```
readFacts(root):
  packages  = packages/*/package.json  where !private      → names, count   (gate 14 discovers the same way)
  version   = fixed-group version                          → "0.12.0"       (gate 27 CHECK 1 guarantees agreement)
  nodeFloor = root package.json engines.node               → ">=22.12.0"
  gateCount = expandCheck(scripts.check).length            → 29 today, 31 after this milestone
```

- **Render path (Astro build time).** `index.astro` frontmatter and `DocsBanner.astro` call `readFacts(new URL("../../../../", import.meta.url))`. Astro runs frontmatter in Node, so `node:fs` is legal there and **only there**. Values reach the client as `data-*` attributes if `landing.js` ever needs one; `landing.js` keeps importing only presentation exports.
- **Scan path (post-build).** `check-website-claims.mjs` reads `dist/` and the same `readFacts`. A number typed in a `.md` doc (e.g. "Node 20+" in a quickstart) is found by the HTML scan, so docs authors need no new syntax (no remark plugin, no MDX conversion). Prose that must stay version-exact links the banner or a facts-rendered page instead of repeating the number.
- **Packages table.** Facts supply the *set* of names; `landing-content.js` supplies the per-name copy. Both directions checked.
- **Gate 27 (`check-publish-status`) shrinks, it does not duplicate.** Once `index.astro` renders the version from facts it has no literal for gate 27 to check; remove `index.astro` from its file list and its `--fix` rewrite list, and amend DoD row 27's text, in the **same plan** that makes the page derive the version. Leaving it in yields a gate that finds no literal and either fails or silently passes.
- **Which Node floor.** The site states the workspace floor (what a consumer needs). Astro's floor (gate 26) and the CI matrix legs (`22.12.0`, `26`) are different facts and are never quoted.
- **Deploy risk (MEDIUM).** No `vercel.json`/`netlify.toml` in the repo, so the host config is unknown. `readFacts` reads `../../packages/*` and the root manifest at build time, which needs a monorepo-root checkout. If the host builds with root = `apps/website` only, the build breaks. Confirm the deploy root before phase 129; the fallback is a committed `facts.generated.json` written by the same function and compared to a fresh `readFacts` by the claims gate.

### Fences Against Tarballs

```
check-website-doc-examples.mjs
  └─ packPublicPackages({ sandbox: ".website-doc-examples" })               # pnpm pack ×10, tar xzf, link root deps
  └─ compileFencedExamples({ resolution: "installed", outDir: sandbox })    # no `paths`; tsc resolves @qadi/* via packed exports + lib/*.d.ts
```

- **Own sandbox, not gate 14's.** Gate 14 deletes `.package-check` when it finishes and `pnpm check` is all CI runs, so reusing it would couple two steps by ordering and a developer running only `pnpm spec:website-examples` would find nothing. Each script packs itself; `pack-sandbox.mjs` is the one shared implementation. Cost is ten `pnpm pack`s (each `prepack` is an incremental `tsc -b`, cheap after gate 14).
- **What this proves and what it does not.** Every fence compiles against what *would ship from this commit*: the `exports` map, `lib/*.d.ts`, no reliance on `src/` path aliases. It does **not** compile against published npm `0.12.0` (a registry call inside a gate is the ambient input AGENTS.md §6 rules out; gate 27's header says the same). The track-main banner states that remaining gap honestly, which is why the banner and the tarball switch belong in one phase.
- **Subpath entry.** `@qadi/devtools/react` resolves through the packed exports map; `PACKAGE_PATHS` stays for the spec checker only.
- **Gate 14 adoption is a separate, late plan.** Switching gate 14 to import `pack-sandbox.mjs` edits a script v1.16 is also editing (it appended a `sourceFromStream` probe). Two copies of "pack the packages" is the defect this repo reasons against, so adopt it, but after v1.16 is merged into `website`. Until then `pack-sandbox.mjs` is a knowingly temporary second copy and the plan that creates it must say so.

### Playground Island

- **No UI framework.** The site has none (no React/Preact integration); adding one for one widget is a new dependency tree. A custom element plus an Astro `<script>` (Vite-bundled) suffices: two `<textarea>`s (policy JSON, subject JSON), a preset `<select>`, an output `<pre>` for the decision and trace.
- **Input is JSON, decoded by core.** Policies are data (the Policy ADT crosses a trust boundary, AGENTS.md §7); the engine calls `fromJson` and shows the typed refusal (`NotJson`/`TooDeep`/`Malformed`) as the error. No TypeScript compiler in the browser, no `eval`. TypeScript authoring stays a docs/quickstart story.
- **Runs on `lib/`, so a built workspace is a precondition.** Put the workspace build in the website's `prebuild`/`predev`; in `pnpm check` it is a no-op rebuild (gate 14 built already). Do not alias `@qadi/core` to `src/`: the playground would demonstrate unshipped behaviour, the drift this milestone removes.
- **Bundle budget (MEDIUM, unmeasured).** Effect plus core's schema codec is not small. Structural mitigations: dynamic import, its own page, `sideEffects: false`. Measure the gzip of the playground chunk in the playground phase and record it; if it blows the owner's budget, drop the "embed in landing" idea, not the page.
- **Presets are tested.** PRESETS imports `engine.ts` (plain TS, no DOM) and evaluates each preset in Node. This is the only automated proof the island's logic works, because the website has no browser test.
- **Trace rendering** reuses the landing's trace colour pairs as CSS classes, so the playground and the landing Allow/Deny walkthrough read as one product.

### Sidebar and Docs Structure

- **Explicit `slug:` list for Concepts**, grouped (for example Foundations, Evaluating, Enforcing, Data and history, Security models), replacing `autogenerate`. A concept page not listed is an orphan (`check-website-links` reports it); a listed slug that does not exist fails `astro build`. Alphabetical autogenerate cannot express teaching order, and `sidebar.order` frontmatter would touch ~20 content files (more conflict surface).
- New pages (quickstart, example-app walkthrough, guides) are new files, so they cannot conflict with v1.16; the **only** shared lines are the sidebar block and the pages v1.16 edits.
- The reference entry "Upgrading to 0.11" is v1.16 territory (120-17 writes 0.13 notes). Do not touch that line until v1.16 is merged.

## Patterns to Follow

### Pattern 1: A single reader for a fact, shared by render and gate
**What:** `readFacts` is the only function that opens `package.json`; pages and gates call it; nothing re-parses.
**When:** version, package set/count, gate count, Node floor.
**Example:**
```js
// scripts/lib/website-facts.mjs
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expandCheck } from "./merge-gate.mjs";

export const readFacts = (root) => {
  const manifests = readdirSync(join(root, "packages"))
    .map((d) => JSON.parse(readFileSync(join(root, "packages", d, "package.json"), "utf8")))
    .filter((m) => m.private !== true);
  const rootManifest = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
  return {
    version: manifests[0].version,
    nodeFloor: rootManifest.engines.node,
    packages: manifests.map((m) => m.name).sort(),
    gateCount: expandCheck(rootManifest.scripts).length,
  };
};
```

### Pattern 2: Gate scripts follow the house skeleton
Header comment stating the drift that motivated it; numbered named checks; `failures[]` with `[check-name]` prefixes; exit 1; **fail when the thing scanned is empty or missing**; planted-bad-input self-check run first (as gate 14's check 3c does). A gate that needs `dist/` says "run `pnpm website` first" rather than crashing.

### Pattern 3: Append gates, never insert
New steps go at the **end** of `check` (rows 30-31). Inserting mid-chain renumbers every later row and every "gate N" reference (the cost CCR-QD-075 and CCR-QD-108 paid). Both need `dist/`, so they come after step 26 anyway. Two rows (links; claims with its three named checks) mirrors `check-api-surface` (four checks, one row).

### Pattern 4: Runtime scoping for gates that need `dist/`
Gate 26 prints a skip on a runtime below Astro's floor. The two new gates must print the same skip instead of failing on a missing `dist/`. Share the floor test by extracting it from `check-website-build.mjs`; do not write a third floor parser (ADR-QD-059).

### Pattern 5: Landing as sections driven by `pageSections`
One component per `pageSections` entry; the rail, ids and `landing.js` scroll-spy read the one list (the file already says so). Move inline styles into `landing.css` classes only for sections being rewritten, not wholesale. The value work adds and reorders sections; doing that inside one 845-line file coupled to 1,296 lines of untested JS is where the scroll-spy overlap regressed.

## Anti-Patterns to Avoid

### Anti-Pattern 1: Importing `readFacts` (or any `node:*`) from `landing-content.js`
**Why bad:** the module is bundled into the browser by `landing.js`.
**Instead:** facts enter through `index.astro` frontmatter only.

### Anti-Pattern 2: A committed generated facts file as the primary mechanism
**Why bad:** a second stored copy; forgetting to regenerate is the drift being removed. Acceptable only as the deploy-root fallback, compared to a fresh read.

### Anti-Pattern 3: Reusing gate 14's sandbox
**Why bad:** gate 14 deletes it; hidden ordering contract.

### Anti-Pattern 4: Scanning docs source for claims instead of built HTML
**Why bad:** misses numbers from components, frontmatter, sidebar, `<title>`/og tags.
**Instead:** scan `dist/` text once, with a small allow-list (blog; upgrade notes where a past version is the point).

### Anti-Pattern 5: Aliasing the playground's `@qadi/core` to `src/`
The live demo would disagree with the package people install.

### Anti-Pattern 6: Compiling fences against the registry
Unreproducible input in a gate (AGENTS.md §6). The banner states the gap.

## Scalability Considerations

| Concern | Now | After v1.17 | Later |
|---------|-----|-------------|-------|
| Gate wall time | gate 25 one `tsc`; gate 26 one build | +10 `pnpm pack`s (tens of seconds), +2 HTML scans (seconds); `dist/` reused | shard the scratch dir per package if fences grow |
| Facts sources | 4 | 4 (a new one is a line in `readFacts` and a row in the COUNT pattern table) | keep COUNT patterns as a table, not branches |
| Docs pages | ~40 | + quickstart, walkthrough, guides | orphan check keeps the sidebar honest |
| Playground bundle | none | one lazily loaded chunk | budget in the gate if it regresses |

## Build Order (minimising conflict with v1.16)

**Where v1.16 collides (from commits `5b75b424`, `c6722245` and the milestone note; the full v1.16 file list was not diffed):**

| Shared file | v1.16 edit | v1.17 edit | Resolution |
|-------------|-----------|------------|------------|
| `docs/packages/devtools.md` | 120-14 (`sourceFromStream`) | fix examples | docs-content phase last, after merge |
| `docs/reference/upgrading.md` and its sidebar label in `astro.config.mjs` | 120-17 (0.13 notes) | relabel, ordered sidebar | sidebar phase last, after merge |
| `scripts/check-package-install.mjs` | probes added | adopt `pack-sandbox.mjs` | adopt last, after merge; until then `pack-sandbox` is a temporary copy |
| `package.json` `check`, DoD table, README gate count, DoD change-history line | any new gate/row | rows 30-31, count word, history 1.29 | the change-history is **one long line**: both branches prepend, a guaranteed textual conflict. Keep every DoD/README/`package.json` edit in the **last plan of its phase**, and merge the other branch right before it; re-run `check-dod-table` to confirm numbering |
| `spec/overview.md`, `packages/*` | API additions | none | none; `public-surface` sees v1.16's additions automatically after merge |
| `extract-code-fences.mjs` `PACKAGE_PATHS` | new entry point, if any | adds `resolution` option | different hunks; leave `PACKAGE_PATHS` alone |

Phases 129-133 create **new files** or edit files v1.16 has no reason to touch (`index.astro`, `landing-*`, `check-website-*`, `DocsBanner.astro`), so they run now.

**Phase 129: Facts foundation** (visible change: corrected numbers only)
1. Extract `scripts/lib/merge-gate.mjs` from `check-dod-table.mjs` and `scripts/lib/public-surface.mjs` from `check-api-surface.mjs` (behaviour identical; run both gates to prove it).
2. Add `scripts/lib/website-facts.mjs`.
3. `index.astro` hero badge, status paragraph, packages set and `bars` render from facts; add the missing `@qadi/effect-ui` entry and the correct Node floor. Remove `index.astro` from `check-publish-status.mjs` and amend DoD row 27 text in the **same plan**.
4. Owner question: what is the deploy root?
- Avoids: hard-typed counts; node built-ins in the client bundle.

**Phase 130: Built-site gates (links, claims)**
1. `check-website-links.mjs` and `check-website-claims.mjs` (API-NAME and COUNT; PRESETS reports "no presets file, skipped" until phase 132, stated, not silent).
2. Fix what they find on the current site.
3. Last plan: append rows 30-31 to `check`, DoD, README count word, history line.
- Depends on 129. Gates before content so the rewrite is verified as it lands.

**Phase 131: Banner and tarball fences**
1. `DocsBanner.astro` and `components.Banner` registration (one hunk in `astro.config.mjs`, far from the sidebar).
2. `pack-sandbox.mjs`, `resolution: "installed"`, switch `check-website-doc-examples.mjs`. Expect fences that compiled against `src` to fail against `lib/*.d.ts`; fix those in pages v1.16 does not touch. If a v1.16-owned page (devtools.md) fails, make the switch land in phase 134 instead rather than leaving the gate red or opting fences out.
- Avoids: gate 14 edits.

**Phase 132: Playground** (independent of 131; can run in parallel)
1. Website deps (`@qadi/core`, `effect`) and the `prebuild`/`predev` workspace build.
2. `engine.ts`, presets JSON, `playground.astro`, nav link in `SiteNav.astro`.
3. PRESETS check goes live; record the chunk size.

**Phase 133: Landing value and UX**
1. Mechanical split of `index.astro` into `components/landing/*` (no behaviour change).
2. Outcome-led hero, the reader's problem as 01, every feature/model/package, Promise path, `@qadi/effect-ui`, wider comparison, "when not to use", Part 11 control table on `compliance.astro`, header/fonts/favicon/og/Arabic wordmark, scroll-spy overlap fix. Code samples are covered by API-NAME.
- Depends on 129-130 (gates in place) and 132 (playground link). No v1.16 files.

**Phase 134: Docs content (LAST, after v1.16 is merged into `website`)**
1. Merge v1.16 first; re-run `pnpm check` to see what its pages now say.
2. Ordered Concepts sidebar, upgrade-notes relabel, quickstart, example-app walkthrough, guides, wrong-example fixes (devtools fences included), the tarball switch if deferred from 131, `pack-sandbox` adoption in gate 14, gate count and DoD history recomputed.
3. Final `check-website-links` orphan pass over the new sidebar.
- Holds every shared-file edit so there is one conflict-resolution point, not one per phase.

**Ordering rationale:** facts before gates (gates read facts); gates before content (content is checked as written); banner/tarball and playground are independent and touch only new or non-v1.16 files; every edit to a v1.16-touched file sits after the merge.

## Research Flags

| Phase | Flag |
|-------|------|
| 129 | Deploy root unknown (no host config in repo): confirm before building on `readFacts`. |
| 130 | COUNT pattern table and allow-list need tuning on the real `dist/` (false positives such as "the first nine" will make the gate noisy). |
| 131 | Verify Starlight 0.42.10 honours `components.Banner`; expect new type errors surfaced by compiling against `lib/*.d.ts`. |
| 132 | Measure the chunk; confirm `fromJson` + `decide` + the subject layer yields a renderable trace (the API was read at index level, not exercised). |
| 133 | Standard Astro work; the risk is scroll-spy regression in `landing.js` (no test): rely on a manual pass plus the links gate's anchor check. |
| 134 | Conflict resolution against v1.16; otherwise content. |

## Sources

- Worktree reads (HIGH): `apps/website/astro.config.mjs`, `src/data/landing-content.js`, `src/pages/index.astro`, `scripts/check-website-doc-examples.mjs`, `scripts/lib/extract-code-fences.mjs`, `scripts/check-package-install.mjs` (pack/extract/link, sandbox removal), `scripts/check-website-build.mjs`, `scripts/check-dod-table.mjs`, `scripts/check-publish-status.mjs`, `scripts/check-api-surface.mjs`, `spec/process/definitions-of-done.md`, root `package.json`, `packages/core/package.json`, `packages/core/src/index.ts`, `AGENTS.md` §6, §11, §12, §15, §16.
- Starlight overrides reference and `banner` frontmatter via Context7 `/withastro/starlight` (HIGH for the override mechanism, MEDIUM that `Banner` behaves as expected on 0.42.10).
- v1.16 overlap inferred from recent commits and the milestone note (MEDIUM).


---

# Milestone v1.16 (devtools enhancement, shipped) — ARCHITECTURE

# Architecture Patterns

**Domain:** Devtools enhancement for an Effect v4 authorization library (milestone v1.16, Phases 120-128)
**Researched:** 2026-12-04
**Overall confidence:** HIGH for the integration points (every file below was read in this tree); MEDIUM for the three design calls marked "decide in phase" (redaction carrier, replay source, island package home); LOW only where marked.

Scope: only what the new features need. "Existing" facts are cited to files read on `devtools` at `60599cd1`.

---

## Recommended Architecture

Three moves carry the milestone (matching the report): **records become self-describing**, **the model goes public and the dock becomes an island**, **a second shell (CLI/MCP) reads the same model**. The seams that already exist do most of the work; the milestone adds fields to a record, one projection step before the sink, one collector change, one transport, and one contract move. It does not add an evaluator.

```
 PRODUCER PROCESS (server / browser / edge)                           CONSUMERS
┌────────────────────────────────────────────────────────┐
│ @qadi/core                                             │
│  decideQuestion (Lifecycle.ts)                         │
│   ├ evaluate span ── traceId/spanId (Effect.currentSpan)│
│   ├ Stamp{evaluationId, at, traceId, spanId}  <- NEW   │
│   └ emit(decisionRecordFor(...)) ──> sinkEmitter       │
│                                       (SinkEmit.ts)    │
│        shapeRecord(record, sink.shaping)  <- NEW        │   (redaction + policyRef,
│        │   erased[], policyRef                          │    ONE call, before sink.record)
│        ▼                                                │
│  DecisionSink ─ makeDecisionLog({redaction,catalog}) ───┼──> /__decisions (SSE, reauth default ON)
│        │ read(): backlog + live + dropped (seq gaps)    │    /__decisions/backlog
│  port spans ◄─ children of the evaluate span            │    /__diagnostics  <- NEW (wiring, activity,
│        ▲                                                │                       portCalls, dropped, hello)
│  collectPortCalls (devtools) keeps parent/trace/span ids│    CORS middleware  <- NEW (before the guard)
└────────────────────────────────────────────────────────┘
        │ same-process join: call.parentSpanId === record.spanId
        ▼
 @qadi/devtools (headless model, React-free, DOM-free)
  Source (EventSource | sourceFromStream <- NEW fetch+headers+typed refusals | DecisionLog | records)
   -> TimelineStore (acceptMany, ring, per-frame defer <- CHANGED)
   -> PairIndex (incremental by evaluationId <- CHANGED, replaces pairedEntries scan in DockSession)
   -> DockModel (PUBLIC <- CHANGED) : stores + gates feed (keyed by PolicyRef) + diagnostics feed
   -> model-only features: WhyNot, TraceView, TimelineDiff, Pins, ExportTest, PolicyDiff, Replay, Coverage, Matrix, WhoCan
        │
        ├── @qadi/devtools/island <- NEW  mountDevtools(el, opts) in a shadow root (Effect UI; fallback React)
        ├── @qadi/devtools/react   (thin wrapper: useEffect -> mountDevtools; existing panels deleted or kept per spike)
        ├── @qadi/devtools/server <- NEW  devtoolsServer({...}) = { layer, routes }
        └── @qadi/cli <- NEW  tail | explain | devtools <url> | mcp <url>  (effect/cli + effect/ai/McpServer)

 GATE REGISTRY (who is asking)
  @qadi/core GateRegistry contract <- MOVED from @qadi/react/GateWriter.ts, keyed by PolicyRef
     ▲ writes                          ▲ writes
  @qadi/react (useGate / <Can>)     @qadi/effect-ui (Can/Cannot Mount marker) <- NEW registration
     └──────────── read by devtools gates feed via GateRegistryLike (structural, unchanged shape + policyRef)
```

### Component Boundaries

| Component | Responsibility | Communicates With | New / Modified |
|-----------|---------------|-------------------|----------------|
| `core/SinkRecordFields.ts` | Record envelope fields, stated once (ADR-QD-135) | `DecisionRecord.ts`, `SinkCodec.ts` (derives wire), `SinkEmit.ts` | **Modified**: add optional `traceId`, `spanId`, `policyRef`, `erased` (decision); `traceId`, `spanId` (obligation) |
| `core/Lifecycle.ts` | Mint id, span, metrics, record | `EvaluationSpan.ts`, `SinkEmit.ts` | **Modified**: read the evaluate span's ids into `Stamp`; move the denial log line off the tracer logger |
| `core/SinkEmit.ts` | The one place a record reaches a sink (INV-QD-035, `sink-read-once`) | `DecisionSink.ts`, new `Redaction.ts` | **Modified**: apply `shapeRecord` once before `sink.record`; `Stamp` gains ids |
| `core/Redaction.ts` | `Redaction` value (path erase/mask/project-to-id), `shapeRecord`, `erased` accounting | `SinkEmit.ts`, `DecisionLog.ts` | **New** (package-private module; `Redaction` type + constructors exported via the named barrel) |
| `core/DecisionSink.ts` | Write-only port | `SinkEmit.ts` | **Modified**: optional `shaping?: { redaction?, catalog? }` beside `name?` (same pattern; never an input to a decision) |
| `core/DecisionLog.ts` | Bounded sink + history + feed | `DecisionStream.ts`, http routes | **Modified**: `makeDecisionLog({ redaction, catalog })` (required-or-explicit for the server preset); `read()` also returns `dropped` (seq-gap count); `ingest` re-applies redaction (idempotent) |
| `core/PolicyCatalog.ts` | `name#hash` refs | `SinkEmit`, gates, effect-ui | **Modified**: `refOf(policy)` reverse lookup (Option), export the hash (`policyHashOf`) from the existing private `hashOf`/`render` |
| `core/DecisionStream.ts` | SSE vocabulary and frame decode | http stream route, devtools Source | **Modified**: `synced` data gains optional `dropped` (or a new named event), decoder tolerant |
| `core/GateRegistry.ts` | Gate registry contract + `makeGateRegistry` + writer | react, effect-ui, devtools (structural) | **New** (moved from `react/GateWriter.ts`; React-free by construction; no DOM lib, so `element: unknown`) |
| `http/DevtoolsRoutes.ts`, `DevtoolsRouteAddress.ts` | One mount for the devtools surface | `DecisionStreamRoute`, new `DiagnosticsRoute` | **Modified**: `DevtoolsRoute` union gains `"diagnostics"`; options gain `cors`; `reauth` default flips |
| `http/DecisionStreamRoute.ts` | SSE + recheck | `GuardRoute`, `AuthorizeRequest` | **Modified**: `reauth` becomes `ReauthPolicy = { interval } \| "off"`, default a bounded interval |
| `http/DiagnosticsRoute.ts` | Guarded JSON GET of an encoded diagnostics value | `GuardRoute.addGuardedRoute` | **New**: takes `read: Effect<Json>`; knows nothing of devtools types |
| `http/DevtoolsCors.ts` | CORS answered before routing, so preflight never needs an unguarded route | `HttpMiddleware.cors` | **New** (package-private; surfaced through `DevtoolsRoutesOptions.cors`) |
| `devtools/model/PortCalls.ts` | Collect port spans | `Tracer`, `PortDescription` | **Modified**: rows carry `traceId`, `spanId`, `parentSpanId`; log gains `callsOf(spanId)` |
| `devtools/model/Source.ts` | Record sources | `DecisionStream` | **Modified**: `sourceFromStream` (fetch + headers, `Refused{status} / Disconnected{cause} / Connected` as a `Data.taggedEnum`), `SourceRead.dropped?`; `SourceState` stream |
| `devtools/model/Timeline.ts`, `TimelineStore.ts` | Ordered, bounded view | `DockSession`, feeds | **Modified**: `acceptMany`, ring storage behind the same `Timeline` read type, per-frame `defer` injected (runtime-neutral) |
| `devtools/model/Pairing.ts`, `DockSession.ts` | Same decision in two processes | Timeline | **Modified**: `PairIndex` maintained incrementally; `DockSession.ts:71,101` stops calling `pairedEntries` |
| `devtools/model/DockModel.ts` | The dock's stores and rules | feeds, sessions | **Modified**: made public (barrel + ADR-QD-099/173 amendment); lens session exposed; stores list in BEH-QD-700 grows |
| `devtools/model/Gates.ts`, `GatesFeed.ts` | Join asked questions with live gates | `GateRegistryLike` | **Modified**: join keyed by `PolicyRef` (+ resource id, subject key), not structural `Policy` equality |
| `devtools/model/Diagnostics*.ts`, `Wiring.ts` | Wiring/activity reading | `mergeReading` | **Modified**: remote reading decoded from `/__diagnostics`, one column per environment |
| `devtools/model/{WhyNot,TraceView,TimelineDiff,Pins,ExportTest,PolicyDiff,ImpactReplay,Coverage,Matrix,WhoCan,Faults}.ts` | Feature models (pure, headless) | `Inspect`, `Explanation`, `SimulationSession`, `Edits`, `FieldLattice` | **New** |
| `devtools/lens/Lens.ts` | Pure geometry (DOM-structural, no React) | island, React wrapper | **Moved** from `react/Lens.ts`; `useLens.ts` listeners move into the island |
| `devtools/island/*` | Shadow-root dock | public model | **New entry** `@qadi/devtools/island` |
| `devtools/server/*` | `devtoolsServer` preset | `@qadi/http`, `@qadi/core`, model | **New entry** `@qadi/devtools/server` (devtools gains `@qadi/http` as an optional peer) |
| `effect-ui/Gates.ts`, `BindingMetrics.ts` | `Can`/`Cannot`, counters | core `GateRegistry`, `HydrationMetrics` | **Modified**: register through the contract via the existing `markerEntry`/`Mount` path; add hydration counters |
| `react/GateWriter.ts` | Write side | core contract | **Modified**: shrinks to React-specific `reconcile`, `GateIdentity`, hooks; implements the core contract |
| `@qadi/cli` | `tail`, `explain`, `devtools`, `mcp` | devtools model, core wire, `effect/cli`, `effect/ai/McpServer` | **New package** |

### Data Flow Changes

**1. Record identity (ids and refs).** `decideQuestion` already mints `evaluationId` (the decision id) and runs inside `Effect.fn("qadi.evaluate")`. Read the current span there (`Effect.currentSpan`; ids are `span.traceId`/`span.spanId`, `Tracer.d.ts:207-208`) and put them in the existing `Stamp` (`SinkEmit.ts`). `decisionRecordFor`/`obligationRecordFor` copy them. Never annotate them onto the span (they are the span). `policyRef`: the record already carries the whole `policy` body, so the hash is derivable anywhere (`policyHashOf`); only the *name* needs a catalog. Stamp `policyRef` only when the log/catalog knows the policy; devtools falls back to its own hash for the rail. Do not invent a name.

Wire impact is additive: the sink wire decodes with `unknownKeys: "ignore"` (`SinkCodec.ts:507, 612`) and ADR-QD-096 states the rule for exactly this (the obligation record's optional identity keys were the first use). **No `WIRE_VERSION` bump** for optional top-level keys; an older reader drops them silently. A change inside `decision.trace` is different (strict content), which is why this milestone must not touch the trace shape. Golden wire fixtures (`pnpm test` goldens, key order is bytes) need new rows with the fields present.

**2. Port-call correlation by parent span.** Port spans are children of `qadi.evaluate` (`walk` is a plain function; `readLeaf` entries are `Effect.fn`, so the parent chain is evaluate -> port span). `collectPortCalls` already receives `spanOptions` in `Tracer.make({ span })`; `spanOptions.parent` is `Option<AnySpan>` (`Tracer.d.ts:31`). Keep `parent` ids per row and join `call.parentSpanId === record.spanId`. Three consequences the plan must state:
- A **cache hit** has no port children, and a **coalesced** waiter's children hang under the leader's span (`decisionCacheLayer.getOrCompute`, record field `cache`). The waterfall must read `record.cache` and say "answered by cache / by coalesced evaluation <leader>", not "no calls".
- `collectPortCalls` capacity is 200 against a 500-entry timeline; evict mismatch must render "calls not retained", never an empty waterfall. Align or state the bound.
- Cross-process: a hydrated client row and its server row share `evaluationId` (existing pairing) but not `traceId`. Waterfall is per record; the pair is the existing `PairIndex`.

**3. Redaction before any sink.** `sinkEmitter` is the single, lint-enforced (`sink-read-once`) place a record reaches a sink. Apply `shapeRecord` there, after `handedOver(record)` and before `sink.value.record`, using an optional `shaping` on `DecisionSinkShape`. The log declares it (`makeDecisionLog({ redaction })`), and `decisionSinkAll` members each carry their own, so "declared once on the log" holds and no second read of the service is needed. `ingest` (records from other processes) re-applies the log's redaction and unions `erased`, because an upstream peer may be older or laxer. Failures inside `shapeRecord` must fail closed to a minimal record (ids, outcome tag, `erased: ["*"]`), never skip the record and never pass the original: INV-QD-035 (an observer cannot deny) and the redaction guarantee both hold. Scope of the redaction value: `resource.*` paths and the `outcome` detail (`Decision.reason`, trace values). Note the record carries `subjectId` only, not subject attributes (the N14 mock's "subject.attributes" is not a record field today). The policy body is also disclosed whole by design (`SinkRecordFields.ts:84-97`); redacting it breaks explain/replay and is out of scope, but `erased` must be able to say so.

**4. Dropped count.** Do not reach into `PubSub` internals. `LogEntry.cursor.seq` already rises by one per record, so a reader that sees a gap in `seq` on `live` knows exactly how many records it lost (sliding overflow). Compute it once in core (`DecisionLog.read` and `decodeDecisionStream`, which already see ids) and expose `dropped` on `DecisionLogRead`/`DecisionStreamRead`, then `SourceRead.dropped?`. Retention eviction (Chunk head drop at `capacity`) is by design and is **not** "dropped". `Source.read` currently maps entries to records and discards cursors (`DecisionLog.read`); that is where the loss is made invisible today.

**5. Re-authorized streams.** `decisionStreamRoute` already implements `reauth` (`recheck` merged with `Stream.mergeEffect`); the change is the default and an explicit named opt-out. A live `SubjectExtractor` lookup is a precondition (the file comment's "needless load" objection); document it and let `devtoolsServer` require the extractor.

**6. Diagnostics transport.** A guarded `GET <prefix>/__diagnostics` returns an encoded `{ hello, wiring, activity, portCalls, dropped }`. Dependency direction matters: `@qadi/http` must not learn devtools types (it depends on core only). So: the route takes a `read: Effect<Json>` in `@qadi/http`; the wire schema and the encode live in `@qadi/devtools` (they are the model's own `WiringReport`/`PortActivity`/`PortCallLog`); the composition (`devtoolsServer`) lives in a new `@qadi/devtools/server` entry that imports `@qadi/http`. The client decodes with core's `untrustedDecoder` (the only allowed decode site, `UNTRUSTED_DECODE_BUDGET`), merges with existing `mergeReading`, and the Services panel shows one column per environment. The same route doubles as the capability probe for on-demand loading (200 = this subject may load the island, 403 = never fetch the chunk).

**7. Incremental pairing and batching.** The O(n^2) site is `DockSession.ts:71,101`, which calls `pairedEntries(timeline)` on every new timeline; `TimelineStore.accept` publishes per record and `ingest` copies the array. Replace with: a `PairIndex` (`Map<evaluationId, entry[]>` plus an incremental "verdicts differ" flag) updated by the store, `acceptMany` for backlog (one pass, one publish), and a runtime-neutral injected `defer` for per-frame batching (precedent: `RegistryOwner`'s injected defer, Phase 86). Keep the public `Timeline`/`TimelineEntry`/`ingest`/`ingestAll` read types stable; the ring is an implementation detail behind `entries`, materialized once per batch.

**8. Gate registry in core, keyed by `PolicyRef`.** An Effect UI gate (`Can`/`Cannot`) holds only a `PolicyRefWire` (`gateProps.policy`), never the body; React gates hold the body. So the contract's instance identity is `{ binding, kind, policyRef, resourceKey?, state, lastDecisionId?, element: unknown }`, and the devtools join moves from structural `Policy` equality to ref equality. Ref for a React gate: from `PolicyCatalog.refOf(policy)` when cataloged, else the content hash. `binding` is a closed union (`"react" | "effect-ui"`) next to `kind`; do not widen `GateKind` to `string` (closed-union rule). Effect UI registration goes through the existing `markerEntry` in `Recheck.ts` (a `Mount` with paint, so it survives time-travel pauses). The registry reaches the binding as an optional core `Context.Service` read with `serviceOption` ("off means absent", AGENTS 13).

---

## Patterns to Follow

### Pattern 1: Additive optional fields through the one struct
**What:** add record fields only in `SinkRecordFields.ts`; the class, wire struct, `project`, `rebuild` derive (ADR-QD-135). **When:** every record change in P1. **Example:**
```typescript
export const decisionRecordFields = Schema.Struct({
  // ...existing...
  traceId: Schema.optional(Schema.String),
  spanId: Schema.optional(Schema.String),
  policyRef: Schema.optional(PolicyRefWire),
  erased: Schema.optional(Schema.Array(Schema.String)),
});
```
Conditional-spread absent keys in `decisionRecordFor` (an `undefined`-valued key breaks round-trip `Equal`, see the existing comment).

### Pattern 2: Core-owned decode and wire; consumers hold no codec
Every new inbound JSON (diagnostics, SSE frames from `sourceFromStream`, pins file, MCP inputs) goes through `untrustedDecoder`. `UNTRUSTED_DECODE_BUDGET` counts `Schema.decode*`, `JSON.parse`, `onExcessProperty` tokens per file; a new decode in `packages/devtools/src` or `packages/cli/src` is a budget row unless it calls core.

### Pattern 3: Feature = pure model first, view second
Each of WhyNot, TraceView, PolicyDiff, ImpactReplay, Coverage, Matrix, WhoCan is a function over `TimelineEntry`/`Explanation`/`SimulationSession` in `devtools/src/model` (React/DOM-free, held to core coverage, mutation-tested). The island, CLI and MCP all render the same value. This is what lets Phase 8 (CLI/MCP) depend on the models of 5-7 and not on the island.

### Pattern 4: Typed states, not booleans, for the source
`Data.taggedEnum` for `SourceState` (`Connecting | Connected | Refused{status} | Disconnected{cause}`), same shape as `RegistryRead`/`AskedRead`; the status strip and every empty state are a total `Match` over it plus the existing `WiringReport`.

### Pattern 5: Boundary function that decides nothing
`mountDevtools(el, options)` is the `@qadi/promise` shape (AGENTS 14): it builds the layer, `Effect.runFork`s the island's scope, returns `{ unmount }`; no branch in it decides anything. Module-scope mutable state is counted (`MODULE_STATE_BUDGET`): keep the "already mounted on this element" record as a `const WeakMap` keyed by element, never a `let`.

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Redacting in the log's `append` or in each route
**Why bad:** a second sink (audit forwarder, `decisionSinkAll` member) would receive the raw record; routes serve whatever the log holds. **Instead:** one `shapeRecord` in `sinkEmitter`, a property test "no sink ever receives a path the redaction erased" over every sink kind.

### Anti-Pattern 2: A diagnostics route that imports devtools into `@qadi/http`
**Why bad:** reverses the package graph (`http` -> `devtools` -> `core`, but devtools will now peer `http` for the preset). **Instead:** `diagnosticsRoute(read: Effect<Json>)` in http; schema and composition in `@qadi/devtools/server`.

### Anti-Pattern 3: Preflight as a registered `OPTIONS` route
**Why bad:** it is an unguarded route (BEH-QD-202: no unguarded form), it shows in `PermissionRegistry`/`/__permissions`, and `UnguardedRoute` lint would fire. **Instead:** `HttpMiddleware.cors` applied to the router layer ahead of the guard, with an explicit origin list (credentials only for listed origins), never `*`.

### Anti-Pattern 4: Gating the server's view-as/impersonation on `NODE_ENV`
**Why bad:** ADR-QD-046/BEH-QD-174 reject an ambient value deciding who may read or act. **Instead:** an explicit `devtoolsServer({ viewAs: ... })` option mounting a permission-gated route, and the *client* gate (examples gate dock and `instrument` by build mode) stays in examples only.

### Anti-Pattern 5: Replaying from port-call spans
**Why bad:** INV-QD-044: spans never carry resolved values (`AttributeCall.resolved` is a boolean), and `Replay.ts` already documents that a record "carries what the ports answered only inside the trace". "Export as test" and "impact replay" cannot be rebuilt from spans for attribute leaves. **Instead:** see "Replay source" under Decide in phase.

### Anti-Pattern 6: `console.*` for the preset's startup self-check
**Why bad:** `no-ambient-console` has one exempt file (`react/DeveloperSignals.ts`). **Instead:** `Effect.logWarning` (Effect's logger writes to the console on its own); no exemption edit.

### Anti-Pattern 7: Moving the denial reason into the log message to "fix" the leak
**Why bad:** `tracerLogger` copies **both** the annotations and the message onto the current span as an event (`internal/effect.ts:3604-3621`: attributes from `CurrentLogAnnotations`, event name from `message`). **Instead:** keep the line, emit it with `Logger.CurrentLoggers` minus `Logger.tracerLogger` (both exported, `Logger.d.ts:142,819`), pinned by a core test run under both logger configurations. **Second leak, not in the brief:** `http/QadiHttpError.ts:458` `logDenial` logs `error.reason` in the **message** at `Warning`, which is on by default (default minimum level Info), so under the default loggers the http denial reason reaches the server span today. The fix and its test must cover both lines (AccessDenied branch only; the obligation branch carries ids, not reasons). Confidence: HIGH (read from effect's source and the file).

---

## Decide in Phase (the three calls research cannot close)

| Call | Recommendation | Why | Confidence |
|------|----------------|-----|------------|
| Where the island lives | Subpath `@qadi/devtools/island`, exporting `mountDevtools` and the dock `Component`; devtools root keeps `peer effect ^4.0.0`, document an `effect >= 4.2.0` floor for `/island` | Matches the `@qadi/devtools/react` precedent; an Effect UI host mounts the Component directly, so there is no separate Effect UI wrapper and `@qadi/effect-ui` gains no devtools dependency. Cost: `effect/ui` is `@stability unstable`; one peer range cannot be per-entry. If the spike shows consumers on 4.0/4.1 break at install, split into `@qadi/devtools-ui` with `peerUi ~4.2.0`. | MEDIUM |
| Replay source for N5/N7 | Replay from **recorded leaf verdicts keyed by policy-node key** (the record's own `trace`), not from port answers. Leaves absent from the recorded trace, and short-circuited ones, count as "not replayable" | Records have `policy`, `resource`, `trace`, and no subject grants; spans carry no values (INV-QD-044). `capturing`/`replayLayer` (`Capture.ts`) exist but are browser-session captures. The scope doc's "captured port answers from phase 1" holds for relationship/history/custom answers but not attribute leaves. Run as a pre-registered spike at the start of Phase 126. | MEDIUM |
| Redaction carrier | `DecisionSinkShape.shaping?` (above) over a separate `Context.Service` | Keeps `sink-read-once` and "declared once on the log"; avoids a second optional service read per evaluation | MEDIUM |

---

## Integration Points by Package (file level)

### `@qadi/core`
| File | Change | Budget/gate/ADR touched |
|------|--------|-------------------------|
| `SinkRecordFields.ts` | 4 optional decision fields, 2 optional obligation fields | ADR-QD-135, ADR-QD-096 (no version bump, record the rule's second use), golden wire fixtures, `[schema-error-table]` unaffected |
| `SinkEmit.ts`, `Lifecycle.ts` | `Stamp` ids; `shapeRecord` call | `sink-read-once` (still one read), INV-QD-035 (shaping failure contained), `UNTRACED_BUDGET` untouched (Lifecycle is `Effect.fn`) |
| `Redaction.ts` (new) | value, constructors, `shapeRecord` | named barrel line + `spec/overview.md` row + `test/surface.test.ts` value list (gate 13); `no-node-builtin-import`; property test via fast-check |
| `DecisionSink.ts`, `DecisionLog.ts`, `DecisionSinkForwarding.ts` | `shaping?`, `read().dropped`, ingest re-apply, forwarding sink applies its own | ADR-QD-044 (amend: optional field), ADR-QD-097 |
| `DecisionStream.ts` | `dropped` in the stream vocabulary | `DecisionStreamEvent` is a closed `Schema.Literals`: adding an event is a full-union edit; prefer extending `DecisionStreamSynced` with an optional `dropped` (older readers ignore) |
| `PolicyCatalog.ts` | `refOf`, `policyHashOf` | leaf constraints (imports only `effect`, `Policy.ts`, `PortKey.ts`; `pnpm circular`) |
| `Lifecycle.ts` (denial line) + `EvaluationSpan.ts` (`denialEvent` doc) | logger set minus `tracerLogger` | `SPAN_KEY_LITERAL_BUDGET`: no new key. Optional `qadi.policy_ref` on the evaluate span would add a key and move `EvaluationSpan.contract.test.ts`'s count (99 -> 101): skip unless wanted for APM joins |
| `GateRegistry.ts` (new, moved) | contract + `makeGateRegistry` + writer | ADR-QD-080 and ADR-QD-140 amended; `react-free-write-side` rule's file list repointed (`scripts/check-house-style.mjs`); ADR-QD-053; named barrel; `spec/overview.md` rows. The writer was deliberately package-private ("one able to register an instance could list a `<Can>` that does not exist"): exporting it is a conscious reversal needing an ADR; recommended form is a writer obtainable only from the registry value a binding is handed |
| `HydrationMetrics.ts` | unchanged; effect-ui adds its own | `[metric-declaration]`, `[metric-table]` in `spec/behaviors/25-inspection.md` |

### `@qadi/http`
| File | Change | Budget/gate/ADR |
|------|--------|-----------------|
| `DecisionStreamRoute.ts` | `reauth` default + `ReauthPolicy` | Breaking minor (changeset + upgrade-guide section); ADR-QD-046 amendment; `decisionStream.test.ts` fakes need a live extractor |
| `DevtoolsRouteAddress.ts` | `DevtoolsRoute` gains `"diagnostics"` (and `"session"` only if a separate probe is wanted) | `devtoolsPath` is public and used by clients; `spec/overview.md`; a client and route cannot drift (ARCH-66) |
| `DiagnosticsRoute.ts`, `DevtoolsCors.ts` (new) | above | BEH-QD-202, `PermissionRegistry` listing, `UnguardedRoute` untouched |
| `DevtoolsRoutes.ts` | options `cors`, `diagnostics` | named options type |
| `PermissionRegistryRoute.ts` | lists the new route automatically via `addGuardedRoute` | none |

### `@qadi/devtools`
| File | Change | Budget/gate/ADR |
|------|--------|-----------------|
| `model/PortCalls.ts` | ids per row, `callsOf` | `SPAN_KEY_LITERAL_BUDGET` (read via `decodePortSpan`, no literals); ADR-QD-051 |
| `model/Source.ts` | `sourceFromStream`, `SourceState`, `dropped` | `no-node-builtin-import` (uses `effect/http/FetchHttpClient`, `effect/encoding/Sse`, no `fetch` global type leakage); `UNTRUSTED_DECODE_BUDGET`; typed refusals as `Data.taggedEnum`, not new error classes (`SCHEMA_ERROR_BUDGET` unchanged) |
| `model/Timeline.ts`, `TimelineStore.ts`, `Pairing.ts`, `DockSession.ts` | `acceptMany`, ring, `PairIndex`, injected defer | new bench (`pnpm bench`: flat per-record pairing 500->5,000, backlog 5,000 < 100 ms); `bench:self-test`; BEH-QD-700 store list |
| `model/DockModel.ts`, `index.ts` | public | ADR-QD-099 (entry table), ADR-QD-173 (interface is the feeds -> feeds + model), ADR-QD-185 (store list), ADR-QD-193 (lens is a session the model owns: now reachable), `surface.test.ts` + `surface.tst.ts`, NAMED_BARRELS |
| `model/Gates.ts`, `GatesFeed.ts` | ref-keyed join | ADR-QD-169/-198/-205; characterisation cells change (needs the owner's RED-amendment approval per standing rule) |
| `model/{WhyNot,TraceView,...}.ts` | new | Stryker scope; `HAS_CUSTOM_BUDGET` (generated test text must not contain a literal `hasCustom(` token in `src`, or take a budget row); `PORT_DOUBLE_BUDGET` (generator emits `scriptedPort`, never a hand-built port error) |
| `lens/Lens.ts` | moved | the 9-test lens e2e and `useLens` split |
| `island/*` | new entry | new rule `devtools-island-imports`: only `src/island/**` may reach `effect/ui`, `effect/ui/html`, `effect/ui/html/BrowserHost`; `src/model/**` and `src/react/**` none (today `effect-ui-imports` covers core/http/react/testing/effect-ui only, so devtools is unconstrained by omission); AGENTS 13a/13b text; ADR for the renderer decision; `no-ambient-console`; `MODULE_STATE_BUDGET` |
| `server/*` | new entry (`devtoolsServer`) | `@qadi/http` optional peer; entry-points table; gate 14 consumer compiles exactly the two-call setup; type pin: omitting `redact` does not compile |
| `react/*` | wrapper; panels deleted if Effect UI wins | gate 12 claims of absence ("no rendered surface") retire; `check-devtools-claims.mjs` rows |

### `@qadi/react` / `@qadi/effect-ui`
| File | Change | Budget/gate/ADR |
|------|--------|-----------------|
| `react/GateWriter.ts`, `QadiAtoms.ts`, `QadiProvider.tsx`, `useGate.ts` | implement core contract; `KIND_FACTS` stays beside the kind; subject-key and decision id on the instance | ADR-QD-186 (identity), ADR-QD-111, `DECISION_READ_BUDGET` (state from `outcomeOf`, never `AsyncResult`) |
| `effect-ui/Gates.ts`, `Recheck.ts` | register from the `Mount` marker | `effect-ui-imports`, `effect-ui-no-run-sync`; ADR-QD-230/231 |
| `effect-ui/BindingMetrics.ts` | hydration counters | metric registry rows; no `HYDRATION_SEAM_BUDGET` row exists for effect-ui (that budget is react-only): add the parallel seam budget or record why the effect-ui path is one site |

### `@qadi/cli` (new package)
| Item | Decision | Gate/ADR |
|------|----------|----------|
| Layout | `packages/cli`; `bin` points at one tiny file that provides `@effect/platform-node` and runs the program; all other source is runtime-neutral (`effect/cli`, `effect/ai/McpServer`, `effect/http/FetchHttpClient`) | `no-node-builtin-import` scans `packages/` including the bin (use `NodeRuntime`/`NodeServices`, not `node:*`) |
| Publish | add to `tsconfig.build.json` **and** `tsconfig.json`; `workspace:^` on core and devtools; `effect` in `peerDependencies` via `catalog:peer` | AGENTS 16, gate 14 (it must learn `bin`; ADR-QD-049 already says so), `pnpm publish` |
| `qadi devtools <url>` | serves the island: needs a **pre-bundled** island asset (bare `effect/ui` imports do not load in a browser from `tsc` output) | ADR-QD-049 chose a CLI on "no bundler"; amend it. Bundle with `esbuild` (already in `onlyBuiltDependencies`) from the cli package's `build` only; `files` ships the asset; gate 14 asserts it exists in the packed tarball. MEDIUM |
| MCP | read-only tools over the public model and the same `Source`; every tool output a Schema; redaction enforced at the boundary even if the server forgot | tool inputs decode through `untrustedDecoder` or take a budget row; pins file read as untrusted JSON |
| Docs | website pages + doc fences | `check-doc-examples`, `check-website-doc-examples`, `pnpm website` |

---

## Suggested Build Order

Dependencies, not the report's phase numbers alone. Where a report phase mixes independent work, the split is noted. Phases 120-128 keep the owner's nine; two rows say "model half / view half" because the model halves do not need the renderer decision.

```
120 Data plane ──► 121 Model ──► 122 Island (spike first) ──► 123 Presets/production
        │              │                    │                         │
        │              └──► 124 Explaining (model) ──► 125 Policy work (model) ──► 126 Exploring (model)
        │                                  └───────────── views land after 122 ──────────┘
        └───────────────────────────────────────────────────────► 127 CLI/MCP (needs 120 wire + 124-126 models; `devtools <url>` needs 122)
                                                                    128 Verification (needs all)
```

1. **120 Data plane.** Internal order: (a) reason-leak RED test then fix, both log lines, no dependencies, ship first; (b) `SinkRecordFields` ids + `policyRef` + `erased` as one edit, then `Redaction`/`shapeRecord` in `SinkEmit` (one plan each, same struct); (c) dropped count (`DecisionLog`/`DecisionStream`); (d) http: reauth default, CORS, diagnostics route; (e) devtools: `PortCalls` parent ids, `sourceFromStream`, diagnostics wire. **Avoids:** leaked reasons, raw-record sinks, silent loss.
2. **121 Model.** Order: gate registry contract to core (depends on 120's `policyRef`); then public `DockModel` (depends on the contract and `SourceState`); incremental pairing/batching/bulk insert + bench (independent of both, can run first and de-risk the island's 5,000-row criterion); effect-ui registration and hydration counters (need the contract); bounded `questionsIntervalMillis`/`syncTimeout`. **Avoids:** island built on a private, quadratic model.
3. **122 Island.** Opens with the Effect UI spike with fixed, pre-registered criteria (5,000-row log interactive using `effect/ui` `Virtualizer`; bundle within budget; Story/Play covers the shell; shadow root via `BrowserHost`'s `shadow` option). The lens overlay must paint **outside** the dock's shadow root (it outlines host-page elements and must sit above modals) and hit-test through open shadow roots. Fallback: existing React components mounted in a shadow root. Same `mountDevtools` API either way.
4. **123 Presets and production.** `devtoolsServer` has **no dependency on 122**, only on 120/121; it can be pulled earlier without touching anything else. The client preset and on-demand loading (probe -> dynamic import) need 122. Examples (`examples/effect-ui-newsroom`, `http-advanced`, `nextjs-newsroom`) drop to the two calls; gate 14 consumer compiles them.
5. **124 Explaining.** Model: WhyNot (ranks branches over the existing explanation tree, no second evaluator), TraceView (needs 120 correlation), TimelineDiff (pure, by question key). Views after 122.
6. **125 Policy work.** Pins (reuse `SimulationSession`), ExportTest (compile the generated text in the devtools suite), PolicyDiff (reuse `Edits` weakening sweep and `FieldLattice`), Coverage (counts per node path from stored explanation trees), ImpactReplay last (needs the replay-source spike; chunked, cancellable, off the paint path).
7. **126 Exploring.** Matrix (`decideEach`), WhoCan (`decideSubjects`), Faults (`scriptedPort`/`PortReply` in the Live source), view-as last (needs 121's registry to outline changed guards; server route only via explicit option).
8. **127 CLI and MCP.** `tail`/`explain` need only 120 + the model; MCP tools mirror 124-126 models; `devtools <url>` needs the 122 island bundle. Effect DevTools and `MessageLog` joins by `traceId` (Effect UI `MessageLog` is observed through fanout, never written).
9. **128 Verification.** Playwright journeys, axe, large-feed benchmark, UI review, website docs. Joining `pnpm check` is an edit to `check` **and** `spec/process/definitions-of-done.md` together (gate 11), and CI needs a browser install; `check:pr` already skips only mutation, so a slow browser step lengthens every PR. Prefer folding into the existing `pnpm example` step.

---

## Scalability Considerations

| Concern | At 100 decisions | At 5,000 retained | At 50 decisions/s sustained |
|---------|------------------|-------------------|------------------------------|
| Pairing | trivial | `PairIndex` O(1) per accept (was O(n^2) per timeline) | same; per-frame batching bounds publishes to one per frame |
| Backlog open | trivial | one `acceptMany` pass, one publish (was ~O(n^3)) | n/a |
| Log render | trivial | virtualized grid (`effect/ui` `Virtualizer`); policy tree collapses past depth 3 | dropped count visible in pill and status strip |
| Port-call ring (200) | fine | evicts before records do: render "not retained" | raise capacity or accept; state the bound in the strip |
| Redaction cost | per record, path walk | per record | memoize compiled path matchers per `Redaction` value; the walk is in the emit path inside the evaluation (`sink.record` is awaited), so keep it allocation-light and benchmark it (`UNTRACED_BUDGET` precedent: a few microseconds matter) |
| Reauth | negligible | one extract+evaluate per open connection per interval | bound the default interval; number of devtools viewers is small |

## Pitfalls specific to integration (feed PITFALLS.md)

- **Wire strictness is the one place a record change can break old readers.** Optional top-level keys are safe (`unknownKeys: "ignore"`); anything inside `trace` or a changed required field is not (v2/v3 read, strict content). Do not put trace-level data (per-node timings) on the wire in this milestone; timings come from spans.
- **Moving the gate registry is a cross-package change under `pnpm circular`** (ADR-QD-037 counts type-only edges). `GateRegistry.ts` in core must not import `Policy`-heavy modules that import `Errors.ts`; keep it a leaf like `SubjectKey.ts`/`PolicyCatalog.ts`.
- **`GateInstanceLike` stays structural** (devtools imports nothing from react/effect-ui, ADR-QD-053). Only the field set changes (`policyRef`, `binding`).
- **Cache hits and coalesced waiters have no port children** (above); the trace view needs `record.cache`.
- **A subject-switch race in view-as**: React swaps the subject atom (ADR-QD-217's seed rule applies), Effect UI dispatches `SetSubject`; both must go through the existing subject-key rule so a waiting seed is never read for another subject (INV-QD-463).
- **`effect/ui` is unstable and tilde-pinned (`peerUi ~4.2.0`)**: a 4.3 minor can break the island; the fallback React island is also the upgrade-safety plan.
- **Characterisation cells that pin the gates join change** (`GatesFeed` panel cells): under the standing rule, changing a RED/characterisation expectation needs one owner approval even in autonomous mode.

## Spec and process obligations (every phase)

New ids come from `scripts/next-id.mjs` (placeholders are refused by `[no-numbering-placeholder]`). Each public change: behavior doc (`spec/behaviors/28-devtools-screens.md`, `23-http.md`, `24-decision-sink.md`, `25-inspection.md`, `34`/`35`), invariant, traceability row, `spec/overview.md` export row (gate 13), changeset (Breaking where noted: `@qadi/http` reauth default; `@qadi/react` registry move; `@qadi/devtools` public model), a `.feature` tagged `@REQ-QD-NNN`. A test title or comment may not cite phase `D-NN` ids (`[no-planning-id]`).

## Sources

- Code read this session (HIGH): `packages/core/src/{SinkRecordFields,DecisionRecord,SinkEmit,Lifecycle,EvaluationSpan,DecisionLog,DecisionSink,DecisionSinkForwarding,DecisionStream,SinkCodec,PolicyCatalog,SubjectKey,EvaluationId,SinkReport}.ts`; `packages/http/src/{DevtoolsRoutes,DevtoolsRouteAddress,DecisionStreamRoute,DecisionBacklogRoute,DenialLog,QadiHttpError}.ts`; `packages/devtools/src/{index.ts,model/{Source,Pairing,PortCalls,TimelineStore,DockModel,DockSession,Gates,Replay}.ts}`; `packages/react/src/{GateWriter,DevtoolsFeed}.ts`; `packages/effect-ui/src/{Gates,BindingMetrics}.ts`; `scripts/check-house-style.mjs` rule headers.
- `effect@4.2.0` installed source (HIGH): `internal/effect.ts` `tracerLogger` (`dist/internal/effect.js:3604`), `Logger.d.ts` (`tracerLogger`, `CurrentLoggers`), `Tracer.d.ts` (`SpanOptions.parent`, `spanId`/`traceId`), presence of `effect/cli`, `effect/ai/McpServer` (`layerStdio`, `layerHttp`), `effect/encoding/Sse`, `effect/http/HttpMiddleware`, `effect/ui` (`Virtualizer`, `html/BrowserHost` `shadow` option).
- Decision records: ADR-QD-044, 046, 049, 051, 053, 080, 096, 097, 099, 135, 140, 169, 173, 185, 188, 193, 204, 214, 228, 230, 231; AGENTS.md sections 2-9, 13, 13a, 14-16.
- Scope: `.planning/devtools-enhancement/index.html` (problems P1-P11, features N1-N17, phases), `.planning/PROJECT.md` v1.16.
- Not verified (LOW): exact `HttpMiddleware.cors` option names in 4.2.0; whether `decisionCacheLayer`'s coalesced compute inherits the leader's span in all paths; esbuild bundling of `effect/ui` for the CLI asset. Each is a first task of its phase.
