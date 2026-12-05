---
phase: "129"
slug: "facts-foundation-and-truth-corrections"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-05"
---

# Phase 129 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.
> Register authored at plan time (one `<threat_model>` per plan); verified at ASVS L1 depth (grep + gate runs).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| repo source → build | `readFacts` reads `package.json`, `pnpm-workspace.yaml`, each package's `package.json`/`CHANGELOG.md` at build time | public repo metadata; no secrets |
| build → browser bundle | facts enter only through Astro frontmatter, rendered to static HTML | must not carry `node:fs` code or workspace paths into `dist/_astro` |
| site copy → visitor | claims a visitor reads (versions, package availability, guarantees) | correctness of public claims (spoofing / repudiation) |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-129-01 | Tampering | lifted readers | medium | mitigate | each gate prints its pre-lift line (`check-dod-table`: 29 steps / 222 refs; `check-api-surface`: 1029 exports) | closed |
| T-129-02 | Repudiation | duplicate reader copies | low | mitigate | `expand`, `readFixedGroup`, `surfaceOf` each defined once (`scripts/lib/merge-gate.mjs:32`, `fixed-group.mjs:27`, `public-surface.mjs:225`) | closed |
| T-129-03 | Tampering | `readFacts` defaulting on a missing source | high | mitigate | every missing/empty/disagreeing source throws naming its file; `website-facts: self-check passed (9 cases)` on every run | closed |
| T-129-04 | Spoofing | "on npm" from a live registry | medium | mitigate | `released` read from `CHANGELOG.md` only; the module's one registry/URL match is a doc comment (line 9) | closed |
| T-129-05 | Information disclosure | `node:fs`/paths in a browser bundle | medium | mitigate | imported only by `scripts/` and `index.astro` frontmatter; `apps/website/dist/_astro` holds 0 files matching `readFacts\|pnpm-workspace` | closed |
| T-129-06 | Repudiation | DoD row 27 over-claiming | medium | mitigate | row 27 names the four targets and not `index.astro`; `check-dod-table` passes | closed |
| T-129-07 | Tampering | weakened publish-status check | medium | mitigate | `STALE_PHRASES` intact (4 references); gate prints `10 package(s) and 4 document(s) agree on version (0.12.0)` | closed |
| T-129-08 | Information disclosure | reader reaching `dist/_astro` | medium | mitigate | same dist scan as T-129-05: 0 files | closed |
| T-129-09 | Spoofing | effect-ui shown as installable | medium | mitigate | built homepage renders "@qadi/effect-ui is not yet on npm." and the pill from `released` | closed |
| T-129-10 | Tampering | page rendering a default for a missing fact | high | mitigate | no try/catch around `readFacts` in `index.astro` (the only match is the comment stating so); card-set check throws both ways | closed |
| T-129-11 | Repudiation | "no audit entry is ever lost" copy | high | mitigate | built compliance page has 0 matches for "silently lost"; card states BEH-QD-251/252 behaviour and names the metric | closed |
| T-129-12 | Tampering | hand-typed mutation score | medium | mitigate | `compliance.astro` imports `stryker.audit.mjs` and renders `thresholds.break` with a build-time type guard | closed |
| T-129-13 | Spoofing | compiled twin differing from rendered sample | medium | mitigate | code-point comparison; `landing-samples: self-check passed (9 cases)`, `2 sample(s) match` | closed |
| T-129-14 | Repudiation | mirror silently skipped | medium | mitigate | missing mirror/region fails; `website-doc-examples: 106 block(s) compile` | closed |
| T-129-15 | Spoofing | landing API name no package exports | medium | mitigate | `landing-names: self-check passed (9 cases)`, `36 name(s) checked, 2 arch scenario(s) agree` | closed |
| T-129-16 | Repudiation | DoD row 25 mis-stating the step | low | mitigate | `check-dod-table` and `spec-revise --check` pass at Revision 1.30 | closed |
| T-129-SC | Tampering | dependency installs (supply chain) | high | accept | no package installed: 0 changes to any `package.json` or `pnpm-lock.yaml` since the phase base (`51e8a981`) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-129-01 | T-129-SC | The phase installs no dependency; `node:fs`/`node:path`/`node:os` are Node built-ins, legal in `scripts/` (the `no-node-builtin-import` rule covers `packages/*/src` only). Accepted in every plan's threat model. | plan-time threat model (decided autonomously under /gsd-autonomous) | 2026-12-05 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-05 | 17 | 17 | 0 | orchestrator (secure-phase, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-05
