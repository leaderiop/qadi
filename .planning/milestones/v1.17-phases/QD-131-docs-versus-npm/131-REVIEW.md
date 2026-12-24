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
  warning: 0
  info: 9
  total: 9
status: issues_found
---

# Phase QD-131: Code Review Report (iteration 3 of 3, final)

**Reviewed:** 2026-12-05
**Depth:** standard
**Files Reviewed:** 16
**Status:** issues_found (Info only)

## Summary

Iteration 2's two warnings are fixed, and I found no regression from either fix.

**WR-01 (planted case for the "unreleased package with no built page" branch): fixed.** The case now passes `unreleasedDirs: ["new", "gone"]` (`website-claims.mjs:473`), so `new` is owed and noticed on the normal site and only `gone` is left to fail. I replaced the final `for (const dir of facts.unreleasedDirs)` loop with an empty one. The gate then failed with `planted case "an unreleased package with no built page" was not judged as planted (62 cases)`. I restored the file from a backup, and `git status` shows `scripts/`, `apps/`, `spec/` and `packages/` clean. `node scripts/check-website-claims.mjs` passes (46 pages, 94 literals agree, 62 self-check cases).

**WR-02 (Definition-of-Done prose): fixed.**
- Row 31 and the step 31 paragraph now state the presence rules: banner exactly when changesets are pending, notice on the unreleased packages' pages and no other, every unreleased package has a built page.
- The step 25 paragraph states the sandbox guard. It matches the code: `SANDBOX_NAME` is `.<words>-examples` or `.<words>-sandbox`, a direct child of the root. The self-check runs at `check-website-doc-examples.mjs:138`, before the pack, against a planted root that does not exist.
- Revision 1.33 is in the table, and its history line cites CCR-QD-542 and rewrites no earlier line.
- `node scripts/spec-revise.mjs --check`, `node scripts/check-dod-table.mjs` (31 steps, 237 references) and `node scripts/check-website-links.mjs` all pass.
- I started `verify-traceability.sh --strict` but did not wait for it. The fixer reported exit 0, and the commit touched only the process document.

Weighted as asked:
- **A gate passing while what it guards is false:** none found. Every presence branch (banner required, banner refused at 0 pending, notice required, notice refused, unreleased package with no page) is now pinned by a planted case that fails when the branch is removed.
- **Destructive behaviour:** `rmSync(recursive)` on the sandbox goes only through `sandboxRefusal`, which is planted-tested. The only other unguarded recursive delete is IN-09, and its callers pass constants.
- **Wrong failures on legitimate input:** none found.

I carried forward the nine Info findings. All still apply, and none blocks a merge.

## Info

### IN-01: Dead `packed.reused` branch

**File:** `scripts/check-website-doc-examples.mjs:150-153`
**Issue:** `packSandbox` never returns `reused`, because the HEAD cache was decided against. The first arm of the ternary is unreachable and implies a cache exists.
**Fix:** Keep the single `packed ... into` message.

### IN-02: An optional or peer dependency absent from the repo root fails the gate

**File:** `scripts/lib/pack-sandbox.mjs:125-138`
**Issue:** `link()` reports a problem for every `dependencies`, `peerDependencies` and `optionalDependencies` entry that is not installed at `<root>/node_modules`. A genuinely optional peer the repo does not install would turn the gate red although no fence imports it. All are installed today.
**Fix:** Skip entries where `peerDependenciesMeta[dep]?.optional` is true, or document the strictness as deliberate in the header.

### IN-03: The planted-name probe depends on formatting

**File:** `scripts/check-website-doc-examples.mjs:164-195`
**Issue:** `makeQadiAtoms` must be on a one-line `export {` in `packages/react/src/index.ts` and on exactly one line of the packed entry `.d.ts`. A reformat fails the gate loudly, with no false pass, but for a formatting reason. The planted copy also loses every sibling export on that line, not only the one name.
**Fix:** Optional. Pick the name by extraction from the packed entry, not a constant.

### IN-04: The banner states "last npm release" from `package.json`, not from npm

**File:** `scripts/lib/website-facts.mjs` (`formatDocsBanner`)
**Issue:** `version` is the changesets fixed-group version. Between the version-packages merge and the finished publish, the banner says "The last npm release is X" while npm still has the previous one. The window is short and the decision is recorded, but the wording claims more than the source knows.
**Fix:** Accept as designed, or word it "The current version is ...".

### IN-05: No timeout or buffer bound on the compile child, and default 1 MB buffers on pack and build

**File:** `scripts/lib/extract-code-fences.mjs:116-120`, `scripts/lib/pack-sandbox.mjs:87, 98`
**Issue:** `npx tsc` in `compileScratch` has no `timeout`, unlike the pack children (600 s). `execFileSync` with `stdio: "pipe"` and no `maxBuffer` throws `ENOBUFS` past 1 MB, which would read as "pack FAILED" with a misleading cause.
**Fix:** Pass the same `timeout` to the `tsc` child and set `maxBuffer: 64 * 1024 * 1024` on all three.

### IN-06: The presence regexes check the sentence frame, not the figures in it

**File:** `scripts/lib/website-claims.mjs:160-161`
**Issue:** `DOCS_BANNER` matches `These docs track main. The last npm release is ` and stops there. A banner reading "The last npm release is undefined; NaN pending changes will ship" would satisfy presence and match no fact family, so nothing would read a figure. `readFacts` throws first on a missing version today, so this is latent. The same sentences are also typed three times (`formatDocsBanner`, `PageTitle.astro`, these regexes), so rewording any one fails the gate with "banner missing", not "text changed".
**Fix:** Extend `DOCS_BANNER` to require `0\.\d+\.\d+; \d+ pending changes?` after the frame, with a planted case that drops the figures.

### IN-07: `CLAIM_FLOOR` comment is stale and the floor is far below the real scan

**File:** `scripts/check-website-claims.mjs:50-53`
**Issue:** The comment says the first real run read 12 literals. The scan now reads 94, mostly from the banner on 41 pages. A scan that lost 85 literals would still pass the floor of 6. Presence now covers the banner, so the floor matters less, but the number and its comment no longer describe the site.
**Fix:** Update the comment and raise the floor, or derive it from the docs page count (about two literals per docs page).

### IN-08: A regressed sandbox guard fails with an `ENOENT` stack, not the labelled self-check message

**File:** `scripts/lib/pack-sandbox.mjs:179-184`
**Issue:** If `sandboxRefusal` ever admits a planted refused path, `packSandbox` proceeds to read `/qadi-planted-root/packages` and throws. The gate still fails and deletes nothing, but `[sandbox-self-check] planted case "..." was not judged as planted` is unreachable for refused cases.
**Fix:** Wrap the `packSandbox` call in `try`/`catch` inside `runPackSandboxSelfCheck` and treat a throw as "not refused".

### IN-09: `compileScratch` documents "removes nothing" but removes `outDir` unguarded

**File:** `scripts/lib/extract-code-fences.mjs:76-78, 86`
**Issue:** The doc comment says "It prints nothing, exits nothing and removes nothing", and the same paragraph says `outDir` is emptied first. The code runs `rmSync(outDir, { recursive: true, force: true })` on whatever the caller passes. Callers pass constants (`.doc-examples`, `.website-doc-examples/examples`), but this is the same kind of recursive delete the sandbox guard covers in `pack-sandbox.mjs`, with no guard or planted case here.
**Fix:** Correct the comment to "removes only `outDir`". Optionally apply `sandboxRefusal`-style containment before the `rmSync`.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
