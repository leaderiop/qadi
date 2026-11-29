# Feature Research: v1.13 Audit Fixes (F1 to F8)

**Domain:** eight fixes to an Effect v4 authorization library (`@qadi/core`, `@qadi/react`, `@qadi/audit`). No new product surface: each "feature" is the observable behaviour a fix must establish, stated as a testable requirement (`R-Fn-m`), with the edge cases its RED-first regression test must cover and what the fix must not do.
**Researched:** 2026-11-27 in the `audit-fixes` worktree (base `d2cc3e06`). Read-only: no source edit, no `next-id.mjs`.
**Confidence:** HIGH for current behaviour (every Qadi claim cites file:line or a spec id, read in this worktree). HIGH for Cedar and OPA behaviour (official docs). MEDIUM for XACML deny-overrides and first-applicable pseudocode (Table 4 and the Indeterminate{D}/{P}/{DP} definitions were read in the OASIS core spec; Appendix C was not retrievable, the combining pseudocode is from memory). MEDIUM for the shape of the fixes: design is the planner's, the requirements below are findings. LOW only where marked.

Citations: `Walk.ts:768` means `packages/core/src/Walk.ts` line 768. Spec ids are as in `spec/`. "Decided" means decided in `.planning/milestones/v1.13-CONTEXT.md`; "Recommended" is this research's opinion and is marked as such.

---

## F1. A deny row whose condition cannot be established refuses (core, Breaking)

### 1.1 What the code does today

- `evaluateRules.step` returns `false` whenever `!trace.allowed` (`Walk.ts:768-770`), so a denied condition is "this row does not apply", whatever the reason it denied.
- Every leaf already says why it denied, and the distinction is in the code, then discarded:
  - `Verdict` = `Held | NotHeld | ValueAbsent | ReferenceAbsent | Incomparable` (`Compare.ts:47`).
  - `RelationshipOutcome` = `Held | Unrelated | Unknown` (`LeafNeeds.ts:273`).
  - `ActedOutcome` = `Held | Unknown | Performed | NotPerformed` (`LeafNeeds.ts:280`).
  - `SignatureOutcome` = `Held | NoneOnFile | NoneMatching` (`LeafNeeds.ts:283`).
  - `isHeld` is the one test of "allowed" (`LeafNeeds.ts:301`). `deny(...)` builds a `Trace` with no field that says "could not establish" (`Walk.ts:88-102`, `Decision.ts:26-57`).
- `toPredicate` has the same hole in its own algebra: it folds every leaf to `constant(isHeld(...))` (`Predicate.ts` `run`, `AskAttribute`/`AskActed` arms) and `formulaFor` builds `DenyOverrides` as `and([negate(or(denies)), or(permits)])` (`Predicate.ts:535`). A deny row folded to `False` becomes `negate(False) = True`, so the permit side wins.
- Spec already promises the opposite: ADR-QD-023 ("A `Deny` rule denies because it applied, never because something under it was unavailable", `spec/decisions/023-combining-algorithms.md:199`), `spec/models/09-acl.md:174-181`, `spec/behaviors/15-rules.md:52-56`. The only requirement near it, BEH-QD-115's last block (`15-rules.md:164-170`), covers typed failures, not denials.

### 1.2 How comparable systems treat a deny/forbid whose condition cannot be evaluated

| System | Behaviour | Source | Confidence |
|--------|-----------|--------|------------|
| XACML 3.0 | A rule whose condition is `Indeterminate` takes `Indeterminate{D}` if its effect is Deny, `Indeterminate{P}` if Permit (core spec Table 4, section 7.11). `{D}` means "could have evaluated to Deny, not Permit"; `{DP}` is either (section 7.10). Deny-overrides: any `Deny` wins; otherwise an `Indeterminate{D}` beats a `Permit` (`{D}` plus a Permit or `{P}` becomes `{DP}`); a final PDP answer is plain `Indeterminate`, which a deny-biased PEP enforces as a refusal. A missing attribute is an empty bag (not applicable) unless `MustBePresent="true"`, which makes it `Indeterminate` (section 7.3.5). | OASIS XACML 3.0 core spec | MEDIUM (Table 4, definitions and MustBePresent read; Appendix C pseudocode from memory) |
| XACML first-applicable | The first rule that is not `NotApplicable` decides, and an `Indeterminate` rule of either effect returns `Indeterminate`. | Appendix C, from memory | MEDIUM |
| Cedar | A policy that errors during evaluation is skipped: it does not contribute to the decision. A `forbid` that errors therefore does not forbid; the error is reported in the response diagnostics together with the determining policies. The author's defence is the `has` guard and schema validation. | docs.cedarpolicy.com/auth/authorization.html | HIGH |
| OPA/Rego | An undefined reference halts the rule body, so the rule is undefined. A `deny` rule that hits an undefined input adds nothing to the deny set, so `count(deny) == 0` allows. The style guide tells authors to add a separate rule that checks presence. `--strict-builtin-errors` covers built-in errors, not undefined references. | openpolicyagent.org/docs/style-guide, /docs/errors | HIGH |

Reading for Qadi: Cedar and OPA are the fail-open-for-forbid family, and today's Qadi is in it by accident (it contradicts its own ADR). XACML is the fail-closed family, and it is what the decided fix matches: a Deny rule that cannot be evaluated refuses, the same as `Indeterminate{D}` under a deny-biased PEP. Consequence XACML also teaches: once "cannot establish" refuses, the author needs a way to say "absent is a plain no" (XACML's `MustBePresent=false`, Cedar's `has`). See R-F1-9.

### 1.3 Pinning "undetermined": what each leaf answer means

"Undetermined" = the leaf could not establish whether its condition holds. "Determined false" = it established that it does not hold. A held leaf is determined true.

| Leaf answer | Where | Class under F1 | Reason / analogue |
|-------------|-------|----------------|-------------------|
| `Unknown` (relationship) | `LeafNeeds.ts:273`, `RelationshipResolver.ts:98` | **undetermined** | "nobody can say"; `RelationshipResolverNever` answers it (`:368`). XACML: PIP unreachable. |
| `Unknown` (acted, both polarities) | `LeafNeeds.ts:280,313-318`, `DecisionHistory.ts:64` | **undetermined** | A deny row `denyWhen(hasActed(e))` or `denyWhen(hasNotActed(e))` must refuse under an unwired history port. ADR-QD-020 made the port three-valued so Unknown is neither polarity. |
| `ValueAbsent` | `Compare.ts:36,59-150` | **undetermined, except for `Exists`** | XACML `MustBePresent=true`. Owner decision. See R-F1-9 for `Exists`. |
| `ReferenceAbsent` | `Compare.ts:37` | **undetermined** | The thing compared against is missing. XACML: missing attribute inside the expression. |
| `Incomparable` | `Compare.ts:39`, `Matcher.ts:689-721` | **undetermined** | A type or finiteness mismatch is a processing error in XACML terms. |
| `NoneOnFile` | `LeafNeeds.ts:283,386-387` | **undetermined** (decided) | The weakest member: `SignatureHistoryNone` answers "no signatures" for an unwired port (INV-QD-007, `invariants.md:228-250`), so the port cannot tell unwired from genuinely none. Treated like `Unknown`. `NoneMatching` (some on file, none match) is determined false. |
| `NotHeld`, `Unrelated`, `Performed`, `NotPerformed`, `NoneMatching`, role/permission/action false, `HasCustom` false | `LeafNeeds.ts:267-318,376-388` | determined false | A comparison or lookup that ran and answered no. `Unrelated` is a closed-world answer (`RelationshipResolver.ts:266`). |
| A typed failure or defect | INV-QD-006 (`invariants.md:189`) | not a leaf answer | Already fails the whole evaluation; unchanged and out of scope. |

### 1.4 Composites: how undetermined propagates (Recommended)

A condition's result is one of: allowed (determined true), denied-determined, denied-undetermined. Rules:

| Node | Result |
|------|--------|
| `Labeled`, `Obliged` | transparent: the child's class (`Walk.ts:419-451`). |
| `AllOf` | denied: undetermined iff **the child whose denial ended the walk** was undetermined (the first denial). Not exact Kleene, deliberately: continuing past an undetermined child to look for a determined `false` would spend lookups INV-QD-005 forbids. Order-sensitive but fail-closed, and a concurrent walk folds exits in input order so it gives the same answer (INV-QD-020). |
| `AnyOf` | allowed on any allow. Denied: undetermined iff **any** child was undetermined (all children were visited, so this is exact Kleene: false OR unknown = unknown). |
| `Not` | **unchanged**: `not(undetermined)` allows, determined (ADR-QD-020; out of scope by decision). Record it in the ADR as the one construct that launders undeterminedness; do not fix it here. |
| `Rules` as a condition | an inner table that refused because of an undetermined Deny row is undetermined to the outer row; one that refused because of an applying Deny or "no rule applied" over determined rows is determined false. |
| composite matchers (`FieldMatch`, `SomeMatch`, `EveryMatch`, `Size`) | unchanged: they report their own absence and shape, never the inner matcher's (`Matcher.ts:643-651`, D-08-b), so an absent inner field reads determined `NotHeld`. A residual hole for deny rows over nested fields; record it as known (R-F1-17), do not widen this fix to it. |

Simplification stays sound under these rules: `Simplify.ts` collapses singletons and flattens same-strategy nesting only, and refuses double negation (`Simplify.ts:8`); both rewrites preserve the first-denial and any-undetermined provenance. INV-QD-024 (`invariants.md:900`) must still be stated to cover it.

### 1.5 What each combining algorithm does (Recommended; the first bullet of each is Decided)

| Combining | Undetermined Deny row | Undetermined Permit row |
|-----------|-----------------------|--------------------------|
| `DenyOverrides` | **Refuses.** It cannot be overridden by any Permit, so the walk stops at the first row (by index) that either applies as Deny or is an undetermined Deny. Reason names that row. | Not applying. The walk continues. |
| `FirstApplicable` | **Refuses.** The walk stops at the first row that applies (any effect) or is an undetermined Deny. A later applying Permit must not decide. | Not applying. The walk continues. |
| `PermitOverrides` | No change to the outcome (a later applying Permit still wins, as in XACML permit-overrides; with no Permit it denies anyway). The **reason** must change: if no row applied and at least one Deny row was undetermined, the denial says that row could not be established, never "no rule applied". | Not applying. |

Why a Permit row that is undetermined is not made to refuse: `rules([permitWhen(hasRelationship("owner")), permitWhen(hasRole("member"))])` under the default `RelationshipResolverNever` must keep allowing members. Stopping on every undetermined row (XACML first-applicable does) would turn INV-QD-007 (unwired port denies) into "unwired port locks out every other row". One residual, accepted and to be written down: under `FirstApplicable` an undetermined Permit row ahead of an applying Permit row lets the later row's `visibleFields` and obligations decide (not an allow/deny change).

### 1.6 Testable requirements

- **R-F1-1** Spec case, RED on base: `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], { combining: "DenyOverrides" })` for a member, under `RelationshipResolverNever`, denies. Same for `hasActed` and `hasNotActed` with no history wired and for `hasSignature` with none on file. No `Rules.test.ts` test puts an undetermined answer inside a deny row today (v1.13-CONTEXT).
- **R-F1-2** One test per undetermined answer, each as the condition of a Deny row under `DenyOverrides` with a permitting row after it: `Unknown` (relationship), `Unknown` (acted, both polarities), `ValueAbsent`, `ReferenceAbsent`, `Incomparable`, `NoneOnFile`. Plus a determined-false control for each family (`Unrelated`, `NotPerformed`/`Performed`, `NotHeld`, `NoneMatching`), each of which must let the permit win. Every negative has a positive twin that differs only in the answer.
- **R-F1-3** `FirstApplicable`: `[denyWhen(undetermined), permitWhen(true)]` refuses; `[permitWhen(true), denyWhen(undetermined)]` allows (the permit applied first, the deny row is never asked: assert resolver call count); `[permitWhen(undetermined), permitWhen(true)]` allows.
- **R-F1-4** `PermitOverrides`: `[denyWhen(undetermined), permitWhen(true)]` allows; `[denyWhen(undetermined)]` denies with a reason that names the undetermined row, not "no rule applied".
- **R-F1-5** Stop rule (INV-QD-017 amended): under `DenyOverrides` and `FirstApplicable` the walk stops at an undetermined Deny. Assert resolver invocations and the trace's child count, the same two independent means INV-QD-017's enforcement uses (`invariants.md:538-543`). A row after the stopping row is never asked.
- **R-F1-6** Concurrency (INV-QD-020, ADR-QD-026): under `concurrency: "unbounded"` the deciding row is selected by index, so `[denyWhen(undetermined@0), denyWhen(applies@1)]` names row 0 in both modes, and a later typed failure does not pre-empt an earlier undetermined refusal (the existing `Effect.exit` fold, `Walk.ts:803-820`).
- **R-F1-7** Trace and reason: the refusing `Rules` node names the deciding row (`rules[i] ...`, BEH-QD-116) and says it could not be established, in a sentence that names only what was consulted (INV-QD-029, `invariants.md:1128`): relationship text must not claim wiring is the cause (`Walk.ts:202-209`). A deny row must still contribute no fields and no obligations (BEH-QD-112, `15-rules.md:95-107`).
- **R-F1-8** `toPredicate` agrees with `evaluate` (INV-QD-018, INV-QD-058). Cases that can reach it are only those `compileTree` does not refuse: subject-side attribute leaves (ValueAbsent, ReferenceAbsent, Incomparable fold to a constant), unscoped acted leaves (Unknown folds to a constant), and column leaves. `HasRelationship`, `HasSignature`, `HasCustom` and `Obliged` are already refused (`Predicate.ts:392-460`), so `Unknown`-relationship and `NoneOnFile` need no predicate work. The compiled formulas, over T(c) = "condition holds" and U(c) = "condition undetermined":
  - `DenyOverrides`: admit = not(or over Deny rows of (T or U)) and (or over Permit rows of T).
  - `PermitOverrides`: admit = or over Permit rows of T (unchanged).
  - `FirstApplicable`: admit = or over Permit rows i of (T_i and, for every j below i, not T_j and not (U_j and row j is Deny)).
  - Folded constants give T and U directly. A **column** leaf needs a row-level U (cell `undefined`, or non-finite or non-number under `Gte`/`Lt`), which the current `Predicate` ADT cannot say (`Predicate.ts:57-71`: `True | False | Compare | MemberOf | And | Or | Negate`, and `evaluatePredicate` is two-valued, `Predicate.ts:149-168`).
- **R-F1-9** `Exists` is the one matcher whose `ValueAbsent` is the answer to its question, not a failure to answer (`Matcher.ts:681-682`). It must classify as determined false, or `denyWhen(hasAttribute("flag", exists()))` would refuse everyone who lacks the flag. Define determinedness as a function of (matcher tag, verdict) stated once beside `LEAF_VERDICTS`, not as a bare property of `Verdict`. The denial sentence ("has no value", `Walk.ts:139`) may stay.
- **R-F1-10** Authoring idiom is documented and tested: a deny row that should apply only when an optional attribute is present, written so it neither refuses on absence nor fails open (for example an `exists` guard inside an `allOf`, given R-F1-9). Without one, the fix removes the author's ability to write the common "deny if flag set" row.
- **R-F1-11** `explain`: the `Table` rendering's algorithm sentences (`Explanation.ts:480-507`, `combiningText`) must say that a deny row that cannot be decided refuses, per algorithm (`DenyOverrides`: "any applying deny row wins, and so does a deny row that cannot be decided"). INV-QD-031 (one rendering denotes exactly one policy) still holds: nothing in the policy changes, only the sentence's truth. The aligned-trace fold (`foldAligned`, `Explanation.ts:243-284`) must be able to show a row as "could not be established" distinct from "did not apply" (INV-QD-040, `invariants.md:1676`).
- **R-F1-12** Generators: the INV-QD-018 property and the `Rules` generator must draw undetermined answers (absent attribute, absent reference, non-finite, `Unknown` history) **inside Deny rows**. INV-QD-018's own history records that this invariant was broken three times by an operand its generator never varied (`invariants.md:577-632`). Add a simplify property for INV-QD-024 over the same trees.
- **R-F1-13** `not` is pinned, not changed: a test states `not(undetermined)` allows (determined) and a Deny row over it applies, with a comment citing ADR-QD-020, so a later change to `Not` is deliberate.
- **R-F1-14** `Rules` nested as a condition propagates per 1.4, tested with an inner table that refuses because of an undetermined Deny.
- **R-F1-15** Out-of-union values (R-F4-*) interact: an unknown `effect` read as Deny (F4) is also undetermined-aware, so F1 and F4 share one effective-effect function.
- **R-F1-16** The 15-rules worked example (`15-rules.md:217-246`) stays green as written (attributes supplied), and a second example shows a resource lacking `legalHold` now refusing. It is a compiled `typescript` fence (AGENTS.md section 12).
- **R-F1-17** Known residuals recorded, not fixed: `not` (ADR-QD-020); composite-matcher inner absence (D-08-b); an undetermined Permit row under `FirstApplicable` before an applying Permit.

### 1.7 Anti-features (F1 must not)

| Anti-feature | Why requested | Why problematic | Instead |
|--------------|---------------|-----------------|---------|
| Correct the ADR and spec to say deny rows share `not`'s weakness | Smallest diff | Rejected by decision; documents the hole | Fix the code to match ADR-QD-023 |
| A new decision class (`Indeterminate`) or a new public error | XACML parity | `Rules` has no decision of its own (ADR-QD-023 "What is not added"); `NotApplicable` is collapsed into `Deny` on purpose (BEH-QD-113) | The refusal is a `Deny` whose trace says why |
| Turning an undetermined answer into a typed failure | Seems "more honest" | INV-QD-006: a failure fails the evaluation (fault path); this is a refusal on the decision path, and a failure would break `check`'s clean deny for callers | `Deny` with a reason |
| Evaluating past an undetermined `AllOf` child to find a determined false | Exact Kleene | Breaks INV-QD-005 lookup counts | First-denial provenance (1.4) |
| Making undetermined Permit rows refuse | XACML parity under first-applicable | Locks members out when an owner lookup is unwired | Not applying (1.5) |
| Changing `not` | Closing the last launder | Out of scope by decision; ADR-QD-020 owns it | Record, pin with a test |
| Changing `Exists`/composite verdict wording to hide the absence | Avoids touching the matcher | Loses the "has no value" reason that BEH-QD-045 and INV-QD-029 require | Keep the verdict; classify determinedness beside it |

### 1.8 Complexity and shape

**HIGH, the largest item.** Sub-parts, separable for planning: (a) the walk plus trace bit plus reasons (MEDIUM); (b) `explain` wording and aligned-trace state (LOW to MEDIUM); (c) `toPredicate` constants (MEDIUM); (d) column-leaf U for `toPredicate` and the renderers (HIGH).

Open design question for (d), the research flag of this milestone. The `Predicate` ADT is two-valued and public. Options: **(C, recommended given the owner's "most complete design wins")** add the row-level undetermined form to the `Predicate` ADT and `evaluatePredicate`, and have `RenderablePredicate`, `@qadi/predicate-sql` and `@qadi/predicate-prisma` either render or refuse it (INV-QD-047, INV-QD-048, INV-QD-091 follow); **(R)** refuse a Deny row whose condition contains a column leaf that can be undetermined with a new `PolicyNotTranslatable` reason, ship (a) to (c) and lift later. R is cheap but removes row-level deny rows over resource columns, the main use. A SQL NULL arrives as `null`, which `Compare.ts` treats as present (`equalsVerdict(null, x)` is `NotHeld`, not `ValueAbsent`), so for a SQL target only `undefined` (missing key) and non-finite or non-number cells are undetermined; the renderer cost is therefore smaller than it looks, but the generator and the differential tests must cover it.

How the undetermined bit travels is a second decision: a field on `Trace` (it crosses `TraceWire`, `SinkCodec`, the hydration payload and devtools, so INV-QD-003's coordinated edits apply and `DecisionWire` changes) versus a walk-internal result type. Recommended: first-class on `Trace`, because INV-QD-040 requires the inspector to show "could not establish" and a trace that cannot say it would force devtools to parse the `reason` string.

### 1.9 Spec, invariants and behaviour ids to update (same change, AGENTS.md section 11)

- `spec/behaviors/15-rules.md`: BEH-QD-111 (requirement: applicability vs undetermined), BEH-QD-112 table, BEH-QD-115 (stop rule, and its failure requirement now has a sibling), BEH-QD-116 (trace names an undetermined row), BEH-QD-117 example; a new BEH (reserve with `scripts/next-id.mjs`).
- `spec/decisions/023-combining-algorithms.md`: an amendment recording the three-way table (1.5), the `Exists` rule and the residuals; the sentence at line 199 becomes true.
- `spec/decisions/020-decision-history-port.md`: a note that `not` is unchanged and now the one launder.
- `spec/models/09-acl.md:174-181` and `spec/models/25-rubac.md` / `26-xacml.md` (Indeterminate mapping).
- `spec/invariants.md`: INV-QD-017 (stopping condition), INV-QD-005 (names INV-QD-017), INV-QD-018 (+ generators), INV-QD-020, INV-QD-024, INV-QD-029, INV-QD-031, INV-QD-040, INV-QD-058; a new INV for the deny-row property.
- `spec/behaviors/16-predicates.md` (BEH-QD-123/127) and `31-predicate-compilation.md`; `spec/behaviors/18-explanation.md`.
- `spec/traceability.md`; a `features/features/rules` scenario tagged `@REQ-QD-015`.
- `@qadi/core` minor plus an upgrade-guide entry listing the behavioural change: a deny row over an optional attribute that is absent now refuses.

---

## F2. The decision cache returns an old answer after an object is changed in place (core)

**Today:** `Question` holds `resource` and `subject` by reference (`Question.ts:180-190`); `decisionCacheLayer` keys a `HashMap<Question, Trace>` with it (`DecisionCache.ts:235`) and `SharedComputation` keys its in-flight claims on the same live object (`SharedComputation.ts:159`). Effect caches an object's hash by identity, so a mutated `doc` hashes to its old bucket and compares equal to itself. INV-QD-030 (`invariants.md:1192`) and ADR-QD-042 currently state that `Equal`/`Hash` over the live question is the key.

### Testable requirements

- **R-F2-1** RED: cache an Allow for `doc = {id:"d1", ownerId:"alice"}` and a policy keyed on `ownerId`; set `doc.ownerId = "bob"`; the same call with the same `doc` re-evaluates (count resolver or evaluation calls) and returns the new verdict.
- **R-F2-2** Same for an `AuthSubject` whose `attributes` is mutated in place, and for a mutated nested resource object and a mutated array/`Set` member (the key reads whole content, PortKey's walk).
- **R-F2-3** Key = `canonicalKey(question)` snapshot string (`PortKey.ts:144`), computed **once at ask time** and used for lookup, claim, settle and eviction. Structural behaviour is preserved: two structurally equal resources with different property order still hit (INV-QD-030's second consequence, BEH-QD-168 "two structurally equal subjects MUST still hit"); a `Date` and its ISO string still do not collide (INV-QD-030's original defect; `canonicalKey` writes `D...;` vs `s"..."`, `PortKey.ts:174-179`).
- **R-F2-4** `canonicalKey` refuses (circular, a class instance other than `Date`/`RegExp`/`Set`/`Map`, a symbol, a function: `PortKey.ts:170-188`): the ask is **not cached and not coalesced** (there is no key to join on), the walk still runs, and the answer is correct. It is not an error.
- **R-F2-5** Single-flight uses the same snapshot: with a walk in flight for `doc`, mutating `doc` and asking again must not join the old walk. `SharedComputation` is generic over its key (`SharedComputation.ts:12,159`); instantiate it at `string`.
- **R-F2-6** Hash flooding: many questions whose resource fields hash alike each look up in constant time. A regression test asserts time or step growth is not O(N) per lookup (a bench or a count, not a wall-clock threshold).
- **R-F2-7** Existing guarantees hold: INV-QD-379 (a bounded cache holds at most `capacity` and evicts oldest first, `invariants.md:4421`), BEH-QD-166 capacity validation, INV-QD-307/BEH-QD-491 (a `clear` supersedes in-flight claims), `concurrency` not in the key (BEH-QD-643).
- **R-F2-8** Metrics: every ask is still counted once in `qadi_decision_cache_lookups_total` (`EvaluationMetrics.ts:186`). A refused key is counted `miss` (Recommended; no new word, so no edit to the `spec/behaviors/25-inspection.md:906` row), or a new word with that row edited.
- **R-F2-9** Cost is measured: `canonicalKey` walks the whole policy, subject and resource per ask where `Hash` was cached per identity. Re-run `pnpm bench` (`Evaluate.bench.ts`) and record the delta; a policy-only cheap path (cache the policy's key by identity, a policy being immutable) is allowed only if measured as needed.

### Edge cases the tests must cover

Mutation during an in-flight walk (the walk reads live objects; the entry is stored under the snapshot taken at ask time, which may then hold a verdict about the newer state. This is a known residual of rejecting the clone; document it, and optionally recompute the key after the walk and decline to cache on a mismatch); a resource that is a frozen object (no regression); `undefined` resource; very deep resource (the walk is stack-safe, `PortKey.ts`); a resource with a getter that throws (refusal `Unreadable`, `PortKey.ts:225-228`, must not throw out of `getOrCompute`); a host-written cache (BEH-QD-641 to 645) that is handed the `Question`: it keeps receiving the `Question`, and its doc warns that keying on it by reference has the same defect.

### Anti-features

| Anti-feature | Why problematic | Instead |
|--------------|-----------------|---------|
| Deep-freeze or `structuredClone` in `questionOf` | Costs on every question and changes caller objects (rejected by decision) | Snapshot a string |
| `JSON.stringify` as the key | The exact defect INV-QD-030 fixed (Date vs string, dropped `undefined`) | `canonicalKey` |
| Failing the ask when the key cannot be built | A cache must never change an answer (INV-QD-025) | Compute uncached |
| Changing `DecisionCacheShape` | Host caches implement it (BEH-QD-641 to 645) | Key derivation stays inside `decisionCacheLayer` |
| Fixing `@qadi/react`'s question book and the subject atom's equality in the same change | Same class (identity-cached hash over a live object: `QuestionBook.ts` `MutableHashMap`, `subjectEquivalence = Equal.equals`, `AuthSubject.ts:144`), different package, different bounds | List as adjacent risk, separate follow-up |

**Complexity:** MEDIUM. **Spec:** BEH-QD-161 to 168, 439, 491, 641 to 645 (`spec/behaviors/21-decision-cache.md`); INV-QD-025, INV-QD-030 (restated: the key is a snapshot string, not the live question), INV-QD-033, INV-QD-307, INV-QD-379; ADR-QD-031, ADR-QD-042, ADR-QD-043 amended (or a new ADR); the sentences that say `DecisionCache`'s key is `Equal`-based in `09-react.md` BEH-QD-067 and BEH-QD-168 (`subjectEquivalence` is described as "the rule `DecisionCache`'s key uses").

---

## F3. In React, a server seed is shown to the wrong subject (react)

**Today:** `read` serves the seed while the computed result is `Initial` and never compares `seeded.subjectId` with the current subject (`SeededQuestion.ts:201-250`). With the subject `undefined` the computation is `Effect.never` (`:177-182`), so the result stays `Initial` for good and the seed with it. `hydrateWith` checks the payload against the subject passed to `hydrate` only (`HydrationEngine.ts:706-718`), and `hydrate` is a pure function that never sees the provider.

### Testable requirements

- **R-F3-1** RED: seed for X, provider subject changes to Y before X's first browser check settles; Y's read is not X's allow. Result is `Pending` (not `Allowed`), then Y's own answer.
- **R-F3-2** RED: seed for X, subject goes from defined to `undefined` (logout) while still `Initial`: the seed is spent and is not served, ever again for this registry, including when the subject later becomes X again (BEH-QD-151 "MUST NOT be read again", INV-QD-028).
- **R-F3-3** Unchanged (must stay green): the subject is `undefined` from the start (initial load, no subject yet): the seed **is** served. INV-QD-028's enforcement names this case (`invariants.md:1119-1122`); the decided rule spends a seed only on a defined-to-`undefined` change or a defined mismatch.
- **R-F3-4** Seeded for X, current subject X (structurally equal, `subjectEquivalence`): served as today. Equality is the subject atom's (`QadiAtoms.ts:196-211`), not identity, so a subject rebuilt each render does not spend the seed.
- **R-F3-5** The seed is spent per registry and per question, and stays spent when the decision atom is rebuilt (a remounted gate: BEH-QD-151's third requirement, the `announced` guard).
- **R-F3-6** `hydrate` against a provider subject that differs from the payload's is refused. Because `hydrateWith` cannot see the provider (BEH-QD-145: two pure functions), the refusal belongs where both meet: `makeRegistryOwner` / `QadiProvider` seeding (`RegistryOwner.ts:61-64`). It is reported as a drop, not thrown (INV-QD-022 "fails closed by dropping").
- **R-F3-7** A refusal is a counted drop like every other (BEH-QD-231, 686 to 690): a new refusal reason needs its one stated producer (BEH-QD-688), its bucket and its event order (BEH-QD-689). Adding one without those rows fails the table-checking tests.
- **R-F3-8** Spending a seed emits the existing "seed superseded" announcement at most once (BEH-QD-152) and never reports a mismatch against a decision for another subject.
- **R-F3-9** StrictMode double effects, `<Activity>` hide and show (BEH-QD-746), and eviction past `maxTrackedQuestions` (BEH-QD-517 / ADR-QD-103) do not resurrect a spent seed or spend one early.

### Edge cases

Subject X to Y to X before any settle (seed spent at Y, stays spent); `initialValues` supplying a seed for X while the provider's first subject is Y (never served, so no flash of X's allow at mount); seed for a policy the subject changed away from; two providers sharing one atom set (the grant is per registry, BEH-QD-518).

### Anti-features

| Anti-feature | Why problematic | Instead |
|--------------|-----------------|---------|
| Spending the seed when the subject is `undefined` from the start | Shows every control forbidden for the first frame after load, and breaks BEH-QD-151 and the INV-QD-028 test | Only a defined-to-`undefined` change spends it |
| Serving the seed because the result is `Initial` and the subject "looks right" | The very defect | Compare `subjectId` in `read` |
| A render-phase write or React state to hold the decision | AGENTS.md section 13; ticket 34 reverted a render-phase write | Keep it in the atom graph |
| Throwing from `hydrate` | INV-QD-022: degrade to pre-hydration behaviour | Drop and count |

**Complexity:** MEDIUM (the `read` change is small; the provider-side refusal and its counted reason are the larger part). **Spec:** BEH-QD-146, 151, 517, 518, 152, 688 to 690 (`spec/behaviors/19-hydration.md`); BEH-QD-067 and 516 (`09-react.md`); INV-QD-022, INV-QD-028, INV-QD-317/318; ADR-QD-039, ADR-QD-149.

---

## F4. A rule `effect` or leaf `scope` outside the allowed values fails open (core)

**Today:** any `effect` that is not `"Deny"` is a Permit (`Walk.ts:831`); any `scope` that is not `"Resource"` is `Any` (`ScopedLeaf.ts:37`). The other two readers disagree: `isAnyActedLeaf` is `scope === "Any"` (`PortAccess.ts:484`, so an odd scope there is resource-scoped and refuses), `Explanation.ts:395,402,418` reads `p.scope === "Any" ? ... : "this resource"`, and `formulaFor` filters on `effect === "Permit"` and `"Deny"` only, so an odd effect is in neither list and is ignored (`Predicate.ts:520-540`); `Explanation.ts:691` calls `row.effect.toLowerCase()`, which throws on a non-string. Unknown `combining` and `fieldStrategy` already fail closed and are the pattern to copy (`ShortCircuit.ts:60-93`, `FieldLattice.ts:353`).

### Testable requirements

- **R-F4-1** `effect` other than `"Permit"` denies in `evaluate`: a row `{condition: allows, effect: X}` is read as a Deny row (and, with F1, an undetermined condition under it refuses).
- **R-F4-2** `scope` other than `"Any"` is read as `"Resource"` by all three readers.
- **R-F4-3** One shared predicate each, not three copies: an `effectiveEffect` beside `effectiveCombining` (`ShortCircuit.ts:93`) read by the walk's decisive-effect comparison, its deciding-row check (`Walk.ts:775,831`), `formulaFor`, and `explain`; `isResourceScoped = scope !== "Any"` in `ScopedLeaf.ts` with `isAnyActedLeaf` defined as its negation. A divergence is then a compile or test failure in one place.
- **R-F4-4** The decisive-effect comparison must use the effective effect too, or under `DenyOverrides` an odd-effect row would be read as Deny at the decision but would not stop the walk.
- **R-F4-5** `toPredicate` agrees with `evaluate` row for row (INV-QD-018) on an odd effect and an odd scope, including that a `scope` that is odd on a history leaf is now refused (`Predicate.ts:385`) exactly where `evaluate` now reads a resource id.
- **R-F4-6** `explain` renders an odd effect and scope in words naming the value and what it is read as, as `combiningText` does (`Explanation.ts:500-507`), and never throws: not on a non-string, not on a prototype key.
- **R-F4-7** One test per value, per the decision, built without `as` (AGENTS.md section 6) the way the existing tests do (`JSON.parse(JSON.stringify(raw))`, `Explanation.test.ts:657-675`): strings `"Xor"`/`"deny"`/`""`, prototype keys `"toString"`, `"constructor"`, `"__proto__"`, `"hasOwnProperty"`, and non-strings `42`, `true`, `{}`; for `effect` and for `scope` separately, over `HasActed`, `HasNotActed` and `HasSignature` (the three scoped leaves; `Policy.ts:241-260,337-356`).
- **R-F4-8** Decode still rejects these values (ADR-QD-006), so only in-process policies reach here. A decode test stays green and unchanged.
- **R-F4-9** Scoped reads: an odd-scope leaf with no resource id fails with `MissingResourceId` like a `"Resource"` one (INV-QD-288, `requireResourceId`, `ScopedLeaf.ts:60-72`), never an `Any` read of the subject's whole history.

### Anti-features

Do not add a runtime validator that throws on construction (the smart constructors do not validate, and a throw would turn a fail-closed reader into a crash, BEH-QD-141); do not widen the closed unions; do not map an odd scope to `Any` "for compatibility" (the broader reading is the fail-open one).

**Complexity:** LOW to MEDIUM. Shares `Walk.ts` with F1, so one phase with F1 is reasonable, but F4's tests are independent. **Spec:** BEH-QD-112 (add to the out-of-union requirement, `15-rules.md:67-76`, which today names only `combining`), BEH-QD-092 (Scope), BEH-QD-093 and BEH-QD-607 in `spec/behaviors/12-history.md`, `spec/behaviors/18-explanation.md`, INV-QD-018, INV-QD-288, INV-QD-007; ADR-QD-092 amendment (its sentence "the one fallback that cannot permit").

---

## F5. The audit circuit breaker can stay open forever while the store is healthy (audit)

**Today:** `observeState` ages out a `HalfOpen` window after `resetTimeoutMillis` from `halfOpenAt` and ignores `probeClaimed` (`CircuitBreaker.ts:225-227`). A probe holds its claim through stage plus write, each up to `storeCallTimeout`, so up to 2x (`AuditDecisionSinkLive.ts:198-210,225-235`, default `5s`, `:70-90`). When the age-out lands first the breaker bumps its generation and `Success(oldGeneration)` is dropped by `admittedUnder` (`CircuitBreaker.ts:317-322`).

### Testable requirements

- **R-F5-1** RED (TestClock, `CircuitBreakerTransition` rows plus a sink test): `resetTimeoutMs: 5000`, store answers in about 3s per stage and per write. A probe started when the window opens settles at about 6s as `Success`, the breaker closes, and the next record is `Written`, not `Skipped`. Repeats over several windows without ever staying open.
- **R-F5-2** The transition function itself is correct: the same scenario as a pure `step` sequence (`Claim` at t, `Observe` at t + reset + 1, then `Success(gen)`), asserting the claimed window is not abandoned. The fix lives in `step`/`observeState`, and refusing `resetTimeoutMs < 2 x storeCallTimeout` at build is rejected by decision.
- **R-F5-3** An unclaimed `HalfOpen` still ages out as today (a window nobody probes does not wedge). Ticket #38/H4's guarantee, "none of these can wedge the breaker `HalfOpen` forever" (`CircuitBreaker.ts:44-48`), still holds for a probe that truly never settles: it ages out at the probe's own bound, not at `resetTimeoutMs`.
- **R-F5-4** The probe's bound is an input to the rules (`Rules` carries only `failureThreshold` and `resetTimeoutMillis`, `CircuitBreaker.ts:179-182`): the sink derives it from what runs under the permit (with `storeCallTimeout` 5s: stage 5s plus write 5s). Recommended: age-out of a claimed probe at `max(resetTimeoutMillis, probeBoundMillis)` measured from the claim, so the generation rule stays one `step`.
- **R-F5-5** `storeCallTimeout: Duration.infinity` (the opt-out, `AuditDecisionSinkLive.ts:68-70`): the probe bound is infinite, a claimed probe never ages out, and it is still released on every non-success exit by `withPermit`'s finalizer. State and test it; it is the user's opt-in, not a regression.
- **R-F5-6** Existing breaker behaviour holds (INV-QD-052, INV-QD-335, BEH-QD-251): one probe per window, the lost-claim re-read, release on interruption, stale generations ignored, `announced` exactly when the status changes, a failure while `Open` neither counts nor restarts the window. The model-based property and the 21 transition rows stay green; add rows for "claimed and past `resetTimeoutMillis` but inside its bound" and "claimed and past its bound".
- **R-F5-7** A late `Success` for a probe that was abandoned past its bound is still ignored (generation guard), so a genuinely dead probe cannot close a newer window.

### Anti-features

Do not refuse the option combination at layer build as the fix (rejected; it leaves the state machine wrong); do not add an ambient timer (the breaker deliberately has none, `CircuitBreaker.ts:101-107`); do not let the breaker read the clock inside `step` (`step` takes `now`, `:301-304`); do not trust a late success of an old generation.

**Complexity:** LOW to MEDIUM. **Dependency:** F6 changes what a probe contains (R-F6-9), so the bound must be computed from the final shape; do F5 and F6 as one phase or F5 first with the bound as a parameter. **Spec:** BEH-QD-251 (add the requirement), BEH-QD-379, BEH-QD-561 (option checks, if the bound becomes an option); INV-QD-052, INV-QD-335 (the generation law is unchanged); ADR-QD-158 (one transition function), ADR-QD-126.

---

## F6. A hung staging store adds seconds to every decision (audit)

**Today:** `stageEntry` runs inside the trail breaker's permit scope before the permit is read, with no breaker of its own (`AuditDecisionSinkLive.ts:198-225`); `commit` is awaited after the write (`:128-136,235`); `evaluate` awaits `DecisionSink.record`. A hung staging store costs `storeCallTimeout` on stage and again on commit for every record, and an open trail breaker sheds none of it. BEH-QD-251 requires "While open, `record()` MUST still call `stage()`" because staging is the recovery path then (`33-audit-pipeline.md:276-278`).

### Testable requirements

- **R-F6-1** RED (TestClock): staging hangs, trail healthy. The first `failureThreshold` records each pay up to `storeCallTimeout` of stage; after the staging breaker opens, further records add no staging delay (assert the clock does not advance for the staging step) and are `Written` with a staging outcome that says staging was shed.
- **R-F6-2** Staging gets **its own breaker instance** built by the same `makeCircuitBreaker` (the same transition function, ADR-QD-158), with its own state, generation and probe claim. A stage failure does not trip the trail breaker, and a trail failure does not trip the staging breaker (BEH-QD-251's "MUST NOT trip on `AuditStagingError`" stands for the trail breaker).
- **R-F6-3** Commit is a staging-store call too: a hung `commit` is counted on the staging breaker and shed once it opens. Recommended: commit is its own attempt (its own `withPermit`), not a second call on the stage's permit, because a permit records only its first outcome (`CircuitBreaker.ts:91-93`) and a probe claim must not span the trail write.
- **R-F6-4** **A record is never silently dropped.** The cases, each a leaf of `AuditWriteOutcome` with its row, report and `onOutcome` call:
  - trail written, staging shed: `Written` (durable in the trail);
  - trail open or failed, staging healthy: staged only, as today;
  - **trail open or failed and staging shed**: the entry is in neither; it is `Lost`, warns, increments `qadi_audit_entries_lost_total`, and `onOutcome` receives the encoded entry so the caller can dead-letter it (BEH-QD-252, BEH-QD-578/579);
  - encode refusal: unchanged.
  `qadi_audit_writes_total` still counts every record exactly once (BEH-QD-251).
- **R-F6-5** The shed state is a new variant on `WrittenStaging` and `UnwrittenStaging`, with one `UnwrittenRow` (Lost, with its own word) so `durabilityOf`, the lost label and the line's level agree by construction (BEH-QD-578, INV-QD-341). `AuditLostAgreement.test.ts` (nineteen rows today) and the "eleven leaves" prose (`AuditWriteOutcome.ts:19`, BEH-QD-252's table) grow with it; a variant missed is a compile error at the row's reader (BEH-QD-580).
- **R-F6-6** The staging breaker's recovery works: after `resetTimeoutMs` one staging probe is admitted, success closes it, failure reopens it; concurrent records get one probe (the INV-QD-052 property for the second instance).
- **R-F6-7** Metrics: `qadi_audit_circuit_breaker_transitions_total` is one frequency whose words are the status entered (`CircuitBreaker.ts:380-383`, `spec/behaviors/25-inspection.md:921`). Two breakers need a way to tell them apart. Recommended: a `breaker` attribute (`trail` / `staging`) on that one metric, declared once, with the `25-inspection.md` row updated (house rule `[metric-table]`, `[metric-declaration]`); a second metric declaration is the alternative. `qadi_audit_staging_total` gets the new outcome word for a shed stage and a shed commit, preregistered.
- **R-F6-8** Staging stays non-observable when healthy (INV-QD-051): committed audit entries are identical with and without staging wired, and a record's trail outcome does not depend on the staging breaker's state.
- **R-F6-9** Probe bound (ties to F5): with staging shed or moved out of the trail permit's scope, the trail probe's bound is one `storeCallTimeout`, not two; the sink passes the bound it actually has to the trail breaker.
- **R-F6-10** `onOutcome`, metrics and log are reported once per record and a throwing hook still never fails the record (INV-QD-035).

### Anti-features

| Anti-feature | Why requested | Why problematic | Instead |
|--------------|---------------|-----------------|---------|
| Skip `stage` while the trail breaker is open | Cheapest shed | Staging is the recovery path in exactly that case, so the record is lost (rejected by decision) | Separate breaker |
| Share one breaker between trail and staging | Reuses an instance | A staging outage would stop trail writes, and the reverse | Two instances, one function |
| Drop a record when both are unavailable without reporting | No consumer to tell | INV-QD-036, BEH-QD-252, ADR-QD-056: the library writes no gap marker, so the report is the only record | `Lost` outcome with the entry |
| Fail `record` when staging is shed | Visibility | BEH-QD-252: staging never blocks or fails `record()` | Report through the outcome |
| Call `discard` on the staging port | Cleanup | The port has none; an uncommitted staged copy is left for reconciliation (BEH-QD-252) | Leave it |
| Reading the clock or adding a timer for the staging breaker | Probe pacing | Same function, `now` passed in (AGENTS.md section 6) | Reuse `step` |

**Complexity:** MEDIUM to HIGH (a second breaker is easy; the outcome union, report table, metrics, the commit permit and the doc tables are the work). **Spec:** BEH-QD-251 (amend: stage is skipped only when the staging breaker is open; the "not trip on `AuditStagingError`" clause is about the trail breaker), BEH-QD-252 (the outcomes table and "eleven"), BEH-QD-578/579/580, BEH-QD-379; INV-QD-051, INV-QD-052, INV-QD-335, INV-QD-341; ADR-QD-056, 126, 158, 161 (an amendment or a new ADR); `spec/behaviors/25-inspection.md:918-921`.

---

## F7. After a subject change, child effects can act on the old subject's allow (react)

**Today:** the provider writes a changed `subject` to the registry in a `useEffect` (`QadiProvider.tsx:273`); child effects run before parent effects, so a child mounted in the same commit reads `useCan(adminPolicy) === true` from the previous subject. BEH-QD-067 states this as an "accepted cost... a one-frame window" (`09-react.md:279-287`), and a render-phase write was reverted (ticket 34, `QadiProvider.tsx:253-272`). `GateScope` carries only `atoms` and `writer` (`useGate.ts:157-160`, `QadiProvider.tsx:316`).

### Testable requirements

- **R-F7-1** RED: render with subject X (allowed, settled), re-render with Y and a child that is new in that commit and records the outcome in its own `useEffect`. The recorded outcome is `Rechecking`, never `Allowed` from X. The existing tests cannot see it because the child effect runs before the provider's.
- **R-F7-2** The provider's `subject` prop goes into `GateScopeContext`. `useGates` maps an outcome to `Rechecking` when the prop and the registry's subject differ. A render-phase **read** only: no render-phase write (ticket 34).
- **R-F7-3** "Differ" is `subjectEquivalence` through the subject atom's own equality (`QadiAtoms.ts:196-211`), not identity. A provider re-rendered with a structurally equal subject built inline (`<QadiProvider subject={makeSubject(...)}>`, the pattern that comment names) must not downgrade `Allowed` to `Rechecking`: assert no flicker over many re-renders.
- **R-F7-4** The mapping is built once, beside `outcomeOf` (`DecisionOutcome.ts`), not per surface, because that module is the single reader of decision state (ADR-QD-017, `DECISION_READ_BUDGET`). `Rechecking` has no field to leak the previous allow (`DecisionOutcome.ts:69-80`); `Denied` and `Failed` for the old subject are also not valid for the new one, so Recommended: every non-`Pending` outcome maps to `Rechecking` while the subject is pending.
- **R-F7-5** Every public surface agrees: `Can`, `Cannot`, `useCan`, `useProjected`, the grouped `useCans` and `useQuestions`, `useDecision` (raw result, an ADR-QD-017 opt-in, `useGate.ts:168-174`) and `useDecisionSuspense` (suspends on the atom, so it must also suspend while pending), and the gate registry state the devtools panel reads (`state: outcome._tag`, `useGate.ts:241`). Test each.
- **R-F7-6** After the effect commits the new subject, the registry subject equals the prop, the mapping stops, and the decision is the new subject's own (a re-check, then `Allowed` or `Denied`). The mapping must not outlive the pending window.
- **R-F7-7** The initial render is unaffected (the registry is seeded with the first subject, BEH-QD-067 first requirement) and `subject: undefined` still means "loading" (`Pending`).
- **R-F7-8** Instrumentation stays opt-in: with `instrument` off, no marker and no registration (BEH-QD-740); the rest of the React suite passes untouched (AGENTS.md section 13).
- **R-F7-9** No new React state for decisions (AGENTS.md section 13). The prop travels by context value, memoised so the guarded subtree does not re-render on every provider render (`QadiProvider.tsx:312-316` already memoises `gateScope`; the prop must join its dependencies without defeating that).

### Anti-features

Do not write the subject during render (ticket 34 hung an in-flight re-check); do not hold a decision in `useState`; do not compare by reference; do not add a public hook or export for it (the writer and scope are deliberately internal, ADR-QD-080, ADR-QD-099, `useGate.ts:134-143`); do not make the first-frame flash for a genuine initial load worse.

**Complexity:** MEDIUM. **Spec:** BEH-QD-067 (replace the "accepted one-frame window" requirement, `09-react.md:279-287`), BEH-QD-066, BEH-QD-068, BEH-QD-516, BEH-QD-749 (a recycle's first frame); INV-QD-094 (a re-check never reads as a verdict: extend to a pending subject), INV-QD-046; ADR-QD-017's Consequences paragraph and the React integration guide section 8 that BEH-QD-067 cites.

---

## F8. `decodeDecisionStream` buffers without limit (core)

**Today:** `Stream.toQueue(frames, { capacity: "unbounded" })` (`DecisionStream.ts:255`), and a second unbounded buffer, the `early` array of frames taken while waiting for the prelude (`:258-270`). The server side is `PubSub.sliding` with one `capacity` that also bounds the backlog (`DecisionLog.ts:207`, `DEFAULT_LOG_CAPACITY = 500`, `:51`, BEH-QD-201). `Stream.toQueue` accepts `{ capacity: number, strategy: "sliding" }` in the installed `effect@4.1.2`.

### Testable requirements

- **R-F8-1** RED: a producer far faster than the reader leaves the buffer bounded: at most `capacity` unread frames are held, the oldest unread are dropped and the newest kept, as the server's `PubSub.sliding` does ("a reader slower than `capacity` records loses the oldest it has not pulled, never the newest", `DecisionLog.ts:67-68`).
- **R-F8-2** The **prelude must survive a burst**. A sliding queue evicts the oldest frames, which before `synced` are the backlog. A burst of `backlog (at most capacity) + synced + live` offered before the reader's first `take` must not lose backlog frames. Test: a backlog of exactly the server capacity, `synced`, then more live frames than the queue holds, all in one chunk; the backlog is complete and ordered (`storedRecordOrder`). Recommended: the decoder's capacity is a validated positive-integer option defaulting to a value at least `DEFAULT_LOG_CAPACITY + 1` plus headroom, or the bound applies only to the live half after the prelude, with the pre-prelude phase bounded separately.
- **R-F8-3** `early` is bounded too, or the bound is a lie: frames taken while waiting for `synced` (default wait two seconds, `DEFAULT_SYNC_TIMEOUT`, `:224`) are capped, with the same oldest-dropped rule for live `message` frames, and no `backlog` frame is dropped while a prelude can still arrive.
- **R-F8-4** `Never fails` and `absent versus empty` are unchanged: no prelude in time gives an absent `backlog` and a live half holding what arrived; an empty server gives an empty array (BEH-QD-203). A frame that `decodeRecord` answers `None` for is still left out.
- **R-F8-5** The capacity option is validated like `makeDecisionLog`'s: a positive integer, a thrown message naming the value (`DecisionLog.ts:195-200`), because a zero-capacity sliding queue would accept nothing. This is a defect at the call site, as there.
- **R-F8-6** Resume semantics hold: a resumed stream loses and repeats nothing across a reconnect (BEH-QD-349, BEH-QD-316): a `synced` on the live half is still skipped, and `Last-Event-ID` cursors are unaffected.
- **R-F8-7** Scope end and `TestClock` behaviour unchanged: consumption ends with the caller's scope; the wait is on `Effect.sleep` (ADR-QD-012).

### Anti-features

Do not switch to `"dropping"` (it keeps the stale head and refuses the newest, the inversion BEH-QD-201 explains for `publishUnsafe`); do not use `"suspend"` (back-pressure would block the transport reader the server already protects itself from); do not add a gap event, a new error or a drop counter (the server drops silently by design and parity is the decision); do not read `synced`'s count (ARCH-28 D-28-e, `DecisionStream.ts:236-238`).

**Complexity:** LOW. **Spec:** BEH-QD-201, 314, 349 (`spec/behaviors/26-decision-stream.md`), BEH-QD-203; the `decodeDecisionStream` signature in `spec/overview.md` if an option is added (gate 13); INV-QD-100 only if the read guarantee wording changes.

---

## Feature Dependencies

```
F4 (effective effect / scope) ──shares one effective-effect function with──> F1
F1 (undetermined) ──amends──> INV-QD-017, INV-QD-018, ADR-QD-023
F1 (toPredicate part) ──needs decision on Predicate ADT──> predicate-sql, predicate-prisma, RenderablePredicate

F5 (probe never abandoned) ──bound depends on what runs under the permit──> F6 (staging breaker)
F6 ──adds a leaf to──> AuditWriteOutcome (BEH-QD-252 table, INV-QD-341, AuditLostAgreement)

F2 (cache key) ··adjacent, not required·· F7 / @qadi/react question book (same identity-hash root cause)
F3 (seed spent) ··independent of·· F7, but both edit QadiProvider and the registry owner; F3 first
F8 ── independent
```

### Dependency notes

- **F1 and F4 both change `Walk.ts:768-831`.** One phase for both is reasonable (the context allows it). F4's `effectiveEffect` must exist before F1 reads an effect, or F1 writes the comparison twice.
- **F5 and F6 both change the audit breaker wiring.** F6 decides what a probe contains, F5 needs the probe's bound; one phase, F5's test first.
- **F3 before F7.** Both touch the provider's subject handling; F3's spent-seed rule is simpler and F7's `Rechecking` mapping must not re-serve a seed during the pending window.
- **F2 does not block anything**, and nothing blocks it. Its snapshot string will also be the right key for any later question-book fix.
- **Existing behaviour all eight rest on:** INV-QD-007 (defaults fail closed), INV-QD-006 (failure is not denial), INV-QD-018 (two interpreters agree), INV-QD-020 (concurrency changes lookups, never decisions), INV-QD-025 (a cache hit differs only in speed), INV-QD-028 (seed never outlives the client's answer), INV-QD-052 (breaker atomicity), ADR-QD-017 (stale decisions are not decisions).

## MVP Definition (per fix)

### Launch with (each is one regression test RED on the phase base, then green)

- [ ] F1 evaluate and explain (R-F1-1 to R-F1-7, R-F1-9 to R-F1-14): the live fail-open, Breaking
- [ ] F1 `toPredicate` for folded constants (R-F1-8, subject-side part)
- [ ] F4 effect and scope (R-F4-1 to R-F4-9)
- [ ] F2 snapshot key (R-F2-1 to R-F2-5, R-F2-8)
- [ ] F3 seed spent on subject change (R-F3-1 to R-F3-5)
- [ ] F5 probe never abandoned (R-F5-1 to R-F5-4, R-F5-6)
- [ ] F6 staging breaker and shed outcome (R-F6-1 to R-F6-6)
- [ ] F7 `Rechecking` while the subject is pending (R-F7-1 to R-F7-6)
- [ ] F8 bounded sliding capacity (R-F8-1 to R-F8-3)

### Add in the same milestone, after the above are green

- [ ] F1 column-leaf undetermined in `toPredicate` and the renderers (R-F1-8, column part, decision C or R)
- [ ] F3 provider-side refusal and its counted drop reason (R-F3-6, R-F3-7)
- [ ] F2 performance bench and the hash-flood test (R-F2-6, R-F2-9)
- [ ] F5 `Duration.infinity` rule (R-F5-5); F8 capacity option and validation (R-F8-5)

### Future consideration

- [ ] `not` over undetermined (ADR-QD-020), composite-matcher inner absence (D-08-b), `@qadi/react`'s question book and `subjectEquivalence` identity-hash risk, the O(N^3) obligation merge, `subject(...)` refs ignoring `AttributeResolver` (the last two were excluded by the audit).

## Feature Prioritization Matrix

| Fix | User value | Implementation cost | Priority | Why |
|-----|------------|---------------------|----------|-----|
| F1 deny row undetermined | HIGH (an authorization fail-open) | HIGH | P1 | Most severe; Breaking; contradicts its own ADR |
| F4 odd effect/scope | HIGH (fail-open for in-process policies) | LOW | P1 | Cheap, same file as F1, three-reader agreement |
| F2 cache key | HIGH (stale allow, DoS) | MEDIUM | P1 | A cache that serves a wrong allow is a breach |
| F3 seed to wrong subject | HIGH (breaks INV-QD-022) | MEDIUM | P1 | Cross-user leak shape |
| F7 child effects on old allow | MEDIUM to HIGH | MEDIUM | P2 | One-frame window, but effects can act |
| F5 breaker stuck open | MEDIUM (records lost, config-dependent) | LOW to MEDIUM | P2 | Silent loss of audit records |
| F6 staging stalls decisions | MEDIUM (latency, and loss when combined) | MEDIUM to HIGH | P2 | Availability |
| F8 unbounded buffer | LOW to MEDIUM (client memory) | LOW | P3 | Devtools client; parity with the server |

**Priority key:** P1 must fix, P2 should fix, P3 fix in the milestone, lowest risk.

## Competitor Feature Analysis

| Concern | XACML 3.0 | Cedar | OPA/Rego | Our approach |
|---------|-----------|-------|----------|--------------|
| Deny/forbid whose condition cannot be evaluated | `Indeterminate{D}`; deny-overrides returns Indeterminate (refused by a deny-biased PEP) | Skipped; reported in diagnostics; forbid does not forbid | Undefined; deny set stays empty | Refuse, as XACML (F1) |
| Missing attribute | `MustBePresent` chooses empty bag or Indeterminate | Error; `has` guard | Undefined; explicit presence rule | Undetermined, with `exists` as the determined guard (R-F1-9, R-F1-10) |
| Surfacing the cause | Extended Indeterminate, status code | Diagnostics errors list | Evaluation trace | Trace row says "could not be established" (R-F1-7, R-F1-11) |
| Unknown combining / effect value | Schema-rejected | Parse error | n/a | Fail closed, one shared reader (F4; `combining` already) |
| Cache of decisions | PDP/PEP cache is the integrator's | Integrator's | Integrator's | Key is a snapshot, never the live object (F2) |

## Sources

- OASIS XACML 3.0 core specification (Table 4 rule values, section 7.10 Indeterminate{D}/{P}/{DP}, section 7.3.5 MustBePresent, Appendix C combining algorithms): https://docs.oasis-open.org/xacml/3.0/xacml-3.0-core-spec-os-en.html (MEDIUM; Appendix C pseudocode not retrieved)
- Cedar authorization and diagnostics: https://docs.cedarpolicy.com/auth/authorization.html, validation: https://docs.cedarpolicy.com/policies/validation.html (HIGH)
- OPA policy language, style guide and errors: https://openpolicyagent.org/docs/policy-language, https://openpolicyagent.org/docs/style-guide, https://www.openpolicyagent.org/docs/errors (HIGH)
- Qadi: `.planning/milestones/v1.13-CONTEXT.md`; `spec/behaviors/15-rules.md`, `19-hydration.md`, `21-decision-cache.md`, `26-decision-stream.md`, `33-audit-pipeline.md`, `09-react.md`; `spec/decisions/017`, `020`, `023`, `031`, `039`, `042`, `056`, `092`, `126`, `158`, `161`; `spec/invariants.md` (cited ids); `spec/models/09-acl.md`; the source files cited inline.

---
*Feature research for: v1.13 Audit Fixes (Qadi)*
*Researched: 2026-11-27*
