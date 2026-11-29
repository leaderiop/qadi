---
phase: QD-102-the-decision-cache-is-keyed-on-a-snapshot
reviewed: 2026-11-28T00:00:00Z
depth: standard
files_reviewed: 15
files_reviewed_list:
  - packages/core/src/Question.ts
  - packages/core/src/PortKey.ts
  - packages/core/src/DecisionCache.ts
  - packages/core/src/SharedComputation.ts
  - packages/core/src/AuthSubject.ts
  - packages/react/src/QadiAtoms.ts
  - packages/core/test/DecisionCache.test.ts
  - packages/core/test/Question.test.ts
  - packages/core/test/PortKey.test.ts
  - packages/core/test/SharedComputation.test.ts
  - packages/core/bench/DecisionCache.bench.ts
  - scripts/check-house-style.mjs
  - .changeset/core-decision-cache-snapshot-key.md
  - .changeset/react-subject-equivalence-doc.md
  - apps/website/src/content/docs/docs/packages/core/advanced.md
findings:
  critical: 0
  warning: 2
  info: 5
  total: 7
  necessity: 1
status: issues_found
---

# Phase QD-102: Code Review Report

**Reviewed:** 2026-11-28
**Depth:** standard
**Files Reviewed:** 15
**Status:** issues_found

## Summary

Reviewed the snapshot-key change (ADR-QD-216) against the diff from `66c52431`: `Question.ts` (key, memo, encoder), `PortKey.ts` (budgeted walk), `DecisionCache.ts` (two-level store, FIFO), `SharedComputation.ts` (string-keyed in-flight map), the react/AuthSubject doc edits, the new `no-node-builtin-import` house-style rule, and the changesets and docs.

I verified the implementation rather than trusting it:

- The four core test files pass (264 tests), and `check-house-style.mjs` is clean on 651 files.
- I ran a 20,000-case differential fuzz of `questionKey` against `canonicalKey` over the tuple. It covered NaN, -0, bigint, sparse arrays, arrays with extra keys, `Date`, `RegExp`, `Map`, `Set` (including subclassed and with own keys), null-prototype and non-enumerable properties, `__proto__` keys, lone surrogates, cycles, symbol keys, throwing getters and class instances. There were 0 disagreements: every accepted key was byte-identical to `canonicalKey`'s text, and every refusal matched.
- I probed the bound edge for a record, an array and a `Set`. Keys of length `BOUND-1` and `BOUND` are accepted, and `BOUND+1` is refused, in all three shapes.
- I hand-checked the encoder's per-container budget arithmetic (set, record, array) and the `TUPLE_OVERHEAD` accounting. They are consistent: an accepted key never exceeds the bound.
- The FIFO and handle bookkeeping is sound. One handle per entry holds, because the claim step's hit check and `reset`'s supersede rule prevent a double settle of one key.

No correctness or security defects were found in the key path. The findings below are residual-risk and maintainability items.

## Warnings

### WR-01: A cache silently turns itself off for a large but legitimate subject, with no signal

**File:** `packages/core/src/Question.ts:206` (bound), `packages/core/src/DecisionCache.ts:301-307` (refusal branch)
**Issue:** `QUESTION_KEY_BOUND` (65,536 code units) was fixed from the repo's own test and bench questions (largest 4,689), not from any real subject. The whole subject is keyed, so a subject with roughly 2,000 or more permission strings of about 30 characters exceeds it. I confirmed that a question one code unit past the bound is refused. For such a question the cache:

- walks on every ask,
- never coalesces concurrent identical asks, so a burst of N identical requests runs N walks and N sets of resolver lookups, and
- reports `"miss"`, which looks like a cold cache, not a disabled one.

The bound is not configurable. The ADR rejects a distinct outcome, span attribute or log line, so an operator cannot tell "cache works, cold" from "cache never applies to this subject". The changeset documents this only for class instances, functions, cycles and getters. It does not mention size, although the website doc says "anything too large to key".
**Fix:** The decision was recorded as accepted, so the smallest change is to surface the refusal without touching `CacheOutcome`. Emit one `Effect.logDebug` or a counter series for refusals, tagged by `TooLarge` or `KeyRefusal`. The metric description literal is part of the registry key, so add a new `qadi_*` metric rather than editing the existing one. Also state the large-subject case in the changeset and in `DecisionCache.ts`'s doc comment, with the approximate size at which it starts.

### WR-02: The stale-answer defect this change removes for the subject and resource persists for the policy

**File:** `packages/core/src/Question.ts:235` (`policyKeys` memo), `packages/core/src/Question.ts:225-234`
**Issue:** The root policy's key is memoised by object identity, and policies are not frozen (`Policy.ts` and `Matcher.ts` have no `Object.freeze`). `allOf.policies`, a matcher's `values`, and `hasCustom` `params` are ordinary mutable arrays and objects. A policy edited in place after it was first asked therefore keeps serving the answer cached under its old key. That is the same stale-grant failure the ADR attributes to Effect's identity-cached hash, and it is in a security-relevant direction (a tightened policy keeps allowing). The ADR (c) accepts this as "out of contract", mirroring `depthMemo`. The user-facing docs say an object "changed in place" is now a new question, and the website doc and changeset do not carry the policy exception. A reader would take the guarantee to cover policies.
**Fix:** State the exception where users read it, in the changeset and in `advanced.md`: "a policy changed in place after it was first asked is not seen". Better, make the contract enforceable. Either freeze policy nodes in the constructors, or key the memo on a cheap structural fingerprint check. For example, memoise only when the policy object is frozen, and walk (O(bound)) when it is not.

## Info

### IN-01: `questionKey` and `QuestionEncoder.value` are reachable only from tests

**File:** `packages/core/src/Question.ts:464` (`questionKey`), `packages/core/src/Question.ts:319,420` (`QuestionEncoder.value`)
**Category:** necessity
**Issue:** In `packages/*/src`, the only consumer of the key is `questionKeyParts` (`DecisionCache.ts:27,300`). `questionKey` has no production caller. It duplicates `questionKeyParts`'s body, down to the policy lookup and the join, and is used 58 times in `Question.test.ts` as the property-test subject. `QuestionEncoder.value` has no caller in `src`, and the one used member is `rest`; the tests call `.value`. Both are exported, so they sit in the package's reachable surface (not in the barrel, so not public). The evidence is the grep over `packages/*/src` for `questionKey\b|questionEncoder|\.value\(`, which found only `DecisionCache.ts`'s `questionKeyParts`.
**Fix:** Derive `questionKey` from the one implementation instead of keeping a second copy: `Result.map(questionKeyParts(q), (p) => p.key)`. Keep `QuestionEncoder.value` only if the tests need it as the seam. Say so in its doc comment, or have the tests go through `rest`.

### IN-02: `QuestionEncoder.rest`'s documented limit does not describe the text it returns

**File:** `packages/core/src/Question.ts:320-321, 421-431`
**Issue:** The doc says the parts' "texts together at most `limit` code units, joined". The returned string is the tokens' total plus 3 joining commas. `limit` is therefore a bound on the tokens, not on the returned length. The code is correct for its one caller, because `TUPLE_OVERHEAD` pre-charges all four tuple commas. Any other caller reading "at most `limit`" as the output length would overshoot by 3.
**Fix:** Reword the contract to "the parts' tokens total at most `limit`; the result also holds the three joining commas".

### IN-03: Comments left stale by the move from `Hash`/`Equal` to a text key

**File:** `packages/core/src/Question.ts:179-181`, `packages/core/src/SharedComputation.ts:2,12-13`
**Issue:** `questionOf`'s doc still reads "All five keys are always present (`undefined`, not absent), so two questions built by different callers hash alike". Nothing hashes the question any more, and presence now matters because `undefined` keys as `u` and an absent key as nothing. `SharedComputation`'s header still says "Single-flight over a generic key", while the type is now `K extends string`.
**Fix:** Say "key alike", and name `K extends string` in the header.

### IN-04: `no-node-builtin-import` has no self-test, and its pattern has gaps and false positives

**File:** `scripts/check-house-style.mjs:290-304`, and the `under` filter at `:1387`
**Issue:** Four problems with the new rule:

1. The house-style gate says "every run plants one violation of each kind" for the barrel rule. This rule has no such control, so a regex regression would pass silently, including a future edit of the built-in list.
2. `skipLineComments` skips only whole-line `//` comments. A JSDoc line such as ` * import x from "path"` matches (I tested it) and would fail the gate on documentation.
3. The built-in list omits `domain`, `punycode`, `repl`, `sys`, `constants`, `wasi` and `trace_events`. Imports of them are not caught (`import x from "domain"` returns false).
4. A specifier on its own line after `from` is not matched. The rule is line-based, and `import x from\n"node:fs"` is split across lines.

The rule is also unrelated to the decision-cache change and rides in with it.
**Fix:** Plant one violating line per spelling (`node:` prefix, bare name, dynamic import, require) in a self-check, as the barrel rule does. Extend the list from `node:module`'s `builtinModules`. Treat ` * ` block-comment lines as comments. Ideally land the rule in its own change.

### IN-05: A throwing or stateful getter is read twice when the encoder falls back to the plain walk

**File:** `packages/core/src/Question.ts:442-450`
**Issue:** `restKeyOf` runs the encoder inside `Result.try` and discards the throw (`catch: () => undefined`). It then runs `walkRest`, which reads the same value again from the start. A getter or proxy trap that throws (the refusal path) is invoked at least twice per lookup, and a side-effecting getter, such as a lazy loader on a resource, has its effect repeated. The refusal text is still correct, because the plain walk reproduces the throw with its path. This is minor and within the ADR's out-of-contract area, but the double read is not stated anywhere.
**Fix:** Note it in the `restKeyOf` comment and in the question's out-of-contract list. Alternatively, return the encoder's refusal when it throws, and skip the second read.

---

_Reviewed: 2026-11-28_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
