---
phase: "115"
slug: "effect-4-2"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-03"
---

# Phase 115 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| npm registry → workspace | `pnpm update` fetches the four Effect packages and moved dependencies into `node_modules` and `pnpm-lock.yaml` | third-party code (supply chain) |
| committed lock → CI and every clone | `pnpm install --frozen-lockfile` installs exactly what the lock records, checked by integrity hash | third-party code |
| published `@qadi/*` manifests → consumers | consumer installs resolve `effect` from the `peer` ranges this repo publishes | version ranges |
| the merge gate → later phases | later phases build on 4.2.0 believing the gate held | gate verdict |
| a root-cause fix → the decision path | a gate fix could change evaluation, guards or sinks | authorization behaviour |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-115-01 | Tampering | tarballs fetched by `pnpm update` | medium | mitigate | sha512 `integrity` per tarball in `pnpm-lock.yaml`; CI installs `--frozen-lockfile` (`.github/workflows/check.yml`) | closed |
| T-115-02 | Elevation of privilege | a package name new to the lock | high | mitigate | lock package-name set diffed against `18d5b348`: no new name | closed |
| T-115-03 | Tampering | two effect versions side by side | medium | mitigate | 0 `effect@4.1.*`/`@effect/*@4.1.*` entries left in the lock | closed |
| T-115-04 | Denial of service | consumers of published packages | medium | mitigate | no `package.json` changed since `18d5b348`; `pnpm-workspace.yaml` diff is the `peerUi` block only | closed |
| T-115-05 | Information disclosure | the HMAC key in the `Mac` pin | low | accept | key `Jefe` is RFC 4231's public test vector | closed |
| T-115-06 | Tampering | thresholds, budgets, `check` steps, Playwright config | high | mitigate | no diff since `18d5b348` in `package.json`, vitest/Stryker configs, `scripts`, `.github`, the example's manifest | closed |
| T-115-07 | Elevation of privilege | `packages/*/src` | high | mitigate | `git diff --name-only 18d5b348 -- 'packages/*/src'` prints nothing; full gate green with no fix | closed |
| T-115-08 | Repudiation | the claim the gate is green | low | mitigate | `reports/115-check-pr.log` and `reports/115-check.log` record commit `03162400` first and `exit=0` last; quoted in 115-02-SUMMARY | closed |
| T-115-SC | Tampering | npm installs | high | mitigate | only existing first-party `effect` packages moved; no new package name (T-115-02) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-115-01 | T-115-05 | The HMAC key is RFC 4231 test case 2's published vector, not a secret | plan threat model (115-01) | 2026-12-02 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-03 | 9 | 9 | 0 | orchestrator (L1 grep depth; register authored at plan time) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-03
