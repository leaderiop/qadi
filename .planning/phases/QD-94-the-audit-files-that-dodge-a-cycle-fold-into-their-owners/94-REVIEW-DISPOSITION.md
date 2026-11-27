---
phase: 94
review: 94-REVIEW.md
findings:
  - id: WR-01
    iteration: 1
    severity: warning
    disposition: fixed
    title: "isCodecMade's single-caller rule and the INV-QD-433/434 counts were held only by a phase script"
  - id: WR-02
    iteration: 1
    severity: warning
    disposition: fixed
    title: "encodeAuditEntry's span name was unpinned, so the surviving static mutant was a real test gap"
  - id: WR-03
    iteration: 1
    severity: warning
    disposition: fixed
    title: "The evidence judge's passed-line scan was not fence-aware"
  - id: WR-04
    iteration: 1
    severity: warning
    disposition: fixed
    title: "The stray-commit rules left the judges' own source editable by any commit without a plan subject"
  - id: IN-01
    iteration: 1
    severity: info
    disposition: fixed
    title: "AuditWriteOutcome.ts's header did not mention what was folded in"
  - id: IN-02
    iteration: 1
    severity: info
    disposition: fixed
    title: "The one-copy limit of codecMade was documented and had no test"
  - id: IN-03
    iteration: 1
    severity: info
    disposition: fixed
    title: "UnwrittenRow.test.ts carried decision ids in its titles"
  - id: IN-04
    iteration: 1
    severity: info
    disposition: fixed
    title: "ForeignRows.test.ts's new block did not assert a good row stays admissible after a refusal"
  - id: IN-01
    iteration: 2
    severity: info
    disposition: fixed
    title: "The new rule's per-line token match had blind spots"
  - id: IN-02
    iteration: 2
    severity: info
    disposition: fixed
    title: "A renamed budgeted file ended the house-style run in an uncaught ENOENT"
  - id: IN-03
    iteration: 2
    severity: info
    disposition: skipped
    title: "Every review-fix commit needs a phase-checker edit and a STRAY_EXPLAINED entry"
  - id: IN-01
    iteration: 3
    severity: info
    disposition: fixed
    title: "The scan's prose said the text of a string is not read"
  - id: IN-02
    iteration: 3
    severity: info
    disposition: fixed
    title: "typescript-server-child.mjs's header said two gates use it"
open: 0
---

# Phase 94 — Review disposition

Three review passes under `--fix --all --auto`, the loop's cap. Iteration 1 found 0 critical, 4 warning, 4 info;
iteration 2 found 0/0/3; iteration 3 found 0/0/2, both wording. The earlier passes are kept as `94-REVIEW.iter2.md`
and `94-REVIEW.iter3.md` (and their `REVIEW-FIX` twins) until cleanup. The loop reached its cap with the last
findings fixed, so there is no fourth, clean pass; the regression gate and the verifier follow. All decided
autonomously 2026-11-27 under the owner's rule (the most complete and clean fix, not the simplest), so `--all` put the
info findings in scope.

| Iter | Finding | Severity | Disposition | Source |
|------|---------|----------|-------------|--------|
| 1 | WR-01 | warning | fixed | `35136fa7`: a standing house-style rule, `AUDIT_ROW_RECORD_BUDGET` (`[audit-row-record]`, `-calls`, `-names`, `-table`), with its AGENTS.md §6 table, checked in both directions; `300f01b4` reconciles the earlier ledger; `7be4dd22` repoints ADR-QD-207, INV-QD-433/434, the traceability rows and the README row at it; `b21a56d9`/`9f0ebeae` record it refusing eight planted violations. |
| 1 | WR-02 | warning | fixed | `027b5d31`: `AuditEntry.test.ts` pins the span name `qadi.audit.encodeAuditEntry`. |
| 1 | WR-03 | warning | fixed | `f10e13ae`: the evidence judge reads a passing run only from a real result line outside fences. |
| 1 | WR-04 | warning | fixed | `6c3bd6fd`: every commit touching a row's path is held to its explanation; `8834ec0a` records a commit's madge verdict from a clone of its own sha. |
| 1 | IN-01 | info | fixed | `3ecfced8`: the module header names the unwritten row. |
| 1 | IN-02 | info | fixed | `4cfa172f`: a second loaded copy (`vi.resetModules()`, distinct `encodeAuditEntry` asserted) refuses the first copy's rows. |
| 1 | IN-03 | info | fixed | `72a0bbbc`: titles renamed; `94-ROWS.md` fates `renamed`. |
| 1 | IN-04 | info | fixed | `ec39a859`: a good row is admitted after a refusal. |
| 2 | IN-01 | info | fixed | `631c252a`: `scripts/lib/audit-row-record-scan.mjs` reads the syntax tree (predicates however wrapped or aliased, every weak registry, namespace/`export *`/dynamic import of the row's module, element access); `ea693723` replaces its `switch` with a reader table; `4e098329` states it in the decision and invariants; `610619de` records six newly refused shapes. A non-weak `Set`/`Map` registry is left to review, and AGENTS.md says so. |
| 2 | IN-02 | info | fixed | `e9427858`: a missing budgeted file is a reported `[audit-row-record-names]` failure and later rules still run. |
| 2 | IN-03 | info | skipped | By design: WR-04 binds every commit to an explanation; a subject-prefix or trailer allowance would let a commit editing the judges claim it. The iteration-3 review confirmed the reason holds. |
| 3 | IN-01 | info | fixed | `36f7797a`, `050b5ce5`: the scan header, AGENTS.md §6, ADR-QD-207 and INV-QD-433/434 say exactly what is read of a string and an import (both over-count in the safe direction); prose only. |
| 3 | IN-02 | info | fixed | `6e9e49b3`: the helper's header says every source reader shares it. |

Spec edits in the fix rounds were made in place within this phase's unreleased revisions (CCR-QD-486); `spec-revise.mjs
--check` stays clean. At HEAD `6e9e49b3` the fixer reports `94-check.mjs close` (53), `--self-test` (596),
`94-earlier-checks.mjs` (82 runs), `check-house-style.mjs` (651 files), the spec gates, gate 13 (943) and the audit
project (751 tests) green. Stryker was not re-run on the review's new tests; `pnpm check:pr` is the regression gate.
