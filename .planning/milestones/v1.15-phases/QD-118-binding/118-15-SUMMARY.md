---
phase: QD-118-binding
plan: 15
subsystem: effect-ui-recheck
status: complete
tags: [effect-ui, hydration, recheck, RecheckOnAdoption, RecheckDecisions, onSeedSuperseded, seeds]
requires:
  - phase: QD-118
    provides: plan 14's gates, plan 09's decision layer and its seeds, the hydration drift canary that found the adoption edge
provides:
  - "RecheckOnAdoption: a component the app places once; on a hydrated page only, its init Command invalidates QadiDecision by query once after adoption"
  - "RecheckDecisions: a Command.Service with no arguments whose invalidates is () => [QadiDecision]"
  - "SeedSuperseded and decisionLayer's client-role onSeedSuperseded option, counted by core's hydrationRechecksTotal and hydrationMismatchesTotal"
  - "StartupRecheck.test.ts (happy-dom, two roles) and Recheck.test.ts (TestHost)"
affects: [page-state plan (the marker query's entry must be accepted by readPageState), EUI-10 verification]

requirements-completed: [EUI-10]

plan_head_before: 5ad8b114f9a525ec7a680619112835f4b74e5c85
plan_head_after: dc8dbbf36201615ab66735eae950321114f317d5
actuals:
  tokens: 59000
  tasks: 3
  commits: 5

tech-stack:
  added: []
  patterns:
    - "A startup edge on a hydrated page is a component's init Command; a layer has no query cache at build and cannot issue one"
    - "Hydrated-only is a package-private marker query the server role answers 'server', peeked (never fetched) by the Command"
    - "A seed is the keyed answer an entry holds before the client's own fetch; the client's own answers are keyless"

key-files:
  created:
    - packages/effect-ui/src/Recheck.ts
    - packages/effect-ui/test/Recheck.test.ts
    - packages/effect-ui/test/hydration/StartupRecheck.test.ts
  modified:
    - packages/effect-ui/src/DecisionLayer.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - packages/effect-ui/README.md
    - .changeset/effect-ui-binding.md
    - spec/overview.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "owner decision D-13a (2026-12-03, Option A): the startup re-check is a root component the app places once, not a layer"
  - "Hydrated-only is detected with a marker query the server answers, peeked by the Command; a fresh page reads no 'server' and never invalidates"
  - "The re-check counters move after a successful evaluation only, so a restarted or failed fetch is not counted"

duration: about 75 minutes (after the owner decision)
completed: 2026-12-03
---

# Phase QD-118 Plan 15: Re-checking decisions Summary

A hydrated page re-checks every seed once after adoption through `RecheckOnAdoption`, a component the app places once, and reports each seed whose verdict changed through `onSeedSuperseded`.

## The startup mechanism, as built

The app places `RecheckOnAdoption(h, { props: {} })` once under its root. It renders an empty text node and holds no state. Its `init` Command (`StartupRecheck`) is issued after every hydrated instance adopted and with the fetch-free window closed, which is the first public edge after adoption. In the client role the Command peeks the package-private `HydrationMarker` query without fetching; only when that entry is a settled `"server"` (the server role answered it and it travelled in page state) does it call `QadiDecision.invalidate()`, by query and never by `Tag`. The invalidation refetches every watched hydrated entry and flags every other shipped entry, so a gate first watched later refetches on its first watch. The client role's fetcher reads the keyed seed its entry holds before evaluating (`heldSeed`, through `currentDecision(held, key)` and `isSeeded(...) && subjectKey !== undefined`), and once its own answer is in counts `hydrationRechecksTotal`; when `permits` differs it counts `hydrationMismatchesTotal` and calls `onSeedSuperseded({ policy, resource, seeded, decided })`. `decisionLayer` provides the marker and the Commands per role; the server role's Command never invalidates. An app that does not place the component leaves its seeds un-rechecked until they go stale (T-118-39); BEH-QD-891 and BEH-QD-895 and the README now say so.

## Owner decision D-13a

The plan put the re-check in the layer. The adoption-edge prototype showed a layer has no query cache at build and runs before adoption, and the only public edges are component-issued. The owner chose Option A (a root component), recorded as D-13a (commit 5ad8b114). `RecheckDecisions`, `onSeedSuperseded`, `SeedSuperseded` and the counters stay as planned.

## How hydrated-only is detected

A fresh page plus an unconditional invalidation restarts and doubles the fetches already in flight, so the Command must know the page was hydrated. The marker is a `Query.Service` (`qadi/HydrationMarker`, `staleTime: "Infinity"`) answered `"server"` by the server role and `"client"` by the client role. Hydration restores the server's settled entry; a fresh page has no entry or its own `"client"`. The Command reads it with `peek` (no fetch) and matches `Success` with value `"server"`. Pinned both ways: "a page with no seed issues no startup re-check fetch" (hydrated, no gates) and "issues no startup re-check fetch: the one decision is asked once" (not hydrated; one `watch` fetch, counter unmoved).

## Task commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 RED | f7b7a086 | test(118-15): a hydrated page re-checks each seed once after adoption (red) |
| 1 GREEN | 6bffacba | feat(118-15): the client re-checks every hydrated seed after adoption |
| 2 RED | 93eaf195 | test(118-15): RecheckDecisions re-checks every watched decision (red) |
| 2 GREEN | e0184540 | feat(118-15): RecheckDecisions, and the late gate re-checked |
| 3 | dc8dbbf3 | docs(118-15): record re-checking |

The final metadata commit (SUMMARY, STATE, ROADMAP, REQUIREMENTS) follows this file.

## RED evidence

Task 1 (`reports/118-15-red1.tap`, scaffold with a no-op re-check): "every hydrated seed is re-checked once after adoption and the changed one is reported" failed with `expected +0 to equal 3` (no re-check fetch was issued), and "an answer that agrees with its seed reports nothing" failed the same way. Both ran the full two-role hydration and failed on the planned count assertion.

Task 2 (`reports/118-15-red2.tap`, scaffolded `RecheckDecisions` listing no `invalidates`): "issuing RecheckDecisions re-fetches every watched decision" failed with `expected 1 to equal 2`, and "Query.invalidatesEntry says a mutation listing QadiDecision covers a decision entry" failed with `expected false to be true`. `gsd-tools check tdd-red-evidence` reported `RED_EVIDENCE_OK` (`target_test_failed`). The mutation, nothing-listed and fresh-page tests passed in that RED, as they characterise the test command's own `invalidates` and Task 1's behaviour. GREEN: all pass; the whole effect-ui project is 14 files, 158 tests; the staged-page tests were run three times for stability.

## Verification

`pnpm check:pr`, in the foreground, `reports/118-15-check-pr.log`, ran once and passed (the known `EngineAgreement.test.ts` timeout did not occur, so no rerun). Last lines:

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Deviations from Plan

**1. [Rule 1 - Bug] `invalidates` is a function of the args.** The plan's `invalidates: [QadiDecision]` fails at run time (`invalidates is not a function`). Used `invalidates: () => [QadiDecision]`. Commits e0184540.

**2. [Rule 3 - Blocking] `RecheckOnAdoption` is not headless.** A headless placement with `view: () => undefined` does not typecheck (`Content<never, never>`). It is a regular component with `view: (h) => h.text("")`. Commit 6bffacba.

**3. [Rule 1 - Bug, in the test] The client layer must outlive adoption.** After RED, the test provided the client layer only around `hydrateEffect`, whose return closed the layer scope and interrupted the three fetches (three `FetchStarted`, zero evaluations). The layer is now provided around the whole client section. Commit 6bffacba.

**4. Mechanism changed by the owner (D-13a)**, described above; not a deviation from the owner's instruction.

No existing expectation, budget row, rule or pin changed. No new NOT_CALLABLE_PIN_BUDGET row: no new type-test file.

## Notes for later plans

- `readPageState` handles `~query["qadi/Decision"]` strictly. The `~query["qadi/HydrationMarker"]` entry is other content and must be accepted by it, or the marker will read as refused and a hydrated page will not re-check.
- The test for a gate that leaves and returns asserts the trigger sequence `invalidation, invalidation, watch`: the entry with no watcher at the edge is flagged and asked on its first watch.

## Known Stubs

None.

## Threat Flags

None. The marker holds the literal `"server"` or `"client"`, nothing secret.

## Self-Check: PASSED

Created files exist (`Recheck.ts`, `Recheck.test.ts`, `StartupRecheck.test.ts`); commits f7b7a086, 6bffacba, 93eaf195, e0184540 and dc8dbbf3 are ancestors of HEAD.
