# Requirements: Qadi v1.13 Audit Fixes

**Defined:** 2026-11-27
**Core Value:** An authorization decision is never wrong and never silent.

**Source:** the 2026-11-27 whole-repo audit (eight findings F1–F8), `.planning/milestones/v1.13-CONTEXT.md` (findings and decisions) and `.planning/research/` (STACK, FEATURES, ARCHITECTURE, PITFALLS, SUMMARY). Where they disagree, SUMMARY's "Corrections to v1.13-CONTEXT.md" wins.
- **Where it runs:** worktree `audit-fixes`, off `origin/main` at `d2cc3e06`.
- **Parallel work:** v1.12 (Arch Wave 17, Phases 92–99) runs at the same time on `arch-wave-17`. Phases here start at 100.
- **Owner choices (2026-11-27):**
  - All eight findings are in scope, plus four "should-have" parts.
  - In a deny row, a missing attribute and "nothing on file" mean the rule does not apply. Only a real "can't answer" refuses.
  - Prefer an Effect-native module over new code.
  - The cleanest, most complete design wins, and Breaking changes are fine.
- **Everything else:** each phase's discuss step decides it and records the rejected options.

## v1.13 Requirements

### A rule `effect` or leaf `scope` outside its union fails closed (F4, core)

- [x] **EFFX-01**: A regression test on the phase base is RED.
  - It shows `rules([{ condition, effect: <out of union> }])` allows today. Values: `"deny"`, `"Xor"`, `"toString"`, `"__proto__"`, a number, `undefined`, each built without `as`.
  - It shows a `HasActed`/`HasSignature` leaf with an out-of-union `scope` is read as subject-wide by `evaluate` but as "this resource" by `explain`.
- [x] **EFFX-02**: One normaliser per fact, written once, in the pattern of `ShortCircuit.ts`'s `isCombining`/`effectiveCombining`:
  - an effect other than `"Permit"` is Deny: `effectiveEffect` in `Policy.ts` beside `RuleEffect`, exported from `@qadi/core` so devtools reads the same fact (refined at the Phase 100 discuss, 2026-11-27: `ShortCircuit.ts` is package-private);
  - a scope other than `"Any"` is Resource: `isResourceScoped` in `ScopedLeaf.ts`.
- [x] **EFFX-03**: Every reader goes through it, and none keeps its own comparison:
  - `Walk.ts`: `step`'s decisive test and the deciding branch;
  - `Predicate.ts`: `compileTree` and `formulaFor`;
  - `Explanation.ts`: it names an out-of-union effect verbatim and never throws on a non-string;
  - devtools `Remedies.ts`, and the aligned-tree readers (`Inspect.ts`, `PolicyTree.tsx`) through `foldAligned`, whose `effect` becomes the effect a row is evaluated as;
  - `ScopedLeaf.ts`.
  - `PortAccess.ts` is not edited; a test pins `isAnyActedLeaf` to the negation of `isResourceScoped`.
  - devtools `PortReading.ts` is unchanged: it reads a recorded port call's `scope`, which the span derives from the request and decodes as a closed literal, not a policy leaf (refined at the Phase 100 discuss, 2026-11-27).
- [x] **EFFX-04**: `evaluate`, `toPredicate` and `explain` agree on every out-of-union value. A test covers each value in each reader.

### A deny rule that cannot get an answer refuses (F1, core, Breaking minor)

- [x] **DENY-01**: A decision record is written before any code: a per-outcome table giving, for each leaf answer, whether it is "undetermined" for a Deny row, and why. Owner decision applied:
  - **Undetermined:** relationship `Unknown`, acted `Unknown`, `ReferenceAbsent`, `Incomparable`.
  - **Not undetermined (the rule does not apply):** `ValueAbsent` and `NoneOnFile`.
  - The record also fixes the propagation rule through `AllOf`/`AnyOf`/`Labeled`/`Obliged`/nested `Rules` (first-denial provenance vs Kleene), keeps `not(...)` unchanged (ADR-QD-020), and states where the undetermined mark lives (on `Trace` as an optional field, or walk-internal) together with its wire-version consequence.
- [x] **DENY-02**: Regression tests on the phase base are RED.
  - `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], { combining: "DenyOverrides" })` with the default `RelationshipResolverNever` allows a member today.
  - The same holds for `denyWhen(hasActed(…, { scope: "Any" }))` under `DecisionHistoryUnknown`, and for an undetermined `ReferenceAbsent`/`Incomparable` comparison.
- [x] **DENY-03**: In `evaluate`, under `DenyOverrides` and `FirstApplicable`, an undetermined Deny row refuses.
  - `PermitOverrides` keeps its outcome, but the reason names the undetermined row rather than "no rule applied".
  - An undetermined Permit row stays "not applying".
  - The sequential and concurrent rules paths give identical traces (a matrix of combining × {deny, permit} × {undetermined, applies}).
- [x] **DENY-04**: Within a Deny row, a missing attribute and "nothing on file" still mean "does not apply". Tests pin both, including the `15-rules.md:220` example, the website rule-tables page, the `sealedRows` BDD steps and the `Predicate.test.ts` sealed-row cases, all unchanged.
- [x] **DENY-05**: `explain` shows an undetermined Deny row as "could not be established", in its wording and its aligned trace, without the inspector parsing `reason`.
  - `Simplify.ts` never turns an undetermined Deny condition into an established false.
  - INV-QD-024 is restated over (allowed, undetermined).
- [x] **DENY-06**: `toPredicate` agrees with `evaluate`, and so do the `@qadi/predicate-sql` and `@qadi/predicate-prisma` renderers.
  - A spike first decides between carrying "undetermined" into the compiled filter and refusing such Deny rows with `PolicyNotTranslatable`.
  - Undetermined is never encoded as a constant that `negate` could turn into an allow.
  - A differential property shows `evaluatePredicate` against `evaluate` on generated policies whose generators draw undetermined answers inside Deny rows. Use `effect/Arbitrary` if it covers the leaves; otherwise use fast-check.
- [x] **DENY-07**: The spec chain moves in the same phase:
  - ADR-QD-023 is amended so its "never because something under it was unavailable" claim becomes true;
  - a note is added to ADR-QD-020;
  - `15-rules.md`, `09-acl.md`, `16-predicates.md`, `31-predicate-compilation.md` and `18-explanation.md` are updated, along with the affected invariants and traceability;
  - a `@qadi/core` minor changeset ships with an upgrade-guide entry;
  - the docs and example are swept.

### `not(...)` and a composite matcher keep a Deny row's "can't answer" (Phase 101 review WR-01, WR-02, core, Breaking minor)

The owner attached these to v1.13 on 2026-11-27, moving them out of Future Requirements. In the same answer (an AskUserQuestion, 2026-11-27) the owner approved flipping the `UndeterminedDeny.test.ts` tests that lock in today's behaviour, in the same commit as the fix.

- [x] **UNDT-01**: Regression tests on the phase base are RED:
  - WR-01: `not(rules([denyWhen(U), permitWhen(P)]))` allows today while `U` has no answer (pinned at `UndeterminedDeny.test.ts:367` and `:803`, ADR-QD-020). It must not allow.
  - WR-02: a Deny row over `fieldMatch`, `someMatch`, `everyMatch` or `size` whose inner reference is absent, or whose inner value is incomparable, reads as "does not hold", so a later Permit row wins (pinned at `UndeterminedDeny.test.ts:296`, ADR-QD-214 Consequences). It must refuse, as the same comparison does on its own.
- [x] **UNDT-02**: A decision record comes before any code: an ADR-QD-214 amendment (or a new ADR) and an ADR-QD-020 amendment. It states how `not(...)` reads an undetermined child (it refuses rather than inverts) and how each composite matcher carries an inner `ReferenceAbsent` or `Incomparable` out. `ValueAbsent` and `NoneOnFile` still mean "does not apply" (owner decision D2), inside a composite matcher too.
- [x] **UNDT-03**: `evaluate`, `toPredicate`, `explain`, `Simplify` and the `@qadi/predicate-sql` and `@qadi/predicate-prisma` renderers agree. The differential property draws undetermined answers under `not` and inside each composite matcher. Undetermined is never encoded as a constant that `negate` could turn into an allow.
- [x] **UNDT-04**: The spec chain moves in the same phase: `15-rules.md`, `16-predicates.md`, `18-explanation.md`, the invariants ADR-QD-214 touched, and traceability. There is a `@qadi/core` changeset, and the 0.13 upgrade section gains the two newly refused shapes.

### The decision cache is keyed on a snapshot (F2, core)

- [x] **CKEY-01**: Regression tests on the phase base are RED.
  - An Allow cached for `doc = {id:"d1", ownerId:"alice"}`, then `doc.ownerId = "bob"` and the same check, hits the stale Allow.
  - The same happens through a reused `AuthSubject` whose `attributes` change.
  - A set of colliding string keys makes each lookup do O(N) structural compares.
- [x] **CKEY-02**: `DecisionCache` and `SharedComputation`'s in-flight table are both keyed on a string snapshot built from `canonicalKey(question)` and stored in a native `Map`.
  - The `insertionOrder` `Chunk` is deleted.
  - No Effect `HashMap`/`Hash` stays on the key path.
- [x] **CKEY-03**: A question `canonicalKey` refuses (for example a class instance) runs uncached and uncoalesced and is reported as the existing `"miss"` outcome. The closed `CacheOutcome` wire schema is unchanged.
- [x] **CKEY-04**: The key's cost is measured on the phase base and after with `scripts/bench/ab.sh` and `analyze.mjs` (no workload above +5%, geometric mean at most +2%). Each policy's key is memoised in a `const WeakMap`, so cache hits do not get slower. (owner accepted the measured cost on 2026-11-28, ADR-QD-216)
- [x] **CKEY-05**: Spec and docs:
  - `Question.ts`'s INV-QD-030 paragraph and `21-decision-cache.md` state the snapshot rule;
  - they state that mutating an object during an evaluation is out of contract;
  - the affected invariants and traceability move.

### A hydration seed is never served to another subject (F3, react)

- [x] **SEED-01**: Regression tests on the phase base are RED.
  - A seed made for X is served after the subject becomes Y while X's first check is pending.
  - It is served indefinitely after the subject becomes `undefined`.
- [x] **SEED-02**: `read` spends the seed in two cases: when the current subject is defined and its id differs from `seeded.subjectId`, and when the subject goes from defined to `undefined`.
  - A subject that is `undefined` from mount still serves the seed until it is defined.
  - X → Y → X never brings the seed back.
  - Whether a registry recycle clears the spent flag is decided at discuss (spent-forever is the safe reading).
- [x] **SEED-03**: An end-to-end test through `QadiProvider` shows that a seed hydrated for one subject is never shown to a provider whose subject differs.
  - The render-sequence tests in `QadiProvider.test.tsx` stay unchanged.
  - The pure spend rule sits in a file the React mutation gate measures, or that gate's file list is extended.
- [x] **SEED-04**: INV-QD-022 and BEH-QD-151 are restated, and `DECISION_READ_BUDGET` is unchanged.

### Children see `Rechecking` while a subject change is pending (F7, react)

- [x] **SUBJ-01**: A regression test on the phase base is RED. A child that mounts in the same render as a subject change, X to Y, reads X's Allow and acts on it in its own `useEffect`.
- [x] **SUBJ-02**: While the provider's `subject` prop and the registry's subject differ, every surface reports `Rechecking`, for every outcome other than `Pending`:
  - `<Can>`/`<Cannot>`, `useCan`, `useProjected`, `useCans`, `useQuestions` and `useDecisionSuspense`;
  - the gate registry state.
  - Subjects are compared with `subjectEquivalence`, never `===`.
  - The registry subject is read with a subscribed `useAtomValue`, with no render-phase write.
- [x] **SUBJ-03**: The mapping lives beside `outcomeOf` in `DecisionOutcome.ts`. It holds under StrictMode, `<Activity>`, SSR, and an inline subject recreated on every render (which must not flicker). The newsroom example still passes `pnpm example`.
- [x] **SUBJ-04**: The "accepted one-frame window" text in BEH-QD-067 (`09-react.md`) and the affected invariants are rewritten.

### The audit circuit breaker never abandons a live probe (F5, audit)

- [x] **PROBE-01**: A pure regression test over the breaker's transition function is RED on the phase base.
  - It takes a clock argument, `resetTimeoutMs: 5000`, and a probe still running at 5s.
  - The breaker re-opens and drops the probe's late success, so it never closes.
- [x] **PROBE-02**: The transition function stays correct whatever the configuration:
  - a claimed probe is not aged out before the probe's own bound;
  - an unclaimed half-open window still ages out;
  - a probe that never settles is still released, so the breaker cannot wedge half-open.
  - The bound comes from one place, inside the sink, and is never a new user setting.
  - The design (claim time on the state, or no age-out while claimed) is decided at discuss.
- [x] **PROBE-03**: The `Duration.infinity` behaviour is stated and tested. Exact-boundary table rows kill the mutants, and `stryker.audit.mjs` is re-taken.
- [x] **PROBE-04**: ADR-QD-158 is amended, and INV-QD-052 and BEH-QD-251 move.

### Audit staging has its own breaker (F6, audit, Breaking minor)

- [x] **STAGE-01**: A regression test on the phase base is RED. With a hung staging store, every decision waits `storeCallTimeout` on stage, and again on commit, even while the trail breaker is open.
- [x] **STAGE-02**: Staging (stage and commit) runs under its own breaker instance:
  - it uses the same transition function and its own permit;
  - it sits outside the trail permit;
  - it reports its own transitions metric, declared once with a row in `25-inspection.md`.
- [x] **STAGE-03**: The closed outcome unions gain full shed variants (`StageShed`, `CommitShed`, with their `UnwrittenRow` and report words).
  - A record is never silently dropped: trail shed plus staging shed is `Lost`, reported, with the entry passed to `onOutcome`.
  - A breaker-state matrix test and the never-silent property cover every combination.
- [x] **STAGE-04**: A `@qadi/audit` minor changeset with an upgrade-guide entry ships. The affected BEH, INV and ADR entries (ADR-QD-056/126/158/161) and traceability move.

### `decodeDecisionStream` buffers with a bound (F8, core + devtools)

- [x] **FEED-01**: Regression tests on the phase base:
  - RED: a reader that never drains grows its queue without bound.
  - A prelude larger than the planned capacity arrives in one chunk. The test pins that the backlog and `synced` are never truncated.
- [x] **FEED-02**: Only the live half is bounded. The backlog prelude up to `synced` is drained whole, then live frames go through `Stream.toQueue` with `{ capacity, strategy: "sliding" }`, matching the server's `PubSub.sliding`. The capacity is validated as a positive integer.
- [x] **FEED-03**: `@qadi/devtools` `Source.ts`'s own unbounded queue and its `early` array are bounded by the same rule.
  - Whether a drop is counted or silent is decided at discuss. `Queue` has no drop hook in 4.1.2.
  - BEH-QD-201/203/314/349 and `26-decision-stream.md` move.

### A port request key refuses a host value it cannot walk within a budget (Phase 102 finding, core; owner decision 2026-11-28)

- [x] **PKEY-01**: Regression tests on the phase base:
  - RED: a port request holding a proxied array that claims length 2^32−1 makes `canonicalKey` attempt `Array.from({ length })`, and V8 aborts the process (`SIGABRT`, out of memory) instead of refusing. Run it in a child worker so the abort is observed, not suffered.
  - The same for a request holding a very large array, a very large `Set` and very deep nesting: each must refuse in time proportional to the budget, never to the value.
- [x] **PKEY-02**: Every port request key (the derived ports' `key` in `PortDerivation.ts` and `CustomPredicate.ts`'s `key`) walks under a budget through `PortKey.ts`'s `walkKey`, and a value over the budget is a typed refusal through the port's existing key-refusal path, never a thrown error and never a defect. The question key's budget (ADR-QD-216) and its text stay as they are.
- [x] **PKEY-03**: The budget's size and what a refused key does to the request (served unkeyed, or failed typed) are decided at discuss and recorded in an ADR. The affected BEH, INV and ADR entries (the port key's, ADR-QD-216) and traceability move, with a `@qadi/core` changeset.

### Cross-cutting (every v1.13 phase)

- [x] **AX-01**: `pnpm check:pr < /dev/null` is green at the end of each phase.
- [x] **AX-02**: Spec ids:
  - Each phase reserves its ids with `node scripts/next-id.mjs` at the phase's start. It reads every worktree, so v1.12's ids are never reused.
  - The first ids are already reserved: ADR-QD-213, CCR-QD-492, INV-QD-445, BEH-QD-836.
  - Each phase records its ADR (or names it "Unused" in its CCR row), its CCR row, and its BEH, INV and traceability changes.
- [x] **AX-03**: Before writing new code, each phase checks the installed effect 4.1.2 for a native module that does the job. It names the module with `file:line`, or says in one line why the closest one does not fit.
- [x] **AX-04**: Nothing new is added from this list: `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `async`/`await` in src, ambient `console`/`process.env`/clock, `Record<string, unknown>`, `// Stryker disable`, a module-scope `let`. A budget changes only together with its AGENTS.md table, in one commit.
- [x] **AX-05**: Coverage thresholds hold (core at least 95%, the others at least 90%). The Stryker score of touched files does not fall: it is re-taken per phase at the phase base and at close with the same invocation. A drop is closed with a test, never re-baselined.
- [x] **AX-06**: Each phase opens with a regression test written on the phase base:
  - RED for the change, green for preserved behaviour;
  - it runs under `TestClock` where time matters;
  - the failing text is recorded.
- [x] **AX-07**: `spec/overview.md` names every added export and drops every removed one (gate 13), and gate 14 probes every changed public signature. Each edited public package gets a changeset: a patch, or a minor for F1 and F6.
- [x] **AX-08**: No D-numbers, plan-local ids or phase numbers enter shipped source, test titles or BDD scenarios. Nothing is released, published, pushed or merged. Nothing under `.planning/milestones` is staged with `git add -A`. The `arch-wave-17` worktree is never touched.

## Future Requirements

- Exact Kleene three-valued composition, if the DENY-01 record chooses first-denial provenance.
- The O(N³) obligation merge (a code comment notes the limit).
- `subject(...)` references ignoring `AttributeResolver` (possibly intended).
- Audits of `@qadi/devtools`, `@qadi/testing`, `examples/`, `apps/` and `scripts/`, which the 2026-11-27 audit did not read.

## Out of Scope

| Item | Reason |
|------|--------|
| Refusing a Deny row on a missing attribute or "nothing on file" | Owner decision 2026-11-27: those mean "does not apply" |
| A per-rule strictness option on `denyWhen` | Owner chose the global rule; adds API surface for no current need |
| `Cache`, `RcMap`, `HashMap`, `Data.Class` as the F2 store | They key by Effect's identity-cached, unseeded `Hash`, which keeps the defect |
| Deep-freeze or `structuredClone` in `questionOf` | Cost on every question and mutates caller objects (CONTEXT) |
| Only refusing `resetTimeoutMs < 2 × storeCallTimeout` | Leaves the transition function wrong by itself (CONTEXT) |
| Skipping staging while the trail breaker is open | Staging is the recovery path in exactly that case; loses the record (CONTEXT) |
| Upgrading any dependency | STACK: every API needed is installed |
| Formatting with `oxfmt` | AGENTS.md §17 |
| Merge, release or publish | Standing instruction: release only when the user explicitly asks for "the release" |

## Traceability

Which phases cover which requirements. Each phase-specific requirement maps to exactly one of Phases 100 to 107 or the inserted Phase 101.1; the eight cross-cutting requirements (AX-01..08) apply to every phase and are listed under each phase in the roadmap as "Cross-cutting".

| Requirement | Phase | Status |
|-------------|-------|--------|
| EFFX-01 | Phase 100 | Complete |
| EFFX-02 | Phase 100 | Complete |
| EFFX-03 | Phase 100 | Complete |
| EFFX-04 | Phase 100 | Complete |
| DENY-01 | Phase 101 | Complete |
| DENY-02 | Phase 101 | Complete |
| DENY-03 | Phase 101 | Complete |
| DENY-04 | Phase 101 | Complete |
| DENY-05 | Phase 101 | Complete |
| DENY-06 | Phase 101 | Complete |
| DENY-07 | Phase 101 | Complete |
| UNDT-01 | Phase 101.1 | Complete |
| UNDT-02 | Phase 101.1 | Complete |
| UNDT-03 | Phase 101.1 | Complete |
| UNDT-04 | Phase 101.1 | Complete |
| CKEY-01 | Phase 102 | Complete |
| CKEY-02 | Phase 102 | Complete |
| CKEY-03 | Phase 102 | Complete |
| CKEY-04 | Phase 102 | Complete |
| CKEY-05 | Phase 102 | Complete |
| SEED-01 | Phase 103 | Complete |
| SEED-02 | Phase 103 | Complete |
| SEED-03 | Phase 103 | Complete |
| SEED-04 | Phase 103 | Complete |
| SUBJ-01 | Phase 104 | Complete |
| SUBJ-02 | Phase 104 | Complete |
| SUBJ-03 | Phase 104 | Complete |
| SUBJ-04 | Phase 104 | Complete |
| PROBE-01 | Phase 105 | Complete |
| PROBE-02 | Phase 105 | Complete |
| PROBE-03 | Phase 105 | Complete |
| PROBE-04 | Phase 105 | Complete |
| STAGE-01 | Phase 106 | Complete |
| STAGE-02 | Phase 106 | Complete |
| STAGE-03 | Phase 106 | Complete |
| STAGE-04 | Phase 106 | Complete |
| FEED-01 | Phase 107 | Complete |
| FEED-02 | Phase 107 | Complete |
| FEED-03 | Phase 107 | Complete |
| PKEY-01 | Phase 108 | Complete |
| PKEY-02 | Phase 108 | Complete |
| PKEY-03 | Phase 108 | Complete |
| AX-01 | Phases 100–108 and 101.1 (every phase) | Complete |
| AX-02 | Phases 100–108 and 101.1 (every phase) | Complete |
| AX-03 | Phases 100–108 and 101.1 (every phase) | Complete |
| AX-04 | Phases 100–108 and 101.1 (every phase) | Complete |
| AX-05 | Phases 100–108 and 101.1 (every phase) | Complete |
| AX-06 | Phases 100–108 and 101.1 (every phase) | Complete |
| AX-07 | Phases 100–108 and 101.1 (every phase) | Complete |
| AX-08 | Phases 100–108 and 101.1 (every phase) | Complete |

**Coverage:**
- v1.13 requirements: 50 total (42 phase-specific + 8 cross-cutting)
- Mapped to phases: 47 (39 phase-specific, each to exactly one phase: Phase 100 4, Phase 101 7, Phase 101.1 4, Phase 102 5, Phase 103 4, Phase 104 4, Phase 105 4, Phase 106 4, Phase 107 3; 8 cross-cutting, each applying to all nine)
- Unmapped: 0

---
*Requirements defined: 2026-11-27*
*Last updated: 2026-11-27 after attaching UNDT-01..04 (Phase 101.1, from the Phase 101 review)*
