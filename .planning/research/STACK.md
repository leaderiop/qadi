# Stack Research: v1.12 Arch Wave 17 (Phases 92-99, ARCH-139..146)

**Domain:** internal architecture deepening of an Effect v4 authorization monorepo (devtools model, `@qadi/react` hydration/gates/signals, `@qadi/audit` admission, `@qadi/core` port reads and leaf verdicts)
**Researched:** 2026-11-27
**Confidence:** HIGH. Versions were read from `node_modules` / `pnpm-workspace.yaml`. Behavioural claims were read in installed source (`node_modules/effect/src/...`) or reproduced with throwaway madge probes under the session scratchpad (`.../scratchpad/madgetest`, `madgetest2`). Base: `arch-wave-17` off `main` at `866622ef`. No repo source was changed; `scripts/next-id.mjs` was not run.

**Bottom line:** No new dependency, no version bump, no new tool. Every phase is a move/fold inside the installed toolchain. The traps below are all *gate-shaped*: a move that is correct in types but fails `pnpm circular`, a budget table, a Stryker scope, or a benchmark gate.

## Installed toolchain (read from the tree)

| Tool | Installed | Source of the number | Phase relevance |
|------|-----------|----------------------|-----------------|
| effect | 4.1.2 | `node_modules/effect/package.json`; catalog `latest`, lockfile pins | 93 (Metric), 98 (`Effect.fn`/`withSpan`), 92 (`Data.taggedEnum` `$match`/`$is`) |
| @effect/vitest | 4.1.2 | catalog `latest` | 93, 98 tests |
| @effect/atom-react | catalog `latest` | `pnpm-workspace.yaml` | 96, 99 (React side stays below atom set) |
| react / react-dom | 19.3.1 | catalog pin | 96, 99 |
| typescript | 7.0.2 (`tsc --version` = `7.0.2+effect-tsgo.0.67.5`) | `pnpm typecheck` compiler | all |
| typescript (tstyche only) | **6.0.3** | `tstyche.json` `"target": "6.0.3"`, present at `.pnpm/typescript@6.0.3` | 93, 96, 97 type pins |
| tstyche | 7.2.5 | root devDependency | type pins (`*.tst.ts`) |
| vitest / @vitest/coverage-v8 | 5.1.0 (pinned) | catalog | all; `vitest bench` for 98 |
| @stryker-mutator/core, vitest-runner | 10.1.1 (pinned) | root devDependencies | XC-05 comparisons |
| madge | 8.0.0 | root devDependency; **no `.madgerc`, no `madge` key in package.json** | 92, 94, 96, 97, 99 |
| happy-dom | ^21.0.4 | catalog | react/devtools tests |
| oxlint | ^1.92.0 | root | `no-explicit-any` error only; no import-cycle rule |

## The gates every phase passes through (what `pnpm check:pr` runs, in order)

`typecheck` -> `lint` (oxlint + `scripts/check-house-style.mjs`) -> `circular` -> `test:tstyche` -> `coverage` -> `test:bdd` -> `spec:examples` -> `spec:verify:strict` -> `spec:gates` -> `spec:claims` -> `spec:api` -> `spec:package` -> `example` -> (mutation skipped on `check:pr`) -> `spec:website-examples` -> `website` -> `spec:publish` -> `bench:self-test` -> `surface:self-test`.

Facts that change planning:

- **Mutation does not run in `check:pr`.** It runs on release PRs and manually. XC-05 (per-file Stryker score must not drop) is therefore a *manual procedure per phase*: run the covering config at the phase base, store `reports/mutation*/mutation.json` as `NN-mutation-base.json`, rerun at phase close, compare per file. The `reports/` directories in the working tree are stale artifacts (the react report there holds one file); never use them as a base.
- **`pnpm circular` is `madge --circular --extensions ts,tsx packages/*/src`.** 246 files, ~1.3 s, 68 warnings (unresolved bare specifiers such as `effect/*` and `@qadi/*` are skipped, so it only sees *intra-package* edges). Tests are not scanned.
- **Coverage thresholds** (root `vitest.config.ts`): `packages/core/src/**` 95, `packages/devtools/src/model/**` 95, every other package 90 (lines/functions/branches/statements). A phase that moves code and deletes the tests that covered it fails here, not in review.
- Run vitest from the repo root with `--project <name>`. Project names: `core`, `react`, `devtools`, `audit`, `http`, `promise`, `testing`, `predicate-sql`, `predicate-prisma`.

## Which Stryker config covers each touched file (verified from the `mutate` globs)

| Config (`pnpm exec stryker run <file>`) | Report | `mutate` scope | Phases whose files it covers |
|---|---|---|---|
| `stryker.config.mjs` | `reports/mutation/mutation.json` | `packages/core/src/**/*.ts` (minus `index.ts`) | 97 (`LeafNeeds.ts`, `SignatureHistory.ts`, `SignatureMatch.ts`, `DecisionHistory.ts`), 98 (`PortAccess.ts`, `Walk.ts`, `RelationshipResolver.ts`, `CustomPredicate.ts`, port descriptions) |
| `stryker.devtools.mjs` | `reports/mutation-devtools/mutation.json` | `packages/devtools/src/model/**/*.ts` **only** | 92 (`Gates.ts`, `GatesFeed.ts`, `DockModel.ts`), 95 (`ConfigurePrologue.ts`, `TimelineFeed.ts`, `DiagnosticsFeed.ts`, `GatesFeed.ts`), 97 (`Remedies.ts`), 99 (`DiagnosticsFeed.ts`, `TimelineFeed.ts`) |
| `stryker.audit.mjs` | `reports/mutation-audit/mutation.json` | `packages/audit/src/**/*.ts` (minus `index.ts`) | 94 (every file it touches) |
| `stryker.react.mjs` | `reports/mutation-react/mutation.json` | **six named files only**: `DecisionOutcome.ts`, `QuestionBook.ts`, `HydrationEvent.ts`, `SweepScheduler.ts`, `RegistryLease.ts`, `RegistryOwner.ts` | 93 and 99 touch `HydrationEvent.ts` only |

Not covered by any mutation config (no XC-05 baseline can exist for them): `packages/react/src/HydrationEngine.ts`, `GateWriter.ts`, `useGate.ts`, `DeveloperSignals.ts`, `SeededQuestion.ts`, `QadiAtoms.ts`, `packages/devtools/src/react/StoppedBox.tsx`, `QuestionsPanel.tsx`, `useSimulationSession.ts`, and every `packages/react/src` file *created* by this wave. If Phase 93 makes the two planners the asserted test surface, planner logic in `HydrationEngine.ts` is the decision logic ("which entry is trusted") that the react config's own header says belongs in scope; adding `HydrationEngine.ts` to `stryker.react.mjs` is a **plan-time decision** (it costs run time and lowers the score floor on a 777-line file), not something to do silently. Phase 96's gate-kind facts are rendering metadata, not decisions: leave them out and say so.

Mutation mechanics that bite moves: `ignoreStatic: true` skips module-scope mutants (a module-local `new WeakSet()` or a `Record` table is not scored, so its *behaviour* must be pinned by a test that runs it); `coverageAnalysis: "perTest"` means a mutant is only run against tests that executed its line, so a moved function whose old tests were retargeted to a new import path but never *executes* it keeps no killers; `tsconfigFile: "tsconfig.stryker-disabled.json"` is deliberately absent (TS 7 removed `parseConfigFileTextToJson`), so Stryker runs no type check and a type-only change is invisible to it.

## Phase-by-phase API facts and traps

### Phase 92 (devtools): the gates join reads the feed's closed unions

- `Data.taggedEnum` in 4.1.2 provides `$is(tag)` and `$match` (`node_modules/effect/src/Data.ts` ~362-410) and the file already uses `Match.type<X>().pipe(Match.tagsExhaustive(...))` (`DockModel.ts` `registryInput`/`askedInput`). Joining two unions (registry x asked) is two nested exhaustive matches or `$match` inside `$match`; do not flatten back to optional fields.
- **TRAP (madge, concrete):** `GatesFeed.ts` imports types *from* `Gates.ts` (`AskedQuestionLike`, `GateInstanceLike`, `GateRegistryLike`), and `GatesSnapshot`/`RegistryRead`/`AskedRead` are declared in `GatesFeed.ts`. Making `joinQuestions` (in `Gates.ts`) take a `GatesSnapshot` adds `Gates.ts -> GatesFeed.ts`, a cycle, **even as `import type`**. Probed: madge 8.0.0 reports a cycle for `import type { B }`, for inline `import { type D }`, and for `export type { B } from "./b.ts"`. Resolution is structural: put the join in a module that imports both, or move the three union declarations into `Gates.ts` (feed imports them). Decide before writing; `pnpm circular` runs in ~1.3 s, run it after each move.
- `makeDerivedStore`'s key (`JoinKey`) must stay an object with **no optional fields** (compiler refusal documented in `ExternalStore.ts`), compared per field by `sameFields` (`Object.entries`, `===`). `exactOptionalPropertyTypes` is on (`tsconfig.base.json`), so `{ gates?: X | undefined }` and `{ gates?: X }` are different types; the closed-union rewrite removes the question instead of answering it. The feed must keep handing out the **same `GatesSnapshot` reference** when nothing changed, or the derived store recomputes.
- The devtools barrel (`packages/devtools/src/index.ts` lines 51-53) is a *named* barrel (AGENTS.md section 9): `RegistryRead`/`AskedRead` are value+type exports from `./model/GatesFeed.ts`. Moving their declaration changes group order and module path in the barrel and the `named-barrel` rule refuses out-of-order groups. `spec/overview.md` row Source cells must follow (gate 13 is presence-only, it will not notice a wrong Source cell).
- Tests: 19 `joinQuestions(...)` calls in `Gates.test.ts`, plus `Lens.adapter.test.tsx`, `Lens.questions.characterisation.test.tsx`. Devtools model coverage floor is 95.

### Phase 93 (react): hydration is tested through its plan

- **What the planners really return** (read from source, differs from the context sketch): `planDehydration` returns `{ payload, events }`; `planHydration` returns `HydrationPlan { initialValues, events }`. Both are module-private `const`s in `HydrationEngine.ts` (lines ~437, ~603). Both are typed `ReadonlyArray<HydrationEvent>` (the full union).
- **Metric registry (the reference-memory fact, re-verified in installed source):** `HydrationEvent.ts` writes with `metric.updateUnsafe(x, registry)` where `registry = Context.empty()`. `Metric.hook` looks the registry up per call (`Context.get(context, MetricRegistry)`, `Metric.ts` ~1715), and `MetricRegistry` is a `Context.Reference` whose default `Map` is cached and shared by every context that does not override it. Consequences for the one counter-side conformance test:
  - It must read the **default** registry: `metric.valueUnsafe(Context.empty())` as `HydrationEvent.test.ts` does today (`const registry = Context.empty()`), or `Metric.value` on a fiber that has *not* been given a fresh `MetricRegistry`.
  - **Do not** wrap it in `Effect.provideService(Metric.MetricRegistry, new Map())`: an off-fiber write still lands in the default registry, the isolated read sees zero, and the test fails (or, worse, a `toEqual({})` delta passes vacuously).
  - Read **deltas**, never absolutes. Vitest isolates module graphs per file, so deltas are safe across files and unsafe across `it.concurrent` within a file.
  - Re-declaring a metric in a test is forbidden twice over (registry key is `type:id:description`, so it reads zero forever; `[metric-declaration]` in `check-house-style.mjs`). Read through the `@qadi/core` exports (`hydrationDroppedTotal`, ...). `METRIC_ID_LITERAL_BUDGET` rows for these tests are in `packages/core/test/HydrationMetrics.test.ts` (5), not in the react hydration files; deleting delta reads there does not move a budget.
- Pure planners need no Effect runtime. Assert events as values with `HydrationEvent.$is(...)`/`$match` for narrowing; no `as`. `Data.taggedEnum` values compare structurally under `toEqual`/`toStrictEqual` (no `addEqualityTesters` call is needed in this repo's existing `HydrationEvent.test.ts`).
- **TRAP (public name):** `dehydrateDecisions` is public (`index.ts` line 31, `spec/overview.md`, `test/surface.test.ts` value list, `Hydration.tst.ts`, `DeveloperSignals.tst.ts`). The duplicate to remove is the **internal** `dehydrateWith` (used by three test files: `HydrationEngine.test.ts`, `HydrationSeedFields.test.ts`, `HydrationDropEvents.test.ts`, plus a CHANGELOG mention). Deleting the public name is a breaking change with a surface test, overview and changeset to match. The string `"dehydrateDecisions"` in `reporterFor(SIGNALS.DehydrationDropped, "dehydrateDecisions", ...)` is a table key in `DeveloperSignals.ts`, not a function reference; renaming the function does not require touching it.
- Per-side event sets with a **required** hook: `HydrationHooks` (currently three optional members, `HydrationEvent.ts` ~148) is the type to split. A wrong-side event must fail `tsc`; pin that with a `.tst.ts` positive pin on the narrowed union plus `not.toBeAssignableTo` (not a callable pin, so it adds no `NOT_CALLABLE_PIN_BUDGET` row). tstyche compiles with **TS 6.0.3**, while `pnpm typecheck` uses TS 7.0.2: a pin that passes under `tsc` can differ in tstyche, run `pnpm test:tstyche` rather than trusting typecheck.
- `features/features/hydration-counts/*.steps.test.ts` imports only the public barrel, so the planners (package-private) are unreachable from BDD, which is what the "one conformance test keeps the counter side" requires: the BDD and `HydrationEvent.test.ts` keep the counters.
- `packages/react/package.json` `exports` is `.` only (closed map, ADR-QD-099). Exporting the planners from `HydrationEngine.ts` for test use does not publish them as long as `index.ts` does not name them; gate 13 reads the barrel, `spec:package` reads the packed `exports`. Do not add a subpath.
- Stryker: `HydrationEvent.ts` is in `stryker.react.mjs`; `HydrationEngine.ts` is not (see the scope section). The remaining killers for `HydrationEvent.ts`'s `drop`/`project` arms are `HydrationEvent.test.ts`; keep that file intact.

### Phase 94 (audit): fold the cycle-dodge files

- **madge counts type-only edges** (probed, madge 8.0.0, `--extensions ts,tsx`): `import type { X }`, `import { type X }` and `export type { X } from` each close a cycle. This is the very reason `CodecMade.ts`, `UnwrittenRow.ts` and `SignatureMatch.ts` exist (their headers say so). A fold is proven only by `pnpm circular`, not by reading imports.
- Current edges (read): `AuditEntry.ts` imports only `CodecMade.ts` from audit; `HostBatch.ts` imports `AuditEntry` (type) and `CodecMade`; `ArchiveFacts.ts` imports `AuditEntry` (type), `CodecMade` (type), `HostBatch`; `Retention.ts` imports `CodecMade` (type, `RowsRefusalCases`), `HostBatch`; `AuditWriteOutcome.ts` imports `UnwrittenRow.ts` and `AuditEntry` (type); `UnwrittenRow.ts` imports only `effect/Match`; `AuditWriteReport.ts` imports `AuditWriteOutcome` and `UnwrittenRow`.
- **TRAP (missed consumer):** `RowsRefusalCases` is also imported by `Retention.ts` and `test/HostBatch.tst.ts` (4 uses), not only by `HostBatch.ts`/`ArchiveFacts.ts`. Moving it beside `HostBatch.ts`'s builder keeps `Retention -> HostBatch` and `ArchiveFacts -> HostBatch`, both already present, so it stays acyclic; the `.tst.ts` import path must be edited.
- A module-local mark in `AuditEntry.ts` still needs one **exported guard** for `HostBatch.ts` (a type predicate, `entry is AuditEntry`, which removes the `isCodecMadeRow` second guard). `HostBatch -> AuditEntry` already exists, so no new edge. The exported name is package-private as long as `audit/src/index.ts` (named barrel, lines 31-32) does not list it; no overview row.
- `WeakSet` is module-local per loaded copy of the module (documented in `CodecMade.ts`); folding it into `AuditEntry.ts` keeps exactly that property and adds nothing to `MODULE_STATE_BUDGET` (it counts `let`/`var` only, never a `const` container).
- `UnwrittenRow.ts` -> `AuditWriteOutcome.ts` over the real union: `AuditWriteOutcome.ts` already imports `unwrittenRow` today, so after the move `AuditWriteReport.ts` simply imports one module instead of two. `UnwrittenRow.test.ts` and `UnwrittenRow.tst.ts` import `../src/UnwrittenRow.ts` and need retargeting; `UnwrittenRow.tst.ts` uses `not.toBeAssignableTo` (not a callable pin, no budget row). `AuditWriteOutcome.tst.ts` already has a budget row of 3 callable pins; do not move those pins without moving the row (`NOT_CALLABLE_PIN_BUDGET` + AGENTS.md section 6 table together).
- Stryker `stryker.audit.mjs` covers all of `audit/src` and `ignoreStatic` skips the module-scope `WeakSet`/tables: the mark's behaviour (a row not made by the codec is refused as `ArchiveInputInvalid`) must stay pinned by tests that run it. No test imports `markCodecMade`/`isCodecMade` directly today (grep), so they are all indirect through `encodeAuditEntry`/`decodeAuditEntry` and `admitRows`.
- Audit coverage floor is 90.

### Phase 95 (devtools): the configure prologue owns the held input

- `ConfigurePrologue.ts` today is 49 lines: `makeConfigure(rule, steps)` runs `closed -> complete -> held -> same -> hold -> steps`. The three feeds supply `held`/`hold`/`closed` closures. The order is a contract (ADR-QD-192): the held value is written **before** the steps run, so a configure nested in a step (a listener that configures again) decides against the new input. Moving `held` inside the prologue must keep that, and the feeds still need to *read* the held input outside `configure` (`DiagnosticsFeed.restart`, `GatesFeed.cadence`/`readAsked` read `held`), so the prologue must expose a reader, not hide the state.
- `sameFields` (`ExternalStore.ts` ~153) is `Object.entries` per-field `===`, key-count sensitive (an extra key on one side is a change; inherited/non-enumerable/symbol keys are ignored). It is generic over `K extends object`, so it fits both two-field snapshots (`{ status, reading }`, `{ registry, asked }`). `sameFieldsOrAbsent` already covers the diagnostics' absent-options case. A `publish(next)` built on `sameFields(store.getSnapshot(), next)` allocates the candidate snapshot before comparing; `GatesFeed.publish` currently avoids that, so say so in the plan rather than discover it in a bench-free review.
- The gates `same` rule is `sameFields(a, b) && watchFailure === undefined` ("a failed watch is retried by any configure"), a feed-specific exception that must remain a callback after the move.
- `makeConfigure`, `ConfigurePrologue.test.ts` (161 lines, pins call order) and the three feeds are all in `src/model/`: covered by `stryker.devtools.mjs` and the 95 coverage floor. `GatesFeed.readRegistry`/`readAsked` failure-key memo: both compare `previousKey === failure.key` and reuse the previous `Failed`; one helper over a `(previous, key)` pair is the whole simplification, and it must keep returning the *previous object reference* (the snapshot identity is what `publish`/`sameFields` and the derived store compare).

### Phase 96 (react): gate-kind facts beside `GateKind`

- `GateWriter.ts` is **already React-free**: it imports only `@qadi/core` types and `./DeveloperSignals.ts` (ADR-QD-140). `KIND_FACTS` (`useGate.ts` ~51-61) is the only part that lives on the React side, and `useGate.ts` imports `useAtomValue`, `react`. Moving the table into `GateWriter.ts` (or a new React-free sibling) and having `reconcile` read `KIND_FACTS[identity.kind].wraps` removes `GateIdentity.wraps`. There is no enforcement script for "React-free", only the import graph and the file header; keep `GateWriter.ts` free of any `react` import by hand. A new leaf is fine for madge as long as nothing it imports imports it back.
- `GateIdentity` has `HTMLSpanElement` in `marker`; DOM types come from `tsconfig.react-base.json`, not `tsconfig.base.json` (`lib: ["ESNext"]`). A new file in `packages/react/src` is covered by the react `tsconfig.src.json`; a new public package/entry is not needed.
- Update together: `sameIdentity` (drop `wraps`), `useGate.ts` `useGates` (passes `wraps` twice, ~245 and ~251), `GateInstance.element` doc (states the "only Can/Cannot" rule a third time), `GateWriter.reconcile.test.ts` (default `{ kind: "useCan", wraps: false }`, overrides at ~135-150 become `kind: "Can"`, delete the `wraps` row in the "re-registers when only ..." table ~337-344), `GateWriter.reconcile.tst.ts` (~63-87: the `"kind" | "atom" | "wraps" | ...` key-set pin must change, it is a positive pin, no budget), `GateWriter.test.tsx:27`.
- `GateKind` is a public type (`index.ts` line 26, overview row line 594). Changing the *type's* members is public; adding a non-exported facts table is not.
- Not in any Stryker scope; coverage floor 90.

### Phase 97 (core + devtools): the signature answer goes into the one verdict row

- Current shape (read): `LEAF_VERDICTS.HasSignature: ({ matched, onFile }) => matched ? "Held" : onFile === 0 ? "NoneOnFile" : "NoneMatching"` (`LeafNeeds.ts` ~386); `askSignature` builds `SignatureAnswer` via `signatureAnswerOf`; the span's `disclose` calls `signatureMatches` separately; `Remedies.ts` ~605 and ~635 re-test `answer === "Acted"` and `answer.matched`.
- **TRAP (cycle, documented in the file):** `SignatureMatch.ts` is a leaf *because* `SignatureHistory.ts` imports it and `PortAccess.ts` imports `SignatureHistory.ts`; its return type is written out instead of `SignatureAnswer` "because madge counts a type-only import back as a cycle". A row taking `(leaf, signatures)` should import `signatureMatches`/`signatureAnswerOf` from `SignatureMatch.ts` (imports only a type from `Signature.ts`) and **not** grow an import of `SignatureHistory.ts`. `LeafNeeds.ts` already imports a type from `SignatureHistory.ts` (line 28); when `SignatureAnswer` stops being a pass-through, that import goes and the SignatureMatch header comment must be rewritten with it.
- **TRAP (public surface):** `actedAnswerFromEvents` and `signatureAnswerFromSignatures` are exports of `@qadi/core`'s barrel (`index.ts` lines 84, 563) and `SignatureAnswer` is an exported type (line 571), with overview rows (lines 276-292). Changing what they return is a **breaking** change: overview rows, `core/test/surface.test.ts` value list if a name goes, a **Breaking** changeset and an upgrade-guide entry. Gate 13 (`check-api-surface.mjs`) is explicitly presence-only ("Known limitation: no signature check"); `scripts/surface-diff.mjs` compares `value|type|both` kind only. Neither will notice a changed return type; typecheck, the compiled ` ```typescript ` fences in `spec/` and `SignatureHistory.test.ts`/`.tst.ts`/`LeafNeeds.test.ts` are the only nets.
- ADR-QD-189 chose to return the answer (rejected a boolean, rejected an outcome); this phase reverses part of that, so it is an amendment of 189 and 167 and INV-QD-353 ("one row both interpreters read"), not a new idea.
- `Remedies.ts` (devtools `src/model`) is mutation-scored by `stryker.devtools.mjs`; the core files by `stryker.config.mjs`. Two configs, two baselines. `Walk.ts`'s `evaluateHasSignature` (~278) is the consumer; `Walk.ts` is under `UNTRACED_BUDGET` (3, `evaluateAllOf`/`evaluateAnyOf`/`evaluateRules`) and `SWITCH_BUDGET` (1): editing near them must not add an `Effect.fnUntraced` or `switch`.
- Phase 97 precedes 98 (both edit `askSignature`); after 97, `askSignature` should be roughly "read, then hand `(leaf, signatures)` to the row".

### Phase 98 (core): one leaf read keyed by leaf tag (spike first)

**What `Effect.fn` and `withSpan` actually cost in 4.1.2** (read in `node_modules/effect/src/internal/effect.ts` 1332-1410 and `tracer.ts` 10-29; line numbers are for the installed 4.1.2):

- `Effect.fn(name)(body)` allocates, **per definition**, one `new Error()` (stack limit temporarily 2), and **per call**: another `new Error()` (`callError`), a `useSpan` span, and an `updateService(CurrentStackFrame, ...)` frame record. `Effect.fnUntraced` is `suspend(() => fromIteratorUnsafe(body.apply(...)))` and nothing else. Spike measurement on record (AGENTS.md section 5): about 2.7-2.9 us per traced call.
- `Effect.fn`'s span **name is fixed at definition** (`const name = arguments[0]`). A read keyed by leaf tag at call time cannot name its span through `Effect.fn`. The three ways to get a per-leaf span name, with their cost shape:
  1. **A per-port table of `Effect.fn(port.span)` wrappers built once at module scope** from the descriptions (what the five reads do today, one level up). Same runtime cost and same span/stack-frame behaviour as today. This is the only option that preserves AGENTS.md section 5's "port reads stay traced `Effect.fn`" without an ADR.
  2. **`Effect.withSpan(port.span)` on a plain read** (what `servePortRead` already does, `PortAccess.ts` ~628). It still allocates an `Error` per call: `withSpan` runs `addSpanStackTrace(options)`, which calls `new Error()` unless `options.captureStackTrace === false`. It drops `callError` and the `CurrentStackFrame` update. It changes the stack frames that failure traces show, and so is a behaviour change to be recorded.
  3. **`Effect.withSpan(port.span, { captureStackTrace: false })`**: cheapest traced form; loses stack capture on the span entirely. Needs an ADR amending section 5 / ADR-QD-051.
- `Effect.fnUntraced` anywhere new fails `[untraced-budget]` (`UNTRACED_BUDGET` is exactly `Walk.ts: 3`, checked both ways). A single keyed read must not be built with `fnUntraced` without the benchmark, the AGENTS.md section 5 table row and the budget changing together. D5 says the traced port reads stand unless the spike and an ADR say otherwise.
- Interpreter typing stays load-bearing: `askRelationship`/`askCustom`/`askSignature` pass the constant `"evaluate"`; only attribute/acted accept `"toPredicate"`. A leaf-keyed signature must keep that unrepresentable (the `scopedCall` table's per-port rows are typed by `LEAF_NEEDS`, ADR-QD-203 decision 6). `readAttribute` is not a plain port read: it consults `subject.attributes` first and only a miss opens a span ("a subject hit emits nothing at all"); folding it into the keyed read changes span emission on the commonest branch.

**How `pnpm bench` measures (so the spike is credible):**

- `pnpm bench` is `vitest bench --run` at the root. Only `packages/core` declares `benchmark.include: ["bench/**/*.bench.ts"]` (no other package has benches). Files: `Compare`, `DecisionCache`, `Dispatch`, `EffectFn`, `Evaluate`, `Fold`, `Role`, `SinkCodec`, `SinkRecord`, `UntrustedDecode`. They use vitest 5's `test("...", async ({ bench }) => { await bench.compare(bench("name", fn), ..., { time: 1000, warmupTime: 300 }) })` form. Benchmarks are **not** in `pnpm check`; only `pnpm bench:self-test` is.
- Absolute throughput moves about **30% between runs** (AGENTS.md section 5a); vitest orders tasks by speed so a workload is found by its name, never by position.
- The decision tool is `scripts/bench/ab.sh` + `scripts/bench/analyze.mjs`: interleaved A/B, **even round count >= 4** (arm order alternates so neither always runs warm), arm B is a `git apply`'d patch **touching `packages/` only**; `packages/` must be **clean with no untracked files** at start and after every arm; refuses to start beside another `vitest bench` or `stryker run`, or with a 1-minute load above the CPU count or any process above 100% CPU (exit 6). The bench file must be **tracked** (`git ls-files --error-unmatch`). `-t <pattern>` filters tests by name.
- `analyze.mjs` decides on the **median of per-run minima** (`latency.min`) per workload; a workload is SLOWER when the candidate exceeds the reference by more than **5%**; the gate also needs a **geometric mean of deltas <= +2%**; workloads are named in a file as `<test title> :: <bench name>` and a run missing one is refused.
- **Workload coverage gap (read from `Evaluate.bench.ts`):** `scoped-heavy` (id present, 8 leaves over `HasActed`/`HasNotActed`/`HasRelationship`/`HasSignature`) and `scoped-heavy Any` (acted + signature) and `resolver miss — one port call` (an attribute miss) exist. **No workload reaches `HasCustom` (`askCustom`)** and none isolates the attribute-hit path. A spike that changes all five reads needs a `HasCustom` workload committed *before* the A/B (the bench file must be tracked and identical in both arms).
- The candidate must be expressed as a patch file against a committed HEAD; new files are allowed in a patch (they vanish on `git apply -R`).
- Budgets this phase touches if it ships: `PORT_DOUBLE_BUDGET` has `packages/core/test/PortAccess.test.ts: 2` (the `catchPortDefect` cause matrix); `SPAN_KEY_LITERAL_BUDGET` has `PortAccess.test.ts: 3`; `NOT_CALLABLE_PIN_BUDGET` has `PortAccess.tst.ts: callable 6` (refused through `Params<...>`). Replacing 25 per-read cases by a leaf-tag table must keep those counts or edit `check-house-style.mjs` and AGENTS.md section 6's tables together. `Params<F>`/`Parameters<F>` read only the **last overload**; a generic keyed read needs the `paramsOf` idiom (`EvaluationSpan.tst.ts`) or the pin can hide an inference regression. `no-port-span-key-literals` forbids a span literal in `PortAccess.ts`: the table must read `port.span`.
- "Recorded rejection" is a first-class outcome (D5): ADR + CCR, no code. The spike's measurement table belongs in that ADR either way.

### Phase 99 (devtools + react): the review's small finds

- **TRAP (cycle direction flip):** `HydrationEvent.ts` imports types from `DeveloperSignals.ts` (lines 70-74); `DeveloperSignals.ts` does **not** import `HydrationEvent.ts`. Moving `HydrationDrop`, `HydrationDropReporter`, `HydrationMismatch`, `HydrationMismatchReporter` into `HydrationEvent.ts` makes `DeveloperSignals.ts` import them (its `SIGNALS` rows type `says`/reporters with them, lines ~405-430). `HydrationEvent.ts` must then drop **every** import from `DeveloperSignals.ts`, or madge reports `HydrationEvent <-> DeveloperSignals`. Reporter *resolution* (`reporterFor`, `SIGNALS`, `contain`) stays in `DeveloperSignals.ts`; `emitHydration` receives already-resolved hooks, so nothing needs to flow back.
- `SeededQuestion.ts` (line 37) and tests (`HydrationEvent.test.ts` lines 25-27) import these types from `DeveloperSignals.ts`; retarget. The re-export chain (`HydrationEngine.ts` ~79 -> `QadiAtoms.ts` ~40 -> `index.ts` ~42) collapses to the barrel naming `./HydrationEvent.ts` directly; the `named-barrel` rule demands module-path ordering of groups in `index.ts` and "at most one value group then one type group per module". `index.ts` line 20 currently exports `HydrationDrop, HydrationDropReporter` *from `./DeveloperSignals.ts`*; those groups move too.
- `DeveloperSignals.ts` stays the **one exempt file** for `console`/`process.env` (`no-ambient-console`) and the one `MODULE_STATE_BUDGET` row (`warnedInstrumentedInProduction`, 1, with a names guard). A split of this file must not move the `let` or the console reads without moving the budget rows and AGENTS.md section 6's table.
- `EntryFacts.resolved` / `Resolution`: no code reads `.resolved` (only `.often` and `.entries[entry].option`); `test/DeveloperSignals.test.ts` ~137 states that its comparison "proves nothing". Deleting it is a type narrowing plus a test edit; "enforcing" it would require a consumer, which does not exist, so deletion is the supported path (D6 lets the discuss step decide and record it). `Resolution` is not exported from the barrel; confirm with the overview "Not listed above" table.
- Pre-build placeholders (`idleDiagnostics`, `idleTimeline` 7-member inert store copy, `NO_HYDRATION`, `useSimulationSession` 39-45): `DiagnosticsFeed.ts`/`TimelineFeed.ts` are in `src/model` (mutation + 95% coverage); `QuestionsPanel.tsx`, `useSimulationSession.ts`, `StoppedBox.tsx` are in `src/react` (no mutation, 90% floor). ADR-QD-192 recorded the `Starting, Off, Starting` bug from a restated placeholder, so any rewrite needs the regression test first (house rule: RED on the base commit).
- Phase 99 runs last because it edits files 93 and 95 settle: `DiagnosticsFeed.ts`, `TimelineFeed.ts`, `HydrationEvent.ts`, `DeveloperSignals.ts`, `StoppedBox.tsx`. Re-read them at the Phase 99 base, not at `866622ef`.

## Cross-cutting traps

| Trap | Phases | Why it bites |
|------|--------|--------------|
| madge counts `import type`, `import { type X }`, `export type {} from` as edges | 92, 94, 96, 97, 99 | `pnpm circular` is step 3 of the gate; the repo's own leaf files exist because of it (ADR-QD-037). Probed on madge 8.0.0 |
| madge only sees intra-package edges and skips bare specifiers (68 warnings) | all | cross-package moves cannot be checked by madge; `@qadi/core` imports are barrel-only by rule anyway |
| tstyche compiles with TS 6.0.3, `tsc` with 7.0.2 | 93, 96, 97 | a `.tst.ts` pin can pass in one and fail in the other; run `pnpm test:tstyche`, which runs twice (floatingEffect off, then on) |
| Negative callable pins are budgeted per file | 94, 97, 98 | moving or deleting a file/pin with a `toBeCallableWith` negative pin without editing `NOT_CALLABLE_PIN_BUDGET` and AGENTS.md section 6's table fails `[not-callable-pin-table]` |
| Gate 13 and `surface-diff` are presence/kind checks | 93, 97, 99 | a changed signature or return type of a public function passes both; only typecheck, doc fences and tests catch it |
| Named-barrel rule | 92, 93, 94, 99 | any moved public name changes group order in `index.ts`; value group before type group, module-path order, names sorted case-sensitively ASCII |
| `ignoreStatic` + `perTest` in Stryker | 94, 96 | module-scope tables/WeakSets are unscored; a moved function with retargeted-but-non-executing tests has no killers |
| Stryker react scope is six files | 93, 96, 99 | new/moved react files have no mutation baseline; deciding to add one is an explicit plan item |
| Spec is normative and fences compile | all | behaviour doc + invariant + traceability + README CCR row + ADR + `spec/decisions/index.yaml`; ` ```typescript ` fences in `spec/` are compiled by `spec:examples`; ADR Document ID must equal the file number (gate 10). Use the reserved numbers from `_WAVE17-CONTEXT.md`; never run `next-id.mjs` |
| `oxfmt` is not a gate | all | hand-wrap at ~90 columns; do not reformat unrelated lines |

## What NOT to add

- **No dependency.** Nothing under `dependencies`/`devDependencies`/`catalog`. Not a cycle-detection lib (madge is the gate), not a benchmark lib (vitest bench + `scripts/bench` exist), not an equality lib (`Data.taggedEnum`, `Equal`, `sameFields` exist).
- **No `Effect.fnUntraced`** outside `Walk.ts` (`UNTRACED_BUDGET` is exactly 3).
- **No `switch`** (`SWITCH_BUDGET` is exactly `Walk.ts` 1 + `Matcher.ts` 2); `Match.tagsExhaustive` or `Data.taggedEnum`'s `$match`.
- **No `Record<string, unknown>`**, `as`, `!`, `any` to dodge a type (house rule and user memory); a type predicate or a monomorphised table instead.
- **No new `package.json` `exports` key, no subpath for test access**; package-private means module-exported but not barrel-named (ADR-QD-099, gate 14 reads the packed map).
- **No new `Schema.TaggedError`** (budget 12) and no `Effect.catchTags` object form.
- **No metric re-declaration in tests**, no literal `qadi_*` id or `qadi.*` span key outside the budgeted golden files.
- **No `let`/`var` at module scope** in `packages/*/src` (`MODULE_STATE_BUDGET`, one row today).
- **No widening of a closed union** (`old | "New"`); write the full union.
- **No `globalThis` registry** for the Phase 94 mark: it would let a host record a row of its own (`CodecMade.ts` header).
- **No release, no version-packages merge**; one patch changeset per edited public package, **Breaking** where Phases 93 (if the public name goes) or 97 change a public signature, plus an upgrade-guide entry.

## Verification commands per phase (run from the repo root, quoted globs, `bash -c` for grep)

```bash
# acyclic proof after every fold (1.3 s)
pnpm circular
# scoped test run, never from inside a package directory
pnpm exec vitest run --project react   # or core / devtools / audit
# type pins under both floatingEffect settings
pnpm test:tstyche
# house style + budgets
pnpm lint
# phase-close mutation, per covering config, then compare per-file scores to NN-mutation-base.json
pnpm exec stryker run stryker.devtools.mjs   # 92, 95, 97 (Remedies), 99
pnpm exec stryker run stryker.audit.mjs      # 94
pnpm exec stryker run stryker.react.mjs      # 93, 99 (HydrationEvent.ts only)
pnpm exec stryker run                        # 97, 98 (core)
# Phase 98 spike (patch touches packages/ only; packages/ clean; even rounds >= 4)
bash scripts/bench/ab.sh <patch> <outdir> 6 head patched packages/core/bench/Evaluate.bench.ts "<test-name-pattern>"
node scripts/bench/analyze.mjs <outdir> head patched <workloads-file>
```

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Cycle dodge in audit | Fold into the owning module, proven by `pnpm circular` | Keep leaf files and re-export | Leaves a second guard and a restated structural type, the thing ARCH-141 removes |
| Per-leaf span in Phase 98 | Per-port `Effect.fn(port.span)` table, or recorded rejection | `Effect.fnUntraced` / `withSpan({ captureStackTrace: false })` for one keyed read | Needs a benchmark plus an AGENTS.md section 5 amendment; D5 makes that the spike's decision, not the plan's |
| Hydration test surface | Package-private planners asserted as values + one counter conformance test | Export planners from the barrel | Reopens "a second caller can skip the report" (ADR-QD-078); the closed `exports` map keeps the private plan unreachable |
| Registry isolation in the conformance test | Delta of the default registry (`Context.empty()`) | Fresh `MetricRegistry` per test | Off-fiber writes ignore it; the read would see zero |
| Mutation scope for moved react files | Decide per file at plan time | Blanket-add `src/**` to `stryker.react.mjs` | The config's header limits it to decision logic; rendering metadata inflates run time without value |

## Sources

- `node_modules/effect/package.json` (4.1.2); `node_modules/effect/src/internal/effect.ts` 1304-1410 (`fnUntraced`, `fn`, `makeFn`); `src/internal/tracer.ts` 10-29 (`addSpanStackTrace`); `src/Metric.ts` 1627-1740 (`MetricRegistry` reference, `hook`); `src/Data.ts` 362-410 (`$is`, `$match`). HIGH.
- `pnpm-workspace.yaml`, root `package.json`, `tstyche.json`, `tsconfig.base.json`, `tsconfig.tstyche.json`, `vitest.config.ts`, `packages/*/vitest.config.ts`, `stryker.*.mjs`. HIGH.
- Probes: `.../scratchpad/madgetest` (type-only cycle via `import type` and `import { type X }`) and `.../scratchpad/madgetest2` (`export type {} from`); both exit 1 with the cycle named. HIGH.
- `scripts/check-house-style.mjs` (budgets), `scripts/check-api-surface.mjs` (presence-only), `scripts/surface-diff.mjs`, `scripts/bench/ab.sh`, `scripts/bench/analyze.mjs`, `packages/core/bench/Evaluate.bench.ts`, `spec/process/house-rules-evidence.md` section 1, `spec/decisions/203-*.md`. HIGH.
- Per-phase source reads: `packages/devtools/src/model/{Gates,GatesFeed,DockModel,ConfigurePrologue,ExternalStore,DiagnosticsFeed}.ts`; `packages/react/src/{HydrationEngine,HydrationEvent,DeveloperSignals,GateWriter,useGate}.ts`; `packages/audit/src/{CodecMade,UnwrittenRow,AuditEntry,HostBatch,Retention,AuditWriteOutcome,AuditWriteReport}.ts`; `packages/core/src/{PortAccess,LeafNeeds,SignatureHistory,SignatureMatch}.ts`; `packages/devtools/src/model/Remedies.ts`. HIGH for what the code does; line numbers are against `866622ef` and must be re-read at each phase base.
- Reference memory `reference_effect_metric_registry_keying.md`, re-verified against installed 4.1.2 source above. HIGH.
