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
