# ADR-QD-158 — The breaker's rules are one transition function

> **Document Control**
>
> | Property       | Value                                          |
> | -------------- | ---------------------------------------------- |
> | Document ID    | QADI-ADR-158                                   |
> | Revision       | 1.10                                            |
> | Effective Date | 2026-11-15                                     |
> | Status         | Accepted — amends ADR-QD-126; amended 2026-11-28 (ADR-QD-219) |
> | Author         | Qadi Engineering                               |
> | Classification | Architecture Decision Record                   |
> | Change History | 1.10 (2026-12-02): amended: decision 7's bound is the guarded call's own checked deadline (ADR-QD-223, CCR-QD-503)<br>1.9 (2026-11-29): amended: three breakers (ADR-QD-219, CCR-QD-499)<br>1.8 (2026-11-28): amended: one transition function, two instances, each probe one call (ADR-QD-219, CCR-QD-499)<br>1.7 (2026-11-28): Notes that a claim can be lost to the clock moving between admit's observe and its claim, and that only a resetTimeoutMs of a few milliseconds makes that likely.<br>1.6 (2026-11-28): CCR-QD-498 completed: the close measured<br>1.5 (2026-11-28): a claimed half-open window lasts as long as its probe can; the sink states the bound once (CCR-QD-498)<br>1.4 (2026-11-15): a string or Duration cooldown is read to the nanosecond and must come to whole milliseconds (code review iteration 3, ARCH-92, CCR-QD-436)<br>1.3 (2026-11-15): the safe-integer bound stated as exactness, not reachability; a string or Duration cooldown is read as Duration reads it (ARCH-92, CCR-QD-436)<br>1.2 (2026-11-15): Decision 4: the bounds are the safe integers, a raw non-whole reset is refused (ARCH-92, CCR-QD-436)<br>1.1 (2026-11-15): Related: BEH-QD-561 and INV-QD-335 (ARCH-92, CCR-QD-436)<br>1.0 (2026-11-15): Initial (ARCH-92, CCR-QD-436) |

---

## Context

`@qadi/audit`'s circuit breaker had five `Ref.modify` bodies in `CircuitBreaker.ts`, one per event, and each restated the
same rules: the stale-generation check, the generation's increment (eight copies across the file), the state rebuild and
the announcement of the transition. A matcher was rebuilt per call. A change to one rule meant finding every body that
restated it.

And nothing checked the options. Measured on the phase base before any source change (plan 45-01), by a table of 26
option rows over `makeCircuitBreaker` and the sink:

- `failureThreshold: NaN` built a breaker that never opened, `Infinity` the same; `0`, a negative and `-Infinity` opened it
  on the first failure; `2.5` on the third.
- A `resetTimeoutMs` at or below zero, or `NaN` (which decodes to a zero duration), flapped Open to HalfOpen on every
  read; `Infinity` never left Open; a malformed duration died with a defect when the breaker was built.
- A zero `storeCallTimeout` timed every store call out at once, which [ADR-QD-126](./126-an-audit-store-call-has-a-deadline.md)
  pinned rather than chose.

The rows ran RED against the base:

```
 Test Files  1 failed (1)
      Tests  21 failed | 5 passed (26)
```

The `failureThreshold NaN` row failed with `built a breaker that reads Closed then Closed after 10 consecutive failures`.
The five that passed are the options that work.

**Amended (2026-11-28, CCR-QD-498).** A half-open window aged out `resetTimeoutMs` after it began, whether or not its probe
was still running. A probe makes up to two store calls before it settles (a stage and a write, each bounded by
`storeCallTimeout`), so with `resetTimeoutMs: 5000` a probe still running at 5 s was abandoned: the next read reopened the
breaker, the probe's late success was dropped as stale, the next window repeated it, the breaker never closed and every
record was `Skipped`. The regressions are the describe titled `a live probe is not abandoned at the reset timeout` in
`packages/audit/test/CircuitBreakerTransition.test.ts` and in `packages/audit/test/AuditSinkDeadline.test.ts`.

## Decision

**The breaker's rules are one transition function, and an option that cannot work is refused when it is built.**
(ARCH-92, CCR-QD-436.)

1. **One pure `step`.** `step(rules)(state, event, now)` in `CircuitBreaker.ts` answers `{ next, announced }`. It is
   package-private ([ADR-QD-099](./099-entry-points-are-a-closed-list.md)): the barrel does not export it. `Success`,
   `Failure` and `Release` carry the generation they were admitted under; `Observe` and `Claim` act on the current state.
2. **Each rule once.** The stale check is written once and the generation's increment once, through a closed `ENTER`
   record keyed by status, so a status change, the increment and the announcement cannot disagree. The matchers are
   hoisted to module scope (`Match.type`, AGENTS.md §5a).
3. **Each event is one atomic step.** `run(event)` reads the clock once and calls `Ref.modify` once, so
   [INV-QD-052](../invariants.md#inv-qd-052-once-a-circuit-breaker-trips-write-is-never-attempted-again-until-reset)
   holds as before. `admit`, `withPermit` and the release finalizer keep their shape, and a tripped breaker still has no
   public error ([BEH-QD-251](../behaviors/33-audit-pipeline.md#beh-qd-251-a-tripped-circuit-breaker-skips-the-write-not-the-stage-and-its-transitions-are-atomic-under-concurrency)).
4. **A typed refusal.** `InvalidAuditSinkOption` is a `Data.TaggedError` carrying `option` (the closed three:
   `failureThreshold`, `resetTimeoutMs`, `storeCallTimeout`) and the raw `received`. `makeCircuitBreaker` refuses a
   `failureThreshold` that is not a positive safe integer and a `resetTimeoutMs` that is not a finite, positive, whole
   number of milliseconds within the safe integers (a raw number is tested for being whole before it is decoded, because
   `Duration.millis` rounds `1.0000000001` to one millisecond; a string or `Duration` value is read to the nanosecond `Duration` keeps and must come to whole milliseconds, so
   `"1.5 millis"` is refused).
   Past `Number.MAX_SAFE_INTEGER` a count by one and a millisecond sum stop being exact, so such a bound is refused with
   `NaN` and `Infinity`; a large value under it is accepted as the host's choice, however long it takes to reach. The sink refuses a `storeCallTimeout` that is not a positive duration, and keeps
   `Duration.infinity` as no deadline
   ([BEH-QD-379](../behaviors/33-audit-pipeline.md#beh-qd-379-a-store-call-is-bounded-by-the-sinks-deadline)).
5. **The layer's type moves.** `AuditDecisionSinkLive` is
   `Layer.Layer<DecisionSink, InvalidAuditSinkOption, AuditTrailPort>`, where its error was `never`.
6. **A claimed half-open window lasts as long as its probe can.** (2026-11-28, CCR-QD-498.) `Rules` gains
   `probeBoundMillis` (whole, non-negative milliseconds). `Observe` ages an unclaimed window out `resetTimeoutMillis` after
   `halfOpenAt` and a claimed one `resetTimeoutMillis + probeBoundMillis` after it; a moment strictly before the limit keeps
   the window and the limit reopens it. `Claim` applies the unclaimed age-out first: a claim at or past
   `halfOpenAt + resetTimeoutMillis` finds the window aged out, reopens it as an `Observe` there would, and is lost, so
   `admit`'s re-read answers `Refused` and nothing is written while the breaker is `Open`
   ([INV-QD-052](../invariants.md#inv-qd-052-once-a-circuit-breaker-trips-write-is-never-attempted-again-until-reset)).
   `admit` observes and claims in two steps and the clock can move between them; with the claim applying the age-out, a claim
   is always made before the unclaimed limit, so the claimed limit always lies more than `probeBoundMillis` past the claim,
   with no claim time on the state: `StateHalfOpen` keeps `generation`, `halfOpenAt` and `probeClaimed`. `step` still never
   reads the clock; `Release`, `Success` and `Failure` are unchanged. A probe that never settles is still released, at its
   limit.
   (2026-11-28 note.) A claim can be lost without any other caller having claimed: `admit` reads the clock once for the
   observe that opens the window and again for the claim, and when the clock reaches `halfOpenAt + resetTimeoutMillis` between
   the two reads the claim finds the window aged out. `admit` then answers `Refused`, the claim having reopened the window,
   and the next `record` finds a fresh window. Only a `resetTimeoutMs` of a few milliseconds, within one scheduler tick of the
   gap between the two reads, makes that likely. `admit` deliberately does not claim against the observed instant: that would
   let a claim start a probe the unclaimed age-out would already have released.
7. **The bound has one source, the sink, and is a parameter, never an option.** (2026-11-28, CCR-QD-498.)
   `CircuitBreakerOptions.probeBound` is a required `Duration`, so the breaker holds no second opinion of it.
   `makeCircuitBreaker` resolves it once, where it resolves `resetTimeoutMs`: a finite bound is rounded up to whole
   milliseconds (`Math.ceil` of `Duration.toMillis`, so a sub-millisecond bound never shortens the window) and capped at
   `Number.MAX_SAFE_INTEGER`; `Duration.infinity` has no bound of its own, so it resolves to `resetTimeoutMillis` and a claimed
   window ages out `2 × resetTimeoutMs` after it began. No `Infinity` reaches a sum. `AuditDecisionSinkLive`'s `probeBoundOf`
   is the one place the sink states it: `storeCallTimeout` times the store calls a probe makes before `attempt` settles, two
   with staging wired (the stage, then the write) and one without; the commit runs after `attempt` has settled and is not part
   of the probe. It is never an `AuditDecisionSinkOptions` field. A later change to what a probe contains changes that count
   and nothing in the breaker. Because the bound needs it, the sink checks `storeCallTimeout` before it builds the breaker.

## Alternatives considered

- **A defect at construction, as BEH-QD-166 makes a cache bound.** Rejected. A `decisionCacheLayer`'s `capacity` is a
  constant the caller wrote in code, so a bad one is a programming error. These options are deployment configuration,
  often read from the environment, so a composition must be able to report a bad one; a defect would end the process with
  no way for the caller to say which value was wrong. (BEH-QD-166 is in `spec/behaviors/21-decision-cache.md`.)
- **Refuse `Duration.infinity` for `storeCallTimeout` too.** Rejected: [BEH-QD-379](../behaviors/33-audit-pipeline.md#beh-qd-379-a-store-call-is-bounded-by-the-sinks-deadline)'s
  MUST and the documented opt-out. Only zero, a negative, `NaN`, `-Infinity` and a malformed value become refusals.
- **Validate in the sink only.** Rejected: a breaker built anywhere else would be unchecked, and the breaker is where
  the threshold and the cooldown are used.
- **A `Claim` carrying a generation.** Rejected: stricter than the base. A claim acts on the current state, as it did.
- **A shared helper over the five bodies.** Rejected: it leaves five places that call it and restate the increment.
- **A `switch` in `step`.** Rejected: `SWITCH_BUDGET` ([AGENTS.md](../../AGENTS.md) §5a) is an exact list, and `step`
  runs on a path where the hoisted `Match.type` is the house form.
- **`step` in the barrel.** Rejected by [ADR-QD-099](./099-entry-points-are-a-closed-list.md): out of the barrel means
  not importable, and the rules stay free to change.
- **Claim time on the state (`claimedAt`).** (2026-11-28, CCR-QD-498.) Rejected: exact, but a new field every `StateHalfOpen`
  literal must carry, and it buys nothing over decision 6's limit.
- **No age-out while a probe is claimed.** (2026-11-28, CCR-QD-498.) Rejected: a probe that never settles, a `use` that
  returns without calling `attempt`, or an adapter that makes itself uninterruptible and outlives `Effect.timeoutOrElse`
  would wedge the breaker half-open with every record `Skipped`.
- **No claimed age-out under `Duration.infinity`.** (2026-11-28, CCR-QD-498.) Rejected: a store that hangs once wedges the
  breaker for good, even after it recovers.
- **Refusing `resetTimeoutMs < 2 × storeCallTimeout` when the layer is built.** (2026-11-28, CCR-QD-498.) Rejected: it moves
  the defect into configuration and leaves the transition function wrong by itself.
- **The bound as an option or a breaker default.** (2026-11-28, CCR-QD-498.) Rejected: a second opinion that can disagree
  with the sink that makes the calls.

## Consequences

- **Breaking** for `@qadi/audit` (minor). The layer's error channel is `InvalidAuditSinkOption` where it was `never`. A
  zero, negative, non-finite, fractional or malformed option once accepted is refused. A composition passing no option, or
  valid ones, behaves as before; code that annotates the layer, or an `Effect` that provides it, with an error of `never`
  must widen it.
- **Unchanged.** A breaker's status, its announcements and `transitionsTotal`, and every existing breaker test.
- **`Duration.zero` for `storeCallTimeout` is refused**, amending ADR-QD-126: the pinned zero behaviour no longer
  happens. `Duration.infinity` still means no deadline.
- **ADR-QD-056's quote of the old layer type is history.** [ADR-QD-056](./056-audit-companion-package.md) quotes
  `Layer.Layer<DecisionSink, never, AuditTrailPort>` and is left as written; this decision records the change.
- `resetTimeoutMs` keeps its name. Mutation is measured on `CircuitBreaker.ts` and `AuditDecisionSinkLive.ts`. No
  house-style budget changes.
- **Patch** for `@qadi/audit` (2026-11-28, CCR-QD-498): a slow but healthy store can now close the breaker. No option, export
  or type changes.
- **Unchanged tests.** A zero bound computes the limits the breaker computed before, and every breaker a test builds passes
  `Duration.zero`, so no existing breaker test moved.
- **Refusal order.** An input with several invalid options now reports `storeCallTimeout` first.
- **The longest claimed window.** A claimed window can stay half-open up to `resetTimeoutMs + 2 × storeCallTimeout` after it
  began when staging is wired: 40 s with the defaults, `resetTimeoutMs` 30 s and `storeCallTimeout` 5 s.
- **Mutation** (2026-11-28, CCR-QD-498). One invocation at the base and at the close, alone: `CircuitBreaker.ts` scored 85.29
  at the base (116 killed, 20 survived) and 91.56 at the close (141 killed, 13 survived), and `AuditDecisionSinkLive.ts`
  scored 100 at both (49 killed, none survived). On the 103 lines the change added, 36 mutants were selected: 30 killed and 6
  ignored as static, none survived and none uncovered. Nothing was re-baselined and no test was added to close a survivor.

## Effect modules checked

(2026-11-28, CCR-QD-498.) Each mechanism the amendment needs, against the installed `effect`.

| Mechanism | Module | Used? |
| --------- | ------ | ----- |
| The bound as a multiple of `storeCallTimeout` | `Duration.times`, `node_modules/effect/src/Duration.ts:1890` | Yes |
| The bound in milliseconds | `Duration.toMillis`, `node_modules/effect/src/Duration.ts:891` | Yes |
| Telling a finite bound from `Duration.infinity` | `Duration.isFinite`, `node_modules/effect/src/Duration.ts:516` | Yes |
| The zero bound a test passes | `Duration.zero`, `node_modules/effect/src/Duration.ts:679` | Yes |
| The unbounded input | `Duration.infinity`, `node_modules/effect/src/Duration.ts:696` | Yes, resolves to `resetTimeoutMillis` |
| The smaller of two durations | `Duration.min`, `node_modules/effect/src/Duration.ts:1516` | No: the cap is on a millisecond count, not a `Duration` |
| The cap at `Number.MAX_SAFE_INTEGER` | `Number.min`, `node_modules/effect/src/Number.ts:1040` | No: the house form is `Math.min`, as in `packages/core/src/RelationshipResolver.ts:215` |
| Rounding a bound up to whole milliseconds | `Number.round`, `node_modules/effect/src/Number.ts:1437` | No: it rounds to a precision, not up; no effect module rounds a millisecond count up, so `Math.ceil` |
| Whether the sink has a staging port | `Effect.serviceOption`, `node_modules/effect/src/Effect.ts:12714`, with `Option.isSome`, `node_modules/effect/src/Option.ts:385` | Yes: the sink already reads staging through `Effect.serviceOption`, and the probe's call count follows it |
| The claim row's clock | `Clock.Clock`, `node_modules/effect/src/Clock.ts:192`, with `Effect.provideService`, `node_modules/effect/src/Effect.ts:13086` | Yes, in a test that moves the clock between the observe and the claim |

## Related

- [ADR-QD-126](./126-an-audit-store-call-has-a-deadline.md), which this amends
- [ADR-QD-056](./056-audit-companion-package.md)
- [ADR-QD-099](./099-entry-points-are-a-closed-list.md)
- [ADR-QD-044](./044-an-optional-decision-sink.md)
- [BEH-QD-251](../behaviors/33-audit-pipeline.md#beh-qd-251-a-tripped-circuit-breaker-skips-the-write-not-the-stage-and-its-transitions-are-atomic-under-concurrency), [BEH-QD-379](../behaviors/33-audit-pipeline.md#beh-qd-379-a-store-call-is-bounded-by-the-sinks-deadline)
- [BEH-QD-561](../behaviors/33-audit-pipeline.md#beh-qd-561-a-breaker-or-audit-sink-option-that-cannot-work-is-refused-when-it-is-built)
- [INV-QD-052](../invariants.md#inv-qd-052-once-a-circuit-breaker-trips-write-is-never-attempted-again-until-reset)
- [INV-QD-335](../invariants.md#inv-qd-335-a-circuit-breakers-generation-increments-exactly-when-its-status-changes)
- BEH-QD-166 (`spec/behaviors/21-decision-cache.md`), the contrast

## Amendment (2026-11-28, ADR-QD-219, CCR-QD-499)

One transition function, two instances. [ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md) builds a second breaker
for staging with the same rules and the same `withPermit`, so no staging-specific breaker code exists. Each permit now covers
one store call, so the probe bound both breakers receive is `storeCallTimeout`, stated once in the sink: the trail's falls
from two deadlines to one when staging is wired, and decision 7's `probeBoundOf` and its count of store calls a probe makes
are gone with it. `Duration.infinity` keeps this decision's one-more-cooldown rule. The breaker's transitions metric is a
required option, and `transitionsTotal` is renamed `trailBreakerTransitionsTotal` (same id and description) beside the new
`stagingBreakerTransitionsTotal`; the sentence of Consequences that calls `transitionsTotal` unchanged is superseded by this
amendment, as is the longest claimed window it gives for a sink with staging wired, which is now `resetTimeoutMs +
storeCallTimeout`.

> **Amended in CCR-QD-499 (2026-11-29, ADR-QD-219).** "One transition function, two instances" now reads three: the trail's, the stage's and the commit's, each permit one store call bounded by `storeCallTimeout`. "Beside the new `stagingBreakerTransitionsTotal`" now reads beside `stageBreakerTransitionsTotal` and `commitBreakerTransitionsTotal`. The transition function is still unchanged and holds no staging branch ([ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md)).

## Amendment (2026-12-02, ADR-QD-223, CCR-QD-503)

**Decision 7's bound has one source, the guarded call's own checked deadline, and it is no longer the sink's.**
`makeGuardedStoreCall` checks `storeCallTimeout` first and passes the checked deadline as `probeBound`, so the sink states no
bound and no caller can supply a second one (a type pin and the `[guarded-store-call]` gate hold it). `probeBound` stays a
required `CircuitBreakerOptions` parameter that `makeCircuitBreaker` resolves as before, and the breaker still checks
`failureThreshold` and `resetTimeoutMs` itself. `step`, `Rules`, `probeBoundMillisOf` and `State` are unchanged. See
[ADR-QD-223](./223-one-guarded-store-call-for-the-audit-sink.md).
