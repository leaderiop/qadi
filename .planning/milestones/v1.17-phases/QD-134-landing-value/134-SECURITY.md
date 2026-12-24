---
phase: "134"
slug: "landing-value"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-07"
---

# Phase 134 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was authored at plan
> time (the `<threat_model>` blocks of 134-01..11-PLAN.md, T-134-01..T-134-30, plus the supply-chain row T-134-SC).
> The gsd-security-auditor verified each mitigation against the code, the built `dist/` and the gates on 2026-12-07
> (ASVS L1 with a boundary check on the high rows, block on `high`), after the code review converged clean and its
> Info pass.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| site copy → reader | every claim on the landing, `/features/`, `/models/`, `/packages/`, `/compare/` and `/compliance/` is checked by a claims family (facts, counts, names, banned phrases) before it ships | product claims (public) |
| primary sources → `/compare/` | each competitor cell carries a value, a footnote, a source URL, the date read and quoted evidence; a cell without a source is not published | third-party facts |
| eCFR → Part 11 table | 21 CFR Part 11 read from the eCFR API (up to date as of 2026-12-03); the gate holds its own control list and the verb, glyph, colour and disclosure rules; the owner approved the table | regulatory mapping (public) |
| build-time engine → landing | the "three surfaces" SQL is computed by the engine in Astro frontmatter; no Effect code reaches a non-playground browser chunk | compiled SQL text and params |
| page → visitor's browser | two animated regions only, each with a pause control, paused under reduced motion; text-node output only; no new HTML sink | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Status | Evidence |
|-----------|----------|-----------|----------|-------------|--------|----------|
| T-134-01 | Tampering | page-length ceilings | medium | mitigate | closed | `landing-budget.js` derives the ceilings from recorded figures (`ceilingOf`), pinned by `landing-budget.test.ts`; rebased once by the owner (AR-134-01) |
| T-134-02 | Repudiation | `[landing-budget]` rules | medium | mitigate | closed | 41 planted cases, one per rule family; the claims gate exits 1 on any miss |
| T-134-03 | Tampering | the mechanical split | medium | mitigate | closed | 134-02: `cmp` and `diff -rq` silent after each task, identical sha256 |
| T-134-04 | Tampering | component markup | low | mitigate | closed | no `<style>`, `<script>`, `set:html` or `innerHTML` in the 14 landing components |
| T-134-05 | Spoofing | code shown on the page | high | mitigate | closed | 109 blocks compile against the ten packed tarballs; 7 landing samples equal their rendered tokens; 49 names checked against root exports |
| T-134-06 | Info disclosure | engine on the landing | medium | mitigate | closed | engine imported only in `Surfaces.astro` frontmatter and the playground; `[effect-isolation]` 0 fingerprints outside the playground |
| T-134-07 | Tampering | the SQL surface | medium | mitigate | closed | rendered from `runSqlPromise`, throws unless `Compiled`; text and params separate; e2e equals Node |
| T-134-08 | Tampering | `#preset=` links | low | mitigate | closed | link gate accepts `#preset=` only on `/playground/` for a known id, with planted cases |
| T-134-09 | Repudiation | Promise callout | medium | mitigate | closed | peer range from facts, e2e compared with `readFacts` |
| T-134-10 | Info disclosure | server-only facts join | medium | mitigate | closed | no built chunk names `readFacts`, `website-facts` or `node:fs`; vitest guards `landing.js` imports |
| T-134-11 | Tampering | package cards | medium | mitigate | closed | `site-packages.js` throws on an unknown, repeated or missing card; counts from facts |
| T-134-12 | Tampering | index counts | medium | mitigate | closed | `[index-count]`, 22 planted cases, floor 5 (8 read) |
| T-134-13 | Spoofing | duplicate ids | low | mitigate | closed | build throws on duplicate slugs; distinct DAG id; e2e asserts unique ids |
| T-134-14 | Repudiation | `/compare/` cells | high | mitigate | closed | 56 cells sourced, 4 Qadi-loss rows; dropped rows listed; Cerbos cell corrected and re-read 2026-12-07 (CR-02) |
| T-134-15 | Tampering | new-tab links | low | mitigate | closed | no `target="_blank"`; e2e asserts `noopener` on any |
| T-134-16 | Spoofing | competitor literals read as Qadi facts | medium | mitigate | closed | claims families scan `/compare/`; competitor versions are bare numbers, no Node floors |
| T-134-17 | Repudiation | verdict colour on compare | low | mitigate | closed | e2e requires Parchment for every `.word` |
| T-134-18 | DoS (motion) | animated regions | medium | mitigate | closed | paused under reduced motion, one pause control per region, later reduced-motion change pauses (IN-06) |
| T-134-19 | Tampering | no-JS content | low | mitigate | closed | e2e reads the full trace and hero region from the server HTML |
| T-134-20 | Tampering | section ids and rail | low | mitigate | closed | `sectionById` throws; e2e and `[landing-budget]` compare sections and rail with `pageSections` |
| T-134-21 | DoS (motion) | stray infinite animation | medium | mitigate | closed | `[landing-budget]` judges HTML, linked CSS and reachable scripts: 0 `infinite`, 2 regions |
| T-134-22 | Repudiation | banned wording | medium | mitigate | closed | banned-word family scans every page outside `/docs/`, 63 planted cases |
| T-134-23 | Spoofing | broken calls to action | low | mitigate | closed | link gate: 3,545 links, 985 fragments; e2e checks the hero actions |
| T-134-24 | Tampering | `landing-budget.js` changed by plan 09 | medium | mitigate | closed | the one change is the owner's D-02b rebase (AR-134-01), recorded in CONTEXT, the 09 summary and the module header, pinned by vitest |
| T-134-25 | Repudiation | DoD drift | medium | mitigate | closed | rows 25, 26, 30, 31 amended under Rev 1.35 / CCR-QD-550; `check-dod-table.mjs` exit 0 |
| T-134-26 | DoS (contrast) | unreadable text | low | mitigate | closed | `site.spec.ts` and `contrast.ts` across the new pages; before/after figures in 134-10 |
| T-134-27 | Repudiation | false compliance claim on Part 11 | high | mitigate | closed | gate's own 17-control list; supports sentences lead with an allowed verb or are one of four owner-approved sentences; forbidden verbs, glyphs and Allow Green refused (colour-parsed); three disclosures; tampered copies of the built page all refused |
| T-134-28 | Tampering | regulation numbers | medium | mitigate | closed | gate holds the control list independently of `part11.js`; caption carries the eCFR URL and "up to date as of" date |
| T-134-29 | Spoofing | cited ids and exports | medium | mitigate | closed | every cited export is a package root export; all 11 cited ids are headings in `spec/` |
| T-134-30 | EoP | LAND-07 marked before approval | high | mitigate | closed | REQUIREMENTS.md still Pending; approval (2026-12-07) and re-approval of two citations recorded in 134-11-SUMMARY and STATE.md |
| T-134-SC | Tampering | supply chain | low | accept / mitigate | closed | no change to lockfile, workspace, manifests, `.changeset/` or `packages/` |

*Status: open · closed*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-134-01 | T-134-01, T-134-24 | The landing's page-length ceilings were rebased once upward (desktop 6,500 → 7,650 px, mobile 11,000 → 13,200 px); the 80% target was not met. The rule (figure plus 3%, rounded up to 50 px) is derived in `landing-budget.js` and pinned by a vitest; the ceilings are never raised again. Headroom is about 1.4% desktop and 2.0% mobile, so the height gate may fail under CI fallback fonts; Phase 135 owns the fonts. | owner (D-02b) | 2026-12-06 |
| AR-134-02 | T-134-27 | IN-10, skipped at review: in a Part 11 supports sentence a later coordinated clause is held only to the forbidden-verb list ("Records X, and protects Y." passes), and the lookahead after the leading verb refuses only are, is and of. It is the recorded `shortcut:` in `website-tables.mjs`, reachable only by editing the owner-approved table, and every such edit needs the owner's re-approval (as WR-10 did). Widening the forbidden list would change the owner-approved rule, so it is not done here. | orchestrator (decided autonomously under /gsd-autonomous) | 2026-12-07 |

No row depends on the inherited AR-132-01, AR-132-02 or AR-133-01 for its closure; the playground, its CSP and the bundle gate are unchanged by this phase.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-07 | 31 rows (30 ids + T-134-SC) | 31 | 0 | gsd-security-auditor (claims gate exit 0 with every family's self-check; links 51 pages / 3,545 links; doc examples 109 blocks against packed tarballs; DoD table; vitest 33; targeted Playwright 94 passed; tampered-page probes against `[part11-table]` all refused) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-07 (decided autonomously under /gsd-autonomous)
