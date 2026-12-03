---
phase: QD-118-binding
plan: 19
subsystem: effect-ui-docs
status: complete
tags: [effect-ui, docs, website, changesets, drift-canary, upgrade-guide]
requires:
  - phase: QD-118
    provides: the binding, its tests and its acceptance features (plans 01 to 18)
provides:
  - "website page docs/packages/effect-ui.md with seven compiled sections and a sidebar entry under Packages"
  - "README packages row, package README pointing at the page, four 0.13 upgrade-guide sections"
  - "drift canary pins for every effect/ui behaviour the binding's source relies on"
  - "final changesets naming every public export of @qadi/effect-ui, subjectState, the depth bound, keyless reply rows and PolicyRefOf"
affects: [phase 119 example app, release notes]

requirements-completed: [EUI-13]

plan_head_before: a29302f29cb9fff5e36911bd46717df4b6887864
plan_head_after: bfe061b20e860509062995acc7d0da953b9cc30f

actuals:
  tokens: 45000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A docs fence that places RecheckOnAdoption and branches readPageState on Adopt/Fresh, calling container.replaceChildren() before BrowserHost.mountEffect"
    - "A drift canary pin pairs each behaviour with its control (invalidates vs lists nothing, dropPrevious vs without, restore: false vs the default)"

key-files:
  created:
    - apps/website/src/content/docs/docs/packages/effect-ui.md
  modified:
    - apps/website/astro.config.mjs
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - README.md
    - packages/effect-ui/README.md
    - packages/effect-ui/test/v4-ui-smoke.test.ts
    - packages/effect-ui/test/v4-ui-smoke.tst.ts
    - .changeset/effect-ui-binding.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The docs state the six owner-required facts: RecheckOnAdoption placed once, replaceChildren before mountEffect, invalidates as a function, the policy tie not reaching Can/Cannot, a decisions allow is presentation, isVisible as the safe reader"
  - "The three other changesets (testing-subject-state, core-decisions-wire, core-policy-catalog) already named subjectState, the depth bound with keyless reply rows, and PolicyRefOf, so only effect-ui-binding.md was edited"
  - "The new type pins are positive only, so NOT_CALLABLE_PIN_BUDGET and AGENTS.md's table are unchanged"

duration: about 12 min
completed: 2026-12-03

coverage:
  - id: D1
    description: "Website page with compiled examples for the subject, asking, reading, Can and Cannot, evaluation, re-checking and the server render, listed in the sidebar"
    requirement: EUI-13
    verification:
      - kind: other
        ref: "pnpm spec:website-examples (103 blocks compile); pnpm website (page built at docs/packages/effect-ui/index.html)"
        status: pass
    human_judgment: false
  - id: D2
    description: "README row, package README pointer and four 0.13 upgrade sections"
    requirement: EUI-13
    verification:
      - kind: other
        ref: "grep -c '^## 0.13: ' upgrading.md rose 34 to 38; pnpm website"
        status: pass
    human_judgment: true
    rationale: "Whether the prose reads well for an app author is a judgement no test makes"
  - id: D3
    description: "Drift canary completeness: a pin for every effect/ui behaviour the source relies on"
    requirement: EUI-13
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/v4-ui-smoke.test.ts (pnpm vitest run --project effect-ui, 186 passed)"
        status: pass
      - kind: other
        ref: "packages/effect-ui/test/v4-ui-smoke.tst.ts (pnpm test:tstyche)"
        status: pass
    human_judgment: false
  - id: D4
    description: "Final changesets with no version bumped"
    requirement: EUI-13
    verification:
      - kind: other
        ref: "pnpm spec:publish (10 packages agree on 0.12.0); git diff 64d2c64f on four package.json files shows 0 version lines"
        status: pass
    human_judgment: false
---

# Phase QD-118 Plan 19: Documentation, drift canary and final changesets Summary

**The binding has a website page whose seven compiled sections cover every public name, a README row, four 0.13 upgrade sections and a drift canary that pins every `effect/ui` behaviour its source uses, and `pnpm check:pr` exits 0.**

## Performance

- **Duration:** about 12 min
- **Started:** 2026-12-03T18:17:21Z
- **Completed:** 2026-12-03T18:29:26Z
- **Tasks:** 3
- **Files:** 1 created, 9 modified

## Accomplishments

- `apps/website/src/content/docs/docs/packages/effect-ui.md`: the first gate (catalog, `decisionLayer`, `remoteEvaluation` with `DECISIONS_ROUTE_PATH`, `Can`), then the subject (`SetSubject` with a caller-supplied key, `subjectInitialValue`, `qadiReads`), asking (`decision`, `decisions`, `projectFor` and its typed refusal; a hand-written entry is not covered), reading (the `gate` table, `isAllowed`, `visibleOf`, `isVisible`, `decisionAt`), `Can` and `Cannot` (the policy tie does not reach their props), evaluation (remote is the browser's choice, local opt-in, `disclose` development-only), re-checking (`RecheckOnAdoption` once under the root, a mutation with `invalidates: () => [QadiDecision]`, `Query.invalidatesEntry`, `RecheckDecisions`, `onSeedSuperseded`) and the server render (`readPageState`'s one-line branch with `container.replaceChildren()` first). No fence reads a decision result raw.
- Sidebar entry after the `@qadi/react` group; `README.md` row; `packages/effect-ui/README.md` points at the page and states the `replaceChildren` rule.
- Upgrade guide: `## 0.13: a new package, @qadi/effect-ui`, `## 0.13: a resource deeper than its room in a decisions request is refused` (says `MAX_DECODE_DEPTH` minus 3), `## 0.13: a decisions reply row that carries a subject key is malformed`, `## 0.13: PolicyCatalog.ref returns PolicyRefOf`. The `## 0.13: ` count went from 34 (base commit `a29302f2`) to 38.
- Drift canary: five new runtime pins and two positive type pins, each with its control.

## API to pin audit

The audit command (`/usr/bin/grep -ohE "\b(Query|Command|Component|UiAtom|Renderer)\.[A-Za-z]+" packages/effect-ui/src/*.ts | sort -u`, widened to `UiSchema`) names these APIs. Every title below is a test in `packages/effect-ui/test/`; new pins are marked **new**.

| `effect/ui` API the source names | Pin (file, test title) |
| --- | --- |
| `Query.Service` with `staleTime`, `idleTimeToLive`, function-form `refetchInterval` | `v4-ui-smoke.test.ts`: "a Query.Service fetches through Query.layer and passes its args" |
| `Query.Service` fetcher `Effect.interrupt` (guards in `decisionLayer`) | `v4-ui-smoke.test.ts`: "an Effect.interrupt in a fetcher is an interrupt alone and stores nothing under the entry" **new** |
| `query` entry `dropPrevious` | `v4-ui-smoke.test.ts`: "dropPrevious shows Initial under the new args, where without it the last Success is kept waiting" **new**; `v4-ui-smoke.tst.ts`: "a queryMany entry takes restore: false and refuses dropPrevious, which only a query entry takes" |
| `query` entry `restore: false` | `v4-ui-smoke.test.ts`: "keeps its result out of the history entry, where an entry without it is saved" **new** (control: the default entry is saved); the `.tst.ts` title above |
| `Query.Cache` (the fetcher's requirement) | `v4-ui-smoke.test.ts`: "a Query.Service fetches through Query.layer ..."; `hydration/v4-ui-smoke.hydration.test.ts`: "an adopted query entry causes no client fetch inside the fetch-free window" |
| `Query.invalidatesEntry` | `v4-ui-smoke.test.ts`: "Query.invalidatesEntry answers true for a listed query under any args and false for a command that lists none" **new**; `v4-ui-smoke.tst.ts`: "Query.invalidatesEntry takes a run that lists a query, the query and that query's args" **new** |
| `Command.Service` `invalidates` (re-fetch of watched entries) | `v4-ui-smoke.test.ts`: "a Command.Service whose invalidates lists a query re-fetches the watched entries of that query" **new**, "a Command.Service that lists nothing re-fetches nothing" **new**; `hydration/v4-ui-smoke.hydration.test.ts`: "refetches each watched hydrated entry once ..." (the by-query invalidation) |
| `Command.Service` as the adoption edge | `hydration/v4-ui-smoke.hydration.test.ts`: "an init Command starts once, after every hydrated instance adopted, with the window closed" |
| `Component.define` headless with `parts` and `reads` | `v4-ui-smoke.test.ts`: "a headless component's parts read its own query and reads, and the consumer's view renders them", "Story parts build a headless component's parts from a model and props alone" |
| `Component.KeyedResults` | `v4-ui-smoke.tst.ts`: "Component.KeyedResults is what a queryMany entry's results are read through, and it has get" **new** |
| `Renderer.State` (the page-state envelope) | `v4-ui-smoke.test.ts`: "a query whose success holds Schema.Redacted is left out of ~query, and its reader is deferred"; `hydration/v4-ui-smoke.hydration.test.ts`: "hydrating a page whose state was altered" (four titles) |
| `UiAtom.share` of a read-only atom | `v4-ui-smoke.tst.ts`: "UiAtom.share of a read-only atom returns a Shared with no set, which a writable atom's Writable has"; `v4-ui-smoke.test.ts`: "a reader of a shared value whose schema holds Schema.Redacted is not deferred" |
| `UiSchema.TaggedEnum` | used by every component in `v4-ui-smoke.test.ts` and `.tst.ts`; `RecheckOnAdoption`'s own message pinned in `hydration/v4-ui-smoke.hydration.test.ts` |
| The `peerUi` line | `v4-ui-smoke.test.ts`: "the installed effect satisfies the peerUi range" (also pins `~4.2.0` refusing 4.3.0 and admitting 4.2.9) |

## Changesets

- `.changeset/effect-ui-binding.md` (`@qadi/effect-ui`, minor): reworded "adds" to "exports", now names `DecisionArgs`, `DecisionLayerOptions`, `DecisionEvaluation`, `PageStateReading` and the `onSeedSuperseded` option beside the names it already carried; a loop over all 33 public names in `packages/effect-ui/src/index.ts` finds each in the file.
- `.changeset/testing-subject-state.md` (`@qadi/testing`): already names `subjectState({ key?, subject? })`; unchanged.
- `.changeset/core-decisions-wire.md` (`@qadi/core`): already names the resource depth bound (`MAX_DECODE_DEPTH` minus 3) and the keyless reply row; unchanged.
- `.changeset/core-policy-catalog.md` (`@qadi/core`): already names `PolicyRefOf`; unchanged.
- No version was bumped (`pnpm spec:publish`: 10 packages agree on 0.12.0), and `changeset version` was not run.

## Task Commits

1. **Task 1: the website page's first example and sidebar entry** - `52fe0aaf` (docs)
2. **Task 2: the rest of the page, README row, upgrade sections** - `b8790c1b` (docs)
3. **Task 3: drift canary completeness, changeset, traceability rows** - `bfe061b2` (test)

**Plan metadata:** the commit that adds this file (docs: complete plan)

## Verification

- `pnpm spec:website-examples`: 103 blocks compile (95 at the start of Task 1 after the first fence; no raw decision read).
- `pnpm website`: 46 pages built, including `docs/packages/effect-ui/index.html`.
- `pnpm vitest run --project effect-ui`: 17 files, 186 tests pass. `pnpm test:tstyche`: 104 files pass. `pnpm spec:publish`: agrees on 0.12.0.
- `pnpm check:pr` (first run, no flake): `reports/118-19-check-pr.log` last lines:

```
[run-check 18/18] pnpm surface:self-test
surface-diff self-test: 25 passed
run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

## Decisions Made

- The new type pins are positive only: a negative callable pin would change `NOT_CALLABLE_PIN_BUDGET`'s row for `v4-ui-smoke.tst.ts` and AGENTS.md section 6's table, an existing row the plan does not authorize changing.
- The `invalidates` "a plain array fails at run time" fact is stated in the docs and guarded by the type (`invalidates` is a function of the args); no run-time failure pin was added, as it would need a deliberately ill-typed call.

## Deviations from Plan

None - plan executed exactly as written. (Task 3's "add a pin for any API without one" found the four named APIs lacked a runtime pin and added them; two further pins, the `Component.KeyedResults` and positive `invalidatesEntry` type pins, were added for completeness.)

## Issues Encountered

None. The first fence batch, the changed pins and `check:pr` each passed on the first full run; two new smoke pins needed one `TestHost.settle` before `TestClock.adjust` (the fetch starts at the first settle), a test-authoring fix.

## Known Stubs

None.

## Threat Flags

None. The docs add no endpoint, auth path or schema; T-118-49 (presentation-only stated), T-118-50 (`disclose` marked development-only twice) and T-118-51 (every used API has a pin) are mitigated as planned.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

All 13 EUI requirements are now complete. The orchestrator runs the full `pnpm check` (mutation included). Phase 119 (the example app) can link the website page.

## Self-Check: PASSED

- Created file `apps/website/src/content/docs/docs/packages/effect-ui.md` exists; commits `52fe0aaf`, `b8790c1b`, `bfe061b2` are ancestors of HEAD; each prints one `Co-Authored-By` trailer.
