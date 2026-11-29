# Phase 102: The decision cache is keyed on a snapshot - Context

**Gathered:** 2026-11-28
**Status:** Ready for planning
**Mode:** `/gsd-autonomous` smart discuss. Every grey area below was **decided autonomously** on 2026-11-28 under the owner's standing rule (memory `feedback-autonomous-mode-decides`): take the most complete and clean design, breaking changes are fine, compatibility is never the tiebreaker, closed unions over widening. Nothing here changes an existing test's expectation; the two triggers that would need the owner are listed at the end of `<decisions>`. Requirements: CKEY-01..05 plus AX-01..08 (`.planning/REQUIREMENTS.md`).

<domain>
## Phase Boundary

The decision cache and its in-flight table use the live `Question` object as an Effect `HashMap` key (`DecisionCache.ts:235`, `:254`, `:257`; `SharedComputation.ts:159`, `:165-167`, `:434`, `:447`, `:457-460`). `questionOf` keeps the subject and the resource by reference (`Question.ts:180-190`). Effect caches each object's hash by identity (`node_modules/effect/src/Hash.ts:131-133`, `:166`, `:591`) and each pair's equality result by identity (`Equal.ts:142`, `:237`). Three live defects follow, each confirmed on HEAD `4f89e832` with a probe:

- **Stale answer after an in-place change.** An Allow cached for `doc = { id: "d1", ownerId: "alice" }` is served again after `doc.ownerId = "bob"`. The same happens for a reused `AuthSubject` whose `attributes` object or `roles` `Set` changes. (Probe: the mutated `doc` still answers `Some`; a fresh object equal to the mutated one answers `None`, because the stored hash is stale.)
- **Hash flooding.** Effect's string hash is unseeded djb2 (`Hash.ts:448-454`). Equal-length colliding blocks compose: 1,404 colliding two-character pairs exist over `[a-zA-Z0-9]`, so `2^k` resource ids hash alike, and so do the questions holding them. A `HashMap` collision node is scanned linearly with `Equal.equals` (`internal/hashMap.ts:307`, `:334-335`), so each lookup does O(N) structural compares.
- **Two questions share an entry (INV-QD-030 is false on base).** `Equal.equals({ a: new Number(1) }, { a: new Number(2) })` is `true`. `Equal` compares a class instance over its own and prototype keys (`PortKey.ts:36-41`), so boxed primitives and binary data collide today.

This phase keys both tables on a string snapshot built from `canonicalKey` (`PortKey.ts:144`), taken when the lookup runs and held in a native `Map`. A question the key cannot read runs uncached and uncoalesced and reports `"miss"`. The closed `CacheOutcome` (`EvaluationMetrics.ts`) stays byte-identical.

Out of scope:
- the port request keys (`PortDerivation.ts:117`, `CustomPredicate.ts:269`), which keep `canonicalKey` unbounded and unchanged;
- `@qadi/react`'s `QuestionBook` (a `MutableHashMap` keyed by `Equal`, AGENTS.md §13), which has the same in-place staleness (see `<deferred>`);
- the walk itself, which still reads the live question.

</domain>

<decisions>
## Implementation Decisions

### Area 1: The key (CKEY-02, CKEY-04)
- **D-01: The key is the 5-tuple's `canonicalKey`.** A package-private `questionKey(question)` returns `Result<string, QuestionKeyRefusal>`. For every question within the bound (D-04), its success value equals `canonicalKey([question.policy, question.subject, question.resource, question.action, question.maxDepth])` exactly. The order is fixed, and `canonicalKey`'s tokens are self-delimiting (`PortKey.ts:45-48`), so injectivity is inherited from `canonicalKey`'s own agreement with `Equal.equals` and is not argued again. A fast-check property pins the equality and the refusal agreement: if the tuple's `canonicalKey` refuses, `questionKey` refuses. How the string is assembled from the memoised policy token and the per-lookup remainder is Claude's discretion, provided the property holds.
  - *Rejected:* `canonicalKey(question)` over the object. It needs no memo seam, and it re-walks the policy on every lookup, which defeats D-03.
  - *Rejected:* a hand-written key format. It is a second statement of the domain, and the cause of ARCH-65.
- **D-02: The refusal type is private and closed, and the public `KeyRefusal` is unchanged.** `QuestionKeyRefusal` is a package-private closed union of the public `KeyRefusal` (`PortDescription.ts:85-89`) plus one private `TooLarge { path, limit }` member. `KeyRefusal`, `describeKeyRefusal` and `canonicalKey`'s signature do not move. So no public signature changes, gate 13 (`check-api-surface.mjs`) and gate 14 (`check-package-install.mjs`) see nothing new, and the roadmap's "Breaking: no, patch" stays true.
  - *Rejected:* adding `TooLarge` to the public `KeyRefusal`. That is a closed-union change a host matching it exhaustively breaks on, and no port ever produces the member.
  - *Rejected:* `Option<string>`. It drops the reason a test and a later observability change want.
- **D-03: The policy's key is memoised in a `const WeakMap`, keyed by the root policy object.** `const policyKeys = new WeakMap<Policy, Result<string, QuestionKeyRefusal>>()` at module scope, beside `questionKey`.
  - It mirrors `Policy.ts:1383`'s `depthMemo`: "a policy is an immutable value". A refusal is memoised too, so an unkeyable or oversize policy costs one walk per object.
  - `MODULE_STATE_BUDGET` is untouched, because it counts `let`/`var` only (AGENTS.md §6).
  - The subject and the resource are **never** memoised by identity. Memoising them would be the defect itself.
  - The doc comment states that a policy changed in place after it was first asked is out of contract, as `depthMemo` already assumes.
- **D-04: The key is bounded, and the bound is a refusal.** `canonicalKey` is exponential on a shared acyclic sub-tree, because it keys the sub-tree at each place it occurs (`PortKey.ts:30`).
  - Probe on HEAD: `allOf([x, x, x])` nested 18 deep ran **18.8 s** and refused as `Unreadable` with "Invalid string length". The reason is misleading and the cost is unbounded.
  - `PortKey.ts`'s walk gains an optional length budget through a package-private walker that is generic in its overflow error. `canonicalKey` calls it with no budget and `E = never`, so its type, its behaviour and the ports are unchanged, and no `as` is needed.
  - The budget counts each visited value's minimum contribution to the final text: a leaf's token length, at least 2 for a container, and a key name's length plus 1. The count is therefore at most the final length and at least the number of visits, so the work before a refusal is O(bound), whether the input is deep, wide or shared. An accepted key is at most the bound in UTF-16 code units.
  - One named constant bounds the **whole** key. The policy part is keyed with the full bound and memoised (D-03); the rest is keyed with the bound minus the policy token's length.
  - The value of the constant is Claude's discretion, chosen from D-13's spike. It must give at least 10× headroom over the largest question in the bench and test fixtures, must not exceed 65,536, and is recorded with its measurement in the ADR. It is not a user setting.
- **D-05: Where and when the key is taken.** Once per lookup, synchronously, inside `Effect.suspend` at the top of `getOrCompute`'s returned effect, before `shared.run`'s claim step. The hit check therefore reads the snapshot, and the ARCH-45 I5 atomicity (`SharedComputation.ts:387-452`) is untouched.
  - The roadmap's "at the top of `getOrCompute`" is read as "when the lookup runs", not "when `getOrCompute` is called". An `Effect` value can be run again (a retry), and each run must snapshot afresh.
  - The walk still reads the live `Question`. Mutating any object in the question while its evaluation runs is out of contract (CKEY-05).

### Area 2: A question the key refuses (CKEY-03)
- **D-06: Refused means walked here, unshared and unremembered, reported as `"miss"`.** On a refusal, `getOrCompute` runs `walk(question, concurrency)` directly:
  - no `settle`, no `inFlight` claim, and no coalescing with a concurrent identical ask;
  - `Metric.update(decisionCacheLookupsTotal, "miss")` once;
  - `CacheLookup.outcome` is `"miss"`, so the record's `cacheOutcome` is `"miss"`. That is still true: "the cache was consulted and did not have it" (`Lifecycle.ts:124-127`).

  The `CacheOutcome` declaration and the metric's description literal are not edited. The description is part of the registry key (memory `reference-effect-metric-registry-keying`, AGENTS.md §6 `METRIC_ID_LITERAL_BUDGET`). No span attribute and no log line are added (`SPAN_KEY_LITERAL_BUDGET` unchanged).
- **D-07: What "refused" covers, stated.** These are refused and so run uncached:
  - any class instance in the subject, the resource or the policy: an ORM entity, a `URL`, a boxed primitive, binary data, an `Error`, an Effect data type (`Equal.isEqual`, `PortKey.ts:169`), and `hasCustom` `params` holding one;
  - a function or symbol value, a symbol key, a cycle, a throwing getter or proxy trap;
  - anything over D-04's bound.

  Subclasses of `Date`, `RegExp`, `Array`, `Set` and `Map` are keyed as their base class (`PortKey.ts:164-172`). So `DecisionCache.test.ts:456`'s `CountingRoles extends Set` still keys and still hits. The one limit carried over from `PortKey.ts:41-43`: an object opted out with `Equal.byReference` is keyed by its structure.

### Area 3: The two tables (CKEY-02)
- **D-08: `DecisionCache` holds a native `Map<string, Trace>` and nothing else.**
  - The `insertionOrder` `Chunk` (`DecisionCache.ts:236-248`, `:264-278`, `:295`) is deleted. FIFO is the `Map`'s own insertion order.
  - Eviction after a successful settle deletes keys from the front with a `for…of` over `entries.keys()` that breaks once `size <= capacity`. It has no branch a test cannot reach (the ARCH-114 rule: no `keys().next().done` guard, which would leave an unkillable mutant).
  - `size` is `entries.size`. `clear` is `entries.clear()` followed by `shared.reset()`, in the same `Effect.sync`.
  - A settled key cannot be set twice. The hit check precedes any claim, and `clear` supersedes in-flight claims. So the "one append per insert" reasoning (`:265-272`) collapses into one structure.
  - The `capacity` validation (`:226-233`) stays. Its reasons paragraph is rewritten for the new loop: a `NaN` capacity would now evict every entry instead of none, and a negative one would evict every entry.
- **D-09: `SharedComputation`'s in-flight table is a native `Map`, and its rules do not move.**
  - `makeSharedComputation<K extends string, A, E>`. The constraint makes a value-compared key a type fact, and the five test call sites (`SharedComputation.test.ts:29`, `:190`, `:269`, `:322`, `:641`) already pass `string`, so they compile unchanged.
  - The table is `const inFlight = new Map<K, InFlightClaim<A, E>>()`, a closure-local `const` (not module state).
  - `forget` keeps its identity check (`current === entry`).
  - `reset` applies `afterReset` to every value and then `inFlight.clear()`.
  - `Standing`, `afterReset`, `afterLastLeave`, the one synchronous claim step, `onExit`'s settle-then-forget-then-`Deferred.done` order and the last-leaver rule are unchanged, so ADR-QD-132's staleness and supersede rules (INV-QD-307, BEH-QD-439, BEH-QD-491) hold word for word.
  - The `cached` hook keeps its `Option` return, so the test harness at `SharedComputation.test.ts:25-38` is untouched.
  - The module comment's "a `HashMap`, so `Equal` semantics" (`:12`) becomes "a native `Map` over a string key, so value semantics".
- **D-10: No Effect `HashMap`, `Hash`, `Equal` or `Chunk` stays on the key path.** Both files drop those imports. `Equal.isEqual` inside `canonicalKey` is a type guard, not a hash or a comparison of keys, and is not on the lookup's compare path.

### Area 4: The doc chain in source (CKEY-05)
- **D-11: Every sentence that says the key is `Equal`-compared is rewritten in the same commit as the code.**
  - `Question.ts:128-153`: the INV-QD-030 paragraph is replaced by the snapshot rule. The key is a text snapshot of the question taken when the lookup runs. An object changed in place afterwards is a different question at the next lookup. Changing one while its evaluation runs is out of contract. A question the key cannot read, or one over the bound, is not cached. The JSON-stringify history paragraph stays.
  - `Question.ts:124-126` and `AuthSubject.ts:131-143` (`subjectEquivalence`) say the key "relies on" `Equal.equals`. They become: the key agrees with `subjectEquivalence` on every subject it can read, and refuses the rest. A fast-check property pins that agreement (D-12).
  - `packages/react/src/QadiAtoms.ts:206` ("the one `DecisionCache`'s key uses") is corrected to match.
  - `DecisionCache.ts`: the staleness paragraph (`:154-161`) gains the in-place rule, the FIFO paragraphs (`:194-213`) lose `Chunk`, and the `CacheLookup` doc is left as is.
  - `DecisionCache.bench.ts:1-27`: the header's "structural key / `Equal.equals` walks" becomes the snapshot key.
  - Test comments that name `Chunk.splitAt` or `insertionOrder` (`DecisionCache.test.ts:1054`, `:1078`, `:1222`) are updated. Their titles and assertions are not.

### Area 5: Tests, RED first (CKEY-01, AX-06)
- **D-12: Regressions written on the phase base, run once, each failing text recorded.** Each is a plain-language test title with no phase, plan or requirement id (AX-08).
  - (a) An Allow cached for `doc`, then `doc.ownerId` changed in place: the same check must miss and re-evaluate (Deny). Today it hits.
  - (b) A reused `AuthSubject` literal whose `attributes` object is changed in place. Use a typed `{ tier: string }` object passed by reference; `makeSubject` copies `attributes` (`AuthSubject.ts:78`), so it cannot be used here.
  - (c) The same subject whose `roles` `Set` gains a role in place.
  - (d) Colliding resource ids: `2^k` ids built from one colliding two-character pair, with a base-only self-check that their `Hash.hash` agree. A counting getter or proxy on each stored resource counts the reads that one further colliding lookup makes. The count at N = 16 must equal the count at N = 64. Today it grows with N. This is count-based, with no wall-clock assertion.
  - (e) `{ n: new Number(1) }` then `{ n: new Number(2) }`: two walks. Today one, because the entry is shared and INV-QD-030 is broken.
  - (f) A refused question asked twice concurrently: two walks, both reported `"miss"`. Today one, coalesced.
  - (g) `qadi_decision_cache_lookups_total` after asking a refused question twice: `miss: 2`, read with `Metric.value(decisionCacheLookupsTotal)`. Today `miss: 1, hit: 1`.

  These are green on base and must stay green:
  - equal-but-distinct subjects hit;
  - a reordered resource hits;
  - a `Date` beside its ISO string misses;
  - `undefined` is not absent;
  - `CountingRoles` hits;
  - FIFO and `capacity: 0`;
  - the ARCH-45 race;
  - the clear-mid-compute pins.
- **D-13: Guards for the new design, written with the fix, green only after.** These are not regressions: on base, Effect's identity hash cache makes a shared sub-tree linear, so they cannot be RED there. Each is written to fail first against a naive `canonicalKey(question)` and then passes.
  - The D-01 equality property over `helpers.ts`'s `policyArbitrary` (`:331`), with arbitrary subjects and resources. Generators must draw shared references, class instances, `Set`/`Map`, `undefined`-valued keys and over-bound values; a property whose generator never draws the case is the INV-QD-018 failure mode.
  - Bounded refusal: a depth-20 `allOf([x, x, x])` policy, a resource whose attribute is a 1,000,000-element array, and a resource with a shared sub-object 20 levels deep. Each refuses with `TooLarge`, and a counting read shows at most O(bound) reads.
  - The memo: one policy object keyed once across two lookups, with a fresh-but-equal policy object as the control.
  - `subjectEquivalence` agrees with key equality on keyable subjects (a property).
  - `questionKey` never throws (a throwing getter refuses).
- **D-14: Existing tests do not change expectation.** `Question.test.ts:84-115` keeps its `Equal.equals`/`Hash.hash` assertions, which remain true of the plain objects, and gains sibling `questionKey` rows. No title moves. If the full suite shows any existing assertion moving, that is a finding: stop, and see "Needs owner approval".

### Area 6: Bench first, then the gate (CKEY-04)
- **D-15: Workloads go into `DecisionCache.bench.ts` in a commit before any `src` edit, and are run on base.** The existing five stay. Added:
  - (1) hit, a subject with eight attributes, a nested object and an array among them;
  - (2) hit, with an eight-field resource;
  - (3) hit, a 64-row `rules` policy held by one reference. This exposes the per-lookup cost of hashing a long composed key;
  - (4) hit, a fresh-but-equal policy built per lookup (the memo's miss path);
  - (5) hit among 1,024 colliding resource ids. Base is O(N) here; a speed-up is allowed.

  The workloads file (`<test title> :: <bench name>`, `analyze.mjs` format) is fixed before any run.
- **D-16: A spike before choosing the storage shape.** In the session scratch directory, not committed, measure:
  - `canonicalKey` on the bench subjects and resources;
  - `Map.get` with a freshly composed key of about 0.5, 2 and 8 KiB.

  Record the figures in the phase's BENCH note. The default design is D-08's single-level `Map` keyed by the composed string, as CKEY-02 reads. If the spike shows the composed key's hashing would breach the gate on workload (3), the planner switches to two-level keying:
  - an outer `Map` keyed by the memoised policy token, whose hash V8 caches on the string object;
  - an inner `Map` keyed by the remainder;
  - FIFO kept by an insertion-ordered `Set` of entry handles;
  - the in-flight table keyed by the composed string, which is touched only after a miss.

  The choice and its figures go in the ADR.
- **D-17: The gate.**
  - `scripts/bench/ab.sh` over `packages/core/bench/DecisionCache.bench.ts`, 4 rounds, the arm order alternating.
  - The base arm is the reference: the patch reverses the phase's `packages/core/src` changes, as in Phase 101.1's BENCH record.
  - `node scripts/bench/analyze.mjs` must pass: no workload above +5%, geometric mean at most +2%.
  - Run once, after `--self-test`, with the patch's SHA-256 recorded.
  - `Evaluate.bench.ts` is not gated. Its path wires no cache and `Lifecycle.ts` is not edited.

  If the gate fails, the remedies are, in this order:
  1. a specialised encoder for the two fixed outer shapes (the 5-tuple and `AuthSubject`'s four fields), pinned equal to `canonicalKey` by D-13's property;
  2. D-16's two-level keying.

  Identity memoisation of the subject or the resource is forbidden. If both remedies fail, stop and ask once (see below).

### Area 7: Mutation, records, release, hygiene (AX-01..08)
- **D-18: Mutation.**
  - A phase-local `102-mutation.mjs` modelled on `101.1-mutation.mjs` records the base (before any `src` edit) and the close, with the identical invocation: `pnpm exec stryker run stryker.config.mjs --ignorePatterns .claude --mutate packages/core/src/DecisionCache.ts,packages/core/src/SharedComputation.ts,packages/core/src/Question.ts,packages/core/src/PortKey.ts < /dev/null`.
  - Any further `src` file the plan touches with code joins the group at base.
  - No file's score may fall, and a drop is closed with a test, never re-baselined (AX-05).
  - The exact-boundary rows that kill the `<=` and `<` mutants of the bound and of the eviction loop: a key exactly at the bound, and one code unit over it; `capacity` 0, 1 and 2.
- **D-19: The spec and record chain.** Ids are reserved with `node scripts/next-id.mjs` at the phase's start (the highest on disk now: ADR-QD-215, CCR-QD-494, INV-QD-446, BEH-QD-841). Reserve exactly what is used, and name any unused id in the CCR row.
  - **A new ADR**, "The decision cache is keyed on a snapshot of the question", holds D-01..D-10, D-16's choice and D-04's constant. It amends ADR-QD-031 (the cache) and supersedes ADR-QD-042's section "The cache key is the question itself" with a dated note there. It reads ADR-QD-132 (staleness and supersede unchanged) and ADR-QD-094 (the ARCH-65 `canonicalKey` domain).
  - **A CCR row** in `spec/README.md`, and an `index.yaml` row for the ADR.
  - **Invariants restated:**
    - INV-QD-030: Source and mechanism; it states that it was false on base for class instances, and why.
    - INV-QD-033: Source; the `Set` mechanism is now `canonicalKey`'s sorted multiset.
    - INV-QD-025: its key sentence still reads "`subjectId` + policy + resource + action", which is stale on base too.
    - INV-QD-379: `Map` insertion order, no `Chunk.splitAt`.
    - INV-QD-307: Source checked; its semantics do not move.
  - **Two new invariants:**
    - (i) a cached answer is for the question as it stood when its lookup ran, and an in-place change is a new question at the next lookup;
    - (ii) a lookup costs one bounded key walk and one native `Map` probe, compares no stored key structurally, and a question the key refuses is walked unshared and reported `"miss"`.
  - **`21-decision-cache.md`:**
    - BEH-QD-166's eviction paragraph;
    - BEH-QD-167's mechanism paragraph ("held in the `HashMap`");
    - BEH-QD-168's `Set` note and its stale `DecisionCacheKey` listing (a fence against the type that no longer exists; correct it to `Question`);
    - new BEH entries for the snapshot rule, the refusal path and the bound;
    - the revision and Change History.
  - `25-inspection.md` BEH-QD-189 gains: a refused question reports `"miss"`.
  - `spec/traceability.md` rows for INV-QD-030, INV-QD-379, the new invariants and ADR, `Question.test.ts`, `DecisionCache.test.ts`, `SharedComputation.test.ts` and `PortKey.test.ts`.
  - The website's `packages/core/advanced.md` "Decision cache" section gains one prose paragraph (no fence): the snapshot rule, out-of-contract mutation, and class instances not cached.
- **D-20: Changesets.** A `@qadi/core` patch: the snapshot key, in-place changes now miss, class instances are no longer cached, colliding keys no longer slow a lookup, and `CacheOutcome` is unchanged. A `@qadi/react` patch for the corrected `QadiAtoms.ts` doc comment (AX-07: every edited public package gets one). The `fixed` group releases them with the unreleased 0.13 minor. Nothing is released.
- **D-21: Hygiene and gates.**
  - No `as`, `!`, `any`, `switch`, `Effect.fnUntraced`, `Record<string, unknown>`, `// Stryker disable` or module-scope `let` is added (AX-04), and no budget table moves. `getOrCompute` stays a plain arrow returning an `Effect`, as now (`SharedComputation.ts:384-386`).
  - No new export, so `spec/overview.md` is untouched and gate 13 is unaffected.
  - Coverage: core at least 95%.
  - `pnpm check:pr < /dev/null` is green at close.
  - No D-numbers, `CKEY-` ids or phase numbers enter `src`, test titles or BDD.
  - No push, merge or release.
  - No `git add -A` over `.planning/milestones`.
  - The `arch-wave-17` worktree is never touched.

### Needs owner approval
**None decided.** Two triggers stop the phase for one `AskUserQuestion` (memory `feedback-ask-once-when-blocked`, `feedback-red-test-amendment-needs-owner`):
1. Any existing test assertion that moves when the full suite runs after the change (D-14). None is expected: the static review found no cached test question holding a class instance, and `CountingRoles` keys as a `Set`.
2. D-17's gate failing after both remedies. Relaxing CKEY-04 is the owner's decision.

### Claude's Discretion
- How `questionKey` assembles the string, within D-01's property.
- The value of D-04's bound, within its constraints, and the exact budget accounting, provided the work is O(bound) and an accepted key is at most the bound.
- Whether `questionKey` and its memo live in `Question.ts` (preferred: the key is the question's own fact, and `Question.ts` would import only `effect/Result` and `PortKey.ts`, with no cycle) or in a new package-private `QuestionKey.ts`.
- The reading instrument for D-12 (d) and D-13: a getter or a `Proxy`. Both are keyable by `canonicalKey`.
- The plan split. Suggested:
  1. the D-15 workloads, the base bench, the D-16 spike, the mutation base and the RED regressions;
  2. `PortKey.ts`'s bounded walker and `questionKey` with its properties;
  3. the `SharedComputation` and `DecisionCache` re-keying, with RED turning green;
  4. the docs, the spec chain, the website and the changesets;
  5. the A/B gate, the mutation close and `pnpm check:pr`.

</decisions>

<code_context>
## Existing Code Insights

### Reusable Assets
- **`PortKey.ts`:**
  - `canonicalKey` (`:144-214`): injective against `Equal` on its domain, never throws, iterative (100,000 deep is fine), returns `Result<string, KeyRefusal>`;
  - `visit` (`:154-177`) is where a budget check goes;
  - `frame`/`objectFrame`/`arrayFrame`/`setFrame`/`mapFrame` (`:73-132`) close tokens.
- **`PortDescription.ts:85-92`:** `KeyRefusal`, `Data.TaggedEnum`, closed. It stays as is (D-02).
- **`Policy.ts:1360-1383`:** `policyDepth` and its `const depthMemo = new WeakMap<Policy, number>()`, the precedent for D-03, with its "a policy is an immutable value" doc.
- **`SharedComputation.ts:88-100`:** the `afterReset`/`afterLastLeave` tables, `Standing`, and the claim step `:429-449`. All are kept verbatim except the table type.
- **`SharedComputation.test.ts:25-38`:** a harness already over a native `Map<string, number>` and string keys.
- **`helpers.ts:331`:** `policyArbitrary`, for D-13.
- **`scripts/bench/ab.sh`, `scripts/bench/analyze.mjs`:** the A/B gate (5% per workload, +2% geometric mean, median of per-run minima). `.planning/phases/QD-101.1-*/101.1-BENCH.md` and `bench/` are the model record.
- **`.planning/phases/QD-101.1-*/101.1-mutation.mjs`:** the model mutation record (`record base|close`, `compare`).

### Established Patterns
- **One fact, one statement:** the key's domain is `canonicalKey`'s, and `questionKey` restates nothing (ADR-QD-094, ARCH-65).
- **A memo by identity only for what is immutable by contract:** the policy, never the subject or the resource.
- **Tables indexed by a tag the code wrote:** these need no fail-closed row (AGENTS.md §5a, `SharedComputation.ts`).
- **ARCH-114:** eviction has no branch a test cannot reach.
- **Metrics:** read through `Metric.value(decisionCacheLookupsTotal)`, never by an id literal, and a description literal is never edited.

### Integration Points
- **`DecisionCache.ts`:** `:16-19` (imports), `:215-304` (`decisionCacheLayer`: entries, `insertionOrder`, the `settle` hook, `getOrCompute`, `size`, `clear`), and the docs at `:154-213`.
- **`SharedComputation.ts`:** `:12-18` (module doc), `:31` (import), `:148-169` (`makeSharedComputation`, `inFlight`, `forget`), `:429-449` (claim step), `:454-462` (`reset`).
- **`Question.ts`:** `:124-153` (docs) and `:180-190` (`questionOf`, unchanged).
- **`AuthSubject.ts:131-145`:** the `subjectEquivalence` doc (code unchanged).
- **`packages/react/src/QadiAtoms.ts:206`:** a doc sentence.
- **`Lifecycle.ts:133-137`:** unchanged. It hands the question and `options` to `getOrCompute`.
- **`EvaluationMetrics.ts`:** `CacheOutcome` and the metric declaration at `:186-189` are not edited.
- **Spec:**
  - `spec/behaviors/21-decision-cache.md` (BEH-QD-166 `:153-209`, BEH-QD-167 `:211-246`, BEH-QD-168 `:248-298`);
  - `spec/behaviors/25-inspection.md` BEH-QD-189 (`:25`);
  - `spec/invariants.md` (INV-QD-025 `:1003`, INV-QD-030 `:1243`, INV-QD-033 `:1396`, INV-QD-307 `:3842`, INV-QD-379 `:4498`);
  - `spec/traceability.md` (`:227`, `:319`, `:593`, `:670`);
  - ADR-QD-031, ADR-QD-042 (section "The cache key is the question itself");
  - `spec/README.md`, `spec/decisions/index.yaml`.

</code_context>

<specifics>
## Specific Ideas

- **Effect-native check (AX-03).** None fits, each for a stated reason:
  - `Cache` (`node_modules/effect/src/Cache.ts:297`, keyed through `MutableHashMap` at `:629`, `:658`), `RcMap` (`RcMap.ts:248`, `MutableHashMap` at `:559`, `:579`), `MutableHashMap` (`MutableHashMap.ts:148`, `Hash.hash(key)` at `:345`) and `HashMap` (`HashMap.ts:291`, collision scan at `internal/hashMap.ts:334-335`) all key by `Hash`/`Equal`. They keep both the identity-cached staleness (`Hash.ts:131-133`, `Equal.ts:237`) and the unseeded string-hash flood (`Hash.ts:448`).
  - `Trie` (`Trie.ts:131`, `insert` at `:160`) is string-keyed without a hash, but it is immutable (an allocation per insert) and iterates in key order, so FIFO would need a second structure.
  - `PrimaryKey` (`PrimaryKey.ts:65`, `:128`) needs the value to implement `[PrimaryKey.symbol]`; a `Question` is a plain object.
  - The native `Map` is the platform's insertion-ordered, value-keyed table for strings.
- **V8's string hash is seeded.** On the installed Node v26.13.0, `--hash-seed=0` means random and `--rehash-snapshot` is on (`node --v8-options`). A key never starts with a digit (its first token is `[`), so V8's array-index hash path never applies. Other engines (JSC, SpiderMonkey) were not checked. The ADR says so.
- **The RED (d) recipe:** the colliding pair `"aA"`/`"FF"` (`Hash.string` equal). `2^k` ids by concatenation hash alike, and so do `{ id }` objects (`Hash.hash({ id: "aAaA" }) === Hash.hash({ id: "FFFF" })`, probed).
- **The RED (a) policy:** `hasResourceAttribute("ownerId", eq(subjectId()))` with subject `alice` and `doc = { id: "d1", ownerId: "alice" }`.
- **A decoded policy keys identically to the one built in code** (probed: `canonicalKey` of `Schema.decodeUnknownSync(Policy)(JSON round-trip)` equals the original's). A hydrated or stored policy still hits beside an in-code one.

</specifics>

<deferred>
## Deferred Ideas

- **`@qadi/react`'s `QuestionBook`** (a `MutableHashMap`, `Equal`-keyed, AGENTS.md §13) and `subjectEquivalence` share the in-place staleness. React's props are immutable by contract and the atom set compares `a === b` first, so the exposure differs. Not in F2's requirements; a candidate for a later phase.
- **A distinct "uncacheable" outcome, a span attribute or a log line** for a refused question. CKEY-03 fixes the `CacheOutcome` wire schema byte-identical, and a new span key is a `SPAN_KEY_LITERAL_BUDGET` change.
- **Bounding the port request keys** (`PortDerivation.ts:117`, `CustomPredicate.ts:269`) with the same budget. A custom predicate's `params` can hold a shared sub-tree, but bounding it changes port behaviour outside this phase.
- **A user-set key bound** (a `maxKeyLength` option on `decisionCacheLayer`). Not asked for; the constant is recorded in the ADR.
- **Snapshotting what the walk reads** (a deep copy at lookup). `structuredClone` loses prototypes and the walk's port reads are live by design. Mutation during an evaluation stays out of contract.

</deferred>
