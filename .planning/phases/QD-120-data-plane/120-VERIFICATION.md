---
phase: QD-120-data-plane
verified: 2026-12-05T05:40:00Z
status: passed
score: 5/5 must-haves verified
covered_files:
  - .planning/phases/QD-120-data-plane/120-01-PLAN.md
  - .planning/phases/QD-120-data-plane/120-01-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-02-PLAN.md
  - .planning/phases/QD-120-data-plane/120-02-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-03-PLAN.md
  - .planning/phases/QD-120-data-plane/120-03-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-04-PLAN.md
  - .planning/phases/QD-120-data-plane/120-04-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-05-PLAN.md
  - .planning/phases/QD-120-data-plane/120-05-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-06-PLAN.md
  - .planning/phases/QD-120-data-plane/120-06-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-07-PLAN.md
  - .planning/phases/QD-120-data-plane/120-07-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-08-PLAN.md
  - .planning/phases/QD-120-data-plane/120-08-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-09-PLAN.md
  - .planning/phases/QD-120-data-plane/120-09-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-10-PLAN.md
  - .planning/phases/QD-120-data-plane/120-10-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-11-PLAN.md
  - .planning/phases/QD-120-data-plane/120-11-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-12-PLAN.md
  - .planning/phases/QD-120-data-plane/120-12-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-13-PLAN.md
  - .planning/phases/QD-120-data-plane/120-13-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-14-PLAN.md
  - .planning/phases/QD-120-data-plane/120-14-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-15-PLAN.md
  - .planning/phases/QD-120-data-plane/120-15-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-16-PLAN.md
  - .planning/phases/QD-120-data-plane/120-16-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-17-PLAN.md
  - .planning/phases/QD-120-data-plane/120-17-SUMMARY.md
  - .planning/phases/QD-120-data-plane/120-18-PLAN.md
  - .planning/phases/QD-120-data-plane/120-18-SUMMARY.md
  - packages/audit/src/AuditArchive.ts
  - packages/audit/src/AuditEntry.ts
  - packages/core/src/DecisionLog.ts
  - packages/core/src/DecisionRecord.ts
  - packages/core/src/DecisionSink.ts
  - packages/core/src/DecisionSinkForwarding.ts
  - packages/core/src/DecisionStream.ts
  - packages/core/src/EvaluationSpan.ts
  - packages/core/src/Handover.ts
  - packages/core/src/Lifecycle.ts
  - packages/core/src/PolicyCatalog.ts
  - packages/core/src/Redaction.ts
  - packages/core/src/SinkCodec.ts
  - packages/core/src/SinkEmit.ts
  - packages/core/src/SinkRecordFields.ts
  - packages/core/src/SinkWire.ts
  - packages/core/src/index.ts
  - packages/devtools/src/index.ts
  - packages/devtools/src/model/Diagnostics.ts
  - packages/devtools/src/model/DiagnosticsWire.ts
  - packages/devtools/src/model/Inspect.ts
  - packages/devtools/src/model/PortCalls.ts
  - packages/devtools/src/model/Replay.ts
  - packages/devtools/src/model/Source.ts
  - packages/devtools/src/model/StreamSource.ts
  - packages/devtools/src/model/Verdict.ts
  - packages/devtools/src/react/DecisionLog.tsx
  - packages/devtools/src/react/Inspector.tsx
  - packages/devtools/src/react/Simulator.tsx
  - packages/http/src/DecisionStreamRoute.ts
  - packages/http/src/DecisionsRoute.ts
  - packages/http/src/DevtoolsCors.ts
  - packages/http/src/DevtoolsRouteAddress.ts
  - packages/http/src/DevtoolsRoutes.ts
  - packages/http/src/DiagnosticsRoute.ts
  - packages/http/src/index.ts
covered_digest: "v4:sha256:f728da159f29b5f6ff8a3ac825f4e29cbbc8d9164b30cc89d13f9687ddc2d359"
behavior_unverified: 0
overrides_applied: 0
---

# Phase 120: Data plane Verification Report

**Phase Goal:** A decision record leaves the process self-describing and redacted for its audience, a stream never outlives its authorization, and a browser or CLI can subscribe to it with headers and typed refusals.
**Verified:** 2026-12-05
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | No denial reason on any span event under default loggers at Debug; `v4-api-smoke` canary on `tracerLogger` | VERIFIED | `Lifecycle.ts:177-190` and `QadiHttpError.ts:460-470` each filter `Logger.tracerLogger` out of `CurrentLoggers` for the denial line. The pins `Evaluate.test.ts` ("a denial's reason never reaches a span event, even at Debug under the default loggers"), `QadiHttpError.test.ts` ("logDenial and span events", both tags) and the `v4-api-smoke.test.ts` canary assert zero events and pass. No other `Effect.log*` call in `packages/*/src` carries a denial reason. |
| 2 | Records carry decision id, trace id, span id, `name#hash` policy ref as optional keys; wire is version 1 and read alone, every other version `UnsupportedVersion` with `supported: [1]` | VERIFIED | `SinkRecordFields.ts` has `traceId`, `spanId`, `policyRef` and `erased` as `optionalKey` on the decision record, and `traceId`, `spanId` and `erased` on the obligation record (no policy). The decision id is the existing `evaluationId` (D-02). `SinkEmit.ts` stamps span ids through `currentSpanIds` and the ref through `withPolicyRef` from `DeclaredPolicies`. `SinkWire.ts` has `WIRE_VERSION = 1`, `WIRE_VERSIONS = [WIRE_VERSION]`. `SinkCodec.test.ts`, `DecodeRefusal.test.ts` and `AuditEntry.test.ts` pass. |
| 3 | Redaction declared once per sink; evaluator and cache see the real question; a redacted record states what it erased; generative test over exits; a failed redaction yields a minimal record | VERIFIED | `DecisionSinkShape.redaction` (`DecisionSink.ts:54`). `deliverRecord` (`SinkEmit.ts:99`) is the only `shape.record(` call in `packages/*/src` (the other `.record(` hit is the unrelated `StoppedBox.tsx` announcer, which is budgeted). `sinkEmitter` and `decisionSinkAll` both go through it. `tryRedact` and `minimalRecord` return the minimal record on failure, and `projectForSink` reports one fixed line. `Redaction.property.test.ts` runs a sentinel judge with a control and a stability property. `RedactedLogHttp.test.ts` covers the SSE and backlog bodies, `DiagnosticsWire.test.ts` covers port rows and the diagnostics body, and `Delivery.test.ts` pins INV-QD-469 (evaluator and cache). |
| 4 | Open stream re-authorized by default (Breaking, changeset, upgrade note); allowlisted origin gets CORS, others none, preflight ahead of the guard | VERIFIED | `DecisionStreamRoute.ts:197-198`: absent `reauth` becomes `DEFAULT_REAUTH_INTERVAL` ("1 minute"), `"off"` is the only opt-out, and a non-positive interval throws at construction. `decisionStream.test.ts` pins the default, `"off"` and the interval. `.changeset/http-reauth-on-by-default.md` is marked **Breaking** and `upgrading.md` carries the section "0.13: the decision stream re-checks its reader every minute". `DevtoolsCors.ts` has an exact-origin allowlist (refuses `*`, `null`, an empty list, paths and duplicates), `Vary: Origin`, credentials only when asked, a global middleware answering `OPTIONS` with 204 before the guard, and no registered `OPTIONS` route. `DevtoolsRoutes.ts` takes it as `options.cors`. 11 `DevtoolsCors.test.ts` cases pass. |
| 5 | Fetch source reports 403 as terminal `Refused { status }` and a drop as `Disconnected { cause }` with capped backoff and `Last-Event-ID`; diagnostics route guarded and decoded through `untrustedDecoder`; port call joins by parent span; cache hit or coalesced reads "not retained" | VERIFIED | `StreamSource.ts`: headers are an effect run per attempt, the URL stays exactly `options.url`, `statusClass` classifies Served, Retried and Refused, and a 2xx that is not `text/event-stream` is `Refused`. Backoff is full jitter capped at `BACKOFF_CAP_MILLIS` (30 s), `last-event-id` is sent from the second attempt, and the wait resets only after a frame arrives (WR-03). Frames go through `decodeDecisionStream` into `decodeStoredRecordString`, which uses `untrustedDecoder`. `sourceFromEventSource` is gone from `src` (only changelog and upgrade text remain). `DiagnosticsRoute.ts` uses `addGuardedRoute`, and `DiagnosticsWire.ts:250` decodes through `untrustedDecoder` with `unknownKeys: "refuse"`. `callsOf` (`PortCalls.ts:405`) returns `NotRetained` with reason `NotCollected`, `Evicted`, `CacheHit` or `Coalesced`, and `Calls([])` only for an evaluation the collector saw that asked no port. |

**Score:** 5/5 truths verified, 0 present but behavior-unverified.

Behavior-dependent truths (reauth ending a revoked stream, backoff and refusal, the preflight) each have a passing named test. This run executed 20 test files (940 tests), all green: the Evaluate, v4-api-smoke, Redaction, Redaction.property, Delivery, DecisionLog, SinkCodec, DecodeRefusal and RecordIds core tests; the QadiHttpError, DevtoolsCors, RedactedLogHttp, DiagnosticsRoute, decisionStream and DecisionLogHttp http tests; the StreamSource, PortCalls, DiagnosticsWire and Source devtools tests; and the audit `AuditEntry` test.

### Requirements Coverage

Every ID in the plans' `requirements` frontmatter was cross-referenced against `.planning/REQUIREMENTS.md`.

| Requirement | Status | Evidence |
|-------------|--------|----------|
| DVDATA-01 | SATISFIED | SC 1: both lines fixed, three pins |
| DVDATA-02 | SATISFIED | SC 2: ids, `policyRef`, wire version 1 (ADR-QD-238) |
| DVDATA-03 | SATISFIED | SC 3: per-sink redaction in `deliverRecord` |
| DVDATA-04 | SATISFIED | SC 3: `erased` classes and counts, one projection for every exit, generative judge |
| DVDATA-05 | SATISFIED | SC 3: `tryRedact` falls back to `minimalRecord` |
| DVDATA-06 | SATISFIED | SC 4: reauth on by default |
| DVDATA-08 | SATISFIED | SC 5: `sourceFromStream`, `Refused` apart from `Disconnected` |
| DVDATA-09 | SATISFIED | SC 4: `devtoolsCors` |
| DVDATA-10 | SATISFIED | SC 5: guarded diagnostics route, `untrustedDecoder` decode |
| DVDATA-11 | SATISFIED | SC 5: `callsOf` |
| DVDATA-07 | NOT THIS PHASE | The requested ID list includes it, but ROADMAP.md (Phase 120 requirement list and Phase 121 note) and REQUIREMENTS.md traceability (`DVDATA-07 | Phase 121 | Pending`) map it to Phase 121. No Phase 120 plan claims it. It is not an orphan. Phase 120 supplies the server-queue and disconnect-gap stages (`DecisionStream.ts` `serverQueue` and `GapCount.Exact/Unknown`), which are present. |

No orphaned requirements.

### Decisions honored (120-CONTEXT.md D-24)

- Wire renumbered to version 1 and read alone: confirmed in `SinkWire.ts` and the upgrade guide.
- The WR-03 backoff reset after a delivered frame: confirmed in `StreamSource.ts:178`, with the reset in `connect` and not on `Connected`.
- Review disposition: 10 findings, 8 fixed and 2 skipped with reasons (IN-02, IN-05), none open. The fix commits are in the code that was read.

### Anti-Patterns Found

None. Added lines in `packages/*/src` and `scripts` carry no TBD, FIXME, XXX, TODO, HACK or PLACEHOLDER marker, and no `any`, `console.*`, `Date.now`, `new Date` or `node:` import. The only regex hit was a parameter named `node:` in `redactTrace`.

### Human Verification Required

None. The remaining items are not phase-120 gaps: the remote diagnostics wire omits evaluation spans, so a remote `callsOf` reads `NotCollected` until Phase 123, and `sourceFromStream` treats a server `retry:` line as a disconnect. Both are recorded in `120-VALIDATION.md` as accepted limits.

### Gaps Summary

No gaps. The phase goal is achieved in the code. Not run here by instruction: `pnpm check:pr`, which the orchestrator runs in parallel.

---

_Verified: 2026-12-05_
_Verifier: Claude (gsd-verifier)_
