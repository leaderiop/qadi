# Milestone context: v1.13 Audit Fixes

Queued 2026-11-27 from the whole-repo audit run that day. Start this with `/gsd-new-milestone` **after v1.12 (Arch Wave 17, Phases 92–99) is complete and archived**. Do not start it on top of an unfinished v1.12.

**Goal:** fix all eight audit findings. Each one is a live defect or a fail-open. Each phase opens with a regression test that is RED on the phase base, then makes it green.

**Standing direction (owner):** the cleanest, most complete design wins. Compatibility is never the tiebreaker, and Breaking changes are fine (not in production). The decisions below were made that way, and each rejected option is recorded. Nothing is released, published or merged.

## Findings, in fix order (most severe first)

### F1. A deny rule that can't get an answer is skipped, so a later permit wins (core, Breaking)
- **Where:** `packages/core/src/Walk.ts:768-780` (`step` returns `false` whenever `!trace.allowed`).
- **Case:**
  - Policy: `rules([denyWhen(hasRelationship("blocked")), permitWhen(hasRole("member"))], { combining: "DenyOverrides" })` under the default `RelationshipResolverNever`.
  - "blocked" answers `Unknown`, so the deny row is read as "not applying", and the member row allows.
  - `hasActed` and `hasSignature` behave the same way with no history wired.
  - So does the `15-rules.md:220` example.
- **Contradicts:**
  - ADR-QD-023 line 199 ("A `Deny` rule denies because it applied, never because something under it was unavailable").
  - `spec/models/09-acl.md:174-181`.
  - `spec/behaviors/15-rules.md:52-56`.
  - No test in `Rules.test.ts` puts an Unknown answer inside a deny row.
- **Decided:**
  - Leaf results keep "could not establish" apart from "established false". This covers Unknown, ValueAbsent, ReferenceAbsent, Incomparable and NoneOnFile.
  - A Deny row whose condition is undetermined **refuses**.
  - `toPredicate` and `explain` must agree with `evaluate` on this.
- **Rejected:** correcting the ADR and spec to say deny rows share `not`'s weakness. That only documents the hole.
- **Out of scope:** `not(...)`'s own inversion over unknown answers (ADR-QD-020). Record it, don't change it.

### F2. The decision cache returns an old answer after an object is changed in place (core)
- **Where:**
  - `Question.ts:180-190` keeps the resource and subject by reference.
  - `DecisionCache.ts:254-257` uses that live Question as the `HashMap` key.
  - Effect's `Hash.hash` caches each object's hash by identity.
- **Case:**
  1. An Allow is cached for `doc = {id:"d1", ownerId:"alice"}`.
  2. The app runs `doc.ownerId = "bob"`.
  3. The same check with the same `doc` hits the cached Allow.
  - A reused `AuthSubject` whose `attributes` change behaves the same.
  - On an app-wide cache there is a second risk. Effect's string hash has no random seed, so client-controlled fields can all hash alike and make each lookup O(N).
- **Decided:**
  - Key the cache on a snapshot string, `canonicalKey(question)` (`PortKey.ts:144`, injective), with a native `Map`.
  - When `canonicalKey` refuses, don't cache.
  - This also fixes the hash flooding.
  - Add a regression test for an object changed in place.
- **Rejected:** deep-freezing or `structuredClone` in `questionOf`. That costs on every question, and it changes caller objects.

### F3. In React, a server seed is shown to the wrong subject (react)
- **Where:**
  - `packages/react/src/SeededQuestion.ts:236-239`: `read` never compares `seeded.subjectId` with `get(subject)`.
  - `hydrate` checks the payload against the subject passed to `hydrate`, never against the provider's subject.
- **Case:**
  1. The page is SSR'd for X with a seeded allow.
  2. Before X's first browser-side check finishes, the subject becomes Y, or `undefined` on logout.
  3. The result is still `Initial`, so the seed is served. With `undefined` the check is `Effect.never`, so the stale allow stays up for good.
  - This breaks INV-QD-022.
- **Decided:**
  - In `read`, a seed whose `subjectId` differs from the current defined subject is spent and not served.
  - A subject going from defined to `undefined` spends the seed.
  - `hydrate` against a provider whose subject differs from the payload's is refused.

### F4. A rule `effect` or leaf `scope` outside the allowed values fails open (core)
- **Where:** `Walk.ts:831` (anything that isn't `"Deny"` is treated as Permit) and `ScopedLeaf.ts:37` (anything that isn't `"Resource"` is treated as Any).
- **Disagreement:** `toPredicate` (`Predicate.ts:525-545`) and `explain` (`Explanation.ts:690`, `:395/402/418`) disagree with `evaluate`. Unknown `combining` and `fieldStrategy` values already fail closed (`ShortCircuit.ts:93`, `FieldLattice.ts:353`).
- **Decided:**
  - `effect !== "Permit"` denies.
  - `scope !== "Any"` is treated as Resource (narrower).
  - `evaluate`, `toPredicate` and `explain` read the same predicate.
  - One test per value.

### F5. The audit circuit breaker can stay open forever while the store is healthy (audit)
- **Where:** `packages/audit/src/CircuitBreaker.ts:226-227`. The half-open age-out ignores `probeClaimed`. A probe can run up to 2 × `storeCallTimeout` (`AuditDecisionSinkLive.ts:204,231`).
- **Case:**
  1. Config: `resetTimeoutMs: 5000`; the store answers in about 3s per stage and per write.
  2. The breaker ages out while the probe is still running and drops the probe's late `Success(oldGeneration)` (`:317`).
  3. This repeats forever, and every record is `Skipped`.
- **Decided:** the transition function never abandons a live probe before the probe's own bound, so it is correct whatever the config.
- **Rejected:** only refusing `resetTimeoutMs < 2 × storeCallTimeout` at layer build. That leaves the state machine wrong by itself.

### F6. A hung staging store adds seconds to every decision (audit)
- **Where:** `AuditDecisionSinkLive.ts:225`. `stageEntry` runs before the permit check, with no breaker. `:133` awaits `commit` after the write.
- **Case:** staging hangs, so every decision waits `storeCallTimeout` (5s) on stage, and again on commit. An open trail breaker sheds none of this.
- **Decided:**
  - Staging gets its own breaker instance (the same transition function) and its own reported outcome.
  - A record is never silently dropped.
- **Rejected:** skipping `stage` while the trail breaker is open. Staging is the recovery path in exactly that case, so skipping it loses the record.

### F7. After a subject change, child effects can act on the old subject's allow (react)
- **Where:** `packages/react/src/QadiProvider.tsx:272-274`. The subject is written to the registry in the provider's `useEffect`, and child effects run first.
- **Case:** a child that mounts in the same render reads `useCan(adminPolicy) === true` from X. Its `useEffect` runs before Y is committed.
- **Decided:**
  - The provider's `subject` prop goes into `GateScopeContext`.
  - `useGates` maps an outcome to `Rechecking` when the prop and the registry's subject differ.
  - This is a render-phase read only, with no render-phase write (ticket 34 reverted that).

### F8. `decodeDecisionStream` buffers without limit (core)
- **Where:** `packages/core/src/DecisionStream.ts:255` (`Stream.toQueue(..., { capacity: "unbounded" })`).
- **Decided:** use a bounded `"sliding"` capacity, matching the server's `PubSub.sliding` (`DecisionLog.ts:207`).

## Notes for the roadmap
- One phase per finding is acceptable. F1+F4 (both in `Walk.ts`) and F5+F6 (both in the audit breaker) may share a phase if the roadmapper prefers.
- F1 is the only Breaking change (a `@qadi/core` minor plus an upgrade-guide entry). The rest are patches.
- Every change follows AGENTS.md: the spec, invariant and traceability move in the same change. Mutation is re-taken on touched files.
- Two items were left out of the audit and are not in scope:
  - The O(N³) obligation merge. A code comment already notes the limit.
  - `subject(...)` refs ignoring `AttributeResolver`. This may be intended.
- The audit did not read `@qadi/devtools`, `@qadi/testing`, `examples/`, `apps/` or `scripts/`.
