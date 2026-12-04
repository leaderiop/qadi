---
phase: QD-116-core
fixed_at: 2026-12-03T00:00:00Z
review_path: /Users/mohammadalmechkor/Projects/Perso/qadi/.planning/phases/QD-116-core/116-REVIEW.md
iteration: 2
findings_in_scope: 0
fixed: 0
skipped: 0
status: none_in_scope
---

# Phase QD-116: Code Review Fix Report

**Fixed at:** 2026-12-03
**Source review:** /Users/mohammadalmechkor/Projects/Perso/qadi/.planning/phases/QD-116-core/116-REVIEW.md
**Iteration:** 2

**Summary:**
- Findings in scope: 0
- Fixed: 0
- Skipped: 0

No Critical or Warning finding is in the iteration 2 review (`critical: 0`, `warning: 0`), so no finding was in scope. No code was changed and no commit was made. The out-of-scope findings remain in REVIEW.md.

## Prior iteration

Iteration 1 fixed WR-01, WR-02, WR-03 and WR-04. Commits:

- WR-01: `a9b19aa9` (refuse a non-SHA-256 `Mac.Key` in `subjectKeyOf`)
- WR-04: `d8d29894` (key a subject under the request-key bound)
- WR-02: `7caec5c8` (type a keyed `answerDecisions` call as keyed whatever built its options) and `3feabf82` (let the implementation signature admit an undefined key)
- WR-03: `0191454f` (bound the resource wire walk and refuse an oversized array before allocating it)

The iteration 2 review re-verified all four against HEAD and found them closed.

## Out-of-scope findings (Info, not fixed under `critical_warning`)

- IN-01: `DecisionOutcome.ts` module comment says "Three rules" and lists four
- IN-02: `ResourceWire`'s depth bound is not the bound the request's decode applies to a resource
- IN-03: `decodeDecisionsAnswer` accepts a `subjectKey` on a reply row, though remote answers are specified as keyless
- IN-04: A misconfigured keyed deployment is reported as `SubjectMismatch` with a log line that no longer names the cause

## Verification environment

No gates were run: nothing was edited, and no worktree was created.

---

_Fixed: 2026-12-03_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 2_
