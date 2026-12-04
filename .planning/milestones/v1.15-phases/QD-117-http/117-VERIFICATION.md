---
phase: QD-117-http
verified: 2026-12-03T09:20:00Z
status: passed
score: 4/4 must-haves verified
covered_files:
  - ".planning/phases/QD-117-http/117-01-PLAN.md"
  - ".planning/phases/QD-117-http/117-01-SUMMARY.md"
  - ".planning/phases/QD-117-http/117-02-PLAN.md"
  - ".planning/phases/QD-117-http/117-02-SUMMARY.md"
  - ".planning/phases/QD-117-http/117-03-PLAN.md"
  - ".planning/phases/QD-117-http/117-03-SUMMARY.md"
  - "packages/core/src/DecisionsWire.ts"
  - "packages/http/src/DecisionsRoute.ts"
  - "packages/http/test/DecisionsRoute.test.ts"
covered_digest: "v4:sha256:e09e658c7eef6daf5d8525fcec898448c086a04db59f3d5f5ef22e7751537f4b"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 117: HTTP Verification Report

**Phase Goal:** A browser can ask for a batch of decisions and get answers evaluated with the session's own subject only, so the presentation endpoint cannot be used to read another subject's decisions, and nobody mistakes its allow for enforcement.
**Verified:** 2026-12-03
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | `decisionsRoute(catalog)` serves POST at core's route path through `answerDecisions`, registered directly, nothing in `PermissionRegistry`; a mismatched subject key is refused with no evaluation (DROUTE-01) | VERIFIED | `packages/http/src/DecisionsRoute.ts` mounts with `HttpRouter.add("POST", path, ...)` (not a guarded/unguarded constructor), path defaults to `DECISIONS_ROUTE_PATH`, handler is `enforceSubject(answerWithResponse, () => replyTo(request, answer))` with `answer = answerDecisions(catalog, ...)`. The subject is only the extractor's; the body is never read for a subject. Tests: "refuses a request that carries another subject's key, and reads no port for it" and "lists nothing in the permission registry and logs no warning" pass. The counting store (the evaluator spy) records 0 reads for the mismatched request. |
| 2 | Every response (200, 4xx, 5xx) carries `Cache-Control: private, no-store` and `Vary: Cookie` through `HttpRouter.toWebHandler` (DROUTE-02) | VERIFIED | Headers are set once, around the whole handler (`Effect.map(HttpServerResponse.setHeaders(CACHE_HEADERS))` after `catchDefect`), not per branch. `STATUS_ROWS` runs 200, 400 (non-JSON), 400 (empty), 403, 413, 502 and 500 and calls `expectNoStore` on each. Passes. |
| 3 | 101 rows, an oversize body and a 10 000-level resource each get a typed refusal, never a `RangeError` or a 500 (DROUTE-03) | VERIFIED | Tests at the default cap: "a resource nested 10 000 levels is TooDeep, not a RangeError", "101 rows are TooManyRows", "a body past the cap is TooLarge before it is parsed". `TooLarge` is the sixth reason in core's closed `DecisionsRefusal` (`DecisionsWire.ts` lines 106-107); `REFUSAL_STATUS` in the route is typed `{ [R in DecisionsRefusal]: number }`, so a new reason is a compile error. Boundary tests (exactly 262 144 bytes is 200, 262 145 is 413; UTF-8 byte counting; byte cap before row count; depth before row count) pass. |
| 4 | The behaviour doc states a decisions allow is presentation, not enforcement; barrel line, overview rows and changeset land (DROUTE-04) | VERIFIED | `spec/behaviors/23-http.md:1037` states it verbatim with enforcement staying `addGuardedRoute`/`guardApi`; also in `packages/http/README.md:183`, the route's doc comment and `.changeset/http-decisions-route.md`. Barrel `packages/http/src/index.ts:8` has `export * from "./DecisionsRoute.ts"`. `spec/overview.md:673` has the `decisionsRoute`/`DecisionsRouteOptions`/`DECISIONS_MAX_BODY_BYTES` row. The core changeset is extended with `TooLarge`. The full `pnpm check` (log `reports/117-check.log`, `commit=b6cccb8f`, `exit=0`) includes the api-surface and package-install gates. |

**Score:** 4/4 truths verified (0 behavior-unverified)

### Plan-level must-haves (spot-checked against code)

| Plan | Truth | Status | Evidence |
|------|-------|--------|----------|
| 117-01 | Six-reason closed `DecisionsRefusal`, `TooLarge` never produced by `answerDecisions` | VERIFIED | `DecisionsWire.ts` list includes `TooLarge`; `refusalOf` maps only the decoder's reasons; core suite 30/30 pass. |
| 117-01 | Unkeyed session subject is `SubjectMismatch`, no port read, one warning carrying only the refusal tag | VERIFIED | `Effect.annotateLogs({ "qadi.key_refusal": unkeyedReason(...) })` at `DecisionsWire.ts:238` (post code-review WR-02 form, which supersedes the plan's message-part form). Route test at `DecisionsRoute.test.ts:213` asserts one Warn line, the annotation `Unkeyable`, and no subject id, attribute name or key in the log. |
| 117-02 | 500 has an empty body and a fixed log line with no defect text; 502 is tag-only | VERIFIED | Route `catchDefect` logs the fixed line `qadi/http: the decisions route failed`; the 500 row asserts empty body, one line, and that "boom" is absent. The 502 row asserts the tag-only body and the single extraction log line with 0 port calls. |
| 117-02 | Concurrency and idempotency | VERIFIED | Tests at lines 341-400 (alice, bob and over-cap together; same request twice). |
| 117-03 | Byte-cap boundaries, adjacency, ordering, UTF-8, wiring-time throw | VERIFIED | Tests at lines 519-640 pass. |

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `packages/http/src/DecisionsRoute.ts` | VERIFIED | Substantive, exported through the barrel, used by the test and the overview. No stubs. |
| `packages/core/src/DecisionsWire.ts` | VERIFIED | Union, warning and `answerDecisions` wired. |
| `packages/http/test/DecisionsRoute.test.ts` | VERIFIED | 29 tests, pass. |
| `packages/http/test/DecisionsRoute.tst.ts` | VERIFIED | Exists (type pins); gated by the passing `pnpm check`. |
| `spec/behaviors/23-http.md`, `spec/overview.md`, `spec/traceability.md`, ADR-QD-229, `.changeset/http-decisions-route.md`, `.changeset/core-decisions-wire.md` | VERIFIED | Present with the claimed content. |

### Key Link Verification

| From | To | Status | Details |
|------|----|--------|---------|
| `DecisionsRoute.ts` | `AuthorizeRequest.ts` `enforceSubject` | WIRED | Subject is extracted by the shared module; failures use its 502 projection and log line. |
| `DecisionsRoute.ts` | core `answerDecisions` and `DecisionsRefusal` | WIRED | Imported from `@qadi/core`; status table closed over the union. |
| `DecisionsRoute.ts` | `HttpServerRequest.MaxBodySize` | WIRED | `Effect.provideService(MaxBodySize, limit)`; `BodyTooLarge` becomes `TooLarge`. |
| `DecisionsWire.ts` | `SubjectKey` | WIRED | `unkeyedReason` from the key failure. |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Route end to end | `pnpm vitest run --project http packages/http/test/DecisionsRoute.test.ts` | 29 passed | PASS |
| Core wire | `pnpm vitest run --project core packages/core/test/DecisionsWire.test.ts` | 30 passed | PASS |
| Typecheck | `pnpm typecheck` | exit 0, no diagnostics | PASS |
| Full merge gate (orchestrator evidence) | `reports/117-check.log` | `commit=b6cccb8f`, `exit=0`; later commits touch only `.planning/` (`git diff b6cccb8f HEAD -- packages spec .changeset` is empty) | PASS |

### Data-Flow Trace

`replyTo` reads `request.json`, passes the parsed value to `answerDecisions`, serializes the closed `DecisionsAnswer`, and takes the status from `REFUSAL_STATUS`. There are no static returns. A non-JSON or empty body reaches `answerDecisions` as `undefined` and is refused `Malformed`. FLOWING.

### Probe Execution

No probes declared. SKIPPED.

### Requirements Coverage

| Requirement | Source Plan | Status | Evidence |
|-------------|-------------|--------|----------|
| DROUTE-01 | 117-02 | SATISFIED | Truth 1. |
| DROUTE-02 | 117-02 | SATISFIED | Truth 2. |
| DROUTE-03 | 117-01, 117-03 (and 117-02 concurrency) | SATISFIED | Truth 3. |
| DROUTE-04 | 117-01, 117-02, 117-03 | SATISFIED | Truth 4. |

All four IDs appear in REQUIREMENTS.md (lines 45-48, checked, traceability rows Complete) and in the ROADMAP phase entry. No orphaned requirements.

### Anti-Patterns Found

No TBD/FIXME/XXX in `DecisionsRoute.ts` or `DecisionsWire.ts`. No JSON parse or schema decode added to `@qadi/http` source (the body is read with `request.json`). No stubs.

### Human Verification Required

None for the phase goal.

### Owner follow-up (not a gap)

- `packages/http/test/RequestEnforcement.test.ts`'s pinned caller table does not list `decisionsRoute`. Extending it changes a pre-existing expectation, which needs owner approval. Nothing in DROUTE-01 to DROUTE-04 depends on it: the route's own tests pin the 502 status, body and extraction log line.
- A pre-existing timing flake in "answers the same request twice with the same status, body and headers" (`DecisionsRoute.test.ts`): the response carries a real `durationMillis`, so the two bodies can differ. It passed in this run, but it can fail intermittently. Worth a fix by the owner or a later phase, because it can make the merge gate fail at random.

### Gaps Summary

None. The phase goal is achieved in the code: the route evaluates only the session's subject, refuses another subject's key before any port read, sets both cache headers on every response, returns typed refusals for the hostile sizes, and states in the spec, README, doc comment and changeset that its allow is presentation and not enforcement.

---

_Verified: 2026-12-03_
_Verifier: Claude (gsd-verifier)_
