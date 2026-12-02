---
phase: "109"
slug: "the-gates-feed-alone-owns-what-has-been-asked"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-12-01"
---

# Phase 109 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register is the union of the
> twelve plans' `<threat_model>` blocks (authored at plan time); `T-109-SC` repeats in every plan and is listed once.
> ASVS level 1 with every threat closed and the register authored at plan time, so the workflow's short-circuit
> applies: each row was checked at grep depth against the tree at `087b2a15` (phase base `bcf4b5df`).

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| phase scripts → the commit history | the scorers, goldens, audit and their base records are trusted by every later compare | mutation/coverage records, evidence lines |
| Stryker and vitest reports → the scorer | a report from another invocation, config or a dirty tree would record a false base | mutation and coverage JSON |
| scratch edits → `packages/devtools/src` | seen-failing variants run on the tree and must be reverted | edited sources |
| the owner → the characterisation goldens | only the owner's recorded answer may move a pinned expectation | `109-owner-decision.json`, D-17 cells |
| host code → the gates feed | a host hands a questions list or a thunk; the thunk is host code run on a timer | questions, thunk failure text |
| `@qadi/devtools` → its consumers | a breaking input move and a new export reach consumers through the packed artifact | exports map, changeset, upgrade guide |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-109-01 | Repudiation | `109-mutation-base.json`, `109-coverage-base.json` | medium | mitigate | both records carry `phase_base`; dirty-tree refusal in the scorer; close used the recorded invocation (plan 11) | closed |
| T-109-02 | Repudiation | the equivalent-mutant record | medium | mitigate | `fresh` refuses an empty or non-matching entry; record holds 2 equivalent entries, compare exits 0 | closed |
| T-109-03 | Tampering | `Gates.join.characterisation.test.ts` | high | mitigate | `109-golden.mjs halves` and `retained` (kept 48 now 48) exit 0 | closed |
| T-109-04 | Repudiation | the RED claims | medium | mitigate | `109-RED-EVIDENCE.md` quotes each failing assertion and its green | closed |
| T-109-05 | Tampering | a scratch src edit left behind | medium | mitigate | `git status --porcelain -- packages` empty at close | closed |
| T-109-06 | Elevation of Privilege | characterisation amendments | high | mitigate | `109-owner-decision.json` quotes the owner's "Approve all (Recommended)" (2026-12-01); the audit's allow list reads only it | closed |
| T-109-07 | Tampering | `109-characterisation-audit.mjs` | medium | mitigate | seen failing on a scratch edit before use; rerun at close, exit 0 | closed |
| T-109-08 | Tampering | a scratch src edit left behind | medium | mitigate | as T-109-05 | closed |
| T-109-09 | Denial of Service | `GatesFeed.ts` cadence | medium | mitigate | the cadence stops while `supplied` is defined; pinned in `GatesFeed.supplied.test.ts` and "a supplied list leaves no pending sleep" | closed |
| T-109-10 | Information Disclosure | a thunk's failure text while a list is supplied | low | mitigate | the thunk is not called; pinned by "… no failure is stated" | closed |
| T-109-11 | Tampering | `askedOutcome` memo | low | mitigate | identity memo pinned; the Equal variant was seen failing (plan 04 summary) | closed |
| T-109-12 | Tampering | the characterisation amendments | high | mitigate | each moved value matched the forecast or the widened approval; audit exits 0 | closed |
| T-109-13 | Information Disclosure | the questions view while a poll is down | low | accept | see Accepted Risks AR-109-01 | closed |
| T-109-14 | Denial of Service | the join golden adapter | low | mitigate | each cell's feed runs in its own `Effect.scoped` (`Gates.join.characterisation.test.ts:147`); the run completes | closed |
| T-109-15 | Tampering | `Gates.join.characterisation.test.ts` kept rows | high | mitigate | `109-golden.mjs retained` compares every kept row with the base, byte for byte; exit 0 at close | closed |
| T-109-16 | Denial of Service | `questionsIntervalMillis` | low | accept | see Accepted Risks AR-109-02 | closed |
| T-109-17 | Repudiation | the breaking input move | medium | mitigate | Breaking changeset `.changeset/devtools-questions-own-cadence.md` and the last 0.13 upgrade section | closed |
| T-109-18 | Tampering | the packed `@qadi/devtools` | medium | mitigate | gate 14 probes the constant and the prop through the exports map; `check:pr` green | closed |
| T-109-19 | Repudiation | the breaking cadence move | medium | mitigate | as T-109-17, with a compiling Before/After | closed |
| T-109-20 | Elevation of Privilege | release | high | mitigate | branch absent from the remote, no tag contains the base, `.changeset/config.json` unchanged | closed |
| T-109-21 | Repudiation | the owner's approvals | medium | mitigate | ADR-QD-222 and CCR-QD-502 quote each approval with its date | closed |
| T-109-22 | Tampering | reserved ids | low | mitigate | only the reserved block used; `next-id.mjs` not run; CCR row "Unused: none" | closed |
| T-109-23 | Repudiation | restated invariants | medium | mitigate | dated amendment notes on ADR 169, 192, 198, 205; history not edited | closed |
| T-109-24 | Tampering | anchors and traceability | low | mitigate | `pnpm spec:verify:strict` 21/0; `spec:examples` inside `check:pr` | closed |
| T-109-25 | Repudiation | mutation and coverage close | medium | mitigate | `compare`, `fresh`, `coverage compare` exit 0 (plan 11, rerun by the orchestrator) | closed |
| T-109-26 | Tampering | equivalent-mutant record | medium | mitigate | as T-109-02 | closed |
| T-109-27 | Tampering | budgets and house rules | medium | mitigate | `AGENTS.md`, `check-house-style.mjs`, `pnpm-lock.yaml` byte-identical to `bcf4b5df`; forbidden-token scan 0 | closed |
| T-109-28 | Elevation of Privilege | release | high | mitigate | as T-109-20 | closed |
| T-109-29 | Repudiation | commit trailers and staged paths | low | mitigate | every commit in `bcf4b5df..HEAD` has exactly one trailer; no forbidden path in the range | closed |
| T-109-SC | Tampering | npm/pip/cargo installs | low | accept | see Accepted Risks AR-109-03 (`pnpm-lock.yaml` unchanged) | closed |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above workflow.security_block_on count toward threats_open*
*Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-109-01 | T-109-13 | the view shows questions and guards the host already handed the dock, never a verdict; showing them while the poll is down is ADR-QD-169's stated intent | plan-time threat model (109-05) | 2026-12-01 |
| AR-109-02 | T-109-16 | the value reaches `Schedule.spaced` exactly as `intervalMillis` did; the thunk is host code the host chose to hand; no validation existed before | plan-time threat model (109-07) | 2026-12-01 |
| AR-109-03 | T-109-SC | no package installed or upgraded; `pnpm-lock.yaml` byte-identical to the phase base | plan-time threat model (all plans) | 2026-12-01 |

*Accepted risks do not resurface in future audit runs.*

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-12-01 | 30 | 30 | 0 | orchestrator (secure-phase, L1 short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-01
