# ADR-QD-223 — One guarded store call for the audit sink

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-223                                                       |
> | Revision       | 1.1                                                                |
> | Effective Date | 2026-12-02                                                         |
> | Status         | Accepted — amends ADR-QD-126, ADR-QD-158 and ADR-QD-219            |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.1 (2026-12-02): the close's scores and coverage (CCR-QD-503)<br>1.0 (2026-12-02): accepted (ARCH-148, CCR-QD-503)                  |

---

## Context

The audit sink makes three store calls per record, `stage`, `write` and `commit`, and each ran the same sequence by hand: take
the call's breaker permit, match on `Refused | Admitted`, run the call inside `admitted.attempt(…)` with the deadline around it,
test the exit, and map the answer onto that call's own shed, failed or ok tag. Two rules decided correctness at each call
site, and each caller had to get both right:

- **The deadline goes inside the attempt**, so the breaker counts a deadline as a failed attempt and not as an interruption it
  ignores ([ADR-QD-126](./126-an-audit-store-call-has-a-deadline.md) D-03). The rule was restated in four comments, one at each
  call and one at the helper.
- **The breaker's probe bound equals the deadline**, so a probe holds its half-open window for one deadline
  ([ADR-QD-158](./158-the-breakers-rules-are-one-transition-function.md) decision 7,
  [ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md) item 5). It was an unchecked convention, one binding in the
  sink (`const probeBound = storeCallTimeout`) that the sink's two `makeCircuitBreaker` calls read, while every breaker test
  passed `Duration.zero`.

There is **no live defect**: every outcome, every transition and every span was right at the phase base, and a
characterisation written there (`StoreCallOutcomes.characterisation.test.ts`, 30 rows, green before any source changed) pins
that. The cost was that a fourth store call, or an edit to one of the three, could break either rule with every test green.

## Decision

1. **One module owns one store call.** `packages/audit/src/GuardedStoreCall.ts` is package-private
   ([ADR-QD-099](./099-entry-points-are-a-closed-list.md): not in the barrel, not in the `exports` map, no row in
   `spec/overview.md`). An instance owns its breaker's permit, its deadline inside the attempt (D-03, now stated in that
   module's header once) and a probe bound equal to that deadline.
2. **The constructor checks the deadline first and passes it as the bound.** `makeGuardedStoreCall` is an
   `Effect.fn("qadi.audit.makeGuardedStoreCall")` taking `{ failureThreshold, resetTimeoutMs, storeCallTimeout, transitions,
   storeError }`. It checks `storeCallTimeout` (`checkStoreCallTimeout`) first, then builds its breaker with `probeBound` set to
   that checked deadline, so `makeCircuitBreaker` checks the other two options after it, and an input with several invalid
   options is still refused for `storeCallTimeout` first ([BEH-QD-561](../behaviors/33-audit-pipeline.md#beh-qd-561-a-breaker-or-audit-sink-option-that-cannot-work-is-refused-when-it-is-built)).
   `storeError`, the port's error class, is fixed per instance, because each instance guards one kind of call: the trail's
   `AuditWriteError`, and `AuditStagingError` for the stage and the commit. The timeout message is unchanged byte for byte.
3. **`run` answers a closed union.** `StoreCallResult<A, E> = Shed | Failed { cause } | Ok { value }`, built with
   `Data.TaggedEnum.WithGenerics<2>`. A refused permit is `Shed` and the call is not made. A deadline, a typed failure, a
   defect or the adapter's own self-interruption is `Failed`, counted by the breaker. A caller's interruption is none of the
   three: it interrupts `run`, as it interrupts the attempt, and nothing is counted
   ([BEH-QD-251](../behaviors/33-audit-pipeline.md#beh-qd-251-a-tripped-circuit-breaker-skips-the-write-not-the-stage-and-its-transitions-are-atomic-under-concurrency),
   ADR-QD-126 D-04). `run` answers once the permit is released.
4. **`run` opens no span.** The breaker's `withPermit` span stays the one span per store call, so "a record's commit takes its
   permit after the trail permit is released" keeps exactly three `qadi.audit.circuitBreaker.withPermit` spans, each a direct
   child of `qadi.audit.record`. No span name or attribute is added or moved.
5. **The instance has no `status`.** The decision to build it left a `status` member allowed if a caller read it. None does:
   the sink never reads a breaker's status, so `GuardedStoreCall` is `{ run }` and the member is not added.
6. **The sink holds three instances and states only the order.** The trail's instance is always built; the stage and commit
   instances are built only when `AuditStagingPort` is wired, under the unchanged `Effect.serviceOption`,
   `Effect.transposeOption` and `Effect.all`. The record is stage, then write, then commit. The commit runs after
   `trail.run` has answered, so after the trail permit is released, **by construction**: the `Effect<Effect<…>>` "rest of the
   record" shape and its `Effect.flatten`, which [ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md)'s amendment
   introduced to get that property, are gone. ADR-QD-219 item 5's "one binding in the sink that both `makeCircuitBreaker` calls
   read" is now one binding in each guarded call, its own deadline, and its three breakers are three guarded calls. The sink
   imports no permit, no breaker constructor, no `Exit`, no `Cause` and no option check. Each guarded answer is mapped onto
   the sink's own tag by a module-scope `Match.type(…).pipe(Match.tagsExhaustive(…))`, so a fourth answer is a compile error.
   A store call is passed to `run` unevaluated, as `Effect.suspend(() => port.method(…))`: a call built as an argument would
   reach the store before the permit is taken, and a shed call must never reach it (found at the first green run, which
   failed eleven call-count rows).
7. **The bound cannot be supplied separately, and three checks hold it.**
   - *Type.* `makeGuardedStoreCall`'s options have no `probeBound`. `packages/audit/test/GuardedStoreCall.tst.ts` refuses one
     through `Params<…>` (the function returns an `Effect`, AGENTS.md §6, ADR-QD-175), with a positive twin, and
     `NOT_CALLABLE_PIN_BUDGET` gained its row.
   - *Gate.* `[guarded-store-call]` in `scripts/check-house-style.mjs` allows the tokens `makeCircuitBreaker` and
     `timeoutOrElse` in `packages/audit/src` only in `CircuitBreaker.ts` (1, the declaration) and `GuardedStoreCall.ts` (3, the
     import, the one call and the one `Effect.timeoutOrElse`), checked in both directions, so a second production caller,
     whose bound would again be its own choice, fails the merge gate. AGENTS.md §6 carries its table.
   - *Behaviour.* The window rows fail under a doubled bound: against a scratch that passed `Duration.times(deadline, 2)`, six
     rows failed, the three "a claimed window … is kept for one deadline" rows of `GuardedStoreCall.test.ts` and of
     `StoreCallOutcomes.characterisation.test.ts`.

   `CircuitBreakerOptions.probeBound` stays a required breaker option, so the breaker states no opinion of its own
   (ADR-QD-158 decision 7); its doc names the guarded call's checked deadline as its one production source.
8. **The breaker's permit shrinks (owner-approved).** The permit `withPermit` hands to its caller is `Admitted { attempt }`.
   The probe flag and the window's generation live in a module-private admission record that `admit` builds and `withPermit`'s
   span annotation and release read, so no caller sees or can forge what guards a probe's release. `qadi.audit.permit` and
   `qadi.audit.probe` stay on the span with the same values. `CircuitBreaker.tst.ts` pins that `Admitted` has `attempt` and
   neither of the other two. The owner's answer, asked in the autonomous run because it changes how the BRKR-04
   characterisation (`CircuitBreakerTable.test.ts`) and the breaker's own tests read a permit:

   > **OA-1, 2026-12-01:** "Shrink the permit (Recommended)".

   The adapter reads `probe` from the `qadi.audit.probe` attribute of the permit's `withPermit` span through a collecting
   tracer, and `generation` as the total of the breaker's transitions metric under `isolatedMetrics` (INV-QD-335). All 13
   `{ probe, generation }` cells keep their literal expected values byte for byte. The stated cost: the generation reading is
   derived from the announcement count the table's `announced` column already pins, so in substance the table no longer
   checks `generation` independently; `CircuitBreakerTransition.test.ts` still pins `State.generation` through `step`.
9. **The deadline matrix moved to the guarded call's own test (owner-approved).** The sink test held a matrix of the deadline
   and the probe's bound that is a property of one store call. The owner's answer, asked because several of those tests were
   RED regressions first (ADR-QD-126 names five, and ADR-QD-219 item 13 needed approval to amend two and delete one):

   > **OA-2, 2026-12-01:** "Move the matrix (Recommended)".

   Thirteen tests moved from `AuditSinkDeadline.test.ts` to `GuardedStoreCall.test.ts`, and eleven stay as ordering, wiring and
   sink-level cases. Each moved expectation is kept, re-stated over the answer it corresponds to (`Skipped`, `StageShed` and
   `CommitShed` are `Shed`; `WriteFailed`, `StageFailed` and `CommitFailed` are `Failed`; the written, staged and committed
   tags are `Ok`), and the phase evidence holds the thirteen-row inventory with each base expected value, the guarded row's
   title and its expected value. `GuardedStoreCall.test.ts` holds 28 rows, each with its own literal expectation, every one
   under `isolatedMetrics` and none building an audit port error by hand; three of the moved held-probe rows open their
   breaker with `Effect.die` where the sink test used a typed failure, because a test may not construct an audit error
   (`PORT_DOUBLE_BUDGET`), and the breaker counts both alike. `110-characterisation-audit.mjs` holds the sink test to exactly
   the thirteen removals. INV-QD-052's Enforcement paragraph is restated with the moved titles in the invariant document.
10. **`step` is unchanged.** `step`, `Rules` (with `probeBoundMillis`), `probeBoundMillisOf`, `State`, the events and the three
    transitions metrics are byte-identical to the phase base (ADR-QD-158). The breaker's diff is `probeBound`'s doc, `Admitted`,
    `admit` and `withPermit`, plus one correction its module header needed: it named the sink as the file that constructs the
    breaker, which was false from the sink's move, and now names `GuardedStoreCall.ts`.

**A note on what the phase's characterisation audit allows.** `110-characterisation-audit.mjs` holds every audit
characterisation to its rule against the phase base. Its "top-level const" allowance also admits a `const` declared one level
inside a describe that the move empties, because `heldStagingProbe` sat inside the describe "the probe's bound comes from the
sink" and only the moved tests used it; a top-level-only rule would have refused the real move.

## Alternatives rejected

- **Extending `CircuitBreaker.ts` with the deadline and the result.** The breaker would own a store's error type and a timeout
  message, and its header ("no I/O of its own", "fully internal, no port") would stop being true.
- **Folding the breaker's admission into the new module,** leaving `CircuitBreaker.ts` only `step` and the metrics. It splits
  the probe protocol the breaker's header calls its own detail, and rewrites the breaker's three test files, the BRKR-04
  characterisation's adapter included, for no gain over decision 8.
- **The sink checks the deadline once and passes a checked `Duration`.** A guarded call could then be built from an unchecked
  one (`Duration.zero`): the unchecked convention moved one level down.
- **A branded "checked deadline" type.** It adds a type whose only job the constructor already does, at layer build, three
  times at most.
- **Answering an `Exit` plus a `Refused` and letting the sink classify.** That is the step every caller repeated.
- **A `Result`.** It has two arms, so it merges shed into failed or ok, and the three map to three distinct sink tags.
- **A traced `run`, `Effect.fn("qadi.audit.storeCall")`.** It nests every permit span one level deeper, breaks the sink's
  permit-span row and adds a span no deployment asked for.
- **Removing `probeBound` from the breaker,** so the breaker takes the deadline and applies it inside `attempt` itself. The
  breaker would own store I/O policy, and the characterisation's bound rows would need their inputs changed.
- **Joining core's port registry.** It stays rejected, as [ADR-QD-126](./126-an-audit-store-call-has-a-deadline.md) rejected it:
  the guarded call is the audit package's own module, nothing in it is a port description, and the audit ports are not read
  during evaluation.

## Effect modules checked

The installed `effect` (4.1.2) was read for a module that does each of these before code was written. Places are in
`node_modules/effect/src`.

| Module | Name | Read at | Verdict |
| ------ | ---- | ------- | ------- |
| `effect/Data` | `TaggedEnum.WithGenerics`, `taggedEnum` | `Data.ts:223` | Used. `StoreCallResult<A, E>` is a generic tagged enum whose constructors infer (`Failed({ cause })`, `Ok({ value })`, `Shed()`); chosen over three generic `Data.TaggedClass`es. |
| `effect/Effect` | `timeoutOrElse` | `Effect.ts:9148` | Used, once, in `GuardedStoreCall.ts`: the deadline, failing with the port's own error and a `Cause.TimeoutError`. |
| `effect/Effect` | `acquireUseRelease` | `Effect.ts:13740` | The breaker's `withPermit`, unchanged: the probe's release on every exit stays there, and the guarded call adds no release code. |
| `effect/Effect` | `suspend` | `Effect.ts:1780` | Used by the sink so a store call is built only under an admitted permit (decision 6). |
| `effect/Exit` | `match` | `Exit.ts:776` | Used: the attempt's exit becomes `Failed` or `Ok`. |
| `effect/Match` | `type`, `tagsExhaustive` | `Match.ts:364`, `:1406` | Used, module-scope, for the sink's three mappings, so a fourth answer is a compile error. |

No module states "a store call under a breaker and a deadline": the guarded call composes the breaker, `timeoutOrElse` and
`Exit.match`, and nothing replaces it.

## Consequences

**What a caller observes is unchanged.** No option, export, type, outcome, metric, log line, span name or span attribute moves
(the surface is compared with `110-surface-base.json` at the close; `index.ts` and `test/surface.test.ts` are untouched). The change is a patch to
`@qadi/audit`, and the breaker and the sink's internals are not exported, so there is no upgrade-guide entry.

**The bound and the deadline live in one module.** A fourth store call is one `makeGuardedStoreCall` with its error class,
and cannot choose its own bound or place its deadline outside the attempt: the pin and the gate refuse the first, and the
window rows and the matrix refuse the second. The sink's test reads as the order stage, write, commit, and the sink's source
is 306 lines where it was 338.

**What the records now say.** ADR-QD-126's "Where it applies" reads `GuardedStoreCall.ts`; ADR-QD-158 decision 7's bound has
one source, the guarded call's checked deadline; ADR-QD-219 item 5 and its amendment read one binding in each guarded call.
Each carries a dated amendment section and a revision.

**Deviations from the plan, as the phase recorded them.**

- A refused permit reached the staging store, because the first wiring built `port.commit(handle)` as an argument before the
  permit was taken; the fix is decision 6's `Effect.suspend`, applied to the commit, the stage and the write.
- `GuardedStoreCall` has no `status` (decision 5).
- Three of the moved held-probe rows open their breaker with `Effect.die`, their expected values unchanged (decision 9).
- The `CircuitBreaker.ts` module header named the wrong constructor of the breaker, and was corrected (decision 10).
- The characterisation audit allows one `const` one level inside an emptied describe (the closing note of the Decision).

**The close's mutation scores and coverage** (2026-12-02), measured with the base's own invocation, alone, against
`110-mutation-base.json` and `110-coverage-base.json`: `AuditDecisionSinkLive.ts` 100 (base 100), `CircuitBreaker.ts` 100 (base
92.21), and `GuardedStoreCall.ts` 100, judged against the sink's base of 100 because the store-call lines moved out of the sink.
Every mutant on a line the phase added is killed (38, 17 and 19 mutants on the added lines of the three files), and no mutant
is argued equivalent. One of them survived the first close run, the refused admission's `probe` flag read `true`, and is killed by
a row of `CircuitBreaker.test.ts` that pins a refused permit's span as not a probe. Coverage is 100 on lines, branches, functions
and statements for each of the three files and for the audit total, as at the base (898 tests). The public surface is equal
(`surface-diff: equal, 954 exports over 10 entries`), as the patch changeset says.

## Related

- [ADR-QD-099](./099-entry-points-are-a-closed-list.md), kept
- [ADR-QD-126](./126-an-audit-store-call-has-a-deadline.md), amended
- [ADR-QD-158](./158-the-breakers-rules-are-one-transition-function.md), amended
- [ADR-QD-219](./219-audit-staging-runs-under-its-own-breaker.md), amended
- [BEH-QD-251](../behaviors/33-audit-pipeline.md#beh-qd-251-a-tripped-circuit-breaker-skips-the-write-not-the-stage-and-its-transitions-are-atomic-under-concurrency)
- [BEH-QD-379](../behaviors/33-audit-pipeline.md#beh-qd-379-a-store-call-is-bounded-by-the-sinks-deadline)
- [BEH-QD-561](../behaviors/33-audit-pipeline.md#beh-qd-561-a-breaker-or-audit-sink-option-that-cannot-work-is-refused-when-it-is-built)
- [INV-QD-052](../invariants.md#inv-qd-052-once-a-circuit-breaker-trips-write-is-never-attempted-again-until-reset)
- [INV-QD-335](../invariants.md#inv-qd-335-a-circuit-breakers-generation-increments-exactly-when-its-status-changes)
- BEH-QD-853 to BEH-QD-857 and INV-QD-453 to INV-QD-454, as the behaviour and invariant documents assign them
- CCR-QD-503 (`spec/README.md`)
