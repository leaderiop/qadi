---
phase: "114"
slug: "the-resource-scoped-read-gathered-into-scopedleaf"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 114: Security

> The per-phase security contract: the threat register, the accepted risks, and the audit trail.
>
> The register is plan 01's `<threat_model>` block, written at plan time. The SUMMARY raised no threat flag.
>
> The workflow's short-circuit applies, because:
> - the phase runs at ASVS level 1;
> - every threat is closed;
> - the register was written at plan time.
>
> The phase is a recorded rejection and changes no code. Its only outputs are spec records and phase files.
>
> Each row was checked by the orchestrator against the tree at `9aaea07d`, phase base `fb978bbf`.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| spec → reviewers | a recorded rejection is argued from evidence re-read at the base, not from a reading | `114-EVIDENCE.md`, ADR-QD-227 |
| local commits → anything shared | the phase ends on a local branch | no push, merge, tag, publish or release |
| owner rules → commits | the rules are checked over every commit of the phase, not trusted | `114-CLOSE.md`, the orchestrator's spot check |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-114-01 | Repudiation | ADR-QD-227's evidence | medium | mitigate | `114-EVIDENCE.md` carries `phase_base: fb978bbf…` and `stop: no`, and quotes every ledger grep at that base. ADR-QD-227 names the base commit twice and takes its file:line from the evidence, including the corrections (the fourth `isResourceScoped` reader in `Explanation.ts`; four value importers of `ScopedLeaf.ts`, `RelationshipResolver.ts` not one). | closed |
| T-114-02 | Tampering | ADR-QD-203, ADR-QD-211, ADR-QD-189 decision text | medium | mitigate | Their diff against the base is 19 insertions and 6 deletions. Every changed line is a Revision cell, a Change History row or a blockquote note line; filtering those out of `git diff fb978bbf -- <the three ADRs>` leaves nothing. | closed |
| T-114-03 | Tampering | the phase's commits (paths, trailers, ids) | high | mitigate | Over `fb978bbf..HEAD`: 6 commits, 6 Opus 5.5 trailers and 6 co-author lines in all; no forbidden path; no `packages/` file changed; no id in a package diff. The reservation file reads `{CCR 507, ADR 227, BEH 877, INV 462}` at the base and at the close (`114-CLOSE.md`). | closed |
| T-114-04 | Elevation of Privilege | release and publish | high | mitigate | `arch-wave-18` has no upstream, no tag contains HEAD, and nothing was merged, published or versioned. `check:pr` ran locally (exit 0). | closed |
| T-114-SC | Tampering | npm/pip/cargo installs | high | mitigate | No package was installed. `git diff --name-only fb978bbf -- pnpm-lock.yaml` prints nothing. | closed |

*Status: open · closed · open below the high threshold (non-blocking)*
*Severity: critical > high > medium > low. Only open threats at or above `workflow.security_block_on` count toward `threats_open`.*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

None. Every threat was mitigated.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 5 | 5 | 0 | orchestrator (secure-phase, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
