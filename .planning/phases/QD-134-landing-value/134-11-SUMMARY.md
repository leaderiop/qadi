---
phase: QD-134-landing-value
plan: 11
subsystem: website
tags: [part11, compliance, claims-gate, e2e, owner-checkpoint]
status: complete
requirements: [LAND-07]
requirements_marked: none
plan_head_before: d04400cca41c7bd7fb07ce1e0ad889c038f3eee1
commits: 3
plan_head_after: 06284c490f4d3250a8ed3c113a98b0a10a5f5915
owner_approval: approved 2026-12-07
key-files:
  created:
    - apps/website/src/data/part11.js
    - apps/website/e2e/compliance.spec.ts
  modified:
    - apps/website/src/pages/compliance.astro
    - apps/website/playwright.config.ts
    - scripts/lib/website-tables.mjs
    - scripts/check-website-claims.mjs
    - spec/process/definitions-of-done.md
    - spec/README.md
---

# Phase 134 Plan 11: the Part 11 responsibility table

The Compliance page now has section `03 · 21 CFR Part 11 controls`: three disclosures, a derived count line and a 17-row
table, held by `[part11-table]`. Task 3 (the owner's review) is closed: the owner approved the table as shown on
2026-12-07. LAND-07 is not marked by this plan; the orchestrator marks it after the phase regression gate (D-06a).

## Source (D-25)

- eCFR URL (shown in the caption): `https://www.ecfr.gov/current/title-21/chapter-I/subchapter-A/part-11`
- Read on 2026-12-06 from `https://www.ecfr.gov/api/versioner/v1/titles.json` (title 21: `up_to_date_as_of` **2026-12-03**,
  `latest_amended_on` 2026-12-02) and `https://www.ecfr.gov/api/versioner/v1/full/2026-12-03/title-21.xml?part=11`
  (saved under the scratchpad's `ecfr/` folder).
- Structure confirmed, no difference from RESEARCH 2a: Subpart B "Electronic Records" (§ 11.10 Controls for closed systems,
  § 11.30 Controls for open systems, § 11.50 Signature manifestations, § 11.70 Signature/record linking); Subpart C
  "Electronic Signatures" (§ 11.100 General requirements, § 11.200 Electronic signature components and controls, § 11.300
  Controls for identification codes/passwords). Part 11's own citation line ends `88 FR 13018, Mar. 2, 2023`.
- `curl -I` on the human page URL ends on a bot-check interstitial (`unblock.federalregister.gov`, HTTP 200); the XML API is
  what was read. The human page is the link readers get; it was not opened in a browser here.

## Rows as committed (`apps/website/src/data/part11.js`)

17 controls, 17 rows (no paragraph split: the paragraphs of §§ 11.100, 11.200 and 11.300 have the same answer, so D-22a asks
for none). Qadi contributes to 9 (b, c, d, e, f, g, 11.50, 11.70, 11.200) and does not address 8 (a, h, i, j, k, 11.30,
11.100, 11.300). Each row's text is in the checkpoint message and in `part11.js`; the anchors are `#part11-11-10-e` and so on.

### Evidence per supports cell (read this session)

| Row | Cites | File and line |
|-----|-------|---------------|
| 11.10(b) | `AuditDecisionSinkLive`, `encodeAuditEntry`, `decodeAuditEntry`, `archiveAuditTrail`, `readAuditArchive`, `renderTrace`, BEH-QD-722 | `packages/audit/src/AuditDecisionSinkLive.ts:239`, `AuditEntry.ts:185,231`, `AuditArchive.ts:180,361`, `packages/core/src/Decision.ts:552`, `spec/behaviors/33-audit-pipeline.md:1426` |
| 11.10(c) | `planRetention`, `planPurge`, INV-QD-053, BEH-QD-253 | `packages/audit/src/Retention.ts:136,185`, `spec/invariants.md:2636`, `33-audit-pipeline.md:921` |
| 11.10(d) | `enforce`, `guard`, `addGuardedRoute`, `Can`, BEH-QD-043 | `packages/core/src/Qadi.ts:177,325`, `packages/http/src/GuardRoute.ts` (root `export *`), `packages/react/src/components.tsx:116`, `spec/behaviors/06-services.md:85` |
| 11.10(e) | `AuditDecisionSinkLive`, `AuditTrailPort`, `verifySequenceIntegrity`, INV-QD-051, INV-QD-052, INV-QD-054, BEH-QD-249 | `AuditDecisionSinkLive.ts:239`, `AuditTrailPort.ts:44`, `ArchiveFacts.ts:233`, `spec/invariants.md:2472,2518,2707`, `33-audit-pipeline.md:23`; fields `at`, `subjectId`, `action`, `evaluationId` at `packages/core/src/SinkRecordFields.ts:54-97` |
| 11.10(f) | `hasActed`, `hasNotActed`, `DecisionHistory`, `obliged` | `packages/core/src/Policy.ts:711,732,919`, `DecisionHistory.ts:150` |
| 11.10(g) | `decide`, `enforce`, `hasPermission`, `hasRole` | `Qadi.ts:74,177`, `Policy.ts:626,645` |
| 11.50 | `Signature`, `SIGNATURE_MEANINGS`, `SignatureCapturePort`, INV-QD-055 | `packages/core/src/Signature.ts:25,74` (fields signerId, meaning, signerRole, signedAt: no printed name), `SignatureCapturePort.ts:154`, `spec/invariants.md:2763` |
| 11.70 | `SignatureLedger`, `ledgerKeyOf`, `hasSignature`, BEH-QD-326 | `SignatureLedger.ts:132,70`, `Policy.ts:790`, `33-audit-pipeline.md:1148` |
| 11.200 | `SignatureCapturePort`, INV-QD-055, BEH-QD-256, BEH-QD-255 | `SignatureCapturePort.ts:141-154` (`capture`, `validate`), `33-audit-pipeline.md:1112,1093` |

Disclosure evidence: no tamper-evidence `packages/audit/README.md:124-135` and `AuditArchive.ts:97-103` (`keyMaterial` carried,
never used), INV-QD-054 `spec/invariants.md:2707`; host clock `packages/core/src/SinkRecordFields.ts:58` ("from `Clock`");
store immutability `packages/audit/README.md:15-17`.

## What the gate holds (`[part11-table]`)

`scripts/lib/website-tables.mjs` exports `checkPart11Data`, `checkPart11Page`, `PART11_CONTROLS` (the regulation's controls,
titles and subparts, stated independently of `part11.js`), `PART11_DISCLOSURE_LEADS`, `PART11_ALLOWED_VERBS`
(`supports`, `records`, `defines a port for`, `detects`, `provides no`), `PART11_FORBIDDEN_VERBS` (`satisfy`, `satisfies`,
`meet`, `meets`, `ensure`, `ensures`, `comply`, `complies`), `PART11_SELF_CHECK` (62 planted cases, one per rule, one per
forbidden word) and `runPart11SelfCheck`. `check-website-claims.mjs` prints
`[part11-table] 17 row(s) covering 17 control(s), 9 with support, 3 disclosures, eCFR 2026-12-03`.

## Deviations from Plan

1. **[Rule 2 - missing critical functionality] Five gate rules beyond the plan's list**, each with planted cases: the four
   signature sections' "You provide" must name signer authentication, signature binding and the identification controls
   (D-23 states it, the plan's gate list did not); the count line on the built page equals the line derived from the rows; a
   spec id written in a supports cell must also be cited; every row has its anchor id; `Not 21 CFR Part 11 support out of the
   box.` must still be on the page.
2. **[Constraint] Ledger kept in the scratchpad**, not `.git/worktrees/...` (that directory is under the other checkout's
   `.git`): `gsd-plan-head-before-QD-134-11` holds `d04400cca41c7bd7fb07ce1e0ad889c038f3eee1`.
3. **[Plan scope] Three more `--text-faint` pairs found under 4.5:1 and raised to `--text-muted`** (UI-SPEC asks for it, the
   plan's list did not name them): `.principle .mono` 3.94 -> 7.38 on `--bg-card`, `.stat .label` 3.94 -> 7.38 on `--bg-card`,
   `footer.site-footer` 4.11 -> 7.69 on `--bg`. `.measured-line` already clears (5.22).
4. **[Interpretation] Preview server**: started on 4329 to confirm the built page served (HTTP 200), then stopped, as the run
   rules say to kill any server started. The owner's dev server (pid 80493) serves this worktree on 4321 and was not touched;
   `http://localhost:4321/compliance/#part11` shows the page now.

## Verification so far

`pnpm --filter @qadi/website typecheck`, `pnpm --filter @qadi/website exec tsc --noEmit -p .`, `pnpm website` (511 passed, 2
skipped as before), `node scripts/check-website-claims.mjs`, `node scripts/check-website-links.mjs`, `pnpm spec:website-examples`
(109 blocks compile) and `node scripts/check-dod-table.mjs` all exit 0 (exit codes in the scratchpad `g-*.exit` files).
`compliance.spec.ts`: 11 tests, contrast figures: section pairs 7.12 to 14.88 for text, disclosure border 3.64, callout
border 3.64, gold dashes 8.48, diamond 8.13 (all over their minimums).

## Commits

- `40d9d2fd` feat(134-11): the Part 11 responsibility table on Compliance, held by [part11-table]
- `b92cdd56` feat(134-11): the Part 11 table at every width, the Compliance page without reds, and row 31
- `06284c49` docs(134-11): Part 11 table built, owner checkpoint open
- the closing docs commit (this record, STATE.md and ROADMAP.md) follows `06284c49`

## Task 3: owner checkpoint

**CLOSED.** LAND-07 owner approval: approved by the owner on 2026-12-07, verbatim: "approved". Table as shown at
checkpoint (17 rows, 9 with support, eCFR 2026-12-03), no changes requested. The owner saw all 17 rows with their section
numbers and titles, the "Qadi supports" and "You provide" cells, the three disclosures, the count line, the eCFR source,
the per-cell evidence and the allowed and forbidden verb sets, on the live page at http://localhost:4321/compliance/#part11.

No source change followed the approval, so the verify commands of Tasks 1 and 2 stand as run before the checkpoint.

**Re-approval after the code review (2026-12-07).** The phase code review (WR-10) found two cited ids that did not back
their cells, and the fixer changed only the citations: § 11.10(b) now cites INV-QD-399 (was BEH-QD-722), and § 11.10(e)
now cites BEH-QD-183, BEH-QD-249 (was INV-QD-051, INV-QD-052, BEH-QD-249). The verb rule also became a closed set, with
four existing descriptive sentences pinned by name (`PART11_DESCRIPTIVE_SENTENCES`). Shown both changes and the pinned
sentences, the owner chose "Approve both changes". No other cell text changed.

LAND-07 stays unmarked here (T-134-30, D-27): the orchestrator marks it after its phase regression gate (`pnpm check:pr`
exit 0 and the separate mutation run), now that the approval and its date are recorded in this file and in
`.planning/STATE.md`.

## Known Stubs

None.

## Threat Flags

None: the plan adds a data module, a page section and gate rules; no endpoint, auth path or schema.

## Self-Check: PASSED

Commits `40d9d2fd`, `b92cdd56` and `06284c49` are on `website`; the files named in `key-files` exist.
