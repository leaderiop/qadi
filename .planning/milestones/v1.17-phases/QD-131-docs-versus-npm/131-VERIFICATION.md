---
phase: QD-131-docs-versus-npm
verified: 2026-12-05T18:30:00Z
status: passed
score: 4/4 roadmap success criteria verified (SC2: package-page half; upgrade-notes half deferred to Phase 136 by D-10)
covered_files:
  - ".planning/phases/QD-131-docs-versus-npm/131-01-PLAN.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-01-SUMMARY.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-02-PLAN.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-02-SUMMARY.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-03-PLAN.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-03-SUMMARY.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-04-PLAN.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-04-SUMMARY.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-05-PLAN.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-05-SUMMARY.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-06-PLAN.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-06-SUMMARY.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-07-PLAN.md"
  - ".planning/phases/QD-131-docs-versus-npm/131-07-SUMMARY.md"
  - "apps/website/astro.config.mjs"
  - "apps/website/src/components/PageTitle.astro"
  - "apps/website/src/content/docs/docs/packages/effect-ui.md"
  - "apps/website/src/route-middleware.ts"
  - "apps/website/src/styles/starlight.css"
  - "packages/effect-ui/src/Recheck.ts"
  - "packages/effect-ui/src/index.ts"
  - "scripts/check-website-claims.mjs"
  - "scripts/check-website-doc-examples.mjs"
  - "scripts/lib/extract-code-fences.mjs"
  - "scripts/lib/pack-sandbox.mjs"
  - "scripts/lib/website-claims.mjs"
  - "scripts/lib/website-facts.mjs"
  - "spec/overview.md"
  - "spec/process/definitions-of-done.md"
covered_digest: "v4:sha256:94e08cc03e7619013b523b55369981c8aa7bf7bd9b47754a29cccc2b6f273baf"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "The unreleased upgrade notes (docs/reference/upgrading.md, v1.16-owned) carry an unreleased notice and no copy-paste install line that would 404"
    addressed_in: "Phase 136"
    evidence: "131-CONTEXT D-10 and the REQUIREMENTS.md traceability row (`NPMD-02 | Phase 131 (package pages), Phase 136 (upgrade notes, install-line rule)`) plus its cross-phase note; Phase 136 SC4 covers 'an unversioned Upgrading page split per version with unreleased versions marked'. upgrading.md:1925 still holds `pnpm add @qadi/effect-ui @qadi/core effect`, as recorded."
human_verification: []
---

# Phase 131: Docs versus npm Verification Report

**Phase Goal:** A reader of the docs can tell what npm ships from what `main` does, and every compiled doc example is checked against what a consumer would install from the packed tarballs, not against the source tree.
**Verified:** 2026-12-05
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Every docs page shows a "docs track main" banner (last npm release, pending changeset count), gone at zero, no registry call (NPMD-01) | VERIFIED | Real `apps/website/dist`: all 41 `dist/docs/**/index.html` carry exactly one `class="sl-banner"` ("These docs track `main`. The last npm release is `0.12.0`; `134` pending changes will ship in the next release."); landing, `/compliance/`, blog, `404.html` carry none. 134 equals `ls .changeset \| grep '\.md$' \| grep -vxc README.md`. Zero-pending branch and malformed-version throw covered by the facts self-check (17 cases, re-run, passes). Built from repo files only (`route-middleware.ts` reads `readFacts`). |
| 2 | Unreleased `@qadi/effect-ui` pages carry an "unreleased" notice and no copy-paste install line (NPMD-02, package-page half) | VERIFIED (upgrade-notes half deferred) | `is not on npm yet` appears in exactly one built page, `/docs/packages/effect-ui/`; `pnpm add`/`npm install` count on that page is 0. Notice is derived from `packages[].released` in `PageTitle.astro`, no frontmatter flag. Upgrade-notes half: see Deferred. |
| 3 | Doc-examples gate compiles every fence against tarballs packed from the commit, fails on a src-only name, passes on current docs (NPMD-03) | VERIFIED | Re-ran `node scripts/check-website-doc-examples.mjs`: packs 10 packages offline, `src-only self-check passed (makeQadiAtoms, TS2724)`, `website-doc-examples: 106 block(s) compile`. `paths: {}` set at both compile sites (lines 206, 226); no `node_modules/@qadi` at the repo root, ten under `.website-doc-examples/node_modules/@qadi`; packed `effect-ui/lib/index.d.ts` names `HydrationMarker` (TS2883 fix of plan 07). |
| 4 | Getting Started compiled once against `@qadi/core@0.12.0`, result recorded (NPMD-04) | VERIFIED | `131-06-SUMMARY.md` records per fence (2 of 2 compile), exact commands, date, TypeScript 7.0.2, compiler options, resolved `effect` 4.2.0 and `@qadi/core` 0.12.0, plus a negative probe (TS2305). One-off, no script or gate added (D-18). |

**Score:** 4/4 truths verified, 0 behavior-unverified.

### Deferred Items

| # | Item | Addressed In | Evidence |
|---|------|--------------|----------|
| 1 | Unreleased upgrade-notes notice, install-line removal in `upgrading.md`, `[unpublished-install]` claims rule | Phase 136 | D-10; REQUIREMENTS.md traceability row and cross-phase note; NPMD-02 stays unchecked. `upgrading.md` is v1.16-owned and untouched here. |

### Specific Backstops

| # | Backstop | Result |
|---|----------|--------|
| 1 | Banner on every `/docs/**` page, notice only on effect-ui, removal fails the claims gate | PASS. Real-dist counts above. In-memory probe against real dist pages through `checkClaims`: banner HTML removed from `/docs/concepts/roles/` yields `[docs-banner] ... the banner is missing (134 pending)`; effect-ui notice text removed yields `[unreleased-notice] ... lacks its notice`; notice added to `/docs/packages/core/` yields `[unreleased-notice] ... stands on a page of no unreleased package`; baseline 0 problems. Claims self-check is 56 cases per the gate; run prints `46 page(s) scanned, 94 fact literal(s) agree`. |
| 2 | Step 25 resolves `@qadi/*` only from tarballs; src-only name fails | PASS. See truth 3; the planted `makeQadiAtoms` copy fails with TS2724 inside the gate itself on every run. |
| 3 | NPMD-02 correctly not complete; package-page half delivered | PASS. REQUIREMENTS.md: NPMD-02 `[ ]`, row `Phase 131 (package pages), Phase 136 (upgrade notes, install-line rule)`, `Pending`. |
| 4 | No v1.16-owned file and no `.changeset/` file changed since `9d044b70b` | PASS. `git diff --name-only 9d044b70b..HEAD` outside `.planning/` lists only website files, `packages/effect-ui/src/{Recheck,index}.ts`, the four scripts and `spec/` files; nothing matches `upgrading`, `devtools`, `check-package-install`, `.changeset`, or `packages/{core,react,http,devtools}`. `packages/effect-ui/src` is not v1.16-touched per CONTEXT line 91. |
| 5 | Mutation leg stated as obtained | `pnpm check:pr` exit 0 (`reports/131-06-check-pr.log`, `run-check: ran 20 of 21 steps; "pnpm mutation" was skipped`) plus a separate `pnpm mutation` run with `--ignorePatterns /.claude` (`reports/131-06-mutation-ignore-claude.log`, last line `MUTATION_EXIT=0 after 2300s`, eight configs at or above the break threshold 80). The full `pnpm check` (`reports/131-06-pnpm-check.log`) ends `exit=1` at the mutation step on Stryker ENOTSUP (`.claude/agents` socket), environmental and the same as Phase 130. This is NOT one green `pnpm check`; it is the Phase 130 owner-accepted evidence form. |

### Required Artifacts and Key Links

| Artifact | Status | Details |
|----------|--------|---------|
| `apps/website/src/route-middleware.ts` registered in `astro.config.mjs` | VERIFIED, WIRED | Output is in every built docs page. |
| `apps/website/src/components/PageTitle.astro` | VERIFIED, WIRED | Notice present on exactly effect-ui. |
| `scripts/lib/pack-sandbox.mjs` | VERIFIED, WIRED | Used by the step 25 gate; its 12-case self-check runs and passes. |
| `scripts/check-website-doc-examples.mjs` | VERIFIED | Re-run green, 106 blocks. |
| `scripts/lib/website-claims.mjs` presence and fact rules | VERIFIED | Probed above. |
| `packages/effect-ui/src/index.ts` type-only exports | VERIFIED | Packed declaration names `HydrationMarker`; barrel diff is one line. |
| DoD table rows 25 and 31 | VERIFIED | `dod-table: 31 step(s) match pnpm check, 237 reference(s) resolve`; `spec-revise --check` clean. |

### Gate Re-runs (this verification)

| Command | Result |
|---------|--------|
| `node scripts/check-website-claims.mjs` | pass, 46 pages, 94 literals |
| `node scripts/check-website-links.mjs` | pass, 3369 links, 915 fragments |
| `node scripts/check-website-doc-examples.mjs` | pass, 106 blocks, src-only self-check passed |
| `node scripts/check-dod-table.mjs` | pass, 31 steps |
| `node scripts/spec-revise.mjs --check` | pass |

### Requirements Coverage

| Requirement | Source plans | Status | Evidence |
|-------------|--------------|--------|----------|
| NPMD-01 | 01, 03, 04, 06 | SATISFIED | Truth 1; REQUIREMENTS `[x]`, `Complete` |
| NPMD-02 | 03 (package-page half) | PARTIAL BY DESIGN | Truth 2; remaining half owned by Phase 136; `[ ]`, `Pending` (correct) |
| NPMD-03 | 02, 05, 06, 07 | SATISFIED | Truth 3; `[x]`, `Complete` |
| NPMD-04 | 06 | SATISFIED | Truth 4; `[x]`, `Complete` |

All four IDs appear in PLAN frontmatter and in REQUIREMENTS.md; no orphaned requirement maps to Phase 131.

### Anti-Patterns

No debt markers or stubs found in the phase's changed files that reach output. Review: WR-01 to WR-03 fixed and re-reviewed (`131-REVIEW-FIX.md`); IN-01 to IN-09 are Info, nine recorded `open` in `131-REVIEW-DISPOSITION.md` (non-blocking).

### Warnings (non-blocking)

- RESOLVED (ROADMAP.md Phase 136 `**Requirements**` now ends `, NPMD-02` with a split note citing D-10). Was: ROADMAP bookkeeping: Phase 136's `Requirements:` line lists LEARN-01..09 and not NPMD-02, and Phase 131's SC2 still names "the unreleased upgrade notes" literally. The split is recorded in REQUIREMENTS.md and CONTEXT D-10 but not in ROADMAP; add NPMD-02 (upgrade-notes half) to Phase 136 when it is planned so the deferred half cannot be lost.
- Mutation and the full gate: see backstop 5. The check:pr run predates the review fixes, the T-131-05 timeout and the effect-ui prose fix; the orchestrator reran step 25, claims, links, website build and dod-table after them, and this verification re-ran the same gates (all green). Mutation covers `packages/*/src`, whose only phase change (plan 07, two lines of type-only export) predates the run.
- Not measured by tool: banner contrast (computed 7.45:1 and 9.72:1), light theme not inspected (131-UI-REVIEW follow-up). Presentation only; 1280px and 320px wrap and focus ring were checked in a real browser.
- `131-06-SUMMARY.md` frontmatter lists `requirements-completed: [NPMD-04]` only, though NPMD-01 and NPMD-03 were later marked on the orchestrator's mutation run (recorded in its deviations section). RESOLVED (now `[NPMD-04, NPMD-01, NPMD-03]`).

## Gaps Summary

None. The phase goal is achieved: a banner on all 41 docs pages and an unreleased notice on the one unreleased package page tell readers what npm ships versus main, both held by the claims gate with planted-failure evidence; every website fence compiles against the ten packed tarballs only, with a self-check that a src-only name fails; Getting Started's gap to npm 0.12.0 is measured once and recorded. NPMD-02's upgrade-notes half is deliberately deferred to Phase 136.

---

_Verified: 2026-12-05_
_Verifier: Claude (gsd-verifier)_
