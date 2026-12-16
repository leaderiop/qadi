---
phase: QD-120-data-plane
verified: 2026-12-16T09:45:00Z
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
  - packages/http/src/DecisionStreamRoute.ts
  - packages/http/src/DecisionsRoute.ts
  - packages/http/src/DevtoolsCors.ts
  - packages/http/src/DevtoolsRouteAddress.ts
  - packages/http/src/DevtoolsRoutes.ts
  - packages/http/src/DiagnosticsRoute.ts
  - packages/http/src/QadiHttpError.ts
  - packages/http/src/index.ts
covered_digest: "v4:sha256:ddcecdd69398843a37449993468d92e0f5426e86ab38433b7bf1a4d591c2af0f"
behavior_unverified: 0
overrides_applied: 0
re_verification:
  previous_status: passed
  previous_score: 5/5
  reason: "Report read stale: phases 121 to 128 changed 18 covered source files (128-reverify.md, QD-120 section). Re-verified for phase 128 on 2026-12-16."
  triggered_by: "Phase 128 (QD-128-verification), plan 38 handoff"
  date: 2026-12-16
  gaps_closed: []
  gaps_remaining: []
  regressions: []
  covered_files_changed:
    - "Dropped packages/devtools/src/react/DecisionLog.tsx, Inspector.tsx and Simulator.tsx: phase 122 deleted them (d6f42ac24, 49cb0e447) when the dock moved to @qadi/devtools-ui; no truth of this phase rests on them."
    - "Added packages/http/src/QadiHttpError.ts: SC 1's logDenial evidence lives there."
---

# Phase 120: Data plane Verification Report

**Phase Goal:** A decision record leaves the process self-describing and redacted for its audience, a stream never outlives its authorization, and a browser or CLI can subscribe to it with headers and typed refusals.
**Verified:** 2026-12-16 (initially 2026-12-05)
**Status:** passed
**Re-verification:** Yes. The previous report (2026-12-05, passed, 5/5) read `stale` because later phases changed 18 covered source files. Re-checked against the code at `fe8db0945` for phase 128.

## Goal Achievement

### Observable Truths (ROADMAP success criteria)

| # | Truth | Status | Evidence (re-checked 2026-12-16) |
|---|-------|--------|----------|
| 1 | No denial reason on any span event under default loggers at Debug; `v4-api-smoke` canary on `tracerLogger` | VERIFIED | `Lifecycle.ts:185-188` and `QadiHttpError.ts:466-469` still filter `Logger.tracerLogger` out of the current loggers for the denial line. The pins `Evaluate.test.ts:2505` ("a denial's reason never reaches a span event, even at Debug under the default loggers"), `QadiHttpError.test.ts:192` ("logDenial and span events") and the `v4-api-smoke.test.ts:327-340` canary pass. |
| 2 | Records carry decision id, trace id, span id, `name#hash` policy ref as optional keys; wire is version 1 and read alone, every other version `UnsupportedVersion` with `supported: [1]` | VERIFIED | `SinkRecordFields.ts:138-148` has `traceId`, `spanId`, `policyRef` and `erased` as `optionalKey` on the decision record, and `:183-190` has `traceId`, `spanId` and `erased` on the obligation record. The decision id is the existing `evaluationId` (D-02). `SinkWire.ts:56,66`: `WIRE_VERSION = 1`, `WIRE_VERSIONS = [WIRE_VERSION]`. `DecodeRefusal.test.ts` builds `UnsupportedVersion` with `supported: WIRE_VERSIONS`. `SinkEmit.ts:134` still stamps the ref through `withPolicyRef`. `SinkCodec.test.ts`, `DecodeRefusal.test.ts`, `RecordIds.test.ts` and `AuditEntry.test.ts` pass. |
| 3 | Redaction declared once per sink; evaluator and cache see the real question; a redacted record states what it erased; generative test over exits; a failed redaction yields a minimal record | VERIFIED | `DecisionSinkShape.redaction` (`DecisionSink.ts:54`). `deliverRecord` (`SinkEmit.ts:99-101`) holds the only `shape.record(` call in `packages/*/src` (grep run today; `SINK_DELIVER_BUDGET` row unchanged). `tryRedact` (`Redaction.ts:541-552`) falls back to `minimalRecord` (`:505`) on any failure. `Redaction.property.test.ts`, `Redaction.test.ts`, `RedactedLogHttp.test.ts`, `DiagnosticsWire.test.ts` and `Delivery.test.ts` (INV-QD-469) pass. |
| 4 | Open stream re-authorized by default (Breaking, changeset, upgrade note); allowlisted origin gets CORS, others none, preflight ahead of the guard | VERIFIED | `DecisionStreamRoute.ts:131,198`: absent `reauth` is `DEFAULT_REAUTH_INTERVAL` ("1 minute"), `"off"` the only opt-out. `.changeset/http-reauth-on-by-default.md` opens with **Breaking.**; `apps/website/src/content/docs/docs/reference/upgrading.md:2037` carries "0.13: the decision stream re-checks its reader every minute" (phase 128's docs pass, 128-29-SUMMARY, kept it). `DevtoolsCors.ts:68` refuses `*` and `null`, `:81` adds `Vary: Origin`, `:118-119` answers `OPTIONS` with 204 before the guard; `DevtoolsRoutes.ts:85,149-159` takes it as `options.cors`. `DevtoolsCors.test.ts` (18 cases) and `decisionStream.test.ts` pass. |
| 5 | Fetch source reports 403 as terminal `Refused { status }` and a drop as `Disconnected { cause }` with capped backoff and `Last-Event-ID`; diagnostics route guarded and decoded through `untrustedDecoder`; port call joins by parent span; cache hit or coalesced reads "not retained" | VERIFIED | `StreamSource.ts`: `statusClass` (`:121-132`) classifies Served, Retried and Refused; `Refused({ status })` at `:185,193`; `Disconnected` at `:164,182,187,215`; full-jitter backoff capped at `BACKOFF_CAP_MILLIS` 30 s (`:98,107`); `last-event-id` set from the held position (`:173`); the wait resets only after a frame (`:205`, WR-03 comment at `:244`). Frames go through core's `decodeDecisionStream` with `recordDecoder` (`Source.ts`) into `decodeStoredRecordString` over `untrustedDecoder` (`SinkCodec.ts:528`). `sourceFromEventSource` is absent from `packages/*/src`. `DiagnosticsRoute.ts:44` uses `addGuardedRoute`; `DiagnosticsWire.ts:309` decodes through `untrustedDecoder` with `unknownKeys: "refuse"`. `callsOf` (`PortCalls.ts:478-493`) joins by `parentSpanId === spanId`, returns `NotRetained` with `CacheHit`, `Coalesced`, `Evicted` or `NotCollected`, and `Calls([])` only for an evaluation the collector saw that asked no port. `StreamSource.test.ts`, `PortCalls.test.ts`, `Source.test.ts` and `DiagnosticsRoute.test.ts` pass. |

**Score:** 5/5 truths verified, 0 present but behavior-unverified.

The behavior-dependent truths (reauth ending a revoked stream, backoff and refusal, the preflight, the denial line at Debug) each have a passing named test. This re-verification ran the same 20 test files as the initial run, `pnpm exec vitest run --maxWorkers=6 --project core --project http --project devtools --project audit <20 files>`: 20 files, 984 tests, all passed (the initial run counted 940; later phases added cases to these files). Files: the Evaluate, v4-api-smoke, Redaction, Redaction.property, Delivery, DecisionLog, SinkCodec, DecodeRefusal and RecordIds core tests; the QadiHttpError, DevtoolsCors, RedactedLogHttp, DiagnosticsRoute, decisionStream and DecisionLogHttp http tests; the StreamSource, PortCalls, DiagnosticsWire and Source devtools tests; and the audit `AuditEntry` test.

### Phase 128 owner approvals

None of the ten owner-approved expectation changes in `128-CONTEXT.md` (description carrier, focus on open, matrix cell names, axe contrast, F3/F6/F7 heap measures, Log column tracks, absent status dot, sentence-case labels, CLI refusal sentences) names a value any of this phase's truths pins. All five truths hold in their original wording.

### Requirements Coverage

Every ID in the plans' `requirements` frontmatter was cross-referenced against `.planning/REQUIREMENTS.md` (all rows still `Complete`, mapped to Phase 120).

| Requirement | Status | Evidence |
|-------------|--------|----------|
| DVDATA-01 | SATISFIED | SC 1: both lines filter `tracerLogger`, three pins pass |
| DVDATA-02 | SATISFIED | SC 2: ids, `policyRef`, wire version 1 (ADR-QD-238) |
| DVDATA-03 | SATISFIED | SC 3: per-sink redaction in `deliverRecord` |
| DVDATA-04 | SATISFIED | SC 3: `erased` classes and counts, one projection for every exit, generative judge |
| DVDATA-05 | SATISFIED | SC 3: `tryRedact` falls back to `minimalRecord` |
| DVDATA-06 | SATISFIED | SC 4: reauth on by default, changeset and upgrade note present |
| DVDATA-08 | SATISFIED | SC 5: `sourceFromStream`, `Refused` apart from `Disconnected` |
| DVDATA-09 | SATISFIED | SC 4: `devtoolsCors` |
| DVDATA-10 | SATISFIED | SC 5: guarded diagnostics route, `untrustedDecoder` decode |
| DVDATA-11 | SATISFIED | SC 5: `callsOf` |
| DVDATA-07 | NOT THIS PHASE | ROADMAP.md and REQUIREMENTS.md traceability map it to Phase 121 (`DVDATA-07 | Phase 121 | Complete`). No Phase 120 plan claims it. Not an orphan. Phase 120 supplies the server-queue and disconnect-gap stages (`DecisionStream.ts`), which are present. |

No orphaned requirements.

### Decisions honored (120-CONTEXT.md D-24)

- Wire renumbered to version 1 and read alone: confirmed in `SinkWire.ts:56,66` and the upgrade guide.
- The WR-03 backoff reset after a delivered frame: confirmed in `StreamSource.ts:205`, with the reset in `connect` and not on `Connected` (`:244`).
- Review disposition: 10 findings, 8 fixed and 2 skipped with reasons (IN-02, IN-05), none open.

### Covered files that moved

The 18 moved files (128-reverify.md, QD-120 section) were each re-read where a truth rests on them; the changes since 2026-12-05 are later phases' additions (the dock model, presets, explaining, policy work, exploring, the CLI) and none removed or weakened a phase-120 behavior. Three covered files no longer exist: `packages/devtools/src/react/DecisionLog.tsx`, `Inspector.tsx` and `Simulator.tsx` were deleted in phase 122 (`d6f42ac24`, `49cb0e447`) when the dock moved to `@qadi/devtools-ui`; they were readings of this phase's data, not the data plane itself, and are dropped from `covered_files`. `packages/http/src/QadiHttpError.ts` is added, as SC 1's second fixed line.

### Anti-Patterns Found

None. No TBD, FIXME or XXX marker in the moved covered source files (grep run 2026-12-16).

### Human Verification Required

None. The remaining items are not phase-120 gaps: the remote diagnostics wire omits evaluation spans, so a remote `callsOf` reads `NotCollected` until Phase 123, and `sourceFromStream` treats a server `retry:` line as a disconnect. Both are recorded in `120-VALIDATION.md` as accepted limits.

(History, verbatim from the 2026-12-05 report; unchanged on re-verification.)

### Gaps Summary

No gaps. The phase goal still holds in the code as of 2026-12-16. Not run here by instruction: Playwright, gate 14 and Stryker, which phase 128's final gate runs.

---

_Verified: 2026-12-05; re-verified: 2026-12-16 for phase 128_
_Verifier: Claude (gsd-verifier)_
