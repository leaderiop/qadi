---
phase: QD-106-audit-staging-has-its-own-breaker
plan: 10
subsystem: docs
tags: [changeset, upgrade-guide, readme, capabilities]
requires: ["106-07"]
provides:
  - ".changeset/audit-staging-has-its-own-breaker.md (@qadi/audit minor)"
  - "the 0.13 upgrade-guide section, with a compiled Match.tagsExhaustive fence"
  - "the README and capabilities page: shed rows, six lost rows, Held"
affects: [106-12]
key-files:
  created:
    - .changeset/audit-staging-has-its-own-breaker.md
  modified:
    - .changeset/audit-live-probe-not-abandoned.md
    - apps/website/src/content/docs/docs/reference/upgrading.md
    - packages/audit/README.md
    - apps/website/src/content/docs/docs/packages/audit/capabilities.md
key-decisions:
  - "The guide's 'before' fence shows the four arms WrittenStaging had, not five: the plan said five, the union had four (NotWired, StageFailed, Committed, CommitFailed)."
status: complete
phase_base: 23ed00a1242b2e55c1aa18e98a27114780242363
plan_head_before: e9421979604e324964ce57ab9b7b4ef21c3f2bb7
plan_head_after: d70aeadb8e3679b01522f7ed4b6ef713b8271474
commits: 2
duration: 15min
completed: 2026-11-29
actuals:
  tokens: 9000
  tasks: 2
  commits: 2
---

# Phase 106 Plan 10: Tell consumers what changed Summary

The changeset, the upgrade guide's new 0.13 section, the audit README and the capabilities page now state the staging breaker's four consumer-visible changes, and the unreleased probe changeset is true again.

## Commits

- `83ea4099` `docs(106-10): the changeset and the upgrade section for the staging breaker`: the new minor changeset (new arms, words, metric, `Held`), the probe changeset's parenthesis now reads "one `storeCallTimeout`: each permit covers one store call", and `## 0.13: audit staging has its own circuit breaker` with a before `ts` fence and an after `typescript` fence matching all six `WrittenStaging` tags, closing on the ADR-QD-219 link.
- `d70aeadb` `docs(106-10): the audit README and capabilities page describe the staging breaker`: the `Written` row lists `commit_shed`/`stage_shed`; two new lost rows (`WriteFailed` and `Skipped`, staging shed) with the strings `AuditWriteReport.ts` writes; "six **lost** rows"; the deadline paragraph counts a late stage or commit toward the staging breaker; a staging-breaker paragraph; `Held` in the doubles' mode list; the trail-breaker sentence ends "which the staging breaker counts".

## Verification

- `pnpm spec:website-examples` (84 blocks) and `pnpm spec:examples` (125 blocks) exit 0.
- No decision, requirement, plan or phase id and no `LostWord` in any added line of the five files (grep count 0).

## Deviations from Plan

- **Before fence has four arms.** The plan called the pre-phase `WrittenStaging` match five-arm; the union had four tags, so the fence shows four. (Documentation accuracy; no behavior.)
- **Capabilities page's trail-breaker sentence** "While open, `record()` still calls `stage()` if staging is wired" gained "(and its own breaker is closed)", because it would otherwise contradict the new shed behavior. (Rule 1.)

The heading is assumed to be 0.13, as the plan states; the section is appended after the last 0.13 section.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

Both commits are ancestors of HEAD; the changeset file exists; the upgrade guide ends with the new section.
