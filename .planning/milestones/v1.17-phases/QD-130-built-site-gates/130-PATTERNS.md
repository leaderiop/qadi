# Phase 130: Built-site gates - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 11 (5 new, 6 modified)
**Analogs found:** 11 / 11 (all tracked scripts/spec files, no mirror paths)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `scripts/lib/website-links.mjs` (new) | utility (pure checks + planted self-check) | transform (page set -> problem strings) | `scripts/lib/landing-names.mjs` + `scripts/lib/website-facts.mjs` self-check | exact |
| `scripts/check-website-links.mjs` (new) | gate script | file-I/O (read dist) -> batch | `scripts/check-website-doc-examples.mjs` (self-check then real read, counted pass lines) | role-match |
| `scripts/lib/website-claims.mjs` (new) | utility (pure checks + self-check) | transform | `scripts/lib/landing-names.mjs` | exact |
| `scripts/check-website-claims.mjs` (new) | gate script | file-I/O -> batch | `scripts/check-website-doc-examples.mjs` lines 83-162 | exact |
| `scripts/lib/website-runtime.mjs` (new) | utility | transform | lifted from `scripts/check-website-build.mjs` 19-90, 168-190 | exact (lift) |
| `scripts/check-website-build.mjs` (mod) | gate | request-response | itself | n/a |
| `scripts/check-website-doc-examples.mjs` (mod) | gate | batch | itself (delete lines 132-162 names block + imports 37-43) | n/a |
| `package.json` (mod) | config | n/a | line 43 `check`, line 47 `spec:website-examples` | exact |
| `spec/process/definitions-of-done.md` (mod) | doc | n/a | Rev 1.29/1.30 entries (line 8, 13), rows 25-29, para line 55 | exact |
| `README.md` (mod) | doc | n/a | line 459 `all twenty-nine gates` | exact |
| `spec/README.md` (mod) | doc | n/a | CCR-QD-534/535 rows (lines 463-464) | exact |

## Pattern Assignments

### `scripts/lib/website-links.mjs` and `scripts/lib/website-claims.mjs` (pure checks)

**Analog:** `scripts/lib/landing-names.mjs`

Shape to copy: a pure `check…({ ... })` returning an array of `"[tag] where: detail"` strings; an exported frozen `…_SELF_CHECK` of `planted(label, expectTag, change)` cases built from a `BASE` control (`[]` = must pass, tag string = problems must include that tag); `run…SelfCheck()` returning labels of misjudged cases. (landing-names.mjs 66-111)

```js
const planted = (label, expect, change) => ({ label, input: { ...BASE, ...change }, expect });
export const LANDING_NAMES_SELF_CHECK = Object.freeze([
  planted("every name real", [], {}),
  planted("a package that does not exist", "[unknown-package]", { features: [{ api: "@qadi/nope" }] }),
]);
export const runLandingNamesSelfCheck = () =>
  LANDING_NAMES_SELF_CHECK.filter(({ input, expect }) => {
    const problems = checkLandingNames({ /* ... */ });
    return Array.isArray(expect) ? problems.length !== 0 : !problems.some((p) => p.startsWith(expect));
  }).map(({ label }) => label);
```

Also copy the empty-input guard (line 47): `if (items.length === 0) problems.push("[empty-input] ...")`. Here: pages (an in-memory `Map<path, html>` or `[{path, html}]`) are the input, so planted pages need no disk. Claims needs one planted disagreeing case per fact pattern (count, version, Node, gate count), one banned-phrase hit, one allow-listed negated sentence passing, plus the `[api-name]` cases reused from `LANDING_NAMES_SELF_CHECK` (keep `landing-names.mjs` unchanged; claims gate calls it, 9 cases).

Header doc style: one-line summary, then why (landing-names.mjs 1-9). Imports: `node:` built-ins are fine in `scripts/`; relative imports carry `.mjs`.

**Facts compare:** `readFacts(root)` returns `{version, nodeFloor (">=22.12.0"), effectPeer, packages[{name,dir,effectPeer,released}], coverage, gateCount}` (website-facts.mjs 192-197). Use `formatNodeFloor(range)` (line 39, returns `≥22.12`) to render the Node floor to compare with page text. Released count = `packages.filter(p => p.released).length` (check-website-doc-examples.mjs 95).

### Built HTML shape for the scanner (read from `apps/website/dist`)

- dist layout: `index.html`, `404.html`, `blog/{index.html,introducing-qadi/,rss.xml}`, `compliance/index.html`, `docs/**/index.html` (41 docs pages), `_astro/`, `pagefind/`, `robots.txt`, `sitemap-*.xml`. Pages are `…/index.html` only (no `x.html`), so `/x` resolves via `x/index.html`; `rss.xml`, sitemap, `robots.txt` are non-HTML (resolve by path, do not scan for links).
- Sidebar: the docs sidebar is `<ul class="top-level astro-…">` inside `<sl-sidebar-pane id="starlight__sidebar">` (NOT inside `<nav aria-label="Main">`, which holds only the menu button). The same pane first holds `<nav class="qadi-sidebar-site-nav … aria-label="Site"><a href="/">Home</a><a href="/blog/">…<a href="/compliance/">…<a href="https://github.com/…">` which must be excluded from the orphan check. Sidebar link shape: `<li class="astro-…"><a href="/docs/" class="large astro-…"><span …>Getting Started</span></a></li>`, groups are `<details open …><summary>…</summary><ul>…`. Plan: slice each docs page from `<ul class="top-level` to the end of its `</ul>` (depth-counting) and union the `href`s; docs index `/docs/` counts as reached. Attribute order varies (`class` after `href`); anchor on `<a ` then attribute regex, not on exact strings. Verify the slice on 2-3 pages (a page with `aria-current` link: exactly one).
- Scripts to drop before text extraction: `<script>`, `<style>` bodies (the pane embeds an inline script with `querySelector('sl-sidebar-state-persist'…)`); unescape entities.

### `scripts/check-website-links.mjs` and `scripts/check-website-claims.mjs` (gate script)

**Analog:** `scripts/check-website-doc-examples.mjs`

Self-check then real read, counted pass lines (lines 83-90, 134-162):

```js
const ROOT = new URL("..", import.meta.url).pathname;
const misbehaving = runFactsSelfCheck();
for (const label of misbehaving) {
  console.error(`website-facts  [facts-self-check] planted case "${label}" was not judged as planted (${FACTS_SELF_CHECK.length} cases)`);
}
if (misbehaving.length > 0) process.exit(1);
console.log(`website-facts: self-check passed (${FACTS_SELF_CHECK.length} cases)`);
// ... real read ...
for (const problem of nameProblems) console.error(`landing-names  ${problem}`);
if (nameProblems.length > 0) process.exit(1);
console.log(`landing-names: ${nameItems.length} name(s) checked, ${landing.arch.length} arch scenario(s) agree`);
```

**Claims `[api-name]` block to MOVE verbatim** from check-website-doc-examples.mjs 132-162 (the names self-check, `rootExports` via `surfaceOf(ROOT, pkg, onUnsupported)` over `workspacePackages(ROOT).filter(p => !p.isPrivate)`, `landingNames(landing)`, `checkLandingNames({items, exports, packageNames, arch, heroText})`). It needs `landing` (dynamic `import(pathToFileURL(join(ROOT,"apps/website/src/data/landing-content.js")).href)`, line 123), `heroText = landing.lines.map(tokenText).join("\n")` (`tokenText` from `landing-samples.mjs`), and `facts.packages`. Then remove from doc-examples: the imports at 37-43 (`LANDING_NAMES_SELF_CHECK, checkLandingNames, landingNames, runLandingNamesSelfCheck`), `surfaceOf, workspacePackages` import (line 43, only used by the names block), and `tokenText` if unused after (still used by `heroLines.map(tokenText)` only in the names block; `landing-samples` import keeps the other three). Keep the `landing` import and `heroLines` (used for samples, line 124-125). Update its header comment (lines 24-25 area) not to claim names.

**Skeleton exit-code conventions** (check-dod-table.mjs 42-43, 69-74): collect `failures`, empty-input fails loud:

```js
if (rows.length === 0) {
  console.error("dod-table: no merge-gate table found in spec/process/definitions-of-done.md");
  process.exit(1);
}
```

Apply the same to a missing `dist/`, zero HTML pages, or links below `[link-floor]`. Prefix: gate name + two spaces + `[tag] …` (e.g. `website-links  [broken-link] /docs/x/ -> /docs/y/`).

**Runtime skip** (check-website-build.mjs 183-190): the stated-skip text and `process.exit(0)`:

```js
if (!runtimeSatisfies) {
  say(`Node ${process.versions.node} is below astro's floor (>=${floor.major}.${floor.minor}.${floor.patch}, read from apps/website's installed astro manifest) — skipped here; built on the ${satisfyingLegs.join(", ")} leg(s) of check.yml.`);
  process.exit(0);
}
```

New gates print their own `website-links: … skipped` line using the shared lib.

### `scripts/lib/website-runtime.mjs` (lift) and `scripts/check-website-build.mjs`

**Analog:** the source itself. Lift: astro manifest resolve (41-61: `createRequire`, `require.resolve("astro/package.json", {paths:[WEBSITE]})`, `engines.node` undefined = fail), `FLOOR_PATTERN` parse (67-82), `compareVersions`/`satisfiesFloor` (84-90), runtime version split (168-172). Keep in gate 26: workflow matrix parse/legs (98-162), `--explain`, build execFileSync. The lib should export something like `astroFloor(websiteDir)` (throws on missing/unparseable, with the existing messages) and `runtimeSatisfiesFloor(floor)`; the lib cannot `process.exit`, so `die()` stays in callers: lib throws, gate 26's `die` catches and prints with the `website-build: ` prefix. Gate 26's output must be byte-identical (verify with `node scripts/check-website-build.mjs --explain` before/after).

### `package.json`

Line 43 `check` ends `... && pnpm website && pnpm spec:publish && pnpm bench:self-test && pnpm surface:self-test`; scripts live next to line 47 `"spec:website-examples": "node scripts/check-website-doc-examples.mjs"`. Add `"spec:website-links": "node scripts/check-website-links.mjs"`, `"spec:website-claims": "node scripts/check-website-claims.mjs"`; append to `check` after the last step (new rows 30, 31 unless the devtools merge-tree check shows more). `mergeGateSteps` (scripts/lib/merge-gate.mjs) expands `pnpm <name>` aliases recursively, so each alias contributes its `node scripts/...` command as the table row.

### `spec/process/definitions-of-done.md`

Template: Rev 1.29 -> 1.30 edit. Header line 8 `| Revision | 1.30 |` becomes 1.31 (and any date field); line 13 Change History: prepend `1.31 (2026-12-05): Rows 30 and 31 …; row 25 and its paragraph no longer check landing names (CCR-QD-NNN)<br>` (entries are `<br>`-separated, newest first, `N.N (date): … (CCR-QD-nnn)`). Table rows 25-29 are `| N | \`command\` | prose |` (lines 49-53); append rows 30/31 after the last row, amend row 25's text to drop "every API name the landing s…" (row 25 currently lists it). Paragraph for step 25 at line 55 (`Step 25 (\`node scripts/check-website-doc-examples.mjs\`) is a sibling of step 9…`): remove the names sentence; add one paragraph per new step in the same prose style. `node scripts/check-dod-table.mjs` requires the table rows to equal `pnpm check`'s expansion in order, and "gate N" references to name the command. Reserve the CCR id with `node scripts/next-id.mjs CCR` (next after CCR-QD-535).

### `README.md` and `spec/README.md`

README line 459: `pnpm check         # all twenty-nine gates, in order` -> `all thirty-one gates` (check-dod-table check 4 reads the number in words; count must equal `gateCount`). spec/README.md: append a `| CCR-QD-NNN | 2026-12-05 | \`spec/README.md\` (this row, opened here), \`spec/process/definitions-of-done.md\` Rev 1.31 (…), \`scripts/check-website-links.mjs\`, … |` row after line 464 following the CCR-QD-535 row format (read that full row for the trailing columns before editing). Run `node scripts/spec-revise.mjs --check`.

## Shared Patterns

### Problem string format
`[tag] where: detail`, tags from the context: `[broken-link] [missing-fragment] [orphan-page] [link-floor] [api-name] [fact-literal] [banned-phrase] [presets] [empty-input]`. Gate prefix when printing: `<gate-name>  <problem>`; pass lines `<gate>: N … checked`.

### Self-check runs first, every invocation
Source: check-website-doc-examples.mjs 83-90. Output `<gate>: self-check passed (N cases)`. Facts-style disk fixtures (website-facts.mjs 307-327, `planted(changes)`, `refused(...)`) are NOT needed: gates take in-memory page sets.

### Tracked-source note
All analogs above are git-tracked under `scripts/`, `spec/`; dist is read-only data and gitignored (never named as an analog).

## No Analog Found

| File | Role | Reason |
|---|---|---|
| HTML attribute scanner (inside website-links.mjs) | utility | No existing HTML scanner in `scripts/`; write ~100 lines of regex over `<a|link|script|img ... href|src|id|name>`, per context decision (no new dependency). Self-check it on planted pages (unclosed quotes, entity-escaped hrefs, `id` vs `name`, script-body text ignored). |
| Banned-phrase allow-list of exact negated sentences | utility | Closest style: `LOCAL_NAMES` frozen Set in landing-names.mjs lines 15; exact sentences as a frozen Set. First entry: the `/compliance/` "wired and tested" vs "compliant" sentence, if it reads as negated. |

## Metadata

**Analog search scope:** scripts/, scripts/lib/, spec/process, spec/README.md, README.md, package.json, apps/website/dist (layout and sidebar markup only)
**Files read:** website-facts.mjs, landing-names.mjs, check-website-doc-examples.mjs, check-website-build.mjs, check-dod-table.mjs (1-80), merge-gate.mjs (1-30); DoD/README/spec-README lines via grep
**Not read (planner should, before editing):** full DoD row 25 and paragraph (line 49, 55), full CCR-QD-535 row (spec/README.md 464), `scripts/lib/landing-samples.mjs` (`tokenText` export), `scripts/check-api-surface.mjs`.
**Extraction date:** 2026-12-05
