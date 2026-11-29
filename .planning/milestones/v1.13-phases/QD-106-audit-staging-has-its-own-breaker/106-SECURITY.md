---
phase: "106"
slug: "audit-staging-has-its-own-breaker"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-29"
---

# Phase 106 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time in the 22 plans' `<threat_model>` blocks: plans 01–12 for the design with one staging breaker, plans 13–22 for the gap closure that gave stage and commit a breaker each (D-19, owner-approved 2026-11-29). The single-staging-breaker mitigations (T-106-03, 13, 15, 17, 18) are judged against the shipped three-breaker code. ASVS level 1, so verification is grep-depth against the implementation, the tests and the plan summaries, plus a run of the audit suite (37 files, 835 tests) at `91b0eff9`.

---

## Trust Boundaries

| Boundary | Plans | Description |
|----------|-------|-------------|
| staging store → `record` | 02, 07, 13, 14, 17 | an untrusted, possibly slow or hung adapter sits on every decision's path twice per record (stage, commit) |
| an uninterruptible adapter → the breaker | 16 | a store call no deadline stops holds a probe's claim past its deadline |
| outcome → host | 05, 07, 08, 15 | `onOutcome`, the lost counters and the shed words are the operator's only account of a lost or uncommitted entry |
| metrics → operator dashboards | 06, 14 | each breaker's churn is read from its own series; the trail's id keeps working |
| spans → a trace reader | 17 | a permit span's extent says which store was slow |
| docs and release note → operators and consumers | 10, 19 | alerts and upgrades follow the metric ids, warn words and the changelog |
| test doubles and harness → the suite | 04, 15, 16 | a reply's meaning lives in one interpreter; a harness must not pass a row for the wrong reason |
| spec, measurement and close record → maintainers and the owner | 01, 03, 09, 11, 12, 18, 20, 21, 22 | the normative contract, the mutation base and the close evidence |

---

## Threat Register

| Threat ID | Category | Severity | Disposition | Status | Evidence |
|-----------|----------|----------|-------------|--------|----------|
| T-106-01, 02 | Repudiation | medium, low | mitigate | closed | `106-mutation.mjs` refuses a dirty tree and records `phase_base`; base committed once (`95c1f62a`); `106-RED-EVIDENCE.md` `## Base suites` |
| T-106-03 | DoS | high | mitigate | closed | stage under `stageBreaker.withPermit`, refused → `StageShed` (`AuditDecisionSinkLive.ts:273,276`); commit under `commitBreaker`, refused → `CommitShed` (`:248,251`); regressions `AuditSinkDeadline.test.ts:381,401` settle without the clock |
| T-106-04, 05, 07 | Repudiation | low–medium | mitigate | closed | RED recorded by assertion; ADR-QD-219 item 13 names the owner-approved test moves; the live-probe test's describe, title and claim are identical at base and head |
| T-106-06, 08, 10, 12, 20 | Tampering | low–medium | mitigate | closed | no ADR line removed outside Document Control; budgets moved only with their AGENTS.md rows (`1246524b`, `57764ea6`, `c1b76d2f`); no spec heading removed |
| T-106-09, 14, 17 | Repudiation | high | mitigate | closed | `StageShed` maps to Lost/`shed` (`UnwrittenRow.ts:40`), with a lost counter, a warn line carrying `evaluationId` and an `onOutcome` call (`AuditWriteReport.ts:236-263,299-308`); 18-row matrix (`AuditLostAgreement.test.ts`); property "a record is never silently dropped" (`Agreement.test.ts:148`) |
| T-106-11 | Repudiation | medium | mitigate | closed | trail id and description kept (`CircuitBreaker.ts:446-449`); stage and commit have their own ids (`:459,470`), pinned in `Metrics.test.ts`; "a breaker announces its transitions to the metric it is given, and to no other" |
| T-106-13, 29, 30 | DoS | high, medium | mitigate | closed | each permit guards one store call bounded by `storeCallTimeout`; the commit runs via `Effect.flatten` after the trail permit is released (`:328`); nesting row `AuditDecisionSinkLive.test.ts:1169` fails if the commit is put back inside the trail permit (orchestrator run, 2026-11-29) |
| T-106-15, 18, 40 | DoS | medium | mitigate | closed | both staging breakers are `makeCircuitBreaker` instances releasing a probe on a failed exit (`CircuitBreaker.ts:597-608`); interruption and concurrency rows `AuditDecisionSinkLive.test.ts:899,923,1011,1036` |
| T-106-16, 32, 33, 35 | Tampering | medium | mitigate | closed | moved-assertion inventories in `106-RED-EVIDENCE.md` with no class (c) row; harnesses open the named breaker with a real failing call (`driveExit.ts:112-130`); the one RED regression move is in `668ca1b3` only |
| T-106-19, 21, 42, 43, 44 | Repudiation | medium | mitigate | closed | dated amendment notes quote replaced text; changesets corrected; docs name both new ids and `HeldUninterruptibly`, with no old id |
| T-106-22, 31, 38, SC | Info disclosure, EoP, Tampering | low | accept | closed | see Accepted Risks |
| T-106-23, 24, 45, 46 | Repudiation, Tampering | low–medium | mitigate | closed | re-take with the base invocation, never re-baselined; 258 added lines, 0 survived, 0 no-coverage; CCR-QD-499 records both owner approvals; no killing-row commit was needed |
| T-106-25, 26, 47 | Tampering, Info disclosure, Repudiation | medium | mitigate | closed | `106-CLOSE.md` scans 1–6 re-run; planning files never committed; only local `audit-fixes` contains HEAD |
| T-106-27, 28, 39 | DoS, Repudiation | high, medium | mitigate | closed | default-threshold regression `AuditSinkDeadline.test.ts:423`, RED at `921f3ed7`, green at head; "the commit breaker opens at failureThreshold commit failures, a stage success between them resetting nothing" (`AuditDecisionSinkLive.test.ts:972`) |
| T-106-34, 41 | Repudiation | low–medium | mitigate | closed | word pins match `AuditWriteReport.ts:78,84-86`; span nesting row |
| T-106-36, 37 | DoS, Tampering | medium | mitigate | closed | the window is pinned on both sides and per breaker (`AuditSinkDeadline.test.ts:460,554,560,566`), each failing with its own bound doubled; no `Duration.times`/`Duration.zero` added in src |
| T-106-48 | Tampering | medium | mitigate | closed | `pnpm check:pr < /dev/null` re-run at `91b0eff9` after the review's fixes: exit 0, 313 files, 7883 tests, BDD 570 |

*Status: open · closed. Disposition: mitigate (implementation required) · accept (documented risk) · transfer (third-party).*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-106-01 | T-106-22 | log lines carry fixed text; the only annotation is `evaluationId`; `CommitShed` carries no cause | autonomous run | 2026-11-29 |
| AR-106-02 | T-106-31 | the stage and commit transition series carry only the closed `Closed`/`Open`/`HalfOpen` set | autonomous run | 2026-11-29 |
| AR-106-03 | T-106-38 | `Held` and `HeldUninterruptibly` are read only by the package-private interpreter behind the in-memory doubles; an adapter running `Effect.uninterruptible(Effect.never)` already hangs the sink the same way, documented before this phase (ADR-QD-126, audit README) | autonomous run | 2026-11-29 |
| AR-106-04 | T-106-SC | no install or upgrade; `pnpm-lock.yaml` unchanged | autonomous run | 2026-11-29 |
| AR-106-05 | UF-2 | while the commit breaker is open every record still stages and logs one `CommitShed` warn line, unthrottled, and uncommitted staged copies accumulate for reconciliation; both are by design and counted (`staged` + `commit_shed`) | autonomous run | 2026-11-29 |

---

## Unregistered Flags

| Flag | Severity | Note |
|------|----------|------|
| UF-1 | medium, pre-existing | a caller interrupting `record` emits no outcome, counter, warning or `onOutcome`; interrupted during stage, the entry is in neither store and nothing says so. It conflicts with `spec/behaviors/33-audit-pipeline.md:322-324` ("Every record record() receives MUST be counted exactly once"). Not made reachable by this phase. **Carried to the milestone audit.** |
| UF-3 | info, pre-existing | an uninterruptible adapter is not bounded by `storeCallTimeout`; the breaker never wedges. Maps to AR-106-03. |
| UF-4 | process | eight SUMMARYs (106-05, 13, 16, 17, 18, 19, 20, 21) carry no `## Threat Flags` section; the one new surface among them is covered by T-106-38. |

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-29 | 49 | 49 | 0 | gsd-security-auditor (verdict SECURED at `91b0eff9`; T-106-48 closed by the orchestrator's `pnpm check:pr` re-run) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-29
