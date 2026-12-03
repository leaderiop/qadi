---
phase: QD-116-core
reviewed: 2026-12-03T00:00:00Z
depth: standard
files_reviewed: 52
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
findings:
  critical: 0
  warning: 4
  info: 3
  total: 7
  necessity: 0
status: issues_found
---

# Phase QD-116: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 52
**Status:** issues_found

## Summary

Reviewed the 38 `packages/*/src` files in depth (new core modules read in full, react/devtools/testing changes read as diffs against `408108cc`), plus the changesets, `AGENTS.md`, the house-style budget edits, the fence-trigger change, and the two core tests that carry the most behaviour (`DecisionOutcome.test.ts`, `DecisionsWire.test.ts`) and react's `SubjectPending.test.ts`. The remaining tests, spec documents, examples and the other website pages in the scope list were not read line by line; the decisions-envelope, outcome-reader and projection paths were traced against the source rather than the specs.

No fail-open authorization path was found. The covered re-check (`outcomeOf`), the refusal ordering in `answerDecisions` (all refusals precede any evaluation or port read), the allow-listed `ClientDecisionWire`, the projection soundness (`resourcePathsOf` stays in lockstep with `referencesResource`; `getByPath` and `ownValue` read own keys, so top-level key cutting never under-projects) and the policy-catalog fail-closed `resolve` all hold up. The defects are at the edges of the new keyed-subject and wire modules: a type-admitted configuration that produces keys the library's own schema refuses, an overload that types a keyed call as unkeyed, an eager allocation before refusal, and a doc claim that the new subject-key path contradicts.

The structural-findings block was not provided, so there is no fallow section.

## Warnings

### WR-01: `subjectKeyOf(subject, key)` accepts any HMAC algorithm, but the result is only valid for HMAC-SHA-256

**File:** `packages/core/src/SubjectKey.ts:46,64-65,80-90,100-107`
**Issue:** `Mac.Key`'s default type parameter is the whole `Mac.Algorithm` (`hmacSha1`, `hmacSha256`, `hmacSha384`, `hmacSha512` all have type `Algorithm`), so `subjectKeyOf(subject, key)` and `answerDecisions(catalog, { key })` compile for a key built with any of them. `keyedKeyOf` signs with whatever algorithm the key carries and `render` brands the result without checking its length. A SHA-512 key gives an 86-character digest, SHA-384 64, SHA-1 27. The `SubjectKey` schema requires `#` followed by exactly 43 characters at the end of the text (`SubjectKey.ts:46`), so such a key fails the library's own schema: `answerDecisions` replies with a `subject` that `decodeDecisionsAnswer` reports `Malformed`, and a client that echoes the key back is refused `Malformed` by `DecisionsRequest`. The whole keyed deployment then fails with no typed error and no hint that the algorithm is the cause. The doc comment says "built with `Mac.hmacSha256`" but nothing enforces it, and the tests only cover SHA-256.
**Fix:** Refuse any other algorithm at the one place a key is made, with a typed failure rather than a mis-sized key:
```ts
const keyedKeyOf = Effect.fn(function* (subject: AuthSubject, key: Mac.Key) {
  // ...memo read...
  const signed = yield* sign(key, bytes);
  if (signed.length !== 32) {
    return yield* Effect.fail(new CryptoError.CryptoError({ /* operation: "sign", message: "subject keys are HMAC-SHA-256" */ }));
  }
  const made = render(subject.id, signed);
  // ...
});
```
(or compare `key.algorithm.name !== "hmacSha256"` before signing). Add a test with `Mac.hmacSha512`.

### WR-02: `answerDecisions` overload order types a keyed call as unkeyed when `options` is not a fresh literal

**File:** `packages/core/src/DecisionsWire.ts:267-283`
**Issue:** The first overload takes `options?: AnswerDecisionsOptions`, and `AnswerDecisionsOptions` has no `key`. An options value held in a variable, such as `const options = { resourceConcurrency: 3, key }`, is not subject to excess-property checking, so it matches overload 1. The call is then typed `Effect<…, never, EvaluationServices | Digest.Digest>`, while the implementation reads `options?.key` and runs the keyed path, which needs `Mac.Mac`. The caller provides only a `Digest` layer, type-checks cleanly, and the missing service surfaces at runtime as a defect. That contradicts the function's documented "Never fails" contract, and the typed surface actively misleads. Only an inline object literal with `key` is routed to overload 2.
**Fix:** Make overload 1 refuse a key structurally:
```ts
export function answerDecisions<R extends Readonly<Record<string, Policy>>>(
  catalog: PolicyCatalog<R>,
  options?: AnswerDecisionsOptions & { readonly key?: undefined },
): (body: unknown) => Effect.Effect<DecisionsReply, never, EvaluationServices | Digest.Digest>;
```
and add a `.tst.ts` pin that `{ resourceConcurrency: 1, key }` held in a variable resolves to the `Mac.Mac` requirement.

### WR-03: `encodeResourceWire` allocates `length` entries for an array before it can refuse one

**File:** `packages/core/src/ResourceWire.ts:128-131`
**Issue:** The `Array` arm builds `Array.from({ length }, (_, index) => index)` and only then walks it. For a sparse or very large array (`new Array(2 ** 32 - 1)`, or a proxy reporting a huge `length`) that materializes billions of indices before `collect` reaches the first hole and refuses it as `Unrepresentable`, so the call hangs or exhausts memory where it should return a refusal. The module comment promises "It never throws", and `canonicalKey` in the same package guards exactly this case (`MAX_ARRAY_LENGTH`, `PortKey.ts:~395`). The walk has no size budget at all, so one resource key in a browser can stall the tab.
**Fix:** Iterate lazily and stop at the first refusal, and bound the length or the total node count:
```ts
Array: ({ length }) => collectIndexed(length, value, path, ancestors),
// collectIndexed: for (let index = 0; index < length; index++) { read, refuse undefined at once, walk }
```
Refuse past a stated node budget with a new closed `TooLarge` case, as `KeyRefusal` does.

### WR-04: The new subject-key and catalog paths call the unbudgeted `canonicalKey`, which its own doc says no request path may call

**File:** `packages/core/src/SubjectKey.ts:53-62`, `packages/core/src/DecisionsWire.ts:213`, `packages/core/src/PortKey.ts:~527-531`
**Issue:** `canonicalKey`'s doc comment says it is "unbudgeted: the law and format tests compare against it and no request path calls it, because a request key walks under `PORT_KEY_BOUND`", and that on a lying container it "may not finish". `keyText` in `SubjectKey.ts` calls it on `subject.attributes`, and `answerDecisions` calls `keyOf(CurrentSubject)` on every request (the memo is per subject object, and a request's subject is a fresh object). So there is now a request path over the unbudgeted walker, with the subject's attributes, which come from the session or identity provider, as its input, and the doc claim is false. The code is exposed to the same residual the budget exists for: huge arrays or `Set`s in attributes make every request walk and hash all of it.
**Fix:** Walk the subject through `requestKey`-style budgeting (add a `subjectKey` budget constant, or reuse `walkKey` with a budget and map the overflow to `KeyRefusal.TooLarge`, which `subjectKeyOf` already carries), so an oversized subject fails closed as `SubjectMismatch` instead of burning CPU. At minimum, correct the `canonicalKey` doc so it states the new callers.

## Info

### IN-01: `DecisionOutcome.ts` module comment says "Three rules" and lists four

**File:** `packages/core/src/DecisionOutcome.ts:6-21`
**Issue:** The comment says "Three rules are written here, once", then lists re-check, failure, seeded-is-a-decision and waiting-seed-by-key. The fourth was added by this phase and the count was not updated.
**Fix:** "Four rules".

### IN-02: `ResourceWire`'s depth bound is not the bound the request's decode applies to a resource

**File:** `packages/core/src/ResourceWire.ts:139-142`, `packages/core/src/DecisionsWire.ts:69-84`
**Issue:** `walk` refuses at `path.length > MAX_DECODE_DEPTH` "counting from the resource itself", and the module comment calls that "the depth a reader's decode admits". `exceedsJsonDepth` counts from the request root, and a resource sits at depth 3 there (`rows[]`, the row, `resource`). A resource whose own nesting is between 254 and 256 encodes successfully on the client and is then refused `TooDeep` by `answerDecisions`. The refusal is graceful, so this is a consistency gap rather than a vulnerability. `AuthSubjectWire` has the same offset (`attributes` inside the subject object).
**Fix:** Bound the walk by `MAX_DECODE_DEPTH` minus the deepest enclosing envelope (or state in the doc that the bound is the resource's own and a caller must leave headroom for the envelope).

### IN-03: `decodeDecisionsAnswer` accepts a `subjectKey` on a reply row, though remote answers are specified as keyless

**File:** `packages/core/src/DecisionsWire.ts:115-123`, `packages/core/src/ClientDecisionWire.ts:71,87`
**Issue:** The phase's decision is that remote answers are not covering seeds: the reply carries the evaluated key once, and a waiting remote answer after an invalidation reads `Pending`. `DecisionsAnswer`'s row schema reuses `ClientDecisionWire`, whose arms carry an optional `subjectKey`, so a reply row that carries one decodes into a keyed seed that `outcomeOf(result, current)` would cover. `answerDecisions` never emits one, so this only matters for a forged or cached reply, but the invariant is held by the producer alone and the reading side does not enforce it.
**Fix:** Decode answer rows through a keyless arm (omit `subjectKey` from the row schema, or strip it in `decodeDecisionsAnswer`), so the contract holds on both sides of the wire.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
