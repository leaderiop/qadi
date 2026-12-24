---
phase: QD-137-devtools-showcase
plan: 17
subsystem: website
status: complete
tags: [devtools-showcase, prose, landing, e2e, gap-closure]
requires: [137-16]
provides:
  - a showcase page with ten figures whose steps were followed in the running example
  - the landing link's arrow held to its text at 320px
affects: []
key-files:
  modified:
    - apps/website/src/content/docs/docs/devtools-showcase.mdx
    - apps/website/src/content/docs/docs/packages/devtools.mdx
    - apps/website/src/components/landing/Architecture.astro
    - apps/website/e2e/docs.spec.ts
    - apps/website/e2e/landing.spec.ts
    - scripts/lib/website-captures.mjs
decisions:
  - "The second deny row reads `A deny row could not be established` after Evaluate all branches, not `not measured`; the page says what the dock says"
  - "Story 2 names the one row that lists the port (nadia, ALLOW, no resource) instead of asking the reader to click until it appears"
  - "The plan 09 heading check was replaced: it read clientWidth of an inline h2, so it was empty in Chromium and failed in Firefox"
metrics:
  tasks: 2
  commits: 3
  completed: 2026-12-23
actuals:
  tokens: 5400
  tasks: 2
  commits: 3
commits: 3
plan_head_before: 03b63339a1433930151a091ae6e21e9952fbf6e5
plan_head_after: f8897400eff665cfbf3fbd8868139905d4c491b1
---

# Phase 137 Plan 17: The page says what the images show Summary

The showcase now has its tenth figure, prose that matches the fixed dock, and steps checked against the running example. The
landing link's arrow follows its text at 320px.

`BASE` = `03b63339a1433930151a091ae6e21e9952fbf6e5`. No image, dock or example file changed.

## Commits

- `4af76032f` docs(137-17): the two pages say what the retaken images show
- `3666f610b` fix(137-17): the arrow follows its text
- `f8897400e` test(137-17): the longest heading is measured against its column

## The stories, followed in the example

`next dev` on 127.0.0.1:3298, real clicks, fresh server (`17-reader.mjs`, `17-probe.mjs`). Stopped after each run.

| Step | What was seen | Change |
|------|---------------|--------|
| 1, step 5 | Only `the-tender` rows of Yasmine; one page load asks four policies that look alike | the reason comes before the clicking |
| 1, `Evaluate all branches` | `article:publish` reads `not measured`; the legal row reads `blocked by: A deny row could not be established` | the plan's "not measured for both" was wrong and is not on the page |
| 1, source contact | every `yasmine` refusal with no `resource` reads `source:read` | the step says to click those |
| 2, healthy side | of 80 rows matched by `nadia`, one listed the port: nadia, `ALLOW`, no resource. A first walk that clicked only the rows on screen never found it | the step names that row and says to scroll |
| 3 | counts, three notes and both rows as described; 8 characters of the id filter to the pair | none |
| 4 | as described | one sentence on rows that look alike |
| Reload | filter empty, `All` and `Any` pressed | none |

The sentence about a real failed call (`failed: error`, `no answer`) was not produced in the example, which has no failing
port. It rests on `TraceText.ts`, `PortReading.ts` and their tests.

## The visual review's findings

| # | Result | Answer |
|---|--------|--------|
| 1 | fixed | `dock-log` in "Before you start" |
| 2 | fixed | plan 16's image starts at `Hydration`; the step matches |
| 3 | fixed | plan 16's two `port-wired` crops list the same calls |
| 4 | fixed | why rows look alike, before the clicking; story 2 names its row |
| 5 | fixed | the package page's opening is separate sentences |
| 6 | fixed | "the badge ends on `Denied`" |
| 7 | fixed | one clause for the path after `at`, one for the two remedy lines |
| 8 | fixed | "who is allowed to read it" |
| 9 | fixed | where a real failed call shows |
| 10 | fixed, part accepted | `/edge/divergent`; `the-tender` still breaks at its hyphen |
| 11 | fixed | plan 16's crop ends at the last row |
| 12 | accepted | D-33: the tab strip's fade is the dock's own cue |
| 13 | fixed | D-29: `takes` does not wrap |
| 14 | accepted | D-33: padding would shrink every image |
| 15 | fixed | the arrow is inside the text's span, held by a test |

16 to 18 are older than this phase (D-33). Seen in plan 16 and still true, accepted: narrow `port-call` breaks
`AttributeResolver` and `standing` mid-word; narrow `dock-log` cuts its column names.

## Measured

**Image weight** (step 36, `node scripts/check-website-claims.mjs`):
`/docs/devtools-showcase/ wide 235772 B and narrow 222402 B of 240000, /docs/packages/devtools/ wide 40268 B and narrow 41748 B of 45000`.

**Landing heights** (`landing-budget`), unchanged from plan 10:

| Size | chromium | firefox | webkit |
|------|----------|---------|--------|
| 1440x900 | 7445 | 7514 | 7450 |
| 390x844 | 12977 | 13074 | 13057 |

## What was looked at

The built showcase, the package page's opening and section 08 at 320, 360, 390, 768, 1152 and 1440: no sideways scroll, ten
figures. Screenshots are in `17-look/`. The read-through changed one thing: `Log` is styled as the dock word it is.

## Checks

| What | Result |
|------|--------|
| RED | 11 capture-count cases failed at nine; the arrow was 202px from its text |
| Docs and landing e2e, committed config (`17-e2e.log`) | 162 passed, exit 0 |
| `docs.spec.ts` in chromium, firefox, webkit (`17-e2e-engines.log`) | 245 passed, 1 failed: the phase 136 diagram below |
| Steps 29, 35, 36 (`check-website-doc-examples`, `-links`, `-claims`) | pass on a fresh build |
| Website unit tests, `astro check`, house style, gate 11 (`node scripts/check-dod-table.mjs`) | pass |
| `git diff --numstat d3fc049d8..3666f610b -- apps/website/e2e` | 0 removed lines |

No expectation from before phase 137 changed.

## Deviations from Plan

1. [Rule 1] Story 1's `Evaluate all branches` text follows the dock, not the plan's item 4.
2. [Rule 1] Story 2's step 4 and story 1's source-contact step are narrower than before, because the walk showed which rows answer.
3. [Rule 1] The plan 09 heading check in `docs.spec.ts` was rewritten. Forcing the heading 100px right makes it fail.

## Deferred Issues

Both are in `deferred-items.md`, and no gate runs either:

- Firefox at 360px: one diagram text passes its box (`evaluation: — skipped`), a phase 136 test.
- WebKit: the showcase link's test presses Tab, and Safari reaches links with Alt+Tab.

## Self-Check: PASSED

The modified files exist, and `4af76032f`, `3666f610b` and `f8897400e` are ancestors of HEAD.
