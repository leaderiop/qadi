# ADR-QD-219 — Audit staging runs under its own breaker

> **Document Control**
>
> | Property       | Value                                                                              |
> | -------------- | ---------------------------------------------------------------------------------- |
> | Document ID    | QADI-ADR-219                                                                       |
> | Revision       | 1.4                                                                                |
> | Effective Date | 2026-11-28                                                                         |
> | Status         | Accepted — amends ADR-QD-056, ADR-QD-126, ADR-QD-158, ADR-QD-159 and ADR-QD-161; amended 2026-11-29 (CCR-QD-499) |
> | Author         | Qadi Engineering                                                                   |
> | Classification | Architecture Decision Record                                                       |
> | Change History | 1.4 (2026-12-02): amended: one binding in each guarded call, the commit after the trail permit by construction (ADR-QD-223, CCR-QD-503)<br>1.3 (2026-11-29): CCR-QD-499 completed again: the close re-taken after three breakers<br>1.2 (2026-11-29): amended: three breakers, the commit after the trail permit (CCR-QD-499)<br>1.1 (2026-11-29): CCR-QD-499 completed: the close measured<br>1.0 (2026-11-28): accepted (CCR-QD-499)                                            |

---

## Context

`stageEntry` in `AuditDecisionSinkLive.ts` runs inside the trail breaker's permit but before the permit is read, and it has no
breaker of its own. `writtenStaging` then awaits `commit` after the trail write, again with no breaker. So with a hung staging
store every record waits `storeCallTimeout` (5 s by default) on the stage and again on the commit, and an open trail breaker
sheds none of it, because the trail breaker guards the write alone. A sink whose staging store is down is as slow as its
slowest store call, whatever the trail's state.

Staging is the recovery path while the trail is open ([BEH-QD-251](../behaviors/33-audit-pipeline.md#beh-qd-251-a-tripped-circuit-breaker-skips-the-write-not-the-stage-and-its-transitions-are-atomic-under-concurrency):
a tripped breaker "skips the write, not the stage"), so skipping `stage` when the trail breaker is open is not the fix. The
store that needs a breaker is the staging store, and it needs its own, with the rules the trail's already has.

## Decision

**Audit staging runs under its own breaker: a second instance of the one transition function, outside the trail permit, each
permit one store call.**

1. **A second breaker instance.** The sink's layer builds a second `makeCircuitBreaker` for staging, only when `AuditStagingPort`
   is wired. It uses the same transition function and the same `withPermit` admission as the trail's (one probe per half-open
   window, the lost-claim re-read, release on every exit through `Effect.acquireUseRelease`), so a leaked staging probe cannot
   wedge staging half-open, and no staging-specific breaker code exists.
2. **One permit per store call.** `stage` and `commit` each take their own staging permit. They are the same store, so a failed
   or timed-out `commit` counts against the staging breaker exactly as a failed `stage` does, and a commit can be shed. The
   stage permit settles when `stage` settles and is never held across the trail write.
3. **The order is unchanged.** Per record: stage, then write, then commit. Stage still runs while the trail breaker is open
   (BEH-QD-251): staging is the recovery path in exactly that case.
4. **The two breakers are independent.** A staging failure never moves the trail breaker and a trail failure never moves the
   staging breaker.
5. **One probe bound.** Every permit now covers exactly one store call bounded by `storeCallTimeout`, so both breakers' probe
   bound is `storeCallTimeout`: one binding in the sink that both `makeCircuitBreaker` calls read. The trail's bound falls from
   two deadlines to one when staging is wired. `probeBoundOf` and its staging parameter are deleted, because there is no longer
   a choice to make. `Duration.infinity` keeps [ADR-QD-158](./158-the-breakers-rules-are-one-transition-function.md)'s rule:
   the breaker gives it one more `resetTimeoutMs`.
6. **No new option.** `failureThreshold`, `resetTimeoutMs` and `storeCallTimeout` apply to each breaker, and the options'
   doc comments say so. `SinkOptionChecks.ts` does not change.
7. **No bulkhead.** Nothing asks for a cap on concurrent staging calls, and a bulkhead has no Open state to shed from.
8. **The transitions metric belongs to the breaker.** `makeCircuitBreaker` takes it as a required
   `CircuitBreakerOptions.transitions: Metric.Frequency`, and `announceTransition` updates that one. `CircuitBreaker.ts` holds
   two module-scope declarations sharing `CIRCUIT_BREAKER_STATUSES`: `trailBreakerTransitionsTotal` keeps the id
   `qadi_audit_circuit_breaker_transitions_total` and its description, so a dashboard reading it keeps working, and
   `stagingBreakerTransitionsTotal` is `qadi_audit_staging_circuit_breaker_transitions_total` with the description
   `Staging circuit breaker state transitions, by the state transitioned to.` `transitionsTotal` is renamed, not kept; it was
   never in the barrel. A breaker that is given a metric announces to it and to no other, so a later instance cannot announce
   to the trail's series by default.
9. **The unions, in full.** `WrittenStaging` is `NotWired | StageFailed | StageShed | Committed | CommitFailed | CommitShed`
   and `UnwrittenStaging` is `NotWired | Staged | StageFailed | StageShed`. The sink-private `StageResult` gains `StageShed`, so
   `unwrittenOf`'s mapping by tag still restates nothing. `AuditWriteOutcome` and `Durability` do not change: `Written` with any
   staging is `Trail`.
10. **A shed stage can lose an entry, and it is reported.** `LostWord` gains `shed`. A `StageShed` that is unwritten (the trail
    write failed or was skipped) is `{ durability: "Lost", lost: "shed" }`: counted on `qadi_audit_entries_lost_total` with
    `staging: "shed"`, logged at warn with the existing `unwrittenLine` wording plus the new clause `staging breaker open`, and
    passed to `onOutcome` with its entry. Existing log wording does not change.
11. **The labels.** `StagingLabel` gains `stage_shed` and `commit_shed`. `StageShed` reports `["stage_shed"]` under every trail
    outcome, and `CommitShed` reports `["staged", "commit_shed"]` because its stage succeeded, as `CommitFailed` reports
    `["staged", "commit_failed"]`. `CommitShed` logs a warn line with no cause, `audit staging commit shed: entry is durable in
    the trail, but its staged copy will remain marked uncommitted in the staging store, because the staging breaker is open`.
    `StageShed` under `Written` logs nothing, as `StageFailed` under `Written` does not.
12. **A double that holds a call.** The audit doubles gain `AuditPortReply.Held({ started, release })`: the call opens `started`
    when it begins and answers as `Ok` once the test opens `release`. It stays interruptible, so a store deadline still applies
    to it. A test can then tell that a call has started, and let it finish when it chooses.
13. **Two existing sink tests are amended, with the owner's approval on 2026-11-28, and one table row goes.** All three are in
    `packages/audit/test/AuditSinkDeadline.test.ts`:
    - `a probe still running when the reset timeout passes settles, and its success closes the breaker` keeps its title and its
      claim. Its slow probe becomes the trail write itself, scripted through `Held`, because the stage no longer sits inside
      the trail probe; only the scripting and the expected outcome strings move.
    - `with staging wired, a claimed window is kept for two deadlines, the stage's and the write's` becomes
      `with staging wired, a claimed window is kept for one deadline, the write's`, because the trail probe is now one call.
    - The row `the bound is the deadline times the store calls a probe makes before it settles` is deleted with `probeBoundOf`,
      the function it tabulates.

## Alternatives rejected

- **A bulkhead** (`Semaphore.withPermitsIfAvailable`). It limits concurrency and has no Open state, so a hung store would still
  make every admitted record wait out its deadline.
- **Skipping `stage` while the trail breaker is open.** Staging is the recovery path in exactly that case; skipping it would
  turn an open trail breaker into lost entries.
- **One staging permit held across stage, write and commit.** It ties the staging probe's length to the trail's latency, and a
  slow trail write would age a staging window out.
- **Leaving `commit` unguarded.** Half the defect stays: a hung staging store still holds every record on its commit.
- **A label on the existing transitions metric.** A dashboard's one series would split into two.
- **A second declaration with the trail's id and another description.** The registry keys on `type:id:description`, so a
  reader of the one id would read zero from the other declaration forever.
- **Per-breaker options.** Nobody asks for them, and they are additive later.

## Effect modules checked

The installed `effect` (4.1.2) was read for a module that does each of these before code was written. Places are in
`node_modules/effect/src`.

| Mechanism | Module and place | Used, or why not |
| --------- | ---------------- | ---------------- |
| Building the staging breaker only when staging is wired | `Effect.transposeOption`, `Effect.ts:2789` | Used: turns the `Option` of a breaker-building effect into an effect of an `Option`. |
| Telling whether staging is wired | `Effect.serviceOption`, `Effect.ts:12714` | Used, unchanged: the sink already reads staging through it. |
| One store call under `storeCallTimeout` | `Effect.timeoutOrElse`, `Effect.ts:9148` | Used, unchanged: `bounded` serves all three call sites. |
| Releasing a probe on every exit | `Effect.acquireUseRelease`, `Effect.ts:13740` | Used, under `withPermit`: both breakers get its release guarantee with no code of their own. |
| A store call's failure or defect read as one result | `Effect.exit`, `Effect.ts:3916` | Used, as for the write: a defecting adapter lands in the same outcome a typed failure does. |
| Using the breaker if there is one, calling the port directly if not | `Option.match`, `Option.ts:418` | Used: the staging call sites read the optional breaker. |
| Whether a staged call failed | `Exit.isFailure`, `Exit.ts:435` | Used, as the sink already uses it. |
| Declaring the two transitions metrics | `Metric.frequency`, `Metric.ts:2592` | Used: each declaration has its own literal id and description. |
| The breaker's required metric option | `Metric.Frequency`, `Metric.ts:328` | Used as the option's type. |
| Announcing a transition to the given metric | `Metric.update`, `Metric.ts:3117` | Used, unchanged, on the metric the breaker was given. |
| The held call's two gates, one a test awaits and one it opens | `Latch.make`, `Latch.ts:200`, and the `Latch` interface, `Latch.ts:54` | Used: a latch is a reopenable gate a test can both await and open. |
| A cap on concurrent staging calls | `Semaphore.withPermitsIfAvailable`, `Semaphore.ts:120` | Not used: it has no Open state, so it sheds nothing once a store hangs; see the bulkhead above. |
| The held call's gates as values | `Deferred.make`, `Deferred.ts:178` | Not used: a `Deferred` carries a value nobody needs, and `Latch` already gives the double a gate a test can await and open. |

## Consequences

- **Breaking** for `@qadi/audit` (minor). A consumer matching `WrittenStaging` or `UnwrittenStaging` adds the new arms.
  `qadi_audit_staging_total` gains the words `stage_shed` and `commit_shed`, and `qadi_audit_entries_lost_total` gains
  `staging: "shed"`. There is a new metric, `qadi_audit_staging_circuit_breaker_transitions_total`, and a new `AuditPortReply`
  variant.
- **A record no longer waits on a staging store its breaker has shed.** Once the staging breaker is open a record settles
  without waiting for the store.
- **Never silent.** A shed stage under a failed or skipped trail write is `Lost`, reported with its entry and a metric. A shed
  commit leaves a trail-durable entry's staged copy uncommitted, logged at warn.
- **Unchanged.** The trail breaker's status, its transitions and the id and description of its metric; the options; the
  barrel's other exports.
- **The trail's longest claimed window** with staging wired falls from `resetTimeoutMs + 2 × storeCallTimeout` to
  `resetTimeoutMs + storeCallTimeout`, and the staging breaker's is the same.
- The close's mutation scores are added here by the closing plan.
- **(2026-11-28, CCR-QD-499) The close measured.** Over the seven touched files, taken once at the base and once at the close
  with one invocation, alone: `CircuitBreaker.ts` 91.56 at both, `AuditDecisionSinkLive.ts`, `AuditWriteOutcome.ts`,
  `UnwrittenRow.ts`, `AuditWriteReport.ts` and `AuditPortReplyInterpreter.ts` 100 at both, and `AuditPortReply.ts` 100 over no
  mutant, so no file fell. Of the 71 mutants on the 191 lines the change added, 44 were killed and 27 ignored as static; none
  survived and none was uncovered. No test was added to close a survivor and nothing was re-baselined.
- **(2026-11-29, CCR-QD-499) The close re-taken after three breakers.** The same invocation, alone, over the same seven files,
  compared with the same base: `CircuitBreaker.ts` 92.21 (142 killed, 12 survived, 61 ignored; the base's 91.56), and
  `AuditDecisionSinkLive.ts` 100 (59 killed, 7 ignored), `AuditWriteOutcome.ts` 100 (2 killed, 6 ignored), `UnwrittenRow.ts` 100
  (5 killed, 8 ignored), `AuditWriteReport.ts` 100 (97 killed, 101 ignored) and `AuditPortReplyInterpreter.ts` 100 (8 killed,
  10 ignored), with `AuditPortReply.ts` 100 over no mutant, so no file fell. Of the 86 mutants on the 258 lines the change added
  since the base, 55 were killed and 31 ignored as static; none survived and none was uncovered. The 12 survivors in
  `CircuitBreaker.ts` start on lines the base already held. No test was added to close a survivor and nothing was re-baselined.

## Amendment (2026-11-29, CCR-QD-499)

This decision is amended, not replaced: its title, its number, its 13 decision items and its accepted text stand as written
above, and the reading below governs where they differ.

- **Three breakers.** Staging gets two breakers, not one: a stage breaker for `stage` and a commit breaker for `commit`, both
  built only when `AuditStagingPort` is wired, beside the trail's, which is always built. Each permit covers one store call, so
  each breaker's probe bound is `storeCallTimeout`. Items 1, 2 and 4 read with "the staging breaker" as the breaker of the call
  they name: a failed `stage` counts against the stage breaker, a failed `commit` against the commit breaker, and the three
  are independent.
- **Why.** With one staging breaker, each record's successful `stage` reset the count that the previous record's failed
  `commit` had raised. At any `failureThreshold` above one a hung commit therefore never opened the breaker, and every record
  waited the full deadline on its commit. It was found in review and reproduced at the default options: twenty records, twenty
  `CommitFailed`, no shed. Now five failed commits open the commit breaker and the records after them end `Written/CommitShed`
  without waiting, the stage breaker staying closed.
- **The commit after the trail permit.** Item 1's "outside the trail permit" is now true of the commit as well. The trail
  permit's use answers the rest of the record, and the commit runs once that permit is released; the outcome is emitted once,
  after it. Before, the commit's permit was taken inside the trail's scope. That harmed no trail state, but the trail permit's
  span covered the commit.
- **Metrics.** The staging breaker's metric, never released, is replaced by `stageBreakerTransitionsTotal`
  (`qadi_audit_stage_circuit_breaker_transitions_total`, "Stage circuit breaker state transitions, by the state transitioned
  to.") and `commitBreakerTransitionsTotal` (`qadi_audit_commit_circuit_breaker_transitions_total`, "Commit circuit breaker
  state transitions, by the state transitioned to."). The trail's keeps its id and its description. Item 8 reads accordingly:
  three module-scope declarations sharing `CIRCUIT_BREAKER_STATUSES`.
- **Words.** The lost clause of a shed stage is `stage breaker open`, where item 10 wrote `staging breaker open`. The commit-shed
  warn line of item 11 ends "because the commit breaker is open". `CommitShed` stays not lost.
- **The doubles.** `AuditPortReply.HeldUninterruptibly({ started, release })` is `Held` that no interruption, a deadline
  included, can stop. It is the one way a scripted test makes a probe outlive its deadline, which pins the claimed window at one
  deadline from both sides. Item 12's `Held` is unchanged.
- **Alternative rejected: one staging breaker whose stage success counts only once the record's staging settles** (after a
  successful commit, or after an unwritten trail). It would keep a single staging instance, but it needs an `attempt` that
  defers its success until the record's staging settles. That is breaker code of staging's own, which item 1 rules out, and the
  deferral would have to be carried across the trail write.

### Effect modules checked (amendment)

Places are in `node_modules/effect/src`, as above.

| Mechanism | Module and place | Used, or why not |
| --------- | ---------------- | ---------------- |
| Building the two staging breakers as one record | `Effect.all`, `Effect.ts:507` | Used: the stage and commit breakers are built together, each only when staging is wired. |
| Running the rest of a record once the trail permit's scope has closed | `Effect.flatten`, `Effect.ts:3084` | Used: the permit's use returns the rest of the record as an effect, which runs after the permit is released. |
| A scripted call no interruption can stop | `Effect.uninterruptible`, `Effect.ts:15427` | Used: the arm of `AuditPortReply.HeldUninterruptibly`. |
| A doubled probe bound in a window test | `Duration.times`, `Duration.ts:1890` | Not used in shipped code: used only in the discrimination runs, to show the window tests fail under a doubled bound. |

## Related

- [ADR-QD-056](./056-audit-companion-package.md), amended
- [ADR-QD-126](./126-an-audit-store-call-has-a-deadline.md), amended
- [ADR-QD-158](./158-the-breakers-rules-are-one-transition-function.md), amended
- [ADR-QD-159](./159-the-sink-emitter-reports-what-it-contains.md), amended
- [ADR-QD-161](./161-audit-reports-cores-refusal-and-decides-lost-once.md), amended
- [ADR-QD-099](./099-entry-points-are-a-closed-list.md)
- [BEH-QD-251](../behaviors/33-audit-pipeline.md#beh-qd-251-a-tripped-circuit-breaker-skips-the-write-not-the-stage-and-its-transitions-are-atomic-under-concurrency)
- [INV-QD-052](../invariants.md#inv-qd-052-once-a-circuit-breaker-trips-write-is-never-attempted-again-until-reset)
- [INV-QD-335](../invariants.md#inv-qd-335-a-circuit-breakers-generation-increments-exactly-when-its-status-changes)

## Amendment (2026-12-02, ADR-QD-223, CCR-QD-503)

**One binding in each guarded call.** Item 5's "one binding in the sink that both `makeCircuitBreaker` calls read", and the
amendment's reading of it as three breakers, now read one binding in each guarded call, its own deadline: the three breakers
are three guarded calls (`GuardedStoreCall.ts`), each permit one store call. The commit after the trail permit holds by
construction, because the trail's guarded call answers after its permit is released, so the `Effect.flatten` "rest of the
record" shape the amendment introduced is gone. See [ADR-QD-223](./223-one-guarded-store-call-for-the-audit-sink.md).
