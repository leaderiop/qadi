---
phase: QD-129-facts-foundation-and-truth-corrections
plan: 05
subsystem: website
tags: [compliance, blog, product-context, truth-corrections]
requires: ["129-02", "129-03"]
provides:
  - "compliance.astro renders the mutation floor from stryker.audit.mjs thresholds.break (build-time numeric guard)"
  - "introducing-qadi.md framed in time; PRODUCT.md and DESIGN.md match the ten-package repo"
affects: [apps/website]
tech-stack:
  added: []
  patterns: ["config value enters a page only through Astro frontmatter, with a throwing type guard"]
key-files:
  modified:
    - apps/website/src/pages/compliance.astro
    - apps/website/src/content/blog/introducing-qadi.md
    - apps/website/PRODUCT.md
    - apps/website/DESIGN.md
key-decisions:
  - "The blog heading 'What's in the box today' became 'What was in the box', since 'today' contradicted the time frame"
  - "PRODUCT.md line 13 drops the step number outright; the script name was already named earlier in the sentence"
requirements-completed: [FACT-03, FACT-06]
duration: 15 min
completed: 2026-12-05
status: complete
commits: 3
plan_head_before: 604a269431299202692fd1696768459ddddf8398
plan_head_after: 2abf2c2c4e3dbd21ac94f66ccefb91c1c168057c
actuals:
  tokens: 5000
  tasks: 3
  commits: 3
---

# Phase 129 Plan 05: Compliance, blog, PRODUCT and DESIGN truth corrections Summary

The compliance page now states the enforced 80% mutation floor read from `stryker.audit.mjs`, the true capability count (three) and the BEH-QD-251/252 breaker and staging behaviour; the launch post is framed as a dated record; PRODUCT.md and DESIGN.md match the repository.

## Verification output

```
compliance ok
blog ok
product packages ok
publish-status: 10 package(s) and 4 document(s) agree on version (0.12.0)
dod-table: 29 step(s) match pnpm check, 222 reference(s) resolve
```

- `pnpm website` (astro check and build, Node 26.13.0) completed without skipping, 46 pages, after Tasks 1 and 2.
- All acceptance greps print the stated values (baseline phrases at 0, the evaluator line at 1, no playground or Arabic-wordmark text added).

## Commits

- 76aa8df1 fix(129-05): compliance page renders the enforced mutation floor and spec-sourced breaker behaviour
- a97604a4 fix(129-05): launch blog post framed in time, count-free package sentence
- 2abf2c2c docs(129-05): PRODUCT.md and DESIGN.md match the ten-package repo

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Blog section heading contradicted the time frame**
- **Found during:** Task 2
- **Issue:** "What's in the box today" sat above a now-past-tense package sentence.
- **Fix:** Heading became "What was in the box" (no inbound anchors found).
- **Files modified:** apps/website/src/content/blog/introducing-qadi.md
- **Commit:** a97604a4

**Process note:** the plan commit ledger was kept at `/private/tmp/claude-502/s/093317744701/scratchpad/gsd-plan-head-before-129-05` instead of the git dir, because the git dir belongs to the other checkout.

## Known Stubs

None.

## Self-Check: PASSED

Commits 76aa8df1, a97604a4 and 2abf2c2c are ancestors of HEAD; the four modified files exist.
