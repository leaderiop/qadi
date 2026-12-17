---
phase: "120"
slug: "data-plane"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-05"
---

# Phase 120 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register: `120-THREAT-MODEL.md` (phase rows) plus each `120-NN-PLAN.md` `<threat_model>` (plan rows; the
> refines map is in the threat model's last section). Verified by gsd-security-auditor at ASVS L1, block_on high.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Evaluator → sink | A decision record leaves the process through `deliverRecord`, projected by the sink's redaction | Subject/resource ids, reasons, host error text (sensitive) |
| Server → devtools HTTP | SSE stream, backlog and diagnostics bodies served through the guard | Redacted records, port rows (sensitive) |
| Browser origin → devtools routes | Cross-origin reads gated by an exact-origin allowlist | Credentials/headers, records |
| Untrusted wire → reader | SSE frames, stored envelopes, audit rows, diagnostics bodies decoded through `untrustedDecoder` | JSON from another process (untrusted) |
| Host tracer | Span events and ids under the host's own tracer | Ids; never denial reasons |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-120-01 | I | denial lines → span events | high | mitigate | `Lifecycle.ts`, `QadiHttpError.ts` drop `tracerLogger` for the line; `Evaluate.test.ts`, `QadiHttpError.test.ts`, `v4-api-smoke` canary | closed |
| T-120-02 | I | resource projection | high | mitigate | `Redaction.ts` `cutResource` allowlist; property sentinel judge | closed |
| T-120-03 | I | reason and failure text | high | mitigate | `Redaction.ts` text by provenance; `Redaction.test.ts` | closed |
| T-120-04 | I | port-call rows | medium | mitigate | `redactPortRow`; `DiagnosticsWire.test.ts` | closed |
| T-120-05 | I | devtools HTTP bodies | high | mitigate | log is a redacted sink, `ingest` projects; `RedactedLogHttp.test.ts` | closed |
| T-120-06 | I | exports | medium | mitigate | AGENTS.md §6 rule, ADR-QD-235 (no export exists yet) | closed |
| T-120-07 | I | `erased` statement | medium | mitigate | `namedErasedKeys`, counts only | closed |
| T-120-08 | I | pseudonyms | medium | mitigate | no hash in `Redaction.ts`; erased id absent and counted | closed |
| T-120-09 | I | redaction failure | high | mitigate | `tryRedact` → `minimalRecord`; `Withheld` carries only `kept` | closed |
| T-120-10 | I | old readers | medium | mitigate | `SinkWire.ts` read set (refined by 27, 45) | closed |
| T-120-11 | I | `ingest` | medium | mitigate | `projectForSink` on ingest; `DecisionLog.test.ts` | closed |
| T-120-12 | E | open decision stream | high | mitigate | reauth default 1 minute, `"off"` opt-out; `decisionStream.test.ts` | closed |
| T-120-13 | E | reauth refusal | low | mitigate | stream ends, next connect 403; client `Refused` terminal | closed |
| T-120-14 | I | CORS | high | mitigate | `DevtoolsCors.ts` refuses `*`/`null`/malformed; predicate mode, `Vary: Origin` | closed |
| T-120-15 | S | preflight | low | mitigate | preflight answered in middleware, no OPTIONS route | closed |
| T-120-16 | I | tokens | medium | mitigate | headers per attempt, never in the URL | closed |
| T-120-17 | T | SSE frames | medium | mitigate | `Sse.decode` → `decodeDecisionStream` → `untrustedDecoder`, depth guard | closed |
| T-120-18 | T | diagnostics body decode | medium | mitigate | `untrustedDecoder(DiagnosticsWire, refuse)` | closed |
| T-120-19 | D | reconnect storm | low | mitigate | full-jitter backoff capped at 30 s; 4xx terminal except 408/429 | closed |
| T-120-20 | R | dropped records | medium | mitigate | `GapCount.Unknown`, never 0 (refined by 32, 36) | closed |
| T-120-21 | I | diagnostics route | high | mitigate | `addGuardedRoute`, `private, no-store`, empty 500 on defect | closed |
| T-120-22 | T | port-call join | low | mitigate | `NotRetained{ reason }`, never an empty list | closed |
| T-120-23 | S | `policyRef` stamping | medium | mitigate | canonical-key lookup, ambiguity gives none | closed |
| T-120-24 | R | span ids under native tracer | low | mitigate | native tracer skipped | closed |
| T-120-25 | I | CORS scope | medium | mitigate | exact devtools paths only | closed |
| T-120-26 | I | wiring build-failure text | medium | mitigate | wire `Failed` has no members | closed |
| T-120-27 | S | wire version (refines 10) | medium | mitigate | `SinkWire.ts`; `SinkWire.tst.ts`, `SinkCodec.test.ts` | closed |
| T-120-28 | I | `erased.paths` (refines 07) | medium | mitigate | `namedErasedKeys` | closed |
| T-120-29 | I | projection failure (refines 09) | high | mitigate | `tryRedact` | closed |
| T-120-30 | I | delivery (refines 02) | high | mitigate | `deliverRecord` only path; `[sink-deliver-once]` gate | closed |
| T-120-31 | I | failure at delivery (refines 09) | high | mitigate | minimal record plus one fixed report | closed |
| T-120-32 | R | dropped (refines 20) | medium | mitigate | `DecisionStream.ts` gap counts | closed |
| T-120-33 | I | SSE and backlog bodies (refines 05) | high | mitigate | `RedactedLogHttp.test.ts` | closed |
| T-120-34 | E | client reauth refusal (refines 13) | low | mitigate | no request after `Refused` | closed |
| T-120-35 | T | SSE frames (refines 17) | medium | mitigate | `StreamSource.ts` decode path | closed |
| T-120-36 | R | dropped across reconnects (refines 20) | medium | mitigate | frames labelled per connection | closed |
| T-120-37 | E | open stream (refines 12) | high | mitigate | BDD route with default reauth | closed |
| T-120-38 | T | SSE frames (refines 17) | medium | mitigate | ported malformed-frame tests | closed |
| T-120-39 | I | tokens in docs (refines 16) | medium | mitigate | devtools README; no `?token=` anywhere | closed |
| T-120-40 | I | port rows on the wire (refines 04) | medium | mitigate | `callOf(redactPortRow(...))` | closed |
| T-120-41 | I | diagnostics body (refines 05) | high | mitigate | per-row projection, property with control | closed |
| T-120-42 | I | diagnostics route (refines 21) | high | mitigate | mounted only through the guard; BDD 403 | closed |
| T-120-43 | I | wire v1 rollout (refines 03) | high | mitigate | changeset, upgrade guide, ADR-QD-238 | closed |
| T-120-44 | E | reauth default (refines 12) | high | mitigate | changeset and upgrade guide name the default and `"off"` | closed |
| T-120-45 | T | wire read set (refines 10) | medium | mitigate | `WIRE_VERSIONS = [1]`; refusal pins in core, audit, devtools, BDD | closed |
| T-120-46 | S | pre-0.10 form vs renumbered v1 | low | mitigate | no key → `version: undefined`; labelled 1 → `Malformed` | closed |
| T-120-47 | R | earlier-build rows unreadable | low | accept | see Accepted Risks Log AR-04 | closed |
| T-120-SC | T | dependencies | high | mitigate | no manifest, lockfile or registry-config change in the phase | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-01 | T-120-02 | The policy body travels whole to every sink; it is the host's own code, not subject data (ADR-QD-235, D-08) | owner (phase decisions) | 2026-12-04 |
| AR-02 | T-120-12 | Reauth sees a revocation only through a live `SubjectExtractor`; a still-valid static token stays valid (ADR-QD-236) | owner (phase decisions) | 2026-12-04 |
| AR-03 | T-120-04 | Spans to the host's own tracer are not projected (ADR-QD-235, ADR-QD-051, INV-QD-044, D-12) | owner (phase decisions) | 2026-12-04 |
| AR-04 | T-120-47 | Records and audit rows written by earlier builds are unreadable; nothing has been released or stored (D-24, ADR-QD-238) | owner | 2026-12-05 |

*Accepted risks do not resurface in future audit runs.*

**Non-blocking observations** (no threat opened): T-120-23..26 live only in plan registers, not in
`120-THREAT-MODEL.md`; no byte cap on a single flat SSE frame (T-120-17 is depth and strict decode); T-120-06 and
T-120-08 rest on documentation and absence, with no standing test; the stale `checkVersion` comment the audit found was
fixed in `f8cf82a3`.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-05 | 48 | 48 | 0 | gsd-security-auditor (ASVS L1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-05
