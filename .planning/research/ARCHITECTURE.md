# Architecture Research: v1.13 Audit Fixes

**Domain:** Effect v4 authorization library (Qadi), fixing eight audit findings in place
**Researched:** 2026-11-27
**Confidence:** HIGH for F2, F4, F5, F7, F8 (code read end to end). MEDIUM for F1's `toPredicate` column parity and F6's commit leg (design settled here, each needs a spike or RED test first). MEDIUM for F3's "hydrate refused" bullet (ambiguous, see F3).

Base read: worktree `audit-fixes` at `ad4e71c9` (code at `d2cc3e06`). Line numbers below are for that base. Effect is `4.1.2` (`packages/core/node_modules/effect/src`). The v1.12 plan was read read-only through `git show arch-wave-17:.planning/ROADMAP.md`.

## Owner rule applied: Effect-native first

For every fix the native module is named with file:line in `effect@4.1.2/src`. New code is written only where stated, with one line on why the closest native module does not fit. Effect has no circuit-breaker module and no three-valued-logic module.

| Fix | Native module used (file:line) | New code, and why the closest native module does not fit |
|-----|-------------------------------|-----------------------------------------------------------|
| F1 | `Schema.optional` for the new trace field (already how `TraceSchema` writes `label`, `Decision.ts:~75`); `Match.tagsExhaustive` (`Match.ts:1406`) for the `Trace` fold arms that already use it; `Arbitrary.schema` (`Arbitrary.ts:423`) over `Policy` for the agreement property | A `LeafOutcome` classification record in `LeafNeeds.ts` and the `undetermined` mark on `Trace`. `Option` / `Result` do not fit: `Trace.allowed: boolean` is a public wire shape and a third state is an optional field on it, as `label?` is. A `Record` table, not `Match.exhaustive` (`Match.ts:2421`), because the row runs once per leaf per evaluation (AGENTS.md section 5a) |
| F2 | `PrimaryKey` (`PrimaryKey.ts:29` symbol, `:65` interface, `:128` `value`) as the string-identity convention; JS `Map` for storage | `questionKey(question)` over the existing `canonicalKey` (`PortKey.ts:144`). `Question` does not implement `PrimaryKey`: it is plain data from `questionOf`, and a method on it would make `canonicalKey` refuse it (functions are unkeyable). `Cache` (`Cache.ts:297`), `RcMap`, `HashMap`, `MutableHashMap` (`MutableHashMap.ts:148`) all key by structural `Hash`, which caches by object identity (`Hash.ts:127-131`) and hashes strings with an unseeded DJB2 (`Hash.ts:448-454`): the two bugs |
| F3 | `Atom.readable` (`reactivity/Atom.ts:401`), `Atom.withEquality` (`:1843`), `Atom.keepAlive` (`:1747`) and `AsyncResult`: the code already uses all four | One `spent` mark in `AnnounceState` (existing per-registry `WeakMap`). `effect/reactivity/Hydration.ts` (`dehydrate` `:94`, `hydrate` `:166`) does not fit: it ships serializable atom values by atom key with no subject binding and no untrusted decode, and ADR-QD-039 says a seed is not an authority |
| F4 | `Schema.is` (`Schema.ts:1461`) considered for membership of `RuleEffect` (`Policy.ts:105`) and `HistoryScope` (`:79`); the existing closed-table idiom (`ShortCircuit.ts:60`) for the rest | `effectOf` / `isAnyScope`, one-line predicates. `Schema.is` runs per rule row on the hot path, and the decided rule is a fail-closed predicate (`!== "Permit"`, `!== "Any"`), not a membership test |
| F5 | `Ref.modify` (`Ref.ts:819`, already used), `Effect.acquireUseRelease` (`Effect.ts:13740`, already used), `Match.type` + `tagsExhaustive` (`Match.ts:1406`, already used for every arm), `Data.TaggedClass` (`Data.ts:94`) | One changed arm in `observeState` and a release on every exit. No circuit-breaker module exists, and `Semaphore` (`Semaphore.ts:655`) cannot express a generation-stale `Release` or the reset timer |
| F6 | The second breaker is the same `makeCircuitBreaker` (F5's transition function). `Effect.timeoutOrElse` (`Effect.ts:9148`, already in `bounded`); `Effect.timeoutOption` (`Effect.ts:9053`) where a deadline needs no typed error; `Effect.exit` (`Effect.ts:3916`); `Data.taggedEnum` (`Data.ts:641`) for the new outcome variants | New `StageShed` / `CommitShed` variants. `Semaphore.withPermitsIfAvailable` (`Semaphore.ts:655`) is the right primitive for "at most one stage in flight" but not for a breaker: it has no Open state, no generation and no reset clock, and the probe claim must stay inside the pure `step` table (ADR-QD-158). Use it only if the discuss step wants a concurrency cap beside the breaker |
| F7 | `useAtomValue` (`@effect/atom-react/src/Hooks.ts:187`, already used by `useGates`) on `atoms.subject`; `Atom.withEquality` (`Atom.ts:1843`) via the existing `subjectsEqual`; `Data.taggedEnum` (`Data.ts:641`) for `DecisionOutcome` | `awaitingSubject(outcome)` in `DecisionOutcome.ts`. Nothing native says "the provider's prop and the registry disagree" |
| F8 | `Stream.toQueue` with `{ capacity: n, strategy: "sliding" }` (`Stream.ts:21112`); `Queue.sliding` (`Queue.ts:571`) is the same strategy; `Stream.toPull` (`Stream.ts:20044`) and `Stream.peel` (`Stream.ts:7225`) are the fallback if the prelude hazard below is confirmed | One optional `capacity` option. Nothing else |

## Standard Architecture

### System overview (what v1.13 touches)

```
                         @qadi/core
 policy --> admit --> WALK (Walk.ts) ----------------> Trace --> Decision
                        |  evaluateNode (switch, budgeted)        |
                        |  evaluateRules/step  <-- F4, F1         +--> TraceSchema/SinkCodec wire (F1 field)
                        |  leaf arms <-- LEAF_VERDICTS (LeafNeeds.ts) <-- F1 classification
                        |  ShortCircuit.ts  <-- F4 effect predicate
 policy --> compileTree/run (Predicate.ts) --> Predicate  <-- F4, F1 (parity)
 policy --> explain (Explanation.ts)      <-- F4 (effect, scope wording)
 ScopedLeaf.ts isResourceScoped            <-- F4
 Question --> DecisionCache (+ SharedComputation) <-- F2
 frames --> decodeDecisionStream (DecisionStream.ts) <-- F8
                         @qadi/audit
 record --> encode --> [stage: staging breaker] --> trail breaker.withPermit --> write --> [commit]
            AuditDecisionSinkLive.ts <-- F6        CircuitBreaker.ts <-- F5
                         @qadi/react
 hydrate payload --> seed slot --> SeededQuestion.read <-- F3
 QadiProvider (prop subject) --> GateScopeContext --> useGates --> outcomeOf <-- F7
```

### Component responsibilities per fix (modified vs new)

All paths are under `packages/`. "Modified" means an existing symbol changes. "New" means a symbol that does not exist today.

#### F1. Undetermined deny row refuses (core, Breaking minor)

**Where the third state lives: on `Trace`, as an optional `undetermined` mark on a denying node.** Rejected homes:
- *`Verdict` / `LeafOutcome` only* (no trace field): the outcome is gone by the time `step` sees a `Trace`, and `Trace.reason` is prose. A composite condition (`allOf([hasRole, hasRelationship])`) needs the mark to travel up through `AllOf` / `AnyOf` / `Obliged` / `Labeled` / nested `Rules`.
- *A walk-private `{ trace, undetermined }` return from `evaluateNode`*: one extra allocation per node on the hottest path (AGENTS.md section 5), and every caller of `evaluateNode` changes.
- *A mode flag that evaluates deny conditions optimistically (unknown counts as held)*: cheap, but it records `allowed: true` for a leaf that could not be established, which falsifies the trace (INV-QD-029). Rejected.
- *Replacing `allowed` with a three-valued outcome*: `allowed` is read by every package; no gain over an optional mark.

New and modified symbols:

| Symbol | File:line (base) | Change |
|--------|------------------|--------|
| `Trace` | `core/src/Decision.ts:26-56` | **Modified**: `readonly undetermined?: true \| undefined`. Present only on a denying node that denied because something under it could not be established. Allowed nodes never carry it |
| `TraceSchema` | `core/src/Decision.ts:~75-85` | **Modified**: `undetermined: Schema.optional(Schema.Literal(true))`. This is the wire change: `SinkCodec`, `DecisionWire`, `Errors.ts` `AccessDenied` and `@qadi/react` `HydrationEngine` all take the struct from here, so no other schema edit. An older reader with `onExcessProperty: "error"` refuses the field, which is why this is Breaking |
| `isUndetermined(outcome)` | `core/src/LeafNeeds.ts:285-301` (beside `isHeld`) | **New**: a `Record<LeafOutcome, boolean>` (TS2741 if an outcome is added). `Unknown`, `ValueAbsent`, `ReferenceAbsent`, `Incomparable`, `NoneOnFile` are `true`; `NotHeld`, `Unrelated`, `Performed`, `NotPerformed`, `NoneMatching` are `false`. No `LEAF_VERDICTS` row changes: its outcomes already distinguish them |
| `deny` helper | `core/src/Walk.ts:88-102` | **Modified**: gains the mark. Least-diff shape: `denyFor(tag, outcome, reason)` wraps `deny` + `isUndetermined(outcome)`, so each leaf arm changes one line (`:196, :252, :268, :287, :333, :340, :351, :365, :381`) |
| `stepAllOf` | `Walk.ts:483-493` | **Modified**: the AllOf denial copies the mark of the first non-allowing child (conservative: it stops there, as INV-QD-005 requires) |
| `stepAnyOf` / `finishAnyOf` | `Walk.ts:626-664` | **Modified**: the fold tracks `anyUndetermined`; the final denial carries it |
| `Not` / `Obliged` / `Labeled` arms | `Walk.ts:404-451` | **Modified**: `Not` is unchanged in behaviour (a denying child, undetermined or not, makes `Not` allow: ADR-QD-020, out of scope, record only). `Obliged` and `Labeled` copy the child's mark |
| `evaluateRules` / `step` | `Walk.ts:734-848` (`step` at `:768-780`) | **Modified**: a Deny row whose condition is `!allowed && undetermined` counts as applying: `applies = trace.allowed \|\| (effect === "Deny" && trace.undetermined === true)`. Everything after (`firstApplying`, `firstDecisive`, `decisiveEffect`, the concurrent path through the same `step`) is unchanged. The deny reason becomes `rules[i] could not be established` when the row applied only by being undetermined, otherwise `rules[i] denied`. The Rules denial's own mark: true when a Deny row refused by undetermination, or when no row applied and some row's condition was undetermined |
| `Predicate.ts` plan and `run` | `Predicate.ts:304-336, :520-637` | **Modified**, see below |
| `Explanation.ts` | `:422-437, :685-695` | **Modified, wording only**: a deny row renders as "denies when ... holds or cannot be established". `explain` takes no subject and evaluates nothing, so parity is in the sentence, not the logic. Needs a `renderTable` test and the INV-QD-031 "one rendering, one policy" check |
| `Simplify.ts` | `:162-164` (Rules arm) | **Check, probably modified**: rewrites that replace a condition with a constant (for example `allOf([x, anyOf([])])` to "never") turn an undetermined deny row into an established-false one. The equivalence property for `simplify` must be re-stated over (allowed, undetermined) and each rewrite inside a Deny row re-checked |
| `TraceDiff.ts`, devtools `Inspect.ts` / `Replay.ts` | `TraceDiff.ts:225-243` | **Probably unchanged**: the mark correlates with `reason`, which both already compare. Devtools may show "could not be established" later; not required |

**Propagation rule (decide at discuss, recommended):** conservative. A denying composite is undetermined whenever an undetermined child could have changed its result. This can only add refusals, never remove one, and it keeps the stop rules (INV-QD-005 / 017) intact: exact Kleene logic would evaluate past an undetermined `AllOf` child and make port calls the evaluator is specified not to make.

**`toPredicate` parity (hardest part).** `run` returns a two-valued `Predicate`. The agreement property (`evaluatePredicate` equals `evaluate`, INV-QD-018) forces `run` to carry "could not be established" too:

- `run` returns `Judged = { holds: Predicate; cannot: Predicate }`. Subject-side leaves (`Constant`, `AskAttribute`, `AskActed`) fold both to constants, from `LEAF_VERDICTS` and `isUndetermined`, with no port the evaluator would not ask.
- Composition mirrors the walk: `Conjunction.cannot = or_i(and(holds_0..holds_{i-1}, cannot_i))`; `Disjunction.cannot = and(negate(or(holds_i)), or(cannot_i))`; `Negation = { holds: negate(child.holds), cannot: FALSE }` (ADR-QD-020 kept).
- Column leaves (`Column` plan): **no new `Predicate` member** (that would break `predicate-sql` and `predicate-prisma`, both exhaustive). `cannot(Compare(op, col, v)) = and(negate(c), negate(complement(c)))` with Eq/Neq and Gte/Lt as complements. For a defined cell and defined reference exactly one of the pair holds, so both false means the verdict was `ValueAbsent` / `ReferenceAbsent` / `Incomparable` (`Compare.ts:68-117`). `MemberOf` uses the Eq/Neq-against-`null` pair as an "is the cell absent" test. In SQL a column is never `undefined`, and `toRenderable` already turns null comparisons into `IsNull`, so the pair renders as an always-false conjunct, which is correct for SQL.
- `formulaFor` (`Predicate.ts:520`): a Deny row's applying set is `or(holds_d, cannot_d)`. `DenyOverrides = and(negate(or(denyApplies)), or(permits))`. `PermitOverrides` is unchanged (a permit decides regardless). `FirstApplicable` negates each earlier row's *applies* (deny rows include `cannot`; permit rows are `holds` only).
- **This identity is MEDIUM confidence.** A spike must render it through both predicate packages and run `evaluatePredicate` against `evaluate` on generated policies before the phase commits to it. Fallback if it fails: refuse translation (`PolicyNotTranslatable`) for a Deny row whose condition contains a column leaf that can be undetermined. That is honest (ADR-QD-024: fail rather than approximate) but narrows what translates.
- Agreement property: `Arbitrary.schema(Policy)` (`Arbitrary.ts:423`) plus `fast-check` (installed in `packages/core/node_modules`), with a generator that draws the three leaf answers per port, compared across `evaluate`, `evaluatePredicate(toPredicate)` and a rows-with-missing-cells corpus.

**Budgets touched.** `SWITCH_BUDGET`: none (`evaluateNode` arms are edited but no `switch` is added or removed). `UNTRACED_BUDGET`: none (`evaluateRules` stays `fnUntraced`). `SCHEMA_ERROR_BUDGET`: none (no new error). Metric and span tables: none. `MODULE_STATE_BUDGET`: none. `spec/overview.md` and surface tests: the `Trace` type gains a field, no new export names. **Breaking.** Core minor, upgrade-guide entry (wire field, behaviour change). Needs a bench pass on `Evaluate.bench.ts` for the extra optional property on `deny` (precedent: `visibleFields: undefined`).

**Spec registers (same change, AGENTS.md section 11):** `spec/behaviors/15-rules.md:52-56` and the `:220` example (see Pitfall 1), `spec/models/09-acl.md:174-181`, ADR-QD-023 (the line ~199 claim becomes true; amend), ADR-QD-020 (add a dated note recording `not`'s inversion as known and out of scope), INV-QD-017 (stop rule restated), INV-QD-018 (agreement), INV-QD-031 (rendering), `spec/behaviors/16-predicates.md` and `31-predicate-compilation.md`, `18-explanation.md`, `20-simplification.md`, traceability matrix, CCR row, changeset, upgrade guide.

#### F4. Out-of-union rule `effect` / leaf `scope` fail closed (core, patch)

One predicate per union, read by all three interpreters, in the pattern `effectiveCombining` / `isCombining` already set (`ShortCircuit.ts:76-94`).

| Symbol | File:line | Change |
|--------|-----------|--------|
| `effectOf(rule)` | `core/src/ShortCircuit.ts` (beside `rulesDecisiveEffect`, `:106`) | **New**: `effect === "Permit" ? "Permit" : "Deny"`. Normalising once per row matters: with only the final branch fixed, an unknown-effect row under `DenyOverrides` is not decisive (`rule.effect === decisiveEffect` is false), so an earlier `Permit` row still wins. `step` (`Walk.ts:768-780`) and the deciding branch (`:831`) must both read the normalised effect |
| `step`, deciding branch | `Walk.ts:775, :831` | **Modified** to read `effectOf` |
| `compileTree` Rules arm | `Predicate.ts:494` | **Modified**: `rules.push({ effect: effectOf(rule), ... })`, so `formulaFor`'s filters (`:524-529`) and the `FirstApplicable` arm (`:538-545`) see a closed value. Today an unknown effect falls out of both filters and, under `FirstApplicable`, becomes `FALSE` while `evaluate` permits |
| `explain` | `Explanation.ts:434, :691` | **Modified**: a row whose effect is outside the union is rendered as what it is evaluated as and named verbatim, as `combiningText` does (CCR-QD-183) |
| `isResourceScoped` | `core/src/ScopedLeaf.ts:37` | **Modified**: `leaf.scope !== "Any"`. `isAnyActedLeaf` (`PortAccess.ts:484`) is already `=== "Any"`, and `Explanation.ts:395,402,418` already read anything-but-`Any` as the resource, so this one edit makes all four agree. **Do not edit `PortAccess.ts`** (v1.12 Phases 97-98 rewrite it) |
| Doc | `ScopedLeaf.ts:5-20` | **Modified**: states `Any` is the one wide value |

Tests: one per value (`"Xor"`, `"toString"`, `"__proto__"`, `undefined` for effect; the same for scope), each across `evaluate`, `toPredicate` and `explain`. Budgets: none. Breaking: no (a value outside the union is unreachable through decode, ADR-QD-006). Patch. Spec: `15-rules.md`, `03-policy-adt.md`, INV-QD-017, BEH-QD-035's fail-closed family, traceability.

#### F2. Cache keyed on a snapshot string (core, patch)

| Symbol | File:line | Change |
|--------|-----------|--------|
| `questionKey(question)` | `core/src/DecisionCache.ts` (or `Question.ts`) | **New**: `canonicalKey(question)` (`PortKey.ts:144`), `Result<string, KeyRefusal>`. Computed once at `getOrCompute` entry |
| `DecisionCache` closure | `DecisionCache.ts:235-304` | **Modified**: `entries: Map<string, Trace>`. JS `Map`: V8 string hashing is seeded, which ends the O(N) flood; Effect's `HashMap` / `MutableHashMap` hash strings with unseeded DJB2 (`Hash.ts:448-454`). `insertionOrder: Chunk` (`:248`) is **deleted**: `Map` iterates in insertion order, so FIFO eviction is `entries.keys()` and `Chunk` goes out of the imports. `size` and `clear` follow |
| Refusal path | `getOrCompute` (`:284-288`) | **Modified**: a `KeyRefusal` means do not cache: run `walk(question, concurrency)` directly and report a miss (confirm the `CacheOutcome` union in `EvaluationMetrics.ts` has one) |
| `SharedComputation` | `core/src/SharedComputation.ts:12, :31, :159, :434-447, :457-460` | **Modified**: `inFlight: HashMap<K, ...>` becomes a `Map<K, ...>`, with `K` now `string` (its own tests already use plain keys). Both the settled cache and the single-flight map must key on the snapshot, else a mutation between two joins still coalesces onto a stale claim. The regime comment (`:1-28`) stays |
| Doc | `Question.ts:~118-150` | **Modified**: the "used in a `HashMap` directly, with no serialization step" paragraph (INV-QD-030) is replaced by the snapshot rule |

Perf: the key is a full serialization of subject, policy and resource per lookup. Today the policy's hash is cached by identity, so a hoisted policy is cheap. **Bench first** (`pnpm bench`), then decide on memoising the policy part per identity (a `WeakMap<Policy, string>` rests on `Policy` being `readonly`, not on resources being immutable). Not decided here.

Budgets: `MODULE_STATE_BUDGET` does not move (the `Map` is closure-local, like `entries` today). `SWITCH_BUDGET`, `UNTRACED_BUDGET`, error and metric budgets: none. No export changes. Patch. Spec: `21-decision-cache.md`, INV-QD-030 (restated), INV-QD-025, INV-QD-033, traceability. RED test first: cache an Allow, mutate `doc.ownerId` and `subject.attributes` in place, ask again.

#### F3. Seed never shown to another subject (react, patch)

| Symbol | File:line | Change |
|--------|-----------|--------|
| `AnnounceState` | `react/src/SeededQuestion.ts:88-95` | **Modified**: gains `spent: boolean` (and `sawSubject: boolean`), same per-registry `WeakMap` (`:192-199`) |
| `read` | `SeededQuestion.ts:201-240` | **Modified**: `const current = get(subject)` at the top. A seed is served only while not spent. It is spent when `current` is defined and `current.id !== seeded.subjectId`, or when `current` becomes `undefined` after a defined subject was seen. Seeds already carry `subjectId` (`SeededDecision.ts:114,122`) |
| Hydrate-side refusal | `HydrationEngine.ts:618-638` (`hydrateWith` already refuses `subjectId !== subject.id`) | **Open question**: the provider's subject is not an argument to `hydrate`, and `initialValues` are opaque `[atom, grant]` pairs on purpose (ADR-QD-039, ADR-QD-149). The only implementable enforcement point that keeps the seed opaque is `read` above. Recommend treating the `read` rule as the enforcement of "refused against a provider whose subject differs" and writing one test through `QadiProvider` for it. Confirm at discuss |

Risk: `read` now subscribes to `subject`. Today `read` depends only on `computed`, and `QadiProvider.test.tsx` pins render sequences (comment `:136-139`). Run the render-sequence tests first; the extra edge should add no render because `computed` already re-runs on a subject change, but that is to be shown, not assumed. `DECISION_READ_BUDGET`: `SeededQuestion.ts` is one of its two budgeted files, so the new reads stay inside it. Patch. Spec: BEH-QD-151 (spent seed), INV-QD-022 (restated, now enforced), INV-QD-028, `09-react.md`, `19-hydration.md`, ADR-QD-149 / 155 note, traceability.

**v1.12 conflict: HIGH.** Phases 93 and 99 both edit `SeededQuestion.ts`, `HydrationEngine.ts` and `HydrationEvent.ts`.

#### F7. Children see `Rechecking` while the subject change is pending (react, patch)

| Symbol | File:line | Change |
|--------|-----------|--------|
| `GateScope` | `react/src/useGate.ts:130-133` | **Modified**: `readonly subject: AuthSubject \| undefined` |
| `gateScope` memo | `QadiProvider.tsx:316` | **Modified**: `{ atoms, writer, subject }`. The deps must use a stable identity: a host that builds the subject inline hands a new but equal object every render, and a changing context value re-renders the whole guarded subtree (the comment at `:307-308` is exactly this). Stabilise through `subjectsEqual` (`QadiAtoms.ts:210`), with a ref holding the last equivalent subject. No render-phase write (ticket 34, `:258-271`) |
| `useGates` | `useGate.ts:205-270` | **Modified**: `useAtomValue(scope.atoms.subject)` (the registry's subject, written in the provider's effect, so the hook re-renders when it lands); `pending = !subjectsEqual(scope.subject, registrySubject)`; `outcome = pending ? awaitingSubject(outcomeOf(result)) : outcomeOf(result)` at `:237` |
| `awaitingSubject` | `react/src/DecisionOutcome.ts` (beside `RECHECKING`) | **New**: maps `Allowed` / `Denied` / `Failed` to `Rechecking`, keeps `Pending`. It lives in `DecisionOutcome.ts` because `DECISION_READ_BUDGET` refuses an `AsyncResult` read or an outcome construction anywhere else in `packages/*/src` |
| `results` (raw) | `useGate.ts:170` | **Unchanged**: the raw `useDecision` read is the opt-in (ADR-QD-017 / 093(d)); the decision names outcomes only |

Risk: one extra atom subscription per gate; the render-count tests in `QadiProvider.test.tsx` and the e2e in `examples/nextjs-newsroom` need re-running. `useCan` (`hooks.ts:49`) is `outcome._tag === "Allowed"`, so it reads false for a pending change with no edit. Patch. Spec: `09-react.md`, stale-decision invariants (ADR-QD-017, INV-QD-028 restated), traceability.

**v1.12 conflict: HIGH for `useGate.ts`** (Phase 96 puts the kind facts beside `GateKind` and derives `GateIdentity.wraps`; the `KIND_FACTS` read at `:210` and `want.identity` at `:248-256` move). `QadiProvider.tsx` and `DecisionOutcome.ts`: low.

#### F5. Breaker never abandons a live probe (audit, patch)

| Symbol | File:line | Change |
|--------|-----------|--------|
| `observeState` HalfOpen arm | `audit/src/CircuitBreaker.ts:226-227` | **Modified**: age out only an *unclaimed* half-open window: `halfOpen.probeClaimed \|\| now - halfOpen.halfOpenAt < rules.resetTimeoutMillis ? halfOpen : "Open"`. A claimed probe is live until `Success`, `Failure` or `Release` |
| `withPermit` release | `CircuitBreaker.ts:497-501` | **Modified**: release the claim on *every* exit, not only `Exit.isFailure`. The `Release(generation)` event is already a no-op once `attempt` settled the window (stale generation, `step` at `:317`), so this is safe, and it closes the one hole the age-out used to cover (`use` succeeds without calling `attempt`, `:138-140`) |
| Header and `withPermit` docs | `CircuitBreaker.ts:34-45, :133-147` | **Modified**: "age-out is the last fallback" is rewritten |

Why no age-out for a claimed probe at all: the claim is acquired in `acquireUseRelease`, so every exit path (success, typed failure, defect, interruption) reaches `Release`. The only probe that can outlive its window is one whose store call never returns, and `bounded` (`AuditDecisionSinkLive.ts:174-190`) already limits that to `storeCallTimeout`. The decided wording is "never before the probe's own bound"; the simplest correct reading is "never, because the bound is enforced where the call is made". **Fallback if the discuss step wants a belt as well:** `Rules` gains `probeBoundMillis` and `StateHalfOpen` gains `claimedAt`; the sink passes `2 x storeCallTimeout` (stage plus write) before F6, `1 x` after it. Recorded, not recommended: a second clock for a case the finalizer already covers.

The state machine is pure (`step`, `:313`), so the RED test is a pure one over the transition function with a clock argument: `HalfOpen { probeClaimed: true }` observed at `resetTimeoutMillis + 1` must stay half-open, and a late `Success(oldGeneration)` must close it. No `TestClock` needed. Already `Match`-dispatched, so `SWITCH_BUDGET` is untouched. Budgets: none. Patch. Spec: `33-audit-pipeline.md`, ADR-QD-158 amendment, INV-QD-052, half-open BEH rows, traceability.

**v1.12 conflict: none.** Phase 94 does not touch `CircuitBreaker.ts`.

#### F6. Staging has its own breaker (audit, Breaking minor: deviation from CONTEXT)

CONTEXT says only F1 is Breaking. F6 should be too: `WrittenStaging` and `UnwrittenStaging` (`AuditWriteOutcome.ts`) are public closed unions (`audit/src/index.ts:54-56`), consumers match them exhaustively in `onOutcome`, and the owner's standing rule is the full closed union with source compatibility never the tiebreaker.

| Symbol | File:line | Change |
|--------|-----------|--------|
| Staging breaker | `AuditDecisionSinkLive.ts:162` | **New instance** of `makeCircuitBreaker` (same function, F5's fixed transition). Options reuse `failureThreshold` and `resetTimeoutMs`; no new public option unless the discuss step wants one |
| `stageEntry` | `:198-211` | **Modified**: runs under `stagingBreaker.withPermit`; `Refused` yields `StageResult.StageShed()`; the stage call goes through `permit.attempt` so a failure or timeout counts. It moves **out of** the trail permit |
| `attemptWrite` / `record` | `:223-255` | **Modified**: order becomes encode, stage (staging breaker), `breaker.withPermit(permit => write ...)`, commit. Staging no longer sits inside the trail probe's lifetime, so the trail probe's bound is one `storeCallTimeout` (write only) |
| `StageResult` | `:118-124` | **Modified**: `StageShed: {}` |
| `WrittenStaging`, `UnwrittenStaging` | `AuditWriteOutcome.ts` | **Modified**: `StageShed`; `WrittenStaging` also `CommitShed` (see commit leg) |
| `unwrittenRow` | `audit/src/UnwrittenRow.ts` | **Modified**: a row for `StageShed`. A shed stage plus a refused or failed write is `Lost`, reported, never silent |
| `AuditWriteReport` | `AuditWriteReport.ts:31-32, :101-123` | **Modified**: `StagingLabel` gains words (`shed`, and for a skipped trail `shed_open`); the three `Match.type` reports gain arms |
| Transition metric | `CircuitBreaker.ts:377` | **New metric**, additive: `qadi_audit_staging_circuit_breaker_transitions_total`, declared once at module scope and added to `spec/behaviors/25-inspection.md`'s "Every metric Qadi declares" table (`[metric-table]`). `makeCircuitBreaker` takes its metric as a parameter, so the two instances do not share a series. A label on the existing metric was rejected: it would move the existing series and touches the `METRIC_BASE_UNEXPORTED` exception |
| `qadi_audit_staging_total` words | `AuditWriteReport.ts:32` | **Modified**: preregistered words and the metric-table row |

**Commit leg (MEDIUM, decide in the phase):** CONTEXT names `:133` (commit awaited after the write) as part of the delay. Recommended: commit runs under its own `stagingBreaker.withPermit`; a `Refused` commit is `CommitShed` (the staged copy stays uncommitted, the entry is durable in the trail, already the documented `CommitFailed` consequence). A single permit across stage and commit would hold a staging probe across the trail write, and `Admitted.attempt` records only its first outcome (`CircuitBreaker.ts:93-95`).

Rejected (CONTEXT): skipping `stage` while the *trail* breaker is open, because staging is the recovery path then.

Budgets: metric table and `METRIC_ID_LITERAL_BUDGET` (tests read the metric through `Metric.value`, never by id); `NOT_CALLABLE_PIN_BUDGET` only if a negative type pin is added; `UNTRACED_BUDGET` none (`Effect.fn` is used). `spec/overview.md`: `WrittenStaging` / `UnwrittenStaging` stay listed, so gate 13 passes unless a new type is exported. Surface test `audit/test/surface.test.ts`: no new value export expected. Spec: `33-audit-pipeline.md`, ADR-QD-126 amendment, ADR-QD-161, ADR-QD-158, never-silent invariant rows, `25-inspection.md`, traceability, upgrade guide, changeset (`@qadi/audit` minor).

**v1.12 conflict: HIGH for `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, maybe `AuditWriteReport.ts`.** Phase 94 folds `unwrittenRow` into `AuditWriteOutcome.ts`. If v1.13 lands first, 94 rebases over the new variants; if 94 lands first, F6 edits the folded module.

#### F8. Bounded buffer in `decodeDecisionStream` (core, patch)

| Symbol | File:line | Change |
|--------|-----------|--------|
| Queue | `core/src/DecisionStream.ts:255` | **Modified**: `Stream.toQueue(frames, { capacity, strategy: "sliding" })` |
| Options | `:240-251` | **Modified**: optional `capacity?: number`, default `DEFAULT_LOG_CAPACITY` (`DecisionLog.ts:51`, 500), the server's own `PubSub.sliding` (`:207`). Validated like `makeDecisionLog` (positive integer, throws at the call site, `DecisionLog.ts:182-197`) |
| Doc | `:206-234` and `DecisionLog.ts:67` | **Modified**: "a reader slower than capacity loses the oldest it has not pulled" now holds on both ends |

**Hazard to prove first (the one real design risk in F8):** the sliding bound also applies *before* `synced`. The prelude (up to a server's whole backlog) can arrive in one chunk larger than `capacity`; `toQueue` offers the chunk to the queue before the consumer fiber takes anything, so the oldest backlog frames are dropped, `synced` (the newest) survives, and the reader treats a truncated backlog as the full past. That is silent loss, and ARCH-28 exists because of this class of defect. RED test: a prelude of `capacity + k` backlog frames in one chunk. If it reproduces, take the **pull-based fallback**: drain the prelude with `Stream.toPull` / `Stream.peel` (no buffer, no bound needed before `synced`), then run the live half through a `sliding` queue only after `synced`. Also record that `early` (`:258-259`) is an unbounded array bounded only by the server's backlog.

`decodeDecisionStream` is public and its options type is inline, so there is no new export name. `DecisionStream.tst.ts` and devtools `Source.tst.ts` pins stay. Patch (additive option). Spec: `26-decision-stream.md`, BEH-QD-203 (backlog absent vs empty, restated), never-lost-backlog invariant, traceability.

### Data flow changes

- **F1:** `leaf answer -> LEAF_VERDICTS outcome -> isUndetermined -> Trace.undetermined -> composite fold -> step (Deny row applies) -> Rules verdict`; the same bit rides `TraceSchema` to `SinkCodec`, `AccessDenied` and the hydration payload. `Predicate` gets `Judged { holds, cannot }`.
- **F2:** `Question -> questionKey -> Map<string, Trace>` plus single-flight `Map<string, claim>`; a key refusal bypasses both.
- **F3:** `read` consults `get(subject)` before it consults the seed slot.
- **F5 / F6:** `record: encode -> stage (staging breaker) -> trail permit -> write -> commit (staging breaker) -> one AuditWriteOutcome -> emit`.
- **F7:** `provider prop -> GateScopeContext.subject`; `registry subject -> useAtomValue`; disagreement maps outcomes to `Rechecking`.

## Build order and phase grouping (starts at Phase 100)

Order is driven by (1) a shared helper that must exist first (F4 before F1), (2) one fix relying on another being right (F5 before F6), (3) the v1.12 conflict surface, hot files last, (4) severity as a tiebreaker. No phase depends on v1.12 content, but several edit files v1.12 edits.

| Phase | Fix | Package | Class | Why here |
|-------|-----|---------|-------|----------|
| 100 | F4: fail-closed rule effect and scope | core | patch | Lands `effectOf` that F1's `step` reads, so F1 does not rewrite the same lines twice. Smallest blast radius, sets the three-reader test pattern. The `Walk.ts` edit is two lines |
| 101 | F1: undetermined deny row refuses | core | **Breaking minor** | Most severe. Shares `Walk.ts` (`step`, `deny`), `ShortCircuit.ts`, `Predicate.ts` with 100. Opens with the agreement-property RED test and a `toPredicate` column spike |
| 102 | F2: snapshot-keyed cache | core | patch | Independent of Walk. No v1.12 conflict (`DecisionCache.ts`, `SharedComputation.ts`, `Question.ts` are not on v1.12's list) |
| 103 | F3: seed spent on subject change | react | patch | Opens the subject-change test harness that 104 reuses. Hot with v1.12 93 / 99 |
| 104 | F7: `Rechecking` while the subject change is pending | react | patch | Shares `QadiProvider.test.tsx`, `09-react.md` and the harness with 103. Hot with v1.12 96 (`useGate.ts`) |
| 105 | F5: breaker keeps a live probe | audit | patch | Pure, no v1.12 conflict. Must precede F6, which instantiates the fixed breaker twice |
| 106 | F6: staging breaker | audit | **Breaking minor** | Reuses F5. Hot with v1.12 94 (`AuditWriteOutcome.ts`, `UnwrittenRow.ts`) |
| 107 | F8: bounded sliding buffer | core | patch | Lowest severity, additive, no file overlap. Last so a prelude-hazard fallback can take its own time |

**Files shared inside v1.13:** F4 + F1 (`Walk.ts`, `ShortCircuit.ts`, `Predicate.ts`, `Explanation.ts`; one phase would also be acceptable, but two keeps the Breaking change isolated and reviewable); F5 + F6 (`CircuitBreaker.ts`, `AuditDecisionSinkLive.ts`; F6 needs F5's transition); F3 + F7 (`QadiProvider.test.tsx`, `09-react.md`, `19-hydration.md`; different source files: `SeededQuestion.ts` vs `useGate.ts` / `QadiProvider.tsx` / `DecisionOutcome.ts`).

### v1.12 merge-conflict surface

v1.12 runs strictly 92 to 99 on `arch-wave-17`. Per its roadmap: 93 (hydration plan: `HydrationEvent.ts`, `HydrationEngine.ts`, `SeededQuestion.ts`), 94 (audit folds: `AuditEntry`, `HostBatch`, `AuditWriteOutcome` / `UnwrittenRow`), 96 (`GateKind` facts, `useGate.ts`), 97 (signature row: `LeafNeeds.ts` `HasSignature` row, `SignatureHistory.ts`, `PortAccess.ts`, `Walk.ts` `evaluateHasSignature`, Breaking), 98 (one leaf read keyed by tag: `PortAccess.ts`, `SignatureHistory.ts`, `Walk.ts` leaf arms), 99 (`SeededQuestion.ts`, `HydrationEvent.ts`, `DeveloperSignals.ts`).

| v1.13 fix | v1.12 phase | Files | Severity | Mitigation |
|-----------|-------------|-------|----------|------------|
| F1 | 97, 98 | `Walk.ts` leaf arms (`:196, :252, :268, :287`), `LeafNeeds.ts` | HIGH, mechanical | F1's leaf edits are one-liners (`deny` to `denyFor`) and the classification table is additive beside `isHeld`. 97 changes the `HasSignature` row's *parameters* but keeps its outcomes (`NoneOnFile` stays), so the table is unaffected. Plan F1's leaf-arm commit as its own mechanical commit so a rebase resolves it in one place |
| F4 | 98 | `Walk.ts:831` | LOW | Two lines. Do not touch `PortAccess.ts`; `ScopedLeaf.ts` is not on v1.12's list |
| F3 | 93, 99 | `SeededQuestion.ts`, `HydrationEngine.ts` | HIGH | Schedule after v1.12 merges, or keep the F3 diff inside `read` and `AnnounceState` only (no signature change) |
| F7 | 96 | `useGate.ts` | HIGH | Same: after 96, or keep the edit to the `outcome` line and the `GateScope` interface |
| F6 | 94 | `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts` | HIGH | After 94, or accept that 94's fold rebases over the new variants |
| F2, F5, F8 | none | `DecisionCache.ts`, `SharedComputation.ts`, `CircuitBreaker.ts`, `DecisionStream.ts` | none | Safe to run first |

**Shared spec registers conflict regardless of source:** CCR tail in `spec/README.md`, `spec/invariants.md`, `spec/traceability.md`, `index.yaml` files, `spec/overview.md`, `.changeset/`. These are append-style edits, so conflicts are textual. Id collision is handled: `scripts/next-id.mjs` allocates across worktrees and v1.12 holds a reserved block (CCR 491, ADR 212, BEH 835, INV 444). **Side effect of this research run:** I ran `next-id.mjs` once per kind to check state, and each call writes a reservation. It reserved ADR-QD-213, CCR-QD-492, INV-QD-445 and BEH-QD-836, which v1.13 should treat as its first ids (gaps are tolerated, duplicates are not). Do not run it again to "check".

**Recommended sequencing against v1.12:** run 100, 101, 102, 105, 107 first (low or no overlap), then rebase onto v1.12 once it is merged before 103, 104 and 106. If v1.12 will not merge soon, run them last and expect the HIGH rows above.

## Patterns to follow

1. **A closed table read by every interpreter** (`ShortCircuit.ts`): `effectOf` and `isUndetermined` are written once and read by `evaluate`, `toPredicate` and `explain`. The agreement property in `Predicate.test.ts` is what makes a disagreement visible.
2. **One RED test per phase on the phase base** (CONTEXT, AGENTS.md section 10): F1 = deny row over an `Unknown` relationship; F2 = in-place mutation; F3 = subject change before the first client answer, and `undefined` on logout; F4 = one test per out-of-union value; F5 = pure `step` over a claimed half-open past `resetTimeoutMillis`; F6 = a hung `stage` with the trail healthy; F7 = a child's effect under a pending subject; F8 = the prelude burst.
3. **Mutation re-taken on touched files** (CONTEXT): per-package Stryker configs (`stryker.devtools.mjs`, `stryker.react.mjs` pattern; the core and audit configs for F1, F2, F4, F5, F6, F8).
4. **A new variant means the full closed union** (owner memory): F6's `StageShed` / `CommitShed` extend `UnwrittenStaging` and `WrittenStaging`; `Match.tagsExhaustive` and TS2741 make the compiler find every site.

## Anti-patterns to avoid

- **Fixing F1 in `Walk.ts` alone.** `toPredicate` and `explain` then disagree with `evaluate` again (INV-QD-018), which is how F4's bug arose.
- **Normalising the effect only at the final branch (F4).** An unknown-effect row under `DenyOverrides` is not decisive, so an earlier `Permit` row still wins. Normalise per row, once.
- **Adding a `Predicate` member for "undetermined".** Breaks both predicate packages and every exhaustive consumer; use the complement identity or refuse.
- **Restructuring `PortAccess.ts` or `SeededQuestion.ts` in a v1.13 phase.** Those are v1.12's files.
- **Reading `AsyncResult` state in `useGates` (F7).** `DECISION_READ_BUDGET` refuses it outside two files; add the helper in `DecisionOutcome.ts`.
- **A render-phase write in `QadiProvider` (F7).** Ticket 34 reverted exactly that and found a hang.
- **`Effect.orDie`, `Date.now`, hand-built port errors in tests** (AGENTS.md section 6): F5 and F6 tests use `TestClock` and `AuditTrailPortTest` / `AuditStagingPortTest` with `AuditPortReply`, not hand-written failing layers (`PORT_DOUBLE_BUDGET`).

## Scaling considerations

| Concern | Small | Large / adversarial |
|---------|-------|---------------------|
| F2 cache lookup | one serialization per lookup | app-wide cache with client-controlled fields: native `Map` ends the collision flood; cost is serialization O(question size), bench before memoising |
| F1 deny rows | one extra optional field | `FirstApplicable` predicate is already O(n^2) conjuncts; `cannot` formulas add to it for Deny rows only |
| F6 hung staging store | N decisions each wait `storeCallTimeout` until `failureThreshold` failures, then shed; one probe per `resetTimeoutMs` | a staging store flapping at the reset boundary costs one timeout per window |
| F8 slow reader | bounded at `capacity` frames | a hostile server can still grow `early` before `synced`; recorded, not in scope |

## Integration points

| Boundary | Communication | Notes |
|----------|---------------|-------|
| core `Trace` to `@qadi/react` `HydrationEngine`, `@qadi/http` `AccessDenied`, `SinkCodec` | `TraceSchema` struct | F1's one wire change; the hydration payload version (`PAYLOAD_VERSION = 2`, `HydrationEngine.ts:121`) needs a decision: bump, or accept an optional field |
| core `Predicate` to `predicate-sql`, `predicate-prisma` | `Predicate` union | F1 must not add a member; run both packages' differential tests against `evaluatePredicate` |
| core `Simplify` to F1 | `simplify` equivalence | Re-state over (allowed, undetermined) |
| audit `AuditWriteOutcome` to host `onOutcome` | public closed unions | F6 is Breaking for exhaustive matchers |
| react `SeededQuestion` to `QadiAtoms` `subject` | atom read | F3 adds one dependency edge |
| devtools, testing, examples, apps | read `Trace`, `Replay`, `Inspect`, audit outcomes | The audit did not read these (CONTEXT). F1 and F6 change values they consume: run their suites, and `examples/nextjs-newsroom/src/domain/policies.ts` (uses `denyWhen`) |

## Pitfalls specific to integration (feed PITFALLS.md)

1. **F1's blast radius is wider than the finding.** Because `ValueAbsent` counts as undetermined, `denyWhen(hasAttribute("status", eq("suspended")))` now refuses every subject with no `status` attribute, and `denyWhen(hasResourceAttribute("legalHold", eq(true)))` refuses every resource without `legalHold`. That is the decided behaviour (CONTEXT), and it makes the spec's own `15-rules.md:220` example refuse for ordinary data. Every `denyWhen` in `Rules.test.ts`, `Evaluate.test.ts`, `Predicate.test.ts`, `Explanation.test.ts`, `Simplify.test.ts`, `TraceAlignment.test.ts`, devtools `Remedies` / `Inspect` tests, `features/step-definitions/RuleTableWhenSteps.ts` and the example app needs a pass. Authors must write the deny condition so an absent value is answered (for example guarded by `exists`); the upgrade guide has to say so. Flag for discuss: confirm `ValueAbsent` stays in the set.
2. **F1 and `simplify`:** see the F1 table.
3. **F2 key cost:** serialising the policy per lookup.
4. **F8 prelude truncation:** see the hazard.
5. **F6 is Breaking** although CONTEXT lists it as a patch.
6. **F3 "hydrate refused" bullet:** the provider is not an argument to `hydrate`.
7. **`next-id.mjs` writes a reservation on every call.**

## Sources

- `.planning/milestones/v1.13-CONTEXT.md`, `.planning/PROJECT.md`, `AGENTS.md` (read in full).
- Code read at the base: `core/src/Walk.ts`, `ShortCircuit.ts`, `ScopedLeaf.ts`, `LeafNeeds.ts`, `Predicate.ts`, `Explanation.ts`, `Decision.ts`, `DecisionCache.ts`, `SharedComputation.ts`, `Question.ts`, `PortKey.ts`, `Compare.ts`, `Matcher.ts`, `DecisionStream.ts`, `DecisionLog.ts`; `audit/src/CircuitBreaker.ts`, `AuditDecisionSinkLive.ts`, `AuditWriteOutcome.ts`, `AuditWriteReport.ts`; `react/src/SeededQuestion.ts`, `QadiProvider.tsx`, `useGate.ts`, `DecisionOutcome.ts`, `RegistryOwner.ts`, `HydrationEngine.ts`, `QadiAtoms.ts`; `predicate-sql` and `predicate-prisma` headers.
- `effect@4.1.2/src` (paths in the native-module table): `Hash.ts`, `PrimaryKey.ts`, `Stream.ts`, `Queue.ts`, `Semaphore.ts`, `Effect.ts`, `Match.ts`, `Data.ts`, `Schema.ts`, `Arbitrary.ts`, `reactivity/Atom.ts`, `reactivity/Hydration.ts`, `MutableHashMap.ts`, `Cache.ts`.
- v1.12 plan: `git show arch-wave-17:.planning/ROADMAP.md` (read-only; phases 92 to 99).

---
*Architecture research for: v1.13 Audit Fixes*
*Researched: 2026-11-27*
