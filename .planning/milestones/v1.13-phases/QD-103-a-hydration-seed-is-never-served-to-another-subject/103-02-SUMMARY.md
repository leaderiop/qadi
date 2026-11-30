---
phase: QD-103-a-hydration-seed-is-never-served-to-another-subject
plan: 02
subsystem: testing
tags: [react, hydration, regression, red-window, vitest]

requires:
  - phase: QD-103
    provides: "103-01: reserved ids, mutation base, base suites green"
provides:
  - six atom-graph regressions and two provider regressions, red on the phase base
  - two kept rows pinning the seed's own subject's first frames, green on the base
  - 103-red-window.mjs with two windows (spend, provider), both closed by 103-04
  - the failing text of each regression, verbatim, in 103-RED-EVIDENCE.md

affects: [103-03, 103-04, 103-05, 103-06, 103-08, 103-09]

phase_base: b84c3febbbf3abfb6b2c86b7caaf085faab9185e
ids: ADR-QD-217, CCR-QD-496, BEH-QD-845

actuals:
  tokens: 14000
  tasks: 3
  commits: 3
plan_head_before: 8f36a419fe8f76188294fb207c70fa5d9a9a44bd
plan_head_after: 6e787d45f1ddad52c75c4731872288c7ab4ac95b
commits: 3

tech-stack:
  added: []
  patterns: ["RED describes at top level so the red window reads ancestorTitles[0]", "never-answering resolver as Layer.succeed of Effect.never (no port error built)"]

key-files:
  created:
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-red-window.mjs
  modified:
    - packages/react/test/SeededQuestion.test.ts
    - packages/react/test/QadiProvider.seed.test.tsx
    - .planning/phases/QD-103-a-hydration-seed-is-never-served-to-another-subject/103-RED-EVIDENCE.md

key-decisions:
  - "Row (f) asserts the rechecks count as a delta (before and after the subject write) because the counter is written off fiber into the default registry and is not zero at the start of the file."
  - "Row (b) uses a real 30 ms turn (it.live, Effect.sleep) rather than TestClock: the registry's idle removal is a real macrotask no test clock controls, so the clock clause of AX-06 does not reach it."

requirements-completed: [SEED-01, AX-06, AX-08]

coverage:
  - id: D1
    description: "Six atom-graph regressions fail on the base; the 2 kept rows and 9 existing SeededQuestion tests pass"
    requirement: SEED-01
    verification:
      - kind: unit
        ref: "pnpm vitest run packages/react/test/SeededQuestion.test.ts (6 failed | 11 passed)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Two provider regressions fail on the base; SD1 to SD5 pass"
    requirement: SEED-01
    verification:
      - kind: unit
        ref: "pnpm vitest run packages/react/test/QadiProvider.seed.test.tsx (2 failed | 5 passed)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Red window self-test (5 cases) passes and the react suite passes with both windows open (spend 6, provider 2 failing)"
    requirement: AX-06
    verification:
      - kind: other
        ref: "node 103-red-window.mjs --self-test; --open spend,provider packages/react"
        status: pass
    human_judgment: false

duration: 12min
completed: 2026-11-28
status: complete
---

# Phase 103 Plan 02: Regressions on the base Summary

**Eight regressions (six atom-graph, two provider) fail on the unchanged source with their text recorded, two kept rows pass, and a self-tested red window (`spend`, `provider`, both closed by 103-04) lets the fix plan run the whole react suite.**

phase_base: b84c3febbbf3abfb6b2c86b7caaf085faab9185e
ids: ADR-QD-217, CCR-QD-496, BEH-QD-845

## Accomplishments

- `SeededQuestion.test.ts`: two top-level describes appended, with `goodStanding`, `neverAnswering`, `x`, `y`, `seedForX` and `pendingQuestionOf` beside them. The RED describe is `a seed is spent when its registry's subject is another, or leaves (ADR-QD-217)` and the kept one `a seed still covers its own subject's first frames (ADR-QD-217)`. Only the import block changed among existing lines.
- `QadiProvider.seed.test.tsx`: one top-level describe appended, `a seed hydrated for one subject is never shown to another (ADR-QD-217)`, and one module constant `another`. Additions only.
- `103-red-window.mjs`: the 102 window with `WINDOW` reduced to `spend` and `provider`, `closedBy: "103-04"`, self-test reading `WINDOW.spend`, five cases.

## The eight failing texts (base)

Atom graph, rows (a) to (e): `AssertionError: expected SeededAllow{ evaluationId: 'ex', …(5) } to equal undefined` (the seed is served after the subject becomes another, leaves, returns, or was another from the start).

Row (f): `AssertionError: expected 5 to equal 4`. The re-check count moved from 4 to 5 on a subject change from the seed's `u1` to `u2`, so the false re-check is counted on the base and the metric read sees the series the event writes to.

Provider, rows (i) and (ii): `AssertionError: expected <div></div> to be null` with `<div>allowed</div>` received (the allow is shown to `u2`; in (ii) the first assertion, the seed for `u1`, passed on the base).

Full text, test by test: `103-RED-EVIDENCE.md`, sections `## RED` and `## Kept on the base`.

## Row (b), the real turn

The registry's idle removal is a real macrotask no test clock controls (the reason `QadiProvider.seed.test.tsx`'s header gives), so row (b) is `it.live` with `Effect.sleep("30 millis")`, and AX-06's clock clause does not reach it. On the base the row fails at its first assertion (right after the subject leaves), so the post-turn assertion is written but is not reached until the fix.

## The metric read for row (f)

`Effect.runSync(Metric.value(hydrationRechecksTotal)).count`, taken before and after the subject write, asserted equal as the first assertion, then the reports empty, then the decision not the seed. No `"qadi_…"` literal is written (`METRIC_ID_LITERAL_BUDGET` untouched). It is a delta because the writer is off fiber and updates the default registry, which the test cannot scope.

## Task Commits

1. Task 1: `472dfaf2` test(103-02): a seed is read by another subject and after its subject leaves
2. Task 2: `09097eac` test(103-02): a provider shows a seed hydrated for another subject
3. Task 3: `6e787d45` docs(103-02): the failing text on the base and the red window

## Deviations from Plan

None - plan executed exactly as written. No existing test's title, assertion, expected value or setup changed (the one approved amendment in `SeededQuestion.test.ts` belongs to the fix plan, not this one).

## Flagged assumption

SEED-01's two defects are taken to be covered by rows (a) and (b); rows (c) to (f) and the provider rows come from D-10 and D-12. A same-id subject whose grants changed, and the render in which the provider's prop changes, are not asserted RED here (both out of scope in CONTEXT).

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- `SeededQuestion.test.ts`, `QadiProvider.seed.test.tsx`, `103-red-window.mjs`, `103-RED-EVIDENCE.md`: present.
- `472dfaf2`, `09097eac` and `6e787d45` are ancestors of HEAD.
- `git diff --stat b84c3feb..HEAD -- packages/react/src` is empty; `tsc -p tsconfig.test.json --noEmit` is clean.
- `103-red-window.mjs --open spend,provider packages/react` exits 0 with `open: spend :: 6 failing` and `open: provider :: 2 failing`.
