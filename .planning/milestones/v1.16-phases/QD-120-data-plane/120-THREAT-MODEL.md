# Phase 120: Data plane - Threat Model

**Written:** 2026-12-04, before planning (the roadmap requires it for Phases 120, 126 and 127)
**Scope:** redaction's six exits, the decision stream over SSE, CORS on the devtools routes, the diagnostics route
**ASVS level:** 1 · **Blocks on:** high (`.planning/config.json`)

Each plan's `<threat_model>` cites the rows it mitigates. The phase's `120-SECURITY.md` (written by the secure step)
closes each row with evidence: a test, a file:line, or an accepted-risk entry.

## Assets

| Asset | Why it matters |
| ----- | -------------- |
| Resource contents on a decision record | Customer data. Today it travels whole to every sink (`SinkRecordFields.ts`'s `resource` comment) |
| Resource ids, subject ids | Identify people and objects. Ids are low-entropy, so an unkeyed hash of one is reversible |
| Host-authored text (thrown messages, defects, resolver causes) | Can quote anything the host's code touched, attribute values included |
| Denial reasons | Qadi-authored. Withhold attribute values but interpolate subject and resource ids (`Walk.ts:265-360`) |
| The decision stream | A live feed of every decision. It must end when the viewer loses permission |
| The devtools session (cookie or bearer token) | Grants the stream, backlog, permission registry and diagnostics |

## Trust Boundaries

| Boundary | Data crossing |
| -------- | ------------- |
| evaluation → sink (`SinkEmit`, `decisionSinkAll`) | the whole record, per audience |
| process → remote reader (SSE stream, backlog, diagnostics bodies) | encoded records, port-call rows, wiring |
| browser on another origin → devtools routes | credentials, preflight, `Last-Event-ID` |
| remote peer → `DecisionLog.ingest` | records written by another, possibly older or laxer, process |
| network → `sourceFromStream` | SSE frames: untrusted text |
| server → `diagnosticsRoute` client | a JSON body: untrusted at the client |
| evaluation → host tracer and exporter | span events and attributes (DVDATA-01, already closed) |

## Threat Register

| ID | Category | Component | Threat | Severity | Disposition | Planned mitigation (decision) |
| -- | -------- | --------- | ------ | -------- | ----------- | ----------------------------- |
| T-120-01 | Information disclosure | span events | A denial reason reaches a span event through `Logger.tracerLogger` (core's denial line at Debug; http's `logDenial` at Warning) | high | mitigate | Shipped in `ed48882c`. The phase confirms the RED pins and the `v4-api-smoke` canary still pass under `MinimumLogLevel` Debug with default loggers (D-01) |
| T-120-02 | Information disclosure | sink record: resource | An erased resource field reaches a sink | high | mitigate | Allowlist projection per sink in the one delivery function (D-05 to D-08). Generative sentinel test over every encoded exit (D-13) |
| T-120-03 | Information disclosure | sink record: text | An erased value travels inside reason or failure text: a resource id in a relationship reason, an attribute value in a resolver's thrown message | high | mitigate | Text projected by provenance: Qadi text has the erased id's rendering replaced, host text is replaced whole (D-08). Sentinels planted in text positions (D-13) |
| T-120-04 | Information disclosure | port spans as devtools rows | A port-call row served by diagnostics or shown in the dock carries an erased resource id | medium | mitigate | Rows projected by the same `Redaction` value through the same module (D-12). Sentinel test covers the diagnostics body and the rows (D-13) |
| T-120-05 | Information disclosure | devtools HTTP bodies | Stream frames, backlog or diagnostics serve unprojected records | high | mitigate | The log is a sink with its own redaction, so stream and backlog serve projected records. Diagnostics projects its rows (D-12, D-16) |
| T-120-06 | Information disclosure | devtools exports | A copy or export reads a raw question instead of the projected record | medium | mitigate | Exports read only projected records. The rule is recorded in the spec and AGENTS.md for Phases 125 and 127 (D-12) |
| T-120-07 | Information disclosure | `erased` statement | Listing erased path names discloses the resource's shape (`resource.ssn`) | medium | mitigate | Classes and counts only. A path is named only when the record's policy names it, and so already discloses it (D-09) |
| T-120-08 | Information disclosure | pseudonyms | An unkeyed hash of a low-entropy id is reversed by enumeration | medium | mitigate | No hash at all: an erased id is absent and counted (D-10) |
| T-120-09 | Information disclosure / fail-open | redaction failure | A throwing getter, a revoked proxy or a cycle makes the projection fail, and the original record is sent | high | mitigate | Fail closed to the minimal record (Qadi-minted data, verdict tag, total `erased`), reported once, never skipped (D-11). Pinned with each hostile value (D-13) |
| T-120-10 | Information disclosure | old readers | A version-3 reader ignores `erased` and presents a redacted record as the original | medium | mitigate | Wire version 4. An old reader refuses version 4 as `UnsupportedVersion` (D-04) |
| T-120-11 | Information disclosure | `ingest` | A record from a laxer or older peer enters the log unprojected | medium | mitigate | `ingest` re-applies the log's redaction and unions `erased` (D-06) |
| T-120-12 | Elevation of privilege | open decision stream | A viewer whose permission was revoked keeps receiving decisions on an open connection | high | mitigate | Reauth on by default, Breaking (D-14). Its limit is stated: revocation is seen only through a live `SubjectExtractor` |
| T-120-13 | Elevation of privilege | reauth refusal | The client treats a reauth refusal as a dropped connection and retries forever | low | mitigate | The client ends in `Refused{ status }` (terminal) (D-14, D-18) |
| T-120-14 | Information disclosure | CORS | Any origin reads the stream with the viewer's cookie (`*` with credentials, a reflected origin, or effect's empty-array `*`) | high | mitigate | Exact-origin allowlist through a predicate, never the array form. Refused at construction: empty, `*`, `null`, non-origins. `Vary: Origin`. No headers for other origins (D-15) |
| T-120-15 | Spoofing / bypass | preflight | The guard runs on `OPTIONS`, or an `OPTIONS` route is registered that skips the guard for a later method | low | mitigate | Preflight answered by middleware ahead of the guard. No `OPTIONS` route (D-15) |
| T-120-16 | Information disclosure | tokens | A bearer token placed in the SSE URL leaks to logs, history and `Referer` | medium | mitigate | `sourceFromStream` sends headers resolved per attempt and never puts a token in the URL (D-17) |
| T-120-17 | Tampering | SSE frames | A malformed, deep or oversized frame crashes the reader or decodes as something else | medium | mitigate | Frames go to core's `decodeDecisionStream`, which reads through `untrustedDecoder` (depth guard, strict decode) (D-17) |
| T-120-18 | Tampering | diagnostics body | A forged or hostile diagnostics body crashes or misleads the client | medium | mitigate | Decoded through `untrustedDecoder`. No new decode site (D-16) |
| T-120-19 | Denial of service | reconnect storm | Every client reconnects at once after a deploy | low | mitigate | Capped exponential backoff with full jitter. 4xx is terminal except 408 and 429 (D-18) |
| T-120-20 | Repudiation / silent loss | dropped records | A slow reader loses records and the viewer believes it saw everything | medium | mitigate | Dropped count from `seq` gaps computed once in core, `Unknown` after an unrecoverable gap, never "0" (D-20). Stage ledger in Phase 121 |
| T-120-21 | Information disclosure | diagnostics route | Wiring and port activity served unguarded | high | mitigate | Mounted only behind the devtools permission and policy. `devtoolsRoutes` mounts it under the same guard. `private, no-store` (D-16) |
| T-120-22 | Integrity | port-call join | A cache hit or a coalesced waiter shows an empty call list, read as "the evaluation called nothing" | low | mitigate | `NotRetained{ reason }` is a value, never an empty list (D-21) |
| T-120-SC | Tampering | dependencies | A new package is installed | high | mitigate | No new dependency in this phase. `fast-check` and `effect@4.2.0` are already present |

## Accepted Risks (proposed; the secure step confirms them)

| Risk | Threat | Rationale |
| ---- | ------ | --------- |
| The policy body travels whole to every sink | T-120-02 | Policy-public by design (ADR-QD-135, the `SinkRecordFields.ts` comment). Redacting it breaks explain and replay. The spec states it, and `erased` never claims otherwise |
| Reauth sees a revocation only through a live `SubjectExtractor` | T-120-12 | A self-contained token that is still valid is valid. The docs state the limit, and Phase 123's preset can require a live extractor |
| Spans to the host's own tracer are not projected | T-120-04 | The host's pipeline and audience (ADR-QD-051). INV-QD-044 keeps values off port spans, and metric labels are closed sets |

## Plan Register Rows That Refine a Phase Row

The execute gate (#4683) requires a threat id to belong to one plan register. Where a later plan mitigates a phase row at its own exit, its register row has its own id and names the phase row it refines. The secure step closes a phase row only when every row refining it is closed too.

| Plan row | Refines | Plan | Exit or component |
| -------- | ------- | ---- | ----------------- |
| T-120-27 | T-120-10 | 120-04 | `SinkWire.ts` version |
| T-120-28 | T-120-07 | 120-07 | `erased.paths` |
| T-120-29 | T-120-09 | 120-07 | projection failure |
| T-120-30 | T-120-02 | 120-08 | delivery (`deliverRecord`) |
| T-120-31 | T-120-09 | 120-08 | projection failure at delivery |
| T-120-32 | T-120-20 | 120-09 | dropped records (`DecisionLog.ts`, `DecisionStream.ts`) |
| T-120-33 | T-120-05 | 120-10 | SSE and backlog bodies |
| T-120-34 | T-120-13 | 120-11 | reauth refusal on the client |
| T-120-35 | T-120-17 | 120-11 | SSE frames |
| T-120-36 | T-120-20 | 120-11 | dropped records across reconnects |
| T-120-37 | T-120-12 | 120-13 | open decision stream |
| T-120-38 | T-120-17 | 120-13 | SSE frames |
| T-120-39 | T-120-16 | 120-14 | tokens in docs |
| T-120-40 | T-120-04 | 120-16 | port-call rows on the wire |
| T-120-41 | T-120-05 | 120-16 | diagnostics body |
| T-120-42 | T-120-21 | 120-16 | diagnostics route |
| T-120-43 | T-120-03 | 120-17 | wire v4 rollout |
| T-120-44 | T-120-12 | 120-17 | reauth default |
