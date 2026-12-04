# ADR-QD-232 — An interrupted audit record is reported as the store call it stopped

> **Document Control**
>
> | Property       | Value                                                              |
> | -------------- | ------------------------------------------------------------------ |
> | Document ID    | QADI-ADR-232                                                       |
> | Revision       | 1.0                                                                |
> | Effective Date | 2026-12-04                                                         |
> | Status         | Accepted — amends ADR-QD-161; keeps ADR-QD-219 and ADR-QD-223      |
> | Author         | Qadi Engineering                                                   |
> | Classification | Architecture Decision Record                                       |
> | Change History | 1.0 (2026-12-04): accepted (UF-1, CCR-QD-523)                      |

---

## Context

`AuditDecisionSinkLive`'s `record` emits one `AuditWriteOutcome` per record, and the projection in `AuditWriteReport.ts`
turns it into the record's counters, its log line and the `onOutcome` hook. Phase 106's security audit (UF-1) found the one
path that reached none of them: a caller interrupting `record`. The fiber stopped wherever it was, so an entry interrupted
during its stage could end in neither store with no counter, no warning and no hook call, against BEH-QD-251's "every
record `record()` receives MUST be counted exactly once".

The breakers already treat a caller's interruption as no answer at all (BEH-QD-856): it releases a probe's claim and counts
nothing. That stays. What was missing is the record's own report.

## Decision

1. **Only a store call is interruptible.** `record` runs under `Effect.uninterruptibleMask`, and each of its three store
   calls (`stage`, `write`, `commit`) is restored to interruptible on its own. Encoding, the outcome's projection and the
   emit run to their end, so an interruption arriving between calls waits for the next call or for the emit.
2. **Each store call states what the record is if it is stopped there**, and its `onInterrupt` emits that outcome through
   the same projection: inside `stage`, `Interrupted { staging: StageUnanswered }`; inside `write`, `Interrupted` with the
   stage's answer (`NotWired`, `Staged`, `StageFailed` or `StageShed`); inside `commit`, `Written { staging:
   CommitInterrupted }`. One record, one outcome.
3. **An interrupted entry is not called lost.** An unanswered call may have reached its store, so `durabilityOf` answers
   `Unknown`, or `StagingOnly` when the stage answered `Staged`, or `Trail` after the write succeeded. It is counted under
   `qadi_audit_writes_total{outcome="interrupted"}`, never `qadi_audit_entries_lost_total`, and warned of with its
   `evaluationId` (info when its staged copy exists). `qadi_audit_staging_total` gains `stage_interrupted` and
   `commit_interrupted`.

## Alternatives rejected

- **Track progress in a `Ref` and report from `Effect.onExit`.** It reaches the same outcomes, but every step would have to
  write the progress value before it could be trusted, and a step added later that forgot would report the wrong leaf.
  Declaring the outcome at the call it belongs to cannot fall out of step with the call.
- **Count an interrupted entry as lost.** A write the caller stopped may still land; calling it lost would send an
  operator to restore an entry the trail holds, and a lost counter that over-reads stops being an alert.
- **Count the interruption on the breaker.** Rejected by BEH-QD-856 already: a caller's timeout says nothing about the
  store's health.

## Consequences

- `AuditWriteOutcome` gains `Interrupted`, `WrittenStaging` gains `CommitInterrupted`, `InterruptedStaging` is a new
  exported union, and `Durability` gains `Unknown`. An exhaustive match over any of them stops compiling until the new
  arms are added: a Breaking `@qadi/audit` minor, with a 0.13 upgrade-guide entry.
- The leaf table of BEH-QD-252 has twenty-one rows. ADR-QD-161's "an unwritten outcome's durability is its staging's
  row" still holds for `WriteFailed` and `Skipped`; an `Interrupted` outcome's is its own (amendment).
