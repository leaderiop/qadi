---
phase: QD-130-built-site-gates
plan: 01
subsystem: infra
tags: [website, link-check, merge-gate, astro, starlight]

requires:
  - phase: QD-129
    provides: the built site (apps/website/dist) and its site build gate
provides:
  - "pnpm spec:website-links: self-check, then every internal link, fragment and sidebar reach of the built site, with a dated floor"
  - "readBuiltPages(distDir), the one reader of dist/ for both built-site gates"
  - "apps/website/public/favicon.svg, so Starlight's /favicon.svg link resolves"
affects: [QD-130 plan 02 (lifts the runtime floor into website-runtime.mjs), QD-130 plan 04 (wires the gate into check), QD-135 (SUX-06)]

plan_head_before: 6754da972bb5e06da5a5b6ac21bc969fdecfeee2
plan_head_after: 762a68b46febcbe5aa94e3d6d23f9b0654921f23

actuals:
  tokens: 4000
  tasks: 3
  commits: 4

tech-stack:
  added: []
  patterns:
    - "pure checks over an in-memory page set with a frozen planted self-check, run before every real scan"

key-files:
  created:
    - scripts/lib/website-runtime.mjs
    - scripts/lib/website-links.mjs
    - scripts/check-website-links.mjs
    - apps/website/public/favicon.svg
  modified:
    - package.json
    - apps/website/src/content/docs/docs/concepts/obligations.md

key-decisions:
  - "readBuiltPages lives in website-runtime.mjs, the module the shared runtime floor moves into, so the empty-dist rule is written once"
  - "favicon.svg is fixed by shipping the landing's own eight-point-star mark, not by allow-listing; SUX-06's first clause is now true but SUX-06 is not marked"
  - "LINK_FLOOR = 2500: largest multiple of 500 not above 75% of the 3369 links measured on 2026-12-05"

patterns-established:
  - "Gate output: self-check line first, then problems as 'website-links  [tag] page: target (detail)', then a counted pass line"

requirements-completed: []  # SGATE-01 is marked by plan 130-04 after the full pnpm check, by owner rule

coverage:
  - id: D1
    description: "pnpm spec:website-links reads the built site and refuses a broken link, a missing fragment, an orphan docs page, an empty build and a sub-floor scan"
    requirement: SGATE-01
    verification:
      - kind: e2e
        ref: "node scripts/check-website-links.mjs (13-case self-check, then the real site, exit 0)"
        status: pass
    human_judgment: false
  - id: D2
    description: "The two findings on the 2026-12-05 site are fixed in source: /favicon.svg resolves and obligations.md links /docs/concepts/enforcement/"
    requirement: SGATE-01
    verification:
      - kind: e2e
        ref: "pnpm website then node scripts/check-website-links.mjs exits 0 with nothing allow-listed"
        status: pass
    human_judgment: false

duration: 11min
completed: 2026-12-05
status: complete
---

# Phase QD-130 Plan 01: Link gate over the built site Summary

**A dependency-free link gate over `apps/website/dist` (broken link, missing `#fragment`, sidebar orphan, empty build, dated floor) with a 13-case planted self-check that runs first, and the two real findings fixed in source.**

## Performance

- **Duration:** about 11 min
- **Tasks:** 3 of 3
- **Files:** 4 created, 2 modified (plus this SUMMARY)

## Accomplishments

- `scripts/lib/website-links.mjs`: a small attribute scanner (double, single and unquoted values, entity-unescaped, script/style/comment bodies blanked) and pure `checkLinks`; `LINKS_SELF_CHECK` is the control plus twelve planted sites, and `runLinksSelfCheck()` returns `["no planted case"]` for an emptied table.
- `scripts/check-website-links.mjs`: self-check, then `readBuiltPages`, then `checkLinks`; prints `website-links  <problem>` and exits 1 on any problem. It reads `dist/` and never builds it, and makes no network request.
- Task 1 red output (before the fixes), on the 2026-12-05 build: 43 `[broken-link]` lines, 42 of them `/favicon.svg (no file at /favicon.svg)` (41 docs pages plus `/404.html`) and one `./enforcement/ (no file at /docs/concepts/obligations/enforcement/)` on `/docs/concepts/obligations/index.html`. Nothing else.
- Tasks 2 and 3: `public/favicon.svg` and the root-relative Enforcement link; the rebuilt site passes.
- Real run: `website-links: self-check passed (13 cases)` then `website-links: 46 page(s), 3369 internal link(s) resolve, 915 fragment(s) found, 41 docs page(s) reached from the sidebar (floor 2500)`. No missing fragment and no orphan were found.
- Floor: 75% of 3369 is 2526, so `LINK_FLOOR` is 2500, with the date and measured count in a comment above it.
- One-time proofs: with `apps/website/dist` renamed away the gate printed `[empty-input] <dist> does not exist; run pnpm website to build it` and exited 1, then exited 0 once restored. With the fragment comparison made never-true, the gate printed three `[links-self-check]` lines (cross-page, same-page, meta-name cases) and exited 1; the comparison was restored before the commit.
- SUX-06's first clause (`/favicon.svg` resolves) is now true; SUX-06 stays Phase 135's and is not marked (og:image and the Starlight 404 warning remain).

## TDD

Task 3 ran test-first: `test(130-01)` added the 13-case table, and against the broken-link-only checker exactly six cases failed (the three fragment cases, the orphan case, the floor case and the no-sidebar case), while the control, the five broken-link cases and the no-page case passed. `feat(130-01)` then made all 13 pass. `workflow.tdd_mode` is not enabled and the self-check is not a runner format `gsd-tools check tdd-red-evidence` reads, so the classifier was not run; the RED assessment above is the semantic one (each failing case failed because its check did not exist yet, none through a crash).

## Task Commits

1. Task 1 (tracer): `8d7c2677` feat(130-01): link gate reads the built site and names broken links
2. Task 2: `98511197` fix(130-01): favicon.svg resolves and the obligations link names its page
3. Task 3 RED: `79166f25` test(130-01): planted link self-check cases
4. Task 3 GREEN: `762a68b4` feat(130-01): fragment, orphan and floor checks with the planted self-check run first

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Plan figure] The favicon finding is on 42 pages, not 41**
- **Found during:** Task 1 verify
- **Issue:** the plan's probe counted the favicon link on the 41 docs pages; Starlight's `/404.html` carries it too, so the red run printed 43 `[broken-link]` lines (not 42) and 42 `(no file at /favicon.svg)` (not 41).
- **Fix:** none needed in code; the gate is right and the one added file fixes all 42. Recorded so plan 04's expectations do not repeat the 41.
- **Files modified:** none
- **Commit:** n/a

**Total deviations:** 1 (a miscounted expectation, no code change). **Impact:** none.

## Authentication Gates

None.

## Issues Encountered

None. `node scripts/check-dod-table.mjs` still prints `dod-table: 29 step(s) match pnpm check, 222 reference(s) resolve`; `node scripts/check-website-doc-examples.mjs` still ends `website-doc-examples: 106 block(s) compile`; oxlint is clean on the three scripts.

## Known Stubs

None.

## Blockers

None. No v1.16-owned file was edited.

## Threat Flags

None. The gate reads local files only and makes no network request.

## Next Phase Readiness

Plan 02 can lift the Node floor into `scripts/lib/website-runtime.mjs` beside `readBuiltPages`. Plan 04 adds `pnpm spec:website-links` to `check` and marks SGATE-01..03; `pnpm spec:website-links` is deliberately not yet a step of `check`.

## Self-Check: PASSED

- Created files exist: `scripts/lib/website-runtime.mjs`, `scripts/lib/website-links.mjs`, `scripts/check-website-links.mjs`, `apps/website/public/favicon.svg`.
- Commits `8d7c2677`, `98511197`, `79166f25`, `762a68b4` are ancestors of HEAD.
