---
phase: "110"
slug: "one-guarded-store-call-for-the-audit-sink"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 110 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> twelve plans' `<threat_model>` blocks (authored at plan time); `T-110-SC` repeats in every plan and is listed once.
> ASVS level 1 with every threat closed and the register authored at plan time, so the workflow's short-circuit
> applies: each row was checked at grep depth against the tree at `7890761c` (phase base `49e3c804`).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase base → close | the scorer and its base records are trusted by every later compare | mutation, coverage and surface records |
| base → refactor | the characterisation is the only evidence the moved sequence answers what the hand-written one did | `StoreCallOutcomes.characterisation.test.ts` expected tables |
| scratch → commit | a scratch variant left in the tree would ship a wrong deadline or bound | edited sources |
| the owner → the characterisation | only OA-1 and OA-2 may move a pinned expectation | the audit's allow list |
| audit store adapter → sink | a host's store may hang, fail, die or interrupt itself; the sink must settle within its deadline | store calls, typed failures |
| sink options → layer build | an invalid option must be refused when the layer is built | `deadline`, breaker options |
| breaker → its one caller | the caller must not read or forge the admission bookkeeping | the handed permit |
| contributor → merge gate | a later change could add a second breaker caller with its own bound | `packages/audit/src` |
| spec → code | the spec is normative; a stale entry misplaces the deadline | ADR-QD-223, INV-QD-052, BEH-QD-853..857 |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-110-01 | Repudiation | `110-mutation-base.json`, `110-coverage-base.json` | medium | mitigate | both records carry `phase_base`; dirty-tree refusal in the scorer; close used the recorded invocation (plan 11) | closed |
| T-110-02 | Repudiation | the `RENAMED` credit and the equivalent-mutant record | medium | mitigate | `RENAMED = { GuardedStoreCall.ts: [AuditDecisionSinkLive.ts] }` written before the move (`110-mutation.mjs:38`); `compare` and `fresh` exit 0; no equivalent record needed | closed |
| T-110-03 | Repudiation | `StoreCallOutcomes.characterisation.test.ts` | medium | mitigate | added green on the base in its own commit; the audit reports it "unchanged" at close | closed |
| T-110-04 | Tampering | the scratch sinks | high | mitigate | `git status --porcelain -- packages` empty at close; only three audit src files differ from the base, each a planned change | closed |
| T-110-05 | Repudiation | `CircuitBreakerTable.test.ts`, `CircuitBreaker.test.ts` | high | mitigate | the audit allows only the header, imports and readers (OA-1); exit 0 at close | closed |
| T-110-06 | Tampering | the generation reading | medium | accept | see Accepted Risks AR-110-01 | closed |
| T-110-07 | Denial of Service | `GuardedStoreCall.run` | high | mitigate | `Effect.timeoutOrElse` inside the attempt (`GuardedStoreCall.ts:83`), deadline checked before the breaker is built (`:74`); deadline rows green | closed |
| T-110-08 | Tampering | the deadline's placement | high | mitigate | stated once in `GuardedStoreCall.ts`; `[guarded-store-call]` refuses a second caller | closed |
| T-110-09 | Information Disclosure | the `TimeoutError` message | low | mitigate | message carries only the formatted deadline (`GuardedStoreCall.ts:89`) | closed |
| T-110-10 | Denial of Service | the commit's permit | high | mitigate | commit runs after `trail.run` answers; the permit-span row (ADR-QD-219) green | closed |
| T-110-11 | Tampering | the refusal order of the sink's options | medium | mitigate | trail instance built and checked first; `CircuitBreakerOptions.test.ts` unchanged (audit) and green | closed |
| T-110-12 | Repudiation | the 13 moved tests | high | mitigate | OA-2 quoted in ADR-QD-223; the audit allows only the moved tests to leave `AuditSinkDeadline.test.ts`; INV-QD-052's Enforcement names each moved title | closed |
| T-110-13 | Tampering | the probe bound | high | mitigate | probe-bound rows in the characterisation and `GuardedStoreCall.test.ts` green; type pin and gate (T-110-14/15) | closed |
| T-110-14 | Tampering | a second production caller of `makeCircuitBreaker` or `timeoutOrElse` | high | mitigate | `GUARDED_STORE_CALL_BUDGET` (`check-house-style.mjs:841`), both directions; house-style clean (682 files) | closed |
| T-110-15 | Tampering | a bound passed to the guarded call | medium | mitigate | `GuardedStoreCall.tst.ts` pin through `Params<…>` with its twin, counted in `NOT_CALLABLE_PIN_BUDGET` | closed |
| T-110-16 | Elevation of Privilege | `Admitted.probe`, `Admitted.generation` | medium | mitigate | `Admitted` carries only `attempt` (`CircuitBreaker.ts:129`, `:594`); `Admission` is module-private (`:138`); `CircuitBreaker.tst.ts` refuses the fields | closed |
| T-110-17 | Tampering | the probe release | high | mitigate | release reads the admission record; release rows green; frozen declarations byte-identical (plan 08) | closed |
| T-110-18 | Repudiation | the owner's approvals | medium | mitigate | ADR-QD-223 quotes OA-1 and OA-2 verbatim with 2026-12-01 | closed |
| T-110-19 | Repudiation | INV-QD-052's Enforcement and the moved rows | medium | mitigate | restated in place with dated "Amended in CCR-QD-503" blockquotes; `spec:verify:strict` 21/0 | closed |
| T-110-20 | Repudiation | the close records | medium | mitigate | close ran the base invocation alone; `compare`, `fresh`, `coverage compare` exit 0; surface equal (954) | closed |
| T-110-21 | Tampering | budgets, house rules, lockfile | medium | mitigate | budget comparison `budgets ok` (only the one pin row and the new budget differ); AGENTS.md loses no line; `pnpm-lock.yaml` byte-identical | closed |
| T-110-22 | Repudiation | commit trailers, staged paths, upstream | low | mitigate | every commit in the range has one trailer; no forbidden path; `arch-wave-18` has no upstream and is absent from the remote | closed |
| T-110-SC | Tampering | npm/pip/cargo installs | low | accept | see Accepted Risks AR-110-02 (`pnpm-lock.yaml` unchanged) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-110-01 | T-110-06 | the table adapter reads a cell's generation from the announcement count once the permit no longer carries it; `CircuitBreakerTransition.test.ts` still pins `State.generation` through `step` | owner (OA-1) and plan-time threat model (110-03) | 2026-12-01 |
| AR-110-02 | T-110-SC | no package installed or upgraded; `pnpm-lock.yaml` byte-identical to the phase base | plan-time threat model (all plans) | 2026-12-01 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 23 | 23 | 0 | orchestrator (secure-phase, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
