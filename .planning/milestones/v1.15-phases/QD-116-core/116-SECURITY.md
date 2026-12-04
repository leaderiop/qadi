---
phase: "116"
slug: "core"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-03"
---

# Phase 116 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| browser → server, decisions request | `answerDecisions` decodes an untrusted body: subject key, policy refs, projected resources | policy refs, resources, a claimed subject key |
| server → browser, decisions answer and seeds | reply rows and seeds a client holds and renders | verdicts, withheld traces, keys |
| server page → browser, hydration payload | seed records embedded in HTML and re-checked on the client | seed fields, disclosed traces |
| deployment secret → subject key | an HMAC `Mac.Key` the host passes to `subjectKeyOf` | the secret (opaque handle only) |
| policy catalog → evaluation | a ref names a server-held policy by name and hash | policy name, 8-hex hash |
| npm registry → workspace | no package was installed or upgraded in this phase | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-116-01 | Tampering | `SinkCodec.ts` wire projection | medium | mitigate | mechanical rename; SinkCodec goldens and agreement property unchanged and green | closed |
| T-116-02 | Repudiation | records of a public rename | low | mitigate | ADR-QD-228, CCR-QD-509, Breaking changeset, upgrade-guide section | closed |
| T-116-03 | Denial of service | consumers naming `DecisionOutcome` from core | low | accept | nothing released; changeset and upgrade guide carry the migration | closed |
| T-116-04 | Spoofing | `seedEntryAgrees` | high | mitigate | policy-tag and disagreement checks moved unchanged; `SeedRecordAgreement.test.ts` unedited and green | closed |
| T-116-05 | Tampering | hydration payload bytes | medium | mitigate | `seedEntryOf` is the old `entryOf`; payload tests unedited, key-order property | closed |
| T-116-06 | Elevation of privilege | a seed read as an evaluation | high | mitigate | `isAllowed` negative pin and twin in core (`SeededDecision.tst.ts`), budgeted | closed |
| T-116-07 | Elevation of privilege | `outcomeOf` waiting seed | high | mitigate | verdict only when both keys present and `===` (`DecisionOutcome.ts`); result × waiting × key property | closed |
| T-116-08 | Information disclosure | `awaitingSubject` held seed | high | mitigate | held seed → `AsyncResult.initial(true)` (`SubjectPending.ts`); `SubjectPending.test.ts` | closed |
| T-116-09 | Tampering | raw `AsyncResult` reads | medium | mitigate | `DECISION_READ_BUDGET` re-keyed, both directions; fence trigger covers core and effect-ui | closed |
| T-116-10 | Spoofing | `SubjectKey` text | low | mitigate | schema requires `#` + 43 base64url chars; keys built only in `SubjectKey.ts`; HMAC restricted to SHA-256 (WR-01, a9b19aa9) | closed |
| T-116-11 | Information disclosure | `ClientDecisionWire` fields | high | mitigate | allow-list by `Struct.pick`; field-classification test | closed |
| T-116-12 | Spoofing | a forged disclosed trace | high | mitigate | `seedEntryAgrees` inside the decode transformation; disagreeing trace → `Malformed` | closed |
| T-116-13 | Denial of service | deep, cyclic or huge input | medium | mitigate | `untrustedDecoder` depth guard; `encodeResourceWire` bounds depth, detects cycles, and (WR-03, 0191454f) refuses an oversized array before allocating and counts values across the walk | closed |
| T-116-14 | Tampering | `__proto__` keys in a resource | medium | mitigate | containers rebuilt with `Object.fromEntries`; own-`__proto__` tests | closed |
| T-116-15 | Elevation of privilege | a crafted `AuthSubjectWire` | medium | mitigate | strict decode through `untrustedDecoder`; server compares keys only, never evaluates a client subject | closed |
| T-116-16 | Elevation of privilege | `resolve` name lookup | high | mitigate | `Object.hasOwn` on a copied table; `constructor`/`__proto__`/`toString` tests | closed |
| T-116-17 | Tampering | a ref naming a changed policy | medium | mitigate | hash recomputed on every `resolve`; tamper test; server evaluates its own policy | closed |
| T-116-18 | Spoofing | the hash as an authenticator | low | accept | hash is public drift detection; authorization never depends on it (BEH-QD-882) | closed |
| T-116-19 | Denial of service | an unkeyable or huge policy | low | mitigate | `canonicalKey` never throws; unkeyable entry fails closed; once-per-object memo | closed |
| T-116-20 | Information disclosure | the HMAC secret | high | mitigate | opaque `Mac.Key`; `subjectKeyOf` opens no span and logs nothing (grep: 0 span/log calls in `SubjectKey.ts`) | closed |
| T-116-21 | Information disclosure | grants inferred from an unkeyed key | medium | accept | keyed overload exists; stated in BEH-QD-883 and the changeset | closed |
| T-116-22 | Spoofing | a client presenting another subject's key | high | transfer | transferred to plan 116-10 and closed there as T-116-30 | closed |
| T-116-23 | Denial of service | an unkeyable attribute | low | mitigate | typed `KeyRefusal`; subject walk bounded by `requestKey` → `TooLarge` (WR-04, d8d29894) | closed |
| T-116-24 | Elevation of privilege | a projection missing a read key | high | mitigate | derived from `LEAF_NEEDS` and the matcher fold; `Whole` for `HasCustom`; same-decision property | closed |
| T-116-25 | Information disclosure | resource fields leaving the browser | low | mitigate | `projectResource` keeps only keys the policy reads | closed |
| T-116-26 | Tampering | a client-sent projected resource | medium | accept | decisions endpoint is presentation; enforcement stays `addGuardedRoute`/`guardApi` | closed |
| T-116-27 | Denial of service | resolver fan-out | medium | mitigate | `resourceConcurrency` defaults to 1, invalid → 1; 100-row cap | closed |
| T-116-28 | Elevation of privilege | a failure read as an allow or denial | high | mitigate | each row its own `Result` (INV-QD-006); per-row failure test | closed |
| T-116-29 | Repudiation | rows sharing one evaluation id | low | mitigate | `evaluationId` refused by the type; fresh id per row | closed |
| T-116-30 | Spoofing | a request claiming another subject's key | high | mitigate | evaluated subject is `CurrentSubject`; key mismatch → `SubjectMismatch` before any port read (counting-port test) | closed |
| T-116-31 | Information disclosure | trace, port errors or other keys in a reply | high | mitigate | `seedEntryOf(…, false)` (`DecisionsWire.ts:188`); keyless rows; reason-only `DecisionUnavailable`; log names no subject, key or cause | closed |
| T-116-32 | Denial of service | oversize, deep or wide bodies | medium | mitigate | depth guard, pre-decode 100-row cap, `resourceConcurrency`; byte cap is Phase 117's | closed |
| T-116-33 | Tampering | a forged or drifted policy ref | medium | mitigate | `catalog.resolve` recomputes the hash; mismatch → `UnknownPolicy`, no evaluation | closed |
| T-116-34 | Elevation of privilege | a decisions allow used as enforcement | medium | transfer | behaviour states the answer is presentation; Phase 117 restates it on the route | closed |
| T-116-35 | Elevation of privilege | a fixture seed reaching production | low | accept | seed is presentation (ADR-QD-017); default seed has no key, never covers a re-check | closed |
| T-116-36 | Repudiation | an unrecorded release | medium | mitigate | changesets only; `git log 408108cc..HEAD` has no version or publish commit | closed |
| T-116-37 | Elevation of privilege | `outcomeOf` moved | high | mitigate | moved tests pass with only import lines changed | closed |
| T-116-SC | Tampering | npm installs | high | mitigate | no `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml` change since `408108cc` | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-116-01 | T-116-03 | Unreleased rename; changeset and upgrade guide carry the one-line migration | plan threat model (116-01) | 2026-12-03 |
| AR-116-02 | T-116-18 | The policy hash is public drift detection, not an authenticator | plan threat model (116-06) | 2026-12-03 |
| AR-116-03 | T-116-21 | An unkeyed subject key is guessable offline; the keyed overload is the documented choice | plan threat model (116-07) | 2026-12-03 |
| AR-116-04 | T-116-26 | The decisions endpoint reports, it does not enforce | plan threat model (116-08), milestone design | 2026-12-03 |
| AR-116-05 | T-116-35 | Seeded fixtures are test support; a seed is presentation | plan threat model (116-11) | 2026-12-03 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-03 | 38 | 38 | 0 | orchestrator (L1 grep depth; register authored at plan time; code-review WR-01/03/04 fixes strengthen T-116-10/13/23) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-03
