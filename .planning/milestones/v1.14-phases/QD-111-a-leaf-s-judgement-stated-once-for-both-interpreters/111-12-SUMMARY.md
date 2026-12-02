---
phase: QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters
plan: 12
subsystem: testing
tags: [bench, gate, adr, spec, close]
requires:
  - phase: QD-111
    provides: "plan 01: the bench gate and runner fixed before any timing; plan 11: the mutation, coverage and surface close"
provides:
  - "111-bench.patch: the reverse patch of packages/core/src against the phase base, sha256 pinned"
  - "the bench close: gate pass, head against base, three interleaved rounds"
  - "ADR-QD-224 Rev 1.1 with the close's four tables; ADR-QD-163 Rev 1.12 re-measure amendment"
affects: [QD-111 plan 13]
actuals:
  tokens: 14000
  tasks: 2
  commits: 2
commits: 2
plan_head_before: da4d2f2c24ceb361da24d147e35addc35119517b
plan_head_after: c2a6e18a47fc29009a651aa8ca097ed0e431e3e4
tech-stack:
  added: []
  patterns:
    - "bench close: the finished head is the candidate arm, a reverse patch restores the base"
key-files:
  created:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-bench.patch
  modified:
    - .planning/phases/QD-111-a-leaf-s-judgement-stated-once-for-both-interpreters/111-RED-EVIDENCE.md
    - spec/decisions/224-a-leafs-judgement-is-stated-once-for-both-interpreters.md
    - spec/decisions/163-what-a-leaf-needs-from-the-request-is-stated-once.md
    - spec/decisions/index.yaml
    - spec/README.md
key-decisions:
  - "Arm labels `head` and `base` with the analyzer's reference `base`, as plan 01 recorded and the orchestrator required, not the plan's `cand`"
  - "The slower-across-the-board geomean (+4.80%) is recorded in ADR-QD-224, not hidden; the gate is per workload and passed"
requirements-completed: []
duration: 25min
completed: 2026-12-02
status: complete
---

# Phase QD-111 Plan 12: The bench close Summary

**The bench gate fixed before any timing passes on the finished phase (`# gate: pass`, 44 workloads, none slower), and ADR-QD-224 Rev 1.1 holds every close number while ADR-QD-163 Rev 1.12 records its re-measure.**

## Bench result

One run, no rerun. Head `da4d2f2c` as candidate, the reverse patch (sha256 `83ecc16f65e0ab23335c6a0c8414079a5511b19799e8f6162fd85c9a36c5faa6`,
4 files, 140 insertions, 348 deletions) as base. `packages/core/src` clean afterwards. Geomean of per-workload minima +4.80%, worst +9.6%.

| Required workload | Base (ns) | Candidate (ns) | Delta | Band |
| ----------------- | --------- | -------------- | ----- | ---- |
| leaf-heavy, action and resource | 10417 | 11000 | 5.6% | 10.0% |
| leaf-heavy, neither | 10459 | 11042 | 5.6% | 10.0% |
| scoped-heavy, id present | 72334 | 79292 | 9.6% | 10.0% |
| scoped-heavy, Any | 61333 | 65375 | 6.6% | 10.0% |
| custom-heavy | 44833 | 47792 | 6.6% | 10.0% |
| acted-heavy | 63084 | 68208 | 8.1% | 10.0% |
| translate | 41500 | 43500 | 4.8% | 10.0% |
| attribute-hit | 15541 | 16542 | 6.4% | 10.0% |

Last line of `analysis.tsv`: `# gate: pass`. The scoped-heavy id-present row sits 0.4 points inside its band and every required workload is
a few percent slower; the gate tolerates this by rule and the records say so.

## Commits

- `18e341a4` docs(111-12): record the bench close
- `c2a6e18a` docs(111-12): write the close into ADR-QD-224 and amend ADR-QD-163

## Deviations from Plan

**1. [Labels] Arms labelled `head` and `base`** instead of the plan's `cand`, per plan 01's recorded invocation and the orchestrator; the analyzer
ran as `base head`. No effect on the numbers.

**2. [Ledger] No plan-head ledger file for 12** was written; `plan_head_before` is the parent of the first plan commit (`da4d2f2c`).

No Rule 1 to 4 deviations. `requirements mark-complete` was not run, as instructed.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

`111-bench.patch` exists and `git apply --check` passes; both commits are ancestors of HEAD; each carries one `Co-Authored-By` trailer;
`spec:verify:strict` 21 pass 0 fail, `spec-revise --check` and `check-house-style` clean; bench, analyzer and runner unchanged since the gate commit.
