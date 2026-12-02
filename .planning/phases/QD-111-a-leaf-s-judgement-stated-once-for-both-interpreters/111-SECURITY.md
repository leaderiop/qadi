---
phase: "111"
slug: "a-leaf-s-judgement-stated-once-for-both-interpreters"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-02"
---

# Phase 111 — Security

> The per-phase security contract: the threat register, the accepted risks, and the audit trail.
>
> The register is the union of the thirteen plans' `<threat_model>` blocks, written at plan time. `T-111-SC` repeats in every plan and is listed once.
>
> The workflow's short-circuit applies, because the phase runs at ASVS level 1, every threat is closed, and the register was written at plan time. Each row was checked at grep depth against the tree at `7aca7cbd` (phase base `fbfd6b9c`).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase base → close | the scorer, the bench gate and their base records are trusted by every later compare | mutation, coverage, surface and bench records |
| base → refactor | the golden is the only evidence that the judgement step answers what the two hand-written readings did | `LeafJudgement.characterisation.test.ts` expected tables |
| scratch → commit | a scratch variant left in the tree would ship a leaf that drops or misplaces the undetermined mark | edited sources |
| the owner → the characterisation | only OA-1 and OA-2 (with the D-21 adapter) may move a pinned expectation | the audit's allow list |
| port reads → judgement | a port may fail; a failure must stay a failure, never become a denial or a fold | the leaf's answer and the read's error channel |
| judgement → `evaluate` / `toPredicate` | an open answer must stay marked in the trace and must fold so that `Not` cannot turn it into an allow | `LEAF_TRACE`, `LEAF_JUDGED` |
| spec → code | the spec is normative; a stale entry would name a removed reading or a retired test | ADR-QD-224, BEH-QD-858..862, INV-QD-455/456, restated entries |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-111-01 | Repudiation | `111-mutation-base.json`, `111-coverage-base.json` | medium | mitigate | both records carry `phase_base` `fbfd6b9c`; the scorer refuses a dirty tree; the close used the recorded invocation (plan 11); the base percentages are unchanged by the counts added in `6ccc1efe` | closed |
| T-111-02 | Repudiation | the static credit of `compare` | medium | mitigate | the close passed with no static credit, so no evidence run or static record exists (plan 11) | closed |
| T-111-03 | Tampering | the bench gate | medium | mitigate | the gate was committed in `3be80ccb`, before the A/A run (`3de324ff`) and every timing; the analyzer self-test passed (4 passed) | closed |
| T-111-04 | Tampering | the golden's expected tables | high | mitigate | literal values only; the file is byte-identical to `323d4d8f` at close; the audit reports it "unchanged" | closed |
| T-111-05 | Repudiation | the claim that the golden can fail | medium | mitigate | five scratches, each failing named rows, recorded in `111-RED-EVIDENCE.md` § Plan 02, each reverted | closed |
| T-111-06 | Information Disclosure | a port failure read as a denial | high | mitigate | the golden's failure rows pin `_tag` and fields; scratch (v) turned a `HasCustom` failure into a denial and was caught | closed |
| T-111-07 | Tampering | pinned tests of the leaf path | high | mitigate | `111-characterisation-audit.mjs` exits 0 at close, admitting only OA-1, OA-2 and the D-21 adapter | closed |
| T-111-08 | Repudiation | the OA-1 deletion | medium | mitigate | audit rule 3 reports "retired after the golden, all 15 titles mapped (OA-1)" | closed |
| T-111-09 | Elevation of Privilege | `LEAF_JUDGED.Undetermined` | high | mitigate | typed `{ readonly holds: False; readonly cannot: True }` (`Predicate.ts:167`); scratch (c) fails with TS2322 | closed |
| T-111-10 | Tampering | `LEAF_TRACE.Undetermined` | high | mitigate | returns `MarkedDenial` (`Walk.ts:81`, `:159`); scratch (b) fails with TS2322; the golden's mark column is green | closed |
| T-111-11 | Information Disclosure | port failures | medium | mitigate | the judgement takes only the row's answer; the error channel passes through `Effect.map`; `PortAccess.ts` is unchanged | closed |
| T-111-12 | Elevation of Privilege | `Constant` plans and `AskAttribute` | high | mitigate | every fold is `judged(…)`; the golden's not-fold cells for `ReferenceAbsent` and `Incomparable` are green | closed |
| T-111-13 | Information Disclosure | absence before judgement | medium | mitigate | the `absenceOf` guards are unchanged and still run first; the golden's `MissingAction`/`MissingResource` rows are green | closed |
| T-111-14 | Elevation of Privilege | a leaf arm's denial | high | mitigate | `deny`, `denyMarked` and `denyOver` take `CompositeTag` (`Walk.ts:106`, `:115`, `:132`, `:141`); `denyFor` is gone; scratch (a) fails with TS2345 | closed |
| T-111-15 | Information Disclosure | relationship, signature and custom port failures | medium | mitigate | the arms stay `Effect.map` over `readLeaf`; the golden's failure and `MissingResourceId` rows are green | closed |
| T-111-16 | Elevation of Privilege | the judgement table and both translators | high | mitigate | six recorded compile failures (plan 07); seven positive pins in `LeafNeeds.tst.ts`, green in both tstyche passes | closed |
| T-111-17 | Repudiation | the OA-1 deletion | high | mitigate | the mapping check printed `cells 63 strings 96 missing 0` before the deleting commit `632ef7be`; `323d4d8f` is its ancestor | closed |
| T-111-18 | Tampering | mutation strength of the leaf path | medium | mitigate | `compare` and `fresh` exit 0; no score fell (Walk.ts 95.73 → 95.83); no open mutant on any added line | closed |
| T-111-19 | Repudiation | decision records | medium | mitigate | ADR-QD-224 quotes OA-1 and OA-2 verbatim with the date 2026-12-02; ADR-QD-167, 210, 214, 215 and 163 carry dated amendments | closed |
| T-111-20 | Repudiation | restated spec entries | medium | mitigate | the restated entries carry dated notes; `LeafVerdict.test.ts` survives only in history, CCR rows and dated notes; `pnpm spec:verify:strict` passes 21/0 | closed |
| T-111-21 | Information Disclosure | the changeset | low | mitigate | `.changeset/core-leaf-judgement-stated-once.md` is a `@qadi/core` patch with no ids and no "Breaking"; the surface is unchanged | closed |
| T-111-22 | Repudiation | the static credit | high | mitigate | not used: `compare` passed without it | closed |
| T-111-23 | Tampering | the measurement configuration | medium | mitigate | `stryker.config.mjs` and `vitest.config.ts` are byte-identical to `fbfd6b9c`; the coverage-compare change was its own commit (`6ccc1efe`), reasoned and seen failing | closed |
| T-111-24 | Repudiation | the bench verdict | medium | mitigate | `# gate: pass` (0 of 44 slower) with the plan-01 invocation; the bench file, analyzer and runner are unchanged since `3de324ff` | closed |
| T-111-25 | Tampering | budgets, house rules, lockfile | medium | mitigate | `budgets ok 16`; `AGENTS.md`, `check-house-style.mjs` and `pnpm-lock.yaml` are byte-identical to the base | closed |
| T-111-26 | Elevation of Privilege | the leaf path at the head | high | mitigate | structural counts at the head: `LEAF_UNDETERMINED` 0, leaf denials 0, second readings 0; `pnpm check:pr` exit 0 | closed |
| T-111-SC | Tampering | npm/pip/cargo installs | low | accept | see Accepted Risks AR-111-01 (`pnpm-lock.yaml` unchanged) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-111-01 | T-111-SC | No package was installed or upgraded, and `pnpm-lock.yaml` is byte-identical to the phase base. | plan-time threat model (all plans) | 2026-12-02 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-02 | 27 | 27 | 0 | orchestrator (secure-phase, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-02
