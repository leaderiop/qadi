---
phase: QD-134-landing-value
plan: 02
subsystem: website-landing
tags: [landing, astro, refactor, byte-identity, LAND-01, LAND-02]
requires:
  - phase: QD-134-landing-value
    provides: "plan 01's landing budget (guard still off); dist/index.html baseline sha256 dd0ce35c...c6b03"
provides:
  - "index.astro as a 265-line shell (facts, head, nav, rail, compare recap, marquee, the one script)"
  - "twelve markup-only components under apps/website/src/components/landing/: Hero, Problem, WhereItSits, Features, Models, Packages, Api, Roles, Architecture, Proof, Status, Footer"
affects: [QD-134 plans 03-11]
tech-stack:
  added: []
  patterns: ["markup-only section component taking facts as props, no style or script block", "byte-identity proof: cmp on index.html plus diff -rq over the whole output, against a fresh build of the preceding commit"]
key-files:
  created:
    - apps/website/src/components/landing/Hero.astro
    - apps/website/src/components/landing/Problem.astro
    - apps/website/src/components/landing/WhereItSits.astro
    - apps/website/src/components/landing/Features.astro
    - apps/website/src/components/landing/Models.astro
    - apps/website/src/components/landing/Packages.astro
    - apps/website/src/components/landing/Api.astro
    - apps/website/src/components/landing/Roles.astro
    - apps/website/src/components/landing/Architecture.astro
    - apps/website/src/components/landing/Proof.astro
    - apps/website/src/components/landing/Status.astro
    - apps/website/src/components/landing/Footer.astro
  modified:
    - apps/website/src/pages/index.astro
key-decisions:
  - "Component names follow today's sections (WhereItSits and Roles are deleted or moved by plans 03, 05 and 09); the marquee band and compare recap stay inline in the shell"
  - "The models pills' gloss lookup moved into Models.astro as a trailing-star strip over modelGlossary; the alias map stays in the shell for the marquee; the build stayed byte-identical, so no prop was needed"
  - "Each component's `Props` types the facts as ReturnType<typeof readFacts> (type-only import), packageRows as the card type plus released"
requirements-completed: []
status: complete
duration: 20 min
completed: 2026-12-06
commits: 2
plan_head_before: d15e782ca44a864024ce3aadd4bcf61722f635e0
plan_head_after: 33e66c967d849b74a0abd7fc2fd1b8c6339427b8
actuals:
  tokens: 17000
  tasks: 2
  commits: 2
coverage:
  - deliverable: "A build after the split is byte-identical to a build before it"
    verification:
      - { kind: command, ref: "cmp reports/134-02/before/index.html reports/134-02/after/index.html; diff -rq reports/134-02/before reports/134-02/after (both silent, after each task)", status: pass }
    human_judgment: false
  - deliverable: "Website check, claims gate (effect-isolation included), link gate and doc-examples gate still pass"
    verification:
      - { kind: command, ref: "pnpm website (421 passed, 2 skipped); node scripts/check-website-claims.mjs; node scripts/check-website-links.mjs; pnpm spec:website-examples ('landing-samples: 2 sample(s) match')", status: pass }
    human_judgment: false
---

# Phase QD-134 Plan 02: Mechanical split of the landing Summary

`index.astro` went from 902 lines to a 265-line shell that renders `Hero`, the ten section components in page order and `Footer`, with the built site byte-identical to the build before the split (sha256 `dd0ce35c97077f8c5c06f2b26b41346dd40f126f4e400bdc4d222821474b6c03` both sides, after each task).

## Accomplishments

- Reference build of the unmodified tree to `reports/134-02/before` (ignored by git, never staged): `index.html` sha256 `dd0ce35c97077f8c5c06f2b26b41346dd40f126f4e400bdc4d222821474b6c03`, equal to plan 01's recorded baseline (plan 01 left the page untouched).
- Task 1 (tracer): the hero block moved verbatim into `Hero.astro`; after build, `index.html` sha256 `dd0ce35c...c6b03`, `cmp` and `diff -rq` silent. The tracer verify (build identity and `pnpm --filter @qadi/website typecheck`) passed end to end before the other eleven were cut.
- Task 2: eleven more blocks moved verbatim; after a clean rebuild, `index.html` sha256 `dd0ce35c...c6b03` again, `cmp` and `diff -rq` over the whole output silent.
- The moves were done by a line-range script (kept in the session scratchpad, not committed) cutting from a saved copy of the original, so no character of markup was retyped. Each component's frontmatter is a doc comment, the imports it needs, a `Props` interface and the `Astro.props` destructure.
- The shell keeps: frontmatter (facts, the package join, the marquee's alias map), `<head>` with the inline `.js` class script, skip link, `SiteNav`, the section rail, the compare recap, the outer wrapper, `<main>`, the marquee band, the one hoisted `<script>` importing `landing.js`, and the `landing.css` import.

## Identity proof (commands and output)

| Step | Command | Output |
|------|---------|--------|
| before | `shasum -a 256 reports/134-02/before/index.html` | `dd0ce35c97077f8c5c06f2b26b41346dd40f126f4e400bdc4d222821474b6c03` |
| task 1 | `cmp before/index.html after/index.html`; `diff -rq before after` | silent, exit 0 each; after sha256 `dd0ce35c...c6b03` |
| task 2 | same, after `rm -rf after` and a rebuild | silent, exit 0 each; after sha256 `dd0ce35c...c6b03` |

Normalisation: none. No generated attribute differed.

## Verification run

- `pnpm website`: exit 0, 421 passed, 2 skipped (build, check, vitest, e2e on port 4329).
- `node scripts/check-website-claims.mjs`: exit 0 (includes `[effect-isolation] 2 fingerprints in 1 worker chunk(s), in none of 15 chunk(s) reached from 46 other page(s)`).
- `node scripts/check-website-links.mjs`: exit 0 (47 pages, 3,422 internal links resolve).
- `pnpm spec:website-examples`: exit 0, `landing-samples: 2 sample(s) match`.
- `pnpm --filter @qadi/website typecheck`: exit 0 (0 errors, 0 warnings, 0 hints; 79 files). `pnpm --filter @qadi/website exec tsc --noEmit -p .`: exit 0.
- Acceptance: `ls components/landing/*.astro | wc -l` 12; `grep -lE "<style|<script"` over them prints nothing; `git diff --exit-code d1c78cc94 -- landing.js landing.css landing-content.js SectionDivider.astro` exits 0; `wc -l index.astro` 265.

## Task Commits

1. Task 1 (tracer): `deef8b9e` refactor(134-02): the landing's hero as its own component, build byte-identical
2. Task 2: `33e66c96` refactor(134-02): one component per landing section, build byte-identical

## Deviations from Plan

**1. [Rule 1 - Detail] A first draft of the component doc comment named the style and script tags literally** (`no <style>, no <script>`), which tripped the plan's own grep acceptance (`grep -cE "<style|<script"` must print 0). Reworded to "no style block and no script block" and regenerated before the Task 1 commit; the build was re-run and stayed identical.

**Total deviations:** 1 minor wording fix, no impact on scope or output.

## Known Stubs

None.

## Threat Flags

None. Markup moved between files; no endpoint, auth path or file access was added. T-134-03 and T-134-04 mitigated as planned (identity proof after each task; components declare no style or script block).

## Issues Encountered

None. The owner's dev server on 4321 was not touched; the e2e suite used its own 4329 and nothing is left listening. No new dependency, no `.changeset/` or `packages/*` change.

## Next Phase Readiness

Ready for plan 03: each section is now one file under `apps/website/src/components/landing/`. LAND-01 and LAND-02 are not marked complete here (the orchestrator marks them after the phase gate, D-06a).

## Self-Check: PASSED

- All twelve files under `apps/website/src/components/landing/` exist; `index.astro` is 265 lines.
- Commits `deef8b9e` and `33e66c96` are ancestors of HEAD.
