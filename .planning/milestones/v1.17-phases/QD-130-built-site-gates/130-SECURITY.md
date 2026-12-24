---
phase: "130"
slug: "built-site-gates"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-05"
---

# Phase 130 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| built site → gate | the gates read `apps/website/dist` HTML, which the site build produced from repo sources | static HTML, no secrets |
| repo sources → gate | facts (`package.json`s, catalog, vitest thresholds, `check`) and the DoD table are read as the truth the site is held to | repo text, no secrets |
| gate → merge decision | a gate's exit code decides whether `pnpm check` passes; a false pass is the threat that matters | pass/fail |

No network, no auth surface, no user input: every gate reads local files and writes nothing but stdout.

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-130-01 | Tampering | `checkLinks` passing on zero input | high | mitigate | `[empty-input]` and `[link-floor]` in `scripts/lib/website-links.mjs` (7 hits), planted cases in the 13-case self-check | closed |
| T-130-02 | Tampering | an allow-list hiding broken links | high | mitigate | the link gate has no allow-list (0 hits for "allow" in either file); the two real findings were fixed in source | closed |
| T-130-03 | Denial of service | regexes over large HTML | medium | mitigate | linear tag/attribute patterns, inert bodies blanked first; the 46-page scan runs in under a second | closed |
| T-130-04 | Spoofing | a self-check that stops refusing | high | mitigate | `runLinksSelfCheck` runs before every scan in `scripts/check-website-links.mjs`; the always-true-fragment proof showed it bites | closed |
| T-130-05 | Tampering | `belowFloorNotice` skipping on a satisfying runtime | high | mitigate | six planted boundary cases in `scripts/lib/website-runtime.mjs`, run by both gates; the inverted-comparison proof bit | closed |
| T-130-06 | Tampering | a floor read failing open | high | mitigate | `astroFloor` returns `{ problem }` on every known failure and the gates exit 1 on it | closed |
| T-130-07 | Repudiation | gate 26's messages drifting in the lift | low | mitigate | `--explain` output diffed empty against the pre-lift baseline (130-02-SUMMARY) | closed |
| T-130-08 | Tampering | the allow-list sheltering a claim | high | mitigate | exact whole-sentence equality (`allowList.has`), `[stale-allow]` for an unused entry, one-word-changed planted case | closed |
| T-130-09 | Tampering | patterns widened or pages exempted | high | mitigate | scope fixed by decision and asserted by control cases; review iterations 1-3 tightened anchoring with planted cases (53 cases), no exemption added | closed |
| T-130-10 | Spoofing | no or stale `dist/` | medium | mitigate | `[empty-input]` for a missing `dist/`, no page or no landing page; in `pnpm check` both gates run after `pnpm website` | closed |
| T-130-11 | Denial of service | regexes over large visible text | medium | mitigate | linear patterns, number-word alternation built once, inert bodies blanked | closed |
| T-130-12 | Tampering | the merge check changing tree, index or ref | high | mitigate | only `git fetch` and `git merge-tree --write-tree`; `git status --porcelain` identical before and after (130-04-SUMMARY) | closed |
| T-130-13 | Repudiation | a CCR id colliding with v1.16's | medium | mitigate | `node scripts/next-id.mjs CCR` reserved CCR-QD-540 (devtools holds 537) | closed |
| T-130-14 | Elevation of privilege | a second definition of done | high | mitigate | `.github` untouched in the phase diff; the gates reach CI only through `check` | closed |
| T-130-15 | Spoofing | the fast tier judging a stale `dist/` | medium | mitigate | both steps in `FAST_DROPS` (`scripts/run-check.mjs`) | closed |
| T-130-16 | Tampering | DoD table, README count or facts drifting from `check` | high | mitigate | `node scripts/check-dod-table.mjs`: 31 steps match, 229 references resolve; the claims gate holds the site's figure to `gateCount` | closed |
| T-130-SC | Tampering | dependency installs | high | accept | no dependency added: `package.json` gains only two `spec:` scripts and the `check` steps; `pnpm-lock.yaml` unchanged | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-130-01 | T-130-SC | No package is installed; the scanners are hand-written over Node built-ins, legal in `scripts/`. Nothing to vet. | planned disposition (130-01..04 PLAN), decided autonomously | 2026-12-05 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-05 | 17 | 17 | 0 | orchestrator, L1 grep evidence (short-circuit: register authored at plan time, ASVS 1) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-05
