# Project Research Summary

**Project:** Qadi, milestone v1.13 "Audit Fixes" (eight findings F1-F8; phases start at 100)
**Domain:** in-place defect fixes in an Effect v4 authorization monorepo (`@qadi/core`, `@qadi/react`, `@qadi/audit`, plus `@qadi/devtools` `Source.ts`)
**Researched:** 2026-11-27 (worktree `audit-fixes`, base `d2cc3e06`; overwrites the v1.11 file)
**Confidence:** HIGH for current behaviour and the Effect 4.1.2 surface (source read, probes run); MEDIUM for F1's `toPredicate` column parity, F6's commit leg and F8's prelude hazard (each needs a spike or RED test before the design is committed).

## Executive Summary

This is not a product build. It is eight fail-open or availability defects found by a whole-repo audit, each fixed in place, each opening with a regression test that is RED on the phase base. No dependency, version or config changes (effect 4.1.2, react-dom 19.3.1, fast-check 4.10.2 as installed). Effect has no circuit-breaker and no three-valued-logic module, and its `Hash`/`HashMap`/`Cache`/`RcMap` family is exactly the thing F2 must leave (identity-cached hash, unseeded string hash). The fixes lean on modules the code already uses: `Match`, `Data.taggedEnum`, `Ref.modify`, `Stream.toQueue`, `Atom`, `useAtomValue`, `canonicalKey`.

The recommended approach is to keep the architecture's order (F4, F1, F2, F3, F7, F5, F6, F8 as phases 100-107) and apply one rule everywhere: one closed fact, written once, read by every interpreter (`evaluate`, `toPredicate`, `explain`), so a disagreement is a compile error or a failing agreement property rather than a third audit. The four researchers agree on the load-bearing points: F4's normaliser must exist before F1; F2 must replace the `HashMap` in `SharedComputation` as well as in `DecisionCache`; F3's seed check lives in `read`; F7 compares with `subjectEquivalence`, never `===`; F5 must precede F6; F8's `sliding` strategy can eat the backlog prelude.

The main risks: (1) F1's blast radius, because treating an absent attribute as "undetermined" turns the library's own `denyWhen(hasAttribute("status", eq("suspended")))` pattern into "refuse everyone who lacks the attribute" (OPEN OWNER DECISION below); (2) F1's `toPredicate` parity, which the two-valued `Predicate` ADT cannot express without a spike; (3) two findings the context calls patches are actually Breaking (F6 for sure; F1's wire field if kept); (4) five of eight phases edit files the parallel v1.12 branch (`arch-wave-17`, phases 92-99) is rewriting. Mitigation: decision records before code, RED tests that name the exact failing case, agreement properties whose generators draw the failing shape, and sequencing the low-conflict phases first.

## OPEN OWNER DECISION (do not start F1 code until resolved)

**Does `ValueAbsent` (and `NoneOnFile`) inside a Deny row count as "undetermined" and therefore refuse?**

- CONTEXT lists Unknown, ValueAbsent, ReferenceAbsent, Incomparable and NoneOnFile as "could not establish". Port answers (`Unknown`) are rare; an absent attribute is the normal case for a sparse flag.
- If ValueAbsent stays in, `denyWhen(hasAttribute("status", eq("suspended")))` refuses every subject lacking `status`. This breaks `spec/behaviors/15-rules.md:220` as written, the website `rule-tables.md` page (`locked`), `sealedRows` in `features/step-definitions/PredicateWhenSteps.ts:44` and the `Predicate.test.ts:781-870` cases, README and the newsroom example. Authors must guard with `exists`.
- FEATURES recommends: ValueAbsent counts, with `Exists` as the one exception (its `ValueAbsent` is the answer, `Matcher.ts:681-682`), determinedness defined as a function of (matcher tag, verdict) stated once beside `LEAF_VERDICTS`, plus a documented `exists`-guard idiom and an upgrade-guide entry. XACML `MustBePresent=true` is the precedent. PITFALLS recommends recording a per-outcome table in a new ADR first and warns that `NoneOnFile` conflates "no port wired" with "nobody signed yet" (`SignatureHistoryNone`).
- Both are options for the owner, not resolved here. The F1 discuss step must produce the per-outcome table (outcome, undetermined for a Deny row yes/no, why) with this case in front of the owner.

## Key Findings

### Recommended Stack

No stack change. The facts a planner needs are traps, not choices (STACK.md).

**Core technologies and what each fix relies on:**
- `canonicalKey` (`PortKey.ts:144`, injective, never throws, returns `Result<string, KeyRefusal>`) plus a native `Map`: F2 snapshot key; V8 seeds string hashing, Effect's `Hash.string` does not.
- `Match.tagsExhaustive` / closed `Record` tables: the F1 classification and F4 normaliser (no new `switch`; `SWITCH_BUDGET` is exact).
- `Ref.modify`, `Effect.acquireUseRelease`, the pure `step(rules)(state, event, now)`: F5/F6 breaker, one transition function, two instances.
- `Stream.toQueue(s, { capacity: n, strategy: "sliding" })` (`Stream.ts:21112`): F8. `{ capacity: n }` alone is `"suspend"`, back-pressure, not a bound on loss.
- `useAtomValue(atoms.subject)` (`@effect/atom-react` `Hooks.ts:98-102`, a `useSyncExternalStore` snapshot): F7 render-phase read with no write.
- `Atom.readable`/`withEquality`/`AsyncResult`: F3, already used.

**Six traps that change a plan** (STACK.md): F8 sliding can drop `synced`; F2 stale hit is the identity-cached hash AND shared-reference equality, so only a lookup-time snapshot fixes it, and `SharedComputation`'s `HashMap` must go too; `canonicalKey` refuses every class instance (ORM entities, `URL`), so "don't cache" is common for entity-passing hosts; an uninterruptible store call outlives `timeoutOption` (1503 ms for a 100 ms timeout in a probe), so F5 cannot delete the age-out for a claimed probe on the assumption `bounded` always works; F7's subject is often a fresh object each render; F3's naive `get(subject)` breaks the first frame when the subject is initially `undefined`.

### Effect module used / why not (per fix; owner rule: Effect-native first)

| Fix | Effect module used | New code, and why the nearest module does not fit |
|-----|--------------------|---------------------------------------------------|
| F1 | `Schema.optional` (if the Trace field is kept), `Match.tagsExhaustive`, `Arbitrary.schema` (optional, unstable; check `HasCustom` and port leaves are generated, else fast-check) | `isUndetermined` closed `Record<LeafOutcome, boolean>` beside `isHeld` in `LeafNeeds.ts`. `Option`/`Result` do not fit a public two-valued `Trace.allowed`; a `Record` not `Match.exhaustive` because it runs per leaf per evaluation |
| F2 | `PrimaryKey` as the convention only; native `Map` for storage | `questionKey` over `canonicalKey`. `Cache`, `RcMap`, `HashMap`, `MutableHashMap`, `Data.Class`, `Equal.byReference` all key by `Hash`/`Equal`: same two bugs |
| F3 | `Atom.readable`, `withEquality`, `keepAlive`, `AsyncResult` (already used) | one `spent` flag in the existing per-registry `AnnounceState`. `effect/reactivity/Hydration` has no subject binding and no untrusted decode (ADR-QD-039) |
| F4 | `Schema.is` considered, rejected (hot path; the rule is `!== "Permit"`, not membership); existing closed-table idiom (`ShortCircuit.ts`) | `effectOf` / `isAnyScope` one-liners |
| F5 | `Ref.modify`, `acquireUseRelease`, `Match.type`, `Data.TaggedClass` | one changed arm in `observeState` and a release on every exit. `Semaphore` cannot express a generation-stale `Release` or a reset timer |
| F6 | same `makeCircuitBreaker`, `Effect.timeoutOrElse`/`timeoutOption`, `Effect.exit`, `Data.taggedEnum` | `StageShed`/`CommitShed` variants. `Semaphore.withPermitsIfAvailable` is a bulkhead (no Open state); use only if a staging concurrency cap is wanted |
| F7 | `useAtomValue`, `Atom.withEquality` via `subjectsEqual`/`subjectEquivalence`, `Data.taggedEnum` | `awaitingSubject(outcome)` in `DecisionOutcome.ts` |
| F8 | `Stream.toQueue` sliding; `Queue.sliding`; `Stream.toPull` / `Stream.peel` as the fallback for the prelude | one optional `capacity` option |

### Expected Features (behaviour each fix must establish)

**Must have (each is one RED-first regression test, then green):**
- F1 evaluate + explain: a Deny row whose condition cannot be established refuses (Breaking). `DenyOverrides` and `FirstApplicable` stop at an undetermined Deny row; `PermitOverrides` outcome unchanged but the reason must name the undetermined row; an undetermined Permit row stays "not applying" (else an unwired owner lookup locks out every member).
- F4: `effect !== "Permit"` denies, `scope !== "Any"` is Resource; one normaliser read by `step`, `compileTree`, `formulaFor`, `explain`, devtools `Remedies`/`PortReading`; `explain` must not throw on a non-string effect.
- F2: snapshot-keyed cache; refusal means run the walk uncached and report `"miss"`; hash-flood test; in-place mutation RED for resource and `subject.attributes`.
- F3: seed spent on id mismatch and on defined to `undefined`; still served for `undefined` then X at mount; X to Y to X does not resurrect.
- F7: `Rechecking` while prop and registry subject differ, for every surface (`Can`, `useCan`, `useProjected`, `useCans`, `useQuestions`, `useDecisionSuspense`, gate registry state).
- F5: a claimed probe is not abandoned before its own bound; unclaimed half-open still ages out; `Duration.infinity` documented.
- F6: staging gets its own breaker; commit counted on it; a record is never silently dropped (trail shed + staging shed is `Lost`, reported).
- F8: bounded live buffer matching the server's `PubSub.sliding`; capacity validated as a positive integer.

**Should have (same milestone, after the above are green):** F1 column-leaf undetermined in `toPredicate` and the renderers (decision C or R); F3 provider-side refusal; F2 bench and `ab.sh` A/B; F8 `Source.ts` queue and `early` array.

**Defer / record only:** `not(...)` laundering undeterminedness (ADR-QD-020, pinned with a test, not changed); composite-matcher inner absence (D-08-b); undetermined Permit row ahead of an applying Permit under `FirstApplicable`; the O(N^3) obligation merge; `subject(...)` refs ignoring `AttributeResolver`; `@qadi/devtools`, `@qadi/testing`, `examples/`, `apps/` were not audited.

### Architecture Approach

All eight fixes sit on existing seams. A closed table is read by every interpreter (`ShortCircuit.ts` pattern): `effectOf` and `isUndetermined` are written once. Rules walk correctness rests on one shared `step` serving sequential and concurrent paths, deciding row chosen by index (ADR-QD-023, ADR-QD-026). The breaker stays a pure transition function with `Ref.modify` as the single writer (INV-QD-052).

**Major components touched:**
1. `Walk.ts` (`step`, `deny`, `stepAllOf`, `finishAnyOf`), `ShortCircuit.ts`, `LeafNeeds.ts`, `ScopedLeaf.ts`, `Predicate.ts`, `Explanation.ts`, `Simplify.ts`: F4/F1.
2. `DecisionCache.ts`, `SharedComputation.ts`, `Question.ts` (doc): F2.
3. `SeededQuestion.ts` (`read`, `AnnounceState`): F3. `QadiProvider.tsx`, `useGate.ts`, `DecisionOutcome.ts`: F7.
4. `CircuitBreaker.ts`, `AuditDecisionSinkLive.ts`, `AuditWriteOutcome.ts`, `UnwrittenRow.ts`, `AuditWriteReport.ts`: F5/F6.
5. `DecisionStream.ts`, devtools `Source.ts`: F8.

### Critical Pitfalls (top, with prevention)

1. **F1 blast radius (ValueAbsent in deny rows)**: see the open owner decision. Prevention: per-outcome ADR table first; RED per leaf tag; docs and example sweep.
2. **F1 order-dependence**: `AllOf` stopping at the first denial makes "undetermined" order-dependent. Recommended (ARCHITECTURE, FEATURES): conservative first-denial provenance, never evaluate past a child (exact Kleene would spend port calls INV-QD-005 forbids and break the `toPredicate` "asks no port the evaluator would not" rule). PITFALLS leans Kleene. Decide in the F1 ADR; add a concurrent-equals-sequential trace-equality matrix (3 combining x {deny, permit} x {undetermined, applies}) and keep `Not` unchanged.
3. **F1 `toPredicate`**: encoding undetermined as a `FALSE` constant flips to TRUE under `negate` and re-opens the fail-open in SQL. No new `Predicate` tag (breaks `predicate-sql`/`predicate-prisma`); generators must draw undetermined answers inside Deny rows or the agreement properties never exercise the fix (INV-QD-018 was broken three times that way).
4. **F4 one fact, many readers**: fixing `Walk.ts:831` alone leaves `step`'s decisive test, `compileTree`, `formulaFor`, `explain` (`row.effect.toLowerCase()` throws), devtools `Remedies:391` and two different scope predicates (`isResourceScoped` vs `isAnyActedLeaf`). Normalise per row, once.
5. **F2 cost and completeness**: `canonicalKey` over the whole question per lookup, exponential for shared sub-trees (`allOf([x,x,x])`); `SharedComputation` `HashMap` survives unless replaced; `CacheOutcome` is closed and a wire schema, so a refusal reports `"miss"`, not a fourth word.
6. **F5/F6 probe lifetime**: a probe spans stage plus write today (2 x `storeCallTimeout`); F6 moves stage out of the trail permit. Derive the bound in one place. Two breakers share one metric series unless separated. A leaked staging probe wedges staging half-open.
7. **F8 prelude**: sliding evicts the oldest, which before `synced` is the backlog; `Source.ts` has its own `Queue.unbounded` and `early` is an unbounded array.
8. **Tests that cannot fail**: a bare negative tstyche pin on an `Effect`, a one-tick hide-and-show, F5 with the default 30 s reset, F7 without StrictMode, F8 asserting wall-clock. Every RED test names the exact failing case, runs under `TestClock`, and the failing message is recorded.

## Corrections to v1.13-CONTEXT.md

Research overrides or sharpens the context file in these places. The roadmapper should treat these as the current plan.

1. **F6 is Breaking, not a patch.** New closed-union arms `StageShed` (on `WrittenStaging` and `UnwrittenStaging`) and `CommitShed` (on `WrittenStaging`) in public closed unions that `onOutcome` consumers match exhaustively, a new `UnwrittenRow` word, new `StagingLabel` words, and a second breaker metric. Owner rule (full closed union, compatibility not the tiebreaker) applies. `@qadi/audit` minor plus upgrade guide. CONTEXT's "F1 is the only Breaking change" is wrong.
2. **F2 reaches `SharedComputation`.** Its in-flight `HashMap` (`:159,165,434,447`) must also become a native `Map` (K = string), or the single-flight table stays on unseeded `Hash` and the flood survives. `DecisionCache`'s `insertionOrder` `Chunk` is deleted (Map iterates in insertion order). "Don't cache on refusal" must keep the closed `CacheOutcome` and report `"miss"` for an unkeyable question (class instances are refused, so this is common). Bench first; consider a per-policy-object memo (`const WeakMap`, so `MODULE_STATE_BUDGET` is unaffected). State that mutation during a walk is out of contract.
3. **F8 sliding alone can truncate the backlog.** The prelude (backlog up to `DEFAULT_LOG_CAPACITY` = 500, then `synced`) goes through the same queue. Bound only the live half; drain the prelude with `Stream.toPull`/`Stream.peel` (no bound before `synced`), then run the live half through `{ capacity, strategy: "sliding" }`. Also bound `@qadi/devtools` `Source.ts`'s own `Queue.unbounded` (`:167-170`) and the `early` array; the audit did not read devtools. Prove the hazard with a RED test (`capacity + k` backlog frames in one chunk) before choosing the fallback. Whether a drop is silent or counted is a decision (FEATURES: parity with the server, silent; PITFALLS: report it; `Queue` has no drop hook in 4.1.2).
4. **F3 enforcement point is `read`.** `hydrate` cannot see the provider's subject (not an argument; `initialValues` are opaque on purpose, ADR-QD-039/149). Treat the `read` rule as the enforcement of "hydrate against a differing provider is refused", with one test through `QadiProvider`; confirm at discuss. An initially-`undefined` subject must still serve the seed; only "defined and different" and "defined then `undefined`" spend it. Keep the `spent` flag in `AnnounceState`, decide whether a recycle clears it (spent-forever is the safe reading), and add no `AsyncResult` tokens (`DECISION_READ_BUDGET`). `stryker.react.mjs` does not mutate `SeededQuestion.ts`: put the pure spend rule in a mutated file or extend the list.
5. **F7 compares with `subjectEquivalence`, mapping beside `outcomeOf`.** Never `===` (a fresh equal subject each render would show `Rechecking` forever and churn the context value). Hold the prop in a stable holder in `gateScope`. Map every non-`Pending` outcome to `Rechecking` while pending (`Denied`/`Failed` of the old subject are equally invalid). `awaitingSubject` lives in `DecisionOutcome.ts` (the budgeted file, also mutated by `stryker.react.mjs`). Read the registry's subject with a subscribed `useAtomValue`, not `registry.get`. Run under StrictMode, `<Activity>`, SSR, and the newsroom e2e ticket 34 bisected.
6. **F5 probe bound: two designs, pick one at discuss.** (A, ARCHITECTURE) no age-out for a claimed probe plus release on every exit of `withPermit` (not only `Exit.isFailure`), relying on `bounded`'s `storeCallTimeout`. (B, STACK/FEATURES/PITFALLS) `StateHalfOpen` gains a closed `Unclaimed | Claimed { at }` and `Rules` gains `probeBoundMillis`, derived inside the sink from `storeCallTimeout` (never a user knob); claimed age-out at `now - claimedAt >= probeBoundMillis`. Recommendation: **B**, because an uninterruptible adapter outlives `timeoutOption` and a probe that never settles must still be released, else the breaker wedges half-open (same symptom, different cause); A is simpler but leaves a wedge reachable. Either way: stated behaviour for `Duration.infinity` (no claimed age-out; finalizer is the only release; no `Infinity - x` arithmetic), a pure RED test over `step` with a clock argument, exact-boundary table rows, mutation re-taken (`stryker.audit.mjs`).
7. **F1 undetermined bit: researchers disagree; flag for the F1 discuss step.** ARCHITECTURE: optional `undetermined?: true` on `Trace` (`Schema.optional`; `TraceSchema` is the one wire edit; Breaking because strict decoders with `onExcessProperty: "error"` reject it; needs a decision on `PAYLOAD_VERSION = 2` / `WIRE_VERSION = 2`, `TraceOracle.ts` "do not improve", `TraceDiff`, `TraceKey`, `renderTrace`). FEATURES agrees (first-class on `Trace`, because INV-QD-040 needs the inspector to show "could not establish" without parsing `reason`). PITFALLS: do not change `Trace`; carry the bit in the walk's return and the existing `reason` text, leaving the wire byte-identical. **Recommendation: put it on `Trace`** (the mark must travel through `AllOf`/`AnyOf`/`Obliged`/`Labeled`/nested `Rules`, and a walk-private return allocates per node on the hottest path), as an optional omitted-when-absent field, with an explicit wire-version statement and the oracle, diff, key and render edits in the same phase. No identity `WeakSet<Trace>` side table (`makeDecision` copies the root). Reject the wire change only if the owner says so.
8. **F1 `toPredicate` column parity: spike required.** Option C: a `Judged { holds, cannot }` pair (no new `Predicate` member; `cannot(Compare(op,c,v)) = and(negate(c), negate(complement(c)))`, Eq/Neq and Gte/Lt complements; `DenyOverrides = and(negate(or(denyApplies)), or(permits))` with `denyApplies = or(holds, cannot)`), or a new ADT form rendered or refused by the renderers. Option R: refuse a Deny row whose condition contains an undetermined-capable column leaf with a new `PolicyNotTranslatable` reason (honest per ADR-QD-024, ships the rest first, but removes the main row-level use). The C identity is MEDIUM confidence: the spike must render it through `predicate-sql` and `predicate-prisma` and run `evaluatePredicate` against `evaluate` on generated policies. A SQL NULL arrives as `null`, which `Compare.ts` treats as present, so for SQL only a missing key and non-finite or non-number cells are undetermined, which makes C cheaper than it looks. Fall back to R if the spike fails.
9. **F1 other:** `Simplify.ts` rewrites that replace a condition with a constant can turn an undetermined deny row into established-false (restate INV-QD-024 over (allowed, undetermined)); `Obliged`/`Labeled` copy the child's mark; `Not` is pinned unchanged. `HasRelationship`, `HasSignature`, `HasCustom` and `Obliged` are already refused by `compileTree`, so `toPredicate` work concerns attribute, unscoped acted and column leaves only.

## Implications for Roadmap

Eight phases, numbered from 100, one per finding. F4+F1 may merge and F5+F6 may merge; keeping them separate isolates the Breaking changes and lets F6 take its own time. The ordering respects: a shared helper first (F4 before F1), one fix relying on another (F5 before F6), v1.12 conflict surface (hot files last), severity as the tiebreaker.

### Phase 100: F4, fail-closed rule effect and leaf scope (core, patch)
**Rationale:** lands `effectOf` that F1's `step` reads, so F1 does not rewrite the same lines twice; smallest blast radius; sets the three-reader test pattern.
**Delivers:** `effectOf`/`isAnyScope` beside `ShortCircuit.ts`; `step` and the deciding branch read it; `compileTree`, `formulaFor`, `explain` (names an out-of-union effect verbatim, as `combiningText` does), devtools `Remedies:391` and `PortReading:67` read it; `isResourceScoped` becomes `!== "Any"` and `Explanation.ts:395/402/418` agree. Do not edit `PortAccess.ts` (v1.12 97/98).
**Pitfalls:** 4 (all readers); normalise per row so an unknown-effect row under `DenyOverrides` is decisive.
**Tests:** one per value (`"Xor"`, `"toString"`, `"__proto__"`, number, `undefined`) x evaluate/toPredicate/explain; build values via `JSON.parse(JSON.stringify("Xor"))`, never `as`.

### Phase 101: F1, undetermined deny row refuses (core, Breaking minor)
**Rationale:** most severe; contradicts ADR-QD-023; depends on F4; opens with the agreement-property RED test and the column spike.
**Delivers:** per-outcome ADR table (after the owner decision); `isUndetermined` closed table; `Trace` mark (correction 7); `denyFor` leaf helper; `stepAllOf`/`finishAnyOf`/`Obliged`/`Labeled` propagation; `step` changed once (serves sequential and concurrent); `explain` wording and aligned-trace "could not be established" state; `Simplify` re-check; `toPredicate` per the spike; amend ADR-QD-023 (the line-199 claim becomes true), note in ADR-QD-020, INV-QD-017/018/020/024/029/031/040/058, `15-rules.md`, `09-acl.md`, `16-predicates.md`, `31-predicate-compilation.md`, `18-explanation.md`, traceability, `@qadi/core` minor, upgrade guide, docs and example sweep.
**Pitfalls:** 1-3, 5, 6, hot-path cost (free determined path; `ab.sh` A/B against the phase base, not one noisy `pnpm bench`).
**Split suggestion:** plan 1 decision record plus RED; plan 2 walk; plan 3 explain/simplify; plan 4 toPredicate (spike gate); plan 5 spec/docs sweep. Make the leaf-arm `deny` to `denyFor` edits one mechanical commit so the v1.12 97/98 rebase resolves in one place.

### Phase 102: F2, snapshot-keyed decision cache (core, patch)
**Rationale:** independent of Walk; no v1.12 conflict.
**Delivers:** `questionKey` over `canonicalKey`, taken once and synchronously at the top of `getOrCompute`; `entries: Map<string, Trace>`, `Chunk` deleted; `SharedComputation` on `Map<string, ...>`; refusal runs the walk uncached and reports `"miss"`; `Question.ts` INV-QD-030 paragraph replaced by the snapshot rule; `21-decision-cache.md`, INV-QD-030/025/033.
**Pitfalls:** F2 cost and completeness. Bench first (per-policy `WeakMap` memo is an option; a size cap yields refusal); depth-20 shared-node test bounded.

### Phase 103: F3, seed spent on subject change (react, patch)
**Rationale:** opens the subject-change test harness that F7 reuses. HIGH v1.12 conflict (93/99): keep the diff inside `read` and `AnnounceState`, no signature change; rebase after v1.12.
**Delivers:** `spent`/`sawSubject` in `AnnounceState`; `read` takes `get(subject)`; INV-QD-022 restated; BEH-QD-151; graph-level tests plus one through `QadiProvider`; render-sequence tests shown unchanged (`QadiProvider.test.tsx` pins them).

### Phase 104: F7, Rechecking while a subject change is pending (react, patch)
**Rationale:** shares harness and `09-react.md` with 103. HIGH v1.12 conflict on `useGate.ts` (96).
**Delivers:** `GateScope.subject` through a stable holder; `useGates` subscribed read of `atoms.subject`; `awaitingSubject` in `DecisionOutcome.ts`; amend BEH-QD-067's "accepted one-frame window" text, INV-QD-094/046/028; StrictMode/Activity/SSR/inline-subject tests; `DECISION_READ_BUDGET` unchanged; newsroom e2e re-run.

### Phase 105: F5, breaker keeps a live probe (audit, patch)
**Rationale:** pure, no v1.12 conflict; must precede F6.
**Delivers:** per correction 6 (recommend design B); release on every exit; header and `withPermit` docs rewritten; ADR-QD-158 amendment, INV-QD-052, BEH-QD-251; mutation re-taken.

### Phase 106: F6, staging breaker (audit, Breaking minor)
**Rationale:** reuses F5's fixed transition. HIGH v1.12 conflict (94 folds `unwrittenRow` into `AuditWriteOutcome.ts`): schedule after 94 or accept 94 rebasing over the new variants.
**Delivers:** second `makeCircuitBreaker` instance with its own metric (`qadi_audit_staging_circuit_breaker_transitions_total`, declared once, row in `25-inspection.md`; a label on the existing metric was rejected, and a second `Metric.frequency` with the same id and another description reads zero); `stageEntry` under its own permit, out of the trail permit (trail bound drops to 1 x `storeCallTimeout`); commit as its own staging-breaker attempt; `StageShed`/`CommitShed`/`UnwrittenRow` word/report arms; 3x3 breaker-state matrix; never-silent property (`AuditLostAgreement.test.ts`); BEH-QD-251/252/578-580, INV-QD-051/052/335/341, ADR-QD-056/126/158/161, upgrade guide, `@qadi/audit` minor.
**Alternative:** FEATURES suggests F5+F6 as one phase (F6 decides what a probe contains, F5 needs the bound); ARCHITECTURE keeps them separate. Recommendation: separate, F5 first with the bound a parameter.

### Phase 107: F8, bounded live buffer (core, patch)
**Rationale:** lowest severity, additive, no file overlap; last so the prelude fallback can take its own time.
**Delivers:** per correction 3: prelude via `Stream.toPull`/`peel`, live half `sliding`, optional validated `capacity` (default `DEFAULT_LOG_CAPACITY`), `early` and devtools `Source.ts` bounded; BEH-QD-201/203/314/349, `26-decision-stream.md`.

### Phase Ordering Rationale

- F4 before F1 (shared effect normaliser); F5 before F6 (shared transition); F3 before F7 (both touch the provider's subject handling; F7's mapping must not re-serve a seed during the pending window).
- Sequencing against v1.12: run 100, 101, 102, 105, 107 first (F2/F5/F8 no conflict, F4 low, F1 high-mechanical on 97/98), then rebase onto v1.12 before 103, 104, 106 (HIGH on 93/99, 96, 94). If v1.12 will not merge soon, run those three last and expect conflicts in `SeededQuestion.ts`, `useGate.ts`, `AuditWriteOutcome.ts`.
- Shared spec registers (`spec/README.md` CCR tail, `invariants.md` Change History line plus version, `traceability.md`, `overview.md`, `index.yaml`, `.changeset/`) conflict textually regardless. Reserved first ids for v1.13: ADR-QD-213, CCR-QD-492, INV-QD-445, BEH-QD-836 (v1.12 holds 212/491/444/835). Reserve further ids with `scripts/next-id.mjs` at each phase start; gaps are tolerated, duplicates are not.

### Research Flags

Needs deeper research or a spike during planning:
- **Phase 101 (F1):** spike for `toPredicate` column parity (C vs R) rendered through both predicate packages with a differential property; owner decision on ValueAbsent; propagation rule (first-denial provenance vs Kleene); Trace wire decision and `PAYLOAD_VERSION`/`WIRE_VERSION` statement.
- **Phase 102 (F2):** bench for key cost (`DecisionCache.bench.ts` hit rows, `scripts/bench/ab.sh`, +5% per workload / +2% geomean gate) before choosing whether to memoise the policy part.
- **Phase 106 (F6):** commit-leg design (own permit vs shared), metric shape, whether to add public staging option fields (public API: `SinkOptionChecks.ts`, `InvalidAuditSinkOption`, api-surface gate).
- **Phase 107 (F8):** RED reproduction of the prelude hazard decides sliding-only vs pull-based fallback; drop-reporting decision.
- **Phase 105 (F5):** pick design A or B at discuss.
- Every phase: RED test on the phase base with the failing assertion recorded.

Standard patterns (skip phase research): Phase 100 (F4, pattern set by `effectiveCombining`); Phases 103 and 104 once the harness exists (run render-sequence and lifecycle suites first); Phase 105 (pure `step`, no `TestClock` needed for the table rows).

### Cross-cutting rules (house-style budgets, all exact and bidirectional)

`UNTRACED_BUDGET` (`evaluateAllOf/AnyOf/Rules` stay `fnUntraced`; no new `fnUntraced`), `SWITCH_BUDGET` (no `switch` added or converted), `MODULE_STATE_BUDGET` (memo is a `const WeakMap`), `DECISION_READ_BUDGET` (react), `METRIC_ID_LITERAL_BUDGET` and `[metric-table]` (F6), `NOT_CALLABLE_PIN_BUDGET` (a bare negative pin on an `Effect` passes whatever the arguments: use `Params<F>`), `PORT_DOUBLE_BUDGET` (scripted ports and `AuditTrailPortTest`/`AuditStagingPortTest`, no hand-built failing layers), `UNTRUSTED_DECODE_BUDGET` (no new decode tokens), no `as`, `!`, `any`, `Date.now`, `async`, `Effect.orDie` on evaluation paths. New variants mean the full closed union; a tri-state as `unknown`/`Record<string, unknown>` is rejected. Behaviour changes carry the whole spec chain (behaviour, invariant, traceability, `overview.md`) in the same change; name gates by command, never number. Mutation is re-taken per touched package, killed with exact-boundary rows, never labelled EQUIVALENT. Nothing is released, published or merged.

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | HIGH | Installed effect 4.1.2 and react-dom 19.3.1 source read; probes for stale hit, `canonicalKey` refusals, hash collisions, `Initial` persistence, uninterruptible timeout |
| Features | HIGH / MEDIUM | HIGH for current Qadi behaviour, Cedar and OPA (official docs); MEDIUM for XACML combining pseudocode (Table 4 read, Appendix C from memory) and for the shape of fixes |
| Architecture | HIGH / MEDIUM | HIGH for F2, F4, F5, F7, F8 (code read end to end); MEDIUM for F1 column parity, F6 commit leg, F3 hydrate-refused bullet |
| Pitfalls | HIGH / MEDIUM | HIGH for what the code does today; MEDIUM for predicted failures not executed (order dependence, SQL three-valued rendering, F7 lifecycle, F6 nested permits, F8 prelude) |

**Overall confidence:** HIGH for the mechanics and phase order; MEDIUM for F1 design details until the spike and owner decision land.

### Gaps to Address

- **Owner decision:** ValueAbsent/NoneOnFile in a deny row (above). Blocks F1 code.
- **F1:** Trace field vs walk-internal bit (recommend Trace); propagation rule; `toPredicate` C vs R; `PAYLOAD_VERSION`/`WIRE_VERSION`; whether `Arbitrary.schema(Policy)` generates `HasCustom` and port-backed leaves.
- **F2:** key cost on realistic trees and shared sub-policies; accepted regression number vs policy memo.
- **F3:** whether a recycle clears `spent`; the "hydrate refused" bullet (recommend `read` as enforcement).
- **F5:** design A vs B; the probe bound after F6 changes what a probe contains.
- **F6:** commit leg; breaker metric shape; any new public staging options.
- **F8:** whether a drop is silent or reported; reproduction of the prelude hazard.
- **Unaudited consumers:** `@qadi/devtools`, `@qadi/testing`, `examples/`, `apps/` read `Trace`, audit outcomes and `Rechecking`; grep every changed symbol and run every package's tests plus `pnpm example`.
- **Stryker:** `stryker.react.mjs` lists files by name and omits `SeededQuestion.ts`; extend it or place the pure rules in a mutated file. Committed baselines are stale; re-take at each phase base.

## Sources

### Primary (HIGH confidence)
- `.planning/milestones/v1.13-CONTEXT.md`, `AGENTS.md`, `.planning/PROJECT.md`.
- `node_modules/effect@4.1.2/src`: `Hash.ts`, `Equal.ts`, `internal/hashMap.js`, `Cache.ts`, `RcMap.ts`, `PrimaryKey.ts`, `Semaphore.ts`, `Stream.ts`, `Channel.ts`, `Queue.ts`, `Match.ts`, `Data.ts`, `Effect.ts`, `reactivity/Atom.ts`, `reactivity/AsyncResult.ts`, `reactivity/Hydration.ts`, `Arbitrary.ts`.
- `react-dom` 19.3.1 and `@effect/atom-react` 4.1.2 (passive-effect ordering, `useAtomValue`).
- Repo source and tests at base `d2cc3e06`; spec ADR-QD-020/023, `15-rules.md`, `09-acl.md`, `invariants.md`.
- Cedar (docs.cedarpolicy.com/auth/authorization.html), OPA (style guide, errors docs).

### Secondary (MEDIUM confidence)
- OASIS XACML 3.0 core spec (Table 4, `MustBePresent`; combining pseudocode from memory).
- v1.12 plan: `git show arch-wave-17:.planning/ROADMAP.md` (read-only).
- Failure modes not executed (order dependence, SQL three-valued rendering, F7 lifecycle, F6 nested permits, F8 prelude).

---
*Research completed: 2026-11-27. Ready for roadmap after the ValueAbsent owner decision is recorded (it gates Phase 101 only; Phases 100, 102, 105, 107 can proceed).*
