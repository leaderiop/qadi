---
phase: QD-131-docs-versus-npm
plan: 01
subsystem: website
tags: [starlight, route-middleware, banner, facts, changesets]

requires:
  - phase: QD-130-built-site-gates
    provides: the facts module, the claims and links gates this banner must keep green
provides:
  - "pendingChanges fact (count of .changeset/*.md except README.md) in readFacts"
  - "formatDocsBanner: the zero, singular and plural banner sentence, refusing a non X.Y.Z version"
  - "route middleware that sets the docs-track-main banner on every docs entry"
affects: [QD-131 plan 03 (banner look), QD-131 plan 04 (claims gate version family), QD-131 plan 06 (full gate)]

actuals:
  tokens: 5500
  tasks: 2
  commits: 2

tech-stack:
  added: []
  patterns:
    - "Starlight routeMiddleware sets entry.data.banner from build-time repository facts; no per-page banner frontmatter"
    - "Facts self-check cases can now expect a return (returning helper) and banner pairs, not only a throw"

key-files:
  created:
    - apps/website/src/route-middleware.ts
  modified:
    - scripts/lib/website-facts.mjs
    - apps/website/astro.config.mjs

key-decisions:
  - "formatDocsBanner validates the version before the zero check, so a malformed version fails the build even when nothing is pending"
  - "pendingChanges is read last in readFacts so every earlier source keeps its own failure message"

patterns-established:
  - "One build-time formatter beside formatNodeFloor in website-facts.mjs, proven by planted self-check cases every gate already runs"

requirements-completed: [NPMD-01]

coverage:
  - id: D1
    description: "Every built docs page carries exactly one banner with the exact sentence; landing, compliance, blog and 404 carry none"
    requirement: NPMD-01
    verification:
      - kind: integration
        ref: "pnpm website, then the Task 1 dist walk: 41 docs page(s), 0 without the banner, 0 other page(s) with it"
        status: pass
    human_judgment: false
  - id: D2
    description: "The pending count and the banner's zero, singular, plural and refused-version branches are pinned by the facts self-check"
    requirement: NPMD-01
    verification:
      - kind: unit
        ref: "node scripts/check-website-doc-examples.mjs (website-facts: self-check passed (17 cases))"
        status: pass
    human_judgment: false
  - id: D3
    description: "How the banner looks (spacing, link styling, dark mode) is plan 03's; this plan ships Starlight's stock banner"
    verification: []
    human_judgment: true
    rationale: "Visual judgement; the look is owned by plan 03"

duration: 3min
completed: 2026-12-05
status: complete
plan_head_before: 2bce2a977f181e93dd53be29f653f2780968dc25
plan_head_after: edd7a4f78df84ba5f9198eb6cfd308cc465c8e07
commits: 2
---

# Phase QD-131 Plan 01: Docs-track-main banner Summary

**Every Starlight docs page now shows "These docs track main. The last npm release is 0.12.0; 134 pending changes will ship in the next release.", set by one route middleware from the changeset folder and the fixed-group version at build time, with the count's edges and the banner's branches pinned by the facts self-check.**

## Performance

- **Duration:** 3 min
- **Started:** 2026-12-05T14:57:49Z
- **Completed:** 2026-12-05T15:00:11Z
- **Tasks:** 2
- **Files modified:** 3 (one created)

## Accomplishments

- Mechanism: the route middleware worked on the installed Starlight 0.42.10, so the D-01 `components.Banner` fallback was not needed. `routeMiddleware: "./src/route-middleware.ts"` is registered after `customCss`; the handler sets `entry.data.banner = { content }` for ids `docs` and `docs/*`, and the stock `Banner` renders it with `set:html`.
- Built result: 41 docs pages, each with exactly one `sl-banner` carrying the exact sentence (compared through `visibleBlocks(html, true)`); 0 other pages carry one (landing, compliance, blog and `404.html` included). 46 pages built in total.
- Live count at build time: `pendingChanges` 134, equal to the independent `ls .changeset | grep -E '\.md$' | grep -vxc README.md`. Sentence as built: `These docs track main. The last npm release is 0.12.0; 134 pending changes will ship in the next release.` with the count linking to `https://github.com/leaderiop/qadi/tree/main/.changeset`.
- `readFacts` gained `pendingChanges` (last key); a missing `.changeset/` throws `.changeset/  [facts] could not read: …`, never zero.
- Nothing reaches the client: `grep -rlE "pendingChanges|readFacts|formatDocsBanner" apps/website/dist/_astro` finds 0 files, and no network call is made.
- Facts self-check grew from 15 to 17 cases: "no .changeset folder" (refused, message starts `.changeset/`), "an empty .changeset folder" (returns with `pendingChanges: 0`), and the control now holds four `.changeset/` entries (`a.md`, `b.md`, `README.md`, `config.json`; count 2) plus four banner pairs (zero gives `undefined`, one, many, and `"1.2.3<b>"` throws).

## Task Commits

1. **Task 1: banner end to end (tracer)** - `687b6f7b` (feat)
2. **Task 2: planted cases for the count and banner branches (tdd)** - `edd7a4f7` (test)

**Plan metadata:** the docs commit that adds this SUMMARY, STATE.md and ROADMAP.md.

## TDD evidence (Task 2)

The plan is `type: execute` with one `tdd="true"` task whose test is the facts self-check, not a test-runner report, so the format-based `tdd-red-evidence` classifier does not apply; the RED was observed by hand.

- RED: cases and banner pairs written, `behaves` untouched. The self-check printed `facts self-check ok (17 cases)`. With the zero branch temporarily changed to `return "BUG"`, it still printed `facts self-check ok (17 cases)` (exit 0), proving the banner pairs went unchecked. semanticAssessment: the target (the zero-branch pair) existed but was not executed, which is the planned reason.
- GREEN: `behaves` extended with `bannerHolds` (cases without `banners` unaffected). With the same planted bug the self-check exited 1 listing `[ 'the positive control', 'an empty .changeset folder' ]` (the second because it clones the control's banner pairs). The bug was reverted before the commit (`grep -c '"BUG"'` prints 0) and the self-check printed `facts self-check ok (17 cases)`.
- The RED and GREEN landed in one commit, as the plan specifies (`test(131-01)`), so no separate `feat` commit exists for the gate-compliance scan.

## Files Created/Modified

- `scripts/lib/website-facts.mjs` - `countPendingChanges`, `pendingChanges`, `formatDocsBanner`, `returning` helper, `CONTROL_EXPECT` with `banners`, two new cases, `bannerHolds`
- `apps/website/src/route-middleware.ts` - the route middleware (new)
- `apps/website/astro.config.mjs` - registers `routeMiddleware`

## Decisions Made

- `formatDocsBanner` checks the version form before the zero branch, so a malformed version fails loudly even with nothing pending.
- `CONTROL_EXPECT` was hoisted to a named constant so `returning` can derive its expectation from the control instead of restating it.

## Deviations from Plan

None - plan executed exactly as written. Starlight 0.42.10's route middleware and `Banner.astro` behaved as the UI-SPEC and plan assumed; no fallback was taken.

## Gates kept green

- `node scripts/check-website-doc-examples.mjs`: `website-facts: self-check passed (17 cases)` and `website-doc-examples: 106 block(s) compile`
- `pnpm --silent spec:website-claims`: `website-claims: 46 page(s) scanned, … fact literal(s) agree` (the banner tripped no family)
- `pnpm --silent spec:website-links`: exit 0
- `pnpm exec oxlint scripts/lib/website-facts.mjs apps/website/src/route-middleware.ts`: clean
- `astro check` ran inside `pnpm website` and passed

## Issues Encountered

None.

## Known Stubs

None.

## Threat Flags

None. T-131-01 (version validated as X.Y.Z, pinned by the `"1.2.3<b>"` pair), T-131-02 (no facts names in `dist/_astro`) and T-131-03 (missing `.changeset/` throws, pinned by a planted case) are mitigated as planned.

## Next Phase Readiness

Ready for plan 131-02. Plan 03 owns the banner's look; plan 04 should add the "The last npm release is" lead to the claims gate's version family. NPMD-01 is not marked complete in REQUIREMENTS.md; plan 131-06 does that after the full gate.

## Self-Check: PASSED

- `scripts/lib/website-facts.mjs`, `apps/website/src/route-middleware.ts`, `apps/website/astro.config.mjs`: FOUND
- Commits `687b6f7b` and `edd7a4f7`: FOUND on `website`
- All Task 1 and Task 2 acceptance criteria re-run and passing (greps, 17-case self-check, banner branches, doc-examples gate, lint)

---
*Phase: QD-131-docs-versus-npm*
*Completed: 2026-12-05*
