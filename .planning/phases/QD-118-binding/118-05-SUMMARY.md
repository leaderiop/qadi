---
phase: QD-118-binding
plan: 05
subsystem: effect-ui-prototypes
tags: [effect-ui, prototype, hydration, happy-dom, startup-re-check, drift-canary]

requires:
  - phase: QD-118
    provides: plan 04's drift canary and outcome table rows (a) and (b); plan 01's BEH-QD-895 and the Prototype outcomes table
provides:
  - "test/hydration/v4-ui-smoke.hydration.test.ts: nine tests under happy-dom through Ssr.ssr, the hydration half of the drift canary"
  - "Prototype (c) answered and pinned; row three of the Prototype outcomes table filled"
  - "BEH-QD-895 states the re-check mechanism the prototype chose"
affects: [QD-118 re-check plan: the client role invalidates QadiDecision by query once on an init Command or mount-started Subscription edge; no first-watch listener is needed]

actuals:
  tokens: 5200
  tasks: 3
  commits: 3
plan_head_before: 2ede9857f2e7d6ae68c703401e43c5455dfe2541
plan_head_after: 2775066aabd3ff26599f17047cb8781908e287e8

tech-stack:
  added: ["happy-dom (devDependency of @qadi/effect-ui, an existing catalog entry)"]
  patterns: ["a hydration test is the only place effect/ui/html and effect/ui/html/testing are imported, namespace-imported", "a test stages state at the moment of an edge with a Command held for a second of test time"]

key-files:
  created:
    - packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts
  modified:
    - packages/effect-ui/package.json
    - pnpm-lock.yaml
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "Prototype (c): the edge is public and invalidation holds. Branch taken: the client role invalidates once on that edge, by query and never by Tag; no first-watch listener is needed and Initial is never read"
  - "The adoption edge is an adopted instance's init Command (or a Subscription started on mount). An element's onMount runs inside the window and is not an edge"
  - "effect/ui/html and effect/ui/html/testing are namespace-imported in the hydration test, so the named-import exemption of the namespace-import rule needs no widening"

requirements-completed: []

coverage:
  - id: D1
    description: "Hydration harness: a server render of a page with a bare query hydrates through Ssr.ssr under happy-dom with no client fetch inside the fetch-free window"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts#an adopted query entry causes no client fetch inside the fetch-free window"
        status: pass
    human_judgment: false
  - id: D2
    description: "Prototype (c) (i): the public adoption edge, its order against adoption and the window, and the onMount counter-case"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts (an init Command, a Subscription started on mount, an element's onMount)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Prototype (c) (ii) and (iii): a by-query invalidation on the edge reaches watched, unwatched and late-mounted entries, and the entry reads Success with waiting while it refetches"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts (five tests in 'a by-query invalidation on the adoption edge')"
        status: pass
    human_judgment: false
  - id: D4
    description: "Row three of the Prototype outcomes table, BEH-QD-895's mechanism paragraph, the traceability row and the CCR-QD-511 extension"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0, SKIP 0)"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 05: The late-gate prototype and the hydration harness Summary

**A by-query `invalidate()` on an adopted `init` Command (or a Subscription started on mount) re-checks every hydrated decision, an entry first watched later included, and the entry reads `Success` with `waiting`, never `Initial`, while it does.**

## Performance

- **Duration:** 14 min (approximate)
- **Completed:** 2026-12-03T10:58:00Z
- **Tasks:** 3
- **Files:** 1 created, 5 modified

## Accomplishments

- `test/hydration/v4-ui-smoke.hydration.test.ts` (happy-dom, nine tests): a bare `Probe` `Query.Service` behind a `Page` of four rows, hydrated through `Ssr.ssr`. The adopted entries cause no client fetch inside the window (the server fetched four, the client none).
- Prototype (c) answered by pins, then recorded in row three of the outcome table and stated in BEH-QD-895.

## Observed behaviour (the re-check plan reads these)

- **Adoption edge.** An adopted instance's `init` Command (`$.set(model).run(command)`) starts once, after the `Mounted` entry of every adopted instance, with the fetch-free window already closed (its invalidation's fetches log `inWindow: false`). A Subscription started on mount does the same. An element's `onMount` runs while the window is still open: an invalidation there is a fetch inside the window and `Ssr.ssr` refuses it. So `onMount` is not an edge.
- **Invalidation reaches a late watcher: yes.** `Probe.invalidate()` (by query) on the edge refetched each of four watched hydrated entries once (trigger `invalidation`, stored). Issued while one entry had no watcher, it flagged that entry: when a row watched it again later, its first watch refetched once (trigger `watch`). The control without the invalidation: that same late watcher read its seed unflagged and no fetch started. A gate mounted between adoption and the edge joins the seed with no fetch of its own and the edge's invalidation then reaches it.
- **What the entry reads while refetching: `Success` with `waiting`** (the seed). Never `Initial`, and the first frame after the edge already reads waiting.
- **Branch taken:** invalidate once on the edge, by query. No first-watch listener is needed, and `Initial` is never read, so neither of the other two branches applies.

Two facts the re-check plan must design around, both recorded in row three:

1. From adoption until the edge's invalidation commits, the seed reads `Success` without `waiting`, exactly as the server's markup did. The one extra frame is the late gate's (a gate mounted in that gap reads the seed unflagged until the edge). BEH-QD-895's "no frame reads a stale allow" therefore has to be carried by the reader (`outcomeOf` with the seed's subject key and the client role's own re-check state), not by `waiting` alone.
2. A fetcher that settles in the tick that starts it can skip the first entry's waiting frame (seen with a synchronous `Effect.succeed` fetcher: the first of four rows never rendered `waiting`). The tests use a 10 ms fetcher, as the batched resolver of BEH-QD-891 settles after its window.

## Task Commits

1. **Task 1: hydration half of the drift canary (tracer)** - `47147b14` (test)
2. **Task 2: prototype (c)** - `4c26701d` (test)
3. **Task 3: records** - `2775066a` (docs)

Trailer check printed `1` after each commit. Tracer gate: Task 1's `<verify>` (vitest, typecheck, house-style) passed before Task 2.

## Evidence

`pnpm check:pr` last lines (`reports/118-05-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`node scripts/spec-revise.mjs --check` passes; `verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0. `git status --porcelain packages/effect-ui/src` prints nothing. The nine hydration tests ran green five times in a row.

## Deviations from Plan

**1. [Rule 3 - Plan wording] `effect/ui/html` and `effect/ui/html/testing` are namespace-imported**
- **Found during:** Task 1 (`node scripts/check-house-style.mjs` refused `import { Html } from "effect/ui/html"` under `[no-named-effect-submodule-import]`, whose exemption covers `effect/ui` and `effect/ui/testing` only).
- **Fix:** `import * as EffectHtml from "effect/ui/html"` and `import * as EffectHtmlTesting from "effect/ui/html/testing"`, used as `EffectHtml.Html.component` and `EffectHtmlTesting.Ssr.ssr`. No rule, budget row or plant changed.
- **Files modified:** `packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts`
- **Committed in:** `47147b14`

**2. [Plan wording] the edge is staged, not an `onMount` Command; a delayed Command stages state**
- The plan's candidate list starts with a root `onMount`. It was tried first and refused by `Ssr.ssr` as a window fetch, which is the finding. The late-watcher cases (an entry unwatched when the edge runs, a gate mounted before it) need state staged at the edge, which the immediate edge leaves no moment for; the test holds one `init` Command for a second of test time. The window closes at adoption whatever the delay, so only the staging differs.

**3. [Side effect] `pnpm install` also deduplicated `ws`**
- Adding `happy-dom` to the importer let pnpm drop the `ws@8.22.1` entry in favour of the already-locked `ws@8.23.1`. The lockfile diff adds one importer entry and removes two `ws` lines; it adds no `resolution:` line (the acceptance count is 0).

**Total deviations:** 1 auto-fixed (Rule 3), 2 plan-wording notes. **Impact:** no existing expectation, budget row, rule or plant changed.

## Issues Encountered

A `beforeCommit` mount that hid a server-rendered row inside the window made `Ssr.ssr` report "rebuilt the server's nodes", so the late-watcher cases use the delayed edge instead. No effect on the pins.

## Known Stubs

None. The `Probe` service and its page are fixtures of the canary, not binding code.

## Threat Flags

None. T-118-12: prototype (c) pins that invalidation on the adoption edge reaches a late watcher and that the control without it does not. T-118-13: the acceptance check finds no `effect/ui/html` outside `test/hydration/`. T-118-SC: `happy-dom` was already a locked catalog entry; no new `resolution:` line.

## Next Phase Readiness

- The re-check plan builds the client role's edge from BEH-QD-895's new paragraph: an `init` Command (or a Subscription started on mount) that invalidates `QadiDecision` by query.
- EUI-04 is not marked complete here: 118-06 declares it last.

## Self-Check: PASSED

`packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts` exists; commits `47147b14`, `4c26701d`, `2775066a` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` passes.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
