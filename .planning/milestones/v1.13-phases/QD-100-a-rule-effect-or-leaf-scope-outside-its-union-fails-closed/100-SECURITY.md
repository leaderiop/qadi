---
phase: "100"
slug: "a-rule-effect-or-leaf-scope-outside-its-union-fails-closed"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 100 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| In-process policy → evaluator | A `Policy` built in process (not through decode) reaches `evaluate`, `toPredicate` and `explain` without the decoder's `Schema.Literals` check, so a rule `effect` or a leaf `scope` can sit outside its closed union. | Authorization decision (high: a fail-open grants access) |
| Policy → row filter | `toPredicate` compiles the same policy into a SQL/Prisma-bound formula; a dropped Deny row widens the rows a caller sees. | Data visibility (high) |
| Policy → explanation / devtools | `explain` and the devtools aligned tree render the policy for a reviewer; a rendering that hides or throws on a value misleads review. | Review evidence (medium) |
| Packed `@qadi/core` → consumer | The published root must ship `effectiveEffect` for `@qadi/devtools` to resolve. | Package surface (low) |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-100-01 | Tampering | RED evidence (`ClosedUnionReaders.test.ts`, twin properties) | high | mitigate | `100-RED-EVIDENCE.md`; RED tests committed (fd55b125, 420ca507) before the first src change (5f0b9db4); twin properties assert ≥20 differing pairs (`Predicate.test.ts:1200`) | closed |
| T-100-02 | Repudiation | mutation base | medium | mitigate | `100-mutation.mjs:36-42,61-63` refuses a dirty tree and a wrong file set; base 2513a993 is the first commit after f97ff6ce | closed |
| T-100-03 | Elevation of privilege | `Walk.ts` `step` and deciding branch | high | mitigate | `Walk.ts:778`, `Walk.ts:834` read `effectiveEffect`; `ClosedUnionReaders.test.ts:97-138`; twin property `Predicate.test.ts:1214-1222` | closed |
| T-100-04 | Information disclosure | `Predicate.ts` `compileTree` `Rules` arm | high | mitigate | `Predicate.ts:496` is the only `RuleTable` row constructor and writes the evaluated effect; `ClosedUnionReaders.test.ts:151-182` | closed |
| T-100-05 | Repudiation | `Explanation.ts` `effectText` | medium | mitigate | `Explanation.ts:535-542` (total `verbatim`, `:485-489`); `ClosedUnionReaders.test.ts:184-197` | closed |
| T-100-06 | Spoofing | `foldAligned` → devtools `Inspect.ts`, `PolicyTree.tsx` | medium | mitigate | `Explanation.ts:293` aligned effect is `effectiveEffect(row.effect)`; Inspect.test.ts, VerdictTreatment.test.tsx | closed |
| T-100-07 | Elevation of privilege | `ScopedLeaf.ts` `isResourceScoped` → `PortAccess.ts` `readScoped` | high | mitigate | `ScopedLeaf.ts:46` (`!== "Any"`); `ClosedUnionReaders.test.ts:240-271`; scope twin `Predicate.test.ts:1224-1232` | closed |
| T-100-08 | Tampering | `PortAccess.ts` `isAnyActedLeaf` vs `isResourceScoped` | medium | mitigate | agreement table `ClosedUnionReaders.test.ts:276-290`; `PortAccess.ts` unedited (empty diff vs f97ff6ce) | closed |
| T-100-09 | Repudiation | `Explanation.ts` `scopeText` | medium | mitigate | `Explanation.ts:553-558`, used at `:408/:415/:431`; `ClosedUnionReaders.test.ts:261-271` | closed |
| T-100-10 | Elevation of privilege | `hasNotActed` with an out-of-union scope | low | accept | see Accepted Risks Log AR-100-01 | closed |
| T-100-11 | Tampering | `Remedies.ts` `requirementCases.Rules` | low | mitigate | `Remedies.ts:396` reads `effectiveEffect`; `Remedies.test.ts` over 13 values | closed |
| T-100-12 | Denial of service | packed `@qadi/core` root | low | mitigate | `scripts/check-package-install.mjs:142` (`RUNTIME_PROBES`), `:1013-1014` consumer calls; gate 14 green | closed |
| T-100-13 | Repudiation | ADR-QD-213, INV-QD-445, BEH-QD-111/092/141/319 | medium | mitigate | ADR-QD-213 + `index.yaml:649`; `invariants.md:5024`; `traceability.md:351,544,617`; `spec:verify:strict` 21/21 | closed |
| T-100-14 | Information disclosure | changeset text | low | mitigate | `.changeset/core-rule-effect-and-scope-fail-closed.md` states the Resource reading, the `hasNotActed` consequence and that decoded policies are unaffected | closed |
| T-100-15 | Tampering | mutation close | medium | mitigate | identical invocations; Stryker configs unchanged; `100-mutation.mjs compare` exits 0, no drop | closed |
| T-100-16 | Elevation of privilege | a later reader comparing a raw effect or scope | medium | mitigate | classified scan in `100-06-SUMMARY.md`; auditor re-scan of all `packages/*/src` found only normalised reads | closed |
| T-100-SC | Tampering | package installs | high | accept | see Accepted Risks Log AR-100-02 | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-100-01 | T-100-10 | An out-of-union `hasNotActed` scope is read as `"Resource"` and asks the narrower question ("not on this resource"), so it can allow where a subject-wide reading would deny. This follows from the owner's rule (a scope other than `"Any"` is Resource) and is recorded in ADR-QD-213 Consequences, BEH-QD-092 and the core changeset. Decoded policies cannot carry such a value (ADR-QD-006). | Owner rule (v1.13 milestone decision); recorded autonomously at the Phase 100 discuss | 2026-11-27 |
| AR-100-02 | T-100-SC | No package was installed in this phase: `git diff --name-only f97ff6ce..HEAD` lists no `package.json`, `pnpm-lock.yaml` or `pnpm-workspace.yaml`. | Phase 100 plans (every plan's threat model) | 2026-11-27 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 17 | 17 | 0 | gsd-security-auditor (ASVS L1, block_on high) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-27

Informational (no threat open): the comment near `PortAccess.ts:339` still describes the old scope rule; ADR-QD-213 (e) records it and defers the edit to milestone v1.12, which owns that file.

## Security Audit 2026-11-27

| Metric | Count |
|---|---|
| Threats found | 17 |
| Closed | 17 |
| Open | 0 |
