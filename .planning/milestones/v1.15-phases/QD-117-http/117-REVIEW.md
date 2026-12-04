---
phase: QD-117-http
reviewed: 2026-12-03T00:00:00Z
depth: standard
files_reviewed: 20
files_reviewed_list:
  - .changeset/core-decisions-wire.md
  - .changeset/http-decisions-route.md
  - packages/core/src/DecisionOutcome.ts
  - packages/core/src/DecisionsWire.ts
  - packages/core/test/DecisionsWire.test.ts
  - packages/core/test/DecisionsWire.tst.ts
  - packages/http/README.md
  - packages/http/src/AuthorizeRequest.ts
  - packages/http/src/DecisionsRoute.ts
  - packages/http/src/index.ts
  - packages/http/test/DecisionsRoute.test.ts
  - packages/http/test/DecisionsRoute.tst.ts
  - spec/behaviors/19-hydration.md
  - spec/behaviors/23-http.md
  - spec/decisions/228-the-decision-readers-are-cores-and-a-waiting-seed-is-read-by-its-subject-key.md
  - spec/decisions/229-the-decisions-route-answers-only-the-sessions-own-decisions.md
  - spec/decisions/index.yaml
  - spec/overview.md
  - spec/README.md
  - spec/traceability.md
findings:
  critical: 0
  warning: 0
  info: 3
  total: 3
status: issues_found
---

# Phase QD-117: Code Review Report (iteration 2)

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 20
**Status:** issues_found

## Summary

All three iteration-1 warnings are fixed correctly, and the fixes broke nothing I could find.

- **WR-01 (500 log leak): fixed.** `catchDefect` now ignores the defect and logs the fixed line `qadi/http: the decisions route failed`. `thrownMessage` is no longer imported. The status-table test now also asserts that the logged text does not contain `boom`. BEH-QD-888 (rev 1.24), ADR-QD-229 item 5 and the changeset agree with the code.
- **WR-02 (log annotation): fixed.** The warning is now `Effect.logWarning("qadi: …").pipe(Effect.annotateLogs({ "qadi.key_refusal": unkeyedReason(...) }))`. `unkeyedReason` is exhaustive over `KeyRefusal | CryptoError` through `Match.tagsExhaustive`. Using `qadi.key_refusal` instead of the suggested `qadi.refusal` is right, because `scripts/check-house-style.mjs` reserves `qadi.refusal` for the sink codec. Both core tests and the new route test assert the annotation and the absence of subject, attribute or key text. The long title is wrapped and the `=` spacing is fixed (IN-03 from iteration 1).
- **WR-03 (spec said "logs nothing"): fixed.** BEH-QD-888, the overview row, the module doc comment, the changeset and the traceability row now name the only three lines a request can log. The new test "logs, for a session subject that cannot be keyed, only core's one warning with the refusal's tag" drives the unkeyable-subject path through the real route. It checks a 403 `SubjectMismatch`, zero port reads and exactly one `Warn` line.
- **Flaky test (54e74378): fixed.** The "same request twice" test now strips `durationMillis`. It ran green 5 of 5 times here.

Verification: `npx vitest run packages/http/test/DecisionsRoute.test.ts packages/core/test/DecisionsWire.test.ts` passed 59 of 59 tests, and `node scripts/check-house-style.mjs` reported 707 files clean. I did not run `pnpm check`, mutation, the typecheck or the spec gates, as instructed.

IN-01 and IN-02 from iteration 1 were out of scope for the fixer and are unchanged. One new info item came out of the WR-01 fix. No warning or blocker remains.

I did not load `necessity-review.md`, so necessity was not assessed and no `necessity:` count is emitted.

## Info

### IN-01: an empty body reaches `answer` as `null`, not `undefined` (carried over, unfixed)

**File:** `packages/http/src/DecisionsRoute.ts:99-102` (also ADR-QD-229 "Context" and BEH-QD-888)
**Issue:** The doc comment says a body "that is not JSON (an empty one included) reaches `answer` as `undefined`". In `effect@4.2.0`, `request.json` returns `null` for an empty text and fails with `RequestParseError` only for non-empty invalid text. Only the failure branch calls `answer(undefined)`. The outcome is the same (`Malformed`, 400, pinned by the empty-body test), but the stated mechanism is wrong.
**Fix:** Say "an empty body is `null` and a non-JSON body is `undefined`; both are `Malformed`" in the doc comment and the ADR.

### IN-02: no `Content-Type` check, and `Vary` names only `Cookie` (carried over, unfixed)

**File:** `packages/http/src/DecisionsRoute.ts:87,107`
**Issue:** `request.json` parses whatever the body is. A cross-site `text/plain` form post that carries JSON-shaped text and the victim's cookie is evaluated, with port reads made as the victim. The attacker cannot read the answer, and the body's subject key must match the session's, so the exposure is evaluation load only. `Vary: Cookie` is hard-coded while the test extractor is `Authorization`-based. `no-store` covers caching either way.
**Fix:** Optional: refuse a request whose `content-type` is not `application/json` as `Malformed`. If it stays as is, say in ADR-QD-229 that the subject-key comparison is the only cross-site control and that `Vary: Cookie` is by design.

### IN-03: a 500 now leaves no operator-visible trace of what failed

**File:** `packages/http/src/DecisionsRoute.ts:140-146`
**Issue:** The WR-01 fix removed all defect detail from the log. `Effect.catchDefect(() => …)` also swallows the cause, so nothing else reports the defect. An operator sees only "the decisions route failed", with no hint whether a store, a catalog `resolve` or the encoder died. Hiding the message and the cause is correct. A bare tag is safe to keep, and it is what `answerDecisions` now logs for its own refusal. This is a diagnosability trade-off, not a defect. It is info because the leak-free line is the stated priority.
**Fix:** If wanted, annotate with only the defect's constructor name, never its message, and declare the key once like `qadi.key_refusal`:
```ts
Effect.catchDefect((defect) =>
  Effect.logError("qadi/http: the decisions route failed").pipe(
    Effect.annotateLogs({ "qadi.defect": defect instanceof Error ? defect.constructor.name : typeof defect }),
    Effect.as(HttpServerResponse.empty({ status: 500 })),
  ),
),
```
Then update BEH-QD-888 and ADR-QD-229 item 5, which currently say the line is fixed. Leave it as is if a fixed line is the intended contract.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
