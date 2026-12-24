---
phase: QD-131-docs-versus-npm
plan: 04
subsystem: website
tags: [claims-gate, fact-families, banner, self-check]
status: complete

requires:
  - phase: QD-131-docs-versus-npm
    provides: plan 01's docs banner and the facts' pendingChanges
provides:
  - "pending-change family: `N pending change(s)` (digits or words) against facts.pendingChanges on every page outside the blog"
  - "`last npm release is ` as a lead of the version family"
  - "three planted cases; the claims self-check holds 56 cases"
affects: [QD-131 plan 06 (full gate)]

plan_head_before: 01900ebf956d82c5d5969d749495dfa5af8c2b49
plan_head_after: 2757e9d11977aa0e50fb7e28694bd42c4196d732

actuals:
  tokens: 5000
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "A banner figure is held to the facts by a family in website-claims.mjs, not exempted"

key-files:
  modified:
    - scripts/lib/website-claims.mjs
    - scripts/check-website-claims.mjs

key-decisions:
  - "The version needed a new lead (`last npm release is `), not new copy, because the family read 0.X.Y only after v, version, Qadi, npm at or @qadi/<pkg>@"
  - "The stale-page proof lowers the count in an in-memory copy of a built page; no changeset was added, removed or edited"

requirements-completed: []

coverage:
  - id: D1
    description: "The banner's count and version on every built docs page are compared with the facts"
    requirement: NPMD-01
    verification:
      - kind: integration
        ref: "pnpm --silent spec:website-claims: 12 -> 94 fact literals over 41 built docs pages (+82 = 2 x 41); self-check 56 cases"
        status: pass
    human_judgment: false
  - id: D2
    description: "A built page with a count one below the facts fails; the page as built passes"
    requirement: NPMD-01
    verification:
      - kind: integration
        ref: "node check over apps/website/dist/docs/index.html: `0 problem(s) as built, 1 on the stale copy`"
        status: pass
    human_judgment: false
---

# Phase 131 Plan 04: Claims gate holds the docs banner Summary

The claims gate now reads the docs banner's pending-change count (digits or words, singular or plural) and its `last npm release is` version on every page outside the blog and compares both with `scripts/lib/website-facts.mjs`; a `dist/` built before a changeset landed fails with `[fact-literal] ... (pendingChanges)`.

## What changed

- `scripts/lib/website-claims.mjs`: new family `(NUMBER) pending changes?` read against `facts.pendingChanges`; `last npm release is ` added to the version family's lead group; `FACTS.pendingChanges: 2`; the control states `The last npm release is 0.4.2; 2 pending changes will ship in the next release.`; `checkClaims`'s doc comment lists `pendingChanges`; three planted cases (a pending count off by one, a count in words, a release version after the banner's lead).
- `scripts/check-website-claims.mjs`: passes `pendingChanges: facts.pendingChanges` to `checkClaims`.

## Evidence

- Fact literals before (gate on the 131-03 dist, 46 pages, 41 of them docs pages): `12 fact literal(s) agree`, self-check 53 cases.
- After: `94 fact literal(s) agree` (12 + 82 = 12 + 2 x 41), self-check 56 cases. The dist from 131-03 was current and was reused; no site change was needed, so no rebuild.
- Getting Started alone reads 2 literals, 0 problems.
- RED (family and lead removed temporarily, the 56 cases run): misjudged labels `a pending count off by one`, `a pending count in words`, `a release version after last npm release is`, exit 1.
- GREEN (restored): `claims self-check ok (56 cases)`; gate prints `website-claims: self-check passed (56 cases)`.
- Stale page: `0 problem(s) as built, 1 on the stale copy` (the count lowered by one in an in-memory copy of `dist/docs/index.html`; the problem names `(pendingChanges)`). No `.changeset/` file was touched.
- `oxlint` on both files: clean.

## Commits

- 6ec373dc feat(131-04): the claims gate holds the docs banner's figures to the facts
- 2757e9d1 test(131-04): planted cases for the banner's figures

## Deviations from Plan

None - plan executed as written. Note the commit order is feat then test (the plan's task order), so the RED run was a temporary removal of the family after the cases were added, not a separate RED commit; the plan is `type: execute`, not `type: tdd`.

## Known Stubs

None.

## Self-Check: PASSED

- scripts/lib/website-claims.mjs, scripts/check-website-claims.mjs modified; commits 6ec373dc and 2757e9d1 are on `website`.
