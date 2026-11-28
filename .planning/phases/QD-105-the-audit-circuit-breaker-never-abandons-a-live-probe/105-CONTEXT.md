# Phase 105: The audit circuit breaker never abandons a live probe - Context

**Gathered:** 2026-11-28
**Status:** Ready for planning
**Mode:** `--auto` (every grey area decided autonomously, recommended option; see `105-DISCUSSION-LOG.md`)

<domain>
## Phase Boundary

`@qadi/audit`'s breaker ages a half-open window out `resetTimeoutMs` after the window began, whether or not its one probe
is still running (`CircuitBreaker.ts:226-227`, `observeState`'s `HalfOpen` arm ignores `probeClaimed`). A probe makes up
to two store calls before it settles, each bounded by `storeCallTimeout` (`AuditDecisionSinkLive.ts:204` stage, `:231`
write), so with `resetTimeoutMs: 5000` and a healthy store answering in about 3 s per call, any `record()` that reads the
breaker after 5 s reopens it (generation +1) and the probe's late `Success(oldGeneration)` is dropped by `step`'s stale
check (`:317`). The next window repeats it: the breaker never closes and every record is `Skipped`.

This phase makes the transition function correct whatever the configuration: a claimed probe is not aged out before its
own bound, an unclaimed window still ages out, a probe that never settles is still released, and the bound is decided in
one place inside the sink, never a new user setting. `@qadi/audit` patch. No export moves.

Not in scope: staging's own breaker (Phase 106, which depends on this phase and will change how many store calls a trail
probe makes); any change to `failureThreshold`/`resetTimeoutMs` validation (ADR-QD-158 Decision 4 stands).
</domain>

<decisions>
## Implementation Decisions

### The age-out rule
- **D-01:** A claimed half-open window ages out at `halfOpenAt + resetTimeoutMillis + probeBoundMillis`; an unclaimed one
  still ages out at `halfOpenAt + resetTimeoutMillis`, as today. The comparison stays strict-less-than for "keep" (`now -
  halfOpenAt < limit` keeps; at the limit it reopens), so the exact-boundary rows are the ones `O4`/`O5` already use.
  Why this needs no new state field: a claim can only be made while the window is unclaimed and not yet aged out, so
  `claimedAt < halfOpenAt + resetTimeoutMillis` always, and the claimed limit is therefore always more than
  `claimedAt + probeBoundMillis`. `admit` observes and then claims in two `Ref.modify` steps, so the clock can move
  between them; to make the premise hold by construction, `Claim` applies the unclaimed age-out first: a claim at or past
  `halfOpenAt + resetTimeoutMillis` finds the window aged out (it reopens, as an `Observe` there would) and the claim is
  lost, so `admit`'s re-read answers `Refused`. `StateHalfOpen` keeps its shape (`generation`, `halfOpenAt`, `probeClaimed`), `Claim`
  keeps preserving `halfOpenAt`, and every existing state literal in a test stays valid.
  Rejected: (a) claim time on the state (`claimedAt`) — exact, but a new field every `StateHalfOpen` literal must carry,
  with nothing it buys over D-01's bound; (b) no age-out while claimed — a probe that never settles (a `use` that returns
  without calling `attempt`, an adapter that ignores interruption) would wedge the breaker half-open, which PROBE-02 forbids.
- **D-02:** `Rules` gains `probeBoundMillis: number` (whole, non-negative milliseconds). `step` stays pure and never reads
  the clock; `observeState`'s `HalfOpen` arm is the only rule that reads it. `Claim` gains only the unclaimed age-out
  D-01 states (a claim at or past `halfOpenAt + resetTimeoutMillis` reopens the window); `Release`, `Success`, `Failure`
  are unchanged.

### Where the bound comes from
- **D-03:** The sink states the bound, once: the number of store calls a probe makes before `attempt` settles, times
  `storeCallTimeout`. That is two when staging is wired (stage, then write) and one when it is not (write only); commit
  runs after `attempt` has settled and is not part of the probe. Computed in `AuditDecisionSinkLive` next to `bounded`,
  with `Duration.times` (effect `Duration.ts:1890`), and passed to `makeCircuitBreaker`. It is never an
  `AuditDecisionSinkOptions` field.
- **D-04:** `CircuitBreakerOptions` (package-private, ADR-QD-099; `spec/overview.md` lists it under "Not listed above")
  gains a **required** `probeBound: Duration.Duration`. Required, not defaulted, so the breaker holds no second opinion of
  the bound. A breaker built directly in a test passes `Duration.zero`, which reproduces today's timing exactly; that is a
  fixture edit, not a moved expectation.
- **D-05:** `makeCircuitBreaker` resolves the bound once, where it resolves `resetTimeoutMs`: a finite bound is rounded
  up to whole milliseconds (`Math.ceil` of `Duration.toMillis`, so a sub-millisecond bound never shortens the window) and
  capped at `Number.MAX_SAFE_INTEGER`; a negative or malformed bound cannot reach it (the sink only passes a product of a
  checked positive deadline, and tests pass `Duration.zero`).

### `Duration.infinity`
- **D-06:** With `storeCallTimeout: Duration.infinity` (the documented opt-out, BEH-QD-379) a probe has no bound of its
  own, so the breaker cannot tell a slow probe from a hung one. The claimed window then gets one more cooldown:
  `probeBoundMillis = resetTimeoutMillis`, so it ages out at `halfOpenAt + 2 × resetTimeoutMillis`. A hung probe is
  released and a fresh window opens; a probe that does answer within that time closes the breaker. Stated in ADR-QD-158's
  amendment and BEH-QD-251, and pinned by a sink-level row and a pure `step` row. Rejected: never age out a claimed
  window under infinity (a store that hangs once wedges the breaker half-open for good, every record `Skipped`, even after
  the store recovers).

### Tests and evidence
- **D-07:** RED on the phase base, kept as evidence (AX-06), written before any source edit:
  1. A pure `step` row: `resetTimeoutMillis: 5000`, a claimed `StateHalfOpen` whose probe is still running, `Observe` at
     `halfOpenAt + 5000` keeps the window (base: reopens), and the probe's `Success(generation)` then closes it (base:
     dropped as stale, the breaker stays `Open`). The row passes `probeBoundMillis` in `Rules`; the base ignores the field.
  2. A sink-level row under `TestClock`: `resetTimeoutMs: 5000`, a staging and a trail store that each answer in 3 s, a
     second `record()` read at 5 s while the probe runs; the probe's write lands and the breaker reads `Closed` (base:
     `Open`, the late success dropped, the next records `Skipped`).
  The failing text of each is recorded in `105-RED-EVIDENCE.md` with the phase base sha.
- **D-08:** Exact-boundary table rows, one millisecond either side, for: the unclaimed age-out (unchanged), the claimed
  age-out with a positive bound, the claimed age-out with a zero bound (today's timing), the infinity fallback (`2 ×
  reset`), and a hung probe that is released at its limit and lets a fresh probe claim the next window. Rows go in
  `CircuitBreakerTransition.test.ts` (pure) and `CircuitBreakerTable.test.ts`/`AuditSinkDeadline.test.ts` (wired).
- **D-09:** Mutation: `stryker.audit.mjs` (mutates every `packages/audit/src` file but the barrel) is run at the phase base
  and at the close, alone, with the same invocation, scoped with `--mutate` to the touched files (`CircuitBreaker.ts`,
  `AuditDecisionSinkLive.ts`, and `SinkOptionChecks.ts` if it is touched); a file's score must not fall, and the lines
  this phase adds carry no Survived or NoCoverage mutant. A drop is closed with a test row, never a re-baseline.
- **D-10:** No existing assertion should move: with `probeBound: Duration.zero` every existing breaker test computes the
  same limits it does today, and the sink's existing rows use a 5 s default deadline whose new bound only lengthens a
  claimed window. If any existing assertion would move, it is a finding for the owner, asked once (standing constraint).

### Spec
- **D-11:** No new ADR: ADR-QD-158 is amended (a dated revision adding the claimed-window rule as a Decision item, the
  bound's single source in the sink, and the infinity fallback; the rejected alternatives from D-01 and D-06). INV-QD-052's
  Source and BEH-QD-251's half-open REQUIREMENT are restated in place with dated notes; the old "the next half-open window
  opens resetTimeoutMs after the probe ends" wording is kept where it stays true. A CCR row is reserved with
  `node scripts/next-id.mjs` at the phase start; a new BEH or INV only if the planner finds the rule does not fit
  BEH-QD-251, in which case it is reserved the same way. Revisions move through `scripts/spec-revise.mjs`.
- **D-12:** One changeset, `"@qadi/audit": patch`: a slow but healthy store can now close the breaker; no option or export
  changes. The website's audit page gets a sentence only if it states the half-open age-out today (planner checks).

### Claude's Discretion
- Exact names (`probeBound`, `probeBoundMillis`, the sink's local for the call count), the comment wording, and how the
  RED rows are split across the existing test files.
- Whether the bound resolution lives in `SinkOptionChecks.ts` beside `checkResetTimeoutMs` or inline in
  `makeCircuitBreaker`, as long as it is decided once.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### The breaker and the sink
- `packages/audit/src/CircuitBreaker.ts` — `step`, `observeState` (`:223-231`), `claimState`, the stale check (`:316-318`), `makeCircuitBreaker`, `withPermit`'s release finalizer
- `packages/audit/src/AuditDecisionSinkLive.ts` — `bounded` (`:174-190`), `stageEntry` (`:198-211`), `attemptWrite` (`:223-239`), the defaults (`:107-109`)
- `packages/audit/src/SinkOptionChecks.ts` — `checkResetTimeoutMs`, `checkStoreCallTimeout` (infinity allowed)
- `stryker.audit.mjs` — the mutation config

### Spec
- `spec/decisions/158-the-breakers-rules-are-one-transition-function.md` — the decision this phase amends
- `spec/invariants.md` INV-QD-052 (`:2473`)
- `spec/behaviors/33-audit-pipeline.md` BEH-QD-251 (`:279`), BEH-QD-379 (the store-call deadline and its infinity opt-out)

### Tests that pin today's timing
- `packages/audit/test/CircuitBreakerTransition.test.ts` O4/O5 (claimed age-out at `halfOpenAt + reset`)
- `packages/audit/test/CircuitBreaker.test.ts:137` (a claimed probe that never settles ages out), `:425-445`
- `packages/audit/test/CircuitBreakerTable.test.ts:320-340` (R2)
- `packages/audit/test/AuditSinkDeadline.test.ts`, `AuditDecisionSinkLive.test.ts`

### Planning
- `.planning/REQUIREMENTS.md` PROBE-01..04 and AX-01..08
- `.planning/ROADMAP.md` Phase 105 (success criteria), Phase 106 (depends on this phase)
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `step(rules)(state, event, now)` is already pure with `now` as an argument, so the RED row and the boundary table need no clock at all.
- `Duration.times`, `Duration.toMillis`, `Duration.isFinite`, `Duration.zero`, `Duration.infinity` (effect `Duration.ts:1890`, `:891`, `:516`, `:679`, `:696`) cover the bound's arithmetic (AX-03).
- The sink tests already drive staged and trail stores under `TestClock` with latches (`AuditSinkDeadline.test.ts`), and `scriptedPort`-style audit doubles (`AuditTrailPortTest`, `AuditStagingPortTest`, `AUDIT_HAND_LAYER_BUDGET` is empty — use the doubles).

### Established Patterns
- Options are decoded once in `makeCircuitBreaker`, never per transition (`:396-399`).
- Matchers are hoisted `Match.type` at module scope (AGENTS.md §5a); no `switch`.
- The breaker module is package-private; changing `CircuitBreakerOptions` moves no public surface.

### Integration Points
- `AuditDecisionSinkLive` is the only production caller of `makeCircuitBreaker`.
- Phase 106 puts staging under its own breaker; after it, a trail probe makes one store call, so D-03's call count is the line Phase 106 revisits.
</code_context>

<specifics>
## Specific Ideas

The defect's numbers are the regression's numbers: `resetTimeoutMs: 5000`, a store answering in about 3 s per stage and per
write, a probe still running at 5 s.
</specifics>

<deferred>
## Deferred Ideas

- A probe bound that accounts for the staging commit, if Phase 106's design makes commit part of a probe.
- Exposing the probe bound as an observable (span attribute or metric) — not asked for; noted only.
</deferred>

---

*Phase: 105-the-audit-circuit-breaker-never-abandons-a-live-probe*
*Context gathered: 2026-11-28*
