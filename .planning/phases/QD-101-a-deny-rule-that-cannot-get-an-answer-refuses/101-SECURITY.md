---
phase: "101"
slug: "a-deny-rule-that-cannot-get-an-answer-refuses"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 101 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| Test evidence → verdict | A RED case that never failed, or a late base, would let a fail-open ship as "fixed". | Review evidence (high) |
| Generator → property | A property whose generator never draws an undetermined answer passes vacuously. | Review evidence (high) |
| Record → implementation | A rule left unwritten is decided again by each plan that meets it, possibly two ways. | Design contract (medium) |
| Leaf answer → trace | The mark decides whether a Deny row applies; a wrong table row is a fail-open or a lockout. | Authorization decision (high) |
| Port answer → verdict | An unanswered question inside a Deny row now decides the verdict (ASVS V4). | Authorization decision (high) |
| Sequential → concurrent walk | The two paths must give one trace. | Authorization decision (medium) |
| Trace → wire | The `undetermined` field crosses every sink and the `AccessDenied` class schema. | Decision record (medium) |
| Stored row / audit store → decoder | Audit rows and stored envelopes are untrusted JSON read back later. | Audit data (medium) |
| New writer → old reader | An old strict reader refuses a v3 row by its version; v2 rows must not be stranded. | Audit data availability (medium) |
| Server page → browser | The hydration payload is embedded in a page and decoded from untrusted JSON. | Trace disclosure (medium) |
| Decoded record or seed → claim check | A record or seed claims a verdict; the agreement rule checks it against its trace. | Decision integrity (medium) |
| Server → HTTP client | A denial body leaves the process; the public projection withholds the trace. | Information disclosure (medium) |
| Decision → human reviewer | Devtools and the explanation are where a person judges a refusal. | Review evidence (low) |
| Policy → row filter | A translated predicate decides which rows a query returns, without `evaluate` per row. | Data visibility (high) |
| Spec → implementer / future change | A stale version statement or invariant misleads a sink author or a later rewrite. | Design contract (low–medium) |
| Repository → published artifact | A consumer installs the packed tarball, not the source tree. | Package behaviour (high) |
| Docs → integrator | An integrator copies a documented deny row; stale prose leads to a widened policy. | Integration guidance (low) |
| Phase evidence → merge decision | Reviewers trust the close records instead of re-running everything. | Merge evidence (medium) |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-101-01 | Tampering | RED evidence (`UndeterminedDeny.test.ts`) | high | mitigate | `101-RED-EVIDENCE.md:12-52` (18 failures on base 9a3743ce; `:77` exit 1); RED tests 77911b2a committed before the first src commit 6d732037; generators draw undetermined answers; soundness property requires ≥200 open draws (`UndeterminedDeny.test.ts:792`) | closed |
| T-101-02 | Repudiation | mutation base (`101-mutation.mjs`) | medium | mitigate | `101-mutation.mjs:52-53` refuses a report with the wrong file set, `:73-74` a dirty `packages` tree; `phase_base` 9a3743ce (4e0882b6's parent) | closed |
| T-101-03 | Repudiation | ADR-QD-214 table and consequences | medium | mitigate | `spec/decisions/214-…md:47-59` (all 11 outcomes once), `:133-151`, `:229-268`; `index.yaml:653`, `README.md:422`, `traceability.md:554`; `spec:verify:strict` 21/21 | closed |
| T-101-04 | Elevation of privilege | `LEAF_UNDETERMINED`, `LeafNeeds.ts` | high | mitigate | `LeafNeeds.ts:406-418` closed `Record<LeafOutcome, boolean>`; `LeafNeeds.test.ts:401-427`; `UndeterminedDeny.test.ts:453-498`; read by `Walk.ts:125`, `Predicate.ts:151` | closed |
| T-101-05 | Tampering | `TraceSchema` `undetermined` field | medium | mitigate | `Decision.ts:110` `Schema.optional(Schema.Literal(true))`; `:115` refuses a marked allowing node (`:77-83`); `UndeterminedDeny.test.ts:500-538`; `Decision.test.ts` decode refusal | closed |
| T-101-06 | Elevation of privilege | `step` and the deciding branch (`Walk.ts`) | high | mitigate | `Walk.ts:812-835`, `:882-903`; `UndeterminedDeny.test.ts:144-189`, 36-row `MATRIX` `:570-623`, soundness property `:718-795` (seed 7331, 600 runs), `Not` pins `:336-395`, `:801-808` | closed |
| T-101-07 | Tampering | sequential vs concurrent `evaluateRules` | medium | mitigate | one shared `step` (`Walk.ts:812`) from both paths (`:841`, `:874`), row chosen by index (`:880`); `decide()` deep-equals both traces (`UndeterminedDeny.test.ts:75-90`) | closed |
| T-101-08 | Tampering | `SinkCodec.ts` decode structs | medium | mitigate | `SinkCodec.ts:157,165` `Schema.Literals(WIRE_VERSIONS)`; `checkVersion` `:465-472` inside `untrustedDecoder` `:510`; `SinkWire.ts:52,63`; `SinkCodec.test.ts:2115-2132`, `:1851-1935` | closed |
| T-101-09 | Denial of service | retained v2 audit rows | medium | mitigate | `SinkWire.ts:63` reads `[2, 3]`; `SinkCodec.test.ts:1974-1990` decodes all 8 v2 fixtures with no mark and re-encodes as v3 | closed |
| T-101-10 | Information disclosure | `HydrationEngine.ts` disclosure | medium | mitigate | diff touches only `PAYLOAD_VERSION` (`:127`) and comments; `HydrationEngine.test.ts:406-413` (withheld: no mark in the payload text) | closed |
| T-101-11 | Tampering | hydration `checkVersion` | low | mitigate | `HydrationEngine.ts:206-209` reads 3 only; `HydrationEngine.test.ts:415-434` | closed |
| T-101-12 | Tampering | `decisionDisagreement` (`Decision.ts`) | medium | mitigate | `Decision.ts:275-277`; `DecisionAgreement.test.ts:60-62`; both adapters (`DecisionWire.ts:130`, `HydrationEngine.ts:533`) | closed |
| T-101-13 | Information disclosure | `AccessDeniedPublic` body | medium | mitigate | `QadiHttpError.test.ts:497-504` (no `trace`, body keys exactly `_tag, policyTag, reason, subjectId`); `packages/http/src` untouched | closed |
| T-101-14 | Repudiation | `renderExplanation` and the inspector | low | mitigate | `Explanation.ts:742-753`; `Inspect.ts:128-129`; `PolicyTree.tsx:82-85`; `Inspect.test.ts:668-675` (reason text swapped, flag follows the mark); `Explanation.test.ts:415-420` | closed |
| T-101-15 | Elevation of privilege | `formulaFor` and the `Judged` pass (`Predicate.ts`) | high | mitigate | `Predicate.ts:135-151`, `:617-660`, `:726-729`, `:763`; `UndeterminedDeny.test.ts:191-245`, `:356`; agreement properties `Predicate.test.ts:1045,1629,1674`, cells `:2150-2460`; engine differential in both `EngineAgreement.test.ts` files (PGlite, `node:sqlite`, Prisma) | closed |
| T-101-16 | Denial of service | translation port calls | low | mitigate | `Predicate.ts:768` stops where the walk stops; `Predicate.test.ts:2209-2222` (history calls deep-equal under every combining) | closed |
| T-101-17 | Repudiation | wire and payload version statements | low | mitigate | `25-inspection.md` `readonly [2, 3]`; `19-hydration.md:966` "only version 3 is read"; no `only-version-2-is-read` left; `spec:verify:strict` 21/21 | closed |
| T-101-18 | Repudiation | INV-QD-446, INV-QD-024, traceability | medium | mitigate | `invariants.md:5094` (INV-QD-446 with its enforcing tests), `:934` (INV-QD-024, `Simplify.test.ts:576`); `traceability.md:214,360` | closed |
| T-101-19 | Elevation of privilege | packed `@qadi/core` | high | mitigate | `scripts/check-package-install.mjs:1033-1057` (member table refused with the mark, wire 3 / reads `[2, 3]`, `UndeterminedChanged`, promise `check` → `false`, `inspect(...).undetermined`); `expect` throws `:688-692`; `spec:package` exit 0 | closed |
| T-101-20 | Repudiation | upgrade guide and rule-tables page | low | mitigate | `rule-tables.md` adds 14 lines, removes none; `upgrading.md` removes 3 lines, none about `locked`/`ValueAbsent`; new examples are compiled fences (`spec:website-examples`) | closed |
| T-101-21 | Repudiation | mutation and bench records | medium | mitigate | identical invocations (`101-mutation.mjs:1-12`); `compare` exit 0 at close, every file at or above base (Decision 97.21 vs 96.77); bench patch SHA-256 `5cf014b4…` matches and was committed (3669f831) before the run | closed |
| T-101-22 | Elevation of privilege | the merge gate | medium | mitigate | `pnpm check:pr` and gate 14 exit 0 on 41ddfaea (code-equivalent to HEAD); `PortAccess.ts` absent from the phase diff; no forbidden construct added in src | closed |
| T-101-SC | Tampering | package installs | high | accept | see Accepted Risks Log AR-101-01 | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-101-01 | T-101-SC | No package was installed or added: `git diff --name-only 9a3743ce HEAD` lists no `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml`; the gate-14 change adds probes only and still installs only the workspace's own packed tarballs. | Phase 101 plans (every plan's threat model) | 2026-11-27 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 23 | 23 | 0 | gsd-security-auditor (ASVS L1, block_on high) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-27

Informational (no threat open):
- `not(rules([denyWhen(U), permitWhen(P)]))` newly allows while `U` has no answer (review WR-01). It is a recorded scope decision (D-23, ADR-QD-020), disclosed in ADR-QD-214 Consequences, the core changeset and the upgrade guide, and pinned through `evaluate` and `toPredicate`; it was decided autonomously and surfaced to the owner.
- A composite matcher (`fieldMatch`, `someMatch`, `everyMatch`, `size`) still reads an inner absent reference as "does not hold" (review WR-02). It predates this phase, is recorded out of scope (D-08-b) and pinned at `UndeterminedDeny.test.ts:296`; no later v1.13 phase tracks its fix.
- Two mutants survive at `Walk.ts:902`. One leaves the "no mark under `DenyOverrides`" clause of ADR-QD-214 (d) unpinned; it errs toward refusing more, not a fail-open. The other looks equivalent.
- A version-2 record carrying the mark is accepted as written (`SinkCodec.ts:148-153`); documented, and no released writer produced one.
