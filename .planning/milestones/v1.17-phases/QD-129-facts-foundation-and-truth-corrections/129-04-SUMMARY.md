---
phase: QD-129-facts-foundation-and-truth-corrections
plan: 04
subsystem: website
tags: [landing, facts, astro, truth-corrections]
requires: ["129-02", "129-03"]
provides:
  - "apps/website/src/pages/index.astro renders version, package set, requirements and gate count from readFacts"
  - "landing-content.js: @qadi/effect-ui card, proofBars(gateCount), corrected Promise and query-side cards"
affects: [apps/website]
tech-stack:
  added: []
  patterns: ["facts enter only through page frontmatter; count reaches the browser-shipped content module as a function argument"]
key-files:
  modified:
    - apps/website/src/pages/index.astro
    - apps/website/src/data/landing-content.js
key-decisions:
  - "The requirements line sits directly under the install box in the hero"
  - "The gate count reaches the proof bars through proofBars(gateCount); coverage and license stay literal"
  - "Package names in the status paragraph keep the @qadi/ prefix"
requirements-completed: [FACT-02]
duration: 20 min
completed: 2026-12-05
status: complete
commits: 3
plan_head_before: 5ebfcbd57caf7204f5f768821687daa017310f42
plan_head_after: d9ca0bcf2339758410782067f224e1337dbdf179
actuals:
  tokens: 6000
  tasks: 3
  commits: 3
---

# Phase 129 Plan 04: Landing renders facts Summary

The homepage now states its version, all ten packages (`@qadi/effect-ui` marked "not yet on npm"), the Node and effect requirements and the merge-gate step count from `readFacts`, and the landing's false claims ("24 checks", "Node.js 20+", "nine packages", the roadmap sentence, "No Effect required", "provably agree") are gone.

## Verification output

```
status card ok
hero and packages ok
proof and cards ok
```

- `grep -rlE "readFacts|pnpm-workspace" apps/website/dist/_astro`: 0 files.
- `node scripts/check-publish-status.mjs`: `publish-status: 10 package(s) and 4 document(s) agree on version (0.12.0)`.
- `pnpm website`: `astro check` 0 errors, 0 warnings; build complete (46 pages). It ran on Node 26.13.0 without skipping.
- `oxlint apps/website/src/data/landing-content.js`: no output.

## One-time planted proofs

1. Removing the `@qadi/effect-ui` entry from `packageBase` made `pnpm website` exit 1 with
   `[facts] public package @qadi/effect-ui has no card in apps/website/src/data/landing-content.js`. File restored from a copy; the effect-ui entry grep is back to 1.
2. Appending ` && node -e 0` to root `package.json`'s `check` made the rebuilt page read `30 steps` in the status card. Reverted; `git diff --exit-code package.json` exits 0 and `pnpm website` passes again.

## Commits

- `863c907c` feat(129-04): status card renders version, runtime and gate count from readFacts
- `857c808f` feat(129-04): hero badge, requirements line, ten package cards and status paragraph from facts
- `d9ca0bcf` feat(129-04): proof bars from the gate count, Promise and query-side cards corrected

## Deviations from Plan

**1. [Rule 3 - Blocking] `releasedCount` moved from Task 1 to Task 2.** Task 1's action computes it, but nothing reads it until the hero badge in Task 2, and `astro check` fails on an unused declaration (ts 6133), which would break Task 1's own verify. It is declared in Task 2 beside `packageRows`, computed from `packageRows` (same value).

**2. Status-paragraph wording.** The version in "are published on npm at {version}." is plain text, not a `mono` span, so the plan's verify string matches the rendered text; the names keep the `@qadi/` prefix because the verify expects `@qadi/effect-ui is not yet on npm.`.

Otherwise the plan was executed as written.

## Notes

- FACT-02 is marked complete. FACT-01 stays pending: `requirements.ready-ids` did not list it, and the requirement also covers every site page (docs, blog), not just the landing. FACT-03 stays pending: plans 05 and 07 still declare it.
- Coverage (`90% / 95% core`) and license (`MIT`) remain literals, as the plan recorded.

## Known Stubs

None.

## Threat Flags

None. The facts reader reaches only the page frontmatter (T-129-08 check: 0 client assets contain it); effect-ui is never counted as released (T-129-09); no try/catch wraps `readFacts` (T-129-10).

## Self-Check: PASSED

- `apps/website/src/pages/index.astro` and `apps/website/src/data/landing-content.js` modified; `readFacts(workspaceRoot(process.cwd()))` present once.
- Commits `863c907c`, `857c808f` and `d9ca0bcf` are ancestors of HEAD.
