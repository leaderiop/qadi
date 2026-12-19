---
phase: "120"
slug: data-plane
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-05"
---

# Phase 120 — Validation Strategy

> Reconstructed from the 18 plans and summaries. Every requirement was cross-referenced to a test
> that pins it, and the targeted files were run (33 files, 1175 tests, green). No gap was found, so
> no test was added. DVDATA-07 belongs to Phase 121 and is out of scope here.

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest (`@effect/vitest`), tstyche, cucumber BDD |
| **Config file** | `vitest.config.ts` |
| **Quick run command** | `pnpm vitest run <path> < /dev/null` |
| **Full suite command** | `pnpm check:pr` |
| **Estimated runtime** | ~7 s targeted, minutes for the full gate |

## Sampling Rate

- **After every task commit:** the quick command on the touched files
- **After every plan wave:** `pnpm vitest run`, `pnpm test:tstyche`, `pnpm test:bdd`
- **Before verify-work:** `pnpm check:pr` green
- **Max feedback latency:** 10 s

## Per-Task Verification Map

| Plan | Wave | Requirement | Behavior / threat | Test file (title anchor) | Status |
|------|------|-------------|-------------------|--------------------------|--------|
| 01 | 1 | DVDATA-01 | a denial reason never reaches a span event | `packages/core/test/Evaluate.test.ts` (a denial's reason never reaches a span event); `packages/http/test/QadiHttpError.test.ts` (puts no AccessDenied reason on the request span); `packages/core/test/v4-api-smoke.test.ts` (tracerLogger canary) | green |
| 02, 03 | 1 | DVDATA-02..11 | spec and ADRs (BEH-QD-903..917, INV-QD-467..473); spec gates only | `pnpm spec:verify:strict` | green |
| 04 | 2 | DVDATA-02, 05 | wire version and Withheld outcome | `packages/core/test/SinkCodec.test.ts`, `DecodeRefusal.test.ts`, `StoredEnvelope.test.ts` | green |
| 05 | 2 | DVDATA-02 | decision id, trace id, span id, `policyRef` on records | `packages/core/test/RecordIds.test.ts`, `PolicyCatalog.test.ts`, `packages/http/test/DecisionsRoute.test.ts` | green |
| 06 | 2 | DVDATA-05 | Withheld outcome on the wire | `packages/core/test/SinkCodec.test.ts` (Withheld, BEH-QD-909) | green |
| 07 | 3 | DVDATA-03, 04, 05 | redaction value, erased counts, text by provenance, minimal record, port row | `packages/core/test/Redaction.test.ts`, `Redaction.property.test.ts` (sentinel judge, mutation-checked) | green |
| 08 | 3 | DVDATA-03, 05 | applied per sink in SinkEmit, evaluator and cache see the real question (INV-QD-469) | `packages/core/test/Delivery.test.ts`, `DecisionLog.test.ts` | green |
| 09 | 3 | DVDATA-08 | dropped-record counting from cursor gaps | `packages/core/test/DecisionLog.test.ts`, `DecisionStream.test.ts`, `packages/http/test/DecisionLogHttp.test.ts` | green |
| 10 | 4 | DVDATA-06, 10, 04 | reauth on by default, opt-out, guarded diagnostics route, redacted HTTP exits | `packages/http/test/decisionStream.test.ts` (beh-reauth), `DiagnosticsRoute.test.ts`, `RedactedLogHttp.test.ts` | green |
| 11 | 4 | DVDATA-08 | headers per attempt, Refused terminal, capped jittered backoff, Last-Event-ID, malformed frames | `packages/devtools/test/model/StreamSource.test.ts` | green |
| 12 | 4 | DVDATA-09 | exact-origin allowlist, Vary, no wildcard, no OPTIONS route, preflight before the guard | `packages/http/test/DevtoolsCors.test.ts` | green |
| 13 | 5 | DVDATA-08 | `sourceFromEventSource` removed, tests ported | `packages/devtools/test/model/StreamSource.test.ts`, `Source.test.ts`, BDD `decision-log` | green |
| 14 | 5 | DVDATA-08 | example dock reads through `sourceFromStream` | `pnpm --filter @qadi/example-nextjs check`, `pnpm spec:package` | green |
| 15 | 5 | DVDATA-11 | port calls joined by span; CacheHit and Coalesced read "not retained" | `packages/devtools/test/model/PortCalls.test.ts` (callsOf, CacheHit, coalesced waiter), `PortCards.test.ts` | green |
| 16 | 5 | DVDATA-10, 04 | diagnostics wire decoded through `untrustedDecoder`, rows projected, no planted id | `packages/devtools/test/model/DiagnosticsWire.test.ts` | green |
| 17 | 6 | DVDATA-02, 06, 08, 09, 10 | docs, changesets, traceability | `pnpm spec:verify:strict`, `.changeset/http-reauth-on-by-default.md` | green |
| 18 | 6 | DVDATA-02 | wire renumbered to version 1, only version read (ADR-QD-238) | `packages/core/test/SinkCodec.test.ts`, `fixtures/sinkWireV1.ts`, `packages/audit/test/AuditEntry.test.ts` | green |

### Requirement status

| Requirement | Status |
|-------------|--------|
| DVDATA-01, 02, 03, 04, 05, 06, 08, 09, 10, 11 | COVERED |
| DVDATA-07 | Phase 121 (not tested here) |

## Wave 0 Requirements

Existing infrastructure covers all phase requirements.

## Manual-Only Verifications

All phase behaviors have automated verification. Known, accepted limits (not gaps): the remote
diagnostics wire omits evaluation spans, so a remote `callsOf` reads NotCollected until Phase 123;
`sourceFromStream` treats a server `retry:` line as a disconnect.

## Validation Sign-Off

- [x] All tasks have automated verify
- [x] No 3 consecutive tasks without automated verify
- [x] Wave 0 not needed
- [x] No watch-mode flags
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** approved 2026-12-05
