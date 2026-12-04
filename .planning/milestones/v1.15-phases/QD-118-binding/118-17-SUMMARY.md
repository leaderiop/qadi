---
phase: QD-118-binding
plan: 17
subsystem: effect-ui-canary
status: complete
tags: [effect-ui, canary, page-state, message-log, history, disclose, sentinel]
requires:
  - phase: QD-118
    provides: the decision layer (plan 09), SetSubject (plan 05), Can and RecheckOnAdoption (plans 14 and 15), the page-state reader (plan 16)
provides:
  - "Canary.play.test.ts: a sentinel in a subject attribute and in a policy label is absent from a server render's page state, nodes and log, and from a client mount's message log, history entries and decision results, with disclose off; present in page state with disclose on"
  - "fixtures/Canary.ts: SENTINEL, the subjects carol and dave, a two-policy catalog and a DOM-free page of two gates and RecheckOnAdoption"
affects: [118-18 verification of EUI-12, the docs plan]

requirements-completed: [EUI-12]

plan_head_before: 4430ab464af1b5c27f6eaed987e9e71ee3e9c345
plan_head_after: 6868960a05d1678ac3d562be34b0bb18273ee6b0
actuals:
  tokens: 9000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "A sentinel searched as a substring over serialized text, each search beside a control that the thing searched exists"
    - "A leak proof checked for sensitivity by a temporary mutation of package source (reverted, never committed)"

key-files:
  created:
    - packages/effect-ui/test/Canary.play.test.ts
    - packages/effect-ui/test/fixtures/Canary.ts
  modified:
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "The trace leaf is a policy label: a disclosed trace carries a Labeled node's label, while a denial reason names an attribute and never its value, so the label is the only way a sentinel can ride a trace"
  - "The server search also covers the render's rendered nodes and its host message log, not only page state, because the plan's places are the ones a page or a log keeps"
  - "History is read after every step and once more by walking Back and Forward over both entries, because an entry's snapshot is written when it is left"

coverage:
  - id: D1
    description: "A server render of gates (server role, disclose off) keeps the sentinel out of its page state, rendered nodes and message log"
    requirement: EUI-12
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Canary.play.test.ts#a server render of gates > the server's page state never holds the sentinel"
        status: pass
    human_judgment: false
  - id: D2
    description: "A client mount that signs in, switches subject and navigates away and back under Router.memory keeps the sentinel out of every message log entry, every history entry's state and every decision result the cache held after each commit"
    requirement: EUI-12
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Canary.play.test.ts#a client mount of gates > a subject switch and a navigation leave the sentinel out of the log, history and every result"
        status: pass
    human_judgment: false
  - id: D3
    description: "With disclose on the trace, and so the sentinel, is in page state"
    requirement: EUI-12
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/Canary.play.test.ts#a server render of gates > with disclose on the trace is in page state"
        status: pass
    human_judgment: false
  - id: D4
    description: "BEH-QD-897 as built, its traceability rows and the CCR-QD-511 extension"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0); pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: about 20 min
completed: 2026-12-03
---

# Phase QD-118 Plan 17: The no-secret canary Summary

**A sentinel placed in a subject attribute and in a policy label a disclosed trace carries is found in no page state, node, message log entry, history entry or cached decision result by default, and is found in page state when `disclose` is on; no package fix was needed.**

## Performance

- **Duration:** about 20 min
- **Completed:** 2026-12-03
- **Tasks:** 3
- **Files:** 2 created, 3 modified

## Every place the canary searched

Each is `JSON.stringify` of the thing, searched for `SENTINEL` by substring, with a control beside it.

| Place | Role and setup | Control |
| ----- | -------------- | ------- |
| Page state (`Renderer.prerender` state) | server role, `disclose` off, `carol` seeded, two `Can` gates and `RecheckOnAdoption` under `TestHost` | two `qadi/Decision` entries and the `qadi/HydrationMarker` entry are shipped |
| Rendered nodes of that render | same | not `[]` |
| The server render's host message log (`TestHost.log.entries()`) | same | not `[]` |
| Every `MessageLog` entry of a client mount (`root.log()`) | client role, `Router.memory` over a `Router.memoryHistory`, `SetSubject(carol)`, `SetSubject(dave)`, push to `/away`, Back | at least two `qadi/SetSubject` entries, and the `<redacted>` placeholder is in the log |
| Every history entry's state (`history.current().state`) | read after every step, and by walking Back, Back and Forward over both entries | at least one entry holds state (a snapshot with the marker query) |
| Every result the decision cache held (`root.entry(QadiDecision, args)`) | read after every commit for both subjects and both policies | results were read and one is an allow |
| Page state with `disclose` on | same render as the first row | the sentinel is present |

The leaf a trace carries is a policy label: `canRead` is `labeled(SENTINEL, hasAttribute("clearance", exists()))`, and `carol`'s `clearance` attribute is `SENTINEL` too. A denial reason names the attribute and never its value, so the label is the only path by which the sentinel could ride a trace.

## Sensitivity

The canary was shown to fail when a secret leaks: a temporary edit of `DecisionLayer.ts` making `includeTrace` true in every role turned the server page-state search and the client message-log search red. The edit was reverted from a copy before the task 2 commit (`git diff -- packages/effect-ui/src` was empty at commit).

## Finding: what history holds

A history entry's snapshot holds each instance's Model and its query tuples, and the decision queries are `restore: false`, so each snapshot lists `"decision": []` and the marker's tuple only. The canary still reads the live cache for decision results after every commit, so a result that reached history another way would have been found twice.

## Package fixes a hit required

None. No sentinel hit occurred with `disclose` off; no file under `packages/effect-ui/src` changed.

## Task commits

| Task | Commit | Message |
| ---- | ------ | ------- |
| 1 (tracer) | 7c154028 | test(118-17): the canary keeps a subject's secrets out of page state |
| 2 | 12444bc9 | test(118-17): the canary covers the log, history and every result snapshot |
| 3 | 6868960a | docs(118-17): record the canary |

Trailer check printed `1` after each. The metadata commit (SUMMARY, STATE, ROADMAP) follows. Tracer gate: Task 1's test passed and so did `pnpm typecheck` before Task 2.

## Evidence

`pnpm check:pr` (`reports/118-17-check-pr.log`), once, exit 0 (the known `EngineAgreement` timeout did not occur; no rerun):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`node scripts/spec-revise.mjs --check` passes; `verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0. Acceptance greps: `SENTINEL` in the test 5; `effect/ui/html` 0; `disclose: true` 1; `memoryHistory` 1; `Canary.play.test.ts` in traceability 3.

## Deviations from Plan

**1. [Scope] The server search also covers the rendered nodes and the render's host log.** The plan names the page state; the orchestrator's run rules ask for everything the default configuration ships. Two more substring searches in the same test, with controls. Commit 7c154028.

**2. [Scope] The client test's history reads are denser than the plan's.** The plan says "every entry visited"; the test reads after every step and walks Back, Back, Forward over both entries so the entry a push last left and the one Back reached are both read. Commit 12444bc9.

**Total deviations:** 0 auto-fixed, 2 plan notes. **Impact:** no existing expectation, budget row, rule or plant changed; no type-test file added, so no `NOT_CALLABLE_PIN_BUDGET` row; no package installed, no lockfile change.

## Issues Encountered

None. `.planning/config.json` was already modified at start and was never staged.

## Known Stubs

None.

## Threat Flags

None. T-118-46: every place searched with `disclose` off. T-118-47: the `disclose` on case. T-118-SC: no package installed.

## Next Phase Readiness

- EUI-12 is declared again by plan 18 and is not marked complete here.
- Phase 119's denied-article canary through `serializeState` is separate and not covered.

## Self-Check: PASSED

`Canary.play.test.ts` and `fixtures/Canary.ts` exist; commits 7c154028, 12444bc9 and 6868960a are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` passes.
