# Phase 105: The audit circuit breaker never abandons a live probe - Pattern Map

**Mapped:** 2026-11-28
**Files analyzed:** 3 source, 6 test, 6 spec, 1 changeset, 4 evidence (all confirmed tracked)
**Analogs found:** all have one; no file lacks an analog

## File Classification

| File | Role | Data Flow | Closest Analog | Match |
|------|------|-----------|----------------|-------|
| `packages/audit/src/CircuitBreaker.ts` (modify) | state machine | transform (pure `step`) + Ref | itself | exact |
| `packages/audit/src/AuditDecisionSinkLive.ts` (modify) | layer/service | request-response | itself (`bounded`, `:~140-160` region) | exact |
| `packages/audit/src/SinkOptionChecks.ts` (modify, optional) | utility | transform | `checkResetTimeoutMs` | exact |
| `packages/audit/test/CircuitBreakerTransition.test.ts` | test | pure | O4/O5 rows `:65-79` | exact |
| `packages/audit/test/CircuitBreakerTable.test.ts` | test | wired Ref | R2 `:~318-342` | exact |
| `packages/audit/test/CircuitBreaker.test.ts` | test | wired Ref | `:123-140`, `:425-445` | exact |
| `packages/audit/test/CircuitBreakerOptions.test.ts` | test | refusal | `:116-200` | exact |
| `packages/audit/test/AuditSinkDeadline.test.ts` | test | TestClock sink | `:121-140`, `:238-265` | exact |
| `spec/decisions/158-...md`, `spec/invariants.md`, `spec/behaviors/33-audit-pipeline.md`, `spec/README.md`, `spec/traceability.md` | spec | doc | ADR-QD-126 `## Amendment` `:117` | exact |
| `.changeset/audit-<name>.md` | changeset | doc | `.changeset/audit-options-refused-when-built.md` (patch ones: `audit-entry-decoded-once.md`, `audit-named-barrel.md`) | exact |
| `105-RED-EVIDENCE.md`, `105-mutation.mjs`, `105-red-window.mjs`, `105-CLOSE.md` | evidence | script/doc | `104-*` same names in `.planning/phases/QD-104-.../` | exact |
| `apps/website/src/content/docs/docs/packages/audit/capabilities.md` | docs | doc | itself | see Website |

All source/test paths are git-tracked (`git ls-files` non-empty). The website is `apps/website/`, not `website/`.

## Pattern Assignments

### `packages/audit/src/CircuitBreaker.ts` (505 lines)

Imports (`:~50-60`): `import type * as Duration from "effect/Duration";` is TYPE-ONLY today (line ~52). A value use of `Duration.toMillis`/`isFinite` in this file needs it changed to `import * as Duration`. If the bound is resolved in `SinkOptionChecks.ts` (which already `import * as Duration`), this file can stay type-only.

Module header `:1-48` to rewrite: line 4 area (probe protocol), `:36-47` ("`open -> half-open` after `resetTimeoutMs`... `status`'s own age-out check is the last fallback"). The `withPermit` doc is at `:~140-160` (in `interface CircuitBreaker`, the `withPermit` member `:148`); `status` doc `:108-125` says "once `resetTimeoutMs` has elapsed".

`CircuitBreakerOptions` `:64-84`: add required field after `resetTimeoutMs`:
```ts
  readonly resetTimeoutMs: Duration.Input;   // :83, currently last member
```
Doc style: `Duration.Input` fields carry a paragraph of validation text; keep one-line summary first.

`Rules` `:190-193` (add `readonly probeBoundMillis: number;`):
```ts
export interface Rules {
  readonly failureThreshold: number;
  readonly resetTimeoutMillis: number;
}
```

`observeState` `:220-231` (the only rule reading the bound; hoisted `Match.type`, arms are `(now, rules) => Move`):
```ts
    HalfOpen: (halfOpen): Arm => (now, rules) =>
      now - halfOpen.halfOpenAt < rules.resetTimeoutMillis ? halfOpen : "Open",
```
New: limit = `rules.resetTimeoutMillis + (halfOpen.probeClaimed ? rules.probeBoundMillis : 0)`. Comparison stays strict `<` to keep (O4 at 1099 keeps, O5 at 1100 reopens with reset 100).

`claimState` `:259-272` is `(state) => Move` and `decide`'s Claim arm is `(state) => claimState(state)` at `:287` (no `now`/`rules`). To apply the unclaimed age-out first, `claimState` must become `(state) => Arm`-shaped like `observeState`, and `decide`'s `Claim` arm becomes `(state, now, rules) => claimState(state)(now, rules)` (mirror `Observe`'s arm `:283`, and `failureState`'s curried `(rules) => Move` shape `:246`). Claim on an aged-out unclaimed window returns `"Open"` (that is `observeState(...)`'s result; simplest: in Claim, `const seen = observeState(halfOpen)(now, rules); return seen === halfOpen ? claim : seen`). Preserves `halfOpenAt` (existing literal at `:265-269`).

`ENTER` `:213-221` (closed `Record`, unchanged; `StateHalfOpen` shape unchanged: `generation`, `halfOpenAt`, `probeClaimed`).

`step` `:313-325` unchanged (stale check `:316-318`, `move` string => `ENTER[move](gen+1, now)`).

`makeCircuitBreaker` `:391-410` resolution site:
```ts
  const failureThreshold = yield* checkFailureThreshold(options.failureThreshold);
  const resetTimeoutMillis = yield* checkResetTimeoutMs(options.resetTimeoutMs);   // :399
  const ref = yield* Ref.make<State>(...);
  const transition = step({ failureThreshold, resetTimeoutMillis });                // :403
```
Add the bound resolution right after `:399` and pass `probeBoundMillis` into `step({...})`. Infinity fallback (D-06): `Duration.isFinite(probeBound) ? Math.min(Math.ceil(Duration.toMillis(probeBound)), Number.MAX_SAFE_INTEGER) : resetTimeoutMillis`. Beware `rules.resetTimeoutMillis + probeBoundMillis` may exceed safe-integer only theoretically; cap handles bound alone.

`withPermit` `:487-502`: `acquireUseRelease(admit, ..., release only when probe && failure exit)`; `admit` `:~455-485` observes (`status`) then claims in two `Ref.modify`s, then re-reads on lost claim (the code at `:470-480`: `claimed !== undefined`, `probe`, `if (!probe && resolved !== "Closed") return new Refused()`). Lost claim after the new Claim age-out must reach this `Refused` path (D-01).

### `packages/audit/src/AuditDecisionSinkLive.ts` (259 lines)

Defaults `:107-109`:
```ts
const DEFAULT_FAILURE_THRESHOLD = 5;
const DEFAULT_RESET_TIMEOUT_MS: Duration.Input = Duration.millis(30_000);
const DEFAULT_STORE_CALL_TIMEOUT: Duration.Input = Duration.seconds(5);
```
Current order inside `Effect.gen` `:~153-175`: `trailPort` -> `stagingPort = Option.getOrUndefined(yield* Effect.serviceOption(AuditStagingPort))` -> `makeCircuitBreaker({failureThreshold, resetTimeoutMs})` (refuses failureThreshold, then resetTimeoutMs) -> `emitOptions`/`emit` -> `const storeCallTimeout = yield* checkStoreCallTimeout(...)` -> `bounded`. The bound needs `storeCallTimeout` and `stagingPort`, so `checkStoreCallTimeout` must move above `makeCircuitBreaker`. Effect on refusal order: an input with several invalid options now reports `storeCallTimeout` first instead of last. Tests: every refusal row in `CircuitBreakerOptions.test.ts:175-205` and `AuditSinkDeadline.test.ts:294-305` sets exactly ONE invalid option (`refusedBySink({ failureThreshold: 0 }, ...)`, `{ storeCallTimeout: 0 }` ...), so none pins order. Add no multi-invalid row unless wanting to pin it.

Bound next to `bounded`: calls = `stagingPort === undefined ? 1 : 2` (stage is awaited in `stageEntry` `:198-211` before `admitted.attempt(write)` `:231`; commit `:206` runs after `attempt` settles, excluded). `Duration.times(storeCallTimeout, calls)` (data-first and data-last overloads exist at `Duration.ts:1890`); `Duration.infinity` times n returns infinity (documented: "Infinite durations return positive infinity"). Pass `probeBound` in the `makeCircuitBreaker({...})` literal.

Note: the probe claim is held from `admit` (inside `withPermit`) through `stageEntry` and the write, because `attemptWrite` runs inside `use`; staging is not inside `attempt` but is inside the claim, which is why stage counts toward the bound.

### `packages/audit/src/SinkOptionChecks.ts` (68 lines, optional home)

Pattern to copy (`:35-49`, `checkResetTimeoutMs`): `Duration.fromInput` -> `Option.filter(Duration.isFinite ...)` -> `Option.map(Duration.toMillis)` -> `Option.filter(Number.isSafeInteger)`, failing with `new InvalidAuditSinkOption({ option, received })`. A probe-bound resolver does NOT fail (the sink only passes checked products), so a plain pure function is the lighter fit; if put here it must not invent a refusal option name (`InvalidAuditSinkOption.option` is a closed set; check `InvalidAuditSinkOption.ts` before adding). Simplest: inline in `makeCircuitBreaker` beside `:399` (CONTEXT allows). `checkStoreCallTimeout` `:62-68` returns `Duration.Duration` (infinity allowed, `Duration.isPositive` only).

### Tests

`CircuitBreakerTransition.test.ts`: `:25-26` `const RULES = { failureThreshold: 3, resetTimeoutMillis: 100 }; const at = step(RULES);` (add `probeBoundMillis`; use `0` for existing rows). Second literal at `:192-193`: `step({ failureThreshold, resetTimeoutMillis })` in the seeded property (fast-check args; add `probeBoundMillis` to the generator or fix it to 0). Total `step(` calls: 2. O4 `:65-70` / O5 `:72-79` (claimed `StateHalfOpen({generation:4,halfOpenAt:1000,probeClaimed:true})`, now 1099 keeps, 1100 reopens to `StateOpen({generation:5, openedAt:1100})`, announced "Open"). New RED rows copy this shape with a second `step({...RULES, probeBoundMillis: N})`. No clock needed.

`CircuitBreakerTable.test.ts`: `makeCircuitBreaker(` x16, all `OPTIONS` (const at `:26`, `{ failureThreshold: 3, resetTimeoutMs: 10_000 }`): lines 90,101,113,127,143,161,181,196,210,231,243,256,274,286,301,322. Fixing `OPTIONS` once (add `probeBound: Duration.zero`) covers all. R2 `:318-342` is the wired age-out row (`isolatedMetrics`, `holdPermit`, `peek`, `announced`, `TestClock.adjust("10 seconds")`; A claimed at gen 2 ages out at +10 s with zero bound).

`CircuitBreaker.test.ts`: `makeCircuitBreaker(` x28. 22 via `OPTIONS` (const `:15`): 62,70,77,89,97,105,115,125,145,169,190,217,251,270,278,296,313,326,333,343,405,428,454,481 (that is 24; recount at edit time with grep). Four with literals: `:375` and `:502` `{ failureThreshold: 25, resetTimeoutMs: 10_000 }`, `:469` `{ failureThreshold: 2, resetTimeoutMs: 10_000 }`, `:634` `{ failureThreshold, resetTimeoutMs }` (a property test; may pass user generated values). Each literal needs `probeBound: Duration.zero`; check `Duration` import exists in the file. Pinned timing rows: `:123-135` (reopen restarts window), `:137-170` "a claimed probe that never settles still ages out" (its comment says age-out at `resetTimeoutMs`; unchanged with zero bound, comment may need a note), `:425-445` (releasing an older window; two `TestClock.adjust("10 seconds")`).

`CircuitBreakerOptions.test.ts`: `OPTIONS` const `:29` (`{failureThreshold: 3, resetTimeoutMs: 10_000}`), `makeCircuitBreaker(` x2 (`:51`, `:71`) both through `options: CircuitBreakerOptions` params, so the type forces `probeBound` in every spread: `{ ...OPTIONS, failureThreshold: 0 }` at `:129`, `:146` etc. Fix `OPTIONS` only. Sink-level refusal rows `:175-205` use `refusedBySink` (no breaker options, unaffected).

`AuditSinkDeadline.test.ts` (no direct `makeCircuitBreaker`): helpers `trailBy`/`sinkOver` `:59-73` (`AuditTrailPortTest({ write: script })`), `stagingWith` `:145`. Port doubles: `AuditTrailPortTest`, `AuditStagingPortTest`, `AuditPortReply.Latch/Never` (imports `:36-41`). Probe-under-clock rows to copy: `:121-140` ("a hung half-open probe settles and reopens", `TestClock.adjust("30 seconds")` past `resetTimeoutMs` so next record is the probe, then `PAST_DEADLINE`) and `:238-265` (interrupting a probe releases the claim). Infinity opt-out row `:279-292` (`storeCallTimeout: Duration.infinity`) is the home for the sink-level `2 x reset` row. For D-07's 3 s stage / 3 s write reply, check whether `AuditPortReply` has a delayed reply constructor (`grep -n "static\|export" packages/audit/src/AuditPortReply.ts`); `Latch` + `TestClock.adjust` is the fallback. `AuditDecisionSinkLive.test.ts` has no breaker-option literal and no `storeCallTimeout` reference; no edit required beyond optional rows.

### Spec

ADR-QD-158 `spec/decisions/158-the-breakers-rules-are-one-transition-function.md`: Rev 1.4 (2026-11-15), Document Control `Change History` cell is `<br>`-joined newest first. Sections: Context `:17`, Decision `:44`, Alternatives considered `:72`, Consequences `:89`, Related `:103`. Amendment analog: `spec/decisions/126-an-audit-store-call-has-a-deadline.md:117` heading `## Amendment (2026-11-15, ADR-QD-158, CCR-QD-436)` with a bold lead sentence; add the Decision item in 158 itself (D-11 says a dated revision adding a Decision item) and note rejected alternatives under "Alternatives considered". Bump with `node scripts/spec-revise.mjs <file> "<what changed> (CCR-QD-<C>)"` (usage `spec-revise.mjs <spec-doc.md> "<what changed>" [--date YYYY-MM-DD]`; `--check` verifies). Reserve ids with `node scripts/next-id.mjs CCR` (kinds CCR|INV|BEH|ADR; writes a shared reservation before printing).

INV-QD-052 `spec/invariants.md:2473` (**Source** paragraph mentions probe claim and release; restate in place with dated note). BEH-QD-251 `spec/behaviors/33-audit-pipeline.md:279`, REQUIREMENT about half-open claim at `:~296-300`: "so the next half-open window opens resetTimeoutMs after the probe ends" (keep where true; add the claimed-window REQUIREMENT). BEH-QD-379 is the store-call deadline behaviour (infinity opt-out; add the fallback there or in 251).

CCR table in `spec/README.md`: rows ascending, newest LAST (`| CCR-QD-497 | 2026-11-28 | ...` at `:426`), shape `| CCR-QD-NNN | date | **bold subject** / spec/<file> Rev x.y — what changed (ADR/BEH ids) |`. The README row also records README's own Rev. `spec/traceability.md:525` is the ADR-QD-158 row; rows `:923-927,953-955` map the audit test files to ids (update the Description of a file only if a new id is cited). Worked examples: phase 104 `104-03-PLAN.md:178,215` and `104-07-PLAN.md` (verify with `pnpm spec:verify:strict < /dev/null && node scripts/spec-revise.mjs --check < /dev/null`).

### Changeset

Analog `.changeset/audit-options-refused-when-built.md` (front matter `---\n"@qadi/audit": minor\n---`; prose in bold-lead paragraphs, no planning ids). Use `patch`. Other patch analogs: `audit-entry-decoded-once.md`, `audit-named-barrel.md`.

### Evidence files (phase 104 dir `.planning/phases/QD-104-children-see-rechecking-while-a-subject-change-is-pending/`)

- `104-RED-EVIDENCE.md`: header `phase_base: <sha>`, statement that `git diff "$PHASE_BASE" -- packages` is empty before and after, command with `< /dev/null`, result table per file.
- `104-mutation.mjs`: header comment gives invocation `pnpm exec stryker run stryker.react.mjs --ignorePatterns .claude --mutate <file> < /dev/null`; `REPORT = "reports/mutation-react/mutation.json"`, `FILE`/`GROUPS`; commands `record base|close`, `compare`, `fresh`. Adapt: `stryker.audit.mjs`, report `reports/mutation-audit/mutation.json` (from `stryker.audit.mjs` jsonReporter), `files` = `packages/audit/src/CircuitBreaker.ts`, `AuditDecisionSinkLive.ts` (+ `SinkOptionChecks.ts` if touched), prefix `105-mutation:`. `.claude` symlink flag is needed in this worktree. Records `104-mutation-base.json`/`-close.json`.
- `104-red-window.mjs`: runs vitest over paths and passes only when every failing test sits in an open RED describe (`WINDOW` closed by plan SUMMARY existence). Needed because RED rows are written before the fix; copy only if the planner stages RED and GREEN in separate plans.
- `104-CLOSE.md`: scans under `LC_ALL=C` of added lines in `packages/*/src`, head at scan, commit counts.

## Shared Patterns

**House rules to apply in every src edit** (AGENTS.md): `import * as X from "effect/X"`, relative imports with `.ts`, no `as`/`!`/`any`, hoisted `Match.type` + `tagsExhaustive` (no `switch`; `SWITCH_BUDGET` lists none for CircuitBreaker.ts), no `Date.now`, no new `Effect.fnUntraced`. Docs: one-line summary then the why. `Record` in `CircuitBreaker.ts` is both `effect/Record` import and used as a type for `ENTER`; keep as is. No new budget row should be needed (no `let`, no decode tokens, no `any`).

**Option resolution**: decode once in `makeCircuitBreaker` (`:396-399` comment), never in `step`.

**Test doubles**: use `AuditTrailPortTest`/`AuditStagingPortTest`/`AuditPortReply` (`AUDIT_HAND_LAYER_BUDGET` empty); no hand-built `Layer.succeed(AuditTrailPort, ...)`.

## Duration helpers (installed `node_modules/effect/src/Duration.ts`)

| Helper | Line | Note |
|--------|------|------|
| `isFinite(self: Duration): boolean` | 516 | |
| `zero: Duration` | 679 | `make(0)` |
| `infinity: Duration` | 696 | `make(Infinity)` |
| `toMillis(self: Input): number` | 891 | `onInfinity: () => Infinity` (so `Duration.toMillis(Duration.infinity) === Infinity`: yes); `onNanos` converts via `nanosToUnit`, may be fractional, hence `Math.ceil` |
| `times` | 1890 | dual: `(times: number) => (self) => Duration` and data-first; infinite duration times positive n stays infinity |

## Website

`apps/website/src/content/docs/docs/packages/audit/capabilities.md:63` ("**Circuit breaker** ..." paragraph, `:63-70`, continues over the half-open flow) and `:82` (store-call deadline). Grep for `half-open|resetTimeoutMs` finds only options text at `:17`, `:22`, `:82` and `reference/upgrading.md:746` (historic). Line 63-70 paragraph was read only to line 66: the planner must read `capabilities.md:63-80` to see if it states the half-open age-out (grep for "half-open"/"half open" returned no hit in that file, so most likely it does NOT state it; D-12 then adds nothing).

## No Analog Found

None.

## Metadata

**Search scope:** `packages/audit/{src,test}`, `spec/`, `scripts/`, `.changeset/`, `.planning/phases/QD-104*`, `apps/website`.
**Pattern extraction date:** 2026-11-28
