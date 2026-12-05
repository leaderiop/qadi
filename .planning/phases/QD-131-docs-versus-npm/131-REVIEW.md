---
phase: QD-131-docs-versus-npm
reviewed: 2026-12-05T00:00:00Z
depth: standard
files_reviewed: 16
files_reviewed_list:
  - apps/website/astro.config.mjs
  - apps/website/src/components/PageTitle.astro
  - apps/website/src/content/docs/docs/packages/effect-ui.md
  - apps/website/src/route-middleware.ts
  - apps/website/src/styles/starlight.css
  - packages/effect-ui/src/Recheck.ts
  - packages/effect-ui/src/index.ts
  - scripts/check-website-claims.mjs
  - scripts/check-website-doc-examples.mjs
  - scripts/lib/extract-code-fences.mjs
  - scripts/lib/pack-sandbox.mjs
  - scripts/lib/website-claims.mjs
  - scripts/lib/website-facts.mjs
  - spec/README.md
  - spec/overview.md
  - spec/process/definitions-of-done.md
findings:
  critical: 0
  warning: 3
  info: 5
  total: 8
status: issues_found
---

# Phase QD-131: Code Review Report

**Reviewed:** 2026-12-05
**Depth:** standard
**Files Reviewed:** 16
**Status:** issues_found

## Summary

I read the diff against `2bce2a977` and ran the individual gates: `check-website-doc-examples.mjs` (106 blocks compile, src-only self-check passes), `check-doc-examples.mjs` (126 blocks, spec/ still on src), `check-website-claims.mjs` (56 self-check cases, 94 literals agree), `check-website-links.mjs` and `check-dod-table.mjs`. All were green. I did not run `pack-sandbox` against paths outside the repo, because the sandbox refused that probe.

The core of NPMD-03 is sound. The gate really does resolve `@qadi/*` from the extracted tarballs. `paths: {}` is passed, the sandbox is wiped each run, and a pack or build failure returns problems and exits 1 with no fallback. The planted src-only case asserts that the name exists in src and is absent from the packed `.d.ts` before it compiles. It then demands exactly one TS2305 or TS2724 naming the import, so it cannot pass vacuously. The `dist` check shows the banner on all 41 docs pages, with `134` matching `.changeset/*.md` minus the README. "Not on npm yet" appears only on `docs/packages/effect-ui`. The effect-ui barrel change is a type-only group placed after the module's value group, with names in order, so no runtime surface changed. `packages/effect-ui/test/surface.test.ts` lists runtime values and is unaffected.

The weak points are gaps in what the claims gate can notice. It can check a number that is present, but nothing notices when the banner or the notice goes missing. There is also one accessibility regression against the UI-SPEC.

## Warnings

### WR-01: Nothing fails when the banner or the unreleased notice disappears

**File:** `scripts/lib/website-claims.mjs:205-209`, `scripts/check-website-claims.mjs:146-150` (also `scripts/lib/website-facts.mjs:296-307`)
**Issue:** The `[fact-literal]` family for `N pending changes` and for `last npm release is X` only compares figures that appear. It never requires that they appear. The scan floor is 6 literals, while the banner alone contributes about 82 (41 pages, 2 literals each). Each of these would therefore leave every gate green:
- Dropping `routeMiddleware` from `astro.config.mjs`, or Starlight renaming the `entry.data.banner` field.
- Deleting the `PageTitle` registration.
- A change to `PageTitle.astro`'s `entry.id` regex that no longer matches (an Astro id-format change, say).
- A bug in `PageTitle.astro`'s `p.dir` lookup.

The last two silently remove the "Not on npm yet" notice, and the install-line removal on `effect-ui.md` is then the only thing left. NPMD-01 and NPMD-02 are exactly "the page says X", and the DoD row (step 31) claims they are checked. The planted cases prove a wrong number fails, not that an absent one does.
**Fix:** Add a presence rule to `checkClaims`, with planted cases for each branch. In the built site, every page under `/docs/` must contain the banner when `facts.pendingChanges > 0`. When `pendingChanges` is 0, no page may contain it. Every `docs/packages/<dir>/**` page whose package has `released: false` must contain "is not on npm yet", and no released package's page may. For example:
```js
if (facts.pendingChanges > 0) for (const [path, html] of docsPages)
  if (!/These docs track/.test(html)) problems.push(`[docs-banner] ${path}: banner missing`);
```

### WR-02: Banner link is distinguished by colour alone, against the UI-SPEC

**File:** `apps/website/src/styles/starlight.css:259-266` (rules `.sl-banner a` and `.sl-banner code`)
**Issue:** 131-UI-SPEC.md line 111 says the link text is "teal bright, underlined". The built CSS has no `text-decoration` for `.sl-banner a`. Starlight's stock banner link has none either, because the banner sits outside `.sl-markdown-content`. Two things make the link hard to see:
- The link's count is wrapped in `<code>`, and `.sl-banner code` forces it to parchment (`oklch(0.82 …)`). Only "pending changes" is teal.
- The teal, L 0.78, against the surrounding Testimony text, L 0.72, is about 1.2:1 in luminance. WCAG 1.4.1 needs 3:1, or a non-colour cue, to tell a link from body text.

A keyboard-less or low-vision reader cannot tell the sentence contains a link.
**Fix:**
```css
.sl-banner a { color: oklch(0.78 0.13 195); text-decoration: underline; text-underline-offset: 2px; }
.sl-banner a code { color: inherit; }
```

### WR-03: The sandbox-deletion guard is untested, and "inside the repo" still admits `<root>/packages`

**File:** `scripts/lib/pack-sandbox.mjs:53-58, 74`
**Issue:** `rmSync(sandboxPath, { recursive: true, force: true })` runs after a successful build. The guard rejects only paths outside the repo or equal to it. A `sandbox` of `<root>/packages`, `<root>/apps` or `<root>/node_modules` passes the guard and is then deleted recursively. The only caller passes a constant, so nothing is wrong today. The helper is exported, though, and is billed as the thing step 14 will later share. The guard has no planted case in `FACTS_SELF_CHECK`, the claims check, or anywhere else, so a regression in the `relative(...)` logic would go unnoticed. The Windows drive-letter branch (`isAbsolute`) is the same. Every other gate in this phase plants its failures.
**Fix:** Require the sandbox's basename to be a dedicated dot-directory, for example `/^\.[\w-]+$/.test(basename(sandboxPath)) && dirname(sandboxPath) === rootPath`, so only a direct child of the root named like `.website-doc-examples` is accepted. Add a small self-check that calls `packSandbox({ root, sandbox })` with `/`, the root, `<root>/..`, `<root>/packages` and `<root>/.x`, and expects the first four to return a problem before any build.

## Info

### IN-01: Dead `packed.reused` branch

**File:** `scripts/check-website-doc-examples.mjs:150-153`
**Issue:** `packSandbox` never returns `reused`, because D-15 decided against the HEAD cache. The ternary's first arm is unreachable code that implies a cache exists, and a reader will go looking for it.
**Fix:** Drop the conditional and keep the single `packed ... into` message.

### IN-02: An optional or peer dependency absent from the repo root fails the gate

**File:** `scripts/lib/pack-sandbox.mjs:107-126`
**Issue:** `link()` walks `dependencies`, `peerDependencies` and `optionalDependencies` and reports a problem for each one not installed at `<root>/node_modules`. An optional peer that the repository does not itself install (for example an optional database client) would turn the gate red, even though a fence that never imports it would compile. Today every dependency happens to be installed at the root.
**Fix:** Read `peerDependenciesMeta[dep]?.optional` and skip those, or downgrade the missing dependency to a problem only when a fence actually imports it. Alternatively, keep as is and note it in the header as deliberate.

### IN-03: The planted-name probe assumes a one-line `export {` in src and one declaration line in `lib/index.d.ts`

**File:** `scripts/check-website-doc-examples.mjs:111-132`
**Issue:** If `packages/react/src/index.ts` is reformatted to a multi-line `export { … }`, or `makeQadiAtoms` moves to a type-only group, the gate reports `[src-only-self-check] … pick another root export`. It does fail loudly, so there is no false pass, but the failure is a formatting coupling. It also removes the whole export line, so the planted copy loses every sibling export of that module, not only the one name.
**Fix:** Optional. Pick the name by extraction (the first value name in the packed entry) instead of a hard-coded constant. The coupling is documented and self-reporting, so this can wait.

### IN-04: Banner states "last npm release" from `package.json`, not from npm

**File:** `scripts/lib/website-facts.mjs:296-307`
**Issue:** `version` is the changesets fixed-group version (D-03), which the version-packages PR bumps. For the window between that merge and the publish finishing, any new changeset un-hides the banner and says "The last npm release is 0.13.0" while npm still has 0.12.0. The window is short and is a recorded design decision. The wording, though, claims more than the source knows.
**Fix:** Accept as designed, or word it "The current version is …" so the claim matches its source.

### IN-05: No timeout or buffer bound on the compile child, and `pnpm build`/`pack` capture to the default 1 MB buffer

**File:** `scripts/lib/extract-code-fences.mjs:97-105`, `scripts/lib/pack-sandbox.mjs:68, 79`
**Issue:** `npx tsc` in `compileScratch` has no `timeout`, unlike every child in `pack-sandbox` (600 s). A hang there would hang `pnpm check`. `execFileSync` with `stdio: "pipe"` and no `maxBuffer` fails with `ENOBUFS` once a child's output passes 1 MB, which a `pnpm pack` of a growing `lib/` file listing could eventually do. That would read as "pack FAILED" with a misleading cause.
**Fix:** Pass the same `timeout` to the `tsc` child, and set `maxBuffer: 64 * 1024 * 1024` on the pack and build children, or on all three.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
