---
phase: QD-114-the-resource-scoped-read-gathered-into-scopedleaf
reviewed: 2026-12-02T22:30:00Z
depth: standard
files_reviewed: 7
files_reviewed_list:
  - spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md
  - spec/decisions/203-the-remaining-per-port-facts-live-on-the-port-description.md
  - spec/decisions/211-one-leaf-read-keyed-by-leaf-tag.md
  - spec/decisions/189-remedies-asks-core-whether-a-fixture-row-meets-a-signature-or-acted-leaf.md
  - spec/decisions/index.yaml
  - spec/traceability.md
  - spec/README.md
findings:
  critical: 0
  warning: 1
  info: 0
  total: 1
  necessity: 0
status: issues_found
---

# Phase 114: Code Review Report (iteration 2)

**Reviewed:** 2026-12-02T22:30:00Z
**Depth:** standard
**Files Reviewed:** 7
**Status:** issues_found

## Summary

The three iteration-1 fixes (commit `65fc16f6`) hold against the code and the cited ADR:

- `requireResourceId` spans `ScopedLeaf.ts:94-117` (two overload signatures at 94-105, implementation 106-117, closing brace on 117). ADR-QD-227 line 60 is correct.
- Alternative (ii)'s ADR-QD-167 sentence is accurate. `167-*.md:67-68` rejects "A sibling module ... a second file would split one leaf's facts across two", which is a different module from the one ADR-QD-227 (ii) proposes, rejected for a similar reason.
- The traceability row's forecast wording ("only a few span lines plus, at most, a short shared step order in each judgement") matches ADR-QD-227's forecast paragraph (about four span lines, a one-line guard body, about six lines per judgement) and states no total.
- The bumps agree: ADR-QD-227 is at 1.1 with a Change History entry, and traceability is at 1.398 with an entry.
- No phase numbers appear in the new change-history wording.
- No file under `packages/` differs from `fb978bbf`.

One defect was introduced by the fix: it bumped ADR-QD-227 to 1.1 without updating the one other document that names that revision.

## Warnings

### WR-01: CCR-QD-507 row in `spec/README.md` names ADR-QD-227 at Rev 1.0, but the ADR is now at 1.1

**File:** `spec/README.md:446` (the CCR-QD-507 row; document header Revision 1.500 at line 8)
**Issue:** The row reads "`spec/decisions/227-the-resource-scoped-read-stays-where-it-is.md` Rev 1.0". Commit `65fc16f6` moved the ADR to Rev 1.1 (`227-*.md:8` and `:13`) and touched only the ADR and `traceability.md`, so the master index now names a revision that no longer exists as the current one. This repo already treats the row's revision as a gated claim. `spec/README.md` history entries 1.498, 1.494, 1.493, 1.492 and 1.483 each exist to make a CCR row name the ADR's current revision, for example the CCR-QD-506 row naming ADR-QD-226 "at its current revision, 1.5". A reader following the row to the ADR finds a different revision from the one the master index says is the record. AGENTS.md §11 and §15 say the spec is normative and the documents must not drift.
**Fix:** In the CCR-QD-507 row, change "Rev 1.0 (ADR-QD-227 accepted" to "Rev 1.1 (ADR-QD-227 accepted". Optionally also add "Corrects the requireResourceId line range and ADR-QD-167 sentence in ADR-QD-227" to the row, and bump `spec/README.md` to Revision 1.501 with this history entry:

```
1.501 (2026-12-02): CCR-QD-507 row names ADR-QD-227 at its current revision, 1.1
```

---

_Reviewed: 2026-12-02T22:30:00Z_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
