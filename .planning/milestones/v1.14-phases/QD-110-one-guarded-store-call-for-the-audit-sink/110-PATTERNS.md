# Phase 110: One guarded store call for the audit sink - Pattern Map

**Mapped:** 2026-12-01
**Files analyzed:** ~22 (1 new src, 2 modified src, ~6 tests, 1 tstyche pin, gate + AGENTS.md, ~10 records, changeset)
**Analogs found:** all have one. Line numbers are at HEAD `e8177fbe` on `arch-wave-18` (re-verify at the phase base). All paths are git-tracked (checked `git ls-files` on the breaker and its table test; the rest are the same trees).

## File Classification

| New/Modified File | Role | Data Flow | Closest Analog | Match |
|---|---|---|---|---|
| `packages/audit/src/GuardedStoreCall.ts` (new) | service-like constructor, package-private | request-response (guarded call, closed result) | `CircuitBreaker.ts` (`makeCircuitBreaker`) + the sink's `bounded`/`commitEntry`/`stageEntry`/`attemptWrite` | role-match, code is moved from these |
| `packages/audit/src/AuditDecisionSinkLive.ts` (mod) | layer / assembly | request-response | itself, lines 125-338 | exact |
| `packages/audit/src/CircuitBreaker.ts` (mod, D-16/D-17) | state machine | event-driven | itself, `admit`/`withPermit` 560-609, `Admitted` 130-137, `probeBound` doc 91-108 | exact |
| `packages/audit/test/GuardedStoreCall.test.ts` (new) | test | request-response, TestClock | `AuditSinkDeadline.test.ts` rows (moved), `CircuitBreakerOptions.test.ts` (refusal helpers) | exact |
| `packages/audit/test/StoreCallOutcomes.characterisation.test.ts` (new, base-first) | test, characterisation | request-response through the sink | `AuditSinkDeadline.test.ts` (sink driver), `AuditDecisionSinkLive.test.ts` 1069/1151 (`isolatedMetrics`), `CircuitBreakerTable.test.ts` (literal-row table) | role-match |
| `packages/audit/test/GuardedStoreCall.tst.ts` (new) | type test | n/a | `packages/devtools/test/model/Diagnostics.tst.ts` (29, 51, 59: `Params<F>` with positive twin); audit-local shape `AuditDecisionSinkLive.tst.ts` | exact for `Params<>` |
| `packages/audit/test/AuditSinkDeadline.test.ts` (mod, OA-2: 13 tests leave) | test | request-response | itself | exact |
| `packages/audit/test/CircuitBreakerTable.test.ts` (mod, OA-1 adapter only) | test, characterisation | table | itself, `peek` at ~62-65 | exact |
| `packages/audit/test/CircuitBreaker.test.ts` (mod, OA-1: `permitOf` ~46-49, race row ~207) | test | property + race | itself | exact |
| `scripts/check-house-style.mjs` (+ `AGENTS.md` table) | gate | batch/static scan | `UNTRUSTED_DECODE_BUDGET` (735-766, 1526, 1968-2025) | exact |
| `scripts/check-house-style.mjs` `NOT_CALLABLE_PIN_BUDGET` (951) + AGENTS.md §6 table | gate | batch | existing rows | exact |
| `spec/decisions/223-*.md`, `index.yaml`, amendments to 126/158/219 | record | n/a | `spec/decisions/222-the-gates-feed-alone-owns-what-has-been-asked.md` | exact |
| `spec/README.md` CCR-QD-503, `spec/behaviors/33-audit-pipeline.md` (BEH-853..857), `spec/invariants.md` (INV-453..454), `spec/traceability.md` | record | n/a | CCR-QD-502 row (README 439), BEH-QD-852 (28-devtools-screens.md:5202), INV-QD-452 (invariants.md:5778), traceability rows 165/467/874 | exact |
| `.changeset/audit-one-guarded-store-call.md` | changeset | n/a | `.changeset/audit-row-made-only-by-its-codec.md` (front matter `"@qadi/audit": minor`; this phase uses `patch`) | exact |

## Pattern Assignments

### `packages/audit/src/GuardedStoreCall.ts` (new)

**Analog:** `CircuitBreaker.ts` for the constructor, header and error order; the sink for the moved logic.

**Header / imports** (CircuitBreaker.ts 1-60 shape: one-line summary, then why, then "Package-private: not exported from the barrel or any entry point (ADR-QD-099)"). State ADR-QD-126 D-03 once here (deadline inside the attempt) and the probe bound = deadline rule. Imports, namespace style per AGENTS.md §1:
```typescript
import * as Cause from "effect/Cause";
import * as Data from "effect/Data";
import * as Duration from "effect/Duration";
import * as Effect from "effect/Effect";
import * as Exit from "effect/Exit";
import * as Match from "effect/Match";
import type * as Metric from "effect/Metric";
import { makeCircuitBreaker } from "./CircuitBreaker.ts";
import type { CircuitBreakerStatus } from "./CircuitBreaker.ts";
import type { AuditEntry } from "./AuditEntry.ts";
import { checkStoreCallTimeout } from "./SinkOptionChecks.ts";
```

**Constructor pattern** (CircuitBreaker.ts 487-499): `Effect.fn("qadi.audit.makeGuardedStoreCall")(function* (options) {...})`, check first, then build the breaker. Order is load-bearing (BEH-QD-561): `checkStoreCallTimeout` first, then `makeCircuitBreaker` (which checks `failureThreshold`, then `resetTimeoutMs`):
```typescript
export const makeCircuitBreaker = Effect.fn("qadi.audit.makeCircuitBreaker")(function* (options: CircuitBreakerOptions) {
  const failureThreshold = yield* checkFailureThreshold(options.failureThreshold);
  const resetTimeoutMillis = yield* checkResetTimeoutMs(options.resetTimeoutMs);
  ...
  return { status, withPermit } satisfies CircuitBreaker;
});
```
New body: `const storeCallTimeout = yield* checkStoreCallTimeout(options.storeCallTimeout); const breaker = yield* makeCircuitBreaker({ failureThreshold, resetTimeoutMs, probeBound: storeCallTimeout, transitions })`. `checkStoreCallTimeout` (SinkOptionChecks.ts, last function) returns the checked `Duration.Duration`, accepting `Duration.infinity`.

**Deadline, moved byte for byte from the sink `bounded`** (AuditDecisionSinkLive.ts 221-237; keep the message text exactly):
```typescript
Effect.timeoutOrElse(call, {
  duration: storeCallTimeout,
  orElse: () =>
    Effect.fail(
      new StoreError({
        entry,
        cause: new Cause.TimeoutError(`audit store call did not settle within ${Duration.format(storeCallTimeout)}`),
      }),
    ),
});
```
`StoreError` type: `new (fields: { readonly entry: AuditEntry; readonly cause: unknown }) => E`.

**Run: permit, match, attempt, classify** (the sequence repeated at sink 243-260, 269-286, 300-315). Plain function, no span (D-10), deadline inside `attempt`:
```typescript
guarded.commitBreaker.withPermit((permit) =>
  Match.value(permit).pipe(
    Match.tagsExhaustive({
      Refused: () => Effect.succeed(/* Shed */),
      Admitted: (admitted) =>
        Effect.map(admitted.attempt(bounded(call, entry, StoreError)), (exit) =>
          Exit.isFailure(exit) ? /* Failed({ cause: exit.cause }) */ : /* Ok({ value: exit.value }) */),
    }),
  ),
);
```

**Closed generic union** (D-09): the in-repo non-generic precedent is the sink's `StageResult` (130-155) with `Data.TaggedEnum` + `Data.taggedEnum<…>()`; for generics use `Data.TaggedEnum.WithGenerics<2>` and `Data.taggedEnum<…Definition>()`, else three `Data.TaggedClass`es as `Refused`/`Admitted` in CircuitBreaker.ts 120-139 (`Data.TaggedClass("Refused")<Record<never, never>>`). Mappings are module-scope `Match.type<…>().pipe(Match.tagsExhaustive({...}))`, as `writtenStaging` (sink 159-166):
```typescript
const writtenStaging: (self: StageResult) => Effect.Effect<WrittenStaging> = Match.type<StageResult>().pipe(
  Match.tagsExhaustive({ NotWired: () => ..., Staged: (s) => s.commit() }),
);
```
No `switch`, no `Effect.fnUntraced`, no `any`, no `as`. A caller's interruption must not be folded: `attempt` already uses `Effect.exit`, which does not catch the fiber's own interruption.

**Gate token note:** the file must hold exactly one `makeCircuitBreaker` import plus one call, and one `Effect.timeoutOrElse`; those become the `[guarded-store-call]` budget (count from the file at close).

---

### `packages/audit/src/AuditDecisionSinkLive.ts` (modify)

**Analog:** itself. Delete: imports of `Cause`, `Exit`, `Duration` (keep `Duration` for the two `DEFAULT_*` consts at 125-126), `makeCircuitBreaker`, `CircuitBreaker`, `Permit`, `checkStoreCallTimeout` (lines 22-24, 27, 39-45); `probeBound` and its comment (192-193); `bounded` (221-237); the four D-03 comments.

**Construction to keep in shape** (191-213): the trail instance is built first and always; staging instances only when wired:
```typescript
const staging: Option.Option<GuardedStaging> = yield* Effect.transposeOption(
  Option.map(yield* Effect.serviceOption(AuditStagingPort), (port) =>
    Effect.map(
      Effect.all({ stage: makeGuardedStoreCall({ ...rules, transitions: stageBreakerTransitionsTotal, storeError: AuditStagingError }), commit: ... }),
      (calls) => ({ port, ...calls }),
    ),
  ),
);
```
`rules` loses `probeBound` and gains `storeCallTimeout: options?.storeCallTimeout ?? DEFAULT_STORE_CALL_TIMEOUT`. `GuardedStaging` (150-154) holds `stage`/`commit` guarded calls instead of breakers.

**`record` order to keep** (317-334): encode, `Effect.result`, then stage, write, commit, `Effect.tap(emit)`, then `annotateCurrentSpan({ "qadi.audit.outcome": outcomePath(outcome), "qadi.audit.durability": durabilityOf(outcome) })`. The `Effect.flatten` trick and `attemptWrite`'s `Effect<Effect<…>>` go away: `trail.run(...)` answers after the permit is released, so the commit runs outside it by construction. Keep `StageResult`, `writtenStaging`, `unwrittenOf` as they are. Preserve the span shape: three `qadi.audit.circuitBreaker.withPermit` spans, each a direct child of `qadi.audit.record` (`AuditDecisionSinkLive.test.ts` ~1151-1189).

Rewrite the `storeCallTimeout` option doc (75-101) only where it says "each breaker's permit covers one store call".

---

### `packages/audit/src/CircuitBreaker.ts` (modify, OA-1 approved)

**Analog:** itself. Touch only: the `probeBound` doc (91-108, "The sink passes its checked storeCallTimeout" becomes "its one production source is the guarded call"), `Admitted` (130-137), `admit` (569-592) and `withPermit` (594-609). `step`, `Rules`, `probeBoundMillisOf`, `State`, events and the three metrics stay untouched (D-17).

Shape: `admit` returns an internal record `{ permit, probe, generation }`, and `acquireUseRelease` reads `probe`/`generation` from it, while `use` gets `permit` with only `attempt`. Keep the span attributes exactly:
```typescript
Effect.annotateCurrentSpan({
  "qadi.audit.permit": permit._tag,
  "qadi.audit.probe": permit._tag === "Admitted" && permit.probe,
})
...
permit._tag === "Admitted" && permit.probe && Exit.isFailure(exit) ? releaseProbe(permit.generation) : Effect.void
```
Delete the `Admitted` doc's "probe is true when…" and the `generation` "opaque to callers" note.

---

### `packages/audit/test/GuardedStoreCall.test.ts` (new)

**Analog:** `AuditSinkDeadline.test.ts` (head 1-70: `@effect/vitest`, `TestClock`, an `OBSERVE = "1 hour"` bound through `Effect.timeoutOption`, `PAST_DEADLINE = "6 seconds"`), and `CircuitBreakerOptions.test.ts` (`assertRefusal`, 33-45, and `refusedBy…`, 50-66) for the D-07 refusal-order rows. The deadline and probe-bound rows to re-express are the 13 tests of D-20 (`describe` blocks at 77, 220, 333, 459 in `AuditSinkDeadline.test.ts`; the probe-bound `describe` is at 459).
- Drive `makeGuardedStoreCall` with a plain `Effect` as the store call (no port double, none hand-built, so `PORT_DOUBLE_BUDGET` and `AUDIT_HAND_LAYER_BUDGET` do not move). Use `Effect.never`, `Effect.fail`, `Effect.die`, `Effect.interrupt` for the matrix and a `Latch` for held rows.
- Every row is its own literal expectation, never a computed one. Transitions metric read under `isolatedMetrics` (from `@qadi/testing`, as `AuditDecisionSinkLive.test.ts` 1069/1151).
- Probe-bound rows: a claimed window stays `resetTimeoutMs + storeCallTimeout - 1` ms and reopens at `+ storeCallTimeout`; `Duration.infinity` gives one more `resetTimeoutMs`; an unclaimed window ages out at `resetTimeoutMs`.
- Titles name properties; no D-numbers, plan ids, requirement ids or phase numbers in source (D-04).

### `packages/audit/test/StoreCallOutcomes.characterisation.test.ts` (new, written on the phase base)

**Analog:** `AuditSinkDeadline.test.ts` (sink driver helpers `trailBy`, `sinkOver`, `describeOutcome`, lines 55-70) with scripts from `AuditPortReply` (`Never`, `Fail`, `Die`, `Interrupt`, `Held`, `HeldUninterruptibly`, `AuditPortReply.ts` 36-56) through `AuditTrailPortTest`/`AuditStagingPortTest`; per-breaker counting from `isolatedMetrics` (`AuditDecisionSinkLive.test.ts` 1069 and 1151); literal-row table style from `CircuitBreakerTable.test.ts`. It must run unchanged before and after, so it touches only the sink's public layer and metrics. Never edit its expectations afterwards.

### `packages/audit/test/GuardedStoreCall.tst.ts` (new)

**Analog:** `packages/devtools/test/model/Diagnostics.tst.ts`:
```typescript
type Params<F> = F extends (...args: infer A) => unknown ? (...args: A) => void : never;   // line 29
expect<Params<typeof runDiagnostics>>().type.toBeCallableWith(sink, { intervalMillis: 500 });     // positive twin
expect<Params<typeof runDiagnostics>>().type.not.toBeCallableWith(sink, { questions: () => [] }); // negative
```
`makeGuardedStoreCall` returns an `Effect`, so the pin goes through `Params<…>` (AGENTS.md §6). The negative passes `probeBound: Duration.zero` beside otherwise-valid options; the twin is the same subject with `probeBound` removed. `[not-callable-control]` requires the same form and the same subject text. Use `import { expect, test } from "tstyche"` and `import type` per `AuditDecisionSinkLive.tst.ts` (the audit-local style). No `.skip`/`.only`/`.todo` in the file.
Budget: add `"packages/audit/test/GuardedStoreCall.tst.ts": { callable: 1, constructable: 0 }` to `NOT_CALLABLE_PIN_BUDGET` (check-house-style.mjs 951; match the existing entry shape there) and the AGENTS.md §6 row `| packages/audit/test/GuardedStoreCall.tst.ts | 1 | 0 | makeGuardedStoreCall returns an Effect: refused through Params<…> |` in the same commit (rows are alphabetical by path).

### `scripts/check-house-style.mjs` `[guarded-store-call]` (new rule)

**Analog:** `UNTRUSTED_DECODE_BUDGET`, the simplest token-count budget. Four parts:
1. Budget map with a one-line reason per file (735-748) and a names map (754-760, e.g. `"packages/audit/src/CircuitBreaker.ts": ["makeCircuitBreaker"]`).
2. Token regex and lines map (763-766):
```javascript
const UNTRUSTED_DECODE_TOKEN = /\bonExcessProperty\b|\bexceedsJsonDepth\b|\bSchema\.decode\w*|\bJSON\.parse\b/g;
const UNTRUSTED_DECODE_LINES = new Map();
```
New: `/\bmakeCircuitBreaker\b|\btimeoutOrElse\b/g`.
3. Scan inside the per-line loop (1523-1532), src only (`!isTestFile && rel.startsWith("packages/audit/src/")`):
```javascript
const matches = line.match(UNTRUSTED_DECODE_TOKEN) ?? [];
if (matches.length > 0) { const found = ...get(rel) ?? []; for (...) found.push(index + 1); ...set(rel, found); }
```
4. Both-direction checks and the names guard (1968-1998), and the AGENTS.md table check (2015-2025, `[untrusted-decode-table]`): a budgeted file's count moving fails; an unbudgeted file with a token fails; a names entry with no `(?:const|function)\s+name` declaration fails; the AGENTS.md table rows must equal the budget. Tags to add: `[guarded-store-call]`, `[guarded-store-call-names]`, `[guarded-store-call-table]`.
Heavier alternative (`AUDIT_ROW_RECORD_BUDGET`, 850-887, 2168-2280, with a ts-parse scan in `scripts/lib/audit-row-record-scan.mjs`) is more than this needs; comments and strings are already stripped by the existing line scan, so the regex approach suffices. The header comment of the file lists budgets by ordinal (42-70: "The tenth ... The fifteenth ..."), so add the next ordinal there. AGENTS.md gets a paragraph and a `| Location | Count | Why |` table under §3 or §6, shaped like the §7a table. Per D-03, record in `110-RED-EVIDENCE.md` a scratch sink that calls `makeCircuitBreaker` directly and the failing text.

---

### Records

- **ADR-QD-223** `spec/decisions/223-one-guarded-store-call-for-the-audit-sink.md`: copy the `222-*.md` skeleton: title `# ADR-QD-223 — …`, Document Control blockquote table (Document ID `QADI-ADR-223`, Revision, Effective Date 2026-12-01, Status `Accepted — amends ADR-QD-126, ADR-QD-158 and ADR-QD-219`, Change History), then `## Context`, and so on. Quote the owner's OA-1 and OA-2 answers with the date (2026-12-01). State that "join core's port registry" stays rejected.
- **`spec/decisions/index.yaml`**: add an entry (`id`, `file`, `title`, `status`) after 222's; amend the `status` string of 126, 158 and 219 with "amended 2026-12-01 (ADR-QD-223: …)", the style shown for 169/192/197 (lines 528, 600, 624).
- **CCR-QD-503 row** in `spec/README.md` (CCR-QD-502 is at line 439; the document's Change History at line 13 gets a new revision number, currently 1.480). Name every unused reservation ("Unused: …"), pass `--date 2026-12-01` to `scripts/spec-revise.mjs`, and never run `next-id.mjs`.
- **BEH-QD-853..857** in `spec/behaviors/33-audit-pipeline.md` (heading shape `## BEH-QD-852: <title>`, anchor `beh-qd-852-...`), **INV-QD-453..454** in `spec/invariants.md` (heading shape `## INV-QD-452: …` at 5778, with Statement/Enforcement/Related blocks). Restate INV-QD-052's Enforcement paragraph (moved test titles per OA-2); add dated notes on BEH-QD-251 and BEH-QD-379. No placeholder ids.
- **`spec/traceability.md`**: rows follow `| [BEH-QD-852](behaviors/…#anchor) | title | code | tests |` (165), `| [INV-QD-452](invariants.md#…) | … |` (467), and per-test-file rows (874: `| \`packages/…test.ts\` | BEH…, INV…, ADR… — what it pins |`). Add rows for `GuardedStoreCall.test.ts`, `GuardedStoreCall.tst.ts` and `StoreCallOutcomes.characterisation.test.ts`, and update the `AuditSinkDeadline.test.ts` row. Bump its Change History revision.
- **Changeset** `.changeset/audit-one-guarded-store-call.md`: `---` / `"@qadi/audit": patch` / `---`, then a short body (no `**Breaking.**` marker). Say "No option, export, type, metric or span changes."

## Shared Patterns

### Construction-time option refusal
**Source:** `SinkOptionChecks.ts` (`checkFailureThreshold`, `checkResetTimeoutMs`, `checkStoreCallTimeout`), failing with `InvalidAuditSinkOption({ option, received })`. **Apply to:** `GuardedStoreCall.ts` (checks the deadline first, then lets the breaker check the other two). Refusal tests copy `assertRefusal` from `CircuitBreakerOptions.test.ts` 33-45.

### Closed tagged results mapped with `Match`
**Source:** sink 130-169 (`StageResult`, `writtenStaging`, `unwrittenOf`). **Apply to:** the guarded union and each sink mapping (`Shed`/`Failed`/`Ok` onto `Skipped`/`WriteFailed`/`Written`, `StageShed`/`StageFailed`/`Staged`, `CommitShed`/`CommitFailed`/`Committed`).

### Exact-count budget, both directions, AGENTS.md table in the same commit
**Source:** `UNTRUSTED_DECODE_BUDGET` (check-house-style.mjs) and AGENTS.md §7a table. **Apply to:** `[guarded-store-call]` and the new `NOT_CALLABLE_PIN_BUDGET` row.

### Scripted doubles and metrics isolation in audit tests
**Source:** `AuditPortReply` via `AuditTrailPortTest({ write })` / `AuditStagingPortTest`, `isolatedMetrics`, `collectingTracer` (all from `@qadi/testing` or the audit src). **Apply to:** all new audit tests; never hand-build a port layer.

### Time in tests
`TestClock.adjust(...)` with `Effect.timeoutOption` as the observer (AuditSinkDeadline.test.ts head). No `Date.now`, no real sleeps.

## No Analog Found

| File | Role | Reason |
|---|---|---|
| Generic `Data.TaggedEnum.WithGenerics` result type | type | No generic tagged enum exists in `packages/audit/src`; the non-generic `StageResult` is the nearest. Confirm the API in `node_modules/effect` (4.1.2) or fall back to three generic `Data.TaggedClass`es (CONTEXT discretion). |
| OA-1 span-attribute reader (`probe` from `qadi.audit.probe`, `generation` from the transitions total) | test adapter | New; `collectingTracer` use at `AuditDecisionSinkLive.test.ts` ~1176 is the nearest reader. |

## Metadata

**Analog search scope:** `packages/audit/{src,test}`, `scripts/check-house-style.mjs`, `spec/decisions`, `spec/README.md`, `spec/invariants.md`, `spec/traceability.md`, `.changeset`, `packages/devtools/test/model/Diagnostics.tst.ts`.
**Files scanned:** ~25. **Pattern extraction date:** 2026-12-01
Not read in full: `CircuitBreakerTable.test.ts` and `CircuitBreaker.test.ts` (the OA-1 adapter lines were taken from CONTEXT, so re-read them at planning), and the `audit-row-record-scan.mjs` scanner.
