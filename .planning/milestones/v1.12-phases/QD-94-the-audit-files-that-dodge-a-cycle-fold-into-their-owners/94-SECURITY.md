---
phase: "94"
slug: "the-audit-files-that-dodge-a-cycle-fold-into-their-owners"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-27"
---

# Phase 94 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> twenty-two plans' `<threat_model>` blocks (authored at plan time); `T-94-SC` repeats in every plan and is listed once.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| host store client → `@qadi/audit` readers | a store client returns rows as `any`; only a row the codec made may reach `archiveAuditTrail`, `verifySequenceIntegrity`, `planRetention`, `planPurge` or `admitRows` | audit rows (host-supplied objects) |
| `@qadi/audit` package root | the public surface a consumer can import; no package-private name may cross it | export names and signatures |
| phase tooling → repository | scratch clones, variants and probes run outside the tree; only evidence files and planned paths are committed | planning records |
| repository → registry/remote | no push, merge, tag, publish or version-packages run | none |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-94-SC | Tampering | npm/pip/cargo installs | high | mitigate | no install task, no package added; `pnpm-lock.yaml`, `package.json` and every `packages/*/package.json` unchanged since `22967ce9` (`git diff --stat` empty; `94-check.mjs close`: `unchanged`) | closed |
| T-94-01 | Repudiation | `94-mutation-base.json` | low | mitigate | names `phase_base` and its command, refused on a dirty tree; `landed base` | closed |
| T-94-02 | Tampering | a mutation or coverage run that measures nothing | medium | mitigate | `record base` refuses zero valid mutants; `coverage` refuses zero files; fold targets compared over `RENAMED` | closed |
| T-94-03 | Tampering | a check that passes by reading nothing | medium | mitigate | the script refuses below 31 table rows; `evidence` requires each token's block; self-test 596 | closed |
| T-94-04 | Tampering | a variant writing the tree, a madge record on a dirty tree | medium | mitigate | `variant` runs only inside the scratch root; `circular --record` refuses a dirty tree; `scratch-clean --check` | closed |
| T-94-05 | Repudiation | an evidence block failing for another reason | low | mitigate | each block names its clone sha, edit and command; the same mode passes on the tree | closed |
| T-94-06 | Repudiation | a pre-verdict copied instead of measured | low | mitigate | `94-FOLDS.md` names the clone's sha and date; `fold` judges the counts (246, 246, 245, 244) | closed |
| T-94-07 | Tampering | a ledger row widened to absorb a regression | medium | mitigate | rows measured at `phase_base`; moves are computed rows keyed on exact subjects; `94-earlier-checks.mjs` 82 runs match | closed |
| T-94-08 | Tampering | an earlier phase's file edited while copying | low | mitigate | copies only under the scratch root; nothing under `.planning/milestones` edited or staged | closed |
| T-94-09 | Tampering | a falsified prediction corrected by loosening a row | medium | mitigate | no prediction falsified (plan 21); reconcile commit `300f01b4` names its commits | closed |
| T-94-10 | Spoofing | a host-built row passed to the five readers | high | mitigate | fifteen foreign-row tests (`ForeignRows.test.ts`, `852d3e60`) seen failing before any fold; green at HEAD in `pnpm check:pr` | closed |
| T-94-11 | Tampering | an existing foreign-row test edited to make a fold pass | medium | mitigate | `foreign-held` holds the file from its commit to close (77 insertions, 0 deletions since base before review rows) | closed |
| T-94-12 | Tampering | a refusal union member changed by the move | medium | mitigate | `shape --stage rows`; `HostBatch.tst.ts` spelled-out pin; `surface-diff: equal` | closed |
| T-94-13 | Spoofing | `isCodecMade` weakened to `instanceof` or a structural check | high | mitigate | guard variants seen turning the foreign rows red (plan 14); the verifier's `instanceof` swap gave 11 failures; `AUDIT_ROW_RECORD_BUDGET` refuses `instanceof` in `packages/audit/src` | closed |
| T-94-14 | Elevation of privilege | an exported set or writer, or a `globalThis`/`Symbol.for` registry | high | mitigate | `codecMade` is a non-exported top-level `const`; `AUDIT_ROW_RECORD_BUDGET` (`[audit-row-record]`, `-calls`, `-names`, `-table`, syntax-tree scan) refuses an export, a second writer or reader, any weak registry, `globalThis` and `Symbol.for` in the merge gate | closed |
| T-94-15 | Information disclosure | rows kept alive by the record | low | accept | a `WeakSet` holds no row alive (see Accepted Risks) | closed |
| T-94-16 | Repudiation | a staging variant mapped to the wrong durability | medium | mitigate | arms byte-identical; `UnwrittenRow.test.ts`, `AuditLostAgreement.test.ts` green; `UnwrittenRow.tst.ts` identity pin | closed |
| T-94-17 | Information disclosure | a package-private name leaking into the barrel | medium | mitigate | `barrel` holds `index.ts` byte-identical; gate 13 prints 943 | closed |
| T-94-18 | Repudiation | a decision reversed without a record | low | mitigate | ADR-QD-207 indexed and traced; dated notes on ADR-161/190/202/204; `records` | closed |
| T-94-19 | Repudiation | INV-QD-400 claiming readers or rows no test gives | low | mitigate | restated to the three rows and five readers; `records --close` | closed |
| T-94-20 | Tampering | a mutation drop or moved static mutant left unkilled | medium | mitigate | `compare` over `RENAMED`, `CLOSE_CLEAN`, `EXAMINED`; 100% on touched files (`94-mutation-close.json`); span-name mutant pinned by `027b5d31` | closed |
| T-94-21 | Tampering | a slice passing alone but breaking another's property | medium | mitigate | `close` re-runs every mode (53 pass at `70fd1459`); `pnpm check:pr` green at `70fd1459` | closed |
| T-94-22 | Elevation of privilege | a push, release or publish from the phase | high | mitigate | no upstream configured for `arch-wave-17`; no `changeset version`, publish or version-packages; `close`'s no-release facts pass | closed |
| T-94-23 | Repudiation | coverage or surface base measured after a source move | medium | mitigate | `landed coverage-base`, `landed surface-base` | closed |
| T-94-24 | Tampering | a phase mode passing by reading nothing | medium | mitigate | each mode refuses an empty input; seen failing (plan 06) | closed |
| T-94-25 | Repudiation | a phase-mode block failing for another reason, or never seen failing | low | mitigate | blocks name clone sha, edit and command; `evidence --plan 06` | closed |
| T-94-26 | Tampering | an incomplete `p93` copy read as a judgement | medium | mitigate | `P93_COPIED` checked before any run; missing file refused by name | closed |
| T-94-27 | Spoofing | the move changes the guard's answer | high | mitigate | each fold commit's verify ran the whole audit project; 751 audit tests green after review; `pnpm check:pr` green at HEAD | closed |
| T-94-28 | Repudiation | the identity pin or the full `shape`/`comments` stages cannot fail | medium | mitigate | each seen failing on a planted defect (plan 16) | closed |
| T-94-29 | Tampering | a coverage fall hidden by rounding or a base edit | medium | mitigate | `coverage close` compares covered over total, line-weighted over `RENAMED`; `landed coverage-close` ok at HEAD | closed |
| T-94-30 | Tampering | the reconcile widens a row or leaves a moved row unkeyed | medium | mitigate | no kill commit landed; review reconcile `300f01b4` writes the printed line with its commit; 82 runs match | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-94-01 | T-94-15 | The codec's record is a `WeakSet`, which holds no row alive: a row the host drops is collected as before. Stated in the record's doc comment and ADR-QD-207. | plan threat model (autonomous run) | 2026-11-27 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-27 | 31 | 31 | 0 | secure-phase (L1 short-circuit: register authored at plan time, ASVS 1, threats_open 0), at HEAD 70fd1459 |

Evidence run at HEAD: `pnpm check:pr < /dev/null` (18 of 19 steps, exit 0), `94-check.mjs close` (53 checks and the
no-release facts), `94-earlier-checks.mjs` (82 runs), `check-house-style.mjs` (651 files, `AUDIT_ROW_RECORD_BUDGET`
included), `git diff --stat 22967ce9..HEAD -- pnpm-lock.yaml package.json packages/*/package.json` (empty),
`git rev-parse @{u}` (no upstream). Every SUMMARY's `## Threat Flags` reads "None" or names the mitigated threat.

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
