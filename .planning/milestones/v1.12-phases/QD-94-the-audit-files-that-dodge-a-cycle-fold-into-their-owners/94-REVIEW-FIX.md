---
phase: 94
fixed_at: 2026-11-27T00:00:00Z
review_path: .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-REVIEW.md
iteration: 3
findings_in_scope: 2
fixed: 2
skipped: 0
status: all_fixed
---

# Phase 94: Code Review Fix Report

**Fixed at:** 2026-11-27
**Source review:** .planning/phases/QD-94-the-audit-files-that-dodge-a-cycle-fold-into-their-owners/94-REVIEW.md
**Iteration:** 3

**Summary:**
- Findings in scope: 2 (0 critical, 0 warning, 2 info; `fix_scope: all`)
- Fixed: 2
- Skipped: 0

Verification ran in the main checkout (`workflow.use_worktrees=false`, no worktree), on branch `arch-wave-17`, HEAD `6e9e49b3`.

## Fixed Issues

### IN-01: the scan reads the text of a string equal to `codecMade` or `isCodecMade`, but its header and AGENTS.md say the text of a string is not read

**Files modified:** `scripts/lib/audit-row-record-scan.mjs`, `scripts/check-house-style.mjs`, `AGENTS.md`, `spec/decisions/207-the-audit-files-that-dodge-a-cycle-fold-into-their-owners.md`, `spec/invariants.md`, `.planning/phases/QD-94-.../94-check.mjs`
**Commits:**
- `36f7797a` fix(94): state what the audit row record scan reads of a string and of an import
- `050b5ce5` docs(94): word the decision and the invariants as the audit row record scan reads a string and an import

**Decision (autonomous):** the prose was brought to the code, not the code to the prose. Both over-counts are in the safe direction and the scan's behaviour is already seen refusing; narrowing the code would have changed a reviewed, evidenced shape for no protection gained. No code changed (comments and prose only), so there is nothing new to see refused or accepted and no `## Review fix 3` block was added to `94-RED-EVIDENCE.md`.

**Applied fix:** The scan's header, the house-style script's comment, AGENTS.md section 6, ADR-QD-207's "What enforces it" bullet, and INV-QD-433/INV-QD-434's Enforcement now say exactly what the scan does: comments are not read, and no string is read except one whose whole text is `codecMade` or `isCodecMade` (counted wherever it stands, not only as an element-access argument, so a message that is exactly either name moves a count); a namespace import, `export *` or dynamic `import()` is counted when it reaches the row's module or when its specifier is not a string literal, since that could be the row's module. The phase check gained the amend subject `AMEND_WORDING_SUBJECT` (one commit per subject, house-style script and AGENTS.md) and two `STRAY_EXPLAINED` entries. Spec edits were made in place; `spec-revise.mjs --check` is clean, no bump.

### IN-02: `typescript-server-child.mjs`'s header still says two gates use it

**Files modified:** `scripts/lib/typescript-server-child.mjs`, `.planning/phases/QD-94-.../94-check.mjs`
**Commit:** `6e9e49b3` docs(94): say in the header of the TypeScript server helper that every reader of source shares it
**Applied fix:** The header now says the helper is shared by every script that reads source through `typescript/unstable/sync` (the gates and tools that start `scripts/lib/*-scan.mjs` and `probe-guard-parse.mjs` children), with no per-gate list to go stale. Its real users are `check-house-style.mjs` (three children), `check-package-install.mjs`, and `surface-diff.mjs`. The commit was amended once, by me, to carry its own `STRAY_EXPLAINED` entry after `stray` named it.

## Verification (main checkout, HEAD `6e9e49b3`)

All green: `94-check.mjs close` (53 checks, run alone), `94-check.mjs --self-test` (596 passed), `94-earlier-checks.mjs` (82 runs, all match their rows), `check-house-style.mjs` (651 files clean), `spec-revise.mjs --check`, `pnpm spec:verify:strict` (21 pass), `pnpm spec:gates`, `pnpm spec:examples` (122 blocks), `check-dod-table.mjs`, `check-api-surface.mjs` (943 exports), `vitest --project audit` (37 files, 751 tests), `94-check.mjs scratch-clean --check`.

Not run: `pnpm check:pr` and Stryker, as briefed.

---

_Fixed: 2026-11-27_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 3_
