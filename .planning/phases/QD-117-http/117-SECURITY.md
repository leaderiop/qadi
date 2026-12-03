---
phase: "117"
slug: "http"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-03"
---

# Phase 117 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| browser → `POST /__decide` | an untrusted body: its size, nesting depth, row count and claimed subject key | policy refs, projected resources, a claimed subject key |
| credential store → route | the session subject comes from `SubjectExtractor`, which can fail or die | the session subject |
| route → shared caches | a response could be stored and served to another session | decisions answers |
| route → browser (body) | what a body may carry back to an untrusted client | verdicts, refusal reasons, an extraction tag |
| server log → operator | the unkeyed-subject warning and the route's error lines | refusal tags, fixed text |
| npm registry → workspace | no package was installed or upgraded in this phase | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-117-01 | Information disclosure | unkeyed-subject warning (`DecisionsWire.ts`) | low | mitigate | only detail is the closed-set tag on the `qadi.key_refusal` annotation (`DecisionsWire.ts:238`, WR-02 91cb0cf7); tests assert no subject id, attribute name or key in the line, in core and through the route | closed |
| T-117-02 | Tampering | `decodeDecisionsAnswer` accepting a new reason | low | mitigate | union written as one closed list with `TooLarge` (`DecisionsWire.ts:107`); `DecisionsWire.tst.ts` pin (owner-approved D-11) fails on further drift | closed |
| T-117-03 | Repudiation | an unrecorded release | low | mitigate | changesets only; `git log cc832510..HEAD` has no version, publish or release commit, no tag | closed |
| T-117-04 | Spoofing | a request claiming another subject | high | mitigate | evaluated subject is only `enforceSubject`'s (`DecisionsRoute.ts:127`); mismatch → 403 `SubjectMismatch` before any port read (counting-port test, own-request control) | closed |
| T-117-05 | Information disclosure | a shared cache replaying one session's answer | high | mitigate | `CACHE_HEADERS` set once after `catchDefect` (`DecisionsRoute.ts:89,137`); status-table test checks both headers on 200, 4xx, 502, 500 | closed |
| T-117-06 | Information disclosure | a defect's text or a cause on a body or log | medium | mitigate | 500 body empty; log is the fixed line `qadi/http: the decisions route failed` with no cause (`DecisionsRoute.ts:133`, WR-01 08a413a6, test asserts the defect text is absent); 502 body is the tag only | closed |
| T-117-07 | Elevation of privilege | a decisions allow used as enforcement (T-116-34) | medium | mitigate | BEH-QD-888 (`23-http.md:1037`) and README:183 state "presentation, not enforcement"; the route registers no permission | closed |
| T-117-08 | Repudiation | a route mounted with no record of being unguarded | low | accept | unguarded by design, recorded in ADR-QD-229 and BEH-QD-888; it answers only the requester about itself | closed |
| T-117-09 | Tampering | a cross-site `POST` riding the session cookie | low | accept | the route changes nothing and its answer is not readable cross-origin; the byte cap bounds the work (review IN-02 noted no Content-Type check) | closed |
| T-117-10 | Denial of service | an oversize body read into memory (T-116-32) | medium | mitigate | `MaxBodySize` provided around the handler (`DecisionsRoute.ts:129`), default `DECISIONS_MAX_BODY_BYTES = 262_144`; pinned at the cap, one past it, in UTF-8 bytes and concurrently | closed |
| T-117-11 | Denial of service | deep nesting exhausting the stack | medium | mitigate | core's depth guard answers `TooDeep`; 10 000-level resource pinned through the route (`DecisionsRoute.test.ts:498`) | closed |
| T-117-12 | Denial of service | a row flood multiplying evaluations | low | mitigate | `DECISIONS_MAX_ROWS` (100) → `TooManyRows` before rows decode; 101 rows pinned (`DecisionsRoute.test.ts:505`) | closed |
| T-117-SC | Tampering | npm installs | high | mitigate | no `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` change since `408108cc` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-117-01 | T-117-08 | The route is unguarded by design: it reports the requester's own decisions over host-catalogued policies and discloses no store data (ADR-QD-229) | plan threat model (117-02) | 2026-12-03 |
| AR-117-02 | T-117-09 | A forged cross-site request changes nothing and cannot read the answer; the byte cap bounds the work it spends | plan threat model (117-02) | 2026-12-03 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-03 | 13 | 13 | 0 | orchestrator (L1 grep depth; register authored at plan time; review fixes WR-01/WR-02 strengthen T-117-06/T-117-01) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-03
