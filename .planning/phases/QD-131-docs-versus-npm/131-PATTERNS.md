# Phase 131: Docs versus npm - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 12 (4 new, 8 modified)
**Analogs found:** 11 / 12 (the route middleware module has no in-repo analog)

All analog paths below were checked as tracked source (no gitignored mirrors).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `scripts/lib/website-facts.mjs` (+`pendingChanges`, self-check cases) | utility | file-I/O, transform | itself (`isReleased`, `FACTS_SELF_CHECK`) | exact |
| `scripts/lib/website-claims.mjs` (+banner figure family, planted case) | utility | transform | itself (`FAMILIES`, `CLAIMS_SELF_CHECK`) | exact |
| `scripts/lib/pack-sandbox.mjs` (NEW) | utility | batch, file-I/O | `scripts/check-package-install.mjs` lines 98-317, 379-410 | exact (copy) |
| `scripts/lib/extract-code-fences.mjs` (resolution param) | utility | batch | itself (`compileFencedExamples`, `PACKAGE_PATHS`) | exact |
| `scripts/check-website-doc-examples.mjs` | gate script | batch | itself (self-check then scan, `[label]` lines) | exact |
| `apps/website/astro.config.mjs` | config | n/a | itself (`components:` block) | exact |
| `apps/website/src/route-middleware.ts` (NEW) | middleware | request-response (build time) | none in repo; `index.astro` for the facts read | partial |
| `apps/website/src/components/PageTitle.astro` (NEW) | component | request-response (build time) | `apps/website/src/components/Sidebar.astro` | exact |
| `apps/website/src/styles/starlight.css` | config (CSS) | n/a | itself (unlayered rules, `header.header a:focus-visible`) | exact |
| `apps/website/src/content/docs/docs/packages/effect-ui.md` | content | n/a | n/a (edit lines 12-14) | n/a |
| `spec/process/definitions-of-done.md` (row 25 + paragraph + Rev) | doc | n/a | itself (Rev 1.30 / 1.31 history lines) | exact |
| `spec/README.md` (CCR row) | doc | n/a | CCR-QD-535 / CCR-QD-540 rows, lines 464-465 | exact |

## Pattern Assignments

### `scripts/lib/website-facts.mjs` (utility, file-I/O)

**Analog:** itself. Add `pendingChanges` beside `isReleased`.

**Reader pattern to copy** (`isReleased`, lines 170-181): ENOENT handling plus `[facts]` message that starts with the file path (the self-check's `behaves` matches `error.message.startsWith(expect.throws)`):
```js
const isReleased = (root, dir, version) => {
  const rel = `packages/${dir}/CHANGELOG.md`;
  let text;
  try { text = readFileSync(join(root, rel), "utf8"); }
  catch (error) {
    if (error.code === "ENOENT") return false;
    throw new Error(`${rel}  [facts] could not read: ${error.message}`);
  }
  ...
```
For `.changeset` a missing folder must THROW (D-03), unlike CHANGELOG. Use the `readdirSync` failure form from `readFacts` lines 199-207: `throw new Error(\`packages/  [facts] could not read: ${error.message}\`)` and use `.changeset/  [facts] could not read: ...`. Count `*.md` entries other than `README.md`. `readdirSync`/`readFileSync` are already imported (line 16).

**Return shape:** add `pendingChanges` to the object returned at lines 252-264, and to the JSDoc `@returns` (lines 192-196).

**Self-check cases** (lines 267-386):
- `CONTROL_FILES` (308-319) is the positive control. Add `".changeset/a.md": "...", ".changeset/b.md": "...", ".changeset/README.md": "..."` there, and add `pendingChanges: 2` to the control's `expect.returns` (lines 340-350; compare is `JSON.stringify`, so key ORDER must match the order `readFacts` returns).
- `refused(label, changes, throws)` (327) plants a missing folder: the control has no `.changeset`, so `refused("no .changeset folder", { ".changeset/a.md": null, ".changeset/b.md": null, ".changeset/README.md": null }, ".changeset/")`. `planted()` drops `null` values, but the directory then does not exist, which is what is wanted.
- Zero is valid and README not counted: needs a case with `expect.returns`. The existing `refused` helper only builds `throws` cases, so add a small sibling that clones the control's `returns` with `pendingChanges: 0` and a `.changeset/README.md` only. Update the "fourteen planted bad inputs" count in the JSDoc (line 330) and the 53/FACTS count printed by the gate is derived (`FACTS_SELF_CHECK.length`), so no other edit.

---

### `scripts/lib/website-claims.mjs` (utility, transform)

**Analog:** itself.

**Family shape** (`FAMILIES`, lines 157-239; the released-count one at 200-204):
```js
{
  re: new RegExp(`(?<![\\w.-])(?<!\\bof )(${NUMBER}) (?:public )?(?:packages )?(?:are )?on npm\\b`, "gi"),
  read: (m, facts) => [count("releasedCount", m[1], facts.releasedCount)],
},
```
New family: `(NUMBER) pending change(s)?\b`, `read: (m, facts) => [count("pendingChanges", m[1], facts.pendingChanges)]`. `count` and `NUMBER` are defined above line 140 (not read; the planner should read lines 100-140 before editing). The `facts` object given to `checkClaims` (documented line 244, and `FACTS` constant line 326) lists `{ version, nodeFloor, packageCount, releasedCount, gateCount }`: `pendingChanges` must be added to the caller `scripts/check-website-claims.mjs` (not read here; it builds that object from `readFacts`) AND to `FACTS` (326-332).

**Planted cases** (`planted(label, expect, patch, ...)`, lines 379-389; table starts 396): the control page `CONTROL_BODY` (339-368) must gain an agreeing line, e.g. `"2 pending changes"` with `FACTS.pendingChanges = 2`, then `planted("a pending count off by one", "[fact-literal]", withText("3 pending changes"))`. Note the `/docs/x/index.html` page in `site()` (374) is the docs analog if a docs-only scope is wanted; the version family already covers the banner's version (`"The last npm release is 0.12.0"` is NOT matched by the version regex at 208, which needs `v`, `version `, `Qadi `, or `npm at ` before the number). Flag for planner: the banner wording "last npm release is `<code>0.12.0</code>`" falls through the version family. Either word the banner "npm at" style, or add a family/lead for "last npm release is". Rendered HTML is read through `visibleBlocks`, so the `<code>` tag is inline-joined.

---

### `scripts/lib/pack-sandbox.mjs` (NEW, utility, batch + file-I/O)

**Analog:** `scripts/check-package-install.mjs` (READ-ONLY). The pack/install routine is exactly these pieces:

| Lines | What | Copy? |
|---|---|---|
| 88-102 | imports, `ROOT`, `SANDBOX`, `failures`/`fail` | adapt (take `root`, `sandbox` as params; return problems instead of module-level `failures`) |
| 111-114 | `CHILD_TIMEOUT_MS = 600_000`, `why` via `failureCause` from `./lib/typescript-server-child.mjs` | copy |
| 212-214 | `DEPENDENCY_FIELDS` | copy |
| 222-236 | discover public packages (`private !== true`, sorted dirs) | copy |
| 277-285 | `pnpm build` before packing (`execFileSync("pnpm", ["build"], ...)`) | see risk below |
| 291-317 | `rmSync(SANDBOX)`, `modules = join(SANDBOX,"node_modules")`, `pnpm pack --pack-destination`, `tar xzf ... --strip-components=1` into `node_modules/<name>` | copy |
| 379-410 | `link(dependency)`: symlink third-party deps from repo `node_modules` (junction on win32), plus `link("@types/react")` | copy |

Core excerpt (lines 291-317):
```js
rmSync(SANDBOX, { recursive: true, force: true });
const modules = join(SANDBOX, "node_modules");
mkdirSync(modules, { recursive: true });
for (const { dir, manifest } of publicPackages) {
  const tarball = execFileSync("pnpm", ["pack", "--pack-destination", SANDBOX], {
    cwd: dir, encoding: "utf8", timeout: CHILD_TIMEOUT_MS,
  }).trim().split("\n").map((l) => l.trim()).find((l) => l.endsWith(".tgz"));
  if (tarball === undefined) { fail(`${manifest.name}: pnpm pack produced no tarball`); continue; }
  const target = join(modules, manifest.name);
  mkdirSync(target, { recursive: true });
  execFileSync("tar", ["xzf", tarball, "-C", target, "--strip-components=1"], { cwd: SANDBOX, timeout: CHILD_TIMEOUT_MS });
  installed.push({ name: manifest.name, target, source: manifest });
}
```

**Corrections to CONTEXT D-11 the planner must know:**
1. Gate 14 does NOT "install tarballs with pnpm"; it extracts them with `tar` and symlinks third-party deps from the repo's root `node_modules` (no registry). Copy that, or the header's description is wrong.
2. Gate 14 runs `pnpm build` (tsconfig.build.json) first (277-285), not typecheck's `lib/`. CONTEXT's integration point says `typecheck` emits `lib/`; the AGENTS.md note (section 16) says typecheck "emits the same lib/ and left something on disk that looked like a build product". Decide in plan 1: call `pnpm build` inside the lib (safest, slower) or rely on `lib/` and fail loudly if a package's `exports` target is missing.
3. Gate 14 prints no timing (no `Date.now`/`hrtime`/`performance` anywhere in it). D-15's measurement must be a one-off in plan 1 (`time`), not a copy of an existing print.
4. Type-checking against the sandbox: the scratch tsconfig lives in `.website-doc-examples/` (repo root), so `@qadi/*` must resolve from the sandbox's `node_modules`. Options: set `compilerOptions.baseUrl`/`paths` to `<sandbox>/node_modules/*` or place the scratch dir inside the sandbox. `effect` is symlinked from root, so `effect` types resolve to ONE copy (good, no duplicate-effect type errors).
5. `@qadi/devtools/react` is a subpath export; resolution needs `moduleResolution` honoring `exports` (check `tsconfig.react-base.json`, not read here).

Header must say it is a knowingly temporary copy, dated 2026-12-05, unified in Phase 136.

---

### `scripts/lib/extract-code-fences.mjs` (utility, batch)

**Analog:** itself. Only `compileFencedExamples` (lines 97-164) and `PACKAGE_PATHS` (57-70) change.

Current coupling (lines 119-129):
```js
extends: "../tsconfig.react-base.json",
include: ["*.ts", "*.tsx"],
compilerOptions: { noEmit: true, composite: false, noUnusedLocals: false, noUnusedParameters: false,
  paths: PACKAGE_PATHS },
```
Add a parameter to the destructured args at line 97, e.g. `resolution = { paths: PACKAGE_PATHS }`, and spread it into `compilerOptions`. The spec checker (`scripts/check-doc-examples.mjs`, not edited) keeps the default, so its behavior is unchanged. The website gate passes `{ paths: {} , typeRoots/baseUrl ... }` pointing at the sandbox. Note `rmSync(outDir)` and tsc run via `npx tsc -p` with `cwd: root`. Update the header doc comment ("against the workspace's real packages") and the JSDoc.

---

### `scripts/check-website-doc-examples.mjs` (gate script, batch)

**Analog:** itself. Skeleton to follow for the new planted check (lines 75-82, 99-106):
```js
const misbehaving = runFactsSelfCheck();
for (const label of misbehaving) {
  console.error(`website-facts  [facts-self-check] planted case "${label}" was not judged as planted (${FACTS_SELF_CHECK.length} cases)`);
}
if (misbehaving.length > 0) process.exit(1);
console.log(`website-facts: self-check passed (${FACTS_SELF_CHECK.length} cases)`);
```
Insert the pack step before the final `compileFencedExamples({ root: ROOT, outDir: OUT, files, label: "website-doc-examples" })` (128-133), pass the sandbox resolution, and add a `src-only-name` planted check ahead of the real scan with the same `[...-self-check]` prefix style. The planted case must first assert (D-14) the chosen name is exported from `packages/*/src/index.ts` and absent from the packed `.d.ts` (`<sandbox>/node_modules/@qadi/<pkg>/lib/*.d.ts`; entry via packed `package.json` `exports`). Because `compileFencedExamples` calls `process.exit`, the planted compile needs its own tsc invocation (or a non-exiting variant of the helper), and its scratch dir must differ from `OUT` (`.website-doc-examples`) to avoid `rmSync` collisions. Update the header comment lines 3-17 ("real published library types" is now literally true) and the `.gitignore` for the sandbox dir (check `.gitignore` for `.package-check` / `.website-doc-examples`; not read here).

---

### `apps/website/astro.config.mjs` (config)

**Analog:** itself, lines 15-19:
```js
components: {
  Header: "./src/components/Header.astro",
  ThemeSelect: "./src/components/ThemeSelect.astro",
  Sidebar: "./src/components/Sidebar.astro",
},
```
Add `PageTitle: "./src/components/PageTitle.astro",` here and `routeMiddleware: "./src/route-middleware.ts",` as a sibling key of `components` in the `starlight({...})` options (e.g. after `customCss`, line 14).

---

### `apps/website/src/route-middleware.ts` (NEW, middleware, build-time)

**No in-repo analog.** Use UI-SPEC lines 53-55, 189-195: `defineRouteMiddleware` from `@astrojs/starlight/route-data`, sets `starlightRoute.entry.data.banner = { content }`, returns without setting it when `pendingChanges === 0`, scoped to ids starting `docs` and not 404.

**Facts-read analog** (`apps/website/src/pages/index.astro` lines 16, 49):
```ts
import { formatNodeFloor, readFacts, workspaceRoot } from "../../../../scripts/lib/website-facts.mjs";
const facts = readFacts(workspaceRoot(process.cwd()));
```
From `apps/website/src/route-middleware.ts` the relative path is `../../../scripts/lib/website-facts.mjs` (one level shallower than `src/pages/`: pages is `src/pages/`, middleware is `src/`, so `../../../scripts/...`; verify by resolving, index.astro uses four `..` from `src/pages/`). Comment in index.astro lines 47-48: "No try/catch, so a missing source fails the build rather than rendering a default". Follow it. Types: `website-facts.mjs` is plain JS; TS in the app is 6.0.3 with possibly no `allowJs` typing, check how `index.astro` (`<script>` is TS-in-frontmatter) types it and mirror the JSDoc `@returns` shape.
Read `readFacts` once at module scope or per call? Per-page re-read of 10 `package.json` files is cheap but wasteful; module-scope memo is fine since each build is a fresh process (shortcut note: dev server then shows a stale count until restart).

---

### `apps/website/src/components/PageTitle.astro` (NEW, component)

**Analog:** `apps/website/src/components/Sidebar.astro` (wrap-the-default). Whole pattern:
```astro
---
import Default from "@astrojs/starlight/components/Sidebar.astro";
---
<nav ...>...</nav>
<Default />
<style> ... </style>
```
Copy this shape: frontmatter imports `Default from "@astrojs/starlight/components/PageTitle.astro"`, `{ Aside } from "@astrojs/starlight/components"`, the facts reader (same relative-path/`workspaceRoot(process.cwd())` as index.astro), and `Astro.locals.starlightRoute.entry.id` for the `^docs/packages/([^/]+)` match; render `<Default />` then the `Aside type="caution" title="Not on npm yet"` when `facts.packages.find(p => p.dir === match[1])?.released === false`. Avoid component-scoped `<style>` for the aside spacing unless needed; the Sidebar's scoped style precedent exists (it uses Starlight tokens `var(--sl-color-hairline)`, `var(--sl-text-xs)`). Aside body copy in UI-SPEC line 168. Note the `dir` for `@qadi/effect-ui` is `effect-ui` (facts `packages[].dir`).

---

### `apps/website/src/styles/starlight.css` (CSS)

**Analog:** itself; append the UI-SPEC block (lines 116-152) at the end of the file. Style precedent (end of file, unlayered, comment-first):
```css
header.header a:focus-visible,
header.header button:focus-visible {
  outline: 2px solid var(--qadi-seal-gold);
  outline-offset: 2px;
}
```
Each rule group in this file carries a block comment naming the DESIGN.md rule it serves; add one for the banner/aside ("Flat-Until-Marked", "Two-Accent Rule"). `--qadi-seal-gold` already exists. I did not find `--sl-color-banner-bg` in a grep of Starlight's style dir (the glob failed); the planner's first task should confirm those custom property names against `apps/website/node_modules/@astrojs/starlight/` (`components/Banner.astro`) before relying on them.

---

### `apps/website/src/content/docs/docs/packages/effect-ui.md`

Replace lines 12-14 (the fenced `sh` block `pnpm add @qadi/effect-ui @qadi/core effect`) with the prose in UI-SPEC line 169. The following paragraph (`effect/ui is @stability unstable...`, line 16) stays. Frontmatter is `title` + `description` only, so no frontmatter change.

---

### `spec/process/definitions-of-done.md`

Amend row 25 (line 49, `node scripts/check-website-doc-examples.mjs`) and its paragraph (starts line 57 "Step 25 ... is a sibling of step 9", and line 73 "Before compiling, ..."). Document Control: Revision `1.31` (line 8) becomes `1.32`; prepend to the Change History cell (line 13) in the established form:
`1.32 (2026-12-05): Row 25 and its paragraph: ... (CCR-QD-NNN)<br>1.31 (...)`. Reserve the id with `node scripts/next-id.mjs CCR` (usage confirmed in `scripts/next-id.mjs`); the placeholder form `CCR-QD-NEXT` is refused by `[no-numbering-placeholder]`, so write the real number. Row text must still match the command `pnpm check` runs (`check-dod-table.mjs`); the command is unchanged (`package.json` line 47), only the Gate column text and paragraph change.

### `spec/README.md`

Append one row after the last CCR row (line 465, CCR-QD-540). Format (CCR-QD-535, line 464):
`| CCR-QD-NNN | 2026-12-05 | \`spec/README.md\` (this row, opened here), \`spec/process/definitions-of-done.md\` Rev 1.32 (row 25 and its paragraph), <script paths> | **<bold one-sentence statement>.** <detail> |`
No `spec/roadmap.md` edit is required by this phase (CCR-QD-540 did, for its own reasons).

## Shared Patterns

### Gate output convention
**Source:** `scripts/check-website-doc-examples.mjs` lines 75-106. `<gate>  [tag] <detail>` on stderr, `<gate>: self-check passed (N cases)` on stdout, planted self-check before any real scan, `process.exit(1)` on any problem.

### Planted-case proof
**Source:** `scripts/lib/website-facts.mjs` `FACTS_SELF_CHECK`/`runFactsSelfCheck` (335-418) and `scripts/lib/website-claims.mjs` `CLAIMS_SELF_CHECK`. One change from a positive control per planted case; the run function returns labels of misbehaving cases.

### Build-time facts in Astro
**Source:** `apps/website/src/pages/index.astro` lines 16, 49. Facts read in frontmatter via `workspaceRoot(process.cwd())`, no try/catch, nothing reaches client JS.

### Style rules for scripts
`.mjs`, namespace-free Node imports are fine in `scripts/` (the `no-node-builtin-import` gate covers `packages/*/src` only). No `Date.now`/`console` restrictions apply to `scripts/`.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| `apps/website/src/route-middleware.ts` | middleware | No Starlight route middleware exists in the repo; use UI-SPEC lines 53-55/189-195 and Starlight 0.42.10's `defineRouteMiddleware` docs |

## Risks and corrections for the planner

1. Gate 14 extracts tarballs and symlinks deps, it does not pnpm-install them (D-11 wording is off).
2. Gate 14 runs `pnpm build` before packing; decide in plan 1 whether the website gate does too (it adds the cost D-15 worries about).
3. The banner's "last npm release is 0.12.0" does not match the existing version regex (line 208); the version family will not guard it unless the copy or the family changes.
4. `scripts/check-website-claims.mjs` (not read) must pass `pendingChanges` in the facts object.
5. `check-website-doc-examples.mjs` currently calls `process.exit` inside `compileFencedExamples`; the planted check needs a non-exiting compile path.

## Metadata

**Analog search scope:** `scripts/`, `scripts/lib/`, `apps/website/src/{components,pages,styles}`, `apps/website/astro.config.mjs`, `spec/process/`, `spec/README.md`
**Files read:** 11 (several partially)
**Pattern extraction date:** 2026-12-05
