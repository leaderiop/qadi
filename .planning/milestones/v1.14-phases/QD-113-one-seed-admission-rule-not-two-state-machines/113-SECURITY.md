---
phase: "113"
slug: "one-seed-admission-rule-not-two-state-machines"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 113: Security

> The per-phase security contract: the threat register, the accepted risks, and the audit trail.
>
> The register is the union of the six plans' `<threat_model>` blocks, written at plan time. No SUMMARY raised a threat flag.
>
> The workflow's short-circuit applies, because:
> - the phase runs at ASVS level 1;
> - every threat is closed;
> - the register was written at plan time.
>
> The probe took Branch N. The Branch R threats (T-113-03 to T-113-09) guard components this phase never created, so they are closed as not applicable. Each such row says why.
>
> Each row was checked against the tree at `fa3dd7dc`, phase base `92e75ba0`.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase base → verdict | the verdict trusts the reference model and the harness, both fixed before the decisive run | `SeedRecordAgreement.test.ts`, `113-PROBE.md` |
| verdict → plans | each later plan acts only on `113-PROBE.md`'s machine-read `branch` | the gate one-liners in plans 02–05 |
| spec → code | the spec is normative, so a record must quote the probe's evidence, not a reading | ADR-QD-226, ADR-QD-217 rev 1.8, BEH-QD-845, INV-QD-022 |
| branch → remote | nothing leaves the machine | no push, merge, tag, publish or release |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-113-01 | Tampering | the reference model and the verdict lists | high | mitigate | The model is D-09's rule, unchanged after the run. The lists are literals from the first run. The model-spend scratch fails the verdict test with 20 entries (`113-RED-EVIDENCE.md`). The one first-run harness correction changed which reads are replayed, not the model; P-13 and P-20 disagree before and after it, so the verdict does not depend on it (ADR-QD-226). | closed |
| T-113-02 | Information Disclosure | a seed served to another subject on the base | high | mitigate | 0 of 78 observations served a seed to a defined subject other than its own (`113-PROBE.md` line 22), so the D-11 stop did not fire and no literal records a leak. | closed |
| T-113-03 | Tampering | mutation and coverage base records | high | mitigate | Not applicable: plan 02 was not taken and no base record exists. No `src` file changed (`113-close.mjs` `package-diff-empty` ok). | closed |
| T-113-04 | Tampering | the pinned seed tests | high | mitigate | Not applicable as an audit: no existing test file changed. The only `packages/` change since the base is the new probe file. | closed |
| T-113-05 | Information Disclosure | `admitSeed`'s `Open` row | high | mitigate | Not applicable: `admitSeed` was never written. `packages/react/src` equals the base. | closed |
| T-113-06 | Tampering | mutation and coverage close records | high | mitigate | Not applicable: plan 03 was not taken. | closed |
| T-113-07 | Tampering | `stryker.react.mjs` | medium | mitigate | The file is byte-identical to the base (`113-close.mjs` `rules-unchanged` ok). | closed |
| T-113-08 | Repudiation | ADR-QD-226 (Branch R form) and the CCR row | medium | mitigate | Not applicable: plan 04 was not taken. The Branch N form is T-113-10. | closed |
| T-113-09 | Information Disclosure | changeset and BEH-QD-868 | low | mitigate | Not applicable: no changeset was added, and BEH-QD-868 is named unused in CCR-QD-506. | closed |
| T-113-10 | Repudiation | ADR-QD-226 (Branch N) | medium | mitigate | The ADR quotes the probe's `disagreeing` and `collisions` lines verbatim, names the rows by test title, and states the harness correction and the four corrected literals. `spec:verify:strict` gave 21/0 at both spec commits (plan 05). | closed |
| T-113-11 | Tampering | the phase's commits (paths, trailers, ids) | high | mitigate | `113-close.mjs` `paths`, `trailers` and `ids` report ok over `92e75ba0..HEAD`, and each was shown failing by the self-test (23 inputs). The four commits whose trailer the orchestrator corrected (fc0d1102, a18976c2, daa533f1, ad0138da) carry the single Opus 5.5 trailer, with content unchanged. | closed |
| T-113-12 | Elevation of Privilege | release and publish | high | mitigate | Nothing was pushed (`arch-wave-18` has no upstream), merged, tagged, published or versioned. `check:pr` ran locally. | closed |
| T-113-SC | Tampering | npm/pip/cargo installs | high | mitigate | No package was installed, and `git diff 92e75ba0..HEAD -- pnpm-lock.yaml` is empty. | closed |

*Status: open · closed · open below the high threshold (non-blocking)*
*Severity: critical > high > medium > low. Only open threats at or above `workflow.security_block_on` count toward `threats_open`.*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

None. Every applicable threat was mitigated, and every Branch R threat was closed because its component was never created.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 13 | 13 | 0 | orchestrator (secure-phase, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
