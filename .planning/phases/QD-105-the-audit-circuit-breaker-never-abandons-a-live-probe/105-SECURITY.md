---
phase: "105"
slug: "the-audit-circuit-breaker-never-abandons-a-live-probe"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-28"
---

# Phase 105 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time in the eight plans' `<threat_model>` blocks. ASVS level 1, so verification is grep-depth against the implementation, the tests and the plan summaries. No summary raised a threat flag. The code review's two iterations (`105-REVIEW.iter1.md`, `105-REVIEW.md`) traced every interleaving of `admit`, `Success`, `Failure` and `Release` and found no wedge and no dropped live success; their fixes are folded into the evidence below.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| audit store → breaker | how long a store call takes, and whether it answers, decides when a half-open window closes or reopens | a probe's outcome and its timing |
| deployer options → sink | `resetTimeoutMs`, `failureThreshold`, `storeCallTimeout` (with the `Duration.infinity` opt-out) set the limits | validated durations; the probe bound is derived, never an option |
| spec/docs → adopter | ADR-QD-158, BEH-QD-251, BEH-QD-379, INV-QD-052 and the changeset tell an operator how long a half-open window lasts | advice an operator relies on |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-105-01 | Repudiation | `105-mutation-base.json` | medium | mitigate | committed once (`73dc3ea0`) on a clean `packages` tree with `phase_base` 0cda2bd8; the close used the identical invocation (`105-mutation-close.json`, re-taken at `e4c72a96`) | closed |
| T-105-02 | Repudiation | the base suite run | low | mitigate | 736 audit tests, the six files' counts and the typecheck exit recorded in `105-RED-EVIDENCE.md` before any edit (`2f575cb6`) | closed |
| T-105-03 | Repudiation | the two RED rows | medium | mitigate | failing text recorded verbatim on the base (`4802eaaa`); the test commit `07b16aa8` precedes the first source edit `4820219f`; the JSON check read `red 2 failed 2 outside 0` | closed |
| T-105-04 | Tampering | the fixture edit | medium | mitigate | `9192e3fe` rewrote only the `OPTIONS`/`RULES` consts and five literals; 736 tests passed after it, equal to the base | closed |
| T-105-05 | Repudiation | ADR-QD-158 | medium | mitigate | Rev 1.5 to 1.7 through `spec-revise.mjs`, lines added only, the rejected alternatives kept; `spec:verify:strict` 21/0/0 and `spec-revise --check` green | closed |
| T-105-06 | Denial of Service | `observeState` | high | mitigate | the claimed limit is `resetTimeoutMillis + probeBoundMillis` (`CircuitBreaker.ts:258`), always finite through `probeBoundMillisOf` (`:375`); the hung-probe row in `CircuitBreakerTransition.test.ts` releases a probe that never settles at its limit and a fresh probe claims the next window | closed |
| T-105-07 | Denial of Service | the half-open age-out | high | mitigate | the defect: both regressions under "a live probe is not abandoned at the reset timeout (ADR-QD-158)" pass (the pure `step` row and the sink row, whose probe's write closes the breaker) | closed |
| T-105-08 | Tampering | limit arithmetic | medium | mitigate | `checkStoreCallTimeout` runs before `makeCircuitBreaker`; `probeBoundMillisOf` rounds up, caps at `MAX_SAFE_INTEGER` and answers `resetTimeoutMillis` for a non-finite bound, so no `Infinity`/`NaN` reaches a comparison; its edge table passes | closed |
| T-105-09 | Elevation of Privilege | `claimProbe`, `admit` | high | mitigate | a claim is won only when the state moved to a claimed `HalfOpen` (`:513`); a claim at the unclaimed limit reopens and is lost, `admit` re-reads and answers Refused, so nothing is written while `Open` (INV-QD-052); pure rows C4 to C7 and wired rows C3/C4 pass | closed |
| T-105-10 | Tampering | `AuditDecisionSinkOptions` | medium | mitigate | the bound is computed in `probeBoundOf` from the checked deadline and the staging port; no option field, `packages/audit/src/index.ts` and `spec/overview.md` unchanged (`105-CLOSE.md` scan 3) | closed |
| T-105-11 | Tampering | the age-out limits | medium | mitigate | rows one millisecond either side of every limit at the pure, wired and sink levels, two generated properties (the sequence property also with a positive bound since `6141676a`), the resolution tables; `105-mutation-fresh.json`: 0 open on 115 added lines | closed |
| T-105-12 | Denial of Service | `Duration.infinity` | high | mitigate | with no deadline a claimed window is kept one more `resetTimeoutMs` and then released; the infinity rows (pure, wired, sink) pass and the next probe writes | closed |
| T-105-13 | Repudiation | BEH-QD-251, BEH-QD-379, INV-QD-052 | medium | mitigate | dated notes under CCR-QD-498, lines added only, the old requirement kept (`89977c90`); spec gates green | closed |
| T-105-14 | Information Disclosure | the changeset | low | mitigate | `.changeset/audit-live-probe-not-abandoned.md` names behaviour only; the plan-id scan over added lines found none outside the rewritten Change History cell (`105-CLOSE.md` scan 4) | closed |
| T-105-15 | Repudiation | the mutation record | medium | mitigate | base committed once; `stryker.audit.mjs` unchanged; no suppression comment; `compare` (85.29 → 91.56, 100 → 100) and `fresh` exit 0; the one post-review survivor was closed in source and table, never re-baselined (`e4c72a96`) | closed |
| T-105-16 | Tampering | house-style budgets, public surface | medium | mitigate | `scripts/check-house-style.mjs`, `AGENTS.md`, the barrel, `spec/overview.md`, `pnpm-lock.yaml`, `stryker.audit.mjs`: empty diff since `0cda2bd8`; the AX-04 scan found no forbidden construct; `pnpm check:pr` exit 0 | closed |
| T-105-17 | Information Disclosure | the repository history | medium | mitigate | no commit in `0cda2bd8..HEAD` touches `.planning/milestones`, `.planning/config.json` or `.planning/state.json` (`git log` count 0); nothing pushed, released, published or merged | closed |
| T-105-SC | Tampering | npm/pip/cargo installs | low | accept | AR-105-01 | closed |

*Status: open · closed*
*Severity: low · medium · high (blocking at high, `workflow.security_block_on`)*

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-105-01 | T-105-SC | No package is installed or upgraded in this phase: `git diff 0cda2bd8..HEAD -- pnpm-lock.yaml` is empty, and no release command ran. | plan-time register | 2026-11-28 |

A residual note, not a threat: a claim can be lost when the clock passes the unclaimed limit between `admit`'s two reads; `admit` then answers Refused and the next record finds a fresh window. Only a `resetTimeoutMs` of a few milliseconds makes it likely. Documented in `CircuitBreaker.ts` and ADR-QD-158 (review WR-01, `f458b076`).

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-28 | 18 | 18 | 0 | orchestrator (ASVS L1, grep-depth, short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-28
