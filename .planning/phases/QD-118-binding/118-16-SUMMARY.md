---
phase: QD-118-binding
plan: 16
subsystem: effect-ui-page-state
status: complete
tags: [effect-ui, hydration, page-state, untrustedDecoder, readPageState, refusal, metrics]
requires:
  - phase: QD-118
    provides: plan 06's prototype (e) branch, plan 09's decision query and seeds, plan 15's HydrationMarker query and RecheckOnAdoption
provides:
  - "readPageState(text): the only parse of a server page's state, through untrustedDecoder, never failing; answers PageStateReading (Adopt with the branded PageState, or Fresh with a closed PageStateRefusal and the entries discarded)"
  - "pageStateRefusalsTotal (BindingMetrics.ts) and its metric-table row, counted inside readPageState so no caller can skip it"
  - "PageState.test.ts (the refusal matrix and boundaries) and hydration/PageStateFresh.test.ts (a refused payload leads to a fresh client render)"
affects: [docs plan (the app's one-line fresh branch), EUI-11 verification in 118-18]

requirements-completed: [EUI-11]

plan_head_before: a83de66c6855dcd966897aad75db2557fe703bd7
plan_head_after: f0fb8d24f09b63b2b24f736cf695af114099df6c
actuals:
  tokens: 64000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "One untrustedDecoder per shape (envelope, tuple list, args), no counted untrusted-decode token in the module"
    - "A reading that carries its own refusal count: the metric moves inside the reader, not in the caller"
    - "A fresh client render empties the container then mounts: BrowserHost.mountEffect appends and adopts nothing"

key-files:
  created:
    - packages/effect-ui/src/PageState.ts
    - packages/effect-ui/test/PageState.test.ts
    - packages/effect-ui/test/hydration/PageStateFresh.test.ts
  modified:
    - packages/effect-ui/src/BindingMetrics.ts
    - packages/effect-ui/src/DecisionQuery.ts
    - packages/effect-ui/src/index.ts
    - packages/effect-ui/test/surface.test.ts
    - spec/overview.md
    - spec/behaviors/25-inspection.md
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md
    - .changeset/effect-ui-binding.md

key-decisions:
  - "Non-qadi rule taken (prototype (e) 'skips'): only the envelope and the qadi/Decision entries are checked; another query's tuples, the HydrationMarker entry included, are accepted as they are"
  - "entries is the length of the decision list once the envelope decoded (the tuple at fault included), 0 for NotJson, TooDeep, a Malformed envelope and a decision list that is not a list"
  - "A seed with no subject key is Malformed (a keyless seed cannot be told from another subject's); a key text that is not JSON is Malformed, NotJson being the whole payload's refusal only"
  - "The fresh branch the app writes empties the container before BrowserHost.mountEffect, because mountEffect appends to what is there"

coverage:
  - id: D1
    description: "A server render's state (Renderer.prerender, server role, two Can gates and the marker) is read back by readPageState and adopted whole"
    requirement: EUI-11
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/PageState.test.ts#a server-rendered page's state is adopted"
        status: pass
    human_judgment: false
  - id: D2
    description: "Every refusal: NotJson, TooDeep (50 000 levels, the bound), Malformed, Static, Failure, ForeignSubject (across entries, against args, normalization forms), each counted once under its tag"
    requirement: EUI-11
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/PageState.test.ts (16 tests across two describes)"
        status: pass
    human_judgment: false
  - id: D3
    description: "A refused payload leads to a fresh client render in which every gate asks for itself"
    requirement: EUI-11
    verification:
      - kind: integration
        ref: "packages/effect-ui/test/hydration/PageStateFresh.test.ts#a refused payload leads to a fresh client render: every gate asks for itself"
        status: pass
    human_judgment: false
  - id: D4
    description: "Records: the metric-table row, BEH-QD-896 as built, traceability rows and evidence, the changeset"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0); pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: about 35 min
completed: 2026-12-03
---

# Phase QD-118 Plan 16: The page-state reader Summary

**`readPageState` reads a server page's state through core's `untrustedDecoder` and either adopts it whole or refuses all of it (six closed refusals, never a `RangeError`, one metric count per refusal), and a refused page leads to a fresh client render.**

## Performance

- **Duration:** about 35 min
- **Completed:** 2026-12-03
- **Tasks:** 3
- **Files:** 3 created, 10 modified

## The refusal union as built

`PageStateRefusal = NotJson | TooDeep | Malformed | Static | ForeignSubject | Failure`, a closed `Data.TaggedEnum` (constructors exported as a value of the same name); `PageStateReading = Adopt({ state }) | Fresh({ refusal, entries })`. `PageState` is `Renderer.State & Brand<"qadi/PageState">`, branded by a module-private `Brand.nominal`, so only `readPageState` makes one.

- The envelope is `Renderer.State`'s own shape: a `Schema.StructWithRest` of its named keys with a string-keyed `Record(String, Unknown)` rest (Effect's type, no widening of ours). Three more `untrustedDecoder`s (one per shape, all `unknownKeys: "refuse"`): the dehydrated tuple list, `QadiDecision`'s args (`DecisionArgsSchema`, a new module export of `DecisionQuery.ts`, out of the barrel), and `decodeClientDecision` for each seed. `PageState.ts` holds no `JSON.parse`, `Schema.decode*` or `onExcessProperty` token.
- Entries are read in order and the first refusal decides: tag 1 is `Failure`; an args key or seed that does not decode is `Malformed` (or `TooDeep`); a seed with no key is `Malformed`; a seed key differing from its args' `subject`, or two entries naming different subjects, is `ForeignSubject`. Keys are compared with `!==` (code units).
- `readPageState` is `Effect.fn("qadi.effect_ui.read_page_state")`, never fails, and `PageStateReading.$match` moves `pageStateRefusalsTotal` under the refusal's tag for a `Fresh` reading before returning.

## The non-qadi rule taken

Prototype (e) took the "skips" branch (plan 06): Effect never throws on undecodable hydrate data. So only the envelope and `~query["qadi/Decision"]` are checked. Another query's tuples, a malformed one included, and the `qadi/HydrationMarker` entry plan 15 added are accepted as they are (a malformed foreign tuple costs availability only: Effect ignores the whole `~query` and every entry goes cold). A test pins both the marker's acceptance (the control page places `RecheckOnAdoption` and its state is adopted) and a foreign malformed tuple being accepted.

## `entries`

The number of tuples in the decision list once the envelope decoded, the one at fault included: 2 for a `Static` or `Failure` payload of this page, 3 for a `ForeignSubject` one (own two plus the foreign). 0 for `NotJson`, `TooDeep`, a `Malformed` envelope and a decision list that is not a list. The BEH says so.

## Finding: the app's fresh branch

`BrowserHost.mountEffect` appends to its container and adopts nothing there, so a bare `mountEffect` after a refusal rendered the page twice (the first run of `PageStateFresh.test.ts` read `a:allowedb:denieda:allowedb:denied`). The app's `Fresh` branch therefore empties the container (`container.replaceChildren()`) and then mounts; BEH-QD-896 states the one-line branch that way. The binding still calls no hydrator and no DOM API.

## Task commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | aa3190b6 | feat(118-16): readPageState adopts a server render's state whole |
| 2 | 528aa857 | feat(118-16): every refusal of page state, and a fresh render on refusal |
| 3 | f0fb8d24 | docs(118-16): record the page-state reader |

Trailer check printed `1` after each. The metadata commit (SUMMARY, STATE, ROADMAP) follows. Tracer gate: Task 1's `<verify>` (vitest on `PageState.test.ts` and `surface.test.ts`, `pnpm typecheck`, `check-house-style.mjs`, `pnpm spec:api`) passed before Task 2; tracer verified end to end, expanding.

## TDD note (Task 2)

The tracer's implementation already covered every refusal, so Task 2's tests had no separate red commit: they were written against the built reader and 16 of 17 passed first run. The one failure was my own off-by-one in the depth-bound test (the envelope is the root at depth 0, so `MAX_DECODE_DEPTH` nested arrays under a key are read and one more is `TooDeep`), fixed in the test. The load-bearing refusal was proven sensitive by mutation: removing the cross-entry subject comparison turned "one entry naming another subject key refuses the whole payload" and the counting test red, then restored. The fresh-render hydration test failed first on the append-not-replace finding above.

## Evidence

`pnpm check:pr` (`reports/118-16-check-pr.log`), once, exit 0 (the known `EngineAgreement` timeout did not occur; no rerun):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`node scripts/spec-revise.mjs --check` passes; `verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0; `check-house-style.mjs` clean (no `[untrusted-decode]`, `[metric-declaration]` or `[metric-table]`). The effect-ui project ran green three times in a row (39 tests, hydration included). Acceptance greps: `JSON.parse|Schema.decode|onExcessProperty` in `PageState.ts` 0; `untrustedDecoder(` 3; metric id 1; `50_000` 4; `ForeignSubject` in the test 9; `INV-QD-465` in traceability 5.

## Deviations from Plan

**1. [Plan sequencing] The metric-table row landed in Task 1, not Task 3.** Task 1's own `<verify>` runs `check-house-style.mjs`, whose `[metric-table]` rule fails for a declared metric with no row, so the one row the plan owner-approved was added with the declaration. Commit aa3190b6. No existing row, budget or plant changed.

**2. [Plan wording] `DecisionQuery.ts` gained `DecisionArgsSchema`.** `readPageState` needs the args as a schema to decode an entry's key text, and `decisionArgs` was module-private. One exported const, out of the barrel, beside the existing `DecisionArgs` type. Not in the plan's `files_modified`. Commit aa3190b6.

**3. [Finding] the fresh branch empties the container** (above). The plan's "no state is passed to hydration" is kept; the app's branch is `replaceChildren` then `mountEffect`. Commit 528aa857.

**Total deviations:** 0 auto-fixed, 3 plan notes. **Impact:** no existing expectation, budget row, rule or plant changed; no `NOT_CALLABLE_PIN_BUDGET` row (no type-test file added); no package installed, no lockfile change.

## Issues Encountered

None beyond those above. `.planning/config.json` was already modified at start and was never staged.

## Known Stubs

None.

## Threat Flags

None. T-118-42: depth guard first, 50 000-level and bound tests, never a `RangeError`. T-118-43: any entry or seed naming another key refuses the whole payload, normalization forms tested. T-118-44: `Failure` and `Static` refusals tested. T-118-45: every `Fresh` counts inside `readPageState`. T-118-SC: no package installed.

## Next Phase Readiness

- The docs plan shows the app's branch: `Adopt` hydrates with `reading.state`, `Fresh` empties the container and mounts fresh.
- EUI-11 is declared again by plan 18 and is not marked complete here.

## Self-Check: PASSED

`PageState.ts`, `PageState.test.ts` and `hydration/PageStateFresh.test.ts` exist; commits aa3190b6, 528aa857 and f0fb8d24 are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` passes.
