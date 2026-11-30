# Phase 106: Audit staging has its own breaker - Pattern Map

**Mapped:** 2026-11-28
**Files analyzed:** about 30 (source 6, tests 14, spec 8, release 2)
**Analogs found:** all have one. Every path below is under `packages/`, `spec/`, `.changeset/`, `apps/` or `scripts/` and is git-tracked. Line numbers are from the worktree at map time and will shift once edits start.

## Drift from Phase 105's PATTERNS.md (read first)

Phase 105 shipped. These facts changed and 105-PATTERNS.md is stale on them:

- `CircuitBreakerOptions.probeBound: Duration.Input` already exists and is required (`CircuitBreaker.ts:~85`). `makeCircuitBreaker` resolves it with `probeBoundMillisOf(options.probeBound, resetTimeoutMillis)` (`:~400`). Phase 106 adds `transitions` (the metric) beside it. It does not add a bound.
- `CircuitBreakerTable.test.ts` and `CircuitBreaker.test.ts` already spread `OPTIONS` that carries `probeBound`. The edit there is one `OPTIONS` const per file (plus the `transitionsTotal` import renames), not per call site.
- `AuditDecisionSinkLive.ts` already checks `storeCallTimeout` first and exports `probeBoundOf(storeCallTimeout, staging: Option)` (`:127-129`). D-05 deletes it.
- The Phase 105 changeset exists: `.changeset/audit-live-probe-not-abandoned.md` (patch).

## File Classification

| File | Role | Data flow | Closest analog | Match |
|------|------|-----------|----------------|-------|
| `packages/audit/src/AuditDecisionSinkLive.ts` (modify) | layer/service | request-response | itself (`stageEntry` :224, `attemptWrite` :246, `breaker.withPermit` :267-ish) | exact |
| `packages/audit/src/CircuitBreaker.ts` (modify) | state machine | transform and Ref | itself (`transitionsTotal` :431, `announceTransition` :442, `makeCircuitBreaker` :445) | exact |
| `packages/audit/src/AuditWriteOutcome.ts` (modify) | model (taggedEnum) | transform | itself (`WrittenStaging` :37, `UnwrittenStaging` :56, `durabilityOf` :114) | exact |
| `packages/audit/src/UnwrittenRow.ts` (modify) | model (row table) | transform | itself (`LostWord` :16, `UnwrittenTag` :24, `unwrittenRow` :34) | exact |
| `packages/audit/src/AuditWriteReport.ts` (modify) | utility (pure report and counters) | transform | itself (`StagingLabel` :32, `LOST_CLAUSE` :68, three `*StagingReport` matches, `STAGING_COUNTERS` :191, `LOST_COUNTERS` :~210) | exact |
| `packages/audit/src/AuditPortReply.ts` (modify) | model (taggedEnum) | request-response | its `Latch` variant | exact |
| `packages/audit/src/AuditPortReplyInterpreter.ts` (modify) | utility | transform | its `Latch` arm | exact |
| `packages/audit/test/AuditSinkDeadline.test.ts` (modify) | test, TestClock sink | event-driven | itself :332-369, :371-414, :461-473 | exact |
| `packages/audit/test/AuditLostAgreement.test.ts` / `Agreement.test.ts` (new matrix) | test | table | `AuditLostAgreement.test.ts:15-30` table | exact |
| `packages/audit/test/Metrics.test.ts` (modify) | test | metric read | itself :40-120 | exact |
| `packages/audit/test/CircuitBreaker.test.ts`, `CircuitBreakerTable.test.ts`, `CircuitBreakerOptions.test.ts` | test | wired Ref | themselves | exact |
| `packages/audit/test/AuditWriteOutcome.test.ts`, `UnwrittenRow.test.ts`, `AuditWriteExits.test.ts` | test | table | themselves | exact |
| `packages/audit/test/AuditPortReply.test.ts`, `.tst.ts`, `surface.test.ts` | test | double pin | `Latch` rows | exact |
| `packages/audit/test/driveExit.ts`, `observeLeaf.ts` (helpers) | test helper | counter snapshot | themselves | exact |
| `spec/decisions/219-*.md` (new) | ADR | doc | `158-the-breakers-rules-are-one-transition-function.md` (shape), `126-...:117` (amendment) | exact |
| `spec/behaviors/25-inspection.md`, `33-audit-pipeline.md`, `spec/invariants.md`, `traceability.md`, `overview.md`, `README.md` | spec | doc | Phase 105's edits | exact |
| `apps/website/src/content/docs/docs/reference/upgrading.md` | docs | doc | `## 0.12: the audit doubles answer from a script, and a store call has a deadline` (:326) | exact |
| `.changeset/audit-<name>.md` | changeset | doc | `audit-live-probe-not-abandoned.md` (shape); minor analog `audit-options-refused-when-built.md` | exact |

## Pattern Assignments

### 1. Adding variants: every exhaustive site

Sites that must change (from a grep of `packages/audit/{src,test}`):

| Site | What |
|------|------|
| `AuditWriteOutcome.ts:37-42` | `WrittenStaging` gains `StageShed: {}`, `CommitShed: {}` |
| `AuditWriteOutcome.ts:56-60` | `UnwrittenStaging` gains `StageShed: {}` |
| `AuditWriteOutcome.ts:~110-115` | `durabilityOf` reads `unwrittenRow(o.staging).durability`, so no arm change; check the Written arm stays `Trail` |
| `UnwrittenRow.ts:16`, `:24-28`, `:34-40` | `LostWord` add `"shed"`; `UnwrittenTag` add `StageShed`; `StageShed: () => lostRow("shed")` |
| `AuditWriteReport.ts:32` | `StagingLabel` add `stage_shed` and `commit_shed` |
| `AuditWriteReport.ts:68-71` | `LOST_CLAUSE: Record<LostWord, string>` add `shed: "staging breaker open"` |
| `AuditWriteReport.ts:101-125` | `writtenStagingReport`, `writeFailedStagingReport`, `skippedStagingReport` each gain arms |
| `AuditWriteReport.ts:191-197` | `STAGING_COUNTERS` gains two rows |
| `AuditWriteReport.ts:~210-222` | `LOST_COUNTERS` gains `shed` under both `write_failed` and `skipped_open` (it is `Record<after, Record<LostLabel["staging"], Counter>>`, so a missing one is a compile error) |
| `AuditDecisionSinkLive.ts:140-146` | `StageResult` gains `StageShed: {}` |
| `AuditDecisionSinkLive.ts:150-161`, `:163` | `writtenStaging` match gains `StageShed` and handles a shed commit; `unwrittenOf` stays `UnwrittenStaging[self._tag]()` |
| `packages/audit/src/index.ts:55-56` | names only, no change (the variants are properties of the exported enums) |
| tests | `driveExit.ts:20-79` (`STAGING_COUNTERS.*` snapshot, `LabelCounts<StagingLabel>` with an `satisfies`, so it fails to compile until two keys are added), `observeLeaf.ts:126-130` (same, string keys `"staging.<label>"`), `AuditWriteExits.test.ts:18` (`STAGING_LABELS` array), `AuditLostAgreement.test.ts:15-30` (table keyed `"Written.StageFailed"` etc.), `AuditWriteOutcome.test.ts:45-160` (one row per variant), `UnwrittenRow.test.ts:20-67` (rows) and `UnwrittenRow.tst.ts:13-24` (`LostWord` toBe `LostLabel["staging"]`, plus `UnwrittenStaging` assignable to the reader) |

The variant declarations, as they stand (`AuditWriteOutcome.ts`):
```ts
export type WrittenStaging = Data.TaggedEnum<{
  NotWired: {};
  StageFailed: {};
  Committed: {};
  CommitFailed: { readonly cause: Cause.Cause<AuditStagingError> };
}>;
export const WrittenStaging = Data.taggedEnum<WrittenStaging>();
```
Doc comments list each variant as `- \`Tag\`: ...`; add one bullet per new variant.

`UnwrittenRow.ts:30-40`, the row builder pattern to extend (comment: a `Match` arm returning an object literal infers `string`, so keep the `lostRow` builder):
```ts
const lostRow = (lost: LostWord): UnwrittenRow => ({ durability: "Lost", lost });
export const unwrittenRow: (self: UnwrittenTag) => UnwrittenRow = Match.type<UnwrittenTag>().pipe(
  Match.tagsExhaustive({
    NotWired: () => lostRow("not_wired"),
    Staged: () => STAGING_ONLY,
    StageFailed: () => lostRow("failed"),
  }),
);
```
Module header says "The three tags" and "a fourth variant ... is a compile error": reword for four.

`AuditWriteReport.ts:101-125`, per-leaf arms (copy shape; `unwrittenLine(because, s)` builds the Warn line from `LOST_CLAUSE[row.lost]`, so `StageShed` under Written/Skipped/WriteFailed needs only the label choice):
```ts
const writtenStagingReport = Match.type<WrittenStaging>().pipe(Match.tagsExhaustive({
    NotWired: () => stagingReport([], undefined),
    StageFailed: () => stagingReport(["failed"], undefined),
    Committed: () => stagingReport(["staged"], undefined),
    CommitFailed: (s) =>
      stagingReport(["staged", "commit_failed"], { level: "Warn", message: COMMIT_FAILED, cause: s.cause }),
}));
const writeFailedStagingReport ... StageFailed: (s) => stagingReport(["failed"], unwrittenLine("trail write failed", s)),
const skippedStagingReport ...    StageFailed: (s) => stagingReport(["failed_open"], unwrittenLine("circuit breaker open", s)),
```
New arms (D-11): Written.StageShed -> `stagingReport(["stage_shed"], undefined)`; Written.CommitShed -> `["stage_shed"]`? NO: `["staged", "commit_shed"]` mirrors `CommitFailed`'s `["staged","commit_failed"]`, with a `COMMIT_SHED` const warn line beside `COMMIT_FAILED` (`:73-75`) and `cause: undefined`. The context says "one word each"; the planner decides whether `staged` also counts. WriteFailed/Skipped.StageShed -> `["stage_shed"]` with `unwrittenLine(...)`.

### 2. A second `Metric.frequency` and its table row

Declaration to copy (`CircuitBreaker.ts:431-434`), plus the shared words (`:385-405`, `Record<CircuitBreakerStatus, true>` -> `Record.keys`):
```ts
export const transitionsTotal = Metric.frequency("qadi_audit_circuit_breaker_transitions_total", {
  description: "Circuit breaker state transitions, by the state transitioned to.",
  preregisteredWords: CIRCUIT_BREAKER_STATUSES,
});
const announceTransition = (to: CircuitBreakerStatus): Effect.Effect<void> =>
  Metric.update(transitionsTotal, to);
```
Change to two module-scope consts (`trailBreakerTransitionsTotal` keeps the id and description verbatim; `stagingBreakerTransitionsTotal` with id `qadi_audit_staging_circuit_breaker_transitions_total` and its own description), a required `readonly transitions: Metric.Frequency` field on `CircuitBreakerOptions` (`:70`), and `announceTransition` taking it (declare it inside `makeCircuitBreaker` or pass it). The `{@link transitionsTotal}` in the doc at `:387` and the long doc at `:409-428` move to the trail declaration; `Metrics.test.ts:44` and `CircuitBreakerTable.test.ts:8` comments name `transitionsTotal` and need rewording. Check the `Metric.Frequency` type name against `node_modules/effect/src/Metric.ts` (Metric.frequency returns `Metric.Frequency<string>`).

`[metric-declaration]` requires module-scope const with the literal id on the declaration, declared once, exported when core's (audit's are package-private, so listed as "package-private: `<name>`"). The metric-table row to rename and add (`spec/behaviors/25-inspection.md:927`):
```
| `qadi_audit_circuit_breaker_transitions_total` | Frequency | the state transitioned to | `packages/audit/src/CircuitBreaker.ts` | package-private: `transitionsTotal` |
```
Becomes `trailBreakerTransitionsTotal`, plus a new row after it for `qadi_audit_staging_circuit_breaker_transitions_total` (same columns, same file). The gate checks the table against declarations on id, type and file.

Tests read through the export: `Metrics.test.ts:60,83,108,145,161` use `Metric.value(transitionsTotal)` inside `isolatedMetrics(...)`. Rename to `trailBreakerTransitionsTotal` and add the staging read next to it. The `:112-116` block pins id, type and description by literal:
```ts
assert.strictEqual(transitionsTotal.id, "qadi_audit_circuit_breaker_transitions_total");
assert.strictEqual(transitionsTotal.type, "Frequency");
assert.strictEqual(transitionsTotal.description, "Circuit breaker state transitions, by the state transitioned to.");
```
`METRIC_ID_LITERAL_BUDGET` (`scripts/check-house-style.mjs:~2447`): `"packages/audit/test/Metrics.test.ts": 4` (comment: "The four audit pins: writes, circuit-breaker transitions, staging, entries lost"). A staging transitions id pin makes it 5 and the comment says five. An id literal inside a `describe`/`it` title is exempt; the existing `describe("qadi_audit_circuit_breaker_transitions_total", ...)` is a title. If the new staging test pins the id with `assert.strictEqual(x.id, "...")` that is counted. Update the count and comment together; the gate fails both directions.

`CircuitBreaker.test.ts` reads `transitionsTotal` at `:305,367,383,514,713` (via `Metric.value`); `CircuitBreakerTable.test.ts:97` (`announced`) reads it. All become the trail export. The `options` literal consts `OPTIONS` (`CircuitBreaker.test.ts:~15`, `CircuitBreakerTable.test.ts:26`, `CircuitBreakerOptions.test.ts:29`) gain `transitions: trailBreakerTransitionsTotal`. Spreads at `CircuitBreaker.test.ts:377,471,504,636` and `CircuitBreakerTable.test.ts:399,428` need nothing.

### 3. Call sites of `makeCircuitBreaker` / `transitionsTotal`

- src: `AuditDecisionSinkLive.ts:188` (one call, becomes two), `CircuitBreaker.ts:445`.
- tests: `CircuitBreaker.test.ts` 28 calls (all `OPTIONS` or `{...OPTIONS, ...}`), `CircuitBreakerTable.test.ts` 21 calls, `CircuitBreakerOptions.test.ts:51,71` (via an `options` parameter). The type forces `transitions`, so fixing `OPTIONS` and any `{ ... }` literal without a spread is the whole edit; `grep -n "makeCircuitBreaker({" ` shows only spread forms.
- `transitionsTotal` importers: `CircuitBreaker.test.ts:13`, `CircuitBreakerTable.test.ts:25`, `Metrics.test.ts:10`. The barrel does not export it.

### 4. `AuditDecisionSinkLive.ts` core pattern (copy for the second breaker)

Current layer body (`:174-200`): `trailPort`, `staging = Effect.serviceOption(AuditStagingPort)`, `stagingPort = Option.getOrUndefined(staging)`, `storeCallTimeout = yield* checkStoreCallTimeout(...)`, then one `makeCircuitBreaker({ failureThreshold, resetTimeoutMs, probeBound: probeBoundOf(storeCallTimeout, staging) })`. Build the staging breaker the same way only when `stagingPort !== undefined`, with `probeBound: storeCallTimeout` (the one shared binding D-05). Drop the `Option` from `probeBoundOf`'s world: delete `probeBoundOf` (`:114-129`), its import in `AuditSinkDeadline.test.ts:32`, and the table test at `:461-473`. Then drop `Option` import if unused (`staging` Option still feeds `stagingPort`).

Permit protocol analog for staging calls, the trail path (`:246-267`):
```ts
const attemptWrite = (entry, permit: Permit): Effect.Effect<AuditWriteOutcome> =>
  Effect.gen(function* () {
    const staged = yield* stageEntry(entry);
    return yield* Match.value(permit).pipe(
      Match.tagsExhaustive({
        Refused: () => Effect.succeed(AuditWriteOutcome.Skipped({ entry, staging: unwrittenOf(staged) })),
        Admitted: (admitted) => Effect.gen(function* () {
          const written = yield* admitted.attempt(bounded(trailPort.write(entry), entry, AuditWriteError));
          if (Exit.isFailure(written)) return AuditWriteOutcome.WriteFailed({ entry, staging: unwrittenOf(staged) });
          return AuditWriteOutcome.Written({ entry, staging: yield* writtenStaging(staged) });
        }),
      }),
    );
  });
```
and the trail wrapper `breaker.withPermit((permit) => attemptWrite(...).pipe(Effect.tap(emit)))` at `:~271`. Today `stageEntry` runs inside the trail `withPermit` (the defect). New shape: `stagingBreaker.withPermit((permit) => <Refused: StageResult.StageShed(), Admitted: admitted.attempt(bounded(stage...)) -> Exit>)` evaluated before the trail `withPermit` and outside it, and likewise `commit`. `Permit` is `Refused | Admitted` with `admitted.attempt(effect)` returning an `Exit` and recording the breaker result (see the comment `:238-245`). The existing `Effect.exit` defect rule applies: a defecting `stage` lands as `StageFailed`.

`stageEntry` today (`:224-238`): `if (stagingPort === undefined) return StageResult.NotWired();`, `Effect.exit(bounded(stagingPort.stage(entry), entry, AuditStagingError))`, failure -> `StageFailed`, success -> `Staged({ commit: () => bounded(stagingPort.commit(handle), entry, AuditStagingError) })`. `writtenStaging` (`:150-161`) calls `s.commit()` and maps `Effect.as(Committed)` / `catchCause -> CommitFailed({cause})`; `commit` becomes a second permit: Refused -> `CommitShed`, an `Admitted` failure counts on the staging breaker and is `CommitFailed`. `Staged.commit` then returns `Effect<WrittenStaging>` (or stays an Effect of void with a `Permit`), a plan choice.

### 5. `AuditPortReply` variant (D-12) and its pins

`AuditPortReply.ts` (variants, `Data.taggedEnum`, last one `Latch: { readonly latch: Latch.Latch }` with `import type * as Latch from "effect/Latch"`):
```ts
export type AuditPortReply = Data.TaggedEnum<{
  Ok: {}; Fail: { readonly cause: unknown }; Die: { readonly defect: unknown };
  Interrupt: {}; Never: {}; Latch: { readonly latch: Latch.Latch };
}>;
```
`AuditPortReplyInterpreter.ts` arms (each `answer((ok, fail) => Effect)`; `ok` is the real `Effect<A,E>` the double would run):
```ts
Ok: () => answer((ok) => ok),
Never: () => answer(() => Effect.never),
Latch: (reply) => answer(() => Effect.andThen(reply.latch.open, Effect.never)),
```
A new variant "answers `Ok` once a point the test controls is reached": copy the `Latch` shape but wait then run `ok`: `answer((ok) => Effect.andThen(reply.latch.await, ok))` with a `Latch.Latch` field (the test opens the gate; `Latch.await` is used already, `AuditSinkDeadline.test.ts:~344 probeStaging.await`). A `Deferred` is the alternative; `Latch` keeps one effect module. Check `effect/Latch` has `await` and `open` (it does, both used in this repo).

Pins to extend:
- `AuditPortReply.test.ts:104-128`, the `Never` / `Latch` rows (copy their `it.effect` structure: build the double with `AuditTrailPortTest({ write: () => AuditPortReply.X(...) })`, fork the record, `TestClock.adjust`, assert).
- `AuditPortReply.tst.ts:15` pins the tag union `"Ok" | "Fail" | "Die" | "Interrupt" | "Never" | "Latch"` (add the new tag), `:32-36` `Latch` needs `{ latch }`:
  ```ts
  expect(AuditPortReply.Latch).type.not.toBeCallableWith({});
  expect(AuditPortReply.Latch).type.toBeCallableWith({ latch });
  ```
  The new variant with a required field adds one negative and one positive pin. `NOT_CALLABLE_PIN_BUDGET` row (`scripts/check-house-style.mjs:778`) `"packages/audit/test/AuditPortReply.tst.ts": { callable: 2, constructable: 0 }` becomes 3 if one negative pin is added (and `AGENTS.md` §6 table row "`AuditPortReply.Fail`, `AuditPortReply.Latch`: plain return" gets the new name; edit both together). A negative pin needs a same-subject positive twin in the file (`[not-callable-control]`).
- `surface.test.ts:30-60`: the value list holds `AuditPortReply` as a whole, no per-variant line; no edit. A new value export would need a line, but a variant is not one.
- `spec/overview.md`: grep `AuditPortReply` and add to the variant list if it is listed.

### 6. Tests that change under D-12 (record each edit in SUMMARY)

`AuditSinkDeadline.test.ts`:
- `:332-369` "a probe still running when the reset timeout passes settles, and its success closes the breaker". Today the stage is `AuditPortReply.Latch({ latch: probeStaging })` and its 6 s deadline makes it `Written/StageFailed`. New: the trail write at `call === 1` is the new delayed-`Ok` double, `stage` stays default, the expected strings become `["WriteFailed/Staged", "Skipped/Staged", "Written/Committed", "Written/Committed"]` or similar. Keep `failureThreshold: 1, resetTimeoutMs: 5000, storeCallTimeout: "6 seconds"` and the `TestClock.adjust` shape; replace `yield* probeStaging.await` with a latch the write double signals on entry. NB the new double does not itself signal "started"; use a second `Latch` opened from the test's own script closure only if the script is a function (the trail script `(entry, call) => reply` is called at call start, so it can `Latch.openUnsafe`? that would be a side effect; prefer reusing `AuditPortReply.Latch` is not possible since it never settles). The plan must settle how the test knows the probe reached the write: `TestClock.adjust` after `forkRecord` plus `Effect.yieldNow`, or the new variant carrying a `started` latch too.
- `:371-414` two-deadline test becomes one deadline (D-12). The window math in its comments (begins 5 s, bound 2 x 6 s -> 22 s) becomes bound 6 s -> 11 s.
- `:461-473` `probeBoundOf` table row goes; remove `Option`, `AuditStagingPort`, `AuditStagingPortTest` imports only if no longer used (check `:32`, `:25-41` import blocks).
- `:311-330` ("a stage / commit past the deadline changes only the staging status and does not move the breaker") run with `failureThreshold: 1`. With a staging breaker of `failureThreshold: 1`, the hung stage opens the STAGING breaker; the second record `"next"` is then `Written/StageShed`, not `Written/Committed`. This is the "forced by the design" edit D-12 allows (it expects `[outcome, "Written/Committed"]` today). Record it in SUMMARY.

`AuditLostAgreement.test.ts:15-30` table (key `"Written.StageFailed": { lost: false, unwritten: false }`): add `"Written.StageShed"`, `"Written.CommitShed"`, `"WriteFailed.StageShed": { lost: true, unwritten: true }`, `"Skipped.StageShed": { lost: true, unwritten: true }`. This table is the natural home of the D-14 matrix columns `durability`/`lost`; the matrix with log level and `onOutcome` entry is better added in a new describe in `AuditWriteExits.test.ts` or the sink test, using `driveExit.ts` (`:54-140`, per-label before/after counter diff, `stagingOf(label)`), `observeLeaf.ts` (full counter snapshot of keys `"staging.<label>"`).

### 7. Upgrade guide and changeset

`upgrading.md:326-361` section shape (heading `## 0.12: <what>`; prose, a before/after code block with the lang fence rule `typescript` for compiled fences, a closing paragraph with an ADR link `https://github.com/leaderiop/qadi/blob/main/spec/decisions/<file>.md`). Existing headings `## 0.12:` run from :133; put the new one beside :326 (the audit doubles section) since the new reply variant continues that story. Any `typescript` fence is compiled by `check-doc-examples.mjs` and must import what it uses (`@qadi/audit` exports `AuditPortReply`, `WrittenStaging`, `UnwrittenStaging`; check `LostWord` is not exported: the barrel does not list it, so name it as a string union in prose or show `UnwrittenRow` only if exported). Plan must verify whether `LostWord` is public: `UnwrittenRow.ts` header says "Package-private ... not exported from the barrel", but `AuditWriteReport.ts` references it in `LostLabel`, also package-private. CONTEXT says "consumers matching ... `LostWord`", but it is only reachable internally; check `index.ts` before claiming it in prose.

Changeset shape (`.changeset/audit-live-probe-not-abandoned.md`):
```
---
"@qadi/audit": patch
---

A half-open circuit breaker no longer gives up on a probe ... No option, export or type changes.
```
Use `"@qadi/audit": minor`, one bold-lead-free paragraph per change, no phase or D-numbers (AX-08).

### 8. ADR shape and amendments

New ADR file `spec/decisions/219-audit-staging-runs-under-its-own-breaker.md` (id from `node scripts/next-id.mjs ADR`; last is ADR-QD-218) and an entry in `spec/decisions/index.yaml` (entries of `id`, `file`, `title`, `status`; the status string carries "Accepted — amends ADR-QD-158, ADR-QD-056, ADR-QD-126 and ADR-QD-161"). Document Control table copies `126-...:1-12` (Property/Value, Document ID `QADI-ADR-NNN`, Revision, Effective Date, Status, Author, Classification, Change History). Sections of 158: `## Context`, `## Decision`, `## Alternatives considered`, `## Consequences`, `## Effect modules checked`, `## Related`.

Amendments to existing ADRs (126, 158, 056, 161): a trailing section as in 126 (`:117`):
```
## Amendment (2026-11-15, ADR-QD-158, CCR-QD-436)

**A zero deadline is refused, not pinned.** The sink now checks ... See [ADR-QD-158](./158-the-breakers-rules-are-one-transition-function.md).
```
and the Document Control `Status` cell gets "; amended <date> (<what>, ADR-QD-NNN)" and `Change History` gets a new `<br>`-joined entry first, then `node scripts/spec-revise.mjs <file> "<what changed> (CCR-QD-<C>)"` (use it for the revision bump; `--check` verifies). Reserve ids with `node scripts/next-id.mjs ADR|CCR|BEH|INV`.

Behaviour/invariant targets (`spec/behaviors/33-audit-pipeline.md` BEH-QD-251 at :279 and the 578 to 580 group; `spec/invariants.md` INV-QD-051/052/335/341; `spec/traceability.md:525` ADR-QD-158 row; `spec/README.md` CCR table, newest row last, shape `| CCR-QD-NNN | date | **bold subject** / spec/<file> Rev x.y — ... |`). Verify with `pnpm spec:verify:strict < /dev/null && node scripts/spec-revise.mjs --check < /dev/null`.

### 9. House-style budgets this change can trip

| Gate | Risk here | Action |
|------|-----------|--------|
| `[metric-declaration]` / `[metric-table]` | new `Metric.frequency` and renamed export | declaration at module scope with literal id; table row per section 2 |
| `METRIC_ID_LITERAL_BUDGET` `Metrics.test.ts: 4` | a staging transitions id pin | bump to 5 with its comment, or read the id without a literal |
| `NOT_CALLABLE_PIN_BUDGET` `AuditPortReply.tst.ts: { callable: 2 }` (`:778`), `AuditWriteOutcome.tst.ts: 3` (`:779`) | new negative pins; `AuditWriteOutcome.tst.ts:12-20` pins `Written` rejects `UnwrittenStaging.Staged()`. Adding variants adds no pin unless you write one | keep counts in step with `AGENTS.md` §6 table (`AuditPortReply.Fail`, `AuditPortReply.Latch`: "plain return") |
| `PORT_DOUBLE_BUDGET` (`:935`; audit rows `packages/audit/test/helpers.ts: 1`, `AuditWriteOutcome.test.ts: 1`) | a test constructing `AuditStagingError`/`AuditWriteError` by hand counts; the `CommitFailed({ cause })` row in `AuditWriteOutcome.test.ts` is why that file is listed | build broken ports through scripts (`AuditStagingPortTest({ stage: () => AuditPortReply.Fail(...) })`); a new `CommitShed` row needs no error |
| `AUDIT_HAND_LAYER_BUDGET = {}` (`:1056`) | a hand-built `Layer.succeed(AuditTrailPort, ...)` or `AuditStagingPort.of(...)` in a test | use the doubles only |
| `SWITCH_BUDGET` | no `switch` anywhere new; Match with hoisted `Match.type` | follow `unwrittenRow` pattern |
| `UNTRACED_BUDGET`, `MODULE_STATE_BUDGET`, `any`, `as` | none expected | no `let`, `as`, `!` |
| `named-barrel` | no new public name unless the new reply is exported by name (it is a variant of `AuditPortReply`, so no) | none |

## Shared Patterns

**Closed unions, never widened (D-09):** write the full `Data.TaggedEnum` with all six/four tags; `Record<Label, ...>` tables (`LOST_CLAUSE`, `STAGING_COUNTERS`, `LOST_COUNTERS`) turn a missed word into a compile error.

**Match, not switch:** hoisted `Match.type<T>().pipe(Match.tagsExhaustive({...}))` with the const annotated (`: (self: X) => Y`).

**One report path:** `emitWriteOutcome` (`AuditWriteReport.ts:~255-270`) does counters (`for (const label of report.staging) yield* Metric.update(STAGING_COUNTERS[label], 1)`), then the log, then `onOutcome`. Nothing in the sink logs or counts directly.

**Breaker release on every exit:** reuse `withPermit` (`acquireUseRelease`); the two breakers share `CircuitBreaker.ts` code with no staging-specific branch (D-01).

**Test doubles:** `AuditTrailPortTest(script)`, `AuditStagingPortTest(script)` with scripts `(entry, call) => AuditPortReply | undefined` (`undefined` is `Ok`); stage script `(entry, call)`, commit script `(handle, entry, call)`. `sinkOver(layer, options)` and `forkRecord` helpers (`AuditSinkDeadline.test.ts:59-73`), `TestClock.adjust`, `PAST_DEADLINE` constant.

## No Analog Found

None. The only judgement call with no precedent is the exact delayed-`Ok` reply name and signal shape (CONTEXT leaves it to the plan); `Latch` (variant, interpreter arm, tests) is the template.

## Metadata

**Analog search scope:** `packages/audit/{src,test}`, `spec/decisions`, `spec/behaviors/25-inspection.md`, `scripts/check-house-style.mjs`, `.changeset`, `apps/website/.../upgrading.md`, 105-PATTERNS.md.
**Pattern extraction date:** 2026-11-28
