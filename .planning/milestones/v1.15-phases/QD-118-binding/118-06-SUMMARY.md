---
phase: QD-118-binding
plan: 06
subsystem: effect-ui-prototypes
tags: [effect-ui, prototype, redacted, hydration, headless, drift-canary]

requires:
  - phase: QD-118
    provides: plan 05's hydration harness and rows one to three of the Prototype outcomes table; plan 01's BEH-QD-890, BEH-QD-894 and BEH-QD-896
provides:
  - "Prototype (d) answered and pinned through Renderer.prerender under TestHost: a reader of a Redacted shared value is not deferred"
  - "Prototype (e) answered and pinned through HtmlServer.renderToHtml and HtmlHydrate.hydrateEffect: Effect skips, never throws; a malformed tuple ignores the whole ~query"
  - "The headless invocation answered and pinned: parts read p.queries and p.reads under a consumer's view"
  - "All six rows of the Prototype outcomes table filled and dated 2026-12-03"
affects: [QD-118 subject plan (shared value keeps the locked schema), readPageState plan (foreign tuples are not its to validate), Can/Cannot plan (headless define components reading p.queries)]

actuals:
  tokens: 26000
  tasks: 3
  commits: 3
plan_head_before: f9b6b6dea817ff432507f85317562ce1129dd0fa
plan_head_after: bedfc5d3b97af1c17972cc1822264b7ae7eb17fb

tech-stack:
  added: []
  patterns:
    - "A prerender under TestHost runs its fetches only when TestHost.settle drains them: fork Renderer.prerender, then settle, then join"
    - "A hydration test over an altered state renders with HtmlServer.renderToHtml, hydrates with HtmlHydrate.hydrateEffect on the real clock and collects Query.Problems and a MessageLog.makeMemory log through provideService"

key-files:
  created: []
  modified:
    - packages/effect-ui/test/v4-ui-smoke.test.ts
    - packages/effect-ui/test/v4-ui-smoke.tst.ts
    - packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts
    - spec/behaviors/35-effect-ui.md
    - spec/traceability.md
    - spec/README.md

key-decisions:
  - "Prototype (d): readers of a shared value whose schema holds Schema.Redacted are not deferred. Branch taken: QadiSubject keeps the locked schema (key and redacted subject); no deviation. The shared value never reaches the state at all, and a Model or query holding a Redacted is deferred or left out of ~query"
  - "Prototype (e): Effect skips and never throws or defects. Branch taken: readPageState validates the structural envelope and the binding's entries only. A malformed foreign tuple makes Effect ignore the whole ~query (HydrationMalformed), a cost to availability only: every entry, a decision included, is fetched cold"
  - "Headless invocation: parts can read queries. Branch taken: Can and Cannot are headless define components reading p.queries and p.reads, as specified; no deviation"

requirements-completed: [EUI-04]

coverage:
  - id: D1
    description: "Prototype (d): Redacted shared value against server-render adoption, pinned end to end through Renderer.prerender"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/v4-ui-smoke.test.ts (four tests in 'a Schema.Redacted against a server render')"
        status: pass
    human_judgment: false
  - id: D2
    description: "UiAtom.share of a read-only atom has no set (type pin with a positive twin)"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/v4-ui-smoke.tst.ts#UiAtom.share of a read-only atom returns a Shared with no set, which a writable atom's Writable has (pnpm test:tstyche)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Prototype (e): hydrate-decode strictness on non-qadi entries and undecodable instance state"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/hydration/v4-ui-smoke.hydration.test.ts (five tests in 'hydrating a page whose state was altered')"
        status: pass
    human_judgment: false
  - id: D4
    description: "The headless invocation: parts read their own query and reads, rendered by the consumer's view"
    requirement: EUI-04
    verification:
      - kind: unit
        ref: "packages/effect-ui/test/v4-ui-smoke.test.ts (three tests in 'a headless component read through its consumer')"
        status: pass
    human_judgment: false
  - id: D5
    description: "Rows four to six of the Prototype outcomes table, traceability rows and the CCR-QD-511 extension"
    verification:
      - kind: other
        ref: "node scripts/spec-revise.mjs --check; bash spec/scripts/verify-traceability.sh --strict (PASS 21, FAIL 0, SKIP 0); pnpm check:pr exit 0"
        status: pass
    human_judgment: false

duration: 13min
completed: 2026-12-03
status: complete
---

# Phase QD-118 Plan 06: Redacted, hydrate-decode and headless prototypes Summary

**A reader of a Redacted shared value is not deferred, Effect skips (never throws on) an undecodable hydrated entry and ignores the whole `~query` for a malformed tuple, and a headless `define` component's `parts` read their own `p.queries` and `p.reads`.**

## Performance

- **Duration:** 13 min (approximate)
- **Completed:** 2026-12-03
- **Tasks:** 3
- **Files:** 6 modified, none under `packages/effect-ui/src`

## Branch taken

- **(d) Redacted shared value:** readers are not deferred. `QadiSubject` keeps the locked schema (a key and a redacted subject); no deviation from `SubjectState`'s shape.
- **(e) hydrate-decode strictness:** skips. `readPageState` validates the structural envelope and the binding's entries only; it does not refuse a payload for another query's tuples.
- **Headless invocation:** `parts` can read queries and shared values. `Can` and `Cannot` are headless `define` components reading `p.queries`, as BEH-QD-894 specifies.

## Observed behaviour (the later plans read these)

- **(d)** Through `Renderer.prerender` under `TestHost`: the control (its own Model holds `Schema.Redacted`) and the reader of a Redacted query are in `~deferred`; the reader of the shared value is not, is in the state with its own Model and rendered the shared value's key. The shared value is never in the state (a share's `schema` encodes a reader's message), and the serialised state contained none of the three secret strings. `~query` held the plain query's entry only. `UiAtom.share` of a read-only atom returns a `Shared` with `refresh` and no `set`.
- **(e)** An undecodable args or value on an entry of a registered other query: `HydrationDecodeFailed` (part `args` or `value`), the entry cold, its reader built fresh and fetching, the page's other query still adopted. A tuple that is not the dehydrated shape (a tag that is neither 0 nor 1, or a non-list): `HydrationMalformed`, and the whole `~query` is ignored, so even the page's valid entry is cold and refetched. This is wider than the plan's per-entry wording, but nothing throws or defects, so the branch is "skips"; it costs availability, never safety, since every decision is then fetched cold. An entry of a query the client never registers is never read, so never reported. An instance path whose state does not decode is built fresh with no problem reported (`Mounted` with `adopted: false`); a state that decodes is adopted over `init`'s value.
- **Headless:** under `TestHost`, once settled, the consumer's markup reads the query's answer and the shared value's key. `Story.parts` builds a headless component's parts from a model and props alone, and throws for a component whose parts read shared state, without a Scene's record.

## Task Commits

1. **Task 1: prototype (d) (tracer)** - `1f3f9c5c` (test)
2. **Task 2: prototype (e)** - `170aa009` (test)
3. **Task 3: headless pins, records** - `bedfc5d3` (test)

Trailer check printed `1` after each commit. Tracer gate: Task 1's `<verify>` (vitest on the smoke file, `pnpm test:tstyche`) passed before Task 2. The metadata commit follows.

## Evidence

`pnpm check:pr` last lines (`reports/118-06-check-pr.log`), exit 0 on the first run (no `EngineAgreement` timeout):

```
surface-diff self-test: 25 passed

run-check: ran 18 of 19 steps; "pnpm mutation" was skipped (release PRs run it).
exit=0
```

`node scripts/spec-revise.mjs --check` passes; `verify-traceability.sh --strict`: PASS 21, FAIL 0, SKIP 0. `git status --porcelain packages/effect-ui/src` prints nothing. Six rows of the Prototype outcomes table carry 2026-12-03. The hydration file ran green four times in a row.

## Deviations from Plan

**1. [Plan wording] the probe query's own entry is not adopted after a malformed tuple.**
The plan expected the valid entry to be adopted in each case. Effect ignores the whole `~query` for a malformed tuple, so it is cold (recorded in row (e) and above). Within the plan's "skips" branch; no decision contradicted.

**2. [Plan wording] the prerender fetches need `TestHost.settle`.**
`Renderer.prerender` under `TestHost` ships no query entry unless the host's tasks are drained; the pins fork the render, settle, then join. No rule, budget row or plant changed.

**3. [Plan wording] the read-only share pin is a negative `toHaveProperty` with a positive twin, not a negative `toBeCallableWith`.** It is not a `NOT_CALLABLE_PIN_BUDGET` pin, so no budget or AGENTS.md row was added.

**Total deviations:** 0 auto-fixed, 3 plan-wording notes. **Impact:** no existing expectation, budget row, rule or plant changed.

## Issues Encountered

None. A first `Renderer.prerender` attempt under `it.effect` hung on the 500 ms budget and was fixed by the settle pattern above.

## Known Stubs

None. The probe components and queries are fixtures of the canary, not binding code.

## Threat Flags

None. T-118-14: pinned that the shared value's redacted subject, a Model's and a query's secret are absent from the prerendered state, and a Redacted query is omitted from `~query`. T-118-15: pinned that a malformed foreign `~query` tuple is reported and ignored, never thrown. T-118-SC: no package installed.

## Next Phase Readiness

- The subject plan builds `QadiSubject` with the locked schema; the redacted subject may sit in a shared value read by components.
- The page-state plan keeps `readPageState`'s check to the envelope and the binding's entries.
- The gate plan builds `Can` and `Cannot` as headless `define` components reading `p.queries`.
- EUI-04 marked complete: all six prototype rows are filled.

## Self-Check: PASSED

`packages/effect-ui/test/v4-ui-smoke.test.ts`, `v4-ui-smoke.tst.ts` and the hydration smoke exist; commits `1f3f9c5c`, `170aa009`, `bedfc5d3` are ancestors of HEAD; `pnpm check:pr` exit 0; `spec-revise --check` passes.

---
*Phase: QD-118-binding*
*Completed: 2026-12-03*
