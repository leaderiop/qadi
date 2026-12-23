---
phase: QD-137-devtools-showcase
plan: 12
subsystem: devtools
status: complete
tags: [bug-fix, why-not, who-can, cli, mcp, core]
requires: [137-10]
provides:
  - "AlignedNode.precedence and InspectNode.precedence"
  - "WhyNotBranch.blockedBy"
  - "whyNotText.closest and whyNotText.blockedBy"
  - "closestBranch in WhyNot.ts, package-private"
  - "ExplainAnswer why-not branch blockedBy and leaf kind denyRowNeverAsked"
affects: [137-13, 137-14, 137-15]
key-files:
  created:
    - packages/devtools/test/model/WhyNotBlocked.test.ts
    - packages/devtools/test/model/WhyNotReachable.test.ts
    - packages/cli/test/ExplainBlocked.test.ts
  modified:
    - packages/core/src/Explanation.ts
    - packages/devtools/src/model/WhyNot.ts
    - packages/devtools/src/model/WhyNotText.ts
    - packages/devtools/src/model/WhyNotRun.ts
    - packages/devtools/src/model/WhoCan.ts
    - packages/devtools/src/model/WhoCanText.ts
    - packages/devtools-ui/src/state/GuardsView.ts
    - packages/devtools-ui/src/state/WhyNotView.ts
    - packages/cli/src/Explain.ts
    - packages/cli/src/ExplainLayout.ts
    - packages/cli/src/mcp/Answers.ts
decisions:
  - "The branch card asks whyNotText.blockedBy one blocker at a time, so an undetermined deny row keeps its warn tone"
  - "The list of deny rows over a route is shared until a row joins it, so a deep chain without one stays linear"
metrics:
  tasks: 3
  commits: 4
actuals:
  tokens: 15600
  tasks: 3
  commits: 4
commits: 4
plan_head_before: 2dde4a2e5c21b7b0cbdc6cfdd309b066e5719369
plan_head_after: d927fb0a5140230a16ee3cbe26a23e367685f368
completed: 2026-12-23
---

# Phase 137 Plan 12: Why not points at a way in that exists Summary

A blocker now leads only when it holds every listed branch; otherwise every surface leads with the first open branch, and each
blocked branch names its own blocker.

`BASE` = `2dde4a2e5c21b7b0cbdc6cfdd309b066e5719369`.

## Commits

- `f10fce4cd` test(137-12): a blocker leads only when it holds every listed branch (failing)
- `e5886e071` fix(137-12): why not leads with a branch the reader can take
- `0d6e4b886` fix(137-12): every branch says what holds it, in the dock, the popover and who-can
- `d927fb0a5` fix(137-12): qadi explain, its JSON and the MCP answer say what holds a branch

Red first, task 1: 22 devtools cases and 2 core ones failed, for example
`expected 'Denied. A negated requirement held: n…' to equal 'Denied. 1 branch could have allowed; …'`.
Tasks 2 and 3 were run red before their code (`whyNotText.closest is not a function`; the terminal line was
`○ never asked: editor` where `blocked by:` belongs) and committed with it.

## The cases, before and after

"Before" is the summary `BASE`'s sources print for the same input. All start with "Denied. ".

| Case | Before | After |
|------|--------|-------|
| negation in one branch beside an open one | negation. Without it, 2 branches; closest 1 away | 1 branch; it is 1 away. 1 more is blocked. |
| matching deny row in one part only | deny row. Without it, 2 branches; closest 1 away | 1 branch; it is 1 away. 1 more is blocked. |
| deny row under permit-overrides | deny row. Without it, 1 branch; 1 away | 1 branch; it is 1 away. |
| permit row before deny row, first-applicable | deny row. Without it, 1 branch; 1 away | 1 branch; it is 1 away. |
| nested: one alternative open | negation. Without it, 1 branch; 1 away | 1 branch; it is 1 away. |
| nested table, permit row before the deny row | deny row. Without it, 1 branch; 1 away | 1 branch; it is 1 away. |
| one deny row over the only branch | deny row. Without it, 1 branch; 1 away | deny row. Without it, 1 branch. |
| nested: every alternative held | negation. Without the blockers, 1 branch; 1 away | negation. Without the blockers, 1 branch. |
| nested table, deny row over both permit rows | deny row. Without it, 1 branch; 1 away | deny row. Without it, 1 branch. |
| table inside one alternative beside a held one | deny row. Without the blockers, 1 branch; 1 away | deny row. Without the blockers, 1 branch. |
| one negation and nothing else | negation. Without it, 1 branch; 1 away | negation. Without it, 1 branch. |
| two blockers, one branch each | negation. Without the blockers, 2 branches; closest 1 away | negation. Without the blockers, 2 branches. |

## The property

`WhyNotReachable.test.ts` runs 2,000 questions with the corpus' seed (about 2 s) and fails on an empty class. Run once from the
scratch folder with 200,000 and seed 12518 (this covers the plan's 40,000 at another seed): passed in 429 s, with
open 75,879, blocked 83,966, nested 18,248, unmeasured 59,545, evaluated 57,702, over 96,410 denials.

With the `anyOf` rule replaced by `Any: () => "Open"`, three nested cases and the property fail
(`an open branch does not allow: …`). Undone.

## Acceptance

- `WhyNot.test.ts`, `WhyNotRemedies.test.ts`, `surface.tst.ts`, `AGENTS.md`, `check-house-style.mjs`: no diff.
- `surface.test.ts` of devtools and devtools-ui: no diff.
- `rulesDecisiveEffect` and `effectiveCombining`: not named in devtools, devtools-ui or cli sources.
- `packages/cli/test` removes no line; the MCP redaction test passes unchanged.
- core and devtools 8,011 passed; devtools and devtools-ui 5,995; cli 845; tstyche 114 files. `pnpm typecheck`,
  `pnpm circular`, house style, gates 11 (`node scripts/check-dod-table.mjs`), 12 (`node scripts/check-devtools-claims.mjs`)
  and 13 (`node scripts/check-api-surface.mjs`) pass.

Not run: gate 14 (`node scripts/check-package-install.mjs`), coverage, Stryker, any e2e.

## The newsroom's two policies, on the built packages

```
viewArticle, a draft, a visitor
summary: Denied. 1 branch could have allowed; none was fully measured by this decision.
popover: Closest: not fully measured: all of
   1. 0 denied, 1 never asked, 1 could not be established: all of at $.0
       ○ never asked: any of
       ! could not be established: any of
readBriefing, clearance too low
summary: Denied. 1 branch could have allowed; it is 1 requirement away.
popover: Closest: 1 requirement away: the subject's clearance dominates the resource's classification
```

## Test inputs that gained a member

- `precedence: undefined`: `devtools-ui/test/dock/Panels.test.ts`, `cli/test/ExplainLayout.test.ts`.
- `blockedBy: []`: `devtools/test/model/WhyNotText.test.ts`, `WhoCanText.test.ts`, `cli/test/ExplainLayout.test.ts`,
  `cli/test/mcp/WhoCanTool.test.ts`.

This phase's own tests changed to the new rule: `devtools/test/model/WhyNotSupply.test.ts` (the heading block) and
`devtools-ui/test/state/WhyNotSupply.test.ts` (the popover block now reads real denials).

## Prototype hunks not taken

- `DockText`, `SimulationFields`, `SimulationSession`, `SubjectCard`, `Stylesheet`, `ReplaySeed`, `WhyNotSupply`, the
  `RestsOnUnsupplied` and `NotCompared` parts of `WhyNotRun`, `WhyNotText`, `Explain`, `Answers`: plans 13 and 14.

## Deviations from Plan

- [Rule 3] The hand-built inputs of the task 2 and task 3 test files gained their members in task 1's commit, so the type
  check passes at every commit after it.
- Two expectations in this plan's own new tests were wrong in the red commit and were corrected in the fix commit: the order
  of the positions with no precedence, and a `rules` case that needed `DenyOverrides` (the default is `FirstApplicable`).

## Known limits (not changed)

- The MCP `who_can` row names the closest branch and not that it is blocked; `WhoCanTool.ts` was outside this plan.
- With more than 50 branches, the omitted ones are counted among those that "could have allowed", blocked or not.
- `blockers` still lists a negation that could not be established as "A negated requirement held" (older than this
  plan). No branch lists it in `blockedBy`.

## Notes for later plans

- Plan 15 owns the spec, the changesets (`core-aligned-node-precedence`) and the pages; none is written here.
- Plan 13's `WhyNotSupply` reads `InspectNode.precedence`, which is now there.

## Self-Check: PASSED

The three created test files exist and the four commits are ancestors of HEAD.
