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
  warning: 3
  info: 3
  total: 6
status: issues_found
---

# Phase QD-117: Code Review Report

**Reviewed:** 2026-12-03
**Depth:** standard
**Files Reviewed:** 20
**Status:** issues_found

## Summary

The route's core properties hold against the installed `effect@4.2.0` source:

- The subject is only ever `CurrentSubject` from `enforceSubject`; the body's `subject` is compared, never evaluated.
- `Cache-Control: private, no-store` and `Vary: Cookie` are applied by one `Effect.map` after `catchDefect`, so extraction failures (502) and defects (500) carry them.
- `MaxBodySize` is provided around the whole handler, including extraction, so the first (cached) read of the body uses the route's cap.
- A body over the cap fails `bytes` with `BodyTooLarge` before `JSON.parse`, and `isBodyTooLarge` reads the right fields.
- `ByteSize.bytes` throws synchronously for a negative, fractional, NaN or unsafe cap, which backs the wiring-time throw.
- Deep, over-row and non-JSON bodies are refused typed.

No security blocker found. The defects below are a log leak against the stated priority, a log-shape inconsistency in core, and spec statements that the code contradicts.

I did not load `necessity-review.md`, so necessity was not assessed and no `necessity:` count is emitted.

## Warnings

### WR-01: the 500 path logs the defect's own message verbatim

**File:** `packages/http/src/DecisionsRoute.ts:129-133`
**Issue:** `Effect.logError(\`qadi/http: the decisions route failed — ${thrownMessage(defect)}\`)` writes the defect's `message` (or `String(thrown)`) into the log. Everything that can die inside this handler can put request-derived or server-side data in that text: a store driver error with query text or a subject id, a throwing catalog `resolve`, a throwing attribute. The review priority for this route is "must not leak subject, key or cause in logs or bodies". Only the body half is met: BEH-QD-888 says a defect "MUST NOT put its text or cause on a body" and then explicitly allows it in the log. The test at `DecisionsRoute.test.ts:264-274` pins only the prefix, so it does not catch this. `answerDecisions` was deliberately changed in this same phase to log only a tag (D-12), so the two halves of one request path now follow different rules.
**Fix:** Log a fixed line with no cause text, or only the defect's constructor or `_tag`:
```ts
Effect.catchDefect(() =>
  Effect.logError("qadi/http: the decisions route failed").pipe(
    Effect.as(HttpServerResponse.empty({ status: 500 })),
  ),
),
```
If the message is wanted for operators, put it on a separate `qadi.cause` annotation so a deployment can drop it. Update BEH-QD-888 and the `thrownMessage` import to match.

### WR-02: the unkeyed-subject warning puts its detail in the message, not in an annotation

**File:** `packages/core/src/DecisionsWire.ts:237-239`
**Issue:** `Effect.logWarning("…", { reason })` passes the object as a second message part, because `logWarning` is `(...message: ReadonlyArray<any>)`. It is not an annotation. Every other structured log line in core and http uses `Effect.annotateLogs({ "qadi.…": … })` (`PortRemote.ts:86-87`, `Role.ts:323-324`, `SinkReport.ts:74-75`, `DenialLog.ts:27`). A structured sink therefore sees `message: [text, {reason}]` and no `qadi.reason` annotation to query. The test pins this shape (`DecisionsWire.test.ts:247-250`, `deepStrictEqual(message, [text, { reason }])`), which makes the drift harder to undo. The text also lacks the `qadi:` prefix its siblings carry. The detail the phase added (D-12 / IN-04) is the one operators need to diagnose a misconfigured key, so it should be queryable.
**Fix:**
```ts
yield* Effect.logWarning("qadi: a decisions request's session subject has no key").pipe(
  Effect.annotateLogs({ "qadi.refusal": unkeyedReason(session.failure) }),
);
```
Assert `seen.warnings[0]?.annotations` in both tests. If a new span or log key must be declared once (the AGENTS.md `[span-key-source]` rule), declare it where the other `qadi.*` keys are declared.

### WR-03: BEH-QD-888 and the overview say the route logs nothing, but it can log a warning and always logs on 502 and 500

**File:** `spec/behaviors/23-http.md` (BEH-QD-888, first REQUIREMENT), `spec/overview.md` (the `decisionsRoute` row, "nothing is logged"), `packages/http/src/DecisionsRoute.ts:14-18`
**Issue:** The requirement reads "MUST log no warning, at construction or on a request". On a request whose session subject cannot be keyed, `answerDecisions` logs exactly one warning (`DecisionsWire.ts:237`), and the route answers it as `SubjectMismatch`. The route also logs an error on 502 and 500. The test only covers a healthy request (`DecisionsRoute.test.ts:181-211`), so it passes while the normative text is false. `spec/` is normative (AGENTS.md section 11), so this is a spec/code contradiction, not just wording.
**Fix:** Narrow it to what is true: "the route MUST NOT log the unguarded-route warning, at construction or on a request; the only log lines on a request are core's one unkeyed-subject warning, the request-enforcement module's extraction line and a defect's one error line." Update the overview row and the module doc comment likewise, and add a test row for the unkeyable-subject warning through the route.

## Info

### IN-01: an empty body reaches `answer` as `null`, not `undefined`

**File:** `packages/http/src/DecisionsRoute.ts:99-102` (also ADR-QD-229 "Context", BEH-QD-888)
**Issue:** The docs say a body that is not JSON, "an empty one included", reaches `answer` as `undefined`. In `effect@4.2.0`, `request.json` returns `null` for `text === ""` (`HttpServerRequest.ts`, `json` getter) and fails with `RequestParseError` only for non-empty invalid text. Only the failure branch calls `answer(undefined)`. The outcome is the same (`Malformed`, 400, pinned by the empty-body test), but the stated mechanism is wrong and would mislead a reader who changes the decoder's treatment of `null` versus `undefined`.
**Fix:** Say "an empty body is `null` and a non-JSON body is `undefined`; both are `Malformed`" in the doc comment and the ADR.

### IN-02: no `Content-Type` check, and `Vary` names only `Cookie`

**File:** `packages/http/src/DecisionsRoute.ts:87,107`
**Issue:** `request.json` parses whatever the body is, so a cross-site `text/plain` form post carrying JSON-shaped text with the victim's cookie is evaluated, with port reads as the victim. The attacker cannot read the answer, and the body's subject key must match the session's, so the exposure is evaluation load only. `Vary: Cookie` is also hard-coded while the extractor in the tests is `Authorization`-based; `no-store` covers caching either way.
**Fix:** Optional hardening: refuse a request whose `content-type` is not `application/json` as `Malformed` before reading the body. If kept as is, say in ADR-QD-229 that the subject-key comparison is the only cross-site control, and that `Vary` is `Cookie` by design.

### IN-03: formatting slip and an over-long test title in the core test

**File:** `packages/core/test/DecisionsWire.test.ts:238,251`
**Issue:** Line 251 has `const logged =JSON.stringify(…)` with no space after `=`. Line 238 is a long single-line title in a file that otherwise hand-wraps. It does not affect the gate, since `oxfmt` is out of `pnpm check`.
**Fix:** `const logged = JSON.stringify(…)`; wrap the title.

---

_Reviewed: 2026-12-03_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
