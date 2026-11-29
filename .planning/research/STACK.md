# Technology Stack

**Project:** Qadi v1.13 Audit Fixes (eight findings, F1-F8)
**Researched:** 2026-11-27
**Confidence:** HIGH. Every claim below was read in installed source (`node_modules/effect` 4.1.2, `react-dom` 19.3.1, `@effect/atom-react` 4.1.2) or reproduced with a throwaway probe (scratchpad `p1/probe*.mjs`; nothing in the repo changed).

**Verdict: no stack change. No new dependency, no version bump, no new config.** Every fix is over APIs already installed and already used. This file lists the exact surface each fix leans on, whether it behaves as the fix assumes, and six traps that change a plan. Read the traps first.

## Installed versions (read, not remembered)

| Technology | Installed | Note |
|------------|-----------|------|
| `effect` | 4.1.2 | Catalog `latest`, lock pins 4.1.2, peer `^4.0.0`. Source at `node_modules/effect/src/*.ts`. |
| `@effect/atom-react` | 4.1.2 | `useAtomValue` is `useSyncExternalStore` over the registry (`src/Hooks.ts:98-102`). |
| `react` / `react-dom` | 19.3.1 | Under `packages/react/node_modules`, not the root. |
| `fast-check` | 4.10.2 | Already a core dev dependency. |

## Traps that change a phase plan

1. **F8: `"sliding"` can drop the `synced` prelude, not just old live frames.** `decodeDecisionStream` (`DecisionStream.ts:255`) puts every frame in one queue: backlog frames, then `synced`, then live. Sliding evicts the oldest (`Queue.ts:808-812`), which is exactly the backlog and the prelude when the consumer is slower than a burst. `awaitPrelude` would then never see `synced`, and the backlog is silently read as live. The server's backlog is up to `DEFAULT_LOG_CAPACITY` = 500 (`DecisionLog.ts:51`), and a host may configure more. So the capacity must hold a full backlog plus `synced` plus headroom, and the plan needs a decision on what a drop means (silent, or counted). The alternative `{ capacity: n }` with no strategy is `"suspend"` (`Queue.ts:490`): a true bound, no loss, back-pressure onto the transport. The owner chose sliding; this is its cost.
2. **F2: the stale hit is not (only) the hash cache.** Probe: cache a `Question`, mutate `doc.ownerId`, build a fresh `questionOf(...)` with the same `doc`. `Hash.hash` returns the old value (`Hash.ts:131` reads `hashCache`, `:166` writes it; a `WeakMap` keyed by object identity), and `Equal.equals(q1, q2)` is also `true`, because both questions hold the same live `resource` reference, which equals itself. Only a snapshot taken at lookup time fixes it. A native `Map` keyed by a snapshot string must also replace the `HashMap` in `SharedComputation.ts` (`:159`, `:165`, `:434`, `:447`), not just in `DecisionCache.ts:254`, or in-flight claims stay on `Hash`.
3. **F2: `canonicalKey` refuses class instances, and `Resource` is `Record<string, unknown>`.** Probe: a resource built with `new Ent()` (any class, ORM entity, `URL`) gives `Unkeyable { kind: "instance" }` (`PortKey.ts:174`; an `Equal`-implementing value is refused at `:169`). "When `canonicalKey` refuses, don't cache" is therefore not a corner case for a host that passes entities: those get no caching and no single-flight coalescing, because `SharedComputation` is keyed on the same string. Plain objects, arrays, `Set`, `Map`, `Date`, `RegExp` and real `makeSubject(...)` + `hasRelationship` / `rules` / `permitWhen` / `denyWhen` policies all key fine (probe: a full question keys to 396 chars; a 10,000-element resource in 11 ms). Report a refusal as the existing outcome `"miss"`: `CacheOutcome` is closed at `hit | coalesced | miss` and is a wire schema (`SinkRecordFields.ts:46`), so a fourth word is a Breaking sink-codec change.
4. **F5: a store call is not always bounded by `storeCallTimeout`.** Probe: an uninterruptible call under `Effect.timeoutOption(..., 100ms)` returned after 1503 ms (`timeoutOption` races and waits for the loser's interruption). A hung adapter can hold a probe past any timeout, and the half-open age-out is the only thing that frees the breaker. Do not delete the age-out for a claimed probe; give it its own bound.
5. **F7: `subject` is often a fresh object each render.** `<QadiProvider subject={makeSubject({...})}>` is documented (`QadiAtoms.ts:201`). The prop-versus-registry comparison must be `subjectEquivalence` (undefined-tolerant, as `subjectsEqual` at `QadiAtoms.ts:210`), never `===`, or every render maps to `Rechecking` forever. The same applies to any memo dependency that carries the prop.
6. **F3: a naive `get(subject)` in `read` breaks the first frame.** The subject may legitimately be `undefined` first and X later; the seed must still be served while `Initial` for a subject that matches it. Only "defined and different" and "was defined, now `undefined`" spend it, so the spent flag lives in the per-registry `AnnounceState`, next to `announced`.

## Per-finding surface

### F1 / F4: `Walk.ts`, `ScopedLeaf.ts`, `Predicate.ts`, `Explanation.ts` (core)
- Nothing from `effect` beyond what the files already use (`Match.tagsExhaustive`, `Match.type`). `evaluateNode` stays one of the three budgeted `switch`es (AGENTS.md section 5a), so an undetermined-condition arm is a new case inside it, not a new `switch`.
- **Test generator for F1 (optional):** `effect/Arbitrary` (`Arbitrary.schema(S)`, `Arbitrary.ts:423`; unstable) derives a generator from a Schema with a shared recursion budget. `Policy` and `Matcher` are schema-first (AGENTS.md section 7), so `Arbitrary.schema(Policy)` can feed an `evaluate` / `toPredicate` / `explain` agreement property over deny rows with `Unknown` answers. Nothing imports `effect/Arbitrary` today; the repo uses `fast-check` by hand (`packages/core/test/RoleGraphArbitrary.ts`, `helpers.ts`). Check it generates `HasCustom` and port-backed leaves before relying on it, else use fast-check. F4's out-of-union `effect` / `scope` values are refused by the schema, so they need hand-built cases, one test per value.

### F2: decision cache key (core)

| Fact | Source | Consequence |
|------|--------|-------------|
| `Hash.hash` caches the hash of every non-Date/RegExp object by identity in a `WeakMap` | `Hash.ts:131,166,591` | Mutation after first hash leaves a stale hash. |
| `Hash.string` is `h = h*33 ^ c`, seed 5381, no randomisation | `Hash.ts:448-455` | Collisions are deterministic and craftable (probe: 4 collisions of `"aaaa"` among 2M short strings). |
| `HashMap` keeps same-hash keys in a `CollisionNode`; an insert is `[...this.entries, [key, value]]` | `internal/hashMap.js:176-239` | Every insert into a colliding bucket copies the list: O(N) per op. A string snapshot in a `HashMap` is still floodable. Use a native `Map` (V8 seeds its string hash). |
| `canonicalKey` returns `Result<string, KeyRefusal>`, never throws, iterative walk (depth 100k is safe) | `PortKey.ts:144` | Fits "snapshot at lookup; refusal means don't cache". |
| `canonicalKey` agrees with `Equal.equals` on its domain; `Set`/`Map` as sorted multisets | `PortKey.ts` header | Grant-equal subjects with different `Set` identity still hit. |
| Refusals: cycle, function, symbol, symbol-key, `Equal`-implementing value, every class instance, throwing getter or proxy | `PortKey.ts:121-141, 169-174` | See trap 3. |

Shape: take `canonicalKey(question)` once, synchronously, at the top of `getOrCompute`. `makeSharedComputation<K, ...>` is generic, so `K = string` over a native `Map` is a change inside `SharedComputation.ts` (the `HashMap` import goes). `DecisionCache`'s `entries` becomes `Map<string, Trace>` and `insertionOrder` (`Chunk<Question>`) becomes `Chunk<string>`; eviction follows unchanged. The walk still runs on the live `Question` (it needs the objects), so a mutation during a walk is not covered; state that in the invariant. The doc comment at `Question.ts:130-160` ("used in a `HashMap` directly", INV-QD-030) and the `DecisionCache.ts` comments describing the `HashMap` key are spec text that moves with the change (AGENTS.md section 11).

### F3: `SeededQuestion.ts` (react)
Behaviour verified by probe (`probe3.mjs`, same `Atom.make` / `Atom.readable` shapes as `SeededQuestion.ts`):
- The `runtime.atom((get) => ... Effect.never)` atom re-runs when the subject atom changes. On the re-run `makeEffect` has `previous = Some(Initial)` and returns `AsyncResult.waitingFrom(previous)`, i.e. `waiting(Initial)` (`Atom.ts:648-693`, `AsyncResult.ts:202-206`): still `Initial` (`isInitial` true, `waiting` true). Probe, subject X then Y then `undefined`: `Initial` at every step. F3's premise is exactly right; `read`'s `isInitial` branch (`SeededQuestion.ts:238`) serves the seed through every subject change.
- `read` today depends only on `computed`. Adding `get(subject)` makes it re-run once per subject write, with the fresh `computed` and no duplicate run (probe: three reads for three writes).
- `subject` is `Atom.Atom<AuthSubject | undefined>`; compare `seeded.subjectId` with `current.id`.
- `read` already mutates the per-registry `AnnounceState` during a get (`state.announced = true`, `:214`), so a `spent` flag beside it follows an existing precedent. `AnnounceState` is a `WeakMap` on the registry; a recycle resets the registry in place (ADR-QD-195) and never re-applies a seed, so decide explicitly whether a recycle clears `spent` (spent-forever is the safe reading).
- `hydrate` refusal: read the provider's subject from the registry (`registry.get(atoms.subject)`), not from a prop. No new API.
- **Considered, not used:** `effect/reactivity/Hydration.ts` (`dehydrate` `:94`, `hydrate` `:166`, unstable) saves and restores `Atom.serializable` atoms as `{ key, encoded value, timestamp }`. It has no subject or ownership concept (grep clean). Qadi's `SeedGrant` / `HydrationEngine` path has its own subject binding; the check stays ours.

### F7: `QadiProvider.tsx`, `useGate.ts` (react)
- **Ordering confirmed.** For a function component React calls `recursivelyTraversePassiveMountEffects` (children) before `commitHookPassiveMountEffects` (its own) (`react-dom-client.development.js:16898-16906`, react-dom 19.3.1). On a render where the `subject` prop changed, every child `useEffect` runs before the provider's `owner.commit` effect (`QadiProvider.tsx:272-274`) writes Y. A provider `useLayoutEffect` would not help; layout effects are child-first too.
- **A render-phase read is available and safe.** `useAtomValue(atoms.subject)` in `useGates` reads the registry through `useSyncExternalStore`'s snapshot (`Hooks.ts:98-102`), so it returns the registry's subject during render and re-renders the child when the provider's effect writes Y. That is the "read only, no render-phase write" the decision wants (ticket 34 reverted a render-phase write). A non-subscribing `registry.get` would never clear `Rechecking` on its own; the group atom's re-run on the subject write does re-render the child, so verify which one the RED test needs.
- Wiring: `GateScope` (`useGate.ts:130`) gains the prop subject; `gateScope` (`QadiProvider.tsx:316`) is `useMemo` over `[atoms, writer]` to keep the context value stable (comment at `:311`). Per trap 5 a fresh equal subject must not re-create it every render: hold the prop in a ref-backed or equivalence-stable value.
- Output: `DecisionOutcome` already has a `Rechecking` tag that carries no decision, so an `Allowed` mapped to `Rechecking` cannot render the old allow. Do the mapping in `useGates` as a post-step over `outcomeOf`'s result, since `DECISION_READ_BUDGET` forbids reading `AsyncResult` state elsewhere. The registered state follows for free (`state: outcome._tag`, `useGate.ts:256`).

### F5 / F6: audit circuit breaker (audit)
**effect 4.1.2 has no circuit-breaker module** (no breaker in `src/`). The breaker stays our own pure `step(rules)(state, event, now)` (`CircuitBreaker.ts:313`) behind one `Ref.modify`. Nothing to import.

What the transition function must track for F5:
- `HalfOpen.probeClaimed: boolean` (`:269`) is the wrong shape; it needs the claim's time. Use a closed `Unclaimed | Claimed { at }` (owner's closed-union rule) rather than widening to `number | undefined`. `claimProbe` detects a won claim with `Equal.equals(before, next)` (`:448-450`); a `Data.TaggedClass` carrying `claimedAt` still differs, so that keeps working.
- `Rules` gains `probeBoundMillis`. `observeState.HalfOpen` (`:226-227`) becomes: unclaimed, age out when `now - halfOpenAt >= resetTimeoutMillis` (unchanged); claimed, age out only when `now - claimedAt >= probeBoundMillis`. The late `Success(oldGeneration)` is then dropped (`:317`, correct as written) only after the bound, when the probe really is abandoned.
- Derive the bound inside the sink from `storeCallTimeout`; never a second user knob, so no config can violate it. Today a probe spans stage plus write, `2 * storeCallTimeout` (`AuditDecisionSinkLive.ts:225` and the bounded write); the commit at `:235` runs after `attempt` has settled the breaker, so it is outside the probe. Validate it like `resetTimeoutMs` (finite, positive, whole ms). Per trap 4, keep a bound.
- `step` stays pure, `now` an argument; tests use `TestClock` through `Clock.currentTimeMillis`. The generation counter, `ENTER` table and `Record<..., true>` idioms are untouched.

F6:
- A second `makeCircuitBreaker(...)` instance with the same `step`; its probe bound is one `storeCallTimeout` (one call). The sink builds one breaker today (`AuditDecisionSinkLive.ts:162`).
- Staging runs before the permit check (`:225`) and commit after the write (`:235`). Giving stage its own `withPermit` takes stage out of the trail probe, so the trail bound drops to `1 * storeCallTimeout`. Decide that in one place.
- "A record is never silently dropped": the staging result union (`StageResult` `NotWired | StageFailed | Staged`, `:114`, with `WrittenStaging` / `UnwrittenStaging` in `AuditWriteOutcome`) needs a new closed arm for "staging shed by its own breaker". Extend the full union (owner rule). It reaches `AuditWriteReport.ts`, the metrics table and `onOutcome` consumers, and is an audit public-surface change (gate 13, `spec/overview.md`), likely Breaking for an exhaustive `onOutcome` matcher.
- **Considered and rejected for the breaker:** `Semaphore.withPermitsIfAvailable(n)` (`Semaphore.ts:120`, impl `:376-385`) is a bulkhead that returns `Option.none` instead of queueing when no permit is free. It limits concurrency, not failure rate, and has no half-open state; right only if staging concurrency itself must be capped, which no finding asks for. `Effect.timeout` / `timeoutOption` bound only interruptible calls (trap 4). `ExecutionPlan.ts` (ordered fallback steps, unstable) models fallback, not open/closed state.

### F8: `Stream.toQueue` (core)
Signature in 4.1.2 (`Stream.ts:21112`, implemented by `Channel.toQueueArray`, `Channel.ts:12282-12297`):

```ts
Stream.toQueue(self, options:
  | { readonly capacity: "unbounded" }
  | { readonly capacity: number; readonly strategy?: "dropping" | "sliding" | "suspend" | undefined })
```

- The strategy reaches `Queue.make` only when `capacity` is a number; an omitted strategy is `"suspend"` (`Queue.ts:490`). `"sliding"` evicts the oldest on overflow (`Queue.ts:808-812`); `"dropping"` refuses the newest.
- The result type is unchanged (`Queue.Dequeue<A, E | Cause.Done>`, scoped), so `Queue.take` and `Stream.fromQueue` usage and the function's `Scope` requirement do not change. No signature or `.d.ts` change.
- It matches the server's `PubSub.sliding<LogEntry>({ capacity })` (`DecisionLog.ts:207`), documented at `DecisionLog.ts:67` as "loses the oldest it has not pulled, never the newest". See trap 1 for why the client is not a pure mirror.
- Validate the capacity as a positive integer at the boundary, as `makeDecisionLog` does (`:195`).

## Effect modules considered (and not adopted)

| Module | For | Verdict |
|--------|-----|---------|
| `Cache.ts` (`MutableHashMap`, `:22,115`) and `RcMap.ts` (`MutableHashMap`, `:26,132`) | F2 key store | **Reject.** Both key with `Equal`/`Hash`: same identity-cached hash, same shared-reference equality, same unseeded-hash flooding. Swapping keeps the defect. |
| `Data.Class` / `Data.struct` | F2 | **Reject.** Same structural `Equal`/`Hash` as above. A value implementing `Equal` is also refused by `canonicalKey` (`PortKey.ts:169`). |
| `PrimaryKey.ts` (`[PrimaryKey.symbol](): string`, `isPrimaryKey`, `value`) | F2 | **Shape only.** The native way to say "this value's identity is a string" (used by `persistence/Persistable.ts`). It stores nothing; a native `Map` keyed by the string is the store. No need to add the protocol to `Question`. |
| `Equal.byReference` (`Equal.ts:503`) | F2 | Opposite of what is needed (identity, not snapshot); `canonicalKey` cannot see an opt-out. |
| `effect/Resource` | F2 | A refreshable scoped value holding the latest acquisition; does not fit a per-question decision cache. |
| `Semaphore.withPermitsIfAvailable`, `ExecutionPlan`, `Effect.timeout*` | F5/F6 | Bulkhead / fallback / interruptible-only bound; none replaces the transition function. |
| `reactivity/Hydration.ts` | F3 | No subject or ownership; our seed check stays ours. |
| `effect/Arbitrary` | F1 test | Optional adopt for the agreement property; unstable, verify coverage first. |

## Alternatives considered

| Category | Recommended | Alternative | Why not |
|----------|-------------|-------------|---------|
| Cache key (F2) | `canonicalKey` string in a native `Map` | `structuredClone` / deep-freeze in `questionOf` | Rejected by the owner: cost on every question, and it changes caller objects. |
| Cache key (F2) | native `Map` | `HashMap<string, ...>` | Still floodable through `Hash.string`. |
| Seed (F3) | spend the seed in `read` | clear it from the provider on a subject change | The provider writes in an effect, after the frame that shows the stale allow. |
| Child effects (F7) | render-phase read in `useGates` | `useLayoutEffect` in the provider | Layout effects are child-first as well. |
| Breaker (F5) | bound on a claimed probe in `step` | only refuse `resetTimeoutMs < 2 * storeCallTimeout` | Rejected by the owner; the state machine stays wrong by itself. |
| Stream (F8) | numeric `sliding` | `"suspend"` | Lossless, but back-pressures the transport; owner chose sliding (trap 1). |

## Installation

```bash
# Nothing to install. No dependency, version or config change.
```

## What NOT to add
- No LRU or hashing package for F2: a native `Map` plus the existing `Chunk` FIFO is the whole need.
- No circuit-breaker library (`cockatiel`, `opossum`) for F5/F6: the breaker is a pure `step` function under mutation testing; a library would replace the thing under test.
- No new React test dependency for F3/F7: `@testing-library/react` and `happy-dom` are already in the catalog.
- No `AtomRegistry.make({ scheduleTask, defaultIdleTTL })` change (ADR-QD-014/148, AGENTS.md section 13).
- No new import style: `effect` submodule namespaces only.

## Sources

- `node_modules/effect/src/`: `Hash.ts` (131, 166, 448, 591), `Equal.ts` (503), `internal/hashMap.js` (176-239), `Cache.ts`, `RcMap.ts`, `PrimaryKey.ts`, `Semaphore.ts` (120, 376), `Stream.ts` (21112), `Channel.ts` (12236-12297), `Queue.ts` (490, 766, 808-812), `reactivity/Atom.ts` (648-693), `reactivity/AsyncResult.ts` (202, 235), `reactivity/Hydration.ts` (94, 166), `Arbitrary.ts` (423), `internal/effect.ts` (timeoutOrElse / timeoutOption). HIGH, installed source.
- `packages/react/node_modules/react-dom/cjs/react-dom-client.development.js:16834-16906` and `packages/react/node_modules/@effect/atom-react/src/Hooks.ts:98-102`. HIGH.
- Repo: `packages/core/src/{PortKey,DecisionCache,SharedComputation,Question,DecisionStream,DecisionLog}.ts`, `packages/react/src/{SeededQuestion,QadiProvider,useGate,RegistryOwner,DecisionOutcome}.ts(x)`, `packages/audit/src/{CircuitBreaker,AuditDecisionSinkLive}.ts`. HIGH.
- Probes on effect 4.1.2 / node 26: stale hit after in-place mutation; `canonicalKey` refusals; unseeded-hash collisions; `Initial` persisting across subject writes; uninterruptible call vs `timeoutOption` (1503 ms for a 100 ms timeout).
