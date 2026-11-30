# Pitfalls Research

**Domain:** Fixing eight audit findings (F1-F8) in an existing Effect v4 authorization library (Qadi), `audit-fixes` worktree, phases from 100
**Researched:** 2026-11-27
**Confidence:** HIGH for what the code does today (every claim cites a file or test read in this worktree); MEDIUM for predicted failures (they follow from the code but were not executed)

Scope note. Everything below is specific to these eight fixes in this repo. Generic advice ("write tests") is left out. `file:line` references are to the `audit-fixes` worktree at `d2cc3e06`. Where a citation is a test title, grep it.

---

## Critical Pitfalls

### Pitfall 1 (F1): "Undetermined" is not one thing, and ValueAbsent inside a deny row refuses every subject that lacks the attribute

**What goes wrong:**
`.planning/milestones/v1.13-CONTEXT.md` lists Unknown, ValueAbsent, ReferenceAbsent, Incomparable and NoneOnFile as "could not establish". Port answers (Unknown relationship, no history) are rare and a deployment wires them or does not. An absent attribute is the *normal* case for a deny row on a sparse flag:

- `denyWhen(hasAttribute("locked", eq(literal(true))))` in `apps/website/src/content/docs/docs/concepts/rule-tables.md:82`.
- `denyWhen(hasResourceAttribute("sealed", eq(literal(true))))` in `features/step-definitions/PredicateWhenSteps.ts:44` (`sealedRows`) and `packages/core/test/Predicate.test.ts:781-870`.

`Matcher.ts:665` (`judgeMatcher` `Eq`) returns `ValueAbsent` when the flag is missing. If a deny row refuses on any non-`Held`/`NotHeld` verdict, every subject or row without that flag is refused, and the fix turns the library's own documented pattern into "deny everyone". `HasSignature`'s `NoneOnFile` (`LeafNeeds.ts:376`, `onFile === 0`) has the same ambiguity: "no signature port wired" and "nobody has signed yet" are one answer today, and `denyWhen(hasSignature(...))` is meant to be false in the second case.

**Why it happens:**
`LEAF_VERDICTS` collapses a leaf to one closed outcome, so it is tempting to say "anything that is not Held/NotHeld is undetermined". The context's list was written from the "no port wired" case and then generalised.

**How to avoid:**
- Before the F1 phase writes code, record an explicit per-outcome table (a new ADR, id from `node scripts/next-id.mjs ADR`) with columns: outcome, undetermined for a Deny row (yes/no), why. Either the owner decides "ValueAbsent counts" with the sealed-flag case in front of them, or an absent attribute is "established not held" and only port unavailability (`Unknown`, and `NoneOnFile` only when it comes from the unwired default) is undetermined.
- If ValueAbsent stays in: change every docs/example that uses a sparse flag in a deny row (website rule-tables page, README, newsroom example, `sealedRows`), and read Pitfall 3.
- Add RED tests per outcome class (one per leaf tag), not one per policy.

**Warning signs:**
`Rules.test.ts` and `features/features/rules/rules.feature` stay green but the compiled-predicate-vs-evaluator BDD on `sealedRows` or the Predicate property tests go red; a docs example in `pnpm spec:examples` / `pnpm spec:website-examples` now denies.

**Phase to address:** F1 phase, plan 1 (decision record), before any code.

---

### Pitfall 2 (F1): `allOf`/`anyOf` short-circuit makes "undetermined" order-dependent unless a three-valued rule is chosen and kept in both interpreters

**What goes wrong:**
The evaluator stops `AllOf` at the first child with `allowed === false` and `AnyOf` at the first allow (`Walk.ts` `evaluateAllOf`/`evaluateAnyOf`, `ShortCircuit.ts`). Inside a deny row, `allOf([hasRelationship("blocked") /*Unknown*/, hasRole("x") /*false*/])` stops at the first child. If that stop reports "undetermined" the row refuses; reorder the children and it does not apply. Policy meaning then depends on child order. Kleene logic (continue past an undetermined child to see whether a later child settles to false) is order-independent but asks ports the evaluator used not to ask, which breaks port-call tests and the `toPredicate` rule "asks no port the evaluator would not" (`Predicate.ts` `run` doc comment, INV-QD-017).

**Why it happens:**
`Trace` and child verdicts are two-valued (`allowed: boolean`, `Decision.ts:30`). The short-circuit steps were written for two values.

**How to avoid:**
- Pick Kleene or left-biased explicitly in the same ADR and state it for `AllOf`, `AnyOf`, `Rules` rows and the transparent wrappers `Obliged`/`Labeled`. Recommended: Kleene (order-independent); accept that an `AllOf` holding an undetermined child keeps evaluating until a definite false.
- Keep `Not` exactly as ADR-QD-020 left it: `not(undetermined)` is established-true. Do not let the third value pass through `Not`. Pin that `permitWhen(not(hasRelationship("banned")))` still permits under `RelationshipResolverNever` (the documented hazard stays), and that `denyWhen(not(hasRelationship(...)))` refuses (the newsroom shape, `examples/nextjs-newsroom/src/domain/policies.ts:89`).
- Add an order-permutation property: shuffling the children of any generated `allOf`/`anyOf` inside a deny row does not change the verdict.

**Warning signs:**
Port-call-count tests (`costly`/`probe` in `Rules.test.ts:195-250`, and the short-circuit tests in `Evaluate.test.ts`) change; the sequential-vs-concurrent properties (`Evaluate.test.ts:3885`, `:3967` "sequential and concurrent agree ... (CCR-QD-152)") diverge.

**Phase to address:** F1 phase, decision record plus walk implementation.

---

### Pitfall 3 (F1): `toPredicate` has no third value, and row-level absence cannot be undetermined in SQL without three-valued rendering

**What goes wrong:**
`Predicate.ts` `run` turns every port-answered leaf into a `Constant` True/False (`AskAttribute`, `AskActed`) and column leaves into `Compare`. `formulaFor` builds `and([negate(or(denies)), or(permits)])` for `DenyOverrides`. An undetermined deny condition encoded as `FALSE` is negated to `TRUE` and the permit wins: the same fail-open, now in SQL. The `FirstApplicable` formula conjoins `negate(c)` for the rows above each permit, so an undetermined row above a permit must remove that permit's term, not negate to true.

Row-level absence is worse. `evaluatePredicate` treats a missing column as "not held" (`Predicate.test.ts:115-131`) and `@qadi/predicate-sql` renders `NullGuard` (`packages/predicate-sql/src/index.ts:161-173`, `AdmitNull`/`ExcludeNull`) to *mirror* that two-valued reading. If row-level absence becomes undetermined in `evaluate`, the compiled predicate must refuse such rows, which means three-valued SQL (`IS NULL` branches inside deny conditions) in both renderers and in `evaluatePredicate`. That is a rewrite of INV-QD-018's agreement, not a tweak.

**Why it happens:**
`toPredicate` pushes the *answer* of subject-level leaves into constants at translation time; the per-row part is a closed two-valued algebra (`True`, `False`, `Compare`, `And`, `Or`, `Not`).

**How to avoid:**
- Scope decision in the ADR: port-answered undetermined (translation-time, subject-level) is in scope; row-level absence in a deny row is either (a) left established-false in all three readers with the sparse-flag rationale written down, or (b) done properly with a three-valued predicate. Do not do (b) by accident through a constant.
- Add an explicit `Undetermined` plan result that `formulaFor` consumes (DenyOverrides: whole table FALSE; FirstApplicable: drop the permits at and below the undetermined row; PermitOverrides: unchanged, because an undetermined deny matters only when no permit applies and refusing is then the fallback anyway). Do not add a new `Predicate` tag unless the renderable/SQL/Prisma packages are in scope.
- `RenderablePredicate.ts` and both compilers keep exhaustive matches; a new `Predicate` tag is a cross-package change (`stryker.predicate-sql.mjs`, `stryker.predicate-prisma.mjs`, `spec/behaviors/31-predicate-compilation.md`).

**Warning signs:**
`Predicate.test.ts` "PROPERTY: the two interpreters agree, row by row" (`:1009`) and "PROPERTY: a translation that succeeds agrees with the evaluator on every row, and a failure is typed" (`:1424`) go red only for policies with deny rows over `HasRelationship`/`HasActed`/`HasSignature`. The generators (`packages/core/test/helpers.ts` `policyArbitrary`) must produce those with unwired ports, or the property never exercises the fix.

**Phase to address:** F1 phase, `toPredicate` plan. Do not close the phase on the evaluator alone.

---

### Pitfall 4 (F1): The `Trace` is shared wire; adding an "undetermined" field breaks strict decoders and a frozen oracle

**What goes wrong:**
`TraceSchema` (`Decision.ts:80-92`) is one `Schema.Struct` reused by `SinkCodec` (audit and log records), `@qadi/react`'s hydration payload (`HydrationEngine.ts`) and `AccessDenied` in `@qadi/http` (ADR-QD-072). Decode runs with `onExcessProperty: "error"` (`UntrustedDecode.ts`, AGENTS.md §7a). A new field on a server-produced trace is rejected by an older browser bundle or an older reader in a mixed-version deploy, and `WIRE_VERSION = 2` (`SinkWire.ts:48`) is the only version read. `TraceDiff.ts:225`, `TraceKey.ts`, `renderTrace` (`Decision.ts:548`, check/cross only) and the frozen `oracleRenderTrace` in `packages/core/test/TraceOracle.ts` ("Do not improve") all assume two values. `makeDecision` re-stamps `allowed:false` on the root (`Decision.ts:191`) and `decisionDisagreement` (INV-QD-170) compares verdict, fields, obligations and reason.

**Why it happens:**
The natural place to remember "this leaf was undetermined" is the node that is already carried everywhere.

**How to avoid:**
- Default: no wire change. Carry the third value in the walk's own return and render it in the existing `reason` text (the leaf denial sentences already say "no relationship resolver could confirm", `Walk.ts:221`). The deny-row result is an ordinary `deny("Rules", "rules[i] denied ...")`. `Trace`, `SinkCodec`, hydration and `AccessDenied` stay byte-identical, so `SinkCodecAgreement.test.ts`, `DecisionAgreement.test.ts` and `wire-versions.feature` need no edit.
- If the owner wants it visible in the trace: an optional field omitted when absent (see `omitUndefined` in `SinkCodec.ts`), decided together with a `WIRE_VERSION`/compat statement, `TraceOracle.ts` changed in the same commit with a reason, and `TraceDiff`/`TraceKey`/`renderTrace` extended. Treat it as its own phase.
- Do not use an identity `WeakSet<Trace>` side table: `makeDecision` copies the root, the concurrent path re-associates exits, and `evaluateRules`/`evaluateAllOf` are `Effect.fnUntraced` hot paths with a measured per-call budget (AGENTS.md §5).

**Warning signs:**
Edits to `TraceSchema`; `wire-versions` BDD or `SinkCodec` golden fixtures changing; a hydration test failing with an excess-property refusal.

**Phase to address:** F1 phase, design step. Reject a wire change unless the owner asks for it.

---

### Pitfall 5 (F1): Rules walk correctness: deciding-row selection, `Effect.exit` per child, concurrent == sequential

**What goes wrong:**
`evaluateRules` (`Walk.ts:714-840`) selects the deciding row by *index* ("first applying row of the winning effect by index", ADR-QD-023) through one shared `step` used by the sequential loop and the concurrent loop (`Effect.exit` per child, exits folded in input order, ADR-QD-026). Today `step` returns `false` on `!trace.allowed` (`Walk.ts:768-780`), so the walk continues. If the fix makes `step` stop on an undetermined Deny row in only one path, or selects the first-arrived row, two runs of one table owe different duties and sequential and concurrent diverge. Per combining: under `PermitOverrides` an undetermined Deny is the fallback deny (an applying permit later still wins); under `DenyOverrides` and `FirstApplicable` it ends the walk. An undetermined *Permit* row keeps "does not apply". A wrong cell in this matrix turns the fix into a new fail-open.

**How to avoid:**
- Change `step` once (it serves both paths) and keep its settled-return consistent with `rulesDecisiveEffect`.
- Write the 3 combining x {deny undetermined, permit undetermined, deny applies, permit applies} matrix as a table test, run each under both `concurrency` settings and compare traces for equality (`Evaluate.test.ts:3967` is the pattern).
- Keep `evaluateRules` `Effect.fnUntraced` (`UNTRACED_BUDGET`); new logic goes in plain helpers. Do not add or convert a `switch` (`SWITCH_BUDGET` is an exact count), and no `Effect.orDie` (AGENTS.md §4).
- A failing lookup stays a *failure*, never an undetermined verdict: `Rules.test.ts` "INV-QD-006: a broken lookup inside a condition fails the table".

**Warning signs:**
A trace-equality failure between `concurrency: undefined` and `concurrency: n`; `Rules.test.ts` "a reordered table decides differently" changing.

**Phase to address:** F1 phase, walk plan.

---

### Pitfall 6 (F1): ADR-QD-023's own sentence reads the opposite way; shipping without an amendment leaves the spec contradicting itself

**What goes wrong:**
`spec/decisions/023-combining-algorithms.md:199`: "A `Deny` rule denies because it applied, never because something under it was unavailable." Read literally, an unavailable condition must *not* deny. The milestone context treats it as the principle the bug violates. The ADR says it while rejecting the `not`-hoisting workaround, so both readings are defensible, and the spec gates or a reviewer will find the contradiction. `spec/models/09-acl.md:174-181`, `spec/behaviors/15-rules.md:52-56` and `:220` carry the same wording. Explanation text (`Explanation.ts:691`, "deny when ...") and the website page say a deny row refuses when it "applies", and INV-QD-031 requires a rendering to denote exactly one policy, so golden strings in `Explanation.test.ts` and `features/features/explanation` change.

**How to avoid:**
- New ADR (id from `scripts/next-id.mjs`) that *amends* ADR-QD-023 and rewrites the sentence, BEH-QD-112..114 and the 15-rules/09-acl wording. Update behaviour, invariant (new INV: an unavailable condition in a Deny row refuses), `spec/traceability.md`, the `Change History` of each touched spec file, and a changeset (`@qadi/core` minor, upgrade-guide entry) in the same commit (AGENTS.md §11, §15).
- Update the explanation wording for deny rows ("... or cannot be established") and every golden string in one pass; run `pnpm spec:examples`, `pnpm spec:website-examples`, `pnpm spec:verify:strict`, `pnpm spec:gates`.

**Phase to address:** F1 phase, spec plan (first plan, with the RED test).

---

### Pitfall 7 (F4): One fact, several readers; fixing `Walk.ts:831` alone leaves the others open

**What goes wrong:**
A rule's `effect` is read at `Walk.ts:775` (`rule.effect === decisiveEffect` in `step`), `Walk.ts:831` (`=== "Deny"`), `Predicate.ts:494,626,630` (plan and `rule.effect === decisive`), `Predicate.ts:525-545` (`formulaFor`: two `filter`s that drop an unknown-effect row from both lists), `Explanation.ts:691` (`row.effect.toLowerCase()`, which throws on a non-string and breaks explain totality, INV-QD-021) and `packages/devtools/src/model/Remedies.ts:391` (`=== "Permit"`). A leaf `scope` is read through two *different* predicates in one family: `ScopedLeaf.ts:37` `isResourceScoped = scope === "Resource"` (unknown -> Any, the open direction) and `PortAccess.ts:484` `isAnyActedLeaf = scope === "Any"` (unknown -> Resource, the closed direction), plus `Explanation.ts:395/402/418` and `packages/devtools/src/model/PortReading.ts:67`. Normalising only the two lines named in the context lets evaluate and toPredicate drop an unknown-effect row differently (evaluate denies; `formulaFor` loses the row and a permit wins).

**How to avoid:**
- One normaliser per fact next to the union (for example `ruleEffectOf(rule): "Permit" | "Deny"` with `effect !== "Permit"` -> `"Deny"`, and `scope !== "Any"` -> `"Resource"`), read by every site above. Make `isResourceScoped` and `isAnyActedLeaf` one function so they cannot drift.
- `step`'s decisive test uses the normalised effect, so an unknown-effect row is decisive under `DenyOverrides` and asks the same ports as a real Deny.
- Build out-of-union values the existing way, `JSON.parse(JSON.stringify("Xor"))` (`Rules.test.ts` C9 test), never `as`. One test per value (`"Xor"`, `"toString"`, `"__proto__"`, a number, `undefined`) x three readers (evaluate, toPredicate, explain; explain must not throw).
- Add a compiled-predicate agreement check on a table containing an out-of-union row.

**Phase to address:** F4 phase, after F1 on the same branch (both are `Walk.ts`; the context allows one phase with two plans). Conflict risk with v1.12 is highest here (Pitfall 16).

---

### Pitfall 8 (F2): A canonical key per lookup is O(policy x subject) on the hit path, and exponential for a shared-sub-tree policy

**What goes wrong:**
Today the `HashMap` key is the live `Question` and `Hash.hash` is cached per object, so a module-scope policy costs one hash for the process. `canonicalKey(question)` (`PortKey.ts:144`) walks the whole `Question` per lookup: the policy tree, `subject.attributes` (claims can be large) and the resource. Its doc says "a shared, acyclic reference is fine and is keyed at each place it occurs". A hoisted sub-policy reused (`allOf([x, x, x])`; `sharedPolicyArbitrary` in `helpers.ts:272` builds exactly this) multiplies key length per level of sharing, so a few levels give a megabyte key per lookup: a CPU and memory DoS on an app-wide cache. The `hit` workloads in `packages/core/bench/DecisionCache.bench.ts` ("hit", "hit, realistic tree", fresh-but-equal subject) regress by construction, and `scripts/bench/analyze.mjs` fails a workload more than 5% slower (median of per-run minima, +2% geomean) while a single `pnpm bench` run is ~30% noisy (AGENTS.md §5a).

**How to avoid:**
- Snapshot what mutates in place (subject, resource, action, `maxDepth`) through `canonicalKey`; give the policy its own key computed once per policy object (`WeakMap<Policy, string>`, a module-scope `const`, so `MODULE_STATE_BUDGET` is unaffected), with a size cap that yields "no key" (refusal, not cached) instead of a huge string. State in the ADR that a policy mutated in place is out of contract (the audit case is resource and subject).
- Decide the bench stance before coding: record the hit-path regression as accepted with a number from `scripts/bench/ab.sh`, or keep the cost flat with the policy memo. Do not claim "no regression" from one noisy run.
- Add a test with a depth-20 shared-node policy: the lookup finishes (bounded timeout) and yields a key or a refusal.

**Warning signs:**
`DecisionCache.bench.ts` hit rows move far more than noise; `Question.test.ts` equality tests (two separately built equal policies share one entry) fail because the key became identity-memoised.

**Phase to address:** F2 phase, design plan before the regression test goes green.

---

### Pitfall 9 (F2): Changing the cache key type is not enough: `SharedComputation` still holds a `HashMap`, and a refusal must not silently disable caching

**What goes wrong:**
- `SharedComputation.ts:31,159-167,434-460` keeps in-flight claims in an Effect `HashMap<K, ...>`. With `K = string` it still uses Effect's unseeded string hash, so the hash-flood O(N) lookup the audit named survives in the claim table. The decision says "a native `Map`"; both the cache's `entries` (`DecisionCache.ts` near `HashMap.empty<Question, Trace>()`) and `SharedComputation`'s `inFlight` need it, and the `HashMap.size`/`removeMany`/`Chunk` FIFO eviction code must be rewritten (a `Map` keeps insertion order, which removes the parallel `Chunk`).
- On `canonicalKey` refusal ("don't cache") there is no claim, so identical concurrent unkeyable questions each walk (single-flight lost) and nothing is counted. `decisionCacheLookupsTotal` is a closed frequency over `CACHE_OUTCOMES` (`EvaluationMetrics.ts:166-189`: hit/coalesced/miss). A deployment whose subjects carry a class instance in `attributes` (refused as "instance", `PortKey.ts` doc) gets a 0% hit rate with no signal. A new outcome word is a row in `spec/behaviors/25-inspection.md`'s metric table (gate `[metric-table]`), a change in every `CacheOutcome` consumer (grep devtools) and `METRIC_ID_LITERAL_BUDGET`.
- The key is taken before the walk but the walk reads the live objects after yields. An object mutated *during* an evaluation is stored under the pre-mutation key. That residual is out of contract; write it down.

**How to avoid:**
- Native `Map<string, ...>` in `SharedComputation` and the cache in the same plan; re-run `SharedComputation.test.ts` (claim, join, last-leaver interrupt, reset supersede) with only the key type changed.
- Add the refusal outcome word (or an explicit documented bypass counter) in the same change, with the spec table row and a test that an unkeyable question evaluates correctly and is counted.
- RED tests first: mutate `doc.ownerId` in place after a cached Allow, same `doc` object, expect a Miss and the new verdict (`DecisionCache.test.ts`); a reused `AuthSubject` whose `attributes` object is mutated; N colliding client-controlled strings keep lookup cost linear.

**Phase to address:** F2 phase.

---

### Pitfall 10 (F3): `read` has to observe the subject to spend a seed, and "spent" must outlive the read

**What goes wrong:**
`SeededQuestion.ts` `read` (`:236-239`) reaches the seed through `seededIn(get.registry)` and never calls `get(subject)`; it depends on the subject only through `computed`. Comparing `seeded.subjectId` with the current subject needs a new dependency edge, and the doc comment says an atom set without a reporter "reads exactly the atoms it read before" (`QadiAtoms.test.ts`, `v4-reactivity-smoke.test.ts` pin dependency behaviour; `defaultIdleTTL`/`scheduleTask` are off limits, AGENTS.md §13). "Spent" lives in the per-registry `announceState` WeakMap (`AnnounceState.announced`): if the spend is not recorded there, X -> Y -> X resurrects the seed, and a defined -> `undefined` transition is only observable while the read atom is subscribed. The rule must also not spend the seed on the *initial* `undefined` (SSR page whose session resolves after mount).

**How to avoid:**
- Record a `spent` flag in `AnnounceState`; spend on (a) any read where the current defined subject's id differs from `seeded.subjectId`, (b) a defined -> `undefined` observation. Never on the initial `undefined`.
- Do not add `AsyncResult.isSuccess/isInitial/waiting` tokens: `DECISION_READ_BUDGET` (`scripts/check-house-style.mjs:618`) holds `SeededQuestion.ts: 2`. Compare ids only; if a token must change, the budget moves in both directions as a reviewed edit.
- `hydrate`: refuse when the provider's subject differs from the payload's (`HydrationEngine.ts` `hydrateWith`). The provider's subject lives in the registry, not `hydrate`'s arguments, so the check needs the atom set or registry handle; keep it in the engine (the unit INV-QD-022 names), not in a React file.
- Amend INV-QD-022's text and `Source` (it says seeded "only when the payload's subject id is the hydrating subject's"; add the read-time rule), the BEH rows and traceability in the same change.
- RED tests (graph level, no DOM, in `SeededQuestion.test.ts`): seed for X, subject set to Y before the first client answer -> Pending; X -> `undefined` -> Pending forever (`Effect.never`), not Allowed; X -> Y -> X does not resurrect; `undefined` at mount then X -> seed served. Plus a render test in `QadiProvider.seed.test.tsx`.
- `stryker.react.mjs` does **not** mutate `SeededQuestion.ts` (its list: `DecisionOutcome`, `QuestionBook`, `HydrationEvent`, `SweepScheduler`, `RegistryLease`, `RegistryOwner`). "Re-take mutation on touched files" will not cover F3 unless the pure rule sits in a mutated file or the list is extended (a reviewed change).

**Phase to address:** F3 phase.

---

### Pitfall 11 (F7): The render-phase comparison must use `Equal.equals`, not `===`, or a stable subject shows `Rechecking` forever

**What goes wrong:**
The provider writes the subject in `useEffect` (`QadiProvider.tsx:272-274`, `RegistryOwner.commit`). `RegistryOwner`'s doc says "the subject atom ignores an equal write" (ADR-QD-199): a re-created but structurally equal subject prop (`subject={makeSubject(...)}` inline, very common) leaves the registry holding the *old* reference. A `prop !== registry` identity check is then true on every render and `useGates` reports `Rechecking` permanently, so every guard sits pending. Putting `subject` into the memoised `gateScope` (`QadiProvider.tsx` `useMemo(() => ({ atoms, writer }), ...)`) keyed on identity also recreates the context value each parent render for an inline subject and re-renders the whole guarded subtree (the existing comment on `value` names exactly that cost).

**How to avoid:**
- Compare with `Equal.equals` (reference shortcut first; `AuthSubject` is plain data with `Set`s). Do not compare ids only: attributes changing under one id is the privilege-change case.
- Put the prop into `GateScopeContext` through a stable holder (memoise on a structural key or read from a ref at render), not as a bare new `useMemo` dependency. Test an inline-new-object subject that rerenders 5 times: no `Rechecking`, `GateScope` identity stable, render counts unchanged versus base (the pattern of `hooks.rerender.test.tsx`).
- Read the registry's subject through a subscribed atom (`useAtomValue(scope.atoms.subject)` from `@effect/atom-react/Hooks`, as `useGates` already does for decisions), not `registry.get(...)` during render. Ticket 34's reverted render-phase *write* hung an in-flight re-check on a page whose subject never changed, and the cause was "not fully isolated" (comment above the commit effect in `QadiProvider.tsx`). Re-run the newsroom e2e ticket 34 bisected on ("a seeded allow is replaced by this client's own denial", `examples/nextjs-newsroom`).

**Phase to address:** F7 phase.

---

### Pitfall 12 (F7): Lifetime and rendering modes: StrictMode, `<Activity>`, lease recycle, Suspense, and `outcomeOf` as the single read rule

**What goes wrong:**
- A reveal of a hidden `<Activity>` recycles the registry (`RegistryLease`; `makeRegistryOwner` writes `latest.subject` back after `registry.reset()`). The "prop differs from registry" rule must not stick after the recycle write and must hold across the StrictMode double effect (`owner.hold/release`). Guard tests: `QadiProvider.lifetime.test.tsx`, `QadiProvider.owner.characterisation.test.tsx`, `RegistryLease.test.ts`, `RegistryOwner.test.ts`; all must pass unchanged.
- `DECISION_READ_BUDGET`: map on the `DecisionOutcome` that `outcomeOf` already returned, never on `AsyncResult`, or the gate refuses it and stale allows return. `Rechecking` carries the previous decision (`DecisionOutcome.ts`); do not leak the old subject's `Allowed` payload to a renderer reading it. Return a value consumers read as not-allowed.
- Consumers: `useDecisionSuspense` suspends on `Pending` and not on `Rechecking`; `useCan` must be `false`. The registry (`reconcile`) sees an extra state change per subject change; `GateWriter.useGates.test.tsx` and `GateRegistry.test.tsx` and the "instrumentation off means absent" rule (AGENTS.md §13: existing React tests pass untouched) must still hold.
- The reported case: a child mounts in the same render as the subject change and its `useEffect` reads `useCan(adminPolicy)`. It must read `false`. The rule has no effect on a child effect unless the hook's value itself changed in that render, so test that exact case.

**How to avoid:**
Put the "prop differs from registry -> Rechecking" rule as a pure function beside `outcomeOf` in `DecisionOutcome.ts` (mutated by `stryker.react.mjs`, so mutation covers it), call it once where `useGates` calls `outcomeOf` (`useGate.ts` `asked` map), and keep `DECISION_READ_BUDGET` counts unchanged. Run the F7 tests under `StrictMode`, `<Activity mode="hidden">` then visible, and a server render (`ServerRender.test.tsx`).

**Phase to address:** F7 phase (after F3, which changes the same seed read; one phase with two plans is fine).

---

### Pitfall 13 (F5): The age-out is "defense in depth" for the probe-release finalizer; changing it must not reintroduce a wedge

**What goes wrong:**
`observeState` for HalfOpen (`CircuitBreaker.ts:226-227`) ages a half-open window out after `resetTimeoutMillis` regardless of `probeClaimed`. It was added "alongside the release finalizer (ticket #38 / H4)" so a half-open window cannot wedge. F5 must stop abandoning a *live* probe, but a probe that never settles (`storeCallTimeout: Duration.infinity`, an uninterruptible adapter that `timeoutOrElse` cannot interrupt) must still be abandoned eventually, or the breaker wedges half-open with `probeClaimed: true` (the same symptom as the bug, from another cause). The probe's lifetime is also longer than one store call: the claim is taken in `admit` and held through `stageEntry` (`AuditDecisionSinkLive.ts:225`, up to `storeCallTimeout`) plus `write` (`:231`, up to `storeCallTimeout`); only the write's result reaches the breaker. "2 x `storeCallTimeout`" holds only while staging is inside the permit, and F6 changes that.

**How to avoid:**
- Track the claim: add `claimedAt` to `StateHalfOpen` (set by `claimState`; `Claim` still wins exactly when the state changed, so `claimProbe`'s `Equal.equals(before, next)` keeps working) and put a probe bound in `Rules` (required, no default). `step(` call sites in `CircuitBreakerTable.test.ts` and `CircuitBreakerTransition.test.ts` change; grep every `step(` in `packages/audit/test`. Age-out of a claimed window is `now - claimedAt >= probeBoundMillis`; an unclaimed window keeps `resetTimeoutMillis`.
- Derive the bound in one place in `AuditDecisionSinkLive.ts` (stage + write while both are inside the permit, write only after F6) so F5 and F6 cannot disagree. State the `Duration.infinity` behaviour (no claimed age-out; the finalizer is the only release) and never do `Infinity - x` arithmetic; `checkResetTimeoutMs` guards the reset value, add the same for the bound.
- Keep `step` pure and `Ref.modify` the single writer (INV-QD-052): no second `Ref`, no fiber, no clock read in `step`.
- RED test with `TestClock`: `resetTimeoutMs: 5000`, store 3 s per stage and per write: the breaker must reach `Closed` (flaps Open/HalfOpen forever on base). Table rows for (HalfOpen unclaimed/claimed) x (before/after reset, before/after bound) x events. A late `Success(oldGeneration)` after a *legitimate* abandon is still dropped (`CircuitBreaker.test.ts` stale-generation cases).
- Mutation: `stryker.audit.mjs` covers `CircuitBreaker.ts` (break 80). New boundary comparisons make `<`/`<=` mutants; kill them with exact-boundary rows, never label them EQUIVALENT (house practice, v1.11 notes in `PROJECT.md`).

**Phase to address:** F5 phase, before F6 (F6 reuses the corrected function).

---

### Pitfall 14 (F6): "Its own breaker" means two permits, and commit is a second hang

**What goes wrong:**
- `stageEntry` runs inside the trail permit today (`attemptWrite`, `AuditDecisionSinkLive.ts:222-225`). A second breaker means two nested permits. A staging probe claimed while the trail permit is `Refused` (or the reverse) must be released on every exit, including interruption: `withPermit`'s release only calls `releaseProbe` on `Exit.isFailure`. A leaked staging probe wedges staging half-open (Pitfall 13's cause, a second time).
- The hung commit: `writtenStaging` (`:133`, `s.commit()`) is awaited after the write and is bounded only by `storeCallTimeout`. If only `stage` goes through the staging breaker, a hung `commit` still adds seconds to every *Written* record. The staging breaker must count commit failures/timeouts and skip commit when staging is shed. A staged entry whose commit is skipped is reconciled as today ("a staged entry whose write failed is left alone", ticket #5).
- Never silently dropped (decided): when staging is shed and the trail is also shed, the outcome is still `Skipped` with a staging state `durabilityOf` classifies as `Lost`, and `onOutcome` is told. A new `UnwrittenStaging` variant is a closed-union change across `AuditWriteOutcome.ts:56-110` (`durabilityOf` is `Match.tagsExhaustive`), `AuditWriteReport.ts` (metric labels, log line), `AuditLostAgreement.test.ts`, `surface.test.ts` value lists, `spec/overview.md` rows (api-surface gate) and `spec/behaviors/33-audit-pipeline.md`. The comment at `AuditDecisionSinkLive.ts:~114` ("Stages the entry, identically whether or not the breaker admitted it") becomes false.
- The module-level `transitionsTotal` (`CircuitBreaker.ts`, `qadi_audit_circuit_breaker_transitions_total`) has no breaker label; two instances add into one series. Either add a closed breaker word (metric-table row, `[metric-table]`, `Metrics.test.ts`) or name the instance. Do not declare a second `Metric.frequency` with the same id and another description: the registry key includes the description (memory: Effect Metric registry keying) and the second reads zero.
- New `AuditDecisionSinkOptions` fields for staging thresholds are public API (`SinkOptionChecks.ts`, `InvalidAuditSinkOption`, api-surface gate).

**How to avoid:**
Reuse `makeCircuitBreaker` unchanged for the second instance. A 3x3 test matrix (trail Closed/Open/HalfOpen x staging Closed/Open/HalfOpen) over outcome and durability, plus: staging hangs 5 s with a healthy trail -> after `failureThreshold` decisions latency returns to the trail's alone; trail Open + staging healthy -> record in staging (`StagingOnly`), never `Lost`; both open -> `Skipped`, reported, `Lost`, `onOutcome` fired. Property: every record yields exactly one outcome (`AuditLostAgreement.test.ts` style).

**Phase to address:** F6 phase, directly after F5 (or one phase with F5 first).

---

### Pitfall 15 (F8): `capacity: n` alone is back-pressure, not sliding, and sliding can drop the prelude it must keep

**What goes wrong:**
In effect 4.1.2 `Stream.toQueue(s, { capacity: n })` without `strategy` builds `Queue.make({ capacity: n, strategy: undefined })` and `Queue.make` defaults to `"suspend"` (`node_modules/effect/dist/Queue.js:187`; `Channel.toQueueArray` at `Channel.js:4434`). The context says "bounded `sliding` capacity"; the option is `{ capacity: n, strategy: "sliding" }`. With `"suspend"`, in `packages/devtools/src/model/Source.ts:167-170` the producer is `Queue.offerUnsafe` into that file's *own* `Queue.unbounded<ReceivedFrame>()`, so memory just moves one buffer upstream and nothing is fixed.

With `"sliding"` the *oldest* frames drop. `decodeDecisionStream` (`DecisionStream.ts:255`) puts the whole prelude (backlog frames then `synced`) in this queue. A server backlog larger than the capacity delivered in one chunk ("frames in the same chunk as `synced`", `DecisionStream.test.ts`) loses the start of the backlog or the `synced` frame itself. A missing `synced` makes the reader time out and treat the server as having sent no prelude: a silent partial backlog, the loss ARCH-28 D-28-e's comment says this module was written to end. Also `early.push` is an unbounded array while waiting for the prelude (bounded only by `syncTimeout`, 2 s), and sliding drops live records without a report.

**How to avoid:**
- `{ capacity: n, strategy: "sliding" }` with `n` at least a full server backlog plus slack (`makeDecisionLog({ capacity })`, `DecisionLog.ts:195-207`; derive a default from the log's capacity rather than a magic number), as an option on `decodeDecisionStream`. Better: apply the bound to the live half only (the prelude is already drained into `early` by `awaitPrelude`), so sliding can never drop `backlog` or `synced`.
- Report a drop (a counter or an `onDropped`-style callback, as devtools already does for malformed frames). `Queue` has no drop hook in 4.1.2; this needs a small wrapper or an explicit offer path, so confirm before promising it.
- Bound or justify `Source.ts`'s queue too. The audit did not read `@qadi/devtools` (context note), and this is the second half of F8.
- Tests: the round-trip property in `DecisionStream.test.ts` (~`:410-431`, capacity 1-48) stays green; add "a backlog larger than capacity in one chunk keeps every backlog frame and `synced`", and "100k live frames with a stalled consumer keep the queue at capacity and keep the newest" (assert queue size, not wall-clock). BEH-QD-349 order (backlog in `storedRecordOrder`, one `synced`, live in arrival order) is unchanged.

**Phase to address:** F8 phase, including a small devtools `Source.ts` plan.

---

## Moderate Pitfalls

### Pitfall 16: Spec edits land on single shared lines and conflict with the parallel v1.12 branch

**What goes wrong:**
`spec/invariants.md:13` holds the whole `Change History` as one `<br>`-joined line and a document version (`1.236`); `spec/README.md`'s CCR table, `spec/traceability.md`, `spec/overview.md` rows, `spec/decisions/index.yaml` and `spec/behaviors/index.yaml` are append-style. v1.12 (`arch-wave-17`, Phases 92-99) edits the same places and also `Walk.ts`, `PortAccess.ts`, `SignatureHistory.ts`, `SeededQuestion.ts`, hydration and gate files and the audit folds. `scripts/next-id.mjs` prevents duplicate ids (it reads every worktree and a shared reservation file under the git common dir) but not two branches both bumping `1.236 -> 1.237` or both editing line 13.

**How to avoid:**
- Reserve every id with `node scripts/next-id.mjs ADR|CCR|BEH|INV` at the start of each phase, never by hand. A reserved but unused number is a tolerated gap; a duplicate is not.
- Keep edits in conflict-prone files minimal and local (no drive-by reformatting; hand-wrapping, AGENTS.md §17). Put new logic in small new modules where the design allows (the effect/scope normaliser) so the merge is a one-line call site, not a moved block.
- At each phase end, merge or rebase `arch-wave-17` and re-run the phase's RED tests; resolve the Change History line by hand and take the document version at merge time. Expect textual conflicts in `Walk.ts` (F1, F4), `SeededQuestion.ts` (F3), the gate files (F7) and the audit folds (F5, F6), and a semantic conflict if v1.12 changes `evaluateRules` or `PortAccess` shape.
- Start a phase that touches a file v1.12 is mid-refactoring only after that part of v1.12 has landed or its plan has been read (the context says to start after v1.12 is archived).

**Phase to address:** every phase; the first plan of the milestone sets up the reservation habit.

---

### Pitfall 17: A behaviour change without the whole spec chain fails the gates, and the gates are long

**What goes wrong:**
AGENTS.md §11/§15: a behaviour change needs the behaviour doc, the invariant, the traceability matrix and (public surface) `spec/overview.md` in the same change. The gates that catch omissions run late in `pnpm check:pr` (typecheck, lint, circular, test:tstyche, coverage, test:bdd, spec:examples, spec:verify:strict, spec:gates, spec:claims, spec:api, spec:package, example, spec:website-examples, website, spec:publish, bench:self-test, surface:self-test). Coverage floors are enforced (`packages/core` 95%, others 90%). A `.feature` file needs an `@REQ-QD-NNN` tag.

**How to avoid:**
- Each phase's first plan: RED test committed *and verified RED on the phase base* (record the failure message in the phase notes), then spec/ADR/INV/BEH text, then code. Run the narrow gates (`pnpm spec:verify:strict`, `pnpm spec:gates`) after the spec plan, not only at the end.
- Public-surface effects per finding: F2 (cache outcome word), F5/F6 (audit options, outcome variant, `surface.test.ts`, overview rows), F8 (new option on `decodeDecisionStream`). Name a gate by its command, never its number (`scripts/check-dod-table.mjs`).
- `pnpm check:pr` skips mutation; mutation is a separate run per touched package (`stryker.config.mjs`, `stryker.audit.mjs`, `stryker.react.mjs`, `stryker.devtools.mjs`, `stryker.predicate-sql.mjs`). Re-take it on touched files and record the score; close a drop with a test, not an EQUIVALENT label.

**Phase to address:** every phase.

---

### Pitfall 18: House-style budgets silently bind these fixes

**What goes wrong:**
`scripts/check-house-style.mjs` enforces exact counts in both directions: `UNTRACED_BUDGET` (`evaluateAllOf`, `evaluateAnyOf`, `evaluateRules` stay `Effect.fnUntraced`; a new `fnUntraced` fails), `SWITCH_BUDGET` (the three remaining `switch`es in `Walk.ts`/`Matcher.ts`; F1 must not add or convert one), `MODULE_STATE_BUDGET` (no new module-scope `let`; F2's per-policy memo must be a `const WeakMap`), `DECISION_READ_BUDGET` (Pitfall 12), `METRIC_ID_LITERAL_BUDGET` and `[metric-table]` (F2, F6), `SPAN_KEY_LITERAL_BUDGET`, `NOT_CALLABLE_PIN_BUDGET` (new negative type pins in `.tst.ts`), `UNTRUSTED_DECODE_BUDGET` (no `JSON.parse`/`Schema.decode*` in a new `src` file). `as`, `!`, `any`, `Date.now`, `async`, `console` are banned; `Effect.catchTags` object form is a lint rule; `Effect.orDie` never on evaluation or enforcement paths. Encoding a tri-state as `unknown` or `Record<string, unknown>` to dodge a type is what the maintainer's memory rejects.

**How to avoid:**
Model the third value as a closed union (`"Held" | "NotHeld" | "Undetermined"`) with `Match.tagsExhaustive` or a `Record` table; read a value outside a union through `Object.hasOwn` with a fail-closed row (the `FieldLattice`/`ShortCircuit` precedent). Run `pnpm lint` and the house-style script after the first compile of each plan.

**Phase to address:** every phase.

---

### Pitfall 19: Hot-path cost of F1 on `Walk.ts`

**What goes wrong:**
`evaluateAllOf/AnyOf/Rules` run once per composite node and a traced call costs 2.7-2.9 us over untraced (AGENTS.md §5; tickets #101/#102). A per-node allocation for a tuple or a `{ trace, determined }` wrapper on every verdict adds up on composite workloads. The A/B gate (`scripts/bench/analyze.mjs`) allows 5% per workload and +2% geomean on the median of per-run minima. A single `pnpm bench` reading proves nothing.

**How to avoid:**
Make the determined case free (return the existing `Trace`; allocate the extra value only on the undetermined branch), then measure with `scripts/bench/ab.sh` against the phase base for the Rules and composite workloads in `Evaluate.bench.ts`/`Fold.bench.ts` and put the numbers in the phase evidence.

**Phase to address:** F1 phase, verification plan.

---

### Pitfall 20: Regression tests that are not RED, or are RED for the wrong reason

**What goes wrong:**
"Each phase opens with a regression test that is RED on the phase base." Failure modes this codebase has already shown: a negative type pin that passes because the Effect language service flags any bare call (`floatingEffect`, AGENTS.md §6); a test that passes on base because a default hides the case (F2: a fresh equal `doc` per call never exercises identity-hash staleness, but in-place mutation of the *same* object does); F7 tests run without StrictMode that miss the double effect; F5 tests with the default `resetTimeoutMs` (30 s) where the probe bound never bites; F8 tests that assert wall-clock time.

**How to avoid:**
Each RED test names the exact failing case from `v1.13-CONTEXT.md` in its title and uses the minimal reproduction (F1: `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], { combining: "DenyOverrides" })` under `RelationshipResolverNever`; F5: `resetTimeoutMs: 5000`, store 3 s per stage and write, `TestClock`). Phase notes record the base failure message. `TestClock`, never real time; `it.effect`/`it.layer` (AGENTS.md §10). A pin on an `Effect`-returning function goes through `Params<F>` (AGENTS.md §6).

**Phase to address:** every phase, first plan.

---

## Minor Pitfalls

### Pitfall 21: Comments and doc comments that become false

**What goes wrong:**
`QadiProvider.tsx` ("A one-frame flash of the previous subject's verdicts ... is the known tradeoff") and `QadiProvider.test.tsx:241-247`; `DecisionCache.ts` doc ("the key includes the whole subject", "Staleness is narrower ...", `HashMap`); `SharedComputation.ts:12` ("a `HashMap`, so `Equal` semantics"); `CircuitBreaker.ts` ("Defense in depth alongside the release finalizer"); `AuditDecisionSinkLive.ts:~114` ("identically whether or not the breaker admitted it"); the `Walk.ts` doc comments on `step` and `evaluateRules`; `DecisionStream.ts`'s unbounded queue. AGENTS.md doc-comment shape: one-line summary first, the why after.

**How to avoid:** grep each phrase when the code changes; `pnpm spec:claims` and `spec:examples` catch only some.

### Pitfall 22: Docs prose that depends on the old deny semantics

**What goes wrong:**
Website `concepts/rule-tables.md`, `packages/core/advanced.md`, `reference/models.md`, README, `spec/models/09-acl.md`, `19-hierarchy.md`, `25-rubac.md` and `15-rules.md:220` contain deny rows. Fences are compiled by `pnpm spec:examples` / `pnpm spec:website-examples`, but prose about when a deny row refuses is not.

**How to avoid:** a doc-prose sweep (grep `denyWhen`, "applies", "unavailable") in the F1 spec plan, and an upgrade-guide entry for the one Breaking change (`@qadi/core` minor). Do not release anything (memory: no new releases unless explicitly asked).

### Pitfall 23: `@qadi/devtools`, `@qadi/testing`, `examples/` and `apps/` were not audited and consume what changes

**What goes wrong:**
Devtools `Remedies.ts:391` (`rule.effect === "Permit"`), `Inspect.ts:121`, `PortReading.ts:67`, `Source.ts` (F8), gate lists showing `Rechecking` (F7), `PolicyTree.tsx`, and `@qadi/testing` doubles that may encode the old deny reading.

**How to avoid:** grep each changed symbol across all packages and `examples/`/`apps/` per plan; run `pnpm example` and every package's tests, not only the touched package's.

---

## Technical Debt Patterns

| Shortcut | Immediate Benefit | Long-term Cost | When Acceptable |
|----------|-------------------|----------------|-----------------|
| Treat every non-Held/NotHeld matcher verdict as undetermined in a deny row | One line in `LEAF_VERDICTS` | Refuses everyone lacking a sparse flag; `toPredicate` disagrees | Never without the ADR in Pitfall 1 |
| Encode undetermined as a `FALSE` constant in `toPredicate` | No algebra change | `negate` flips it to TRUE: fail-open in SQL | Never |
| Add `undetermined` to `Trace` | Visible in devtools | Strict decoders in mixed fleets reject it; oracle, diff, key and render all change | Only with an explicit wire decision |
| `capacity: n` without `strategy` | Looks bounded | Back-pressure into another unbounded buffer | Never |
| Keep `HashMap` in `SharedComputation` with string keys | Smaller diff | Hash-flood survives | Never (F2's second named risk) |
| Skip the staging breaker for `commit` | Smaller F6 | A hung commit still delays each Written record | Never |
| Age out a claimed probe on the reset timeout again | Simple | F5 returns | Never |

## Integration Gotchas

| Integration | Common Mistake | Correct Approach |
|-------------|----------------|------------------|
| `evaluate` / `toPredicate` / `explain` | Fix one interpreter, assume agreement | One shared normaliser or classifier per fact; extend the agreement properties (`Predicate.test.ts:1009,1424`, `Explanation.test.ts:862`) to generate the failing shape |
| `@qadi/core` -> `@qadi/react` hydration | Changing `TraceSchema` | Keep wire identical (Pitfall 4); INV-QD-022 amended for read time |
| `@qadi/audit` breaker -> sink | Probe bound derived in two places | One derivation beside the stage/write wiring |
| `@qadi/core` stream -> `@qadi/devtools` `Source.ts` | Fix only `decodeDecisionStream` | Also bound or justify `Source.ts`'s queue; keep BEH-QD-349 ordering |
| spec gates | Doc updated, traceability not | Edit behaviour, invariant, traceability, overview in one commit |

## Performance Traps

| Trap | Symptoms | Prevention | When It Breaks |
|------|----------|------------|----------------|
| `canonicalKey` over the policy per lookup | Cache hit slower than a walk | Per-policy memoised key (const WeakMap), size cap and refusal | Realistic trees and app-wide caches |
| Shared sub-policy keyed at each occurrence | Key length x3 per sharing level | Same memo; depth-20 shared-policy test | Hoisted policies reused in `allOf([x,x,x])` |
| Extra allocation in `evaluateRules` | Composite benches slower | Free determined path; `ab.sh` A/B | Composite workloads in `Evaluate.bench.ts` |
| Context-value churn from an inline subject (F7) | Whole guarded subtree re-renders on each parent render | Stable holder plus `Equal.equals` | Any app passing an inline subject |
| Sliding queue smaller than a backlog | Backlog start or `synced` lost | Capacity at least the server log capacity; bound the live half only | Backlog larger than reader capacity in one chunk |

## Security Mistakes

| Mistake | Risk | Prevention |
|---------|------|------------|
| Undetermined deny falls through to a later permit | Fail-open (F1) | Three-valued rule decided once; `not` unchanged per ADR-QD-020 |
| Seed served after a subject change or logout | Wrong subject sees an allow (F3) | Spend on id mismatch and defined -> `undefined`; refuse at `hydrate` |
| Unknown `effect`/`scope` read as the permissive value | Fail-open (F4) | Normalise toward Deny/Resource in all readers |
| Cache keyed by identity hash | Stale allow after in-place mutation; hash-flood DoS (F2) | Snapshot string key, native `Map` |
| Silent audit record loss when staging is shed | Missing evidence | Always one reported outcome; `Lost` is a reported state |

## "Looks Done But Isn't" Checklist

- [ ] **F1:** Per-outcome table exists for every leaf tag and is tested for evaluate, toPredicate and explain; order-permutation property passes; `not(unknown)` still true; trace and wire bytes unchanged (or a recorded wire decision).
- [ ] **F1:** Docs prose (website, README, spec models) and explanation golden strings updated; ADR-QD-023 amended, not contradicted.
- [ ] **F2:** `SharedComputation` no longer uses `HashMap`; refusal path counted and tested; hit-path cost measured with `ab.sh`, not one `pnpm bench`.
- [ ] **F3:** Seed not served on X->Y, X->`undefined`, or X->Y->X; still served for `undefined`->X at mount; INV-QD-022 updated; mutation or equivalent coverage exists for the rule.
- [ ] **F4:** All effect readers and the scope readers share one normaliser; `explain` does not throw on a non-string effect.
- [ ] **F5:** Probe bound derived once; `Duration.infinity` behaviour stated; exact-boundary table rows; mutation re-taken on `CircuitBreaker.ts`.
- [ ] **F6:** Commit goes through the staging breaker; permits released on interruption; 3x3 matrix; breaker-name label on the metric; no record unreported.
- [ ] **F7:** Equal-by-value compare; no render-phase write; passes under StrictMode, `<Activity>`, SSR; `DECISION_READ_BUDGET` unchanged; the reported child-effect case reads `false`.
- [ ] **F8:** `strategy: "sliding"` present; prelude cannot be dropped; drops reported; `Source.ts` buffer addressed; BEH-QD-349 order intact.
- [ ] **Process:** ids from `scripts/next-id.mjs`; spec, invariant, traceability and overview in the same commit; `pnpm check:pr` exit 0; mutation re-taken per touched package; `arch-wave-17` merged at each phase end.

## Pitfall-to-Phase Mapping

Phase numbers are suggestions from the context's order (start at 100); F1+F4 and F5+F6 may share a phase.

| Pitfall | Prevention Phase | Verification |
|---------|------------------|--------------|
| 1, 2, 3, 4, 5, 6, 19 (F1) | F1 phase (decision record first) | RED per-outcome tests, agreement properties, concurrent==sequential trace equality, `ab.sh` A/B |
| 7 (F4) | F4 phase, after F1 | One test per out-of-union value x 3 readers; compiled-predicate agreement |
| 8, 9 (F2) | F2 phase | In-place-mutation RED test; `SharedComputation.test.ts`; bench A/B; metric-table gate |
| 10 (F3) | F3 phase | `SeededQuestion.test.ts` graph tests; `QadiProvider.seed.test.tsx` |
| 11, 12 (F7) | F7 phase, after F3 | Inline-subject rerender test; StrictMode/Activity/SSR tests; `DecisionOutcome` mutation |
| 13 (F5) | F5 phase, before F6 | `TestClock` flap test; table rows; audit mutation |
| 14 (F6) | F6 phase | 3x3 matrix; `AuditLostAgreement.test.ts`; `Metrics.test.ts` |
| 15 (F8) | F8 phase | Sliding-bound test, backlog-larger-than-capacity test, `Source.test.ts` |
| 16, 17, 18, 20, 21, 22, 23 | Every phase | `pnpm check:pr`; spec gates; merge of `arch-wave-17`; mutation runs |

## Sources

- `.planning/milestones/v1.13-CONTEXT.md`, `.planning/PROJECT.md`, `AGENTS.md` (HIGH).
- Code read in this worktree: `packages/core/src/{Walk,Predicate,Explanation,ShortCircuit,ScopedLeaf,LeafNeeds,Matcher,Decision,PortKey,DecisionCache,SharedComputation,EvaluationMetrics,DecisionStream,DecisionLog,PortAccess}.ts`; `packages/react/src/{SeededQuestion,RegistryOwner}.ts`, `QadiProvider.tsx`, `useGate.ts`; `packages/audit/src/{CircuitBreaker,AuditDecisionSinkLive,AuditWriteOutcome}.ts`; `packages/devtools/src/model/{Source,Remedies}.ts` (HIGH).
- Tests and gates cited by name: `Rules.test.ts`, `Predicate.test.ts`, `Evaluate.test.ts`, `Explanation.test.ts`, `DecisionAgreement.test.ts`, `DecisionStream.test.ts`, `Source.test.ts`, `QadiProvider.test.tsx`, `features/features/rules/rules.feature`, `features/step-definitions/PredicateWhenSteps.ts`, `scripts/check-house-style.mjs`, `scripts/bench/analyze.mjs`, `scripts/next-id.mjs`, `stryker.*.mjs` (HIGH).
- `node_modules/effect@4.1.2` `Stream.toQueue`, `Channel.toQueueArray`, `Queue.make` default strategy (HIGH, read from source).
- Spec: `spec/decisions/023-combining-algorithms.md`, `spec/decisions/020-decision-history-port.md`, `spec/behaviors/15-rules.md`, `spec/models/09-acl.md`, `spec/invariants.md` INV-QD-022 (HIGH).
- Failure modes not executed in this research (Pitfalls 2, 3, 11, 12, 14, 15) are MEDIUM until a phase's RED test reproduces them.
