---
phase: QD-118-binding
plan: 04
subsystem: effect-ui-prototypes
tags: [effect-ui, prototype, drift-canary, query-many, request-resolver, tstyche]

requires:
  - phase: QD-118
    provides: plan 03's scaffolded package, plan 01's Prototype outcomes table and BEH-QD-891
provides:
  - "v4-ui-smoke.test.ts: the peerUi drift line and a bare Query.Service fetched through Query.layer"
  - "v4-ui-smoke.tst.ts: dropPrevious refused on a queryMany entry, restore: false accepted"
  - "Prototype (a) and (b) outcomes recorded in spec/behaviors/35-effect-ui.md, both on the 'as read / yes' branch"
  - "The namespace-import rule exempts effect/ui and effect/ui/testing under packages/effect-ui/"
affects: [QD-118 plans 05 onward: every effect-ui file imports effect/ui by name; decisions() may rely on Effect.request batching; decisionAt reads None and Initial as Pending]

actuals:
  tokens: 9500
  tasks: 3
  commits: 4
plan_head_before: b351df697101fd98272f20dc8075d8e0661f6d3d
plan_head_after: fd17d3c4787ec1163c5765597cae83fb83c71d96

tech-stack:
  added: []
  patterns: ["a prototype is a committed test against a bare Query.Service, deleted when the real layer's test pins the outcome", "a mounted TestHost tree owns its cache: read fetches from root.fetches(), not TestQuery.fetches"]

key-files:
  created:
    - packages/effect-ui/test/v4-ui-smoke.test.ts
    - packages/effect-ui/test/v4-ui-smoke.tst.ts
    - packages/effect-ui/test/prototypes/ResolverWindow.test.ts
    - packages/effect-ui/test/prototypes/QueryManySwitch.test.ts
  modified:
    - packages/effect-ui/package.json
    - pnpm-lock.yaml
    - scripts/check-house-style.mjs
    - AGENTS.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "Prototype (a): yes. 152 fetches start in one render pass (spread 0 ms) and reach one grouped resolver (setDelay 5 millis, batchN 100) as two batches, 100 and 52; the window stays 5 ms, no BEH-QD-891 number amended"
  - "Prototype (b): as read. After a subject switch get(oldArgs) is None and each new key is Initial and waiting, mid-flight or settled; an old key's result never survives under a new key; restore: false is accepted on queryMany"
  - "The version-range check uses effect/SemVerRange (parseUnsafe, matches), not a module-local satisfiesTilde"
  - "[Rule 3] decided autonomously by the orchestrator: [no-named-effect-submodule-import] exempts exactly effect/ui and effect/ui/testing under packages/effect-ui/ (D-07); every existing refusal unchanged"

requirements-completed: []

coverage:
  - id: D1
    description: "Drift canary: installed effect satisfies the peerUi range (the range check itself pinned) and a bare Query.Service fetches through Query.layer"
    requirement: EUI-13
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/v4-ui-smoke.test.ts#the installed effect satisfies the peerUi range; #a Query.Service fetches through Query.layer and passes its args"
        status: pass
    human_judgment: false
  - id: D2
    description: "Prototype (a): one resolver window per page, observed and recorded"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/prototypes/ResolverWindow.test.ts (3 tests)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Prototype (b): the queryMany switch, restore: false accepted, dropPrevious refused"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/prototypes/QueryManySwitch.test.ts (4 tests)"
        status: pass
      - kind: other
        ref: "pnpm test:tstyche (v4-ui-smoke.tst.ts; negative pin shown to fail without dropPrevious)"
        status: pass
    human_judgment: false
  - id: D4
    description: "The namespace-import rule's exemption and its five plants"
    verification:
      - kind: other
        ref: "node scripts/check-house-style.mjs ([no-named-effect-submodule-import-self-test]; three temporary edits each made a plant fail)"
        status: pass
    human_judgment: false
duration: 14min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 04: The resolver-window and queryMany-switch prototypes Summary

**Both binding-rule prototypes ran as committed tests before any binding code and both took the expected branch: a page's fetches reach one 5 ms grouped-resolver window as two batches, and a `queryMany` shows `None` and `Initial` after a subject switch; the `effect/ui` drift canary pins the `peerUi` range.**

## Performance

- **Duration:** 14 min
- **Started:** 2026-12-03T10:24:00Z (approximate)
- **Completed:** 2026-12-03T10:38:27Z
- **Tasks:** 3
- **Files:** 4 created, 7 modified

## Accomplishments

- `v4-ui-smoke.test.ts`: "the installed effect satisfies the peerUi range" reads `effect/package.json` and `pnpm-workspace.yaml`'s `peerUi` block (through `FileSystem` and `Path` from `@effect/platform-node`'s layers) and checks them with `SemVerRange.matches`, pinning `~4.2.0` against 4.3.0 (refused) and 4.2.9 (admitted); "a Query.Service fetches through Query.layer and passes its args" uses `staleTime`, `idleTimeToLive` and a function-form `refetchInterval`.
- `prototypes/ResolverWindow.test.ts` (prototype a): see Observed behaviour.
- `prototypes/QueryManySwitch.test.ts` (prototype b): see Observed behaviour.
- `v4-ui-smoke.tst.ts`: `Component.define` is callable with a `queryMany` entry (`restore: false`) and a `query` entry carrying `dropPrevious: true`, and not callable with `dropPrevious` on a `queryMany` entry. The negative pin was shown to fail when `dropPrevious` is removed from it.

## Observed behaviour (later plans read these)

- **(a) Resolver window: yes.** One `queryMany` of 150 keys plus two single entries started 152 fetches in one render pass, all at the same host clock time (spread 0 ms); the fetchers' requests reached the one grouped resolver (`makeGrouped`, `setDelay("5 millis")`, `batchN(100)`) as two batches, 100 and 52: the first ran when the hundredth request arrived, before the window elapsed, and the other 52 after the 5 ms window. An empty `queryMany` issued no fetch and no batch. `decisions()` may rely on `Effect.request` batching; the window stays 5 ms. A mounted tree owns its cache, so a test reads fetches from `root.fetches()` (entries carry `at`); `TestQuery.fetches` reads a standalone cache and stays empty under a mount.
- **(b) queryMany switch: as read.** After the shared subject changes, `KeyedResults.get(oldArgs)` is `None` and each new key's `KeyedEntry.result` is `Initial` and waiting, whether the old keys had settled or were still in flight; when the new keys settle they read `Success`. An old key's `Success` is never offered under a new key. `restore: false` is accepted on a `queryMany` entry, so no deviation. `dropPrevious` on a `queryMany` entry is a type error. So `decisionAt` reads `None` and `Initial` as `Pending` and anything else through `outcomeOf`, with no extra subject-differs rule.

## NOT_CALLABLE_PIN_BUDGET

One row added, owner-approved as a new-package row: `"packages/effect-ui/test/v4-ui-smoke.tst.ts": { callable: 1, constructable: 0 }`, with its AGENTS.md section 6 row ("`dropPrevious` is refused on a `queryMany` entry: plain return"). The positive pin on an exported option type the plan preferred is not available: the option type behind the refusal (`DropPrevious`) is not exported from `effect/ui`.

## Task Commits

0. **Rule change (before Task 1, decided by the orchestrator):** `2a39a9f4` (fix)
1. **Task 1: drift canary (tracer)** - `3565823b` (test)
2. **Task 2: prototype (a)** - `23138226` (test)
3. **Task 3: prototype (b), dropPrevious pin, records, budget row** - `fd17d3c4` (test)

Trailer check printed `1` after each commit. Tracer gate: Task 1's `<verify>` (vitest, typecheck, house-style) passed end to end before Task 2 started.

## Evidence

`pnpm check:pr` last lines (`reports/118-04-check-pr.log`):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

First run exited 0 (no `EngineAgreement.test.ts` timeout this time). The lockfile diff adds three importer lines (`@effect/platform-node` under `packages/effect-ui`) and zero `+.*resolution:` lines. `git status --porcelain packages/effect-ui/src` printed nothing.

## Deviations from Plan

**1. [Rule 3 - Blocking] decided autonomously by the orchestrator: [no-named-effect-submodule-import] exempts exactly `effect/ui` and `effect/ui/testing` under `packages/effect-ui/` (D-07); every existing refusal unchanged**
- **Found during:** Task 1 (`node scripts/check-house-style.mjs` refused `import { Query } from "effect/ui"`; the rule had no exemption for the named form AGENTS.md section 1 and BEH-QD-889 require; the rule gap predates this plan)
- **Fix:** the loop skips a match only when the file is under `packages/effect-ui/` and the specifier is exactly one of the two; five planted self-tests (`[no-named-effect-submodule-import-self-test]`): named `effect/ui` and `effect/ui/testing` in effect-ui accepted; named `effect/Effect` and `effect/ui/Query` in effect-ui and named `effect/ui` in `packages/react/src` refused. Each plant was shown to bite by a temporary edit (no exemption: the two accepted plants fail; any specifier in effect-ui: the two effect-ui refusals fail; any package: the react plant fails), then the edit was reverted. The rule's header paragraph and BEH-QD-889's "Pinned by" text name the exemption; the spec document was revised.
- **Files modified:** `scripts/check-house-style.mjs`, `spec/behaviors/35-effect-ui.md`
- **Committed in:** `2a39a9f4`

**2. [Plan wording] `satisfiesTilde` is `effect/SemVerRange`**
- The plan asks for a module-local `satisfiesTilde`; the installed `effect` ships `SemVer` and `SemVerRange`, so the check uses `SemVerRange.parseUnsafe` and `matches` (the owner's prefer-Effect-native rule). The two pinned assertions are unchanged.

**3. [Plan wording] fetches are read from the root**
- The plan names `TestQuery.fetches`; a mounted `TestHost` tree owns its cache and `TestQuery.fetches` stays empty under it, so the prototype reads `root.fetches()` (the log's `FetchStarted` entries, with `at`). Recorded in the outcome row.

**Total deviations:** 1 auto-fixed (Rule 3), 2 plan-wording notes. **Impact:** no existing expectation, budget row, rule exemption or plant changed beyond the one new exemption and its plants.

## Issues Encountered

None. `pnpm test:tstyche` and `pnpm check:pr` were green on their first runs after the final edits.

## Known Stubs

None. The two prototype files are intentional and are deleted when the batcher's and the readers' own tests pin their outcomes.

## Threat Flags

None. T-118-10: the `peerUi` line fails on any installed `effect` outside `~4.2.0`. T-118-11: prototype (b) records that no old result survives a switch. T-118-SC: `@effect/platform-node` was already in the lockfile; no new `resolution:` line.

## Next Phase Readiness

- Plans 05 onward import `effect/ui` and `effect/ui/testing` by name; the rule now allows exactly that.
- The batcher plan rewrites prototype (a) through the real layer and deletes `ResolverWindow.test.ts`; the readers' plan does the same for `QueryManySwitch.test.ts`.
- EUI-04 and EUI-13 are not marked complete here: 118-06 and 118-19 declare them last.

## Self-Check: PASSED

Created files exist; commits `2a39a9f4`, `3565823b`, `23138226`, `fd17d3c4` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` passes.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
