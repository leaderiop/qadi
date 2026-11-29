---
phase: "102"
slug: "the-decision-cache-is-keyed-on-a-snapshot"
status: verified
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
asvs_level: 1
created: "2026-11-28"
---

# Phase 102 — Security

> Per-phase security contract: threat register, accepted risks, and audit trail. The register was written at plan time in the eleven plans' `<threat_model>` blocks. ASVS level 1, so verification is grep-depth against the implementation and the plan summaries. No summary raised a threat flag.

---

## Trust Boundaries

| Boundary | Description | Data Crossing |
|----------|-------------|---------------|
| host question → decision cache | a host's policy, subject, resource and action become the cache key; a host may change an object in place between asks | the key text, a cached `Trace` |
| host question → key walker | `walkKey` reads host values that may be huge, deep, proxied or class instances | a key, or a refusal |
| spec/docs → adopter | ADR-QD-216, behaviours, website and changesets tell a host what the cache now keys on | advice a host relies on |

---

## Threat Register

| Threat ID | Category | Component | Severity | Disposition | Mitigation | Status |
|-----------|----------|-----------|----------|-------------|------------|--------|
| T-102-07 | Spoofing | `questionKey` | high | mitigate | `Question.test.ts` "agrees with the tuple's canonicalKey" property: same key iff same text, same refusal | CLOSED |
| T-102-08 | Denial of Service | `walkKey` under a budget | high | mitigate | `PortKey.test.ts` rows: proxy claiming length 2^32−1, 1,000,000-element array, 100,000-member Set, 100,000-deep nesting all refuse in O(limit) | CLOSED |
| T-102-11 | Elevation of Privilege | `DecisionCache.getOrCompute` | high | mitigate | key taken inside `Effect.suspend` per lookup (`DecisionCache.ts:299`); RED in-place tests green | CLOSED |
| T-102-12 | Denial of Service | both tables | high | mitigate | string keys in native `Map`s (`DecisionCache.ts:261`, `SharedComputation.ts:193`); flood test shows constant reads | CLOSED |
| T-102-17 | Spoofing | the widened encoder | high | mitigate | encoder output pinned equal to the plain walk by the same property and fallback rows | CLOSED |
| T-102-18 | Tampering | two-level storage | high | mitigate | full suite, RED describes and plan 05 guards pass unedited after the change | CLOSED |
| T-102-23 | Elevation of Privilege | release and merge | high | mitigate | branch has no upstream (never pushed); no publish, no version; named-path staging | CLOSED |
| T-102-01 | Repudiation | mutation base record | medium | mitigate | base committed alone before any change; `102-mutation.mjs compare` exit 0 | CLOSED |
| T-102-02 | Tampering | bench workloads | medium | mitigate | workloads committed before source edits; setup asserts | CLOSED |
| T-102-03 | Repudiation | RED describes | medium | mitigate | `102-RED-EVIDENCE.md`; RED commit precedes every source commit | CLOSED |
| T-102-04 | Tampering | `102-red-window.mjs` | medium | mitigate | self-test; refuses zero-test and load-failure reports; exit 0 on re-run 2026-11-28 | CLOSED |
| T-102-05 | Repudiation | ADR bound and storage shape | medium | mitigate | values copied from `102-BENCH.md`; `spec:verify:strict` | CLOSED |
| T-102-13 | Tampering | refused path | medium | mitigate | refused question never claimed, joined or stored (`DecisionCache.test.ts` refused-question describes) | CLOSED |
| T-102-16 | Repudiation | bench record | medium | mitigate | each run's patch committed with SHA-256 before the run; `meta-N`, `analysis-N` kept | CLOSED |
| T-102-19 | Repudiation | behaviour 21, invariants | medium | mitigate | snapshot rule, out-of-contract mutation and refusal stated; spec gates pass | CLOSED |
| T-102-21 | Repudiation | mutation record | medium | mitigate | identical invocation at close; four files 100 = base | CLOSED |
| T-102-22 | Tampering | house rules and budgets | medium | mitigate | plan 11 scan; no `*_BUDGET` moved; the only rules change is the owner-directed `no-node-builtin-import` | CLOSED |
| T-102-09 | Tampering | `policyKeys` memo | medium | accept | see AR-102-01 | CLOSED |
| T-102-06 | Tampering | ADR history | low | mitigate | dated notes; `spec-revise --check` | CLOSED |
| T-102-20 | Repudiation | changesets and website | low | mitigate | core changeset names every observable change; nothing versioned | CLOSED |
| T-102-10 | Information Disclosure | key text, `QuestionKeyTooLarge` | low | accept | see AR-102-02 | CLOSED |
| T-102-14 | Denial of Service | uncached refused questions | low | accept | see AR-102-03 | CLOSED |
| T-102-15 | Tampering | mutation during an evaluation | low | accept | see AR-102-04 | CLOSED |
| T-102-SC | Tampering | package installs | low | mitigate | `pnpm-lock.yaml` unchanged from phase base to HEAD | CLOSED |

---

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---------|------------|-----------|-------------|------|
| AR-102-01 | T-102-09 | A policy changed in place after first being asked keeps its first key. Policies are immutable values by contract, as with the existing depth memo; stated in the doc and ADR-QD-216. | plan-time register | 2026-11-28 |
| AR-102-02 | T-102-10 | The key text and refusal are package-private, never logged, put on a span or exported. | plan-time register | 2026-11-28 |
| AR-102-03 | T-102-14 | A host passing class instances pays one walk per ask, as with no cache; stated in the ADR and changeset. | plan-time register | 2026-11-28 |
| AR-102-04 | T-102-15 | Changing an object while its own evaluation runs is out of contract; stated in `Question.ts`, the ADR and the behaviour. | plan-time register | 2026-11-28 |

**Note, not a registered threat:** the per-port request key (`canonicalKey` without a budget, which this phase did not change) aborts the process (V8 out of memory) on a proxied array claiming length 2^32−1. It predates this phase; the new question key is budgeted and refuses the same input. Raised for the owner and handed to the code review.

**Note:** the shipped cost of the key after plan 10's restructure was not re-measured; the owner accepted the measured cost of Run 3 on 2026-11-28. A performance matter, not a security one.

---

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|------------|---------------|--------|------|--------|
| 2026-11-28 | 24 | 24 | 0 | orchestrator (ASVS L1, grep-depth, short-circuit) |

---

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-11-28
