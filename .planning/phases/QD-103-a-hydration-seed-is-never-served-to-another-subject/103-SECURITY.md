---
phase: "103"
slug: "a-hydration-seed-is-never-served-to-another-subject"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-28"
---

# Phase 103 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time in the nine plans' `<threat_model>` blocks. ASVS level 1, so verification is grep-depth against the implementation and the plan summaries. No summary raised a threat flag.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| server payload → browser registry | a hydration seed is a decision the server made for one subject id, embedded in a page and read by the client's atom registry | a `SeededAllow`/`SeededDeny` with its `subjectId` |
| subject atom → reading atom | the registry's current subject decides whether the seed may still be shown | the subject id, or `undefined` after sign-out |
| spec/docs → adopter | ADR-QD-217, the behaviours, the website and the changeset tell a host when a seed is spent | advice a host relies on |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-103-06 | Elevation of Privilege | `read` in `SeededQuestion.ts` | high | mitigate | `stepSeed` spends the seed when the subject id differs from `seededFor` (`SeedStanding.ts` `open`); RED rows (a), (c), (d), (e) and provider rows (i), (ii) green after the fix | CLOSED |
| T-103-07 | Elevation of Privilege | `read` after sign-out | high | mitigate | a `Held` standing seeing `undefined` steps to `Spent`; RED row (b) green, including after a real turn | CLOSED |
| T-103-14 | Elevation of Privilege | release and merge | high | mitigate | branch has no upstream (never pushed); no publish, no version; named-path staging | CLOSED |
| T-103-17 | Elevation of Privilege | `SeedStanding.ts` under test | high | mitigate | floor record: 29 killed, 0 survived, 0 uncovered (`103-mutation-floor.json`) | CLOSED |
| T-103-01 | Repudiation | mutation base record | medium | mitigate | base committed alone before any change; `103-mutation.mjs compare` exit 0 | CLOSED |
| T-103-03 | Repudiation | RED describes | medium | mitigate | `103-RED-EVIDENCE.md`; both `test(103-02)` commits precede `fix(103-04)` | CLOSED |
| T-103-04 | Tampering | `103-red-window.mjs` | medium | mitigate | self-test passes; window closes on `103-04-SUMMARY.md`; re-run clean 2026-11-28 | CLOSED |
| T-103-05 | Repudiation | ADR and CCR row | medium | mitigate | committed before any source edit; owner approval recorded verbatim; `spec:verify:strict` | CLOSED |
| T-103-08 | Repudiation | `Rechecked` event and count | medium | mitigate | subject checked before the answer in `stepSeed`; RED row (f) green | CLOSED |
| T-103-11 | Tampering | `SeedStanding.ts` | medium | mitigate | `SeedStanding.test.ts`: 30 rows from the table, a case row, a once-spent property; file in `stryker.react.mjs` | CLOSED |
| T-103-12 | Repudiation | INV-QD-022, BEH-QD-845, traceability | medium | mitigate | restated and traced; spec gates pass; no link names an old anchor | CLOSED |
| T-103-13 | Tampering | house rules, budgets, expectations | medium | mitigate | plan 09 scans; budget files, lockfile and surface `--stat` empty; only the approved expectation moved | CLOSED |
| T-103-16 | Repudiation | mutation record | medium | mitigate | close used the header's invocation; 93.55 ≥ 91.94 base; base committed once | CLOSED |
| T-103-09 | Elevation of Privilege | the one render after a `subject` prop change | medium | accept | see AR-103-01 | CLOSED |
| T-103-02 | Repudiation | base suite run | low | mitigate | seven suites' counts recorded with `phase_base` (119 tests) | CLOSED |
| T-103-15 | Repudiation | changeset and website | low | mitigate | changeset names every observable change; nothing versioned | CLOSED |
| T-103-10 | Elevation of Privilege | a same-id subject whose grants changed | low | accept | see AR-103-02 | CLOSED |
| T-103-SC | Tampering | package installs | low | mitigate | `pnpm-lock.yaml` unchanged from phase base to HEAD | CLOSED |
| T-103-22 | Elevation of Privilege | an unseen X→Y→X or X→signed out→X | high | mitigate | `SubjectAtom.ts` folds every write and build into a per-registry `WeakMap` record; `read` spends through `stepSeedIn`; gap red rows (6 registry, 3 provider) green after the fix | CLOSED |
| T-103-23 | Elevation of Privilege | a recycle after an unseen change | high | mitigate | the record is keyed by the registry outside its nodes, so `reset` keeps it; recycle and StrictMode provider rows green | CLOSED |
| T-103-19 | Repudiation | ADR-QD-217's narrowed 1.2 note | high | mitigate | Rev 1.3 note restores the literal rule with the owner's words; 1.2 kept as history; `spec:verify:strict` passes | CLOSED |
| T-103-21 | Tampering | existing expectations (red rows) | high | mitigate | the red-row commit removes exactly the two titles and the one approved assertion (checked by the orchestrator) | CLOSED |
| T-103-27 | Tampering | existing expectations (fix) | high | mitigate | full react suite green with no window open; the owner checkpoint was not triggered; only helper and comment lines moved | CLOSED |
| T-103-28 | Tampering | gap mutants | high | mitigate | floor gap: `SeedStanding.ts` 61 killed, `SubjectAtom.ts` 13 killed, 0 survived, 0 uncovered; `QadiAtoms.ts` 100 (base 89.47); `SeededQuestion.ts` 93.55 (tie); gap-line check open 0 in both scored files | CLOSED |
| T-103-31 | Elevation of Privilege | release and merge | high | mitigate | `git branch -r --contains HEAD` empty; nothing published or versioned; named-path staging | CLOSED |
| T-103-18 | Tampering | `103-mutation.mjs` gap records | medium | mitigate | gap commands refuse a dirty tree or a foreign file; the phase's own `compare` still exits 0 | CLOSED |
| T-103-20 | Repudiation | the gap's red rows | medium | mitigate | `103-RED-EVIDENCE.md` "## Gap" holds the failing text; windows `unseen` (6) and `unseenProvider` (3) opened and closed | CLOSED |
| T-103-24 | Elevation of Privilege | a host `registry.refresh(atoms.subject)` | medium | mitigate | the atom's build returns its own last value (`get.self`); refresh red row and RO16 green | CLOSED |
| T-103-29 | Repudiation | behaviours, invariants, trace, changeset, website | medium | mitigate | literal rule restored; narrowed sentences gone outside history; spec and website gates pass | CLOSED |
| T-103-30 | Tampering | house rules, budgets | medium | mitigate | `103-GAP-CLOSE.md` scans; budget files, lockfile, barrel and overview unchanged from the gap base | CLOSED |
| T-103-25 | Elevation of Privilege | an initial subject never read or written before a `reset` | low | accept | see AR-103-03 | CLOSED |
| T-103-26 | Denial of Service | the record's size | low | accept | see AR-103-04 | CLOSED |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-103-01 | T-103-09 | In the one render where a provider's `subject` prop has changed but the registry still holds the old subject, a not-yet-spent seed can show. Out of scope here and taken up by the next phase (children see `Rechecking` while a subject change is pending); stated in ADR-QD-217. | plan-time register | 2026-11-28 |
| AR-103-02 | T-103-10 | A subject with the same id whose grants changed keeps the seed until its own first answer (BEH-QD-151's first-paint cover); the payload withholds what a narrower rule would need. Stated in ADR-QD-217. | plan-time register | 2026-11-28 |
| AR-103-03 | T-103-25 | effect applies `initialValues` without the atom's write and offers no construction or reset hook, so a subject a hand-built registry was built with, never read or written before a `reset`, is not recorded. No provider takes this path (every provider commit writes the subject). Stated in ADR-QD-217 and BEH-QD-845. | plan-time register (gap) | 2026-11-28 |
| AR-103-04 | T-103-26 | One three-shaped value per registry per atom set, in a `WeakMap` collected with the registry. | plan-time register (gap) | 2026-11-28 |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-28 | 18 | 18 | 0 | orchestrator (ASVS L1, grep-depth, short-circuit) |
| 2026-11-28 | 32 | 32 | 0 | orchestrator, gap closure (ASVS L1, grep-depth; T-103-18..31) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-28
