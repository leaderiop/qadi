---
phase: QD-131-docs-versus-npm
fixed_at: 2026-12-05T00:00:00Z
review_path: .planning/phases/QD-131-docs-versus-npm/131-REVIEW.md
iteration: 2
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase QD-131: Code Review Fix Report

**Fixed at:** 2026-12-05
**Source review:** .planning/phases/QD-131-docs-versus-npm/131-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 2 (Info findings IN-01 to IN-09 are out of scope for `critical_warning`)
- Fixed: 2
- Skipped: 0

Edits and commits were made in the main checkout of the `website` worktree (no extra worktree).

## Fixed Issues

### WR-01: The "unreleased package has no built page" branch is not pinned by its planted case

**Files modified:** `scripts/lib/website-claims.mjs`
**Commit:** 04f07c54
**Status:** fixed: requires human verification (a self-check fixture is logic)
**Applied fix:** The planted case now passes `unreleasedDirs: ["new", "gone"]`. `new` is owed and noticed on the normal site, so the only problem left is `gone` having no built page, and the case can only pass through the final `for (const dir of facts.unreleasedDirs)` loop.
**Evidence:** I deleted that loop from `checkClaims` temporarily. `runClaimsSelfCheck()` then returned `["an unreleased package with no built page"]` (it returned `[]` before this fix, per the review). I restored the file from a backup and `runClaimsSelfCheck()` returned `[]` again. `node scripts/check-website-claims.mjs` passes (46 pages, 94 literals agree) and `oxlint` is clean. The restored file differs from HEAD~1 by that one line only.

### WR-02: The Definition-of-Done prose for steps 25 and 31 does not say what the gates now do

**Files modified:** `spec/process/definitions-of-done.md`
**Commit:** ec97a63b
**Applied fix:** Row 31 and the step 31 paragraph now state the presence rules: every `/docs/` page carries the banner exactly when changesets are pending, the "not on npm yet" notice stands on the pages of the unreleased packages and on no other page, and every unreleased package has a built page. The paragraph's closing line reads "the banner's figures and the presence rules joined in CCR-QD-542". The step 25 paragraph states that the sandbox is wiped only if it is a direct, sandbox-named child of the repository (`.<words>-examples` or `.<words>-sandbox`), guarded by a planted self-check run against a root that does not exist. The Revision went 1.32 to 1.33 through `node scripts/spec-revise.mjs`, with one history line citing CCR-QD-542 (no new CCR reserved, no earlier line rewritten).
**Verification:** `node scripts/spec-revise.mjs --check` passes, `node scripts/check-dod-table.mjs` passes (31 steps match `pnpm check`, 237 references resolve), and `bash spec/scripts/verify-traceability.sh --strict` exits 0.

## History

### Iteration 1 (carried forward; commits unchanged)

- **WR-01 (iteration 1): nothing fails when the banner or the unreleased notice disappears.** Fixed in c5d08700 (`scripts/lib/website-claims.mjs`, `scripts/check-website-claims.mjs`): presence rules over every `/docs/**` page, with `unreleasedDirs` derived from `facts.packages` and six planted cases (self-check 56 to 62). Marked requires human verification. Iteration 2's review found one branch of it unpinned, fixed above.
- **WR-02 (iteration 1): the banner link was distinguished by colour alone.** Fixed in e0f99698 (`apps/website/src/styles/starlight.css`): `.sl-banner a` is underlined and `.sl-banner a code` inherits the link colour. Confirmed fixed by the iteration 2 review against the built CSS.
- **WR-03 (iteration 1): the sandbox-deletion guard was untested and admitted `<root>/packages`.** Fixed in c83a57bf (`scripts/lib/pack-sandbox.mjs`, `scripts/check-website-doc-examples.mjs`): `sandboxRefusal` admits only a direct, sandbox-named child of the root, with a 12-case planted self-check. Marked requires human verification. Confirmed fixed by the iteration 2 review with 18 probed paths.

## Verification

Run in the main checkout (the `website` worktree): `node scripts/check-website-claims.mjs`, `node scripts/check-dod-table.mjs`, `node scripts/spec-revise.mjs --check` and `bash spec/scripts/verify-traceability.sh --strict` pass; `pnpm exec oxlint scripts/lib/website-claims.mjs` is clean. `pnpm check`, `pnpm check:pr`, `pnpm mutation`, `pnpm build` and `check-website-doc-examples.mjs` were not run, as instructed. No site rebuild was needed.

---

_Fixed: 2026-12-05_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
