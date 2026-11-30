---
phase: QD-97-the-signature-answer-goes-into-the-one-verdict-row
fixed_at: 2026-11-28T17:30:00Z
review_path: .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-REVIEW.md
iteration: 3
findings_in_scope: 3
fixed: 1
skipped: 2
status: partial
---

# Phase QD-97: Code Review Fix Report (iteration 3)

**Fixed at:** 2026-11-28T17:30:00Z
**Source review:** .planning/phases/QD-97-the-signature-answer-goes-into-the-one-verdict-row/97-REVIEW.md
**Iteration:** 3

**Summary:**
- Findings in scope: 3
- Fixed: 1
- Skipped: 2

Verification ran in the main checkout (`workflow.use_worktrees` is false), so the numbers are reproducible from the tree.

## Fixed Issues

### IN-03: The syntax-tree reading does not list a `/// <reference path>` directive

**Files modified:** `scripts/lib/signature-leaf-scan.mjs`, `scripts/check-house-style.mjs`, `spec/decisions/210-the-signature-answer-goes-into-the-one-verdict-row.md`, `spec/invariants.md`, `spec/traceability.md`
**Commit:** 9e7b607c
**Applied fix:** The scan now lists every triple-slash `reference path` and `reference types` directive (read from the source file's `referencedFiles` and `typeReferenceDirectives`) as the forms `reference-path` and `reference-types`. `signatureLeafMayHold` allows only a named `import type`, so the check refuses each, with no allowed form. A `reference lib` names a built-in library and reaches no module, so it stays unlisted, and the scan's header says so. The scan's header now states that it lists directives. The self-test gained three plants: a `reference path` to `./PortAccess.ts` and a `reference types`, both refused, and a `reference lib`, allowed. ADR-QD-210's rule section, INV-QD-440's Source and its traceability row name the directive forms, edited in place with no revision bump.
**Seen failing:** With the three plants added and the scan unchanged, `node scripts/check-house-style.mjs` failed twice with `[signature-row-leaf-self-test] the syntax-tree reading did not refuse a planted ...` for the path and the types plant. After the scan change it passed. The failing run used the in-tree edit rather than a scratch clone, and nothing outside the tree was written.
**Gates run:** `net-held`, `base-pins-held`, `rows --close`, `shape`, `rule`, `unchanged`, `scan-forbidden`, `scan-ids` and `records --close` exit 0. So do `node scripts/check-house-style.mjs` and `node scripts/run-tstyche.mjs`. `pnpm spec:verify:strict` passed 21/21. `pnpm spec:api` reports 946 exports and `pnpm spec:examples` compiled 122 blocks. `git diff --numstat` of `scripts/check-house-style.mjs` against phase_base shows 243 added and 0 deleted. The core vitest project was started, but I did not read its result: its output tail showed only worker-isolation notes. No source or test file changed, so it was not a required gate.

## Skipped Issues

### IN-01: `LeafRowAgreement.test.ts` header misdescribes its own readers

**File:** `packages/core/test/LeafRowAgreement.test.ts:5-10`
**Reason:** The file is locked by `base-pins-held`: its titles, expected tables and everything but its imports and four adapter bodies, its header comment included, stay as its birth commit made them. The orchestrator decided to skip.
**Original issue:** The header says `LEAF_VERDICTS` is how a reader turns the answer into an outcome and counts four adapters plus a span reader, but the readers call `signatureOutcomeOf` and `ACTED_ROWS` directly and there are two span readers.

### IN-02: The `signature-row-leaf` sentence sits inside the "not importable" paragraph in AGENTS.md section 9

**File:** `AGENTS.md:809`
**Reason:** Giving the sentence its own paragraph needs a blank line or a wrap, which adds a second line to `AGENTS.md`. The `GROWN` judge holds the file to exactly one added line against phase_base. The orchestrator decided to skip.
**Original issue:** The sentence is appended without a blank line to the paragraph about the `exports` map, and it is one long line next to hand-wrapped prose.

---

_Fixed: 2026-11-28T17:30:00Z_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 3_
