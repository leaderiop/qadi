---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
plan: 09
subsystem: docs
tags: [website, changeset, decision-cache, snapshot-key]
requires:
  - phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
    provides: "plans 05, 07, 08: the snapshot key in code, the widened encoder with the accepted cost, the spec chain"
provides:
  - "one prose paragraph in the website's Decision cache section (no new fence)"
  - ".changeset/core-decision-cache-snapshot-key.md, an @qadi/core patch"
  - ".changeset/react-subject-equivalence-doc.md, an @qadi/react patch"
affects: [102-10, 102-11]
tech-stack:
  added: []
  patterns: []
key-files:
  created:
    - .changeset/core-decision-cache-snapshot-key.md
    - .changeset/react-subject-equivalence-doc.md
  modified:
    - apps/website/src/content/docs/docs/packages/core/advanced.md
key-decisions:
  - "the website and the changeset state the accepted cost as plain behaviour: each lookup reads the whole subject and resource, so a hit on a large one costs more than before"
  - "the changeset front matter is followed directly by the body (no blank line), because the plan's verify regex requires a non-space after the closing fence; changeset status reads both"
requirements-completed: [CKEY-05, AX-07, AX-08]
phase_base: 2a13f6b00c58a7a3fa5304130cc64dc171240b37
plan_head_before: c2699f0486cdb9a09d37041fd2e326ba899b9301
plan_head_after: 7fba5a4035917bcb3e933e63113c736594859c7e
commits: 2
status: complete
actuals:
  tokens: 2500
  tasks: 2
  commits: 2
duration: 8min
completed: 2026-11-28
---

# Phase 102 Plan 09: Website paragraph and changesets Summary

**The website and two patch changesets tell hosts that in-place changes now miss, class instances run uncached and report `miss`, colliding keys no longer slow a lookup, and each lookup reads the whole question.**

## Accomplishments

- Task 1 (`0ec93247`): one paragraph after the Decision cache example. It names the snapshot taken at lookup, that changing an object during its evaluation is out of contract, that class instances, functions, cycles and oversized questions run uncached and report `miss`, and the per-lookup read cost. No fence added; no Node built-in or global named.
- Task 2 (`7fba5a40`): `"@qadi/core": patch` and `"@qadi/react": patch`, each the only package in its file. Nothing was versioned, published or pushed.

## Verification

- `pnpm spec:website-examples`: 83 blocks compile. `pnpm website`: 45 pages built.
- Front-matter check printed `fm-ok`; the id scan over the changesets and the page printed 0; the section holds one `out of contract` and the same fence count as the base.
- `changeset status --verbose` lists both new files; `pnpm spec:api` passes (945 exports); no diff to `spec/overview.md` or either package index since the phase base.

## Deviations from Plan

None in behaviour. The front matter carries no blank line before the body (the existing changesets do), so the plan's verify regex passes; `changeset status` reads both forms.

## Known Stubs

None.

## Self-Check: PASSED

Both changeset files and the edited website page exist; commits `0ec93247` and `7fba5a40` are on the branch.
