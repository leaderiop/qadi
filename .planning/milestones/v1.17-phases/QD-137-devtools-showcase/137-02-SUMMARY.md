---
phase: QD-137-devtools-showcase
plan: 02
subsystem: example-nextjs
status: complete
tags: [example, devtools, client-log, diagnostics, truth-corrections]
requires: []
provides:
  - "examples/nextjs-newsroom/src/client/Dock.tsx: the dock handed the page's own clientLog as its source"
  - "devtoolsServer({ services: ports }) in the example, so the diagnostics route reports the real ports"
  - "the review row's label: \"you have not reviewed it for legal\""
affects: [137-07]
key-files:
  created:
    - examples/nextjs-newsroom/src/client/Dock.tsx
    - examples/nextjs-newsroom/test/dock-source.test.tsx
    - examples/nextjs-newsroom/test/devtools-services.test.ts
  modified:
    - examples/nextjs-newsroom/src/ui/Shell.tsx
    - examples/nextjs-newsroom/src/server/layer.ts
    - examples/nextjs-newsroom/src/client/Divergent.tsx
    - examples/nextjs-newsroom/src/domain/policies.ts
    - examples/nextjs-newsroom/src/server/ports.ts
    - examples/nextjs-newsroom/app/edge/divergent/page.tsx
    - examples/nextjs-newsroom/README.md
decisions:
  - "The dock-source test answers every fetch with 403, so a Client row can only come from the in-process source"
metrics:
  tasks: 3
  commits: 5
  completed: 2026-12-23
actuals:
  tokens: 2200
  tasks: 3
  commits: 5
commits: 5
plan_head_before: d3fc049d8cbe3dcbf32da3667034b3936e598c10
plan_head_after: c5ebdadcee4bd684aebfe00e38a66112a22add6a
---

# Phase 137 Plan 02: The newsroom does what its pages say Summary

The newsroom's dock now reads the server's stream and the page's own client log, its diagnostics route names the real ports, and the five statements the spike found false are corrected.

`BASE` is `d3fc049d8`. The range `BASE..c5ebdadce` also holds the commits of plans 01 and 03, which ran at the same time in the same worktree; `commits: 5` counts the `(137-02)` commits only.

## For plan 07's manifest

The review row's label, exactly: `you have not reviewed it for legal`.

The server's wiring reading, as `/api/__diagnostics` answers it (read through the route in vitest; the Services tab was not looked at in a browser):

| Port or service | Name | Defaulted |
|---|---|---|
| AttributeResolver | `newsroom directory (timing out) (retrying) (bounded 8)` | no |
| DecisionHistory | `decisionHistoryFromEvents (timing out)` | no |
| RelationshipResolver | `relationshipResolverFromEdges` | no |
| CustomPredicate | `CustomPredicateNone` | yes |
| SignatureHistory | `SignatureHistoryNone` | yes |
| EvaluationId | `EvaluationIdLive` | not reported |
| CurrentSubject, DecisionCache, DecisionSink | present, no name | not reported |

Inside the provider the dock also samples the browser's wiring; the server's reading wins field by field (`mergeReading`), so this table is what the tab shows.

## Tasks

| Task | RED | GREEN |
|---|---|---|
| 1 Client rows in the Log (tracer) | `expected [] to include 'Client'` with `Dock` mounted without the source | 4 files, 19 tests; tracer gate re-run after the commit, green |
| 2 Services reading names the ports | `the wiring was not read: NotHanded` | 3 files, 23 tests; `devtools-routes.test.ts` unchanged |
| 3 Every sentence matches | | see the final run |

## Final run

Started 11:05:03 on 2026-12-23, after `137-01-SUMMARY.md` was committed (`d327ba3ad`, 11:04:58), on the tree that became `c5ebdadce`:

- `pnpm --filter @qadi/example-nextjs typecheck`: clean.
- `vitest run --root examples/nextjs-newsroom --exclude test/SandboxBundle.test.ts`: 12 files, 79 tests passed.
- `node scripts/check-house-style.mjs`: 1357 files clean.
- Both old phrases (`known discrepancy`, `legal has not signed`): none left in `src`, `app` or `README.md`.
- Gate 11 (`node scripts/check-dod-table.mjs`), before the last commit: 36 steps match.
- `git diff --stat BASE..HEAD -- examples/nextjs-newsroom/test examples/nextjs-newsroom/e2e`: the two new files only.
- The region comments around `canPublishArticle` are unchanged; the region gains one comment line, so the walkthrough's excerpt gains it too.

## Commits

- `db9dc7b07` test(137-02): a browser decision shows in the newsroom dock's Log as a Client row
- `8fdd7c78c` feat(137-02): the newsroom's dock is handed the page's own client log
- `276137a42` test(137-02): the newsroom's diagnostics reading names its real ports
- `7f8b5e637` feat(137-02): the newsroom hands its ports to devtoolsServer
- `c5ebdadce` fix(137-02): every sentence of the newsroom says what it does

## Deviations from Plan

**1. [Test-first] Tasks 1 and 2 are a test commit and a feat commit each**, so there are five commits rather than three.

**2. [Rule 2, D-08] One README sentence beyond the plan's list.** Finding 10 said the wiring report is given `browserLayer`; it now adds that with a `url` the server's reading is the one the Services tab shows.

**3. Commit trailer is `Claude Sonnet 5.6`**, the model that ran, as the session's attribution instruction states; the brief says 5.5.

## Notes for the next plans

- **E2E was not run** (the plan has no build or server step). Every page with the dock now lists `Client` rows beside `Server` rows. Read but not run: `decision-log.spec.ts` and `ssr.spec.ts` count after filtering to Server, and `dev/remedies.spec.ts` filters to `yasmine` before taking a DENY row.
- DEVX-01 is left unmarked in REQUIREMENTS.md: the page that tells the stories is a later plan.
- STATE.md and ROADMAP.md are left to the orchestrator.

## Auth gates

None.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register. T-137-08 is held by `devtools-services.test.ts`, which asserts a 403 for a subject without `devtools:read`.

## Self-Check: PASSED

The three created files exist; the five commits are ancestors of HEAD on `website`.
