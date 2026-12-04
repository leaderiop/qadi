---
phase: QD-116-core
reviewed: 2026-12-03T00:00:00Z
depth: standard
files_reviewed: 58
files_reviewed_list:
  - AGENTS.md
  - .changeset/core-decide-each.md
  - .changeset/core-decisions-wire.md
  - .changeset/core-evaluation-outcome-renamed.md
  - .changeset/core-subject-key.md
  - .changeset/react-decision-readers-moved.md
  - .changeset/react-held-seed-pending.md
  - .changeset/react-seed-records-moved.md
  - apps/website/src/content/docs/docs/reference/upgrading.md
  - apps/website/src/content/docs/docs/packages/react/hooks.md
  - apps/website/src/content/docs/docs/packages/testing.md
  - packages/core/src/AuthSubjectWire.ts
  - packages/core/src/ClientDecisionWire.ts
  - packages/core/src/DecisionOutcome.ts
  - packages/core/src/DecisionRecord.ts
  - packages/core/src/DecisionsWire.ts
  - packages/core/src/Errors.ts
  - packages/core/src/EvaluationSpan.ts
  - packages/core/src/Matcher.ts
  - packages/core/src/PolicyCatalog.ts
  - packages/core/src/Qadi.ts
  - packages/core/src/ResourceProjection.ts
  - packages/core/src/ResourceWire.ts
  - packages/core/src/SeededDecision.ts
  - packages/core/src/SinkCodec.ts
  - packages/core/src/SinkEmit.ts
  - packages/core/src/SubjectKey.ts
  - packages/core/src/index.ts
  - packages/core/test/DecisionOutcome.test.ts
  - packages/core/test/DecisionsWire.test.ts
  - packages/devtools/src/model/Inspect.ts
  - packages/devtools/src/model/Replay.ts
  - packages/devtools/src/model/Simulation.ts
  - packages/devtools/src/model/SimulationSession.ts
  - packages/devtools/src/model/Verdict.ts
  - packages/devtools/src/model/WhatIf.ts
  - packages/devtools/src/react/Simulator.tsx
  - packages/react/src/DeveloperSignals.ts
  - packages/react/src/GateWriter.ts
  - packages/react/src/HydrationEngine.ts
  - packages/react/src/HydrationEvent.ts
  - packages/react/src/QadiAtoms.ts
  - packages/react/src/SeededQuestion.ts
  - packages/react/src/SubjectAtom.ts
  - packages/react/src/SubjectPending.ts
  - packages/react/src/components.tsx
  - packages/react/src/hooks.ts
  - packages/react/src/useGate.ts
  - packages/react/test/SubjectPending.test.ts
  - packages/testing/src/SeededFixtures.ts
  - scripts/check-house-style.mjs
  - scripts/lib/raw-decision-read.mjs
  - stryker.react.mjs
  - packages/core/test/DecisionsWire.tst.ts
  - packages/core/test/ResourceWire.test.ts
  - packages/core/test/SubjectKey.test.ts
  - spec/behaviors/19-hydration.md
  - spec/overview.md
findings:
  critical: 0
  warning: 0
  info: 4
  total: 4
  necessity: 0
status: issues_found
---

# Phase QD-116: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 58
**Status:** issues_found

## Summary

Iteration 2. WR-01 to WR-04 from iteration 1 were each re-verified against the code at HEAD (`git show` of a9b19aa9, d8d29894, 7caec5c8, 3feabf82, 0191454f, plus the files read in full). All four are closed and none of the fixes introduces a fail-open path or a new defect I can demonstrate. IN-01 to IN-03 are unfixed (the fixer scoped them out) and are carried forward unchanged in substance, and one new Info comes out of the WR-01 fix. No Critical or Warning finding remains.

Verification of the four fixes:

- **WR-01 (HMAC algorithm).** `keyedKeyOf` (`SubjectKey.ts:84-90`) refuses `key.algorithm.name !== "hmacSha256"` with a typed `CryptoError(InvalidKey)` before the memo read and before any sign call, so a SHA-1/384/512 key can no longer mint a key that `SubjectKey`'s own schema (`/#[A-Za-z0-9_-]{43}$/`, `SubjectKey.ts:48`) refuses. `Mac.Algorithm["name"]` is the closed union `"hmacSha1" | "hmacSha256" | "hmacSha384" | "hmacSha512"` (`effect/crypto/Mac.d.ts:37`), so the string comparison cannot miss a variant. The overload type for the keyed form already carried `CryptoError` in its error channel. SHA-256 gives 32 bytes, 43 unpadded base64url characters, so the one allowed algorithm always satisfies the schema. The test covers all three other algorithms.
- **WR-02 (overload typing).** Overload 1 now takes `AnswerDecisionsOptions & { readonly key?: undefined }` (`DecisionsWire.ts:270`), so an options value that holds a `Mac.Key` cannot match it and falls to the `Mac.Mac` overload however it was built. The implementation signature admits `key?: Mac.Key | undefined` (`:278`), which is what `exactOptionalPropertyTypes` needed (TS2394 fixed in 3feabf82). The new `DecisionsWire.tst.ts` pin is positive (`EvaluationServices | Mac.Mac` for a held `{ resourceConcurrency: 3, key }`), so no `NOT_CALLABLE_PIN_BUDGET` row is touched. A `{ key: Mac.Key | undefined }` value now matches neither overload and is a compile error, which fails safe.
- **WR-03 (resource wire bound).** The `Array` arm refuses `length > RESOURCE_WIRE_NODE_BOUND` before `Array.from` (`ResourceWire.ts:149-150`), and `walk` counts every visited value in a `Spent` shared across the whole call (`:170-173`), so many small arrays are counted together. The boundary arithmetic in the tests is right (root and array are two nodes, so 262142 elements encode and the 262143rd is refused at path `["xs", 262142]`). The new `TooLarge` arm is not matched exhaustively anywhere outside `ResourceWire.ts` itself: a grep of `packages`, `scripts` and `features` finds `ResourceWireRefusal` only in `ResourceWire.ts`, `AuthSubjectWire.ts` (a type-only pass-through), `index.ts` and two tests. The residual (an object reporting endlessly many own keys, materialized and sorted by `Object.keys(...).sort()` at `:104` before any count) is stated in the module comment and is not reachable from plain JSON-derived data.
- **WR-04 (unbudgeted walk).** `keyText` now calls `requestKey` (`SubjectKey.ts:57`), which is `walkKey` under `PORT_KEY_BOUND` and returns the same text as `canonicalKey` within the bound (`PortKey.ts:528-532`), so every existing key is unchanged. An oversized subject fails with `KeyRefusal.TooLarge`, which `answering` reads as `SubjectMismatch` (`DecisionsWire.ts:213-218`). `canonicalKey`'s remaining production caller is `PolicyCatalog.ts:58`, which walks a developer-supplied policy once and memoizes the result per policy object, so the "no request path" doc sentence stays substantively true.

The refusal ordering in `answerDecisions` is unchanged: every refusal (`Malformed`/`TooDeep`, `TooManyRows`, `DuplicateId`, `SubjectMismatch`) precedes any catalog resolve, evaluation or port read, and the evaluated subject is still `CurrentSubject`.

The structural-findings block was not provided, so there is no fallow section. Tests, spec prose and the website pages in scope were checked for the changed regions only (the fix diffs), not line by line.

## Info

### IN-01: `DecisionOutcome.ts` module comment says "Three rules" and lists four

**File:** `packages/core/src/DecisionOutcome.ts:6-21`
**Issue:** The comment says "Three rules are written here, once", then lists re-check, failure, seeded-is-a-decision and waiting-seed-by-key. The fourth was added by this phase and the count was not updated. Unfixed since iteration 1.
**Fix:** "Four rules".

### IN-02: `ResourceWire`'s depth bound is not the bound the request's decode applies to a resource

**File:** `packages/core/src/ResourceWire.ts:9,167-169,194-196`, `packages/core/src/DecisionsWire.ts:69-84`
**Issue:** `walk` refuses at `path.length > MAX_DECODE_DEPTH` counting from the resource itself, and the module comment and the `encodeResourceWire` doc call that "the depth a reader's decode admits". `exceedsJsonDepth` counts from the request root, where a resource sits at depth 3 (`rows[]`, the row, `resource`). A resource nested between 254 and 256 levels encodes on the client and is then refused `TooDeep` by `answerDecisions`. The refusal is graceful, so this is a consistency gap rather than a vulnerability. Spec BEH-QD-881 (`spec/behaviors/19-hydration.md:1888-1891`) documents the offset as a known limit for `AuthSubjectWire` (attributes one level inside the subject) but not for a resource inside a decisions request, and the code comment still states the unqualified claim. Unfixed since iteration 1.
**Fix:** Bound the walk by `MAX_DECODE_DEPTH` minus the deepest enclosing envelope, or state in the module comment, the doc comment and BEH-QD-881 that the bound is the resource's own and a caller must leave headroom for the envelope (three levels for a decisions row).

### IN-03: `decodeDecisionsAnswer` accepts a `subjectKey` on a reply row, though remote answers are specified as keyless

**File:** `packages/core/src/DecisionsWire.ts:115-123`, `packages/core/src/ClientDecisionWire.ts:71,87`
**Issue:** The phase's decision is that remote answers are not covering seeds: the reply carries the evaluated key once, and a waiting remote answer after an invalidation reads `Pending`. `DecisionsAnswer`'s row schema reuses `ClientDecisionWire`, whose arms carry an optional `subjectKey`, so a reply row that carries one decodes into a keyed seed that `outcomeOf(result, current)` would cover. `answerDecisions` never emits one (`answerOf` builds the seed with no key, `DecisionsWire.ts:188`), so this only matters for a forged or cached reply, but the invariant is held by the producer alone and the reading side does not enforce it. Unfixed since iteration 1.
**Fix:** Decode answer rows through a keyless arm (omit `subjectKey` from the row schema, or strip it in `decodeDecisionsAnswer`), so the contract holds on both sides of the wire.

### IN-04: A misconfigured keyed deployment is reported as `SubjectMismatch` with a log line that no longer names the cause

**File:** `packages/core/src/DecisionsWire.ts:213-218`, `packages/core/src/SubjectKey.ts:84-90`
**Issue:** New with the WR-01 fix. `keyedKeyOf` now fails with a typed `InvalidKey` for a non-SHA-256 `Mac.Key`, but `answering` collapses every `keyOf` failure into `refused("SubjectMismatch")` plus one fixed warning ("a decisions request's session subject has no key"). For a deployment whose `Mac.Key` was built with the wrong algorithm, which is a static mistake, every request from every client is refused identically and the only hint in the log is a message that reads like a per-subject problem (an unkeyable attribute). Fail-closed, so not a security defect, but the typed error added to make the algorithm mistake diagnosable never reaches an operator. The `Mac.Key` algorithm is not narrowable in the type (`Mac.hmacSha256` is typed `Algorithm`), so there is no compile-time catch either.
**Fix:** Keep the reply as is and log the failure's non-sensitive tag, for example `Effect.logWarning("a decisions request's session subject has no key", { reason: session.failure._tag })` (the `KeyRefusal` tags and `CryptoError` carry no subject or key material; for `CryptoError` log `reason._tag`). Alternatively, check `key.algorithm.name` once where `answerDecisions` is constructed and fail loudly at wiring time.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
