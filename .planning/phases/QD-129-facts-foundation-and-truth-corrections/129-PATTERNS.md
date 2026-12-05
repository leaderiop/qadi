# Phase 129: Facts foundation and truth corrections - Pattern Map

**Mapped:** 2026-12-05
**Files analyzed:** 14
**Analogs found:** 12 / 14 (all analogs are git-tracked source; line numbers from the `website` worktree)

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `scripts/lib/website-facts.mjs` (new) | utility (reader) | transform, file-I/O | `scripts/check-publish-status.mjs` L60-92 + `scripts/check-dod-table.mjs` L56-110 | role-match |
| `scripts/lib/merge-gate.mjs` (new, lift) | utility | transform | `scripts/check-dod-table.mjs` L56-76 (`expand`) | exact (verbatim lift) |
| shared fixed-group reader (new lib, name planner's choice, e.g. `scripts/lib/fixed-group.mjs`) | utility | file-I/O | `scripts/check-publish-status.mjs` L56-92 | exact (lift) |
| `scripts/lib/public-surface.mjs` (new, lift) | utility | file-I/O | `scripts/check-api-surface.mjs` L125-290 | exact (lift) |
| `scripts/check-publish-status.mjs` (mod) | gate | request-response | itself | n/a |
| `scripts/check-dod-table.mjs` (mod: import `expand`) | gate | transform | itself | n/a |
| `scripts/check-api-surface.mjs` (mod: import reader) | gate | file-I/O | itself | n/a |
| `scripts/check-website-doc-examples.mjs` or sibling (mirror compile) | gate | batch | `scripts/check-website-doc-examples.mjs` | exact |
| planted self-check (inside facts lib) | test/self-check | transform | `scripts/lib/declaration-escape.mjs` L100-119 | exact |
| `apps/website/src/pages/index.astro` (mod) | page | request-response (build-time) | itself | n/a |
| `apps/website/src/data/landing-content.js` (mod) | data | transform | itself | n/a |
| `apps/website/src/pages/compliance.astro`, `blog/introducing-qadi.md`, `PRODUCT.md`, `DESIGN.md` (mod) | content | n/a | in-place text edits | n/a |
| `spec/process/definitions-of-done.md` row 27 (mod) | spec | n/a | line 51 | n/a |

## Findings that change the plan

1. **`surface-scan.mjs` does NOT serve the public-surface reader.** It scans built `.d.ts` through `typescript/unstable/sync` in a child process (`scripts/lib/surface-scan.mjs` header L1-22), and takes `<entry.d.ts>` as argv. Gate 13 reads **source**, with its own regex parser (`exportsOf`, `logicalLines`, `entryPointsOf`, `surfaceOf`, `check-api-surface.mjs` L125-290). Write `public-surface.mjs` by lifting those functions. Do not reuse surface-scan. Phase 130's dist-wide scan is the surface-scan family.
2. **`ROOT` is computed per script** via `new URL("..", import.meta.url).pathname`. Lifted libs live in `scripts/lib/`, so they must take `root` as a parameter (`readFacts(root)`), as the context decision says.
3. **The self-check runs inside an existing step.** The model is `check-package-install.mjs` L533-539 (the function judges text; planted cases run first, every time; any case not judged as planted calls `fail`). `scripts/lib/declaration-escape.mjs` L100-119 shows the shape: an exported frozen `SELF_CHECK` table plus a `runSelfCheck()` that returns the labels of cases not judged as planted. Gate 11 (`spec:gates`) and the `index.astro` frontmatter both import the lib, so call the self-check from one of them.
4. **`pnpm website` build.** `check-website-build.mjs` L192-201 runs `execFileSync("pnpm", ["--filter","@qadi/website","check"], {cwd: ROOT, stdio:"inherit"})`. `apps/website` `check` is `pnpm typecheck && pnpm build`. A throw in `index.astro` frontmatter fails the Astro build, and the script exits with the child's status. There is also a skip branch (L180-190) when Node is below Astro's floor. The build then runs only on the CI legs that satisfy it, so a build-time throw alone is not enough locally. Put the self-check in gate 11 or another `scripts/` gate too, so it always runs.
5. **`landing-content.js` is bundled into the client** (`landing.js` L18 imports `arch, codeColors, features, lines, modelCount, stepInfo`). `index.astro` imports `apiRows, arch, bars, features, ..., packages, ...` (L13-30). The facts lib uses `node:fs`, so only `index.astro` frontmatter may import it. `bars` and `packages` are exported constants today, so they become functions or arrays built in frontmatter. `landing.js` does not import `bars` or `packages`, so changing those two is safe for the bundle. `lines`, `arch`, `features`, `stepInfo` are shared with the client and must stay static strings.
6. **Landing code is token-tuples, not text.** `lines` is `[{s, t:[[text, cls],...]}]` (landing-content.js L184-199). The roles code in `index.astro` L676-678 is hand-written spans. A compiled mirror therefore needs a text-equality check: join `t` text per line and compare it to the mirror's lines, and for the roles block strip tags from the three `<div>` lines. The `lines` mirror also needs a prelude (`declare const loadDocument`, `readDoc`, `editor`). The extractor `extractCodeFences` takes Markdown fences, so the simplest route is a committed mirror `.md` or `.ts` file passed through `compileFencedExamples({root, outDir, files, label})`. That function calls `process.exit`, so it is the last call in a script, as in `check-website-doc-examples.mjs` L68-74.

## Pattern Assignments

### `scripts/lib/merge-gate.mjs` (utility, transform) - verbatim lift

**Analog:** `scripts/check-dod-table.mjs` L56-76. Keep the doc comment and the `--filter` not-followed note. Parameterise on `scripts`.
```js
const expand = (command, alias) =>
  command.split("&&").flatMap((raw) => {
    const part = raw.trim();
    const inner = /^pnpm ([\w:-]+)$/.exec(part);
    if (inner !== null && inner[1] in scripts) {
      return expand(scripts[inner[1]], inner[1]);
    }
    return [{ command: part, alias }];
  });
const steps = expand(scripts.check, "check");   // L76; scripts read at L55
```
Export something like `mergeGateSteps(root)` that reads `package.json` scripts and returns `expand(scripts.check, "check")`. Gate 11 imports it back and keeps its own `rows` parse. `readFacts` throws on zero steps; gate 11's existing empty-input failure is at L93-99 (`process.exit(1)` with a message).

### shared fixed-group reader (utility, file-I/O) - lift

**Analog:** `scripts/check-publish-status.mjs` L56-92:
```js
const packageNames = readdirSync(PACKAGES_DIR, { withFileTypes: true })
  .filter((entry) => entry.isDirectory()).map((entry) => entry.name).sort();
const packageVersions = packageNames.map((name) => {
  const { version: packageVersion } = JSON.parse(readFileSync(join(PACKAGES_DIR, name, "package.json"), "utf8"));
  return { name, version: packageVersion };
});
const [firstPackage] = packageVersions;
if (firstPackage === undefined) fail("packages/", "[fixed-group] no packages found under packages/ ...");
for (const { name, version: memberVersion } of packageVersions)
  if (memberVersion !== version) fail(`packages/${name}/package.json`, `[fixed-group] version ... disagrees ...`);
```
The gate keeps the `[fixed-group]` failure text and prefix by having the lib return a list of problems, or by having the gate wrap it. `readFacts` instead throws, naming the file. Note that this reader reads every dir under `packages/`, not only public ones. The context says public packages only: filter on `private !== true`, as `check-api-surface.mjs` L134-141 does (`const { name, private: isPrivate } = JSON.parse(...)`, skipping dirs with no manifest).

### `scripts/lib/website-facts.mjs` (new)

No existing analog reads `engines.node`, `catalogs.peer.effect` or CHANGELOG headings. Copy these conventions from the analogs:
- Pure `node:fs` and `node:path`, sync, with `root` passed in.
- `[tag]`-prefixed messages that name the file.
- Fail on empty input (`check-dod-table.mjs` L93-99, `check-publish-status.mjs` L80-82).
- `pnpm-workspace.yaml` is parsed without a YAML dependency, in line with the house rule of no markdown library. The relevant block is `catalogs:` / `peer:` at L36-37, with `peerUi` at L43 (it must not be confused with `peer`). Use a line scan: find `catalogs:`, then the `  peer:` child, then the `    effect:` line. Throw if it is absent.
- Released = a `## <version>` heading in `packages/<dir>/CHANGELOG.md`. A missing file means `released:false`, not a throw. Per the context, `@qadi/effect-ui` has no CHANGELOG.md.

### Planted self-check (house skeleton)

**Analog:** `scripts/lib/declaration-escape.mjs` L100-119:
```js
export const ESCAPE_SELF_CHECK = Object.freeze([
  { label: "an escape outside the package", fileRel: "lib/A.d.ts", text: '...', expect: 2 },
  ...
]);
export const runEscapeSelfCheck = () =>
  ESCAPE_SELF_CHECK.filter(({ fileRel, text, expect }) => declarationEscapes(...).length !== expect).map(({ label }) => label);
```
**Caller** (`check-package-install.mjs` L536-539):
```js
for (const label of runEscapeSelfCheck())
  fail(`[escape-self-check] planted case "${label}" was not judged as planted (${ESCAPE_SELF_CHECK.length} cases)`);
```
For facts, a planted case is a fixture root written to a scratch dir: disagreeing versions, a missing `engines.node`, no packages, a zero-step `check`. `readFacts(fixtureRoot)` must throw for each. Because `readFacts` takes `root`, no mocking is needed. A second house self-test shape is `surface-diff.mjs` `--self-test` (L162-275), which writes scratch declarations and plants one defect of each kind.

### `scripts/lib/public-surface.mjs` (lift)

**Analog:** `scripts/check-api-surface.mjs` L125-290. Lift `logicalLines`, `exportsOf`, `entryPointsOf`, `collectSourceTargets` and `surfaceOf`, plus the regexes above L120 (`REEXPORT_OPEN`, `REEXPORT_FROM`, `REEXPORT_LOCAL`, `REEXPORT_NAME`, `DECLARATION`, `BARREL`, `UNSUPPORTED`). Those regexes were not read in this pass: grep them first. They currently push to a module-level `failures` through `fail`. The lib returns `{names, problems}` or takes an `onUnsupported` callback, so the gate keeps its output byte-identical. The `bun` condition of `exports` locates entry points (L235-249). Landing API-name check consumer: `surfaceOf(pkg)` returns `Map<name, relFile>`.

### Gate 27: `scripts/check-publish-status.mjs`

Edit the `TARGETS` array at L106-118. Delete the two `index.astro` entries (L113-117) and their comment (L108-112). Update the header comment (L2-4 names `index.astro`). Update the two summary strings (L196-205 mention `apps/website/src/pages/index.astro`). `--fix` iterates `TARGETS` (L135-145), so it needs no other change. Keep the four Markdown targets. `STALE_PHRASES` (L128-134) still applies to `PRODUCT.md`, so use "not yet on npm" there.

**DoD row 27** (`spec/process/definitions-of-done.md` L51) currently reads "... `apps/website/PRODUCT.md` and `apps/website/src/pages/index.astro` (checked twice - the hero badge and the "Where it stands" status card) matches ...". Amend it to drop `index.astro` and the "checked twice" clause. The prose near L331 also mentions the gate. Gate 11 compares the command column and numbering only (L100-120), not the gate-description text, so editing the row text is safe. `pnpm spec:gates` and `pnpm spec:publish` must stay green after that commit.

### Fence compile for the landing mirror

**Analog:** `scripts/check-website-doc-examples.mjs` L1-74. Key call:
```js
compileFencedExamples({ root: ROOT, outDir: OUT, files, label: "website-doc-examples" });
```
`files` is a list of `.md`/`.mdx` paths, and `extractCodeFences` reads ` ```typescript ` and ` ```tsx ` fences (`extract-code-fences.mjs` L19-47). It compiles against `PACKAGE_PATHS`, which already includes `@qadi/effect-ui` (L51-60). It cannot compile a bare `.ts` file. Options:
- (a) Put the mirrors in a committed Markdown file with one ` ```typescript ` fence each (hidden prelude as a separate leading fence region, or declared in the same fence above a marker line). Add that path to `files`. This keeps it inside step `spec:website-examples` with no new DoD row.
- (b) Call `extractCodeFences(source)` directly in a sibling and compare `block.source` to the rendered text.

`compileFencedExamples` calls `process.exit`, so the equality check must run before it. `refuseRawDecisionReads({root, files, label})` (L63-64) is the same pre-compile call pattern.

### `apps/website/src/pages/index.astro` (frontmatter and edit sites)

Current data entry: static imports only (L13-30); no `node:fs` yet. Add the facts import and build `packageRows` and `bars` in frontmatter. Edit sites (verified):
- Hero badge, L212: `v0.12.0 · pre-1.0, API may move · all nine packages on npm`, inside `<div class="mono hero-in d5" ...>`.
- Roles code, L676-678: `viewer`/`editor`/`admin` spans. Change to match the diagram (admin inherits editor and reviewer, editor holds doc:read and doc:write, reviewer holds doc:write). It currently references `reviewer` without defining it.
- Proof `bars` map, L724: `{bars.map((bar) => ...)}`.
- "Where it stands", L738-770: the paragraph at L744 ("Every item the roadmap committed to has shipped ... All nine packages (...) ... `0.12.0`"). The version row is L751, "Node.js 20+ · Effect v4" at L758, and "24 checks" at L763.
- `packages` is rendered from the imported `packages` export, so make the "not yet on npm" marker conditional on `released === false`. Throw in frontmatter when the `packageBase` names differ from the facts names, checked in both directions.

### `apps/website/src/data/landing-content.js`

- `packageBase` L114-124 (nine entries; add `@qadi/effect-ui`, tag e.g. "frontend", href `/docs/packages/effect-ui/`). `packages` (L126) maps with `delay`. Turn it into a function taking facts, or keep `packageBase` exported and merge `released` in frontmatter.
- `bars` L140: `merge gates passing "24 / 24"`. Replace it with a function of `gateCount`, labelled "merge-gate steps" with no pass count. The width stays static.
- `lines` L184-199: `["(qadiServices),", "p"]` at L198 becomes `EvaluationServicesNone`. `landing.js` imports `lines`, so it stays a static export.
- `featureBase` L30-45: the `onObligations`, "provably agree" and "No Effect required" cards. `arch` deny trace line: change `enforce` to `enforceProjected`.

### `compliance.astro`, blog, PRODUCT.md, DESIGN.md

In-place text edits at the lines listed in 129-CONTEXT.md "Integration Points". No code analog. `PRODUCT.md`'s "Capabilities and Constraints" paragraph stays a gate-27 target, between `## Capabilities and Constraints` and `\n\n## Brand Commitments`, so any version literal there must equal the fixed group. Use "not yet on npm", because "not yet published" and "unpublished" are in `STALE_PHRASES`.

## Shared Patterns

### Gate skeleton (copy into any new script)
**Source:** `scripts/check-publish-status.mjs` L50-56 and L186-207, and `check-dod-table.mjs` L40-48.
```js
const ROOT = new URL("..", import.meta.url).pathname;
const failures = [];
const fail = (where, message) => failures.push(`${where}  ${message}`);
// ... checks, each message prefixed [check-name] ...
if (failures.length > 0) { for (const line of failures) console.error(line); console.error(`\n${n} drift(s) ...`); process.exit(1); }
console.log("name: N thing(s) agree ...");
```

### Empty-input is a failure
`check-dod-table.mjs` L93-99, `check-publish-status.mjs` L80-82, `extract-code-fences.mjs` `failOnEmpty` (L100-115). Apply it to `readFacts` and the new surface lib.

### No-dependency parsing
Section-then-line string slicing, no markdown or YAML library (`check-dod-table.mjs` L82-92 comment). `node:fs` is legal in `scripts/` and `apps/website`; AGENTS.md §6 bans it in `packages/*/src` only.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| parse of `pnpm-workspace.yaml` `catalogs.peer.effect` | utility | No script reads that file today; use a line scan (see facts section) |
| `CHANGELOG.md` `## <version>` released derivation | utility | New derivation; trivial `readFileSync` plus `includes("\n## " + version)` |
| token-text vs mirror equality check | gate | No existing comparison of rendered markup to a compiled mirror |

## Metadata

**Analog search scope:** `scripts/`, `scripts/lib/`, `apps/website/src/{pages,data,scripts}`, `spec/process/definitions-of-done.md`, `pnpm-workspace.yaml`
**Not read in full:** `check-api-surface.mjs` L1-120 (regex constants) and L300-442 (checks); `landing.js` beyond its import line.
**Pattern extraction date:** 2026-12-05
