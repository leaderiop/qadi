---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 07
subsystem: docs
tags: [hydration, seed, website, changeset, react]

requires:
  - phase: QD-103
    provides: "plan 04's rule: a seed is read only by its own subject (ADR-QD-217)"
provides:
  - "one prose paragraph on the website hydration page stating the read half of the subject bound"
  - ".changeset/react-seed-read-only-by-its-own-subject.md, a @qadi/react patch"

affects: [103-09]

ids: ADR-QD-217

actuals:
  tokens: 1000
  tasks: 2
  commits: 2
plan_head_before: 7d895a1c22da0e8deb0a2d852fa953f05190ef2a
plan_head_after: 7ecd8d167a437bcbc0a488a834d2aeb880d6181d
commits: 2

tech-stack:
  added: []
  patterns: []

key-files:
  created:
    - .changeset/react-seed-read-only-by-its-own-subject.md
  modified:
    - apps/website/src/content/docs/docs/packages/react/hydration.md

key-decisions:
  - "The website paragraph links ADR-QD-217 in the form the page's closing paragraph uses for ADR-QD-017."

requirements-completed: [AX-07, AX-08]

duration: 5min
completed: 2026-11-28
status: complete
---

# Phase QD-103 Plan 07: Tell hosts what changed Summary

The website's hydration page and a `@qadi/react` patch changeset now say a seed is read only by its own subject, is spent by another subject or a sign-out, never comes back, and is spent silently.

## What was done

- `hydration.md`: one prose paragraph, no fence, added after the first paragraph of "Bound to one subject, and every drop has a reason". Fence count in that section is unchanged (2); `spent` appears twice there (base 0).
- `.changeset/react-seed-read-only-by-its-own-subject.md`: front matter is the one line `"@qadi/react": patch`; one paragraph naming each observable change and ADR-QD-217. Nothing was versioned or published.

## Verification

- `pnpm spec:website-examples`: 83 blocks compile. `pnpm website`: 45 pages built.
- Front-matter one-liner passes; the id-leak scan of the changeset and the page prints 0.
- `git diff` of `spec/overview.md` and `packages/react/src/index.ts` against the phase base is empty; exactly one changeset was added since the phase base.

## Deviations from Plan

None - plan executed exactly as written.

## Known Stubs

None.

## Self-Check: PASSED

Both commits (16f0892f, 7ecd8d16) are on `audit-fixes`; both files exist.
