# Phase 110: One guarded store call for the audit sink - Context

**Gathered:** 2026-12-01. This was a smart discuss in autonomous mode. Every decision below was made autonomously on 2026-12-01, under the owner's standing instruction of 2026-11-22: "do not ask me, you are in the autonomous mode. always pick the most complete and clean solutions not the simplest. we don't care about the complexity. Qadi should be very clean". It also follows D8 in `.planning/phases/_WAVE18-CONTEXT.md`.

There are two exceptions. Two of the choices would change how existing RED or characterisation tests read or what they hold, and changing a pinned expectation is the owner's call. They are **not** decided here. They are listed under "Owner approval needed" at the end of the decisions, each with a fallback the planner plans when no approval is recorded.
**Status:** Ready for planning (two items await the owner; each has a planned fallback)

<domain>
## Phase Boundary

**No live defect.** This is a deepening (review rank 2, Strong). Nothing a caller observes changes: no option, no export, no outcome, no metric, no log line and no span name or attribute.

**The problem.** All three store calls the audit sink makes, `stage`, `write` and `commit`, run the same sequence by hand:
1. `breaker.withPermit`;
2. a match on `Refused | Admitted`;
3. `bounded(call)` placed inside `admitted.attempt(…)` (ADR-QD-126 D-03, restated in four comments);
4. `Exit.isFailure`;
5. a mapping to that call's own shed, failed or ok tag.

Two rules decide correctness, and each caller must get both right:
- the deadline goes inside the attempt, so the breaker counts it;
- the breaker's probe bound equals the deadline.

The second is an unchecked convention: `const probeBound = storeCallTimeout` in the sink, while every breaker test passes `Duration.zero`.

**What this phase does.**
- One new package-private module, `packages/audit/src/GuardedStoreCall.ts`, owns one store call under its own breaker and its own deadline, and answers a closed three-way result.
- The sink holds three instances (trail write, stage, commit) and keeps only the order stage → write → commit.
- The probe bound becomes the guarded call's own deadline by construction, and a gate refuses a second production caller of `makeCircuitBreaker`.
- The deadline matrix gets its own test at the guarded call.

`step` (ADR-QD-158) does not change. ADR-QD-126's rejected "join core's port registry" stays rejected.

The code was read at HEAD `e8177fbe`, after Phase 109's completion on `arch-wave-18`, off `main` at `184fcf26`. The phase base is the parent of the first Phase 110 commit. Line numbers are against `e8177fbe`; re-verify at the base.

**The sink, `packages/audit/src/AuditDecisionSinkLive.ts` (338 lines):**
- `AuditDecisionSinkOptions` is at 50-122. The `storeCallTimeout` doc (75-101) says it "also bounds a half-open probe: each breaker's permit covers one store call", and that it "is checked before the breaker options".
- 191: `checkStoreCallTimeout(options?.storeCallTimeout ?? DEFAULT_STORE_CALL_TIMEOUT)`, checked before any breaker is built.
- 192-193: `const probeBound = storeCallTimeout;`, with the convention restated in a comment (ADR-QD-219).
- 194-198: `rules = { failureThreshold, resetTimeoutMs, probeBound }`. 199: the trail breaker. 203-213: the stage and commit breakers, built only when `AuditStagingPort` is wired (`Effect.serviceOption`, `Effect.transposeOption`, `Effect.all`).
- 221-237: `bounded(call, entry, StoreError)`. It is `Effect.timeoutOrElse` with `duration: storeCallTimeout`, and fails with `new StoreError({ entry, cause: new Cause.TimeoutError(\`audit store call did not settle within ${Duration.format(storeCallTimeout)}\`) })`. Both port errors share `{ entry, cause }`.
- 243-260: `commitEntry`. It runs `withPermit`, then `Refused → CommitShed`, then `Admitted → attempt(bounded(port.commit(handle)))`, then `Exit.isFailure → CommitFailed({ cause }) | Committed`.
- 269-286: `stageEntry`. `Option.match(staging)`: `NotWired`, or `withPermit → StageShed | StageFailed | Staged({ commit: () => commitEntry(…) })`.
- 300-315: `attemptWrite(entry, staged, permit)`. It answers `Effect<Effect<AuditWriteOutcome>>`, the rest of the record, run once the trail permit is released (`Effect.flatten` at 328, ADR-QD-219 amendment): `Refused → Skipped`, `Failed → WriteFailed`, `Ok → writtenStaging(staged)` (the commit).
- 317-334: `record`. It encodes, stages, writes, flattens and emits once, then annotates `qadi.audit.outcome` and `qadi.audit.durability`.
- `StageResult` (137-142, 154), `writtenStaging` (159-166) and `unwrittenOf` (169) are sink-private, and stay so (ADR-QD-161).

**The breaker, `packages/audit/src/CircuitBreaker.ts` (612 lines):**
- `CircuitBreakerOptions.probeBound: Duration.Duration` is at 91-108, documented as "The caller that makes the store calls states it … The sink passes its checked `storeCallTimeout` … a breaker built directly in a test passes `Duration.zero`. It is not checked".
- `Refused` is at 120. `Admitted { probe, generation, attempt }` is at 130-137 (`generation`: "opaque to callers, used by the release guard"). `Permit = Refused | Admitted` is at 139.
- The `CircuitBreaker` interface (`status`, `withPermit`) is at 141-188.
- `step(rules)(state, event, now)` is at 363-374, ADR-QD-158's one transition function, and it is untouched by this phase.
- `probeBoundMillisOf` is at 386-389. The three transitions metrics are at 446-473.
- `makeCircuitBreaker` (`Effect.fn("qadi.audit.makeCircuitBreaker")`) is at 487-612:
  - it checks `failureThreshold`, then `resetTimeoutMs`;
  - 499: `probeBoundMillisOf(options.probeBound, …)`;
  - `admit` at 569-592 builds `new Admitted({ probe, generation, attempt })`;
  - `withPermit` (`Effect.fn("qadi.audit.circuitBreaker.withPermit")`) at 594-609 annotates `qadi.audit.permit` and `qadi.audit.probe` (600-603), and releases on `permit.probe && Exit.isFailure(exit)` with `permit.generation` (604-607).

**Every reader of the permit interface (`withPermit`, `Admitted.probe`, `Admitted.generation`, `attempt`):**
- In `src`: only `AuditDecisionSinkLive.ts`, through three `withPermit` calls and three `attempt` calls. It **never reads `probe` or `generation`**. `CircuitBreaker.ts` reads both itself, from the permit `admit` built, in `withPermit`'s span annotation and release. No other package uses the breaker. The grep over `packages`, `features`, `apps` and `scripts` found no other caller.
- In tests:
  - `CircuitBreaker.test.ts`: `withPermit`/`attempt` throughout. It reads `p.probe` in `permitOf` (≈46-49, used by the reference-model property's `Permit` command) and in "ten concurrent callers racing a fresh half-open window yield exactly one probe" (≈207).
  - `CircuitBreakerTable.test.ts`: the BRKR-04 characterisation. Its adapter `peek` (≈62-65) returns `{ probe: p.probe, generation: p.generation }`. Its header says it reads "the generation through `Admitted.generation` (opaque to callers, but readable)".
  - `CircuitBreakerOptions.test.ts`: `withPermit`/`attempt` only.
  - `CircuitBreakerTransition.test.ts` tests `step` and `State.generation` directly. It does not use the permit.

**The sink tests:**
- `packages/audit/test/AuditSinkDeadline.test.ts` is the review's "656-line sink test". It holds the deadline matrix and the probe-bound rows. ADR-QD-126 says five of its tests were RED regressions first; CCR-QD-498 added more; ADR-QD-219 item 13 amended two and deleted one row **with the owner's approval**.
- `packages/audit/test/AuditDecisionSinkLive.test.ts` (1190 lines) holds the ordering and independence rows. It also holds "a record's commit takes its permit after the trail permit is released" (≈1170-1189), which requires exactly three `qadi.audit.circuitBreaker.withPermit` spans, **each a direct child of `qadi.audit.record`**.

**ADRs:**
- ADR-QD-126: D-03, the deadline inside the attempt; "Where it applies", the one private `bounded` in `AuditDecisionSinkLive.ts`; "Join core's port registry", rejected.
- ADR-QD-158: `step`; decision 7, "The bound has one source, the sink, and is a parameter, never an option", amended by ADR-QD-219.
- ADR-QD-219: three breakers, each permit one store call, "one binding in the sink that both `makeCircuitBreaker` calls read" (item 5 and its amendment); the commit after the trail permit.
- INV-QD-052 and INV-QD-335. BEH-QD-251, 379 and 561 in `spec/behaviors/33-audit-pipeline.md`.

</domain>

<decisions>
## Implementation Decisions

### Binding milestone decisions (carried from Waves 15-18 and `_WAVE18-CONTEXT.md`; not re-decided)

- **D-01:** Work only on branch `arch-wave-18`, on the main tree, one phase at a time. No merge, push, tag, release, publish, `changeset version` or version-packages PR (WX-07).
  - Never `git add -A` or `git add .`. Stage paths by name.
  - Never stage these, which are the owner's uncommitted work or tool state: `.planning/config.json`, `.planning/state.json`, `.agents/`, `.codex/`, `assets/`, any `*.iter*.md`, and the untracked `.planning/milestones/**` review iterations.
  - Run every command from the repo root with `< /dev/null`.
  - Run vitest from the root with `--project audit`.
  - In verify commands use `bash -c '…'` or `/usr/bin/grep`, because zsh's `grep` is aliased.
- **D-02:** Use only the reserved records: ARCH-148, ADR-QD-223, CCR-QD-503, BEH-QD-853..857 and INV-QD-453..454.
  - Never run `node scripts/next-id.mjs`.
  - Name every unused reservation in the CCR-QD-503 row ("Unused: …").
  - Pass `--date 2026-12-01`, or the real edit date, to `scripts/spec-revise.mjs`.
- **D-03 (WX-06):** Every behaviour or type change is preceded by a test written on the phase base. It is RED there for a change, green for preserved behaviour.
  - Every new check is shown failing once. The scratch variant and the failing text are recorded in `110-RED-EVIDENCE.md`.
  - Every move records its `pnpm circular` verdict.
  - `pnpm check:pr < /dev/null` is green at the phase end (WX-01).
- **D-04:** Every commit ends with exactly one trailer, `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. `gsd-tools query commit` writes no trailer, so amend and check it with `%(trailers)`.
  - No D-number, plan-local id, requirement id or phase number may enter shipped source, a test title or a BDD scenario (WX-07).
  - A test title names a property.
- **D-05 (constraints that are findings, from the roadmap):**
  - No join to core's port registry. The audit ports stay outside it (ADR-QD-126).
  - No `Effect.fnUntraced` (`UNTRACED_BUDGET`), no `switch` (`SWITCH_BUDGET`), and none of the rest of WX-04's list.
  - The audit doubles stay scripted through `AuditPortReply`. `AUDIT_HAND_LAYER_BUDGET` is empty and stays empty, and `PORT_DOUBLE_BUDGET`'s audit count does not grow.

### Area 1: The guarded store call, its shape and its home (SCALL-02)

- **D-06: a new package-private module, `packages/audit/src/GuardedStoreCall.ts`.**
  - It is not in the barrel and not in the `exports` map (ADR-QD-099). `spec/overview.md` is unchanged (gate 13). Confirm that no row names `bounded` or the sink's private functions; none did at `e8177fbe`.
  - Rejected: extending `CircuitBreaker.ts` with the deadline and the result. The breaker would then own a store's error type and a timeout message, and its module header ("no I/O of its own", "Fully internal, no port") would stop being true.
  - Rejected: folding the breaker's admission (`admit`, `withPermit`) into the new module and leaving `CircuitBreaker.ts` only `step` and the metrics. That splits the probe protocol the breaker's header calls "this module's own detail", and it rewrites the breaker's three test files, including the BRKR-04 characterisation's adapter, for no gain over D-08.
- **D-07: the constructor owns every option it uses, and checks them in today's order.** `makeGuardedStoreCall` is an `Effect.fn("qadi.audit.makeGuardedStoreCall")`, the construction-time analogue of `makeCircuitBreaker`. It takes `{ failureThreshold, resetTimeoutMs, storeCallTimeout: Duration.Input, transitions: Metric.Frequency, storeError }`. It:
  1. checks `storeCallTimeout` (`checkStoreCallTimeout`) **first**;
  2. builds its breaker with `probeBound` set to that checked deadline, so `makeCircuitBreaker` then checks `failureThreshold` and `resetTimeoutMs`;
  3. answers the instance.

  So an input with several invalid options is still refused for `storeCallTimeout` first (BEH-QD-561), and every guarded call that exists has a valid deadline, as every breaker that exists can open and close (ADR-QD-158). The sink no longer calls `checkStoreCallTimeout` or `makeCircuitBreaker`. The trail instance is built first and always, so a refusal is the same value as today.
  - `storeError` is the store's error class, `new (fields: { readonly entry: AuditEntry; readonly cause: unknown }) => E`, as `bounded`'s parameter is today. It is fixed per instance, because each instance guards one kind of call: the trail's `AuditWriteError`, and `AuditStagingError` for the stage and the commit.
  - Rejected: the sink checks the deadline once and passes a checked `Duration`. Then a guarded call could be built from an unchecked one (`Duration.zero`), which is the unchecked convention moved one level down.
  - Rejected: a branded "checked deadline" type, to check it once and still type it. It adds a type whose only job the constructor already does, at layer build, three times at most.
- **D-08: the instance's interface is one method and the status.**
  - `GuardedStoreCall<E>` is `{ readonly status: Effect.Effect<CircuitBreakerStatus>; readonly run: <A>(entry: AuditEntry, call: Effect.Effect<A, E>) => Effect.Effect<StoreCallResult<A, E>> }`.
  - `run` takes the instance's breaker permit (`withPermit`). On `Admitted` it runs `attempt(bounded(call))`, with the deadline **inside** the attempt, the one place ADR-QD-126 D-03 is now stated. It answers once the permit is released.
  - `status` is kept because the breaker's `status` is the channel ADR-QD-219's metric doc names for "which state is it in right now". If no caller reads it at close, drop it and record that.
  - The timeout message is kept byte for byte: `` `audit store call did not settle within ${Duration.format(storeCallTimeout)}` ``.
- **D-09: the result is a closed union, `StoreCallResult<A, E> = Shed | Failed { cause: Cause.Cause<E> } | Ok { value: A }`.**
  - A refused permit is `Shed`, and no store call is made.
  - A deadline, a typed failure, a defect or the adapter's own self-interruption is `Failed`, counted by the breaker. It carries the `Exit`'s cause, because `CommitFailed` reports it today.
  - Success is `Ok`, carrying the value, because the stage's handle is the `Staged` commit's input.
  - A caller's interruption is none of the three. It interrupts `run`, as it interrupts the attempt today (BEH-QD-251, ADR-QD-126 D-04).
  - The union is generic, built with `Data.TaggedEnum` and `WithGenerics` if that reads cleanly in effect 4.1.2, otherwise with three generic `Data.TaggedClass`es (Claude's discretion). Each mapping onto a sink tag is a module-scope `Match.type<…>().pipe(Match.tagsExhaustive(…))` (AGENTS.md §5a).
  - Rejected: answering an `Exit` plus a `Refused` and letting the sink classify. That is the step every caller repeats today.
  - Rejected: a `Result`. It has two arms, so it merges shed into failed or ok, and those three map to three distinct sink tags.
- **D-10: `run` opens no span of its own.**
  - The breaker's `withPermit` span stays the one span per store call, so `AuditDecisionSinkLive.test.ts`'s "a record's commit takes its permit after the trail permit is released" keeps three `withPermit` spans, each a direct child of `qadi.audit.record`, unchanged.
  - `run` is a plain function composing `withPermit`, as `commitEntry`, `stageEntry` and `attemptWrite` are today. This adds no traced function to the evaluation path and no new span name.
  - Rejected: `Effect.fn("qadi.audit.storeCall")`. It nests every permit span one level deeper, breaks that row, and adds a span no deployment asked for.

### Area 2: The sink keeps only the order (SCALL-02)

- **D-11: the sink holds three instances.**
  - `trail: GuardedStoreCall<AuditWriteError>` is always built.
  - `staging: Option<{ port, stage: GuardedStoreCall<AuditStagingError>, commit: GuardedStoreCall<AuditStagingError> }>` is built only when `AuditStagingPort` is wired, as today (`Effect.serviceOption`, `Effect.transposeOption`, `Effect.all`).
  - `GuardedStaging` holds the two guarded calls in place of the two breakers.
  - The `rules` record loses `probeBound`. The comment at 192 and the `probeBound` binding are deleted.
- **D-12: the record's order is stated once, with each step's mapping a table.**
  - `record`: encode, then `stage` (a `StageResult` from `stage.run`), then `trail.run(entry, trailPort.write(entry))` mapped to `Skipped | WriteFailed | Written`, with `Written` running `writtenStaging(staged)` (the commit through `commit.run`), then emit once.
  - The trail permit is released when `trail.run` returns, so the commit runs outside it with no `Effect.flatten` "rest of the record" trick: the property ADR-QD-219's amendment wanted, now by construction.
  - `attemptWrite`'s nested `Effect<Effect<…>>` and its `Permit` parameter are deleted. The sink no longer imports `Permit`, `CircuitBreaker`, `makeCircuitBreaker`, `Exit`, `Cause` or `checkStoreCallTimeout`. It imports `GuardedStoreCall.ts` and the three metrics.
  - `StageResult` (with `Staged { commit }`, ADR-QD-161), `writtenStaging` and `unwrittenOf` are unchanged.
  - The `storeCallTimeout` option doc keeps its text, except where it says "each breaker's permit covers one store call": that becomes "each guarded store call's probe bound is its own deadline".
- **D-13: the four comments that restate ADR-QD-126 D-03 go.** The rule is stated once, in `GuardedStoreCall.ts`'s module header. The sink's comments say only the order and why it is that order: BEH-QD-251 (stage even when the trail is open) and ADR-QD-219 (commit after the trail permit).

### Area 3: The probe bound by construction, and the permit interface (SCALL-03)

- **D-14: the bound is not supplied separately, and this is checked three ways.**
  - (a) **Type.** `makeGuardedStoreCall`'s options have no `probeBound`. A committed tstyche pin in `packages/audit/test/GuardedStoreCall.tst.ts` refuses it: `expect<Params<typeof makeGuardedStoreCall>>().type.not.toBeCallableWith([{ …valid, probeBound: Duration.zero }])`. It goes through `Params<…>`, because `makeGuardedStoreCall` returns an `Effect` (AGENTS.md §6, ADR-QD-175), and it has a positive twin with `probeBound` removed. `NOT_CALLABLE_PIN_BUDGET` gains the row `packages/audit/test/GuardedStoreCall.tst.ts | 1 | 0 | makeGuardedStoreCall returns an Effect: refused through Params<…>`, in AGENTS.md §6's table and the budget in one commit.
  - (b) **Gate.** A new exact-count rule in `scripts/check-house-style.mjs`, `[guarded-store-call]`, with an AGENTS.md row under §3 or §6, checked in both directions. In `packages/audit/src`, comments and strings stripped, the tokens `makeCircuitBreaker` and `timeoutOrElse` are allowed only in `CircuitBreaker.ts` (the declaration) and `GuardedStoreCall.ts` (the import, the one call, and the one `Effect.timeoutOrElse`). A second production caller, whose bound would again be its own choice, fails the gate. Read the counts from the file at close. Show it failing once with a scratch sink that calls `makeCircuitBreaker` directly.
  - (c) **Behaviour.** The window rows of D-19 are shown failing once against a scratch `GuardedStoreCall.ts` that passes `Duration.times(deadline, 2)` as the bound. ADR-QD-219's discrimination run is the precedent.
  - `CircuitBreakerOptions.probeBound` stays a required breaker option. The breaker tests and the BRKR-04 characterisation's window rows ("a probe holding a 4 s bound…", "a probe with no bound of its own…") pass explicit bounds, and the breaker states no opinion of its own (ADR-QD-158 decision 7). Its doc is rewritten: its one production source is the guarded call, which passes its own deadline.
  - Rejected: removing `probeBound` from the breaker so that it takes the deadline and applies it inside `attempt` itself. The breaker would own store I/O policy, and the characterisation's bound rows would need their expected inputs changed.
- **D-15: the sink sees no permit at all (decided).** After D-11 and D-12 the only reader of `withPermit`, `Permit` and `Admitted` in `src` is `GuardedStoreCall.ts`. The sink imports none of them. That meets SCALL-03's "no longer exposes `probe` or `generation` to the sink" whatever D-16 becomes.
- **D-16: the breaker's handed permit shrinks to `Admitted { attempt }` (owner-approved 2026-12-01, OA-1: "Shrink the permit (Recommended)"; the fallback below is not taken).**
  - Preferred, the complete design:
    - `admit` keeps `probe` and `generation` in an admission record of its own, which `withPermit`'s annotation and release read.
    - The `Admitted` handed to `use` carries only `attempt`.
    - `Admitted`'s doc loses "probe is true when…", and the `generation` field's "opaque to callers" note goes, because nothing is left for it to warn about.
    - `qadi.audit.permit` and `qadi.audit.probe` stay on the span with the same values.
  - It changes how the breaker's own tests read `probe` and `generation` (OA-1).
  - **Fallback, planned when OA-1 has no recorded approval:** `Admitted` keeps both fields in `CircuitBreaker.ts`. D-15 alone meets SCALL-03. The ADR records the shrink as deferred to the owner's answer, not rejected.
- **D-17 (ADR-QD-158 unchanged):** `step`, `Rules` (with `probeBoundMillis`), `probeBoundMillisOf`, `State`, the events and the three metrics are untouched. `git diff <base> -- packages/audit/src/CircuitBreaker.ts` touches only `CircuitBreakerOptions.probeBound`'s doc and, under D-16, `Admitted`, `admit` and `withPermit`.

### Area 4: Tests, the characterisation, and evidence (SCALL-01, SCALL-04)

- **D-18: the base-first characterisation, green before and after.** On the phase base, write `packages/audit/test/StoreCallOutcomes.characterisation.test.ts`. It drives the **sink** through scripted doubles, because the guarded module does not exist on the base, so it runs unchanged on both sides. The base has no defect, so nothing in it is RED.
  - For each of commit, stage and write, it pins the outcome matrix as literal rows:
    - refused (that call's breaker open, threshold 1) → shed: `Skipped`, `StageShed`, `CommitShed`;
    - deadline exceeded (`AuditPortReply.Never`, past the deadline) → failed and counted;
    - store failure as `Fail`, `Die` and self-`Interrupt` → failed and counted;
    - success → ok.
  - "Counted" is read on that breaker's own transitions metric under `isolatedMetrics`: one `Open` at threshold 1, and nothing on the other two breakers. A caller's interruption is pinned as counting nothing.
  - It pins the probe's bound, per call, with `HeldUninterruptibly`: a claimed window is kept `resetTimeoutMs + storeCallTimeout − 1 ms` and reopens at `+ storeCallTimeout`. With `Duration.infinity` it is one more `resetTimeoutMs`.
  - Every cell is a row with its own literal expectation, never a computed one. Record it green on the base in `110-RED-EVIDENCE.md`. It is a characterisation from then on: its expected table is never edited, and only its adapter may change.
- **D-19: the guarded call's own test, `packages/audit/test/GuardedStoreCall.test.ts`.** It drives `makeGuardedStoreCall` directly with a store call scripted as an `Effect`, so no port double is needed and none is hand-built. It holds:
  - the full matrix (`Shed`, `Failed` for deadline, `Fail`, `Die` and self-interruption, `Ok`, caller interruption);
  - the `TimeoutError` cause and its message;
  - the port error built for the entry;
  - the probe-bound rows (one deadline, `Duration.infinity`, an unclaimed window ages out at `resetTimeoutMs` whatever the deadline);
  - the refusal order of D-07;
  - the release of a caller-interrupted probe.

  Each case is a row with its own literal expectation (roadmap planning note).
- **D-20: what leaves the sink test (owner-approved 2026-12-01, OA-2: "Move the matrix (Recommended)"; the fallback below is not taken).** SCALL-04 moves the deadline matrix out of `AuditSinkDeadline.test.ts`, leaving the ordering cases. Deleting or rewriting those tests is OA-2.
  - **Planned when OA-2 has no recorded approval:** D-19's rows are added, `AuditSinkDeadline.test.ts` is unchanged, and the ADR and CCR record SCALL-04's move as "copied; the sink rows kept pending the owner".
- **D-21: mutation and coverage (WX-05).**
  - Take `110-mutation-base.json` at the phase base with `stryker.audit.mjs` (it mutates `packages/audit/src/**`; reports go to `reports/mutation-audit/mutation.json`) for `AuditDecisionSinkLive.ts` and `CircuitBreaker.ts`. ADR-QD-219's close had them at 100 and 92.21.
  - Compare at close with the same invocation, with a `RENAMED` map crediting `GuardedStoreCall.ts` against the sink's base score for the moved `bounded` and classification lines.
  - No touched file's score may fall. A drop is closed with a test and never re-baselined.
  - Take coverage at base and close; audit must stay at least 90%.
- **D-22: `pnpm circular`.** `GuardedStoreCall.ts` imports `CircuitBreaker.ts`, `SinkOptionChecks.ts` and types from `AuditEntry.ts`/`InvalidAuditSinkOption.ts`. The sink imports it. No cycle is expected. Record the verdict.

### Area 5: Records (SCALL-04)

- **D-23: a new ADR-QD-223, "One guarded store call for the audit sink".**
  - Chosen over a one-line amendment of ADR-QD-126 alone, because this phase makes several decisions with rejected alternatives: the module, the result union, where the deadline is checked, no span, the gate, the pin, and D-16 with its owner answer. A one-line amendment cannot carry them. ADR-QD-223 is therefore used, not left unused.
  - It cites ADR-QD-219: three breakers become three instances, each permit one store call, and its item 5 "one binding in the sink" is now "one binding in the guarded call".
  - It states that ADR-QD-126's rejected "join core's port registry" stays rejected: the guarded call is the audit package's own, and nothing in it is a port description.
  - It quotes the owner's answers to OA-1 and OA-2 with their dates, or records the fallbacks taken.
- **D-24: dated amendment notes.**
  - ADR-QD-126, one line on where `bounded` lives: "Where it applies" now reads `GuardedStoreCall.ts`, with D-03's placement stated there once.
  - ADR-QD-158, decision 7: the bound's one source is the guarded call's deadline, not the sink, and `step` is unchanged.
  - ADR-QD-219, item 5 and its amendment's "one binding in the sink".
  - Update `spec/decisions/index.yaml`.
- **D-25: the other records.**
  - The CCR-QD-503 row.
  - BEH-QD-853..857 and INV-QD-453..454 in `spec/behaviors/33-audit-pipeline.md` and `spec/invariants.md`, covering:
    - every audit store call runs through one guarded call, answering `Shed | Failed | Ok`;
    - a guarded call's probe bound is its own deadline and is never supplied separately;
    - the sink states only the order stage → write → commit;
    - the shed, failed and ok mapping and the caller-interruption rule, stated once;
    - one production caller of the breaker.
  - Exact wording at Claude's discretion. Name an unused id in the CCR row.
  - BEH-QD-251 and BEH-QD-379's "the sink …" sentences about where the bound and the deadline live get dated notes, with no placeholder ids.
  - INV-QD-052's **Enforcement** paragraph names `AuditSinkDeadline.test.ts` rows by title. It is restated if OA-2 moves them.
  - Traceability is updated.
- **D-26: changeset.** One `@qadi/audit` **patch**, `.changeset/audit-one-guarded-store-call.md`: "A store call from the audit sink is guarded in one place… No option, export, type, metric or span changes." It is not Breaking: the breaker and the sink's internals are not exported (`index.ts`, `test/surface.test.ts` unchanged), so there is no upgrade-guide entry. If D-16 lands it is still package-private.

### Owner approval needed (answered 2026-12-01)

**Both approved by the owner on 2026-12-01 (AskUserQuestion during the autonomous run):** OA-1 "Shrink the permit (Recommended)" and OA-2 "Move the matrix (Recommended)". The planner plans the approved moves, not the fallbacks; the ADR and CCR quote these answers with their date. The text below is kept as asked.

These were not decided at discuss time. Each changes how an existing RED or characterisation test reads, or what it holds. The planner plans the stated fallback unless the owner's approval is recorded before planning.

- **OA-1: the permit shrink (D-16), in the BRKR-04 characterisation and the breaker's tests.**
  - With `Admitted` reduced to `{ attempt }`, `packages/audit/test/CircuitBreakerTable.test.ts`'s adapter `peek` (≈62-65) can no longer read `p.probe` and `p.generation`. Its header sentence "the generation through `Admitted.generation`" also stops being true.
  - The cells whose expected value is a `{ probe, generation }` record are:
    - O1 (`{ probe: false, generation: 0 }`), O3 (`{ probe: true, generation: 2 }`), O5 (`{ probe: true, generation: 4 }`);
    - S2 (`{ probe: false, generation: 0 }`), S3 (`{ probe: false, generation: 3 }`);
    - F2 (`{ probe: false, generation: 0 }`), F3 (`{ probe: true, generation: 2 }`), F4 (`{ probe: true, generation: 4 }`);
    - C1 (`{ probe: true, generation: 2 }`), C3 (`{ probe: true, generation: 2 }`);
    - R1 (`{ probe: true, generation: 4 }`);
    - the two `probeAgesOut` rows, "a probe holding a 4 s bound keeps its window to 13 999 ms after the claim, then the window reopens and a fresh probe claims the next" and "a probe with no bound of its own keeps its window one more cooldown, to 19 999 ms after the claim", each `{ probe: true, generation: 4 }`.

    That is 13 cells. The `isUndefined(peek…)` cells (O2, O4, F1, C2, C4, R2 and the two "still holds the claim" asserts) are unaffected.
  - The proposed adapter keeps every expected value byte for byte. It reads `probe` from the `qadi.audit.probe` attribute of the permit's `qadi.audit.circuitBreaker.withPermit` span, through a collecting tracer. It reads `generation` as the total of the breaker's transitions metric under `isolatedMetrics`, which equals the generation by INV-QD-335.
  - The second reading is derived from the announcement count the `announced` column already pins. So in substance it no longer checks `generation` independently, and that is why this needs the owner.
  - Also affected, though not a characterisation: `CircuitBreaker.test.ts`'s `permitOf` (≈46-49, behind the reference-model property's `Permit` command) and "ten concurrent callers racing a fresh half-open window yield exactly one probe" (≈207) would read `probe` from the same span attribute, with expected values unchanged.
  - **Fallback:** D-16's fallback. `Admitted` keeps `probe` and `generation`, and D-15 meets SCALL-03.
- **OA-2: moving the deadline matrix out of `packages/audit/test/AuditSinkDeadline.test.ts` (D-20).**
  - Several of its tests were written RED first: ADR-QD-126 says five, and CCR-QD-498 added the "live probe" describe. ADR-QD-219 item 13 needed the owner's approval to amend two and delete one.
  - The tests that would leave the sink test, re-expressed as `GuardedStoreCall.test.ts` rows (and still covered end to end by D-18's characterisation), are:
    - "with failureThreshold 1, the first hung write opens the breaker and later records are Skipped";
    - "a hung half-open probe settles and reopens the breaker";
    - "a hung commit's cause is the staging error for its entry, carrying a TimeoutError";
    - "a caller interrupting a write before the deadline is not a store failure (BEH-QD-251)";
    - "a caller interrupting a half-open probe releases the claim: a later record is the probe";
    - "a write that interrupts itself is a failed attempt: WriteFailed, then Skipped";
    - "storeCallTimeout: Duration.infinity opts out: a hung write is still pending after an hour";
    - "a probe still running when the reset timeout passes settles, and its success closes the breaker";
    - the whole describe "the probe's bound comes from the sink (ADR-QD-158)": "with staging wired, a claimed window is kept for one deadline, the write's", "a held stage probe's claimed window is kept for one deadline, the stage's", "a held commit probe's claimed window is kept for one deadline, the commit's", "with staging wired, a claimed window is not aged out before one deadline", and "with no deadline, a hung probe's window is kept one more cooldown, and the next probe writes".

    That is 13 tests in all.
  - The tests that stay, as ordering, wiring and sink-level cases:
    - "a trail write that never settles does not stall evaluate";
    - "a hung stage settles as StageFailed and the write still happens";
    - the two "a healthy store under … is Written and Committed" rows;
    - "a hung commit settles as CommitFailed after a successful write";
    - "storeCallTimeout: Duration.zero is refused when the layer is built";
    - the two "a … past the deadline changes only the staging status and does not move the breaker" rows;
    - the describe "a record does not wait on a staging store its breaker has shed (ADR-QD-219)" (three tests).
  - INV-QD-052's Enforcement paragraph is restated with the moved titles.
  - **Fallback:** D-20's fallback.

### Claude's Discretion

- The generic union's construction: `Data.TaggedEnum` with `WithGenerics`, or three generic `Data.TaggedClass`es (D-09).
- `run`'s parameter order, and whether `entry` is bound per call or the instance takes a `(entry) => storeError` builder. The one constraint is that the port error is still built for the entry with the `TimeoutError` cause.
- Whether `GuardedStoreCall.status` survives (D-08).
- The new characterisation's file name, and the gate rule's exact token counts, read from the files at close (D-14b, D-18).
- The exact wording of the new BEH and INV entries.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- `checkStoreCallTimeout` (`SinkOptionChecks.ts`) already returns the checked `Duration`, and `makeCircuitBreaker` already checks the other two options. D-07 only moves the first call into the guarded call's constructor.
- `withPermit`'s `Effect.acquireUseRelease` already gives every instance the probe release on every exit. The guarded call adds no release code.
- `AuditPortReply`'s `Never`, `Fail`, `Die`, `Interrupt`, `Held` and `HeldUninterruptibly` already script every row D-18 needs, through `AuditTrailPortTest` and `AuditStagingPortTest`.
- The three transitions metrics, read under `@qadi/testing`'s `isolatedMetrics`, already tell the breakers apart ("a breaker announces its transitions to the metric it is given, and to no other").
- `collectingTracer` is used in `AuditDecisionSinkLive.test.ts` for the permit-span row, and OA-1's adapter would use it.

### Established Patterns
- Package-private modules with an `Effect.fn("qadi.audit.make…")` constructor that refuses a bad option with `InvalidAuditSinkOption` (ADR-QD-158, BEH-QD-561).
- Closed tagged unions mapped by module-scope `Match.type(...).pipe(Match.tagsExhaustive(...))` (`writtenStaging`, `unwrittenOf`), and no `switch`.
- Characterisation files hold their expected tables byte for byte, and only an adapter changes (Phase 92 D-07, Phase 109 D-17). Changes to the audit sink's RED regressions have needed the owner before (ADR-QD-219 item 13).
- Exact-count house-style rules, checked in both directions, with an AGENTS.md table row and a recorded failing scratch variant (`UNTRUSTED_DECODE_BUDGET`, `AUDIT_ROW_RECORD_BUDGET`, `HYDRATION_SEAM_BUDGET`).
- Negative type pins on an `Effect`-returning function go through `Params<…>`, with a positive twin, counted in `NOT_CALLABLE_PIN_BUDGET`.

### Integration Points
- `AuditDecisionSinkLive`'s `Effect.gen` builds the three instances in place of the three breakers, keeping the staging-optional shape.
- `scripts/check-house-style.mjs` gains `[guarded-store-call]` and the `NOT_CALLABLE_PIN_BUDGET` row. AGENTS.md's §6 table, and the new rule's own table, change in the same commit.
- `spec/behaviors/33-audit-pipeline.md`, `spec/invariants.md` (INV-QD-052's Enforcement, new INV-QD-453..454), `spec/traceability.md`, `spec/decisions/{126,158,219,223}-*.md`, `spec/decisions/index.yaml`, and `spec/README.md` (the CCR-QD-503 row).

</code_context>

<specifics>
## Specific Ideas

- The source review is `.planning/phases/_WAVE18-REVIEW.html`, candidate 2 (Strong, local-substitutable): "All three store calls run the same permit → deadline → attempt → classify sequence. Two rules that decide correctness, where the deadline goes and probe bound = deadline, are left for each caller to get right."
- The review counted the permit shrink (`probe`, `generation`) as a benefit. Reading the tests found that `generation` has one reader outside the breaker: the BRKR-04 characterisation's adapter. So the shrink is OA-1, not a decision.
- With each guarded call answering only after its permit is released, ADR-QD-219's "commit after the trail permit" becomes a property of the sequence and no longer depends on the `Effect.flatten` "rest of the record" shape.

</specifics>

<deferred>
## Deferred Ideas

- ADR-QD-126's buffered sink (alternative C) stays deferred, not rejected. A guarded call is the per-call deadline it would need for its flush.
- Per-breaker options (a different threshold or deadline per call kind): rejected by ADR-QD-219 as nobody asks. With three instances they become additive later.
- Joining core's port registry stays rejected (ADR-QD-126).

</deferred>
