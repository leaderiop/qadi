---
phase: "97"
slug: "the-signature-answer-goes-into-the-one-verdict-row"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-28"
---

# Phase 97 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> eighteen plans' `<threat_model>` blocks (authored at plan time); `T-97-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase scripts → the commit history | the scorers, judges and their base records are trusted by every later compare | records, evidence lines, ledger rows |
| Stryker and vitest reports → the scorer | a report from another invocation, config or a dirty tree would record a false base | mutation and coverage JSON |
| scratch clones → the repository | variants and rehearsals run outside the tree; nothing from a clone may land | edited sources, red tests |
| a policy leaf's port answer → the verdict row | an acted `Unknown` or a refused signature row must never read as held or as "not held" | `ActedResult`, the signature list, `LeafOutcome` |
| `SignatureMatch.ts` → the port modules | the row module stays a type-only leaf, so the judgement and the walk share one row without a cycle | imports |
| `@qadi/core` → its consumers | a Breaking surface change ships with its changeset, guide entry, overview row and packed probe | exports, changeset and guide text |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Plans | Status | Evidence |
|-----------|----------|-----------|----------|-------------|-------|--------|----------|
| T-97-01 | Repudiation | `97-mutation-base.json` | low | mitigate | 01 | closed | `97-mutation.mjs landed base` in `close` |
| T-97-02 | Tampering | a mutation or coverage run that measures nothing | medium | mitigate | 01 | closed | `97-mutation.mjs --self-test` (188) plants; `landed close`, `landed coverage-close` in `close` |
| T-97-SC | Tampering | npm/pip/cargo installs | high | mitigate | 01–18 | closed | `git diff --stat cdb174c9..HEAD -- pnpm-lock.yaml package.json 'packages/*/package.json'` is empty; `unchanged` in `close` |
| T-97-03 | Tampering | `97-coverage-base.json`, `97-surface-base.json` | medium | mitigate | 02 | closed | `landed coverage-base`, `landed surface-base` in `close` |
| T-97-04 | Tampering | a phase script that stages, commits or edits a tracked file | medium | mitigate | 03 | closed | self-test plant (1149); `stray` in `close` (62 commits, each explained); the judge correction went through its own row `776474cb` |
| T-97-05 | Information Disclosure | an id, a phase number or a forbidden construct in an added line of `packages/*` | medium | mitigate | 03 | closed | `scan-ids`, `scan-forbidden` in `close` |
| T-97-06 | Tampering | the characterisation rows and the ledger | high | mitigate | 04 | closed | `base-pins-held`, `rows --close`, `net-held` in `close`; review findings touching `LeafRowAgreement.test.ts` skipped for this reason (disposition) |
| T-97-07 | Repudiation | a judge that has never been seen failing | medium | mitigate | 05 | closed | `evidence --plan 05`, `variant` in `close` |
| T-97-08 | Repudiation | a record that names its decider in the section but not in its own field | medium | mitigate | 06 | closed | `records --close` (decider-field plant seen failing, plan 06) |
| T-97-09 | Elevation of Privilege | an undocumented Breaking consumer break | high | mitigate | 06 | closed | `changesets`, `barrel` (exactly 9 surface differences, gate 13 946, gate 14 packed probe), `quotes` in `close` |
| T-97-10 | Repudiation | an earlier phase's pinned claim falsified unnoticed | medium | mitigate | 07 | closed | `97-earlier-checks.mjs` 121 runs, all match their rows |
| T-97-11 | Repudiation | a computed row that never moves, or moves unkeyed | low | mitigate | 08 | closed | `evidence --plan 08` (fixed-row, unkeyed, paraphrased-subject variants seen failing) |
| T-97-12 | Elevation of Privilege | an acted `Unknown` or a refused row read as "not held", granting under `hasNotActed` or a negated signature | high | mitigate | 09 | closed | `LeafRowAgreement.test.ts` acted and signature tables; `evidence --plan 10` (`acted-unknown-arm`, `acted-polarity`) |
| T-97-13 | Tampering | a base row set that can never fail | high | mitigate | 10 | closed | `evidence --plan 10`: nine one-token variants seen failing; `variant` refuses an exit 0 |
| T-97-14 | Tampering | `SignatureMatch.ts` stops being a leaf without a cycle, or the rule refuses nothing | medium | mitigate | 11 | closed | `[signature-row-leaf]` with its self-test, whole-file reading and syntax-tree scan `[signature-row-leaf-scan]` (`38682429`, `429ec612`, `9e7b607c`); `rule` in `close`; `node scripts/check-house-style.mjs` in `pnpm check:pr` |
| T-97-15 | Elevation of Privilege | an acted `Unknown` or a refused signature row read as held or "none on file" after the move | high | mitigate | 12 | closed | `isHeld` is `outcome === "Held"` over the closed `LeafOutcome` (`LeafNeeds.ts:295`); `Remedies.ts` reads held only through it (verifier); `RemedyActedConformance`/`RemedySignatureConformance` green |
| T-97-16 | Tampering | `SignatureMatch.ts` gains an import of a port module or of `LeafNeeds.ts` | medium | mitigate | 12 | closed | the leaf imports only `import type` from `Policy.ts` and `Signature.ts`; `shape`, `rule`, `circular` (6 code commits, 244 files, no cycle) in `close` |
| T-97-17 | Repudiation | the surface changes by a name the overview, barrel and probe disagree on | medium | mitigate | 12 | closed | `barrel` in `close` (corrected `776474cb` to allow exactly D-09's type line); api-surface 946 in `pnpm check:pr` |
| T-97-18 | Information Disclosure | the moved row puts `onFile` on the span | low | mitigate | 12 | closed | the span's `disclose` unchanged; the agreement file reads span keys through the port's `attributes` |
| T-97-19 | Elevation of Privilege | a shared row wrong while the walk and the judgement still agree | high | mitigate | 13 | closed | `evidence --plan 13`: ten row variants (incl. `is-held-unknown`, `acted-polarity-swap`) seen failing |
| T-97-20 | Repudiation | a released type removed with no Breaking note, or a note naming a name not added | medium | mitigate | 14 | closed | `changesets` in `close` |
| T-97-21 | Repudiation | a spec sentence naming a removed type or an old location | medium | mitigate | 15 | closed | `quotes`, `records --close` in `close`; dated notes on ADR-QD-020/058/094/167/189 and INV-QD-353 |
| T-97-22 | Tampering | an id outside the reserved list, or a placeholder id | low | mitigate | 15 | closed | `records`, `scan-ids` in `close`; `next-id.mjs` never run |
| T-97-23 | Repudiation | a guide section naming exports the barrel lacks, or an example that does not compile | low | mitigate | 16 | closed | `pnpm spec:website-examples` in `pnpm check:pr`; `quotes` in `close` |
| T-97-24 | Repudiation | a row left unprotected by the move, or a survivor waved through | medium | mitigate | 17 | closed | `97-mutation.mjs compare`, `landed close`; kill tests `c5ab470e`; two named `EQUIVALENT`s; re-taken equal in `97-REVIEW-MEASURES.md` |
| T-97-25 | Repudiation | the phase declared done while a gate or an earlier phase's claim is red | medium | mitigate | 18 | closed | `pnpm check:pr` exit 0 at HEAD; `close` 59 checks; earlier-checks 121 runs; verification passed 5/5 (`dbfc660c`) |

*Status: open · closed*

---

## Accepted Risks Log

No accepted risks: every threat's disposition is `mitigate`, and each mitigation is present and was run green at HEAD.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-28 | 26 | 26 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD dbfc660c |

Evidence run: `pnpm check:pr < /dev/null` (exit 0; 7074 + 568 + 43 tests, api-surface 946), `97-check.mjs close` (59 checks on
one HEAD, exit 0), `97-earlier-checks.mjs` (121 runs), `97-check.mjs stray` (62 commits, each explained), `git diff --stat
cdb174c9..HEAD -- pnpm-lock.yaml package.json 'packages/*/package.json'` (empty), `git rev-parse @{u}` (no upstream), `git tag
--contains cdb174c9` (none), `git branch --list arch-wave-16` (kept), and no owner path (`README.md`, `.agents/`, `.codex/`,
`.planning/config.json`, `.planning/state.json`, `assets/`, `*.iter*.md`, `.planning/milestones/`) in `git diff --name-only
cdb174c9..HEAD`. Every SUMMARY's `## Threat Flags` reads "None".

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-28
