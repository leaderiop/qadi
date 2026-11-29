# Phase 106: Audit staging has its own breaker - Context

**Gathered:** 2026-11-28
**Status:** Ready for planning
**Mode:** `--auto` (every grey area decided autonomously, recommended option, except D-12, which the owner answered;
see `106-DISCUSSION-LOG.md`)

<domain>
## Phase Boundary

`AuditDecisionSinkLive` stages every entry with no breaker: `stageEntry` (`AuditDecisionSinkLive.ts:223`) runs inside the
trail breaker's `withPermit` but before the permit is read, and `writtenStaging` (`:150`) awaits `commit` after the
write. With a hung staging store every decision waits `storeCallTimeout` (default 5 s) on stage and again on commit, and
an open trail breaker sheds none of it, because the trail breaker only guards the write.

This phase puts stage and commit under a second instance of the same `makeCircuitBreaker`, with its own permit, outside
the trail permit, and its own transitions metric. A staging call the staging breaker refuses is a closed outcome variant
(`StageShed`, `CommitShed`), reported like every other, and an entry neither written nor staged is `Lost`, reported, and
passed to `onOutcome`, never silently dropped. `@qadi/audit` minor (the outcome unions are public and matched
exhaustively), with an upgrade-guide entry.

Not in scope: the trail breaker's transition function (Phase 105 fixed it; this phase reuses it unchanged); skipping
`stage` while the trail breaker is open (rejected, D-03); new user options (D-06); a staging concurrency cap (D-07).
</domain>

<decisions>
## Implementation Decisions

### The staging breaker
- **D-01:** Staging gets a second `makeCircuitBreaker` instance, built in the sink's layer only when `AuditStagingPort`
  is wired (`Effect.serviceOption` already tells). Same transition function, same `withPermit` admission protocol
  (one probe per half-open window, the lost-claim re-read, release on every exit through `acquireUseRelease`), so a
  leaked staging probe cannot wedge staging half-open. No staging-specific breaker code.
- **D-02:** Every staging store call takes its own staging permit: `stage` one, `commit` another. Both are the same
  store, so a failed or timed-out `commit` counts against the staging breaker exactly as a failed `stage` does, and a
  commit can be shed. The stage permit settles when `stage` settles; it is never held across the trail write.
- **D-03:** The order per record stays stage, then write, then commit. Stage still runs while the trail breaker is open
  (BEH-QD-251's "skips the write, not the stage" holds): staging is the recovery path in exactly that case. Rejected:
  skipping stage while the trail breaker is open.
- **D-04:** The two breakers are independent: a staging failure never moves the trail breaker and a trail failure never
  moves the staging breaker.

- **D-19 (owner-approved 2026-11-29, amends D-01, D-02, D-04, D-05 and D-08; review finding CR-01):** `stage` and
  `commit` each get their own breaker. Three `makeCircuitBreaker` instances: trail (always), stage and commit (both
  built only when staging is wired). Each guards exactly one store call per permit, so each probe bound is
  `storeCallTimeout`. Why: with one shared staging breaker, every record's successful `stage` reset the failure count
  just before its `commit` failed, so at any `failureThreshold` of 2 or more a hung `commit` never opened the breaker
  and every record waited the full deadline on commit (reproduced: default options, 20 records, 20 `CommitFailed`, no
  shed). A hung commit now opens the commit breaker, and later records end `Written/CommitShed` (staged, left for
  reconciliation) without waiting; the stage breaker stays closed. The three breakers are independent.
  `CircuitBreaker.ts`'s transition rules do not change and gain no staging branch.
  - The commit runs after the trail permit is released, never inside it (review WR-01). Order stays stage → write →
    commit, and the outcome is still emitted once per record.
  - Metrics: `stagingBreakerTransitionsTotal` (unreleased) is replaced by `stageBreakerTransitionsTotal`
    (`qadi_audit_stage_circuit_breaker_transitions_total`) and `commitBreakerTransitionsTotal`
    (`qadi_audit_commit_circuit_breaker_transitions_total`). `trailBreakerTransitionsTotal` keeps its id.
  - Words: `StageShed`'s lost clause becomes "stage breaker open". `CommitShed` stays not lost.
  - The owner approved moving this phase's own RED regression "a hung commit: once the staging breaker is open, a
    record settles without waiting on commit". Its claim (the record settles without waiting on commit) is kept. Its
    title names the commit breaker. Its outcomes go from `["Written/CommitFailed", "Written/StageShed"]` to
    `["Written/CommitFailed", "Written/CommitShed"]`, and stage calls go from 1 to 2. A new regression pins a hung
    commit at the default `failureThreshold`.
  - ADR-QD-219 is amended, not replaced.

### Probe bounds
- **D-05:** Each permit now covers exactly one store call bounded by `storeCallTimeout`, so both breakers' probe bound is
  `storeCallTimeout` (the trail's drops from 2× to 1× when staging is wired). The bound is stated once in the sink, one
  binding both `makeCircuitBreaker` calls read, with the comment saying why. `probeBoundOf` and its `Option` parameter
  go: there is no longer a choice to make. `Duration.infinity` keeps Phase 105's rule (the breaker gives it one more
  `resetTimeoutMs`), unchanged in `CircuitBreaker.ts`.

### Options
- **D-06:** No new option. `failureThreshold`, `resetTimeoutMs` and `storeCallTimeout` apply to each breaker; the option
  doc comments say so. `SinkOptionChecks.ts` does not change. A per-breaker option is a later, additive change if anyone
  asks.
- **D-07:** No bulkhead. `Semaphore.withPermitsIfAvailable` has no Open state and nothing asks for a concurrency cap.

### The second metric
- **D-08:** `makeCircuitBreaker` takes its transitions metric as a required `CircuitBreakerOptions` field (the module is
  package-private, not in the barrel), and `announceTransition` updates that one. Two module-scope declarations, each
  with its own literal id and description, both in `CircuitBreaker.ts` beside `CIRCUIT_BREAKER_STATUSES` (their shared
  `preregisteredWords`): the trail's keeps `qadi_audit_circuit_breaker_transitions_total` and its description (a
  dashboard reading it today keeps working); the staging breaker's is
  `qadi_audit_staging_circuit_breaker_transitions_total`. The export names say which breaker:
  `trailBreakerTransitionsTotal` and `stagingBreakerTransitionsTotal` (`transitionsTotal` is renamed; it is not in the
  barrel). A label on the existing metric was rejected in the roadmap; a second declaration with the trail's id and
  another description would read zero. `25-inspection.md`'s metric table: the trail row's export name changes and the
  staging row is new (`[metric-table]`). Tests read both through their exports (`METRIC_ID_LITERAL_BUDGET`).

### Outcome variants
- **D-09:** The closed unions, in full (never `old | "New"`):
  - `WrittenStaging` = `NotWired | StageFailed | StageShed | Committed | CommitFailed{cause} | CommitShed`.
  - `UnwrittenStaging` = `NotWired | Staged | StageFailed | StageShed`.
  - `StageResult` (sink-private) gains `StageShed`, so `unwrittenOf`'s tag mapping still restates nothing.
  - `AuditWriteOutcome` and `Durability` do not change: `Written` with any staging is `Trail`.
- **D-10:** `UnwrittenRow`: `LostWord` = `"not_wired" | "failed" | "shed"`; `StageShed` maps to
  `{ durability: "Lost", lost: "shed" }`. So trail write failed or trail shed with staging shed is `Lost`, counted on
  `qadi_audit_entries_lost_total` with `staging: "shed"`, logged at warn with the `evaluationId` (the existing
  `unwrittenLine` wording plus the new clause `staging breaker open`), and passed to `onOutcome` with its entry.
  Existing log wording does not change.
- **D-11:** `AuditWriteReport`: `StagingLabel` gains `stage_shed` and `commit_shed` (one word each whatever the trail
  did; `WritesLabel` already carries the trail's part). `CommitShed` logs a warn line like `CommitFailed`'s (entry durable
  in the trail, staged copy left uncommitted because the staging breaker is open), with no cause. `StageShed` under
  `Written` logs nothing, as `StageFailed` under `Written` does today. `STAGING_COUNTERS` gains the two rows
  (a `Record<StagingLabel, …>`, so a missing one is a compile error). `outcomePath` needs no change.
  `StageShed` reports `["stage_shed"]` under every trail outcome; `CommitShed` reports `["staged", "commit_shed"]`,
  because the stage succeeded, mirroring `CommitFailed`'s `["staged", "commit_failed"]`. `LOST_COUNTERS` gains a
  `shed` row under both `write_failed` and `skipped_open`.

### The tests Phase 105 shipped
- **D-12 (owner, 2026-11-28):** The two Phase 105 sink tests that rely on the stage sitting inside the trail probe
  are amended, and the owner approved this. The tests are `AuditSinkDeadline.test.ts`'s "a probe still running when
  the reset timeout passes settles, and its success closes the breaker" (a RED regression) and "with staging wired,
  a claimed window is kept for two deadlines".
  - **A new double.** `AuditPortReply` gains a public variant: a call that answers `Ok` once a point the test
    controls is reached. The test must also be able to tell that the call has started, as `Latch` lets it today:
    for example the call opens one latch when it starts and answers `Ok` when the test opens a second. The plan
    chooses its name and shape.
  - **The regression keeps its claim word for word.** The trail write itself is the slow probe, still running when
    the reset passes, and it then succeeds and closes the breaker. Only its scripting and its expected outcome
    strings change.
  - **The two-deadline test becomes a one-deadline test.**
  - **The `probeBoundOf` table row goes with the function.**
  - **What the new double touches.** It gets an `AuditPortReplyInterpreter.ts` arm, `AuditPortReply.test.ts` and
    `.tst.ts` rows, an `overview.md` mention if the variants are listed there, and an upgrade-guide line.
  - **Other test edits.** Any other existing assertion this phase changes must be one the design forces: the
    staging breaker opening under a test's `failureThreshold: 1`, or a new staging word. The executor records each
    such edit in its SUMMARY. An edit to any RED expectation beyond D-12 stops for the owner.

### Tests and evidence
- **D-13:** The regression, on the phase base and RED, under `TestClock`:
  - **Stage leg.** With a hung `stage` (`AuditPortReply.Never`) and the trail breaker open, a record after
    `failureThreshold` stage timeouts still waits `storeCallTimeout`. The RED observation is that it has not
    settled before the clock moves.
  - **Commit leg.** With a hung `commit` and a healthy trail, every record waits on commit after the write.
  - **After the fix.** Once the staging breaker is open, a record settles without the clock moving, as
    `Written/StageShed`, `Skipped/StageShed` (Lost) or `Written/CommitShed`. Both legs are tested.
- **D-14:** A breaker-state matrix covers every combination, in `AuditLostAgreement.test.ts` or its neighbour
  `Agreement.test.ts`. The plan picks the file by what each already tabulates.
  - **Trail.** Written, write failed, or shed.
  - **Staging.** Not wired, staged and committed, stage failed, stage shed, commit failed, or commit shed.
  - **Each row asserts.** The outcome path, durability, the staging and lost labels, the log level and the
    `onOutcome` entry.
  - **A never-silent property.** For every outcome, the entry is in the trail, or it is reported with its entry
    and a metric.
  - **Further rows.** Interruption during a staging probe releases it, and the staging breaker leaves the trail
    breaker alone (D-04).
- **D-15:** Mutation, as in Phase 105:
  - **Base record.** Plan 01 records the base for every `packages/audit/src` file the phase touches:
    `CircuitBreaker.ts`, `AuditDecisionSinkLive.ts`, `AuditWriteOutcome.ts`, `UnwrittenRow.ts`,
    `AuditWriteReport.ts`, `AuditPortReply.ts` and `AuditPortReplyInterpreter.ts`.
  - **Close.** Each file closes no lower than its base.
  - **How Stryker runs.** Alone, with `stryker.audit.mjs`, `--ignorePatterns .claude` and `< /dev/null`.

### Spec and release
- **D-16:** One new ADR, "Audit staging runs under its own breaker", reserved with `node scripts/next-id.mjs`
  in plan 01 together with the CCR id and any new BEH or INV ids. It covers D-01 to D-11.
  - **ADR-QD-158.** Amended: one transition function, two instances, each probe one call.
  - **ADR-QD-056.** Amended: shed staging can lose an entry, reported.
  - **ADR-QD-126.** Amended: the new double reply.
  - **ADR-QD-161.** Amended: `StageResult` and the closed unions gain the shed variants.
  - **Behaviours and invariants.** BEH-QD-251, 252 and 578 to 580 are restated, along with INV-QD-051, 052, 335
    and 341 where they state the one-breaker shape. The traceability rows move, and `spec/README.md` gets a CCR
    row and a revision bump.
- **D-17:** `.changeset/` gets a `"@qadi/audit": minor` entry, and `upgrading.md` gets a `## 0.13: …` section (the coming release's heading form; 0.12.0 is published), both
  saying the same four things:
  - consumers matching the public unions `WrittenStaging` or `UnwrittenStaging` must add the new arms
    (`LostWord` is package-private, so it is not named);
  - the new label words on `qadi_audit_staging_total` (`stage_shed`, `commit_shed`) and on
    `qadi_audit_entries_lost_total` (`staging: "shed"`);
  - the new metric;
  - the new `AuditPortReply` variant.

  Nothing in shipped source, test titles, BDD or the changeset names a phase, plan or D-number (AX-08).
- **D-18:** Proceed now, without waiting for v1.12 Phase 94. Phase 94 folds `unwrittenRow` into
  `AuditWriteOutcome.ts`, so it rebases over the new variants. The full closed unions keep that rebase mechanical.

### Claude's Discretion
Names for the new reply variant, for the bound's binding and for the log lines' exact clauses beyond D-10 and D-11, how
the matrix rows split across files, and whether the staging breaker is built in the layer body or a small helper.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

### The sink and the breaker
- `packages/audit/src/AuditDecisionSinkLive.ts`: `probeBoundOf` (:127), `StageResult` (:139), `writtenStaging`
  (:150), `stageEntry` (:213), `attemptWrite` (:243), `record` (:261)
- `packages/audit/src/CircuitBreaker.ts`: `CircuitBreakerOptions` (:70), `transitionsTotal` (:431),
  `announceTransition` (:442), `makeCircuitBreaker` (:445), `withPermit`
- `packages/audit/src/AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts`, `AuditPortReply.ts`,
  `AuditPortReplyInterpreter.ts`
- `packages/audit/src/index.ts` (named barrel, §9)

### Spec
- `spec/decisions/158-the-breakers-rules-are-one-transition-function.md`, and ADR-QD-056, 126 and 161
- `spec/behaviors/33-audit-pipeline.md`: BEH-QD-251, 252 and 578 to 580
- `spec/behaviors/25-inspection.md`: the metric table (:924 to :927)
- `spec/invariants.md`: INV-QD-051, 052, 335 and 341
- `spec/traceability.md`, `spec/overview.md`, `spec/README.md`
- `apps/website/src/content/docs/docs/reference/upgrading.md`, `apps/website/src/content/docs/docs/packages/audit/capabilities.md`, `packages/audit/README.md` and `spec/decisions/159-the-sink-emitter-reports-what-it-contains.md` (each names the staging outcomes or the breaker metric today)

### Tests that pin today's shape
- `packages/audit/test/AuditSinkDeadline.test.ts`: the stage and commit deadline loop (:311), the RED regression
  (:333) and the two-deadline pin (:371), all D-12
- `AuditLostAgreement.test.ts`, `Agreement.test.ts`, `Metrics.test.ts`, `AuditDecisionSinkLive.test.ts`,
  `AuditWriteOutcome.test.ts`/`.tst.ts`, `UnwrittenRow.test.ts`/`.tst.ts`, `AuditPortReply.test.ts`/`.tst.ts`,
  `surface.test.ts`, `CircuitBreaker*.test.ts`

### Planning
- `.planning/ROADMAP.md` Phase 106; `.planning/REQUIREMENTS.md` STAGE-01 to STAGE-04 and AX-01 to AX-08
- `.planning/phases/QD-105-the-audit-circuit-breaker-never-abandons-a-live-probe/` (format of RED evidence, mutation
  script, CLOSE.md)
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `makeCircuitBreaker` and `withPermit`: the whole admission protocol. A second instance needs only the metric
  parameter (D-08).
- `bounded`: one store call under `storeCallTimeout`. It already serves all three call sites.
- `AuditTrailPortTest`, `AuditStagingPortTest` and `AuditPortReply`: scripted doubles. Hand-built audit layers
  are refused by `AUDIT_HAND_LAYER_BUDGET`, and a port error built by hand is refused by `PORT_DOUBLE_BUDGET`.
- `Record<Label, …>` tables. In `STAGING_COUNTERS` and `LOST_CLAUSE`, a missing word is a compile error.

### Established Patterns
- `Data.taggedEnum` closed unions, matched with a hoisted `Match.type(...).pipe(Match.tagsExhaustive(...))`.
- Every metric is a module-scope `const` with a literal id, listed in `25-inspection.md`.
- `Effect.exit` around adapter calls, so a defect lands in the same outcome as a typed failure.

### Integration Points
- `emitWriteOutcome` is the one report path: metrics, then the log line, then `onOutcome`.
- The `qadi.audit.outcome` and `qadi.audit.durability` span annotations read `outcomePath` and `durabilityOf`.
</code_context>

<specifics>
## Specific Ideas

- **The live-defect numbers for the regression.** `storeCallTimeout` is the default 5 s,
  `failureThreshold: 1` opens quickly, and stage hangs.
- **"Once the staging breaker is open, decisions no longer wait on staging"** is observed as a record
  settling with no `TestClock.adjust`.
</specifics>

<deferred>
## Deferred Ideas

- Per-breaker `failureThreshold`, `resetTimeoutMs` and `storeCallTimeout` options.
- A staging concurrency cap (bulkhead).
- A gauge or span attribute for each breaker's current state. `CircuitBreaker.status` remains the in-process
  channel.
</deferred>

---

*Phase: 106-audit-staging-has-its-own-breaker*
*Context gathered: 2026-11-28*
